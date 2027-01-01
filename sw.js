// Hutbe Ekranı sitesi internet yokken de açılsın: sayfa her açılışta internetten alınır ve saklanır;
// internet yoksa, sunucu hata dönerse ya da açılışta sayfa 4 sn'de gelmezse saklanan son hâli gösterilir
// (geç gelen sağlam cevap yine saklanır, bir sonraki açılışta o gösterilir). Saklanan kopya yoksa internet beklenir.
// Diğer istekler (Kuran sesleri/verisi, hesap, MQTT) olduğu gibi geçer.
const CACHE = 'hutbe-sayfa-v1';
const WAIT = 4000;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const page = req.mode === 'navigate' || /\/(index\.html|kumanda\.html)?$/.test(url.pathname);
  if (!page) return;
  const key = url.origin + url.pathname; // sorgu ve # olmadan
  // İnternetten gelen cevap: sağlamsa arka planda saklanır (zaman dolsa da iş bitene kadar sürer)
  const net = fetch(req);
  e.waitUntil(net.then((r) => {
    if (!r.ok) return;
    const copy = r.clone();
    return caches.open(CACHE).then((c) => c.put(key, copy));
  }).catch(() => {}));
  e.respondWith((async () => {
    const cached = () => caches.open(CACHE).then((c) => c.match(key));
    // Zaman sınırı yalnızca sayfa açılışında: programın kendi yeni hutbe kontrolü (fetch) internetin cevabını bekler
    let timer;
    const late = new Promise((res) => { if (req.mode === 'navigate') timer = setTimeout(() => res('gec'), WAIT); });
    const first = await Promise.race([net.then((r) => r, () => 'hata'), late]);
    clearTimeout(timer);
    if (first !== 'gec' && first !== 'hata' && first.ok) return first;
    const hit = await cached();
    if (hit) return hit;
    // Saklanan kopya yok: internetten geleni (hata sayfası da olsa) bekle
    if (first !== 'gec' && first !== 'hata') return first;
    return net;
  })());
});
