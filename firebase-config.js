// Firebase v10 Modular SDK (ESM CDN)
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

// ============================================================================
// GANTI DENGAN KONFIGURASI FIREBASE PROJECT KAMU
// Ambil dari: Firebase Console -> Project Settings -> Your apps -> SDK setup
// ============================================================================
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

let app = null;
let auth = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
}

const DEMO_SESSION_KEY = "petgo_demo_user";

/**
 * Pantau status login user (menggunakan Firebase Auth jika sudah dikonfigurasi,
 * atau sessionStorage demo jika config masih placeholder).
 */
export function watchAuthState(callback) {
  if (isFirebaseConfigured && auth) {
    return onAuthStateChanged(auth, (user) => {
      callback(user);
    });
  }

  // Fallback mode preview (sebelum Firebase Config diisi)
  const raw = sessionStorage.getItem(DEMO_SESSION_KEY);
  const demoUser = raw ? JSON.parse(raw) : null;
  setTimeout(() => callback(demoUser), 50);
  return () => {};
}

/**
 * Daftar akun baru dengan Email & Password + simpan profil tambahan lokal
 */
export async function registerUser(name, email, password, profileData = {}) {
  if (profileData && Object.keys(profileData).length > 0) {
    localStorage.setItem(`petgo_profile_${email}`, JSON.stringify({ name, email, ...profileData }));
  }

  if (isFirebaseConfigured && auth) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (name) {
      await updateProfile(cred.user, { displayName: name });
    }
    return cred.user;
  }

  // Fallback mode preview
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

  // Fallback mode preview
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
