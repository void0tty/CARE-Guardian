// Hand-drawn glyph set (24x24 grid). Two tones: solid white strokes + soft translucent fills for depth.
const S = { fill: "none", stroke: "#fff", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const F = "rgba(255,255,255,.34)";
export type GlyphKey = "home" | "health" | "chair" | "alerts" | "map" | "rooms" | "camera" | "history" | "settings" | "talk" | "more";

export function Glyph({ k }: { k: GlyphKey }) {
  switch (k) {
    case "home": return (<g><path d="M4.5 11 12 4.5 19.5 11v7.2a1.8 1.8 0 0 1-1.8 1.8H6.3a1.8 1.8 0 0 1-1.8-1.8Z" fill={F} /><path d="M3.5 11.6 12 4.2l8.5 7.4" {...S} /><path d="M9.8 20v-4.6a2.2 2.2 0 0 1 4.4 0V20" {...S} /></g>);
    case "health": return (<g><path d="M12 20.2S3.6 15 3.6 9.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.4 2.2C20.4 15 12 20.2 12 20.2Z" fill={F} /><path d="M3.6 12.2h4.3l1.7-3.2 3 6 1.9-3h5.9" {...S} /></g>);
    case "chair": return (<g><circle cx="10" cy="15.2" r="5" fill={F} /><circle cx="10" cy="15.2" r="5" {...S} /><circle cx="10" cy="15.2" r="1.1" fill="#fff" /><circle cx="8.2" cy="4.6" r="1.7" fill="#fff" /><path d="M8.4 8.2v5.2h6.3l2.6 4.6M8.4 10.6h4.4" {...S} /></g>);
    case "alerts": return (<g><path d="M6 16.6V11a6 6 0 0 1 12 0v5.6l1.5 1.6h-15Z" fill={F} /><path d="M6 16.6V11a6 6 0 0 1 12 0v5.6l1.5 1.6h-15Z" {...S} /><path d="M10 20.6a2.2 2.2 0 0 0 4 0" {...S} /></g>);
    case "map": return (<g><path d="M12 21s6.6-5.6 6.6-11A6.6 6.6 0 0 0 5.4 10c0 5.4 6.6 11 6.6 11Z" fill={F} /><path d="M12 21s6.6-5.6 6.6-11A6.6 6.6 0 0 0 5.4 10c0 5.4 6.6 11 6.6 11Z" {...S} /><circle cx="12" cy="10" r="2.5" fill="#fff" /></g>);
    case "rooms": return (<g><path d="M8.2 14.6a5.6 5.6 0 1 1 7.6 0c-.9.8-1.3 1.6-1.3 2.6H9.5c0-1-.4-1.8-1.3-2.6Z" fill={F} /><path d="M8.2 14.6a5.6 5.6 0 1 1 7.6 0c-.9.8-1.3 1.6-1.3 2.6H9.5c0-1-.4-1.8-1.3-2.6Z" {...S} /><path d="M9.6 20h4.8M10.4 22h3.2" {...S} /></g>);
    case "camera": return (<g><rect x="3" y="7" width="18" height="12.5" rx="3.4" fill={F} /><path d="M8.4 7 9.6 5h4.8l1.2 2" {...S} /><rect x="3" y="7" width="18" height="12.5" rx="3.4" {...S} /><circle cx="12" cy="13.2" r="3.4" {...S} /><circle cx="17.6" cy="10.2" r=".9" fill="#fff" /></g>);
    case "history": return (<g><circle cx="12" cy="12.4" r="8" fill={F} /><path d="M4.2 12.4A7.8 7.8 0 1 0 6.6 6.8" {...S} /><path d="M3.8 4.4v3.8h3.8" {...S} /><path d="M12 8v4.6l3 1.8" {...S} /></g>);
    case "settings": return (<g><path d="M4 7h9M17 7h3M4 17h3M11 17h9M4 12h3.5M12.5 12H20" {...S} /><circle cx="15" cy="7" r="2.3" fill={F} /><circle cx="15" cy="7" r="2.3" {...S} /><circle cx="9" cy="17" r="2.3" fill={F} /><circle cx="9" cy="17" r="2.3" {...S} /><circle cx="10" cy="12" r="2.3" fill={F} /><circle cx="10" cy="12" r="2.3" {...S} /></g>);
    case "talk": return (<g><path d="M4 6.8A2.8 2.8 0 0 1 6.8 4h10.4A2.8 2.8 0 0 1 20 6.8v7.4a2.8 2.8 0 0 1-2.8 2.8H11l-4.6 3.4V17h-.1A2.3 2.3 0 0 1 4 14.7Z" fill={F} /><path d="M4 6.8A2.8 2.8 0 0 1 6.8 4h10.4A2.8 2.8 0 0 1 20 6.8v7.4a2.8 2.8 0 0 1-2.8 2.8H11l-4.6 3.4V17h-.1A2.3 2.3 0 0 1 4 14.7Z" {...S} /><path d="M8.5 10.4v1.2M11 8.8v4.4M13.5 9.8v2.4M16 10.4v1.2" {...S} strokeWidth={1.8} /></g>);
    case "more": return (<g fill="#fff"><circle cx="7" cy="7" r="2" /><circle cx="17" cy="7" r="2" /><circle cx="7" cy="17" r="2" /><circle cx="17" cy="17" r="2" /></g>);
  }
}
