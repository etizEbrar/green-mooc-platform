import { Link } from 'react-router-dom';
import { PROFILE_FIELDS } from '../data/profileOptions';

// The four optional reporting questions, used on the sign-up form and on the
// dashboard. Controlled: `values` maps each question to its stored code
// ('' or missing = not answered) and `onChange(key, value)` reports edits.
export default function ProfileFields({ values, onChange, disabled = false, idPrefix = 'profile' }) {
  return (
    <div className="profile-fields__grid">
      {PROFILE_FIELDS.map((field) => {
        const id = `${idPrefix}-${field.key}`;
        return (
          <div key={field.key} className="form-field">
            <label htmlFor={id}>{field.label}</label>
            <select
              id={id}
              value={values[field.key] ?? ''}
              onChange={(e) => onChange(field.key, e.target.value)}
              disabled={disabled}
            >
              <option value="">Not answered</option>
              {field.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        );
      })}
    </div>
  );
}

// Why the questions are asked, in the same words wherever they appear.
export function ProfilePurpose() {
  return (
    <p className="profile-fields__why">
      All optional, and each one has a &ldquo;Prefer not to say&rdquo; answer. The CREDIT project
      uses them only as totals, such as the number of learners per country, in its reports to the
      Erasmus+ programme. They are never published or reported with your name, and you can change
      or remove them on your dashboard at any time. See the{' '}
      {/* New tab, so a half-filled registration form is not lost. */}
      <Link to="/privacy" target="_blank" rel="noopener">
        privacy notice
      </Link>
      .
    </p>
  );
}
