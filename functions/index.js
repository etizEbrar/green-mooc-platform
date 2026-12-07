// Cloud Functions for the CREDIT MOOC.
//
// Why these exist: certificates used to be written straight from the browser,
// which meant a learner with the Firestore console open could award themselves
// one. Issuing now happens here, with firestore.rules denying all client
// writes to `certificates`, so a certificate can only come from this code
// path — where completion is recomputed from stored progress.
//
// The decision logic lives in certificate.js and is unit-tested (npm test).
// This file only handles Firebase wiring: auth, Firestore access and errors.

import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { setGlobalOptions } from 'firebase-functions/v2';
import { logger } from 'firebase-functions';

import {
  CERTIFICATE_DOC_ID,
  CertificateError,
  issueCertificate,
  verifyCertificate
} from './certificate.js';
import { deleteAccount } from './account.js';

initializeApp();
const db = getFirestore();

// europe-west1 keeps learner data in the EU, which the consortium needs for an
// Erasmus+ project. maxInstances caps spend on a grant-funded project.
setGlobalOptions({ region: 'europe-west1', maxInstances: 10 });

// Browsers may call these functions only from the platform's own pages.
// Callables authenticate with a bearer token rather than cookies, so this is
// defence in depth, not the access control itself. Add the custom domain here
// before moving the site onto it, or certificates will stop working there.
// App Check enforcement for the callables. Leave false until the web app sends
// App Check tokens (VITE_APPCHECK_SITE_KEY) and the console shows them as
// verified; then set ENFORCE_APP_CHECK=true in functions/.env and redeploy.
const ENFORCE_APP_CHECK = process.env.ENFORCE_APP_CHECK === 'true';

const ALLOWED_ORIGINS = [
  'https://etizebrar.github.io',
  'https://mooc.erasmuscredit.eu',
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/
];

// The persistence surface certificate.js depends on. Keeping it this small is
// what lets the logic be tested with a plain object in place of Firestore.
const store = {
  async getCertificate(uid) {
    const snap = await db
      .collection('users')
      .doc(uid)
      .collection('certificates')
      .doc(CERTIFICATE_DOC_ID)
      .get();
    return snap.exists ? snap.data() : null;
  },

  async getProgress(uid) {
    const snap = await db.collection('users').doc(uid).collection('progress').get();
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  },

  async saveCertificate(uid, certificate) {
    await db
      .collection('users')
      .doc(uid)
      .collection('certificates')
      .doc(CERTIFICATE_DOC_ID)
      .set({ ...certificate, issuedAt: FieldValue.serverTimestamp() });
  },

  async findCertificateByCode(code) {
    // Needs the collection-group index on `code` declared in
    // firestore.indexes.json.
    const snap = await db
      .collectionGroup('certificates')
      .where('code', '==', code)
      .limit(1)
      .get();
    return snap.empty ? null : snap.docs[0].data();
  }
};

/** Translate a CertificateError into the HttpsError the client will see. */
function toHttpsError(err, fallbackMessage) {
  if (err instanceof CertificateError) {
    return new HttpsError(err.code, err.message, err.details);
  }
  logger.error(fallbackMessage, err);
  return new HttpsError('internal', fallbackMessage);
}

/**
 * issueCertificate — callable, requires a signed-in learner.
 *
 * Request:  { learnerName: string }
 * Response: { certificate: {...}, alreadyIssued: boolean }
 */
export const issueCertificateFn = onCall({ cors: ALLOWED_ORIGINS, enforceAppCheck: ENFORCE_APP_CHECK }, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) {
    throw new HttpsError('unauthenticated', 'You must be signed in to request a certificate.');
  }

  try {
    const result = await issueCertificate({
      store,
      uid,
      email: request.auth.token?.email || '',
      emailVerified: request.auth.token?.email_verified === true,
      learnerName: request.data?.learnerName
    });

    if (!result.alreadyIssued) {
      logger.info('Certificate issued', {
        uid,
        code: result.certificate.code,
        percent: result.certificate.percent
      });
    }
    return result;
  } catch (err) {
    throw toHttpsError(err, 'Could not issue the certificate. Please try again.');
  }
});

/**
 * verifyCertificate — callable, deliberately public.
 *
 * Anyone holding a printed certificate (an employer, the National Agency,
 * EACEA) can confirm it is genuine without an account. Returns only the
 * details already printed on the document.
 *
 * Request:  { code: string }
 * Response: { valid: boolean, learnerName?, percent?, issuedAtISO?, ... }
 */
export const verifyCertificateFn = onCall({ cors: ALLOWED_ORIGINS, enforceAppCheck: ENFORCE_APP_CHECK }, async (request) => {
  try {
    return await verifyCertificate({ store, code: request.data?.code });
  } catch (err) {
    throw toHttpsError(err, 'Could not check that code. Please try again.');
  }
});

/**
 * deleteAccountFn — callable, the learner's right to erasure.
 *
 * Removes users/{uid} with every subcollection (progress, engagement, events,
 * certificates), then the Firebase Auth account. Requires a sign-in from the
 * last few minutes, and refuses sessions that were revoked (for example after
 * a password change), so an unattended or stolen session cannot erase an
 * account.
 *
 * Request:  {}            Response: { deleted: true }
 */
export const deleteAccountFn = onCall({ cors: ALLOWED_ORIGINS, enforceAppCheck: ENFORCE_APP_CHECK }, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) {
    throw new HttpsError('unauthenticated', 'You must be signed in to delete your account.');
  }

  const header = request.rawRequest?.headers?.authorization || '';
  const idToken = header.startsWith('Bearer ') ? header.slice(7) : '';
  try {
    await getAuth().verifyIdToken(idToken, /* checkRevoked */ true);
  } catch {
    throw new HttpsError('unauthenticated', 'Your session has ended. Please sign in again.');
  }

  try {
    const result = await deleteAccount({
      uid,
      authTime: request.auth.token?.auth_time,
      ops: {
        deleteUserData: (id) => db.recursiveDelete(db.collection('users').doc(id)),
        deleteAuthUser: (id) => getAuth().deleteUser(id)
      }
    });
    // No identifiers in the log: the point of the request is that we stop
    // holding data about this person.
    logger.info('Learner account deleted on request');
    return result;
  } catch (err) {
    throw toHttpsError(err, 'Could not delete the account. Please try again.');
  }
});
