import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import ReadAloud from "./ReadAloud.jsx";

export default function ToolReader() {
  const { t } = useTranslation();
  const targetRef = useRef(null);
  const [result, setResult] = useState({
    visible: false,
    revision: 0,
    focus: false,
  });
  useEffect(() => {
    const area = document.getElementById("resultArea");
    if (!area) return;
    targetRef.current = area;
    const update = () =>
      setResult((previous) => ({
        visible: Boolean(area.querySelector(".result-card,.grocery-card")),
        revision: previous.revision + 1,
        focus: Boolean(area.querySelector(".focus-cooking")),
        slot: area.querySelector(".recipe-listen-slot"),
      }));
    const observer = new MutationObserver(update);
    observer.observe(area, { childList: true });
    update();
    window.addEventListener("adhdity-reading-context", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("adhdity-reading-context", update);
    };
  }, []);
  const controls = result.visible ? (
    <ReadAloud
      targetRef={targetRef}
      kind="tool"
      resetKey={result.revision}
      label={result.focus ? t("listen.step") : t("listen.meal")}
    />
  ) : null;
  return result.slot && controls
    ? createPortal(controls, result.slot)
    : controls;
}
