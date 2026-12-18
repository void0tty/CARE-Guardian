"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { useControls } from "@/context/ControlsContext";
import { Ambient } from "./Ambient";
import { TabBar, TopBar } from "./MobileBars";
import { ShellContext } from "./ShellContext";
import { Sidebar } from "./Sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { emergencyStop } = useControls();
  const [stop, setStop] = useState(false);
  const scroller = useRef<HTMLElement>(null);

  const navigate = useCallback((href: string) => {
    if (href === pathname) { scroller.current?.scrollTo({ top: 0, behavior: "smooth" }); return; }
    router.push(href);
  }, [pathname, router]);

  useEffect(() => { scroller.current?.scrollTo({ top: 0 }); }, [pathname]);

  const value = useMemo(() => ({ navigate, pathname, requestStop: () => setStop(true) }), [navigate, pathname]);

  return (
    <ShellContext.Provider value={value}>
      <Ambient />
      <div className="app">
        <Sidebar />
        <TopBar />
        <main ref={scroller} className="stage" id="main">
          <div key={pathname} className="page">{children}</div>
        </main>
        <TabBar />
      </div>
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
