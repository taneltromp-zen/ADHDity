import React, { useEffect, useState } from "react";
import { Check, Heart, CalendarDays, ShoppingBasket } from "lucide-react";
import {
  BUY_URL,
  refreshPremium,
  showPaywall,
  signOutPremium,
} from "./wordpress-tool/premium.js";
import "./wordpress-tool/premium.css";
export default function PremiumPage({ page }) {
  const [active, setActive] = useState(false),
    [status, setStatus] = useState(""),
    [checking, setChecking] = useState(true);
  useEffect(() => {
    let mounted = true;
    const refresh = () =>
      refreshPremium().then((value) => {
        if (mounted) {
          setActive(value);
          setChecking(false);
        }
      });
    refresh();
    window.addEventListener("adhdity-premium-change", refresh);
    return () => {
      mounted = false;
      window.removeEventListener("adhdity-premium-change", refresh);
    };
  }, []);
  const recovery = page.path.includes("password-reset");
  const thanks = page.path.includes("thank-you");
  return (
    <section className="premium-page" aria-busy={checking}>
      <header className="premium-intro">
        <p className="ui-eyebrow">ADHDity Premium</p>
        <h1>
          {active
            ? "Your meal routine, ready."
            : thanks
              ? "Thank you. One more step."
              : recovery
                ? "Find your Premium access."
                : "Less planning. More breathing room."}
        </h1>
        <p>
          {thanks
            ? "Your purchase went through. Enter the access code from your Gumroad receipt to turn Premium on in this browser."
            : "Keep familiar meals close, make a simple plan and take the list with you."}
        </p>
        {thanks && !active && !checking && (
          <button onClick={() => showPaywall("planner")}>
            Activate Premium
          </button>
        )}
      </header>
      {checking ? (
        <p className="premium-checking" role="status">
          Checking this browser’s access…
        </p>
      ) : active ? (
        <>
          <p>Premium is active on this browser.</p>
          <p>
            Your unlimited safe foods, weekly planner and grocery list are
            ready.
          </p>
          <p>
            <a href="/#adhdityPlanner">Open my meal planner</a>
          </p>
          <button
            onClick={async () => {
              try {
                await signOutPremium();
                setActive(false);
              } catch (e) {
                setStatus(e.message);
              }
            }}
          >
            Sign out of Premium
          </button>
        </>
      ) : (
        <>
          <p>
            {recovery
              ? "Your access code is in your Gumroad purchase content. Open your purchase from your receipt or Gumroad library."
              : "Get ADHDity Premium for $5/month through Gumroad, then activate this browser using the access code included with your purchase."}
          </p>
          <ul className="premium-features">
            <li>
              <Heart size={20} aria-hidden="true" />
              <span>
                <strong>Keep your familiar favourites</strong>
                <small>Unlimited saved meals on this browser.</small>
              </span>
              <Check size={18} aria-hidden="true" />
            </li>
            <li>
              <CalendarDays size={20} aria-hidden="true" />
              <span>
                <strong>Make the week a little easier</strong>
                <small>A simple five-day dinner plan.</small>
              </span>
              <Check size={18} aria-hidden="true" />
            </li>
            <li>
              <ShoppingBasket size={20} aria-hidden="true" />
              <span>
                <strong>Leave with a list</strong>
                <small>Copy, share or email your groceries.</small>
              </span>
              <Check size={18} aria-hidden="true" />
            </li>
          </ul>
          <a
            className="adp-pw__buy"
            href={BUY_URL}
            target="_blank"
            rel="noopener"
          >
            Get Premium on Gumroad
          </a>
          <button onClick={() => showPaywall("planner")}>
            Already paid? Activate Premium
          </button>
          <p>
            <a
              href="https://app.gumroad.com/library"
              target="_blank"
              rel="noopener"
            >
              Find my purchase and access code
            </a>
          </p>
          <p>
            Manage or cancel your subscription in Gumroad. Your saved meals stay
            on this device.
          </p>
        </>
      )}
      <p role="status">{status}</p>
    </section>
  );
}
