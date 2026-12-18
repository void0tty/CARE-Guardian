"use client";
import { useRef, useState } from "react";
import { NAV_ITEMS } from "@/components/layout/nav-items";
import { useCareData } from "@/context/CareDataContext";
import { useControls } from "@/context/ControlsContext";
import { AppIcon } from "./AppIcon";
import { NavLink } from "./NavLink";
import { useShell } from "./ShellContext";

const BASE = 52;      // px, resting icon size
const EXTRA = 0.62;   // how much the icon under the cursor grows
const SIGMA = 62;     // px, how far the magnification reaches

export function Dock() {
  const { pathname } = useShell();
  const { alerts } = useCareData();
  const { requests } = useControls();
  const badge = alerts.filter((a) => !a.acknowledged).length + requests.filter((r) => r.status === "pending").length;
  const refs = useRef<Array<HTMLLIElement | null>>([]);
  const raf = useRef(0);
  const [bounce, setBounce] = useState<string | null>(null);

  const magnify = (clientX: number | null) => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      refs.current.forEach((el) => {
        if (!el) return;
        let s = 1;
        if (clientX !== null) {
          const r = el.getBoundingClientRect();
          const d = clientX - (r.left + r.width / 2);
          s = 1 + EXTRA * Math.exp(-(d * d) / (2 * SIGMA * SIGMA));
        }
        el.style.setProperty("--s", s.toFixed(3));
      });
    });
  };

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") magnify(e.clientX);
  };

  const moreActive = !NAV_ITEMS.some((n) => n.href === pathname);

  return (
    <div className="dock-wrap">
      <nav className="dock glass" aria-label="Main" onPointerMove={onMove} onPointerLeave={() => magnify(null)}>
        <ul style={{ ["--base" as string]: `${BASE}px` }}>
          {NAV_ITEMS.map((item, i) => {
            const active = pathname === item.href;
            return (
              <li
                key={item.href}
                ref={(el) => { refs.current[i] = el; }}
                className={`dock-item ${item.primary ? "primary" : "secondary"} ${bounce === item.href ? "bounce" : ""}`}
                data-sep={item.href === "/settings" ? "true" : undefined}
              >
                <NavLink
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  aria-label={item.label}
                  onClick={() => { if (!active) { setBounce(item.href); setTimeout(() => setBounce(null), 700); } }}
                >
                  <span className="dock-label">{item.label}</span>
                  <AppIcon item={item} size={BASE} />
                  {item.href === "/alerts" && badge > 0 && <b className="dock-badge">{badge}</b>}
                </NavLink>
              </li>
            );
          })}
          <li className="dock-item more">
            <NavLink href="/more" aria-label="More" aria-current={moreActive ? "page" : undefined}>
              <span className="dock-label">More</span>
              <AppIcon glyph="more" tint={["#8d93a6", "#4a5064"]} size={BASE} />
            </NavLink>
          </li>
        </ul>
      </nav>
    </div>
  );
}
