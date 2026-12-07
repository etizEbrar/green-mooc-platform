import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
// Served from this site, not Google Fonts: loading fonts from Google sends
// every visitor's IP address to a third party, which needs consent under GDPR.
import '@fontsource-variable/inter';
import './styles/main.css';

// Clickjacking guard. GitHub Pages cannot send X-Frame-Options or a
// frame-ancestors policy, so the app declines to run inside another site's
// frame, where a hidden overlay could trick a signed-in learner into clicks.
function framedByAnotherSite() {
  if (window.top === window.self) return false;
  try {
    return window.top.location.origin !== window.location.origin;
  } catch {
    return true; // cross-origin parent: reading its location throws
  }
}

const root = document.getElementById('root');

if (framedByAnotherSite()) {
  const note = document.createElement('p');
  note.style.cssText = 'font: 16px system-ui, sans-serif; padding: 2rem; text-align: center';
  const link = document.createElement('a');
  link.href = window.location.href;
  link.target = '_top';
  link.rel = 'noopener';
  link.textContent = 'Open the CREDIT MOOC in its own window';
  note.append(link);
  root.replaceChildren(note);
} else {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <HashRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </HashRouter>
    </React.StrictMode>
  );
}
