import { guard, json } from "@/lib/server/auth";
import { homeSet } from "@/lib/server/bridge";
export async function POST(req: Request) {
  const g = guard("guardian"); if ("res" in g) return g.res;
  const b = await req.json().catch(() => ({}));
  return homeSet(String(b.id), !!b.on) ? json({ ok: true }) : json({ error: "No such device" }, 404);
}
