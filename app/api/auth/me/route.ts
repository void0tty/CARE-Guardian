import { currentUser, json, pub } from "@/lib/server/auth";
export const dynamic = "force-dynamic";
export async function GET() { const u = currentUser(); return u ? json({ user: pub(u) }) : json({ error: "Not signed in" }, 401); }
