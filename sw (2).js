// منصة أثر: يجعل المنصة تفتح وتعمل حتى عند ضعف الإنترنت
const CACHE = "athar-v3";
const CORE = ["./", "./index.html", "./firebase-config.js", "./manifest.webmanifest", "./mirror-cover.jpg", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  const lib = /(^|\.)gstatic\.com$|fonts\.googleapis\.com$/.test(url.hostname);
  if (!same && !lib) return; // Firebase data requests always go to the network
  // the page itself: network first, so updates reach everyone; cached copy when offline
  if (same && url.pathname.includes("/ref/")) return; // books, guides and forms: open straight from the network
  if (req.mode === "navigate") {
    if (!/\/(index\.html|insaf\.html)?$/.test(url.pathname)) return;
    const key = url.pathname.endsWith("insaf.html") ? "./insaf.html" : "./index.html";
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(key, c)); return r; })
      .catch(() => caches.match(key)));
    return;
  }
  // everything else: answer from cache at once, refresh in the background
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
