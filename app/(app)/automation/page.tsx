"use client";
import { useState } from "react";
import { Fan, Lightbulb, Plug, Plus, Snowflake, Trash2 } from "lucide-react";
import { useControls } from "@/context/ControlsContext";
import { useLive } from "@/context/LiveContext";
import { Chip, PageHead, Section, Toggle } from "@/components/ui/kit";
import { DeviceKind } from "@/types/care";

const ICONS: Record<DeviceKind, typeof Lightbulb> = { light: Lightbulb, fan: Fan, ac: Snowflake, outlet: Plug, other: Plug };

export default function Automation() {
  const { devices, toggleDevice } = useControls();
  const { settings, saveSettings, canWrite, isOwner, bridge } = useLive();
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ room: "", name: "", kind: "light" as DeviceKind });
  const rooms = Array.from(new Set(devices.map((d) => d.room)));
  const on = devices.filter((d) => d.on).length;
  const add = async () => {
    if (!f.room.trim() || !f.name.trim() || !settings) return;
    await saveSettings({ devices: [...settings.devices, { id: "", room: f.room.trim(), name: f.name.trim(), kind: f.kind, on: false }] });
    setF({ room: f.room, name: "", kind: f.kind }); setAdding(false);
  };
  const remove = (id: string) => settings && saveSettings({ devices: settings.devices.filter((d) => d.id !== id) });
  return (
    <div>
      <PageHead title="Home automation" sub="Each switch publishes an MQTT message your relays can listen to." aside={<div className="head-actions"><Chip tone={on ? "good" : "idle"}>{on} of {devices.length} on</Chip>{isOwner && <button className="pill-btn primary" onClick={() => setAdding((v) => !v)}><Plus size={15} />Add device</button>}</div>} />
      {adding && (
        <div className="page-card add-form">
          <input placeholder="Room (e.g. Bedroom)" value={f.room} onChange={(e) => setF({ ...f, room: e.target.value })} aria-label="Room" />
          <input placeholder="Device (e.g. Ceiling light)" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-label="Device name" />
          <select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as DeviceKind })} aria-label="Type"><option value="light">Light</option><option value="fan">Fan</option><option value="ac">Air conditioner</option><option value="outlet">Outlet</option><option value="other">Other</option></select>
          <button className="pill-btn primary" onClick={add}>Save</button>
        </div>
      )}
      {devices.length === 0 && <div className="page-card empty-state"><Lightbulb size={26} /><strong>No devices yet</strong><p>{isOwner ? "Add your first light or fan with the button above." : "Ask the owner to add devices."}</p></div>}
      {rooms.map((room) => (
        <Section key={room} title={room}>
          <div className="automation-grid">
            {devices.filter((d) => d.room === room).map((d) => {
              const Icon = ICONS[d.kind];
              return (
                <div className={`automation-item ${d.on ? "lit" : ""}`} key={d.id}>
                  <div className="auto-icon"><Icon size={20} /></div>
                  <div><strong>{d.name}</strong><small>{d.on ? "On" : "Off"}</small></div>
                  {isOwner && <button className="icon-btn" onClick={() => remove(d.id)} aria-label={`Remove ${d.name}`}><Trash2 size={15} /></button>}
                  <Toggle on={d.on} label={`${room} ${d.name}`} onChange={() => canWrite && toggleDevice(d.id)} />
                </div>
              );
            })}
          </div>
        </Section>
      ))}
      {devices.length > 0 && <p className="muted-note">Topic: <code>{bridge.prefix}/home/&lt;device-id&gt;/set</code> with payload {`{"on": true}`}.</p>}
    </div>
  );
}
