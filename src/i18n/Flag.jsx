import React from "react";

/** Tiny SVG flags (emoji flags show as letters on Windows). */
export function Flag({ locale }) {
  return (
    <svg
      className="flag"
      width="18"
      height="12"
      viewBox="0 0 60 40"
      aria-hidden="true"
      focusable="false"
    >
      {locale === "en" && (
        <>
          <clipPath id="flag-uk">
            <rect width="60" height="40" />
          </clipPath>
          <g clipPath="url(#flag-uk)">
            <rect width="60" height="40" fill="#012169" />
            <path d="M0 0L60 40M60 0L0 40" stroke="#fff" strokeWidth="8" />
            <path d="M0 0L60 40M60 0L0 40" stroke="#C8102E" strokeWidth="3" />
            <path d="M30 0V40M0 20H60" stroke="#fff" strokeWidth="12" />
            <path d="M30 0V40M0 20H60" stroke="#C8102E" strokeWidth="7" />
          </g>
        </>
      )}
      {locale === "fr" && (
        <>
          <rect width="20" height="40" fill="#002654" />
          <rect x="20" width="20" height="40" fill="#fff" />
          <rect x="40" width="20" height="40" fill="#CE1126" />
        </>
      )}
      {locale === "de" && (
        <>
          <rect width="60" height="13.34" fill="#000" />
          <rect y="13.33" width="60" height="13.34" fill="#DD0000" />
          <rect y="26.66" width="60" height="13.34" fill="#FFCE00" />
        </>
      )}
      {locale === "es" && (
        <>
          <rect width="60" height="40" fill="#AA151B" />
          <rect y="10" width="60" height="20" fill="#F1BF00" />
        </>
      )}
    </svg>
  );
}
