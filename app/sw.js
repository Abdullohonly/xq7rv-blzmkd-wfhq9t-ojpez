/* Lahzam service worker: avval internetdan oladi (har doim yangi versiya), internet yo'q bo'lsa keshdan */
const CACHE = 'lahzam-1.63.0', KEEP = ['lahzam-reels']; // 🎬 reels videolari versiya yangilanganda o'chmaydi
const SHELL = ['/', '/index.html', '/app.js?v=202', '/boot.js?v=202', '/flappy.js?v=202', '/tetris.js?v=202', '/game2048.js?v=202', '/mines.js?v=202', '/xo.js?v=202', '/stickers.js?v=202', '/docs.js?v=202', '/icon-192.png', '/styles.css?v=202', '/icon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting())); });
// 🖼 Rasmlarni service worker orqali keshlash olib tashlandi: iPhone'da rasmlar sekin yuklanardi.
// R2 rasmlari "immutable" sarlavha bilan keladi — brauzerning o'z keshi ularni saqlaydi. Eski rasm keshi o'chiriladi.
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && !KEEP.includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname === '/manifest.webmanifest' || url.pathname === '/apple-touch-icon.png') return;
  if (url.pathname === '/version.json') return; // versiya tekshiruvi: to'g'ridan-to'g'ri
  const nav = e.request.mode === 'navigate', key = nav ? '/index.html' : e.request;
  // ⚡ CDN so'rovlarini tejash: versiyali fayllar (?v=), rasmlar, shriftlar — avval keshdan (o'zgarmaydi, yangi versiyada URL o'zgaradi)
  if (!nav && (url.searchParams.has('v') || /\.(png|jpe?g|webp|svg|ico|woff2?|ttf|gif)$/i.test(url.pathname))) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })));
    return;
  }
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
    return r;
  }).catch(() => caches.match(key).then(hit => hit || Response.error())));
});
// Push: ilova yopiq bo'lsa ham xabar telefonga keladi
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data && e.data.text() }; }
  // ochiq oynalarga ham "yangilan" deymiz: so'rovlar siyrak bo'lsa ham yangilik darhol keladi
  e.waitUntil(Promise.all([self.registration.showNotification(d.title || 'Lahzam', {
    body: d.body || '', icon: '/icon-192.png', badge: '/badge.png', tag: d.tag || undefined, renotify: !!d.tag, data: { url: d.url || '/' }
  }), self.clients.matchAll({ type: 'window' }).then(ws => ws.forEach(w => w.postMessage({ sync: 1 })))]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const path = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    const w = ws.find(x => 'focus' in x);
    if (w) { w.postMessage({ go: path }); return w.focus(); }
    return self.clients.openWindow(path);
  }));
});
