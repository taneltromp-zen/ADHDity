import React, { useEffect } from "react";
import { AppHeader, AppFooter } from "./AppShell.jsx";
import ToolReader from "./ToolReader.jsx";
import template from "./wordpress-tool/home.html?raw";
import { initialHomeMarkup } from "./wordpress-tool/initial-layout.js";
const markup = initialHomeMarkup(template);
import "./wordpress-tool/portions.css";
import "./wordpress-tool/canvas.css";
import "./wordpress-tool/premium.css";
import "./wordpress-tool/support.css";
import "./wordpress-tool/recipe-card.css";

export default function LegacyHome() {
  useEffect(() => {
    import("./wordpress-tool/bootstrap.js")
      .then(({ initializeOriginalTool }) => initializeOriginalTool())
      .catch(() => {
        const grid = document.getElementById("ingredientGrid");
        const status = document.getElementById("selectionInfo");
        if (!status || status.querySelector("button")) return;
        grid?.setAttribute("aria-busy", "false");
        status.textContent = "The meal finder couldn’t load. ";
        const retry = document.createElement("button");
        retry.type = "button";
        retry.textContent = "Try again";
        retry.addEventListener("click", () => window.location.reload());
        status.appendChild(retry);
      });
  }, []);
  // This is audited, bundled owner markup. Database HTML/scripts are never executed.
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <AppHeader path="/" />
      <div dangerouslySetInnerHTML={{ __html: markup }} />
      <ToolReader />
      <AppFooter />
    </>
  );
}
