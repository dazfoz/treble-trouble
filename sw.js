// Cache-first with a versioned list. A new version waits until the app says it's a good moment (never mid-game).
const NAME = 'treble-trouble-7544b9d861';
const FILES = ["./","assets/index-_nX_dF0i.js","assets/bricolage-grotesque-extra-wdth-normal-DqaE2W_L.woff2","assets/bricolage-grotesque-latin-ext-wdth-normal-B1SLDgjB.woff2","assets/bricolage-grotesque-latin-wdth-normal-hr_fxJNT.woff2","assets/bricolage-grotesque-vietnamese-wdth-normal-CGtOBrey.woff2","assets/index-x7E2TfAg.css","assets/shrikhand-latin-400-normal-Cigj4J3y.woff2","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('treble-trouble-') && k !== NAME).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(NAME).then(async c => {
    const hit = await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
    return hit ?? fetch(e.request);
  }));
});
