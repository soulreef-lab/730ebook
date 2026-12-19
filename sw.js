/* 730 in 2 Ore — service worker.
   HTML: network-first (online vedi sempre l'ultima versione pubblicata,
   offline ricadi sulla copia in cache). Altri file (manifest, icone):
   cache-first. All'attivazione le cache delle versioni precedenti
   vengono cancellate. */
const C = '730-2026.12.19-4';
const CORE = ['./', './index.html', './730-in-2-ore-app.html', './manifest.json',
  './icon-192.png', './icon-512.png', './icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(C)
      /* Singoli add con catch: alla radice il file si chiama
         730-in-2-ore-app.html, in pwa/ si chiama index.html;
         quello assente non deve far fallire l'installazione. */
      .then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
      .then(() => clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  const isHtml = e.request.mode === 'navigate'
    || url.pathname.endsWith('/')
    || url.pathname.endsWith('.html');
  if (isHtml) {
    /* Network-first: aggiorna anche la cache con la versione fresca. */
    e.respondWith(
      fetch(e.request)
        .then(r => {
          if (r.ok) {
            const copia = r.clone();
            const chiave = new URL(e.request.url); chiave.search = '';
            caches.open(C).then(c => c.put(chiave.href, copia)).catch(() => {});
          }
          return r;
        })
        .catch(() => caches.match(e.request, { ignoreSearch: true })
          .then(r => r || caches.match('./index.html'))
          .then(r => r || caches.match('./730-in-2-ore-app.html'))
          .then(r => r || caches.match('./')))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(resp => {
      if (resp.ok) {
        const copia = resp.clone();
        const chiave = new URL(e.request.url); chiave.search = '';
        caches.open(C).then(c => c.put(chiave.href, copia)).catch(() => {});
      }
      return resp;
    }))
  );
});
