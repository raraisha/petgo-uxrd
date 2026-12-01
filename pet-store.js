// Manajemen data Pet ID & Riwayat Pesanan via Cloud Firestore (+ localStorage cache)
import {
  collection,
  doc,
  setDoc,
  getDocs,
  query,
  orderBy
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { db } from "./firebase-config.js";

export function getUserKey(user) {
  if (!user) return "guest";
  return user.uid || user.email || "guest";
}

// Baca cache lokal secara sinkron
export function getPets(user) {
  const key = `petgo_pets_${getUserKey(user)}`;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

// Ambil daftar Pet ID langsung dari Cloud Firestore
export async function fetchPets(user) {
  if (!user) return [];
  if (db && user.uid) {
    try {
      const q = query(collection(db, "users", user.uid, "pets"), orderBy("updatedAt", "desc"));
      const snap = await getDocs(q);
      const pets = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      localStorage.setItem(`petgo_pets_${getUserKey(user)}`, JSON.stringify(pets));
      return pets;
    } catch (err) {
      console.error("Firestore fetchPets error:", err);
    }
  }
  return getPets(user);
}

export function getActivePetId(user) {
  return localStorage.getItem(`petgo_active_pet_${getUserKey(user)}`);
}

export function setActivePetId(user, petId) {
  localStorage.setItem(`petgo_active_pet_${getUserKey(user)}`, petId);
}

export function getActivePet(user) {
  const pets = getPets(user);
  if (pets.length === 0) return null;
  const activeId = getActivePetId(user);
  return pets.find((p) => p.id === activeId) || pets[0];
}

export async function fetchActivePet(user) {
  const pets = await fetchPets(user);
  if (pets.length === 0) return null;
  const activeId = getActivePetId(user);
  return pets.find((p) => p.id === activeId) || pets[0];
}

// Simpan Pet ID ke Cloud Firestore (users/{uid}/pets/{petId})
export async function savePet(user, petData) {
  const id = petData.id || `pet_${Date.now()}`;
  const newPet = { ...petData, id, updatedAt: new Date().toISOString() };

  if (db && user?.uid) {
    await setDoc(doc(db, "users", user.uid, "pets", id), newPet, { merge: true });
  }

  const pets = getPets(user);
  const idx = pets.findIndex((p) => p.id === id);
  if (idx >= 0) {
    pets[idx] = newPet;
  } else {
    pets.unshift(newPet);
  }
  localStorage.setItem(`petgo_pets_${getUserKey(user)}`, JSON.stringify(pets));
  setActivePetId(user, id);
  return newPet;
}

// Simpan pesanan ke Cloud Firestore (users/{uid}/orders/{orderId})
export async function addOrder(user, order) {
  const id = `ORD-${Date.now().toString().slice(-5)}`;
  const entry = {
    id,
    createdAt: new Date().toLocaleString("id-ID"),
    timestamp: Date.now(),
    ...order
  };

  if (db && user?.uid) {
    try {
      await setDoc(doc(db, "users", user.uid, "orders", id), entry);
    } catch (err) {
      console.error("Firestore addOrder error:", err);
    }
  }

  const key = `petgo_orders_${getUserKey(user)}`;
  const orders = getOrders(user);
  orders.unshift(entry);
  localStorage.setItem(key, JSON.stringify(orders));
  return entry;
}

export function getOrders(user) {
  const key = `petgo_orders_${getUserKey(user)}`;
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}

// Ambil riwayat pesanan langsung dari Cloud Firestore
export async function fetchOrders(user) {
  if (!user) return [];
  if (db && user.uid) {
    try {
      const q = query(collection(db, "users", user.uid, "orders"), orderBy("timestamp", "desc"));
      const snap = await getDocs(q);
      const orders = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      localStorage.setItem(`petgo_orders_${getUserKey(user)}`, JSON.stringify(orders));
      return orders;
    } catch (err) {
      console.error("Firestore fetchOrders error:", err);
    }
  }
  return getOrders(user);
}
