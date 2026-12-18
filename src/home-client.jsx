import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import LegacyHome from "./LegacyHome.jsx";
import { PageLoadBoundary } from "./LoadingPage.jsx";
import { startAnalytics } from "./analytics.js";
import {
  ensureI18n,
  localeFromPath,
  DEFAULT_LOCALE,
} from "./i18n/index.js";
import "./local-fonts-extra.css";
import "./ui/mascot-motion.css";
import "./comfort-controls.css";
import "./loading.css";
import "./information-pages.css";
import "./wordpress-tool/premium.css";
import "./wordpress-tool/support.css";
import "./wordpress-tool/recipe-card.css";

const pathname = window.location.pathname;
const locale = localeFromPath(pathname) ?? DEFAULT_LOCALE;
ensureI18n(locale);

const container = document.getElementById("root");
const tree = (
  <React.StrictMode>
    <PageLoadBoundary>
      <LegacyHome locale={locale} />
    </PageLoadBoundary>
  </React.StrictMode>
);

if (container?.hasChildNodes()) {
  hydrateRoot(container, tree);
} else {
  createRoot(container).render(tree);
}

window.setTimeout(() => startAnalytics(), 500);
