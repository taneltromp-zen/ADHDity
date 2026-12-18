export const DISCOVERY_AGENTS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "Claude-SearchBot",
  "Claude-User",
];

export function robotsText(production = false) {
  if (!production) return "User-agent: *\nDisallow: /\n";
  // Search and user-directed retrieval are distinct from training crawlers.
  // Preserve the existing wildcard policy; do not infer training preferences.
  return (
    "# Public search and user-requested retrieval\n" +
    DISCOVERY_AGENTS.map((name) => `User-agent: ${name}`).join("\n") +
    "\nAllow: /\n\nUser-agent: *\nAllow: /\n\n" +
    "Sitemap: https://adhdity.com/sitemap.xml\n"
  );
}
