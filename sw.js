const PREFIXO = 'risco-bom-', CACHE = PREFIXO + 'v5';
const ARQ = ['./', 'index.html', 'estilo.css', 'desenho.js', 'paisagem.js', 'aulas.js', 'passos.js', 'colorir.js', 'pintura.js', 'app.js', 'manifest.webmanifest', 'fonts/shantell.woff2', 'fonts/atkinson-400.woff2', 'fonts/atkinson-700.woff2', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQ.map(a => new Request(a, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(PREFIXO) && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'troca') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
