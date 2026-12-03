// Offline-Cache für Human Design Chart.
// Seite, Manifest, Icons: Netz zuerst (Updates kommen sofort an), offline aus dem Cache.
// Gebaute Dateien unter /assets/ (Dateiname mit Hash): Cache zuerst, begrenzt auf die neuesten 60 Einträge.
const SHELL = 'hdc-shell-v3', ASSETS = 'hdc-assets-v3', MAX_ASSETS = 60;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(SHELL).then((c) => c.addAll(['./', './manifest.webmanifest', './icons/icon-192.png'])).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== SHELL && k !== ASSETS).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
async function trim() { const c = await caches.open(ASSETS); const keys = await c.keys(); for (const k of keys.slice(0, Math.max(0, keys.length - MAX_ASSETS))) await c.delete(k); }
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); if (url.origin !== location.origin) return;
  if (url.pathname.includes('/assets/')) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(ASSETS).then((c) => c.put(req, cp)).then(trim); } return r; })));
    return;
  }
  const key = req.mode === 'navigate' ? './' : req;
  e.respondWith(fetch(req).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(SHELL).then((c) => c.put(key, cp)); } return r; }).catch(() => caches.match(key).then((m) => m || caches.match('./'))));
});
