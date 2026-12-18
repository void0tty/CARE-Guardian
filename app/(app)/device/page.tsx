"use client";
import { Bot, CircleStop, Cpu, Gauge as G, Hand, Radio, Wifi } from "lucide-react";
import { useCareData } from "@/context/CareDataContext";
import { useControls } from "@/context/ControlsContext";
import { useLive } from "@/context/LiveContext";
import { useShell } from "@/components/shell/ShellContext";
import { Chip, PageHead, Section, Segmented } from "@/components/ui/kit";
import { timeAgo } from "@/lib/utils";

export default function Device() {
  const { state } = useCareData();
  const { device, bridge, canWrite } = useLive();
  const { wheelchair, setWheelchairMode, resumeFromStop } = useControls();
  const { requestStop } = useShell();
  const on = device.online;
  const mode = device.mode === "voice" ? "voice" : "manual";
  const tilt = (v?: number) => (v == null ? 50 : Math.max(0, Math.min(100, 50 + (v / 70) * 50)));
  return (
    <div>
      <PageHead title="Wheelchair" sub="Live status from the Cardputer, mode control and the emergency stop." aside={<Chip tone={!on ? "idle" : wheelchair.emergencyStopped ? "bad" : "good"}>{!on ? "Cardputer offline" : wheelchair.emergencyStopped ? "Stop sent" : "Ready"}</Chip>} />
      <div className="two-col">
        <div className="stack">
          <Section title="Control mode" hint="Gyro uses the patient’s head tilt. AI voice takes short spoken commands: forward, back, left, right, stop.">
            <div className="page-card">
              <Segmented label="Control mode" value={mode} options={[{ id: "manual", label: "Gyro (manual)" }, { id: "voice", label: "AI voice" }]} onChange={(m) => canWrite && setWheelchairMode(m)} />
              <div className="mode-cards">
                <div className={`mode-card ${mode === "manual" ? "sel" : ""}`}><Hand size={22} /><strong>Gyro</strong><small>Head tilt steers. Cardputer sends angles to the chair over ESP-NOW.</small></div>
                <div className={`mode-card ${mode === "voice" ? "sel" : ""}`}><Bot size={22} /><strong>AI voice</strong><small>Each command is one short move, then a gentle brake. Never continuous.</small></div>
              </div>
              {!canWrite && <p className="muted-note">View-only account: you cannot change the mode.</p>}
              {!on && <p className="muted-note">The Cardputer is offline. The command is only delivered while it is connected.</p>}
            </div>
          </Section>
          <Section title="Emergency" hint="Sends STOP to the Cardputer immediately. Any key on the device also stops motion.">
            <div className="page-card device-control">
              <button className="emergency-button" onClick={requestStop} disabled={!canWrite}><CircleStop size={20} />Stop wheelchair</button>
              {wheelchair.emergencyStopped && <button className="btn wide" onClick={resumeFromStop}>Clear stop notice</button>}
            </div>
          </Section>
        </div>
        <div className="stack">
          <Section title="Live from the Cardputer" hint={on ? `Last seen ${timeAgo(device.lastSeen)}` : "Nothing received yet"}>
            <div className="page-card">
              <div className="motion-row">
                <div className="tilt"><span>Pitch</span><div className="tilt-bar"><i style={{ left: `${tilt(device.pitch)}%` }} /></div><b>{device.pitch != null ? `${device.pitch.toFixed(0)}°` : "—"}</b></div>
                <div className="tilt"><span>Roll</span><div className="tilt-bar"><i style={{ left: `${tilt(device.roll)}%` }} /></div><b>{device.roll != null ? `${device.roll.toFixed(0)}°` : "—"}</b></div>
              </div>
              <div className="settings-row"><div><strong>Movement</strong><p>{on ? (device.phase && device.phase !== "idle" ? `${device.dir} · ${device.phase}` : "Stopped") : "—"}</p></div><Chip tone={device.phase && device.phase !== "idle" ? "warn" : "idle"}>{device.dir || "stop"}</Chip></div>
              <div className="settings-row"><div><strong>Gyroscope</strong><p>Built-in BMI270</p></div><Chip tone={on ? (device.gyro ? "good" : "bad") : "idle"}>{on ? (device.gyro ? "Working" : "Fault") : "—"}</Chip></div>
              <div className="settings-row"><div><strong>Wheelchair receiver</strong><p>ESP-NOW · {device.txok ?? 0} sent, {device.txfail ?? 0} failed</p></div><Chip tone={on ? (device.esp ? "good" : "warn") : "idle"}>{on ? (device.esp ? "Linked" : "No ack") : "—"}</Chip></div>
              <div className="battery-row"><span>Battery</span><strong>{device.bat != null && on ? `${Math.round(device.bat)}%` : "—"}</strong></div>
              <div className="battery"><span style={{ width: `${on ? device.bat ?? 0 : 0}%` }} /></div>
            </div>
          </Section>
          <Section title="Connections">
            <div className="page-card">
              <div className="settings-row"><div><strong><Cpu size={14} /> Sensor hub</strong><p>ESP8266 → MQTT</p></div><Chip tone={state.connected ? "good" : "warn"}>{state.connected ? "Online" : "Offline"}</Chip></div>
              <div className="settings-row"><div><strong><Radio size={14} /> MQTT broker</strong><p>{bridge.url || "Not configured"}</p></div><Chip tone={bridge.state === "connected" ? "good" : bridge.state === "error" ? "bad" : "warn"}>{bridge.state}</Chip></div>
              <div className="settings-row"><div><strong><Wifi size={14} /> Cardputer Wi‑Fi</strong><p>{device.ip || "—"}</p></div><Chip tone="idle">{device.rssi != null && on ? `${device.rssi} dBm` : "—"}</Chip></div>
              <div className="settings-row"><div><strong>Local panel</strong><p>Control page on the Cardputer itself. Works without internet or this server: same Wi‑Fi, or its own network “CARE-xxxx” when offline.</p></div>{device.ip && on ? <a className="pill-btn" href={`http://${device.ip}/`} target="_blank" rel="noreferrer">Open</a> : <Chip tone="idle">—</Chip>}</div>
              <div className="settings-row"><div><strong><G size={14} /> AI session</strong><p>Gemini Live on the device</p></div><Chip tone="idle">{on ? device.ai || "idle" : "—"}</Chip></div>
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
