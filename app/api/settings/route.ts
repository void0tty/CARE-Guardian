import { guard, json } from "@/lib/server/auth";
import { db, save, Settings } from "@/lib/server/db";
import { reconnect, testBroker, publishConfig, publishHomeList } from "@/lib/server/bridge";
export const dynamic = "force-dynamic";
const redact = (s: Settings) => ({ ...s, ai: undefined, eye: undefined, mqtt: { ...s.mqtt, password: s.mqtt.password ? "••••••••" : "" } });
export async function GET() { const g = guard(); if ("res" in g) return g.res; return json({ settings: redact(db().settings) }); }
const str = (v: unknown, n = 200) => String(v ?? "").slice(0, n);
export async function PUT(req: Request) {
  const g = guard("owner"); if ("res" in g) return g.res;
  const b = await req.json().catch(() => ({})) as Partial<Settings> & { _test?: boolean };
  const s = db().settings;
  if ((b as { _reconnect?: boolean })._reconnect) { reconnect(true); return json({ ok: true }); }
  if (b.mqtt) {
    const m = b.mqtt;
    const next = { url: str(m.url), username: str(m.username, 100), password: m.password === "••••••••" || m.password === undefined ? s.mqtt.password : str(m.password, 200), prefix: str(m.prefix, 40).replace(/[^a-zA-Z0-9_\-/]/g, "") || "care", sensorTopic: str(m.sensorTopic, 100), sensorUrl: /^mqtts?:\/\//.test(str(m.sensorUrl, 200)) ? str(m.sensorUrl, 200) : "" };
    if (b._test) return json(await testBroker(next));
    s.mqtt = next;
  }
  if (b.patient) s.patient = { name: str(b.patient.name, 60), age: Math.max(0, Math.min(120, Number(b.patient.age) || 0)), condition: str(b.patient.condition, 200), wheelchairId: str(b.patient.wheelchairId, 30), notes: str(b.patient.notes, 600), meds: str(b.patient.meds, 400) };
  if (b.guardian) s.guardian = { name: str(b.guardian.name, 60), relation: str(b.guardian.relation, 40), phone: str(b.guardian.phone, 30), email: str(b.guardian.email, 80) };
  if (b.contacts) s.contacts = b.contacts.slice(0, 20).map((c, i) => ({ id: str(c.id, 20) || "c" + i + Date.now(), name: str(c.name, 60), relation: str(c.relation, 40), phone: str(c.phone, 30) }));
  if (b.notify) s.notify = { urgentSound: !!b.notify.urgentSound, browser: !!b.notify.browser };
  if (b.devices) s.devices = b.devices.slice(0, 60).map((d, i) => ({ id: str(d.id, 24) || "d" + i + Date.now().toString(36), room: str(d.room, 40), name: str(d.name, 60), kind: (["light", "fan", "ac", "outlet", "other"].includes(d.kind) ? d.kind : "other") as "other", on: !!d.on }));
  if (b.cameras) s.cameras = b.cameras.slice(0, 12).map((c, i) => ({ id: str(c.id, 24) || "c" + i + Date.now().toString(36), name: str(c.name, 60), location: str(c.location, 60), url: /^https?:\/\//.test(str(c.url, 400)) ? str(c.url, 400) : "" }));
  if (b.thresholds && typeof b.thresholds === "object") s.thresholds = Object.fromEntries(Object.entries(b.thresholds).filter(([, v]) => typeof v === "number" && isFinite(v)).slice(0, 40)) as Record<string, number>;
  save(true); if (b.mqtt) reconnect(); if (b.patient || b.guardian || b.contacts) publishConfig(); if (b.devices) publishHomeList();
  return json({ settings: redact(s) });
}
