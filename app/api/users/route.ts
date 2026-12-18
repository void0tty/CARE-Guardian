import { guard, json, pub, createUser, validPassword, validUsername, hashPassword, verifyPassword } from "@/lib/server/auth";
import { db, save, Role } from "@/lib/server/db";
export const dynamic = "force-dynamic";
export async function GET() { const g = guard("guardian"); if ("res" in g) return g.res; return json({ users: db().users.map(pub) }); }
export async function POST(req: Request) {
  const g = guard("owner"); if ("res" in g) return g.res;
  const b = await req.json().catch(() => ({}));
  if (!b.name?.trim()) return json({ error: "Enter a name" }, 400);
  if (!validUsername(b.username)) return json({ error: "Username: 3–40 letters, numbers, . _ -" }, 400);
  if (!validPassword(b.password)) return json({ error: "Password must be at least 8 characters" }, 400);
  if (db().users.some((u) => u.username === String(b.username).toLowerCase())) return json({ error: "Username already taken" }, 409);
  const role: Role = b.role === "owner" || b.role === "viewer" ? b.role : "guardian";
  return json({ user: pub(createUser(b.name, b.username, b.password, role)) });
}
export async function PATCH(req: Request) { // change own password, or owner changes a role
  const g = guard(); if ("res" in g) return g.res;
  const b = await req.json().catch(() => ({}));
  if (b.password !== undefined) {
    if (!validPassword(b.password)) return json({ error: "Password must be at least 8 characters" }, 400);
    const target = b.id && b.id !== g.user.id ? db().users.find((u) => u.id === b.id) : g.user;
    if (!target) return json({ error: "No such user" }, 404);
    if (target.id === g.user.id) { if (!verifyPassword(String(b.current || ""), g.user)) return json({ error: "Current password is wrong" }, 403); }
    else if (g.user.role !== "owner") return json({ error: "Only the owner can reset others" }, 403);
    Object.assign(target, hashPassword(b.password)); save(true); return json({ ok: true });
  }
  if (b.role) {
    if (g.user.role !== "owner") return json({ error: "Only the owner can change roles" }, 403);
    const t = db().users.find((u) => u.id === b.id); if (!t) return json({ error: "No such user" }, 404);
    if (t.role === "owner" && b.role !== "owner" && db().users.filter((u) => u.role === "owner").length < 2) return json({ error: "Keep at least one owner" }, 400);
    t.role = b.role; save(true); return json({ ok: true });
  }
  return json({ error: "Nothing to change" }, 400);
}
export async function DELETE(req: Request) {
  const g = guard("owner"); if ("res" in g) return g.res;
  const id = new URL(req.url).searchParams.get("id");
  const d = db(); const t = d.users.find((u) => u.id === id);
  if (!t) return json({ error: "No such user" }, 404);
  if (t.id === g.user.id) return json({ error: "You cannot delete yourself" }, 400);
  d.users = d.users.filter((u) => u.id !== id); save(true); return json({ ok: true });
}
