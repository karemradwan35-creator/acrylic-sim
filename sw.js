const VERSION = '1.13.0';
const CACHE = 'seshat-' + VERSION;
const ASSETS = ['./', './index.html', './app.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('message', e => { if (e.data === 'version?' && e.source) e.source.postMessage({swVersion: VERSION}); });
// pages: the newest copy whenever the network answers within a few seconds, the stored copy when offline or slow
function page(r, c){
  return new Promise(resolve => {
    let done = false;
    const finish = res => { if (!done && res) { done = true; resolve(res); } };
    const stored = async () => (await c.match(r, {ignoreSearch: true})) || (await c.match('./index.html'));
    const timer = setTimeout(async () => finish(await c.match(r, {ignoreSearch: true})), 4000);
    fetch(r, {cache: 'no-cache'}).then(async res => {
      if (res && res.ok) { c.put(r, res.clone()); clearTimeout(timer); finish(res); return; }
      const h = await stored(); clearTimeout(timer); finish(h || res);
    }).catch(async () => {
      const h = await stored(); clearTimeout(timer);
      if (h) finish(h); else if (!done) { done = true; resolve(Response.error()); }
    });
  });
}
// everything else (icons, manifest): instant from the store, refreshed in the background
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || r.headers.has('range') || /\.mp4$/.test(r.url) || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    if (r.mode === 'navigate') return page(r, c);
    const hit = await c.match(r, {ignoreSearch: true});
    const net = fetch(r, {cache: 'no-cache'}).then(res => { if (res && res.ok) c.put(r, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
