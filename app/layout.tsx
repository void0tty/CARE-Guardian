import type { Metadata, Viewport } from "next";
import "@fontsource-variable/instrument-sans/index.css";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import { SwRegister } from "@/components/shared/SwRegister";
import "./globals.css";

export const metadata: Metadata = {
  title: "C.A.R.E Guardian",
  description: "Caregiver command center for the C.A.R.E assistive wheelchair",
};
export const viewport: Viewport = { themeColor: "#0a0708", colorScheme: "dark", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}<SwRegister /></body>
    </html>
  );
}
