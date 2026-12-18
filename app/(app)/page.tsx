"use client";
import { BatteryCharging, Camera, CircleStop, Droplets, HeartPulse, MessageSquareText, ShieldCheck, Thermometer, Wind } from "lucide-react";
import { useCareData } from "@/context/CareDataContext";
import { useControls } from "@/context/ControlsContext";
import { useLive } from "@/context/LiveContext";
import { useShell } from "@/components/shell/ShellContext";
import { NavLink } from "@/components/shell/NavLink";
import { Ecg, Gauge, LiveChart, Section, Toggle } from "@/components/ui/kit";
import dynamic from "next/dynamic";
const LiveMap = dynamic(() => import("@/components/location/LiveMap").then((m) => m.LiveMap), { ssr: false, loading: () => <div className="lm-loading" /> });
import { timeAgo } from "@/lib/utils";

const greet = () => { const h = new Date().getHours(); return h < 5 ? "Still up" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; };
const label = (s: string, a: string, b: string) => (s === "normal" ? a : s === "unavailable" ? "No reading" : b);

export default function Home() {
  const { state, alerts, history } = useCareData();
  const { devices, toggleDevice, requests, patient, wheelchair } = useControls();
  const { device, canWrite, chat, gps, trail } = useLive();
  const cur = gps ? { lat: gps.lat, lng: gps.lng, ts: gps.ts, sat: gps.sat, src: gps.src } : state.latitude != null && state.longitude != null ? { lat: state.latitude, lng: state.longitude, ts: state.lastUpdate || Date.now(), src: "hub" } : null;
  const last = [...chat].reverse().find((m) => m.from !== "system");
  const { requestStop } = useShell();
  const hr = state.heartRate;
  const active = alerts.filter((a) => !a.acknowledged).slice(0, 3);
  const cams = useControls().cameras.length;
  const pending = requests.filter((r) => r.status !== "resolved");
  const battery = device.online && device.bat != null ? Math.round(device.bat) : null;

  return (
    <div className="home">
      <header className="home-head">
        <p className="eyebrow">{patient.name} · {state.connected ? `updated ${timeAgo(state.lastUpdate)}` : "waiting for the wheelchair"}</p>
        <h1 className="hero-title">{greet()},<br /><em>{active.length || pending.length ? "a few things need you." : "all is calm."}</em></h1>
      </header>

      <div className="bento">
        <section className="tile t-pulse glass" data-status={hr.status}>
          <Gauge value={hr.value} min={40} max={160} status={hr.status}>
            <span className="g-label"><HeartPulse size={16} /> Heart rate</span>
            <strong>{hr.value == null ? "—" : Math.round(hr.value)}</strong>
            <span className="g-unit">{hr.value == null ? "no finger on sensor" : "beats per minute"}</span>
          </Gauge>
          <p className="g-note">{label(hr.status, "Within the normal range.", "Outside the range you set. Check the patient.")}</p>
        </section>

        <section className="tile t-vitals glass">
          <div className="vit"><span><Wind size={15} /> Oxygen</span><strong>{state.spo2.value == null ? "—" : Math.round(state.spo2.value)}<small>%</small></strong><em>{label(state.spo2.status, "Stable", "Low")}</em></div>
          <div className="vit"><span><Thermometer size={15} /> Room</span><strong>{state.roomTemp.value == null ? "—" : state.roomTemp.value.toFixed(1)}<small>°C</small></strong><em>{state.roomTemp.status === "unavailable" ? "No reading" : "Environment"}</em></div>
          <div className="vit"><span><Droplets size={15} /> Humidity</span><strong>{state.humidity.value == null ? "—" : Math.round(state.humidity.value)}<small>%</small></strong><em>{state.humidity.status === "unavailable" ? "No reading" : "Environment"}</em></div>
          <div className="vit"><span><BatteryCharging size={15} /> Battery</span><strong>{battery ?? "—"}<small>{battery != null ? "%" : ""}</small></strong><em>{battery != null ? "Cardputer" : "No reading"}</em></div>
        </section>

        <section className="tile t-chart"><LiveChart values={history.map((x) => x.hr)} min={45} max={140} unit=" bpm" label="Heart rate trend" hue="ember" height={170} /></section>

        <section className="tile t-ecg glass ecg-card"><Ecg bpm={hr.value} height={70} /><small>Beat rate is measured from the sensor; the wave shape is illustrative, not a medical ECG.</small></section>

        <section className="tile t-loc glass">
          <div className="t-loc-h"><span>Live location</span><NavLink href="/location">Open map</NavLink></div>
          <LiveMap trail={trail} current={cur} compact />
        </section>

        <section className="tile t-stop glass">
          <div className="stop-top">
            <span className={`dot ${wheelchair.emergencyStopped ? "bad" : ""}`} />
            <span>{!device.online ? "Cardputer offline" : wheelchair.emergencyStopped ? "Stop sent" : wheelchair.mode === "voice" ? "AI voice mode" : "Gyro mode"}</span>
            <NavLink href="/device" className="mini-link">Controls</NavLink>
          </div>
          <button className="big-stop" disabled={!canWrite} onClick={requestStop} aria-label="Emergency stop"><CircleStop size={34} /><span>Emergency stop</span></button>
          <p className="g-note">Asks you to confirm first.</p>
        </section>

        <section className="tile t-alerts glass">
          <div className="tile-h"><h2>Needs you</h2><NavLink href="/alerts" className="mini-link">All</NavLink></div>
          {active.length === 0 && pending.length === 0 ? (
            <div className="calm"><ShieldCheck size={22} /><div><strong>All clear</strong><p>No alerts or patient requests.</p></div></div>
          ) : (
            <ul className="mini-list">
              {pending.slice(0, 2).map((r) => <li key={r.id}><span className={`pip ${r.type === "emergency" ? "bad" : "info"}`} /><div><strong>{r.label}</strong><small>{timeAgo(r.timestamp)}</small></div></li>)}
              {active.map((a) => <li key={a.id}><span className={`pip ${a.severity === "critical" ? "bad" : a.severity === "warning" ? "warn" : "info"}`} /><div><strong>{a.sensor}</strong><small>{a.message}</small></div></li>)}
            </ul>
          )}
        </section>

        <section className="tile t-rooms glass">
          <div className="tile-h"><h2>Home</h2><NavLink href="/automation" className="mini-link">All devices</NavLink></div>
          <ul className="mini-list rooms">
            {devices.length === 0 && <li><div><strong>No devices yet</strong><small>Add lights and fans in Home automation</small></div></li>}
            {devices.slice(0, 4).map((d) => (
              <li key={d.id}><div><strong>{d.name}</strong><small>{d.room} · {d.on ? "On" : "Off"}</small></div><Toggle on={d.on} label={`${d.room} ${d.name}`} onChange={() => toggleDevice(d.id)} /></li>
            ))}
          </ul>
        </section>

        <NavLink href="/live-monitor" className="tile t-cam">
          <span className="cam-badge"><i /> {cams} added</span>
          <Camera size={30} />
          <strong>Camera</strong>
          <small>{cams ? "Open the live view" : "Add a stream address"}</small>
        </NavLink>

        <NavLink href="/talk" className="tile t-map glass talk-tile">
          <div className="tt-h"><MessageSquareText size={16} /><span>Latest conversation</span></div>
          {last ? <><p className="tt-text">“{last.text.length > 110 ? last.text.slice(0, 110) + "…" : last.text}”</p><small>{last.from === "patient" ? "Patient" : last.from === "ai" ? "Care AI" : last.from === "family" ? "Family" : "Request"} · {timeAgo(last.ts)}</small></> : <><p className="tt-text dim">No messages yet. Say hello to the patient.</p><small>Open Talk</small></>}
        </NavLink>
      </div>
    </div>
  );
}
