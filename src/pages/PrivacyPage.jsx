import { Link } from 'react-router-dom';
import { project } from '../data/projectData';
import { CONTROLLER, MIN_AGE, PRIVACY_LAST_UPDATED } from '../data/privacy';

// Privacy notice (GDPR Art. 13 / KVKK Art. 10). Every statement here must stay
// true to what the code does: update this page whenever data collection,
// storage location, third-party services or the operator change.

export default function PrivacyPage() {
  return (
    <div className="page page--privacy">
      <header className="privacy-head">
        <p className="hero__eyebrow">{project.acronym} · Privacy</p>
        <h1>Privacy notice</h1>
        <p className="privacy-head__lead">
          How the CREDIT MOOC handles your personal data. Last updated {PRIVACY_LAST_UPDATED}.
        </p>
      </header>

      <section className="privacy-section">
        <h2>Who is responsible</h2>
        <p>
          This platform is run by {CONTROLLER.name}, a partner of the Erasmus+ project{' '}
          {project.acronym} ({project.grantNumber}), which is the data controller for it.
        </p>
        <p>
          Address: {CONTROLLER.address}
          <br />
          Email: <a href={`mailto:${CONTROLLER.email}`}>{CONTROLLER.email}</a>
        </p>
        <p>
          We process personal data under the EU General Data Protection Regulation (GDPR) and
          Türkiye&rsquo;s Personal Data Protection Law (KVKK, Law No. 6698).
        </p>
      </section>

      <section className="privacy-section">
        <h2>What we collect</h2>
        <ul>
          <li>
            <strong>Your account:</strong> name, email address and password. The password is kept
            only in scrambled (hashed) form by Firebase Authentication; nobody on the project can
            see it.
          </li>
          <li>
            <strong>Optional profile answers:</strong> country of residence, age group, employment
            status and sector. Each is optional and has a &ldquo;Prefer not to say&rdquo; answer.
          </li>
          <li>
            <strong>Your learning record:</strong> the units you open and complete, your answers
            to unit activities and quizzes, quiz scores, visits, time spent, video plays, material
            opens, and the dates of milestones such as starting a module or downloading your
            certificate.
          </li>
          <li>
            <strong>Your certificate:</strong> once you complete 75% of the units, a certificate
            with your name, results, issue date and a verification code.
          </li>
          <li>
            <strong>Your browser:</strong> Firebase keeps your sign-in session in your
            browser&rsquo;s storage. We use no advertising or analytics cookies and no Google
            Analytics.
          </li>
        </ul>
      </section>

      <section className="privacy-section">
        <h2>Why we use it</h2>
        <ul>
          <li>
            To provide the course, save your progress and issue your certificate, because you
            asked us to (GDPR Art. 6(1)(b)).
          </li>
          <li>
            To count the optional profile answers, with your consent (Art. 6(1)(a)). You can change
            or remove them on your dashboard at any time.
          </li>
          <li>
            To protect the platform from abuse and automated traffic, in our legitimate interest
            (Art. 6(1)(f)).
          </li>
          <li>
            To report on the project to the Erasmus+ programme, using totals only, such as learners
            per country or completions per module. Reports never contain names or email
            addresses.
          </li>
        </ul>
      </section>

      <section className="privacy-section">
        <h2>Who can see it</h2>
        <ul>
          <li>You, on your dashboard.</li>
          <li>
            A few project staff with administrator access, to run the course and prepare the
            totals for reporting.
          </li>
          <li>
            Anyone you give your verification code to. The certificate check page shows the name on
            the certificate, the units completed, the percentage and the issue date.
          </li>
          <li>
            The services that run the platform for us:
            <ul>
              <li>
                <strong>Google Firebase</strong> (Authentication, Cloud Firestore, Cloud
                Functions). Your profile, answers, progress and certificate are stored in
                Google&rsquo;s European data centres, and the certificate functions run in the
                EU. Sign-in (Firebase Authentication, which holds your name, email address and
                hashed password) is run by Google from data centres in the United States, under
                Google&rsquo;s data processing terms.
              </li>
              <li>
                <strong>Google reCAPTCHA</strong> checks that requests come from the real website.
                It collects browser and device information, and Google&rsquo;s{' '}
                <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">
                  Privacy Policy
                </a>{' '}
                and{' '}
                <a href="https://policies.google.com/terms" target="_blank" rel="noreferrer">
                  Terms of Service
                </a>{' '}
                apply.
              </li>
              <li>
                <strong>GitHub Pages</strong> hosts the website files and, like any web server,
                receives your IP address.
              </li>
              <li>
                <strong>YouTube</strong> shows the course videos in its privacy-enhanced mode. When
                you play a video, YouTube receives your IP address and may store cookies under
                Google&rsquo;s Privacy Policy.
              </li>
            </ul>
          </li>
        </ul>
        <p>We never sell your data or use it for advertising.</p>
      </section>

      <section className="privacy-section">
        <h2>How long we keep it</h2>
        <p>
          We keep your data while your account exists. You can delete your account at any time on
          your dashboard. This permanently removes your profile, answers, progress, certificate and
          sign-in account. Totals already used in project reports contain no personal data and
          remain in those reports. Beyond that, we keep data only as long as the purposes above and
          the Erasmus+ reporting obligations require, and then delete it.
        </p>
      </section>

      <section className="privacy-section">
        <h2>Age</h2>
        <p>
          The course is designed for adults. You must be at least {MIN_AGE} years old to create an
          account.
        </p>
      </section>

      <section className="privacy-section">
        <h2>Your rights</h2>
        <p>
          You may access, correct or delete your data, restrict or object to its use, receive a
          copy of it, and withdraw your consent at any time. You can change your profile answers
          and delete your account yourself on your{' '}
          <Link to="/dashboard">dashboard</Link>; for anything else, email{' '}
          <a href={`mailto:${CONTROLLER.email}`}>{CONTROLLER.email}</a>. You can also complain to
          the data protection authority in your country: in Türkiye, the Personal Data Protection
          Authority (KVKK); in the EU, your national supervisory authority.
        </p>
      </section>

      <section className="privacy-section">
        <h2>Changes</h2>
        <p>
          If this notice changes, for example when the platform moves to the project
          coordinator&rsquo;s website, we will update this page and the date at the top.
        </p>
      </section>
    </div>
  );
}
