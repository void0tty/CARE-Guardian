import { db, save } from "@/lib/server/db";
import { verifyPassword, cookieHeader, makeToken, json, throttled, noteFail, clearFails, pub } from "@/lib/server/auth";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const username = String(b.username || "").trim().toLowerCase();
  const ip = req.headers.get("x-forwarded-for") || "local";
  const key = ip + "|" + username;
  const wait = throttled(key);
  if (wait) return json({ error: `Too many attempts. Try again in ${wait}s` }, 429);
  const u = db().users.find((x) => x.username === username);
  // always run a hash to keep timing similar
  const ok = u ? verifyPassword(String(b.password || ""), u) : (verifyPassword("x", { salt: "00", hash: "00".repeat(64) }), false);
  if (!u || !ok) { noteFail(key); return json({ error: "Wrong username or password" }, 401); }
  clearFails(key);
  u.lastLogin = Date.now(); save();
  return json({ user: pub(u) }, 200, { "set-cookie": cookieHeader(makeToken(u.id)) });
}
