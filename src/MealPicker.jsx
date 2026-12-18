import React, { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import fallback from "./recipes-fallback.json";
import { normalize, validateRecipes, nextRecipe, readList } from "./data";
import IngredientTool from "./IngredientTool";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const client =
  url && key && key !== "YOUR_SUPABASE_PUBLISHABLE_KEY"
    ? createClient(url, key, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      })
    : null;
const modes = [
  {
    score: 3,
    title: "Full Shutdown",
    subtitle: "Almost no brain left",
    emoji: "🪫",
  },
  {
    score: 2,
    title: "Running on Fumes",
    subtitle: "Keep it easy",
    emoji: "🔋",
  },
  {
    score: 1,
    title: "Low but Functional",
    subtitle: "A bit of energy",
    emoji: "🌱",
  },
];
export function Recipe({ r, onAdd, variant = "" }) {
  return (
    <article className={"recipe ar-card " + variant}>
      <div className="recipe-top">
        <span className="dish-emoji" aria-hidden="true">
          {r.emoji}
        </span>
        <span className="pill">{r.category}</span>
      </div>
      <h3 className="meal-name ar-card-title">{r.name}</h3>
      <div className="metrics">
        <span>⏱ {r.prepMin} min prep</span>
        <span>📋 {r.steps} steps</span>
        <span>🍽 {r.dishes} dishes</span>
      </div>
      {r.cookMin > 0 && <p className="quiet">+ {r.cookMin} min cooking</p>}
      {r.adhdNote && <p className="note">{r.adhdNote}</p>}
      <details>
        <summary>Ingredients & steps</summary>
        <h4>Ingredients</h4>
        <ul>
          {r.ingredients.map((v, i) => (
            <li key={i}>{v}</li>
          ))}
        </ul>
        <h4>How to make it</h4>
        <ol>
          {r.instructions.map((v, i) => (
            <li key={i}>{v}</li>
          ))}
        </ol>
        {r.tip && <p className="tip">Tip: {r.tip}</p>}
      </details>
      <button className="soft-btn" onClick={() => onAdd(r)}>
        + Add ingredients to grocery list
      </button>
    </article>
  );
}
export default function MealPicker() {
  const [recipes, setRecipes] = useState(fallback.map(normalize));
  const [source, setSource] = useState("offline");
  const [error, setError] = useState("");
  const [mode, setMode] = useState(null),
    [view, setView] = useState("pick"),
    [selected, setSelected] = useState(null),
    [excluded, setExcluded] = useState([]);
  const [search, setSearch] = useState(""),
    [type, setType] = useState("all"),
    [maxSteps, setMaxSteps] = useState(10),
    [maxDishes, setMaxDishes] = useState(5),
    [maxPrep, setMaxPrep] = useState(60);
  const [gluten, setGluten] = useState(false),
    [lactose, setLactose] = useState(false),
    [grocery, setGrocery] = useState(readList);
  useEffect(() => {
    if (!client) return;
    let live = true;
    client
      .from("recipes")
      .select("*")
      .order("id")
      .then(({ data, error }) => {
        if (!live) return;
        if (error) {
          setError(
            "Recipes are temporarily unavailable. Saved recipes are still ready.",
          );
          return;
        }
        try {
          setRecipes(validateRecipes(data));
          setSource("supabase");
        } catch {
          setError(
            "Recipe data is unavailable. Saved recipes are still available.",
          );
        }
      })
      .catch(() => {
        if (live)
          setError(
            "Recipe data is unavailable. Saved recipes are still available.",
          );
      });
    return () => {
      live = false;
    };
  }, []);
  const filtered = useMemo(
    () =>
      recipes.filter(
        (r) =>
          (mode === null || r.badBrainScore >= mode) &&
          (type === "all" || r.type === type) &&
          r.steps <= maxSteps &&
          r.dishes <= maxDishes &&
          r.prepMin <= maxPrep &&
          (!gluten || r.glutenFree) &&
          (!lactose || r.lactoseFree) &&
          r.name.toLowerCase().includes(search.toLowerCase()),
      ),
    [
      recipes,
      mode,
      type,
      maxSteps,
      maxDishes,
      maxPrep,
      gluten,
      lactose,
      search,
    ],
  );
  useEffect(() => {
    setSelected(null);
    setExcluded([]);
  }, [mode, type, maxSteps, maxDishes, maxPrep, gluten, lactose, search]);
  const pick = () => {
    const chosen = nextRecipe(filtered, excluded, selected?.id);
    setSelected(chosen);
    if (chosen)
      setExcluded((old) =>
        old.length >= filtered.length ? [chosen.id] : [...old, chosen.id],
      );
    setView("pick");
  };
  useEffect(() => {
    try {
      localStorage.setItem("adhdity-grocery", JSON.stringify(grocery));
    } catch {
      /* Storage may be blocked. */
    }
  }, [grocery]);
  const add = (r) =>
    setGrocery((old) => [...new Set([...old, ...r.ingredients])]);
  const reset = () => {
    setMode(null);
    setSearch("");
    setType("all");
    setMaxSteps(10);
    setMaxDishes(5);
    setMaxPrep(60);
    setGluten(false);
    setLactose(false);
    setSelected(null);
    setExcluded([]);
  };
  const copy = async () => {
    const s = grocery.map((i) => "• " + i).join("\n");
    try {
      await navigator.clipboard.writeText(s);
    } catch {
      window.prompt("Copy your grocery list:", s);
    }
  };
  return (
    <>
      <main className="shell migrated-home">
        <IngredientTool recipes={recipes} onAdd={add} />
        <div className="adhdity-recipes">
          <section className="hero ar-hero" id="meal-picker">
            <div className="kicker ar-kicker">
              Cooking shouldn't require executive function.
            </div>
            <h2 className="ar-title">
              What do I eat when my brain is <em>offline?</em>
            </h2>
            <p className="intro ar-sub">
              Pick how your brain feels. We'll shrink the choices to something
              you can actually make.
            </p>
            <div className="mode-grid ar-statebar">
              {modes.map((m) => (
                <button
                  key={m.score}
                  className={
                    "mode ar-statebtn " + (mode === m.score ? "active" : "")
                  }
                  data-state={m.score}
                  aria-pressed={mode === m.score}
                  onClick={() => {
                    setMode(m.score);
                    setView("pick");
                  }}
                >
                  <span className="mode-emoji ar-icon">{m.emoji}</span>
                  <span className="ar-state-copy">
                    <strong>{m.title}</strong>
                    <small>{m.subtitle}</small>
                  </span>
                </button>
              ))}
            </div>
            <div className="hero-actions">
              <button
                className="primary"
                disabled={!filtered.length}
                onClick={pick}
              >
                {selected ? "Another one ↻" : "Pick one for me →"}
              </button>
              <button
                className="text-btn"
                onClick={() => {
                  setView("browse");
                  document
                    .getElementById("recipes")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Browse all recipes →
              </button>
            </div>
            <p className="quiet">
              {filtered.length} of {recipes.length} recipes match{" "}
              {"· " +
                (source === "supabase" ? "30 recipes ready" : "Saved recipes")}
            </p>
            {error && (
              <p role="status" className="warning">
                {error}
              </p>
            )}
          </section>
          <section className="workarea ar-wrap" id="recipes">
            <aside className="filters ar-panel">
              <div className="filterhead">
                <h2>🎛️ Make it easier</h2>
                <button className="text-btn" onClick={reset}>
                  Reset
                </button>
              </div>
              <label className="label">
                Search
                <input
                  type="search"
                  placeholder="Meal name…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
              <label className="label">
                Meal type
                <select value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="all">Everything</option>
                  <option value="meat">Meat</option>
                  <option value="vegan">Vegan</option>
                </select>
              </label>
              <label className="label">
                Max steps <strong>{maxSteps}</strong>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={maxSteps}
                  onChange={(e) => setMaxSteps(+e.target.value)}
                />
              </label>
              <label className="label">
                Max dishes <strong>{maxDishes}</strong>
                <input
                  type="range"
                  min="0"
                  max="5"
                  value={maxDishes}
                  onChange={(e) => setMaxDishes(+e.target.value)}
                />
              </label>
              <label className="label">
                Max prep time <strong>{maxPrep} min</strong>
                <input
                  type="range"
                  min="1"
                  max="60"
                  value={maxPrep}
                  onChange={(e) => setMaxPrep(+e.target.value)}
                />
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={gluten}
                  onChange={(e) => setGluten(e.target.checked)}
                />{" "}
                Gluten-free
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={lactose}
                  onChange={(e) => setLactose(e.target.checked)}
                />{" "}
                Lactose-free
              </label>
            </aside>
            <div className="results">
              <div className="results-header">
                <h2>
                  {view === "browse"
                    ? "All matching recipes"
                    : "Your next meal"}
                </h2>
                <div className="tabs">
                  <button
                    className={view === "pick" ? "tab chosen" : "tab"}
                    onClick={() => setView("pick")}
                  >
                    Just one
                  </button>
                  <button
                    className={view === "browse" ? "tab chosen" : "tab"}
                    onClick={() => setView("browse")}
                  >
                    Browse list
                  </button>
                </div>
              </div>
              {!filtered.length ? (
                <div className="empty">
                  <h3>Nothing matches those filters.</h3>
                  <p>Loosen a slider. Or order food. Both count.</p>
                  <button className="primary" onClick={reset}>
                    Reset filters
                  </button>
                </div>
              ) : view === "browse" ? (
                <div className="cards ar-grid">
                  {filtered.map((r) => (
                    <Recipe key={r.id} r={r} onAdd={add} />
                  ))}
                </div>
              ) : selected && filtered.some((r) => r.id === selected.id) ? (
                <div className="one">
                  <Recipe r={selected} onAdd={add} />
                  <button className="primary" onClick={pick}>
                    Another one ↻
                  </button>
                </div>
              ) : (
                <div className="empty">
                  <p className="big-emoji">🥣</p>
                  <h3>One meal. Not thirty decisions.</h3>
                  <p>Press the button and we'll choose from your filters.</p>
                  <button className="primary" onClick={pick}>
                    Pick a meal →
                  </button>
                </div>
              )}
            </div>
          </section>
          <section className="grocery" id="grocery">
            <div>
              <h2>🛒 Grocery list</h2>
              <p>One less thing to remember. Add ingredients from any meal.</p>
            </div>
            <div className="grocery-box">
              {grocery.length ? (
                <>
                  <ul>
                    {grocery.map((i) => (
                      <li key={i}>
                        {i}{" "}
                        <button
                          className="text-btn"
                          aria-label={"Remove " + i}
                          onClick={() =>
                            setGrocery((old) => old.filter((v) => v !== i))
                          }
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="grocery-actions">
                    <button className="primary" onClick={copy}>
                      Copy list
                    </button>
                    <button className="soft-btn" onClick={() => setGrocery([])}>
                      Clear
                    </button>
                  </div>
                </>
              ) : (
                <p className="quiet">
                  Empty for now. Add ingredients from a recipe above.
                </p>
              )}
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
