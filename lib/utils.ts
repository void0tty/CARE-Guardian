import { MetricStatus } from "@/types/sensor";

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export function timeAgo(ts: number | null): string {
  if (ts === null) return "never";
  const diffMs = Date.now() - ts;
  const s = Math.floor(diffMs / 1000);
  if (s < 5) return "just now";
  if (s < 60) return `${s} sec ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ${s % 60}s ago`;
  const h = Math.floor(m / 60);
  return `${h} hr ${m % 60} min ago`;
}

export function formatClock(ts: number | null): string {
  if (ts === null) return "--:--:--";
  return new Date(ts).toLocaleTimeString();
}

export const STATUS_META: Record<
  MetricStatus,
  { label: string; symbol: string; classes: string; dot: string }
> = {
  normal: {
    label: "Normal",
    symbol: "\u2713",
    classes: "bg-success-50 text-success-600 border-success-500/20",
    dot: "bg-success-500",
  },
  warning: {
    label: "Attention",
    symbol: "\u26A0",
    classes: "bg-warning-50 text-warning-600 border-warning-500/20",
    dot: "bg-warning-500",
  },
  critical: {
    label: "Critical",
    symbol: "!",
    classes: "bg-critical-50 text-critical-600 border-critical-500/20",
    dot: "bg-critical-500",
  },
  unavailable: {
    label: "No data",
    symbol: "\u2014",
    classes: "bg-slate-100 text-slate-500 border-slate-200",
    dot: "bg-slate-300",
  },
};
