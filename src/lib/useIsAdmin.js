import { useEffect, useState } from 'react';
import { db } from '../firebase';
import { probeAdmin } from './admins';

// One answer per account for the life of the tab, so moving between pages
// does not repeat the query.
const answers = new Map();

/**
 * Whether the signed-in user is a consortium administrator, as decided by
 * firestore.rules (see ./admins.js). Returns null while checking.
 *
 * The rules require a verified email, so nobody else is asked about.
 */
export function useIsAdmin(user) {
  const uid = user?.uid;
  const verified = user?.emailVerified === true;
  const [isAdmin, setIsAdmin] = useState(() =>
    uid && verified ? (answers.has(uid) ? answers.get(uid) : null) : false
  );

  useEffect(() => {
    if (!uid || !verified) {
      setIsAdmin(false);
      return undefined;
    }
    if (answers.has(uid)) {
      setIsAdmin(answers.get(uid));
      return undefined;
    }
    let cancelled = false;
    setIsAdmin(null);
    probeAdmin(db).then(
      (answer) => {
        answers.set(uid, answer);
        if (!cancelled) setIsAdmin(answer);
      },
      () => {
        // Network trouble: show no admin UI now, ask again on the next visit.
        if (!cancelled) setIsAdmin(false);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [uid, verified]);

  return isAdmin;
}
