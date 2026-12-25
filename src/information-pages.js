const email = '<a href="mailto:info@adhdity.com">info@adhdity.com</a>';
const page = (slug, title, description, html) => ({
  path: `/${slug}/`,
  slug,
  title: `${title} | ADHDity`,
  displayTitle: title,
  description,
  html: html.replace(
    /<h1>(.*?)<\/h1>/,
    '<div class="page-title-row"><h1>$1</h1><div class="page-title-actions"></div></div>',
  ),
  steps: [],
  ingredients: [],
  styleKind: "information-page",
});
const informationPages = [
  page(
    "privacy",
    "Privacy",
    "How ADHDity handles saved meals, browser storage, visitor statistics, Premium access and privacy requests. Manage your analytics preference here.",
    `
<p class="info-eyebrow">Your information</p><h1>Privacy, in plain language</h1>
<p class="info-lead">Your saved meals and personal notes stay in this browser. Visitor statistics help us understand which pages are useful.</p>
<p class="info-date">Updated November 9, 2026 · Contact: ${email}</p>
<nav class="info-jumps" aria-label="Privacy sections"><a href="#saved-data">Saved data</a><a href="#statistics">Visitor statistics</a><a href="#privacy-rights">Your choices</a></nav>
<h2 id="saved-data">What stays on your device</h2>
<p>The app stores saved meals, meal plans, grocery lists, portion choices, comfort preferences and texture notes in browser storage. Cooking progress may also be kept for the current browser session. This information is not uploaded to our recipe database or sent as analytics events. Avoid putting sensitive information in personal notes on a shared device.</p>
<p>Browser storage is not an account backup. Clearing it, changing browser or using another device can remove your saved information. See <a href="/storage/">Cookies &amp; storage</a> for the details.</p>
<h2 id="statistics">Visitor statistics</h2>
<p>We use Vercel Web Analytics for aggregate visitor and page-view counts, popular pages, referral sources, approximate location, browser and device statistics. This integration does not use analytics cookies, track you across websites or send your ingredient selections, saved meals, notes, timers or Premium access code.</p>
<p>Page-view URLs are restricted to known public routes; query strings and fragments are removed before sending. Vercel processes incoming requests to produce aggregate statistics and uses a temporary request-derived visitor identifier that is discarded after 24 hours. Visitor counts are estimates, not a permanent count of individual people. Learn more in <a href="https://vercel.com/docs/analytics/privacy-policy" rel="noopener noreferrer">Vercel’s analytics privacy documentation</a>.</p>
<p>You can turn off optional visitor statistics below. The app also skips analytics when your browser sends Global Privacy Control or Do Not Track. We have not added advertising pixels or session-replay recording to the app.</p>
<h2>Hosting, recipes, payments and messages</h2>
<p>Vercel hosts the app and Supabase serves public recipe data. Requests to these services include network information such as IP address, browser details, request path and time, which providers may process in operational and security logs. We do not promise that server requests are anonymous.</p>
<p>Premium access uses a secure, HTTP-only cookie that expires after 30 days unless you sign out sooner. Access-code verification takes place on the server. The app does not collect card details. Checkout, billing and purchase information are handled separately by <a href="https://gumroad.com/privacy" rel="noopener noreferrer">Gumroad</a>. Please read the checkout terms before buying.</p>
<p>If you email us, we receive your address and message to respond. Domain and email services remain at Zone.ee. External sharing links contact the selected service when you follow them; those services have their own privacy policies.</p>
<h2>How information is used and kept</h2>
<p>Request information supports delivery, reliability and abuse prevention; messages support your inquiry; optional aggregate statistics support improvements. Local data stays until you remove it or your browser clears it. Provider log retention follows the relevant service settings and policies; the 24-hour analytics identifier limit does not describe the retention of aggregate reports or hosting logs.</p>
<p>Service providers may process data in countries other than your own, including the United States. We do not add advertising sales or cross-site targeted advertising to this app.</p>
<h2 id="privacy-rights">Your choices and requests</h2>
<p>Use the controls below to stop optional statistics or remove local app data. For questions, access, correction or deletion requests about information you have sent us, contact ${email}. Rights depend on the law that applies to you and the operator. Where applicable, they may include access, correction, deletion, restriction, objection, portability and a complaint to a data-protection authority. We cannot retrieve local-only notes from your device.</p>
<p>This is a general cooking tool, not a service designed to collect children’s personal information. Parents should supervise children’s cooking and purchases. If you believe a child has sent us personal information, contact us.</p>
<h2>Changes</h2><p>We update this page when the app’s data handling changes and show the update date above. Material changes will also be highlighted in the app.</p>`,
  ),
  page(
    "terms",
    "Terms of use",
    "Terms for using ADHDity’s meal ideas, cooking tools and optional Premium features, including food safety, local saves, payments and support.",
    `
<p class="info-eyebrow">Using ADHDity</p><h1>Terms of use</h1>
<p class="info-lead">Practical meal ideas for the energy you have today. Please use them with your own food needs and kitchen safety in mind.</p>
<p class="info-date">Updated November 9, 2026 · Questions: ${email}</p>
<h2>The service</h2><p>These terms cover the ADHDity website and cooking tools. The basic meal finder can be used without an account. Optional Premium features are described before purchase. If these terms do not work for you, please stop using the service. These terms do not remove mandatory consumer or privacy rights.</p>
<h2>Food, health and safety</h2><p>Recipes, cooking times, serving sizes and cleanup estimates are general guidance. ADHDity does not provide medical, nutritional or allergy advice, diagnose conditions, or guarantee a meal is suitable for any person. Familiar or “safe” foods mean your own preferences; they do not mean allergen-free or medically safe.</p>
<p>Check packaging, allergens, ingredient condition, cooking instructions and safe internal temperatures. Adapt instructions to your appliance and portion size. A timer signals elapsed time; it cannot establish that food is safe to eat. Children need appropriate adult supervision. Ask a qualified professional about medical or dietary needs.</p>
<h2>Premium and payments</h2><p>Read the price, billing interval, renewal, cancellation and refund information shown by Gumroad at checkout before purchasing. Gumroad handles checkout and payment records under its own <a href="https://gumroad.com/terms" rel="noopener noreferrer">terms</a>. Use your purchase receipt and Gumroad subscription controls to manage billing. For access problems, contact ${email}; do not send card details or passwords.</p>
<p>Premium access in this app uses purchase-code verification and a browser session. It does not provide cloud backup of saved meals or plans. Do not share access codes publicly or attempt to bypass access controls.</p>
<h2>Saved information and availability</h2><p>Meal saves, plans, preferences and notes are stored locally in your browser. They can be lost when storage is cleared or devices change. Save a separate copy of information you need to keep. We work to maintain the service, but availability and uninterrupted operation are not guaranteed. Features may change; purchased rights and applicable law still apply.</p>
<h2>Reasonable use and content</h2><p>You may use the app for personal cooking and share links to public pages. Do not interfere with the service, misuse another person’s access, or use it unlawfully. ADHDity branding, original writing and software remain subject to their owners’ rights; third-party assets and software retain their respective licenses. These terms do not restrict rights provided by law.</p>
<h2>Problems and changes</h2><p>Report inaccurate recipes, accessibility problems or billing-access issues to ${email}. We may update these terms and will show the date above. Any limitations in these terms apply only to the extent permitted by applicable law.</p>
<p>See also <a href="/privacy/">Privacy</a> and <a href="/storage/">Cookies &amp; storage</a>.</p>`,
  ),
  page(
    "storage",
    "Cookies & storage",
    "Understand ADHDity’s browser saves, Premium session cookie and cookieless visitor statistics. Control optional statistics and clear local app data.",
    `
<p class="info-eyebrow">On this browser</p><h1>Cookies &amp; storage</h1>
<p class="info-lead">Your meals and preferences stay on this device. You choose what to keep.</p>
<p class="info-date">Updated November 9, 2026</p>
<h2>What we store</h2><dl class="storage-list">
<dt>Meals, plans and groceries</dt><dd>Local storage keeps the meals you save, your weekly plan, pantry and checked grocery items until you remove them or clear browser storage.</dd>
<dt>Comfort, portions and texture notes</dt><dd>Local storage remembers choices you make in the app. Notes stay in this browser; they are not sent to analytics.</dd>
<dt>Cooking progress</dt><dd>Session storage can remember your place in a recipe during the current browser session.</dd>
<dt>Premium access</dt><dd>A secure HTTP-only cookie, <code>__Host-adhdity-premium</code>, remembers verified access for up to 30 days. Signing out removes this cookie.</dd>
<dt>Visitor-statistics preference</dt><dd>Local storage remembers if you turn optional statistics off. Statistics themselves use Vercel’s cookieless analytics, not a tracking cookie.</dd></dl>
<h2>Your controls</h2><p>Blocking storage may prevent saves and preferences from working. Clearing app data below removes ADHDity meal saves, plans, groceries, notes, portion choices and cooking progress on this browser. It keeps your comfort and visitor-statistics preferences and does not cancel a paid subscription. Use Premium’s sign-out control to end access, and Gumroad to manage billing.</p>
<p>Read more about hosting, payments, messages and your rights in <a href="/privacy/">Privacy</a>.</p>`,
  ),
  page(
    "accessibility",
    "Accessibility",
    "How to use ADHDity’s accessibility features: skip links, keyboard access, reduce movement, listen aloud, language switching, and how to report barriers.",
    `
<p class="info-eyebrow">Using ADHDity</p><h1>Accessibility</h1>
<p class="info-lead">ADHDity is built to work with keyboard, screen readers, browser zoom and reduced motion. This page explains the built-in features and how to ask for help.</p>
<p class="info-date">Updated December 25, 2026 · Contact: ${email}</p>
<nav class="info-jumps" aria-label="Accessibility sections"><a href="#features">Features</a><a href="#standards">Standards</a><a href="#feedback">Feedback</a></nav>
<h2 id="features">Accessibility features</h2>
<ul>
<li><strong>Skip to content</strong> — Press Tab on any page to reveal a “Skip to content” link that moves focus past the header into the main area.</li>
<li><strong>Keyboard</strong> — Menus, meal picking, cook mode and Premium dialogs are usable with Tab, Enter/Space and Escape. Focus is highlighted with a visible outline.</li>
<li><strong>Reduce movement</strong> — In the footer “Your comfort” panel, turn on Reduce movement to stop decorative motion and GIFs. The site also respects your system’s reduce-motion preference.</li>
<li><strong>Listen</strong> — On recipe and reading pages, use Listen to hear the page read aloud with your browser’s speech settings.</li>
<li><strong>Language</strong> — Use the language control in the header to switch between English, French, German and Spanish. The page language attribute updates with your choice.</li>
<li><strong>Text size</strong> — Zoom with your browser or device settings. The layout is meant to remain usable at 200% zoom and on narrow screens.</li>
<li><strong>Site map</strong> — Every public page is listed on the <a href="/sitemap/">site map</a>, as a second way to find content besides the main menu.</li>
</ul>
<h2 id="standards">Standards we aim for</h2>
<p>We aim to meet <abbr title="Web Content Accessibility Guidelines">WCAG</abbr> 2.2 Level AA and related European accessibility expectations for public web content. Some older decorative styles are still being improved. Known limits may include third-party checkout pages (Gumroad) and browser speech-synthesis quality, which vary by device.</p>
<h2 id="feedback">Tell us about barriers</h2>
<p>If something is hard to use with assistive technology, keyboard, or low vision, email ${email} with the page URL and what you were trying to do. We use that feedback to prioritise fixes.</p>
<p>See also <a href="/privacy/">Privacy</a>, <a href="/terms/">Terms of use</a> and the <a href="/sitemap/">site map</a>.</p>`,
  ),
];

export default informationPages;
