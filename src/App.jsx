import React, { useState, useEffect, useRef } from "react";
import DOMPurify from "dompurify";
import pages from "./pages.json";
import LegacyHome from "./LegacyHome.jsx";
import ReadAloud from "./ReadAloud";
import { AppHeader, AppFooter } from "./AppShell.jsx";
import PremiumPage from "./PremiumPage.jsx";
import { informationPages } from "./information-pages.js";
import PrivacyChoices from "./PrivacyChoices.jsx";
export const canonicalPath = (path) =>
  "/" + path.split("/").filter(Boolean).join("/") + (path === "/" ? "" : "/");
export function resolvePage(path) {
  return [...pages, ...informationPages].find(
    (p) => p.path === canonicalPath(path),
  );
}
function Blocked({ game = false }) {
  return (
    <section className="empty">
      <h1>{game ? "Four Eyes" : "Membership"}</h1>
      <p>
        {game
          ? "The original game code was not included in this migration package."
          : "This feature needs its original membership service and account configuration before it can be restored."}
      </p>
      <p>
        For help, contact{" "}
        <a className="adhdity-footer__link" href="mailto:info@adhdity.com">
          info@adhdity.com
        </a>
        .
      </p>
      <a href="/">Return to meals</a>
    </section>
  );
}
function Content({ page }) {
  const ref = useRef(null),
    [step, setStep] = useState(null),
    [saved, setSaved] = useState(false),
    [status, setStatus] = useState("");
  useEffect(() => {
    try {
      setSaved(
        JSON.parse(localStorage.getItem("adhdity-rotation") || "[]").includes(
          page.path,
        ),
      );
    } catch {
      /* storage unavailable */
    }
  }, [page.path]);
  const click = async (e) => {
    if (e.target.id === "doubleToggle") {
      change(e);
      return;
    }
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "startCookModeBtn") {
      setStep(0);
      return;
    }
    if (b.id === "resetStepsBtn") {
      ref.current
        .querySelectorAll("[data-step]")
        .forEach(
          (n) => (
            n.setAttribute("aria-pressed", "false"),
            n.classList.remove("is-done")
          ),
        );
      return;
    }
    if (b.dataset.step) {
      b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true");
      b.classList.toggle("is-done", b.getAttribute("aria-pressed") === "true");
      return;
    }
    if (b.dataset.target === "copy") {
      try {
        await navigator.clipboard.writeText("https://adhdity.com" + page.path);
        setStatus("Link copied.");
      } catch {
        setStatus("Copy this link: https://adhdity.com" + page.path);
      }
    }
    if (b.dataset.target === "listen") {
      if ("speechSynthesis" in window) {
        speechSynthesis.cancel();
        speechSynthesis.speak(
          new SpeechSynthesisUtterance(ref.current.innerText),
        );
      } else setStatus("Read aloud is unavailable in this browser.");
    }
  };
  const change = (e) => {
    if (e.target.id === "doubleToggle")
      ref.current.querySelectorAll("[data-single]").forEach((n) => {
        n.textContent = e.target.checked ? n.dataset.double : n.dataset.single;
      });
  };
  const save = () => {
    try {
      const old = JSON.parse(localStorage.getItem("adhdity-rotation") || "[]");
      const next = saved
        ? old.filter((x) => x !== page.path)
        : [...old, page.path];
      localStorage.setItem("adhdity-rotation", JSON.stringify(next));
      setSaved(!saved);
    } catch {
      setStatus(
        "Your browser could not save this recipe. You can bookmark the page.",
      );
    }
  };
  // Only build-time sanitized, bundled content is rendered. Remote site_pages HTML is never executed.
  const html =
    typeof window === "undefined"
      ? page.html
      : DOMPurify.sanitize(page.html, {
          ADD_ATTR: ["data-single", "data-double", "data-step", "data-target"],
        });
  return (
    <div
      className={
        "legacy-page " +
        (page.steps.length ? "adhdity-recipe" : page.styleKind || "")
      }
    >
      {
        <ReadAloud
          alignWithTitle
          targetRef={ref}
          kind={page.steps.length ? "recipe" : "seo"}
          resetKey={page.path}
          label={
            page.steps.length ? "Listen to this recipe" : "Listen to this page"
          }
        />
      }
      <article
        ref={ref}
        className="page-content"
        onClick={click}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {page.steps.length > 0 && (
        <div className="recipe-tools">
          <button className="primary" onClick={save}>
            {saved ? "Remove from my rotation" : "Save to my rotation"}
          </button>
          <a className="adhdity-footer__link" href="/rotation/">
            My rotation
          </a>
          <p className="quiet">
            Check ingredient labels for allergens. Refrigerate perishable food
            within 2 hours; reheat leftovers and cook poultry to 74°C / 165°F.
          </p>
        </div>
      )}
      <p role="status">{status}</p>
      {step !== null && (
        <CookMode
          steps={page.steps}
          step={step}
          setStep={setStep}
          title={page.displayTitle || page.title}
        />
      )}
    </div>
  );
}
function CookMode({ steps, step, setStep, title }) {
  const close = useRef(null),
    previous = useRef(null);
  useEffect(() => {
    previous.current = document.activeElement;
    close.current?.focus();
    const listener = (e) => {
      if (e.key === "Escape") setStep(null);
      if (e.key === "Tab") {
        const buttons = [
          ...document.querySelectorAll(".cook-mode button"),
        ].filter((button) => !button.disabled);
        const i = buttons.indexOf(document.activeElement);
        e.preventDefault();
        buttons[
          (i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length
        ]?.focus();
      }
    };
    const hidden = [];
    let branch = close.current?.closest(".cook-backdrop");
    while (branch?.parentElement && branch.parentElement !== document.body) {
      for (const sibling of branch.parentElement.children) {
        if (sibling !== branch && !sibling.inert) {
          sibling.inert = true;
          hidden.push(sibling);
        }
      }
      branch = branch.parentElement;
    }
    document.addEventListener("keydown", listener);
    return () => {
      hidden.forEach((node) => {
        node.inert = false;
      });
      document.removeEventListener("keydown", listener);
      previous.current?.focus();
    };
  }, [setStep]);
  const complete = step === steps.length;
  return (
    <div className="cook-backdrop">
      <section
        className="cook-mode"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cook-title"
      >
        <button ref={close} onClick={() => setStep(null)}>
          Exit cook mode
        </button>
        <h2 id="cook-title">{title.split("|")[0]}</h2>
        <p aria-live="polite">
          {complete
            ? "All done. Time to eat."
            : `Step ${step + 1} of ${steps.length}`}
        </p>
        <p className="cook-instruction">{steps[step]}</p>
        <button disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
          ← Back
        </button>
        <button
          className="primary"
          onClick={() => (complete ? setStep(null) : setStep((s) => s + 1))}
        >
          {complete ? "Finish" : "Done"}
        </button>
      </section>
    </div>
  );
}
function Rotation() {
  const [saved, setSaved] = useState([]);
  useEffect(() => {
    try {
      setSaved(JSON.parse(localStorage.getItem("adhdity-rotation") || "[]"));
    } catch {
      /* no storage */
    }
  }, []);
  return (
    <section className="page-content rotation-page">
      <p className="ui-eyebrow">Recipe bookmarks · on this device</p>
      <h1>My rotation</h1>
      {saved.length ? (
        <ul className="rotation-list">
          {saved.map((path) => (
            <li key={path}>
              <a href={path}>
                {resolvePage(path)?.displayTitle ||
                  resolvePage(path)?.title ||
                  path}
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rotation-empty">
          <h2>A place for the meals you come back to.</h2>
          <p>Save recipes from their pages to keep them here on this device.</p>
          <a className="info-cta" href="/25-easy-adhd-meals/">
            Explore simple recipes
          </a>
          <p>
            Looking for the meals you saved in the picker?{" "}
            <a href="/#adhdityPlanner">Open my safe foods</a>.
          </p>
        </div>
      )}
    </section>
  );
}
export default function App({
  path = typeof window === "undefined" ? "/" : window.location.pathname,
}) {
  const page = resolvePage(path),
    normalized = canonicalPath(path);
  const home = normalized === "/";
  if (home) return <LegacyHome />;
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <AppHeader path={normalized} />
      <div id="main" tabIndex="-1">
        {home ? (
          <LegacyHome />
        ) : (
          <main className="shell content-shell">
            {normalized === "/rotation/" ? (
              <Rotation />
            ) : normalized === "/games/foureyes/" ? (
              <Blocked game />
            ) : page?.blocked ? (
              <PremiumPage page={page} />
            ) : page ? (
              <>
                <Content page={page} />
                {["privacy", "storage"].includes(page.slug) && (
                  <PrivacyChoices />
                )}
              </>
            ) : (
              <section className="empty not-found">
                <img
                  src="/wp-content/uploads/2026/02/brain-e1771768970286.png"
                  alt=""
                  width="140"
                  height="140"
                />
                <p className="ui-eyebrow">Error 404</p>
                <h1>This page isn’t here.</h1>
                <p>The link may be old or mistyped. Your meal picker still works.</p>
                <a className="not-found__cta" href="/">
                  Find a meal
                </a>
                <nav className="not-found__links" aria-label="Popular pages">
                  <a href="/5-minute-meals/">5 minute meals</a>
                  <a href="/25-easy-adhd-meals/">25 easy meals</a>
                  <a href="/method/">How it works</a>
                </nav>
              </section>
            )}
          </main>
        )}
      </div>
      <AppFooter />
    </>
  );
}
