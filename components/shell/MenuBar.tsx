"use client";
import { useEffect, useState } from "react";
import { Bell, LogOut, Search, Settings as Cog, Wifi, WifiOff } from "lucide-react";
import { BrandMark } from "@/components/layout/BrandMark";
import { NAV_ITEMS } from "@/components/layout/nav-items";
import { useCareData } from "@/context/CareDataContext";
import { useControls } from "@/context/ControlsContext";
import { useLive } from "@/context/LiveContext";
import { timeAgo } from "@/lib/utils";
import { NavLink } from "./NavLink";
import { useShell } from "./ShellContext";

function useClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function MenuBar() {
  const { state, alerts } = useCareData();
  const { requests, patient } = useControls();
  const { pathname, openSpotlight } = useShell();
  const now = useClock();
  const { me, device, logout } = useLive();
  const [menu, setMenu] = useState(false);
  useEffect(() => { if (!menu) return; const h = () => setMenu(false); window.addEventListener("pointerdown", h); return () => window.removeEventListener("pointerdown", h); }, [menu]);
  const current = NAV_ITEMS.find((n) => n.href === pathname);
  const unread = alerts.filter((a) => !a.acknowledged).length + requests.filter((r) => r.status === "pending").length;

  return (
    <header className="menubar">
      <div className="mb-left">
        <NavLink href="/" className="mb-brand" aria-label="C.A.R.E Guardian home">
          <BrandMark size={18} />
          <strong>C.A.R.E</strong>
        </NavLink>
        <span className="mb-section" key={pathname}>{current ? current.label : "More"}</span>
      </div>

      <div className="mb-right">
        <div className={`mb-status ${state.connected ? "on" : ""}`} title={state.connected ? "Receiving live data" : "No data from the wheelchair yet"}>
          {state.connected ? <Wifi size={14} /> : <WifiOff size={14} />}
          <span>{state.connected ? "Live" : "Waiting for data"}</span>
          {state.connected && <small>{timeAgo(state.lastUpdate)}</small>}
        </div>
        <div className={`mb-status ${device.online ? "on" : ""}`} title={device.online ? "Cardputer connected" : "Cardputer offline"}><span className="mb-dot" /><span>{device.online ? "Cardputer" : "Cardputer off"}</span></div>
        <span className="mb-patient">{patient.name}</span>
        <button className="mb-btn" onClick={openSpotlight} aria-label="Search and quick actions (Ctrl or Command K)">
          <Search size={15} />
          <kbd>⌘K</kbd>
        </button>
        <NavLink href="/alerts" className="mb-btn" aria-label={`Alerts${unread ? `, ${unread} need attention` : ""}`}>
          <Bell size={15} />
          {unread > 0 && <b>{unread}</b>}
        </NavLink>
        <div className="mb-user" onPointerDown={(e) => e.stopPropagation()}>
          <button className="mb-avatar" onClick={() => setMenu((v) => !v)} aria-haspopup="menu" aria-expanded={menu} aria-label={`Account: ${me.name}`}>{me.name.split(" ").map((x) => x[0]).join("").slice(0, 2).toUpperCase()}</button>
          {menu && <div className="mb-menu glass" role="menu"><div className="mb-menu-h"><strong>{me.name}</strong><small>@{me.username} · {me.role}</small></div>
            <NavLink href="/settings?tab=account" className="mb-item" role="menuitem"><Cog size={15} />Account & settings</NavLink>
            <button className="mb-item" role="menuitem" onClick={logout}><LogOut size={15} />Sign out</button></div>}
        </div>
        <span className="mb-clock" suppressHydrationWarning>
          {now ? `${now.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" })}  ${now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}
        </span>
      </div>
    </header>
  );
}
