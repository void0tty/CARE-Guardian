"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { useControls } from "@/context/ControlsContext";
import { navIndex } from "@/components/layout/nav-items";
import { Ambient } from "./Ambient";
import { Dock } from "./Dock";
import { MenuBar } from "./MenuBar";
import { ShellContext } from "./ShellContext";
import { Spotlight } from "./Spotlight";

const OUT_MS = 170;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { emergencyStop } = useControls();
  const [spot, setSpot] = useState(false);
  const [stop, setStop] = useState(false);
  const [dir, setDir] = useState<"fwd" | "back" | "fade">("fade");
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const scroller = useRef<HTMLElement>(null);

  const navigate = useCallback((href: string) => {
    if (href === pathname) { scroller.current?.scrollTo({ top: 0, behavior: "smooth" }); return; }
    const a = navIndex(pathname), b = navIndex(href);
    setDir(a < 0 || b < 0 ? "fade" : b > a ? "fwd" : "back");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { router.push(href); return; }
    setLeaving(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => router.push(href), OUT_MS);
  }, [pathname, router]);

  // once the new route has rendered, play the enter animation
  useEffect(() => { setLeaving(false); scroller.current?.scrollTo({ top: 0 }); }, [pathname]);
  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSpot((v) => !v); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const value = useMemo(() => ({
    navigate, pathname, openSpotlight: () => setSpot(true), requestStop: () => setStop(true),
  }), [navigate, pathname]);

  return (
    <ShellContext.Provider value={value}>
      <Ambient />
      <div className="desk">
        <MenuBar />
        <main ref={scroller} className="stage" id="main">
          <div key={pathname} className={`page page-${dir} ${leaving ? "leaving" : "entering"}`}>
            {children}
          </div>
        </main>
        <Dock />
      </div>
      <Spotlight open={spot} onClose={() => setSpot(false)} />
      <ConfirmDialog
        open={stop}
        title="Trigger emergency stop?"
        description="This immediately halts all wheelchair movement. The patient will be notified. Use this only if the patient is in danger or needs to stop right away."
        confirmLabel="Emergency stop"
        onConfirm={() => { emergencyStop(); setStop(false); }}
        onCancel={() => setStop(false)}
      />
    </ShellContext.Provider>
  );
}
