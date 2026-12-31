/* Internet dahulu supaya kemas kini sentiasa sampai; simpanan digunakan bila tiada internet. */
const C = "wira-tajwid", F = ["index.html", "game.js", "hero.js", "data.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "lib/three.min.js", "lib/amiri-quran-arabic-400-normal.woff2", "lib/baloo-2-latin-500-normal.woff2", "lib/baloo-2-latin-700-normal.woff2", "lib/baloo-2-latin-800-normal.woff2"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(F))); });
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; })
    .catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === "navigate" ? caches.match("index.html") : Response.error())));
});
