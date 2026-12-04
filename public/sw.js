const V = "bori-v1";
const SHELL = ["/", "/login", "/offline.html", "/manifest.webmanifest", "/icon.svg"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const isFont = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (url.origin !== location.origin && !isFont) return; // Firestore و Auth هرگز کش نمی‌شوند

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(res => { const c = res.clone(); caches.open(V).then(x => x.put(req, c)); return res; })
        .catch(() => caches.match(req).then(r => r || caches.match("/")).then(r => r || caches.match("/offline.html")))
    );
    return;
  }
  if (url.pathname.startsWith("/_next/static/") || isFont || url.pathname === "/icon.svg") {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      const c = res.clone(); caches.open(V).then(x => x.put(req, c)); return res;
    })));
    return;
  }
  e.respondWith(
    caches.match(req).then(r => {
      const net = fetch(req).then(res => { const c = res.clone(); caches.open(V).then(x => x.put(req, c)); return res; }).catch(() => r);
      return r || net;
    })
  );
});
