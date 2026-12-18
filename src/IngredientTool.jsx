import React, { useState, useRef } from "react";
import { ingredientMatches, nextRecipe } from "./data";
import { Recipe } from "./MealPicker";
import ReadAloud from "./ReadAloud";
const foods = [
  ["eggs", "🥚"],
  ["bread", "🍞"],
  ["cheese", "🧀"],
  ["rice", "🍚"],
  ["pasta", "🍝"],
  ["beans", "🫘"],
  ["chicken", "🍗"],
  ["tortilla", "🌯"],
  ["yogurt", "🥣"],
  ["banana", "🍌"],
  ["potato", "🥔"],
  ["tomato", "🍅"],
  ["oats", "🌾"],
  ["peanut butter", "🥜"],
];
export default function IngredientTool({ recipes, onAdd }) {
  const resultRef = useRef(null);
  const [selected, setSelected] = useState([]),
    [result, setResult] = useState(null),
    [searched, setSearched] = useState(false),
    [rescue, setRescue] = useState(false);
  const toggle = (food) => {
    setSelected((a) =>
      a.includes(food)
        ? a.filter((x) => x !== food)
        : a.length < 2
          ? [...a, food]
          : a,
    );
    setResult(null);
    setSearched(false);
  };
  const find = () => {
    setResult(
      nextRecipe(
        recipes.filter((r) => ingredientMatches(r, selected)),
        [],
        result?.id,
      ),
    );
    setSearched(true);
  };
  return (
    <section
      className="adhdity-tool ingredient-tool"
      aria-labelledby="dinner-title"
    >
      <div className="app">
        <header className="header">
          <img
            className="tool-logo"
            src="/wp-content/uploads/2026/03/mealresuce_logo1-1.png"
            alt="ADHDity Meal Rescue"
          />
          <h1 id="dinner-title">Dinner, decided.</h1>
          <p>Tap 1–2 foods you have. Get one easy meal.</p>
        </header>
        <div className="ingredients-grid">
          {foods.map(([f, emoji]) => (
            <button
              key={f}
              className={"ing-btn " + (selected.includes(f) ? "selected" : "")}
              aria-label={f}
              aria-pressed={selected.includes(f)}
              disabled={selected.length === 2 && !selected.includes(f)}
              onClick={() => toggle(f)}
            >
              <span className="emoji" aria-hidden="true">
                {emoji}
              </span>
              <span className="label">{f}</span>
              <span className="check" aria-hidden="true">
                ✓
              </span>
            </button>
          ))}
        </div>
        <p className="selection-info" aria-live="polite">
          {selected.length ? (
            <>
              <span>{selected.length}</span> of 2 foods selected
            </>
          ) : (
            "Choose one or two foods to start."
          )}
        </p>
        <div className="tool-actions">
          <button
            className="cta-btn"
            disabled={!selected.length}
            onClick={find}
          >
            {result ? "Another one ↻" : "Find my meal"}
          </button>
          <button
            className={"clear-btn " + (selected.length ? "visible" : "")}
            onClick={() => {
              setSelected([]);
              setResult(null);
              setSearched(false);
            }}
          >
            Clear all
          </button>
          <button
            className={"nothing-btn " + (rescue ? "active" : "")}
            onClick={() => setRescue((v) => !v)}
            aria-expanded={rescue}
          >
            <span className="nothing-emoji" aria-hidden="true">
              🫠
            </span>
            <span>
              <span className="nothing-text">Nothing useful?</span>
              <span className="nothing-sub">Grocery rescue</span>
            </span>
          </button>
        </div>
        {rescue && (
          <aside className="rescue grocery-card">
            <h2>Grocery rescue</h2>
            <p>
              Bread, eggs, canned beans, rice and frozen vegetables make a
              simple starting list. Check local prices and allergens.
            </p>
            <button
              className="soft-btn"
              onClick={() =>
                onAdd({
                  ingredients: [
                    "Bread",
                    "Eggs",
                    "Canned beans",
                    "Rice",
                    "Frozen vegetables",
                  ],
                })
              }
            >
              Add rescue ingredients
            </button>
          </aside>
        )}
        <div
          ref={resultRef}
          className="result-area"
          id="resultArea"
          aria-live="polite"
        >
          {result ? (
            <Recipe r={result} onAdd={onAdd} variant="result-card" />
          ) : searched ? (
            <p>
              No saved meal matches both foods. Try one ingredient or browse the
              meals below.
            </p>
          ) : null}
        </div>
        {result && (
          <ReadAloud
            targetRef={resultRef}
            kind="meal"
            resetKey={result.id}
            label="Listen to this meal"
          />
        )}
      </div>
    </section>
  );
}
