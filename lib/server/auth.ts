// Real authentication: scrypt password hashes, HMAC-signed httpOnly session cookie, login throttling. Server only.
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { cookies } from "next/headers";
import { DATA_DIR, db, save, uid, Role, User } from "./db";

export const COOKIE = "care_session";
const MAX_AGE = 60 * 60 * 24 * 14; // 14 days

function secret(): Buffer {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16) return Buffer.from(process.env.AUTH_SECRET);
  const f = path.join(DATA_DIR, "secret.key");
  try { return fs.readFileSync(f); } catch {}
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const s = crypto.randomBytes(48);
  fs.writeFileSync(f, s, { mode: 0o600 });
  return s;
}

export function hashPassword(pw: string, salt = crypto.randomBytes(16).toString("hex")) {
  return { salt, hash: crypto.scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 }).toString("hex") };
}
export function verifyPassword(pw: string, u: Pick<User, "salt" | "hash">) {
  const h = crypto.scryptSync(pw, u.salt, 64, { N: 16384, r: 8, p: 1 });
  const b = Buffer.from(u.hash, "hex");
  return b.length === h.length && crypto.timingSafeEqual(b, h);
}
const b64 = (b: Buffer | string) => Buffer.from(b).toString("base64url");
function sign(payload: string) { return crypto.createHmac("sha256", secret()).update(payload).digest("base64url"); }
export function makeToken(userId: string) {
  const p = b64(JSON.stringify({ u: userId, e: Date.now() + MAX_AGE * 1000 }));
  return `${p}.${sign(p)}`;
}
export function readToken(tok?: string): string | null {
  if (!tok) return null;
  const [p, s] = tok.split(".");
  if (!p || !s) return null;
  const want = sign(p);
  if (s.length !== want.length || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(want))) return null;
  try { const o = JSON.parse(Buffer.from(p, "base64url").toString()); return o.e > Date.now() ? (o.u as string) : null; } catch { return null; }
}
export function cookieHeader(tok: string, clear = false) {
  const secure = process.env.COOKIE_SECURE === "1" ? "; Secure" : "";
  return `${COOKIE}=${clear ? "" : tok}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${clear ? 0 : MAX_AGE}${secure}`;
}
export type PublicUser = Pick<User, "id" | "name" | "username" | "role" | "createdAt" | "lastLogin">;
export const pub = (u: User): PublicUser => ({ id: u.id, name: u.name, username: u.username, role: u.role, createdAt: u.createdAt, lastLogin: u.lastLogin });

export function currentUser(): User | null {
  const id = readToken(cookies().get(COOKIE)?.value);
  return id ? db().users.find((u) => u.id === id) || null : null;
}
const RANK: Record<Role, number> = { viewer: 1, guardian: 2, owner: 3 };
export function guard(min: Role = "viewer"): { user: User } | { res: Response } {
  const user = currentUser();
  if (!user) return { res: json({ error: "Not signed in" }, 401) };
  if (RANK[user.role] < RANK[min]) return { res: json({ error: "You do not have permission for this" }, 403) };
  return { user };
}
export function json(body: unknown, status = 200, headers?: Record<string, string>) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });
}

// --- login throttling (in memory) ---
const fails = new Map<string, { n: number; until: number }>();
export function throttled(key: string) { const f = fails.get(key); return f && f.until > Date.now() ? Math.ceil((f.until - Date.now()) / 1000) : 0; }
export function noteFail(key: string) { const f = fails.get(key) || { n: 0, until: 0 }; f.n++; if (f.n >= 5) { f.until = Date.now() + 60_000; f.n = 0; } fails.set(key, f); }
export function clearFails(key: string) { fails.delete(key); }

export function createUser(name: string, username: string, password: string, role: Role): User {
  const { salt, hash } = hashPassword(password);
  const u: User = { id: uid(), name: name.trim().slice(0, 60), username: username.trim().toLowerCase().slice(0, 40), role, salt, hash, createdAt: Date.now() };
  db().users.push(u); save(true); return u;
}
export const validPassword = (p: string) => typeof p === "string" && p.length >= 8 && p.length <= 128;
export const validUsername = (u: string) => typeof u === "string" && /^[a-z0-9._-]{3,40}$/i.test(u.trim());
