import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// The learner's right to erasure (GDPR Art. 17 / KVKK). Deletion runs on the
// server (deleteAccountFn) and needs the password again, so a session left
// open on a shared computer cannot be used to erase someone's account.
export default function AccountDataSection() {
  const { currentUser, deleteAccount } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [understood, setUnderstood] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!currentUser) return null;

  const submit = async (e) => {
    e.preventDefault();
    if (!password || !understood) return;
    setBusy(true);
    setError('');
    try {
      await deleteAccount(password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(deleteErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <section className="account-data no-print" aria-labelledby="account-data-title">
      <h2 id="account-data-title">Your account and data</h2>
      <p className="muted">
        You can delete your account at any time. This permanently removes your profile,
        progress, activity answers and certificate — a certificate you have shared will no
        longer verify.
      </p>
      {!open ? (
        <button type="button" className="btn btn--ghost btn--sm account-data__open" onClick={() => setOpen(true)}>
          Delete my account…
        </button>
      ) : (
        <form className="account-data__form" onSubmit={submit}>
          <label className="form-field">
            <span>Enter your password to confirm</span>
            <input
              type="password"
              autoComplete="current-password"
              required
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <label className="account-data__check">
            <input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} />
            <span>I understand this cannot be undone.</span>
          </label>
          {error && <div className="alert alert--error">{error}</div>}
          <div className="account-data__actions">
            <button type="submit" className="btn btn--danger btn--sm" disabled={busy || !password || !understood}>
              {busy ? 'Deleting…' : 'Delete my account permanently'}
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => { setOpen(false); setPassword(''); setUnderstood(false); setError(''); }}
              disabled={busy}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

function deleteErrorMessage(err) {
  const code = err?.code || '';
  if (code.includes('invalid-credential') || code.includes('wrong-password')) return 'That password is not correct.';
  if (code.includes('too-many-requests')) return 'Too many attempts. Please wait a few minutes and try again.';
  if (code === 'functions/failed-precondition' || code === 'functions/unauthenticated') {
    return 'For your security, please sign out, sign in again and retry.';
  }
  return 'Could not delete the account. Please try again later.';
}
