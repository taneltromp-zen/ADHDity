import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { LoadingPage, PageLoadBoundary } from "./LoadingPage.jsx";
import { startAnalytics } from "./analytics.js";
import {
  ensureI18n,
  localeFromPath,
  DEFAULT_LOCALE,
} from "./i18n/index.js";
import "./local-fonts-core.css";
import "./local-fonts-extra.css";
import "./ui/tokens.css";
import "./accessibility.css";
import "./ui/modern.css";
import "./styles.css";
import "./legacy.css";
import "./legacy-bridge.css";
import "./pastel-theme.css";
import "./footer-restore.css";
import "./comfort-controls.css";
import "./loading.css";
import "./information-pages.css";
import "./wordpress-tool/portions.css";
import "./wordpress-tool/canvas.css";
import "./wordpress-tool/premium.css";
import "./wordpress-tool/support.css";
import "./wordpress-tool/recipe-card.css";

startAnalytics();

const pathname = window.location.pathname;
const locale = localeFromPath(pathname) ?? DEFAULT_LOCALE;
ensureI18n(locale);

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

if (!container.hasChildNodes()) render(<LoadingPage />);
// Load the translated text first, so the readable prerendered page stays in
// place instead of being replaced by the loading screen.
const catalogs = import("./content/locale-content.js").then((content) =>
  Promise.all([
    content.loadPages(locale),
    content.loadInformationPages(locale),
  ]),
);
Promise.all([import("./App.jsx"), catalogs])
  .then(([module]) =>
    render(React.createElement(module.default, { path: pathname })),
  )
  .catch(() => {
    const Failure = () => {
      throw new Error("Page bundle unavailable");
    };
    render(<Failure />);
  });
