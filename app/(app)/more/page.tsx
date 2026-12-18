"use client";
import { NAV_ITEMS } from "@/components/layout/nav-items";
import { NavIcon } from "@/components/shell/NavIcon";
import { NavLink } from "@/components/shell/NavLink";
import { PageHead } from "@/components/ui/kit";

export default function More() {
  return (
    <div>
      <PageHead title="All pages" sub="Everything in C.A.R.E Guardian." />
      <div className="launcher">
        {NAV_ITEMS.map((n) => (
          <NavLink key={n.href} href={n.href} className="launch glass">
            <span className="launch-ico"><NavIcon k={n.glyph} size={22} /></span>
            <strong>{n.label}</strong>
            <small>{n.hint}</small>
          </NavLink>
        ))}
      </div>
    </div>
  );
}
