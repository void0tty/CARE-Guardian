// Tiny file-backed database (JSON). Server only. Good for one household / one patient; swap for SQLite/Postgres if you need more.
import fs from "fs";
import path from "path";
import crypto from "crypto";

export type Role = "owner" | "guardian" | "viewer";
export interface User { id: string; name: string; username: string; role: Role; salt: string; hash: string; createdAt: number; lastLogin?: number }
export type ChatFrom = "patient" | "ai" | "family" | "request" | "system";
export interface ChatMsg { id: string; from: ChatFrom; text: string; ts: number; urgent?: boolean; name?: string; status?: "pending" | "acknowledged" | "resolved"; delivered?: boolean }
export interface EventRec { id: string; type: string; a?: string; b?: string; ts: number }
export interface VitalsRec { ts: number; hr?: number; spo2?: number; roomTemp?: number; hum?: number; engineTemp?: number; lat?: number; lng?: number }
export interface Settings {
  mqtt: { url: string; username: string; password: string; prefix: string; sensorTopic: string; sensorUrl?: string };
  patient: { name: string; age: number; condition: string; wheelchairId: string; notes?: string; meds?: string };
  guardian: { name: string; relation: string; phone: string; email: string };
  contacts: { id: string; name: string; relation: string; phone: string }[];
  notify: { urgentSound: boolean; browser: boolean };
  devices: { id: string; room: string; name: string; kind: "light" | "fan" | "ac" | "outlet" | "other"; on: boolean }[];
  cameras: { id: string; name: string; location: string; url: string }[];
  thresholds?: Record<string, number>;
  ai?: { geminiKey: string; updatedAt: number; sentAt?: number; ackAt?: number; ackLast4?: string };
  eye?: { code: string; createdAt: number; lastSeen?: number; pairUntil?: number };
}
export interface GpsPoint { ts: number; lat: number; lng: number; sat?: number; spd?: number; alt?: number; src: string }
interface DB { gps: GpsPoint[]; v: 1; users: User[]; chat: ChatMsg[]; events: EventRec[]; vitals: VitalsRec[]; settings: Settings }

export const DATA_DIR = process.env.CARE_DATA_DIR || path.join(process.cwd(), ".care-data");
const FILE = path.join(DATA_DIR, "db.json");

export const DEFAULT_SETTINGS: Settings = {
  mqtt: { url: process.env.CARE_MQTT_URL || "", username: process.env.CARE_MQTT_USER || "", password: process.env.CARE_MQTT_PASS || "", prefix: process.env.CARE_MQTT_PREFIX || "care", sensorTopic: "wheelchair/data" },
  patient: { name: "Patient", age: 0, condition: "", wheelchairId: "CARE-01" },
  guardian: { name: "", relation: "", phone: "", email: "" },
  contacts: [],
  notify: { urgentSound: true, browser: true },
  devices: [],
  cameras: [],
};

const g = globalThis as unknown as { __careDb?: DB; __careTimer?: ReturnType<typeof setTimeout> };

function load(): DB {
  try {
    const raw = JSON.parse(fs.readFileSync(FILE, "utf8")) as DB;
    raw.settings = { ...DEFAULT_SETTINGS, ...raw.settings, mqtt: { ...DEFAULT_SETTINGS.mqtt, ...raw.settings?.mqtt }, notify: { ...DEFAULT_SETTINGS.notify, ...raw.settings?.notify }, devices: raw.settings?.devices || [], cameras: raw.settings?.cameras || [] };
    raw.gps ||= []; raw.users ||= []; raw.chat ||= []; raw.events ||= []; raw.vitals ||= [];
    return raw;
  } catch {
    return { v: 1, gps: [], users: [], chat: [], events: [], vitals: [], settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)) };
  }
}
export function db(): DB { return (g.__careDb ||= load()); }
export function save(now = false) {
  const write = () => {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const tmp = FILE + ".tmp";
      fs.writeFileSync(tmp, JSON.stringify(db()), { mode: 0o600 });
      fs.renameSync(tmp, FILE);
    } catch (e) { console.error("[db] save failed", e); }
  };
  if (now) { clearTimeout(g.__careTimer); write(); return; }
  clearTimeout(g.__careTimer); g.__careTimer = setTimeout(write, 600);
}
export const uid = () => crypto.randomBytes(8).toString("hex");

export function addChat(m: Omit<ChatMsg, "id" | "ts"> & { ts?: number; id?: string }): ChatMsg {
  const d = db();
  const rec: ChatMsg = { id: m.id || uid(), ts: m.ts || Date.now(), from: m.from, text: m.text.slice(0, 1000), urgent: !!m.urgent, name: m.name, status: m.from === "request" ? "pending" : undefined };
  d.chat.push(rec); if (d.chat.length > 3000) d.chat.splice(0, d.chat.length - 3000);
  save(); return rec;
}
export function addEvent(e: Omit<EventRec, "id" | "ts"> & { ts?: number }): EventRec {
  const d = db();
  const rec: EventRec = { id: uid(), ts: e.ts || Date.now(), type: e.type, a: e.a, b: e.b };
  d.events.push(rec); if (d.events.length > 3000) d.events.splice(0, d.events.length - 3000);
  save(); return rec;
}
