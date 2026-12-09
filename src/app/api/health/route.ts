import { connection } from "next/server";
import { hasDb } from "@/lib/db";
import { healthCheck } from "@/lib/orders";
import { latestMigration } from "@/lib/migrations";

export async function GET() {
  await connection();
  if (!hasDb()) return Response.json({ ok: true, db: "not-configured", migration: null, latestMigration, seeded: false });
  try {
    const h = await healthCheck();
    return Response.json({ ok: true, db: "ok", migration: h.migration, latestMigration, seeded: h.seeded });
  } catch (err) {
    console.error("[health]", err instanceof Error ? err.message : err);
    return Response.json({ ok: false, db: "error", migration: null, latestMigration, seeded: false }, { status: 503 });
  }
}
