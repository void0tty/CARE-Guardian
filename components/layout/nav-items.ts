export type GlyphKey = "home" | "health" | "chair" | "alerts" | "map" | "rooms" | "camera" | "history" | "settings" | "talk" | "more";

export interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  glyph: GlyphKey;
  primary?: boolean; // shown in the phone tab bar (the rest live behind "More")
  hint: string;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", shortLabel: "Home", glyph: "home", primary: true, hint: "Everything at a glance" },
  { href: "/health", label: "Health", shortLabel: "Health", glyph: "health", primary: true, hint: "Vitals and sensors" },
  { href: "/talk", label: "Talk", shortLabel: "Talk", glyph: "talk", primary: true, hint: "Live conversation with the patient" },
  { href: "/alerts", label: "Alerts", shortLabel: "Alerts", glyph: "alerts", primary: true, hint: "Alerts and patient requests" },
  { href: "/device", label: "Wheelchair", shortLabel: "Chair", glyph: "chair", hint: "Drive, mode and safety" },
  { href: "/location", label: "Location", shortLabel: "Map", glyph: "map", hint: "GPS position of the wheelchair" },
  { href: "/automation", label: "Home control", shortLabel: "Rooms", glyph: "rooms", hint: "Lights, fans and AC" },
  { href: "/live-monitor", label: "Camera", shortLabel: "Camera", glyph: "camera", hint: "Live feeds" },
  { href: "/history", label: "History", shortLabel: "History", glyph: "history", hint: "Everything that happened" },
  { href: "/settings", label: "Settings", shortLabel: "Settings", glyph: "settings", hint: "Profiles, connection and alerts" },
];

export function navIndex(pathname: string) {
  return NAV_ITEMS.findIndex((n) => n.href === pathname);
}
