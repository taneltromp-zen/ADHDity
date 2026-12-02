import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import LegacyHome from "./LegacyHome.jsx";
import { LoadingPage, PageLoadBoundary } from "./LoadingPage.jsx";
import { startAnalytics } from "./analytics.js";
import "./local-fonts.css";
import "./styles.css";
import "./legacy.css";
import "./legacy-bridge.css";
import "./accessibility.css";
import "./pastel-theme.css";
import "./footer-restore.css";
import "./comfort-controls.css";
import "./loading.css";
import "./information-pages.css";
import "./ui/tokens.css";
import "./ui/modern.css";
startAnalytics();
document.documentElement.classList.add("modern-ui");
try {
  document.documentElement.dataset.lessMotion = String(
    JSON.parse(localStorage.getItem("adhdity_support_v1") || "{}")
      .lessMotion === true,
  );
} catch {
  /* Storage optional. */
}
if (window.location.pathname === "/") {
  document.documentElement.classList.add("wordpress-home");
  document.body.classList.add("elementor-kit-6");
}
const container = document.getElementById("root");
let clientRoot;
function render(page) {
  const tree = (
    <React.StrictMode>
      <PageLoadBoundary>{page}</PageLoadBoundary>
    </React.StrictMode>
  );
  if (!clientRoot && container.hasChildNodes()) {
    clientRoot = hydrateRoot(container, tree);
  } else {
    clientRoot ||= createRoot(container);
    clientRoot.render(tree);
  }
}
if (window.location.pathname === "/") {
  render(<LegacyHome />);
} else {
  // Keep the prerendered page visible and preserve keyboard focus while the
  // editorial bundle arrives. A skeleton is only needed without initial HTML.
  if (!container.hasChildNodes()) render(<LoadingPage />);
  import("./App.jsx")
    .then((module) => render(React.createElement(module.default)))
    .catch(() => {
      const Failure = () => {
        throw new Error("Page bundle unavailable");
      };
      render(<Failure />);
    });
}
