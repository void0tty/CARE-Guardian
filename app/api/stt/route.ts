import { guard, json } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
export const dynamic = "force-dynamic";
// Fallback speech-to-text for browsers whose built-in recognition is blocked (installed app windows, no Google speech service).
// The browser sends a short WAV clip; the server asks Gemini to transcribe it with the saved key. The key never leaves the server.
async function tryFetch(url: string, init: RequestInit): Promise<Response> {
  try { return await fetch(url, init); } catch { await new Promise((r) => setTimeout(r, 600)); return await fetch(url, init); }   // one quick retry: right after a WiFi change the first connection often fails
}
export async function POST(req: Request) {
  const g = guard(); if ("res" in g) return g.res;
  if (g.user.role === "viewer") return json({ error: "Viewers cannot send messages." }, 403);
  const key = db().settings.ai?.geminiKey;
  if (!key) return json({ error: "No Gemini API key yet. Add it in Settings → Connection → AI key." }, 400);
  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length < 2000 || buf.length > 3_000_000) return json({ error: "Audio clip is empty or too long." }, 400);
  const lang = (new URL(req.url).searchParams.get("lang") || "bn-BD").slice(0, 8);
  const prompt = `Transcribe this short speech clip exactly as spoken. The language is probably ${lang.startsWith("bn") ? "Bangla (write it in Bengali script)" : "English"}; the speaker may mix Bangla and English. Return only the transcript. If there is no clear speech, return an empty string.`;
  // Google retires models quickly: try the newest names first and move on when one is "no longer available" / not found.
  const models = [process.env.CARE_STT_MODEL, "gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-flash-latest", "gemini-3.5-flash"].filter(Boolean) as string[];
  let lastErr = "";
  try {
    for (const model of models) {
      const r = await tryFetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: "audio/wav", data: buf.toString("base64") } }] }], generationConfig: { temperature: 0 } }),
        signal: AbortSignal.timeout(30000),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok) {
        const text = String(j?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("") || "").trim();
        return json({ text, model });
      }
      const msg = String(j?.error?.message || `error ${r.status}`);
      lastErr = `Gemini: ${msg.slice(0, 160)}`;
      if (!(r.status === 404 || /no longer available|not found|not supported|deprecated/i.test(msg))) break;   // a real problem (key, quota): stop here
    }
    return json({ error: lastErr || "Transcription failed" }, 502);
  } catch (e) {
    const c = (e as { cause?: { code?: string; message?: string } }).cause; const why = c?.code || c?.message || (e as Error).name || "network";
    console.error("[stt] fetch failed:", why);
    return json({ error: `Could not reach Gemini from the server (${why}). Check this Mac's internet/VPN, then try again.` }, 502);
  }
}
