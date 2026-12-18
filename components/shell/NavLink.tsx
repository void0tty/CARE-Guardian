"use client";
import Link from "next/link";
import type { ComponentProps } from "react";
import { useShell } from "./ShellContext";

// A Link that navigates through the shell (scrolls to top when you tap the current page).
export function NavLink({ href, onClick, ...rest }: ComponentProps<typeof Link>) {
  const { navigate } = useShell();
  return (
    <Link
      href={href}
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        navigate(typeof href === "string" ? href : String(href));
      }}
    />
  );
}
