import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Origins reCAPTCHA Enterprise needs when App Check is switched on. They are
// added to the page's Content-Security-Policy only in that case, so the
// default policy stays as narrow as the app actually requires.
const APP_CHECK_CSP = {
  'script-src': ['https://www.google.com/recaptcha/', 'https://www.gstatic.com/recaptcha/'],
  'frame-src': ['https://www.google.com/recaptcha/', 'https://recaptcha.google.com/recaptcha/'],
  'connect-src': ['https://content-firebaseappcheck.googleapis.com', 'https://www.google.com/recaptcha/']
};

function appCheckCsp(enabled) {
  return {
    name: 'app-check-csp',
    transformIndexHtml(html) {
      if (!enabled) return html;
      return html.replace(/(http-equiv="Content-Security-Policy" content=")([^"]*)/, (_, head, policy) => {
        let out = policy;
        for (const [directive, sources] of Object.entries(APP_CHECK_CSP)) {
          out = out.replace(new RegExp(`(${directive} [^;]*)`), `$1 ${sources.join(' ')}`);
        }
        return head + out;
      });
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    base: './',
    plugins: [react(), appCheckCsp(Boolean(env.VITE_APPCHECK_SITE_KEY))],
    build: {
      outDir: 'docs'
    },
    server: {
      port: 5173,
      open: true
    }
  };
});
