import { useState } from 'react';
import Icon from './Icon';
import { hasProfileAnswers } from '../data/profileOptions';
import { PROFILE_SECTION_ID } from './ProfileDetailsSection';

const DISMISS_KEY = 'credit.profileNudgeDismissed';

// A one-line invitation at the top of the dashboard for learners who have not
// answered the optional reporting questions yet — mostly people who signed up
// before the questions existed. "Not now" hides it for the browser session.
export default function ProfileNudge({ profile }) {
  const [dismissed, setDismissed] = useState(() => readDismissed());

  if (profile.loading || profile.failed || dismissed || hasProfileAnswers(profile.answers)) {
    return null;
  }

  const goToQuestions = () => {
    document.getElementById(PROFILE_SECTION_ID)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.getElementById('dashboard-country')?.focus({ preventScroll: true });
  };

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Storage can be blocked; hiding it for this page view is enough.
    }
    setDismissed(true);
  };

  return (
    <aside className="profile-nudge no-print" aria-label="Optional questions">
      <span className="profile-nudge__icon" aria-hidden="true">
        <Icon name="globe" size={20} />
      </span>
      <p className="profile-nudge__text">
        <strong>Four optional questions</strong> — your country, age group, employment status and
        sector help the CREDIT project report how the course is used.
      </p>
      <div className="profile-nudge__actions">
        <button type="button" className="btn btn--primary btn--sm" onClick={goToQuestions}>
          Answer now
        </button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={dismiss}>
          Not now
        </button>
      </div>
    </aside>
  );
}

function readDismissed() {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}
