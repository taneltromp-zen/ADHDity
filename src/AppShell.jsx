import React, { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, Heart, ArrowRight } from "lucide-react";
import AccessibilityTools from "./AccessibilityTools.jsx";

import { LOGO } from "./brand.js";
const navigation = [
  { href: "/", label: "Meal picker" },
  { href: "/#adhdityPlanner", label: "Saved meals", saved: true },
  { href: "/25-easy-adhd-meals/", label: "Recipes" },
  { href: "/method/", label: "How it works" },
];
function NavLinks({ path }) {
  return (
    <>
      {navigation.map(({ href, label, saved }) => (
        <a
          key={href}
          href={href}
          aria-current={
            !saved &&
            (path === href ||
              (href === "/25-easy-adhd-meals/" &&
                (path.startsWith(href) ||
                  /ingredient-meals|minute-meals|breakfast-ideas|executive-dysfunction/.test(
                    path,
                  ))))
              ? "page"
              : undefined
          }
        >
          {saved && <Heart size={16} aria-hidden="true" />}
          {label}
        </a>
      ))}
      <a
        className="app-premium-link"
        href="/membership-join/"
        aria-current={path.startsWith("/membership") ? "page" : undefined}
      >
        Premium <ArrowUpRight size={15} aria-hidden="true" />
      </a>
    </>
  );
}
export function AppHeader({ path = "/" }) {
  const menuRef = useRef(null);
  useEffect(() => {
    // Close the mobile menu on any press or keyboard focus outside it.
    const closeIfOutside = (event) => {
      const menu = menuRef.current;
      if (menu?.open && !menu.contains(event.target)) menu.open = false;
    };
    document.addEventListener("pointerdown", closeIfOutside);
    document.addEventListener("focusin", closeIfOutside);
    return () => {
      document.removeEventListener("pointerdown", closeIfOutside);
      document.removeEventListener("focusin", closeIfOutside);
    };
  }, []);
  return (
    <header className="sitehead app-header">
      <a className="brand" href="/" aria-label="ADHDity Meal Rescue — home">
        <img src={LOGO} alt="ADHDity Meal Rescue" width="150" height="110" />
      </a>
      <nav className="app-desktop-nav" aria-label="Main navigation">
        <NavLinks path={path} />
      </nav>
      <details
        className="app-mobile-menu"
        ref={menuRef}
        onClick={(event) => {
          // Choosing a link closes the menu (same-page links do not reload).
          if (event.target.closest?.("nav a")) event.currentTarget.open = false;
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.currentTarget.open = false;
            event.currentTarget.querySelector("summary")?.focus();
          }
        }}
      >
        <summary>
          <Menu size={20} aria-hidden="true" /> Menu
        </summary>
        <nav aria-label="Mobile navigation">
          <NavLinks path={path} />
          <a href="/support/">Support</a>
        </nav>
      </details>
    </header>
  );
}
const guides = [
  ["25-easy-adhd-meals", "Easy ADHD meals"],
  ["3-ingredient-meals", "3-ingredient meals"],
  ["5-minute-meals", "5-minute meals"],
  ["adhd-breakfast-ideas", "Breakfast ideas"],
  ["executive-dysfunction-meals", "Low-energy meals"],
];
export function AppFooter() {
  const [status, setStatus] = useState("");
  return (
    <>
      <footer className="footer adhdity-footer app-footer-shell">
        <div className="app-footer-grid">
          <div className="app-footer-story">
            <a className="brand" href="/" aria-label="ADHDity home">
              <img
                src={LOGO}
                alt="ADHDity Meal Rescue"
                width="150"
                height="110"
              />
            </a>
            <p>
              A little less to think about.
              <br />
              One doable meal at a time.
            </p>
            <a className="app-footer-contact" href="mailto:info@adhdity.com">
              info@adhdity.com <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
          <nav
            className="adhdity-footer__nav adhdity-footer__nav--pages"
            aria-label="Meal ideas"
          >
            <h2>Something simple</h2>
            {guides.map(([slug, label]) => (
              <a className="adhdity-footer__link" key={slug} href={`/${slug}/`}>
                {label}
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            ))}
          </nav>
          <nav
            className="adhdity-footer__nav adhdity-footer__nav--main"
            aria-label="About and support"
          >
            <h2>Around ADHDity</h2>
            <a className="adhdity-footer__link" href="/method/">
              How it works
            </a>
            <a className="adhdity-footer__link" href="/about/">
              About
            </a>
            <a className="adhdity-footer__link" href="/support/">
              Support
            </a>
            <a className="adhdity-footer__link" href="/membership-join/">
              Premium
            </a>
            <a className="adhdity-footer__link" href="/rotation/">
              My rotation
            </a>
            <a className="adhdity-footer__link" href="/games/foureyes/" target="_blank" rel="noopener">
              Play Four Eyes
            </a>
            <a className="adhdity-footer__link" href="mailto:info@adhdity.com">
              Contact
            </a>
          </nav>
        </div>
        <div className="app-footer-bottom">
          <p>ADHDity · Practical ideas, not medical advice. Built for low-energy days. Last updated 7 December 2026.</p>
          <section style={{ marginTop: '16px', fontSize: '0.95em' }}>
            <h2>What is ADHDity?</h2>
            <p>ADHDity is a meal finder for low-energy days. Pick one or two foods you already have and get one simple meal idea with short steps. It is built for decision fatigue, including ADHD and autistic users. It is not medical treatment.</p>
            <h3>How do you use it?</h3>
            <ol>
              <li>Choose 1–2 foods from the kitchen list.</li>
              <li>Set how much cooking feels okay (any, 10 minutes, or no heat).</li>
              <li>Get one meal with ingredient amounts and short steps.</li>
            </ol>
            <p>Preferences and saved meals stay on your device. Some planning features are Premium. <a href="https://www.nimh.nih.gov/health/topics/attention-deficit-hyperactivity-disorder-adhd" rel="noopener noreferrer">NIH on ADHD</a>.</p>
          </section>
          <nav className="legal-links" aria-label="Legal information">
            <a href="/privacy/">Privacy</a>
            <a href="/terms/">Terms</a>
            <a href="/storage/">Cookies &amp; storage</a>
          </nav>
        </div>
        <details className="app-share">
          <summary>Share ADHDity</summary>
          <div>
            <a
              href="https://twitter.com/intent/tweet?url=https://adhdity.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              X <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            <a
              href="https://www.facebook.com/sharer/sharer.php?u=https://adhdity.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              Facebook <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            <a
              href="https://www.reddit.com/submit?url=https://adhdity.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              Reddit <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText("https://adhdity.com/");
                  setStatus("Link copied.");
                } catch {
                  setStatus("Copy this address: https://adhdity.com/");
                }
              }}
            >
              Copy site link <ArrowRight size={14} aria-hidden="true" />
            </button>
            <span role="status">{status}</span>
          </div>
        </details>
      </footer>
      <AccessibilityTools />
    </>
  );
}
