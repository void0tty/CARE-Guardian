"use client";
// Self-contained slippy map. Online: OpenStreetMap raster tiles. Offline: the grid + trail still draw, so the position is never lost.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Crosshair, Layers, Minus, Plus, Navigation2 } from "lucide-react";

export interface Pt { lat: number; lng: number; ts: number; sat?: number; src?: string }
const TILE = 256, DEFAULT: [number, number] = [23.7808, 90.4161];
const lat2y = (lat: number, z: number) => { const s = Math.sin((lat * Math.PI) / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * TILE * 2 ** z; };
const lng2x = (lng: number, z: number) => ((lng + 180) / 360) * TILE * 2 ** z;
const x2lng = (x: number, z: number) => (x / (TILE * 2 ** z)) * 360 - 180;
const y2lat = (y: number, z: number) => { const n = Math.PI - (2 * Math.PI * y) / (TILE * 2 ** z); return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))); };
const ago = (t: number) => { const s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 5 ? "just now" : s < 60 ? `${s}s ago` : s < 3600 ? `${Math.round(s / 60)} min ago` : `${Math.round(s / 3600)} h ago`; };

export function LiveMap({ trail, current, className = "", compact = false, padLeft = 0, padRight = 0 }: { trail: Pt[]; current: Pt | null; className?: string; compact?: boolean; padLeft?: number; padRight?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 800, h: 500 });
  const [view, setView] = useState({ lat: current?.lat ?? DEFAULT[0], lng: current?.lng ?? DEFAULT[1], z: 16 });
  const [follow, setFollow] = useState(true);
  const [showTrail, setShowTrail] = useState(true);
  const [tiles, setTiles] = useState(true);
  const [bad, setBad] = useState(0), [okN, setOkN] = useState(0);
  const [, tick] = useState(0);
  const drag = useRef<{ x: number; y: number; lat: number; lng: number } | null>(null);
  const viewRef = useRef(view); viewRef.current = view;

  useEffect(() => { const el = box.current!; const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el); setSize({ w: el.clientWidth, h: el.clientHeight }); return () => ro.disconnect(); }, []);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 5000); return () => clearInterval(t); }, []);

  // follow the patient, glide to each new fix
  const first = useRef(true);
  useEffect(() => {
    if (!current || !follow) return;
    if (first.current) { first.current = false; setView((v) => ({ ...v, lat: current.lat, lng: current.lng })); return; }
    let raf = 0; const from = viewRef.current; const t0 = performance.now();
    const step = (t: number) => { const k = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - k, 3); setView((v) => ({ ...v, lat: from.lat + (current.lat - from.lat) * e, lng: from.lng + (current.lng - from.lng) * e })); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [current?.lat, current?.lng, follow]); // eslint-disable-line react-hooks/exhaustive-deps

  const zi = Math.floor(view.z), sc = 2 ** (view.z - zi);
  const cx0 = (size.w + padLeft - padRight) / 2, cy0 = size.h / 2;
  const centerX = lng2x(view.lng, view.z), centerY = lat2y(view.lat, view.z);
  const toPx = useCallback((lat: number, lng: number) => [cx0 + lng2x(lng, view.z) - centerX, cy0 + lat2y(lat, view.z) - centerY] as const, [cx0, cy0, view.z, centerX, centerY]);

  const tileList = useMemo(() => {
    if (!tiles) return [];
    const ts = TILE * sc, cX = lng2x(view.lng, zi) * sc, cY = lat2y(view.lat, zi) * sc;
    const x0 = Math.floor((cX - cx0) / ts), x1 = Math.floor((cX + (size.w - cx0)) / ts), y0 = Math.floor((cY - cy0) / ts), y1 = Math.floor((cY + (size.h - cy0)) / ts);
    const n = 2 ** zi, out: { k: string; src: string; x: number; y: number; s: number }[] = [];
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (ty < 0 || ty >= n) continue; const wx = ((tx % n) + n) % n;
      out.push({ k: `${zi}/${tx}/${ty}`, src: `https://tile.openstreetmap.org/${zi}/${wx}/${ty}.png`, x: cx0 + tx * ts - cX, y: cy0 + ty * ts - cY, s: ts });
    }
    return out;
  }, [tiles, view.lat, view.lng, zi, sc, size.w, size.h, cx0, cy0]);

  const zoom = (d: number, ax?: number, ay?: number) => setView((v) => {
    const z = Math.max(3, Math.min(19, v.z + d)); if (ax == null || follow) return { ...v, z };
    const px = ax - cx0, py = ay! - cy0; const wx = lng2x(v.lng, v.z) + px, wy = lat2y(v.lat, v.z) + py; const f = 2 ** (z - v.z);
    return { z, lng: x2lng(wx * f - px, z), lat: y2lat(wy * f - py, z) };
  });
  const onWheel = (e: React.WheelEvent) => { const r = box.current!.getBoundingClientRect(); zoom(-e.deltaY * 0.0018, e.clientX - r.left, e.clientY - r.top); };
  const onDown = (e: React.PointerEvent) => { (e.target as Element).setPointerCapture?.(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, lat: view.lat, lng: view.lng }; };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return; setFollow(false);
    const wx = lng2x(d.lng, view.z) - (e.clientX - d.x), wy = lat2y(d.lat, view.z) - (e.clientY - d.y);
    setView((v) => ({ ...v, lng: x2lng(wx, v.z), lat: y2lat(wy, v.z) }));
  };

  const path = useMemo(() => (trail.length < 2 ? "" : trail.map((p, i) => { const [x, y] = toPx(p.lat, p.lng); return `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`; }).join(" ")), [trail, toPx]);
  const me = current ? toPx(current.lat, current.lng) : null;
  const mPerPx = (156543.03 * Math.cos((view.lat * Math.PI) / 180)) / 2 ** view.z;
  const nice = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000].find((m) => m / mPerPx >= 70) ?? 50000;
  const offline = tiles && bad > 3 && okN === 0;
  const stale = current && Date.now() - current.ts > 120_000;

  return (
    <div ref={box} className={`lm ${className}`} onWheel={onWheel} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)} onDoubleClick={(e) => { const r = box.current!.getBoundingClientRect(); zoom(1, e.clientX - r.left, e.clientY - r.top); }}>
      <div className="lm-grid" style={{ backgroundSize: `${nice / mPerPx}px ${nice / mPerPx}px`, backgroundPosition: `${cx0 - (centerX % (nice / mPerPx))}px ${cy0 - (centerY % (nice / mPerPx))}px` }} />
      <div className="lm-tiles">{tileList.map((t) => (/* eslint-disable-next-line @next/next/no-img-element */
        <img key={t.k} src={t.src} alt="" draggable={false} style={{ left: t.x, top: t.y, width: t.s + 0.5, height: t.s + 0.5 }} onLoad={() => setOkN((n) => n + 1)} onError={(e) => { (e.target as HTMLElement).style.opacity = "0"; setBad((n) => n + 1); }} />))}</div>
      <svg className="lm-svg" width={size.w} height={size.h} aria-hidden="true">
        {showTrail && path && <><path d={path} className="lm-trail-glow" /><path d={path} className="lm-trail" /></>}
        {me && <g transform={`translate(${me[0]} ${me[1]})`}><circle r="34" className="lm-ring r1" /><circle r="34" className="lm-ring r2" /><circle r="9" className="lm-dot" /><circle r="3.4" fill="#04211d" /></g>}
      </svg>
      {!current && <div className="lm-wait"><i /><i /><i /><strong>Waiting for a GPS fix</strong><span>The Cardputer’s LoRa cap or the sensor hub will place the patient here.</span></div>}
      {offline && <div className="lm-offline">Map tiles offline · position still live</div>}
      <div className="lm-ctl" onPointerDown={(e) => e.stopPropagation()}>
        <button aria-label="Zoom in" onClick={() => zoom(1)}><Plus size={17} /></button>
        <button aria-label="Zoom out" onClick={() => zoom(-1)}><Minus size={17} /></button>
        <button aria-label="Centre on patient" className={follow ? "on" : ""} disabled={!current} onClick={() => { setFollow(true); if (current) setView((v) => ({ ...v, lat: current.lat, lng: current.lng })); }}><Crosshair size={17} /></button>
        <button aria-label="Show trail" className={showTrail ? "on" : ""} onClick={() => setShowTrail((v) => !v)}><Navigation2 size={17} /></button>
        <button aria-label="Show map tiles" className={tiles ? "on" : ""} onClick={() => setTiles((v) => !v)}><Layers size={17} /></button>
      </div>
      {!compact && <div className="lm-info">
        <div className="lm-scale"><i style={{ width: nice / mPerPx }} />{nice >= 1000 ? `${nice / 1000} km` : `${nice} m`}</div>
        {current && <div className={`lm-fix ${stale ? "stale" : ""}`}><b>{current.lat.toFixed(5)}, {current.lng.toFixed(5)}</b><span>{ago(current.ts)}{current.sat != null ? `, ${current.sat} satellites` : ""}{current.src ? `, via ${current.src === "lora" ? "LoRa" : current.src === "hub" ? "sensor hub" : "Cardputer GPS"}` : ""}</span></div>}
      </div>}
    </div>
  );
}
