// Who counts as a consortium administrator is decided in one place only: the
// adminEmails() list in firestore.rules. Security rules are never sent to
// browsers, so that list stays private. (A VITE_ variable would not: Vite
// copies it into the public JavaScript bundle, where anyone can read it.)
//
// The web app therefore asks Firestore instead of keeping its own copy: a
// query that only administrators may run either succeeds (administrator) or
// is refused (everyone else). It reads at most one milestone event.
import { collectionGroup, getDocs, limit, query } from 'firebase/firestore';

/**
 * Resolves true when the signed-in user may read across all learners,
 * false when Firestore refuses. Other failures (offline, etc.) are thrown,
 * so the caller can try again later instead of remembering a wrong answer.
 */
export async function probeAdmin(db) {
  try {
    await getDocs(query(collectionGroup(db, 'events'), limit(1)));
    return true;
  } catch (err) {
    if (err?.code === 'permission-denied') return false;
    throw err;
  }
}
