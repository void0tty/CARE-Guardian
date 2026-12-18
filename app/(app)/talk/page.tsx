"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Battery, Bot, Trash2, Gauge as GaugeIcon, Mic, MicOff, OctagonX, Radio, Send, Signal, User, Users, Wifi } from "lucide-react";
import { api, useLive } from "@/context/LiveContext";
import { useShell } from "@/components/shell/ShellContext";
import { Chip, PageHead, Segmented } from "@/components/ui/kit";

const QUICK = ["Hello, I am here with you.", "Do you need water?", "I am coming to you now.", "Are you feeling okay?", "Please rest, everything is fine.", "Dinner is ready."];
const LANGS = [{ id: "bn-BD", label: "বাংলা" }, { id: "en-US", label: "English" }, { id: "en-IN", label: "English (IN)" }] as const;
type LangId = (typeof LANGS)[number]["id"];

const hhmm = (t: number) => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const WHO: Record<string, { name: string; icon: React.ReactNode }> = {
  patient: { name: "Patient", icon: <User size={14} /> }, ai: { name: "Care AI", icon: <Bot size={14} /> },
  family: { name: "Family", icon: <Users size={14} /> }, request: { name: "Request", icon: <AlertTriangle size={14} /> }, system: { name: "System", icon: <Radio size={14} /> },
};

export default function Talk() {
  const { chat, device, bridge, say, cmd, canWrite, me, stream, isOwner } = useLive();
  const [seg, setSeg] = useState<"all" | "patient" | "ai" | "family" | "request">("all");
  const { requestStop } = useShell();
  const [text, setText] = useState("");
  const [interim, setInterim] = useState("");
  const [lang, setLang] = useState<LangId>("bn-BD");
  const [auto, setAuto] = useState(true);
  const [listening, setListening] = useState(false);
  const [level, setLevel] = useState(0);
  const [note, setNote] = useState<{ tone: "good" | "warn" | "bad"; msg: string } | null>(null);
  const [supported, setSupported] = useState(true);
  const rec = useRef<any>(null);
  const wantOn = useRef(false);
  const stopMeter = useRef<() => void>(() => {});
  const levelRef = useRef(0); const streamRef = useRef<MediaStream | null>(null); const stopRec = useRef<() => void>(() => {});
  const endRef = useRef<HTMLDivElement>(null);
  const autoRef = useRef(auto); autoRef.current = auto;

  useEffect(() => { setSupported(!!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [chat.length]);
  useEffect(() => { if (note) { const t = setTimeout(() => setNote(null), 4500); return () => clearTimeout(t); } }, [note]);

  const send = useCallback(async (t: string) => {
    const msg = t.trim(); if (!msg) return;
    const r = await say(msg);
    if (!r.ok) setNote({ tone: "bad", msg: r.error || "Could not send" });
    else if (!r.delivered) setNote({ tone: "warn", msg: "Saved. The Cardputer is offline, so it will be delivered the moment it reconnects." });
    else setNote({ tone: "good", msg: "Sent. The AI will say it to the patient." });
  }, [say]);

  const startMeter = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      streamRef.current = s;
      const ac = new AudioContext(); const an = ac.createAnalyser(); an.fftSize = 512; ac.createMediaStreamSource(s).connect(an);
      const buf = new Uint8Array(an.fftSize); let raf = 0;
      let shown = 0; const tick = () => { an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128)); const l = Math.min(1, m / 64); levelRef.current = l; if (Math.abs(l - shown) > .06) { shown = l; setLevel(l); } raf = requestAnimationFrame(tick); };
      tick();
      stopMeter.current = () => { cancelAnimationFrame(raf); s.getTracks().forEach((t) => t.stop()); ac.close(); setLevel(0); };
      return true;
    } catch { setNote({ tone: "bad", msg: "Microphone blocked. Allow it in the address bar, then try again." }); return false; }
  };

  const stopListening = useCallback(() => { wantOn.current = false; stopRec.current(); stopRec.current = () => {}; try { rec.current?.stop(); } catch {} stopMeter.current(); setListening(false); setInterim(""); }, []);

  // Fallback when the browser's speech service is blocked (installed app windows, no Google speech): record short phrases, the server transcribes them with Gemini.
  const startRecorder = useCallback(async () => {
    if (typeof MediaRecorder === "undefined") { setNote({ tone: "bad", msg: "This browser cannot record audio. Type the message instead." }); return; }
    stopMeter.current();
    if (!(await startMeter()) || !streamRef.current) return;
    const stream = streamRef.current; wantOn.current = true; setListening(true);
    setNote({ tone: "warn", msg: "Browser speech recognition is blocked here, so Gemini (server) transcribes what you say." });
    let mr: MediaRecorder | null = null; let chunks: Blob[] = []; let lastVoice = 0;
    const upload = async (blob: Blob) => {
      try {
        const ac = new AudioContext(); const dec = await ac.decodeAudioData(await blob.arrayBuffer()); ac.close();
        const n = Math.max(1, Math.round(dec.duration * 16000)); const oc = new OfflineAudioContext(1, n, 16000);
        const src = oc.createBufferSource(); src.buffer = dec; src.connect(oc.destination); src.start();
        const pcm = (await oc.startRendering()).getChannelData(0);
        const wav = new DataView(new ArrayBuffer(44 + pcm.length * 2)); const w = (o: number, t: string) => { for (let i = 0; i < t.length; i++) wav.setUint8(o + i, t.charCodeAt(i)); };
        w(0, "RIFF"); wav.setUint32(4, 36 + pcm.length * 2, true); w(8, "WAVEfmt "); wav.setUint32(16, 16, true); wav.setUint16(20, 1, true); wav.setUint16(22, 1, true); wav.setUint32(24, 16000, true); wav.setUint32(28, 32000, true); wav.setUint16(32, 2, true); wav.setUint16(34, 16, true); w(36, "data"); wav.setUint32(40, pcm.length * 2, true);
        for (let i = 0; i < pcm.length; i++) wav.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 32767, true);
        setInterim("…");
        const r = await api<{ text?: string; error?: string }>(`/api/stt?lang=${encodeURIComponent(lang)}`, "POST", undefined, new Blob([wav.buffer], { type: "audio/wav" }));
        setInterim("");
        if (!r.ok) { setNote({ tone: "bad", msg: r.data?.error || "Transcription failed" }); return; }
        const t = (r.data?.text || "").trim(); if (!t) return;
        if (autoRef.current) send(t); else setText((p) => (p ? p + " " : "") + t);
      } catch { setInterim(""); setNote({ tone: "bad", msg: "Could not process the recording." }); }
    };
    const iv = setInterval(() => {
      const now = Date.now(), l = levelRef.current;
      if (l > .12) { lastVoice = now; if (!mr) { chunks = []; mr = new MediaRecorder(stream); const c = chunks; const m = mr; m.ondataavailable = (e) => c.push(e.data); m.onstop = () => { if (c.length) { const b = new Blob(c, { type: m.mimeType || "audio/webm" }); if (b.size > 2500) void upload(b); } }; m.start(); } }
      else if (mr && now - lastVoice > 1300) { try { mr.stop(); } catch {} mr = null; }
    }, 100);
    stopRec.current = () => { clearInterval(iv); try { mr?.stop(); } catch {} mr = null; };
  }, [lang, send]);
  const startListening = useCallback(async () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { await startRecorder(); return; }
    void startMeter();
    const r = new SR(); r.lang = lang; r.interimResults = true; r.continuous = true; rec.current = r; wantOn.current = true;
    r.onresult = (e: any) => {
      let fin = "", itm = "";
      for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) fin += t; else itm += t; }
      setInterim(itm);
      if (fin.trim()) { if (autoRef.current) send(fin); else setText((p) => (p ? p + " " : "") + fin.trim()); }
    };
    r.onerror = (e: any) => { if (e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "audio-capture") { stopListening(); void startRecorder(); } else if (e.error === "network") { stopListening(); void startRecorder(); } };
    r.onend = () => { if (wantOn.current) { try { r.start(); } catch {} } else setListening(false); }; // Chrome ends sessions on silence; keep going while the user wants it
    try { r.start(); setListening(true); } catch { stopListening(); }
  }, [lang, send, stopListening, startRecorder]);
  useEffect(() => () => { wantOn.current = false; try { rec.current?.stop(); } catch {} stopMeter.current(); }, []);
  useEffect(() => { if (listening) { stopListening(); } /* language changed while listening */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const online = device.online && Date.now() - device.lastSeen < 5 * 60_000 || device.online;
  const mode = device.mode === "voice" ? "voice" : "manual";
  const counts = useMemo(() => { const c = { all: 0, patient: 0, ai: 0, family: 0, request: 0 }; for (const m of chat) { if (m.from === "system") continue; c.all++; if (m.from in c) c[m.from as "patient"]++; } return c; }, [chat]);
  const shown = useMemo(() => chat.filter((m) => m.from !== "system" && (seg === "all" || m.from === seg)), [chat, seg]);
  const SEGS = [{ id: "all", label: "Everything", n: counts.all }, { id: "patient", label: "Patient", n: counts.patient }, { id: "ai", label: "AI", n: counts.ai }, { id: "family", label: "Family", n: counts.family }, { id: "request", label: "Requests", n: counts.request }] as const;
  const clearSeg = async () => {
    const label = seg === "all" ? "the whole conversation" : `all ${SEGS.find((s) => s.id === seg)!.label.toLowerCase()} messages`;
    if (!confirm(`Delete ${label}? This cannot be undone.`)) return;
    const r = await api(`/api/chat?from=${seg}`, "DELETE");
    setNote(r.ok ? { tone: "good", msg: `Deleted ${r.data.removed ?? 0} message(s).` } : { tone: "bad", msg: r.data?.error || "Could not delete" });
  };
  const latestRequest = useMemo(() => [...chat].reverse().find((m) => m.from === "request" && m.status !== "resolved"), [chat]);

  return (
    <div className="talk">
      <PageHead title="Talk with patient" sub="Speak or type here. The Cardputer’s AI rephrases it gently and says it to the patient. What the patient says comes back as text." aside={<Chip tone={online ? "good" : "idle"}>{online ? "Cardputer online" : "Cardputer offline"}</Chip>} />

      <div className="talk-grid">
        <section className="page-card talk-main">
          {!online && <div className="talk-banner warn"><AlertTriangle size={16} />{bridge.state !== "connected" ? "The server is not connected to the MQTT broker. Open Settings → Connection." : "Waiting for the Cardputer. Messages are saved and delivered when it comes online."}</div>}
          {latestRequest && <div className="talk-banner bad"><AlertTriangle size={16} /><strong>Patient request:</strong> {latestRequest.text}</div>}

          <div className="talk-segs" role="tablist" aria-label="Conversation sections">
            {SEGS.map((s) => <button key={s.id} role="tab" aria-selected={seg === s.id} className={seg === s.id ? "on" : ""} onClick={() => setSeg(s.id)}>{s.label}<i>{s.n}</i></button>)}
            {isOwner && <button className="seg-clear" onClick={clearSeg} disabled={!shown.length} title={seg === "all" ? "Delete the whole conversation" : "Delete this section"}><Trash2 size={14} />Clear</button>}
          </div>
          <div className="talk-log" role="log" aria-live="polite" aria-label="Conversation">
            {shown.length === 0 && <div className="talk-empty"><Bot size={28} /><strong>{seg === "all" ? "No messages yet" : "Nothing in this section"}</strong><p>{seg === "all" ? "When the patient speaks to the AI, or you send something, it appears here." : "Messages of this kind appear here."}</p></div>}
            {shown.map((m) => {
              const w = WHO[m.from] || WHO.system;
              const mine = m.from === "family";
              return (
                <div key={m.id} className={`msg ${m.from} ${mine ? "mine" : ""} ${m.urgent ? "urgent" : ""}`}>
                  <div className="msg-meta">{w.icon}<span>{mine ? (m.name || "You") : w.name}</span><time>{hhmm(m.ts)}</time>{m.urgent && <b>URGENT</b>}{mine && m.delivered === false && <em>waiting for Cardputer</em>}</div>
                  <p>{m.text}</p>
                </div>
              );
            })}
            {interim && <div className="msg family mine ghost"><p>{interim}…</p></div>}
            <div ref={endRef} />
          </div>

          {note && <div className={`talk-note ${note.tone}`} role="status">{note.msg}</div>}

          {canWrite ? (
            <>
              <div className="quick-phrases">{QUICK.map((q) => <button key={q} onClick={() => send(q)}>{q}</button>)}</div>
              <form className="composer" onSubmit={(e) => { e.preventDefault(); send(text); setText(""); }}>
                <button type="button" className={`mic ${listening ? "on" : ""}`} onClick={() => (listening ? stopListening() : startListening())} aria-pressed={listening} aria-label={listening ? "Stop listening" : "Start speaking"} style={{ ["--lvl" as string]: level }}>
                  <i />{listening ? <MicOff size={20} /> : <Mic size={20} />}
                </button>
                <textarea value={text} rows={1} placeholder={listening ? "Listening… speak now" : `Message to the patient`} onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(text); setText(""); } }} aria-label="Message" />
                <button className="send" disabled={!text.trim()} aria-label="Send"><Send size={18} /></button>
              </form>
              <div className="composer-opts">
                <Segmented label="Speech language" value={lang} onChange={setLang} options={LANGS.map((l) => ({ id: l.id, label: l.label }))} />
                <label className="check"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> Send automatically when I pause</label>
                
              </div>
            </>
          ) : <p className="muted-note">Your account is view-only, so you can read the conversation but not send.</p>}
        </section>

        <aside className="talk-side">
          <section className="page-card side-card">
            <h3>Wheelchair</h3>
            <div className="kv"><span><Radio size={14} /> Mode</span><strong>{!online ? "—" : mode === "voice" ? "AI voice" : "Gyro (manual)"}</strong></div>
            <div className="kv"><span><GaugeIcon size={14} /> Moving</span><strong>{!online ? "—" : device.phase && device.phase !== "idle" ? `${device.dir || ""} · ${device.phase}` : "Stopped"}</strong></div>
            <div className="kv"><span><Bot size={14} /> AI</span><strong>{!online ? "—" : device.ai || "idle"}</strong></div>
            <div className="kv"><span><Battery size={14} /> Battery</span><strong>{device.bat != null && online ? `${Math.round(device.bat)}%` : "—"}</strong></div>
            <div className="kv"><span><Wifi size={14} /> Wi‑Fi</span><strong>{device.rssi != null && online ? `${device.rssi} dBm` : "—"}</strong></div>
            <div className="kv"><span><Signal size={14} /> Wheelchair link</span><strong>{!online ? "—" : device.esp ? "Connected" : "No receiver"}</strong></div>
            {canWrite && <>
              <Segmented label="Control mode" value={mode} onChange={(v) => { cmd({ cmd: "mode", value: v }); setNote({ tone: "good", msg: v === "voice" ? "Asked the Cardputer to switch to AI voice mode." : "Asked the Cardputer to switch to gyro mode." }); }} options={[{ id: "manual", label: "Gyro" }, { id: "voice", label: "AI voice" }]} />
              <button className="big-stop slim" onClick={requestStop}><OctagonX size={20} /><span>Stop wheelchair</span></button>
            </>}
          </section>
          <section className="page-card side-card">
            <h3>How it works</h3>
            <ol className="how">
              <li><b>You</b> speak or type here.</li>
              <li>The text reaches the Cardputer over MQTT.</li>
              <li>Its AI rephrases it kindly and says it aloud.</li>
              <li>If the patient answers the AI, the words come back here.</li>
            </ol>
            <small className="g-note">Link: {stream === "open" ? "live" : "reconnecting…"} · broker {bridge.state}</small>
          </section>
        </aside>
      </div>
    </div>
  );
}
