// Firestore security rules tests.
//
// Run with:  npm run test:rules
// (starts the Auth + Firestore emulators with the repo's firestore.rules)
//
// Two halves, both using the same client SDK the app ships with:
//   • every write the app really makes must be ALLOWED — the payloads below
//     mirror src/context/AuthContext.jsx, src/pages/UnitPage.jsx,
//     src/lib/engagement.js and src/lib/milestones.js;
//   • every abuse a signed-in learner could try from the console must be
//     DENIED (forged completion, IDOR, privilege fields, counter inflation…).

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { initializeApp, deleteApp } from 'firebase/app';
import {
  getAuth, connectAuthEmulator, createUserWithEmailAndPassword, signOut
} from 'firebase/auth';
import {
  getFirestore, connectFirestoreEmulator, doc, setDoc, getDoc, getDocs, addDoc,
  updateDoc, deleteDoc, collection, collectionGroup, query, serverTimestamp,
  increment, Timestamp, deleteField
} from 'firebase/firestore';
import { probeAdmin } from '../src/lib/admins.js';
import { PROFILE_FIELDS, PROFILE_KEYS } from '../src/data/profileOptions.js';
import { readFileSync } from 'node:fs';

// The first address in adminEmails(), read from the rules themselves so the
// admin tests follow the list instead of a copy of it.
const ADMIN_EMAIL = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
  .match(/function adminEmails\(\)[\s\S]*?'([^']+)'/)[1];

const PROJECT = 'demo-credit';
const AUTH_URL = 'http://127.0.0.1:9099';
const apps = [];

async function client(email) {
  const app = initializeApp({ projectId: PROJECT, apiKey: 'demo-key' }, `app-${apps.length}`);
  apps.push(app);
  const auth = getAuth(app);
  connectAuthEmulator(auth, AUTH_URL, { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  let uid = null;
  if (email) {
    const cred = await createUserWithEmailAndPassword(auth, email, 'correct-horse-battery');
    uid = cred.user.uid;
  }
  return { app, auth, db, uid };
}

async function allowed(p, label) {
  try { await p; } catch (e) { assert.fail(`${label} should be ALLOWED, got ${e.code}: ${e.message}`); }
}
async function denied(p, label) {
  try { await p; } catch (e) {
    assert.equal(e.code, 'permission-denied', `${label}: expected permission-denied, got ${e.code}`);
    return;
  }
  assert.fail(`${label} should be DENIED but succeeded`);
}

let A, B, anon;
const ref = (c, ...path) => doc(c.db, ...path);

before(async () => {
  A = await client('learner.a@example.com');
  B = await client('learner.b@example.com');
  anon = await client(null);
});

after(async () => {
  await Promise.all(apps.map((a) => deleteApp(a)));
});

// ---------------------------------------------------------------------------
// The app's real writes — must all pass
// ---------------------------------------------------------------------------

test('profile: register, heartbeat, heartbeat-before-register', async () => {
  // AuthContext.register
  await allowed(setDoc(ref(A, 'users', A.uid), {
    email: 'learner.a@example.com', name: 'Learner A', createdAt: serverTimestamp()
  }), 'register profile');
  // engagement.touchUserActivity
  await allowed(setDoc(ref(A, 'users', A.uid), { lastActiveAt: serverTimestamp() }, { merge: true }), 'heartbeat');
  // Heartbeat can land before the profile write, which then overwrites it.
  await allowed(setDoc(ref(B, 'users', B.uid), { lastActiveAt: serverTimestamp() }, { merge: true }), 'early heartbeat');
  await allowed(setDoc(ref(B, 'users', B.uid), {
    email: 'Learner.B@Example.com', name: 'Learner B', createdAt: serverTimestamp()
  }), 'register after heartbeat, mixed-case email');
  await allowed(getDoc(ref(A, 'users', A.uid)), 'read own profile');
});

test('profile: optional reporting answers', async () => {
  // AuthContext.register with the optional answers filled in.
  const C = await client('learner.c@example.com');
  await allowed(setDoc(ref(C, 'users', C.uid), {
    email: 'learner.c@example.com', name: 'Learner C', createdAt: serverTimestamp(),
    country: 'GR', ageGroup: '25_34', employmentStatus: 'self_employed', sector: 'tourism',
    profileUpdatedAt: serverTimestamp()
  }), 'register with answers');
  // lib/profile.saveProfile — every answer the form offers must be accepted,
  // so the UI lists and firestore.rules cannot drift apart unnoticed.
  const u = ref(A, 'users', A.uid);
  for (const field of PROFILE_FIELDS) {
    for (const option of field.options) {
      await allowed(setDoc(u, { [field.key]: option.value, profileUpdatedAt: serverTimestamp() }, { merge: true }),
        `${field.key} = ${option.value}`);
    }
  }
  // Taking every answer back (the form's blank choice deletes the field).
  const cleared = Object.fromEntries(PROFILE_KEYS.map((k) => [k, deleteField()]));
  await allowed(setDoc(u, { ...cleared, profileUpdatedAt: serverTimestamp() }, { merge: true }), 'remove answers');
  const after = (await getDoc(u)).data();
  assert.deepEqual(PROFILE_KEYS.filter((k) => k in after), [], 'answers are gone');
});

test('engagement: visit, time, interactions', async () => {
  const e = ref(A, 'users', A.uid, 'engagement', '1.1');
  const visit = () => setDoc(e, {
    uid: A.uid, unitId: '1.1', moduleId: 'module-1', visits: increment(1),
    lastVisitedAt: serverTimestamp(), firstVisitedAt: serverTimestamp()
  }, { merge: true });
  await allowed(visit(), 'first visit');
  await allowed(visit(), 'second visit');
  await allowed(setDoc(e, { uid: A.uid, timeSpentSeconds: increment(37), lastVisitedAt: serverTimestamp() }, { merge: true }), 'time on page');
  for (const m of ['videoPlays', 'materialOpens', 'activityAttempts']) {
    await allowed(setDoc(e, { uid: A.uid, [m]: increment(1), lastVisitedAt: serverTimestamp() }, { merge: true }), m);
  }
  // A metric written before any visit (create via increment).
  await allowed(setDoc(ref(A, 'users', A.uid, 'engagement', '2.3'), {
    uid: A.uid, materialOpens: increment(1), lastVisitedAt: serverTimestamp()
  }, { merge: true }), 'metric before visit');
});

test('progress: submit activity, complete, resubmit, re-complete', async () => {
  const p = ref(A, 'users', A.uid, 'progress', '1.1');
  const submit = (completed, score = 80) => setDoc(p, {
    uid: A.uid, moduleId: 'module-1', unitId: '1.1', activityCompleted: true,
    activityResult: { type: 'quiz', score, answers: [0, 1, 2] },
    quizScore: score, completed, updatedAt: serverTimestamp()
  }, { merge: true });
  const complete = () => setDoc(p, {
    uid: A.uid, moduleId: 'module-1', unitId: '1.1', completed: true, activityCompleted: true,
    quizScore: 80, updatedAt: serverTimestamp(), completedAt: serverTimestamp()
  }, { merge: true });

  await allowed(submit(false), 'submit activity');
  await allowed(complete(), 'mark complete');
  await allowed(submit(true), 'resubmit after completion');
  await allowed(complete(), 're-mark complete');
  // Branching scenarios report points, which can exceed 100.
  await allowed(setDoc(ref(A, 'users', A.uid, 'progress', '3.2'), {
    uid: A.uid, moduleId: 'module-3', unitId: '3.2', activityCompleted: true,
    activityResult: { score: 240 }, quizScore: 240, completed: false, updatedAt: serverTimestamp()
  }, { merge: true }), 'scenario points over 100');
  // Non-scored activities store quizScore: null.
  await allowed(setDoc(ref(A, 'users', A.uid, 'progress', '6.2'), {
    uid: A.uid, moduleId: 'module-6', unitId: '6.2', activityCompleted: true,
    activityResult: { answers: ['a', 'b'] }, quizScore: null, completed: false, updatedAt: serverTimestamp()
  }, { merge: true }), 'reflection with null score');
  await allowed(getDocs(collection(A.db, 'users', A.uid, 'progress')), 'list own progress');
});

test('events: every milestone type', async () => {
  const ev = collection(A.db, 'users', A.uid, 'events');
  const base = { uid: A.uid, at: serverTimestamp(), atISO: new Date().toISOString() };
  await allowed(addDoc(ev, { ...base, type: 'module_start', moduleId: 'module-1' }), 'module_start');
  await allowed(addDoc(ev, { ...base, type: 'unit_complete', moduleId: 'module-1', unitId: '1.1' }), 'unit_complete');
  await allowed(addDoc(ev, { ...base, type: 'quiz_attempt', moduleId: 'module-1', unitId: '1.1', score: 80 }), 'quiz_attempt');
  await allowed(addDoc(ev, { ...base, type: 'quiz_attempt', moduleId: 'module-1', unitId: '1.1', score: null }), 'quiz_attempt null');
  await allowed(addDoc(ev, { ...base, type: 'certificate_download', code: 'CREDIT-2026-AB12-C3D', percent: 77 }), 'certificate_download');
  await allowed(getDoc(ref(A, 'users', A.uid, 'certificates', 'completion')), 'read own certificate');
});

// ---------------------------------------------------------------------------
// Abuse — must all be refused
// ---------------------------------------------------------------------------

test('forged completion is refused', async () => {
  const p = (id) => ref(A, 'users', A.uid, 'progress', id);
  await denied(setDoc(p('2.1'), { completed: true }), 'bare completed:true');
  await denied(setDoc(p('2.1'), {
    uid: A.uid, unitId: '2.1', completed: true, activityCompleted: true, completedAt: serverTimestamp()
  }), 'complete without an activity result');
  await denied(setDoc(p('2.1'), {
    uid: A.uid, unitId: '2.1', completed: true, activityCompleted: false,
    activityResult: {}, completedAt: serverTimestamp()
  }), 'complete with activityCompleted false');
  await denied(setDoc(p('2.1'), {
    uid: A.uid, unitId: '2.1', completed: true, activityCompleted: true,
    activityResult: { score: 100 }, completedAt: Timestamp.fromDate(new Date('2026-01-01'))
  }), 'backdated completedAt');
  await denied(setDoc(p('2.1'), {
    uid: A.uid, unitId: '2.1', completed: true, activityCompleted: true, activityResult: { score: 100 }
  }), 'complete without completedAt');
  await denied(setDoc(p('2.1'), { uid: A.uid, unitId: '2.1', completed: 'yes' }), 'non-boolean completed');
  await denied(setDoc(p('2.1'), { uid: A.uid, unitId: '2.1', certified: true }), 'unknown field');
  await denied(setDoc(p('not-a-unit'), { uid: A.uid, completed: false }), 'invalid unit id');
  await denied(setDoc(p('2.2'), { uid: A.uid, unitId: '9.9', completed: false }), 'unitId not matching path');
});

test('IDOR: another learner\'s data is closed', async () => {
  await denied(getDoc(ref(B, 'users', A.uid)), 'read other profile');
  await denied(getDoc(ref(B, 'users', A.uid, 'progress', '1.1')), 'read other progress');
  await denied(getDocs(collection(B.db, 'users', A.uid, 'progress')), 'list other progress');
  await denied(getDocs(collection(B.db, 'users', A.uid, 'events')), 'list other events');
  await denied(getDoc(ref(B, 'users', A.uid, 'certificates', 'completion')), 'read other certificate');
  await denied(setDoc(ref(B, 'users', A.uid, 'progress', '1.2'), { uid: A.uid, unitId: '1.2', completed: false }), 'write other progress');
  await denied(setDoc(ref(B, 'users', A.uid), { lastActiveAt: serverTimestamp() }, { merge: true }), 'write other profile');
  await denied(deleteDoc(ref(B, 'users', A.uid, 'progress', '1.1')), 'delete other progress');
  await denied(setDoc(ref(A, 'users', A.uid, 'progress', '1.3'), { uid: B.uid, unitId: '1.3', completed: false }), 'attribute own row to another uid');
});

test('profile tampering is refused', async () => {
  const u = ref(A, 'users', A.uid);
  await denied(setDoc(u, { role: 'admin' }, { merge: true }), 'add role field');
  await denied(setDoc(u, { email: ADMIN_EMAIL }, { merge: true }), 'claim the admin email');
  await denied(setDoc(u, { name: 'x'.repeat(101) }, { merge: true }), 'oversized name');
  await denied(setDoc(u, { createdAt: Timestamp.fromDate(new Date('2020-01-01')) }, { merge: true }), 'backdated createdAt');
  await denied(deleteDoc(u), 'delete profile');
  // Reporting answers: closed lists only, nothing that could carry free text.
  await denied(setDoc(u, { country: 'Greece' }, { merge: true }), 'country as a name');
  await denied(setDoc(u, { country: 'gr' }, { merge: true }), 'lower-case country code');
  await denied(setDoc(u, { country: 'GRC' }, { merge: true }), 'three-letter country code');
  await denied(setDoc(u, { country: ['GR'] }, { merge: true }), 'country as a list');
  await denied(setDoc(u, { ageGroup: '30' }, { merge: true }), 'unlisted age group');
  await denied(setDoc(u, { employmentStatus: 'Chief of everything' }, { merge: true }), 'free-text employment');
  await denied(setDoc(u, { sector: 42 }, { merge: true }), 'numeric sector');
  await denied(setDoc(u, { sector: '<img src=x onerror=alert(1)>' }, { merge: true }), 'markup as sector');
  await denied(setDoc(u, { country: 'GR', notes: 'hello' }, { merge: true }), 'unknown profile field');
  await denied(setDoc(u, { profileUpdatedAt: Timestamp.fromDate(new Date('2020-01-01')) }, { merge: true }), 'backdated profileUpdatedAt');
  await denied(setDoc(ref(B, 'users', A.uid), { country: 'IT' }, { merge: true }), 'answer for another learner');
});

test('engagement inflation is refused', async () => {
  const e = ref(A, 'users', A.uid, 'engagement', '1.1');
  await denied(setDoc(e, { uid: A.uid, visits: increment(1000), lastVisitedAt: serverTimestamp() }, { merge: true }), 'jump visits by 1000');
  await denied(setDoc(e, { uid: A.uid, visits: 0, lastVisitedAt: serverTimestamp() }, { merge: true }), 'reset visits');
  await denied(setDoc(e, { uid: A.uid, timeSpentSeconds: increment(10_000_000), lastVisitedAt: serverTimestamp() }, { merge: true }), 'huge time on page');
  await denied(setDoc(e, { uid: A.uid, videoPlays: 2.5, lastVisitedAt: serverTimestamp() }, { merge: true }), 'non-integer counter');
  await denied(setDoc(e, { uid: A.uid, rank: 1 }, { merge: true }), 'unknown field');
  await denied(setDoc(ref(A, 'users', A.uid, 'engagement', '7.1'), { uid: B.uid, visits: 1 }), 'engagement attributed to another uid');
  await denied(deleteDoc(e), 'delete engagement');
});

test('event log tampering is refused', async () => {
  const ev = collection(A.db, 'users', A.uid, 'events');
  const base = { uid: A.uid, at: serverTimestamp() };
  await denied(addDoc(ev, { ...base, type: 'admin_grant' }), 'unknown event type');
  await denied(addDoc(ev, { ...base, type: 'module_start', moduleId: 'module-1', extra: 'x' }), 'unknown field');
  await denied(addDoc(ev, { uid: A.uid, type: 'module_start', at: Timestamp.fromDate(new Date('2025-01-01')) }), 'backdated event');
  await denied(addDoc(ev, { ...base, uid: B.uid, type: 'module_start' }), 'event for another uid');
  const snap = await getDocs(ev);
  const first = snap.docs[0].ref;
  await denied(updateDoc(doc(A.db, first.path), { type: 'unit_complete' }), 'edit an event');
  await denied(deleteDoc(doc(A.db, first.path)), 'delete an event');
});

test('certificates and other collections cannot be written by clients', async () => {
  await denied(setDoc(ref(A, 'users', A.uid, 'certificates', 'completion'), { code: 'CREDIT-2026-FAKE-001' }), 'self-issued certificate');
  await denied(setDoc(ref(A, 'admins', A.uid), { ok: true }), 'top-level collection');
  await denied(getDocs(collection(A.db, 'users')), 'list all users');
  await denied(getDocs(query(collectionGroup(A.db, 'progress'))), 'collection-group progress as learner');
  await denied(getDocs(query(collectionGroup(A.db, 'certificates'))), 'collection-group certificates as learner');
});

test('signed-out visitors get nothing', async () => {
  await denied(getDoc(ref(anon, 'users', A.uid)), 'anon read profile');
  await denied(setDoc(ref(anon, 'users', 'x', 'progress', '1.1'), { completed: false }), 'anon write');
  await denied(getDocs(query(collectionGroup(anon.db, 'progress'))), 'anon collection group');
});

test('admin access needs a verified listed email', async () => {
  const admin = await client(ADMIN_EMAIL);
  await denied(getDocs(query(collectionGroup(admin.db, 'progress'))), 'unverified admin email');
  // The web app's own check (src/lib/admins.js) must agree with the rules.
  assert.equal(await probeAdmin(admin.db), false, 'UI check: unverified admin is not an admin');
  assert.equal(await probeAdmin(A.db), false, 'UI check: learner is not an admin');
  assert.equal(await probeAdmin(anon.db), false, 'UI check: signed-out visitor is not an admin');
  // Mark the email verified through the emulator's admin endpoint.
  const res = await fetch(`${AUTH_URL}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({ localId: admin.uid, emailVerified: true })
  });
  assert.equal(res.status, 200);
  await admin.auth.currentUser.getIdToken(true);
  await allowed(getDocs(query(collectionGroup(admin.db, 'progress'))), 'verified admin collection group');
  assert.equal(await probeAdmin(admin.db), true, 'UI check: verified listed admin is an admin');
  await allowed(getDoc(ref(admin, 'users', A.uid)), 'verified admin reads a learner');
  await allowed(getDocs(collection(admin.db, 'users')), 'verified admin lists learners (aggregated export)');
  await denied(setDoc(ref(admin, 'users', A.uid), { country: 'GR' }, { merge: true }), 'admin cannot set a learner\'s answers');
  await denied(setDoc(ref(admin, 'users', A.uid, 'progress', '1.4'), { uid: A.uid, unitId: '1.4', completed: false }), 'admin cannot write learner data');
  await signOut(admin.auth);
});
