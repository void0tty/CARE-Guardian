import { useId } from "react";
import type { NavItem } from "@/components/layout/nav-items";
import { Glyph, GlyphKey } from "./Glyphs";

// Rendered as one SVG so edges stay crisp at any size: squircle body, vertical light falloff, top specular, inner rim and a soft contact shadow.
export function AppIcon({ item, size = 52, glyph, tint }: { item?: NavItem; size?: number; glyph?: GlyphKey; tint?: [string, string] }) {
  const id = useId().replace(/:/g, "");
  const [c1, c2] = tint || item!.tint;
  const k = glyph || item!.glyph;
  return (
    <svg className="app-icon" width={size} height={size} viewBox="0 0 48 48" role="img" aria-hidden="true">
      <defs>
        <linearGradient id={`b${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c1} /><stop offset="1" stopColor={c2} /></linearGradient>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <linearGradient id={`r${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".7" /><stop offset=".45" stopColor="#fff" stopOpacity=".05" /><stop offset="1" stopColor="#000" stopOpacity=".28" /></linearGradient>
        <radialGradient id={`s${id}`} cx=".5" cy="1.05" r=".8"><stop offset="0" stopColor="#fff" stopOpacity=".28" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <filter id={`d${id}`} x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="1" stdDeviation=".7" floodColor="#000" floodOpacity=".32" /></filter>
        <clipPath id={`c${id}`}><rect x="1" y="1" width="46" height="46" rx="11.5" /></clipPath>
      </defs>
      <rect x="1" y="1" width="46" height="46" rx="11.5" fill={`url(#b${id})`} />
      <g clipPath={`url(#c${id})`}>
        <rect x="1" y="1" width="46" height="46" fill={`url(#s${id})`} />
        <rect x="1" y="1" width="46" height="24" fill={`url(#g${id})`} />
      </g>
      <rect x="1.5" y="1.5" width="45" height="45" rx="11" fill="none" stroke={`url(#r${id})`} strokeWidth="1" />
      <g transform="translate(10.5 10.5) scale(1.125)" filter={`url(#d${id})`}><Glyph k={k} /></g>
    </svg>
  );
}
