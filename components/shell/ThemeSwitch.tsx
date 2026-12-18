"use client";
import { useEffect, useState } from "react";
import { Moon, Sun, SunMoon } from "lucide-react";

type Mode = "auto" | "light" | "dark";
const KEY = "care-theme";

function apply(m: Mode) {
  const el = document.documentElement;
  if (m === "auto") el.removeAttribute("data-theme"); else el.setAttribute("data-theme", m);
  const dark = m === "dark" || (m === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#08111f" : "#e9f3fb");
}

export function ThemeSwitch() {
  const [mode, setMode] = useState<Mode>("auto");
  useEffect(() => { try { const v = localStorage.getItem(KEY); if (v === "light" || v === "dark") setMode(v); } catch { /* private mode */ } }, []);
  const pick = (m: Mode) => { setMode(m); try { if (m === "auto") localStorage.removeItem(KEY); else localStorage.setItem(KEY, m); } catch { /* private mode */ } apply(m); };
  const b = (m: Mode, label: string, icon: React.ReactNode) => (
    <button type="button" aria-pressed={mode === m} aria-label={label} title={label} onClick={() => pick(m)}>{icon}</button>
  );
  return (
    <div className="theme-sw" role="group" aria-label="Appearance">
      {b("light", "Light", <Sun size={16} />)}
      {b("auto", "Match device", <SunMoon size={16} />)}
      {b("dark", "Dark", <Moon size={16} />)}
    </div>
  );
}
