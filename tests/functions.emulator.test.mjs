// End-to-end tests for the Cloud Functions, run against the emulators with the
// real firestore.rules and the app's own client SDK.
//
// Run with:  npm run test:functions

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { initializeApp, deleteApp } from 'firebase/app';
import {
  getAuth, connectAuthEmulator, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, reauthenticateWithCredential, EmailAuthProvider
} from 'firebase/auth';
import {
  getFirestore, connectFirestoreEmulator, doc, setDoc, serverTimestamp, increment
} from 'firebase/firestore';
import { getFunctions, connectFunctionsEmulator, httpsCallable } from 'firebase/functions';
import { UNIT_IDS } from '../functions/courseManifest.js';

const PROJECT = 'demo-credit';
const AUTH = 'http://127.0.0.1:9099';
const FS = 'http://127.0.0.1:8080';
const PASSWORD = 'correct-horse-battery';
const apps = [];

async function learner(email) {
  const app = initializeApp({ projectId: PROJECT, apiKey: 'demo-key' }, `fn-${apps.length}`);
  apps.push(app);
  const auth = getAuth(app);
  connectAuthEmulator(auth, AUTH, { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  const fns = getFunctions(app, 'europe-west1');
  connectFunctionsEmulator(fns, '127.0.0.1', 5001);
  const cred = await createUserWithEmailAndPassword(auth, email, PASSWORD);
  const call = (name, data) => httpsCallable(fns, name)(data);
  return { app, auth, db, uid: cred.user.uid, email, call };
}

// Complete units exactly the way UnitPage does: submit the activity, then mark complete.
async function completeUnits(L, n) {
  for (const unitId of UNIT_IDS.slice(0, n)) {
    const moduleId = `module-${unitId.split('.')[0]}`;
    const ref = doc(L.db, 'users', L.uid, 'progress', unitId);
    await setDoc(ref, {
      uid: L.uid, moduleId, unitId, activityCompleted: true, activityResult: { score: 90 },
      quizScore: 90, completed: false, updatedAt: serverTimestamp()
    }, { merge: true });
    await setDoc(ref, {
      uid: L.uid, moduleId, unitId, completed: true, activityCompleted: true, quizScore: 90,
      updatedAt: serverTimestamp(), completedAt: serverTimestamp()
    }, { merge: true });
  }
  await setDoc(doc(L.db, 'users', L.uid, 'engagement', '1.1'), {
    uid: L.uid, unitId: '1.1', moduleId: 'module-1', visits: increment(1),
    lastVisitedAt: serverTimestamp(), firstVisitedAt: serverTimestamp()
  }, { merge: true });
}

async function verifyEmail(L) {
  const r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({ localId: L.uid, emailVerified: true })
  });
  assert.equal(r.status, 200);
  await L.auth.currentUser.getIdToken(true);
}

// Admin view of the emulator (bypasses rules) to check what really remains.
async function docCount(path) {
  const r = await fetch(`${FS}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`, {
    headers: { Authorization: 'Bearer owner' }
  });
  if (r.status === 404) return 0;
  const j = await r.json();
  return j.documents ? j.documents.length : (j.fields ? 1 : 0);
}
async function authUserExists(uid) {
  const r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:lookup`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({ localId: [uid] })
  });
  return Boolean((await r.json()).users?.length);
}

const fnError = async (p) => {
  try { await p; } catch (e) { return e; }
  assert.fail('expected the call to be refused');
};

let A, B, code;
before(async () => {
  A = await learner('fn.learner.a@example.com');
  B = await learner('fn.learner.b@example.com');
  await setDoc(doc(A.db, 'users', A.uid), { email: A.email, name: 'A', createdAt: serverTimestamp() });
  await setDoc(doc(B.db, 'users', B.uid), { email: B.email, name: 'B', createdAt: serverTimestamp() });
  await completeUnits(A, 23);
  await completeUnits(B, 3);
});
after(async () => { await Promise.all(apps.map((a) => deleteApp(a))); });

test('certificate: unverified email is asked to verify, verified email is issued', async () => {
  const e = await fnError(A.call('issueCertificateFn', { learnerName: 'Ayşe Öztürk' }));
  assert.equal(e.code, 'functions/failed-precondition');
  assert.equal(e.details?.reason, 'email-unverified');

  await verifyEmail(A);
  const { data } = await A.call('issueCertificateFn', { learnerName: 'Ayşe Öztürk' });
  assert.equal(data.alreadyIssued, false);
  assert.equal(data.certificate.unitsCompleted, 23);
  code = data.certificate.code;

  const v = await B.call('verifyCertificateFn', { code });
  assert.equal(v.data.valid, true);
  assert.equal(v.data.learnerName, 'Ayşe Öztürk');
  assert.equal(v.data.email, undefined);
});

test('certificate: a learner below the threshold is refused even when verified', async () => {
  await verifyEmail(B);
  const e = await fnError(B.call('issueCertificateFn', { learnerName: 'B' }));
  assert.equal(e.code, 'functions/failed-precondition');
  assert.match(e.message, /3 of 30 units/);
});

test('verify: malformed and non-text codes do not reach the database', async () => {
  assert.deepEqual((await B.call('verifyCertificateFn', { code: 'A'.repeat(3000) })).data, { valid: false });
  const e = await fnError(B.call('verifyCertificateFn', { code: { $ne: null } }));
  assert.equal(e.code, 'functions/invalid-argument');
});

test('delete account: refused when signed out', async () => {
  const app = initializeApp({ projectId: PROJECT, apiKey: 'demo-key' }, 'fn-anon');
  apps.push(app);
  const fns = getFunctions(app, 'europe-west1');
  connectFunctionsEmulator(fns, '127.0.0.1', 5001);
  const e = await fnError(httpsCallable(fns, 'deleteAccountFn')());
  assert.equal(e.code, 'functions/unauthenticated');
});

test('delete account: erases all of the learner\'s data and login, and nobody else\'s', async () => {
  assert.ok(await docCount(`users/${A.uid}/progress`) >= 23);
  assert.equal(await docCount(`users/${A.uid}/certificates`), 1);

  // Same steps as AuthContext.deleteAccount: re-enter the password, then call.
  await reauthenticateWithCredential(A.auth.currentUser, EmailAuthProvider.credential(A.email, PASSWORD));
  const { data } = await A.call('deleteAccountFn');
  assert.deepEqual(data, { deleted: true });

  for (const sub of ['progress', 'engagement', 'events', 'certificates']) {
    assert.equal(await docCount(`users/${A.uid}/${sub}`), 0, `${sub} removed`);
  }
  assert.equal(await docCount(`users/${A.uid}`), 0, 'profile removed');
  assert.equal(await authUserExists(A.uid), false, 'login removed');
  assert.deepEqual((await B.call('verifyCertificateFn', { code })).data, { valid: false }, 'certificate no longer verifies');

  assert.equal(await docCount(`users/${B.uid}/progress`), 3, 'other learner untouched');
  assert.equal(await authUserExists(B.uid), true);
  await assert.rejects(signInWithEmailAndPassword(A.auth, A.email, PASSWORD), 'deleted account cannot sign in');
});

test('delete account: a revoked session (e.g. after a password change) is refused', async () => {
  await reauthenticateWithCredential(B.auth.currentUser, EmailAuthProvider.credential(B.email, PASSWORD));
  await B.auth.currentUser.getIdToken(); // the token the client will send
  // Revoke every session issued before now (what a password change does).
  const r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:update`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({ localId: B.uid, validSince: String(Math.floor(Date.now() / 1000) + 5) })
  });
  assert.equal(r.status, 200);
  const e = await fnError(B.call('deleteAccountFn'));
  assert.equal(e.code, 'functions/unauthenticated');
  assert.equal(await authUserExists(B.uid), true, 'nothing deleted');
  assert.equal(await docCount(`users/${B.uid}/progress`), 3);
});
