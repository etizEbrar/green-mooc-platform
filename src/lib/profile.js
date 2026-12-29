// Reading and saving the learner's optional reporting answers
// (src/data/profileOptions.js). They live on the learner's own users/{uid}
// document, which firestore.rules schema-checks.

import { deleteField, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { PROFILE_KEYS, cleanProfile } from '../data/profileOptions';

/** The learner's stored answers, unanswered questions left out. */
export async function loadProfile(uid) {
  const snap = await getDoc(doc(db, 'users', uid));
  return cleanProfile(snap.exists() ? snap.data() : {});
}

/**
 * Save the answers. A question left blank is deleted rather than kept, so a
 * learner can take an answer back as well as change it.
 *
 * @returns the answers as stored
 */
export async function saveProfile(uid, values) {
  const answers = cleanProfile(values);
  const update = { profileUpdatedAt: serverTimestamp() };
  for (const key of PROFILE_KEYS) update[key] = answers[key] ?? deleteField();
  await setDoc(doc(db, 'users', uid), update, { merge: true });
  return answers;
}
