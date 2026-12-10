// Komponen UI Bersama: Toast Notifikasi, Pusat Notifikasi, & Dialog Konfirmasi (100% Bahasa Indonesia)
import { buildNotifications } from "../pet-store.js";

let toastTimer = null;

export function showToast(message, type = "info") {
  let toast = document.getElementById("petgo-global-toast") || document.getElementById("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "petgo-global-toast";
    document.body.appendChild(toast);
  }

  const colorClass =
    type === "error"
      ? "bg-rose-600 border-rose-400"
      : type === "success"
      ? "bg-petgo-forest border-petgo-sage"
      : "bg-slate-900 border-slate-700";

  toast.className = `fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 ${colorClass} text-white text-xs font-semibold px-5 py-3 rounded-full shadow-lg transition-all duration-300 z-[90] border max-w-[90vw] text-center opacity-100 pointer-events-none`;
  toast.textContent = message;

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("opacity-100");
    toast.classList.add("opacity-0");
  }, 2600);
}

window.showToast = showToast;

export function openNotifModal(user) {
  const existing = document.getElementById("petgo-notif-modal");
  if (existing) existing.remove();

  const items = buildNotifications(user);

  const modal = document.createElement("div");
  modal.id = "petgo-notif-modal";
  modal.className =
    "fixed inset-0 z-[85] bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-4";
  modal.innerHTML = `
    <div id="petgo-notif-card" class="w-full max-w-md bg-petgo-cream rounded-3xl border border-slate-200/90 p-5 shadow-xl space-y-4 max-h-[80vh] flex flex-col">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-base font-extrabold text-slate-900">Notifikasi</h3>
          <p class="text-[11px] text-slate-500">Pembaruan pesanan, pengingat vaksin, & pesan terbaru</p>
        </div>
        <button id="petgo-notif-close" type="button" aria-label="Tutup" class="p-2 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-900 transition">
          <i data-lucide="x" class="w-4 h-4"></i>
        </button>
      </div>
      <div class="space-y-2.5 overflow-y-auto pr-1">
        ${items
          .map(
            (n) => `
          <a href="${n.href}" class="flex items-start gap-3 p-3.5 rounded-2xl bg-white border border-slate-200/80 hover:border-petgo-rose transition shadow-xs">
            <div class="w-9 h-9 rounded-xl ${n.color} flex items-center justify-center shrink-0">
              <i data-lucide="${n.icon}" class="w-4 h-4"></i>
            </div>
            <div class="min-w-0 flex-1">
              <p class="text-xs font-extrabold text-slate-900">${n.title}</p>
              <p class="text-[11px] text-slate-500 mt-0.5 leading-relaxed">${n.desc}</p>
            </div>
            <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0 mt-1"></i>
          </a>
        `
          )
          .join("")}
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  if (window.lucide) window.lucide.createIcons();

  const close = () => modal.remove();
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });
  document.getElementById("petgo-notif-close").addEventListener("click", close);
}

window.openNotifModal = openNotifModal;

export function showConfirmModal({
  title = "Konfirmasi",
  message = "Apakah kamu yakin ingin melanjutkan?",
  confirmText = "Ya, Lanjutkan",
  cancelText = "Batal",
  danger = false,
  onConfirm = () => {}
} = {}) {
  const existing = document.getElementById("petgo-confirm-modal");
  if (existing) existing.remove();

  const modal = document.createElement("div");
  modal.id = "petgo-confirm-modal";
  modal.className =
    "fixed inset-0 z-[95] bg-slate-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4";
  modal.innerHTML = `
    <div class="w-full max-w-sm bg-petgo-cream rounded-3xl border border-slate-200 p-6 shadow-xl space-y-4">
      <div>
        <h3 class="text-base font-extrabold text-slate-900">${title}</h3>
        <p class="text-xs text-slate-600 mt-1.5 leading-relaxed">${message}</p>
      </div>
      <div class="flex gap-2.5 pt-1">
        <button id="petgo-confirm-cancel" type="button" class="flex-1 py-3 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition">
          ${cancelText}
        </button>
        <button id="petgo-confirm-ok" type="button" class="flex-1 py-3 rounded-xl ${
          danger ? "bg-rose-600 hover:bg-rose-700" : "bg-petgo-sage hover:bg-petgo-forest"
        } text-white text-xs font-bold transition">
          ${confirmText}
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  const close = () => modal.remove();
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });
  document.getElementById("petgo-confirm-cancel").addEventListener("click", close);
  document.getElementById("petgo-confirm-ok").addEventListener("click", async () => {
    close();
    await onConfirm();
  });
}

window.showConfirmModal = showConfirmModal;
