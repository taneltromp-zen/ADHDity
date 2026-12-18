import fs from "node:fs";
const csp =
  "default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self' https://gnqqxtqpsryejvtitwqz.supabase.co; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests";
const headers = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy": csp,
};
fs.writeFileSync(
  "vercel.json",
  JSON.stringify(
    {
      $schema: "https://openapi.vercel.sh/vercel.json",
      framework: "vite",
      buildCommand: "npm run build",
      outputDirectory: "dist",
      cleanUrls: true,
      trailingSlash: true,
      headers: [
        {
          source: "/(.*)",
          headers: Object.entries(headers).map(([key, value]) => ({
            key,
            value,
          })),
        },
        {
          source: "/assets/(.*)",
          headers: [
            {
              key: "Cache-Control",
              value: "public, max-age=31536000, immutable",
            },
          ],
        },
      ],
      redirects: [
        { source: "/tool/", destination: "/", permanent: true },
        { source: "/what-can-i-cook/", destination: "/", permanent: true },
        {
          source: "/easy-adhd-meals/",
          destination: "/25-easy-adhd-meals/",
          permanent: true,
        },
        {
          source: "/easy-adhd-meals/:slug/",
          destination: "/25-easy-adhd-meals/:slug/",
          permanent: true,
        },
      ],
    },
    null,
    2,
  ) + "\n",
);
