// Reusable Navbar Component (Desktop Top Nav + Mobile Bottom Nav)
// Dipakai ulang di home.html, activity.html, chat.html, dan profile.html

const NAV_ITEMS = [
  { id: "home", label: "Home", href: "home.html", icon: "home" },
  { id: "activity", label: "Activity", href: "activity.html", icon: "clipboard-list" },
  { id: "chat", label: "Chat", href: "chat.html", icon: "message-circle", hasDot: true },
  { id: "profile", label: "Profile", href: "profile.html", icon: "user" }
];

function getInitials(user) {
  if (!user) return "PG";
  const name = user.displayName || (user.email ? user.email.split("@")[0] : "Pet Lover");
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("") || "PG"
  );
}

export function renderNavbar({ activeTab = "home", user = null, onLogout = null } = {}) {
  const initials = getInitials(user);

  const topContainer = document.getElementById("petgo-top-nav");
  if (topContainer) {
    const desktopLinks = NAV_ITEMS.map((item) => {
      const isActive = item.id === activeTab;
      const dot = item.hasDot ? `<span class="w-2 h-2 rounded-full bg-petgo-rose"></span>` : "";
      return `
        <a
          href="${item.href}"
          class="flex items-center gap-1.5 transition ${
            isActive
              ? "text-slate-900 font-bold border-b-2 border-petgo-sage pb-1"
              : "hover:text-petgo-berry"
          }"
        >
          ${item.label} ${dot}
        </a>
      `;
    }).join("");

    topContainer.innerHTML = `
      <nav class="hidden md:flex sticky top-0 z-50 bg-petgo-cream/90 backdrop-blur-md border-b border-slate-200/70 px-8 py-3.5 items-center justify-between">
        <a href="home.html" class="flex items-center gap-2.5">
          <img src="assets/splash-logo.png" alt="Pet Go" class="h-10 w-auto object-contain" />
        </a>
        <div class="flex items-center gap-8 text-sm font-semibold text-slate-500">
          ${desktopLinks}
        </div>
        <div class="flex items-center gap-2.5">
          <button id="nav-notif-btn" class="p-2 rounded-full bg-white border border-slate-200/80 text-slate-700 hover:border-petgo-rose transition relative shadow-xs" aria-label="Notifikasi">
            <i data-lucide="bell" class="w-4 h-4"></i>
            <span class="w-2 h-2 bg-petgo-rose rounded-full absolute top-1.5 right-1.5"></span>
          </button>
          <a href="profile.html" class="w-9 h-9 rounded-full bg-petgo-sage text-white font-bold text-xs flex items-center justify-center shadow-xs hover:bg-petgo-forest transition">
            ${initials}
          </a>
          <button id="nav-logout-btn" title="Keluar" class="p-2 rounded-full bg-white border border-slate-200/80 text-petgo-berry hover:bg-petgo-blush/40 transition shadow-xs" aria-label="Keluar">
            <i data-lucide="log-out" class="w-4 h-4"></i>
          </button>
        </div>
      </nav>
    `;

    const notifBtn = document.getElementById("nav-notif-btn");
    if (notifBtn) {
      notifBtn.addEventListener("click", () => {
        if (typeof window.showToast === "function") {
          window.showToast("Tidak ada notifikasi baru");
        } else {
          alert("Tidak ada notifikasi baru");
        }
      });
    }

    const logoutBtn = document.getElementById("nav-logout-btn");
    if (logoutBtn && typeof onLogout === "function") {
      logoutBtn.addEventListener("click", onLogout);
    }
  }

  const bottomContainer = document.getElementById("petgo-bottom-nav");
  if (bottomContainer) {
    const mobileLinks = NAV_ITEMS.map((item) => {
      const isActive = item.id === activeTab;
      const dot = item.hasDot
        ? `<span class="w-2 h-2 bg-petgo-berry rounded-full absolute top-0 right-1"></span>`
        : "";
      return `
        <a
          href="${item.href}"
          class="flex flex-col items-center gap-1 relative transition ${
            isActive ? "text-petgo-forest" : "text-slate-400 hover:text-petgo-berry"
          }"
        >
          <i data-lucide="${item.icon}" class="w-5 h-5"></i>
          ${dot}
          <span class="text-[11px] ${isActive ? "font-extrabold" : "font-medium"}">${item.label}</span>
        </a>
      `;
    }).join("");

    bottomContainer.innerHTML = `
      <nav class="md:hidden fixed bottom-0 left-0 right-0 bg-petgo-cream/95 backdrop-blur-md border-t border-slate-200/80 px-6 py-3 flex items-center justify-around z-40">
        ${mobileLinks}
      </nav>
    `;
  }

  if (window.lucide) {
    window.lucide.createIcons();
  }
}
