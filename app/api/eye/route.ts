import { headers } from "next/headers";
import { guard, json } from "@/lib/server/auth";
import { eyeLink, eyeCodeOk, eyeRateOk, handleEye, EyeKind, openPairing, takePairing, pairingOpenUntil } from "@/lib/server/eyelink";
import { db } from "@/lib/server/db";
import { lanAddresses } from "@/lib/server/broker";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// VoiceEye is served from another origin (http://localhost:8765 on the phone / Mac), so allow
// cross-origin calls. Nothing is readable or writable without the link code.
function cors(extra: Record<string, string> = {}) {
  const origin = headers().get("origin") || "*";
  return { "access-control-allow-origin": origin, "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-allow-headers": "content-type,x-eye-code",
    "access-control-allow-private-network": "true", "access-control-max-age": "600", vary: "origin", ...extra };
}
export async function OPTIONS() { return new Response(null, { status: 204, headers: cors() }); }

const KINDS: EyeKind[] = ["need", "call", "say", "home", "message", "youtube", "status"];

// VoiceEye: GET with x-eye-code header = "is the link alive?"
// Signed-in owner: GET ?setup=1 returns the code and ready-made VoiceEye links (Settings page).
export async function GET(req: Request) {
  const u = new URL(req.url);
  if (u.searchParams.get("hello")) {           // used by VoiceEye to find this server on the local network; no secrets
    return json({ care: 1, app: "Care Guardian", patient: db().settings.patient?.name || "" }, 200, cors());
  }
  if (u.searchParams.get("setup")) {
    const g = guard("owner"); if ("res" in g) return g.res;
    const link = eyeLink(u.searchParams.get("setup") === "new");
    const port = (headers().get("host") || "").split(":")[1] || "3000";
    const bases = [...new Set([u.origin, ...lanAddresses().map((a) => `http://${a}:${port}`)])];
    return json({ code: link.code, lastSeen: link.lastSeen || null, bases, pairUntil: pairingOpenUntil() });
  }
  if (!eyeCodeOk(headers().get("x-eye-code"))) return json({ ok: false, error: "Wrong link code" }, 401, cors());
  return json({ ok: true }, 200, cors());
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({})) as { code?: string; kind?: string; text?: string; detail?: string; urgent?: boolean; pair?: string; device?: string };
  if (b.pair === "open") {                       // owner opens the 2-minute pairing window from Settings
    const g = guard("owner"); if ("res" in g) return g.res;
    return json({ ok: true, pairUntil: openPairing() });
  }
  if (b.pair === "ask") {                        // VoiceEye asks for the code; only answered while the window is open
    if (!eyeRateOk()) return json({ ok: false, error: "Too many requests" }, 429, cors());
    const code = takePairing(String(b.device || "VoiceEye"));
    return json(code ? { ok: true, code } : { ok: false, waiting: true }, 200, cors());
  }
  if (!eyeCodeOk(b.code)) return json({ ok: false, error: "Wrong link code" }, 401, cors());
  if (!eyeRateOk()) return json({ ok: false, error: "Too many events" }, 429, cors());
  const kind = KINDS.includes(b.kind as EyeKind) ? (b.kind as EyeKind) : "status";
  if (!String(b.text || b.detail || "").trim()) return json({ ok: false, error: "Empty" }, 400, cors());
  handleEye(kind, String(b.text || ""), String(b.detail || ""), !!b.urgent);
  return json({ ok: true }, 200, cors());
}
