"use client";
import { useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { api } from "@/context/LiveContext";
import { useLive } from "@/context/LiveContext";
import { Chip, PageHead } from "@/components/ui/kit";

type Row = { time: number; kind: "chat" | "event" | "vitals"; title: string; detail: string };
const KINDS = [["all", "Everything"], ["chat", "Conversation"], ["event", "Wheelchair & home"], ["vitals", "Vitals"]] as const;
const RANGES = [["1h", 3600e3], ["24h", 864e5], ["7d", 6048e5], ["all", 0]] as const;

export default function History() {
  const { chat } = useLive();
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>("all");
  const [range, setRange] = useState<(typeof RANGES)[number][0]>("24h");
  const [data, setData] = useState<{ events: any[]; vitals: any[]; chat: any[] } | null>(null);
  useEffect(() => {
    const ms = RANGES.find((r) => r[0] === range)![1];
    api(`/api/history?since=${ms ? Date.now() - ms : 0}`).then((r) => r.ok && setData(r.data));
  }, [range, chat.length]);
  const rows = useMemo<Row[]>(() => {
    if (!data) return [];
    const c: Row[] = data.chat.map((m) => ({ time: m.ts, kind: "chat", title: ({ patient: "Patient said", ai: "AI replied", family: "Family sent", request: "Patient request", system: "System" } as Record<string, string>)[m.from] || m.from, detail: m.text }));
    const e: Row[] = data.events.map((x) => ({ time: x.ts, kind: "event", title: x.type, detail: [x.a, x.b].filter(Boolean).join(" · ") }));
    const v: Row[] = data.vitals.map((x) => ({ time: x.ts, kind: "vitals", title: "Vitals sample", detail: [x.hr != null ? `${Math.round(x.hr)} bpm` : "", x.spo2 != null ? `${Math.round(x.spo2)}% SpO₂` : "", x.roomTemp != null ? `${x.roomTemp.toFixed(1)}°C` : ""].filter(Boolean).join(" · ") }));
    return [...c, ...e, ...v].sort((a, b) => b.time - a.time);
  }, [data]);
  const shown = (kind === "all" ? rows.filter((r) => r.kind !== "vitals") : rows.filter((r) => r.kind === kind)).slice(0, 300);
  const csv = () => {
    const body = ["time,type,title,detail", ...shown.map((r) => [new Date(r.time).toISOString(), r.kind, r.title, r.detail].map((s) => `"${String(s).replace(/"/g, '""')}"`).join(","))].join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type: "text/csv" })); a.download = "care-history.csv"; a.click();
  };
  return (
    <div>
      <PageHead title="History" sub="Saved on the server, so it is still here after you close the page." aside={<div className="head-actions"><Chip tone="idle">{shown.length} entries</Chip><button className="pill-btn" onClick={csv}><Download size={15} />CSV</button></div>} />
      <div className="filter-row" role="group" aria-label="Type">{KINDS.map(([id, l]) => <button key={id} className={`filter-chip ${kind === id ? "active" : ""}`} aria-pressed={kind === id} onClick={() => setKind(id)}>{l}</button>)}
        <span className="filter-sep" />{RANGES.map(([id]) => <button key={id} className={`filter-chip ${range === id ? "active" : ""}`} aria-pressed={range === id} onClick={() => setRange(id)}>{id === "all" ? "All time" : `Last ${id}`}</button>)}</div>
      <div className="page-card table-wrap" key={kind + range}>
        <table className="data-table"><thead><tr><th>Time</th><th>What</th><th>Detail</th></tr></thead>
          <tbody>{shown.map((r, i) => <tr key={i}><td>{new Date(r.time).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</td><td>{r.title}</td><td>{r.detail}</td></tr>)}</tbody></table>
        {data && shown.length === 0 && <p className="empty-row">Nothing in this period.</p>}
        {!data && <p className="empty-row">Loading…</p>}
      </div>
    </div>
  );
}
