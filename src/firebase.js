import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";

export const firebaseConfig = {
  apiKey: "AIzaSyDkg-BUxAMKZ57bC0GmgSKJOhSt-b7Da1Q",
  authDomain: "green-mooc.firebaseapp.com",
  projectId: "green-mooc",
  storageBucket: "green-mooc.firebasestorage.app",
  messagingSenderId: "1086106477321",
  appId: "1:1086106477321:web:fa121459a5a167c17a69d8",
  measurementId: "G-938TR6VB5Z"
};

const app = initializeApp(firebaseConfig);

// App Check proves requests come from this site rather than a script holding
// the (public) API key. Off until a reCAPTCHA Enterprise site key is set in
// VITE_APPCHECK_SITE_KEY; vite.config.js then also widens the page's CSP for
// reCAPTCHA. Turn on enforcement only after tokens show up in the console.
const appCheckKey = import.meta.env.VITE_APPCHECK_SITE_KEY;
if (appCheckKey) {
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(appCheckKey),
    isTokenAutoRefreshEnabled: true
  });
}

export const auth = getAuth(app);
export const db = getFirestore(app);

// Callable Cloud Functions. The region must match setGlobalOptions() in
// functions/index.js — a mismatch fails at call time, not at build time.
export const functions = getFunctions(app, "europe-west1");

export default app;