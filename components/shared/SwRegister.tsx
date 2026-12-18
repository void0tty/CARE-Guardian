"use client";
import { useEffect } from "react";
// Production only: the service worker keeps the last pages and map tiles for offline use.
// In development (npm run dev) it is removed together with its caches, so an old build can never be served.
export function SwRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
      if ("caches" in window) caches.keys().then((ks) => ks.forEach((k) => { if (k.startsWith("care-v")) caches.delete(k); })).catch(() => {});
      return;
    }
    if (location.protocol === "https:" || location.hostname === "localhost") navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
