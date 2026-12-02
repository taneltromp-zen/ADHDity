import React, { useEffect, useState } from "react";
import { ANALYTICS_CHOICE, analyticsAllowed } from "./analytics.js";
export default function PrivacyChoices() {
  const [status, setStatus] = useState("");
  const [clearing, setClearing] = useState(false);
  useEffect(() => {
    try {
      setStatus(
        analyticsAllowed(navigator, localStorage)
          ? "Optional visitor statistics are allowed on this browser."
          : "Optional visitor statistics are off on this browser.",
      );
    } catch {
      setStatus("Browser privacy settings may block statistics.");
    }
  }, []);
  return (
    <section className="privacy-choices" aria-labelledby="privacyChoicesTitle">
      <h2 id="privacyChoicesTitle">Your privacy choices</h2>
      <p>
        Optional visitor statistics do not affect the meal finder or Premium
        access.
      </p>
      <div className="info-actions">
        <button
          type="button"
          onClick={() => {
            try {
              localStorage.setItem(ANALYTICS_CHOICE, "true");
              setStatus("Optional visitor statistics are off on this browser.");
              window.location.reload();
            } catch {
              setStatus(
                "Your browser could not save this choice. Browser privacy controls can also block statistics.",
              );
            }
          }}
        >
          Turn statistics off
        </button>
        <button
          type="button"
          onClick={() => {
            try {
              localStorage.removeItem(ANALYTICS_CHOICE);
              if (!analyticsAllowed(navigator, localStorage)) {
                setStatus("Your browser privacy signal keeps statistics off.");
                return;
              }
              window.location.reload();
            } catch {
              setStatus("Your browser could not save this choice.");
            }
          }}
        >
          Allow statistics
        </button>
      </div>
      <p role="status">{status}</p>
      {!clearing ? (
        <button type="button" onClick={() => setClearing(true)}>
          Clear saved app data…
        </button>
      ) : (
        <div>
          <p>
            <strong>
              Remove saved meals, plans, groceries and notes from this browser?
            </strong>{" "}
            This cannot be undone. Your comfort and statistics preferences will
            stay.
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
                  setStatus(
                    "Saved app data removed from this browser. Your subscription is unchanged.",
                  );
                  setClearing(false);
                } catch {
                  setStatus(
                    "Your browser could not clear all app data. Use your browser’s site-storage settings.",
                  );
                }
              }}
            >
              Yes, remove saved data
            </button>
            <button type="button" onClick={() => setClearing(false)}>
              Keep my data
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
