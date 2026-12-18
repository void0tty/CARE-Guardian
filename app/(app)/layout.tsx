import { redirect } from "next/navigation";
import { currentUser } from "@/lib/server/auth";
import { LiveProvider } from "@/context/LiveContext";
import { CareDataProvider } from "@/context/CareDataContext";
import { ControlsProvider } from "@/context/ControlsContext";
import { AppShell } from "@/components/shell/AppShell";
export const dynamic = "force-dynamic";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const u = currentUser();
  if (!u) redirect("/login");
  return (
    <LiveProvider me={{ id: u.id, name: u.name, username: u.username, role: u.role }}>
      <CareDataProvider>
        <ControlsProvider>
          <AppShell>{children}</AppShell>
        </ControlsProvider>
      </CareDataProvider>
    </LiveProvider>
  );
}
