import { guard, json } from "@/lib/server/auth";
import { clearChat } from "@/lib/server/bridge";
import { db, save } from "@/lib/server/db";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const g = guard(); if ("res" in g) return g.res;
  const u = new URL(req.url); const since = Number(u.searchParams.get("since")) || 0;
  const d = db();
  return json({ events: d.events.filter((e) => e.ts >= since).slice(-500), vitals: d.vitals.filter((v) => v.ts >= since).slice(-1500), chat: d.chat.filter((c) => c.ts >= since).slice(-500) });
}
export async function DELETE(req: Request) {
  const g = guard("owner"); if ("res" in g) return g.res;
  const what = new URL(req.url).searchParams.get("what"); const d = db();
  if (what === "events") d.events = []; else if (what === "vitals") d.vitals = []; else if (what === "chat") clearChat(); else if (what === "all") { d.events = []; d.vitals = []; clearChat(); } else return json({ error: "Unknown target" }, 400);
  save(true); return json({ ok: true });
}
