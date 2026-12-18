import React from "react";
import { useTranslation } from "react-i18next";
import i18n, {
  localeFromPath,
  localePath,
  DEFAULT_LOCALE,
} from "./i18n/index.js";

export function LoadingPage() {
  const { t } = useTranslation();
  return (
    <main
      className="page-loading"
      aria-busy="true"
      aria-label={t("loading.busyAria")}
    >
      <p role="status">{t("loading.status")}</p>
      <div aria-hidden="true" className="page-loading__bones">
        <div className="skeleton skeleton--title" />
        <div className="skeleton skeleton--subtitle" />
        <div className="skeleton skeleton--body" />
        <div className="skeleton skeleton--line" />
        <div className="skeleton skeleton--line" />
      </div>
    </main>
  );
}

export class PageLoadBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    const locale =
      (typeof window !== "undefined"
        ? localeFromPath(window.location.pathname)
        : null) ?? DEFAULT_LOCALE;
    return this.state.failed ? (
      <main className="page-loading">
        <h1>{i18n.t("loading.failedTitle")}</h1>
        <p>{i18n.t("loading.failedBody")}</p>
        <button type="button" onClick={() => window.location.reload()}>
          {i18n.t("common.tryAgain")}
        </button>
        <a href={localePath(locale, "/")}>{i18n.t("loading.returnFinder")}</a>
      </main>
    ) : (
      this.props.children
    );
  }
}