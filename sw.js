// Service worker: laat de app ook openen zonder (of met slecht) bereik.
// Eigen bestanden: eerst internet proberen (max 3 sec), anders de bewaarde versie.
// Firebase-code en lettertypes: bewaarde versie meteen gebruiken en op de achtergrond verversen.
const V = 'oudjaar-v4';
const CORE = ['./', 'index.html', 'app.js', 'config.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
const LIB = 'https://www.gstatic.com/firebasejs/10.12.2/';
const LIBS = [LIB + 'firebase-app.js', LIB + 'firebase-auth.js', LIB + 'firebase-firestore.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.all([...CORE, ...LIBS].map(u => c.add(u).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

function networkFirst(req){
  return caches.open(V).then(cache => {
    const net = fetch(req).then(res => { if (res && res.ok) cache.put(req, res.clone()); return res });
    const late = new Promise(ok => setTimeout(ok, 3000)).then(() => cache.match(req, {ignoreSearch: true}));
    return Promise.race([net.catch(() => cache.match(req, {ignoreSearch: true})), late.then(r => r || net)])
      .then(r => r || net);
  });
}
function staleWhileRevalidate(req){
  return caches.open(V).then(cache => cache.match(req).then(hit => {
    const net = fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()); return res }).catch(() => hit);
    return hit || net;
  }));
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === location.origin) e.respondWith(networkFirst(req));
  else if (['www.gstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'].includes(u.hostname)) e.respondWith(staleWhileRevalidate(req));
});
