(() => {
  "use strict";

  // Run in the head so navigation never paints the other theme first.
  const key = "illinis.theme";
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const color = document.querySelector('meta[name="theme-color"]');
  const dayColor = color.content;
  let button;
  let preference;
  function restore() {
    try { preference = localStorage.getItem(key); } catch { /* Keep the in-page choice. */ }
    apply();
  }
  function apply() {
    const dark = preference ? preference === "dark" : system.matches;
    root.dataset.theme = dark ? "dark" : "light";
    color.content = dark ? "#1b1a31" : dayColor;
    if (button) button.setAttribute("aria-pressed", String(dark));
  }
  restore();
  system.addEventListener("change", apply);
  window.addEventListener("storage", event => {
    if (event.key === key || event.key === null) restore();
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted) restore();
  });

  document.addEventListener("DOMContentLoaded", () => {
    const labels = {
      en: "Dark mode", "pt-BR": "Modo escuro", "es-ES": "Modo oscuro",
      "fr-FR": "Mode sombre", "ja-JP": "ダークモード",
    };
    button = document.createElement("button");
    button.type = "button";
    button.className = "theme-toggle";
    button.translate = false;
    button.innerHTML = `
      <svg viewBox="0 0 28 28" width="26" height="26" aria-hidden="true"
           stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <g class="moon-icon">
          <path fill="#ffd77a" d="M12 3a11 11 0 1 0 13 13A10 10 0 0 1 12 3Z"/>
          <path fill="currentColor" stroke="none" d="M20 2Q21 7 25 7Q21 8 20 12Q19 8 15 7Q19 7 20 2"/>
        </g>
        <g class="day-icon">
          <circle cx="14" cy="14" r="6" fill="#ffc668"/>
          <path d="M14 2v2m0 20v2M2 14h2m20 0h2M5.5 5.5 7 7m14 14 1.5 1.5M5.5 22.5 7 21M21 7l1.5-1.5"/>
        </g>
      </svg>`;
    function label() {
      button.title = labels[root.lang] || labels.en;
      button.setAttribute("aria-label", button.title);
    }
    button.addEventListener("click", () => {
      // A second click can arrive before the first snapshot has finished.
      preference = (preference || root.dataset.theme) === "dark" ? "light" : "dark";
      try { localStorage.setItem(key, preference); } catch { /* Storage may be disabled. */ }
      if (reducedMotion.matches || document.querySelector(".stage[data-phase]")) {
        apply();
      } else if (document.startViewTransition) {
        // Crossfade the whole scene, including gradients and SVG palettes.
        const transition = document.startViewTransition(apply);
        // A rapid second click can skip the first animation. Its update still runs.
        transition.ready.catch(() => {});
      } else {
        apply();
        document.body.animate?.([{ opacity: .45 }, { opacity: 1 }], { duration: 360, easing: "ease-out" });
      }
    });
    document.addEventListener("pio:language", label);
    label();
    apply();
    document.querySelector(".site-options").prepend(button);
  });
})();
