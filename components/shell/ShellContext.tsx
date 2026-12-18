"use client";
import { createContext, useContext } from "react";

export interface ShellValue {
  navigate: (href: string) => void;
  openSpotlight: () => void;
  requestStop: () => void; // opens the shared emergency-stop confirmation
  pathname: string;
}

export const ShellContext = createContext<ShellValue | null>(null);

export function useShell() {
  const v = useContext(ShellContext);
  if (!v) throw new Error("useShell must be used inside AppShell");
  return v;
}
