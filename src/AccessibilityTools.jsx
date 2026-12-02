import React, { useEffect, useState } from "react";
export default function AccessibilityTools() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const sync = () =>
      setReduced(document.documentElement.dataset.lessMotion === "true");
    sync();
    window.addEventListener("adhdity-support-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("adhdity-support-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const toggle = () => {
    const next = !reduced;
    let prefs = {};
    try {
      prefs = JSON.parse(localStorage.getItem("adhdity_support_v1") || "{}");
    } catch {
      /* optional storage */
    }
    try {
      localStorage.setItem(
        "adhdity_support_v1",
        JSON.stringify({ ...prefs, lessMotion: next }),
      );
    } catch {
      /* optional storage */
    }
    document.documentElement.dataset.lessMotion = String(next);
    setReduced(next);
    window.dispatchEvent(new Event("adhdity-support-change"));
  };
  return (
    <aside className="accessibility-tools" aria-label="Accessibility options">
      <div className="accessibility-tools__intro">
        <span className="accessibility-tools__title">Your comfort</span>
        <p>Adjust movement or ask us for help.</p>
      </div>
      <div className="accessibility-tools__actions">
        <button type="button" aria-pressed={reduced} onClick={toggle}>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          >
            <path d="M4 8h10a4 4 0 1 0-4-4M3 12h15a3 3 0 1 1-3 3M5 16h4a3 3 0 1 1-3 3" />
          </svg>
          Reduce movement
          <span className="accessibility-tools__state" aria-hidden="true">
            {reduced ? "On" : "Off"}
          </span>
        </button>
        <a href="mailto:info@adhdity.com">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          >
            <rect x="3" y="5" width="18" height="14" rx="3" />
            <path d="m4 7 8 6 8-6" />
          </svg>
          Accessibility help
        </a>
      </div>
    </aside>
  );
}
