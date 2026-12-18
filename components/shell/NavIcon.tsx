import { Accessibility, Bell, HeartPulse, History, Home, LayoutGrid, Lightbulb, MapPin, MessageCircle, Settings, Video } from "lucide-react";
import type { GlyphKey } from "@/components/layout/nav-items";

const MAP = { home: Home, health: HeartPulse, chair: Accessibility, alerts: Bell, map: MapPin, rooms: Lightbulb, camera: Video, history: History, settings: Settings, talk: MessageCircle, more: LayoutGrid } as const;

export function NavIcon({ k, size = 20, strokeWidth = 1.9 }: { k: GlyphKey; size?: number; strokeWidth?: number }) {
  const I = MAP[k];
  return <I size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
}
