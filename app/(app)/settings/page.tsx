import { Suspense } from "react";
import { SettingsView } from "./SettingsView";
export default function Settings() { return <Suspense fallback={null}><SettingsView /></Suspense>; }
