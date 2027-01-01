// Hutbe Ekranı sitesi internet yokken de açılsın: sayfa her açılışta internetten alınır ve saklanır;
// internet yoksa saklanan son hâli gösterilir. Diğer istekler (Kuran sesleri/verisi, hesap, MQTT) olduğu gibi geçer.
const CACHE = 'hutbe-sayfa-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const page = req.mode === 'navigate' || /\/(index\.html|kumanda\.html)?$/.test(url.pathname);
  if (!page) return;
  e.respondWith((async () => {
    const key = url.origin + url.pathname; // sorgu ve # olmadan
    try {
      const r = await fetch(req);
      if (r.ok) { const c = await caches.open(CACHE); await c.put(key, r.clone()); }
      return r;
    } catch (err) {
      const hit = await (await caches.open(CACHE)).match(key);
      if (hit) return hit;
      throw err;
    }
  })());
});
