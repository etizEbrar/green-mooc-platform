import { useCallback, useEffect, useState } from 'react';
import { loadProfile, saveProfile } from '../lib/profile';

/**
 * The signed-in learner's optional reporting answers.
 *
 * `failed` means they could not be read. Callers must then not offer to save:
 * saving deletes every blank answer, so saving an empty form after a failed
 * read would wipe what the learner had already told us.
 */
export function useLearnerProfile(user) {
  const uid = user?.uid;
  const [state, setState] = useState({ answers: {}, loading: true, failed: false });

  useEffect(() => {
    if (!uid) return undefined;
    let cancelled = false;
    setState({ answers: {}, loading: true, failed: false });
    loadProfile(uid)
      .then((answers) => {
        if (!cancelled) setState({ answers, loading: false, failed: false });
      })
      .catch(() => {
        if (!cancelled) setState({ answers: {}, loading: false, failed: true });
      });
    return () => {
      cancelled = true;
    };
  }, [uid]);

  const save = useCallback(
    async (values) => {
      const answers = await saveProfile(uid, values);
      setState({ answers, loading: false, failed: false });
      return answers;
    },
    [uid]
  );

  return { ...state, save };
}
