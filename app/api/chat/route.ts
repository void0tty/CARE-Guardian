import { guard, json } from "@/lib/server/auth";
import { db, addChat } from "@/lib/server/db";
import { sayToPatient, clearChat } from "@/lib/server/bridge";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const g = guard(); if ("res" in g) return g.res;
  const n = Math.min(1000, Number(new URL(req.url).searchParams.get("n")) || 200);
  return json({ chat: db().chat.slice(-n) });
}
export async function POST(req: Request) {
  const g = guard("guardian"); if ("res" in g) return g.res;
  const b = await req.json().catch(() => ({}));
  const text = String(b.text || "").trim().slice(0, 500);
  if (!text) return json({ error: "Message is empty" }, 400);
  const r = sayToPatient(text, g.user.name);
  return json({ ok: true, delivered: r.ok, queued: !r.ok, msg: r.msg });
}
export async function DELETE(req: Request) {
  const g = guard("owner"); if ("res" in g) return g.res;
  const f = new URL(req.url).searchParams.get("from") || "all";
  if (!["all", "patient", "ai", "family", "request", "system"].includes(f)) return json({ error: "Unknown sender" }, 400);
  return json({ ok: true, removed: clearChat(f) });
}
void addChat;
export async function PATCH(req: Request) {
  const g = guard("guardian"); if ("res" in g) return g.res;
  const b = await req.json().catch(() => ({}));
  const m = db().chat.find((x) => x.id === b.id);
  if (!m || m.from !== "request") return json({ error: "Not found" }, 404);
  if (b.status === "acknowledged" || b.status === "resolved") { m.status = b.status; const { save, addEvent } = await import("@/lib/server/db"); save(true); addEvent({ type: "request", a: m.text, b: b.status }); }
  return json({ ok: true, msg: m });
}
