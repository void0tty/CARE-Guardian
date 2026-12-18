"use client";
import { useState } from "react";
import { Camera, Maximize2, Plus, Trash2, X } from "lucide-react";
import { useControls } from "@/context/ControlsContext";
import { useLive } from "@/context/LiveContext";
import { Chip, PageHead } from "@/components/ui/kit";

export default function LiveMonitor() {
  const { cameras } = useControls();
  const { settings, saveSettings, isOwner } = useLive();
  const [full, setFull] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ name: "", location: "", url: "" });
  const [bad, setBad] = useState<Record<string, boolean>>({});
  const fc = cameras.find((c) => c.id === full);
  const live = cameras.filter((c) => c.url && !bad[c.id]).length;
  const add = async () => { if (!settings || !f.name.trim() || !/^https?:\/\//.test(f.url)) return; await saveSettings({ cameras: [...settings.cameras, { id: "", ...f }] }); setF({ name: "", location: "", url: "" }); setAdding(false); };
  const Feed = ({ cam, big }: { cam: (typeof cameras)[number]; big?: boolean }) => (
    <div className="camera-overlay">
      {cam.url && !bad[cam.id] && /* eslint-disable-next-line @next/next/no-img-element */ <img className="cam-img" src={cam.url} alt={cam.name} onError={() => setBad((b) => ({ ...b, [cam.id]: true }))} />}
      <div className="camera-label"><span>{cam.name}</span><span className="camera-live" style={{ opacity: cam.url && !bad[cam.id] ? 1 : 0.55 }}><span />{cam.url && !bad[cam.id] ? "Live" : bad[cam.id] ? "Unreachable" : "No stream"}</span></div>
      {(!cam.url || bad[cam.id]) && <div className="camera-center"><div className="cam-ring"><Camera size={26} /></div><p>{bad[cam.id] ? "The stream address did not answer." : "Add a stream address to see video here."}</p></div>}
      <div className="camera-label"><span>{cam.location}</span>{!big && <button className="camera-expand" onClick={() => setFull(cam.id)} aria-label={`Full screen ${cam.name}`}><Maximize2 size={15} /></button>}</div>
    </div>
  );
  return (
    <div>
      <PageHead title="Camera" sub="Shows an MJPEG or snapshot URL from your own camera (ESP32‑CAM, IP camera, or a go2rtc/MediaMTX stream)." aside={<div className="head-actions"><Chip tone={live ? "good" : "idle"}>{live ? `${live} live` : "No streams"}</Chip>{isOwner && <button className="pill-btn primary" onClick={() => setAdding((v) => !v)}><Plus size={15} />Add camera</button>}</div>} />
      {adding && (
        <div className="page-card add-form">
          <input placeholder="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-label="Camera name" />
          <input placeholder="Location" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} aria-label="Location" />
          <input placeholder="http://192.168.0.50:81/stream" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} aria-label="Stream URL" />
          <button className="pill-btn primary" onClick={add}>Save</button>
        </div>
      )}
      {cameras.length === 0 && <div className="page-card empty-state"><Camera size={26} /><strong>No cameras added</strong><p>{isOwner ? "Add one with its stream URL." : "Ask the owner to add a camera."}</p></div>}
      <div className="camera-grid">{cameras.map((cam) => (
        <div className="camera-card" key={cam.id}><Feed cam={cam} />{isOwner && <button className="icon-btn cam-del" onClick={() => settings && saveSettings({ cameras: settings.cameras.filter((c) => c.id !== cam.id) })} aria-label={`Remove ${cam.name}`}><Trash2 size={15} /></button>}</div>
      ))}</div>
      <p className="muted-note" style={{ marginTop: 16 }}>Browsers block http streams on https sites. Run this app on http inside your home network, or serve the camera over https.</p>
      {fc && <div className="camera-card full"><button className="camera-close" onClick={() => setFull(null)} aria-label="Close full screen"><X size={20} /></button><Feed cam={fc} big /></div>}
    </div>
  );
}
