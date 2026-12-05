// Appli MSP hors ligne : tout est gardé en cache après la première visite (images des cours comprises, à la demande).
const CACHE = "appli-msp-v2";
const FILES = ["./", "./index.html", "./style.css", "./core.js", "./msp.js", "./msp-plus.js", "./msp-donnees-1.js", "./msp-donnees-2.js", "./msp-donnees-3.js", "./manifest.json", "./nunito.woff2", "./icon.svg", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(FILES.map(f => c.add(new Request(f, { cache: "reload" })))))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("appli-msp-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const put = (req, res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; };
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  const hit = () => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }));
  if (/\/msp-img-[a-z]+\.js$/.test(url.pathname)) { e.respondWith(hit().then(h => h || fetch(e.request).then(r => put(e.request, r)))); return; }
  e.respondWith(fetch(e.request).then(r => put(e.request, r)).catch(() => hit().then(h => h || (e.request.mode === "navigate" ? caches.match("./index.html") : Response.error()))));
});
