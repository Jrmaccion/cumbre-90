// Red primero (para recibir versiones nuevas) y caché si no hay conexión o tarda.
const CACHE = 'cumbre-v23';
const FILES = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/logic.js', 'js/scene.js', 'js/chart.js',
  'js/world.js', 'js/art.js', 'js/ai.js', 'js/health.js', 'js/report.js', 'js/menu.js', 'js/coach.js', 'js/fx.js', 'js/duel.js', 'js/sound.js', 'js/game.js', 'js/court.js', 'js/magic.js', 'js/photos.js',
  'informe.html', 'js/informe.js', 'css/informe.css', 'fonts/grenze-gotisch-600.woff2',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  // Solo las cachés de esta app: en github.io el origen se comparte con otros repositorios.
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('cumbre-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const net = fetch(request).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(request, copy)); }
    return r;
  });
  const cached = () => caches.match(request, { ignoreSearch: true });
  const slow = new Promise((res) => setTimeout(res, 2500)).then(cached).then((r) => r || net);
  net.catch(() => {});
  e.respondWith(Promise.race([net, slow]).catch(async () => (await cached()) || Response.error()));
});
