import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';

// Shown while the learner's email address is unconfirmed. Certificates are
// only issued to verified addresses (see functions/certificate.js), so this
// explains why and offers the two things the learner can do about it.
export default function VerifyEmailBanner() {
  const { currentUser, resendVerification, refreshUser } = useAuth();
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(false);

  if (!currentUser || currentUser.emailVerified) return null;

  const resend = async () => {
    setBusy(true);
    setStatus('');
    try {
      await resendVerification();
      setStatus('Sent. Check your inbox and spam folder for the link.');
      // Firebase throttles repeated sends; keep the button calm meanwhile.
      setCooldown(true);
      setTimeout(() => setCooldown(false), 60_000);
    } catch (err) {
      setStatus(
        err?.code === 'auth/too-many-requests'
          ? 'Too many emails sent. Please wait a few minutes and try again.'
          : 'Could not send the email. Please try again later.'
      );
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    setBusy(true);
    setStatus('');
    try {
      await refreshUser();
      // refreshUser re-renders consumers; if still unverified, say so.
      setStatus('Not confirmed yet. Open the link in the email, then press this button again.');
    } catch {
      setStatus('Could not check right now. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="verify-banner no-print" role="status">
      <span className="verify-banner__icon"><Icon name="email" size={22} /></span>
      <div className="verify-banner__body">
        <strong>Please confirm your email address</strong>
        <p>
          We sent a link to <b>{currentUser.email}</b>. A confirmed address is needed to
          receive your certificate.
        </p>
        {status && <p className="verify-banner__status">{status}</p>}
      </div>
      <div className="verify-banner__actions">
        <button type="button" className="btn btn--primary btn--sm" onClick={confirm} disabled={busy}>
          I've confirmed it
        </button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={resend} disabled={busy || cooldown}>
          Resend email
        </button>
      </div>
    </div>
  );
}
