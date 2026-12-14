const CACHE = 'seshat-1.7.4';
const ASSETS = ['./', './index.html', './app.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// stale-while-revalidate: open instantly (works offline), pick up updates on the next launch
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || r.headers.has('range') || /\.mp4$/.test(r.url) || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    if (r.mode === 'navigate' && !/app\.html/.test(r.url)) { try { const res = await fetch(r, {cache: 'no-cache'}); if (res && res.ok) c.put(r, res.clone()); return res; } catch (_) { return (await c.match(r, {ignoreSearch: true})) || (await c.match('./index.html')); } }
    const hit = await c.match(r, {ignoreSearch: true});
    const net = fetch(r, {cache: 'no-cache'}).then(res => { if (res && res.ok) c.put(r, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
