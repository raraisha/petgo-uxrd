// Manajemen data Pet ID & Riwayat Pesanan per akun (localStorage)
export function getUserKey(user) {
  if (!user) return "guest";
  return user.uid || user.email || "guest";
}

export function getPets(user) {
  const key = `petgo_pets_${getUserKey(user)}`;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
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

export function savePet(user, petData) {
  const pets = getPets(user);
  const id = petData.id || `pet_${Date.now()}`;
  const newPet = { ...petData, id, updatedAt: new Date().toISOString() };
  const idx = pets.findIndex((p) => p.id === id);
  if (idx >= 0) {
    pets[idx] = newPet;
  } else {
    pets.push(newPet);
  }
  localStorage.setItem(`petgo_pets_${getUserKey(user)}`, JSON.stringify(pets));
  setActivePetId(user, id);
  return newPet;
}

export function addOrder(user, order) {
  const key = `petgo_orders_${getUserKey(user)}`;
  let orders = [];
  try {
    orders = JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    orders = [];
  }
  const entry = {
    id: `ORD-${Date.now().toString().slice(-5)}`,
    createdAt: new Date().toLocaleString("id-ID"),
    ...order
  };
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
