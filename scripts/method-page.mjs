import { METHOD_INTRO, MEAL_HELP } from "./meal-help.mjs";
export const METHOD_PAGE = `<div class="method-guide">
<header class="method-hero"><p class="info-eyebrow">How Meal Rescue works</p>
<h1>A meal that fits your energy today.</h1>
<p class="info-lead">Start with what you have. Choose how much cooking feels doable. Get one idea, without a long list to sort through.</p>
<a class="info-cta" href="/#ingredientGrid">Find a meal →</a>
<a class="method-quiet-link" href="#energy-labels">What do the energy labels mean?</a></header>
<section aria-labelledby="method-start"><h2 id="method-start">From “what can I eat?” to a next step</h2>
<ol class="method-flow"><li><strong>Choose 1–2 foods</strong><span>Pick from the foods in the meal finder. One is enough.</span></li><li><strong>Make it doable</strong><span>Try No heat, 10 min max or Fewer dishes. These filters are optional.</span></li><li><strong>Try one idea</strong><span>Check everything you need, then follow the steps. Another idea is always available.</span></li></ol></section>
<section aria-labelledby="energy-labels"><p class="info-eyebrow">A guide, not a grade</p><h2 id="energy-labels">What do the brain labels mean?</h2>
<p>Recipes are grouped by steps, dishes and preparation. Choose the level that feels manageable; it is not a measure of your ability or a clinical assessment.</p>
<div class="method-levels"><article><span class="method-tag">Least effort</span><h3>Full Shutdown</h3><p>For the days when even starting feels like a lot.</p><ul><li>Very few steps and dishes</li><li>Short preparation</li><li>Simple techniques</li></ul></article>
<article><span class="method-tag">A little cooking</span><h3>Running on Fumes</h3><p>A simple meal when you have a little energy left.</p><ul><li>A few more steps</li><li>A little more washing-up</li><li>Manageable preparation</li></ul></article>
<article><span class="method-tag">More capacity</span><h3>Low but Functional</h3><p>For a day when a little extra preparation feels okay.</p><ul><li>More steps may be involved</li><li>More preparation is okay</li><li>Still everyday cooking</li></ul></article></div></section>
<aside class="method-note"><h2>Your familiar foods count</h2><p>Save an idea you like, add a texture or serving note, and use “Use my saved meals first” next time. Your preferred brands, textures and ways of serving food are personal; you do not need to change them to use the app.</p></aside>
${METHOD_INTRO}<p class="method-limits">Time and cleanup labels are estimates. Check ingredient lists and packaging, allergens and food safety before starting. Recipe ideas are practical guidance, not medical advice.</p>
${MEAL_HELP}<div class="method-end"><h2>One small decision is enough.</h2><p>You can start with a single food you already have.</p><a class="info-cta" href="/#ingredientGrid">Choose my foods →</a></div></div>`;
