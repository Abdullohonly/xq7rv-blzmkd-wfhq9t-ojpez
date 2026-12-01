/* Lahzam service worker: avval internetdan oladi (har doim yangi versiya), internet yo'q bo'lsa keshdan */
const CACHE = 'lahzam-1.54.2';
const SHELL = ['/', '/index.html', '/app.js?v=179', '/boot.js?v=179', '/flappy.js?v=179', '/tetris.js?v=179', '/game2048.js?v=179', '/mines.js?v=179', '/xo.js?v=179', '/stickers.js?v=179', '/docs.js?v=179', '/icon-192.png', '/styles.css?v=179', '/icon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting())); });
// 🖼 Rasmlar uchun alohida kesh: versiya yangilanganda o'chmaydi. Post rasmlari (R2) va profil rasmlari bir marta yuklanadi,
// keyin telefondan darhol ochiladi. Eng ko'pi 600 ta rasm saqlanadi, eskilari o'zi o'chadi.
const IMG = 'lahzam-img-v1', IMG_MAX = 600;
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const isImg = url => /(^|\.)r2\.dev$/.test(url.hostname) || url.hostname === 'img.lahzam.uz' // yuklangan rasmlar o'zgarmaydi (har biri yangi nom bilan saqlanadi)
  || (url.origin === location.origin && url.pathname === '/api/img' && url.searchParams.has('u') && url.searchParams.has('v'));
let TRIM = 0;
async function imgFetch(req) {
  const c = await caches.open(IMG), hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok || r.type === 'opaque') { c.put(req, r.clone()).catch(() => {}); if (++TRIM % 25 === 0) c.keys().then(ks => { if (ks.length > IMG_MAX) ks.slice(0, ks.length - IMG_MAX).forEach(k => c.delete(k)); }); }
  return r;
}
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'GET' && isImg(url)) { e.respondWith(imgFetch(e.request).catch(() => fetch(e.request))); return; }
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
