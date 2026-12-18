// VoiceEye (gaze control) -> Guardian link.
// VoiceEye runs in a browser on the patient's phone or Mac and posts what the patient does here.
// It is not signed in, so every request carries a link code that only the owner can see in Settings.
import crypto from "crypto";
import { db, save, addChat, addEvent } from "./db";
import { emitLive } from "./bridge";

const ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function newCode() {
  const b = crypto.randomBytes(12); let s = "";
  for (let i = 0; i < 12; i++) s += ALPHA[b[i] % ALPHA.length];
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}`;
}
export function eyeLink(regenerate = false) {
  const st = db().settings;
  if (!st.eye || regenerate) { st.eye = { code: newCode(), createdAt: Date.now() }; save(true); }
  return st.eye;
}
export function eyeCodeOk(code: unknown): boolean {
  const want = db().settings.eye?.code; if (!want || typeof code !== "string") return false;
  const a = Buffer.from(code.trim().toUpperCase()), b = Buffer.from(want);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// simple flood guard: at most 40 events a minute
let win = { t: 0, n: 0 };
export function eyeRateOk() { const now = Date.now(); if (now - win.t > 60_000) win = { t: now, n: 0 }; return ++win.n <= 40; }

const clip = (v: unknown, n = 300) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
export type EyeKind = "need" | "call" | "say" | "home" | "message" | "youtube" | "status";

export function handleEye(kind: EyeKind, text: string, detail: string, urgent: boolean) {
  const t = clip(text), d = clip(detail, 120);
  const st = db().settings; if (st.eye) st.eye.lastSeen = Date.now();
  switch (kind) {
    case "need": {             // a need tile (water, food, pain...) -> patient request with Acknowledge / Resolve
      const m = addChat({ from: "request", text: t, urgent }); emitLive("chat", m);
      addEvent({ type: "Eye control", a: "Need", b: t }); return m;
    }
    case "call": {             // looked at a team member's photo and blinked
      const m = addChat({ from: "request", text: `Patient is calling ${d || "someone"} (eye control)`, urgent: true }); emitLive("chat", m);
      addEvent({ type: "Eye control", a: "Call", b: d }); return m;
    }
    case "say": {              // typed on the gaze keyboard and spoke it aloud
      const m = addChat({ from: "patient", text: t, name: "VoiceEye" }); emitLive("chat", m);
      addEvent({ type: "Eye control", a: "Said", b: t }); return m;
    }
    case "home": { const e = addEvent({ type: "home", a: `${d} (eye control)`, b: t }); emitLive("event", e); return e; }
    case "message": { const e = addEvent({ type: "Eye control", a: `Telegram to ${d}`, b: t }); emitLive("event", e); return e; }
    case "youtube": { const e = addEvent({ type: "Eye control", a: "YouTube", b: t }); emitLive("event", e); return e; }
    default: { const e = addEvent({ type: "Eye control", a: "VoiceEye", b: t }); emitLive("event", e); save(); return e; }
  }
}

// Pairing window: the owner presses "Pair VoiceEye" in Settings; for 2 minutes a VoiceEye on the
// network may ask for the link code without knowing it. The first one that asks gets it and the window closes.
export function openPairing() { const l = eyeLink(); l.pairUntil = Date.now() + 120_000; save(true); return l.pairUntil; }
export function takePairing(device: string): string | null {
  const l = eyeLink(); if (!l.pairUntil || Date.now() > l.pairUntil) return null;
  l.pairUntil = 0; l.lastSeen = Date.now(); save(true);
  const e = addEvent({ type: "Eye control", a: "VoiceEye paired", b: clip(device, 60) }); emitLive("event", e); emitLive("settings", null);
  return l.code;
}
export const pairingOpenUntil = () => { const u = db().settings.eye?.pairUntil || 0; return u > Date.now() ? u : 0; };
