import { loadEnv } from "vite";
const env = { ...loadEnv("production", process.cwd(), ""), ...process.env };
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (key && key !== "YOUR_SUPABASE_PUBLISHABLE_KEY") {
  if (env.VITE_SUPABASE_URL !== "https://gnqqxtqpsryejvtitwqz.supabase.co")
    throw Error("Unexpected Supabase project");
  if (key.startsWith("sb_secret_"))
    throw Error("Secret key forbidden in frontend");
  if (key.split(".").length === 3) {
    const payload = JSON.parse(Buffer.from(key.split(".")[1], "base64url"));
    if (payload.role !== "anon")
      throw Error("Only anon or publishable keys are allowed in frontend");
  } else if (!key.startsWith("sb_publishable_"))
    throw Error("Expected Supabase publishable key");
}
for (const [name, value] of Object.entries(env))
  if (
    name.startsWith("VITE_") &&
    name !== "VITE_SUPABASE_PUBLISHABLE_KEY" &&
    (name.match(/secret|password|service_role|token/i) ||
      value.startsWith("sb_secret_"))
  )
    throw Error("Sensitive VITE_ environment variable forbidden");
