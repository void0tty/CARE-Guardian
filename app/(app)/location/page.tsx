"use client";
import { Download, Trash2 } from "lucide-react";
import { useCareData } from "@/context/CareDataContext";
import { api, useLive } from "@/context/LiveContext";
import dynamic from "next/dynamic";
const LiveMap = dynamic(() => import("@/components/location/LiveMap").then((m) => m.LiveMap), { ssr: false, loading: () => <div className="lm-loading" /> });
import { Chip, PageHead } from "@/components/ui/kit";

export default function Location() {
  const { state } = useCareData();
  const { gps, trail, isOwner } = useLive();
  const cur = gps ? { lat: gps.lat, lng: gps.lng, ts: gps.ts, sat: gps.sat, src: gps.src } : state.latitude != null && state.longitude != null ? { lat: state.latitude, lng: state.longitude, ts: state.lastUpdate || Date.now(), src: "hub" } : null;
  const fresh = cur && Date.now() - cur.ts < 120_000;
  const km = trail.reduce((a, p, i) => { if (!i) return 0; const q = trail[i - 1]; return a + Math.hypot((p.lat - q.lat) * 111, (p.lng - q.lng) * 111 * Math.cos((p.lat * Math.PI) / 180)); }, 0);
  const gpx = () => {
    const x = `<?xml version="1.0"?><gpx version="1.1" creator="CARE"><trk><name>Wheelchair trail</name><trkseg>${trail.map((p) => `<trkpt lat="${p.lat}" lon="${p.lng}"><time>${new Date(p.ts).toISOString()}</time></trkpt>`).join("")}</trkseg></trk></gpx>`;
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([x], { type: "application/gpx+xml" })); a.download = "care-trail.gpx"; a.click();
  };
  return (
    <div className="loc-page">
      <PageHead title="Location" sub="Live position from the LoRa cap’s GPS on the Cardputer, or the sensor hub as a fallback. The trail keeps drawing even when map tiles are offline."
        aside={<div className="head-actions"><Chip tone={fresh ? "good" : "idle"}>{fresh ? "Live fix" : cur ? "Last known position" : "No fix yet"}</Chip><button className="pill-btn" onClick={gpx} disabled={trail.length < 2}><Download size={15} />GPX</button>{isOwner && <button className="pill-btn danger" disabled={!trail.length} onClick={async () => { if (confirm("Delete the saved trail?")) { await api("/api/gps", "DELETE"); location.reload(); } }}><Trash2 size={15} />Clear trail</button>}</div>} />
      <div className="loc-wrap reveal"><LiveMap className="loc-map" trail={trail} current={cur} /></div>
      <div className="loc-stats">
        <div className="panel"><span>Trail points</span><strong>{trail.length}</strong></div>
        <div className="panel"><span>Distance today</span><strong>{km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(2)} km`}</strong></div>
        <div className="panel"><span>Satellites</span><strong>{gps?.sat ?? "—"}</strong></div>
        <div className="panel"><span>Source</span><strong>{cur ? (cur.src === "lora" ? "LoRa" : cur.src === "hub" ? "Sensor hub" : "Cardputer GPS") : "—"}</strong></div>
      </div>
    </div>
  );
}
