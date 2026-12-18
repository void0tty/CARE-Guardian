"use client";
import { ThemeSwitch } from "@/components/shell/ThemeSwitch";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Bell, Check, Database, HeartPulse, KeyRound, LogOut, Plug, Plus, ShieldAlert, Trash2, UserRound, Users, Wrench } from "lucide-react";
import { useCareData } from "@/context/CareDataContext";
import { api, useLive } from "@/context/LiveContext";
import { useShell } from "@/components/shell/ShellContext";
import { Chip, PageHead, Toggle } from "@/components/ui/kit";
import type { Thresholds } from "@/types/sensor";

const TABS = [
  { id: "account", label: "Account & people", icon: Users }, { id: "connection", label: "Connection", icon: Plug }, { id: "thresholds", label: "Alert limits", icon: HeartPulse },
  { id: "notifications", label: "Notifications", icon: Bell }, { id: "profile", label: "Patient & contacts", icon: UserRound }, { id: "data", label: "Data & backup", icon: Database }, { id: "advanced", label: "Advanced", icon: Wrench },
] as const;
type Tab = (typeof TABS)[number]["id"];

function Row({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return <div className="settings-row"><div><strong>{title}</strong>{hint && <p>{hint}</p>}</div><div className="row-ctl">{children}</div></div>;
}
function useToast() {
  const [t, setT] = useState<{ ok: boolean; msg: string } | null>(null);
  useEffect(() => { if (t) { const x = setTimeout(() => setT(null), 3500); return () => clearTimeout(x); } }, [t]);
  return [t, (ok: boolean, msg: string) => setT({ ok, msg })] as const;
}

export function SettingsView() {
  const sp = useSearchParams();
  const { navigate } = useShell();
  const [tab, setTab] = useState<Tab>((TABS.find((x) => x.id === sp.get("tab"))?.id as Tab) || "account");
  useEffect(() => { const k = TABS.find((x) => x.id === sp.get("tab"))?.id; if (k) setTab(k); }, [sp]);
  const [toast, say] = useToast();
  const { settings, isOwner, me } = useLive();
  const pick = (id: Tab) => { setTab(id); history.replaceState(null, "", `/settings?tab=${id}`); };
  void navigate;
  return (
    <div>
      <PageHead title="Settings" sub={`Signed in as ${me.name} · ${me.role}`} aside={toast && <Chip tone={toast.ok ? "good" : "bad"}>{toast.msg}</Chip>} />
      <div className="set-layout">
        <nav className="set-nav" aria-label="Settings sections">
          {TABS.map((t) => { const I = t.icon; return <button key={t.id} className={tab === t.id ? "on" : ""} onClick={() => pick(t.id)} aria-current={tab === t.id ? "page" : undefined}><I size={17} />{t.label}</button>; })}
        </nav>
        <div className="set-body" key={tab}>
          {!settings ? <div className="page-card"><p className="muted-note">Loading…</p></div> : (
            <>
              {tab === "account" && <Account say={say} />}
              {tab === "connection" && <Connection say={say} />}
              {tab === "thresholds" && <Limits say={say} />}
              {tab === "notifications" && <Notify say={say} />}
              {tab === "profile" && <Profile say={say} />}
              {tab === "data" && <Data say={say} />}
              {tab === "advanced" && <><EyeLinkCard say={say} /><Advanced say={say} /></>}
              {!isOwner && tab !== "account" && tab !== "notifications" && tab !== "advanced" && <p className="muted-note" style={{ marginTop: 14 }}>Only the owner can change this.</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
type P = { say: (ok: boolean, m: string) => void };

/* ------------------------------------------------ Account */
function Account({ say }: P) {
  const { me, isOwner, logout } = useLive();
  const [users, setUsers] = useState<{ id: string; name: string; username: string; role: string; lastLogin?: number }[]>([]);
  const [cur, setCur] = useState(""); const [np, setNp] = useState("");
  const [nu, setNu] = useState({ name: "", username: "", password: "", role: "guardian" });
  const load = () => api("/api/users").then((r) => r.ok && setUsers(r.data.users));
  useEffect(() => { load(); }, []);
  const changePw = async () => { const r = await api("/api/users", "PATCH", { password: np, current: cur }); say(r.ok, r.ok ? "Password changed" : r.data.error); if (r.ok) { setCur(""); setNp(""); } };
  const add = async () => { const r = await api("/api/users", "POST", nu); say(r.ok, r.ok ? "Person added" : r.data.error); if (r.ok) { setNu({ name: "", username: "", password: "", role: "guardian" }); load(); } };
  return (
    <>
      <div className="page-card">
        <div className="card-h"><h3>Appearance</h3></div>
        <div className="settings-row"><div><strong>Theme</strong><p>Light, dark, or follow this device. Saved on this device only.</p></div><ThemeSwitch /></div>
      </div>
      <div className="page-card">
        <div className="card-h"><h3>You</h3></div>
        <div className="profile-card"><div className="avatar-lg">{me.name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase()}</div><div><strong>{me.name}</strong><p className="muted-note">@{me.username} · {me.role}</p></div><button className="pill-btn" style={{ marginLeft: "auto" }} onClick={logout}><LogOut size={15} />Sign out</button></div>
        <div className="form-grid"><input className="set-input" type="password" placeholder="Current password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" /><input className="set-input" type="password" placeholder="New password (8+ characters)" value={np} onChange={(e) => setNp(e.target.value)} autoComplete="new-password" /><button className="pill-btn primary" disabled={!cur || np.length < 8} onClick={changePw}><KeyRound size={15} />Change password</button></div>
      </div>
      <div className="page-card">
        <div className="card-h"><h3>People with access</h3></div>
        <p className="muted-note">Owner: everything. Guardian: talk, control and acknowledge. Viewer: read only.</p>
        {users.map((u) => (
          <div className="contact-row" key={u.id}>
            <div><strong>{u.name}{u.id === me.id && " (you)"}</strong><span>@{u.username} · {u.lastLogin ? `last in ${new Date(u.lastLogin).toLocaleDateString()}` : "never signed in"}</span></div>
            {isOwner && u.id !== me.id ? (<div className="row-ctl">
              <select className="set-select" value={u.role} aria-label={`Role of ${u.name}`} onChange={async (e) => { const r = await api("/api/users", "PATCH", { id: u.id, role: e.target.value }); say(r.ok, r.ok ? "Role updated" : r.data.error); load(); }}><option value="owner">Owner</option><option value="guardian">Guardian</option><option value="viewer">Viewer</option></select>
              <button className="icon-btn" aria-label={`Remove ${u.name}`} onClick={async () => { if (!confirm(`Remove ${u.name}?`)) return; const r = await api(`/api/users?id=${u.id}`, "DELETE"); say(r.ok, r.ok ? "Removed" : r.data.error); load(); }}><Trash2 size={16} /></button></div>) : <Chip tone="idle">{u.role}</Chip>}
          </div>
        ))}
        {isOwner && <div className="form-grid" style={{ marginTop: 16 }}>
          <input className="set-input" placeholder="Full name" value={nu.name} onChange={(e) => setNu({ ...nu, name: e.target.value })} />
          <input className="set-input" placeholder="Username" autoCapitalize="none" value={nu.username} onChange={(e) => setNu({ ...nu, username: e.target.value })} />
          <input className="set-input" type="password" placeholder="Temporary password" value={nu.password} onChange={(e) => setNu({ ...nu, password: e.target.value })} autoComplete="new-password" />
          <select className="set-select" value={nu.role} onChange={(e) => setNu({ ...nu, role: e.target.value })} aria-label="Role"><option value="guardian">Guardian</option><option value="viewer">Viewer</option><option value="owner">Owner</option></select>
          <button className="pill-btn primary" onClick={add} disabled={!nu.name || !nu.username || nu.password.length < 8}><Plus size={15} />Add person</button></div>}
      </div>
    </>
  );
}

/* ------------------------------------------------ Connection */
function Connection({ say }: P) {
  const { settings, saveSettings, isOwner, bridge, device } = useLive();
  const [m, setM] = useState(settings!.mqtt);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(m) !== JSON.stringify(settings!.mqtt);
  const t = (k: keyof typeof m) => <input className="set-input" value={m[k]} disabled={!isOwner} type={k === "password" ? "password" : "text"} autoComplete="off" onChange={(e) => setM({ ...m, [k]: e.target.value })} spellCheck={false} />;
  const pre = m.prefix || "care";
  return (
    <>
      <AiKey say={say} />
      <div className="page-card">
        <div className="card-h"><h3>MQTT broker</h3><Chip tone={bridge.state === "connected" ? "good" : bridge.state === "error" ? "bad" : "idle"}>{bridge.state}{bridge.error ? ` · ${bridge.error}` : ""}</Chip></div>
        <p className="muted-note"><strong>Leave the broker URL empty for automatic mode.</strong> This app runs its own broker and announces itself on the WiFi, so a Cardputer on the same WiFi connects by itself (Cardputer MQTT host = <code>auto</code>). Only fill the URL to use your own broker, e.g. <code>mqtt://192.168.0.10:1883</code>. The server connects to the broker, so the browser never sees the password.</p>
        <div className="field-grid">
          <label><span>Broker URL (empty = automatic)</span>{t("url")}</label><label><span>Topic prefix</span>{t("prefix")}</label>
          <label><span>Username</span>{t("username")}</label><label><span>Password</span>{t("password")}</label>
          <label className="span2"><span>Sensor topic (hub data)</span>{t("sensorTopic")}</label>
          <label className="span2"><span>Sensor hub broker (optional, if the sensor hub publishes to another broker, e.g. mqtt://broker.hivemq.com:1883)</span>
            <input className="set-input" value={m.sensorUrl || ""} disabled={!isOwner} autoComplete="off" spellCheck={false} placeholder="empty = the hub uses this app's broker" onChange={(e) => setM({ ...m, sensorUrl: e.target.value })} /></label>
        </div>
        {isOwner && <div className="btn-row">
          <button className="pill-btn" disabled={busy || !m.url} onClick={async () => { setBusy(true); const r = await api("/api/settings", "PUT", { mqtt: m, _test: true }); setBusy(false); say(!!r.data.ok, r.data.ok ? "Broker reachable" : r.data.error || "Failed"); }}>Test connection</button>
          <button className="pill-btn primary" disabled={!dirty || busy} onClick={async () => { const ok = await saveSettings({ mqtt: m }); say(ok, ok ? "Saved. Reconnecting…" : "Could not save"); }}>Save & reconnect</button>
        </div>}
      </div>
      <div className="page-card">
        <div className="card-h"><h3>Topics (must match the Cardputer)</h3></div>
        <table className="data-table topics"><thead><tr><th>Topic</th><th>Direction</th><th>Payload</th></tr></thead><tbody>
          <tr><td><code>{pre}/device/status</code></td><td>device → web</td><td>{`{"online":true}`} (retained, will on disconnect)</td></tr>
          <tr><td><code>{pre}/device/state</code></td><td>device → web</td><td>mode, dir, phase, pitch, roll, bat, rssi…</td></tr>
          <tr><td><code>{pre}/chat</code></td><td>device → web</td><td>{`{from:"patient|ai|request", text, urgent}`}</td></tr>
          <tr><td><code>{pre}/event</code></td><td>device → web</td><td>{`{type, a, b}`}</td></tr>
          <tr><td><code>{pre}/gps</code></td><td>device → web</td><td>{`{lat, lng, sat, spd, alt, src:"cardputer|lora"}`} (Cap GPS, live map)</td></tr>
          <tr><td><code>{pre}/config</code></td><td>web → device</td><td>patient, guardian, contacts (retained; the AI and the offline panel use it)</td></tr>
          <tr><td><code>{pre}/guardian/say</code></td><td>web → device</td><td>{`{text, from}`}</td></tr>
          <tr><td><code>{pre}/cmd</code></td><td>web → device</td><td>{`{cmd:"mode",value:"voice"}`} or {`{cmd:"stop"}`}</td></tr>
          <tr><td><code>{m.sensorTopic || "—"}</code></td><td>hub → web</td><td>hr, spo2, roomTemp, hum, engineTemp, lat, lng</td></tr>
        </tbody></table>
        <p className="muted-note">Cardputer broker/prefix are set on the device under Menu → Setup. Device is {device.online ? "online" : "not seen yet"}.</p>
      </div>
    </>
  );
}

/* ------------------------------------------------ AI key */
type KeySt = { set: boolean; last4?: string; updatedAt?: number; sentAt?: number | null; confirmed?: boolean; confirmedAt?: number | null };
function AiKey({ say }: P) {
  const { isOwner, device } = useLive();
  const [st, setSt] = useState<KeySt | null>(null);
  const [val, setVal] = useState(""); const [busy, setBusy] = useState(false);
  const load = async () => { const r = await api("/api/ai-key", "GET"); if (r.data && typeof r.data.set === "boolean") setSt(r.data as KeySt); };
  useEffect(() => { if (isOwner) void load(); }, [isOwner]);
  useEffect(() => { if (!st?.set || st.confirmed) return; const x = setInterval(load, 3000); return () => clearInterval(x); }, [st?.set, st?.confirmed]);
  if (!isOwner) return null;
  const tone = !st?.set ? "idle" : st.confirmed ? "good" : "warn";
  const label = !st?.set ? "No key" : st.confirmed ? "Cardputer confirmed" : device.online ? "Sending…" : "Waiting for Cardputer";
  return (
    <div className="page-card">
      <div className="card-h"><h3>AI key (Gemini)</h3><Chip tone={tone as "idle"}>{label}</Chip></div>
      <p className="muted-note">The key is stored on this server only and is never shown again{st?.set ? <> (current: …<code>{st.last4}</code>)</> : null}. Saving it sends it to the Cardputer, which switches to the new key and restarts the AI session. If the Cardputer is offline, it receives the key when it reconnects. Get a key at aistudio.google.com/apikey. Use a private broker (or TLS) so the key is not exposed on a public one.</p>
      <div className="field-grid">
        <label className="span2"><span>{st?.set ? "Replace key" : "Gemini API key"}</span>
          <input className="set-input" type="password" value={val} placeholder="AIza…" autoComplete="off" spellCheck={false} onChange={(e) => setVal(e.target.value)} /></label>
      </div>
      <div className="btn-row">
        <button className="pill-btn primary" disabled={busy || val.trim().length < 20} onClick={async () => {
          setBusy(true); const r = await api("/api/ai-key", "PUT", { key: val.trim() }); setBusy(false);
          if (r.data?.set) { setVal(""); setSt(r.data as KeySt); say(true, r.data.sent ? "Saved and sent to the Cardputer" : "Saved. Will send when the Cardputer is online"); } else say(false, r.data?.error || "Could not save");
        }}>Save and send to Cardputer</button>
        {st?.set && <button className="pill-btn" disabled={busy} onClick={async () => { const r = await api("/api/ai-key", "POST", {}); if (r.data?.set) setSt(r.data as KeySt); say(!!r.data?.sent, r.data?.sent ? "Sent again" : "Cardputer is offline"); }}>Send again</button>}
      </div>
    </div>
  );
}

/* ------------------------------------------------ Thresholds */
const LIM: [keyof Thresholds, string, string][] = [["hrLow", "Heart rate low", "bpm"], ["hrHigh", "Heart rate high", "bpm"], ["spo2Low", "Oxygen low", "%"], ["roomTempHigh", "Room temperature high", "°C"], ["humidityHigh", "Humidity high", "%"], ["deviceTempHigh", "Motor temperature high", "°C"], ["offlineSeconds", "Offline after silence", "s"]];
function Limits({ say }: P) {
  const { thresholds, setThresholds } = useCareData();
  const { isOwner } = useLive();
  const [t, setT] = useState(thresholds);
  return (
    <div className="page-card">
      <div className="card-h"><h3>When to raise a health alert</h3></div>
      {LIM.map(([k, l, u]) => <Row key={k} title={l} hint={`Unit: ${u}`}><input className="set-input num" type="number" value={t[k]} disabled={!isOwner} aria-label={l} onChange={(e) => setT({ ...t, [k]: Number(e.target.value) })} /></Row>)}
      {isOwner && <div className="btn-row"><button className="pill-btn" onClick={() => setT(thresholds)}>Reset</button><button className="pill-btn primary" onClick={() => { setThresholds(t); say(true, "Limits saved"); }}>Save limits</button></div>}
    </div>
  );
}


/* ------------------------------------------------ VoiceEye link (owner) */
function EyeLinkCard({ say }: P) {
  const { isOwner } = useLive();
  const [info, setInfo] = useState<{ code: string; lastSeen: number | null; bases: string[]; pairUntil: number } | null>(null);
  const [now, setNow] = useState(Date.now());
  const load = async (fresh = false) => { const r = await api<{ code: string; lastSeen: number | null; bases: string[]; pairUntil: number }>(`/api/eye?setup=${fresh ? "new" : "1"}`); if (r.ok) setInfo(r.data); };
  useEffect(() => { if (isOwner) load(); }, [isOwner]);
  const pairing = !!info?.pairUntil && info.pairUntil > now;
  useEffect(() => { if (!pairing) return; const t = setInterval(() => { setNow(Date.now()); load(); }, 1500); return () => clearInterval(t); }, [pairing]);
  const pair = async () => { const r = await api<{ pairUntil: number }>("/api/eye", "POST", { pair: "open" }); if (r.ok) { setNow(Date.now()); setInfo((i) => i && { ...i, pairUntil: r.data.pairUntil }); say(true, "Pairing open for 2 minutes"); } };
  if (!isOwner) return null;
  const link = (b: string) => `http://localhost:8765/index.html#guardian=${encodeURIComponent(b)}&code=${info?.code || ""}`;
  const copy = (t: string) => { navigator.clipboard?.writeText(t); say(true, "Copied"); };
  return (
    <div className="page-card"><div className="card-h"><h3>VoiceEye link</h3></div>
      <p className="muted-note" style={{ margin: "0 0 10px" }}>Everything the patient does with their eyes (needs, calls, spoken text, lights, messages) shows up here as alerts and in History.</p>
      <Row title="Pair VoiceEye" hint={pairing ? `Waiting for VoiceEye… ${Math.max(0, Math.ceil((info!.pairUntil - now) / 1000))} s. Open VoiceEye on the same WiFi; it finds this app and links by itself.` : "Press, then start VoiceEye on the same WiFi. It finds this app and links by itself."}>
        <button className="pill-btn" disabled={pairing} onClick={pair}>{pairing ? "Waiting…" : "Pair VoiceEye"}</button>
      </Row>
      <Row title="Link code" hint={info?.lastSeen ? `VoiceEye last seen ${new Date(info.lastSeen).toLocaleString()}` : "VoiceEye has not connected yet"}><code style={{ fontWeight: 700, letterSpacing: ".06em" }}>{info?.code || "…"}</code></Row>
      {(info?.bases || []).map((b) => (
        <Row key={b} title={"Manual link: " + (/localhost|127\.0\.0\.1/.test(b) ? "this computer" : `phone on WiFi (${b.replace(/^https?:\/\//, "")})`)} hint={link(b)}>
          <button className="pill-btn" onClick={() => copy(link(b))}>Copy link</button>
        </Row>
      ))}
      <div className="btn-row"><button className="pill-btn" onClick={async () => { if (confirm("Make a new code? VoiceEye must be linked again.")) { await load(true); say(true, "New code made"); } }}>New code</button></div>
    </div>
  );
}

/* ------------------------------------------------ Notifications */
function Notify({ say }: P) {
  const { settings, saveSettings, isOwner } = useLive();
  const n = settings!.notify;
  const [perm, setPerm] = useState<string>("default");
  useEffect(() => { if (typeof Notification !== "undefined") setPerm(Notification.permission); }, []);
  return (
    <div className="page-card">
      <div className="card-h"><h3>This browser</h3></div>
      <Row title="Sound on urgent messages" hint="A short chime when the patient sends something urgent."><Toggle on={n.urgentSound} label="Sound" onChange={() => isOwner && saveSettings({ notify: { ...n, urgentSound: !n.urgentSound } })} /></Row>
      <Row title="Desktop notifications" hint={perm === "denied" ? "Blocked in browser settings." : "Shown for urgent messages and patient requests, even in another tab."}>
        <Toggle on={n.browser && perm === "granted"} label="Desktop notifications" onChange={async () => {
          if (typeof Notification === "undefined") { say(false, "Not supported here"); return; }
          if (perm !== "granted") { const p = await Notification.requestPermission(); setPerm(p); if (p !== "granted") { say(false, "Permission not granted"); return; } }
          if (isOwner) saveSettings({ notify: { ...n, browser: !n.browser || perm !== "granted" } });
        }} /></Row>
      {!isOwner && <p className="muted-note">The owner controls these defaults.</p>}
    </div>
  );
}

/* ------------------------------------------------ Profile & contacts */
function Profile({ say }: P) {
  const { settings, saveSettings, isOwner } = useLive();
  const [p, setP] = useState(settings!.patient); const [g, setG] = useState(settings!.guardian); const [c, setC] = useState(settings!.contacts);
  const inp = (v: string | number, f: (x: string) => void, ph: string, type = "text") => <input className="set-input" type={type} value={v} placeholder={ph} aria-label={ph} disabled={!isOwner} onChange={(e) => f(e.target.value)} />;
  return (
    <>
      <div className="page-card"><div className="card-h"><h3>Patient</h3></div>
        <div className="form-grid">{inp(p.name, (x) => setP({ ...p, name: x }), "Name")}{inp(p.age || "", (x) => setP({ ...p, age: Number(x) }), "Age", "number")}{inp(p.condition, (x) => setP({ ...p, condition: x }), "Condition")}{inp(p.wheelchairId, (x) => setP({ ...p, wheelchairId: x }), "Wheelchair ID")}</div></div>
      <div className="page-card"><div className="card-h"><h3>Guardian</h3></div>
        <div className="form-grid">{inp(g.name, (x) => setG({ ...g, name: x }), "Name")}{inp(g.relation, (x) => setG({ ...g, relation: x }), "Relation")}{inp(g.phone, (x) => setG({ ...g, phone: x }), "Phone")}{inp(g.email, (x) => setG({ ...g, email: x }), "Email")}</div></div>
      <div className="page-card"><div className="card-h"><h3>Emergency contacts</h3>{isOwner && <button className="pill-btn" onClick={() => setC([...c, { id: "", name: "", relation: "", phone: "" }])}><Plus size={15} />Add</button>}</div>
        {c.length === 0 && <p className="muted-note">No contacts yet.</p>}
        {c.map((x, i) => <div className="form-grid contact-edit" key={i}>{inp(x.name, (v) => setC(c.map((y, j) => (j === i ? { ...y, name: v } : y))), "Name")}{inp(x.relation, (v) => setC(c.map((y, j) => (j === i ? { ...y, relation: v } : y))), "Relation")}{inp(x.phone, (v) => setC(c.map((y, j) => (j === i ? { ...y, phone: v } : y))), "Phone")}{isOwner && <button className="icon-btn" aria-label="Remove contact" onClick={() => setC(c.filter((_, j) => j !== i))}><Trash2 size={16} /></button>}</div>)}
      </div>
      {isOwner && <div className="btn-row"><button className="pill-btn primary" onClick={async () => { const ok = await saveSettings({ patient: p, guardian: g, contacts: c }); say(ok, ok ? "Saved" : "Could not save"); }}><Check size={15} />Save changes</button></div>}
    </>
  );
}

/* ------------------------------------------------ Data */
function Data({ say }: P) {
  const { isOwner } = useLive();
  const { mode, setMode } = useCareData();
  const exp = async () => {
    const [h, s] = await Promise.all([api("/api/history?since=0"), api("/api/settings")]);
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), history: h.data, settings: { ...s.data.settings, mqtt: { ...s.data.settings?.mqtt, password: undefined } } }, null, 1)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `care-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  };
  const clear = async (what: string, label: string) => { if (!confirm(`Delete all ${label}? This cannot be undone.`)) return; const r = await api(`/api/history?what=${what}`, "DELETE"); say(r.ok, r.ok ? `${label} deleted` : r.data.error); if (what === "chat") await api("/api/chat", "DELETE"); };
  return (
    <>
      <div className="page-card"><div className="card-h"><h3>Backup</h3></div>
        <Row title="Download everything" hint="Conversation, events, vitals and settings as one JSON file (without the broker password)."><button className="pill-btn" onClick={exp}>Download backup</button></Row></div>
      <div className="page-card"><div className="card-h"><h3>Data source</h3></div>
        <Row title="Demo data" hint="Replaces live sensor readings with simulated ones. Useful for showing the app without hardware."><Toggle on={mode === "demo"} label="Demo data" onChange={() => setMode(mode === "demo" ? "live" : "demo")} /></Row></div>
      {isOwner && <div className="page-card danger-zone"><div className="card-h"><h3><ShieldAlert size={16} /> Delete data</h3></div>
        <Row title="Conversation"><button className="pill-btn danger" onClick={() => clear("chat", "conversation")}>Delete</button></Row>
        <Row title="Event log"><button className="pill-btn danger" onClick={() => clear("events", "events")}>Delete</button></Row>
        <Row title="Vitals history"><button className="pill-btn danger" onClick={() => clear("vitals", "vitals history")}>Delete</button></Row></div>}
    </>
  );
}

/* ------------------------------------------------ Advanced */
function Advanced({ say }: P) {
  const { bridge, device, sensors, stream, isOwner, chat } = useLive();
  const { state, rawLast, mode } = useCareData();
  const [open, setOpen] = useState(false);
  const diag = { app: "C.A.R.E Guardian 4.0", stream, bridge, device, sensors, mode, lastSensorMsg: rawLast, chatMessages: chat.length, userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "" };
  return (
    <>
      <div className="page-card"><div className="card-h"><h3>Health of the system</h3></div>
        <Row title="Browser ↔ server stream"><Chip tone={stream === "open" ? "good" : "warn"}>{stream}</Chip></Row>
        <Row title="Server ↔ MQTT broker" hint={bridge.url || "Not configured"}><Chip tone={bridge.state === "connected" ? "good" : bridge.state === "error" ? "bad" : "idle"}>{bridge.state}</Chip></Row>
        <Row title="Cardputer" hint={device.ip ? `IP ${device.ip}` : undefined}><Chip tone={device.online ? "good" : "idle"}>{device.online ? "online" : "offline"}</Chip></Row>
        <Row title="Sensor hub" hint={`Topic ${"wheelchair/data"}`}><Chip tone={state.connected ? "good" : "idle"}>{state.connected ? "sending" : "silent"}</Chip></Row>
        {isOwner && <Row title="Reconnect to the broker" hint="Drops the connection and dials again."><button className="pill-btn" onClick={async () => { const r = await api("/api/settings", "PUT", { _reconnect: true }); say(r.ok, r.ok ? "Reconnecting…" : "Failed"); }}>Reconnect</button></Row>}
      </div>
      <div className="page-card"><div className="card-h"><h3>Diagnostics</h3><button className="pill-btn" onClick={() => setOpen((v) => !v)}>{open ? "Hide" : "Show"}</button></div>
        {open && <pre className="diag">{JSON.stringify(diag, null, 2)}</pre>}
        <div className="btn-row"><button className="pill-btn" onClick={() => { navigator.clipboard?.writeText(JSON.stringify(diag, null, 2)); say(true, "Copied"); }}>Copy for support</button></div></div>
      <div className="page-card"><div className="card-h"><h3>About</h3></div>
        <Row title="Version">C.A.R.E Guardian 4.0</Row>
        <Row title="Storage" hint="A JSON file on the server (.care-data/db.json). Set CARE_DATA_DIR to move it.">Local file</Row>
        <Row title="Passwords" hint="scrypt hashed, per-user salt. Session cookie is httpOnly, 14 days.">Secure</Row></div>
    </>
  );
}
