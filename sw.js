// Caddie service worker (v5 UI): cache the app shell, stale-while-revalidate for everything same-origin. All paths relative (GitHub Pages /Caddie-app/).
const CACHE = "caddie-v5-1";
const SHELL = ["./", "./index.html", "./app.css?v=9", "./insights.js?v=9", "./practice.js?v=9", "./demos.js?v=9", "./app.js?v=9", "./data/caddie_data.json?v=9", "./manifest.webmanifest",
  "./icons/apple-touch-icon.png", "./icons/favicon-32.png", "./icons/icon-192.png", "./icons/icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request; const u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(r, { ignoreSearch: r.mode === "navigate" });
    const net = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
