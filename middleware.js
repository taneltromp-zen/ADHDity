/**
 * 1) Locale redirect: English by default; fr/de/es from cookie, browser, or IP.
 * 2) Markdown content negotiation for AI agents.
 */
import { next } from "@vercel/functions";
import {
  isLikelyBot,
  localeCookie,
  parseCookie,
  preferLocale,
  REDIRECT_LOCALES,
} from "./src/i18n/prefer-locale.js";

export const config = {
  runtime: "nodejs",
  matcher: [
    "/",
    "/fr",
    "/fr/",
    "/de",
    "/de/",
    "/es",
    "/es/",
    "/((?!assets/|api/|wp-content/|favicon|apple-touch|robots\\.txt|sitemap\\.xml|llms\\.txt|index\\.md|404\\.md|.*\\.[a-zA-Z0-9]+$).*)",
  ],
};

const HOME_PATHS = new Set(["/", "/fr", "/fr/", "/de", "/de/", "/es", "/es/"]);
const LOCALE_COOKIE = "adhdity-locale";

function wantsMarkdown(accept) {
  if (!accept) return false;
  for (const part of accept.split(",")) {
    const [type, ...params] = part.trim().split(";");
    if (type.trim().toLowerCase() !== "text/markdown") continue;
    const q = params
      .map((p) => p.trim())
      .find((p) => p.toLowerCase().startsWith("q="));
    if (q && Number(q.slice(2)) === 0) return false;
    return true;
  }
  return false;
}

function markdownResponse(body, status = 200) {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Vary: "Accept",
      "Cache-Control": "public, max-age=0, must-revalidate",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function readPublicMarkdown(request, file) {
  const upstream = await fetch(new URL(`/${file}`, request.url), {
    headers: {
      Accept: "text/plain",
      "x-md-negotiate": "1",
    },
  });
  if (!upstream.ok) return null;
  return upstream.text();
}

function continueWithCookie(value) {
  const response = next();
  response.headers.append("Set-Cookie", localeCookie(value));
  response.headers.append("Vary", "Accept-Language");
  return response;
}

export default async function middleware(request) {
  if (request.headers.get("x-md-negotiate") === "1") return;

  const url = new URL(request.url);
  const accept = request.headers.get("accept");
  const cookieHeader = request.headers.get("cookie");
  const saved = parseCookie(cookieHeader, LOCALE_COOKIE);
  const bot = isLikelyBot(request.headers.get("user-agent"));

  if (
    (request.method === "GET" || request.method === "HEAD") &&
    !wantsMarkdown(accept) &&
    !bot
  ) {
    // Visiting /fr|/de|/es directly: remember that explicit choice.
    const pathLocale = REDIRECT_LOCALES.find(
      (code) => url.pathname === `/${code}` || url.pathname === `/${code}/`,
    );
    if (pathLocale && saved !== pathLocale) {
      return continueWithCookie(pathLocale);
    }

    // English homepage: redirect only when browser or IP clearly wants fr/de/es.
    if (url.pathname === "/") {
      const preferred = preferLocale({
        saved,
        acceptLanguage: request.headers.get("accept-language"),
        country: request.headers.get("x-vercel-ip-country"),
      });

      if (REDIRECT_LOCALES.includes(preferred)) {
        const destination = new URL(`/${preferred}/`, url);
        destination.search = url.search;
        return new Response(null, {
          status: 302,
          headers: {
            Location: destination.pathname + destination.search,
            "Set-Cookie": localeCookie(preferred),
            Vary: "Accept-Language",
            "Cache-Control": "private, no-store",
          },
        });
      }

      // English: remember so a later IP change does not bounce the visitor.
      if (!saved) return continueWithCookie("en");
    }
  }

  if (request.method !== "GET" && request.method !== "HEAD") return;
  if (!wantsMarkdown(accept)) return;

  const { pathname } = url;

  if (HOME_PATHS.has(pathname)) {
    const body = await readPublicMarkdown(request, "index.md");
    if (body) return markdownResponse(body, 200);
    return;
  }

  const probe = await fetch(request.url, {
    method: "GET",
    redirect: "manual",
    headers: {
      Accept: "text/html",
      "x-md-negotiate": "1",
      "User-Agent": "adhdity-markdown-probe",
    },
  });

  if (probe.status === 404) {
    const body = await readPublicMarkdown(request, "404.md");
    if (body) return markdownResponse(body, 404);
    return markdownResponse(
      "# Page not found\n\nSee https://adhdity.com/llms.txt and https://adhdity.com/sitemap.xml.\n",
      404,
    );
  }
}
