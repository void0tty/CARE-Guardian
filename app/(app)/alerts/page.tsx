"use client";
import { useState } from "react";
import { BellRing, CheckCircle2, Droplets, HandHelping, Phone, ShowerHead, Siren, UtensilsCrossed } from "lucide-react";
import { useCareData } from "@/context/CareDataContext";
import { useControls } from "@/context/ControlsContext";
import { useLive } from "@/context/LiveContext";
import { timeAgo } from "@/lib/utils";
import { RequestType } from "@/types/care";
import { Chip, PageHead, Segmented } from "@/components/ui/kit";

const ICONS: Record<RequestType, typeof Droplets> = { water: Droplets, food: UtensilsCrossed, bathroom: ShowerHead, assistance: HandHelping, call: Phone, emergency: Siren, general: HandHelping };

export default function Alerts() {
  const { alerts, acknowledge } = useCareData();
  const { requests, acknowledgeRequest, resolveRequest } = useControls();
  const { canWrite } = useLive();
  const [tab, setTab] = useState<"alerts" | "requests">("requests");
  const open = requests.filter((r) => r.status !== "resolved");
  const total = alerts.filter((a) => !a.acknowledged).length + open.length;
  return (
    <div>
      <PageHead title="Alerts" sub="Requests the patient made through the AI, and health threshold alerts." aside={<Chip tone={total ? "warn" : "good"}>{total ? `${total} need attention` : "All clear"}</Chip>} />
      <Segmented label="Alert type" value={tab} onChange={setTab} options={[{ id: "requests", label: open.length ? `Patient requests (${open.length})` : "Patient requests" }, { id: "alerts", label: "Health alerts" }]} />
      <div className="gap" />
      {tab === "alerts" && (
        <div className="page-card swap" key="a">
          {alerts.length === 0 ? (
            <div className="alert-item"><div className="alert-icon alert-info"><CheckCircle2 size={20} /></div><div className="alert-copy"><strong>No health alerts</strong><p>Heart rate, oxygen and temperatures are inside the limits set in Settings.</p></div></div>
          ) : alerts.map((a) => (
            <div className="alert-item" key={a.id}>
              <div className={`alert-icon alert-${a.severity}`}><BellRing size={20} /></div>
              <div className="alert-copy grow"><strong>{a.sensor}</strong><p>{a.message}{a.value ? ` (${a.value})` : ""}</p><time>{timeAgo(a.timestamp)}</time></div>
              {!a.acknowledged ? <button className="pill-btn" onClick={() => acknowledge(a.id)}>Acknowledge</button> : <span className="done">Acknowledged</span>}
            </div>
          ))}
        </div>
      )}
      {tab === "requests" && (
        <div className="page-card swap" key="r">
          {requests.length === 0 ? (
            <div className="alert-item"><div className="alert-icon alert-info"><CheckCircle2 size={20} /></div><div className="alert-copy"><strong>No patient requests</strong><p>When the patient asks the AI for water, help or a call, it shows up here and as a sound on this page.</p></div></div>
          ) : requests.map((r) => {
            const Icon = ICONS[r.type];
            return (
              <div className={`request-item ${r.status === "resolved" ? "resolved" : ""}`} key={r.id}>
                <div className={`request-icon ${r.type === "emergency" ? "emergency" : ""}`}><Icon size={20} /></div>
                <div className="request-copy"><strong>{r.label}</strong><time>{timeAgo(r.timestamp)} · {r.status}</time></div>
                {canWrite && <div className="request-actions">
                  {r.status === "pending" && <button className="pill-btn" onClick={() => acknowledgeRequest(r.id)}>Acknowledge</button>}
                  {r.status !== "resolved" && <button className="pill-btn primary" onClick={() => resolveRequest(r.id)}>Resolve</button>}
                </div>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
