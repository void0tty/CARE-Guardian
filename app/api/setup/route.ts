import { db } from "@/lib/server/db";
import { createUser, cookieHeader, makeToken, json, validPassword, validUsername, pub } from "@/lib/server/auth";
export const dynamic = "force-dynamic";
export async function GET() { return json({ needsSetup: db().users.length === 0 }); }
export async function POST(req: Request) {
  if (db().users.length > 0) return json({ error: "Setup already done" }, 409);
  const b = await req.json().catch(() => ({}));
  if (!b.name?.trim()) return json({ error: "Enter your name" }, 400);
  if (!validUsername(b.username)) return json({ error: "Username: 3–40 letters, numbers, . _ -" }, 400);
  if (!validPassword(b.password)) return json({ error: "Password must be at least 8 characters" }, 400);
  const u = createUser(b.name, b.username, b.password, "owner");
  return json({ user: pub(u) }, 200, { "set-cookie": cookieHeader(makeToken(u.id)) });
}
