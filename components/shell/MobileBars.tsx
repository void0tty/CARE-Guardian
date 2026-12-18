"use client";
import { Bell, Moon, Sun } from "lucide-react";
import { NAV_ITEMS } from "@/components/layout/nav-items";
import { useCareData } from "@/context/CareDataContext";
import { useControls } from "@/context/ControlsContext";
import { useLive } from "@/context/LiveContext";
import { NavIcon } from "./NavIcon";
import { NavLink } from "./NavLink";
import { useShell } from "./ShellContext";
import { ThemeSwitch } from "./ThemeSwitch";

export function TopBar() {
  const { pathname } = useShell();
  const { state, alerts } = useCareData();
  const { requests } = useControls();
  const { device } = useLive();
  const unread = alerts.filter((a) => !a.acknowledged).length + requests.filter((r) => r.status === "pending").length;
  const current = NAV_ITEMS.find((n) => n.href === pathname);
  const live = state.connected && device.online;
  return (
    <header className="topbar glass">
      <div className="tb-title">
        <span className={live ? "on" : ""}><i className="sb-dot" /></span>
        <strong>{current ? current.label : "All pages"}</strong>
      </div>
      <div className="tb-actions">
        <ThemeSwitch />
        <NavLink href="/alerts" className="tb-btn" aria-label={`Alerts${unread ? `, ${unread} need attention` : ""}`}>
          <Bell size={20} />{unread > 0 && <b>{unread}</b>}
        </NavLink>
      </div>
    </header>
  );
}

export function TabBar() {
  const { pathname } = useShell();
  const { alerts } = useCareData();
  const { requests } = useControls();
  const unread = alerts.filter((a) => !a.acknowledged).length + requests.filter((r) => r.status === "pending").length;
  const tabs = NAV_ITEMS.filter((n) => n.primary);
  const moreActive = !tabs.some((n) => n.href === pathname);
  return (
    <nav className="tabbar glass" aria-label="Main">
      {tabs.map((n) => (
        <NavLink key={n.href} href={n.href} className="tab" aria-current={pathname === n.href ? "page" : undefined}>
          <NavIcon k={n.glyph} size={22} />
          <span>{n.shortLabel}</span>
          {n.href === "/alerts" && unread > 0 && <b>{unread}</b>}
        </NavLink>
      ))}
      <NavLink href="/more" className="tab" aria-current={moreActive ? "page" : undefined}>
        <NavIcon k="more" size={22} />
        <span>More</span>
      </NavLink>
    </nav>
  );
}
