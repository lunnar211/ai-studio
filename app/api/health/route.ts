import { NextResponse } from "next/server";
import { dbHealth } from "@/lib/db-provider";

// Public health check: liveness + DB provider label only
// (neon/supabase/postgres/unconfigured). No secrets, hosts,
// credentials or user data — safe to poll from uptime monitors.
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ ok: true, service: "ai-studio", time: new Date().toISOString(), db: dbHealth() });
}
