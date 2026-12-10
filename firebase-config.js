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

function getProfileCacheKey(uidOrEmail) {
  return `petgo_profile_${uidOrEmail || "guest"}`;
}

export function getCachedUserProfile(user) {
  if (!user) return null;
  try {
    const raw =
      localStorage.getItem(getProfileCacheKey(user.uid)) ||
      localStorage.getItem(getProfileCacheKey(user.email));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Pantau status login pengguna (Firebase Auth)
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
 * Simpan profil pengguna ke Cloud Firestore (users/{uid}) + cache lokal
 */
export async function saveUserProfile(uid, profileData) {
  const payload = { ...profileData, updatedAt: new Date().toISOString() };
  try {
    if (uid) {
      const existing = JSON.parse(localStorage.getItem(getProfileCacheKey(uid)) || "{}");
      localStorage.setItem(getProfileCacheKey(uid), JSON.stringify({ ...existing, ...payload }));
    }
  } catch {}

  if (!db || !uid) return { synced: false };
  try {
    await setDoc(doc(db, "users", uid), payload, { merge: true });
    return { synced: true };
  } catch (err) {
    console.warn("Firestore saveUserProfile warning:", err);
    return { synced: false, error: err };
  }
}

/**
 * Ambil profil pengguna dari Cloud Firestore (users/{uid}) dengan fallback cache lokal
 */
export async function getUserProfile(uid, fallbackEmail = null) {
  if (db && uid) {
    try {
      const snap = await getDoc(doc(db, "users", uid));
      if (snap.exists()) {
        const data = snap.data();
        try {
          localStorage.setItem(getProfileCacheKey(uid), JSON.stringify(data));
        } catch {}
        return data;
      }
    } catch (err) {
      console.warn("Firestore getUserProfile warning:", err);
    }
  }

  try {
    const cached =
      (uid && localStorage.getItem(getProfileCacheKey(uid))) ||
      (fallbackEmail && localStorage.getItem(getProfileCacheKey(fallbackEmail)));
    return cached ? JSON.parse(cached) : null;
  } catch {
    return null;
  }
}

/**
 * Perbarui profil akun (Firebase Auth displayName + Cloud Firestore)
 */
export async function updateAccountProfile(user, { name, gender, address, dob }) {
  if (!user) throw new Error("Pengguna belum masuk.");

  if (isFirebaseConfigured && auth && auth.currentUser && name) {
    await updateProfile(auth.currentUser, { displayName: name });
  } else if (!isFirebaseConfigured) {
    const demoUser = { ...user, displayName: name || user.displayName };
    sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(demoUser));
  }

  return await saveUserProfile(user.uid || user.email, {
    name: name || user.displayName || "",
    email: user.email || "",
    gender: gender || "",
    address: address || "",
    dob: dob || ""
  });
}

/**
 * Daftar akun baru dengan Email & Kata Sandi + simpan profil ke Firestore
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

  const demoUser = { uid: `demo_${Date.now()}`, displayName: name || "Pemilik Anabul", email, ...profileData };
  sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(demoUser));
  await saveUserProfile(demoUser.uid, { name, email, ...profileData });
  return demoUser;
}

/**
 * Kirim email atur ulang kata sandi (Lupa Kata Sandi)
 */
export async function resetPassword(email) {
  if (isFirebaseConfigured && auth) {
    await sendPasswordResetEmail(auth, email);
    return true;
  }
  return false;
}

/**
 * Masuk dengan Email & Kata Sandi
 */
export async function loginUser(email, password) {
  if (isFirebaseConfigured && auth) {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return cred.user;
  }
  const demoUser = { uid: `demo_${email}`, displayName: email.split("@")[0] || "Pemilik Anabul", email };
  sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(demoUser));
  return demoUser;
}

/**
 * Keluar dari sesi masuk
 */
export async function logoutUser() {
  if (isFirebaseConfigured && auth) {
    await signOut(auth);
    return;
  }
  sessionStorage.removeItem(DEMO_SESSION_KEY);
}
