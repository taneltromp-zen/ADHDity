import {
  COOKIE,
  cookie,
  signSession,
  validCode,
  validSession,
} from "../server/premium-session.js";
function send(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Vary", "Cookie");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.end(JSON.stringify(data));
}
export default async function premium(req, res) {
  const secret = process.env.PREMIUM_SESSION_SECRET;
  if (
    !secret ||
    secret.length < 32 ||
    !/^[a-f0-9]{64}$/.test(process.env.PREMIUM_ACCESS_CODE_SHA256 || "")
  )
    return send(res, 503, {
      error:
        "Premium activation is temporarily unavailable. Please try again later.",
    });
  const value = (req.headers.cookie || "")
    .split(";")
    .map((v) => v.trim())
    .find((v) => v.startsWith(COOKIE + "="))
    ?.slice(COOKIE.length + 1);
  if (req.method === "GET")
    return send(res, 200, { premium: validSession(value, secret) });
  if (!["POST", "DELETE"].includes(req.method)) {
    res.setHeader("Allow", "GET, POST, DELETE");
    return send(res, 405, { error: "Method not allowed." });
  }
  const allowed = [
    "https://adhdity.com",
    "https://www.adhdity.com",
    process.env.VERCEL_URL && "https://" + process.env.VERCEL_URL,
  ];
  if (process.env.NODE_ENV !== "production")
    allowed.push("http://127.0.0.1:4173");
  if (
    !req.headers.origin ||
    !allowed.filter(Boolean).includes(req.headers.origin) ||
    req.headers["sec-fetch-site"] === "cross-site"
  )
    return send(res, 403, { error: "Open this form on ADHDity to continue." });
  if (req.method === "DELETE") {
    res.setHeader("Set-Cookie", cookie("", 0));
    return send(res, 200, { premium: false });
  }
  if (
    req.headers["content-type"]?.split(";", 1)[0].trim().toLowerCase() !==
    "application/json"
  )
    return send(res, 415, { error: "JSON required." });
  const declaredLength = Number(req.headers["content-length"]);
  if (Number.isFinite(declaredLength) && declaredLength > 2048)
    return send(res, 413, { error: "Request too large." });
  try {
    let body = req.body;
    if (body === undefined) {
      const chunks = [];
      let bytes = 0;
      for await (const part of req) {
        const chunk = Buffer.isBuffer(part) ? part : Buffer.from(part);
        bytes += chunk.length;
        if (bytes > 2048)
          return send(res, 413, { error: "Request too large." });
        chunks.push(chunk);
      }
      body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    }
    if (typeof body === "string") {
      if (Buffer.byteLength(body) > 2048)
        return send(res, 413, { error: "Request too large." });
      body = JSON.parse(body);
    }
    // Vercel may already have parsed JSON; apply the same limit in that path.
    if (Buffer.byteLength(JSON.stringify(body) || "") > 2048)
      return send(res, 413, { error: "Request too large." });
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      typeof body.code !== "string" ||
      Object.keys(body).some((key) => key !== "code")
    )
      return send(res, 400, {
        error: "Enter your Premium access code and try again.",
      });
    if (!validCode(body?.code, process.env.PREMIUM_ACCESS_CODE_SHA256))
      return send(res, 401, {
        error:
          "That access code is not correct. Use the code in your Gumroad purchase content.",
      });
    res.setHeader("Set-Cookie", cookie(signSession(secret)));
    return send(res, 200, { premium: true });
  } catch {
    return send(res, 400, {
      error: "Enter your Premium access code and try again.",
    });
  }
}
