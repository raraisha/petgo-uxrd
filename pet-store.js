// Manajemen data Pet ID, Pesanan, & Obrolan via Cloud Firestore (+ cache lokal)
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  query,
  orderBy
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { db } from "./firebase-config.js";

export function getUserKey(user) {
  if (!user) return "tamu";
  return user.uid || user.email || "tamu";
}

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

// =======================
// PET ID (CRUD)
// =======================

export function getPets(user) {
  return readLocal(`petgo_pets_${getUserKey(user)}`, []);
}

export async function fetchPets(user) {
  if (!user) return [];
  const cacheKey = `petgo_pets_${getUserKey(user)}`;
  if (db && user.uid) {
    try {
      const q = query(collection(db, "users", user.uid, "pets"), orderBy("updatedAt", "desc"));
      const snap = await getDocs(q);
      const remotePets = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (remotePets.length > 0) {
        writeLocal(cacheKey, remotePets);
        return remotePets;
      }
      // Jika Firestore kosong tapi ada cache lokal (mis. baru tersimpan), pertahankan jika belum sinkron
      const cached = readLocal(cacheKey, []);
      return cached;
    } catch (err) {
      console.warn("Firestore fetchPets menggunakan cache lokal:", err?.code || err);
    }
  }
  return getPets(user);
}

export function getActivePetId(user) {
  return localStorage.getItem(`petgo_active_pet_${getUserKey(user)}`);
}

export function setActivePetId(user, petId) {
  if (!user) return;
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

export async function savePet(user, petData) {
  const id = petData.id || `pet_${Date.now()}`;
  const newPet = { ...petData, id, updatedAt: new Date().toISOString() };

  // Simpan ke cache lokal terlebih dahulu agar selalu responsif
  const cacheKey = `petgo_pets_${getUserKey(user)}`;
  const pets = getPets(user);
  const idx = pets.findIndex((p) => p.id === id);
  if (idx >= 0) {
    pets[idx] = newPet;
  } else {
    pets.unshift(newPet);
  }
  writeLocal(cacheKey, pets);
  setActivePetId(user, id);

  let synced = false;
  if (db && user?.uid) {
    try {
      await setDoc(doc(db, "users", user.uid, "pets", id), newPet, { merge: true });
      synced = true;
    } catch (err) {
      console.warn("Firestore savePet fallback ke cache lokal:", err?.code || err);
    }
  }

  return { ...newPet, _synced: synced };
}

export async function deletePet(user, petId) {
  if (!user || !petId) return;
  const cacheKey = `petgo_pets_${getUserKey(user)}`;
  const remaining = getPets(user).filter((p) => p.id !== petId);
  writeLocal(cacheKey, remaining);

  if (getActivePetId(user) === petId) {
    if (remaining.length > 0) {
      setActivePetId(user, remaining[0].id);
    } else {
      localStorage.removeItem(`petgo_active_pet_${getUserKey(user)}`);
    }
  }

  if (db && user.uid) {
    try {
      await deleteDoc(doc(db, "users", user.uid, "pets", petId));
    } catch (err) {
      console.warn("Firestore deletePet warning:", err?.code || err);
    }
  }
}

// =======================
// PESANAN / AKTIVITAS (CRUD)
// =======================

export function getOrders(user) {
  return readLocal(`petgo_orders_${getUserKey(user)}`, []);
}

export async function addOrder(user, order) {
  const id = `ORD-${Date.now().toString().slice(-5)}`;
  const entry = {
    id,
    status: "Diproses",
    createdAt: new Date().toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }),
    timestamp: Date.now(),
    ...order
  };

  const cacheKey = `petgo_orders_${getUserKey(user)}`;
  const orders = getOrders(user);
  orders.unshift(entry);
  writeLocal(cacheKey, orders);

  if (db && user?.uid) {
    try {
      await setDoc(doc(db, "users", user.uid, "orders", id), entry);
    } catch (err) {
      console.warn("Firestore addOrder warning:", err?.code || err);
    }
  }

  return entry;
}

export async function fetchOrders(user) {
  if (!user) return [];
  const cacheKey = `petgo_orders_${getUserKey(user)}`;
  if (db && user.uid) {
    try {
      const q = query(collection(db, "users", user.uid, "orders"), orderBy("timestamp", "desc"));
      const snap = await getDocs(q);
      const orders = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (orders.length > 0) {
        writeLocal(cacheKey, orders);
        return orders;
      }
      return getOrders(user);
    } catch (err) {
      console.warn("Firestore fetchOrders menggunakan cache lokal:", err?.code || err);
    }
  }
  return getOrders(user);
}

export async function updateOrderStatus(user, orderId, newStatus) {
  if (!user || !orderId) return null;
  const cacheKey = `petgo_orders_${getUserKey(user)}`;
  const orders = getOrders(user);
  let updated = null;

  const nextOrders = orders.map((o) => {
    if (o.id === orderId) {
      updated = { ...o, status: newStatus, updatedAt: new Date().toISOString() };
      return updated;
    }
    return o;
  });
  writeLocal(cacheKey, nextOrders);

  if (db && user.uid && updated) {
    try {
      await setDoc(doc(db, "users", user.uid, "orders", orderId), { status: newStatus, updatedAt: updated.updatedAt }, { merge: true });
    } catch (err) {
      console.warn("Firestore updateOrderStatus warning:", err?.code || err);
    }
  }
  return updated;
}

export async function deleteOrder(user, orderId) {
  if (!user || !orderId) return;
  const cacheKey = `petgo_orders_${getUserKey(user)}`;
  const remaining = getOrders(user).filter((o) => o.id !== orderId);
  writeLocal(cacheKey, remaining);

  if (db && user.uid) {
    try {
      await deleteDoc(doc(db, "users", user.uid, "orders", orderId));
    } catch (err) {
      console.warn("Firestore deleteOrder warning:", err?.code || err);
    }
  }
}

// =======================
// OBROLAN / CHAT (PERSISTEN)
// =======================

export function getDefaultChatThreads() {
  return [
    {
      id: "1",
      order: 1,
      name: "drh. Amanda Putri",
      role: "Konsultasi Online PetVet",
      service: "PetVet",
      initials: "AP",
      badgeBg: "bg-petgo-blush text-petgo-berry",
      time: "Baru saja",
      unread: true,
      messages: [
        { from: "partner", text: "Halo! Saya sudah menerima data Pet ID anabul kamu. Ada keluhan apa hari ini?", time: "09:00" }
      ]
    },
    {
      id: "2",
      order: 2,
      name: "Budi Santoso",
      role: "Pengemudi PetRide • Mobil AC",
      service: "PetRide",
      initials: "BS",
      badgeBg: "bg-petgo-sage/20 text-petgo-forest",
      time: "14:20",
      unread: false,
      messages: [
        { from: "partner", text: "Siap Kak, saya sedang menuju titik penjemputan dengan Pet Carrier bersih dan AC sejuk.", time: "14:20" }
      ]
    },
    {
      id: "3",
      order: 3,
      name: "Siska Pratama",
      role: "Groomer PetGroom Bersertifikat",
      service: "PetGroom",
      initials: "SP",
      badgeBg: "bg-petgo-blush/80 text-petgo-forest",
      time: "Kemarin",
      unread: false,
      messages: [
        { from: "partner", text: "Catatan alergi dan karakter anabul sudah saya simpan sebelum sesi mandi dimulai ya Kak!", time: "16:10" }
      ]
    },
    {
      id: "4",
      order: 4,
      name: "Pelatih Kevin",
      role: "Pelatih Perilaku PetTrain",
      service: "PetTrain",
      initials: "PK",
      badgeBg: "bg-petgo-sage/20 text-petgo-berry",
      time: "2 hari lalu",
      unread: false,
      messages: [
        { from: "partner", text: "Jangan lupa latihan perintah Duduk selama 10 menit sebelum makan pagi ya!", time: "10:05" }
      ]
    }
  ];
}

export function getChats(user) {
  return readLocal(`petgo_chats_${getUserKey(user)}`, null) || getDefaultChatThreads();
}

export async function fetchChats(user) {
  if (!user) return getDefaultChatThreads();
  const cacheKey = `petgo_chats_${getUserKey(user)}`;

  if (db && user.uid) {
    try {
      const q = query(collection(db, "users", user.uid, "chats"), orderBy("order", "asc"));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const threads = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        writeLocal(cacheKey, threads);
        return threads;
      }
      // Inisialisasi percakapan awal jika belum ada di Firestore
      const defaults = getChats(user);
      for (const t of defaults) {
        await setDoc(doc(db, "users", user.uid, "chats", String(t.id)), t, { merge: true });
      }
      writeLocal(cacheKey, defaults);
      return defaults;
    } catch (err) {
      console.warn("Firestore fetchChats menggunakan cache lokal:", err?.code || err);
    }
  }
  return getChats(user);
}

export async function saveChatThread(user, thread) {
  if (!user || !thread) return;
  const cacheKey = `petgo_chats_${getUserKey(user)}`;
  const threads = getChats(user);
  const idx = threads.findIndex((t) => String(t.id) === String(thread.id));
  if (idx >= 0) {
    threads[idx] = thread;
  } else {
    threads.push(thread);
  }
  writeLocal(cacheKey, threads);

  if (db && user.uid) {
    try {
      await setDoc(doc(db, "users", user.uid, "chats", String(thread.id)), thread, { merge: true });
    } catch (err) {
      console.warn("Firestore saveChatThread warning:", err?.code || err);
    }
  }
}

// =======================
// NOTIFIKASI DINAMIS
// =======================

export function buildNotifications(user) {
  const pets = getPets(user);
  const orders = getOrders(user);
  const chats = getChats(user);
  const items = [];

  pets.forEach((p) => {
    if (p.nextVaccine && p.nextVaccine !== "Belum dijadwalkan") {
      items.push({
        id: `vac_${p.id}`,
        icon: "syringe",
        color: "bg-emerald-50 text-petgo-forest",
        title: `Jadwal Vaksin ${p.name}`,
        desc: `Pengingat vaksin / obat kutu berikutnya pada ${p.nextVaccine}.`,
        href: "petid.html"
      });
    }
  });

  orders.slice(0, 3).forEach((o) => {
    items.push({
      id: `ord_${o.id}`,
      icon: "clipboard-list",
      color: "bg-petgo-blush/60 text-petgo-berry",
      title: `${o.service} • ${o.status || "Diproses"}`,
      desc: `${o.detail} (${o.id})`,
      href: "activity.html"
    });
  });

  chats.filter((c) => c.unread).forEach((c) => {
    items.push({
      id: `chat_${c.id}`,
      icon: "message-circle",
      color: "bg-petgo-sage/15 text-petgo-forest",
      title: `Pesan baru dari ${c.name}`,
      desc: c.messages[c.messages.length - 1]?.text || "Pesan baru masuk",
      href: `chat.html?partner=${c.id}`
    });
  });

  if (items.length === 0) {
    items.push({
      id: "welcome",
      icon: "sparkles",
      color: "bg-petgo-blush/60 text-petgo-berry",
      title: "Selamat Datang di PetGo!",
      desc: "Lengkapi Pet ID atau jelajahi 8 layanan terpadu untuk anabul tercinta.",
      href: "create-pet.html"
    });
  }

  return items;
}
