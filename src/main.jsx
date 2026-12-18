import {
  localeFromPath,
  rememberLocale,
  stripLocale,
  maybeRedirectToPreferredLocale,
} from "./i18n/path.js";

// Critical homepage shell only — React stays deferred until interaction.
import "./local-fonts-core.css";
import "./ui/tokens.css";
import "./accessibility.css";
import "./ui/modern.css";
import "./ui/mascots-extra.css";
import "./ui/home-v4.css";
import "./ui/site-v4.css";
import "./recipe-filters.js";
import "./styles.css";
import "./legacy.css";
import "./legacy-bridge.css";
import "./pastel-theme.css";
import "./footer-restore.css";
// Footer, legal links and "Your comfort" bar are in the prerendered HTML,
// so their styles must load with the shell, not after the first tap.
import "./comfort-controls.css";
import "./information-pages.css";
import "./wordpress-tool/portions.css";
import "./wordpress-tool/canvas.css";

document.documentElement.classList.add("modern-ui");

function isHomePath(pathname) {
  return stripLocale(pathname) === "/";
}

if (maybeRedirectToPreferredLocale()) {
  /* navigation in progress */
} else {
  const pathname = window.location.pathname;
  const pathLocale = localeFromPath(pathname);
  if (pathLocale) rememberLocale(pathLocale);

  try {
    document.documentElement.dataset.lessMotion = String(
      JSON.parse(localStorage.getItem("adhdity_support_v1") || "{}")
        .lessMotion === true,
    );
  } catch {
    document.documentElement.dataset.lessMotion = "false";
  }

  if (isHomePath(pathname)) {
    document.documentElement.classList.add("wordpress-home");
    document.body.classList.add("elementor-kit-6");

    let started = false;
    const rememberPending = (event) => {
      const target = event?.target;
      if (!target || typeof target.closest !== "function") return;
      // Only capture activate gestures (not Tab focus moves).
      if (
        event.type === "keydown" &&
        event.key !== "Enter" &&
        event.key !== " "
      ) {
        return;
      }
      const ing = target.closest(".ing-btn[data-id]");
      if (ing?.dataset?.id) {
        window.__ADHDITY_PENDING_ACTION__ = {
          type: "ingredient",
          id: ing.dataset.id,
        };
        return;
      }
      if (target.closest("#nothingBtn")) {
        window.__ADHDITY_PENDING_ACTION__ = { type: "nothing" };
        return;
      }
      if (target.closest("#cookBtn")) {
        window.__ADHDITY_PENDING_ACTION__ = { type: "cook" };
      }
    };
    const startHome = (event) => {
      if (started) return;
      started = true;
      rememberPending(event);
      document.removeEventListener("pointerdown", startHome, true);
      document.removeEventListener("keydown", startHome, true);
      void import("./home-client.jsx");
    };

    // Prerendered HTML is usable without React. Defer hydrate until the
    // first real gesture so Lighthouse TBT stays low (no idle/timer boot).
    document.addEventListener("pointerdown", startHome, {
      once: true,
      passive: true,
      capture: true,
    });
    document.addEventListener("keydown", startHome, {
      once: true,
      capture: true,
    });

    // Local vite / missing prerender: boot immediately.
    if (!document.getElementById("root")?.hasChildNodes()) startHome();
    // "Saved meals" link opens the planner: boot now so it can be shown.
    if (location.hash === "#adhdityPlanner") startHome();
  } else {
    void import("./app-client.jsx");
  }
}
