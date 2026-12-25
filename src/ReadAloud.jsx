import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
const preferred = [
  "Grandpa (English (UK))",
  "Grandpa",
  "Daniel (Enhanced)",
  "Daniel (Premium)",
  "Arthur",
  "Daniel",
  "Google UK English Male",
  "Ralph",
  "Oliver",
  "Alex",
];
function voice() {
  const voices = window.speechSynthesis.getVoices();
  const lang = (
    document.documentElement.lang ||
    window.__ADHDITY_LOCALE__ ||
    "en"
  ).split("-")[0];
  const langRe = new RegExp("^" + lang, "i");
  if (lang !== "en") {
    return (
      voices.find((v) => langRe.test(v.lang) && /female|google/i.test(v.name)) ||
      voices.find((v) => langRe.test(v.lang)) ||
      voices.find((v) => /^en/i.test(v.lang))
    );
  }
  return (
    preferred
      .map((p) =>
        voices.find((v) => v.name.startsWith(p) && /^en/i.test(v.lang)),
      )
      .find(Boolean) ||
    voices.find((v) => /^en-GB/i.test(v.lang)) ||
    voices.find((v) => /^en/i.test(v.lang))
  );
}
function queueFor(root, kind) {
  if (!root) return [];
  if (kind === "meal")
    root.querySelectorAll("details").forEach((d) => {
      d.open = true;
    });
  const selectors =
    kind === "tool" && root.querySelector(".focus-cooking")
      ? ".adhdity-step.is-start .adhdity-step__text,.adhdity-step.is-active .adhdity-step__text"
      : kind === "recipe"
        ? ".adhdity-recipe__eyebrow,h1,.adhdity-meta,.adhdity-recipe__desc,#ingredientList li,.adhdity-step:not(.is-done) .adhdity-step__text,details[open] li,details[open] p"
        : kind === "seo"
          ? "h1,h2,h3,p,article li,details summary"
          : kind === "tool"
            ? ".meal-name,.rc-desc,.rc-chip,.quick-meta__text,.card-tag,.adh-por-list li,.recipe-extras strong,.recipe-extras li,.recipe-extras p,.item-name,.adhdity-step:not(.is-done) .adhdity-step__text,.tip-text,.brain-reason"
            : ".meal-name,.metrics span,.note,details h4,details li,.tip";
  return [...root.querySelectorAll(selectors)]
    .map((el) => ({
      el,
      text: (el.matches(".adhdity-meta")
        ? [...el.children].map((n) => n.textContent).join(": ")
        : el.textContent
      )
        .replace(/\s+/g, " ")
        .replace(/•/g, ",")
        .replace(/→/g, "")
        .trim(),
    }))
    .filter((item) => item.text.length > 2);
}
export default function ReadAloud({
  targetRef,
  kind = "recipe",
  resetKey,
  label,
  alignWithTitle = false,
}) {
  const { t } = useTranslation();
  const listenLabel = label ?? t("listen.recipe");
  const [titleSlot, setTitleSlot] = useState(null);
  useEffect(() => {
    setTitleSlot(
      alignWithTitle
        ? targetRef.current?.querySelector(".page-title-actions")
        : null,
    );
  }, [alignWithTitle, targetRef, resetKey]);
  const [reading, setReading] = useState(false),
    [continuing, setContinuing] = useState(false),
    [gnomeClosed, setGnomeClosed] = useState(false),
    [error, setError] = useState(""),
    [available, setAvailable] = useState(true);
  const listenButton = useRef(null);
  const engine = useRef({
    active: false,
    generation: 0,
    queue: [],
    index: 0,
    current: null,
    utterance: null,
    timer: null,
  });
  const clear = () => {
    const e = engine.current;
    e.current?.classList.remove("adhdity-reading");
    e.current = null;
  };
  const stop = (natural = false) => {
    const e = engine.current;
    e.generation++;
    e.active = false;
    clearTimeout(e.timer);
    window.speechSynthesis?.cancel();
    clear();
    setReading(false);
    setContinuing(!natural && e.queue.length > 0);
    if (natural) {
      e.queue = [];
      e.index = 0;
    }
  };
  const segment = () => {
    const e = engine.current;
    if (!e.active) return;
    if (e.index >= e.queue.length) {
      stop(true);
      return;
    }
    const item = e.queue[e.index];
    clear();
    e.current = item.el;
    item.el.classList.add("adhdity-reading");
    item.el.scrollIntoView({
      behavior:
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        document.documentElement.dataset.lessMotion === "true"
          ? "auto"
          : "smooth",
      block: "center",
    });
    const localeLang = (
      document.documentElement.lang ||
      window.__ADHDITY_LOCALE__ ||
      "en"
    ).split("-")[0];
    const utterance = new SpeechSynthesisUtterance(item.text);
    const v = voice();
    if (v) {
      utterance.voice = v;
      utterance.lang = v.lang;
    } else {
      utterance.lang =
        { fr: "fr-FR", de: "de-DE", es: "es-ES" }[localeLang] || "en-GB";
    }
    utterance.rate = v?.name.startsWith("Google")
      ? 0.75
      : v?.name.startsWith("Grandpa")
        ? 0.85
        : 0.88;
    utterance.pitch = v?.name.startsWith("Google")
      ? 0.6
      : v?.name.startsWith("Grandpa")
        ? 0.9
        : 0.85;
    const generation = e.generation;
    utterance.onend = () => {
      if (engine.current.generation === generation && engine.current.active) {
        engine.current.index++;
        segment();
      }
    };
    utterance.onerror = (event) => {
      if (engine.current.generation !== generation) return;
      if (!["canceled", "interrupted"].includes(event.error)) {
        stop(true);
        setError(t("listen.errorStart"));
      }
    };
    e.utterance = utterance;
    window.speechSynthesis.speak(utterance);
  };
  const start = () => {
    setError("");
    if (!window.speechSynthesis) {
      setAvailable(false);
      setError(t("listen.unavailable"));
      return;
    }
    const e = engine.current;
    if (e.active) {
      stop();
      return;
    }
    if (!e.queue.length) {
      e.queue = queueFor(targetRef.current, kind);
      e.index = 0;
    }
    if (!e.queue.length) return;
    e.generation++;
    e.active = true;
    setReading(true);
    setGnomeClosed(false);
    setContinuing(false);
    e.timer = setTimeout(segment, 120);
  };
  useEffect(() => {
    setAvailable("speechSynthesis" in window);
    const e = engine.current;
    const visibility = () => {
      if (e.active) {
        if (document.hidden) window.speechSynthesis?.pause();
        else window.speechSynthesis?.resume();
      }
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      e.generation++;
      e.active = false;
      clearTimeout(e.timer);
      e.current?.classList.remove("adhdity-reading");
      window.speechSynthesis?.cancel();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  useEffect(() => {
    const e = engine.current;
    e.generation++;
    e.active = false;
    clearTimeout(e.timer);
    e.current?.classList.remove("adhdity-reading");
    window.speechSynthesis?.cancel();
    e.queue = [];
    e.index = 0;
    setReading(false);
    setContinuing(false);
  }, [resetKey]);
  const controls = (
    <>
      <div className="reader-controls">
        <button
          ref={listenButton}
          className={"adhdity-listen-btn " + (reading ? "is-active" : "")}
          type="button"
          aria-label={
            reading
              ? t("listen.stopAria")
              : continuing
                ? t("listen.continue")
                : listenLabel
          }
          aria-pressed={reading}
          disabled={!available}
          onClick={start}
        >
          <span aria-hidden="true">{reading ? "◼" : "🔊"}</span>
          <span className="adhdity-listen-btn__label">
            {reading
              ? t("listen.stop")
              : continuing
                ? t("listen.continue")
                : t("listen.listen")}
          </span>
        </button>
      </div>
      {/* In body: a transformed or animated card would trap position: fixed */}
      {reading &&
        !gnomeClosed &&
        createPortal(
          <div className="adhdity-gnome-container is-speaking">
            <img
              src="/wp-content/themes/twentytwentyfive/img/gnome.gif"
              className="adhdity-gnome-img"
              alt=""
            />
            <div className="adhdity-gnome-mouth is-talking" />
            <button
              type="button"
              className="adhdity-gnome-close"
              aria-label={t("listen.closeGnome")}
              onClick={() => {
                setGnomeClosed(true);
                listenButton.current?.focus({ preventScroll: true });
              }}
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>,
          document.body,
        )}
      <p role="status" className={error ? undefined : "ar-sr-only"}>
        {error}
      </p>
    </>
  );
  return alignWithTitle
    ? titleSlot
      ? createPortal(controls, titleSlot)
      : null
    : controls;
}
