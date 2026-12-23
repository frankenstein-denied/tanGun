const cacheName = 'tangun-practice-' + "__BUILD_REVISION__";
const chunks = ["__NEXT_CHUNKS__"];
const assets = ['pistol.svg', 'revolver.svg', 'shotgun.svg', 'rifle.svg', 'frag.svg',
  'stun.svg', 'credits.txt', 'rifle-source.txt', 'cz.wav', 'mosin.wav', 'shotty.wav', 'sks.wav', 'explosion.wav'];
const files = ['/', '/manifest.webmanifest', '/app-icon.svg', ...chunks, ...assets.map(name => '/assets/' + name)];

self.addEventListener('install', event => event.waitUntil(
  caches.open(cacheName).then(cache => cache.addAll(files)).then(() => self.skipWaiting())
));
self.addEventListener('activate', event => event.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('tangun-practice-') && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.open(cacheName).then(cache => cache.match('/'))));
    return;
  }
  event.respondWith(caches.open(cacheName).then(cache => cache.match(event.request))
    .then(cached => cached ?? fetch(event.request)));
});

