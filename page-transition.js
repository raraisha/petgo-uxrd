// Real-Website Page Transition (Cross-Document View Transitions + Top Progress Bar)
(function () {
  if (!document.documentElement.style.backgroundColor) {
    document.documentElement.style.backgroundColor = "#FFFCF1";
  }

  const style = document.createElement("style");
  style.textContent = `
    /* Native Cross-Document View Transition (Chrome/Edge) */
    @view-transition {
      navigation: auto;
    }
    ::view-transition-old(root) {
      animation: petgoFadeOut 180ms cubic-bezier(0.4, 0, 1, 1) both;
    }
    ::view-transition-new(root) {
      animation: petgoFadeIn 220ms cubic-bezier(0, 0, 0.2, 1) both;
    }
    @keyframes petgoFadeOut {
      from { opacity: 1; }
      to { opacity: 0.92; }
    }
    @keyframes petgoFadeIn {
      from { opacity: 0.92; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }

    /* Smooth fallback & instant reveal */
    body.petgo-page-hidden {
      opacity: 0;
    }
    body.petgo-transition {
      transition: opacity 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }
    body.petgo-page-exit {
      opacity: 0.9;
      pointer-events: none;
    }

    /* Slim Top Progress Bar (ala YouTube / GitHub / Next.js) */
    #petgo-progress-bar {
      position: fixed;
      top: 0;
      left: 0;
      height: 3px;
      width: 0%;
      z-index: 9999;
      background: linear-gradient(90deg, #DE9BAE, #769A72, #416B51);
      transition: width 0.28s ease-out, opacity 0.2s ease;
      pointer-events: none;
      opacity: 0;
    }
  `;
  document.head.appendChild(style);

  function ensureProgressBar() {
    let bar = document.getElementById("petgo-progress-bar");
    if (!bar && document.body) {
      bar = document.createElement("div");
      bar.id = "petgo-progress-bar";
      document.body.appendChild(bar);
    }
    return bar;
  }

  function startProgressBar() {
    const bar = ensureProgressBar();
    if (!bar) return;
    bar.style.opacity = "1";
    bar.style.width = "35%";
    requestAnimationFrame(() => {
      bar.style.width = "82%";
    });
  }

  function revealPage() {
    if (!document.body) return;
    document.body.classList.add("petgo-transition");
    document.body.classList.remove("petgo-page-hidden", "petgo-page-exit");
    const bar = document.getElementById("petgo-progress-bar");
    if (bar) {
      bar.style.width = "100%";
      setTimeout(() => {
        bar.style.opacity = "0";
        bar.style.width = "0%";
      }, 180);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", revealPage);
  } else {
    revealPage();
  }

  window.addEventListener("pageshow", (event) => {
    if (event.persisted) revealPage();
  });

  const supportsViewTransition = CSS.supports("view-transition-name", "root");
  let isNavigating = false;

  window.smoothNavigate = function (url, replace = false) {
    if (isNavigating) return;
    isNavigating = true;
    startProgressBar();

    const go = () => {
      if (replace) {
        window.location.replace(url);
      } else {
        window.location.href = url;
      }
    };

    if (supportsViewTransition) {
      // Browser menangani cross-fade antar dokumen secara native & instan
      setTimeout(go, 60);
    } else {
      if (document.body) {
        document.body.classList.add("petgo-transition", "petgo-page-exit");
      }
      setTimeout(go, 150);
    }
  };

  // Biarkan klik link internal berjalan cepat dengan progress bar
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[href]");
    if (!link) return;

    const href = link.getAttribute("href");
    if (
      !href ||
      href.startsWith("#") ||
      href.startsWith("http") ||
      href.startsWith("mailto:") ||
      link.target === "_blank" ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }

    startProgressBar();
    if (!supportsViewTransition) {
      e.preventDefault();
      window.smoothNavigate(href, false);
    }
  });
})();
