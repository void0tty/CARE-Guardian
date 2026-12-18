"use client";
// Single source of truth for everything that comes from the server: session user, settings,
// and the realtime stream (MQTT bridge -> SSE). Replaces the old browser-side MQTT and the demo placeholders.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ChatMsg, Settings, Role, GpsPoint } from "@/lib/server/db";
import type { DeviceState, BridgeStatus, Sensors } from "@/lib/server/bridge";

export type ClientSettings = Settings;
export interface Me { id: string; name: string; username: string; role: Role }
interface Ctx {
  me: Me; settings: ClientSettings | null; chat: ChatMsg[]; device: DeviceState; bridge: BridgeStatus; sensors: Sensors; gps: GpsPoint | null; trail: GpsPoint[]; online: boolean; stream: "connecting" | "open" | "lost";
  saveSettings: (p: Partial<ClientSettings>) => Promise<boolean>; reloadSettings: () => Promise<void>;
  say: (text: string) => Promise<{ ok: boolean; delivered?: boolean; queued?: boolean; error?: string }>;
  cmd: (c: { cmd: "mode"; value: "manual" | "voice" } | { cmd: "stop" }) => Promise<boolean>;
  setRequestStatus: (id: string, status: "acknowledged" | "resolved") => Promise<void>;
  logout: () => Promise<void>; canWrite: boolean; isOwner: boolean;
}
const C = createContext<Ctx | null>(null);
const EMPTY_DEV: DeviceState = { online: false, lastSeen: 0 };

export async function api<T = any>(url: string, method = "GET", body?: unknown, raw?: Blob): Promise<{ ok: boolean; status: number; data: T }> {
  try {
    const r = await fetch(url, { method, headers: raw ? { "content-type": raw.type } : body ? { "content-type": "application/json" } : undefined, body: raw ?? (body ? JSON.stringify(body) : undefined), cache: "no-store" });
    const data = await r.json().catch(() => ({}));
    if (r.status === 401 && typeof window !== "undefined" && !location.pathname.startsWith("/login")) location.href = "/login";
    return { ok: r.ok, status: r.status, data };
  } catch { return { ok: false, status: 0, data: { error: "Network error" } as T }; }
}

export function LiveProvider({ me, children }: { me: Me; children: React.ReactNode }) {
  const [settings, setSettings] = useState<ClientSettings | null>(null);
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [device, setDevice] = useState<DeviceState>(EMPTY_DEV);
  const [bridge, setBridge] = useState<BridgeStatus>({ state: "off", url: "", prefix: "care" });
  const [sensors, setSensors] = useState<Sensors>({});
  const pendingSensors = useRef<Sensors | null>(null); const sensorTimer = useRef<ReturnType<typeof setTimeout> | null>(null);   // sensor updates reach the UI at most once a second
  const [gps, setGps] = useState<GpsPoint | null>(null);
  const [trail, setTrail] = useState<GpsPoint[]>([]);
  const [online, setOnline] = useState(true);
  const [stream, setStream] = useState<Ctx["stream"]>("connecting");
  const sRef = useRef<ClientSettings | null>(null); sRef.current = settings;

  const reloadSettings = useCallback(async () => { const r = await api<{ settings: ClientSettings }>("/api/settings"); if (r.ok) setSettings(r.data.settings); }, []);
  useEffect(() => { reloadSettings(); }, [reloadSettings]);

  useEffect(() => {
    let es: EventSource | null = null; let dead = false;
    const open = () => {
      es = new EventSource("/api/stream");
      es.addEventListener("hello", (e) => { const d = JSON.parse((e as MessageEvent).data); setBridge(d.bridge); setDevice(d.device); setSensors(d.sensors); setChat(d.chat); setGps(d.gps || null); setTrail(d.trail || []); setStream("open"); });
      es.addEventListener("bridge", (e) => setBridge(JSON.parse((e as MessageEvent).data)));
      es.addEventListener("device", (e) => setDevice(JSON.parse((e as MessageEvent).data)));
      es.addEventListener("sensors", (e) => { pendingSensors.current = JSON.parse((e as MessageEvent).data); if (!sensorTimer.current) sensorTimer.current = setTimeout(() => { sensorTimer.current = null; if (pendingSensors.current) setSensors(pendingSensors.current); }, 1000); });
      es.addEventListener("gps", (e) => { const p: GpsPoint = JSON.parse((e as MessageEvent).data); setGps(p); setTrail((t) => { const l = t[t.length - 1]; return l && Math.abs(l.lat - p.lat) < 2e-5 && Math.abs(l.lng - p.lng) < 2e-5 ? t : [...t, p].slice(-600); }); });
      es.addEventListener("chatClear", (e) => { const { from } = JSON.parse((e as MessageEvent).data) as { from: string }; setChat((p) => (from === "all" ? [] : p.filter((x) => x.from !== from))); });
      es.addEventListener("chatUpdate", (e) => { const m: ChatMsg = JSON.parse((e as MessageEvent).data); setChat((p) => p.map((x) => (x.id === m.id ? m : x))); });
      es.addEventListener("settings", () => reloadSettings());
      es.addEventListener("chat", (e) => {
        const m: ChatMsg = JSON.parse((e as MessageEvent).data);
        setChat((p) => (p.some((x) => x.id === m.id) ? p : [...p, m].slice(-400)));
        if (m.urgent && sRef.current?.notify.urgentSound) beep();
        if ((m.urgent || m.from === "request") && sRef.current?.notify.browser && typeof Notification !== "undefined" && Notification.permission === "granted") new Notification(m.urgent ? "Urgent from patient" : "Patient request", { body: m.text });
      });
      es.onerror = () => { setStream("lost"); if (es?.readyState === 2 && !dead) setTimeout(open, 3000); };
    };
    open();
    return () => { dead = true; es?.close(); };
  }, [reloadSettings]);

  const saveSettings = useCallback(async (p: Partial<ClientSettings>) => { const r = await api<{ settings: ClientSettings }>("/api/settings", "PUT", p); if (r.ok) setSettings(r.data.settings); return r.ok; }, []);
  const say = useCallback(async (text: string) => {
    const r = await api("/api/chat", "POST", { text });
    if (r.status === 0) { queueOut(text); return { ok: true, delivered: false, queued: true, error: undefined }; } // server unreachable: keep it, send when back
    return { ok: r.ok, delivered: r.data.delivered, queued: r.data.queued, error: r.data.error };
  }, []);
  useEffect(() => {
    const flush = async () => { const q = readOut(); if (!q.length) return; const rest: string[] = []; for (const t of q) { const r = await api("/api/chat", "POST", { text: t }); if (r.status === 0) rest.push(t); } writeOut(rest); };
    const on = () => { setOnline(true); flush(); }, off = () => setOnline(false);
    window.addEventListener("online", on); window.addEventListener("offline", off); setOnline(navigator.onLine); flush();
    const t = setInterval(flush, 15000);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); clearInterval(t); };
  }, []);
  const cmd = useCallback(async (c: Parameters<Ctx["cmd"]>[0]) => (await api("/api/device", "POST", c)).data.ok === true, []);
  const setRequestStatus = useCallback(async (id: string, status: "acknowledged" | "resolved") => {
    setChat((p) => p.map((m) => (m.id === id ? { ...m, status } : m)));
    await api("/api/chat", "PATCH", { id, status });
  }, []);
  const logout = useCallback(async () => { await api("/api/auth/logout", "POST"); location.href = "/login"; }, []);

  const v = useMemo<Ctx>(() => ({ me, settings, chat, device, bridge, sensors, gps, trail, online, stream, saveSettings, reloadSettings, say, cmd, setRequestStatus, logout, canWrite: me.role !== "viewer", isOwner: me.role === "owner" }),
    [me, settings, chat, device, bridge, sensors, gps, trail, online, stream, saveSettings, reloadSettings, say, cmd, setRequestStatus, logout]);
  return <C.Provider value={v}>{children}</C.Provider>;
}
export function useLive() { const c = useContext(C); if (!c) throw new Error("useLive outside LiveProvider"); return c; }

const OUT_KEY = "care_outbox";
function readOut(): string[] { try { return JSON.parse(localStorage.getItem(OUT_KEY) || "[]"); } catch { return []; } }
function writeOut(q: string[]) { try { localStorage.setItem(OUT_KEY, JSON.stringify(q.slice(-30))); } catch {} }
function queueOut(t: string) { writeOut([...readOut(), t]); }
let actx: AudioContext | null = null;
function beep() {
  try {
    actx ||= new (window.AudioContext || (window as any).webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain(); o.type = "sine"; o.frequency.value = 880; g.gain.setValueAtTime(0.0001, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.18, actx.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.5);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.55);
  } catch {}
}
