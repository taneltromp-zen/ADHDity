import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
export const COOKIE = "__Host-adhdity-premium";
export const MAX_AGE = 60 * 60 * 24 * 30;
const digest = (value) => createHash("sha256").update(String(value)).digest();
export function validCode(code, hash) {
  return (
    typeof code === "string" &&
    code.length > 0 &&
    code.length <= 256 &&
    /^[a-f0-9]{64}$/.test(hash || "") &&
    timingSafeEqual(digest(code), Buffer.from(hash, "hex"))
  );
}
export function signSession(secret, now = Date.now()) {
  const body = Buffer.from(
    JSON.stringify({
      exp: Math.floor(now / 1000) + MAX_AGE,
      nonce: randomBytes(16).toString("hex"),
    }),
  ).toString("base64url");
  return (
    body + "." + createHmac("sha256", secret).update(body).digest("base64url")
  );
}
export function validSession(value, secret, now = Date.now()) {
  try {
    if (!secret || !value || value.length > 1024) return false;
    const [body, signature, ...extra] = value.split(".");
    if (extra.length || !signature) return false;
    const expected = createHmac("sha256", secret).update(body).digest();
    const actual = Buffer.from(signature, "base64url");
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
      return false;
    const data = JSON.parse(Buffer.from(body, "base64url"));
    return (
      Number.isInteger(data.exp) &&
      data.exp > Math.floor(now / 1000) &&
      data.exp <= Math.floor(now / 1000) + MAX_AGE
    );
  } catch {
    return false;
  }
}
export function cookie(value, maxAge = MAX_AGE) {
  return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}
