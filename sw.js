/* Protoc' by Interalgo — cache hors ligne */
const V = 'protoc-v1';
const ASSETS = [
  '.', 'index.html', 'manifest.webmanifest',
  'assets/app.css', 'assets/app.js', 'assets/logo.js', 'assets/index.json',
  'assets/icon.svg', 'assets/fonts/inter.woff2', 'assets/fonts/mono.woff2',
  'content/tens.html', 'content/protocole.html', 'content/opioides.html', 'content/neurophysio.html'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(V).then(c => c.put(e.request, copy)).catch(() => {});
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});
