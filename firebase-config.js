// Firebase v10 Modular SDK (Auth + Cloud Firestore)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyC0uZj5kXMx7Zi2jfMjsIC6rB9JObYzZNs",
  authDomain: "pet-go-uxrd.firebaseapp.com",
  projectId: "pet-go-uxrd",
  storageBucket: "pet-go-uxrd.firebasestorage.app",
  messagingSenderId: "239813015107",
  appId: "1:239813015107:web:bc7a7795dbc9106bcac6f6",
  measurementId: "G-R0T6QBP1FP"
};

export const isFirebaseConfigured =
  firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("YOUR_");

export const app = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

const DEMO_SESSION_KEY = "petgo_demo_user";

/**
 * Pantau status login user (Firebase Auth)
 */
export function watchAuthState(callback) {
  if (isFirebaseConfigured && auth) {
    return onAuthStateChanged(auth, (user) => {
      callback(user);
    });
  }
  const raw = sessionStorage.getItem(DEMO_SESSION_KEY);
  const demoUser = raw ? JSON.parse(raw) : null;
  setTimeout(() => callback(demoUser), 50);
  return () => {};
}

/**
 * Simpan profil user ke Cloud Firestore (users/{uid})
 */
export async function saveUserProfile(uid, profileData) {
  if (!db || !uid) return;
  await setDoc(
    doc(db, "users", uid),
    { ...profileData, updatedAt: new Date().toISOString() },
    { merge: true }
  );
}

/**
 * Ambil profil user dari Cloud Firestore (users/{uid})
 */
export async function getUserProfile(uid) {
  if (!db || !uid) return null;
  try {
    const snap = await getDoc(doc(db, "users", uid));
    return snap.exists() ? snap.data() : null;
  } catch (err) {
    console.error("Firestore getUserProfile error:", err);
    return null;
  }
}

/**
 * Daftar akun baru dengan Email & Password + simpan profil ke Firestore
 */
export async function registerUser(name, email, password, profileData = {}) {
  if (isFirebaseConfigured && auth) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (name) {
      await updateProfile(cred.user, { displayName: name });
    }
    await saveUserProfile(cred.user.uid, {
      name: name || "",
      email,
      ...profileData,
      createdAt: new Date().toISOString()
    });
    return cred.user;
  }

  const demoUser = { displayName: name || "Pet Parent", email, ...profileData };
  sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(demoUser));
  return demoUser;
}

/**
 * Kirim email reset password (Forgot Password)
 */
export async function resetPassword(email) {
  if (isFirebaseConfigured && auth) {
    await sendPasswordResetEmail(auth, email);
    return true;
  }
  return false;
}

/**
 * Masuk dengan Email & Password
 */
export async function loginUser(email, password) {
  if (isFirebaseConfigured && auth) {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return cred.user;
  }
  const demoUser = { displayName: email.split("@")[0] || "Pet Parent", email };
  sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(demoUser));
  return demoUser;
}

/**
 * Keluar dari sesi login
 */
export async function logoutUser() {
  if (isFirebaseConfigured && auth) {
    await signOut(auth);
    return;
  }
  sessionStorage.removeItem(DEMO_SESSION_KEY);
}
