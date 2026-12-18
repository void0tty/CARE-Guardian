"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { CornerDownLeft, MessageSquareText, OctagonX, Power, Search, Radio, Send, Siren, User as UserIcon, Phone, ScrollText, LogOut } from "lucide-react";
import { NAV_ITEMS } from "@/components/layout/nav-items";
import { useCareData } from "@/context/CareDataContext";
import { useControls } from "@/context/ControlsContext";
import { api, useLive } from "@/context/LiveContext";
import { AppIcon } from "./AppIcon";
import { useShell } from "./ShellContext";

interface Cmd { id: string; title: string; hint: string; group: string; icon: React.ReactNode; run: () => void; danger?: boolean }
interface Remote { chat: { id: string; from: string; text: string; ts: number }[]; events: { id: string; type: string; a?: string; b?: string; ts: number }[]; users: { id: string; name: string; role: string }[]; contacts: { id: string; name: string; relation: string; phone: string }[] }

const SETTINGS_TABS: [string, string][] = [["Account & people", "account"], ["Connection (MQTT)", "connection"], ["Alert thresholds", "thresholds"], ["Notifications", "notifications"], ["Patient & guardian", "profile"], ["Data & backup", "data"], ["Advanced diagnostics", "advanced"]];
const ago = (t: number) => { const s = Math.max(1, Math.round((Date.now() - t) / 1000)); return s < 60 ? `${s}s ago` : s < 3600 ? `${Math.round(s / 60)}m ago` : s < 86400 ? `${Math.round(s / 3600)}h ago` : new Date(t).toLocaleDateString(); };

export function Spotlight({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { navigate, requestStop } = useShell();
  const { devices, toggleDevice, requests } = useControls();
  const { mode, setMode, alerts } = useCareData();
  const { say, canWrite, logout } = useLive();
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const [remote, setRemote] = useState<Remote | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const s = q.trim().toLowerCase();

  // server-side search of chat history, events, people (debounced)
  useEffect(() => {
    if (s.length < 2) { setRemote(null); return; }
    const t = setTimeout(async () => { const r = await api<Remote>(`/api/search?q=${encodeURIComponent(s)}`); if (r.ok) setRemote(r.data); }, 160);
    return () => clearTimeout(t);
  }, [s]);

  const base: Cmd[] = useMemo(() => [
    ...NAV_ITEMS.map((n) => ({ id: n.href, title: `Go to ${n.label}`, hint: n.hint, group: "Pages", icon: <AppIcon item={n} size={30} />, run: () => navigate(n.href) })),
    ...SETTINGS_TABS.map(([t, k]) => ({ id: "set-" + k, title: `Settings · ${t}`, hint: "Settings", group: "Pages", icon: <AppIcon glyph="settings" tint={["#b9b5c4", "#6c677c"]} size={30} />, run: () => navigate(`/settings?tab=${k}`) })),
    ...(canWrite ? [{ id: "stop", title: "Emergency stop", hint: "Halt all wheelchair movement", group: "Actions", icon: <span className="cmd-ico danger"><OctagonX size={16} /></span>, run: requestStop, danger: true }] : []),
    ...(canWrite ? devices.map((d) => ({ id: d.id, title: `${d.on ? "Turn off" : "Turn on"} ${d.room} ${d.name.toLowerCase()}`, hint: "Home automation", group: "Actions", icon: <span className="cmd-ico"><Power size={16} /></span>, run: () => toggleDevice(d.id) })) : []),
    { id: "mode", title: mode === "live" ? "Switch to demo data" : "Switch to live data", hint: "Data source", group: "Actions", icon: <span className="cmd-ico"><Radio size={16} /></span>, run: () => setMode(mode === "live" ? "demo" : "live") },
    { id: "logout", title: "Sign out", hint: "End this session", group: "Actions", icon: <span className="cmd-ico"><LogOut size={16} /></span>, run: logout },
  ], [devices, mode, navigate, requestStop, setMode, toggleDevice, canWrite, logout]);

  const results = useMemo(() => {
    if (!s) return base;
    const out: Cmd[] = base.filter((c) => (c.title + " " + c.hint).toLowerCase().includes(s));
    // "say hello" -> send text to the patient
    if (canWrite && /^(say|tell)\s+\S/.test(s)) { const t = q.trim().replace(/^(say|tell)\s+/i, ""); out.unshift({ id: "say", title: `Say to patient: “${t}”`, hint: "Sent to the Cardputer, spoken by the AI", group: "Quick message", icon: <span className="cmd-ico"><Send size={16} /></span>, run: () => { say(t); navigate("/talk"); } }); }
    alerts.filter((a) => (a.sensor + " " + a.message).toLowerCase().includes(s)).slice(0, 4).forEach((a) => out.push({ id: "al" + a.id, title: `${a.sensor}: ${a.message}`, hint: ago(a.timestamp), group: "Alerts", icon: <span className="cmd-ico"><Siren size={16} /></span>, run: () => navigate("/alerts") }));
    requests.filter((r) => r.label.toLowerCase().includes(s)).slice(0, 4).forEach((r) => out.push({ id: "rq" + r.id, title: r.label, hint: `Request · ${r.status} · ${ago(r.timestamp)}`, group: "Requests", icon: <span className="cmd-ico"><Siren size={16} /></span>, run: () => navigate("/alerts") }));
    remote?.chat.forEach((m) => out.push({ id: "ch" + m.id, title: m.text.length > 80 ? m.text.slice(0, 80) + "…" : m.text, hint: `${m.from === "ai" ? "AI" : m.from === "family" ? "Family" : m.from === "request" ? "Request" : "Patient"} · ${ago(m.ts)}`, group: "Conversation", icon: <span className="cmd-ico"><MessageSquareText size={16} /></span>, run: () => navigate("/talk") }));
    remote?.events.forEach((e) => out.push({ id: "ev" + e.id, title: `${e.type}${e.a ? ": " + e.a : ""}${e.b ? " " + e.b : ""}`, hint: ago(e.ts), group: "History", icon: <span className="cmd-ico"><ScrollText size={16} /></span>, run: () => navigate("/history") }));
    remote?.users.forEach((u) => out.push({ id: "us" + u.id, title: u.name, hint: `Account · ${u.role}`, group: "People", icon: <span className="cmd-ico"><UserIcon size={16} /></span>, run: () => navigate("/settings?tab=account") }));
    remote?.contacts.forEach((c) => out.push({ id: "ct" + c.id, title: c.name, hint: `${c.relation} · ${c.phone}`, group: "People", icon: <span className="cmd-ico"><Phone size={16} /></span>, run: () => navigate("/settings?tab=profile") }));
    return out;
  }, [base, s, q, alerts, requests, remote, canWrite, say, navigate]);

  useEffect(() => { if (open) { setQ(""); setI(0); setRemote(null); setTimeout(() => input.current?.focus(), 30); } }, [open]);
  useEffect(() => setI(0), [q]);
  useEffect(() => { list.current?.querySelector<HTMLElement>(`[data-i="${i}"]`)?.scrollIntoView({ block: "nearest" }); }, [i]);

  if (!open) return null;
  const run = (c?: Cmd) => { if (!c) return; onClose(); setTimeout(c.run, 120); };
  let lastGroup = "";

  return (
    <div className="spot-scrim" onMouseDown={onClose}>
      <div className="spot glass" role="dialog" aria-modal="true" aria-label="Search and quick actions" onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
          else if (e.key === "ArrowDown") { e.preventDefault(); setI((v) => Math.min(results.length - 1, v + 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setI((v) => Math.max(0, v - 1)); }
          else if (e.key === "Enter") { e.preventDefault(); run(results[i]); }
        }}>
        <label className="spot-input">
          <Search size={20} />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search anything, or type “say hello”" aria-label="Search" />
          <kbd>esc</kbd>
        </label>
        <ul ref={list} className="spot-list">
          {results.length === 0 && <li className="spot-empty">Nothing matches “{q}”. Try “water”, “light”, “settings” or “say hello”.</li>}
          {results.map((c, idx) => {
            const head = c.group !== lastGroup ? c.group : null;
            lastGroup = c.group;
            return (
              <li key={c.id + c.title} className="spot-li">
                {head && <div className="spot-group">{head}</div>}
                <button data-i={idx} className={`spot-row ${idx === i ? "sel" : ""} ${c.danger ? "danger" : ""}`} onMouseMove={() => setI(idx)} onClick={() => run(c)}>
                  {c.icon}
                  <span className="spot-text"><strong>{c.title}</strong><small>{c.hint}</small></span>
                  {idx === i && <CornerDownLeft size={15} />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
