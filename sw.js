// Smart Trader phone page: keeps the page openable offline. The data file is fetched fresh when online.
const CACHE = 'st-shell-01cb10a0e7d0';
const SHELL = ['./', 'index.html', 'viewer.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', ev => {
  ev.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('st-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', ev => {
  const url = new URL(ev.request.url);
  if (ev.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.endsWith('data.enc.json')) {            // newest data when online, last copy when not
    ev.respondWith(fetch(ev.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(ev.request, copy));
      return res;
    }).catch(() => caches.match(ev.request)));
    return;
  }
  ev.respondWith(caches.match(ev.request).then(hit => hit || fetch(ev.request)));
});
