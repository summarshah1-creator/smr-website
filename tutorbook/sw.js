/* TutorBook service worker: makes the staff and parent apps installable and quick to open.
   Pages and the API are always fetched fresh; scripts, styles and images are cached and refreshed in the background. */
const CACHE = 'tb-v10';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/') || u.pathname.includes('/uploads/')) return;
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request, { cache: 'no-store' }).catch(() => caches.match('./index.html'))); return; }
  // scripts and styles: always the newest copy (the cache is only for when there's no signal), so a page never mixes old and new files
  if (/\.(js|css)$/.test(u.pathname)) { e.respondWith(caches.open(CACHE).then((c) => fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => c.match(e.request)))); return; }
  if (/\.(webp|png|svg|woff2)$/.test(u.pathname)) e.respondWith(caches.open(CACHE).then((c) => c.match(e.request).then((hit) => { const net = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit); return hit || net; })));
});
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch (x) { d = { title: 'TutorBook', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'TutorBook', { body: d.body || '', icon: 'assets/img/icon-192.png', badge: 'assets/img/icon-192.png', data: { url: d.url || './#/' } }));
});
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(clients.openWindow((e.notification.data && e.notification.data.url) || './')); });
