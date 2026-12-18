import { guard, json } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const g = guard(); if ("res" in g) return g.res;
  const q = (new URL(req.url).searchParams.get("q") || "").trim().toLowerCase();
  if (q.length < 2) return json({ chat: [], events: [], users: [], contacts: [] });
  const d = db();
  const hit = (s?: string) => !!s && s.toLowerCase().includes(q);
  return json({
    chat: d.chat.filter((m) => hit(m.text)).slice(-8).reverse(),
    events: d.events.filter((e) => hit(e.type) || hit(e.a) || hit(e.b)).slice(-6).reverse(),
    users: d.users.filter((u) => hit(u.name) || hit(u.username)).map((u) => ({ id: u.id, name: u.name, role: u.role })),
    contacts: d.settings.contacts.filter((c) => hit(c.name) || hit(c.relation) || hit(c.phone)),
  });
}
