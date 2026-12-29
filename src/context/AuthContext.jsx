import { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification,
  reauthenticateWithCredential,
  EmailAuthProvider
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { auth, db, functions } from '../firebase';
import { cleanProfile } from '../data/profileOptions';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  // Bumped after reload() so consumers re-read fields such as emailVerified,
  // which Firebase updates on the same User object.
  const [, setUserVersion] = useState(0);

  // Register a new user, set their display name, and create a Firestore profile
  // document. `profile` holds the optional reporting answers; only listed
  // codes are kept (cleanProfile), and unanswered questions are not stored.
  const register = async (email, password, name, profile = {}) => {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    if (name) {
      await updateProfile(credential.user, { displayName: name });
    }
    const answers = cleanProfile(profile);
    await setDoc(doc(db, 'users', credential.user.uid), {
      email,
      name: name || '',
      createdAt: serverTimestamp(),
      ...answers,
      ...(Object.keys(answers).length > 0 ? { profileUpdatedAt: serverTimestamp() } : {})
    });
    // Certificates need a verified address. A failed send must not fail the
    // registration — the dashboard offers to resend.
    sendEmailVerification(credential.user).catch((err) =>
      console.warn('Verification email could not be sent', err?.code)
    );
    return credential;
  };

  const resendVerification = () => sendEmailVerification(auth.currentUser);

  // Re-read the account (after the learner clicks the link in the email) and
  // refresh the ID token so Firestore and the functions see email_verified.
  const refreshUser = async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    setUserVersion((v) => v + 1);
  };

  // Right to erasure. The password is asked again because the server only
  // accepts a sign-in from the last few minutes for this operation.
  const deleteAccount = async (password) => {
    const user = auth.currentUser;
    if (!user) throw new Error('Not signed in');
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
    await httpsCallable(functions, 'deleteAccountFn')();
    await signOut(auth).catch(() => {});
  };

  const login = (email, password) => signInWithEmailAndPassword(auth, email, password);

  const resetPassword = (email) => sendPasswordResetEmail(auth, email);

  const logout = () => signOut(auth);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const value = {
    currentUser, register, login, logout, resetPassword, loading,
    resendVerification, refreshUser, deleteAccount
  };

  // The provider no longer withholds the whole tree while Firebase resolves.
  // The public introduction and the pilot pages must render immediately —
  // they are what the CREDIT project website links to, and a visitor should
  // never wait on an auth round-trip to read them. Routes that genuinely need
  // a user wait inside ProtectedRoute instead.
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
