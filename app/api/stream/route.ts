import { guard } from "@/lib/server/auth";
import { getSnapshot, subscribe } from "@/lib/server/bridge";
import { db } from "@/lib/server/db";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export async function GET(req: Request) {
  const g = guard("viewer"); if ("res" in g) return g.res;
  const enc = new TextEncoder();
  let unsub = () => {}; let ping: ReturnType<typeof setInterval>;
  const stream = new ReadableStream({
    start(ctrl) {
      const send = (type: string, data: unknown) => { try { ctrl.enqueue(enc.encode(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`)); } catch {} };
      const snap = getSnapshot();
      send("hello", { ...snap, chat: db().chat.slice(-200), trail: db().gps.slice(-400) });
      unsub = subscribe((m) => send(m.type, m.data));
      ping = setInterval(() => { try { ctrl.enqueue(enc.encode(": ping\n\n")); } catch {} }, 20000);
      req.signal.addEventListener("abort", () => { unsub(); clearInterval(ping); try { ctrl.close(); } catch {} });
    },
    cancel() { unsub(); clearInterval(ping); },
  });
  return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-store, no-transform", connection: "keep-alive", "x-accel-buffering": "no" } });
}
