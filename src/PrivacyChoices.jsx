import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ANALYTICS_CHOICE, analyticsAllowed } from "./analytics.js";

export default function PrivacyChoices() {
  const { t } = useTranslation();
  const [status, setStatus] = useState("");
  const [clearing, setClearing] = useState(false);
  useEffect(() => {
    try {
      setStatus(
        analyticsAllowed(navigator, localStorage)
          ? t("privacy.statsOn")
          : t("privacy.statsOff"),
      );
    } catch {
      setStatus(t("privacy.statsBlocked"));
    }
  }, [t]);
  return (
    <section className="privacy-choices" aria-labelledby="privacyChoicesTitle">
      <h2 id="privacyChoicesTitle">{t("privacy.title")}</h2>
      <p>{t("privacy.intro")}</p>
      <div className="info-actions">
        <button
          type="button"
          onClick={() => {
            try {
              localStorage.setItem(ANALYTICS_CHOICE, "true");
              setStatus(t("privacy.statsOff"));
              window.location.reload();
            } catch {
              setStatus(t("privacy.choiceSaveFailed"));
            }
          }}
        >
          {t("privacy.turnOff")}
        </button>
        <button
          type="button"
          onClick={() => {
            try {
              localStorage.removeItem(ANALYTICS_CHOICE);
              if (!analyticsAllowed(navigator, localStorage)) {
                setStatus(t("privacy.signalKeepsOff"));
                return;
              }
              window.location.reload();
            } catch {
              setStatus(t("privacy.choiceSaveFailedShort"));
            }
          }}
        >
          {t("privacy.allow")}
        </button>
      </div>
      <p role="status">{status}</p>
      {!clearing ? (
        <button type="button" onClick={() => setClearing(true)}>
          {t("privacy.clearPrompt")}
        </button>
      ) : (
        <div>
          <p>
            <strong>{t("privacy.clearConfirmTitle")}</strong>{" "}
            {t("privacy.clearConfirmBody")}
          </p>
          <div className="info-actions">
            <button
              type="button"
              onClick={() => {
                try {
                  for (const key of [
                    "adhdity_planner_v1",
                    "adhdity_meal_notes_v1",
                    "adhdity_people",
                    "adhdity-rotation",
                    "adhdity-grocery",
                  ])
                    localStorage.removeItem(key);
                  sessionStorage.removeItem("adhdity_cook_resume_v1");
                  setStatus(t("privacy.cleared"));
                  setClearing(false);
                } catch {
                  setStatus(t("privacy.clearFailed"));
                }
              }}
            >
              {t("privacy.clearYes")}
            </button>
            <button type="button" onClick={() => setClearing(false)}>
              {t("privacy.clearKeep")}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}