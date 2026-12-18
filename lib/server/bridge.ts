// Server-side MQTT bridge. One broker connection for the whole app; browsers talk to it over REST + SSE.
// Topics must match the Cardputer firmware: <prefix>/device/status|state, <prefix>/chat, <prefix>/event, <prefix>/guardian/say, <prefix>/cmd
import mqtt, { MqttClient } from "mqtt";
import { EventEmitter } from "events";
import { startBroker, BROKER_PORT } from "./broker";
import { db, addChat, addEvent, save, Settings, ChatMsg, EventRec, VitalsRec, GpsPoint } from "./db";

export interface DeviceState {
  online: boolean; lastSeen: number;
  mode?: string; dir?: string; phase?: string; ai?: string; rssi?: number; bat?: number;
  pitch?: number; roll?: number; gyro?: boolean; esp?: boolean; txfail?: number; txok?: number; ip?: string; patient?: string; up?: number;
}
export interface BridgeStatus { state: "off" | "connecting" | "connected" | "error"; error?: string; url: string; prefix: string }
export type Sensors = Partial<Omit<VitalsRec, "ts">> & { ts?: number };

interface Hub {
  em: EventEmitter; client: MqttClient | null; sensorClient: MqttClient | null; status: BridgeStatus; device: DeviceState; sensors: Sensors; sig: string; lastVital: number; gps: GpsPoint | null;
}
const g = globalThis as unknown as { __careHub?: Hub };

function hub(): Hub {
  if (!g.__careHub) {
    g.__careHub = { em: new EventEmitter(), client: null, sensorClient: null, status: { state: "off", url: "", prefix: "care" }, device: { online: false, lastSeen: 0 }, sensors: {}, sig: "", lastVital: 0, gps: db().gps.at(-1) || null };
    g.__careHub.em.setMaxListeners(200);
    queueMicrotask(() => connect());
  }
  return g.__careHub;
}
const emit = (type: string, data: unknown) => hub().em.emit("msg", { type, data });
export const emitLive = emit;
const num = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : undefined);

function noteGps(lat: number, lng: number, src: string, extra: Partial<GpsPoint> = {}) {
  if (!isFinite(lat) || !isFinite(lng) || (lat === 0 && lng === 0) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return;
  const h = hub();
  if (src === "hub" && h.gps && h.gps.src !== "hub" && Date.now() - h.gps.ts < 90_000) return; // a closer source (Cardputer / LoRa) is live
  const p: GpsPoint = { ts: Date.now(), lat, lng, src, ...extra };
  const last = h.gps; h.gps = p; emit("gps", p);
  const dist = last ? Math.hypot((lat - last.lat) * 111_000, (lng - last.lng) * 111_000 * Math.cos(lat * Math.PI / 180)) : 1e9;
  if (dist > 4 || !last || p.ts - last.ts > 30_000) { const d = db(); d.gps.push(p); if (d.gps.length > 6000) d.gps.splice(0, d.gps.length - 6000); save(); }
}
function setStatus(s: Partial<BridgeStatus>) { const h = g.__careHub!; h.status = { ...h.status, ...s }; emit("bridge", h.status); }

export function connect() {
  const h = hub();
  const st: Settings = db().settings;
  const sig = JSON.stringify(st.mqtt);
  if (h.client && sig === h.sig) return;
  h.sig = sig;
  try { h.client?.end(true); } catch {}
  try { h.sensorClient?.end(true); } catch {}
  h.client = null; h.sensorClient = null;
  // empty URL = the built-in broker (zero setup): the Cardputer finds it by itself through the LAN beacon
  const { username, password, prefix, sensorTopic, sensorUrl } = st.mqtt;
  const url = st.mqtt.url || `mqtt://127.0.0.1:${BROKER_PORT}`;
  if (!st.mqtt.url || /^mqtts?:\/\/(127\.0\.0\.1|localhost)/.test(url)) startBroker();
  h.status = { state: "off", url, prefix };
  setStatus({ state: "connecting", error: undefined });
  let c: MqttClient;
  try {
    c = mqtt.connect(url, { username: username || undefined, password: password || undefined, clientId: "care-web-" + Math.random().toString(16).slice(2, 8), reconnectPeriod: 4000, connectTimeout: 10000, clean: true, keepalive: 30 });
  } catch (e) { setStatus({ state: "error", error: String((e as Error).message || e) }); return; }
  h.client = c;
  c.on("connect", () => {
    setStatus({ state: "connected", error: undefined });
    c.subscribe([`${prefix}/#`, ...(sensorTopic ? [sensorTopic] : [])], { qos: 0 });
  });
  c.on("reconnect", () => setStatus({ state: "connecting" }));
  c.on("close", () => { if (h.status.state === "connected") setStatus({ state: "connecting" }); });
  c.on("error", (e) => setStatus({ state: "error", error: e.message }));
  c.on("message", (topic, payload) => onMessage(topic, payload.toString(), prefix, sensorTopic));
  // Sensor hub on another broker (e.g. the ESP8266 still publishes to a public broker): copy its data into our broker,
  // so the web app AND the Cardputer's AI both see it. Set in Settings > Connection > Sensor hub broker.
  if (sensorUrl && sensorTopic) {
    try {
      const sc = mqtt.connect(sensorUrl, { clientId: "care-sensorbridge-" + Math.random().toString(16).slice(2, 8), reconnectPeriod: 5000, connectTimeout: 10000 });
      h.sensorClient = sc;
      sc.on("connect", () => sc.subscribe(sensorTopic, { qos: 0 }));
      sc.on("message", (_t, payload) => { if (h.client?.connected) h.client.publish(sensorTopic, payload, { qos: 0 }); });
      sc.on("error", () => {});
    } catch { /* bad URL: ignored */ }
  }
}

function onMessage(topic: string, raw: string, prefix: string, sensorTopic: string) {
  const h = hub();
  let j: Record<string, unknown> = {};
  try { j = JSON.parse(raw); } catch { /* not json */ }
  if (sensorTopic && topic === sensorTopic) {
    const s: Sensors = { hr: num(j.hr), spo2: num(j.spo2), roomTemp: num(j.roomTemp), hum: num(j.hum), engineTemp: num(j.engineTemp), lat: num(j.lat), lng: num(j.lng), ts: Date.now() };
    h.sensors = { ...h.sensors, ...Object.fromEntries(Object.entries(s).filter(([, v]) => v !== undefined)) };
    emit("sensors", h.sensors);
    if (s.lat != null && s.lng != null) noteGps(s.lat, s.lng, "hub");
    if (Date.now() - h.lastVital > 10_000) { // keep a sample every 10 s for History
      h.lastVital = Date.now();
      const d = db(); d.vitals.push({ ...(h.sensors as VitalsRec), ts: Date.now() }); if (d.vitals.length > 5000) d.vitals.splice(0, d.vitals.length - 5000); save();
    }
    return;
  }
  if (!topic.startsWith(prefix + "/")) return;
  if (topic === prefix + "/gps") { const la = num(j.lat), ln = num(j.lng); if (la != null && ln != null) noteGps(la, ln, String(j.src || "cardputer"), { sat: num(j.sat), spd: num(j.spd), alt: num(j.alt) }); return; }
  const t = topic.slice(prefix.length + 1);
  if (t === "device/status") {
    const was = h.device.online;
    h.device = { ...h.device, online: j.online !== false, lastSeen: Date.now() };
    if (j.online === false) { addEvent({ type: "offline" }); }
    emit("device", h.device);
    if (!was && h.device.online) { flushPending(); pushKey(); publishHomeList(); }
  } else if (t === "device/state") {
    const was = h.device.online;
    h.device = { ...h.device, ...(j as Partial<DeviceState>), online: true, lastSeen: Date.now() };
    emit("device", h.device);
    if (!was) { flushPending(); publishConfig(); pushKey(); publishHomeList(); }
  } else if (t === "chat") {
    const from = j.from === "patient" || j.from === "ai" || j.from === "request" ? j.from : "ai";
    const text = String(j.text || "").trim(); if (!text) return;
    const rec = addChat({ id: j.id ? "d" + String(j.id) : undefined, from, text, urgent: !!j.urgent, ts: Number(j.ts) > 1e9 ? Number(j.ts) * 1000 : undefined });
    emit("chat", rec);
  } else if (t === "home/req") {                                  // the AI on the Cardputer switches a device (patient asked by voice)
    const id = String(j.id || ""); const on = j.on === true || j.on === "on";
    if (id) homeSet(id, on);
  } else if (t === "event") {
    if (j.type === "key") {
      const ai = db().settings.ai;
      if (ai && j.a === "ok") { ai.ackAt = Date.now(); ai.ackLast4 = String(j.b || ""); save(); emit("settings", null); }
      else if (j.a === "rejected") addEvent({ type: "key", a: "rejected" });
      return;
    }
    const rec = addEvent({ type: String(j.type || "event"), a: j.a != null ? String(j.a) : undefined, b: j.b != null ? String(j.b) : undefined });
    emit("event", rec);
  }
}

export const getSnapshot = () => { const h = hub(); return { bridge: h.status, device: h.device, sensors: h.sensors, gps: h.gps }; };
export const subscribe = (fn: (m: { type: string; data: unknown }) => void) => { const h = hub(); h.em.on("msg", fn); return () => h.em.off("msg", fn); };
export const reconnect = (force = false) => { const h = hub(); if (force) h.sig = ""; connect(); };

function pub(sub: string, body: unknown, opts: { qos?: 0 | 1; retain?: boolean } = {}): boolean {
  const h = hub();
  if (!h.client || !h.client.connected) return false;
  h.client.publish(`${h.status.prefix}/${sub}`, JSON.stringify(body), { qos: opts.qos ?? 1, retain: !!opts.retain });
  return true;
}
// Messages written while the Cardputer was offline are delivered, in order, the moment it comes back.
function flushPending() {
  const d = db(); const cut = Date.now() - 24 * 3600e3;
  for (const m of d.chat) {
    if (m.from === "family" && m.delivered === false && m.ts > cut) {
      if (pub("guardian/say", { text: m.text, from: m.name || "Family", late: true, ts: Math.floor(m.ts / 1000) })) { m.delivered = true; emit("chatUpdate", m); }
    }
  }
  save();
}
export function publishConfig() {
  const s = db().settings;
  pub("config", { patient: { name: s.patient.name, age: s.patient.age, condition: s.patient.condition, notes: s.patient.notes || "", meds: s.patient.meds || "" }, guardian: { name: s.guardian.name, relation: s.guardian.relation }, contacts: s.contacts.map((c) => ({ name: c.name, relation: c.relation })), ts: Math.floor(Date.now() / 1000) }, { qos: 1, retain: true });
}
// New Gemini key -> Cardputer. Sent as a one-shot (NOT retained) command so it never sits on the broker;
// if the device is offline it is re-sent the moment it reconnects, until the device confirms it.
export function pushKey(force = false): boolean {
  const ai = db().settings.ai; if (!ai || !ai.geminiKey) return false;
  if (!force && ai.ackAt && ai.ackAt >= ai.updatedAt) return true;
  if (!hub().device.online) return false;
  const ok = pub("cmd", { cmd: "key", value: ai.geminiKey }, { qos: 1 });
  if (ok) { ai.sentAt = Date.now(); if (force) ai.ackAt = undefined; save(); emit("settings", null); }
  return ok;
}
export function sayToPatient(text: string, from: string): { ok: boolean; msg?: ChatMsg } {
  const msg = addChat({ from: "family", text, name: from });
  const ok = hub().device.online && pub("guardian/say", { text, from });
  msg.delivered = ok; save();
  emit("chat", msg);
  return { ok, msg };
}
export const deviceCmd = (body: { cmd: "mode"; value: "manual" | "voice" } | { cmd: "stop" }) => {
  const ok = pub("cmd", body, { qos: 1 });
  addEvent({ type: "cmd", a: body.cmd, b: "value" in body ? body.value : "" });
  return ok;
};

// One-off connection test with arbitrary settings (does not touch the live bridge)
export function testBroker(s: Settings["mqtt"]): Promise<{ ok: boolean; error?: string }> {
  return new Promise((resolve) => {
    if (!s.url) return resolve({ ok: false, error: "Broker URL is empty" });
    let done = false;
    let c: MqttClient | null = null;
    const fin = (r: { ok: boolean; error?: string }) => { if (done) return; done = true; try { c?.end(true); } catch {} resolve(r); };
    try {
      c = mqtt.connect(s.url, { username: s.username || undefined, password: s.password || undefined, reconnectPeriod: 0, connectTimeout: 7000, clientId: "care-test-" + Math.random().toString(16).slice(2, 8) });
    } catch (e) { return fin({ ok: false, error: String((e as Error).message) }); }
    c.on("connect", () => fin({ ok: true }));
    c.on("error", (e) => fin({ ok: false, error: e.message }));
    setTimeout(() => fin({ ok: false, error: "Timed out (7 s)" }), 8000);
  });
}
export type { EventRec };

// Delete messages of one sender (patient | ai | family | request) or all of them; every open browser updates at once.
export function clearChat(from = "all"): number {
  const d = db(); const before = d.chat.length;
  d.chat = from === "all" ? [] : d.chat.filter((m) => m.from !== from);
  save(true); emit("chatClear", { from });
  return before - d.chat.length;
}
export function publishHomeList() {
  const s = db().settings;
  pub("home/list", { devices: s.devices.slice(0, 12).map((d) => ({ id: d.id, room: d.room, name: d.name, kind: d.kind, on: d.on })) }, { qos: 1, retain: true });
}
export function homeSet(id: string, on: boolean): boolean {
  const d = db().settings.devices.find((x) => x.id === id); if (!d) return false;
  d.on = on; save(true);
  addEvent({ type: "home", a: `${d.room} ${d.name}`, b: on ? "on" : "off" });
  emit("settings", null);
  pub(`home/${d.id}/set`, { on, room: d.room, name: d.name, kind: d.kind });
  publishHomeList();
  return true;
}
