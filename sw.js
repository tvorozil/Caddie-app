// Caddie service worker (v8 Visual Journey): network-first for HTML & core JS/CSS; cache-first for icons & editorial photos. Relative paths for GitHub Pages /Caddie-app/.
const CACHE = "caddie-v8-2";
const SHELL = [
  "./",
  "./index.html",
  "./app.css?v=13",
  "./insights.js?v=13",
  "./practice.js?v=13",
  "./demos.js?v=13",
  "./app.js?v=13",
  "./data/caddie_data.json?v=13",
  "./manifest.webmanifest",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-32.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./images/hero-fairway.jpg",
  "./images/chapter-bay.jpg",
  "./images/chapter-shortgame.jpg",
  "./images/chapter-putting.jpg",
  "./images/chapter-clubhouse.jpg"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const r = e.request;
  const u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;

  if (u.pathname.includes("/icons/") || u.pathname.includes("/images/")) {
    e.respondWith(
      caches.open(CACHE).then(async c => {
        const hit = await c.match(r);
        if (hit) return hit;
        const res = await fetch(r);
        if (res && res.ok) c.put(r, res.clone());
        return res;
      })
    );
    return;
  }

  e.respondWith(
    caches.open(CACHE).then(async c => {
      try {
        const res = await fetch(r, { cache: "no-cache" });
        if (res && res.ok) c.put(r, res.clone());
        return res;
      } catch (_) {
        const hit = await c.match(r, { ignoreSearch: r.mode === "navigate" });
        if (hit) return hit;
        if (r.mode === "navigate") return (await c.match("./index.html")) || Response.error();
        return Response.error();
      }
    })
  );
});
