/* The contractor portal's service worker (W529). It caches THE SHELL ONLY: the portal's own pages under /webdesign/rep/
   and the site's static build files, so the app opens on a weak signal. It never caches data: every request to the reps
   Worker (reps.sylentt.com) and every non-GET passes straight through untouched, and nothing it stores names a lead.
   Pages are network-first (a fresh deploy wins); /_next/static/ files are content-hashed, so cache-first is safe. */
const CACHE = 'rep-shell-v2';
const SHELL = ['/webdesign/rep/', '/webdesign/rep/sweep/', '/webdesign/rep/leads/', '/webdesign/rep/lead/', '/webdesign/rep/build/', '/webdesign/rep/close/', '/webdesign/rep/numbers/', '/webdesign/rep/playbook/'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('rep-shell-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;                 /* the Worker's data, fonts, maps: never touched */
  if (url.pathname.startsWith('/_next/static/')) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })));
    return;
  }
  if (url.pathname.startsWith('/webdesign/rep/') && req.mode === 'navigate') {
    const key = url.origin + url.pathname;                         /* the page shell, without its ?id= */
    e.respondWith(fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(key, copy)); } return res; })
      .catch(() => caches.match(key).then((hit) => hit || caches.match('/webdesign/rep/'))));
  }
});
