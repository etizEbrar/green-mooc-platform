// Account deletion — the learner's right to erasure (GDPR Art. 17 / KVKK).
//
// Like certificate.js, this file has no Firebase imports: index.js injects the
// two operations, so the decision logic is unit-tested with plain objects.

import { CertificateError } from './certificate.js';

// Erasing an account is irreversible, so a session that has been open for a
// while is not enough: the learner must have entered their password within
// this window. The client re-authenticates immediately before calling.
export const RECENT_SIGN_IN_SECONDS = 5 * 60;

/**
 * Delete everything stored about a learner, then the login itself.
 *
 * Data goes first: if removing the login then fails, the learner can sign in
 * and try again. The other order could leave data behind with no account
 * left to request its deletion.
 *
 * @param {object} args
 * @param {string} args.uid        from the verified ID token
 * @param {number} args.authTime   token `auth_time`, seconds since epoch
 * @param {object} args.ops        { deleteUserData(uid), deleteAuthUser(uid) }
 * @param {Date}   [args.now]
 */
export async function deleteAccount({ uid, authTime, ops, now = new Date() }) {
  if (!uid) {
    throw new CertificateError('unauthenticated', 'You must be signed in to delete your account.');
  }
  const ageSeconds = now.getTime() / 1000 - Number(authTime || 0);
  if (!(ageSeconds >= 0 && ageSeconds <= RECENT_SIGN_IN_SECONDS)) {
    throw new CertificateError(
      'failed-precondition',
      'For your security, please enter your password again before deleting your account.',
      { reason: 'recent-login-required' }
    );
  }
  await ops.deleteUserData(uid);
  await ops.deleteAuthUser(uid);
  return { deleted: true };
}
