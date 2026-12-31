import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';
import ProfileFields, { ProfilePurpose } from '../components/ProfileFields';
import { brand } from '../data/brand';
import { MIN_AGE } from '../data/privacy';

// Matches the password policy enforced by Firebase Auth for new passwords.
const MIN_PASSWORD = 8;
export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [answers, setAnswers] = useState({});
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < MIN_PASSWORD) {
      setError(`Password must be at least ${MIN_PASSWORD} characters.`);
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (!agreed) {
      setError(`Please confirm that you are at least ${MIN_AGE} and have read the privacy notice.`);
      return;
    }
    setSubmitting(true);
    try {
      await register(email, password, name, answers);
      navigate('/dashboard');
    } catch (err) {
      setError(prettifyAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <img className="auth-brand__logo-img" src={brand.projectMark} alt="" width="57" height="48" />
          <h1 className="auth-brand__title">CREDIT MOOC</h1>
          <p className="auth-brand__tagline">Start your sustainability journey</p>
        </div>
        <h2 className="auth-card__heading">Create your account</h2>
        <p className="auth-card__sub">Free for the prototype phase.</p>
        {error && <div className="alert alert--error">{error}</div>}
        <form onSubmit={handleSubmit} className="auth-form">
          <label className="form-field">
            <span>Full name</span>
            <input
              type="text"
              required
              value={name}
              maxLength={100}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jane Doe"
            />
          </label>
          <label className="form-field">
            <span>Email address</span>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </label>
          <label className="form-field">
            <span>Password</span>
            <input
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={`At least ${MIN_PASSWORD} characters`}
              maxLength={128}
            />
          </label>
          <label className="form-field">
            <span>Confirm password</span>
            <input
              type="password"
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Repeat your password"
            />
          </label>
          <fieldset className="profile-fields">
            <legend>
              About you <span className="profile-details__optional">(optional)</span>
            </legend>
            <ProfilePurpose />
            <ProfileFields
              values={answers}
              onChange={(key, value) => setAnswers((a) => ({ ...a, [key]: value }))}
              disabled={submitting}
              idPrefix="register"
            />
          </fieldset>
          <label className="consent-check">
            <input
              type="checkbox"
              required
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              disabled={submitting}
            />
            <span>
              I am at least {MIN_AGE} years old and I have read the{' '}
              <Link to="/privacy" target="_blank" rel="noopener">
                privacy notice
              </Link>
              .
            </span>
          </label>
          <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>
        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
        <p className="auth-footer">
          <Link to="/about">What is this course? →</Link>
        </p>
      </div>
      <div className="auth-side">
        <h2>Why CREDIT MOOC?</h2>
        <p>
          Built for entrepreneurs, students and SME teams who want practical knowledge to drive
          the sustainability transition.
        </p>
        <ul>
          <li><Icon name="check" size={15} /> Hands-on activities &amp; reflections</li>
          <li><Icon name="check" size={15} /> Self-paced modules</li>
          <li><Icon name="check" size={15} /> Progress saved across devices</li>
        </ul>
      </div>
    </div>
  );
}

function prettifyAuthError(err) {
  const code = err?.code || '';
  if (code.includes('email-already-in-use'))
    return 'This email is already registered. Try signing in instead.';
  if (code.includes('invalid-email')) return 'Please enter a valid email address.';
  if (code.includes('weak-password')) return `Password is too weak. Use at least ${MIN_PASSWORD} characters.`;
  // Never show the raw Firebase message: it exposes internal error codes.
  return 'Could not create account. Please try again.';
}
