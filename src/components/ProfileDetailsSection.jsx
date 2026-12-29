import { useEffect, useState } from 'react';
import ProfileFields, { ProfilePurpose } from './ProfileFields';
import { PROFILE_KEYS, hasProfileAnswers } from '../data/profileOptions';
import Icon from './Icon';

export const PROFILE_SECTION_ID = 'profile-details';

// Dashboard section where a learner answers, changes or removes the optional
// reporting questions. `profile` comes from useLearnerProfile.
export default function ProfileDetailsSection({ profile }) {
  const [values, setValues] = useState({});
  const [status, setStatus] = useState('idle'); // idle | saving | saved | error

  useEffect(() => {
    if (!profile.loading) setValues(profile.answers);
  }, [profile.loading, profile.answers]);

  const dirty = PROFILE_KEYS.some((k) => (values[k] || '') !== (profile.answers[k] || ''));

  const onChange = (key, value) => {
    setValues((v) => ({ ...v, [key]: value }));
    setStatus('idle');
  };

  const submit = async (e) => {
    e.preventDefault();
    setStatus('saving');
    try {
      await profile.save(values);
      setStatus('saved');
    } catch (err) {
      console.warn('Profile answers could not be saved', err?.code);
      setStatus('error');
    }
  };

  return (
    <section id={PROFILE_SECTION_ID} className="profile-details no-print" aria-labelledby="profile-details-title">
      <h2 id="profile-details-title">
        About you <span className="profile-details__optional">(optional)</span>
      </h2>
      <ProfilePurpose />
      {profile.loading && <p className="muted">Loading your answers…</p>}
      {profile.failed && (
        <div className="alert alert--error">
          Your answers could not be loaded. Reload the page to try again.
        </div>
      )}
      {!profile.loading && !profile.failed && (
        <form className="profile-details__form" onSubmit={submit}>
          <ProfileFields values={values} onChange={onChange} disabled={status === 'saving'} idPrefix="dashboard" />
          {status === 'error' && (
            <div className="alert alert--error">Your answers could not be saved. Please try again.</div>
          )}
          <div className="profile-details__actions">
            <button type="submit" className="btn btn--primary btn--sm" disabled={!dirty || status === 'saving'}>
              {status === 'saving' ? 'Saving…' : 'Save answers'}
            </button>
            {status === 'saved' && !dirty && (
              <span className="profile-details__saved" role="status">
                <Icon name="check" size={15} />{' '}
                {hasProfileAnswers(profile.answers) ? 'Saved — thank you.' : 'Saved. Your answers were removed.'}
              </span>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
