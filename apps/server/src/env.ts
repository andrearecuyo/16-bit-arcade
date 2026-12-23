import { existsSync } from "node:fs";
for (const f of [".env", "../../.env"]) if (existsSync(f)) { process.loadEnvFile(f); break; }

const s = (k: string) => (process.env[k] ?? "").trim();
export const env = {
  port: Number(s("PORT")) || 2567,
  supabaseUrl: s("SUPABASE_URL").replace(/\/$/, ""),
  supabaseServiceKey: s("SUPABASE_SERVICE_ROLE_KEY"),
  /** Comma separated. Entries may start with "*." to allow preview deployments. Empty = any origin (development). */
  origins: s("ALLOWED_ORIGINS").split(",").map((o) => o.trim().replace(/\/$/, "")).filter(Boolean),
  production: s("NODE_ENV") === "production",
};
export function originAllowed(origin: string | null | undefined): boolean {
  if (!env.origins.length || !origin) return true;
  return env.origins.some((o) => o === origin || (o.includes("*.") && origin.startsWith("https://") && origin.endsWith(o.slice(o.indexOf("*.") + 1))));
}
