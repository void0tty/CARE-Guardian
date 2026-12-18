import { guard, json } from "@/lib/server/auth";
import { deviceCmd, getSnapshot } from "@/lib/server/bridge";
export const dynamic = "force-dynamic";
export async function GET() { const g = guard(); if ("res" in g) return g.res; return json(getSnapshot()); }
export async function POST(req: Request) {
  const g = guard("guardian"); if ("res" in g) return g.res;
  const b = await req.json().catch(() => ({}));
  if (b.cmd === "stop") return json({ ok: deviceCmd({ cmd: "stop" }) });
  if (b.cmd === "mode" && (b.value === "manual" || b.value === "voice")) return json({ ok: deviceCmd({ cmd: "mode", value: b.value }) });
  return json({ error: "Unknown command" }, 400);
}
