import { guard, json } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const g = guard(); if ("res" in g) return g.res;
  const since = Number(new URL(req.url).searchParams.get("since")) || Date.now() - 24 * 3600e3;
  return json({ trail: db().gps.filter((p) => p.ts >= since).slice(-1500) });
}
export async function DELETE() { const g = guard("owner"); if ("res" in g) return g.res; db().gps.length = 0; const { save } = await import("@/lib/server/db"); save(true); return json({ ok: true }); }
