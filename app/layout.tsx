import type { Metadata, Viewport } from "next";
import "@fontsource-variable/instrument-sans/index.css";
import { SwRegister } from "@/components/shared/SwRegister";
import "./globals.css";

export const metadata: Metadata = {
  title: "C.A.R.E Guardian",
  description: "Caregiver app for the C.A.R.E assistive wheelchair",
  appleWebApp: { capable: true, title: "C.A.R.E", statusBarStyle: "default" },
};
export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#e9f3fb" }, { media: "(prefers-color-scheme: dark)", color: "#08111f" }],
  colorScheme: "light dark",
  viewportFit: "cover",
};

// Runs before first paint: applies the saved Light / Dark choice (no flash). No saved choice = follow the device.
const THEME_INIT = `try{var t=localStorage.getItem("care-theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_INIT }} /></head>
      <body>{children}<SwRegister /></body>
    </html>
  );
}
