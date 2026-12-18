"use client";
import { NAV_ITEMS } from "@/components/layout/nav-items";
import { AppIcon } from "@/components/shell/AppIcon";
import { NavLink } from "@/components/shell/NavLink";
import { PageHead } from "@/components/ui/kit";

export default function More() {
  return (
    <div>
      <PageHead title="All apps" sub="Everything in C.A.R.E Guardian." />
      <div className="launcher">
        {NAV_ITEMS.map((n) => (
          <NavLink key={n.href} href={n.href} className="launch">
            <AppIcon item={n} size={64} />
            <strong>{n.label}</strong>
            <small>{n.hint}</small>
          </NavLink>
        ))}
      </div>
    </div>
  );
}
