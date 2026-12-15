/* Protoc' by Interalgo — cache hors ligne
   Stratégie « réseau d'abord » : en ligne, chaque fichier est relu sur le serveur
   (revalidé, sans copie périmée), puis copié dans le cache ; hors ligne, la copie sert.
   Les mises à jour publiées apparaissent donc à la prochaine ouverture, sans rien faire. */
const V = 'protoc-v8';
const ASSETS = [
  '.', 'index.html', 'manifest.webmanifest',
  'assets/app.css', 'assets/app.js', 'assets/logo.js', 'assets/index.json',
  'assets/icon.svg', 'assets/icon-180.png', 'assets/icon-192.png',
  'assets/fonts/inter.woff2', 'assets/fonts/mono.woff2',
  'assets/planches/gray111-colonne.webp', 'assets/planches/gray093-vertebre-lombaire.webp',
  'assets/planches/gray301-coupe-sagittale.webp', 'assets/planches/gray320-bassin-posterieur.webp',
  'assets/planches/gray803-rameaux-sacres.webp', 'assets/planches/gray085-vertebre-cervicale.webp',
  'content/tens.html', 'content/protocole.html', 'content/opioides.html', 'content/neurophysio.html',
  'content/semaine.html', 'content/rachis.html', 'content/lombalgie.html', 'content/epaule.html', 'content/semiologie.html',
  'content/figures/rachis-irm-facette-ziegeler.jpg', 'content/figures/rachis-irm-modic-ahmadifard.jpg',
  'content/figures/rachis-irm-modic-ziegeler.jpg', 'content/figures/rachis-irm-sacroiliaque-ziegeler.jpg'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V)
    .then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const fresh = new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' });
  e.respondWith(
    fetch(fresh).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(V).then(c => c.put(req, copy)).catch(() => {}); }
      return r;
    }).catch(() => caches.match(req, { ignoreSearch: true })
      .then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
