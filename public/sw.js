// C.A.R.E service worker: lets the app open with no internet (last known pages), caches map tiles you have viewed.
const V = "care-v7", TILES = "care-tiles-v1", MAX_TILES = 600;
self.addEventListener("install", (e) => { self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== V && k !== TILES) await caches.delete(k); await self.clients.claim(); })()); });
async function trim(c) { const ks = await c.keys(); if (ks.length > MAX_TILES) for (const k of ks.slice(0, ks.length - MAX_TILES)) await c.delete(k); }
self.addEventListener("fetch", (e) => {
  const r = e.request; if (r.method !== "GET") return; const u = new URL(r.url);
  if (u.pathname.startsWith("/api/")) return; // live data is never cached
  if (u.hostname === "tile.openstreetmap.org") {
    e.respondWith((async () => { const c = await caches.open(TILES); const hit = await c.match(r); const net = fetch(r).then((res) => { if (res.ok) { c.put(r, res.clone()); trim(c); } return res; }).catch(() => hit); return hit || net; })()); return;
  }
  if (u.origin !== location.origin) return;
  if (u.pathname.startsWith("/_next/static/") || /\.(woff2?|svg|png|webmanifest)$/.test(u.pathname)) {
    e.respondWith((async () => { const c = await caches.open(V); try { const res = await fetch(r); if (res.ok) c.put(r, res.clone()); return res; } catch { const hit = await c.match(r); if (hit) return hit; throw 0; } })()); return;
  }
  if (r.mode === "navigate") {
    e.respondWith((async () => { const c = await caches.open(V); try { const res = await fetch(r); if (res.ok) c.put(r, res.clone()); return res; } catch { return (await c.match(r)) || (await c.match("/")) || new Response("<h1>Offline</h1><p>Reconnect to the network. Messages you send are kept and delivered when you are back.</p>", { headers: { "content-type": "text/html" }, status: 503 }); } })());
  }
});
