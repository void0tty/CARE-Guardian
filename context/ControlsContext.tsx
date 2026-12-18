"use client";
// Real facade over the server: patient requests = chat messages of kind "request", home devices/cameras/contacts = saved settings,
// wheelchair control = MQTT commands, history = server event log.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, useLive } from "./LiveContext";
import { PatientRequest, RequestType, HomeDevice, CameraFeed, EmergencyContact, GuardianProfile, PatientProfile, HistoryEvent, HistoryCategory } from "@/types/care";

export const REQUEST_LABELS: Record<RequestType, string> = {
  water: "Needs water", food: "Needs food", bathroom: "Needs bathroom assistance", assistance: "Needs general assistance",
  call: "Requesting a call", emergency: "Emergency - needs help now", general: "General help request",
};
export function requestType(t: string): RequestType {
  const s = t.toLowerCase();
  if (/emergenc|urgent|help me now|জরুরি|বাঁচাও/.test(s)) return "emergency";
  if (/water|drink|পানি|thirst/.test(s)) return "water";
  if (/food|eat|hungry|খাব|খিদে/.test(s)) return "food";
  if (/bath|toilet|washroom|বাথরুম|টয়লেট/.test(s)) return "bathroom";
  if (/call|phone|ফোন/.test(s)) return "call";
  if (/help|assist|সাহায্য/.test(s)) return "assistance";
  return "general";
}
interface Ctx {
  requests: PatientRequest[]; acknowledgeRequest: (id: string) => void; resolveRequest: (id: string) => void;
  devices: HomeDevice[]; toggleDevice: (id: string) => void;
  cameras: (CameraFeed & { url: string })[];
  wheelchair: { mode: string; online: boolean; emergencyStopped: boolean; dir?: string; phase?: string };
  setWheelchairMode: (m: "manual" | "voice") => void; emergencyStop: () => void; resumeFromStop: () => void;
  contacts: EmergencyContact[]; guardian: GuardianProfile; patient: PatientProfile;
  history: HistoryEvent[]; refreshHistory: () => void;
}
const C = createContext<Ctx | null>(null);
const noop = () => {};

export function ControlsProvider({ children }: { children: React.ReactNode }) {
  const { chat, settings, device, cmd, setRequestStatus, saveSettings } = useLive();
  const [stopped, setStopped] = useState(false);
  const [history, setHistory] = useState<HistoryEvent[]>([]);

  const requests = useMemo<PatientRequest[]>(() => chat.filter((m) => m.from === "request").map((m) => ({ id: m.id, type: m.urgent ? "emergency" : requestType(m.text), label: m.text, timestamp: m.ts, status: m.status || "pending" })).reverse(), [chat]);
  const refreshHistory = useCallback(async () => {
    const r = await api<{ events: { id: string; type: string; a?: string; b?: string; ts: number }[] }>("/api/history");
    if (!r.ok) return;
    const cat = (t: string): HistoryCategory => (t === "request" ? "request" : t === "alert" ? "alert" : t === "home" ? "location" : "wheelchair");
    setHistory(r.data.events.map((e) => ({ id: e.id, category: cat(e.type), title: titleFor(e), detail: detailFor(e), timestamp: e.ts })).reverse());
  }, []);
  useEffect(() => { refreshHistory(); }, [refreshHistory, chat.length]);

  const devices = useMemo<HomeDevice[]>(() => (settings?.devices || []).map((d) => ({ ...d })), [settings]);
  const toggleDevice = useCallback(async (id: string) => {
    const d = settings?.devices.find((x) => x.id === id); if (!d) return;
    await api("/api/home", "POST", { id, on: !d.on });
    // server emits "settings" over SSE which reloads; save locally as a fallback
    saveSettings({}).catch(noop);
  }, [settings, saveSettings]);

  const value: Ctx = {
    requests, acknowledgeRequest: (id) => setRequestStatus(id, "acknowledged"), resolveRequest: (id) => setRequestStatus(id, "resolved"),
    devices, toggleDevice,
    cameras: (settings?.cameras || []).map((c) => ({ ...c, connected: !!c.url })),
    wheelchair: { mode: device.mode || "unknown", online: device.online, emergencyStopped: stopped, dir: device.dir, phase: device.phase },
    setWheelchairMode: (m) => { cmd({ cmd: "mode", value: m }); },
    emergencyStop: () => { setStopped(true); cmd({ cmd: "stop" }); }, resumeFromStop: () => setStopped(false),
    contacts: settings?.contacts || [],
    guardian: settings?.guardian || { name: "", relation: "", phone: "", email: "" },
    patient: settings?.patient || { name: "Patient", age: 0, condition: "", wheelchairId: "" },
    history, refreshHistory,
  };
  return <C.Provider value={value}>{children}</C.Provider>;
}
function titleFor(e: { type: string; a?: string; b?: string }) {
  switch (e.type) {
    case "drive": return `Voice drive: ${e.a}`; case "mode": return `Mode changed to ${e.a}`; case "alert": return `Device alert`;
    case "delivered": return "Message delivered to patient"; case "cmd": return e.a === "stop" ? "Stop sent to wheelchair" : `Mode command: ${e.b}`;
    case "home": return `${e.a} turned ${e.b}`; case "request": return `Request ${e.b}`; case "offline": return "Cardputer went offline"; default: return e.type;
  }
}
function detailFor(e: { type: string; a?: string; b?: string }) { return e.type === "request" ? e.a || "" : e.type === "drive" ? e.b || "" : e.type === "alert" ? `${e.a || ""} ${e.b || ""}`.trim() : ""; }
export function useControls() { const c = useContext(C); if (!c) throw new Error("useControls must be used within ControlsProvider"); return c; }
