// Database provider detection for health checks — reports ONLY a
// provider label, never host/credentials/connection string.
// Supabase stays primary (Auth + Postgres); Neon is supported as the
// Prisma Postgres via pooled DATABASE_URL + direct DIRECT_URL
// (migrations). See docs/backend-stack.md.
export type DbProvider = "neon" | "supabase" | "postgres" | "unconfigured";
export function dbProvider(databaseUrl: string | undefined = process.env.DATABASE_URL): DbProvider {
  if (!databaseUrl?.trim()) return "unconfigured";
  let host = "";
  try { host = new URL(databaseUrl).hostname.toLowerCase(); } catch { return "postgres"; }
  if (host.endsWith(".neon.tech")) return "neon";
  if (host.endsWith(".supabase.co") || host.endsWith(".supabase.com") || host.includes("pooler.supabase")) return "supabase";
  return "postgres";
}
export function dbHealth(): { configured: boolean; provider: DbProvider; directConfigured: boolean } {
  return {
    configured: Boolean(process.env.DATABASE_URL?.trim()),
    provider: dbProvider(),
    directConfigured: Boolean(process.env.DIRECT_URL?.trim()),
  };
}
