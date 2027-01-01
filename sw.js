// La pàgina: primer la xarxa (màxim 3 s) i, si falla o va lenta, la còpia desada.
// La resta porta versió a l'adreça: surt de la còpia. En publicar canvis, puja ?v= i C.
const C = 'practicaya-v4';
const F = ['./', 'styles.css?v=4', 'textos.js?v=4', 'app.js?v=4', 'noto-sans.woff2', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(C).then(c => c.addAll(F.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('practicaya-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  const nav = r.mode === 'navigate';
  const copia = () => caches.open(C).then(c => c.match(nav ? './' : r));
  if (!nav) { e.respondWith(copia().then(c => c || fetch(r))); return; }
  const xarxa = fetch(r, {cache: 'no-cache'}).then(res => {
    if (!res.ok) throw new Error(res.status);
    const k = res.clone();
    e.waitUntil(caches.open(C).then(c => c.put('./', k)));
    return res;
  });
  const tard = new Promise((_, no) => setTimeout(() => no(new Error('lent')), 3000));
  e.respondWith(Promise.race([xarxa, tard]).catch(() => copia().then(c => c || xarxa)));
});
