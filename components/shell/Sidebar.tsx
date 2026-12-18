"use client";
import { useEffect, useState } from "react";
import { LogOut, Settings as Cog } from "lucide-react";
import { BrandMark } from "@/components/layout/BrandMark";
import { NAV_ITEMS } from "@/components/layout/nav-items";
import { useCareData } from "@/context/CareDataContext";
import { useControls } from "@/context/ControlsContext";
import { useLive } from "@/context/LiveContext";
import { NavIcon } from "./NavIcon";
import { NavLink } from "./NavLink";
import { ThemeSwitch } from "./ThemeSwitch";
import { useShell } from "./ShellContext";

export function Sidebar() {
  const { pathname } = useShell();
  const { state, alerts } = useCareData();
  const { requests, patient } = useControls();
  const { me, device, logout } = useLive();
  const [menu, setMenu] = useState(false);
  useEffect(() => { if (!menu) return; const h = () => setMenu(false); window.addEventListener("pointerdown", h); return () => window.removeEventListener("pointerdown", h); }, [menu]);
  const unread = alerts.filter((a) => !a.acknowledged).length + requests.filter((r) => r.status === "pending").length;
  const initials = me.name.split(" ").map((x) => x[0]).join("").slice(0, 2).toUpperCase();

  return (
    <aside className="sidebar" aria-label="Main">
      <NavLink href="/" className="sb-brand" aria-label="C.A.R.E Guardian home">
        <span className="sb-mark"><BrandMark size={20} /></span>
        <span><strong>C.A.R.E</strong><small>{patient.name || "Guardian"}</small></span>
      </NavLink>
      <nav className="sb-nav">
        {NAV_ITEMS.map((n) => (
          <NavLink key={n.href} href={n.href} className="sb-link" aria-current={pathname === n.href ? "page" : undefined}>
            <NavIcon k={n.glyph} />
            <span>{n.label}</span>
            {n.href === "/alerts" && unread > 0 && <b>{unread}</b>}
          </NavLink>
        ))}
      </nav>
      <div className="sb-foot">
        <div className="sb-status">
          <span className={state.connected ? "on" : ""}><i className="sb-dot" />{state.connected ? "Receiving live data" : "Waiting for sensor data"}</span>
          <span className={device.online ? "on" : ""}><i className="sb-dot" />{device.online ? "Cardputer connected" : "Cardputer offline"}</span>
        </div>
        <div className="sb-user-row" onPointerDown={(e) => e.stopPropagation()}>
          <button className="sb-user" onClick={() => setMenu((v) => !v)} aria-haspopup="menu" aria-expanded={menu}>
            <i className="avatar">{initials}</i>
            <span><strong>{me.name}</strong><small>{me.role}</small></span>
          </button>
          <ThemeSwitch />
        </div>
        {menu && (
          <div className="menu-pop" role="menu" onPointerDown={(e) => e.stopPropagation()}>
            <NavLink href="/settings?tab=account" className="menu-item" role="menuitem"><Cog size={16} />Account and settings</NavLink>
            <button className="menu-item danger" role="menuitem" onClick={logout}><LogOut size={16} />Sign out</button>
          </div>
        )}
      </div>
    </aside>
  );
}
