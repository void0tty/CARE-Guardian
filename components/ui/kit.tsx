"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { NavLink } from "@/components/shell/NavLink";

export function PageHead({ title, sub, aside }: { title: string; sub?: string; aside?: React.ReactNode }) {
  return (
    <div className="page-title">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {aside}
    </div>
  );
}

export function Section({ title, hint, href, linkLabel = "Open", children }: { title: string; hint?: string; href?: string; linkLabel?: string; children: React.ReactNode }) {
  return (
    <section className="sec">
      <div className="section-title">
        <div><h2>{title}</h2>{hint && <p>{hint}</p>}</div>
        {href && <NavLink href={href} className="mini-link">{linkLabel}<ChevronRight size={14} /></NavLink>}
      </div>
      {children}
    </section>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} className={`toggle ${on ? "on" : ""}`} onClick={onChange}>
      <span />
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  const idx = Math.max(0, options.findIndex((o) => o.id === value));
  return (
    <div className="segmented" role="tablist" aria-label={label} style={{ ["--n" as string]: options.length, ["--i" as string]: idx }}>
      <i className="seg-thumb" />
      {options.map((o) => (
        <button key={o.id} role="tab" aria-selected={o.id === value} className={o.id === value ? "active" : ""} onClick={() => onChange(o.id)}>{o.label}</button>
      ))}
    </div>
  );
}

type Tone = "good" | "warn" | "bad" | "idle";
export function Chip({ tone = "good", children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={`status-chip status-${tone === "idle" ? "idle" : tone === "good" ? "good" : tone === "warn" ? "warn" : "bad"}`}>{children}</span>;
}

/** Smooth monotone path through points (viewBox 0..100 x, 0..100 y). */
function smooth(pts: Array<[number, number]>) {
  if (pts.length < 2) return "";
  const n = pts.length;
  const dx: number[] = [], m: number[] = [], t: number[] = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = (pts[i + 1][1] - pts[i][1]) / (dx[i] || 1); }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${pts[i][0] + h},${pts[i][1] + t[i] * h} ${pts[i + 1][0] - h},${pts[i + 1][1] - t[i + 1] * h} ${pts[i + 1][0]},${pts[i + 1][1]}`;
  }
  return d;
}

let uid = 0;
export function LiveChart({ values, min, max, unit, label, decimals = 0, height = 150, hue = "iris" }: {
  values: Array<number | null>; min: number; max: number; unit: string; label: string; decimals?: number; height?: number; hue?: "iris" | "ember" | "mint";
}) {
  const id = useRef(`g${++uid}`).current;
  const [hover, setHover] = useState<number | null>(null);
  const clean = useMemo(() => values.filter((v): v is number => typeof v === "number" && Number.isFinite(v)), [values]);
  const pts = useMemo<Array<[number, number]>>(() => clean.map((v, i) => [
    (i / Math.max(1, clean.length - 1)) * 100,
    92 - ((Math.min(max, Math.max(min, v)) - min) / Math.max(1, max - min)) * 84,
  ]), [clean, min, max]);
  const line = smooth(pts);
  const cur = clean.length ? clean[clean.length - 1] : null;
  const shown = hover !== null && clean[hover] !== undefined ? clean[hover] : cur;
  const at = hover !== null ? pts[hover] : pts[pts.length - 1];
  const fmt = (v: number | null) => (v == null ? "—" : v.toFixed(decimals));

  return (
    <div className={`trend-card hue-${hue}`}>
      <div className="trend-head">
        <div>
          <span className="eyebrow">{label}</span>
          <div className="trend-value">{fmt(shown)}<small>{shown == null ? "" : unit}</small></div>
        </div>
        <span className={`live-pill ${clean.length ? "" : "idle"}`}><span />{clean.length ? (hover !== null ? "Sample" : "Live") : "Waiting"}</span>
      </div>
      <div
        className="trend-plot"
        style={{ height }}
        onPointerMove={(e) => {
          if (clean.length < 2) return;
          const r = e.currentTarget.getBoundingClientRect();
          setHover(Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (clean.length - 1)));
        }}
        onPointerLeave={() => setHover(null)}
      >
        <div className="trend-grid"><i /><i /><i /><i /></div>
        {pts.length < 2 ? (
          <div className="trend-empty">Waiting for live samples…</div>
        ) : (
          <>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="spark" aria-hidden="true">
              <defs>
                <linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--hue)" stopOpacity=".38" /><stop offset="1" stopColor="var(--hue)" stopOpacity="0" /></linearGradient>
              </defs>
              <path d={`${line} L100,100 L0,100 Z`} fill={`url(#${id})`} />
              <path d={line} fill="none" stroke="var(--hue)" strokeWidth="2.4" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {hover !== null && <i className="scrub" style={{ left: `${at[0]}%` }} />}
            <i className="spark-dot" style={{ left: `${at[0]}%`, top: `${at[1]}%` }} />
          </>
        )}
      </div>
      <div className="trend-foot"><span>{min}{unit}</span><span>{hover !== null ? `Sample ${hover + 1} of ${clean.length}` : "Last few minutes"}</span><span>{max}{unit}</span></div>
    </div>
  );
}

/** Big circular gauge used on Home. */
export function Gauge({ value, min, max, children, status = "normal" }: { value: number | null; min: number; max: number; children: React.ReactNode; status?: string }) {
  const R = 118, C = 2 * Math.PI * R, arc = C * 0.75;
  const f = value == null ? 0 : Math.min(1, Math.max(0, (value - min) / (max - min)));
  return (
    <div className="gauge" data-status={status}>
      <svg viewBox="0 0 280 280" aria-hidden="true">
        <defs>
          <linearGradient id="gaugeGrad" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="var(--g1)" /><stop offset="1" stopColor="var(--g2)" /></linearGradient>
        </defs>
        <circle cx="140" cy="140" r={R} className="g-track" strokeDasharray={`${arc} ${C}`} transform="rotate(135 140 140)" />
        {value != null && <circle cx="140" cy="140" r={R} className="g-fill" stroke="url(#gaugeGrad)" strokeDasharray={`${arc * f} ${C}`} transform="rotate(135 140 140)" />}
      </svg>
      <div className="gauge-in">{children}</div>
    </div>
  );
}

export function Ecg({ bpm, height = 84 }: { bpm: number | null; height?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const bpmRef = useRef(bpm); bpmRef.current = bpm;
  useEffect(() => {
    const cv = ref.current!; const ctx = cv.getContext("2d")!; let raf = 0; let w = 0, h = 0; let x = 0; let phase = 0; let last = performance.now(); let prevY = 0;
    const fit = () => { const r = cv.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio || 1); w = r.width; h = r.height; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); prevY = h / 2; };
    fit(); const ro = new ResizeObserver(fit); ro.observe(cv);
    const shape = (p: number) => { // p in 0..1 across one beat
      const g = (c: number, wd: number, a: number) => a * Math.exp(-Math.pow((p - c) / wd, 2));
      return g(.16, .035, .13) + g(.31, .012, -.12) + g(.34, .014, 1) + g(.37, .012, -.26) + g(.6, .06, .22);
    };
    const color = () => getComputedStyle(cv).getPropertyValue("--care").trim() || "#2dd4bf";
    let vis = true; const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; }, { threshold: 0 }); io.observe(cv);
    let lastDraw = 0;
    const loop = (t: number) => {
      if (document.hidden || !vis || t - lastDraw < 33) { raf = requestAnimationFrame(loop); last = t; return; } lastDraw = t;
      const dt = Math.min(64, t - last) / 1000; last = t; const b = bpmRef.current;
      const speed = 150; const nx = x + speed * dt; const col = color();
      ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "rgba(0,0,0,.14)"; ctx.fillRect(0, 0, w, h); ctx.restore();
      ctx.beginPath(); ctx.lineWidth = 2; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.strokeStyle = col; 
      const steps = Math.max(1, Math.ceil(nx - x)); ctx.moveTo(x, prevY);
      for (let i = 1; i <= steps; i++) {
        const xi = x + (nx - x) * (i / steps);
        if (b) phase = (phase + (b / 60) * (dt / steps)) % 1; 
        const y = h * .62 - (b ? shape(phase) : 0) * h * .52;
        ctx.lineTo(xi, y); prevY = y;
      }
      ctx.stroke(); x = nx; if (x > w) { x = 0; prevY = h * .62; }
      // sweep head
      ctx.clearRect(x + 2, 0, 18, h);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);
  return <canvas ref={ref} className="ecg" style={{ height }} aria-hidden="true" />;
}

