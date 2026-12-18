import type { GlyphKey } from "@/components/shell/Glyphs";

export interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  glyph: GlyphKey;
  primary?: boolean; // shown in the phone dock (the rest live behind "More")
  tint: [string, string]; // app-icon gradient
  hint: string;
}

// Order matters: page transitions slide left/right depending on this order.
export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", shortLabel: "Home", glyph: "home", primary: true, tint: ["#ff9a66", "#f2461f"], hint: "Everything at a glance" },
  { href: "/health", label: "Health", shortLabel: "Health", glyph: "health", primary: true, tint: ["#ff7a95", "#e8325e"], hint: "Vitals and sensors" },
  { href: "/device", label: "Wheelchair", shortLabel: "Chair", glyph: "chair", tint: ["#c4b0ff", "#7d55f0"], hint: "Drive, mode and safety" },
  { href: "/talk", label: "Talk", shortLabel: "Talk", glyph: "talk", primary: true, tint: ["#5fd4ff", "#2a7fe8"], hint: "Live conversation with the patient" },
  { href: "/alerts", label: "Alerts", shortLabel: "Alerts", glyph: "alerts", primary: true, tint: ["#ffd36b", "#ff9d1f"], hint: "Alerts and patient requests" },
  { href: "/location", label: "Location", shortLabel: "Map", glyph: "map", tint: ["#6df0c4", "#14b68a"], hint: "GPS position of the wheelchair" },
  { href: "/automation", label: "Home Automation", shortLabel: "Rooms", glyph: "rooms", tint: ["#f3e36a", "#d9a312"], hint: "Lights, fans and AC" },
  { href: "/live-monitor", label: "Camera", shortLabel: "Camera", glyph: "camera", primary: true, tint: ["#9fb2ff", "#4a63e0"], hint: "Live feeds" },
  { href: "/history", label: "History", shortLabel: "History", glyph: "history", tint: ["#9ca6bd", "#5a6379"], hint: "Everything that happened" },
  { href: "/settings", label: "Settings", shortLabel: "Settings", glyph: "settings", tint: ["#b9b5c4", "#6c677c"], hint: "Profiles and sensitivity" },
];

export function navIndex(pathname: string) {
  return NAV_ITEMS.findIndex((n) => n.href === pathname);
}
