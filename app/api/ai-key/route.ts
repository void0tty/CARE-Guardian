import { guard, json } from "@/lib/server/auth";
import { db, save } from "@/lib/server/db";
import { pushKey } from "@/lib/server/bridge";
export const dynamic = "force-dynamic";
// The key itself is never returned: only whether it is set, its last 4 characters and delivery status.
function status() {
  const ai = db().settings.ai;
  if (!ai || !ai.geminiKey) return { set: false };
  return { set: true, last4: ai.geminiKey.slice(-4), updatedAt: ai.updatedAt, sentAt: ai.sentAt || null, confirmed: !!(ai.ackAt && ai.ackAt >= ai.updatedAt), confirmedAt: ai.ackAt || null };
}
export async function GET() { const g = guard("owner"); if ("res" in g) return g.res; return json(status()); }
export async function PUT(req: Request) {
  const g = guard("owner"); if ("res" in g) return g.res;
  const b = await req.json().catch(() => ({})) as { key?: string };
  const key = String(b.key || "").trim();
  if (!/^[A-Za-z0-9_.\-]{20,100}$/.test(key)) return json({ error: "That does not look like a Gemini API key (letters, digits, . - and _ only)." }, 400);
  const s = db().settings;
  s.ai = { geminiKey: key, updatedAt: Date.now() };
  save(true);
  const sent = pushKey();
  return json({ ...status(), sent });
}
export async function POST() { const g = guard("owner"); if ("res" in g) return g.res; const sent = pushKey(true); return json({ ...status(), sent }); }
