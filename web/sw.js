/* Scheda D&D interattiva — offline vero.
   Strategia: precache del guscio e dei dati della scheda;
   OCR e compendio in cache runtime alla prima apertura
   (sono pesanti: non bloccare l'installazione).
   Aggiornamento MAI silenzioso: il nuovo worker aspetta,
   la pagina avvisa e Luca decide quando aggiornare. */
const VERSION = 'scheda-2026-12-23-armi-originale';
const CORE = [
  './', 'index.html', 'app.css', 'app.js', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png',
  'hotspots.json', 'spells.json', 'pagina1.webp', 'pagina2.webp'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)));
  // Niente skipWaiting automatico: decide l'utente.
});
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION)
        .map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    caches.open(VERSION).then(async cache => {
      const hit = await cache.match(req, {ignoreSearch: true});
      const network = fetch(req).then(res => {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      }).catch(() => hit);
      // Guscio e dati: cache subito (offline/veloce), rete in
      // sottofondo aggiorna per la prossima apertura. La nuova
      // versione del guscio arriva col nuovo service worker.
      return hit || network;
    })
  );
});
