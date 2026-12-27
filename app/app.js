/* Lahzam v1.7.0 — hamma ma'lumot serverda (Neon). Brauzerda faqat tez ochilish uchun nusxa saqlanadi. */
(function () {
'use strict';
const KEY = 'lahzam_db_v2';
const VERSION = '1.87.2'; // har yangilanishda oshadi: kichik tuzatish → 1.0.x, yangi funksiya → 1.x.0
/* 🔗 Taklif havolasi: ?ref=username — ro'yxatdan o'tguncha telefonda saqlanadi */
try { const r = new URLSearchParams(location.search).get('ref'); if (r && /^[a-z0-9_.]{3,32}$/i.test(r)) { localStorage.setItem('lz_ref', r.toLowerCase()); history.replaceState(history.state, '', location.pathname + location.hash); } } catch (e) {}
// 📱 iPhone: yozish maydoniga bosilganda sayt kattalashib (zoom) qolmasin — Safari bunda baribir barmoq bilan kattalashtirishga ruxsat beradi
if (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) { const vp = document.querySelector('meta[name=viewport]'); if (vp && !/maximum-scale/.test(vp.content)) vp.content += ', maximum-scale=1'; }
const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR;
const LIMIT = { reply: 300, msg: 2000 };
Object.defineProperty(LIMIT, 'post', { get: () => (typeof me === 'function' && me() && me().star ? 1500 : 500) });
const COLORS = ['#FFD9C7', '#C9E4FF', '#FFE3A3', '#BDEBD6', '#D9D0FF', '#FFC9DA', '#E8E2D8', '#CDEBF2'];
const RESERVED = ['admin', 'lahzam', 'musoojon', 'support', 'yordam', 'root', 'api'];
const OWNER_EMAIL = 'musoxonshovkatov@gmail.com'; // Lahzam egasi: admin huquqlari shu Gmail'ga bog'langan
const CATS = ['Ta‘lim', 'Sport', 'Kitoblar', 'Biznes', 'IT', 'Oila', 'Boshqa'];
const ACCESS = { open: 'Hamma uchun', ask: 'Ruxsatli', closed: 'Yopiq' };
const REACTS = ['❤️', '👎', '⭐', '🫶', '😂', '😮', '😢', '🤲'];
// ➕ qo'shimcha reaksiyalar ("+" bosilganda ochiladi). Serverdagi ro'yxat bilan bir xil bo'lishi shart (api/act.js)
const REACTS_MORE = ['👍', '🔥', '🥰', '👏', '😁', '🤔', '🤯', '😱', '🤩', '🥳', '😍', '😎', '🙏', '💯', '⚡', '🎉', '💔', '😡', '🤝', '✅', '👀', '🙈', '😴', '🤗', '😇', '😅', '🫡', '💪', '🌙', '🕌', '📿', '🌹'];
// 😊 Chatdagi emoji tugmasi: matnga emoji qo'shish
const EMOJIS = ['😀','😃','😄','😁','😆','😅','😂','🤣','🙂','😉','😊','😇','🥰','😍','🤩','😘','😋','😜','🤪','😎','🤗','🤭','🤫','🤔','🫡','😐','😑','😶','🙄','😏','😬','😌','😔','😴','🥱','😷','🤒','🤯','🥳','🥺','😢','😭','😤','😡','😱','😳','😮','🙈','🙉','🙊',
  '👍','👎','👌','✌️','🤞','🤝','👏','🙌','🫶','🤲','🙏','💪','👋','👀','🫣','👑',
  '❤️','🧡','💛','💚','💙','💜','🖤','🤍','💔','💯','✨','⭐','🌟','🔥','⚡','🎉','🎁','🏆','⚽','🎮','📚','✏️','💻','📱','⏰','✅','❌','❓','❗',
  '🌙','🕌','📿','🤲','🌹','🌸','🌷','🌻','☀️','🌈','❄️','☕','🍵','🍉','🍎','🍰','🍕','🍔','🍟','🍫','🚗','✈️','🏠','🇺🇿'];
let EMO_OPEN = false, EMO_POS = null;
// ✨ Shisha (glass) ko'rinish: iPhone/Mac'da avtomatik. GPU zaif bo'lsa (eski Intel grafikali Mac) yoki lenta sekin aylansa (kadrlar tushib ketsa) o'zi o'chadi.
// Sozlamalar → Ko'rinish: Avto / Yoqiq / O'chiq. Blur faqat yopishqoq panellarda (tepa, menyu, chat qutisi, oynalar) — kartalar oddiy shaffof, shuning uchun yengil.
const APPLE_DEV = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
// Shisha rejimlari faqat ilova sifatida o'rnatilganda (asosiy ekrandan ochilganda) ishlaydi
const IS_DESK = (() => { try { return matchMedia('(min-width:1080px) and (hover:hover)').matches; } catch (e) { return false; } })(); // 💻 kompyuter
const IS_PWA = (() => { try { return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true; } catch (e) { return false; } })();
const GLASS_OK = typeof CSS !== 'undefined' && (CSS.supports('backdrop-filter', 'blur(2px)') || CSS.supports('-webkit-backdrop-filter', 'blur(2px)'));
const glassPref = () => { try { return localStorage.getItem('lz_glass') || 'auto'; } catch (e) { return 'auto'; } };
function gpuWeak() {
  let g; try { g = localStorage.getItem('lz_gpu'); } catch (e) {}
  if (g == null) { g = ''; try { const c = document.createElement('canvas').getContext('webgl'); const x = c && c.getExtension('WEBGL_debug_renderer_info'); g = x ? String(c.getParameter(x.UNMASKED_RENDERER_WEBGL)) : ''; c && c.getExtension('WEBGL_lose_context') && c.getExtension('WEBGL_lose_context').loseContext(); } catch (e) {} try { localStorage.setItem('lz_gpu', g); } catch (e) {} }
  return /Intel.*(HD|Iris)( Graphics)?( [2-6]\d{2,3}| \d{3,4}\b|$)|Intel\(R\) HD|PowerVR|SwiftShader|llvmpipe/i.test(g); // eski Intel / dasturiy grafika
}
// Darajalar: '' (o'chiq) → 'glass' (shisha) → 'liquid' (kuchli: iOS/macOS 26+ Safari yoki Apple M-chip). Sekinlashsa bir pog'ona pastga tushadi.
const SAFARI_V = (() => { const m = /Version\/(\d+)[.\d]* (Mobile\/\S+ )?Safari/.exec(navigator.userAgent); return m ? +m[1] : 0; })();
const glassSlow = () => { try { return +localStorage.getItem('lz_glass_slow') || 0; } catch (e) { return 0; } }; // 1: liquid sekin, 2: shisha ham sekin
function gpuStrong() { let g = ''; try { g = localStorage.getItem('lz_gpu') || ''; } catch (e) {} return /Apple M\d|Apple A1[7-9]|Apple A[2-9]\d|Adreno \(TM\) ([6-9]\d{2})|Adreno.*\b(6[4-9]\d|[7-9]\d{2})\b|Mali-G(7[1-9]|[89]\d|[67]\d\d)|Immortalis|Xclipse/i.test(g); }
function glassTier() {
  if (!GLASS_OK || !(IS_PWA || IS_DESK)) return ''; const p = glassPref(); if (p === 'off') return '';
  const weak = gpuWeak(), liquidOk = !weak && (SAFARI_V >= 26 || gpuStrong());
  if (p === 'on') return weak ? 'glass' : 'liquid'; // foydalanuvchi o'zi tanladi: Liquid
  if (matchMedia('(prefers-reduced-transparency: reduce)').matches || weak || !(APPLE_DEV || gpuStrong())) return '';
  const slow = glassSlow(); if (slow >= 2) return ''; return liquidOk && slow < 1 ? 'liquid' : 'glass';
}
const glassOn = () => !!glassTier();
function glassApply() { const t = glassTier(), h = document.documentElement; if (t) h.setAttribute('data-glass', t); else h.removeAttribute('data-glass'); if (t && glassPref() === 'auto') glassWatch(); if (typeof dockGL === 'function' && document.querySelector('.dock')) setTimeout(dockGL); }
// Avto rejimda: aylantirish paytida kadr tezligini o'lchaymiz. 3 ta o'lchovdan 2 tasi 40 fps dan past bo'lsa — o'chiramiz.
let GW = null;
function glassWatch() {
  if (GW) return; GW = { n: 0, low: 0, busy: false };
  const meas = () => {
    if (GW.busy || GW.n >= 3 || !document.documentElement.hasAttribute('data-glass')) return; GW.busy = true;
    let f = 0; const t0 = performance.now(); const tick = t => { f++; if (t - t0 < 1500) requestAnimationFrame(tick); else done(f / ((t - t0) / 1000)); }; requestAnimationFrame(tick);
  };
  const done = fps => {
    GW.busy = false; GW.n++; if (fps < 40) GW.low++;
    if (GW.low >= 2) { const was = document.documentElement.getAttribute('data-glass'); try { localStorage.setItem('lz_glass_slow', was === 'liquid' ? '1' : '2'); } catch (e) {} GW.n = 0; GW.low = 0; glassApply(); if (!document.documentElement.hasAttribute('data-glass')) { removeEventListener('scroll', meas); toast('✨ Shisha ko‘rinish qurilmani sekinlashtirgani uchun o‘chirildi. Sozlamalarda qayta yoqish mumkin'); } return; }
    else if (GW.n >= 3) removeEventListener('scroll', meas);
  };
  addEventListener('scroll', meas, { passive: true });
}
const rxMoreBtn = (c, m) => `<button type="button" class="rx-more" data-act="rxmore" data-c="${c}" data-m="${m}" aria-label="Ko‘proq reaksiya">➕</button>`;
const emoPanel = () => `<div id="emo-pan" role="group" aria-label="Emojilar">${EMOJIS.map(x => `<button type="button" data-act="emoput" data-e="${x}" aria-label="${x}">${x}</button>`).join('')}</div>`;
const now = () => Date.now();
const uid = () => Math.random().toString(36).slice(2, 10);
const $ = (s, r = document) => r.querySelector(s);
// 🧊 3D ikonkalar (Microsoft Fluent Emoji, MIT): emoji berilsa 3D rasmi, rasmi bo'lmasa emojining o'zi qaytadi
const E3S = new Set('1f308 1f319 1f381 1f382 1f384 1f389 1f3a8 1f3ad 1f3ae 1f3c5 1f3c6 1f424 1f464 1f465 1f46a 1f47b 1f48c 1f48e 1f4a3 1f4ac 1f4bb 1f4bc 1f4c7 1f4cc 1f4da 1f4dd 1f4e4 1f4e5 1f4e7 1f4f2 1f4f8 1f501 1f50d 1f511 1f512 1f514 1f516 1f517 1f524 1f525 1f5bc 1f60d 1f60e 1f648 1f680 1f6ab 1f6e1 1f91d 2048 23f3 2600 2601 2699 26a1 26bd 2709 270d 270f 2728 2744 2b50 savol tetris xo yulduz logo yurak'.split(' '));
const e3k = x => E3S.has(x) ? x : [...String(x)].map(c => c.codePointAt(0).toString(16)).filter(c => c !== 'fe0f').join('-');
const e3 = (x, s = 28, cls = '') => { const k = e3k(x); return E3S.has(k) ? `<img class="e3 ${cls}" src="/e3/${k}.webp" width="${s}" height="${s}" alt="" decoding="async" draggable="false">` : x; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------------- data ---------------- */
let DB;
const fresh = (keep = {}) => ({ v: 2, users: [], follows: [], posts: [], chats: [], notifs: [], stars: {}, me: null, sess: null, limits: {}, spam: [], theme: keep.theme || 'dark', fs: keep.fs || 'md', updSeen: keep.updSeen || 0 });
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.v === 2) return d; } catch (e) {}
  let old = {}; try { old = JSON.parse(localStorage.getItem('lahzam_db_v1')) || {}; localStorage.removeItem('lahzam_db_v1'); } catch (e) {}
  return fresh(old); // eski demo ma'lumotlar o'chadi: endi hammasi serverdan keladi
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} }
DB = load();
// 🌙 1.67: hammaga bir marta tungi rejim yoqiladi (keyin o‘zi tanlaydi)
try { if (!localStorage.getItem('lz_dark1')) { localStorage.setItem('lz_dark1', '1'); DB.theme = 'dark'; save(); } } catch (e) {}
const IDLE_MS = 30e3; // 💤 harakatsizlik chegarasi
let LV_OPEN = 0; // /l/<id> havolasidan ochiladigan lahza
/* 📇 Kontaktlar va 🚫 bloklar (faqat meniki, sync'dan keladi) */
const MYR = () => DB.my || { blocks: [], blockedBy: [], contacts: {} };
const iBlocked = id => (MYR().blocks || []).includes(id), blockedMe = id => (MYR().blockedBy || []).includes(id);
// Kontakt nomi hamma joyda (chat, lenta, qidiruv) faqat menga ko'rinadi; asl ism u.rname da saqlanadi
function applyContacts() { const C = MYR().contacts || {}; (DB.users || []).forEach(u => { if (u.rname == null) u.rname = u.name; const c = C[u.id]; const nn = c || u.rname; if (u.name !== nn) u.name = nn; u.cn = c ? 1 : undefined; }); }
applyContacts();
// Shriftlar sahifani kutdirmasdan yuklanadi (sekin internetda ham matn darhol ko'rinadi)
{ const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Manrope:wght@800&family=Unbounded:wght@500;700&family=Instrument+Serif:ital@1&display=swap'; document.head.appendChild(l); }

const GHOST = id => ({ id, u: 'deleted', name: 'O‘chirilgan akkaunt', color: '#E8E2D8', bio: '', ghost: true });
const user = id => id == null ? undefined : (DB.users.find(u => u.id === id) || GHOST(id));
const byName = n => DB.users.find(u => u.u.toLowerCase() === String(n).toLowerCase());
const me = () => (DB.me == null ? null : user(DB.me));
let SESSION = null; // serverda tasdiqlangan foydalanuvchi (Google yoki parol bilan kirgan)
const isOwnerUser = u => !!u && u.email === OWNER_EMAIL;
const isOwnerSession = () => { const u = me(); return !!u && !!SESSION && SESSION.isOwner === true && u.id === SESSION.id; };
// 🛡 Admin (ega yoki qo'shimcha admin): admin panelga o'z frazasi bilan kiradi
const isAdminSession = () => { const u = me(); return !!u && !!SESSION && (SESSION.isAdmin === true || SESSION.isOwner === true) && u.id === SESSION.id; };
let ADM = { checked: false, configured: false, verified: false }; // admin 2-bosqich holati (serverdan)
const isAdmin = () => isAdminSession() && ADM.verified;
async function refreshAdm() {
  if (!isAdminSession()) { ADM = { checked: true, configured: false, verified: false }; return; }
  const r = await api('admin/2fa');
  ADM = { checked: true, configured: !!r.configured, verified: !!r.verified };
}
async function api(path, opts = {}) {
  try {
    const r = await fetch('/api/' + path, { method: opts.method || 'GET', credentials: 'same-origin', headers: opts.body ? { 'Content-Type': 'application/json', 'X-Lz-Tz': TZ } : { 'X-Lz-Tz': TZ }, body: opts.body ? JSON.stringify(opts.body) : undefined });
    const data = await r.json().catch(() => ({}));
    if (r.status === 451 && data.error === 'vpn') vpnScreen(true);
    return { ok: r.ok, status: r.status, ...data };
  } catch (e) { return { ok: false, status: 0, message: 'Internetga ulanib bo‘lmadi' }; }
}
// Server sessiyasi: kim kirgan. Boshqa hamma narsa sync() orqali serverdan keladi
// 🔗 Taklif havolasidan kelgan odam kirgach, o'sha guruh/post/profilga qaytadi
const afterLogin = () => { let p = '/'; try { sessionStorage.removeItem('lz_adding'); p = sessionStorage.getItem('lahzam_after') || '/'; sessionStorage.removeItem('lahzam_after'); } catch (e) {} return /^\/(g|p|@)[\w\-\/.]*$/.test(p) ? p : '/'; };
function adoptSession(su) {
  const prev = DB.me;
  SESSION = su || null; DB.sess = SESSION;
  if (!su || prev !== su.id) SYNC.fs = '';
  if (!su) { if (prev != null) DB = fresh(DB); return; }
  if (prev != null && prev !== su.id) DB = Object.assign(fresh(DB), { sess: su }); // boshqa akkaunt: eski keshni tozalaymiz
  DB.me = su.id;
  try { const ph = su.photo && !/^data:/.test(su.photo) ? su.photo : null; localStorage.setItem('lz_last', JSON.stringify({ u: su.username, name: su.name, color: su.color, photo: ph, g: su.email ? 1 : 0 })); sessionStorage.removeItem('lz_from'); } catch (e) {}
  if (!DB.users.some(x => x.id === su.id)) DB.users.push({ id: su.id, u: su.username, name: su.name, bio: su.bio || '', color: su.color, joined: Date.parse(su.createdAt) || now(), photo: null });
}
/* Server bilan sinxronlash: har bir necha soniyada yangi postlar va xabarlar o'zi keladi */
let SYNC = { busy: false, sig: '', last: 0, readSent: {} };
// ⚡ Amaldan keyin tez yangilash: faqat o'zgargan bo'limlar keladi (hammasini qayta yuklash emas). Oldingi sync tugashini kutadi.
async function syncNow(ok) { for (let i = 0; SYNC.busy && i < 60; i++) await new Promise(r => setTimeout(r, 50)); await sync(); if (ok && !ok()) await sync(true); } // ok() — kerakli narsa kelmagan bo'lsa to'liq yuklaymiz
const hasChat = id => (DB.chats || []).some(c => c.id === id);
async function sync(force) {
  if (!SESSION || (SYNC.busy && !force)) return;
  SYNC.busy = true;
  let r;
  try {
    // ⚡ Qisman sync: telefondagi bo'lim izlarini yuboramiz — server faqat o'zgargan bo'limlarni qaytaradi.
    // Onlayn holatlar uchun odamlar bo'limi 2 daqiqada bir majburan yangilanadi.
    let fs = !force && SYNC.fs ? SYNC.fs : '';
    // onlayn holat keshdan kelmasa (kesh ishlamasa), odamlar bo'limi 2 daqiqada bir majburan yangilanadi
    if (fs && !SYNC.onAt && now() - (SYNC.uAt || 0) > 120e3) fs = 'x' + fs.slice(fs.indexOf('.'));
    // 🐘 g — serverdagi umumiy versiya: o'zgarmagan bo'lsa server bazaga umuman tegmaydi
    let qs = fs ? '?s=' + encodeURIComponent(fs) + (SYNC.g && !force ? '&g=' + encodeURIComponent(SYNC.g) : '') : '';
    // 💬 Har bir chat xabarlarining izi: server faqat o'zgargan chatlarning xabarlarini yuboradi (tezroq, kam trafik)
    if (!force) { const cm = (DB.chats || []).filter(c => c.mf && Array.isArray(c.msgs) && !c.msgs.some(m => m.tmp)).map(c => String(c.id).replace(/^c/, '') + ':' + c.mf).join(','); if (cm && cm.length < 1500) qs += (qs ? '&' : '?') + 'cm=' + encodeURIComponent(cm); }
    if (now() < (SYNC.liteUntil || 0)) qs += (qs ? '&' : '?') + 'lite=1'; // server og'ir javobda yiqilgan bo'lsa — kichikroq bo'laklar bilan
    const res = await fetch('/api/sync' + qs, { credentials: 'same-origin', headers: { 'X-Lz-Tz': TZ } });
    SYNC.busy = false; SYNC.last = now();
    r = { ok: res.ok, status: res.status, ...(await res.json().catch(() => ({}))) };
    if (res.status >= 500 && r.error !== 'maint') SYNC.liteUntil = now() + 120e3; // masalan Cloudflare 1102 (CPU limiti)
    if (res.ok) SYNC.g = r.g || null;
    if (!r.on) SYNC.onAt = 0; else if (r.same) presenceApply(r.on);
    if (r.same) { if (r.fs) SYNC.fs = r.fs; return; }
    if (res.ok) { SYNC.fs = r.fs || ''; if (r.users) SYNC.uAt = now(); }
  } catch (e) { SYNC.busy = false; SYNC.last = now(); return; }
  vpnScreen(r.status === 451 && r.error === 'vpn'); if (r.status === 451) return;
  if (r.status === 503 && r.error === 'maint') { MAINT_AUTH = false; setMaint(r.maint); return; }
  if (r.status === 401) { adoptSession(null); save(); render(); return; }
  if (!r.ok) return;
  setMaint(r.maint); xoSyncOld();
  // faqat kelgan bo'limlar yangilanadi, qolganlari telefondagidek qoladi
  const upd = { me: r.me };
  if ('users' in r) upd.users = r.users; if ('follows' in r) upd.follows = r.follows; if ('stars' in r) upd.stars = r.stars || {};
  if ('posts' in r) upd.posts = r.posts; if ('daily' in r) upd.daily = r.daily || []; if ('dq' in r) upd.dq = r.dq || null;
  if ('lv' in r) upd.lv = r.lv || null; if ('chats' in r) { const old = new Map((DB.chats || []).map(c => [c.id, c])); GONE.forEach((t, k) => { if (Date.now() - t > 120000) GONE.delete(k); }); r.chats.forEach(c => { if (!('msgs' in c) || c.msgs === undefined) { const o = old.get(c.id); c.msgs = o ? o.msgs : []; if (o && c.mf === undefined) c.mf = o.mf; } else { const o = old.get(c.id), oid = o ? new Set(o.msgs.map(x => x.id)) : new Set(), tm = o ? o.msgs.filter(m => m.tmp && Date.now() - m.t < 60e3 && !c.msgs.some(n => n.uid === m.uid && (n.text || '') === (m.text || '') && (Math.abs(n.t - m.t) < 120e3 || SENT_IDS.has(n.id) || !oid.has(n.id)))) : []; /* 💬 telefon soati noto'g'ri bo'lsa ham yuborilgan xabar 2 ta bo'lib ko'rinmaydi */ if (tm.length) c.msgs = c.msgs.concat(tm); } if (GONE.size && c.msgs) c.msgs = c.msgs.filter(m => !GONE.has(m.id)); if (RXP.size && c.msgs) c.msgs.forEach(m => { const p = RXP.get(m.id); if (p && Date.now() - p.t < 15000) m.reacts = JSON.parse(JSON.stringify(p.r)); }); }); upd.chats = r.chats; if (old.size) setTimeout(() => inAppNotify(old, r.chats), 0); } // xabarlar o'zgarmagan bo'lsa server yubormaydi — eskisi qoladi
  if ('notifs' in r) upd.notifs = r.notifs.map(n => ({ ...n, to: r.me }));
  if ('my' in r && r.my && JSON.stringify(r.my) !== JSON.stringify(DB.my || null)) upd.my = r.my;
  if (Object.keys(upd).length === 1 && DB.me === r.me && !force) return;
  if (upd.posts) { lkOverlay(upd.posts); feedHold(upd.posts); }
  Object.assign(DB, upd); applyContacts();
  if (isAdminSession() && ADM.checked && r.admin !== ADM.verified) ADM.verified = r.admin;
  if (r.on) presenceApply(r.on, true);
  save(); softRender(); warmImgs();
}
// 🖼 Lentadagi birinchi rasmlarni bo'sh vaqtda oldindan yuklab qo'yamiz — "Ochiq maydon"ga o'tganda darhol chiqadi (brauzer keshiga tushadi)
const WARM = new Set();
function warmImgs() {
  const go = () => { let n = 0; for (const p of (DB.posts || [])) { if (n >= 12) break; [p.img, p.img2].forEach(src => { if (src && !WARM.has(src) && n < 12) { WARM.add(src); n++; const im = new Image(); im.decoding = 'async'; im.src = src; } }); } };
  (window.requestIdleCallback || (f => setTimeout(f, 1200)))(go);
}
// 🟢 Onlayn holat keshdan keladi: ilovani ochgan zahoti "onlayn", 2 daqiqa faolsiz — "oflayn", "oxirgi marta" daqiqasigacha aniq.
// Faqat o'zgargan bo'lsa ekrandagi kerakli joylar yangilanadi.
function presenceApply(on, quiet) {
  SYNC.onAt = now(); const t = Date.now(), my = DB.me; let ch = false;
  (DB.users || []).forEach(u => {
    const ts = on[u.id]; if (ts == null) { if (u.on) { u.on = undefined; ch = true; } return; }
    const o = u.id !== my && t - ts < 120e3 || undefined;
    if (o !== u.on) { u.on = o; ch = true; }
    if (u.ls !== ts && Math.floor(ts / 60e3) !== Math.floor((u.ls || 0) / 60e3)) { u.ls = ts; ch = true; }
  });
  if (!ch || quiet) return;
  if (route()[0] === 'chat') { const c = DB.chats.find(x => x.id === CH.cid), sb = $('#chat-sub'), u0 = me(); if (c && sb && u0 && c.type !== 'group' && !isSaved(c) && !typingText(c)) sb.innerHTML = seenHtml(peer(c, u0)); document.querySelectorAll('.avw').forEach(a => { const o = c && peer(c, u0); if (o) a.classList.toggle('online', !!o.on); }); return; }
  if (!busy()) softRender();
}
// 🌐 VPN: server soat mintaqasi va IP davlatini solishtiradi; mos kelmasa "VPN ni o'chiring" ekrani
const TZ = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } })();

/* ============================================================================
   🆕 v1.83: ovozli xabar, post/Lahza videosi, Lahzani kim ko'rdi, chat rasmlari halqasi
   Fayllar telefondan to'g'ridan-to'g'ri R2'ga yuklanadi (Worker CPU va bepul limit tejaladi)
   ============================================================================ */
const RING_C = 131.95;
const ringSvg = (k, cls = '') => `<svg class="rg ${cls}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" class="rg-bg"/><circle cx="24" cy="24" r="21" class="rg-fg" style="stroke-dasharray:${RING_C};stroke-dashoffset:${(RING_C * (1 - Math.max(0, Math.min(1, k)))).toFixed(1)}"/></svg>`;
const ringSet = (el, k) => { const f = el && el.querySelector('.rg-fg'); if (f) f.style.strokeDashoffset = (RING_C * (1 - Math.max(0, Math.min(1, k)))).toFixed(1); };
const mmss = s => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// 📤 JSON so'rov (yuklanish foizi bilan) va R2'ga to'g'ridan-to'g'ri PUT
function actX(body, onUp, X) {
  return new Promise(res => {
    const x = new XMLHttpRequest(); if (X) X.x = x;
    x.open('POST', '/api/act'); x.setRequestHeader('Content-Type', 'application/json'); x.setRequestHeader('X-Lz-Tz', TZ);
    if (onUp) x.upload.onprogress = e => { if (e.lengthComputable) onUp(e.loaded / e.total); };
    x.onload = () => { let d = {}; try { d = JSON.parse(x.responseText); } catch (e) {} res({ ok: x.status >= 200 && x.status < 300, status: x.status, ...d }); };
    x.onerror = () => res({ ok: false, status: 0, message: 'Internetga ulanib bo‘lmadi' }); x.onabort = () => res({ ok: false, status: -1, aborted: true });
    x.send(JSON.stringify(body));
  });
}
function putX(url, blob, type, onUp, X) {
  return new Promise((ok, no) => {
    const x = new XMLHttpRequest(); if (X) X.x = x;
    x.open('PUT', url); x.setRequestHeader('Content-Type', type);
    if (onUp) x.upload.onprogress = e => { if (e.lengthComputable) onUp(e.loaded / e.total); };
    x.onload = () => x.status >= 200 && x.status < 300 ? ok() : no(new Error('Yuklab bo‘lmadi (' + x.status + ')'));
    x.onerror = () => no(new Error('Internetga ulanib bo‘lmadi')); x.onabort = () => no(Object.assign(new Error('abort'), { abort: true }));
    x.send(blob);
  });
}
async function r2Up(kind, blob, dur, onP, X) {
  const type = String(blob.type || '').split(';')[0] || (kind === 'a' ? 'audio/webm' : 'video/mp4');
  const r = await api('act', { method: 'POST', body: { t: 'mup', kind, type, size: blob.size, dur: Math.round(dur * 10) / 10 } });
  if (!r.ok) throw new Error(r.message || 'Yuklab bo‘lmadi');
  await putX(r.put, blob, r.type || type, onP, X);
  return r.key;
}

/* 🖼 Chat rasmlari: yuborilayotgan rasm darhol ko'rinadi (xira, o'rtada ✕ va halqa), kelgan rasm — ↓ bosib yuklanadi */
const IMGUP = new Map(); // tmp id -> { X, body, c }
const IMG_T0 = (() => { try { let v = +localStorage.getItem('lz_img_t0'); if (!v) { v = Date.now(); localStorage.setItem('lz_img_t0', String(v)); } return v; } catch (e) { return 0; } })();
const IMGHAVE = (() => { try { return new Set(JSON.parse(localStorage.getItem('lz_img_have') || '[]')); } catch (e) { return new Set(); } })();
const imgHave = m => !m.img || m.t < IMG_T0 || IMGHAVE.has(m.id) || /^(data|blob):/.test(m.img);
const imgHaveAdd = id => { IMGHAVE.add(id); try { localStorage.setItem('lz_img_have', JSON.stringify([...IMGHAVE].slice(-600))); } catch (e) {} };
const IC_DL = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v12m0 0l-5-5m5 5l5-5"/><path d="M5 20h14"/></svg>';
const IC_OK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
function chatImgBody(c, m, mine) {
  if (m.tmp && m.img) { const U = IMGUP.get(m.id) || {}, fail = !!U.fail;
    return `<div class="mimg mimg-up${fail ? ' fail' : ''}"><img src="${esc(m.img)}" alt="Yuborilayotgan rasm" decoding="async"><span class="mup-c">${fail ? `<button type="button" class="mup-b" data-act="mupre" data-m="${m.id}" aria-label="Qayta yuborish">↻</button>` : `${ringSvg(U.k || 0.02, 'spin0')}<button type="button" class="mup-b" data-act="mupx" data-m="${m.id}" aria-label="Bekor qilish">✕</button>`}</span></div>`; }
  if (!mine && !imgHave(m)) return `<div class="mimg mimg-dl" data-m="${m.id}" style="--h:${(m.id.length * 37) % 360}"><span class="mdl-bg" aria-hidden="true"></span><button type="button" class="mup-c mdl-b" data-act="imgdl" data-c="${c.id}" data-m="${m.id}" aria-label="Rasmni yuklab olish">${ringSvg(0)}<span class="mup-i">${IC_DL}</span></button></div>`;
  return `<div class="mimg-w"><button class="mimg" data-act="viewimg" data-c="${c.id}" data-m="${m.id}"><img src="${esc(m.img)}" alt="Rasm" decoding="async"></button><button type="button" class="mimg-sv" data-act="imgsv" data-c="${c.id}" data-m="${m.id}" aria-label="Galereyaga saqlash">${IC_DL}</button></div>`;
}
function imgDownload(el) {
  const c = DB.chats.find(x => x.id === el.dataset.c), m = c && c.msgs.find(x => x.id === el.dataset.m); if (!m || el.dataset.busy) return; el.dataset.busy = '1';
  const box = el.closest('.mimg-dl'); box && box.classList.add('dl'); ringSet(el, .04);
  const done = () => { imgHaveAdd(m.id); const b = el.closest('.m'); if (b) { const im = new Image(); im.onload = im.onerror = () => softRender(); im.src = m.img; } else softRender(); };
  const x = new XMLHttpRequest(); x.open('GET', m.img); x.responseType = 'blob';
  x.onprogress = e => { if (e.lengthComputable) ringSet(el, .04 + .96 * e.loaded / e.total); };
  x.onload = () => { ringSet(el, 1); setTimeout(done, 180); }; x.onerror = () => done(); // CORS bo'lmasa — oddiy yuklash
  x.send();
}
async function imgSave(el) {
  const c = DB.chats.find(x => x.id === el.dataset.c), m = c && c.msgs.find(x => x.id === el.dataset.m); if (!m || el.classList.contains('ok')) return;
  el.classList.add('busy');
  try { const b = await imgBlob(m.img); await saveBlob(b, imgName(b)); el.classList.remove('busy'); el.classList.add('ok'); el.innerHTML = IC_OK; setTimeout(() => { el.classList.remove('ok'); el.innerHTML = IC_DL; }, 1100); }
  catch (e) { el.classList.remove('busy'); if (!e || e.name !== 'AbortError') toast('Rasmni saqlab bo‘lmadi', true); }
}
async function imgUpStart(c, tmp, body) {
  const U = { k: .02, c, body }; IMGUP.set(tmp.id, U);
  const prog = k => { U.k = .02 + .9 * k; ringSet(document.querySelector('#m-' + tmp.id + ' .mup-c'), U.k); };
  const r = await actX(body, prog, U);
  if (r.aborted) return;
  if (!r.ok) { U.fail = true; if (r.status !== 0) { toast(r.message || 'Rasm yuborilmadi', true); c.msgs = c.msgs.filter(x => x !== tmp); IMGUP.delete(tmp.id); } softRender(); return; }
  prog(1); IMGUP.delete(tmp.id); tmp.id2 = r.id;
  syncNow(() => !c.msgs.some(x => x === tmp));
}

/* 🎤 Ovozli xabar: mikrofon tugmasi (maydon bo'sh bo'lsa), yozish paneli, to'lqin, ijro */
const VR = { on: false };
const MIC_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
function vrType() { if (!window.MediaRecorder) return null; for (const t of ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm']) try { if (MediaRecorder.isTypeSupported(t)) return t; } catch (e) {} return ''; }
/* 🎤 Mikrofon ruxsati: birinchi marta o'zimizning oyna chiqadi, "Ruxsat berish" bosilganda brauzerning o'z so'rovi ochiladi.
   Ruxsat avval rad etilgan bo'lsa yoki ilova ichidagi brauzer (Telegram, Instagram) mikrofon bermasa, qanday yoqishni ko'rsatamiz. */
const MIC_INAPP = /; wv\)|Instagram|FBAN|FBAV|Telegram|Line\/|MicroMessenger/i.test(navigator.userAgent || '');
const MIC_IOS = /iPhone|iPad|iPod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
async function micState() { try { const q = await navigator.permissions.query({ name: 'microphone' }); return q.state; } catch (e) { return ''; } }
function micPolicyOk() { try { const fp = document.permissionsPolicy || document.featurePolicy; return !fp || !fp.allowsFeature || fp.allowsFeature('microphone'); } catch (e) { return true; } }
function micAskSheet(cid) {
  sheet(`<div style="text-align:center"><div class="mic-hero" aria-hidden="true">${MIC_SVG.replace('width="20" height="20"', 'width="34" height="34"')}</div><h2 style="margin:12px 0 6px">Mikrofonga ruxsat</h2>
    <p class="muted" style="margin:0 0 16px">Ovozli xabar yozish uchun Lahzam mikrofoningizdan foydalanadi. Faqat siz yozish tugmasini bosganingizda yoziladi.</p>
    <button type="button" class="btn acc full" data-act="micgo" data-id="${esc(cid || '')}">Ruxsat berish</button>
    <button type="button" class="link-btn" style="margin-top:10px" data-act="close-sheet-btn">Hozir emas</button></div>`);
}
const MIC_MAC = /Mac OS X|Macintosh/.test(navigator.userAgent || '') && !MIC_IOS, MIC_WIN = /Windows/.test(navigator.userAgent || ''), MIC_MOB = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') || MIC_IOS;
function micHelpSheet(cid, kind, err) {
  const site = MIC_IOS ? ['Manzil qatoridagi <b>aA</b> belgisini bosing', '<b>Sayt sozlamalari</b> → <b>Mikrofon</b> → <b>Ruxsat berish</b>', 'Sahifani yangilab, mikrofonni qayta bosing']
    : MIC_MOB ? ['Manzil qatoridagi <b>🔒</b> belgisini bosing', '<b>Ruxsatlar</b> → <b>Mikrofon</b> → <b>Ruxsat berish</b>', 'Sahifani yangilab, mikrofonni qayta bosing']
    : ['Manzil qatori boshidagi belgini (🔒 yoki ⚙) bosing', '<b>Mikrofon</b> yonida <b>Ruxsat berish</b> (Allow) ni tanlang', 'Sahifani yangilab, mikrofonni qayta bosing'];
  const sys = MIC_MAC ? ['Mac’da  → <b>System Settings</b> (Tizim sozlamalari) ni oching', '<b>Privacy &amp; Security</b> → <b>Microphone</b>', 'Brauzeringiz (Chrome yoki Safari) yonidagi tugmani yoqing va brauzerni qayta oching']
    : MIC_WIN ? ['Windows <b>Settings</b> → <b>Privacy &amp; security</b> → <b>Microphone</b>', '<b>Microphone access</b> va <b>Let desktop apps access</b> ni yoqing', 'Brauzerni qayta oching']
    : ['Telefon <b>Sozlamalar</b> → <b>Ilovalar</b> → brauzeringiz → <b>Ruxsatlar</b>', '<b>Mikrofon</b> ni yoqing', 'Brauzerni qayta oching'];
  const T = {
    inapp: ['Bu brauzer mikrofon bermaydi', 'Lahzamni Telegram yoki Instagram ichida ochgansiz. Ular mikrofonga ruxsat bermaydi. Havolani nusxalab, Chrome yoki Safari’da oching.', null],
    none: ['Mikrofon topilmadi', 'Qurilmangizda mikrofon ulanmagan ko‘rinadi. Mikrofon yoki quloqchin ulab, qayta urinib ko‘ring.', null],
    busy: ['Mikrofon band', 'Mikrofonni hozir boshqa ilova ishlatyapti (masalan, qo‘ng‘iroq). Uni yopib, qayta urinib ko‘ring.', null],
    sys: [(MIC_MOB ? 'Telefon' : 'Kompyuter') + ' mikrofonni yopib qo‘ygan', 'Brauzer so‘rov oynasini ko‘rsata olmadi: qurilma sozlamalarida brauzerga mikrofon berilmagan. Shunday yoqasiz:', sys],
    denied: ['Mikrofon bu saytda o‘chirilgan', 'Bu saytga mikrofon avval rad etilgan, shuning uchun brauzer qayta so‘ramaydi. Shunday yoqasiz:', site]
  }[kind] || ['Mikrofon ishlamadi', '', site];
  const list = T[2] ? `<ol class="mic-steps">${T[2].map(x => `<li>${x}</li>`).join('')}</ol>` : '';
  const btn = kind === 'inapp' ? `<button type="button" class="btn acc full" data-act="miclink">Havolani nusxalash</button>` : `<button type="button" class="btn acc full" data-act="micgo" data-id="${esc(cid || '')}">Qayta urinish</button>`;
  const why = err ? `<p class="muted" style="font-size:12px;margin:10px 0 0;text-align:center">Brauzer javobi: ${esc(String(err).slice(0, 120))}</p>` : '';
  sheet(`<div style="text-align:center"><div class="mic-hero off" aria-hidden="true">${MIC_SVG.replace('width="20" height="20"', 'width="34" height="34"')}</div><h2 style="margin:12px 0 6px">${T[0]}</h2><p class="muted" style="margin:0 0 12px">${T[1]}</p></div>${list}${btn}${why}`);
}
// 🎤 Bosilganda darhol brauzerning o'z so'rovi (getUserMedia). Yo'l-yo'riq faqat brauzer xato qaytarsa chiqadi.
function vrTap(cid) { return vrStart(cid); }
async function vrStart(cid) {
  if (VR.on) return; const type = vrType(); if (type === null || !navigator.mediaDevices) return toast('Bu brauzerda ovoz yozib bo‘lmaydi', true);
  let st; PICK_AT = Date.now(); try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); PICK_AT = 0; } catch (e) { PICK_AT = 0;
    const n = e && e.name, msg = (e && e.message) || '', det = (n || 'Error') + (msg ? ': ' + msg : ''); console.warn('mic', det);
    if (n === 'NotFoundError' || n === 'OverconstrainedError') return micHelpSheet(cid, 'none', det);
    if (n === 'NotReadableError' || n === 'AbortError') return micHelpSheet(cid, 'busy', det);
    if (MIC_INAPP) return micHelpSheet(cid, 'inapp', det);
    if (/system/i.test(msg)) return micHelpSheet(cid, 'sys', det); // Chrome: "Permission denied by system" — Mac/Windows sozlamasi
    const st = await micState(); // xatodan keyin: sayt bloklanganmi yoki qurilma?
    return micHelpSheet(cid, st === 'denied' ? 'denied' : 'sys', det);
  }
  closeSheet();
  const rec = new MediaRecorder(st, type ? { mimeType: type, audioBitsPerSecond: 32000 } : undefined), parts = [], lv = [];
  let ac = null, an = null, buf = null; try { ac = new (window.AudioContext || window.webkitAudioContext)(); const src = ac.createMediaStreamSource(st); an = ac.createAnalyser(); an.fftSize = 512; buf = new Uint8Array(an.fftSize); src.connect(an); } catch (e) {}
  Object.assign(VR, { on: true, cid, st, rec, parts, lv, ac, an, buf, t0: Date.now(), send: false });
  rec.ondataavailable = e => e.data && e.data.size && parts.push(e.data);
  rec.onstop = vrStopped; rec.start(250); navigator.vibrate && navigator.vibrate(15);
  const form = document.querySelector('.chat-in'); if (form) { const p = document.createElement('div'); p.id = 'vrec'; p.innerHTML = `<button type="button" class="vr-x" data-act="vrx" aria-label="Bekor qilish">✕</button><span class="vr-dot" aria-hidden="true"></span><b id="vr-t">0:00</b><span class="vr-w" id="vr-w" aria-hidden="true"></span><button type="button" class="round vr-go" data-act="vrgo" aria-label="Yuborish">${I.send.replace('<svg', '<svg width="18" height="18"')}</button>`; form.appendChild(p); }
  const tick = () => { if (!VR.on) return; const s = (Date.now() - VR.t0) / 1000, t = $('#vr-t'); if (t) t.textContent = mmss(s);
    if (VR.an) { VR.an.getByteTimeDomainData(VR.buf); let m = 0; for (let i = 0; i < VR.buf.length; i += 4) m = Math.max(m, Math.abs(VR.buf[i] - 128)); VR.lv.push(Math.min(1, m / 70)); const w = $('#vr-w'); if (w) w.innerHTML = VR.lv.slice(-40).map(v => `<i style="height:${Math.round(12 + v * 88)}%"></i>`).join(''); }
    if (s >= 180) return vrStop(true); VR.raf = setTimeout(tick, 100); };
  tick();
}
function vrStop(send) { if (!VR.on) return; VR.send = !!send; VR.dur = (Date.now() - VR.t0) / 1000; VR.on = false; clearTimeout(VR.raf); try { VR.rec.stop(); } catch (e) { vrStopped(); } try { VR.st.getTracks().forEach(t => t.stop()); } catch (e) {} try { VR.ac && VR.ac.close(); } catch (e) {} const p = $('#vrec'); if (p) p.remove(); }
function vrWave(lv) { const n = 32, out = []; if (!lv.length) return ''; for (let i = 0; i < n; i++) { const a = Math.floor(i * lv.length / n), b = Math.max(a + 1, Math.floor((i + 1) * lv.length / n)); let m = 0; for (let j = a; j < b; j++) m = Math.max(m, lv[j] || 0); out.push(Math.min(31, Math.round(m * 31)).toString(32)); } return out.join(''); }
async function vrStopped() {
  if (!VR.send) return; VR.send = false; const dur = VR.dur || 0, c = DB.chats.find(x => x.id === VR.cid), u = me();
  if (dur < 0.6) return toast('Juda qisqa. Ovoz yozish uchun mikrofonni bosing va gapiring');
  if (!c || !u) return; const blob = new Blob(VR.parts, { type: (VR.rec.mimeType || 'audio/webm').split(';')[0] }), w = vrWave(VR.lv);
  const tmp = { id: 'tmp' + uid(), tmp: true, uid: u.id, text: '', t: now(), reacts: {}, audio: { u: URL.createObjectURL(blob), d: Math.round(dur * 10) / 10, w } };
  c.msgs.push(tmp); render();
  try { const key = await r2Up('a', blob, dur); const r = await server({ t: 'msg', chat: c.id, audio: { key, d: tmp.audio.d, w } }); if (!r.ok) c.msgs = c.msgs.filter(x => x !== tmp); }
  catch (e) { c.msgs = c.msgs.filter(x => x !== tmp); toast(e.message || 'Ovozli xabar yuborilmadi', true); render(); }
}
const VP = { a: null, id: null };
function voiceBody(c, m) {
  const A = m.audio, w = (A.w || '').split('').map(ch => parseInt(ch, 32) / 31); const bars = (w.length ? w : Array(32).fill(.3)).map(v => `<i style="height:${Math.round(18 + v * 82)}%"></i>`).join('');
  const on = VP.id === m.id && VP.a && !VP.a.paused;
  return `<div class="vmsg${on ? ' on' : ''}" data-vm="${m.id}" style="--p:${VP.id === m.id && VP.a && VP.a.duration ? (VP.a.currentTime / VP.a.duration).toFixed(3) : 0}"><button type="button" class="vplay" data-act="vplay" data-c="${c.id}" data-m="${m.id}" aria-label="${on ? 'To‘xtatish' : 'Eshitish'}">${on ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>' : '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>'}</button><span class="vw" role="slider" aria-label="Ovozli xabar" aria-valuemin="0" aria-valuemax="${Math.round(A.d || 0)}" data-act="vseek" data-c="${c.id}" data-m="${m.id}">${bars}</span><span class="vd">${mmss(A.d)}</span></div>`;
}
function vPlay(el) {
  const c = DB.chats.find(x => x.id === el.dataset.c), m = c && c.msgs.find(x => x.id === el.dataset.m); if (!m || !m.audio) return;
  if (VP.id === m.id && VP.a) { if (VP.a.paused) VP.a.play().catch(() => {}); else VP.a.pause(); return; }
  if (VP.a) { VP.a.pause(); VP.a.src = ''; }
  const a = new Audio(m.audio.u); a.preload = 'auto'; VP.a = a; VP.id = m.id;
  const box = () => document.querySelector(`[data-vm="${m.id}"]`), paint = () => { const b = box(); if (!b) return; const d = a.duration && isFinite(a.duration) ? a.duration : m.audio.d || 1; b.style.setProperty('--p', Math.min(1, a.currentTime / d).toFixed(3)); const t = b.querySelector('.vd'); if (t) t.textContent = mmss(a.paused && !a.currentTime ? m.audio.d : a.currentTime); };
  const st = on => { const b = box(); if (b) { b.classList.toggle('on', on); const p = b.querySelector('.vplay'); if (p) p.innerHTML = on ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>' : '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>'; } };
  a.ontimeupdate = paint; a.onplay = () => st(true); a.onpause = () => { st(false); paint(); }; a.onended = () => { a.currentTime = 0; st(false); paint(); const b = box(); if (b) b.style.setProperty('--p', 0); };
  a.onerror = () => { st(false); toast('Ovozli xabarni ochib bo‘lmadi', true); };
  a.play().catch(() => {});
}
function vSeek(el, e) { const m = el.dataset.m; if (VP.id !== m || !VP.a) { const b = el.closest('.vmsg'); b && vPlay(b.querySelector('.vplay')); return; } const r = el.getBoundingClientRect(), k = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); if (VP.a.duration && isFinite(VP.a.duration)) VP.a.currentTime = k * VP.a.duration; }

/* 🎬 Post va Lahzaga video */
let POSTVID = null; // { file, meta }
const pvidHtml = () => POSTVID ? `<div class="pprev-row"><div class="pprev pprev-v"><video src="${POSTVID.meta.url}" muted playsinline loop autoplay></video><span class="pv-d">${mmss(POSTVID.meta.dur)}</span><button type="button" class="pv-mute${POSTVID.mute ? ' on' : ''}" data-act="postvid-mute" aria-pressed="${!!POSTVID.mute}">${POSTVID.mute ? '🔇 Ovozsiz' : '🔊 Ovozli'}</button><button type="button" data-act="postvid-x" aria-label="Videoni olib tashlash">✕</button></div></div>` : '';
async function postVidPick(f) {
  try { const meta = await rlProbe(f); if (meta.dur > 61) return toast('Video 1 daqiqagacha bo‘lsin ⏱', true); POSTVID = { file: f, meta }; POSTIMG = null; POSTIMG2 = null; const pv = $('#post-prev'); if (pv) pv.innerHTML = pvidHtml(); }
  catch (e) { toast('Bu videoni o‘qib bo‘lmadi 😕 Boshqa video tanlang', true); }
}
/* 🔇 Ovozsiz video: MP4/MOV faylidan ovoz yo'lagini (trak 'soun') qayta siqmasdan olib tashlaymiz — bir zumda.
   Bo'lmasa (WebM yoki bo'lakli MP4), video ovozsiz qayta yoziladi. */
function mp4DropAudio(ab) {
  const d = new DataView(ab), N = ab.byteLength, u8 = new Uint8Array(ab);
  const typ = o => String.fromCharCode(u8[o + 4], u8[o + 5], u8[o + 6], u8[o + 7]);
  const kids = (st, en) => { const r = []; let o = st; while (o + 8 <= en) { let sz = d.getUint32(o); const hd = 8; if (sz === 1 || sz < 8 || o + sz > en) return null; r.push({ o, sz, t: typ(o), hd }); o += sz; } return r; };
  const top = kids(0, N); if (!top) return null;
  if (top.some(b => b.t === 'moof')) return null; // bo'lakli MP4
  const mv = top.find(b => b.t === 'moov'), md = top.find(b => b.t === 'mdat'); if (!mv || !md) return null;
  const tr = kids(mv.o + 8, mv.o + mv.sz); if (!tr) return null;
  const hdlr = b => { const C = { trak: 1, mdia: 1 }; const walk = (st, en) => { const ks = kids(st, en); if (!ks) return null; for (const k of ks) { if (k.t === 'hdlr') return typ(k.o + 8 + 4); if (C[k.t]) { const r = walk(k.o + 8, k.o + k.sz); if (r) return r; } } return null; }; return walk(b.o + 8, b.o + b.sz); };
  const drop = tr.filter(b => b.t === 'trak' && hdlr(b) === 'soun'); if (!drop.length) return ab; // ovoz yo'q
  const cut = drop.reduce((a, b) => a + b.sz, 0), nm = new Uint8Array(mv.sz - cut); let w = 0;
  nm.set(u8.subarray(mv.o, mv.o + 8), 0); w = 8; for (const b of tr) if (!drop.includes(b)) { nm.set(u8.subarray(b.o, b.o + b.sz), w); w += b.sz; }
  const nd = new DataView(nm.buffer); nd.setUint32(0, nm.length);
  if (mv.o < md.o) { // moov mdat'dan oldin: video bo'laklari manzili kesilgan baytga suriladi
    const C = { trak: 1, mdia: 1, minf: 1, stbl: 1 };
    const fix = (st, en) => { let o = st; while (o + 8 <= en) { const sz = nd.getUint32(o), t = String.fromCharCode(nm[o + 4], nm[o + 5], nm[o + 6], nm[o + 7]); if (sz < 8) return;
      if (t === 'stco') { const n = nd.getUint32(o + 12); for (let i = 0; i < n; i++) { const q = o + 16 + i * 4; nd.setUint32(q, nd.getUint32(q) - cut); } }
      else if (t === 'co64') { const n = nd.getUint32(o + 12); for (let i = 0; i < n; i++) { const q = o + 16 + i * 8; const v = nd.getBigUint64(q) - BigInt(cut); nd.setBigUint64(q, v); } }
      else if (C[t]) fix(o + 8, o + sz); o += sz; } };
    fix(8, nm.length);
  }
  const out = new Uint8Array(N - cut); out.set(u8.subarray(0, mv.o), 0); out.set(nm, mv.o); out.set(u8.subarray(mv.o + mv.sz), mv.o + nm.length); return out.buffer;
}
function vidPlays(blob) { return new Promise(ok => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; const u = URL.createObjectURL(blob); const fin = r => { clearTimeout(t); URL.revokeObjectURL(u); ok(r); }; const t = setTimeout(() => fin(false), 6000); v.onloadedmetadata = v.onloadeddata = () => { if (v.videoWidth > 0 && v.duration > 0) fin(true); }; v.onerror = () => fin(false); v.src = u; try { v.load(); } catch (e) {} }); }
async function postVidPrepare(V, onP) {
  const f = V.file, meta = V.meta; let blob = f, w = meta.w, h = meta.h, muted = false;
  const okType = /^video\/(mp4|webm|quicktime)$/.test(f.type) || /\.(mp4|mov|m4v|webm)$/i.test(f.name || ''), big = f.size > 15 * 1048576 || Math.max(meta.w, meta.h) > 1930;
  if (V.mute && !big && okType && !/webm/.test(f.type)) { // tez yo'l: faqat ovoz yo'lagini olib tashlash
    try { const ab = mp4DropAudio(await f.arrayBuffer()); if (ab) { const nb = new Blob([ab], { type: 'video/mp4' }); if (await vidPlays(nb)) { blob = nb; muted = true; } } } catch (e) {}
  }
  if (big || !okType || (V.mute && !muted)) { try { const c = await rlCompress(f, meta, k => onP(k * .45, V.mute ? 'Ovozsiz qilinmoqda…' : 'Video siqilmoqda…'), { noAudio: !!V.mute }); blob = c.blob; w = c.w; h = c.h; muted = !!V.mute; } catch (e) { if (!okType || f.size > 40 * 1048576) throw new Error('Videoni siqib bo‘lmadi. 40 MB gacha video tanlang'); } }
  const type = /webm/.test(blob.type) ? 'video/webm' : 'video/mp4'; if (blob.type !== type) blob = new Blob([blob], { type });
  if (blob.size > 40 * 1048576) throw new Error('Video juda katta (40 MB gacha)');
  const poster = await rlPoster(meta.url);
  const key = await r2Up('v', blob, meta.dur, k => onP(.45 + .53 * k, 'Video yuklanmoqda…'));
  return { key, poster: poster || undefined, d: Math.round(meta.dur * 10) / 10, w, h, m: V.mute ? 1 : undefined };
}
const IC_SND = on => on ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>' : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
const IC_PLAY = '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
let PV_SND = false; // ovoz: bir marta yoqsangiz, keyingi videolarda ham yoniq
function postVideoHtml(p) {
  const V = p.video; if (!V) return ''; const ar = V.w && V.h ? `--ar:${V.w}/${V.h};` : '', tall = V.w && V.h && V.h > V.w * 1.05;
  if (V.local) return `<div class="pvid up${tall ? ' tall' : ''}" style="${ar}"><video src="${esc(V.u)}" muted playsinline loop autoplay></video><span class="pv-up">${ringSvg(V.k || .02)}<b>${Math.round((V.k || 0) * 100)}%</b></span></div>`;
  return `<div class="pvid${tall ? ' tall' : ''}${V.m ? ' nosnd' : ''}" style="${ar}${V.p ? `--pv:url('${esc(V.p)}')` : ''}" data-pv="${esc(p.id)}"><video src="${esc(V.u)}"${V.p ? ` poster="${esc(V.p)}"` : ''} preload="${V.p ? 'none' : 'metadata'}" muted playsinline webkit-playsinline loop disablepictureinpicture></video>
    <button type="button" class="pv-tap" data-act="pvtap" aria-label="Videoni ijro etish yoki to‘xtatish"><span class="pv-pl">${IC_PLAY}</span></button><span class="pv-bar" aria-hidden="true"><i></i></span>
    ${V.m ? '<span class="pv-ns">Ovozsiz</span>' : `<button type="button" class="pv-snd" data-act="pvsnd" aria-label="Ovozni yoqish yoki o‘chirish">${IC_SND(PV_SND)}</button>`}${V.d ? `<span class="pv-dur">${mmss(V.d)}</span>` : ''}
    <button type="button" class="pv-fsb" data-act="pvfs" aria-label="Butun ekranda ko‘rish"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
    <button type="button" class="pv-sv msave" data-act="msave" data-u="${esc(V.u)}" data-k="v" aria-label="Videoni galereyaga saqlash">${IC_DL}</button></div>`;
}
/* ⚡ Lentadagi videolar: ko'rinishga kelganda o'zi o'ynaydi (ovozsiz), yaqinlashganda oldindan yuklanadi, ko'rinmasa to'xtaydi */
const PV_IO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => {
  const box = en.target, v = box.querySelector('video'); if (!v) return;
  if (en.isIntersecting && en.intersectionRatio >= .55) { if (!box.dataset.up && !document.hidden) { document.querySelectorAll('.pvid.on video').forEach(o => { if (o !== v) o.pause(); }); pvSnd(v); v.play().catch(() => {}); } }
  else if (!v.paused) v.pause();
}), { threshold: [0, .55] }) : null;
const PV_PRE = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { const v = en.target.querySelector('video'); if (v && v.preload !== 'auto') { v.preload = 'auto'; try { v.load(); } catch (e) {} } PV_PRE.unobserve(en.target); } }), { rootMargin: '900px 0px' }) : null;
function pvSnd(v) { const box = v.closest('.pvid'); v.muted = !PV_SND || !!(box && box.classList.contains('nosnd')); }
function pvWire(box) {
  if (box.dataset.w) return; box.dataset.w = '1'; const v = box.querySelector('video'); if (!v) return;
  v.addEventListener('playing', () => { box.classList.add('on'); box.classList.remove('ld'); });
  v.addEventListener('pause', () => box.classList.remove('on'));
  v.addEventListener('waiting', () => box.classList.add('ld')); v.addEventListener('canplay', () => box.classList.remove('ld'));
  v.addEventListener('timeupdate', () => { if (v.duration) box.style.setProperty('--p', (v.currentTime / v.duration).toFixed(3)); });
  PV_IO && PV_IO.observe(box); PV_PRE && PV_PRE.observe(box);
}
const pvScan = () => document.querySelectorAll('.pvid[data-pv]:not([data-w])').forEach(pvWire);
new MutationObserver(() => { clearTimeout(pvScan.t); pvScan.t = setTimeout(pvScan, 60); }).observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) document.querySelectorAll('.pvid video').forEach(v => v.pause()); });
/* ⛶ Video butun ekranda (sahifa ichida: Android ilovasi WebView'da ham ishlaydi). Pastga surish yoki «orqaga» bilan yopiladi */
const VFS = { box: null };
const TOUCHY = matchMedia('(hover: none)').matches;
function vfsOpen(box) {
  const v0 = box && box.querySelector('video'); if (!v0 || $('#vfs')) return; const t = v0.currentTime || 0, nosnd = box.classList.contains('nosnd'); v0.pause(); box.dataset.up = '1'; VFS.box = box;
  const o = document.createElement('div'); o.id = 'vfs'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Video');
  o.innerHTML = `<video playsinline webkit-playsinline controls controlslist="nodownload noplaybackrate" disablepictureinpicture loop${nosnd ? ' muted' : ''}></video><button type="button" class="vfs-x" data-act="vfsx" aria-label="Yopish"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>${nosnd ? '<span class="pv-ns vfs-ns">Ovozsiz</span>' : ''}`;
  document.body.appendChild(o); document.body.style.overflow = 'hidden';
  const v = o.querySelector('video'); v.src = v0.currentSrc || v0.getAttribute('src'); if (v0.poster) v.poster = v0.poster;
  v.addEventListener('loadedmetadata', () => { try { v.currentTime = t; } catch (e) {} }, { once: true });
  v.muted = nosnd; v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
  try { history.pushState({ ...(history.state || {}), vfs: 1 }, ''); } catch (e) {}
  let y0 = null, dy = 0;
  o.addEventListener('touchstart', e => { if (e.touches.length !== 1 || e.target.closest('.vfs-x')) return; y0 = e.touches[0].clientY; dy = 0; o.style.transition = 'none'; }, { passive: true });
  o.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); if (dy > 6) { o.style.transform = `translateY(${dy}px)`; o.style.background = `rgba(0,0,0,${Math.max(.25, 1 - dy / 500)})`; } }, { passive: true });
  o.addEventListener('touchend', () => { if (y0 == null) return; y0 = null; o.style.transition = ''; if (dy > 110) vfsClose(); else { o.style.transform = ''; o.style.background = ''; } });
}
function vfsClose(fromPop) {
  const o = $('#vfs'); if (!o) return; const v = o.querySelector('video'), t = v ? v.currentTime : 0; try { v.pause(); } catch (e) {}
  o.classList.add('out'); setTimeout(() => o.remove(), 200); document.body.style.overflow = '';
  const v0 = VFS.box && VFS.box.querySelector('video'); if (v0) try { v0.currentTime = t; } catch (e) {} VFS.box = null;
  if (!fromPop && history.state && history.state.vfs) history.back();
}
addEventListener('popstate', e => { if ($('#vfs')) { e.stopImmediatePropagation(); vfsClose(true); } }, true);
function pvTap(el) { if (TOUCHY) return vfsOpen(el.closest('.pvid')); return pvToggle(el); }
function pvToggle(el) { const box = el.closest('.pvid'), v = box && box.querySelector('video'); if (!v) return; if (v.paused) { delete box.dataset.up; document.querySelectorAll('.pvid video').forEach(o => { if (o !== v) o.pause(); }); pvSnd(v); v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); } else { box.dataset.up = '1'; v.pause(); } }
function pvSndToggle(el) { PV_SND = !PV_SND; document.querySelectorAll('.pvid').forEach(b => { const v = b.querySelector('video'); if (v) pvSnd(v); const s = b.querySelector('.pv-snd'); if (s) s.innerHTML = IC_SND(PV_SND); }); const box = el.closest('.pvid'), v = box && box.querySelector('video'); if (v && v.paused) { delete box.dataset.up; v.play().catch(() => {}); } }
/* 🧹 Admin: R2'da qolgan reel fayllari — avval sanaladi, keyin tasdiq bilan bo'laklab o'chiriladi */
const mb = n => (n / 1048576).toFixed(n > 104857600 ? 0 : 1) + ' MB';
async function rlScan() {
  const box = $('#rl-scan'); if (!box) return; box.innerHTML = 'Tekshirilmoqda…';
  const r = await api('act', { method: 'POST', body: { t: 'rscan' } });
  if (!r.ok) { box.textContent = r.message || 'Tekshirib bo‘lmadi'; return; }
  if (!r.files) { box.textContent = `✅ R2 toza: reel fayli qolmagan. Bazada ${r.reels} ta reel.`; return; }
  box.innerHTML = `R2’da <b>${r.files}${r.more ? '+' : ''} ta</b> reel fayli qoldi (<b>${mb(r.bytes)}</b>): videolar (r/) va muqovalar (rp/). Post, Lahza va chat fayllariga tegmaydi.${r.reels ? ` Bazada hali ${r.reels} ta reel bor: avval ularni o‘chiring.` : `<div style="margin-top:8px"><button class="btn" style="background:#E5484D;color:#fff" data-act="rlpurge">Shu fayllarni o‘chirish</button></div>`}`;
}
async function rlPurge(el) {
  if (!confirm('R2’dagi barcha reel fayllari butunlay o‘chirilsinmi? Qaytarib bo‘lmaydi.')) return;
  const box = $('#rl-scan'); el.disabled = true; let tot = 0, freed = 0;
  for (let i = 0; i < 80; i++) {
    const r = await api('act', { method: 'POST', body: { t: 'rpurge', sure: 'HAMMASI' } });
    if (!r.ok) { toast(r.message || 'O‘chirib bo‘lmadi', true); break; }
    tot += r.deleted; freed += r.freed; if (box) box.textContent = `O‘chirilmoqda… ${tot} ta fayl, ${mb(freed)}`;
    if (!r.left || !r.deleted) break;
  }
  toast(`🧹 ${tot} ta fayl o‘chirildi (${mb(freed)})`); rlScan();
}
/* ⬇️ Post rasmi yoki videosini galereyaga saqlash: yuklash halqasi, keyin saqlash (iPhone'da 2-bosish: "Videoni saqlash") */
const MSAVE = new Map();
function xhrBlob(u, onP) { return new Promise((ok, no) => { const x = new XMLHttpRequest(); x.open('GET', u); x.responseType = 'blob'; x.onprogress = e => { if (e.lengthComputable) onP(e.loaded / e.total); }; x.onload = () => x.status >= 200 && x.status < 300 && x.response ? ok(x.response) : no(new Error('http')); x.onerror = () => no(new Error('net')); x.send(); }); }
async function mediaSave(el) {
  const u = el.dataset.u, k = el.dataset.k; if (!u || el.dataset.busy) return;
  const fin = async b => { const ext = k === 'v' ? (/webm/.test(b.type) ? '.webm' : '.mp4') : ({ 'image/png': '.png', 'image/webp': '.webp' }[b.type] || '.jpg'); await saveBlob(b, 'lahzam-' + new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '') + ext, k === 'v' ? '⬇️ Video saqlandi' : '⬇️ Rasm saqlandi'); MSAVE.delete(u); el.classList.remove('rdy'); el.classList.add('ok'); el.innerHTML = IC_OK; setTimeout(() => { el.classList.remove('ok'); el.innerHTML = IC_DL; }, 1200); };
  const have = MSAVE.get(u); if (have) { try { await fin(have); } catch (e) { if (!e || e.name !== 'AbortError') toast('Saqlab bo‘lmadi', true); } return; }
  el.dataset.busy = '1'; el.classList.add('busy'); el.innerHTML = ringSvg(.04);
  try {
    let b; try { b = await xhrBlob(u, f => ringSet(el, .04 + .94 * f)); } catch (e) { if (k === 'v') throw e; b = await imgBlob(u); }
    if (!b.type) b = new Blob([b], { type: k === 'v' ? 'video/mp4' : 'image/jpeg' });
    ringSet(el, 1); delete el.dataset.busy; el.classList.remove('busy');
    if (IOS) { MSAVE.set(u, b); el.classList.add('rdy'); el.innerHTML = IC_DL; el.setAttribute('aria-label', 'Yuklandi: galereyaga saqlash uchun bosing'); toast(k === 'v' ? '✅ Video yuklandi. Saqlash uchun yana bosing' : '✅ Rasm yuklandi. Saqlash uchun yana bosing'); return; }
    await fin(b);
  } catch (e) { delete el.dataset.busy; el.classList.remove('busy'); el.innerHTML = IC_DL; if (!e || e.name !== 'AbortError') toast(k === 'v' ? 'Videoni saqlab bo‘lmadi' : 'Rasmni saqlab bo‘lmadi', true); }
}

/* 👁 Lahzamni kimlar ko'rdi */
async function lzViews(pid) {
  const o = $('#lz-view'); if (!o) return; clearTimeout(LZ.t); LZ.held = true; o.classList.add('held'); const em = o.querySelector('.lz-bars em[style*="animation"]'); if (em) em.style.animationPlayState = 'paused'; const v = o.querySelector('.lz-body video'); if (v) v.pause();
  let pn = o.querySelector('.lz-vw'); if (!pn) { pn = document.createElement('div'); pn.className = 'lz-vw'; o.appendChild(pn); }
  pn.innerHTML = `<div class="lz-vw-h"><b>👁 Ko‘rganlar</b><button type="button" data-act="lzvwx" aria-label="Yopish">✕</button></div><div class="lz-vw-l"><p class="muted">Yuklanmoqda…</p></div>`;
  viewFlush();
  const r = await api('act', { method: 'POST', body: { t: 'lzviews', post: pid } }), L = pn.querySelector('.lz-vw-l'); if (!L) return;
  if (!r.ok) { L.innerHTML = `<p class="muted">${esc(r.message || 'Ochib bo‘lmadi')}</p>`; return; }
  const rows = (r.list || []).map(x => ({ w: user(x.u), t: x.t })).filter(x => x.w && !x.w.ghost);
  pn.querySelector('.lz-vw-h b').textContent = `👁 Ko‘rganlar · ${rows.length}`;
  L.innerHTML = rows.length ? rows.map(x => `<button type="button" class="lz-vw-i" data-act="lzgo" data-href="/@${esc(x.w.u)}">${avatar(x.w, 40)}<span><b>${esc(x.w.name)}</b><small>${x.t ? (ago(x.t) === 'hozir' ? 'hozirgina' : ago(x.t) + ' oldin') : ''}</small></span></button>`).join('') : '<p class="muted">Hali hech kim ko‘rmadi</p>';
}

function vpnScreen(on) {
  let ov = document.getElementById('vpnblock');
  if (!on) { if (ov) ov.remove(); return; }
  if (ov) return;
  ov = document.createElement('div'); ov.id = 'vpnblock'; ov.className = 'maint-like'; ov.setAttribute('role', 'alertdialog');
  ov.innerHTML = `<div class="mt-box"><div class="mt-ico" aria-hidden="true">🛡</div><h1>VPN ni o‘chiring</h1>
    <p class="mt-msg">Lahzamga VPN orqali kirib bo‘lmaydi. Xavfsizlik uchun sayt faqat haqiqiy joylashuvingizdan ishlaydi.</p>
    <p class="muted" style="margin:6px 0 18px">VPN ni o‘chirgach, “Qayta urinish” tugmasini bosing.</p>
    <button class="btn acc full" data-act="vpnretry">Qayta urinish</button></div>`;
  document.body.appendChild(ov);
}
// 🛠 Texnik rejim: admin yoqsa, egasidan boshqa hammaga "Sayt ustida ishlanmoqda" ekrani chiqadi
let MAINT = null, MAINT_AUTH = false;
const LANDING = 'https://lahzam.uz';
function setMaint(v) {
  const was = MAINT; MAINT = v || null;
  const owner = !!(SESSION && (SESSION.isOwner || SESSION.isAdmin));
  let ov = document.getElementById('maint');
  const r0 = route()[0], adminDoor = r0 === 'admin' || r0 === 'auth'; // admin eshigi: har qanday holatda ochiq
  if (MAINT && !owner && !MAINT_AUTH && !adminDoor) {
    if (!ov) { ov = document.createElement('div'); ov.id = 'maint'; ov.setAttribute('role', 'alertdialog'); document.body.appendChild(ov); }
    ov.innerHTML = `<div class="mt-box"><div class="mt-ico" aria-hidden="true">🛠</div><h1>Sayt ustida ishlanmoqda</h1><p class="mt-msg">${esc(MAINT)}</p>
      <div class="mt-dots" aria-hidden="true"><i></i><i></i><i></i></div><p class="muted" style="margin:0 0 18px">Ma’lumotlaringiz xavfsiz. Ishlar tugashi bilan sahifa o‘zi yangilanadi.</p>
      <a class="btn acc full" href="${LANDING}">Lahzam bilan tanishish</a><button class="link-btn" style="margin-top:12px" data-act="maintlogin">Admin kirishi</button></div>`;
  } else if (ov) ov.remove();
  let bar = document.getElementById('maint-bar');
  if (MAINT && owner) { if (!bar) { bar = document.createElement('a'); bar.id = 'maint-bar'; bar.href = '/musoojon'; bar.setAttribute('data-link', ''); document.body.appendChild(bar); } bar.textContent = '🛠 Texnik rejim yoqilgan: boshqalar saytni ko‘ra olmaydi'; }
  else if (bar) bar.remove();
  if (was && !MAINT && !owner) location.reload(); // sayt qayta ochildi: toza yuklanadi
}
// Foydalanuvchi yozayotganda sahifani qayta chizmaymiz, faqat chatdagi xabarlarni yangilaymiz
// 🖼 Qayta chizishda tayyor (yuklangan) rasmlar o'sha-o'sha element bo'lib qoladi: miltillamaydi, sakramaydi
// 🎂 Tug'ilgan kun: faqat kun va oy saqlanadi (yosh ko'rsatilmaydi)
const bdText = bd => { const [m, d] = String(bd || '').split('-').map(Number); return m && d ? `${d}-${OYLAR[m - 1]}` : ''; };
const bdToday = bd => { if (!bd) return false; const t = new Date(Date.now() + 5 * 36e5); return bd === String(t.getUTCMonth() + 1).padStart(2, '0') + '-' + String(t.getUTCDate()).padStart(2, '0'); };
function setHTML(el, html) {
  const keep = new Map();
  for (const i of el.querySelectorAll('img')) if (i.complete && i.naturalWidth) { const k = i.getAttribute('src'); (keep.get(k) || keep.set(k, []).get(k)).push(i); }
  el.innerHTML = html;
  if (!keep.size) return;
  for (const n of el.querySelectorAll('img')) {
    const a = keep.get(n.getAttribute('src')); if (!a || !a.length) continue;
    const o = a.shift();
    for (const at of [...o.attributes]) if (!n.hasAttribute(at.name)) o.removeAttribute(at.name);
    for (const at of [...n.attributes]) if (at.name !== 'src' && o.getAttribute(at.name) !== at.value) o.setAttribute(at.name, at.value);
    o.classList.add('ld'); n.replaceWith(o); // yuklangan rasm qayta chizilganda ham ko'rinib turadi
  }
}
// 💬 Chat yangilanishi: butun ro'yxat qayta chizilmaydi — faqat o'zgargan/yangi xabarlar almashtiriladi yoki oxiriga qo'shiladi.
// Shunda brauzer o'qilayotgan joyni yo'qotmaydi (ekran o'zidan siljimaydi), rasmlar qayta yuklanmaydi
function morphMsgs(box, html) {
  const t = document.createElement('div'); t.innerHTML = html;
  const nw = [...t.childNodes], old = [...box.childNodes];
  // Taqqoslashda vaqtinchalik narsalarni hisobga olmaymiz: yuklangan rasm belgisi (.ld), ochiq reaksiya paneli, oxirgi kadr.
  // Aks holda har sync'da rasmli xabar qayta yaratilib, rasm miltillab, sahifa sakrar va reaksiya paneli yo'qolardi.
  const clean = el => { if (el.nodeType !== 1) return el; const c = el.cloneNode(true); c.querySelectorAll('.rx-bar').forEach(x => x.remove()); c.classList.remove('m-new-out', 'm-new-in'); c.querySelectorAll('img').forEach(im => { im.classList.remove('ld'); if (!im.getAttribute('class')) im.removeAttribute('class'); im.removeAttribute('loading'); }); return c; };
  for (let i = 0; i < nw.length; i++) {
    const o = old[i], n = nw[i];
    if (o && (o.isEqualNode(n) || (o.nodeType === 1 && o._src === n.outerHTML) || clean(o).isEqualNode(clean(n)))) { if (o.nodeType === 1) o._src = n.outerHTML; continue; }
    if (n.nodeType === 1) n._src = n.outerHTML;
    if (o) box.replaceChild(n, o); else box.appendChild(n);
  }
  for (let j = nw.length; j < old.length; j++) old[j].remove();
}
let RX_HINT = 0;
// 🖼 Rasm ochilmasa (internet, o'chirilgan fayl): o'rniga Lahzam logotipi
const IMG_OK = new Set(); // bir marta yuklangan rasmlar: qayta chizilganda logotip qayta ko'rinmaydi (rasm brauzer keshidan olinadi, internet sarflanmaydi)
document.addEventListener('load', e => { const im = e.target; if (im && im.tagName === 'IMG' && !im.dataset.fb) { im.classList.add('ld'); IMG_OK.add(im.src); } }, true);
// 💬 chatda rasm yuklanganda: pastda turgan bo'lsangiz, pastda qolasiz (sahifa sakramaydi)
// MSG_BOT — foydalanuvchi chat pastida turibdimi. Faqat O'ZI aylantirganda yangilanadi: qayta chizish paytidagi tasodifiy
// scroll hodisalari uni "pastda" deb aldab, chatni o'z-o'zidan pastga sakratib yubormasin
let MSG_BOT = true, USR_SC = 0;
['touchstart', 'touchmove', 'wheel', 'keydown', 'pointerdown'].forEach(ev => addEventListener(ev, () => { USR_SC = Date.now(); }, { passive: true, capture: true }));
addEventListener('scroll', () => { if (route()[0] === 'chat' && Date.now() - USR_SC < 3000) MSG_BOT = innerHeight + scrollY >= document.body.scrollHeight - 120; }, { passive: true });
document.addEventListener('load', e => { const im = e.target; if (!(im && im.tagName === 'IMG' && im.closest && MSG_BOT)) return; const m = im.closest('#msgs > .m'); if (!m) return; let k = 0, n = m; while ((n = n.nextElementSibling) && k < 3) if (n.classList.contains('m')) k++; if (k < 3) requestAnimationFrame(() => scrollTo(0, document.body.scrollHeight)); }, true); // faqat oxirgi xabarlardagi rasm yuklansa pastga // yuklangach logotip foni olinadi
new MutationObserver(ms => { if (!IMG_OK.size) return; for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType !== 1) continue; for (const im of (n.tagName === 'IMG' ? [n] : n.getElementsByTagName('img'))) if (IMG_OK.has(im.src)) { im.classList.add('ld'); im.loading = 'eager'; } } }).observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('error', e => { const im = e.target; if (!im || im.tagName !== 'IMG' || im.dataset.fb) return; im.dataset.fb = '1'; im.classList.add('img-fb'); im.removeAttribute('srcset'); im.src = '/icon.svg'; }, true);
// 💬 Chat yozish maydoni: ko'p yozilsa yuqoriga qarab o'sadi (6 qatorgacha), keyin ichida aylanadi.
// Kompyuterda Enter — yuborish, Shift+Enter — yangi qator; telefonda Enter — yangi qator, yuborish tugmasi bilan
const growMsg = el => { if (!el || el.id !== 'msg-in') return; const atBot = innerHeight + scrollY >= document.body.scrollHeight - 40; el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 150) + 'px'; el.style.overflowY = el.scrollHeight > 150 ? 'auto' : 'hidden'; const f = el.form; if (f) document.documentElement.style.setProperty('--cin-h', f.offsetHeight + 'px'); if (atBot) scrollTo(0, document.body.scrollHeight); };
document.addEventListener('input', e => growMsg(e.target), true);
['focusout', 'keyup', 'mouseup', 'touchend'].forEach(t => document.addEventListener(t, e => { const el = e.target; if (el && el.id === 'msg-in') EMO_POS = [el.selectionStart, el.selectionEnd]; }, true)); // emoji kursor joyiga qo'yiladi
document.addEventListener('keydown', e => { const el = e.target; if (!el || el.id !== 'msg-in' || e.key !== 'Enter' || e.shiftKey || e.isComposing) return; if (matchMedia('(pointer:coarse)').matches) return; e.preventDefault(); if ((el.value.trim() || CH.pimg) && el.form) el.form.requestSubmit(); });
const RXP = new Map(); // 😍 yangi qo'yilgan reaksiya: server tasdiqlaguncha (15 s) eski sync javobi uni o'chirib yubormasin
const GONE = new Map(); // 🗑 o'chirilgan xabarlar: eski (yo'lda qolgan) sync javobi ularni qaytarib qo'ymasin
// ⬇️ eski xabarlarni o'qiyotganda: pastda yangi xabarlar soni bilan tugma
function toBot() { const b = $('#tobot'); if (!b) return; const gap = document.body.scrollHeight - innerHeight - scrollY; if (gap < 160) CH.un = 0; const show = gap > 700 || (CH.un > 0 && gap >= 160); b.classList.toggle('on', show); b.tabIndex = show ? 0 : -1; const n = b.querySelector('b'); n.hidden = !CH.un; n.textContent = CH.un > 99 ? '99+' : CH.un || ''; b.setAttribute('aria-label', CH.un ? CH.un + ' ta yangi xabar, pastga tushish' : 'Pastga tushish'); }
{ let q = 0; addEventListener('scroll', () => { if (!q && CH.cid && route()[0] === 'chat') q = requestAnimationFrame(() => { q = 0; toBot(); }); }, { passive: true }); }
let QUIET_UNTIL = 0; // 👆 tugma joyida o'zgargan bo'lsa (obuna, like) — keyingi sync sahifani qayta chizmaydi
function softRender() {
  if (dragBusy()) { RENDER_PEND = true; return; }
  if (Date.now() < QUIET_UNTIL && route()[0] !== 'chat') return;
  const name = route()[0];
  if (name === 'chat') {
    const box = $('#msgs'), c = DB.chats.find(x => x.id === CH.cid);
    if (box && c) { const near = innerHeight + scrollY >= document.body.scrollHeight - 160, html = msgList(c), changed = html !== box._last, lastId = c.msgs.length ? c.msgs[c.msgs.length - 1].id : '', was = box._lastId, newMsg = was !== undefined && lastId !== was; box._lastId = lastId; if (changed) { box._last = html; morphMsgs(box, html); } const sb = $('#chat-sub'), u0 = me(); if (sb && u0) sb.innerHTML = typingText(c) ? `<span class="typing">${typingText(c).replace(/[….]+$/, '')}<i></i><i></i><i></i></span>` : c.type === 'group' ? `${c.members.length} a‘zo` : isSaved(c) ? 'Faqat siz ko‘rasiz' : seenText(peer(c, u0)); if (near && newMsg) scrollTo(0, document.body.scrollHeight); else if (newMsg) { const k = c.msgs.findIndex(m => m.id === was); CH.un = (CH.un || 0) + c.msgs.slice(k < 0 ? -1 : k + 1).filter(m => m.uid !== u0.id && !m.sys).length; } toBot(); markRead(c); if (!XOQ.t || XOQ.idle > 0) xoPoll(); return; }
  }
  // Admin panel fonda o'zi qayta chizilmaydi (sakramasin); ↻ tugmasi bilan yangilanadi
  if (name === 'admin' || name === 'reels') return; // 🎬 reels: videolar to'xtab qolmasin
  if (busy()) { SYNC.pending = true; return; }
  const y = ancGet(); render(true); if (name !== 'chat') ancSet(y);
}
// 📸🎤 Kamera, galereya yoki mikrofon so'rovi ochilganda telefon sahifani "yashirin" deydi: shu payt yangilanish sahifani qayta yuklamasin (aks holda rasm yo'qoladi)
let PICK_AT = 0;
{ const ic = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { if (this.type === 'file') PICK_AT = Date.now(); return ic.apply(this, arguments); }; }
document.addEventListener('click', e => { const t = e.target; if (!t || !t.closest) return; const l = t.closest('label[for]'), f = t.closest('input[type=file]') || (l && document.getElementById(l.htmlFor)); if (f && f.type === 'file') PICK_AT = Date.now(); }, true);
document.addEventListener('change', e => { if (e.target && e.target.type === 'file') PICK_AT = Date.now() - 100000; }, true);
const noReload = () => Date.now() - PICK_AT < 120000 || busy(); // kamera/galereya ochiq: yangilanish kutadi (chizish to'xtamaydi)
const busy = () => { const a = document.activeElement; return !!(a && (/TEXTAREA|SELECT/.test(a.tagName) || a.tagName === 'INPUT' && /^(text|search|email|url|tel|number|password|)$/.test(a.type || '')) && (a.value || a.id === 'reply-text' || a.id === 'q-in' || matchMedia('(pointer:coarse)').matches)) || /* 💬 javob maydoni bosilgan bo'lsa (bo'sh bo'lsa ham) sahifa qayta chizilmaydi — klaviatura yopilmasin */ !!$('#modal-root').innerHTML || !!document.querySelector('.rx-bar, #cmp-layer, #mctx, #lb, #vrec, #cam, #vfs'); };
document.addEventListener('focusout', () => setTimeout(() => { if (SYNC.pending && !busy()) { SYNC.pending = false; softRender(); } }, 300));
// Amal serverga yuboriladi; xato bo'lsa aytiladi va haqiqiy holat qayta olinadi
const SENT_IDS = new Set(); // 💬 serverga yetib borgan o'z xabarlarim (vaqtinchalik nusxa shu bo'yicha olib tashlanadi)
async function server(body, okMsg) {
  const r = await api('act', { method: 'POST', body });
  if (r.ok && r.id && (body.t === 'msg' || body.t === 'fwd')) SENT_IDS.add(String(r.id));
  if (r.status === 503 && r.error === 'maint') setMaint(r.maint);
  if (!r.ok) { toast(r.message || (r.status === 0 ? 'Internetga ulanib bo‘lmadi' : 'Bajarilmadi, qayta urinib ko‘ring'), true); if (r.status === 401 && r.error === 'auth') { adoptSession(null); go('/kirish'); return r; } }
  else if (okMsg) toast(okMsg);
  viewFlush(); syncNow(r.ok && (body.t === 'msg' || body.t === 'fwd') ? () => { const c = DB.chats.find(x => x.id === body.chat); return !c || !c.msgs.some(m => m.tmp && Date.now() - m.t < 60e3); } : undefined); // 💬 yuborilgan xabar kelmasa — keshsiz to'liq sync. ⚡ faqat o'zgargan bo'limlar (avval har amaldan keyin HAMMA narsa qayta yuklanardi — chat sakrardi, sekinlashardi)
  return r;
}
const VIEWQ = new Set(); let viewT;
// 🐘 Ko'rishlar darhol emas, to'plab yuboriladi: 10 daqiqada bir marta yoki boshqa amal bilan birga (baza baribir uyg'oq bo'lganda).
// Avval lentani ochgan har bir odam 1,5 soniyada bazani uyg'otardi.
function viewFlush(keep) { clearTimeout(viewT); viewT = 0; if (!VIEWQ.size) return; const ids = [...VIEWQ].slice(0, 100); ids.forEach(i => VIEWQ.delete(i)); api('act', { method: 'POST', body: { t: 'views', posts: ids } }); viewSave(); }
// yopilganda yuborilmay qolganlar telefonda saqlanadi va keyingi safar yuboriladi (bazani uyg'otmaslik uchun)
function viewSave() { try { VIEWQ.size ? localStorage.setItem('lz_viewq', JSON.stringify([...VIEWQ].slice(0, 300))) : localStorage.removeItem('lz_viewq'); } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (document.hidden) viewSave(); });
try { (JSON.parse(localStorage.getItem('lz_viewq')) || []).forEach(i => VIEWQ.add(i)); } catch (e) {}
function seen(p) { if (p.seen || !me()) return; p.seen = true; p.views = (p.views || 0) + 1; VIEWQ.add(p.id); if (VIEWQ.size >= 80) return viewFlush(); if (!viewT) viewT = setTimeout(viewFlush, 600e3); }
function markRead(c) {
  const u = me(); if (!u || !c || !c.members.includes(u.id)) return;
  // ✓ Telefon soati serverdan oldinda/orqada bo'lsa ham to'g'ri ishlashi uchun vaqt emas, oxirgi (haqiqiy) xabar ID'si solishtiriladi.
  // (Avval: telefon soati oldinda bo'lsa "o'qildi" serverga yuborilmay qolardi va o'qilgan xabarlar yana "1" bo'lib chiqardi)
  const real = c.msgs.filter(m => !m.tmp && !String(m.id).startsWith('tmp')), lastM = real[real.length - 1], last = lastM ? lastM.t : 0;
  c.read[u.id] = Math.max(now(), last);
  const key = lastM ? String(lastM.id) : '';
  if (key && SYNC.readSent[c.id] !== key) { SYNC.readSent[c.id] = key; api('act', { method: 'POST', body: { t: 'read', chat: c.id } }); }
}
const realUsers = () => DB.users.filter(u => !u.system).sort((a, b) => a.id - b.id);
const isFounder = u => !u.system && realUsers().findIndex(x => x.id === u.id) < 50;
const followers = id => DB.follows.filter(f => f[1] === id).map(f => f[0]);
const following = id => DB.follows.filter(f => f[0] === id).map(f => f[1]);
const isFollowing = (a, b) => DB.follows.some(f => f[0] === a && f[1] === b);
const alive = p => !p.hidden && !(p.lahza && now() - p.t > DAY) && !(user(p.uid) || {}).blocked;
// ⭐ Foydali: server hisoblaydi (bir odamning ⭐ si bir marta)
const foydaliCount = (id, since = 0) => { const s2 = (DB.stars || {})[id]; return s2 ? (since ? s2.week : s2.all) : 0; };
function notify() { /* bildirishnomalarni endi server yaratadi */ }
function mentions(text) { return [...new Set((text.match(/@([a-z0-9._]{3,20})/gi) || []).map(s => s.slice(1).toLowerCase()))]; }

/* ---------------- helpers ---------------- */
const OYLAR = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const uzDate = (t, year) => { const d = new Date(t); return `${d.getDate()}-${OYLAR[d.getMonth()]}${year || d.getFullYear() !== new Date().getFullYear() ? ', ' + d.getFullYear() : ''}`; };

function ago(t) {
  const s = Math.max(1, Math.round((now() - t) / 1000));
  if (s < 60) return 'hozir'; const m = Math.round(s / 60); if (m < 60) return m + ' daq';
  const h = Math.round(m / 60); if (h < 24) return h + ' soat'; const d = Math.round(h / 24); if (d < 7) return d + ' kun';
  return uzDate(t);
}
const fmt = n => n >= 1000 ? (n / 1000).toFixed(1).replace('.', ',').replace(',0', '') + 'k' : String(n);
// 🔤 Lotin ↔ Kirill: foydalanuvchi matnlari tanlangan yozuvda ko'rsatiladi (havola, @username va #teglar o'zgarmaydi)
const L2C = [["sh", "ш"], ["ch", "ч"], ["o‘", "ў"], ["o'", "ў"], ["oʻ", "ў"], ["o`", "ў"], ["g‘", "ғ"], ["g'", "ғ"], ["gʻ", "ғ"], ["g`", "ғ"], ["yo", "ё"], ["yu", "ю"], ["ya", "я"], ["ye", "е"], ["ts", "ц"],
  ["a", "а"], ["b", "б"], ["d", "д"], ["e", "е"], ["f", "ф"], ["g", "г"], ["h", "ҳ"], ["i", "и"], ["j", "ж"], ["k", "к"], ["l", "л"], ["m", "м"], ["n", "н"], ["o", "о"], ["p", "п"], ["q", "қ"], ["r", "р"], ["s", "с"], ["t", "т"], ["u", "у"], ["v", "в"], ["x", "х"], ["y", "й"], ["z", "з"], ["’", "ъ"], ["ʼ", "ъ"], ["'", "ъ"]];
const C2L = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '’', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o‘', қ: 'q', ғ: 'g‘', ҳ: 'h' };
const caseLike = (src, out) => { const up0 = src[0] !== src[0].toLowerCase(), all = src.length > 1 && src[1] !== src[1].toLowerCase(); return up0 && all ? out.toUpperCase() : up0 ? out[0].toUpperCase() + out.slice(1) : out; };
function wordToCyr(w) {
  let out = '', i = 0;
  while (i < w.length) {
    let hit = null;
    for (const [l, c] of L2C) { if (w.substr(i, l.length).toLowerCase() === l) { hit = [l, c]; break; } }
    if (!hit) { out += w[i]; i++; continue; }
    let c = hit[1]; if (hit[0] === 'e' && i === 0) c = 'э';
    out += caseLike(w.substr(i, hit[0].length), c); i += hit[0].length;
  }
  return out;
}
function wordToLat(w) {
  let out = '';
  for (let i = 0; i < w.length; i++) {
    const ch = w[i], lo = ch.toLowerCase(); let l = C2L[lo];
    if (l === undefined) { out += ch; continue; }
    if (lo === 'е' && (i === 0 || /[аеёиоуўэюяaeiou]/i.test(w[i - 1]))) l = 'ye';
    out += ch !== lo ? (l.length > 1 && w[i + 1] && w[i + 1] === w[i + 1].toUpperCase() ? l.toUpperCase() : l[0].toUpperCase() + l.slice(1)) : l;
  }
  return out;
}
function translit(text) {
  const sc = DB.script; if (!sc || !text) return text;
  return String(text).split(/(\s+)/).map(tok => {
    if (/^(@|#|https?:|www\.)/i.test(tok) || /\.[a-z]{2,}/i.test(tok) || /^\[(s|post):/.test(tok)) return tok;
    if (/^[(«"'“]?(google|gmail|telegram|instagram|tiktok|youtube|iphone|android|safari|chrome|cloudflare)/i.test(tok) || /^[(«"'“]?(ios|pwa|vpn|wi-?fi|ok|id|ielts|sat)\b/i.test(tok)) return tok; // brend va atamalar lotinda qoladi
    const cyr = /[\u0400-\u04FF]/.test(tok);
    return sc === 'cyr' && !cyr && /[a-z]/i.test(tok) ? wordToCyr(tok) : sc === 'lat' && cyr ? wordToLat(tok) : tok;
  }).join('');
}
// ✍️ Chat yozish qatori ikonkalari (Telegram'dek ingichka chiziqli)
const CIN_SV = d => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const CIN_I = {
  clip: CIN_SV('<path d="M15.5 7.5l-6.8 6.8a2.2 2.2 0 0 0 3.1 3.1l7-7a4 4 0 0 0-5.6-5.6l-7 7a5.8 5.8 0 0 0 8.2 8.2L20 14.5"/>'),
  emo: CIN_SV('<circle cx="12" cy="12" r="8.6"/><path d="M8.6 14.2c.9 1.3 2 1.9 3.4 1.9s2.5-.6 3.4-1.9"/><path d="M9.3 9.8h.01M14.7 9.8h.01" stroke-width="2.6"/>'),
  stk: CIN_SV('<path d="M20.5 12.5V8a4.5 4.5 0 0 0-4.5-4.5H8A4.5 4.5 0 0 0 3.5 8v8A4.5 4.5 0 0 0 8 20.5h4.5z"/><path d="M12.5 20.5v-3.5a4.5 4.5 0 0 1 4.5-4.5h3.5"/><path d="M8.5 13.5c.8.8 1.8 1.2 3 1.2M9 9.5h.01M14 9.5h.01" stroke-width="2"/>'),
};
// 🔤 Butun ilova bo'yicha yozuv: "Кирилл" tanlansa tugmalar, menyular, sarlavhalar — hammasi kirillda (faqat postlar emas).
// Matn tugunlari va placeholder'lar o'giriladi; yozish maydonlari, @username, havolalar va logotip tegilmaydi. O'girish takroriy emas (idempotent).
const SCR_SKIP = 'script,style,textarea,input,select,code,pre,svg,.brand,.side-brand,.no-tr,[contenteditable]';
function scrNode(root) {
  if (!DB.script || !root) return;
  if (root.nodeType === 3) { const p = root.parentElement; if (p && !p.closest(SCR_SKIP)) { const v = root.nodeValue, t = translit(v); if (t !== v) root.nodeValue = t; } return; }
  if (root.nodeType !== 1 || root.closest(SCR_SKIP)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => (/[A-Za-z\u0400-\u04FF]/.test(n.nodeValue) && !n.parentElement.closest(SCR_SKIP) ? 1 : 2) });
  const list = []; for (let n = w.nextNode(); n; n = w.nextNode()) list.push(n);
  for (const n of list) { const v = n.nodeValue, t = translit(v); if (t !== v) n.nodeValue = t; }
  root.querySelectorAll('[placeholder],[aria-label],[title]').forEach(el => { if (el.closest('.brand,.side-brand,.no-tr')) return; for (const k of ['placeholder', 'aria-label', 'title']) { const v = el.getAttribute(k); if (v) { const t = translit(v); if (t !== v) el.setAttribute(k, t); } } });
}
let SCR_Q = [], SCR_RAF = 0, SCR_ON = 0;
const SCR_MO = typeof MutationObserver === 'function' ? new MutationObserver(ms => {
  if (!DB.script) return;
  for (const m of ms) { if (m.type === 'characterData') SCR_Q.push(m.target); else m.addedNodes.forEach(n => SCR_Q.push(n)); }
  if (!SCR_RAF) SCR_RAF = requestAnimationFrame(() => { SCR_RAF = 0; const q = SCR_Q; SCR_Q = []; q.forEach(n => n.isConnected && scrNode(n)); });
}) : null;
function scrApply() { if (!SCR_MO) return; SCR_MO.disconnect(); if (DB.script) { scrNode(document.body); SCR_MO.observe(document.body, { childList: true, subtree: true, characterData: true }); } }
// Matnni bo'laklarga ajratib, har birini alohida xavfsiz chiqaramiz: havola ichiga @mention tushib qolmaydi
// 🔗 lk: true → ⭐ Yulduz muallif: https:// va t.me/... kabi oddiy domenlar ham bosiladigan havola; false → havola oddiy matn; undefined → faqat https://
const BARE_URL = /^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:uz|com|ru|net|org|me|io|app|dev|link|tv|co|info|gg|xyz|site|online)(?:\/[^\s<>"']*)?/i;
function linkify(text, lk) {
  const t = translit(String(text ?? '')), re = /(https?:\/\/[^\s<>"']+|(?<![\w@./-])(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:uz|com|ru|net|org|me|io|app|dev|link|tv|co|info|gg|xyz|site|online)(?![\w-])(?:\/[^\s<>"']*)?)|(^|[^\w/])@([a-z0-9._]{3,20})|(^|\s)#([\p{L}0-9_]{2,30})/giu;
  let out = '', last = 0, m;
  while ((m = re.exec(t))) {
    if (m[1]) {
      let u = m[1], tail = ''; const tm = /[.,!?;:)\]»"']+$/.exec(u); if (tm) { tail = tm[0]; u = u.slice(0, -tail.length); }
      const bare = !/^https?:/i.test(u);
      if (lk === false || (bare && !lk) || !u) continue;
      out += esc(t.slice(last, m.index)) + `<a href="${esc(bare ? 'https://' + u : u)}" target="_blank" rel="noopener nofollow ugc">${esc(u)}</a>` + esc(tail);
      last = re.lastIndex; continue;
    }
    out += esc(t.slice(last, m.index));
    if (m[3]) out += m[3].toLowerCase() === 'everyone' ? `${esc(m[2])}<span class="evr">📣 @everyone</span>` : `${esc(m[2])}<a href="/@${m[3]}" data-link>@${m[3]}</a>`;
    else out += `${esc(m[4])}<a href="/t/${encodeURIComponent(m[5])}" data-link>#${esc(m[5])}</a>`;
    last = re.lastIndex;
  }
  return out + esc(t.slice(last));
}
const canLink = a => !!(a && (a.star || a.owner));
const AV_COLS = ['#FFD9C7','#FFE3A3','#BDEBD6','#C9E4FF','#D9D0FF','#FFC9DA','#CDEBF2','#E8E2D8'];
const avCol = u => u.color || AV_COLS[Math.abs([...String(u.u || u.name || u.id || '')].reduce((h, c) => h * 31 + c.charCodeAt(0) | 0, 7)) % AV_COLS.length];
function avatar(u, size = 44) {
  if (!u) return '';
  if (u.owner && !u._in) { const w = size >= 80 ? 5 : size >= 44 ? 3 : 2.5; return `<span class="oav" style="--ow:${w}px">${avatar({ ...u, _in: 1 }, size - w * 2)}</span>`; }
  if (u.photo) return `<span class="av" style="width:${size}px;height:${size}px;background:${avCol(u)}" aria-hidden="true"><img src="${esc(u.photo)}" alt="" style="width:100%;height:100%;object-fit:cover"></span>`;
  if (u.system) { const g = gameOf(u); return `<span class="av" style="width:${size}px;height:${size}px;background:${g && g.k !== 'flappy' ? '#1d1d22' : '#BFEAF7'}">${g && g.k !== 'flappy' ? g.ico(size * .8) : Flappy.birdSVG(size * .86)}</span>`; }
  return `<span class="av" style="width:${size}px;height:${size}px;background:${avCol(u)};font-size:${Math.round(size * .38)}px" aria-hidden="true">${esc((u.name || u.u || "?")[0] || "?").toUpperCase()}</span>`;
}
const OWNER_PILL = '<span class="founder owner-pill">Owner</span>';
// 🏆 Foydali darajalari: guruhlarda olingan ⭐ soniga qarab
const LEVELS = [[200, '🎓', 'Ustoz'], [50, '📚', 'Bilimdon'], [10, '🤝', 'Yordamchi']];
const levelOf = u => u && !u.system ? LEVELS.find(([n]) => foydaliCount(u.id) >= n) : null;
const levelPill = u => { const l = levelOf(u); return l ? ` <span class="lvl" title="${l[2]}: ${l[0]}+ ⭐">${l[1]} ${l[2]}</span>` : ''; };
// 🏅 maxsus nishon (masalan "67" — 67-a'zo) — OG o'rnida chiqadi
const badgeHtml = u => u.badge === 'VIP' ? '<span class="founder vip-pill" title="Lahzam VIP a’zosi">VIP</span>' : u.badge ? `<span class="founder" title="Lahzamning ${esc(u.badge)}-a’zosi">${esc(u.badge)}</span>` : isFounder(u) ? '<span class="founder" title="Lahzamning birinchi 50 a’zosidan biri">OG</span>' : '';
const INV_GOAL = 3;
const elchiPill = u => u && u.inv >= INV_GOAL ? ' <span class="founder elchi-pill" title="Lahzamga ' + u.inv + ' do‘st taklif qilgan">🎖 Elchi</span>' : '';
const founderPill = u => !u ? '' : (u.owner ? ' ' + OWNER_PILL : (u.badge || isFounder(u)) ? ' ' + badgeHtml(u) : '') + elchiPill(u) + levelPill(u);
let toastT;
function toast(msg, warn) { const el = $('#toast'); el.textContent = msg; el.className = 'toast show' + (warn ? ' warn' : ''); clearTimeout(toastT); toastT = setTimeout(() => el.className = 'toast', warn ? 3200 : 2000); }
async function hash(s) { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('lahzam:' + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { return 'x' + s.length + s; } }
// Lahzam uslubidagi navigatsiya ikonkalari: yumaloq, qalin chiziq va brendning to'q sariq "lahza nuqtasi"
const DOTC = '#FF5A1F';
function NI(name, on = false, size = 22) {
  const f = `fill="currentColor" fill-opacity="${on ? 0.22 : 0}"`, st = 'stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
  const P = {
    home: `<path d="M5 6.5A3.5 3.5 0 0 1 8.5 3h1A3.5 3.5 0 0 1 13 6.5V12h4.5A3.5 3.5 0 0 1 21 15.5v1a3.5 3.5 0 0 1-3.5 3.5H9.5L5 23z" ${f} ${st}/><circle cx="17.4" cy="6.6" r="2.6" fill="${DOTC}"/>`,
    groups: `<path d="M3 7.5A3.5 3.5 0 0 1 6.5 4h5A3.5 3.5 0 0 1 15 7.5" ${st} fill="none"/><path d="M3 7.5v2.5a3 3 0 0 0 3 3" ${st} fill="none"/><path d="M12.5 9h5a3.5 3.5 0 0 1 3.5 3.5v2a3.5 3.5 0 0 1-3.5 3.5H17v3l-4-3h-.5A3.5 3.5 0 0 1 9 14.5v-2A3.5 3.5 0 0 1 12.5 9z" ${f} ${st}/><circle cx="15" cy="13.5" r="1.7" fill="${DOTC}"/>`,
    dms: `<path d="M6 4h12a3.5 3.5 0 0 1 3.5 3.5v7A3.5 3.5 0 0 1 18 18h-6l-5 4v-4H6a3.5 3.5 0 0 1-3.5-3.5v-7A3.5 3.5 0 0 1 6 4z" ${f} ${st}/><path d="M12 14.2l-2.6-2.5a1.7 1.7 0 0 1 2.6-2.1 1.7 1.7 0 0 1 2.6 2.1z" fill="${DOTC}"/>`,
    search: `<circle cx="10.5" cy="10.5" r="6.8" ${f} ${st}/><path d="M15.6 15.6L21 21" ${st}/><circle cx="10.5" cy="10.5" r="2.3" fill="${DOTC}"/>`,
    bell: `<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.8 2H4.2z" ${f} ${st}/><path d="M10 21.2h4" ${st}/><circle cx="18" cy="5.2" r="2.7" fill="${DOTC}"/>`,
    trophy: `<path d="M7 3.5h10v5.5a5 5 0 0 1-10 0z" ${f} ${st}/><path d="M7 5.5H4v1.2A3.3 3.3 0 0 0 7.3 10M17 5.5h3v1.2a3.3 3.3 0 0 1-3.3 3.3M12 14v4M8 21h8" ${st} fill="none"/><path d="M12 5.6l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z" fill="${DOTC}"/>`,
    updates: `<path d="M11 3c.7 5 2.7 7.4 7.5 8-4.8.6-6.8 3-7.5 8-.7-5-2.7-7.4-7.5-8 4.8-.6 6.8-3 7.5-8z" ${f} ${st}/><circle cx="19.5" cy="19" r="2" fill="${DOTC}"/><circle cx="19" cy="4.5" r="1.3" fill="${DOTC}"/>`,
    gear: `<circle cx="12" cy="12" r="7.6" fill="none" stroke="currentColor" stroke-width="3.4" stroke-dasharray="3.1 2.87" transform="rotate(8 12 12)"/><circle cx="12" cy="12" r="5.6" ${f} ${st}/><circle cx="12" cy="12" r="2.2" fill="${DOTC}"/>`,
    games: `<path d="M7 8h10a5 5 0 0 1 4.9 6l-.6 3a2.6 2.6 0 0 1-4.6 1.1L15 16H9l-1.7 2.1a2.6 2.6 0 0 1-4.6-1.1l-.6-3A5 5 0 0 1 7 8z" ${f} ${st}/><path d="M7.5 11v3M6 12.5h3" ${st}/><circle cx="16.5" cy="12.5" r="1.7" fill="${DOTC}"/>`,
    gift: `<rect x="3.5" y="9" width="17" height="11.5" rx="2.5" ${f} ${st}/><path d="M2.8 9h18.4M12 9v11.5M12 9c-1.5-3.5-5.5-5-6.5-2.8C4.8 8 8.5 9 12 9zM12 9c1.5-3.5 5.5-5 6.5-2.8C19.2 8 15.5 9 12 9z" ${st}/><circle cx="12" cy="14.6" r="1.6" fill="${DOTC}"/>`,
    anon: `<path d="M4 6.5C4 5 5.2 4 6.7 4.3c3.6.8 7 .8 10.6 0C18.8 4 20 5 20 6.5V11a8 8 0 0 1-16 0z" ${f} ${st}/><path d="M8 10.2c.7-.6 1.6-.6 2.3 0M13.7 10.2c.7-.6 1.6-.6 2.3 0" ${st}/><path d="M9.5 15a3.4 3.4 0 0 0 5 0" ${st}/><circle cx="18.5" cy="18.5" r="2" fill="${DOTC}"/>`,
    reels: `<rect x="3" y="3" width="18" height="18" rx="5" ${f} ${st}/><path d="M3.5 8.5h17M8 3.5l3 5M14 3.5l3 5" ${st}/><path d="M10.2 12.2v5.2l4.4-2.6z" fill="${DOTC}"/>`,
    plus: `<path d="M12 2.8l2.3 6.9 6.9 2.3-6.9 2.3L12 21.2l-2.3-6.9L2.8 12l6.9-2.3z" ${f} ${st}/>`,
    saved: `<path d="M6.5 3.5h11a1.5 1.5 0 0 1 1.5 1.5v16l-7-4.5L5 21V5a1.5 1.5 0 0 1 1.5-1.5z" ${f} ${st}/><circle cx="12" cy="9.5" r="2.2" fill="${DOTC}"/>`
  };
  return `<svg class="ni${on ? ' on' : ''}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true">${P[name]}</svg>`;
}
const THEME_ICO = () => DB.theme === 'dark'
  ? '<svg class="ni" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="4.6" fill="#FFC531"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
  : '<svg class="ni" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="17.5" cy="5.5" r="1.8" fill="#FF5A1F"/></svg>';
const I = {
  back: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>',
  search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  trophy: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>',
  spark: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/><path d="M19 3v4M17 5h4"/></svg>',
  bell: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>',
  heart: f => `<svg viewBox="0 0 24 24" fill="${f ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/></svg>`,
  reply: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.7-4.9A8 8 0 1 1 21 12z"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="M16 6l-4-4-4 4M12 2v13"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  dots: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  globe: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>',
  group: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c.8-3.4 3.2-5.2 6-5.2s5.2 1.8 6 5.2"/><path d="M16 5.3a3 3 0 0 1 0 5.6M18 14.9c1.6.7 2.6 2.4 3 5.1"/></svg>',
  plus: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  gear: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  logo: (fill = '#fff', dot = '#121212', s = 26) => `<svg viewBox="0 0 100 100" width="${s}" height="${s}" aria-hidden="true"><path d="M14 12a8 8 0 0 1 8-8h14a8 8 0 0 1 8 8v46h34a8 8 0 0 1 8 8v14a8 8 0 0 1-8 8H30L14 98z" fill="${fill}"/><circle cx="72" cy="30" r="13" fill="${dot}"/></svg>`
};

/* ---------------- anti-spam ---------------- */
function guard(kind, text) {
  const u = me(); if (!u) { go('/kirish'); return false; }
  if (u.blocked) { toast('Xatolik yuz berdi', true); return false; }
  const L = DB.limits[u.id] = DB.limits[u.id] || { sends: [], warnedAt: 0, pauseUntil: 0, coolUntil: 0 };
  const t = now();
  if (t < L.coolUntil) { const m = Math.ceil((L.coolUntil - t) / MIN); toast(`Hordiq davom etmoqda 🍵 Yana ${m} daqiqa`, true); return false; }
  if (t < L.pauseUntil) { toast(`Shoshmang 🙂 Yana ${Math.ceil((L.pauseUntil - t) / 1000)} soniya dam oling`, true); return false; }
  const clean = text.trim();
  if (!clean) { toast('Avval biror narsa yozing'); return false; }
  if (clean.length > LIMIT[kind]) { toast(`Juda uzun: ko‘pi bilan ${LIMIT[kind]} belgi`, true); return false; }
  if (kind !== 'msg') {
    if (/@(flappy|tetris|2048)(?!\w)/i.test(clean)) { toast('O‘yinlar faqat chat va guruhlarda ishlaydi 🎮', true); return false; }
    const links = (clean.match(/https?:\/\/|(?<![\w@./-])(?:www\.)?[a-z0-9-]+\.(?:uz|com|ru|net|org|me|io|app|dev|link|tv|co|info|gg|xyz|site|online)(?![\w-])/gi) || []).length;
    const fresh = t - u.joined < 7 * DAY && !isOwnerSession();
    if (links > 1) { toast('Bitta postda ko‘pi bilan 1 ta havola', true); return false; }
    if (links && fresh) { toast('Yangi akkauntlar 7 kun havola qo‘ya olmaydi', true); return false; }
    if (mentions(clean).length > 5) { toast('Ko‘pi bilan 5 ta @belgilash', true); return false; }
  }
  if (kind === 'post') {
    const norm = s => s.toLowerCase().replace(/\s+/g, ' ').trim();
    if (DB.posts.some(p => p.uid === u.id && t - p.t < DAY && norm(p.text) === norm(clean))) { toast('Bu matnni 24 soat ichida allaqachon joylagansiz', true); return false; }
    const lastHour = L.sends.filter(s => s.k === 'post' && t - s.t < HOUR).length;
    if (lastHour >= 10) { toast('Soatiga ko‘pi bilan 10 ta post', true); return false; }
    if (t - u.joined < 7 * DAY && !isOwnerSession() && DB.posts.filter(p => p.uid === u.id).length >= 7) { toast('Yangi akkauntlar birinchi haftada ko‘pi bilan 7 ta post joylay oladi. Yozish uchun eski postlaringizni o‘chiring', true); return false; }
  }
  if (kind === 'reply' && L.sends.filter(s => s.k === 'reply' && t - s.t < HOUR).length >= 30) { toast('Soatiga ko‘pi bilan 30 ta javob', true); return false; }
  const junk = clean.length <= 2 || /^[\s.\-_,!?…*]+$/.test(clean) || /^(.)\1+$/.test(clean.replace(/\s/g, ''));
  L.sends.push({ t, k: kind, junk });
  L.sends = L.sends.filter(s => t - s.t < DAY);
  const burst = L.sends.filter(s => t - s.t < 10e3).length > 5 || L.sends.filter(s => t - s.t < 20e3 && s.junk).length >= 3;
  if (burst) {
    if (t - L.warnedAt < 5 * MIN) {
      L.coolUntil = t + 15 * MIN; L.warnedAt = 0;
      DB.spam.push({ uid: u.id, t, reason: 'Ogohlantirishdan keyin yana tez yozdi: 15 daqiqa hordiq' });
      save(); toast('15 daqiqalik hordiq 🍵 Choy ichib keling, keyin davom etamiz', true); return false;
    }
    L.warnedAt = t; L.pauseUntil = t + 30e3;
    DB.spam.push({ uid: u.id, t, reason: 'Juda tez yozdi: ogohlantirildi' });
    save(); toast('Shoshmang 🙂 Biroz dam olib, keyin yozing', true); return false;
  }
  return true;
}

/* ---------------- harakat (motion) ----------------
   Hamma tezlik va egri chiziqlar styles.css dagi :root ichida (--mo-*, --ez-*). JS ham o'sha yerdan o'qiydi. */
const RMQ = matchMedia('(prefers-reduced-motion: reduce)');
const MO = (() => { const c = {}; return k => c[k] || (c[k] = (v => v.endsWith('ms') ? parseFloat(v) : v.endsWith('s') && !v.includes('(') ? parseFloat(v) * 1000 : v)(getComputedStyle(document.documentElement).getPropertyValue('--' + k).trim())) || 0; })();
window.__mo = MO;
// harakat kamaytirilgan bo'lsa siljish o'rniga hech narsa (yoki o = true bo'lsa qisqa xiralashish)
const mov = (el, kf, d, ez = 'ez-in', o) => !el || !el.animate ? null : RMQ.matches ? (o ? el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 }) : null) : el.animate(kf, { duration: MO(d), easing: MO(ez) || 'ease' });
// 🔢 hisoblagich: faqat o'zgargan raqam 5px siljiydi
function roll(el, to, up) {
  const a = el.textContent, b = String(to); if (a === b) return; const same = a.length === b.length;
  el.innerHTML = [...b].map((c, i) => same && a[i] === c ? `<i>${esc(c)}</i>` : `<i class="rn">${esc(c)}</i>`).join('');
  el.querySelectorAll('.rn').forEach(n => mov(n, [{ transform: `translateY(${up ? 5 : -5}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 'mo-state'));
}
// ❤️ layk: ekranda darhol, serverga navbat bilan faqat oxirgi tanlov. Eski javob yangi tanlovni bekor qilmaydi
const LKQ = new Map();
const lkApply = (p, on) => { const u = me(); if (!u) return; const i = p.likes.indexOf(u.id); if (on && i < 0) p.likes.push(u.id); if (!on && i >= 0) p.likes.splice(i, 1); };
const lkOverlay = L => { const n = Date.now(); LKQ.forEach((q, id) => { if (!q.busy && n - q.at > 8000) return LKQ.delete(id); const p = L.find(x => x.id === id); if (p) lkApply(p, q.want); }); return L; };
function lkPaint(p, on) { document.querySelectorAll(`[data-act=like][data-id="${p.id}"]`).forEach(b => { const had = b.classList.contains('on'), c = b.querySelector('.cnt'); if (had !== on) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); const t = document.createElement('span'); t.innerHTML = I.heart(on); b.querySelector('svg').replaceWith(t.firstElementChild); if (on) mov(b.querySelector('svg'), [{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], 'mo-heart', 'ez-move'); } if (c) roll(c, fmt(p.likes.length), on); }); }
async function likeSet(p, on) {
  let q = LKQ.get(p.id); if (!q) LKQ.set(p.id, q = { ok: !on, busy: false }); q.want = on; q.at = Date.now(); lkApply(p, on); lkPaint(p, on); save();
  if (q.busy) return; q.busy = true;
  while (q.want !== q.ok) { const w = q.want, r = await api('act', { method: 'POST', body: { t: 'like', post: p.id, on: w } });
    if (r.ok) { q.ok = w; continue; }
    if (q.want !== w) continue; // foydalanuvchi bu orada fikrini o'zgartirgan
    q.want = q.ok; const x = DB.posts.find(y => y.id === p.id); if (x) { lkApply(x, q.ok); lkPaint(x, q.ok); } toast(r.message || (r.status === 0 ? 'Internetga ulanib bo‘lmadi' : 'Layk saqlanmadi'), true); if (r.status === 503 && r.error === 'maint') setMaint(r.maint); break; }
  q.busy = false; q.at = Date.now(); viewFlush(); syncNow();
}
// 📍 o'qilayotgan post: ustiga nimadir qo'shilsa yoki orqaga qaytilsa ham o'sha joyida qoladi
const PHT = new Map(); // post balandligi: qayta chizilganda ekrandan tashqaridagi postlar ham aniq o'z joyini egallaydi (content-visibility)
const ancGet = () => { let r = null, pad = 0; const L = document.querySelectorAll('article[data-post]'); if (L[0]) { const c = getComputedStyle(L[0]); pad = ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth'].reduce((n, k) => n + parseFloat(c[k]) || 0, 0); } for (const a of L) { const b = a.getBoundingClientRect(); PHT.set(a.dataset.post, Math.round((b.height - pad) * 100) / 100); if (!r && b.bottom > 90) r = { id: a.dataset.post, top: b.top, y: scrollY }; } return r || { y: scrollY }; };
const ancSet = a => { if (!a) return scrollTo(0, 0); const e = a.id && a.y > 60 && document.querySelector(`article[data-post="${a.id}"]`); scrollTo(0, e ? scrollY + e.getBoundingClientRect().top - a.top : a.y); };
// 🆕 pastroqda o'qiyotganda kelgan yangi postlar lentani surmaydi: tepada tugma chiqadi, bosilgandagina ko'rinadi
const FEED = { hold: new Set(), y: 0 };
addEventListener('scroll', () => { if (PREVP === '/') FEED.y = scrollY; }, { passive: true });
function feedHold(L) { if ((route()[0] === 'home' ? scrollY : FEED.y) < 500 || !me()) return; const have = new Set(DB.posts.map(p => p.id)), top = Math.max(0, ...DB.posts.filter(p => !p.sched).map(p => p.t)); L.forEach(p => { if (!have.has(p.id) && p.uid !== me().id && !p.lahza && p.t >= top) FEED.hold.add(p.id); }); }
const feedNew = () => DB.posts.filter(p => FEED.hold.has(p.id) && alive(p)).length;
// 📐 rasm o'lchamlari: joy yuklanishdan oldin ajratiladi (havoladagi #1080x1350 yoki shu telefonda avval ko'rilgani)
const IDIM = (() => { try { return new Map(JSON.parse(localStorage.getItem('lz_idim')) || []); } catch (e) { return new Map(); } })(); let idimT = 0;
const imgAr = u => { const m = /#(\d+)x(\d+)$/.exec(u || ''), d = m ? [+m[1], +m[2]] : IDIM.get(u); return d ? ` style="aspect-ratio:${d[0]}/${d[1]}"` : ''; };
document.addEventListener('load', e => { const im = e.target; if (!(im && im.tagName === 'IMG' && !im.dataset.fb && im.closest('.pimg'))) return; const k = im.getAttribute('src'); if (!/^(https?:|\/)/.test(k) || /#\d+x\d+$/.test(k) || IDIM.has(k)) return; IDIM.set(k, [im.naturalWidth, im.naturalHeight]); if (IDIM.size > 300) IDIM.delete(IDIM.keys().next().value); clearTimeout(idimT); idimT = setTimeout(() => { try { localStorage.setItem('lz_idim', JSON.stringify([...IDIM])); } catch (er) {} }, 1500); }, true);
/* 🖼 Rasm o'z joyidan kattalashadi va o'sha joyiga qaytadi. Manba ekranda bo'lmasa — qisqa fade */
const LBX = { src: null, sel: null };
function lbRect(img, box) { // manba (cover) va katta rasm (contain) orasidagi transform + kesish
  const t = box.getBoundingClientRect(), f = img.getBoundingClientRect(); if (!f.width || !t.width) return null;
  const k = Math.max(t.width / f.width, t.height / f.height), ix = Math.max(0, (f.width - t.width / k) / 2), iy = Math.max(0, (f.height - t.height / k) / 2);
  return { transform: `translate(${t.left + t.width / 2 - f.left - f.width / 2}px,${t.top + t.height / 2 - f.top - f.height / 2}px) scale(${k})`, clipPath: `inset(${iy}px ${ix}px round ${(box.matches('.av-open') ? t.width / 2 : 18) / k}px)` };
}
function lbOpen(btn, src) {
  lbClose(true); const th = btn && btn.querySelector('img'), d = document.createElement('div'); d.id = 'lb'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Rasm');
  LBX.sel = btn ? `[data-act="${btn.dataset.act}"]` + ['id', 'n', 'c', 'm'].filter(() => btn.dataset.act !== 'avview').map(k => btn.dataset[k] ? `[data-${k}="${btn.dataset[k]}"]` : k === 'n' ? ':not([data-n])' : '').join('') : null;
  d.innerHTML = `<div class="lb-bg" data-act="lbclose"></div><img class="lb-i ld" src="${esc(src)}" alt="Rasm" draggable="false"><div class="lb-top"><button type="button" class="lb-x" data-act="lbclose" aria-label="Yopish">${GI('x', 22)}</button><button type="button" class="lb-x" data-act="lbmenu" aria-label="Amallar" aria-haspopup="menu" aria-expanded="false">${GI('dots', 22)}</button></div><div class="lb-m" role="menu" hidden>${[['saveimg', 'dl', 'Galereyaga saqlash'], ['copyimg', 'copy', 'Nusxa olish'], ['shareimg', 'share', 'Ulashish']].map(([a, i, t]) => `<button type="button" role="menuitem" data-act="${a}" data-src="${esc(src)}">${GI(i, 21)}<span>${t}</span></button>`).join('')}</div>`;
  document.body.appendChild(d); const im = d.querySelector('.lb-i'), dim = /#(\d+)x(\d+)$/.exec(src), w = th && th.naturalWidth || (dim && +dim[1]) || 1, h = th && th.naturalHeight || (dim && +dim[2]) || 1;
  if (w > 1) { const k = Math.min(innerWidth / w, (innerHeight - 140) / h, 2.5); im.style.width = w * k + 'px'; im.style.height = h * k + 'px'; }
  mov(d.querySelector('.lb-bg'), [{ opacity: 0 }, { opacity: 1 }], 'mo-media', 'ez-in', true);
  const z = th && !RMQ.matches && lbRect(im, btn); if (z) { btn.style.visibility = 'hidden'; mov(im, [z, { transform: 'none', clipPath: 'inset(0px 0px round 0px)' }], 'mo-media', 'ez-in'); } else mov(im, [{ opacity: 0 }, { opacity: 1 }], 'mo-state', 'ez-in', true);
  d.querySelector('.lb-x').focus({ preventScroll: true });
}
function lbMenu(on) { const m = $('#lb .lb-m'), b = $('#lb [data-act=lbmenu]'); if (!m || m.hidden === !on) return false; m.hidden = !on; b.setAttribute('aria-expanded', on); if (on) { mov(m, [{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], 'mo-state', 'ez-in', true); m.querySelector('button').focus({ preventScroll: true }); } else b.focus({ preventScroll: true }); return true; }
function lbClose(now) {
  const d = document.getElementById('lb'); if (!d) return; d.removeAttribute('id'); d.className = 'lb-out'; d.inert = true;
  const im = d.querySelector('.lb-i'), b = LBX.sel && document.querySelector(LBX.sel); document.querySelectorAll('[data-act=viewpimg],[data-act=viewimg],[data-act=avview]').forEach(x => { x.style.visibility = ''; });
  const r = b && b.getBoundingClientRect(), vis = r && r.bottom > 60 && r.top < innerHeight - 60 && r.right > 0 && r.left < innerWidth, cur = im.style.transform, z = !now && vis && !RMQ.matches && (im.style.transform = '', lbRect(im, b));
  if (b) b.focus({ preventScroll: true }); if (now) return d.remove();
  const bg = d.querySelector('.lb-bg'), o = getComputedStyle(bg).opacity, D = MO('mo-media') - 20;
  bg.animate([{ opacity: o }, { opacity: 0 }], { duration: D, fill: 'forwards' }); d.querySelectorAll('.lb-top,.lb-m').forEach(x => { x.style.opacity = 0; });
  if (z) { b.style.visibility = 'hidden'; im.animate([{ transform: cur || 'none', clipPath: 'inset(0px 0px round 0px)' }, z], { duration: D, easing: MO('ez-move'), fill: 'forwards' }); } else im.animate([{ opacity: 1, transform: cur || 'none' }, { opacity: 0, transform: cur || 'none' }], { duration: MO('mo-state'), fill: 'forwards' });
  setTimeout(() => { if (z && b) b.style.visibility = ''; d.remove(); }, z ? D : MO('mo-state'));
}
/* ✋ Tutqichdan tortish: oyna, izohlar paneli va katta rasm barmoqni kechikishsiz kuzatadi. Ichki ro'yxat scrolliga tegmaydi */
(() => {
  let D = null, raf = 0;
  const put = () => { raf = 0; if (!D) return; const y = D.lb ? D.y : Math.max(D.y, D.y * .12); D.el.style.transform = `translateY(${y}px)`; if (D.bg) D.bg.style.opacity = Math.max(.15, 1 - Math.abs(D.y) / innerHeight * 1.4); };
  const start = (e, t) => {
    if (D || (e.touches && e.touches.length > 1)) return; const lb = t.closest('#lb .lb-i'), el = lb || t.closest('#modal-root .sheet:not(.consent), #rl-cp'); if (!el) return;
    const p = e.touches ? e.touches[0] : e; if (!lb && (p.clientY - el.getBoundingClientRect().top > 54 || t.closest('button,a,input,textarea,select'))) return;
    D = { el, lb: !!lb, y0: p.clientY, y: 0, t: performance.now(), ly: p.clientY, v: 0, bg: lb ? document.querySelector('#lb .lb-bg') : el.id === 'rl-cp' ? document.getElementById('rl-dim') : null }; el.getAnimations().forEach(a => a.finish()); el.style.transition = 'none';
    document.addEventListener('touchmove', move, { passive: false });
  };
  const move = e => { if (!D) return; if (e.touches && e.touches.length > 1) return end(); const p = e.touches ? e.touches[0] : e, n = performance.now(); if (e.cancelable) e.preventDefault(); D.v = (p.clientY - D.ly) / Math.max(1, n - D.t); D.ly = p.clientY; D.t = n; D.y = p.clientY - D.y0; if (!raf) raf = requestAnimationFrame(put); };
  const end = () => {
    document.removeEventListener('touchmove', move); if (!D) return; if (raf) { cancelAnimationFrame(raf); put(); } const d = D; D = null; if (performance.now() - d.t > 90) d.v = 0;
    const far = (d.lb ? Math.abs(d.y) : d.y) > Math.min(130, d.el.offsetHeight * .3) || (d.lb ? Math.abs(d.v) : d.v) > .55 && Math.abs(d.y) > 24;
    if (far) { navigator.vibrate && navigator.vibrate(6); if (d.lb) return lbClose(); if (d.el.id === 'rl-cp') { void d.el.offsetWidth; d.el.style.transition = ''; return rlCmtClose(); } d.el.style.setProperty('--dy', d.y + 'px'); return closeSheet(); }
    d.el.style.transition = RMQ.matches ? 'none' : `transform ${MO('mo-page')}ms ${MO('ez-in')}`; d.el.style.transform = ''; if (d.bg) d.bg.style.opacity = ''; setTimeout(() => { d.el.style.transition = ''; }, MO('mo-page') + 20);
    if (Math.abs(d.y) > 6) DRAG_AT = Date.now();
  };
  document.addEventListener('touchstart', e => start(e, e.target), { passive: true }); ['touchend', 'touchcancel'].forEach(t => document.addEventListener(t, end));
  document.addEventListener('mousedown', e => { if (!e.button) { if (e.target.closest('#lb')) e.preventDefault(); start(e, e.target); } }); document.addEventListener('mousemove', e => { if (D) move(e); }); document.addEventListener('mouseup', end);
})();
let DRAG_AT = 0;
/* ---------------- router ---------------- */
const app = $('#app');
// 🧭 Sahifalar Telegram'dagidek suriladi: oldinga — o'ngdan kiradi, orqaga — o'ngga chiqib ketadi (View Transitions; bo'lmasa oddiy yumshoq chiqish).
// Har sahifaning aylantirilgan joyi (scroll) eslab qolinadi: orqaga qaytsangiz o'sha joyda turasiz.
let HI = (history.state && history.state.i) || 0, PREVP = location.pathname, VTX = null; const SCRL = {};
try { history.scrollRestoration = 'manual'; } catch (e) {}
const isReelPath = p => /^\/(reels|r)(\/|$)/.test(p);
function vtRun(fn, back, to) {
  const from = PREVP, html = document.documentElement, n0 = route()[0];
  if (!document.startViewTransition || DESK.matches || document.hidden || isReelPath(from) || isReelPath(to) || from === to || !me() || RMQ.matches) return fn();
  if (VTX) try { VTX.skipTransition(); } catch (e) {}
  const was = PG.last || n0;
  html.dataset.vt = 'on';
  document.querySelectorAll('.dock > .nav-ind,.dock > .dock-gl').forEach(x => { x.style.visibility = 'hidden'; }); // 💧 eski suratda linza qolmasin — faqat yangisi suriladi (ikkita bo'lib ko'rinmaydi)
  const t = VTX = document.startViewTransition(() => { try { fn(); } catch (e) { console.error(e); } const nm = PG.last; html.dataset.vt = NAV_ORDER.includes(was) && NAV_ORDER.includes(nm) && was !== nm ? 'tab' : back ? 'back' : 'fwd'; });
  const end = () => { if (VTX === t) { VTX = null; delete html.dataset.vt; } };
  t.ready.catch(() => {}); t.finished.then(end, end);
}
const TABY = {}; // pastki menyudagi har bir bo'lim o'z joyini eslab qoladi
function go(path, replace, tab) {
  if (tab && path === location.pathname) { if (path === '/' && FEED.hold.size) { FEED.hold.clear(); render(); } scrollTo({ top: 0, behavior: RMQ.matches ? 'auto' : 'smooth' }); return; }
  TABY[PREVP] = ancGet();
  try { if (!replace && buildReload && quietUpdate(path)) return; } catch (e) {} // ✨ v1.86.4: yangi versiya bo'lsa — boshqa sahifaga o'tayotganda o'zi yangilanadi (oyna chiqmaydi)
  if (replace) history.replaceState({ i: HI }, '', path); else { SCRL[HI] = TABY[PREVP]; HI++; delete SCRL[HI]; history.pushState({ i: HI }, '', path); }
  render(); if (route()[0] === 'chat') chatBottom(); else ancSet(tab ? TABY[path] : null);
}
window.addEventListener('popstate', e => {
  const st = e.state || {}, ni = st.i == null ? (st.rlcp ? HI : 0) : st.i, back = ni <= HI; SCRL[HI] = TABY[PREVP] = ancGet();
  const fn = () => { HI = ni; const ch = location.pathname !== PREVP; render(); if (!ch) return; if (route()[0] === 'chat') return chatBottom(); const y = SCRL[ni]; ancSet(y); if (y) requestAnimationFrame(() => ancSet(y)); };
  if (e.hasUAVisualTransition || location.pathname === PREVP) return fn();
  vtRun(fn, back, location.pathname);
});
function route() {
  const p = decodeURI(location.pathname).replace(/\/+$/, '') || '/';
  let m;
  if (p === '/') return ['home'];
  if (p === '/kirish') return ['auth'];
  if (p === '/chat') return ['chats', 'all'];
  if (p === '/guruhlar') return ['chats', 'grp'];
  if (p === '/shaxsiy') return ['chats', 'dm'];
  if (p === '/qidiruv') return ['search'];
  if (p === '/bildirishnomalar') return ['notifs'];
  if (p === '/sozlamalar') return ['settings'];
  if ((m = /^\/sozlamalar\/([a-z]+)$/.exec(p))) return ['settings', m[1]];
  if (p === '/musoojon') return ['admin'];
  if (p === '/yangiliklar') return ['updates'];
  if (p === '/reyting') return ['leaders'];
  if (p === '/oyinlar') return ['games'];
  if (p === '/yulduz' || p === '/plus') return ['star'];
  if (p === '/sovgalar') return ['shop'];
  if (p === '/arxiv') return ['arch'];
  if (p === '/anonim') return ['anon'];
  if (p === '/savol') return ['savol'];
  if (p === '/reels' || /^\/reels\/@/i.test(p) || /^\/r\/\d+$/.test(p)) { history.replaceState(history.state, '', '/'); return ['home']; } // 🎬 Reels olib tashlandi: endi postga video qo'yiladi
  if (p === '/statistika') return ['stats'];
  if (p === '/shartlar' || p === '/maxfiylik' || p === '/qoidalar') return ['doc', p.slice(1)];
  if ((m = p.match(/^\/@([a-z0-9._]+)$/i))) return ['profile', m[1]];
  if ((m = p.match(/^\/p\/([\w-]+)$/))) return ['post', m[1]];
  if ((m = p.match(/^\/l\/(\d+)$/))) { LV_OPEN = +m[1]; return ['arch']; } // ❤️ lahza bildirishnomasidan: arxivda o'sha lahza ochiladi
  if ((m = p.match(/^\/c\/([\w-]+)$/))) return ['chat', m[1]];
  if ((m = p.match(/^\/g\/([\w-]+)$/))) return ['group', m[1]];
  if ((m = p.match(/^\/t\/(.+)$/))) { let tg = m[1]; try { tg = decodeURIComponent(tg); } catch (e) {} return ['tag', tg]; }
  return ['404'];
}
const PUBLIC = ['auth', 'profile', 'post', 'tag', 'admin', 'updates', 'doc', 'star', 'shop', '404'];
const PG = { last: null, tm: 0, ind: {} }, NAV_ORDER = ['home', 'chats', 'anon', 'updates'];
// 👆 Pastki menyuni bosib turib surish: tanlangan "linza" barmoq ortidan suzadi, qo'yib yuborilganda eng yaqin bo'limga o'tadi
(() => {
  let D = null, SUP = false;
  const items = box => [...box.querySelectorAll(':scope > a, :scope > button')];
  document.addEventListener('pointerdown', e => {
    const box = e.target.closest && e.target.closest('.dock'); if (!box || (e.pointerType === 'mouse' && e.button !== 0)) return;
    D = { box, x0: e.clientX, id: e.pointerId, drag: false, near: null };
  }, true);
  document.addEventListener('pointermove', e => {
    if (!D || e.pointerId !== D.id) return;
    const dx = e.clientX - D.x0;
    if (!D.drag) { if (Math.abs(dx) < 10) return; D.drag = true; D.box.classList.add('dragging'); try { D.box.setPointerCapture(e.pointerId); } catch (er) {}
      D.box.querySelectorAll(':scope > .nav-ind').forEach(x => { try { x.getAnimations().forEach(a => a.cancel()); } catch (er) {} x.style.visibility = ''; }); // 💧 v1.86.5: surish paytida eski animatsiya linzani ushlab qolmasin
      if (!D.box.querySelector('.nav-ind')) { const ind = document.createElement('span'); ind.className = 'nav-ind'; ind.setAttribute('aria-hidden', 'true'); D.box.prepend(ind); D.box.classList.add('has-ind'); } }
    const r = D.box.getBoundingClientRect(), x = e.clientX - r.left, its = items(D.box);
    let best = its[0], bd = 1e9; its.forEach(it => { const c = it.offsetLeft + it.offsetWidth / 2, d = Math.abs(c - x); if (d < bd) { bd = d; best = it; } });
    if (best !== D.near) { D.near && D.near.classList.remove('hov'); best.classList.add('hov'); D.near = best; navigator.vibrate && navigator.vibrate(4); }
    const ind = D.box.querySelector('.nav-ind'), w = best.offsetWidth, h = best.offsetHeight;
    const left = Math.max(4, Math.min(r.width - w - 4, x - w / 2));
    ind.classList.remove('go'); ind.style.width = w + 'px'; ind.style.height = h + 'px'; ind.style.transform = `translate(${left}px,${best.offsetTop}px)`;
    PG.ind.dock = { x: left, y: best.offsetTop, w, h }; dockGLKick(300);
  }, true);
  const end = e => {
    if (!D || e.pointerId !== D.id) return; const d = D; D = null; if (!d.drag) return;
    d.box.classList.remove('dragging'); dockGLKick(900); d.near && d.near.classList.remove('hov'); SUP = true; DK_LP = 0;
    setTimeout(() => { SUP = false; const t = d.near; if (!t) return; if (t.classList.contains('on')) { slideNav(); return; } t.click(); }, 0);
  };
  document.addEventListener('pointerup', end, true); document.addEventListener('pointercancel', end, true);
  document.addEventListener('click', e => { if (SUP && e.target.closest && e.target.closest('.dock')) { e.preventDefault(); e.stopPropagation(); SUP = false; } }, true);
  // 📱 Androidda havolani bosib turish menyusi/sudrash surishni uzib qo'ymasin (profil belgisidagi akkaunt menyusi bundan mustasno)
  document.addEventListener('contextmenu', e => { const dk = e.target.closest && e.target.closest('.dock'); if (!dk) return; if (D && D.drag) { e.preventDefault(); e.stopImmediatePropagation(); } else if (!e.target.closest('.dk-me')) e.preventDefault(); }, true);
  document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('.dock')) e.preventDefault(); }, true);
})();
// 💧 Liquid glass linza (WebGL): pastki menyudagi tanlangan joy haqiqiy shisha linza bo'lib chiziladi —
// ostidagi belgi va yozuvni kattalashtiradi, qirrada sindiradi (refraction), ranglar ajraladi, harakatda cho'ziladi.
// Faqat Liquid darajada. Bitta WebGL konteksti butun sessiyaga; faqat harakat paytida chiziladi (batareya tejaladi).
const DG = { cv: null, gl: null, ok: true, key: '', until: 0, raf: 0, lx: null, vx: 0 };
const DG_FS = `precision highp float;
uniform sampler2D T; uniform vec2 R, V; uniform float DPR, ZM, AL; uniform vec4 B; uniform vec3 AC, BS;
float sdRB(vec2 p, vec2 c, vec2 b, float r){ vec2 q = abs(p - c) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float L(vec2 u, vec2 c, vec2 h){ return sdRB(u, c, h, h.y); }
float ic(vec2 p, vec2 S){ return texture2D(T, clamp(p, vec2(0.), S - 1.) / S).a; }
void main(){
  vec2 u = vec2(gl_FragCoord.x, R.y - gl_FragCoord.y) / DPR, S = R / DPR;
  float sx = clamp(abs(V.x) / 1400., 0., .28), sy = clamp(abs(V.y) / 1800., 0., .3);
  vec2 c = B.xy + B.zw * .5, h = vec2(B.z * .5 * (1. + sx - sy * .12) + 3., B.w * .5 * (1. - sx * .45 + sy) + 2.);
  float d = L(u, c, h);
  if (d > 1.5) { gl_FragColor = vec4(0.); return; }
  vec2 e = vec2(1., 0.);
  vec2 n = normalize(vec2(L(u + e.xy, c, h) - L(u - e.xy, c, h), L(u + e.yx, c, h) - L(u - e.yx, c, h)) + 1e-5);
  float x = clamp(-d / 14., 0., 1.), bend = pow(1. - x, 2.2) * 20.;
  vec2 p = c + (u - c) * ZM + n * bend;
  vec3 ia = vec3(ic(p + n * bend * .16, S), ic(p, S), ic(p - n * bend * .16, S));
  vec3 base = BS;
  base += vec3(1.) * (1. - smoothstep(0., .55, (u.y - (c.y - h.y)) / (2. * h.y))) * .06;
  vec3 col = mix(base, AC, ia);
  float a1 = max(dot(n, normalize(vec2(-.6, -.8))), 0.), b1 = max(dot(n, normalize(vec2(.6, .8))), 0.);
  float edge = smoothstep(-2., 0., d), inner = smoothstep(-6., -1.2, d) * (1. - edge);
  col = mix(col, vec3(1.), clamp(edge * (.35 + .65 * a1 + .45 * b1) + inner * .25 * a1, 0., 1.));
  col += vec3(1.) * smoothstep(-9., -2., d) * max(n.y, 0.) * (1. - edge) * .22; // pastki ichki yorug'lik (kaustika)
  float alpha = (AL + (1. - AL) * edge) * (1. - smoothstep(-.6, .6, d)); // to'liq qoplaydi: ostidagi oddiy belgi ko'rinib, ikki qavat bo'lib qolmasin
  float sh = (1. - smoothstep(0., 9., d - 2.)) * step(0., d) * .22;
  gl_FragColor = vec4(col * alpha, max(alpha, sh));
}`;
function lensInit(L, cls) {
  if (L.gl || !L.ok) return !!L.gl;
  try {
    const cv = document.createElement('canvas'); cv.className = cls; cv.setAttribute('aria-hidden', 'true');
    const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false }); if (!gl) throw 0;
    const sh = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw 0; return x; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, DG_FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw 0; gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(q => gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE)); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(q => gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR));
    const U = {}; ['T', 'R', 'V', 'DPR', 'ZM', 'AL', 'BS', 'B', 'AC'].forEach(k => { U[k] = gl.getUniformLocation(pr, k); }); gl.uniform1i(U.T, 0);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); L.gl = null; L.ok = false; document.querySelectorAll('.gl').forEach(x => x.classList.remove('gl')); });
    Object.assign(L, { cv, gl, U }); return true;
  } catch (e) { L.ok = false; return false; }
}
const dockGLInit = () => lensInit(DG, 'dock-gl');
// Menyudagi belgilar va yozuvlarni (oq niqob) teksturaga chizamiz — linza ularni kattalashtirib, sindirib ko'rsatadi
const dockGLTex = box => lensTex(DG, box, ':scope > a, :scope > button', () => dockGLKick(50));
async function lensTex(L, box, sel, done) {
  const W = box.scrollWidth, H = box.scrollHeight, dpr = Math.min(devicePixelRatio || 1, 2), SX = box.scrollLeft, SY = box.scrollTop;
  const key = W + 'x' + H + ':' + box.innerHTML.replace(/<canvas[^>]*><\/canvas>|<span class="nav-ind[^>]*><\/span>/g, '').length + ':' + box.textContent;
  if (key === L.key) return; L.key = key;
  const c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr);
  const br = box.getBoundingClientRect(), jobs = [];
  box.querySelectorAll(sel).forEach(it => {
    it.querySelectorAll('svg').forEach(sv => { const r = sv.getBoundingClientRect(); if (!r.width) return; const x = sv.cloneNode(true); x.setAttribute('width', r.width); x.setAttribute('height', r.height); x.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); x.style.color = '#fff';
      const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(x).replace(/currentColor/g, '#fff'));
      jobs.push(new Promise(res => { const im = new Image(); im.onload = () => { g.drawImage(im, r.left - br.left + SX, r.top - br.top + SY, r.width, r.height); res(); }; im.onerror = res; im.src = src; })); });
    const av = it.querySelector('.av, img'); if (av && !it.querySelector('svg')) { const r = av.getBoundingClientRect(); g.fillStyle = '#fff'; g.beginPath(); g.arc(r.left - br.left + SX + r.width / 2, r.top - br.top + SY + r.height / 2, r.width / 2, 0, 7); g.fill(); }
    const tw = document.createTreeWalker(it, NodeFilter.SHOW_TEXT); let tn;
    while ((tn = tw.nextNode())) { if (!tn.textContent.trim() || tn.parentElement.closest('.num, svg')) continue; const rg = document.createRange(); rg.selectNodeContents(tn); const r = rg.getBoundingClientRect(); if (!r.width) continue;
      const cs = getComputedStyle(tn.parentElement); g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.fillText(tn.textContent.trim(), r.left - br.left + SX, r.bottom - br.top + SY - (parseFloat(cs.fontSize) * .22)); }
  });
  await Promise.all(jobs);
  const gl = L.gl; if (!gl) return; gl.bindTexture(gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D)); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); done && done();
}
function dockGLFrame() {
  DG.raf = 0; const box = document.querySelector('.dock.gl'), gl = DG.gl; if (!box || !gl) return;
  const ind = box.querySelector(':scope > .nav-ind'), br = box.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  const W = Math.round(br.width), H = Math.round(br.height);
  if (DG.cv.width !== W * dpr || DG.cv.height !== H * dpr) { DG.cv.width = W * dpr; DG.cv.height = H * dpr; gl.viewport(0, 0, W * dpr, H * dpr); }
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  if (ind) {
    const r = ind.getBoundingClientRect(), x = r.left - br.left;
    if (DG.lx != null) DG.vx = DG.vx * .6 + (x - DG.lx) * 60 * .4; DG.lx = x;
    const acc = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || '#FF5A1F', m = /^#?([0-9a-f]{6})$/i.exec(acc), n = m ? parseInt(m[1], 16) : 0xFF5A1F;
    const U = DG.U; gl.uniform2f(U.R, W * dpr, H * dpr); gl.uniform1f(U.DPR, dpr); gl.uniform2f(U.V, DG.vx, 0); gl.uniform1f(U.ZM, .8); gl.uniform1f(U.AL, .94); const bs = DB.theme === 'dark' ? .86 : 1; gl.uniform3f(U.BS, bs, bs, bs);
    gl.uniform4f(U.B, x, r.top - br.top, r.width, r.height); gl.uniform3f(U.AC, (n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  if (performance.now() < DG.until) DG.raf = requestAnimationFrame(dockGLFrame); else { DG.vx = 0; DG.lx = null; }
}
function dockGLKick(ms) { DG.until = Math.max(DG.until, performance.now() + ms); if (!DG.raf) DG.raf = requestAnimationFrame(dockGLFrame); }
function dockGL() {
  const box = document.querySelector('.dock');
  // 💧 v1.86.3: asl WebGL linza — faqat Liquid glass rejimida (Sozlamalar → Ko'rinish), telefonda. Faqat harakat paytida chiziladi.
  const want = box && document.documentElement.getAttribute('data-glass') === 'liquid' && !DESK.matches && !RMQ.matches && !document.body.classList.contains('is-desk') && getComputedStyle(box).display !== 'none';
  if (!want) { box && box.classList.remove('gl'); return; }
  if (!dockGLInit()) return;
  if (DG.cv.parentElement !== box) box.appendChild(DG.cv); DG.cv.style.visibility = '';
  box.classList.add('gl'); dockGLTex(box);
  const pk = JSON.stringify(PG.ind.dock || '') + DB.theme; dockGLKick(pk !== DG.pk ? 700 : 40); DG.pk = pk; // o'zgarmagan bo'lsa bir kadr (batareya tejaladi)
}
addEventListener('resize', () => { DG.key = ''; dockGL(); });
// 💻 Kompyuterdagi chap menyu pufagi: JS prujina (spring) bilan suzadi — sahifa qayta chizilsa ham harakat uzilmaydi,
// Liquid darajada telefondagidek haqiqiy WebGL shisha linza bo'lib chiziladi (sindirish, kattalashtirish, ranglar ajralishi)
const SG = { cv: null, gl: null, ok: true, key: '' };
const SL = { x: 0, y: 0, w: 0, h: 0, vx: 0, vy: 0, vw: 0, vh: 0, t: null, raf: 0, last: 0, init: false };
const sideBox = () => document.querySelector('.side');
function sideInd(box) {
  let ind = box.querySelector(':scope > .nav-ind');
  if (!ind) { ind = document.createElement('span'); ind.className = 'nav-ind'; ind.setAttribute('aria-hidden', 'true'); box.prepend(ind); }
  if (!box.querySelector(':scope > .ind-snow')) { const sn = document.createElement('span'); sn.className = 'ind-snow'; sn.setAttribute('aria-hidden', 'true'); box.prepend(sn); } // ❄️ pufak ustidagi qor (u bilan birga suzadi)
  box.classList.add('has-ind'); return ind;
}
function sidePaint() {
  const box = sideBox(); if (!box) return; const ind = sideInd(box);
  const st = Math.min(.22, Math.abs(SL.vy) / 2600);
  ind.style.width = SL.w + 'px'; ind.style.height = SL.h + 'px';
  ind.style.transform = `translate(${SL.x}px,${SL.y}px) scale(${1 - st * .25},${1 + st})`;
  const sn = box.querySelector(':scope > .ind-snow'); if (sn) { sn.style.width = (SL.w - 28) + 'px'; sn.style.transform = `translate(${SL.x + 14}px,${SL.y - SL.h * st * .5 - 4}px)`; }
  sideGLFrame(box);
}
function sideTo(t, instant) {
  SL.t = t;
  if (!SL.init || instant || matchMedia('(prefers-reduced-motion:reduce)').matches) { Object.assign(SL, { x: t.x, y: t.y, w: t.w, h: t.h, vx: 0, vy: 0, vw: 0, vh: 0, init: true }); sidePaint(); return; }
  if (!SL.raf) { SL.last = performance.now(); SL.raf = requestAnimationFrame(sideStep); }
}
function sideStep(ts) {
  SL.raf = 0; const t = SL.t; if (!t) return;
  let dt = Math.min(.034, Math.max(.001, (ts - SL.last) / 1000)); SL.last = ts;
  const K = 300, C = 2 * Math.sqrt(K) * .68, n = 4, h = dt / n;
  for (let i = 0; i < n; i++) [['x', 'vx'], ['y', 'vy'], ['w', 'vw'], ['h', 'vh']].forEach(([p, v]) => { SL[v] += (K * (t[p] - SL[p]) - C * SL[v]) * h; SL[p] += SL[v] * h; });
  const rest = ['x', 'y', 'w', 'h'].every(p => Math.abs(t[p] - SL[p]) < .25) && Math.abs(SL.vx) + Math.abs(SL.vy) + Math.abs(SL.vw) + Math.abs(SL.vh) < 6;
  if (rest) Object.assign(SL, { x: t.x, y: t.y, w: t.w, h: t.h, vx: 0, vy: 0, vw: 0, vh: 0 });
  sidePaint(); if (!rest) SL.raf = requestAnimationFrame(sideStep);
}
function sideNav() {
  const box = sideBox(); if (!box) return; const on = box.querySelector('nav .snav.on');
  sideGL(box);
  if (!on) { box.querySelectorAll(':scope > .nav-ind').forEach(x => x.remove()); box.classList.remove('has-ind'); SL.init = false; return; }
  sideInd(box); sideTo({ x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight });
  if (!SL.raf) sidePaint();
}
function sideGL(box) {
  const want = false; // 2.0: WebGL linza o'chirildi — Instagram'dek oddiy tuman shisha, silliqroq
  if (!want || !lensInit(SG, 'side-gl')) { box.classList.remove('gl'); return; }
  if (SG.cv.parentElement !== box) box.appendChild(SG.cv);
  box.classList.add('gl');
  lensTex(SG, box, 'nav .snav', () => sidePaint());
}
function sideGLFrame(box) {
  const gl = SG.gl; if (!gl || !box.classList.contains('gl') || SG.cv.parentElement !== box) return;
  const W = box.scrollWidth, H = box.scrollHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  if (SG.cv.width !== W * dpr || SG.cv.height !== H * dpr) { SG.cv.width = W * dpr; SG.cv.height = H * dpr; SG.cv.style.width = W + 'px'; SG.cv.style.height = H + 'px'; gl.viewport(0, 0, W * dpr, H * dpr); }
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (!SL.init || !SL.w) return;
  const acc = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim() || '#FF5A1F', m = /^#?([0-9a-f]{6})$/i.exec(acc), n = m ? parseInt(m[1], 16) : 0xFF5A1F;
  const U = SG.U, dk = DB.theme === 'dark';
  gl.uniform2f(U.R, W * dpr, H * dpr); gl.uniform1f(U.DPR, dpr); gl.uniform2f(U.V, SL.vx * .3, SL.vy); gl.uniform1f(U.ZM, .93); gl.uniform1f(U.AL, 1);
  dk ? gl.uniform3f(U.BS, .2, .2, .23) : gl.uniform3f(U.BS, 1, 1, 1);
  gl.uniform4f(U.B, SL.x, SL.y, SL.w, SL.h); gl.uniform3f(U.AC, (n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
addEventListener('resize', () => { SG.key = ''; SL.init = false; sideNav(); });
// Navigatsiyadagi tanlangan fon eski joyidan yangi joyiga suriladi
function slideNav() {
  sideNav();
  [['dock', '.dock', '.dock .on']].forEach(([k, cs, os]) => {
    const box = $(cs), on = $(os); if (!box) return;
    box.querySelectorAll(':scope > .nav-ind').forEach(x => x.remove()); // ikkita bo'lib qolmasin
    if (!on) { box.classList.remove('has-ind'); return; }
    const ind = document.createElement('span'); ind.className = 'nav-ind'; ind.setAttribute('aria-hidden', 'true');
    box.prepend(ind); box.classList.add('has-ind');
    const to = { x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight };
    const put = r => { ind.style.transform = `translate(${r.x}px,${r.y}px)`; ind.style.width = r.w + 'px'; ind.style.height = r.h + 'px'; };
    const from = PG.ind[k];
    PG.ind[k] = to;
    if (!from || (from.x === to.x && from.y === to.y && from.w === to.w)) return put(to);
    // 💧 v1.86.3: Web Animations bilan — linza doim oldingi bo'limdan suriladi (CSS transition ba'zan 1-bo'limdan boshlanardi)
    put(to);
    if (ind.animate && !RMQ.matches) { ind.style.transition = 'none'; const tf = r => `translate(${r.x}px,${r.y}px)`; ind.animate([{ transform: tf(from), width: from.w + 'px', height: from.h + 'px' }, { transform: tf(to), width: to.w + 'px', height: to.h + 'px' }], { duration: 380, easing: 'cubic-bezier(.32,1.28,.48,1)' }); }
    if (k === 'dock' && !RMQ.matches) { on.classList.add('pop'); setTimeout(() => on.classList.remove('pop'), 460); } // 🫧 yangi bo'lim belgisi yumshoq sakraydi
  });
  dockGL();
}
// ✍️ Qoralama: yozilayotgan matn telefonga saqlanadi — sahifa yangilansa yoki chiqib ketsangiz ham yo'qolmaydi
const draftKey = el => !el ? null : el.id === 'msg-in' ? (CH.edit ? null : 'lz_d:m:' + CH.cid) : el.id === 'post-text' ? 'lz_d:p' : el.id === 'reply-text' ? 'lz_d:r:' + ((el.form && el.form.dataset.id) || '') : null;
let DRAFT_KEEP = null;
function draftRestore() {
  if (DRAFT_KEEP != null) { const ta = $('#post-text'); if (ta && !ta.value) { ta.value = DRAFT_KEEP; ta.dispatchEvent(new Event('input', { bubbles: true })); } DRAFT_KEEP = null; }
  ['#msg-in', '#post-text', '#reply-text'].forEach(sel => { const el = $(sel), k = draftKey(el); if (!k || el.value) return; let v = null; try { v = localStorage.getItem(k); } catch (e) {} if (v) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); } });
}
document.addEventListener('input', e => { const k = draftKey(e.target); if (!k) return; try { e.target.value.trim() ? localStorage.setItem(k, e.target.value.slice(0, 2000)) : localStorage.removeItem(k); } catch (err) {} });
document.addEventListener('submit', e => { const el = e.target.querySelector('#msg-in,#post-text,#reply-text'), k = draftKey(el); if (k) try { localStorage.removeItem(k); } catch (err) {} }, true);
/* 🧭 Birinchi kirishda tanishuv: tugmalarni birma-bir yoritib ko'rsatadi (telefon va kompyuter uchun alohida joylar) */
const TOUR_KEY0 = 'lahzam_tour1';
const tourKey = () => TOUR_KEY0 + ':' + ((me() && me().id) || '');
const TOUR = [
  { t: '👋 Lahzamga xush kelibsiz!', d: 'Qisqa tanishuv: asosiy tugmalar qayerdaligini ko‘rsatamiz. Istalgan payt “Tugatish”ni bosishingiz mumkin.' },
  { m: '.home-new', k: '.home-new', t: '➕ Yangi post', d: 'Fikr, rasm yoki 24 soatlik Lahza joylash shu yerdan.' },
  { m: '.dock a[href="/"]', k: '.side a.snav[href="/"]', t: '🏠 Ochiq maydon', d: 'Hammaning postlari, Kun savoli va Lahzalar shu yerda.' },
  { m: '.dock a[href="/chat"]', k: '.side a.snav[href="/chat"]', t: '💬 Chat', d: 'Shaxsiy suhbatlar va guruhlar bir joyda. Tepadagi tugmalar bilan ajratib ko‘rasiz.' },
  { m: '.dock a[href="/anonim"]', k: '.side a.snav[href="/anonim"]', t: '🎭 Anonim', d: 'Istalgan odamga ismingizsiz savol yozing, sizga kelganlarga javob bering.' },
  { m: '.top a[href="/qidiruv"]', k: '.side a.snav[href="/qidiruv"]', t: '🔍 Qidiruv', d: 'Odamlar, postlar va #teglarni toping.' },
  { m: '.top a[href="/bildirishnomalar"]', k: '.side a.snav[href="/bildirishnomalar"]', t: '🔔 Bildirishnomalar', d: 'Kim yoqtirdi, javob yozdi yoki sizni belgiladi — hammasi shu yerda.' },
  { m: '.top .brand', k: '.side a.snav[href="/plus"]', t: '✦ Lahzam+', d: 'Boost, 2 ta rasm, ilova rangi, maxsus stikerlar va boshqa imkoniyatlar. Bosib ko‘ring!' },
  { m: '', k: '.side a.snav[href="/sovgalar"]', t: '🎁 Sovg‘alar', d: 'Kolleksion sovg‘alar: soni cheklangan, profilingiz muqovasida yonib turadi, do‘stga ham jo‘natsa bo‘ladi. Telefonda: Boshqa → Sovg‘alar do‘koni.' },
  { m: '.dock [data-act="topmenu"]', k: '.side a.snav[href="/oyinlar"]', t: '☰ Boshqa', d: 'Lahzam+, Sovg‘alar, o‘yinlar, reyting va sozlamalar shu yerda.' },
  { m: '', k: '.side a.snav[href="/yangiliklar"]', t: '✨ Lahzam Updates', d: 'Ilovaga nima yangi qo‘shilganini “Boshqa” ichidagi Updates’dan bilib turasiz.' },
  { m: '.dock .dk-me', k: '.top-av', t: '🙂 Profilingiz', d: 'Rasm, bio va postlaringiz. Bosib tursangiz — akkauntlar: ✦ Lahzam+ bilan ikkinchi akkaunt qo‘shasiz.' },
];
const TR = { i: 0, el: null, raf: 0 };
function tourVisible(sel) { if (!sel) return null; for (const e of document.querySelectorAll(sel)) { const r = e.getBoundingClientRect(); if (r.width && r.height && getComputedStyle(e).visibility !== 'hidden') return e; } return null; }
function tourTarget(st) { return st && (st.m || st.k) ? (DESK.matches ? tourVisible(st.k) || tourVisible(st.m) : tourVisible(st.m) || tourVisible(st.k)) : null; }
function tourMaybe() {
  return; // 🧭 v1.86: tanishtiruv (qadam-baqadam ko'rsatma) olib tashlandi
  try { if (localStorage.getItem(tourKey())) return; } catch (e) { return; }
  if (TR.wait || TR.el) return;
  TR.wait = setTimeout(() => {
    TR.wait = null;
    if (TR.el || !me() || route()[0] !== 'home') return;
    if (document.querySelector('.scrim, #wel, #lz-splash, #lz-view, #maint, #vpnblock, #upd-ov')) return tourMaybe();
    tourOpen(0);
  }, 1500);
}
function tourOpen(i) {
  if (!TR.el) {
    TR.el = document.createElement('div'); TR.el.id = 'lz-tour'; TR.el.setAttribute('role', 'dialog'); TR.el.setAttribute('aria-modal', 'true'); TR.el.setAttribute('aria-label', 'Lahzam bilan tanishuv');
    TR.el.innerHTML = '<div class="tr-hole"></div><div class="tr-card" tabindex="-1" aria-live="polite"></div>';
    document.body.appendChild(TR.el);
    TR.el.addEventListener('click', e => { const b = e.target.closest('[data-tr]'); if (!b || b.disabled) return; const a = b.dataset.tr; a === 'next' ? tourGo(TR.i + 1) : a === 'prev' ? tourGo(TR.i - 1) : tourEnd(); });
    TR.key = e => { if (!TR.el) return; if (e.key === 'Escape') tourEnd(); else if (e.key === 'ArrowRight') tourGo(TR.i + 1); else if (e.key === 'ArrowLeft') tourGo(TR.i - 1); };
    document.addEventListener('keydown', TR.key);
    const loop = () => { if (!TR.el) return; tourPlace(); TR.raf = requestAnimationFrame(loop); }; TR.raf = requestAnimationFrame(loop);
  }
  tourGo(i);
}
function tourGo(i) {
  if (!TR.el) return; if (i >= TOUR.length) return tourEnd();
  TR.i = Math.max(0, i); const st = TOUR[TR.i], last = TR.i === TOUR.length - 1, c = TR.el.querySelector('.tr-card');
  c.innerHTML = `<div class="tr-step">${TR.i + 1} / ${TOUR.length}</div><h3>${st.t}</h3><p>${st.d}</p>
    <div class="tr-dots" aria-hidden="true">${TOUR.map((_, k) => `<i class="${k === TR.i ? 'on' : ''}"></i>`).join('')}</div>
    <div class="tr-btns">${last ? '' : '<button class="tr-b end" data-tr="end">✕ Tugatish</button>'}<span style="flex:1"></span>
      <button class="tr-b ghost" data-tr="prev" ${TR.i ? '' : 'disabled'}>‹ Oldingi</button>
      <button class="tr-b acc" data-tr="${last ? 'end' : 'next'}">${last ? 'Tugatish ✓' : 'Keyingi ›'}</button></div>`;
  TR.pos = null; tourPlace(); c.querySelector('.tr-b.acc').focus({ preventScroll: true });
}
function tourPlace() {
  const t = tourTarget(TOUR[TR.i]), hole = TR.el.querySelector('.tr-hole'), c = TR.el.querySelector('.tr-card');
  const W = innerWidth, H = innerHeight, cw = Math.min(340, W - 24), ch = c.offsetHeight;
  let key, x, y;
  if (!t) {
    key = ['c', W, H, ch].join(); if (key === TR.pos) return;
    hole.style.cssText = `left:${W / 2}px;top:${H / 2}px;width:0;height:0`; x = (W - cw) / 2; y = (H - ch) / 2;
  } else {
    const r = t.getBoundingClientRect(), pd = 6;
    key = [r.left, r.top, r.width, r.height, W, H, ch].map(Math.round).join(); if (key === TR.pos) return;
    hole.style.cssText = `left:${r.left - pd}px;top:${r.top - pd}px;width:${r.width + pd * 2}px;height:${r.height + pd * 2}px`;
    x = Math.min(Math.max(12, r.left + r.width / 2 - cw / 2), W - cw - 12);
    y = r.bottom + 16 + ch < H - 12 ? r.bottom + 16 : r.top - 16 - ch;
    if (y < 12) { y = Math.min(H - ch - 12, Math.max(12, r.top)); x = r.right + 16 + cw < W - 12 ? r.right + 16 : Math.max(12, r.left - 16 - cw); }
  }
  TR.pos = key; c.style.cssText = `width:${cw}px;left:${x}px;top:${y}px`;
}
function tourEnd() {
  try { localStorage.setItem(tourKey(), '1'); } catch (e) {}
  cancelAnimationFrame(TR.raf); document.removeEventListener('keydown', TR.key);
  if (TR.el) { TR.el.remove(); TR.el = null; }
  setTimeout(instMaybe, 1200);
}
let RENDER_PEND = false; const dragBusy = () => !!document.querySelector('.g-cv.drag, .go-t.lift'); // surilayotganda sahifa qayta chizilmaydi
function renderPend() { if (RENDER_PEND) { RENDER_PEND = false; const y = scrollY; render(); scrollTo(0, y); } }
function render() {
  if (dragBusy()) { RENDER_PEND = true; return; }
  ctxClose();
  document.documentElement.dataset.theme = DB.theme; glassApply(); if (DB.script && !SCR_ON) { SCR_ON = 1; queueMicrotask(scrApply); }
  document.documentElement.dataset.fs = DB.fs || 'md';
  { let a = '', cb = ''; try { if (!localStorage.getItem('lz_cbg85')) { localStorage.setItem('lz_cbg85', '1'); localStorage.removeItem('lz_cbg'); } /* 🌙 v1.85: hamma yangi tungi fonni ko'radi (keyin xohlasa boshqasini tanlaydi) */ a = localStorage.getItem('lz_acc') || ''; cb = localStorage.getItem('lz_cbg') || ''; } catch (e) {} const pl = !!(me() && me().star); if (a === 'olov') a = ''; document.documentElement.dataset.acc = pl && a !== 'mono' ? a : ''; document.documentElement.classList.toggle('mono', pl && a === 'mono') /* 🎨 v1.83: standart — «Asl Lahzam» (olov rang), Oq-qora — tanlov */; document.documentElement.dataset.cbg = pl ? cb : ''; }
  const [name, arg] = route();
  if (me() && me().blocked) { DB.me = null; save(); toast('Xatolik yuz berdi', true); }
  // 👋 Mehmon profil yoki post havolasini ochsa: ma'lumot faqat kirganlarga, shuning uchun 404 emas, kirish sahifasi (profil egasi rasmi bilan)
  const gst = !me() && ((name === 'profile' && !byName(arg)) || (name === 'post' && !DB.posts.some(p => p.id === arg)) || name === 'tag');
  if (gst && name === 'profile') { try { sessionStorage.setItem('lz_from', String(arg).toLowerCase()); } catch (e) {} }
  if (gst || (!me() && !PUBLIC.includes(name))) { try { if (/^\/(g|p|@)/.test(location.pathname)) sessionStorage.setItem('lahzam_after', location.pathname); } catch (e) {} return go('/kirish', true); }
  if (me() && name === 'auth') return go(afterLogin(), true);
  const V = { home, auth, groups, dms, chats: chatsPage, savol: savolPage, search, notifs, settings, admin, profile, post, chat, group, tag, updates, leaders, doc: docPage, games: gamesPage, star: starPage, shop: shopPage, arch: archPage, anon: anonPage, stats: statsPage, reels: a => window.__rl ? reelsPage(a) : '', '404': notFound }[name];
  { const off = name === 'auth'; if (off !== !!window.__snowOff) { window.__snowOff = off; try { snowApply(); } catch (e) {} } } // ❄️ kirish sahifasida qor ko'rinmaydi
  const html = V(arg);
  if (name !== 'reels') document.body.classList.remove('rl-on');
  const desk = DESK.matches && me() && !['auth', 'admin'].includes(name);
  document.body.classList.toggle('is-desk', !!desk);
  setHTML(app, desk ? deskShell(name, html) : html);
  if (MAINT) setMaint(MAINT); // texnik rejimda /musoojon va /kirish ochiq qoladi
  draftRestore();
  // 🖥 v1.86.2: kompyuterda chatdan chatga o'tganda o'ng tomon silliq paydo bo'ladi (ro'yxat joyida qoladi)
  if (desk && name === 'chat' && PG.last === 'chat' && PG.dkc && PG.dkc !== arg && !RMQ.matches) {
    const ez = 'cubic-bezier(.2,.8,.2,1)';
    app.querySelectorAll('.center .chat-top').forEach(e => e.animate && e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: ez }));
    app.querySelectorAll('.center #msgs,.center .chat-in').forEach(e => e.animate && e.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: ez }));
  }
  if (name === 'chat') PG.dkc = arg;
  // sahifa almashganda animatsiya: dock bo'yicha o'ngga/chapga, boshqa sahifalar pastdan
  if (PG.last !== name) {
    const a = NAV_ORDER.indexOf(PG.last), b = NAV_ORDER.indexOf(name);
    const dir = PG.last == null ? '' : a > -1 && b > -1 ? (b > a ? 'pg-r' : 'pg-l') : 'pg-u';
    PG.last = name;
    if (dir && !document.documentElement.dataset.vt) { app.classList.remove('pg-r', 'pg-l', 'pg-u'); void app.offsetWidth; app.classList.add(dir); clearTimeout(PG.tm); PG.tm = setTimeout(() => app.classList.remove(dir), 400); }
  }
  PREVP = location.pathname;
  document.title = name === 'home' ? 'Lahzam — Lahza hammamizni birlashtiradi' : (TITLES[name] || '') + ' · Lahzam';
  slideNav();
  after[name] && after[name](arg);
  if (window.__rl && name === 'profile') rlProfile();
  if (me() && me().gnew) setTimeout(giftNewPop, 900); // 🎁
  if (SESSION && SESSION.termsOk === false && name !== 'doc') consentGate();
  if (me() && name === 'home') { let wl = 0; try { wl = sessionStorage.getItem('lz_wel'); } catch (e) {} if (!(wl && welOpen())) tourMaybe(); }
  try { instFab(); } catch (e) {}
  try { logoSnow(); } catch (e) {}
  save();
}
/* Kompyuter ko'rinishi: chapda menyu, o'rtada asosiy qism, o'ngda reyting va yangiliklar */
const DESK = window.matchMedia('(min-width: 1080px)');
DESK.addEventListener('change', () => render());
function deskShell(name, html) {
  const u = me(), g = unread('group'), d = unread('dm'), n = unreadNotifs(), nu = unreadUpdates();
  const L = (href, icon, label, on, num) => `<a href="${href}" data-link class="snav${on ? ' on' : ''}">${icon}<span>${label}</span>${num ? `<span class="dot">${num > 99 ? '99+' : num}</span>` : ''}</a>`;
  const ico = s => s.replace('<svg', '<svg width="22" height="22"');
  const top = realUsers().filter(x => !x.blocked).map(x => ({ x, n: foydaliCount(x.id, now() - 7 * DAY) })).filter(r => r.n).sort((a, b) => b.n - a.n).slice(0, 5);
  const sug = realUsers().filter(x => x.id !== u.id && !x.blocked && !isFollowing(u.id, x.id)).slice(0, 4);
  const upd = (UPD.list || [])[0];
  return `<div class="desk${name === 'chat' ? ' desk-chat' : ''}">
    <aside class="side"><a href="/" data-link class="side-brand">${I.logo('#FF5A1F', '#121212', 34)}<b>lahzam</b></a>
      <nav aria-label="Asosiy">
        ${L('/', NI('home', name === 'home'), 'Ochiq maydon', name === 'home')}
        ${L('/chat', NI('dms', name === 'chats'), 'Chat', name === 'chats', g + d)}
        ${L('/anonim', NI('anon', name === 'anon'), 'Anonim', name === 'anon', anNew())}
        ${L('/qidiruv', NI('search', name === 'search'), 'Qidiruv', name === 'search')}
        ${L('/bildirishnomalar', NI('bell', name === 'notifs'), 'Bildirishnomalar', name === 'notifs', n)}
        <div class="side-sec">Yana</div>
        ${L('/sovgalar', NI('gift', name === 'shop'), 'Sovg‘alar', name === 'shop')}
        ${L('/plus', NI('plus', name === 'star'), 'Lahzam+', name === 'star')}
        ${L('/oyinlar', NI('games', name === 'games'), 'O‘yinlar', name === 'games')}
        ${L('/reyting', NI('trophy', name === 'leaders'), 'Reyting', name === 'leaders')}
        ${L('/yangiliklar', NI('updates', name === 'updates'), 'Lahzam Updates', name === 'updates', nu)}
        <div class="side-end">${L('/sozlamalar', NI('gear', name === 'settings'), 'Sozlamalar', name === 'settings')}</div>
      </nav>
    </aside>
    ${name === 'chat' ? deskChatList() + `<main class="center">${html}</main></div>` : `<main class="center">${html}</main>
    <aside class="rail">
      <div class="card"><div class="row" style="justify-content:space-between"><b style="font-family:var(--head)">🏆 Haftaning foydalilari</b><a href="/reyting" data-link class="more" style="font-size:13px">Hammasi</a></div>
        ${top.map((r, i) => `<a href="/@${esc(r.x.u)}" data-link class="li" style="padding:9px 0">${['🥇', '🥈', '🥉'][i] || `<b class="rank" style="width:22px;text-align:center">${i + 1}</b>`}${avatar(r.x, 34)}<span style="flex:1;min-width:0"><b style="font-size:14px">${esc(r.x.name)}</b></span><b style="font-size:13px">⭐ ${r.n}</b></a>`).join('') || '<p class="muted">Bu hafta hali ⭐ yo‘q. Guruhlarda foydali javob yozing!</p>'}</div>
      <div class="card"><div class="row" style="justify-content:space-between"><b style="font-family:var(--head)">🔥 Faol obunachilar</b><button class="more" style="font-size:13px;background:none;border:0;cursor:pointer;padding:0" data-act="qtop">Hammasi</button></div>
        ${(() => { const sk = realUsers().filter(x => !x.blocked && x.sk > 0).sort((a, b) => b.sk - a.sk || a.id - b.id).slice(0, 5); return sk.map((x, i) => `<a href="/@${esc(x.u)}" data-link class="li" style="padding:9px 0">${['🥇', '🥈', '🥉'][i] || `<b class="rank" style="width:22px;text-align:center">${i + 1}</b>`}${avatar(x, 34)}<span style="flex:1;min-width:0"><b style="font-size:14px">${esc(x.name)}</b></span><b style="font-size:13px">🔥 ${x.sk}</b></a>`).join('') || '<p class="muted">Hali seriya yo‘q. Kun savoliga har kuni javob bering!</p>'; })()}</div>
      ${upd ? `<a href="/yangiliklar" data-link class="card" style="display:block;text-decoration:none;background:#121212;color:#fff"><span class="muted" style="color:#aaa">✨ So‘nggi yangilanish</span><b style="display:block;font-family:var(--head);margin-top:4px">${esc(upd.title)}</b></a>` : ''}
      ${sug.length ? `<div class="card"><b style="font-family:var(--head)">Kimni kuzatish</b>${sug.map(x => `<div class="li" style="padding:9px 0"><a href="/@${esc(x.u)}" data-link class="row" style="flex:1;text-decoration:none;gap:10px;min-width:0">${avatar(x, 34)}<span style="min-width:0"><b style="font-size:14px">${esc(x.name)}</b><span class="muted" style="display:block">@${esc(x.u)}</span></span></a><button class="pill" data-act="follow" data-id="${x.id}">Kuzatish</button></div>`).join('')}</div>` : ''}
      <p class="muted" style="text-align:center">Lahzam v${VERSION} · Lahza hammamizni birlashtiradi</p>
    </aside></div>`}`;
}
/* 💬 Kompyuterda chat ochilganda chap tomonda hamma suhbatlar ro'yxati (Telegram Desktop'dek) */
let CLQ = ''; // 🔎 kompyuterdagi chatlar ro'yxatida qidiruv (faqat telefondagi ma'lumot ichida, serverga so'rov yo'q)
document.addEventListener('input', e => { if (e.target.id !== 'cl-q') return; CLQ = e.target.value; clFilter(); });
function clFilter() { const q = CLQ.trim().toLowerCase(); document.querySelectorAll('.chat-list .cl-l > .li').forEach(a => { a.hidden = !!q && !a.textContent.toLowerCase().includes(q); }); }
function deskChatList() {
  const u = me(), cur = (location.pathname.match(/^\/c\/([^/?#]+)/) || [])[1];
  const list = DB.chats.filter(c => c.members.includes(u.id) && (c.type === 'group' || isSaved(c) || c.msgs.length)).sort((a, b) => (b.msgs.at(-1)?.t || 0) - (a.msgs.at(-1)?.t || 0));
  return `<aside class="chat-list" aria-label="Suhbatlar"><div class="cl-h"><h2>Chatlar<i class="dt-dot">.</i></h2><a href="/qidiruv" data-link class="cl-new" aria-label="Yangi suhbat: odam qidirish"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/><path d="M21 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h6" opacity=".0"/></svg></a></div>
    <label class="cl-q"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><span class="sr">Chatlardan qidirish</span><input id="cl-q" type="search" placeholder="Qidirish" autocomplete="off" value="${esc(CLQ)}"></label>
    <div class="cl-l">${list.map(c => chatRow(c).replace('class="li"', `class="li${c.id === cur ? ' on' : ''}"${CLQ.trim() && !chatRow(c).replace(/<[^>]+>/g, ' ').toLowerCase().includes(CLQ.trim().toLowerCase()) ? ' hidden' : ''}`)).join('')}</div></aside>`;
}
const TITLES = { savol: 'Kun savoli', reels: 'Reels', stats: 'Statistika', star: 'Lahzam+', shop: 'Sovg‘alar', arch: 'Lahza arxivi', anon: 'Anonim savollar', chats: 'Chat', games: 'O‘yinlar', doc: 'Hujjatlar', auth: 'Kirish', groups: 'Guruhlar', dms: 'Shaxsiy', search: 'Qidiruv', notifs: 'Bildirishnomalar', settings: 'Sozlamalar', admin: 'Admin', updates: 'Lahzam Updates', leaders: 'Reyting', profile: 'Profil', post: 'Post', chat: 'Suhbat', group: 'Guruh', tag: 'Heshteg' };
const after = {};


/* 👥 Akkauntlar (Telegram kabi): profil tugmasini bosib turing. 2-akkaunt faqat ⭐ Yulduz uchun */
let ALT = null, DK_LP = 0;
async function accSheet() {
  const u = me(); if (!u) return;
  sheet(`<h2>Akkauntlar</h2><div class="card" style="padding:4px 16px"><div class="li">${avatar(u, 42)}<span style="flex:1;min-width:0"><b>${esc(u.name)}</b><span class="muted" style="display:block">@${esc(u.u)}</span></span><span class="acc-ok" aria-label="Hozirgi akkaunt">✓</span></div><div id="acc-alt"><p class="muted" style="margin:8px 0 12px"><span class="ld-sf" aria-hidden="true"></span>Yuklanmoqda…</p></div></div>`);
  const r = await api('auth/me'); if (r.ok) ALT = r.alt || null;
  const box = $('#acc-alt'); if (!box) return;
  box.innerHTML = ALT ? `<button class="li" style="width:100%;text-align:left" data-act="accswitch">${avatar({ ...ALT, u: ALT.username, _in: 1 }, 42)}<span style="flex:1;min-width:0"><b>${esc(ALT.name)}</b><span class="muted" style="display:block">@${esc(ALT.username)} · o‘tish</span></span>›</button>`
    : `<button class="li" style="width:100%;text-align:left" data-act="accadd"><span class="acc-plus" aria-hidden="true">+</span><span style="flex:1"><b>Akkaunt qo‘shish</b><span class="muted" style="display:block">${u.star ? 'Ikkinchi akkauntga kiring' : '✦ Faqat Lahzam+ a’zolari uchun'}</span></span>›</button>`;
}
document.addEventListener('contextmenu', e => { if (e.target.closest('.dock .dk-me, .side-me, .top-av')) { e.preventDefault(); DK_LP = Date.now(); accSheet(); } }); // kompyuterda: chap menyudagi yoki tepadagi profil ustida o'ng tugma
(() => { let t = null;
  document.addEventListener('touchstart', e => { const b = e.target.closest('.dock .dk-me'); clearTimeout(t); if (!b) return; t = setTimeout(() => { t = null; DK_LP = LP_FIRED = Date.now(); navigator.vibrate && navigator.vibrate(15); accSheet(); }, 450); }, { passive: true });
  ['touchend', 'touchmove', 'touchcancel'].forEach(ev => document.addEventListener(ev, () => { clearTimeout(t); t = null; }, { passive: true }));
})();
async function accSwitch() {
  closeSheet(); toast('Akkaunt almashtirilmoqda…');
  const r = await api('auth/me', { method: 'POST', body: { op: 'switch' } });
  if (!r.ok || !r.user) { toast(r.message || 'Almashtirib bo‘lmadi', true); ALT = null; return; }
  ADM = { checked: false, configured: false, verified: false }; adoptSession(r.user); ALT = r.alt || null; save();
  location.href = '/';
}
/* ---------------- shared pieces ---------------- */
function unread(kind) {
  const u = me(); if (!u) return 0;
  return DB.chats.filter(c => c.type === kind && c.members.includes(u.id)).reduce((n, c) => n + c.msgs.filter(m => m.uid !== u.id && m.t > (c.read[u.id] || 0)).length, 0);
}
const unreadNotifs = () => me() ? DB.notifs.filter(n => n.to === me().id && !n.read).length : 0;
function dock(active) {
  const g = unread('group'), d = unread('dm'), nu = unreadUpdates();
  return `<nav class="dock" aria-label="Asosiy">
    <a href="/" data-link class="ico ${active === 'home' ? 'on' : ''}" aria-label="Ochiq maydon">${NI('home', active === 'home', 22)}<span>Ochiq</span></a>
    <a href="/chat" data-link class="ico ${active === 'chats' ? 'on' : ''}" aria-label="Chat${g + d ? ', ' + (g + d) + ' ta yangi' : ''}">${NI('dms', active === 'chats', 22)}<span>Chat</span>${g + d ? `<span class="num">${g + d > 99 ? '99+' : g + d}</span>` : ''}</a>
    <button class="ico dk-plus" data-act="compose" aria-label="Yangi post"><span class="dk-plus-b" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span><span>Post</span></button>
    <a href="/anonim" data-link class="ico ${active === 'anon' ? 'on' : ''}" aria-label="Anonim savollar${anNew() ? ', ' + anNew() + ' ta yangi' : ''}">${NI('anon', active === 'anon', 22)}<span>Anonim</span>${anNew() ? `<span class="num">${anNew()}</span>` : ''}</a>
    ${me() ? `<a href="/@${esc(me().u)}" data-link class="ico dk-me ${active === 'profile' ? 'on' : ''}" aria-label="Profilim. Bosib turing: akkauntlar">${avatar({ ...me(), _in: 1 }, 30)}<span>Profil</span></a>` : ''}
  </nav>`;
}
function header(extra = '', deskTitle = '') {
  const u = me(), n = unreadNotifs();
  return `<header class="top"><div class="top-row">
    <a href="/plus" data-link class="brand" aria-label="Lahzam+ haqida, versiya ${VERSION}">${I.logo('#FF5A1F', '#121212')}<span class="brand-t"><b>lahzam<span class="brand-plus">+</span></b><small>v${VERSION}</small></span></a>${deskTitle ? `<b class="desk-title">${deskTitle}</b>` : ''}
    <div class="top-act">
      <a href="/qidiruv" data-link class="ibtn" aria-label="Qidirish">${NI('search', false, 20)}</a>
      <a href="/bildirishnomalar" data-link class="ibtn" aria-label="Bildirishnomalar${n ? ', ' + n + ' ta yangi' : ''}">${NI('bell', false, 20)}${n ? `<span class="badge">${n > 99 ? '99+' : n}</span>` : ''}</a>
      <button class="ibtn" data-act="themes" aria-label="${DB.theme === 'dark' ? 'Kunduzgi rejim' : 'Tungi rejim'}" title="${DB.theme === 'dark' ? 'Kunduzgi rejim' : 'Tungi rejim'}">${THEME_ICO()}</button>
      <button class="ibtn" data-act="topmenu" aria-label="Ko‘proq: tungi rejim, yozuv, reyting, o‘yinlar"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/></svg></button>
      ${u ? `<a href="/@${esc(u.u)}" data-link class="top-av" aria-label="Profilim">${avatar(u, 38)}</a>` : `<a href="/kirish" data-link class="btn" style="height:40px;background:#fff;color:#111;border-radius:999px">Kirish</a>`}
    </div></div>${nyBar()}${extra}</header>`;
}
/* 🎄 Yangi yil taymeri: tepa barda, 2027-yil 1-yanvar 00:00 (Toshkent) gacha; keyin 3 kun tabrik; serverga hech qanday so'rov yo'q */
const NY_AT = Date.UTC(2026, 11, 31, 19, 0, 0); // 2027-01-01 00:00 Toshkent (UTC+5)
const NY_TREE = `<svg class="ny-tree" width="34" height="40" viewBox="0 0 34 40" aria-hidden="true"><path class="ny-star" d="M17 1l1.9 3.9 4.3.6-3.1 3 .7 4.2L17 10.7l-3.8 2 .7-4.2-3.1-3 4.3-.6z" fill="#FFD23F"/><path d="M17 9l7 9h-3l6 8h-4l7 9H4l7-9H7l6-8h-3z" fill="#1E8E4E"/><path d="M17 9l7 9h-3l6 8h-4l7 9H17z" fill="#167A41"/><rect x="14.5" y="35" width="5" height="4" rx="1" fill="#8B5A2B"/><path d="M11 21c3 1.6 9 1.6 12-.3M8 29.5c5 2 13 2 18-.3" stroke="#FFD23F" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".9"/><circle class="ny-b b1" cx="13" cy="17" r="1.6" fill="#FF4D4D"/><circle class="ny-b b2" cx="21" cy="19" r="1.6" fill="#4DB8FF"/><circle class="ny-b b3" cx="10" cy="26" r="1.7" fill="#FFD23F"/><circle class="ny-b b1" cx="18" cy="25" r="1.7" fill="#FF8AE2"/><circle class="ny-b b2" cx="24" cy="28" r="1.7" fill="#FF4D4D"/><circle class="ny-b b3" cx="15" cy="32" r="1.7" fill="#4DB8FF"/><circle class="ny-b b1" cx="23" cy="33" r="1.6" fill="#FFD23F"/></svg>`;
function nyLeft() { const d = Math.max(0, NY_AT - Date.now()), s = Math.floor(d / 1000), p = n => String(n).padStart(2, '0');
  return { d: Math.floor(s / 86400), t: `${p(Math.floor(s % 86400 / 3600))}:${p(Math.floor(s % 3600 / 60))}:${p(s % 60)}` }; }
function nyBar() { const now0 = Date.now(); if (now0 > NY_AT + 3 * 864e5) return '';
  if (now0 >= NY_AT) return `<div class="ny-bar ny-done">${NY_TREE}<b>🎉 Yangi yil muborak! 2027</b></div>`;
  const L = nyLeft();
  return `<div class="ny-bar" role="timer" aria-label="Yangi yilgacha qolgan vaqt">${e3('🎄', 46, 'ny-3d')}<span class="ny-txt"><small>Yangi 2027-yilgacha</small><b class="ny-t">${L.d ? `<span class="ny-d">${L.d} kun</span> ` : ''}<span class="ny-c">${L.t}</span></b></span><span class="ny-snow" aria-hidden="true">${e3('❄️', 28)}</span></div>`; }
setInterval(() => { if (document.hidden) return; const els = document.querySelectorAll('.ny-bar .ny-c'); if (!els.length) return;
  if (Date.now() >= NY_AT) { if (!busy()) render(); return; } const L = nyLeft(); els.forEach(e => { e.textContent = L.t; }); document.querySelectorAll('.ny-bar .ny-d').forEach(e => { e.textContent = L.d + ' kun'; }); }, 1000);
// Mini o'yinlar: Flappy, Tetris, 2048
const GAMES = [
  { k: 'flappy', name: 'Flappy', ico: s => Flappy.birdSVG(s), desc: 'Qushchani quvurlar orasidan uchiring', tag: '@flappy', act: 'sendflappy', open: o => Flappy.open(o) },
  { k: 'tetris', name: 'Tetris', ico: s => Tetris.icon(s), desc: 'Bloklarni joylab, qatorlarni to‘ldiring', tag: '@tetris', act: 'sendtetris', open: o => Tetris.open(o) },
  { k: '2048', name: '2048', ico: s => G2048.icon(s), desc: 'Bir xil sonlarni qo‘shib, 2048 ga yeting', tag: '@2048', act: 'send2048', open: o => G2048.open(o) },
  { k: 'mines', name: 'Mina', ico: s => Mines.icon(s), desc: 'Minalarni topib, qolgan kataklarni oching', tag: '@mines', act: 'sendmines', open: o => Mines.open(o) },
  { k: 'xo', name: 'X/O', ico: s => XO.icon(s), desc: 'Kompyuterga qarshi yoki chatda do‘stingiz bilan', tag: '@xo', act: 'sendxo', open: o => XO.open(o), duo: true }
];
const G3 = { flappy: '🐤', tetris: 'tetris', '2048': '2048', mines: '💣', xo: 'xo' };
const gameOf = u => u && u.system && GAMES.find(g => g.k === u.u);
// O'yinlar reytingi: natija serverga faqat shu haftadagi shaxsiy rekordingizdan oshsa yuboriladi (baza tejaladi)
const LBG = [['flappy', 'Flappy', '🐤'], ['tetris', 'Tetris', '🧱'], ['2048', '2048', '🔢'], ['mines', 'Mina', '💣'], ['xo', 'X/O', '❌⭕']];
const GLB = { rows: null, at: 0, tab: 'week', g: 'flappy', loading: false };
const wkKey = () => { const d = new Date(Date.now() + 5 * 3600e3); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); };
function gsend(g, s) {
  if (!SESSION || !(s > 0)) return; const k = 'lahzam_wk_' + g, wk = wkKey(); let o = {};
  try { o = JSON.parse(localStorage.getItem(k)) || {}; } catch (e) {}
  if (o.wk === wk && o.s >= s) return;
  try { localStorage.setItem(k, JSON.stringify({ wk, s })); } catch (e) {}
  api('act', { method: 'POST', body: { t: 'gscore', game: g, score: Math.floor(s) } }).then(() => { GLB.at = 0; });
}
// ❌⭕ Kompyuterga qarshi g'alaba ham X/O reytingiga qo'shiladi
// 🔢 Eski xato tuzatildi: 2048 dan keyin "Davom etish" bosilgan o'yinlar reytingga yozilmagan edi.
// Telefonda saqlangan eng yaxshi natija bir marta reytingga yuboriladi.
function g48Fix() {
  if (!SESSION) return; let done = null, best = 0, o = {};
  try { done = localStorage.getItem('lz_g48fix'); best = Number(localStorage.getItem('lahzam_2048_best')) || 0; o = JSON.parse(localStorage.getItem('lahzam_wk_2048')) || {}; } catch (e) { return; }
  if (done) return; try { localStorage.setItem('lz_g48fix', '1'); } catch (e) {}
  if (best > (o.s || 0) && o.wk === wkKey()) gsend('2048', best);
}
function xoSyncOld() { // avval qurilmada yig'ilgan g'alabalar bir marta serverga
  if (!SESSION) return; try { if (localStorage.getItem('lahzam_xo_synced')) return; const n = (JSON.parse(localStorage.getItem('lahzam_xo_best')) || {}).w | 0;
    localStorage.setItem('lahzam_xo_synced', '1'); if (n > 0) api('act', { method: 'POST', body: { t: 'xobotsync', n } }).then(() => { GLB.at = 0; }); } catch (e) {}
}
if (window.XO && !XO.__lb) { const o = XO.open; XO.__lb = true; XO.open = opts => o({ ...(opts || {}), onWin: () => { if (SESSION) api('act', { method: 'POST', body: { t: 'xobot', w: (() => { try { return (JSON.parse(localStorage.getItem('lahzam_xo_best')) || {}).w | 0; } catch (e) { return 0; } })() } }).then(r => { GLB.at = 0; if (r.ok && r.counted) toast('🏆 G‘alaba reytingga qo‘shildi'); }); } }); }
[['flappy', 'Flappy'], ['tetris', 'Tetris'], ['2048', 'G2048'], ['mines', 'Mines']].forEach(([k, n]) => { const M = window[n]; if (!M || M.__lb) return; const o = M.open; M.__lb = true; M.open = opts => o({ ...(opts || {}), onEnd: sc => { gsend(k, sc); return opts && opts.onEnd ? opts.onEnd(sc) : null; } }); });
async function loadGLB(force) {
  if (GLB.loading || (!force && GLB.rows && now() - GLB.at < 60e3)) return;
  GLB.loading = true; const r = await api('act', { method: 'POST', body: { t: 'lboard' } }).catch(() => null); GLB.loading = false;
  if (r && r.ok) { GLB.rows = r.rows || []; /* 🔁 v1.86.5: bo‘sh javobda profil cheksiz qayta chizilmasin */ GLB.at = now(); const n = route()[0]; if (n === 'games' || n === 'profile') { const y = scrollY; render(); scrollTo(0, y); } }
}
// 🏅 Profildagi o'yin medallari: har o'yin uchun eng yaxshisi — umrbod top-3, bo'lmasa shu hafta, bo'lmasa o'tgan hafta
// (avval faqat o'tgan hafta ko'rsatilardi — shuning uchun hozirgi 1-o'rindagilar profilida hech narsa chiqmasdi)
const medalsOf = id => LBG.map(([g, name]) => {
  const rs = (GLB.rows || []).filter(r => r.g === g && r.u === id && r.n <= 3), pick = ['all', 'week', 'last'].map(k => rs.find(r => r.k === k)).find(Boolean);
  return pick && { m: ['🥇', '🥈', '🥉'][pick.n - 1], g: name + (pick.k === 'week' ? ' · hafta' : pick.k === 'last' ? ' · o‘tgan hafta' : '') };
}).filter(Boolean);
function lbCard() {
  const u = me(), R = GLB.rows; if (!R) return `<div class="card lb"><b class="lb-h">🏆 Reyting</b><p class="muted" style="margin:8px 0 0"><span class="ld-sf" aria-hidden="true"></span>Yuklanmoqda…</p></div>`;
  const top = R.filter(r => r.g === GLB.g && r.k === GLB.tab && r.n <= 3).sort((a, b) => a.n - b.n), mine = R.find(r => r.g === GLB.g && r.k === GLB.tab && r.u === u.id);
  const unit = GLB.g === 'xo' ? ' g‘alaba' : '';
  const order = [top[1], top[0], top[2]];
  return `<div class="card lb"><div class="row" style="justify-content:space-between;gap:8px"><b class="lb-h">🏆 Reyting</b>
    <div class="lb-tabs"><button class="${GLB.tab === 'week' ? 'on' : ''}" data-act="glbtab" data-id="week">Bu hafta</button><button class="${GLB.tab === 'all' ? 'on' : ''}" data-act="glbtab" data-id="all">Umrbod</button></div></div>
    <div class="lb-games">${LBG.map(([k, n, e]) => `<button class="${GLB.g === k ? 'on' : ''}" data-act="glbgame" data-id="${k}">${e} ${n}</button>`).join('')}</div>
    ${top.length ? `<div class="podium">${order.map((r, i) => { const pl = [2, 1, 3][i]; if (!r) return `<div class="pd p${pl} empty"><span class="pd-m">${['🥈', '🥇', '🥉'][i]}</span><div class="pd-b">—</div></div>`; const w = user(r.u) || { u: '?', name: '?' };
      return `<a href="/@${esc(w.u)}" data-link class="pd p${pl}${r.u === u.id ? ' me' : ''}">${avatar(w, pl === 1 ? 56 : 46)}<span class="pd-m">${['🥈', '🥇', '🥉'][i]}</span><b>${esc(w.name.split(' ')[0])}</b><span class="pd-s">${r.s}${unit}</span><div class="pd-b"></div></a>`; }).join('')}</div>`
      : `<p class="muted" style="text-align:center;margin:18px 0 6px">${GLB.tab === 'week' ? 'Bu hafta hali hech kim o‘ynamadi. Birinchi bo‘ling! 🚀' : 'Hali natija yo‘q.'}</p>`}
    <div class="lb-me">${mine ? `Siz: <b>${mine.n}-o‘rin</b> · ${mine.s}${unit}` : GLB.g === 'xo' ? 'Kompyuterni yoki chatda do‘stingizni @xo bilan yuting' : 'Hali natijangiz yo‘q: o‘ynang va reytingga chiqing!'}</div>
    <p class="muted" style="margin:8px 0 0;font-size:12px;text-align:center">Yakka, chat va guruhlardagi natijalar ham hisoblanadi · haftalik reyting har dushanba yangilanadi · top 3 profilda medal bilan turadi</p></div>`;
}
function gamesPage() {
  const best = k => { try { return +localStorage.getItem({ flappy: 'lahzam_flappy_best', tetris: 'lahzam_tetris_best', '2048': 'lahzam_2048_best', mines: 'lahzam_mines_best' }[k]) || 0; } catch (e) { return 0; } };
  return `<div class="shell">${backBar('O‘yinlar 🎮')}<div class="pad stack">
    ${me() ? lbCard() : ''}
    <p class="muted" style="margin:0">Yakka o‘ynang yoki do‘stlaringizga chatda yuboring: har chat va guruhning o‘z rekordi bo‘ladi 🏆</p>
    ${GAMES.map(g => `<div class="card game-tile">${e3('☁️', 58, 'gt-cl')}<div class="row" style="gap:12px"><span class="gt-3d">${e3(G3[g.k], 78)}</span><span style="flex:1;min-width:0"><b style="font-family:var(--head);font-size:18px;display:block">${g.name}</b><span class="muted" style="font-size:14px">${g.desc}</span>${best(g.k) ? `<span style="display:block;font-size:13px;font-weight:700;color:var(--acc-ink,var(--acc));margin-top:2px">Eng yaxshi natijangiz: ${best(g.k)}</span>` : ''}</span></div>
      <div class="row" style="gap:8px;margin-top:12px"><button class="btn acc" style="flex:1;height:46px;border-radius:999px" data-act="solo" data-id="${g.k}">▶ O‘ynash</button><button class="btn ghost" style="flex:1;height:46px;border-radius:999px" data-act="gamesend" data-id="${g.k}">↗ Yuborish</button></div></div>`).join('')}
  </div></div>`;
}
function bioProblem(v, max = me() && me().star ? 200 : 100) {
  if (v.length > max) return `Bio ko‘pi bilan ${max} belgi`;
  if (v.split('\n').length > 3) return 'Bio ko‘pi bilan 3 qator';
  if (!(me() && me().star) && /(https?:\/\/|www\.|t\.me\/|\b[a-z0-9-]+\.(uz|com|ru|net|org|me|io|link|app)\b)/i.test(v)) return 'Bioga havola qo‘yish ✦ Lahzam+ a’zolari uchun';
  if ((v.replace(/\S*[./]\S*/g, '').match(/\d/g) || []).length >= 9) return 'Bioga telefon raqam yozmang: xavfsizligingiz uchun';
  if (/(.)\1{5,}/u.test(v)) return 'Bir belgini ko‘p takrorlamang';
  return null;
}
const STAR_BUY = 'https://t.me/xarp01';
// ✨ Lahzam+ imkoniyatiga olib borib, o'sha joyni ~1 soniya yoritadi (tanishtiruvdagidek)
function hlFlash(sel, ownUid) {
  let n = 0; const tick = () => { let el = null;
    if (ownUid != null) { const card = [...document.querySelectorAll('.card[data-post]')].find(c => { const p = DB.posts.find(x => x.id === c.dataset.post); return p && p.uid === ownUid; }); el = card && card.querySelector('[data-act="postmenu"]'); }
    else el = document.querySelector(sel);
    if (!el) { if (++n < 15) setTimeout(tick, 120); return; }
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => { el.classList.add('hl-flash'); setTimeout(() => el.classList.remove('hl-flash'), 1300); }, 280); };
  setTimeout(tick, 200);
}
/* 💰 Narx psixologiyasi: yillik tarif birinchi (langar), oylik narxga nisbatan tejash, kunlik narx, real a'zolar soni */
const PLUS_PLANS = [{ t: '1 oy', m: 1, p: 7000, sub: 'birinchi oy 5 000' }, { t: '3 oy', m: 3, p: 18000 }, { t: '6 oy', m: 6, p: 33000 }, { t: '1 yil', m: 12, p: 60000 }];
function plusPrices(u, active, until) {
  const base = PLUS_PLANS[0].p, Y = PLUS_PLANS[3], yFull = base * 12, ySave = yFull - Y.p, perDay = Math.round(Y.p / 365);
  const members = (DB.users || []).filter(x => x.star && !x.owner && !x.system).length;
  const left = active && until ? Math.ceil((new Date(until).getTime() - Date.now()) / 864e5) : 0;
  const small = PLUS_PLANS.slice(0, 3).map(x => { const full = base * x.m, off = Math.round((1 - x.p / full) * 100);
    return `<div class="card plan"><span class="muted">${x.t}</span>${off > 0 ? `<s class="plan-old">${som(full)}</s>` : ''}<b>${som(x.p)}</b><span class="muted" style="font-size:12.5px">${x.sub || 'oyiga ' + som(Math.round(x.p / x.m))}</span>${off > 0 ? `<span class="plan-off">−${off}%</span>` : ''}</div>`; }).join('');
  return `${left > 0 && left <= 7 && !isOwnerSession() ? `<div class="card plus-left">⏳ <b>Lahzam+ ${left} kundan keyin tugaydi.</b> Imkoniyatlaringiz saqlanib qolishi uchun hozir uzaytiring.</div>` : ''}
    <div class="card plan-year"><span class="badge-best">Eng foydali</span>
      <span class="muted">1 yil</span><div class="row" style="gap:10px;align-items:baseline;justify-content:center"><s class="plan-old">${som(yFull)}</s><b>${som(Y.p)}</b></div>
      <span class="plan-save">🎉 ${som(ySave)} tejaysiz · −${Math.round(ySave / yFull * 100)}%</span>
      <span class="muted" style="font-size:13px">kuniga atigi ~${perDay} so‘m · oyiga ${som(Math.round(Y.p / 12))}</span></div>
    <div class="plans3">${small}</div>
    ${members >= 5 ? `<p class="muted" style="margin:0;font-size:13.5px;text-align:center">🌟 ${members} kishi allaqachon Lahzam+ a’zosi</p>` : ''}`;
}
// ✦ Lahzam+ boshqaruvi: a'zolar uchun hammasi bir joyda — holat, jonli ko'rinish, 3 qadamli sozlash, imkoniyatlar qayerdaligi
function plusHub(u, until) {
  const S = SESSION || {}, owner = isOwnerSession(), left = until && !owner ? Math.max(0, Math.ceil((new Date(until).getTime() - Date.now()) / 864e5)) : null;
  let acc = ''; try { acc = localStorage.getItem('lz_acc') || ''; } catch (e) {}
  const steps = [['Nametag rangini tanlang', !!S.starColor, 'set-nametag'], ['Profil muqovasini qo‘ying', !!S.cover, 'set-cover'], ['Ilova rangini tanlang', !!acc, 'set-acc']], done = steps.filter(x => x[1]).length;
  const pv = { ...u, starColor: S.starColor || u.starColor || 'tilla' };
  const W = (ico, t, where, to) => `<button class="li perk-go ph-perk" style="width:100%;text-align:left" data-act="plusgo" data-to="${to}"><span class="perk-i">${e3(ico, 34)}</span><span style="flex:1;min-width:0"><b>${t}</b><span class="muted ph-where">📍 ${where}</span></span><span class="ph-show">Ko‘rsat ›</span></button>`;
  return `<div class="shell">${backBar('✦ Lahzam+ boshqaruvi')}<div class="pad stack">
    <div class="card ph-status"><span class="ph-st-ic ph-3d">${e3('yulduz', 54)}</span><span style="flex:1;min-width:0"><b>Lahzam+ faol</b><span class="ph-st-s">${owner ? 'Cheksiz' : left != null ? `${uzDate(new Date(until).getTime(), true)} gacha · <b>${left} kun</b> qoldi` : 'Faol'}</span>${left != null ? `<i class="ph-bar"><em style="width:${Math.min(100, Math.round(left / 30 * 100))}%"></em></i>` : ''}</span><a class="btn ph-ext" href="${PLUS_BUY}" target="_blank" rel="noopener">Uzaytirish</a></div>
    <div class="card ph-prev"><div class="ph-cover" style="${coverCss(S.cover) || 'background:linear-gradient(135deg,#2a2a2a,#121212)'}"></div><div class="ph-who">${avatar(u, 64)}<span style="min-width:0"><span class="ph-nm">${NM0(pv, true)}</span><span class="muted" style="display:block">@${esc(u.u)}</span></span></div><p class="muted ph-prev-t">👀 Boshqalar profilingizni shunday ko‘radi — pastda tanlaganingiz shu yerda darhol ko‘rinadi</p></div>
    ${done < 3 ? `<div class="card ph-steps"><b>🚀 Lahzam+ ni 3 qadamda sozlang · ${done}/3</b>${steps.map(([t, ok, id], i) => `<button class="ph-step${ok ? ' ok' : ''}" data-act="phjump" data-id="${id}"><span class="ph-n">${ok ? '✓' : i + 1}</span><span style="flex:1;text-align:left">${t}</span>${ok ? '' : '<span class="ph-show">Tanlash ›</span>'}</button>`).join('')}</div>` : ''}
    <nav class="seg ph-tabs" aria-label="Bo‘limlar"><button data-act="phjump" data-id="ph-look">🎨 Ko‘rinish</button><button data-act="phjump" data-id="set-hide">🔒 Maxfiylik</button><button data-act="phjump" data-id="ph-where">⚡ Qayerda?</button></nav>
    <div id="ph-look">${starSettings(u)}</div>
    <h3 class="set-h" id="ph-where">⚡ Imkoniyatlar qayerda?</h3>
    <p class="muted" style="margin:-4px 0 0;font-size:14px">«Ko‘rsat»ni bossangiz — o‘sha joyga olib borib, tugmani yoritib beraman.</p>
    <div class="card" style="padding:4px 16px">
      ${W('🚀', 'Boost — postni tepaga chiqarish', 'Postingiz ⋯ menyusi → Boost (kuniga 1 marta, 1 soat)', 'boost')}
      ${W('😎', 'Maxsus stikerlar', 'Chat → pastdagi 🎨 tugma → Lahzam+ stikerlari', 'stk')}
      ${W('⏳', 'Yo‘qoladigan xabarlar', 'Shaxsiy chat → tepadagi ⏳ tugma', 'vanish')}
      ${W('🖼', '2 ta rasm va uzun post', 'Post yozish oynasi → «Rasm» → 2 ta rasmni birga tanlang', 'post')}
      ${W('⏳', 'Kuniga 8 ta Lahza', 'Ochiq maydon → tepadagi Lahza doirasi', 'lahza')}
      ${W('🔁', 'Lahzani qayta olish', 'Lahza suratga olinayotganda «Qayta olish»', 'lv')}
      ${W('🔗', 'Bio’da havola', 'Profil → Tahrirlash → Bio', 'bio')}
      ${W('👥', 'Ikkinchi akkaunt', 'Profil tugmasini bosib turing (kompyuterda o‘ng tugma)', 'acc2')}
      ${W('🔒', 'Faqat Gmail bilan kirish', 'Sozlamalar → Akkaunt', 'gonly')}
      ${W('🎁', 'Sovg‘alar', 'Sovg‘alar sahifasi', 'gifts')}</div>
    <p class="muted" style="margin:0;font-size:13px;text-align:center">😍 3 ta reaksiya va 🔗 ishlaydigan havolalar o‘zi ishlaydi — hech narsa yoqish shart emas.</p>
    ${plusPrices(u, true, until)}
    <a class="btn acc full" style="height:54px;border-radius:999px;font-size:16px" href="${PLUS_BUY}" target="_blank" rel="noopener">Muddatni uzaytirish · Telegram</a>
  </div></div>`;
}
function starPage() {
  const u = me(), active = u && u.star, until = SESSION && SESSION.starUntil;
  if (active) return plusHub(u, until);
  if (!DESK.matches) return starPageM(u);
  const perk = (ico, t, d, to) => active && to ? `<button class="li perk-go" style="width:100%;text-align:left" data-act="plusgo" data-to="${to}"><span class="perk-i">${e3(ico, 34)}</span><span style="flex:1"><b>${t}</b><span class="muted" style="display:block;font-size:14px">${d}</span></span>›</button>` : `<div class="li"><span class="perk-i">${e3(ico, 34)}</span><span style="flex:1"><b>${t}</b><span class="muted" style="display:block;font-size:14px">${d}</span></span></div>`;
  const plan = (t, pr, sub, best) => `<div class="card plan${best ? ' best' : ''}">${best ? `<span class="badge-best">${best}</span>` : ''}<span class="muted">${t}</span><b>${pr}</b><span class="muted" style="font-size:13px">${sub}</span></div>`;
  return `<div class="shell">${backBar('✦ Lahzam+')}<div class="pad stack">
    <div class="card star-hero"><div class="star-big orb">${e3('yulduz', 150)}</div>
      <b style="font-family:var(--head);font-size:26px;display:block">Lahzam+</b>
      <span style="opacity:.85">Lahzam’dan ko‘proq foydalaning</span>
      ${active ? `<span class="tag" style="margin-top:10px;background:#fff;color:#121212">Faol${until && !isOwnerSession() ? ` · ${uzDate(new Date(until).getTime(), true)} gacha` : ''}</span>` : ''}</div>
    ${active ? '<p class="muted" style="margin:0;font-size:14px;text-align:center">👇 Imkoniyatni bosing: o‘sha joyga olib boraman</p>' : ''}
    <div class="card" style="padding:4px 16px">
            ${perk('🎨', 'Ilova rangi va chat foni', '7 xil rang va 7 xil chat foni: Sozlamalarda', 'acc')}
      ${perk('😎', 'Maxsus stikerlar', 'Tilla Lahzam+ stikerlari: MashaAlloh, Barakalla, Bomba va boshqalar', 'stk')}
      ${perk('⚡', 'Boost', 'Postingizni kuniga bir marta 1 soat Ochiq maydon tepasiga chiqaring', 'boost')}
      ${perk('🖼', '2 ta rasm', 'Bitta postga ikkita rasm', 'post')}
      ${perk('😍', '3 ta reaksiya', 'Bitta xabarga 3 tagacha reaksiya qo‘ying')}
      ${perk('🔒', 'Faqat Gmail bilan kirish', 'Parol bilan kirishni o‘chirib, akkauntni qo‘shimcha himoyalang', 'gonly')}
      ${perk('🔔', 'Yo‘qoladigan xabarlar', 'Shaxsiy chatda xabarlar 24 soatdan keyin o‘chadi', 'vanish')}
      ${perk('🔁', 'Lahzani qayta olish', 'Lahza vaqtida suratni bir marta qayta olasiz', 'lv')}
      ${perk('🔗', 'Bio’da havola', 'Telegram kanal, Instagram yoki saytingiz havolasi profilingizda bosiladigan bo‘ladi', 'bio')}
      ${perk('🌈', 'Rangli nametag', 'Ismingiz atrofida aylanadigan ramka, 5 xil rangdan tanlaysiz', 'nametag')}
      ${perk('💎', 'Profil muqovasi', '10 xil gradient va 10 xil naqsh', 'cover')}
      ${perk('⏳', 'Kuniga 8 ta Lahza', 'Oddiy akkauntda kuniga 1 ta, Lahzam+ bilan 8 tagacha', 'lahza')}
      ${perk('👥', 'Ikkinchi akkaunt', 'Ikki akkaunt orasida bir bosishda o‘tish', 'acc2')}
      ${perk('🔤', '3 harfli username', 'Username’ni oyiga bir marta almashtirish', 'chun')}
      ${perk('✏️', 'Uzun postlar', '1500 belgigacha post va 200 belgigacha bio', 'post')}
      ${perk('👻', 'Ko‘rinmas rejim', 'Onlayn holat va oxirgi kirgan vaqtni yashirish', 'hide')}
      ${perk('📌', 'Postni qadash va statistika', 'Eng yaxshi post profil tepasida, 14 kunlik statistika', 'stats')}
      ${perk('🔗', 'Ishlaydigan havolalar', 'Post, javob va chatda yozgan havolangiz bosiladigan bo‘ladi')}</div>
    ${u && (u.inv || 0) < INV_GOAL ? `<button class="card inv-plus" data-act="invite"><span style="font-size:28px">🎁</span><span style="flex:1;text-align:left"><b>1 hafta Lahzam+ bepul</b><span class="muted" style="display:block">3 do‘stingizni taklif qiling · ${u.inv || 0}/${INV_GOAL}</span></span>›</button>` : ''}
    ${plusPrices(u, active, until)}
    <p class="muted" style="margin:0;font-size:13px;text-align:center">⭐ Yulduz a’zolari Lahzam+ ga avtomatik o‘tdi: qolgan muddatingiz saqlanadi.</p>
    <a class="btn acc full" style="height:54px;border-radius:999px;font-size:16px" href="${PLUS_BUY}" target="_blank" rel="noopener">${active ? 'Muddatni uzaytirish' : '✦ Lahzam+ olish'} · Telegram</a>
    <p class="muted" style="margin:0;font-size:13px;text-align:center">Telegram’da ${u ? `<b>@${esc(u.u)}</b>` : 'username’ingizni'} va tarifni yozing. To‘lovdan keyin Lahzam+ akkauntingizda yoqiladi. To‘lov qaytarilmaydi (<a href="/shartlar" data-link>shartlar</a>).</p>
  </div></div>`;
}
// 📱 v1.87: Lahzam+ sahifasi (telefon, maketdagidek): katta to'q sariq plyus, imkoniyatlar ro'yxati, "Obuna bo'lish"
const PLUS3D = `<svg class="pl3d" viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="plg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFB27A"/><stop offset=".45" stop-color="#FF6A1A"/><stop offset="1" stop-color="#C2410C"/></linearGradient><linearGradient id="pls" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient><radialGradient id="plr" cx=".5" cy=".55" r=".55"><stop offset="0" stop-color="#FF6A1A" stop-opacity=".55"/><stop offset="1" stop-color="#FF6A1A" stop-opacity="0"/></radialGradient></defs><circle cx="100" cy="108" r="96" fill="url(#plr)"/><path d="M78 28h44a8 8 0 0 1 8 8v34h34a8 8 0 0 1 8 8v44a8 8 0 0 1-8 8h-34v34a8 8 0 0 1-8 8H78a8 8 0 0 1-8-8v-34H36a8 8 0 0 1-8-8V78a8 8 0 0 1 8-8h34V36a8 8 0 0 1 8-8z" fill="#8A2C0A" transform="translate(6 8)"/><path d="M78 28h44a8 8 0 0 1 8 8v34h34a8 8 0 0 1 8 8v44a8 8 0 0 1-8 8h-34v34a8 8 0 0 1-8 8H78a8 8 0 0 1-8-8v-34H36a8 8 0 0 1-8-8V78a8 8 0 0 1 8-8h34V36a8 8 0 0 1 8-8z" fill="url(#plg)"/><path d="M80 34h40a5 5 0 0 1 5 5v36h36a5 5 0 0 1 5 5v14H34V80a5 5 0 0 1 5-5h36V39a5 5 0 0 1 5-5z" fill="url(#pls)"/></svg>`;
const PI = { crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>', img: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>', smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>', up: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', img2: '<rect x="3" y="6" width="13" height="13" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v11"/>', heart: '<path d="M12 20s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9z"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4L12 5.6"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>', tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="7.5" r="1.5"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>', pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', eye: '<path d="M3 3l18 18M10.6 6.2A9.8 9.8 0 0 1 21.5 12a12 12 0 0 1-3 3.6M6.5 7.5A12 12 0 0 0 2.5 12s3.5 7 9.5 7a9.6 9.6 0 0 0 4-.9"/>', pin: '<path d="M12 21v-6M7 4h10l-1.5 6 3.5 3H5l3.5-3z"/>', bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>' };
function starPageM(u) {
  const row = (ic, t, d) => `<div class="pl-row"><svg class="pl-ic" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PI[ic]}</svg><span class="pl-tx"><b>${t}</b><small>${d}</small></span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="pl-ch"><path d="m9 6 6 6-6 6"/></svg></div>`;
  return `<div class="shell pl2"><header class="pl2-top"><button class="ibtn" data-act="back" aria-label="Orqaga">${I.back}</button></header>
    <div class="pl2-hero"><h1>LAHZAM<span>+</span></h1>${PLUS3D}<p>LAHZAM tajribasini yanada kengaytiring.</p></div>
    <div class="pl2-list">
      ${row('crown', 'Maxsus mavzular', 'Ilova rangi: 7 xil rang, rangli nametag va profil muqovasi')}
      ${row('img', 'Chat fonlari', 'Suhbatlaringizga o‘ziga xos ko‘rinish')}
      ${row('smile', 'Maxsus stikerlar', 'Eksklyuziv stiker to‘plamlari')}
      ${row('up', 'Postni ko‘tarish', 'Postlaringiz ko‘proq odamlarga yetadi (Boost)')}
      ${row('clock', 'Yo‘qoladigan xabarlar', 'Belgilangan vaqtdan so‘ng avtomatik o‘chadi')}
      <details class="pl2-more"><summary>Yana 12 ta imkoniyat</summary>
      ${row('img2', '2 ta rasm', 'Bitta postga ikkita rasm')}${row('heart', '3 ta reaksiya', 'Bitta xabarga 3 tagacha reaksiya')}${row('lock', 'Faqat Gmail bilan kirish', 'Akkauntni qo‘shimcha himoyalang')}
      ${row('cam', 'Lahzani qayta olish', 'Lahza vaqtida suratni bir marta qayta olasiz')}${row('link', 'Bio’da havola', 'Kanal yoki saytingiz havolasi bosiladi')}${row('bolt', 'Kuniga 8 ta Lahza', 'Oddiy akkauntda kuniga 1 ta')}
      ${row('users', 'Ikkinchi akkaunt', 'Bir bosishda o‘tish')}${row('tag', '3 harfli username', 'Oyiga bir marta almashtirish')}${row('pen', 'Uzun postlar', '1500 belgigacha post va 200 belgigacha bio')}
      ${row('eye', 'Ko‘rinmas rejim', 'Onlayn holatni yashirish')}${row('pin', 'Postni qadash va statistika', 'Eng yaxshi post profil tepasida')}${row('link', 'Ishlaydigan havolalar', 'Post va chatdagi havolalar bosiladi')}</details>
    </div>
    <div class="pad stack" style="padding-top:6px">${plusPrices(u, false, null)}
      <a class="btn acc full pl2-buy" href="${PLUS_BUY}" target="_blank" rel="noopener">Obuna bo‘lish</a>
      <a class="pl2-gift" href="${PLUS_BUY}" target="_blank" rel="noopener"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1.5S9 8 12 8zm0 0c2-4 6-4 6-1.5S15 8 12 8z"/></svg>Do‘stga sovg‘a qilish</a>
      <p class="muted" style="margin:0;font-size:12.5px;text-align:center">Telegram’da ${u ? `<b>@${esc(u.u)}</b>` : 'username’ingizni'} va tarifni yozing (do‘stga bo‘lsa — uning username’ini). To‘lov qaytarilmaydi (<a href="/shartlar" data-link>shartlar</a>).</p>
      ${u && (u.inv || 0) < INV_GOAL ? `<button class="card inv-plus" data-act="invite"><span style="font-size:28px">🎁</span><span style="flex:1;text-align:left"><b>1 hafta Lahzam+ bepul</b><span class="muted" style="display:block">3 do‘stingizni taklif qiling · ${u.inv || 0}/${INV_GOAL}</span></span>›</button>` : ''}
    </div>${u ? dock('') : ''}</div>`;
}
// Bepul foydalanuvchilar uchun: Sozlamalar tepasida jonli Yulduz kartasi
function starPromo() {
  const big = STAR_I.replace('width="13" height="13"', 'width="40" height="40"').replace('class="star-i"', 'class="sp-star"');
  return `<a href="/plus" data-link class="sp-card" aria-label="Lahzam+ haqida">
    <span class="sp-shine" aria-hidden="true"></span><span class="sp-dot d1" aria-hidden="true">✦</span><span class="sp-dot d2" aria-hidden="true">✦</span><span class="sp-dot d3" aria-hidden="true">✦</span><span class="sp-dot d4" aria-hidden="true">✦</span>
    <span class="sp-ico">${big}</span>
    <span style="flex:1;min-width:0"><b class="sp-t">Lahzam+</b><span class="sp-s">Boost, 2 ta rasm, ilova rangi, maxsus stikerlar va boshqalar</span><span class="sp-p">oyiga 8 300 so‘mdan</span></span>
    <span class="sp-go">›</span></a>`;
}
/* 🎁 Kolleksion sovg'alar: do'kon, sovg'a oynasi (sekin aylanadi), profil vitrinasi. Ma'lumot faqat ochilganda yuklanadi (sync'da emas) */
const GIFTS = {
  humo: { n: 'Humo qushi', total: 10, base: 55000, r: 'afsonaviy' },
  toj: { n: 'Tilla toj', total: 25, base: 40000, r: 'afsonaviy' },
  olmos: { n: 'Olmos', total: 50, base: 30000, r: 'noyob', models: ['kok', 'oq', 'pushti'] },
  tuzuk: { n: 'Tilla uzuk', total: 100, base: 30000, r: 'noyob', anim: true },
  hilol: { n: 'Hilol', total: 100, base: 25000, r: 'noyob' },
  quzuk: { n: 'Qora uzuk', total: 150, base: 20000, r: 'kamyob' },
  tasbeh: { n: 'Tasbeh', total: 150, base: 15000, r: 'kamyob' },
  kuzuk: { n: 'Kumush uzuk', total: 200, base: 15000, r: 'kamyob' },
  kepka: { n: 'Kepka', total: 50, base: 12000, r: 'kamyob', models: ['kok', 'oq', 'qora'] },
  btc: { n: 'Bitcoin', total: 10, base: 10000, r: 'noyob', fixed: true },
  gramcoin: { n: 'Gramcoin', total: 10, base: 5000, r: 'noyob', fixed: true },
  ferz: { n: 'Ferz', total: 1, base: 0, r: 'yagona', special: true },
  xlop: { n: 'Oltin xlopushka', total: 1, base: 0, r: 'yagona', special: true, why: '🎬 Lahzamdagi birinchi reel uchun' },
};
const GIFT_MODEL_N = { kok: 'Ko‘k', oq: 'Oq', pushti: 'Pushti', qora: 'Qora' };
const GIFT_R = { afsonaviy: 'Afsonaviy', noyob: 'Noyob', kamyob: 'Kamyob', yagona: '👑 Yagona' };
const GIFT_GLOW = { humo: '#2E3B55', toj: '#4A3612', olmos: '#12324A', tuzuk: '#4A3612', hilol: '#12352F', quzuk: '#262433', tasbeh: '#3A2216', kuzuk: '#2A313B', kepka: '#1C2A44', btc: '#5A3508', gramcoin: '#0B2E66', ferz: '#8A5E12', xlop: '#5A420E' };
const GIFT_LAUNCH_END = Date.parse('2026-12-06T19:00:00+05:00'), GIFT_SENDS = 3;
const PLUS_BUY = 'https://t.me/xarp01';
function giftPrice(kind, sold, plus) {
  const g = GIFTS[kind]; if (!g) return 0;
  if (g.special) return 0;
  return 5000; // 💸 hamma sovg'a bir xil narxda (serverdagi GIFT_FLAT bilan bir xil)
  if (g.fixed) return Math.round(g.base * (plus ? .9 : 1) / 1000) * 1000;
  let p = g.base * (1 + Math.min(3, Math.floor(sold / (g.total / 4))) / 6);
  if (Date.now() < GIFT_LAUNCH_END) p *= 0.8;
  if (plus) p *= 0.9;
  return Math.round(p / 1000) * 1000;
}
const giftImg = (k, m) => `/gifts/${k}${GIFTS[k] && GIFTS[k].models ? '-' + (m || GIFTS[k].models[0]) : ''}.webp`;
const giftArt = (k, m, size, cls = '') => GIFTS[k] && size > 120 ? `<img class="g-art ${cls}" src="${giftImg(k, m).replace('.webp', '-anim.webp')}" alt="${esc(GIFTS[k].n)}" width="${size}" height="${size}">` : `<img class="g-art ${size > 120 ? 'g-sway' : ''} ${cls}" src="${giftImg(k, m)}" alt="${esc(GIFTS[k] ? GIFTS[k].n : '')}" width="${size}" height="${size}" loading="lazy">`;
const som = n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' so‘m';
let GSHOP = null; const GOWN = {};
function loadShop(force) {
  if (GSHOP && !force && Date.now() - GSHOP.at < 60000) return;
  GSHOP = GSHOP || { sold: {}, at: 0, loading: true };
  api('act', { method: 'POST', body: { t: 'gifts' } }).then(r => { GSHOP = { sold: r.ok ? r.sold : {}, at: Date.now() }; if (route()[0] === 'shop') render(); });
}
function loadGifts(uid, force) {
  const c = GOWN[uid]; if (c && !force && Date.now() - c.at < 60000) return c;
  if (!c || !c.loading) { GOWN[uid] = Object.assign(c || { list: [] }, { loading: true });
    api('act', { method: 'POST', body: { t: 'gifts', uid } }).then(r => { GOWN[uid] = { list: r.ok ? r.list : [], at: Date.now() }; if (r.ok) GSHOP = { sold: r.sold, at: Date.now() }; const rt = route(); if (rt[0] === 'profile') { const y = scrollY; render(); scrollTo(0, y); } }); }
  return GOWN[uid];
}
function shopPage() {
  const u = me(), plus = !!(u && u.star); loadShop();
  const launch = Date.now() < GIFT_LAUNCH_END;
  const card = k => { const g = GIFTS[k], sold = (GSHOP.sold || {})[k] || 0, left = g.total - sold, p = giftPrice(k, sold, plus), full = g.fixed ? g.base : Math.round(g.base * (1 + Math.min(3, Math.floor(sold / (g.total / 4))) / 6) / 1000) * 1000;
    return `<button class="g-card" data-act="giftshop" data-id="${k}" style="--glow:${GIFT_GLOW[k]}">${giftArt(k, '', 110)}
      <b>${esc(g.n)}</b><span class="g-r r-${g.r}">${GIFT_R[g.r]}</span>
      <span class="g-p">${left > 0 ? `${p < full ? `<s>${som(full).replace(' so‘m', '')}</s> ` : ''}${som(p)}` : 'Tugagan'}</span><span class="muted g-left">qoldi ${left} / ${g.total}</span></button>`; };
  return `<div class="shell">${backBar('🎁 Sovg‘alar', 'Kolleksion, soni cheklangan')}<div class="pad stack">
    ${launch ? `<div class="card g-banner">🔥 <b>Ilk hafta: hamma sovg‘alar 20% arzon</b><span class="muted" style="display:block;font-size:13px">${uzDate(GIFT_LAUNCH_END, true)} gacha</span></div>` : ''}
    <div class="card g-banner">💸 <b>Hamma sovg‘alar bir xil narxda: 5 000 so‘m</b></div>
    <div class="g-grid">${Object.keys(GIFTS).filter(k => !GIFTS[k].special).map(card).join('')}</div>
    <p class="muted" style="margin:0;font-size:13px;text-align:center">Sovg‘ani 3 marta jo‘natish mumkin, keyin oxirgi egasida umrbod qoladi.</p>
    <div class="card g-order"><b>✨ O‘zingizga maxsus sovg‘a kerakmi?</b><span class="muted">Ismingiz yozilgan yoki o‘zingiz o‘ylagan sovg‘ani buyurtma qiling</span><a class="btn acc full" href="https://t.me/xarp01" target="_blank" rel="noopener">📩 Zakaz qilish</a></div></div></div>`;
}
function giftShopSheet(k, model) {
  const g = GIFTS[k]; if (!g) return; const u = me(), plus = !!(u && u.star), sold = (GSHOP && GSHOP.sold && GSHOP.sold[k]) || 0, left = g.total - sold, p = giftPrice(k, sold, plus), m = model || (g.models ? g.models[0] : '');
  const txt = f => encodeURIComponent(`Assalomu alaykum! Lahzam'da ${g.n}${m ? ' (' + GIFT_MODEL_N[m] + ')' : ''} sovg‘asini ${f} olmoqchiman. Narxi: ${som(p)}. Username: @${u ? u.u : ''}`);
  sheet(`<div class="g-sheet" style="--glow:${GIFT_GLOW[k]}"><div class="g-stage">${giftArt(k, m, 240)}</div>
    <h2 style="padding:0;text-align:center">${esc(g.n)}</h2>
    <div class="row" style="justify-content:center;gap:8px"><span class="g-r r-${g.r}">${GIFT_R[g.r]}</span><span class="tag">${g.total} tadan · qoldi ${left}</span></div>
    ${g.models ? `<div class="row" style="justify-content:center;gap:8px;margin-top:12px">${g.models.map(x => `<button class="g-model${x === m ? ' on' : ''}" data-act="giftshop" data-id="${k}" data-m="${x}" aria-label="${GIFT_MODEL_N[x]}"><img src="${giftImg(k, x)}" alt="" width="44" height="44"></button>`).join('')}</div>` : ''}
    <div class="card" style="margin:14px 0 0;padding:2px 16px">
      <div class="li"><span class="muted" style="flex:1">Narxi</span><b>${som(p)}</b></div>
      <div class="li"><span class="muted" style="flex:1">Jo‘natish</span><b>3 martagacha</b></div></div>
    ${left > 0 ? (u ? `<a class="btn acc full" style="margin-top:14px;height:52px" href="${PLUS_BUY}?text=${txt('o‘zim uchun')}" target="_blank" rel="noopener">Sotib olish · ${som(p)}</a>
      <a class="btn ghost full" style="margin-top:8px" href="${PLUS_BUY}?text=${txt('do‘stimga sovg‘a qilish uchun')}" target="_blank" rel="noopener">🎁 Do‘stga sovg‘a qilish</a>
      <p class="muted" style="margin:10px 0 0;font-size:13px;text-align:center">To‘lov @xarp01 orqali. To‘lovdan keyin sovg‘a profilingizga qo‘shiladi.</p>` : '<a href="/kirish" data-link class="btn acc full" style="margin-top:14px">Kirish</a>') : '<div class="card muted" style="margin-top:14px;text-align:center">Bu sovg‘a tugagan</div>'}</div>`);
}
function giftOwnSheet(uid, id) {
  const c = GOWN[uid], x = c && c.list.find(y => y.id === +id); if (!x) return; const g = GIFTS[x.k] || { n: 'Sovg‘a', total: 0, r: 'kamyob' };
  const owner = user(uid), u = me(), mine = u && u.id === uid, left = GIFT_SENDS - x.sends;
  const row = (l, v) => `<div class="li"><span class="muted" style="flex:1">${l}</span><b>${v}</b></div>`;
  const dots = [0, 1, 2].map(i => `<i class="${i < x.sends ? 'on' : ''}"></i>`).join('');
  sheet(`<div class="g-sheet${g.special ? ' g-special' : ''}" style="--glow:${GIFT_GLOW[x.k] || '#333'}"><div class="g-stage">${giftArt(x.k, x.m, 240)}</div>
    <h2 style="padding:0;text-align:center">${esc(g.n)} <span class="muted">#${x.s}</span></h2>
    <div class="row" style="justify-content:center;gap:8px"><span class="g-r r-${g.r}">${GIFT_R[g.r]}</span><span class="tag">${g.special ? 'Dunyoda bitta · №1/1' : g.total + ' tadan biri'}</span>${x.m ? `<span class="tag">${GIFT_MODEL_N[x.m]}</span>` : ''}</div>${g.why ? `<p style="text-align:center;margin:10px 0 0;font-weight:700">${esc(g.why)}</p>` : ''}
    <div class="card" style="margin:14px 0 0;padding:2px 16px">
      ${row('Egasi', owner ? `<a href="/@${esc(owner.u)}" data-link>@${esc(owner.u)}</a>` : '—')}
      ${row('Sovg‘a qildi', x.giver ? `<a href="/@${esc(x.giver)}" data-link>@${esc(x.giver)}</a>` : g.special ? 'Lahzam jamoasi' : 'Lahzam do‘koni')}
      ${mine ? row('Jo‘natildi', `<span class="g-dots">${dots}</span> ${x.sends} / ${GIFT_SENDS}`) : ''}
      ${row('Sana', uzDate(x.t, true))}</div>
    ${mine ? (g.special ? '<p class="muted" style="margin:14px 0 0;text-align:center">👑 Maxsus siz uchun yasalgan — umrbod sizda qoladi</p>' : left > 0 ? `<button class="btn acc full" style="margin-top:14px;height:52px" data-act="giftsendask" data-id="${x.id}">Do‘stga jo‘natish · ${left} ta qoldi</button>` : '<p class="muted" style="margin:14px 0 0;text-align:center">🔒 3 marta jo‘natilgan: sovg‘a sizda umrbod qoladi</p>') : `<button class="btn ghost full" style="margin-top:14px" data-act="giftshop" data-id="${x.k}">🎁 Menga ham shunday sovg‘a</button>`}</div>`);
}
const GIFT_LIGHT = { xlop: '#FFD86B', btc: '#FFA51F', gramcoin: '#3C9BFF', ferz: '#FFE08A', humo: '#9EC5FF', toj: '#FFC94D', tuzuk: '#FFC94D', hilol: '#5FE3C8', quzuk: '#B49CFF', tasbeh: '#FF9A5A', kuzuk: '#DDE6F2', 'olmos-kok': '#4FA3FF', 'olmos-oq': '#E6F4FF', 'olmos-pushti': '#FF7EB6', 'kepka-kok': '#4F8BFF', 'kepka-oq': '#FFFFFF', 'kepka-qora': '#9A9AA6' };
const giftLight = x => GIFT_LIGHT[x.k + (x.m ? '-' + x.m : '')] || GIFT_LIGHT[x.k] || '#FFD36B';
// 🎁 Profil muqovasida: Telegram kabi avatar atrofida yonib, sekin suzib turadi (eng ko'pi 6 ta; qolgani bio ostida)
const GSLOT = [[-102, 142, 56], [102, 142, 56], [-158, 104, 42], [158, 104, 42], [-160, 164, 34], [160, 164, 34]];
function giftCover(p) {
  if (!me()) return ''; const c = loadGifts(p.id); if (!c || !c.list || !c.list.length) return '';
  const mine = me().id === p.id;
  return `<div class="g-cover${mine ? ' mine' : ''}" aria-label="Sovg‘alar">${c.list.slice(0, 6).map((x, i) => { let [dx, y, sz] = GSLOT[i]; if (x.cx != null && x.cy != null) { dx = x.cx; y = x.cy; }
    return `<button class="g-cv s${i + 1}"${GIFTS[x.k] && GIFTS[x.k].special ? ' data-sp' : ''} style="left:calc(50% + ${dx}px - ${sz / 2}px);top:${y - sz / 2}px;width:${sz}px;height:${sz}px;--gl:${giftLight(x)};animation-delay:${-i * .9}s" data-act="giftown" data-u="${p.id}" data-id="${x.id}" data-sz="${sz}" aria-label="${esc((GIFTS[x.k] || {}).n || 'Sovg‘a')} #${x.s}"><img src="${giftImg(x.k, x.m)}" alt="" width="${sz}" height="${sz}" draggable="false"></button>`; }).join('')}</div>`;
}
// 🎁 Muqovadagi sovg'ani bosib turib (0,4 s) istalgan joyga surib qo'yasiz — joyi saqlanadi (faqat o'z profilingizda)
(() => {
  let D = null, LP = 0, SUP = false;
  document.addEventListener('pointerdown', e => {
    let b = e.target.closest && e.target.closest('.g-cover.mine .g-cv'); if (!b) return;
    const x0 = e.clientX, y0 = e.clientY; clearTimeout(LP);
    const gid = b.dataset.id;
    LP = setTimeout(() => {
      if (!b.isConnected) b = document.querySelector(`.g-cover.mine .g-cv[data-id="${gid}"]`); if (!b) return;
      const cov = b.closest('.g-cover'), r = cov.getBoundingClientRect(), k = cov.offsetWidth / (r.width || 1), br = b.getBoundingClientRect();
      D = { b, cov, k, ox: (x0 - br.left) * k, oy: (y0 - br.top) * k, moved: false }; b.classList.add('drag'); cov.classList.add('editing'); navigator.vibrate && navigator.vibrate(12);
      try { b.setPointerCapture(e.pointerId); } catch (er) {}
    }, 400);
    b._mv = ev => { if (!D && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) clearTimeout(LP); };
  }, true);
  document.addEventListener('pointermove', e => {
    const b = e.target.closest && e.target.closest('.g-cv'); if (b && b._mv) b._mv(e);
    if (!D) return; e.preventDefault(); D.moved = true;
    if (!D.b.isConnected) { const nb = document.querySelector(`.g-cover.mine .g-cv[data-id="${D.b.dataset.id}"]`); if (!nb) return; nb.classList.add('drag'); D.b = nb; D.cov = nb.closest('.g-cover'); D.cov.classList.add('editing'); }
    const r = D.cov.getBoundingClientRect(), sz = +D.b.dataset.sz, W = D.cov.offsetWidth, H = D.cov.offsetHeight;
    const L = Math.max(-sz * .3, Math.min(W - sz * .7, (e.clientX - r.left) * D.k - D.ox)), T = Math.max(-sz * .2, Math.min(H - sz * .8, (e.clientY - r.top) * D.k - D.oy));
    D.b.style.left = L + 'px'; D.b.style.top = T + 'px';
  }, { capture: true, passive: false });
  const end = () => {
    clearTimeout(LP); if (!D) return; const d = D; D = null; d.b.classList.remove('drag'); d.cov.classList.remove('editing'); SUP = true; setTimeout(() => { SUP = false; }, 350);
    if (!d.moved) { renderPend(); return; }
    const sz = +d.b.dataset.sz, W = d.cov.offsetWidth, cx = Math.round(parseFloat(d.b.style.left) + sz / 2 - W / 2), cy = Math.round(parseFloat(d.b.style.top) + sz / 2), id = +d.b.dataset.id;
    const u = me(), c = u && GOWN[u.id], x = c && c.list.find(y => y.id === id); if (x) { x.cx = cx; x.cy = cy; }
    server({ t: 'giftpos', id, x: cx, y: cy }); toast('📍 Sovg‘a joyi saqlandi'); renderPend();
  };
  document.addEventListener('pointerup', end, true); document.addEventListener('pointercancel', end, true);
  document.addEventListener('click', e => { if (SUP && e.target.closest && e.target.closest('.g-cv')) { e.preventDefault(); e.stopPropagation(); SUP = false; } }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.g-cover.mine .g-cv')) e.preventDefault(); }, true);
})();
// 🎁 Sovg'alar tartibi: bosib turib surasiz, boshqasining ustiga qo'yib yuborsangiz joyi almashadi. Birinchi 6 tasi muqovada.
let GORD = null;
function giftOrderSheet() {
  const u = me(); if (!u) return; const c = loadGifts(u.id);
  if (!c || !c.list || (c.loading && !c.list.length)) { sheet('<h2>🎁 Sovg‘alar joylashuvi</h2><p class="muted"><span class="ld-sf" aria-hidden="true"></span>Yuklanmoqda…</p>'); setTimeout(() => { if (document.querySelector('.go-wait')) giftOrderSheet(); }, 900); document.querySelector('.sheet h2') && document.querySelector('.sheet h2').classList.add('go-wait'); return; }
  if (!c.list.length) { sheet('<h2>🎁 Sovg‘alar joylashuvi</h2><p class="muted">Sizda hali sovg‘a yo‘q. <a href="/sovgalar" data-link>Sovg‘alar do‘koni ›</a></p>'); return; }
  GORD = c.list.map(x => x.id);
  sheet(`<h2>🎁 Sovg‘alar joylashuvi</h2><p class="muted" style="margin:-4px 0 12px;font-size:14px">Sovg‘ani <b>bosib turing</b> va boshqa joyga surib qo‘yib yuboring. Birinchi 6 tasi profil muqovasida, qolganlari bio ostida turadi.</p>
    <div class="go-grid" id="go-grid">${giftOrderTiles()}</div>
    <button class="btn acc full" style="margin-top:14px" data-act="closesheet">Tayyor</button>`);
}
function giftOrderTiles() {
  const u = me(), c = GOWN[u.id]; if (!c) return '';
  return GORD.map((id, i) => { const x = c.list.find(y => y.id === id); if (!x) return '';
    return `<div class="go-t${i < 6 ? ' cover' : ''}" data-gid="${id}" style="--glow:${GIFT_GLOW[x.k] || '#333'}"><span class="go-n">${i + 1}</span><img src="${giftImg(x.k, x.m)}" alt="${esc((GIFTS[x.k] || {}).n || 'Sovg‘a')}" width="64" height="64" draggable="false"><small>${esc((GIFTS[x.k] || {}).n || '')}</small></div>`; }).join('');
}
(() => {
  let D = null, LP = 0;
  document.addEventListener('pointerdown', e => {
    const t = e.target.closest && e.target.closest('.go-t'); if (!t) return;
    const x0 = e.clientX, y0 = e.clientY; clearTimeout(LP);
    LP = setTimeout(() => { D = { t, id: +t.dataset.gid, x0, y0 }; t.classList.add('lift'); navigator.vibrate && navigator.vibrate(12); try { t.setPointerCapture(e.pointerId); } catch (er) {} }, 260);
    t._cancel = ev => { if (!D && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) clearTimeout(LP); };
  }, true);
  document.addEventListener('pointermove', e => {
    const t = e.target.closest && e.target.closest('.go-t'); if (t && t._cancel) t._cancel(e);
    if (!D) return; e.preventDefault();
    D.t.style.transform = `translate(${e.clientX - D.x0}px,${e.clientY - D.y0}px) scale(1.08)`;
    const over = document.elementsFromPoint(e.clientX, e.clientY).find(el => el.classList && el.classList.contains('go-t') && el !== D.t);
    document.querySelectorAll('.go-t.over').forEach(el => el !== over && el.classList.remove('over')); over && over.classList.add('over'); D.over = over;
  }, { capture: true, passive: false });
  const end = () => {
    clearTimeout(LP); if (!D) return; const d = D; D = null;
    d.t.classList.remove('lift'); d.t.style.transform = '';
    if (d.over) { const a = GORD.indexOf(d.id), b = GORD.indexOf(+d.over.dataset.gid); GORD.splice(a, 1); GORD.splice(b, 0, d.id);
      const u = me(), c = GOWN[u.id]; if (c) c.list.sort((p, q) => GORD.indexOf(p.id) - GORD.indexOf(q.id));
      const g = $('#go-grid'); if (g) g.innerHTML = giftOrderTiles();
      server({ t: 'giftorder', ids: GORD.slice(0, 60) }); }
    document.querySelectorAll('.go-t.over').forEach(el => el.classList.remove('over')); renderPend();
  };
  document.addEventListener('pointerup', end, true); document.addEventListener('pointercancel', end, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.go-t')) e.preventDefault(); }, true);
})();
// 🎁 "Siz uchun yangi sovg'a!" — ilovaga kirganda bir marta chiqadi (NFT kabi: №, egasi, sababi)
let GNEW_SHOWN = 0;
function giftNewPop() {
  const u = me(); if (!u || !u.gnew || GNEW_SHOWN === u.gnew || document.getElementById('gnew')) return; GNEW_SHOWN = u.gnew;
  loadGifts(u.id, true); let tries = 0;
  const show = () => { const cc = GOWN[u.id], x = cc && cc.list && cc.list.find(q => q.id === u.gnew); if (!x) { if (++tries < 20) setTimeout(show, 600); return; } const g = GIFTS[x.k] || { n: 'Sovg‘a' };
    const d = document.createElement('div'); d.id = 'gnew'; d.className = 'gnew'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Yangi sovg‘a');
    d.innerHTML = `<div class="gnew-rays" aria-hidden="true"></div><div class="gnew-in" style="--glow:${GIFT_GLOW[x.k] || '#333'}"><p class="gnew-t">🎁 Siz uchun yangi sovg‘a!</p>
      <div class="gnew-art">${giftArt(x.k, x.m, 260)}</div><h2>${esc(g.n)} <span>#${x.s}</span></h2>
      <div class="row" style="justify-content:center;gap:8px"><span class="g-r r-${g.r}">${GIFT_R[g.r] || ''}</span><span class="tag">${g.special ? 'Dunyoda bitta · №1/1' : g.total + ' tadan biri'}</span></div>
      ${g.why ? `<p class="gnew-why">${esc(g.why)}</p>` : ''}
      <button class="btn acc full" data-act="gnew-go" style="height:52px;margin-top:16px">Profilimda ko‘rish</button><button class="btn ghost full" data-act="gnew-x" style="margin-top:8px">Yopish</button></div>`;
    document.body.appendChild(d); requestAnimationFrame(() => d.classList.add('on')); navigator.vibrate && navigator.vibrate([20, 60, 20]); };
  show();
}
function giftNewDone(goProfile) { const d = document.getElementById('gnew'); if (d) { d.classList.remove('on'); setTimeout(() => d.remove(), 250); } const u = me(); if (u) u.gnew = undefined; api('act', { method: 'POST', body: { t: 'giftseen' } }); if (goProfile && u) go('/@' + u.u); }
// 📱 v1.87: telefonda sovg'alar — profil tugmasi ostida bitta qator (maketdagidek)
function giftRowM(p) {
  if (!me()) return ''; const c = loadGifts(p.id); if (!c || !c.list || !c.list.length) return '';
  return `<div class="g-rowm" aria-label="Sovg‘alar">${c.list.slice(0, 24).map(x => `<button class="g-mini" style="--glow:${GIFT_GLOW[x.k] || '#333'};--gl:${giftLight(x)}" data-act="giftown" data-u="${p.id}" data-id="${x.id}" aria-label="${esc((GIFTS[x.k] || {}).n || 'Sovg‘a')} #${x.s}">${giftArt(x.k, x.m, 54)}</button>`).join('')}</div>`;
}
function giftShelf(p) {
  if (!me()) return '';
  const c = loadGifts(p.id); if (!c || !c.list || c.list.length <= 6) return '';
  return `<div class="g-shelf" aria-label="Boshqa sovg‘alar">${c.list.slice(6, 30).map(x => `<button class="g-mini" style="--glow:${GIFT_GLOW[x.k] || '#333'};--gl:${giftLight(x)}" data-act="giftown" data-u="${p.id}" data-id="${x.id}" aria-label="${esc((GIFTS[x.k] || {}).n || 'Sovg‘a')} #${x.s}">${giftArt(x.k, x.m, 46)}</button>`).join('')}</div>`;
}
const ICONS = [['', 'Lahzam', '/icon-192.png'], ['qora', 'Qora', '/icons/qora-192.png'], ['tilla', 'Tilla', '/icons/tilla-192.png'], ['kok', 'Ko‘k', '/icons/kok-192.png']];
// Tanlangan ilova ikonkasi: manifest, iPhone ikonkasi va favicon almashadi (o'rnatishda va Android yangilanishida qo'llanadi)
function iconHelp() {
  sheet(`<h2>📱 Ikonka tanlandi ✅</h2><div class="stack" style="gap:10px">
        <div class="card" style="margin:0"><b>🤖 Android (Chrome)</b><p class="muted" style="margin:4px 0 0">Ilovani bir necha marta ochib-yoping. Chrome 1 kun ichida yangi ikonkani topadi va “Ikonkani yangilash”ni so‘raydi. Tezroq kerak bo‘lsa: ilovani o‘chirib, saytdan qayta o‘rnating.</p></div>
        <div class="card" style="margin:0"><b>🍎 iPhone / iPad</b><p class="muted" style="margin:4px 0 0">iPhone ikonkani faqat qo‘shish paytida oladi: bosh ekrandagi Lahzam’ni o‘chiring, keyin Safari’da Ulashish → “Bosh ekranga qo‘shish”.</p></div>
        <div class="card" style="margin:0"><b>💻 Kompyuter (Chrome / Edge)</b><p class="muted" style="margin:4px 0 0">Brauzer ilovani keyingi ochishda yangilaydi yoki ruxsat so‘raydi.</p></div>
        <button class="btn acc full" data-act="close-sheet-btn">Tushunarli</button></div>`);
}
function applyIcon() {
  const k = SESSION && me() && me().star && SESSION.appIcon; const set = (sel, attr, v) => { const e = document.querySelector(sel); if (e) e.setAttribute(attr, v); };
  // manifest va iPhone ikonkasini server har foydalanuvchiga o'zi beradi; bu yerda faqat favicon
  set('link[rel=icon]', 'href', k ? `/icons/${k}-192.png` : '/icon.svg');
}
/* 🗓 Lahza arxivi: o'z lahzalaringiz kalendarda (faqat ochilganda yuklanadi) */
let LVA = null;
const UZ_MON = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
function archPage() {
  const u = me(); if (!u) return notFound();
  if (!LVA || Date.now() - LVA.at > 120000) { if (!LVA || !LVA.loading) { LVA = Object.assign(LVA || { list: [] }, { loading: true }); api('act', { method: 'POST', body: { t: 'lvarch' } }).then(r => { LVA = { list: r.ok ? (r.list || []) : [], at: Date.now(), err: r.ok ? '' : (r.message || 'Yuklab bo‘lmadi') }; if (route()[0] === 'arch') render(); }); } }
  if (!LVA.at) return `<div class="shell">${backBar('🗓 Lahza arxivi')}<div class="pad"><div class="card muted"><span class="ld-sf" aria-hidden="true"></span>Yuklanmoqda…</div></div></div>`;
  const by = Object.fromEntries(LVA.list.map(x => [x.d, x]));
  const days = LVA.list.map(x => x.d).sort(); let best = 0, run = 0, prev = null;
  days.forEach(d => { const t = Date.parse(d + 'T00:00:00Z'); run = prev != null && t - prev === DAY ? run + 1 : 1; best = Math.max(best, run); prev = t; });
  const t0 = new Date(Date.now() + 5 * 36e5), first = days.length ? new Date(days[0] + 'T00:00:00Z') : t0;
  const months = []; let y = t0.getUTCFullYear(), mo = t0.getUTCMonth();
  while (y > first.getUTCFullYear() || (y === first.getUTCFullYear() && mo >= first.getUTCMonth())) { months.push([y, mo]); if (--mo < 0) { mo = 11; y--; } if (months.length > 13) break; }
  const pad = n => String(n).padStart(2, '0');
  const cal = ([yy, mm]) => { const dim = new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate(), lead = (new Date(Date.UTC(yy, mm, 1)).getUTCDay() + 6) % 7;
    const cells = Array.from({ length: lead }, () => '<span class="la-c empty"></span>').join('') + Array.from({ length: dim }, (_, i) => { const d = `${yy}-${pad(mm + 1)}-${pad(i + 1)}`, x = by[d];
      return x ? `<button class="la-c has" data-act="lvarchview" data-id="${x.id}" aria-label="${i + 1}-${UZ_MON[mm]} lahzasi"><img src="${esc(x.img)}" alt="" loading="lazy"><i>${i + 1}</i></button>` : `<span class="la-c"><i>${i + 1}</i></span>`; }).join('');
    return `<div class="card la-m"><b>${UZ_MON[mm]} ${yy}</b><div class="la-w">${['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'].map(w => `<span>${w}</span>`).join('')}</div><div class="la-g">${cells}</div></div>`; };
  return `<div class="shell">${backBar('🗓 Lahza arxivi', 'Faqat sizga ko‘rinadi')}<div class="pad stack">
    ${LVA.err ? `<div class="card">${esc(LVA.err)}</div>` : ''}
    <div class="st-grid">${[[LVA.list.length, 'ta lahza'], [best, 'kunlik eng uzun seriya'], [LVA.list.filter(x => !x.late).length, 'tasi o‘z vaqtida ⚡']].map(([v, l]) => `<div class="card st-tile"><b>${v}</b><span class="muted">${l}</span></div>`).join('')}</div>
    ${LVA.list.length ? months.map(cal).join('') : '<div class="card muted" style="text-align:center">Hali lahza joylamagansiz. Lahza vaqti kelganda suratga oling 📸</div>'}</div></div>`;
}
after.arch = () => { if (LV_OPEN) setTimeout(lvOpenPending, 60); };
let STATS = null;
// Lahzani ochish: bugungisi bo'lsa — layk tugmasi bilan, aks holda arxivdan
function lvOpenPending() { if (!LV_OPEN) return; const id = LV_OPEN, today = ((DB.lv && DB.lv.posts) || []).find(x => x.id === 'v' + id), inArch = LVA && LVA.at && LVA.list.find(y => y.id === id);
  if (!today && !inArch && !(LVA && LVA.at)) return; LV_OPEN = 0; try { history.replaceState(history.state, '', '/arxiv'); } catch (e) {}
  const b = document.createElement('button'); b.hidden = true; if (today) { b.dataset.act = 'lvview'; b.dataset.id = today.id; } else if (inArch) { b.dataset.act = 'lvarchview'; b.dataset.id = id; } else { toast('Lahza topilmadi', true); return; }
  document.body.appendChild(b); b.click(); b.remove(); }
function statsPage() {
  const u = me(); if (!u || !u.star) return starPage();
  if (!STATS) { api('act', { method: 'POST', body: { t: 'stats' } }).then(r => { STATS = r.ok ? r : { err: r.message || 'Yuklab bo‘lmadi' }; if (route()[0] === 'stats') render(); }); return `<div class="shell">${backBar('📊 Statistika')}<div class="pad"><div class="card muted"><span class="ld-sf" aria-hidden="true"></span>Yuklanmoqda…</div></div></div>`; }
  if (STATS.err) return `<div class="shell">${backBar('📊 Statistika')}<div class="pad"><div class="card">${esc(STATS.err)}</div></div></div>`;
  const days = [...Array(14)].map((_, i) => { const d = new Date(Date.now() - (13 - i) * DAY), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; });
  const chart = (rows, label) => { const m = Object.fromEntries(rows.map(r => [r.d, r.n])), vals = days.map(d => m[d] || 0), mx = Math.max(1, ...vals), sum = vals.reduce((a, b) => a + b, 0);
    return `<div class="card"><div class="row" style="justify-content:space-between"><b>${label}</b><span class="muted">14 kunda: <b style="color:var(--ink)">${fmt(sum)}</b></span></div>
      <div class="bars">${vals.map((v, i) => `<div class="bar" title="${days[i].slice(5)}: ${v}"><span style="height:${Math.round(v / mx * 100)}%"></span><i>${i % 2 ? '' : days[i].slice(8)}</i></div>`).join('')}</div></div>`; };
  const T = STATS.total, tile = (v, l) => `<div class="card st-tile"><b>${fmt(v)}</b><span class="muted">${l}</span></div>`;
  return `<div class="shell">${backBar('📊 Statistika', 'Oxirgi 14 kun')}<div class="pad stack">
    <div class="st-grid">${tile(T.views, 'ko‘rish')}${tile(T.likes, 'layk')}${tile(T.replies, 'javob')}${tile(T.followers, 'kuzatuvchi')}${tile(T.posts, 'post')}${tile(T.views ? Math.round((T.likes + T.replies) / T.views * 100) : 0, '% faollik')}</div>
    ${chart(STATS.views, '👁 Postlaringiz ko‘rilishi')}${chart(STATS.fols, '👥 Yangi kuzatuvchilar')}
    <div class="card"><b>🏆 Eng ko‘p ko‘rilgan postlaringiz</b>${STATS.top.map(p => `<a href="/p/${p.id}" data-link class="li"><span style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.text)}</span><span class="muted" style="white-space:nowrap">👁 ${fmt(p.views)} · ❤ ${fmt(p.likes)}</span></a>`).join('') || '<p class="muted">Hali post yo‘q</p>'}</div>
    <button class="btn ghost full" data-act="restats">↻ Yangilash</button></div></div>`;
}
const ACCS = [['', 'Asl Lahzam', '#FF5A1F'], ['mono', 'Oq-qora', '#111111'], ['kok', 'Ko‘k', '#2F6BFF'], ['binafsha', 'Binafsha', '#7C3AED'], ['zumrad', 'Zumrad', '#0E9F6E'], ['pushti', 'Pushti', '#E8457A'], ['tilla', 'Tilla', '#C8901E'], ['qora', 'Qora', '#1F1F24']];
const CBGS = [['', 'Tungi tog‘', '#0b1224 url(/chat-bg.svg) center bottom/cover'], ['tong', 'Tong', 'linear-gradient(160deg,#FFE3C7,#FFC3D8)'], ['dengiz', 'Dengiz', 'linear-gradient(160deg,#BFE6FF,#C9D4FF)'], ['bog', 'Bog‘', 'linear-gradient(160deg,#D2F5DC,#FFF3C2)'], ['shom', 'Shom', 'linear-gradient(160deg,#3A1C5C,#C2410C)'], ['tun', 'Tun', 'linear-gradient(160deg,#0B1A33,#2A1150)'], ['tilla', 'Tilla', 'linear-gradient(160deg,#3A2C0C,#C8901E)']];
// ✦ Lahzam+: ilova rangi va chat foni (shu qurilmada saqlanadi)
function plusLooks() {
  let a = '', cb = ''; try { a = localStorage.getItem('lz_acc') || ''; cb = localStorage.getItem('lz_cbg') || ''; } catch (e) {}
  return `<div class="card" style="padding:14px 16px"><b>🎨 Ilova rangi</b><div class="row" id="set-acc" style="gap:10px;flex-wrap:wrap;margin-top:10px">${ACCS.map(([k, l, c]) => `<button class="acc-pick${a === k ? ' on' : ''}" style="background:${c}" data-act="acc" data-v="${k}" aria-label="${l}" aria-pressed="${a === k}" title="${l}"></button>`).join('')}</div>
    <b style="display:block;margin-top:14px">💬 Chat foni</b><div class="cv-grid" id="set-cbg">${CBGS.map(([k, l, c]) => `<button class="cv-pick${cb === k ? ' on' : ''}" style="background:${c}" data-act="cbg" data-v="${k}" aria-label="${l}" aria-pressed="${cb === k}" title="${l}"></button>`).join('')}</div></div>`;
}
function starSettings(u) {
  const S = SESSION || {}, sw = (act2, on, label) => `<button class="switch${on ? ' on' : ''}" data-act="${act2}" role="switch" aria-checked="${on}" aria-label="${label}"><i></i></button>`;
  const row = (title, sub, right) => `<div class="li set-row"><span style="flex:1;min-width:0"><b>${title}</b>${sub ? `<span class="muted" style="display:block">${sub}</span>` : ''}</span>${right}</div>`;
  if (!u.star) return '';
  const cv = /^g(\d+)(?:\.p(\d+))?$/.exec(S.cover || '') || [], g = +cv[1] || 0, pt = +cv[2] || 0;
  return `<h3 class="set-h">✦ Lahzam+</h3>
    <div class="card" style="padding:14px 16px">
      <b>Nametag rangi</b><div class="sc-row" id="set-nametag">${STAR_COLOR_LIST.map(([k, l]) => `<button class="sc-pick${(S.starColor || 'tilla') === k ? ' on' : ''}" data-act="starcolor" data-v="${k}" aria-label="${l}" aria-pressed="${(S.starColor || 'tilla') === k}"><span class="ntag star c-${k}"><span class="in"><span class="gtx">${l}</span></span></span></button>`).join('')}</div>
      <b style="display:block;margin-top:14px">Muqova: gradient</b><div class="cv-grid" id="set-cover">${GRADS.map((x, i) => `<button class="cv-pick${g === i + 1 ? ' on' : ''}" style="background:${x}" data-act="cover" data-g="${i + 1}" data-p="${pt}" aria-label="${GRAD_NAMES[i]}" title="${GRAD_NAMES[i]}"></button>`).join('')}</div>
      <b style="display:block;margin-top:14px">Muqova: naqsh</b><div class="cv-grid"><button class="cv-pick${!pt ? ' on' : ''}" style="background:${GRADS[(g || 1) - 1]}" data-act="cover" data-g="${g || 1}" data-p="0" aria-label="Naqshsiz" title="Naqshsiz"></button>${PATS.map((x, i) => `<button class="cv-pick${pt === i + 1 ? ' on' : ''}" style="background:${x},${GRADS[(g || 1) - 1]}" data-act="cover" data-g="${g || 1}" data-p="${i + 1}" aria-label="${PAT_NAMES[i]}" title="${PAT_NAMES[i]}"></button>`).join('')}</div>
      ${S.cover ? '<button class="link-btn" style="margin-top:8px" data-act="cover" data-g="0">Muqovani olib tashlash</button>' : ''}</div>
    ${plusLooks()}
    <div class="card" style="padding:2px 16px">
      <div id="set-hide">${row('👻 Onlayn holatni yashirish', 'Boshqalar onlayn ekaningizni va oxirgi kirgan vaqtingizni ko‘rmaydi', sw('hideonline', !!S.hideOnline, 'Onlayn holatni yashirish'))}</div>
      <button class="li set-row" id="set-chun" style="width:100%;text-align:left" data-act="chun"><span style="flex:1"><b>🔤 Username’ni almashtirish</b><span class="muted" style="display:block">@${esc(u.u)} · oyiga bir marta, 3 harfli ham bo‘ladi</span></span>›</button>
      <a href="/statistika" data-link class="li set-row" id="set-stats"><span style="flex:1"><b>📊 Statistika</b><span class="muted" style="display:block">Ko‘rishlar, kuzatuvchilar o‘sishi, eng yaxshi postlar</span></span>›</a>
      <div class="li set-row" id="set-icon" style="flex-wrap:wrap"><span style="flex:1;min-width:160px"><b>📱 Ilova ikonkasi</b><span class="muted" style="display:block">Ilovani o‘rnatganda shu ikonka chiqadi</span></span>
        <div class="row" style="gap:8px">${ICONS.map(([k, l, src]) => `<button class="ic-pick${(SESSION.appIcon || '') === k ? ' on' : ''}" data-act="appicon" data-v="${k}" aria-label="${l} ikonka" title="${l}"><img src="${src}" alt="" width="44" height="44"></button>`).join('')}</div></div>
      <a href="/plus" data-link class="li set-row"><span style="flex:1"><b>✦ Obuna</b><span class="muted" style="display:block">${S.starUntil && !isOwnerSession() ? uzDate(new Date(S.starUntil).getTime(), true) + ' gacha' : 'Faol'}</span></span>›</a></div>`;
}
async function patchMe(body, ok) {
  const r = await api('auth/me', { method: 'PATCH', body }); if (r.user) { SESSION = r.user; DB.sess = SESSION; if (ok) toast(ok); await syncNow(); } else toast(r.message || 'Saqlab bo‘lmadi', true);
  const y = scrollY; render(); scrollTo(0, y); return r;
}
function docPage(k) {
  const d = window.LahzamDocs && LahzamDocs[k]; if (!d) return notFound();
  const tabs = [['shartlar', 'Shartlar'], ['maxfiylik', 'Maxfiylik'], ['qoidalar', 'Qoidalar']];
  return `<div class="shell">${backBar(d.title)}<div class="pad stack">
    <div class="seg doc-tabs" style="grid-template-columns:repeat(3,minmax(0,1fr))">${tabs.map(([key, l]) => `<a href="/${key}" data-link class="${key === k ? 'on' : ''}" aria-current="${key === k}">${l}</a>`).join('')}</div>
    <article class="card doc">${d.html}</article></div></div>`;
}
function consentGate() {
  if (document.querySelector('.consent')) return;
  $('#modal-root').innerHTML = `<div class="scrim"><div class="sheet consent" role="dialog" aria-modal="true" aria-labelledby="cg-h">
    <h2 id="cg-h">Lahzam shartlari 📜</h2>
    <p class="muted" style="margin:-4px 0 12px">Davom etish uchun hujjatlar bilan tanishib, rozilik bildiring.</p>
    <div class="card" style="padding:4px 16px;margin-bottom:12px">
      <a href="/shartlar" data-link class="li"><span style="flex:1"><b>📄 Foydalanish shartlari</b></span>›</a>
      <a href="/maxfiylik" data-link class="li"><span style="flex:1"><b>🔒 Maxfiylik siyosati</b></span>›</a>
      <a href="/qoidalar" data-link class="li" style="border:0"><span style="flex:1"><b>🤝 Jamiyat qoidalari</b></span>›</a></div>
    <label class="agree"><input type="checkbox" id="agree3"><span>Men <b>13 yoshdan kattaman</b> va yuqoridagi hujjatlarga roziman</span></label>
    <button class="btn acc full" style="margin-top:12px" data-act="agree-go" disabled id="agree-go">Roziman, davom etish</button>
    <button class="btn ghost full" style="margin-top:8px" data-act="logout">Rozi emasman, chiqish</button></div></div>`;
  const c = $('#agree3'); c.addEventListener('change', () => { $('#agree-go').disabled = !c.checked; });
}
function backBar(title, sub = '', right = '') {
  return `<header class="top"><div class="top-row">
    <div class="row" style="gap:10px"><button class="ibtn" data-act="back" aria-label="Orqaga">${I.back}</button>
    <div><div style="font-family:var(--head);font-weight:700;font-size:18px;line-height:1.15">${title}</div>${sub ? `<div class="sub-h">${sub}</div>` : ''}</div></div>${right}</div></header>`;
}
// 📊 Post so'rovnomasi
function postPoll(p) {
  const u = me(), P = p.poll, total = P.opts.reduce((n, o) => n + o.v.length, 0), mineI = u ? P.opts.findIndex(o => o.v.includes(u.id)) : -1, show = mineI > -1;
  return `<div class="ppoll"><b class="ppoll-q">📊 ${esc(P.q)}</b>${P.opts.map((o, i) => { const pc = total ? Math.round(o.v.length / total * 100) : 0;
    return `<button class="ppoll-o${i === mineI ? ' on' : ''}" data-act="pvote" data-id="${p.id}" data-i="${i}" aria-pressed="${i === mineI}"><span class="ppoll-f" style="width:${show ? pc : 0}%"></span><span class="ppoll-t">${esc(o.t)}</span>${show ? `<span class="ppoll-p">${pc}%</span>` : ''}</button>`; }).join('')}
    <span class="muted" style="font-size:12px">${total} ta ovoz${show ? '' : ' · ovoz berib natijani ko‘ring'}</span></div>`;
}
// 🔁 Iqtibos qilingan post (ichma-ich kichik karta)
function quoteCard(qid) {
  const q = DB.posts.find(x => x.id === qid); if (!q || !alive(q)) return `<div class="qpost muted">🔁 Asl post o‘chirilgan yoki topilmadi</div>`;
  const a = user(q.uid) || { u: '?', name: '?' };
  return `<a class="qpost" href="/p/${q.id}" data-link><span class="row" style="gap:6px">${avatar(a, 22)}<b>${esc(a.name)}</b><span class="muted">@${esc(a.u)} · ${ago(q.t)}</span></span>${q.text ? `<span class="qpost-t">${esc(q.text.slice(0, 220))}${q.text.length > 220 ? '…' : ''}</span>` : ''}${q.img ? `<img src="${esc(q.img)}" alt="" loading="lazy">` : ''}</a>`;
}
// 🤝 Hamkorlikdagi post (Instagram collab kabi): ikkala avatar ustma-ust, ikkala ism ham o'z profiliga olib boradi
const coUser = p => p.co ? user(p.co) : null;
function coHead(p, a, c, full) {
  const L = x => `<a href="/@${esc(x.u)}" data-link>${esc(x.u)}</a>`;
  return `<div class="row co-h"><span class="co-av"><a href="/@${esc(a.u)}" data-link aria-label="${esc(a.name)} profili">${avatar({ ...a, _in: 1 }, 32)}</a><a href="/@${esc(c.u)}" data-link aria-label="${esc(c.name)} profili">${avatar({ ...c, _in: 1 }, 32)}</a></span><div class="co-t"><b>${L(a)}<span> va </span>${L(c)}</b><i>Juft lahza · ${ago(p.t)}</i></div></div>`;
}
// 📱 v1.87 (yangi dizayn): telefonda post tugmalari — yurak, javoblar, yuborish va o'ng tomonda saqlash (Saqlangan xabarlarga)
function postActM(p, liked, u) {
  const sv = u && DB.chats.find(c => isSaved(c) && c.members.includes(u.id));
  return `<div class="pact">
      <button class="pa ${liked ? 'on' : ''}" data-act="like" data-id="${p.id}" aria-label="Yoqtirish" aria-pressed="${!!liked}">${I.heart(liked)}<span class="cnt">${fmt(p.likes.length)}</span></button>
      <a class="pa" href="/p/${p.id}" data-link aria-label="Javoblar"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5A8.5 8.5 0 1 1 21 12z"/></svg><span>${p.replies.length}</span></a>
      <button class="pa" data-act="sendpost" data-id="${p.id}" aria-label="Chatga yuborish"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5l7 7-7 7"/><path d="M21 12H10a7 7 0 0 0-7 7"/></svg></button>
      ${u ? `<button class="pa pa-bm" data-act="sendto" data-id="${p.id}" data-c="${sv ? sv.id : 'saved'}" aria-label="Saqlab qo‘yish"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg></button>` : ''}
    </div>`;
}
function postCard(p, full) {
  const a = user(p.uid), u = me(), C = coUser(p);
  if (u) seen(p);
  const liked = u && p.likes.includes(u.id);
  const long = !full && (p.text.length > 300 || p.text.split('\n').length > 6);
  return `<article class="card stack${p.boost > now() ? ' boosted' : ''}" data-post="${p.id}" style="gap:8px${PHT.has(p.id) ? `;contain-intrinsic-size:auto ${PHT.get(p.id)}px` : ''}">${p.boost > now() ? '<span class="boost-tag">🚀 Boost</span>' : ''}
    <div class="row" style="justify-content:space-between">
      ${C ? coHead(p, a, C, full) : `<a href="/@${esc(a.u)}" data-link class="row" style="text-decoration:none;gap:10px">${avatar(a, 42)}
        <div style="min-width:0"><div class="name" style="font-size:15px">${full || !DESK.matches ? NM(a) + (full ? founderPill(a) : '') : NM(a.cn ? a : { ...a, name: String(a.name || a.u).split(' ')[0] })}</div><div class="muted">${full ? '@' + esc(a.u) + ' · ' : ''}${ago(p.t)}${p.edited ? ' · tahrirlandi' : ''}${p.lahza ? ' · <span class="lahza">Lahza · 24 soat</span>' : ''}</div></div></a>`}
      <button class="ibtn dark" style="width:38px;height:38px" data-act="postmenu" data-id="${p.id}" aria-label="Ko‘proq">${I.dots}</button>
    </div>
    ${p.text ? `<p class="txt ${long ? 'clamp' : ''}" style="${full ? 'font-size:19px' : ''}">${linkify(p.text, canLink(a))}</p>` : ''}
    ${p.video ? postVideoHtml(p) : ''}
    ${C && p.img2 ? `<div class="jl-p co-p"><button class="jl-s" data-act="viewpimg" data-id="${p.id}" aria-label="1-rasmni kattalashtirish"><img src="${esc(p.img)}" alt="Juft lahza, 1-rasm" loading="lazy"></button><button class="jl-s" data-act="viewpimg" data-id="${p.id}" data-n="2" aria-label="2-rasmni kattalashtirish"><img src="${esc(p.img2)}" alt="Juft lahza, 2-rasm" loading="lazy"></button></div>${u ? `<button class="btn ghost full co-b" data-act="jlpick">Men ham do‘stim bilan qilaman</button>` : ''}` : p.img && p.img2 ? `<div class="pimg2"><div class="pm-w"><button class="pimg" data-act="viewpimg" data-id="${p.id}" aria-label="1-rasmni kattalashtirish"><img src="${esc(p.img)}" alt="Post rasmi 1" loading="lazy"></button><button type="button" class="msave" data-act="msave" data-u="${esc(p.img)}" data-k="i" aria-label="1-rasmni saqlash">${IC_DL}</button></div><div class="pm-w"><button class="pimg" data-act="viewpimg" data-id="${p.id}" data-n="2" aria-label="2-rasmni kattalashtirish"><img src="${esc(p.img2)}" alt="Post rasmi 2" loading="lazy"></button><button type="button" class="msave" data-act="msave" data-u="${esc(p.img2)}" data-k="i" aria-label="2-rasmni saqlash">${IC_DL}</button></div></div>` : p.img ? `<div class="pm-w"><button class="pimg" data-act="viewpimg" data-id="${p.id}" aria-label="Rasmni kattalashtirish"><img src="${esc(p.img)}" alt="Post rasmi" loading="lazy"${imgAr(p.img)}></button><button type="button" class="msave" data-act="msave" data-u="${esc(p.img)}" data-k="i" aria-label="Rasmni galereyaga saqlash">${IC_DL}</button></div>` : ''}
    ${long ? `<a href="/p/${p.id}" data-link class="more">Ko‘proq o‘qish</a>` : ''}
    ${p.poll ? postPoll(p) : ''}${p.quote ? quoteCard(p.quote) : ''}${p.sched ? `<div class="sched-b">⏰ ${new Date(p.t).toLocaleString('uz-UZ', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} da chiqadi · faqat siz ko‘ryapsiz</div>` : ''}
    ${!DESK.matches ? postActM(p, liked, u) : `    <div class="row" style="gap:6px;flex-wrap:wrap">
      <button class="pill ${liked ? 'on' : ''}" data-act="like" data-id="${p.id}" aria-label="Yoqtirish" aria-pressed="${!!liked}">${I.heart(liked)}<span class="cnt">${fmt(p.likes.length)}</span></button>
      <a class="pill" href="/p/${p.id}" data-link aria-label="Javoblar">${I.reply}${p.replies.length}</a>
      <button class="pill" data-act="sendpost" data-id="${p.id}" aria-label="Chatga yuborish">${I.send}</button>
      <button class="pill" data-act="sharepost" data-id="${p.id}" aria-label="Havolani ulashish">${I.share}</button>${u && p.uid === u.id && !String(p.id).startsWith('tmp') ? `<button class="pill" data-act="editpost" data-id="${p.id}" aria-label="Postni tahrirlash" title="Tahrirlash"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button>` : ''}
      <span class="pill" style="background:none;color:var(--mute);margin-left:auto" title="Ko‘rishlar">${I.eye}${fmt(p.views || 0)}</span>
    </div>`}
  </article>`;
}

/* ---------------- ⏳ Lahzalar halqasi (24 soatlik "Lahza" postlar hikoya ko'rinishida) ---------------- */
const LZ = { seen: (() => { try { return new Set(JSON.parse(localStorage.getItem('lahzam_lz_seen') || '[]')); } catch (e) { return new Set(); } })(), q: [], ui: 0, pi: 0, t: 0 };
const lzSave = () => { try { localStorage.setItem('lahzam_lz_seen', JSON.stringify([...LZ.seen].slice(-400))); } catch (e) {} };
function lzGroups() {
  const u = me(), live = DB.posts.filter(p => p.lahza && alive(p) && !String(p.id).startsWith('tmp')).sort((a, b) => a.t - b.t), by = new Map();
  live.forEach(p => { if (!by.has(p.uid)) by.set(p.uid, []); by.get(p.uid).push(p); });
  return [...by.entries()].map(([uid, ps]) => ({ uid, ps, last: ps[ps.length - 1].t, unseen: ps.some(p => !LZ.seen.has(p.id)) }))
    .sort((a, b) => (b.uid === u.id) - (a.uid === u.id) || b.unseen - a.unseen || b.last - a.last);
}
function lzRing() {
  const u = me(), G = lzGroups(), mine = G.find(g => g.uid === u.id);
  // halqa ichida oddiy avatar (Owner olmos halqasi bilan ikki halqa ustma-ust tushmasin)
  const item = g => { const w = user(g.uid); return `<button class="lz-it${g.unseen ? '' : ' seen'}" data-act="lzopen" data-id="${g.uid}" aria-label="@${esc(w.u)} lahzalari"><span class="lz-ring">${avatar({ ...w, _in: 1 }, 56)}${w.on ? '<i class="lz-dot" aria-hidden="true"></i>' : ''}</span><span class="lz-nm">${g.uid === u.id ? 'Siz' : esc(w.name.split(' ')[0])}</span></button>`; };
  // 🟢 Lahzalardan keyin hozir onlayn odamlar: avval tanishlar (kuzatgan va kuzatuvchilar), keyin boshqalar
  const has = new Set(G.map(g => g.uid)), fw = new Set(following(u.id)), fl = new Set(followers(u.id)), rk = w => (fw.has(w.id) ? 2 : 0) + (fl.has(w.id) ? 1 : 0);
  const on = DB.users.filter(w => w.on && w.id !== u.id && !w.system && !w.blocked && !has.has(w.id) && !iBlocked(w.id) && !blockedMe(w.id)).sort((a, b) => rk(b) - rk(a) || (b.ls || 0) - (a.ls || 0)).slice(0, 30);
  return `<div class="lz-bar" role="list" aria-label="Lahzalar va onlayn odamlar">
    <button class="lz-it lz-add" data-act="lzadd" aria-label="Lahza qo‘shish"><span class="lz-ring">${avatar({ ...u, _in: 1 }, 56)}<i class="lz-pl" aria-hidden="true">+</i></span><span class="lz-nm">${mine ? 'Yana' : 'Lahza'}</span></button>
    ${G.map(item).join('')}
    ${on.map(w => `<a href="/@${esc(w.u)}" data-link class="lz-it lz-on" aria-label="${esc(w.name)}, onlayn"><span class="lz-ring">${avatar({ ...w, _in: 1 }, 56)}<i class="lz-dot" aria-hidden="true"></i></span><span class="lz-nm">${esc(w.name.split(' ')[0])}</span></a>`).join('')}
    ${G.length || on.length ? '' : '<div class="lz-empty muted">⏳ Hali hech kim Lahza joylamadi. 24 soatda yo‘qoladigan birinchi lahzani siz joylang!</div>'}</div>`;
}
function lzShow() {
  clearTimeout(LZ.t); const g = LZ.q[LZ.ui]; if (!g) return lzClose();
  const p = g.ps[LZ.pi], w = user(g.uid), u = me(); if (!p) { LZ.ui++; LZ.pi = 0; return lzShow(); }
  LZ.seen.add(p.id); lzSave();
  if (g.uid !== u.id && !p.seen && !String(p.id).startsWith('tmp')) { seen(p); clearTimeout(viewT); viewT = setTimeout(viewFlush, 4000); } // 👁 egasi "kim ko'rdi"ni tez ko'rsin
  const V = p.video && !p.video.local ? p.video : null;
  const liked = p.likes.includes(u.id), dur = V ? Math.max(3000, Math.min(61000, (V.d || 15) * 1000)) : p.img ? 6000 : Math.min(9000, 4000 + p.text.length * 40), mineLz = g.uid === u.id, nv = Math.max(0, (p.views || 1) - 1);
  let o = $('#lz-view'); if (!o) { o = document.createElement('div'); o.id = 'lz-view'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Lahza'); document.body.appendChild(o); document.body.style.overflow = 'hidden'; }
  o.style.setProperty('--lzc', w.color || '#FF5A1F');
  o.innerHTML = `<div class="lz-bars">${g.ps.map((x, i) => `<i><em style="${i < LZ.pi ? 'width:100%' : i === LZ.pi ? `animation:lzBar ${dur}ms linear forwards` : ''}"></em></i>`).join('')}</div>
    <div class="lz-head"><button class="lz-av" data-act="lzgo" data-href="/@${esc(w.u)}" aria-label="@${esc(w.u)} profili">${avatar(w, 36)}</button><div style="flex:1;min-width:0"><b>${NM(w)}</b><span>${ago(p.t)}${DESK.matches ? ` · ⏳ ${Math.max(1, Math.ceil((DAY - (now() - p.t)) / 3600e3))} soat qoldi` : ''}</span></div><button class="lz-x" data-act="lzclose" aria-label="Yopish">✕</button></div>
    <div class="lz-body${p.img || V ? ' has-img' : ''}">${V ? `<video src="${esc(V.u)}"${V.p ? ` poster="${esc(V.p)}"` : ''} playsinline webkit-playsinline preload="auto"></video>` : p.img ? `<img src="${esc(p.img)}" alt="">` : ''}${p.text ? `<p class="${p.img || V ? 'cap' : 'big'}">${linkify(p.text, canLink(w))}</p>` : ''}</div>
    <button class="lz-nav l" data-act="lzprev" aria-label="Oldingi"></button><button class="lz-nav r" data-act="lznext" aria-label="Keyingi"></button>
    <div class="lz-foot">${mineLz ? `<button class="lz-reply lz-seen" data-act="lzviews" data-id="${p.id}">👁 ${nv ? nv + ' kishi ko‘rdi' : 'Ko‘rganlar'}</button>` : `<button class="lz-reply" data-act="lzgo" data-href="/p/${p.id}">${DESK.matches ? '💬 Javob yozish' : 'Javob yozing…'}</button>`}<button class="lz-like${liked ? ' on' : ''}" data-act="lzlike" data-id="${p.id}" aria-label="Yoqtirish">${DESK.matches ? (liked ? '❤️' : '🤍') : I.heart(liked)} ${p.likes.length || ''}</button></div>`;
  LZ.held = false; const em = o.querySelector('.lz-bars i:nth-child(' + (LZ.pi + 1) + ') em'), im = o.querySelector('.lz-body > img'), run = () => { if (em && !em.isConnected) return; LZ.wait = false; if (LZ.held) { LZ.left = dur; return; } if (em) em.style.animationPlayState = 'running'; clearTimeout(LZ.t); LZ.t = setTimeout(() => lzNext(), dur); LZ.end = Date.now() + dur; };
  const vd = o.querySelector('.lz-body > video');
  if (vd) { LZ.wait = true; if (em) em.style.animationPlayState = 'paused'; let st = false; const go_ = () => { if (st) return; st = true; run(); }; vd.addEventListener('playing', go_, { once: true }); vd.addEventListener('error', go_, { once: true }); vd.muted = !!(V && V.m); vd.play().catch(() => { vd.muted = true; vd.play().catch(go_); }); setTimeout(go_, 6000); }
  else if (im && !im.complete) { LZ.wait = true; if (em) em.style.animationPlayState = 'paused'; im.addEventListener('load', run, { once: true }); im.addEventListener('error', run, { once: true }); } else run();
}
function lzNext() { const g = LZ.q[LZ.ui]; if (!g) return lzClose(); if (LZ.pi < g.ps.length - 1) LZ.pi++; else { LZ.ui++; LZ.pi = 0; } lzShow(); }
function lzPrev() { if (LZ.pi > 0) LZ.pi--; else if (LZ.ui > 0) { LZ.ui--; LZ.pi = LZ.q[LZ.ui].ps.length - 1; } lzShow(); }
function lzClose() { clearTimeout(LZ.t); const o = $('#lz-view'); if (o) { o.querySelectorAll('video').forEach(v => { try { v.pause(); } catch (e) {} }); o.classList.add('out'); setTimeout(() => o.remove(), 200); } document.body.style.overflow = ''; if (route()[0] === 'home') softRender(); }
/* ✋ Instagramdek: lahzani bosib tursangiz to'xtaydi, qo'yib yuborsangiz davom etadi */
{ let ht = 0;
  const em = () => $('#lz-view .lz-bars i:nth-child(' + (LZ.pi + 1) + ') em');
  const pause = () => { if (LZ.held || !$('#lz-view')) return; LZ.held = true; clearTimeout(LZ.t); if (!LZ.wait) LZ.left = Math.max(300, (LZ.end || 0) - Date.now()); const e = em(); if (e) e.style.animationPlayState = 'paused'; $('#lz-view').classList.add('held'); const v = $('#lz-view .lz-body video'); if (v) v.pause(); };
  const resume = () => { if (!LZ.held || $('#lz-view .lz-vw')) return; LZ.held = false; LZ.swallow = Date.now(); const o = $('#lz-view'); if (!o) return; o.classList.remove('held'); { const v = o.querySelector('.lz-body video'); if (v) v.play().catch(() => {}); } if (LZ.wait) return; const e = em(); if (e) e.style.animationPlayState = 'running'; LZ.end = Date.now() + LZ.left; clearTimeout(LZ.t); LZ.t = setTimeout(() => lzNext(), LZ.left); };
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#lz-view') || e.target.closest('.lz-head, .lz-foot, .lz-vw')) return; clearTimeout(ht); ht = setTimeout(pause, 200); });
  ['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => { clearTimeout(ht); resume(); }));
  document.addEventListener('click', e => { if (LZ.swallow && Date.now() - LZ.swallow < 400 && e.target.closest('#lz-view')) { e.stopPropagation(); e.preventDefault(); LZ.swallow = 0; } }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest('#lz-view')) e.preventDefault(); });
  document.addEventListener('visibilitychange', () => { if (!$('#lz-view')) return; if (document.hidden) pause(); else resume(); });
}
document.addEventListener('keydown', e => { if (!$('#lz-view')) return; if (e.key === 'Escape') lzClose(); else if (e.key === 'ArrowRight') lzNext(); else if (e.key === 'ArrowLeft') lzPrev(); });

/* ---------------- Kun savoli ---------------- */
const QS = ['Bugun sizni nima xursand qildi?','Eng sevimli taomingiz qaysi va nega?','Agar bir kunlik dam olish bo‘lsa, nima qilardingiz?','O‘zbekistonda eng chiroyli joy qayer deb o‘ylaysiz?','Bolalikdagi eng shirin xotirangiz?','Hozir qaysi kitobni o‘qiyapsiz yoki o‘qimoqchisiz?','Hayotdagi eng yaxshi maslahat qaysi bo‘lgan?','5 yildan keyin o‘zingizni qayerda ko‘rasiz?','Qaysi kasbni eng qiziq deb bilasiz?','Eng yaxshi ko‘rgan fasl qaysi?','Bugun nimani o‘rgandingiz?','Agar bir tilni bir kunda o‘rgana olsangiz, qaysi biri bo‘lardi?','Sizni nima ilhomlantiradi?','Eng yoqtirgan sport turingiz?','Qaysi ilovasiz yashay olmaysiz?','Choy yoki qahva? ☕','Qaysi shahar yoki davlatga borishni orzu qilasiz?','Do‘stlaringiz sizni qanday so‘z bilan ta’riflashadi?','Eng ko‘p kulgan voqeangiz?','Hozirgi kundagi eng katta maqsadingiz?','Qaysi odatni tashlamoqchisiz?','Qaysi yangi odatni boshlamoqchisiz?','Eng yaxshi ko‘rgan o‘zbek taomi?','Ota-onangizdan o‘rgangan eng muhim narsa?','Bo‘sh vaqtingizda nima qilasiz?','Telefoningizdagi eng ko‘p ishlatiladigan ilova?','Kelajakda qanday ixtiro bo‘lishini xohlardingiz?','Sizga qaysi fan eng qiyin bo‘lgan?','Eng yaxshi sovg‘a qaysi bo‘lgan?','Ertalab turib birinchi nima qilasiz?','Qaysi mahoratni o‘rganmoqchisiz?','Hayotingizni o‘zgartirgan bitta qaror?','Yoshlarga qanday maslahat berardingiz?','Qaysi sayohatingiz esda qolarli bo‘lgan?','Sizni nima tinchlantiradi?','Agar mashhur bo‘lsangiz, nima bilan mashhur bo‘lardingiz?','Bugun kimga rahmat aytmoqchisiz? 🤍','Eng yaxshi ko‘rgan so‘zingiz?','Qaysi multfilm yoki film bolaligingizni eslatadi?','Bir million so‘m topsangiz, nimaga sarflardingiz?'];
const qDay = () => Math.floor((Date.now() + 5 * 3600e3) / 864e5);
const qText = () => (DB && DB.dq) || QS[qDay() % QS.length];
// 📱 v1.87 (yangi dizayn): telefonda Kun savoli — ingichka to'q sariq tasma, bosilsa alohida sahifa (/savol)
function qBar() {
  const A = DB.daily || [], u = me(), mine = A.some(a => a.uid === u.id);
  return `<a href="/savol" data-link class="q-bar" aria-label="Kun savoli">${e3('🔥', 26, 'q-bar-ic')}<b>Kun savoli</b>${mine ? '<span class="q-bar-ok">✓ javob berdingiz</span>' : A.length ? `<span class="q-bar-n">${A.length} ta javob</span>` : ''}<svg class="q-bar-ar" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></a>`;
}
// ✦ Kun savoli sahifasi (yangi dizayn): katta savol, keyingi savolgacha taymer, javob maydoni; javob bergach — hamma javoblar
const qLeft = () => { const d = 864e5 - ((Date.now() + 5 * 3600e3) % 864e5), s = Math.floor(d / 1000), z = n => String(n).padStart(2, '0'); return `${z(Math.floor(s / 3600))}:${z(Math.floor(s % 3600 / 60))}:${z(s % 60)}`; };
function savolPage() {
  const u = me(), A = DB.daily || [], mineA = A.find(a => a.uid === u.id);
  const list = A.map(a => { const w = user(a.uid); return `<div class="q-row"><a href="/@${esc(w.u)}" data-link aria-label="@${esc(w.u)} profili">${avatar(w, 36)}</a><div style="flex:1;min-width:0"><div class="row" style="gap:6px"><a href="/@${esc(w.u)}" data-link style="text-decoration:none;color:inherit">${NM(w)}</a><span class="muted" style="font-size:12px">${ago(a.t)}</span></div><div>${esc(a.text)}</div></div>
    <button class="pill ${a.liked ? 'on' : ''}" data-act="qlike" data-id="${a.id}" aria-label="Yoqtirish">${I.heart(a.liked)}${a.likes || ''}</button>${a.uid === u.id ? `<button class="pill" data-act="qdel" data-id="${a.id}" aria-label="O‘chirish">✕</button>` : ''}</div>`; }).join('');
  return `<div class="shell sv-page"><header class="sv-top"><button class="ibtn" data-act="back" aria-label="Orqaga">${I.back}</button><b>Kun savoli</b>
    <span class="sv-r">${isAdminSession() ? `<button class="ibtn" data-act="qedit" aria-label="Savolni o‘zgartirish">✏️</button>` : ''}<button class="sv-sk" data-act="qtop" aria-label="Ketma-ket kunlar, faol obunachilar">${e3('🔥', 18)} ${u.sk || 0} kun</button></span></header>
    <div class="sv-hero"><div class="sv-glow" aria-hidden="true"></div>${e3('savol', 210, 'sv-3d')}<h1 class="sv-q">${esc(qText())}</h1>
      <div class="sv-cd" title="Keyingi savolgacha"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span id="sv-cd">${qLeft()}</span></div></div>
    ${mineA ? `<div class="sv-mine"><span>Sizning javobingiz</span><b>${esc(mineA.text)}</b></div><h2 class="sv-h">${A.length} ta javob</h2><div class="stack sv-list" style="gap:8px">${list}</div>`
      : `<form class="sv-form" data-form="qans"><label class="sr" for="q-in">Javobingiz</label><div class="sv-ta"><textarea id="q-in" maxlength="200" rows="3" placeholder="Javobingiz…"></textarea><span id="sv-cnt" class="sv-cnt">0 / 200</span></div>
        <button class="btn acc full sv-go">Javob berish</button></form>
        <p class="sv-lock"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><span>${A.length ? `${A.length} kishi javob berdi. ` : ''}Javob bergach, boshqalarning javoblarini ko‘rasiz.</span></p>`}
  </div>${dock('')}</div>`;
}
after.savol = () => { const t = $('#q-in'), c = $('#sv-cnt'); if (t && c) { const up = () => { c.textContent = `${t.value.length} / 200`; }; t.addEventListener('input', up); up(); } };
setInterval(() => { const e = document.getElementById('sv-cd'); if (e && !document.hidden) e.textContent = qLeft(); }, 1000);
// Telefonda Lahza vaqti kartasi faqat kerak bo'lganda: vaqt ochiq, bugun kimdir joylagan yoki o'zingiz joylagansiz
const lvCardM = () => { const L = DB.lv; if (!L) return ''; const open = L.at + L.win - now() > 0; return open || L.mine || L.n ? lvCard() : ''; };
function qCard() {
  const A = DB.daily || [], u = me(), mineA = A.find(a => a.uid === u.id);
  // 🔒 O'zingiz javob bermaguningizcha boshqalarning javoblari yopiq turadi (ismlar ko'rinadi, matn — yo'q)
  const locked = !mineA && A.length > 0, dots = t => '•'.repeat(Math.min(28, Math.max(6, String(t).length)));
  const top = A.slice(0, 2).map(a => { const w = user(a.uid); return locked ? `<div class="q-ans q-lock"><b>${esc(w.name.split(' ')[0])}</b> <span class="q-blur" aria-hidden="true">${dots(a.text || 'x'.repeat(a.n || 10))}</span></div>` : `<a class="q-ans" href="/@${esc(w.u)}" data-link>${avatar({ ...w, _in: 1 }, 30)}<b>${esc(w.name.split(' ')[0])}</b> <span class="q-at">${esc(a.text)}</span>${a.likes ? `<span class="q-lk">❤️ ${a.likes}</span>` : ''}</a>`; }).join('') + (locked ? `<p class="q-lockmsg">🔒 Avval o‘zingiz javob bering — keyin ${A.length} kishining javobini ko‘rasiz</p>` : '');
  return `<section class="card q-card" aria-label="Kun savoli"><div class="q-hero">
    <div class="q-top"><span class="q-tag">✦ KUN SAVOLI${(u.sk || 0) > 0 ? ` <span class="q-sk" title="Ketma-ket kunlar">🔥 ${u.sk}</span>` : ''}</span><span class="q-n">${A.length ? A.length + ' ta javob' : 'Birinchi bo‘lib javob bering'}${isAdminSession() ? ` <button class="q-edit" data-act="qedit" aria-label="Savolni o‘zgartirish">✏️</button>` : ''}</span></div>
    ${e3('savol', 104, 'q-3d')}<h3 class="q-q">${esc(qText())}</h3></div><div class="q-body">
    ${mineA ? `<div class="q-mine"><span class="muted">Sizning javobingiz:</span> ${esc(mineA.text)}</div>` : `<form class="q-form" data-form="qans"><label class="sr" for="q-in">Javobingiz</label><input id="q-in" maxlength="200" placeholder="Javobingizni yozing…" autocomplete="off"><button class="q-send" aria-label="Yuborish">➤</button></form>`}
    ${top}
    <div class="q-foot">${A.length ? `<button class="q-all" data-act="qall">Barcha javoblar (${A.length}) →</button>` : '<span></span>'}<button class="q-all q-fire" data-act="qtop">🔥 Faol obunachilar</button></div>
  </div></section>`;
}
// 🔥 Faol obunachilar: Kun savoliga eng uzoq ketma-ket javob berayotgan top 10 (ma'lumot sync'da bor, bazaga qo'shimcha so'rov yo'q)
// 🔥 Har kuni seriya oshganda: katta "+1" oynasi
const SK_GOALS = [3, 7, 14, 30, 50, 100, 365];
function streakPop(n, lost) {
  const goal = SK_GOALS.find(g => g > n), rows = realUsers().filter(x => !x.blocked && x.sk > 0 && x.id !== me().id);
  const rank = n > 0 ? rows.filter(x => x.sk > n).length + 1 : 0;
  const msg = n === 1 ? (lost ? `${lost} kunlik seriya uzilgan edi, lekin bugundan yangisi boshlandi 💪` : 'Birinchi olov yondi! Har kuni javob bering — 3 kun javob bermasangiz, seriya o‘chadi.')
    : SK_GOALS.includes(n) ? `Zo‘r! ${n} kunlik marraga yetdingiz 🏅` : 'Ajoyib, olovni o‘chirmang!';
  $('#modal-root').innerHTML = `<div class="scrim sk-scrim" data-act="close-sheet"><div class="sk-pop" role="dialog" aria-modal="true" aria-label="Seriya">
    <div class="sk-fire" aria-hidden="true">🔥</div><div class="sk-plus">+1 seriya</div>
    <div class="sk-total">Jami: <b>${n}</b> kun</div>
    <p class="sk-msg">${msg}</p>
    <div class="sk-stats">${goal ? `<div><b>${goal - n}</b><span>kun qoldi · ${goal} kunlik marragacha</span></div>` : ''}${rank ? `<div><b>${rank}-o‘rin</b><span>🔥 Faol obunachilar</span></div>` : ''}</div>
    ${goal ? `<div class="sk-bar" aria-hidden="true"><i style="width:${Math.round(n / goal * 100)}%"></i></div>` : ''}
    <p class="sk-hint">Ertaga yana Kun savoliga javob bering ✨</p>
    <button class="btn acc full" data-act="close-sheet-btn">OK</button></div></div>`;
  const b = $('#modal-root .sk-pop .btn'); b && b.focus();
  try { navigator.vibrate && navigator.vibrate([30, 40, 60]); } catch (e) {}
}
function qTopSheet() {
  const u = me(), rows = realUsers().filter(x => !x.blocked && x.sk > 0).sort((a, b) => b.sk - a.sk || a.id - b.id);
  const top = rows.slice(0, 10), mine = rows.findIndex(x => x.id === u.id), medal = i => ['🥇', '🥈', '🥉'][i] || `<b class="rank">${i + 1}</b>`;
  return `<h2>🔥 Faol obunachilar</h2><p class="muted" style="margin:-4px 0 12px">Kun savoliga eng ko‘p kun javob berayotganlar. 2 kungacha o‘tkazib yuborsangiz ham seriya saqlanadi, 3 kun javob bermasangiz — 0 ga tushadi.</p>
  <div class="card" style="padding:4px 16px">${top.map((x, i) => `<a href="/@${esc(x.u)}" data-link class="li${x.id === u.id ? ' me-row' : ''}"><span style="width:30px;text-align:center;font-size:20px">${medal(i)}</span>${avatar(x, 40)}<span style="flex:1;min-width:0"><b>${NM(x)}</b><span class="muted" style="display:block">@${esc(x.u)}</span></span><b style="font-size:16px">🔥 ${x.sk}</b></a>`).join('') || '<p class="muted">Hali hech kimda seriya yo‘q. Bugun va ertaga javob bering, birinchi bo‘lasiz! 🔥</p>'}</div>
  <div class="card" style="background:#121212;color:#fff;margin-top:10px"><b>${mine >= 0 ? `Siz ${mine + 1}-o‘rindasiz · 🔥 ${rows[mine].sk} kun` : (u.sk || 0) > 0 ? `🔥 ${u.sk} kun` : 'Sizda hali seriya yo‘q'}</b>${mine < 0 || mine >= 10 ? '<p style="margin:6px 0 0;color:#ccc;font-size:14px">Har kuni Kun savoliga javob yozing va top 10 ga chiqing.</p>' : ''}</div>`;
}
function qSheet() {
  const A = DB.daily || [], u = me();
  if (!A.some(a => a.uid === u.id) && A.length) return `<h2>✦ Kun savoli</h2><p style="margin:-4px 0 12px;font-weight:700">${esc(qText())}</p>
    <div class="card" style="text-align:center"><div style="font-size:40px">🔒</div><b style="display:block;margin:6px 0 4px">${A.length} kishi javob berdi</b><p class="muted" style="margin:0 0 12px">Ularning javoblarini ko‘rish uchun avval o‘zingiz javob bering.</p>
    <div class="row" style="justify-content:center;margin-bottom:12px">${A.slice(0, 6).map((a, i) => `<span style="margin-left:${i ? -10 : 0}px;display:inline-flex;border-radius:50%;box-shadow:0 0 0 2px var(--card,#fff)">${avatar(user(a.uid), 34)}</span>`).join('')}</div>
    <form class="q-form" data-form="qans"><label class="sr" for="q-in">Javobingiz</label><input id="q-in" maxlength="200" placeholder="Javobingizni yozing…" autocomplete="off"><button class="q-send" aria-label="Yuborish">➤</button></form></div>`;
  return `<h2>✦ Kun savoli</h2><p style="margin:-4px 0 12px;font-weight:700">${esc(qText())}</p>
  <div class="stack" style="gap:8px">${A.map(a => { const w = user(a.uid); return `<div class="q-row"><a href="/@${esc(w.u)}" data-link aria-label="@${esc(w.u)} profili">${avatar(w, 34)}</a><div style="flex:1;min-width:0"><div class="row" style="gap:6px"><a href="/@${esc(w.u)}" data-link style="text-decoration:none;color:inherit">${NM(w)}</a><span class="muted" style="font-size:12px">${ago(a.t)}</span></div><div>${esc(a.text)}</div></div>
    <button class="pill ${a.liked ? 'on' : ''}" data-act="qlike" data-id="${a.id}" aria-label="Yoqtirish">${I.heart(a.liked)}${a.likes || ''}</button>
    ${a.uid === u.id ? `<button class="pill" data-act="qdel" data-id="${a.id}" aria-label="O‘chirish">✕</button>` : ''}</div>`; }).join('') || '<p class="muted">Hali javob yo‘q.</p>'}</div>`;
}

let HOMETAB = 'all';
// 🤝 "Siz bilishingiz mumkin": umumiy do'stlar va umumiy guruhlar bo'yicha (hammasi telefonda hisoblanadi, bazaga so'rov yo'q)
function suggestions(n = 8) {
  const u = me(); if (!u) return [];
  const fw = new Set(following(u.id)), hidden = (() => { try { return new Set(JSON.parse(localStorage.getItem('lahzam_sug_hide') || '[]')); } catch (e) { return new Set(); } })();
  const myGroups = DB.chats.filter(c => c.type === 'group' && c.members.includes(u.id));
  const score = new Map(), why = new Map(), add = (id, v, w) => { score.set(id, (score.get(id) || 0) + v); if (!why.has(id)) why.set(id, w); };
  fw.forEach(f => following(f).forEach(x => add(x, 3, 'Umumiy do‘stlar')));
  followers(u.id).forEach(x => add(x, 5, 'Sizni kuzatadi'));
  myGroups.forEach(c => c.members.forEach(x => add(x, 1, 'Umumiy guruh: ' + c.name)));
  return [...score.entries()].filter(([id]) => id !== u.id && !fw.has(id) && !hidden.has(id) && (user(id) || {}).u && !user(id).sys && !user(id).blocked)
    .sort((a, b) => b[1] - a[1]).slice(0, n).map(([id]) => ({ u: user(id), why: why.get(id) }));
}
function suggestCard() {
  const L = suggestions(); if (!L.length) return '';
  return `<div class="card sug"><b class="sug-h">${e3('🤝', 24)} Siz bilishingiz mumkin</b><div class="sug-row">${L.map(({ u: w, why }) => `<div class="sug-it"><button class="sug-x" data-act="sughide" data-id="${w.id}" aria-label="Yashirish">✕</button><a href="/@${esc(w.u)}" data-link>${avatar(w, 56)}<b>${esc(w.name.split(' ')[0])}</b><span>${esc(why.length > 22 ? why.slice(0, 21) + '…' : why)}</span></a><button class="btn acc" data-act="follow" data-id="${w.id}">Kuzatish</button></div>`).join('')}</div></div>`;
}
const CMP = { poll: null, quote: null, at: null }; // post yozish maydoni holati
/* ---------------- views ---------------- */
// 📸 Lahza vaqti: har kuni tasodifiy paytda hamma bir vaqtda suratga oladi. O'zingiznikini joylamaguncha boshqalarnikini ko'rmaysiz
let LV_IMG = null;
// 📷 Fayl tanlash: input sahifada doim turadi (yashirin emas, faqat ko'rinmas), tugma esa <label> — iPhone/Android'da ishonchli ochiladi
function lvInput() {
  let f = document.getElementById('lv-file'); if (f) return f;
  f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.id = 'lv-file'; f.className = 'sr'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true');
  document.body.appendChild(f); return f;
}
lvInput();
// O'z vaqtida: to'g'ridan-to'g'ri kamera. Kechikkanda: galereyadan ham tanlash mumkin
let LV_RETAKE = false, LV_RETAKEN = false;
document.addEventListener('click', e => { const l = e.target.closest('label[for="lv-file"]'); if (!l) return; if (!l.closest('.sheet')) LV_RETAKE = !!l.dataset.retake; const f = lvInput(); if (l.dataset.lvcam) f.setAttribute('capture', 'environment'); else f.removeAttribute('capture'); }, true);
const lvLeft = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function lvCard() {
  const L = DB.lv; if (!L) return '';
  const left = L.at + L.win - now(), open = left > 0, hm = new Date(L.at + 5 * 36e5).toISOString().slice(11, 16);
  if (!L.mine) return `<section class="lv-card${open ? ' lv-live' : ''}" aria-label="Lahza vaqti"><span class="lv-ill" aria-hidden="true">${e3('📸', 96)}</span><div class="lv-tx">
    <div class="lv-head">${open ? '<span class="lv-dot" aria-hidden="true"></span>' : ''}<b><span class="lv-em">📸 </span>Lahza vaqti</b><span class="lv-time">${open ? `<span id="lv-left">${lvLeft(left)}</span> qoldi` : hm + ' da edi'}</span></div>
    <p>${open ? 'Hozir! Atrofingizda nima bo‘layotgan bo‘lsa, shuni suratga oling. Hamma bir vaqtda 🔥' : L.n ? `Bugun ${L.n} kishi lahzasini joyladi. Ko‘rish uchun o‘zingiznikini joylang (“kechikkan” deb belgilanadi).` : 'Bugun hali hech kim joylamadi. Birinchi bo‘ling!'}</p>
    ${!open && L.n ? `<div class="lv-blur" aria-hidden="true">${Array.from({ length: Math.min(L.n, 4) }, (_, i) => `<i style="--h:${i * 47}"></i>`).join('')}</div>` : ''}</div>
    <label class="btn ${open ? 'acc' : 'dark'} full lv-go" for="lv-file" role="button" data-lvcam="${open ? 1 : ''}"><span class="lv-em">📷 </span>${open ? 'Suratga olish' : 'Lahza joylash'}</label></section>`;
  const P = L.posts || [];
  const retake = open && me() && me().star && !LV_RETAKEN ? `<label class="btn ghost full" style="margin-bottom:10px" for="lv-file" role="button" data-lvcam="1" data-retake="1">🔁 Qayta olish <span class="tag" style="margin-left:6px">✦ Lahzam+ · 1 marta</span></label>` : '';
  return `<section class="lv-card" aria-label="Bugungi lahzalar"><div class="lv-head"><b>📸 Bugungi lahzalar</b><span class="lv-time">${hm} · ${P.length} kishi · <a href="/arxiv" data-link style="color:inherit">🗓 Arxiv</a></span></div>${retake}
    <div class="lv-grid">${P.map(p => { const w = user(p.uid); return `<button class="lv-item" data-act="lvview" data-id="${p.id}"><img src="${esc(p.img)}" alt="${esc(w.name)} lahzasi" loading="lazy">${(p.likes || []).length ? `<span class="lv-lk">❤️ ${p.likes.length}</span>` : ''}<span class="lv-who">${esc(String(w.name).split(' ')[0])} ${p.late ? `· ⏰ ${p.late} daq` : '· ⚡'}</span></button>`; }).join('')}</div></section>`;
}
setInterval(() => {
  const L = DB.lv; if (!L || L.mine) return; const el = document.getElementById('lv-left'), left = L.at + L.win - now();
  if (el) el.textContent = lvLeft(left);
  if (left <= 0 && el && !busy() && !L.over) { L.over = 1; render(); }
}, 1000);
document.addEventListener('change', async e => {
  if (e.target.id !== 'gph-file' || !e.target.files[0]) return;
  const cid = e.target.dataset.c, f = e.target.files[0]; e.target.value = '';
  let img; try { img = await compressImage(f, 512); } catch (err) { return toast('Rasmni o‘qib bo‘lmadi', true); }
  toast('Yuklanmoqda…'); const r = await server({ t: 'gphoto', chat: cid, photo: img }, 'Guruh rasmi qo‘yildi ✅'); if (r.ok) sync(true);
});
document.addEventListener('change', async e => {
  if (e.target.id !== 'lv-file' || !e.target.files[0]) return;
  const file = e.target.files[0]; e.target.value = '';
  try { LV_IMG = await compressImage(file); } catch (err) { toast('Rasmni o‘qib bo‘lmadi', true); return; }
  sheet(`<h2>📸 Lahzangiz</h2><img src="${LV_IMG}" alt="Tanlangan surat" style="width:100%;max-height:60vh;object-fit:cover;border-radius:18px;display:block">
    <input class="inp" id="lv-cap" ${me() && me().u === 'none' ? '' : 'maxlength="140"'} placeholder="Izoh (ixtiyoriy): hozir nima qilyapsiz?" style="margin-top:10px">
    <button class="btn acc full" style="margin-top:10px" data-act="lvsend">Joylash</button><label class="btn ghost full" style="margin-top:8px" for="lv-file" role="button" data-lvcam="${DB.lv && DB.lv.at + DB.lv.win > now() ? 1 : ''}">Boshqa surat</label>`);
});
// ✍️ Post yozish: lentada emas, alohida oynada (chetida ✕). Holati (matn, rasm, Lahza) qayta chizilganda saqlanadi
function composeForm() {
  const u = me(); if (!u) return '';
  return `    <form class="comp comp-d cmp-form" data-form="post">
  <div class="cd-rail" aria-hidden="true">${avatar(u, 42)}<span class="cd-line"></span><span class="cd-dot"></span></div>
  <div class="cd-main">
    <div class="cd-who">${NM(u)}<span class="muted">@${esc(u.u)}</span></div>
    <label><span class="sr">Post matni</span><textarea id="post-text" rows="2" maxlength="${LIMIT.post + 100}" placeholder="Nima gap, ${esc(u.name.split(' ')[0])}?"></textarea></label>
    <div id="post-prev"></div>
    ${CMP.poll ? `<div class="cmp-poll"><input id="pp-q" maxlength="140" placeholder="So‘rovnoma savoli" value="${esc(CMP.poll.q)}">${CMP.poll.opts.map((o, i) => `<input class="pp-o" data-i="${i}" maxlength="60" placeholder="${i + 1}-variant" value="${esc(o)}">`).join('')}
      <div class="row" style="gap:6px">${CMP.poll.opts.length < 4 ? '<button type="button" class="cd-chip" data-act="ppadd">+ Variant</button>' : ''}<button type="button" class="cd-chip" data-act="cmppoll">✕ Olib tashlash</button></div></div>` : ''}
    ${CMP.quote ? `<div class="cmp-quote"><button type="button" class="cmp-x" data-act="cmpunquote" aria-label="Iqtibosni olib tashlash">✕</button>${quoteCard(CMP.quote)}</div>` : ''}
    <div class="cd-chips">
      <label class="cd-chip cd-img" aria-label="Rasm qo‘shish"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>Rasm<input type="file" accept="image/*" id="post-img" class="sr"${(me() || {}).star ? ' multiple' : ''}></label>
      <label class="cd-chip cd-img" aria-label="Video qo‘shish (1 daqiqagacha)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10.5l5-3v9l-5-3z"/></svg>Video<input type="file" accept="video/*" id="post-vid" class="sr"></label>
      <label class="cd-chip" title="24 soatdan keyin yo‘qoladi"><input type="checkbox" id="post-lahza" class="sr"><span>⏳ Lahza</span></label>
      <button type="button" class="cd-chip${CMP.poll ? ' on' : ''}" data-act="cmppoll">📊 So‘rovnoma</button>
      ${u.star ? `<button type="button" class="cd-chip${CMP.at ? ' on' : ''}" data-act="cmpsched">⏰ ${CMP.at ? new Date(CMP.at).toLocaleString('uz-UZ', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Keyinroq'}</button>` : ''}
      <button type="button" class="cd-chip" data-act="cd-ins" data-v="#"># Teg</button>
      <button type="button" class="cd-chip" data-act="cd-ins" data-v="@">@ Belgilash</button>
    </div>
    <div class="cd-foot"><span class="counter" id="post-count">0 / ${LIMIT.post}</span><button class="btn cd-go">Joylash</button></div>
  </div>
</form>`;
}
function renderCompose() {
  let L = document.getElementById('cmp-layer'); if (!L) return;
  const ta = $('#post-text'), keep = ta ? ta.value : null, lz = $('#post-lahza'), lzOn = !!(lz && lz.checked);
  L.innerHTML = `<div class="cmp-dim" data-act="cmpclose"></div><div class="cmp-box" role="dialog" aria-modal="true" aria-labelledby="cmp-h">
    <div class="cmp-head"><b id="cmp-h">Yangi post</b><button type="button" class="cmp-x" data-act="cmpclose" aria-label="Yopish"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>${composeForm()}</div>`;
  const t2 = $('#post-text');
  if (keep != null) { t2.value = keep; } else draftRestore();
  if (lzOn) $('#post-lahza').checked = true;
  if (POSTIMG) { const pv = $('#post-prev'); if (pv) pv.innerHTML = pprevHtml(); } else if (POSTVID) { const pv = $('#post-prev'); if (pv) pv.innerHTML = pvidHtml(); }
  bindCounter('#post-text', '#post-count', LIMIT.post); t2.dispatchEvent(new Event('input', { bubbles: true }));
}
function openCompose(then) {
  if (!me()) return go('/kirish');
  let L = document.getElementById('cmp-layer');
  if (!L) { L = document.createElement('div'); L.id = 'cmp-layer'; document.body.appendChild(L); document.body.classList.add('cmp-open'); renderCompose(); }
  const t = $('#post-text'); if (t) setTimeout(() => { t.focus(); then && then(t); }, 60);
}
function closeCompose() { const L = document.getElementById('cmp-layer'); if (L) L.remove(); document.body.classList.remove('cmp-open'); }
const cmpRefresh = () => document.getElementById('cmp-layer') ? renderCompose() : render();
// 🎂 Kuzatgan odamingizning tug'ilgan kuni: tabriklash va Lahzam+ sovg'a qilish (bugunga yopilsa, ertagacha chiqmaydi)
function bdBanner(u) {
  const day = new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10); let off = ''; try { off = localStorage.getItem('lz_bd_off') || ''; } catch (e) {}
  if (off === day) return '';
  const list = following(u.id).map(id => user(id)).filter(x => x && !x.system && !x.blocked && bdToday(x.bd)).slice(0, 3);
  if (!list.length) return '';
  return `<section class="bd-ban" aria-label="Tug‘ilgan kunlar"><button class="bd-x" data-act="bdoff" aria-label="Yopish">✕</button>
    ${list.map(x => `<div class="bd-row">${avatar(x, 44)}<span style="flex:1;min-width:0"><b>🎂 Bugun ${esc(String(x.name || x.u).split(' ')[0])}ning tug‘ilgan kuni!</b><span class="muted" style="display:block">@${esc(x.u)} ni tabriklang 🎉</span></span></div>
      <div class="row" style="gap:8px;margin-top:8px"><button class="btn ghost" style="flex:1;height:42px" data-act="bdwish" data-id="${x.id}">🎉 Tabriklash</button><a class="btn acc" style="flex:1;height:42px" href="${PLUS_BUY}?text=${encodeURIComponent(`Assalomu alaykum! Do‘stim @${x.u} ga tug‘ilgan kuni uchun Lahzam+ sovg‘a qilmoqchiman. Mening username: @${u.u}`)}" target="_blank" rel="noopener">🎁 Lahzam+ sovg‘a</a></div><p class="muted" style="margin:6px 0 0;font-size:12px;text-align:center">Lahzam+ ni @xarp01 orqali do‘stingizga sovg‘a qilasiz</p>`).join('')}</section>`;
}
// 🚀 Yangi foydalanuvchi uchun 4 qadam (birinchi 7 kun): bo'sh lenta o'rniga aniq yo'l — har qadam bajarilganda o'zi belgilanadi
function obCard(u) {
  if (!u || !u.joined || Date.now() - u.joined > 7 * 864e5) return '';
  try { if (localStorage.getItem('lz_ob_x')) return ''; } catch (e) {}
  const st = [
    [!!u.photo, '👤', 'Profil rasmini qo‘ying', 'data-act="editprofile"'],
    [DB.posts.some(p => p.uid === u.id), '✏️', 'Birinchi postingizni yozing', 'data-act="compose"'],
    [DB.chats.some(c => c.type === 'group' && c.members.includes(u.id)), '👥', 'Bitta guruhga qo‘shiling', 'href="/guruhlar" data-link'],
    [following(u.id).length >= 3, '👥', '3 kishini kuzating', 'href="/qidiruv" data-link'],
  ], done = st.filter(x => x[0]).length;
  if (done === st.length) return '';
  return `<section class="card ob" aria-label="Boshlash uchun qadamlar">${e3('🚀', 76, 'ob-rk')}<div class="ob-h"><b>Lahzam’ni boshlang</b><span class="muted">${done} / ${st.length}</span><button class="ob-x" data-act="obx" aria-label="Yopish">✕</button></div>
    <div class="ob-bar"><i style="width:${done / st.length * 100}%"></i></div>
    ${st.map(([ok, e, t, at]) => ok ? `<div class="ob-s ok"><span>✓</span><s>${t}</s></div>` : `<${at.startsWith('href') ? 'a' : 'button type="button"'} class="ob-s" ${at}><span>${e3(e, 24)}</span>${t}<i>→</i></${at.startsWith('href') ? 'a' : 'button'}>`).join('')}</section>`;
}
function home() {
  const u = me();
  const tags = (SESSION && SESSION.tags) || [], tagRe = tags.length ? new RegExp('#(' + tags.map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\p{L}0-9_])', 'iu') : null;
  if (!tagRe && HOMETAB === 'tags') HOMETAB = 'all';
  const posts = DB.posts.filter(alive).filter(p => !FEED.hold.has(p.id)).filter(p => HOMETAB !== 'tags' || tagRe.test(p.text)).sort((a, b) => ((b.boost > now()) - (a.boost > now())) || b.t - a.t);
  const fnw = feedNew();
  return `<div class="shell">${header('', 'Ochiq maydon<i class="dt-dot">.</i>')}${fnw ? `<button type="button" id="fnew" data-act="fnew">↑ ${fnw} ta yangi post</button>` : ''}
  <div class="pad stack">
    <p class="slogan">Lahza hammamizni birlashtiradi</p>
    ${bdBanner(u)}
    ${lzRing()}
    ${DESK.matches ? lvCard() : lvCardM()}
    ${obCard(u)}
    ${DESK.matches ? qCard() : qBar()}
    ${DESK.matches ? anEntry() : ''}
    <button type="button" class="home-new" data-act="compose">${avatar(u, 38)}<span class="hn-t">Nima gap, ${esc(u.name.split(' ')[0])}?</span><b>+ Post</b></button>
    ${tags.length ? `<div class="home-tabs" role="tablist"><button role="tab" class="${HOMETAB === 'all' ? 'on' : ''}" data-act="hometab" data-id="all" aria-selected="${HOMETAB === 'all'}">🌍 Hammasi</button><button role="tab" class="${HOMETAB === 'tags' ? 'on' : ''}" data-act="hometab" data-id="tags" aria-selected="${HOMETAB === 'tags'}">🏷 Teglarim</button></div>${HOMETAB === 'tags' ? `<div class="tagrow">${tags.map(x => `<a href="/t/${encodeURIComponent(x)}" data-link>#${esc(x)}</a>`).join('')}</div>` : ''}` : ''}
    ${posts.map(p => postCard(p)).join('') || `<div class="card muted">${HOMETAB === 'tags' ? 'Kuzatayotgan teglaringiz bilan hali post yo‘q.' : 'Hali post yo‘q.'}</div>`}
    <p class="muted ver">Lahzam v${VERSION} · <a href="/yangiliklar" data-link>nimalar yangi?</a></p>
  </div>${dock('home')}</div>`;
}
after.games = () => loadGLB();
after.profile = () => { gpInd(); if (SESSION && !GLB.rows) loadGLB(); };
function bindCounter(ta, ct, max) {
  const t = $(ta), c = $(ct); if (!t || !c) return;
  const up = () => { const n = t.value.length; c.textContent = `${n} / ${max}`; c.className = 'counter' + (n > max ? ' over' : n > max - 50 ? ' warn' : ''); const b = t.form && t.form.querySelector('button.btn'); if (b) b.disabled = n > max; };
  t.addEventListener('input', up); up();
}

/* auth */
let AUTH = { step: 'start', email: '' };
/* 🔑 Kirish sahifasi. Yangi akkaunt faqat Google bilan; username va parol — bor akkauntlar uchun */
const lsG = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const AUF = { w: undefined, u: null }; // chaqirgan do'st
const auLast = () => { try { const l = JSON.parse(lsG('lz_last')); return l && l.u ? l : null; } catch (e) { return null; } };
const auFrom = () => { let f = null; try { f = sessionStorage.getItem('lz_from'); } catch (e) {} return f || (auLast() ? null : lsG('lz_ref')); };
const auAv = (w, s) => `<span class="av" style="width:${s}px;height:${s}px;background:${/^#[0-9a-f]{6}$/i.test(w.color || '') ? w.color : '#BFF0D9'};font-size:${Math.round(s * .4)}px">${esc((w.name || w.u || '?')[0]).toUpperCase()}${w.photo ? `<img src="${esc(w.photo)}" alt="" data-hide-err>` : ''}</span>`;
document.addEventListener('error', e => { if (e.target.matches && e.target.matches('img[data-hide-err]')) e.target.remove(); }, true);
const GOOG = '<svg width="24" height="24" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const auG = (id, t) => `<div class="gwrap big"><a class="gfake" id="${id}" rel="nofollow" ${gHref() ? `href="${gHref()}"` : ''}>${GOOG}<span>${t}</span></a></div>`;
const auRing = (a, b, o) => `<svg class="au-rg" viewBox="0 0 390 440" aria-hidden="true"><ellipse cx="195" cy="220" rx="${a}" ry="${b}" transform="rotate(-16 195 220)" fill="none" stroke="currentColor" stroke-opacity="${o}" stroke-width="1.6"/></svg>`;
// halqa bo'ylab sekin aylanadigan narsalar: [ichi, o'lchami, ichki/tashqi halqa, joyi %, turganda x, y]
const auOrb = L => L.map(([h, sz, k, p, x, y]) => `<span class="au-o o${k}" style="width:${sz}px;height:${sz}px;left:${x - sz / 2}px;top:${y - sz / 2}px;--p:${p}">${h}</span>`).join('');
const auP = (l, c) => `<span class="av" style="width:100%;height:100%;background:${c}">${l}<i></i></span>`;
function auScene(w) {
  if (w) return `<div class="au-sc" aria-hidden="true"><div class="au-in">${auRing(150, 66, .6)}${auRing(206, 124, .2)}<div class="au-c au-who">${auAv(w, 148)}</div>${auOrb([[e3('yurak', 62), 62, 2, 4, 86, 128], [e3('✨', 40), 40, 2, 36, 318, 120], [e3('💌', 62), 62, 2, 58, 310, 302], [e3('🎉', 52), 52, 2, 82, 74, 300]])}</div></div>`;
  return `<div class="au-sc" aria-hidden="true"><div class="au-in"><div class="au-gl"></div>${auRing(172, 118, .8)}${auRing(214, 160, .14)}<div class="au-c">${e3('logo', 168, 'au-lg')}</div>${auOrb([
    [auP('M', 'linear-gradient(160deg,#D2F8E4,#9DE8C4)'), 60, 1, 4, 52, 180], [auP('J', 'linear-gradient(160deg,#DAEDFF,#AFD6FF)'), 54, 1, 30, 330, 146], [auP('A', 'linear-gradient(160deg,#FFD6E4,#FFAFCB)'), 52, 1, 54, 340, 290], [auP('N', 'linear-gradient(160deg,#DED6FF,#BBADFF)'), 48, 1, 79, 76, 312],
    [e3('yurak', 54), 54, 2, 12, 122, 76], [e3('🎭', 62), 62, 2, 37, 262, 66], [e3('⚡', 32), 32, 2, 58, 372, 214], [e3('📸', 54), 54, 2, 74, 214, 372], [e3('💬', 44), 44, 2, 93, 24, 250]])}</div></div>`;
}
function auth() {
  const s = AUTH.step, back = act => `<button type="button" class="au-b" data-act="${act}" aria-label="Orqaga">${I.back}</button>`;
  if (s === 'username' || s === 'name') {
    const n = s === 'username' ? 1 : 2, nav = `<div class="au-nav">${back(n === 1 ? 'auth-start' : 'auth-un')}<span class="au-pr" role="img" aria-label="${n}-qadam, jami 3"><i class="on"></i><i class="${n > 1 ? 'on' : ''}"></i><i></i></span><small>${n} / 3</small></div>`;
    if (n === 1) return `<div class="au au-st"><form class="au-w" data-form="auun" novalidate>${nav}<div class="au-m">${e3('✏️', 92, 'au-ic')}<h1>Username tanlang</h1><p>Do‘stlaringiz sizni shu nom bilan topadi</p>
      <div class="au-f" id="un-b"><em>@</em><input id="un" required autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="15" placeholder="username" aria-label="Username" aria-describedby="un-hint" value="${esc(AUTH.un || '')}"></div>
      <div class="hint" id="un-hint" aria-live="polite"></div><div id="un-sug"></div>
      ${AUTH.owner ? '<p class="au-nt">👑 Siz Lahzam egasisiz: bu akkauntga faqat Google orqali kiriladi</p>' : `<p class="au-nt">✅ ${esc(AUTH.email)} tasdiqlandi. Keyin ham shu Google bilan kirasiz, parol kerak emas</p>`}</div>
      <button class="au-go" id="su-btn" disabled>Davom etish</button></form></div>`;
    const pic = AUTH.photo || AUTH.pic, w = { name: AUTH.name || AUTH.un, color: '#FFC9DA', photo: pic };
    return `<div class="au au-st"><form class="au-w" data-form="signup" novalidate>${nav}<div class="au-m au-ce"><label class="au-pic"><span id="au-pv">${auAv(w, 140)}</span>${e3('📸', 60)}<input type="file" accept="image/*" class="sr" id="au-ph" aria-label="Rasm tanlash"></label><h1>Ism va rasm</h1><p>Rasmni keyin ham qo‘ysa bo‘ladi</p>
      <div class="au-f"><input id="nm" required maxlength="40" placeholder="Ism Familiya" autocomplete="name" aria-label="Ismingiz" value="${esc(AUTH.name || '')}"></div><div class="hint bad" id="su-hint" role="alert"></div></div>
      <button class="au-go" id="su-btn">Davom etish</button></form></div>`;
  }
  let adding = null; try { adding = sessionStorage.getItem('lz_adding'); } catch (e) {}
  const w = adding ? null : AUF.w, l = adding || w ? null : auLast(), nm = x => esc(String(x.name || x.u).split(' ')[0]);
  return `<div class="au${w ? ' au-v' : ''}"><div class="au-w">${auScene(w)}<div class="au-ft">
    ${adding ? `<div class="au-add"><span>Ikkinchi akkaunt qo‘shilmoqda. <b>@${esc(adding)}</b> saqlanib turibdi</span><button type="button" data-act="accback">Bekor qilish</button></div>` : !w && !l && Date.now() < Date.UTC(2026, 11, 31, 19, 0, 0) ? `<span class="au-gift">${e3('🎁', 22)}Yangi yilgacha qo‘shilganlarga 1 oy Lahzam+</span>` : ''}
    <h1>${w ? nm(w) + ' sizni Lahzam’da kutyapti' : l ? 'Qaytganingizdan xursandmiz!' : 'Lahza hammamizni birlashtiradi'}</h1>
    ${w ? '<p class="au-sb">Kirsangiz, profilini darhol ko‘rasiz</p>' : ''}
    ${l ? `<div class="au-last"><button type="button" data-act="aulast">${auAv(l, 46)}<span><b>${esc(l.name)}</b><small>@${esc(l.u)} bo‘lib davom etish</small></span>${GI('chev', 22)}</button><button type="button" class="au-x" data-act="aulastx" aria-label="Bu akkauntni unutish">${GI('x', 18)}</button></div>` : ''}
    ${INAPP ? `<div class="au-ia"><span>Bu oyna boshqa ilova ichida ochilgan. Google kirgizmasa, brauzerda oching</span><button type="button" data-act="auopen">${ANDROID ? 'Chrome’da ochish' : 'Havolani nusxalash'}</button></div>` : ''}
    ${auG('glink', 'Google bilan davom etish')}
    <button type="button" class="au-un" data-act="aulogin">Username bilan kirish</button>
    <p class="au-ln">${l || w ? '' : 'Yangi akkaunt ham Google bilan ochiladi · '}<a href="https://lahzam.uz" target="_blank" rel="noopener">Loyiha haqida</a></p></div></div></div>`;
}
const EYE = on => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>${on ? '<path d="M4 4l16 16"/>' : ''}</svg>`;
function auLogin(name = '') {
  sheet(`<div class="au-sh"><h2>Kirish</h2><form data-form="login" novalidate>
    <label for="lu">Username</label><div class="au-f"><em>@</em><input id="lu" required autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="username" value="${esc(name)}"></div><div class="hint" id="lu-hint" aria-live="polite"></div>
    <label for="lp">Parol</label><div class="au-f"><input id="lp" type="password" required autocomplete="current-password" minlength="1"><button type="button" class="au-eye" data-act="aueye" aria-label="Parolni ko‘rsatish">${EYE(false)}</button></div><div class="hint bad" id="li-hint" role="alert"></div>
    <button type="button" class="au-fg" data-act="auforgot">Parolni unutdim</button><p class="au-fgt" id="au-fgt" hidden>Gmail ulagan bo‘lsangiz: pastdagi Google bilan kiring, keyin Sozlamalarda yangi parol qo‘ying. Gmail ulanmagan bo‘lsa, parolni tiklab bo‘lmaydi.</p>
    <button class="au-go" id="li-btn">Kirish</button></form><a class="au-sg" rel="nofollow" href="${gHref()}">${GOOG}Google bilan davom etish</a></div>`);
  const lu = $('#lu'), lh = $('#lu-hint'); let t, q = 0; (name ? $('#lp') : lu).focus({ preventScroll: true });
  lu.addEventListener('input', () => {
    lu.value = lu.value.toLowerCase().replace(/[\s@]/g, ''); clearTimeout(t); q++; lh.textContent = ''; const v = lu.value; if (v.length < 3) return;
    t = setTimeout(async () => { const my = ++q, r = await api('auth/username?u=' + encodeURIComponent(v)); if (my !== q) return; lh.textContent = r.taken ? '👋 Akkaunt topildi' : r.ok ? 'Bunday akkaunt yo‘q. Yangi ochish uchun Google’ni bosing' : ''; lh.className = 'hint ' + (r.taken ? 'ok' : 'bad'); }, 350);
  });
}
/* 🎉 3-qadam: birinchi marta kirganda 3 kishini kuzatish */
function welOpen() {
  const u = me(); if (!u || document.getElementById('wel')) return true;
  if (SESSION && SESSION.termsOk === false) return true; if (DB.users.length < 2) return true; // rozilik va ro'yxat kelishini kutamiz
  const have = new Set(following(u.id)), S = suggestions(3).map(x => x.u), rest = realUsers().filter(w => w.id !== u.id && !w.blocked && !have.has(w.id) && !S.includes(w)).sort((a, b) => (b.on ? 1 : 0) - (a.on ? 1 : 0) || followers(b.id).length - followers(a.id).length), L = S.concat(rest).slice(0, 3);
  const d = document.createElement('div'); d.id = 'wel'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Xush kelibsiz');
  d.innerHTML = `<div class="au-w"><div class="au-sc" aria-hidden="true"><div class="au-in">${auRing(150, 66, .45)}<div class="au-c">${e3('yulduz', 186)}</div>${auOrb([[e3('🎉', 70), 70, 0, 0, 74, 130], [e3('🚀', 74), 74, 0, 0, 322, 320]])}</div></div>
    <div class="au-ft"><h1>Xush kelibsiz, ${esc(u.name.split(' ')[0])}!</h1>${L.length ? `<p class="au-sb">Bir nechta odamni kuzating, lentangiz jonlansin</p><div class="wel-l">${L.map(w => `<div>${avatar({ ...w, _in: 1 }, 56)}<b>${esc(w.name.split(' ')[0])}</b><button type="button" data-act="welf" data-id="${w.id}">Kuzatish</button></div>`).join('')}</div>` : ''}<button type="button" class="au-go" data-act="welx">Boshlash</button></div></div>`;
  document.body.append(d); return true;
}
function checkUsername(v, star) {
  if (!v) return ['', null];
  if (v.length < 3) return ['Kamida 3 belgi', false];
  if (v.length < 4 && !star && !AUTH.owner) return ['3 harfli username faqat ✦ Lahzam+ uchun. Kamida 4 belgi', false];
  if (v.length > 15) return ['Ko‘pi bilan 15 belgi', false];
  if (!/^[a-z0-9._]+$/.test(v)) return ['Faqat kichik harf, raqam, nuqta (.) va pastki chiziq (_)', false];
  if (/^[0-9]/.test(v)) return ['Username raqam bilan boshlanmasin', false];
  if (!/[a-z]/.test(v)) return ['Faqat raqam bo‘lmasin: kamida bitta harf kerak', false];
  if ((v.match(/\./g) || []).length > 2) return ['Ko‘pi bilan 2 ta nuqta (.)', false];
  if (/^\.|\.$/.test(v) || v.includes('..')) return ['Nuqta boshida, oxirida yoki ketma-ket bo‘lmasin', false];
  if ((RESERVED.includes(v) || ['flappy', 'tetris', '2048'].includes(v)) && !(v === 'musoxon' && AUTH.owner)) return [`@${v} band ❌`, false];
  return [`@${v} bo‘sh ✅`, true];
}
let GCFG; try { GCFG = localStorage.getItem('lahzam_gcid') || undefined; } catch (e) {}
// Google skriptini oldindan yuklash (kirish sahifasida tugma darhol chiqishi uchun)
function loadGsi(cb) {
  if (window.google && google.accounts) return cb && cb();
  let sc = document.getElementById('gsi');
  if (!sc) { sc = document.createElement('script'); sc.id = 'gsi'; sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true; document.head.appendChild(sc); }
  if (cb) { sc.addEventListener('load', cb); sc.addEventListener('error', () => { const b = $('#gbtn'); if (b) b.innerHTML = '<p class="hint bad" style="text-align:center">Google yuklanmadi. Internetni tekshirib, sahifani yangilang.</p>'; }); }
}
// 🔗 Google bilan kirish — oddiy havola: Google skripti yuklanmaydi, bosilsa to'g'ri Google sahifasi ochiladi va orqaga qaytaradi (api/auth/google linkFlow)
let GNONCE = null;
function gHref() {
  if (!GCFG) return '';
  if (!GNONCE) { try { GNONCE = sessionStorage.getItem('lz_gn'); } catch (e) {} if (!GNONCE) { GNONCE = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); try { sessionStorage.setItem('lz_gn', GNONCE); } catch (e) {} } }
  document.cookie = `lz_gn=${GNONCE}; Path=/api/auth; Max-Age=1800; SameSite=None; Secure`;
  return 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: GCFG, redirect_uri: location.origin + '/api/auth/google', response_type: 'id_token', response_mode: 'fragment', scope: 'openid email profile', nonce: GNONCE, prompt: 'select_account' });
}
async function initGoogle() {
  if (!$('#glink')) return;
  if (GCFG === undefined) { const r = await api('auth/config'); GCFG = r.ok ? r.googleClientId : null; try { if (GCFG) localStorage.setItem('lahzam_gcid', GCFG); } catch (e) {} }
  const a = $('#glink'); if (!a) return;
  if (!GCFG) { a.closest('.gwrap').outerHTML = '<p class="muted" style="margin:0;text-align:center">Google bilan kirish sozlanmoqda, tez orada ishga tushadi.</p>'; return; }
  a.href = gHref();
}
// Google'dan qaytganda: /#g=… (kirdi / username tanlash / xato)
let G_WELCOME = null;
// 🔁 v1.87.2: Google id_token'ni manzilning # qismida qaytaradi (GET) — shu sahifadan serverga yuboramiz, keyin #g= yo'li bilan davom etadi
(() => {
  if (!/[?&]gf=1/.test(location.search) && !/^#(id_token|error)=/.test(location.hash)) return;
  const q = new URLSearchParams(location.hash.slice(1)), tok = q.get('id_token');
  history.replaceState(null, '', location.pathname);
  if (!tok) { if (q.get('error') && q.get('error') !== 'access_denied') setTimeout(() => toast('Google bilan kirib bo‘lmadi, qayta urinib ko‘ring', true), 400); return; }
  const send = n => fetch('/api/auth/google', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id_token: tok, fm: 1 }) })
    .then(r => r.json()).then(d => { if (d && d.g) location.replace('/?g#g=' + d.g); else throw 0; })
    .catch(() => { if (n < 2) setTimeout(() => send(n + 1), 900 * (n + 1)); else setTimeout(() => toast('Internet sekin — Google bilan qayta kirib ko‘ring', true), 300); });
  send(0);
})();
(() => {
  const m = /^#g=([\w-]+)/.exec(location.hash); if (!m) return;
  history.replaceState(null, '', location.pathname + (location.search === '?g' ? '' : location.search));
  let d; try { d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), ch => ch.charCodeAt(0)))); } catch (e) { return; }
  try { sessionStorage.removeItem('lz_gn'); } catch (e) {}
  if (d.err) setTimeout(() => toast(d.err, true), 400);
  else if (d.t) { let pic = null; try { pic = JSON.parse(atob(d.t.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'))).picture; } catch (e) {} AUTH = { step: 'username', ticket: d.t, email: d.e, name: d.n, owner: !!d.o, agree: true, pic: /^https:\/\/[a-z0-9.-]+\.googleusercontent\.com\//.test(pic || '') ? pic : null }; }
  else if (d.ok && d.linked) { setTimeout(() => toast('✅ Gmail ulandi! Endi Google bilan ham kira olasiz'), 600); }
  else if (d.ok) { G_WELCOME = d.n || ''; try { localStorage.removeItem('lahzam_noauto'); } catch (e) {} }
})();
const noAuto = () => { try { return localStorage.getItem('lahzam_noauto') === '1'; } catch (e) { return false; } };
async function onGoogle(resp) {
  const r = await api('auth/google', { method: 'POST', body: { credential: resp.credential } });
  if (r.user) { try { localStorage.removeItem('lahzam_noauto'); } catch (e) {} adoptSession(r.user); AUTH = { step: 'start' }; save(); go(afterLogin()); toast(`Xush kelibsiz, ${r.user.name.split(' ')[0]} 👋`); if (isAdminSession()) refreshAdm(); sync(true); return; }
  if (r.needsSignup) { AUTH = { step: 'username', ticket: r.ticket, email: r.email, name: r.name, owner: r.owner, agree: !!AUTH.agree }; render(); return; }
  if (r.error === 'blocked') { toast('Xatolik yuz berdi', true); return; }
  toast(r.message || 'Kirib bo‘lmadi', true);
}
after.auth = () => {
  if (AUTH.step === 'start') {
    initGoogle();
    const f = auFrom(); if (f && AUF.u !== f) { AUF.u = f; api('auth/username?who=' + encodeURIComponent(f)).then(r => { AUF.w = r.ok && r.u ? r : null; if (AUF.w && route()[0] === 'auth' && AUTH.step === 'start') render(); }); }
    return;
  }
  const pf = $('#au-ph'); if (pf) pf.addEventListener('change', () => {
    const file = pf.files[0]; if (!file) return; const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { const s = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 256, 256); AUTH.photo = c.toDataURL('image/jpeg', .82); URL.revokeObjectURL(url); $('#au-pv').innerHTML = auAv({ name: $('#nm').value, photo: AUTH.photo }, 140); };
    img.onerror = () => toast('Rasmni ochib bo‘lmadi', true); img.src = url;
  });
  const un = $('#un'); if (!un) return;
  const btn = $('#su-btn'), uh = $('#un-hint'), bx = $('#un-b'), sg = $('#un-sug'); let tm, seq = 0;
  const lat = v => [...String(v || '')].some(c => /[а-яёўқғҳ]/i.test(c)) ? String(v).split(/ +/).map(wordToLat).join(' ') : String(v || '');
  const sug = async (v, t) => { const my = seq, r = await api('auth/username?sug=' + encodeURIComponent(lat(v).toLowerCase().replace(/[^a-z0-9 ]/g, ''))); if (my !== seq || !(r.list || []).length) return; sg.innerHTML = `<p>${t}</p><div>${r.list.map(x => `<button type="button" data-act="ausug" data-v="${esc(x)}">@${esc(x)}</button>`).join('')}</div>`; };
  const st = (m, c) => { uh.textContent = m; uh.className = 'hint ' + c; bx.className = 'au-f ' + c; };
  un.addEventListener('input', () => {
    un.value = un.value.toLowerCase().replace(/[\s@]/g, ''); AUTH.un = un.value; clearTimeout(tm); btn.disabled = true; const my = ++seq, v = un.value;
    st(v.length >= 3 ? 'Tekshirilmoqda…' : '', ''); if (!v) { sug(AUTH.name, 'Sizga mos bo‘sh nomlar:'); return; } sg.innerHTML = '';
    tm = setTimeout(async () => {
      const [msg, ok] = checkUsername(v); if (!ok) return st(msg, ok === false ? 'bad' : '');
      const r = await api('auth/username?u=' + encodeURIComponent(v) + '&e=' + encodeURIComponent(AUTH.email || '')); if (my !== seq) return;
      st(r.message || (r.ok ? msg : 'Tekshirib bo‘lmadi'), r.ok ? 'ok' : 'bad'); btn.disabled = !r.ok; if (!r.ok) sug(v + ' ' + String(AUTH.name || '').split(' ').slice(1).join(' '), 'Mana bo‘shlari:');
    }, 200);
  });
  un.focus({ preventScroll: true });
  if (AUTH.owner && !un.value) un.value = 'musoxon';
  un.dispatchEvent(new Event('input'));
};

/* groups & dms */
// Owner ismi hamma joyda aylanadigan tilla ramkada
const STAR_COLOR_LIST = [['tilla', 'Tilla'], ['olov', 'Lahzam olovi'], ['platina', 'Platina'], ['yoqut', 'Yoqut'], ['zumrad', 'Zumrad']];
const STAR_I = '<svg class="star-i" width="13" height="13" viewBox="0 0 24 24" aria-label="Lahzam+ a’zosi" role="img"><path d="M12 2.5l2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 17.6l-6 3.3 1.3-6.7-5-4.7 6.8-.8z" fill="currentColor"/></svg>';
const NM = (x, big) => !x ? '' : NM0(x, big) + (bdToday(x.bd) ? ' <span title="Bugun tug‘ilgan kuni">🎂</span>' : '');
const NM0 = (x, big) => (x.badge === 'VIP' && !x.star && !x.owner) ? `<span class="vipn">${esc(x.name)}</span>` : (x.star && !x.owner) ? `<span class="ntag star c-${esc(x.starColor || 'tilla')}${x.badge === 'VIP' ? ' vip' : ''}${big ? ' big' : ''}"><span class="in">${STAR_I}<span class="gtx">${esc(x.name)}</span></span></span>` : x.owner ? `<span class="ntag${big ? ' big' : ''}"><span class="in"><span class="gtx">${esc(x.name)}</span></span></span>` : esc(x.name);
// ⭐ Yulduz profil muqovalari: 10 gradient + 10 naqsh
const GRADS = ['linear-gradient(135deg,#FF5A1F,#FFB547)', 'linear-gradient(135deg,#0B1026,#2B2F6B)', 'linear-gradient(135deg,#0EA5E9,#22D3EE)', 'linear-gradient(135deg,#FF8FA3,#FFC3A0)', 'linear-gradient(135deg,#7C3AED,#DB2777)',
  'linear-gradient(135deg,#059669,#34D399)', 'linear-gradient(135deg,#8A6410,#F5C542)', 'linear-gradient(135deg,#64748B,#CBD5E1)', 'linear-gradient(135deg,#121212,#FF3D00)', 'linear-gradient(120deg,#5FD3F3,#B07CFF,#FF8FD8)'];
const GRAD_NAMES = ['Olov', 'Tun', 'Okean', 'Shaftoli', 'Binafsha', 'Zumrad', 'Oltin', 'Kumush', 'Lava', 'Kamalak'];
const PATS = ['radial-gradient(rgba(255,255,255,.28) 2px,transparent 2.6px) 0 0/22px 22px', 'repeating-linear-gradient(45deg,rgba(255,255,255,.15) 0 10px,transparent 10px 22px)',
  'linear-gradient(rgba(255,255,255,.16) 1px,transparent 1px) 0 0/28px 28px,linear-gradient(90deg,rgba(255,255,255,.16) 1px,transparent 1px) 0 0/28px 28px',
  'radial-gradient(circle at 50% 100%,transparent 14px,rgba(255,255,255,.2) 15px 17px,transparent 18px) 0 0/40px 20px', 'conic-gradient(rgba(255,255,255,.13) 25%,transparent 0 50%,rgba(255,255,255,.13) 0 75%,transparent 0) 0 0/36px 36px',
  'radial-gradient(circle,transparent 10px,rgba(255,255,255,.2) 11px 12px,transparent 13px) 0 0/34px 34px', 'radial-gradient(rgba(255,255,255,.8) 1px,transparent 1.6px) 0 0/40px 40px,radial-gradient(rgba(255,255,255,.45) 1px,transparent 1.6px) 20px 20px/40px 40px',
  'linear-gradient(135deg,rgba(255,255,255,.15) 25%,transparent 25%) -14px 0/28px 28px,linear-gradient(225deg,rgba(255,255,255,.15) 25%,transparent 25%) -14px 0/28px 28px', 'repeating-linear-gradient(90deg,rgba(255,255,255,.13) 0 2px,transparent 2px 18px)',
  'linear-gradient(45deg,rgba(255,255,255,.13) 25%,transparent 25% 75%,rgba(255,255,255,.13) 75%) 0 0/30px 30px,linear-gradient(45deg,rgba(255,255,255,.13) 25%,transparent 25% 75%,rgba(255,255,255,.13) 75%) 15px 15px/30px 30px'];
const PAT_NAMES = ['Nuqtalar', 'Qiya chiziq', 'Katak', 'To‘lqin', 'Shaxmat', 'Doiralar', 'Yulduzlar', 'Zigzag', 'Chiziqlar', 'Romb'];
function coverCss(c) { const m = /^g(\d+)(?:\.p(\d+))?$/.exec(c || ''); if (!m) return ''; const g = GRADS[+m[1] - 1], pt = m[2] ? PATS[+m[2] - 1] : ''; return g ? `background:${pt ? pt + ',' : ''}${g}` : ''; }
const isSaved = c => c && c.type === 'dm' && c.members.length === 1;
const peer = (c, u) => user(c.members.find(x => x !== u.id)) || { name: 'O‘chirilgan', u: 'deleted', color: '#ccc' };
const savedAv = (s = 50) => `<span class="gav saved-av" style="width:${s}px;height:${s}px;border-radius:${Math.round(s * .3)}px">${NI('saved', true, Math.round(s * .55))}</span>`;
const chatName = (c, u) => c.type === 'group' ? c.name : isSaved(c) ? 'Saqlangan xabarlar' : peer(c, u).name;
/* 🔔 Ilova ichida bildirishnoma: boshqa sahifadaman (reels, post yozish…), shaxsiy/guruhdan yangi xabar kelsa tepada chiqadi; bossa chat ochiladi */
let IAN_T = 0;
function inAppNotify(old, chats) {
  const meId = DB.me; if (meId == null || document.hidden) return;
  const here = location.pathname, hits = [];
  for (const c of chats) {
    if (!c || c.muted || isSaved(c) || here === '/c/' + c.id) continue;
    const o = old.get(c.id); if (!o) continue;
    const seen = new Set((o.msgs || []).map(m => m.id));
    const fresh = (c.msgs || []).filter(m => !seen.has(m.id) && !m.tmp && m.uid !== meId && Date.now() - m.t < 90e3);
    if (fresh.length) hits.push({ c, m: fresh[fresh.length - 1], n: fresh.length });
  }
  if (!hits.length) return;
  const h = hits[hits.length - 1], u = me(), from = user(h.m.uid), grp = h.c.type === 'group';
  let el = document.getElementById('ian'); if (el) el.remove();
  el = document.createElement('a'); el.id = 'ian'; el.className = 'ian'; el.href = '/c/' + h.c.id; el.setAttribute('data-link', ''); el.setAttribute('role', 'status');
  el.setAttribute('aria-label', 'Yangi xabar: ' + chatName(h.c, u) + '. Ochish');
  el.innerHTML = `${avatar(from, 40)}<span class="ian-t"><b>${esc(grp ? chatName(h.c, u) : from.name)}</b><span>${grp ? esc(from.name.split(' ')[0]) + ': ' : ''}${esc(msgPreview(h.m)).slice(0, 90)}</span></span>${hits.length > 1 || h.n > 1 ? `<span class="ian-n">+${hits.reduce((a, x) => a + x.n, 0) - 1}</span>` : ''}`;
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
  try { navigator.vibrate && navigator.vibrate(18); } catch (e) {}
  let y0 = null; el.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchmove', e => { if (y0 != null && e.touches[0].clientY - y0 < -18) { y0 = null; ianHide(); } }, { passive: true });
  el.addEventListener('click', () => setTimeout(ianHide, 0));
  clearTimeout(IAN_T); IAN_T = setTimeout(ianHide, 5000);
}
function ianHide() { const el = document.getElementById('ian'); if (!el) return; el.classList.remove('on'); setTimeout(() => el.remove(), 260); }
// 👥 Guruh avatari: admin rasm qo'ygan bo'lsa rasm, aks holda birinchi harf
const gAvIn = (c, st) => `<span class="gav${c.photo ? ' gph' : ''}" style="${st}">${c.photo ? `<img src="${esc(c.photo)}" alt="" loading="lazy">` : esc(c.name[0])}</span>`;
const chatAv = (c, u, s) => c.type === 'group' ? `${gAvIn(c, `background:${c.color};width:${s}px;height:${s}px;border-radius:${Math.round(s * .3)}px`)}` : isSaved(c) ? savedAv(s) : avatar(peer(c, u), s);
const typingText = c => { const t = (c.typing || []).map(user).filter(Boolean); return !t.length ? '' : c.type === 'group' ? esc(t[0].name.split(' ')[0]) + (t.length > 1 ? ` va yana ${t.length - 1}` : '') + ' yozmoqda…' : 'yozmoqda…'; };
const seenHtml = o => o && o.on ? '<span class="on-t">onlayn</span>' : seenText(o);
function seenText(o) { if (!o) return ''; if (o.on) return 'onlayn'; if (!o.ls) return '@' + esc(o.u); const a = ago(o.ls); return a === 'hozir' ? 'hozirgina shu yerda edi' : `${a} oldin shu yerda edi`; }
const CLAST = new Map(); // ✨ chat ro'yxati: yangi xabar kelgan qator yumshoq ko'tarilib chiqadi
function chatRow(c) {
  const u = me(), last = c.msgs[c.msgs.length - 1], lk = last ? last.id : '', pk = CLAST.get(c.id); CLAST.set(c.id, lk);
  const fresh = pk !== undefined && pk !== lk && last && last.uid !== u.id ? ' cl-new' : '';
  const n = c.msgs.filter(m => m.uid !== u.id && m.t > (c.read[u.id] || 0)).length;
  let title, av;
  if (c.type === 'group') { title = esc(c.name); av = `${gAvIn(c, `background:${c.color}`)}`; }
  else if (isSaved(c)) { title = 'Saqlangan xabarlar'; av = savedAv(50); }
  else { const o = peer(c, u); title = NM(o); av = `<span class="avw${o.on ? ' online' : ''}">${avatar(o, 50)}</span>`; }
  const ty = typingText(c);
  const lastTxt = ty ? `<span class="typing">${ty}</span>` : last ? (last.sys ? esc(last.text) : (c.type === 'group' && user(last.uid) ? esc(user(last.uid).name.split(' ')[0]) + ': ' : '') + esc(msgPreview(last))) : 'Hali xabar yo‘q';
  // 📱 v1.87: telefonda — o'ngda vaqt, ostida to'q sariq son (maketdagidek)
  if (!DESK.matches) { const tm = last ? (dayLabel(last.t) === 'Bugun' ? clock(last.t) : dayLabel(last.t)) : '';
    return `<a href="/c/${c.id}" data-link class="li ch2-row${fresh}" data-chat="${c.id}" data-nm="${esc(c.type === 'group' ? c.name : (peer(c, u) || {}).name || '').toLowerCase()}">${av}<span class="ch2-mid"><b>${title}${c.muted ? ' <span title="Ovozsiz" aria-label="ovozsiz">🔕</span>' : ''}</b><span class="ch2-last">${lastTxt}</span></span><span class="ch2-r"><span class="ch2-t">${tm}</span>${n ? `<span class="ch2-n">${n > 99 ? '99+' : n}</span>` : ''}</span></a>`; }
  return `<a href="/c/${c.id}" data-link class="li${fresh}" data-chat="${c.id}">${av}<span style="flex:1;min-width:0"><span class="row" style="justify-content:space-between"><b>${title}${c.muted ? ' <span title="Ovozsiz" aria-label="ovozsiz">🔕</span>' : ''}</b><span class="muted">${last ? ago(last.t) : ''}</span></span>
    <span class="muted" style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14px">${lastTxt}</span>
    ${c.type === 'group' ? `<span class="muted" style="font-size:12px">${[c.members.length + ' a‘zo', ACCESS[c.access], c.cat && esc(c.cat)].filter(Boolean).join(' · ')}</span>` : ''}</span>${n ? `<span class="dot">${n}</span>` : ''}</a>`;
}
const CAT3 = { 'Ta‘lim': '📚', Sport: '⚽', Kitoblar: '📚', Kitob: '📚', Biznes: '💼', IT: '💻', Oila: '👪' };
function groups() {
  const u = me();
  const mine = DB.chats.filter(c => c.type === 'group' && c.members.includes(u.id));
  const cat = DB.chats.filter(c => c.type === 'group' && !c.members.includes(u.id) && c.access !== 'closed');
  return `<div class="shell">${header(`<div class="row" style="justify-content:space-between;margin-top:12px"><div><div class="title-h" style="margin:0">Guruhlar</div><div class="sub-h">${unread('group')} ta yangi xabar · ${mine.length} guruh</div></div><button class="btn" style="height:44px;background:#fff;color:#111;border-radius:999px" data-act="newgroup">Yangi guruh</button></div>`)}
  <div class="pad stack"><div class="card" style="padding:4px 16px">${mine.map(chatRow).join('') || '<p class="muted">Hali guruhingiz yo‘q. Pastdagi katalogdan qo‘shiling yoki yangisini oching.</p>'}</div>
  <div class="card gcat"><b style="font-family:var(--head);font-size:16px">Guruhlar katalogi</b>
    ${cat.map(c => `<div class="li">${c.photo ? gAvIn(c, `background:${c.color}`) : `<span class="gav g3">${e3(CAT3[c.cat] || '💬', 38)}</span>`}<span style="flex:1"><b>${esc(c.name)}</b><span class="muted" style="display:block">${esc(c.cat)} · ${c.members.length} a‘zo · ${ACCESS[c.access]}</span></span>
      <button class="btn ${c.pending.includes(u.id) ? 'ghost' : 'ink'}" style="height:38px;font-size:13px;border-radius:999px" data-act="join" data-id="${c.id}" ${c.pending.includes(u.id) ? 'disabled' : ''}>${c.pending.includes(u.id) ? 'So‘rov yuborildi' : c.access === 'ask' ? 'So‘rov yuborish' : 'Qo‘shilish'}</button></div>`).join('') || '<p class="muted">Hozircha boshqa ochiq guruh yo‘q. Birinchisini siz oching!</p><button class="btn acc" style="border-radius:999px;margin:4px auto 0;display:flex" data-act="newgroup">+ Guruh ochish</button>'}
  </div></div>${dock('groups')}</div>`;
}
function dms() {
  const u = me();
  const list = DB.chats.filter(c => c.type === 'dm' && c.members.includes(u.id) && !isSaved(c) && c.msgs.length).sort((a, b) => (b.msgs.at(-1)?.t || 0) - (a.msgs.at(-1)?.t || 0));
  const sv = DB.chats.find(c => isSaved(c) && c.members.includes(u.id)), svLast = sv && sv.msgs.at(-1);
  const savedRow = `<button class="li" style="width:100%;text-align:left" data-act="opensaved">${savedAv(50)}<span style="flex:1;min-width:0"><b>Saqlangan xabarlar</b><span class="muted" style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14px">${svLast ? esc(msgPreview(svLast)) : 'Muhim xabarlarni shu yerga saqlang 🔖'}</span></span></button>`;
  return `<div class="shell">${header(`<div style="margin-top:12px"><div class="title-h" style="margin:0">Shaxsiy</div><div class="sub-h">${unread('dm')} ta yangi xabar</div></div>`)}
  <div class="pad"><div class="card" style="padding:4px 16px">${savedRow}<a href="/anonim" data-link class="li an-li"><span class="gav g3">${e3('🎭', 38)}</span><span style="flex:1;min-width:0"><b>Anonim savollar</b><span class="muted" style="display:block;font-size:14px">${anNew() ? anNew() + ' ta yangi xabar' : 'Kelgan savollar va javoblar'}</span></span>${anNew() ? `<span class="dot">${anNew()}</span>` : GI('chev')}</a><button class="li jl-row" data-act="jlpick"><span class="jl-ic" aria-hidden="true"><i></i><i></i></span><span style="flex:1;min-width:0"><b>Juft lahza</b><span class="muted" style="display:block;font-size:14px">Do‘stingiz bilan bir vaqtda rasm oling</span></span>${GI('chev')}</button>${list.map(chatRow).join('') || '<p class="muted">Hali suhbat yo‘q. Biror profilga kirib “Xabar yozish”ni bosing.</p>'}</div></div>${dock('dms')}</div>`;
}
/* 💬 Chat: shaxsiy va guruhlar bitta joyda (Hammasi / Shaxsiy / Guruhlar) */
const lastT = c => (c.msgs.at(-1)?.t) || c.t || 0;
function chatsPage(tab) {
  const u = me(); tab = ['all', 'dm', 'grp'].includes(tab) ? tab : 'all';
  const g = unread('group'), d = unread('dm');
  const mine = DB.chats.filter(c => c.members.includes(u.id) && !isSaved(c) && (c.type === 'group' || (c.type === 'dm' && c.msgs.length)));
  const list = mine.filter(c => tab === 'all' || (tab === 'dm' ? c.type === 'dm' : c.type === 'group')).sort((a, b) => lastT(b) - lastT(a));
  const sv = DB.chats.find(c => isSaved(c) && c.members.includes(u.id)), svLast = sv && sv.msgs.at(-1);
  const savedRow = `<button class="li" style="width:100%;text-align:left" data-act="opensaved">${savedAv(50)}<span style="flex:1;min-width:0"><b>Saqlangan xabarlar</b><span class="muted" style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14px">${svLast ? esc(msgPreview(svLast)) : 'Muhim xabarlarni shu yerga saqlang 🔖'}</span></span></button>`;
  const jlRow = `<button class="li jl-row" data-act="jlpick"><span class="jl-ic" aria-hidden="true"><i></i><i></i></span><span style="flex:1;min-width:0"><b>Juft lahza</b><span class="muted" style="display:block;font-size:14px">Do‘stingiz bilan bir vaqtda rasm oling</span></span>${GI('chev')}</button>`;
  const T = (k, l, n, href) => `<a href="${href}" data-link class="ch-tab${tab === k ? ' on' : ''}" role="tab" aria-selected="${tab === k}">${l}${n ? `<span class="dot">${n > 99 ? '99+' : n}</span>` : ''}</a>`;
  const tabs = `<div class="ch-tabs" role="tablist" aria-label="Chat turlari">${T('all', 'Hammasi', g + d, '/chat')}${T('dm', 'Shaxsiy', d, '/shaxsiy')}${T('grp', 'Guruhlar', g, '/guruhlar')}</div>`;
  const empty = tab === 'grp' ? '<p class="muted">Hali guruhingiz yo‘q. Pastdagi katalogdan qo‘shiling yoki yangisini oching.</p>' : '<p class="muted">Hali suhbat yo‘q. Biror profilga kirib “Xabar yozish”ni bosing.</p>';
  let catalog = '';
  if (tab === 'grp') { const cat = DB.chats.filter(c => c.type === 'group' && !c.members.includes(u.id) && c.access !== 'closed');
    catalog = `<div class="card gcat"><b style="font-family:var(--head);font-size:16px">Guruhlar katalogi</b>
    ${cat.map(c => `<div class="li">${c.photo ? gAvIn(c, `background:${c.color}`) : `<span class="gav g3">${e3(CAT3[c.cat] || '💬', 38)}</span>`}<span style="flex:1"><b>${esc(c.name)}</b><span class="muted" style="display:block">${esc(c.cat)} · ${c.members.length} a‘zo · ${ACCESS[c.access]}</span></span>
      <button class="btn ${c.pending.includes(u.id) ? 'ghost' : 'ink'}" style="height:38px;font-size:13px;border-radius:999px" data-act="join" data-id="${c.id}" ${c.pending.includes(u.id) ? 'disabled' : ''}>${c.pending.includes(u.id) ? 'So‘rov yuborildi' : c.access === 'ask' ? 'So‘rov yuborish' : 'Qo‘shilish'}</button></div>`).join('') || '<p class="muted">Hozircha boshqa ochiq guruh yo‘q. Birinchisini siz oching!</p><button class="btn acc" style="border-radius:999px;margin:4px auto 0;display:flex" data-act="newgroup">+ Guruh ochish</button>'}
  `; }
  if (!DESK.matches) { const T2 = (k, l, href) => `<a href="${href}" data-link class="ch2-tab${tab === k ? ' on' : ''}" role="tab" aria-selected="${tab === k}">${l}</a>`;
    return `<div class="shell ch2"><header class="ch2-top"><div class="ch2-hrow"><h1>Chatlar</h1><button class="ibtn ch2-new" data-act="newgroup" aria-label="Yangi guruh"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-6"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z"/></svg></button></div>
      <label class="ch2-q"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span class="sr">Chatlarni qidirish</span><input id="chq" type="search" placeholder="Qidirish" autocomplete="off"></label>
      <div class="ch2-tabs" role="tablist" aria-label="Chat turlari">${T2('all', 'Barchasi', '/chat')}${T2('dm', 'Shaxsiy', '/shaxsiy')}${T2('grp', 'Guruhlar', '/guruhlar')}</div></header>
      <div class="pad ch2-list">${list.map(chatRow).join('') || empty}${tab !== 'grp' ? `<div class="ch2-extra">${savedRow}${jlRow}</div>` : ''}${catalog}</div>${dock('chats')}</div>`; }
  return `<div class="shell">${header(`<div class="row" style="justify-content:space-between;margin-top:12px"><div><div class="title-h" style="margin:0">Chat</div><div class="sub-h">${g + d ? (g + d) + ' ta yangi xabar' : 'Hamma suhbatlar shu yerda'}</div></div><button class="btn ch-new" data-act="newgroup">+ Guruh</button></div>${tabs}`)}
  <div class="pad stack"><div class="card" style="padding:4px 16px">${tab !== 'grp' ? savedRow + jlRow : ''}${list.map(chatRow).join('') || empty}</div>${catalog}</div>${dock('chats')}</div>`;
}
// 🔍 Chatlar ro'yxatida qidirish (telefonda, faqat shu ro'yxat ichida — serverga so'rov yo'q)
document.addEventListener('input', e => { if (e.target.id !== 'chq') return; const v = e.target.value.trim().toLowerCase();
  document.querySelectorAll('.ch2-list .ch2-row').forEach(r => { r.hidden = !!v && !(r.dataset.nm || '').includes(v) && !r.textContent.toLowerCase().includes(v); });
  const x = document.querySelector('.ch2-extra'); if (x) x.hidden = !!v; });
/* chat: Telegram uslubidagi funksiyalar */
let CH = { cid: null, reply: null, edit: null, q: '', search: false };
// ⚡ v1.86.3: soat formatlovchisi bir marta yaratiladi (har xabarda yangisini yaratish chat ochilishini sekinlatardi)
const CLK = (() => { try { return new Intl.DateTimeFormat('uz-UZ', { hour: '2-digit', minute: '2-digit', hour12: false }); } catch (e) { return null; } })();
const clock = t => CLK ? CLK.format(new Date(t)) : new Date(t).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit', hour12: false });
function dayLabel(t) {
  const d = new Date(t), today = new Date(); today.setHours(0, 0, 0, 0);
  const diff = Math.round((today - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / DAY);
  return diff === 0 ? 'Bugun' : diff === 1 ? 'Kecha' : uzDate(t);
}
const gameKind = t => /@tetris\b/i.test(t || '') ? 'tetris' : /@2048(?!\w)/.test(t || '') ? '2048' : /@mines\b/i.test(t || '') ? 'mines' : 'flappy';
const stickerOf = m => m && !m.img && !m.poll && !m.game && window.Stickers && (Stickers.re.exec(m.text || '') || [])[1];
const POSTRE = /^\[post:(\d+)\]\n?([\s\S]*)$/;
const postOf = m => m && !m.img && !m.poll && !m.game && POSTRE.exec(m.text || '');
function chatPostCard(m) {
  const [, pid, snip] = postOf(m), p = DB.posts.find(x => x.id === 'p' + pid), a = p && user(p.uid);
  return `<a href="/p/${pid}" data-link class="pcard">${a ? `<span class="pc-h">${avatar(a, 26)}<b>${esc(a.name)}</b><span>@${esc(a.u)}</span></span>` : '<span class="pc-h"><b>Lahzam post</b></span>'}
    ${p && p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy">` : ''}<span class="pc-t">${esc(p ? p.text : snip)}</span>
    <span class="pc-f">${p ? `❤ ${p.likes.length} · 💬 ${p.replies.length} · ` : ''}Postni ochish ›</span></a>`;
}
const msgPreview = m => !m ? 'O‘chirilgan xabar' : m.audio ? '🎤 Ovozli xabar' + (m.audio.d ? ' · ' + mmss(m.audio.d) : '') : m.jl ? '📸 Juft lahza' + (m.jl.b ? '' : ' · javob kutilmoqda') : /^\[reel:\d+\]/.test(m.text || '') && !m.img ? '🎬 Reel' : postOf(m) ? '📝 Post' + (postOf(m)[2] ? ': ' + postOf(m)[2].split('\n')[0] : '') : m.img ? '📷 Rasm' + (m.text ? ': ' + m.text : '') : m.poll ? '📊 ' + m.poll.q : m.xo ? '❌⭕ X/O o‘yini' : m.game ? ({ tetris: '🧱 Tetris o‘yini', '2048': '🔢 2048 o‘yini', mines: '💣 Mina o‘yini', flappy: '🐤 Flappy o‘yini' })[gameKind(m.text)] : stickerOf(m) ? (Stickers.emoji && Stickers.emoji(stickerOf(m)) || '🎨') + ' Stiker' : m.text;
const isGA = c => !!c && !!me() && (c.admin === me().id || (c.admins || []).includes(me().id)); // guruh egasi yoki admini
const canPin = c => c.type === 'dm' || isGA(c) || isAdmin();
const canDelMsg = (c, m) => m.uid === me().id || (c.type === 'group' && (isAdmin() || isGA(c)));
function pollHtml(c, m) {
  const u = me(), P = m.poll, total = P.opts.reduce((n, o) => n + o.v.length, 0), voted = P.opts.some(o => o.v.includes(u.id));
  return `<div class="poll"><b>📊 ${esc(P.q)}</b>${P.opts.map((o, i) => { const pc = total ? Math.round(o.v.length / total * 100) : 0, mine = o.v.includes(u.id);
    return `<button class="popt${mine ? ' mine' : ''}" data-act="vote" data-c="${c.id}" data-m="${m.id}" data-i="${i}"><span class="pbar" style="width:${voted ? pc : 0}%"></span><span class="ptxt">${mine ? '✓ ' : ''}${esc(o.t)}</span>${voted ? `<span class="ppc">${pc}%</span>` : ''}</button>`; }).join('')}
    <span class="pmeta">${total} ta ovoz${voted ? '' : ' · ovoz bering'}</span></div>`;
}
// X/O chatda: ikki kishi navbat bilan yuradi, holat serverda saqlanadi
function xoCard(c, m) {
  const G = m.xo, u = me(), X = user(G.x) || { u: '?' }, O = G.o != null ? user(G.o) : null;
  const res = G.w ? XO.winner(G.b) : null, line = res ? res.line : [];
  const myTurn = !G.w && (G.t === 'x' ? G.x === u.id : (G.o == null ? G.x !== u.id : G.o === u.id));
  const st = G.w === 'd' ? '🤝 Durang' : G.w ? `🏆 ${G.w === 'x' ? '❌ @' + esc(X.u) : '⭕ @' + esc(O ? O.u : '?')} yutdi` : myTurn ? (G.t === 'o' && G.o == null ? 'Siz ⭕ bo‘lib o‘ynang!' : 'Sizning navbatingiz 👇') : G.t === 'o' && G.o == null ? 'Raqib kutilmoqda…' : `@${esc((G.t === 'x' ? X : O || {}).u || '?')} yurmoqda…`;
  return `<div class="xo-card"><div class="row" style="gap:8px;margin-bottom:8px">${XO.icon(28)}<div style="flex:1;min-width:0;font-size:12px;line-height:1.3"><b style="display:block;font-size:14px">X/O</b>❌ @${esc(X.u)} · ⭕ ${O ? '@' + esc(O.u) : '<i>bo‘sh joy</i>'}</div></div>
    <div class="xo-board">${[...G.b].map((v, i) => `<button class="xo-c${line.includes(i) ? ' win' : ''}" data-act="xomove" data-c="${c.id}" data-m="${m.id}" data-i="${i}" ${v !== '.' || !myTurn || m.tmp ? 'disabled' : ''} aria-label="${v === '.' ? 'Bo‘sh katak' : v.toUpperCase()}">${XO.mark(v, 30)}</button>`).join('')}</div>
    <div class="xo-st${myTurn ? ' me' : ''}">${st}</div>${G.w ? `<button class="btn acc full" style="height:36px;border-radius:999px;font-size:13px;margin-top:8px" data-act="sendxo" data-id="${c.id}">↻ Yana o‘ynash</button>` : ''}</div>`;
}
// X/O tezkor yangilanish: faqat o'yin kartasi qayta chiziladi, raqib kutilayotganda har 0.8 soniyada tekshiriladi
const XOQ = { t: 0, busy: false, idle: 0 };
function xoPatch(c, m) { const el = document.querySelector(`#m-${m.id} .xo-card`); if (el) el.outerHTML = xoCard(c, m); }
function xoPoll() {
  clearTimeout(XOQ.t);
  const c = CH.cid && DB.chats.find(x => x.id === CH.cid); if (!c || route()[0] !== 'chat') return;
  const u = me(), live = c.msgs.filter(m => m.xo && !m.xo.w && !m.tmp && (m.xo.x === u.id || m.xo.o === u.id || m.xo.o == null)).slice(-5);
  if (!live.length) return;
  const waiting = live.some(m => { const G = m.xo; return G.t === 'x' ? G.x !== u.id : G.o == null ? G.x === u.id : G.o !== u.id; });
  XOQ.t = setTimeout(async () => {
    if (Date.now() - LAST_ACT > IDLE_MS) return; // 💤 30 soniya qimirlamasa XO so'rovlari ham to'xtaydi (qimirlasa wake() qayta yoqadi)
    if (document.visibilityState !== 'visible' || XOQ.busy) return xoPoll();
    const r = await api('act', { method: 'POST', body: { t: 'xoget', msgs: live.map(m => m.id) } }).catch(() => null);
    let changed = false, ended = false;
    if (r && r.ok) live.forEach(m => { const n = r.xo[m.id]; if (n && n.b !== m.xo.b || n && n.o !== m.xo.o) { m.xo = n; changed = true; if (n.w) ended = true; xoPatch(c, m); } });
    XOQ.idle = changed ? 0 : XOQ.idle + 1;
    if (changed) navigator.vibrate && navigator.vibrate(20);
    if (ended) sync(true);
    if (XOQ.idle < 400) xoPoll();
  }, waiting ? 800 : 2500);
}
const MSEEN = { cid: null, ids: new Set() };
function msgHtml(c, m, pos = { av: true, nm: true }) {
  const u = me();
  if (m.sys) return `<div class="sys">${linkify(m.text)}</div>`;
  const a = user(m.uid) || { name: 'O‘chirilgan', u: 'deleted', color: '#ccc' }, mine = m.uid === u.id;
  const rx = Object.entries(m.reacts || {}).filter(([, v]) => v.length);
  const rep = m.replyTo ? c.msgs.find(x => x.id === m.replyTo) : null;
  const quote = m.replyTo ? `<button class="quote" data-act="jump" data-m="${m.replyTo}"><b>${rep ? esc((user(rep.uid) || {}).name || '') : ''}</b><span>${esc(msgPreview(rep)).slice(0, 90)}</span></button>` : '';
  const fwd = m.fwd ? `<span class="fwd">↪ Uzatildi: ${esc((user(m.fwd) || { name: 'kimdir' }).name)}</span>` : '';
  let body;
  const stk = stickerOf(m);
  if (m.jl) body = jlCard(c, m);
  else if (m.xo) body = xoCard(c, m);
  else if (m.game) { const gk = gameKind(m.text), G = { tetris: ['Tetris', Tetris.icon, c.trecord, 'playtet'], '2048': ['2048', G2048.icon, c.grecord, 'play48'], mines: ['Mina', Mines.icon, c.mrecord, 'playmn'], flappy: ['Flappy', Flappy.birdSVG, c.record, 'play'] }[gk], rec = G[2];
    body = `<div class="game-card">${G[1](42)}<div style="flex:1"><b style="display:block">${G[0]}</b><span style="font-size:12px;color:#bbb">${rec ? `Rekord: ${rec.score} · @${esc(user(rec.uid).u)}` : 'Rekord yo‘q, birinchi bo‘ling!'}</span></div>
      <button class="btn acc" style="height:38px;border-radius:999px;font-size:13px" data-act="${G[3]}" data-id="${c.id}">O‘ynash</button></div>`; }
  else if (postOf(m)) body = chatPostCard(m);
  else if (window.__rl && reelOf(m)) body = '<p class="muted" style="margin:0">🎬 Bu reel endi yo‘q</p>';
  else if (stk) body = `<div class="stk" role="img" aria-label="Stiker: ${esc(Stickers.label(stk))}">${Stickers.svg(stk)}</div>`;
  else if (m.poll) body = pollHtml(c, m);
  else body = (m.img ? chatImgBody(c, m, mine) : '') + (m.audio ? voiceBody(c, m) : '') + (m.text ? `<span class="mtx">${linkify(m.text, canLink(a))}</span>` : '');
  const rd = mine && !isSaved(c) ? readersOf(c, m).length : 0;
  const meta = m.sched ? `<span class="mt sched">⏰ ${dayLabel(m.t) === 'Bugun' ? '' : uzDate(m.t) + ' '}${clock(m.t)} da yuboriladi</span>` : `<span class="mt">${m.edited ? 'tahrirlandi · ' : ''}${clock(m.t)}${mine && !isSaved(c) ? (m.tmp ? '<i class="tick">🕓</i>' : `<i class="tick${rd ? ' read' : ''}" aria-label="${rd ? 'O‘qildi' : 'Yetkazildi'}">${rd ? '✓✓' : '✓'}</i>`) : ''}</span>`;
  const hit = CH.q && m.text && m.text.toLowerCase().includes(CH.q) ? ' hit' : '';
  // yangi xabar bir marta animatsiya bilan chiqadi (qayta chizilganda takrorlanmaydi)
  let fresh = '';
  if (MSEEN.cid === c.id && !MSEEN.ids.has(m.id) && !(m.tmp === undefined && MSEEN.ids.has('tmp-of-' + m.text))) fresh = mine ? ' m-new-out' : ' m-new-in';
  MSEEN.ids.add(m.id); if (m.tmp) MSEEN.ids.add('tmp-of-' + m.text);
  const gav = c.type === 'group' && !mine;
  // 💬 Telegram kabi: vaqt matn oxirida, shu qatorda (joy ajratib qo'yamiz); ketma-ket xabarlar bir-biriga yaqin, "dum" faqat oxirgisida
  if (!m.sched && !rx.length) body = body.replace('<span class="mtx">', `<span class="mtx" data-mt="${m.edited ? 'tahrirlandi · ' : ''}${clock(m.t)}${mine && !isSaved(c) ? ' ✓✓' : ''}">`);
  const grp = (pos.nm ? '' : ' mc') + (pos.av ? ' ml' : '');
  return `<div class="m ${mine ? 'out' : 'in'}${grp}${gav ? ' m-av' : ''}${hit}${stk ? ' stkm' : ''}${m.sched ? ' schedm' : ''}${fresh}" data-msg="${m.id}" id="m-${m.id}">${m.tmp || m.sched ? '' : `<button class="m-rep" data-act="m-reply" data-m="${m.id}" title="Javob berish (2 marta bosish)" aria-label="Javob berish"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 6 6v3"/></svg></button>`}${gav && pos.av ? `<a class="mav" href="/@${esc(a.u)}" data-link aria-label="@${esc(a.u)} profili">${avatar(a, 32)}</a>` : ''}${gav && pos.nm ? `<a class="who" href="/@${esc(a.u)}" data-link style="text-decoration:none">${NM(a)} <span class="who-u">@${esc(a.u)}</span></a>` : ''}${fwd}${quote}${body}
    <div class="reacts">${rx.map(([e, v]) => `<button class="rx ${v.includes(u.id) ? 'mine' : ''}" data-act="react" data-c="${c.id}" data-m="${m.id}" data-e="${e}" aria-label="${e} reaksiya, ${v.length}">${e} ${v.length}</button>`).join('')}
${meta}</div></div>`;
}

/* 💬 Xabar menyusi: kompyuterda o'ng tugma, telefonda bosib turish. Tepada reaksiyalar, pastda amallar */
const CTXI = { dl: '<path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5"/><path d="M5 19.5h14"/>', eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', rep: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 6 6v3"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', fwd: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0-6 6v3"/>', save: '<path d="M6 4h12v17l-6-4-6 4z"/>', pin: '<path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/>', del: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>' };
function readInfo(c, m) {
  const o = c.members.find(x => x !== m.uid), at = m.ra || null, rd = at || (o != null && (c.read[o] || 0) >= m.t);
  const ic = rd ? '<svg width="20" height="18" viewBox="0 0 26 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 9.5l4.5 4.5L15 4.5"/><path d="M10.5 14l1 1L22.5 4.5"/></svg>' : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
  if (!rd) return `${ic}<span>Hali o‘qilmadi</span>`;
  if (!at) return `${ic}<span>O‘qildi</span>`;
  const d = dayLabel(at);
  return `${ic}<span>O‘qildi ${d === 'Bugun' ? 'bugun' : d === 'Kecha' ? 'kecha' : d} ${clock(at)} da</span>`;
}
function ctxClose() { ['mctx', 'mctx-dim'].forEach(i => { const e = document.getElementById(i); if (e) e.remove(); }); document.querySelectorAll('.m.ctx-on').forEach(x => x.classList.remove('ctx-on')); }
function msgCtx(mEl, px, py) {
  const u = me(); if (!u || !CH.cid) return; const c = DB.chats.find(x => x.id === CH.cid), m = c && c.msgs.find(x => x.id === mEl.dataset.msg); if (!m || m.sys) return;
  ctxClose(); navigator.vibrate && navigator.vibrate(12);
  const mine = m.uid === u.id, plain = !m.game && !m.poll && !m.jl, my = Object.keys(m.reacts || {}).find(k => (m.reacts[k] || []).includes(u.id));
  const B = (act2, ic, label, red) => `<button role="menuitem" class="mc-i${red ? ' red' : ''}" data-act="${act2}" data-c="${c.id}" data-m="${m.id}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CTXI[ic]}</svg>${label}</button>`;
  const nSeen = mine && !m.tmp && !m.sched && !isSaved(c) ? readersOf(c, m).length + Object.values(m.reacts || {}).flat().filter(x => x !== u.id).length : 0; // 👁 har qanday o'z xabarim — kim ko'rdi
  const dm1 = c.type === 'dm' && !isSaved(c) && mine && !m.tmp && !m.sched; // 👁 shaxsiy chatda: kim ko'rdi emas — "O'qildi bugun 18:59" (Telegram'dek)
  const items = (mine && !m.tmp && !m.sched && !isSaved(c) && !dm1 ? B('readers', 'eye', nSeen ? `Kim ko‘rdi (${readersOf(c, m).length})` : 'Hali hech kim ko‘rmadi') : '') + (m.tmp || m.sched ? '' : B('m-reply', 'rep', 'Javob berish')) + (m.img ? B('m-saveimg', 'dl', 'Galereyaga saqlash') + B('m-copyimg', 'copy', 'Rasmni nusxalash') : '') + (m.text ? B('m-copy', 'copy', m.img ? 'Matnni nusxalash' : 'Nusxa olish') : '') + (mine && plain && m.text && !m.tmp ? B('m-edit', 'edit', 'Tahrirlash') : '')
    + (!m.game && !m.tmp && !m.jl && !m.audio ? B('m-fwd', 'fwd', 'Uzatish') : '') + (!m.game && !m.tmp && !m.jl && !m.audio && !isSaved(c) ? B('m-save', 'save', 'Saqlash') : '') + (canPin(c) && !m.tmp ? B('m-pin', 'pin', c.pin === m.id ? 'Qadashni olib tashlash' : 'Qadash') : '')
    + (dm1 ? `<div class="mc-sep" role="separator"></div><div class="mc-i mc-info" role="menuitem" aria-disabled="true">${readInfo(c, m)}</div>` : '')
    + (canDelMsg(c, m) ? (dm1 ? '<div class="mc-sep" role="separator"></div>' : '') + B('delmsg', 'del', 'O‘chirish', true) : '');
  const dim = document.createElement('div'); dim.id = 'mctx-dim'; document.body.appendChild(dim);
  const box = document.createElement('div'); box.id = 'mctx';
  box.innerHTML = `${m.tmp || m.sched ? '' : `<div class="mc-rx" role="group" aria-label="Reaksiya">${REACTS.map(r => `<button data-act="react" data-c="${c.id}" data-m="${m.id}" data-e="${r}" class="${(m.reacts && (m.reacts[r] || []).includes(u.id)) ? 'on' : ''}" aria-label="${r} reaksiya">${r}</button>`).join('')}${rxMoreBtn(c.id, m.id)}</div>`}<div class="mc-list" role="menu" aria-label="Xabar amallari">${items}</div>`;
  document.body.appendChild(box); mEl.classList.add('ctx-on');
  const r = mEl.getBoundingClientRect(), W = innerWidth, H = innerHeight, bw = box.offsetWidth, bh = box.offsetHeight;
  let x = px != null ? px : (mine ? r.right - bw : r.left), y = py != null ? py : r.bottom + 8;
  if (y + bh > H - 10) y = (py != null ? py : r.top - 8) - bh; if (y < 10) y = Math.max(10, H - bh - 10);
  x = Math.min(Math.max(10, x), W - bw - 10);
  box.style.left = x + 'px'; box.style.top = y + 'px'; box.style.transformOrigin = `${Math.max(0, Math.min(bw, (px != null ? px : mine ? r.right : r.left) - x))}px ${(py != null ? py : r.bottom) > y + bh / 2 ? '100%' : '0'}`;
  const f = box.querySelector('button'); f && f.focus({ preventScroll: true });
}
// 😍 reaksiyani bosib tursa / o'ng tugma: kim qanday reaksiya bosgani (hamma ko'ra oladi)
function rxWho(c, m, only) {
  const all = Object.entries(m.reacts || {}).filter(([, v]) => v && v.length), tot = all.reduce((n, [, v]) => n + v.length, 0); if (!tot) return;
  const rows = all.filter(([e]) => !only || e === only).flatMap(([e, ids]) => ids.map(id => [e, user(id)])).filter(([, x]) => x);
  sheet(`<h2>😍 Reaksiyalar (${tot})</h2><div class="row" style="gap:6px;flex-wrap:wrap;margin:-4px 0 10px"><button class="pill${!only ? ' on' : ''}" data-act="rxwho" data-c="${c.id}" data-m="${m.id}">Hammasi ${tot}</button>${all.map(([e, v]) => `<button class="pill${only === e ? ' on' : ''}" data-act="rxwho" data-c="${c.id}" data-m="${m.id}" data-e="${esc(e)}">${esc(e)} ${v.length}</button>`).join('')}</div>
    <div class="card" style="padding:4px 16px">${rows.map(([e, x]) => `<a href="/@${esc(x.u)}" data-link class="li">${avatar(x, 40)}<span style="flex:1;min-width:0"><b>${esc(x.name)}</b><span class="muted" style="display:block">@${esc(x.u)}</span></span><span class="rd-rx">${esc(e)}</span></a>`).join('')}</div>`);
}
document.addEventListener('contextmenu', e => { const b = e.target.closest('#msgs .reacts .rx'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); const c = DB.chats.find(x => x.id === b.dataset.c), m = c && c.msgs.find(x => x.id === b.dataset.m); if (m) rxWho(c, m, b.dataset.e); }, true);
(() => { let t = null, sx = 0, sy = 0; // telefonda reaksiyani bosib turish
  document.addEventListener('touchstart', e => { const b = e.target.closest('#msgs .reacts .rx'); clearTimeout(t); if (!b || e.touches.length > 1) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; t = setTimeout(() => { t = null; LP_FIRED = Date.now(); navigator.vibrate && navigator.vibrate(12); const c = DB.chats.find(x => x.id === b.dataset.c), m = c && c.msgs.find(x => x.id === b.dataset.m); if (m) rxWho(c, m, b.dataset.e); }, 420); }, { passive: true });
  document.addEventListener('touchmove', e => { if (t && Math.hypot(e.touches[0].clientX - sx, e.touches[0].clientY - sy) > 8) { clearTimeout(t); t = null; } }, { passive: true });
  ['touchend', 'touchcancel'].forEach(ev => document.addEventListener(ev, () => { clearTimeout(t); t = null; }, { passive: true, capture: true }));
})();
document.addEventListener('contextmenu', e => { const mEl = e.target.closest('#msgs .m[data-msg]'); if (!mEl || e.target.closest('a[href^="http"], img') && e.shiftKey) return; e.preventDefault(); msgCtx(mEl, e.clientX, e.clientY); });
(() => { // telefonda: bosib turish (0,45 s)
  let t = null, sx = 0, sy = 0;
  document.addEventListener('touchstart', e => { const mEl = e.target.closest('#msgs .m[data-msg]'); clearTimeout(t); if (!mEl || e.touches.length > 1 || e.target.closest('.reacts .rx')) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; t = setTimeout(() => { t = null; LP_FIRED = Date.now(); msgCtx(mEl); }, 450); }, { passive: true });
  document.addEventListener('touchmove', e => { if (t && Math.hypot(e.touches[0].clientX - sx, e.touches[0].clientY - sy) > 8) { clearTimeout(t); t = null; } }, { passive: true });
  ['touchend', 'touchcancel', 'scroll'].forEach(ev => document.addEventListener(ev, () => { clearTimeout(t); t = null; }, { passive: true, capture: true }));
})();
let LP_FIRED = 0, LP_TS = 0, CLICK_BLOCK = 0;
// ✋ Bosib turilgandan keyin barmoq qo'yib yuborilganda brauzer "click" yuboradi: u ochilgan menyudagi reaksiyani o'zi bosib yubormasin
addEventListener('touchstart', () => { LP_TS = Date.now(); }, { capture: true, passive: true });
addEventListener('touchend', () => { if (LP_FIRED >= LP_TS) CLICK_BLOCK = Date.now() + 450; }, { capture: true, passive: true });
addEventListener('click', e => { if (Date.now() < CLICK_BLOCK) { CLICK_BLOCK = 0; e.preventDefault(); e.stopImmediatePropagation(); } }, true);

/* 💬 Chatlar ro'yxati: chat ustida o'ng tugma / bosib turish → ovozsiz, tozalash, o'chirish, chiqish */
function chatCtx(row, px, py) {
  const u = me(), c = DB.chats.find(x => x.id === row.dataset.chat); if (!u || !c) return;
  ctxClose(); navigator.vibrate && navigator.vibrate(12);
  const B = (act2, ic, label, red) => `<button role="menuitem" class="mc-i${red ? ' red' : ''}" data-act="${act2}" data-id="${c.id}"><span aria-hidden="true" style="width:18px;text-align:center">${ic}</span>${label}</button>`;
  const grp = c.type === 'group', gAdm = grp && (c.admin === u.id || isAdmin());
  const items = B('mute', c.muted ? '🔔' : '🔕', c.muted ? 'Ovozni yoqish' : 'Ovozsiz qilish') + B('chatclear', '🧹', 'Tarixni tozalash') + (!grp && !isSaved(c) ? B('vanish', '⏳', c.vanish ? 'Yo‘qoladigan: o‘chirish' : 'Yo‘qoladigan xabarlar' + (u.star ? '' : ' ✦')) : '')
    + (!grp ? B('chatdel', '🗑', 'Chatni o‘chirish', true) : (c.admin !== u.id ? B('leave', '👋', 'Guruhdan chiqish', true) : '') + (gAdm ? B('gdel', '🗑', 'Guruhni o‘chirish', true) : ''));
  const dim = document.createElement('div'); dim.id = 'mctx-dim'; document.body.appendChild(dim);
  const box = document.createElement('div'); box.id = 'mctx'; box.innerHTML = `<div class="mc-list" role="menu" aria-label="Chat amallari">${items}</div>`; document.body.appendChild(box);
  const r = row.getBoundingClientRect(), W = innerWidth, H = innerHeight, bw = 250, bh = box.offsetHeight;
  let x = px != null ? px : r.left + 16, y = py != null ? py : r.bottom - 6; if (y + bh > H - 10) y = Math.max(10, (py != null ? py : r.top) - bh); x = Math.min(Math.max(10, x), W - bw - 10);
  box.style.left = x + 'px'; box.style.top = y + 'px'; const f = box.querySelector('button'); f && f.focus({ preventScroll: true });
}
document.addEventListener('contextmenu', e => { const row = e.target.closest('a.li[data-chat]'); if (!row) return; e.preventDefault(); DK_LP = Date.now(); chatCtx(row, e.clientX, e.clientY); });
(() => { let t = null, sx = 0, sy = 0;
  document.addEventListener('touchstart', e => { const row = e.target.closest('a.li[data-chat]'); clearTimeout(t); if (!row) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; t = setTimeout(() => { t = null; DK_LP = LP_FIRED = Date.now(); chatCtx(row); }, 450); }, { passive: true });
  document.addEventListener('touchmove', e => { if (t && Math.hypot(e.touches[0].clientX - sx, e.touches[0].clientY - sy) > 8) { clearTimeout(t); t = null; } }, { passive: true });
  ['touchend', 'touchcancel'].forEach(ev => document.addEventListener(ev, () => { clearTimeout(t); t = null; }, { passive: true }));
})();
// Chatda qidiruv: yuklangan xabarlar + serverdagi eski xabarlar (qancha eski bo'lsa ham topiladi)
let SRV_T = 0;
function srvSearch(c) {
  clearTimeout(SRV_T); const q = CH.q; if (!c || q.length < 2) { CH.srv = null; return; }
  SRV_T = setTimeout(async () => {
    const r = await api('act', { method: 'POST', body: { t: 'msearch', chat: c.id, q } });
    if (CH.q !== q || CH.cid !== c.id || !r.ok) return; CH.srv = { q, list: r.list }; const box = $('#msgs'); if (box) setHTML(box, msgList(c));
  }, 350);
}
// Kim o'qidi: a'zoning oxirgi o'qigan vaqti xabar vaqtidan keyin bo'lsa
const readersOf = (c, m) => c.members.filter(x => x !== m.uid && (c.read[x] || 0) >= m.t);
function seenLine(c, m) {
  // ✓ yetkazildi / ✓✓ ko'k — o'qildi (xabar ichida). Guruhda kim o'qiganini ko'rish uchun kichik 👁 tugma
  if (m.tmp || c.type === 'dm') return '';
  const r = readersOf(c, m);
  return r.length ? `<button class="seen on" data-act="readers" data-c="${c.id}" data-m="${m.id}">👁 ${r.length} ›</button>` : '';
}
function msgList(c) {
  let last = '', out = '';
  if (c.vanish) c.msgs = c.msgs.filter(m => m.tmp || now() - m.t < DAY || m.sys && /yo‘qoladigan/.test(m.text || ''));
  let list = CH.q ? c.msgs.filter(m => !m.sys && ((m.text || '').toLowerCase().includes(CH.q) || (m.poll && m.poll.q.toLowerCase().includes(CH.q)))) : c.msgs;
  // ⚡ v1.86.3: chat ochilganda faqat oxirgi xabarlar chiziladi (tez ochiladi); tepaga chiqsangiz eskilari o'zi qo'shiladi
  const lim = CH.lim || 70, more = !CH.q && list.length > lim ? list.length - lim : 0; if (more) { list = list.slice(-lim); out += `<button type="button" class="mmore" data-act="mmore">Oldingi xabarlar · ${more}</button>`; }
  const u0 = me(), lastMine = !CH.q && !isSaved(c) && [...c.msgs].reverse().find(m => !m.sys && m.uid === u0.id);
  // ketma-ket xabarlar: ism birinchisida, profil rasmi oxirgisida (Telegram kabi)
  const same = (x, y) => x && y && !x.sys && !y.sys && x.uid === y.uid && dayLabel(x.t) === dayLabel(y.t);
  list.forEach((m, i) => { const d = dayLabel(m.t); if (d !== last) { out += `<div class="day">${d}</div>`; last = d; }
    const prevSame = same(list[i - 1], m), nextSame = same(m, list[i + 1]);
    out += msgHtml(c, m, { av: !nextSame, nm: !prevSame }); if (lastMine && m.id === lastMine.id) out += seenLine(c, m); });
  if (CH.q && CH.srv && CH.srv.q === CH.q) {
    const have = new Set(c.msgs.map(m => m.id)), old = CH.srv.list.filter(m => !have.has(m.id));
    if (old.length) out += `<div class="day">Eski xabarlar</div><div class="card old-res">${old.map(m => `<button class="li" style="width:100%;text-align:left" data-act="oldmsg" data-c="${c.id}" data-m="${m.id}"><span style="flex:1;min-width:0"><b>${esc((user(m.uid) || { name: '—' }).name)}</b> <span class="muted">${uzDate(m.t)}</span><span style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(m.text)}</span></span>›</button>`).join('')}</div>`;
  }
  return out || `<div class="sys">${CH.q ? (CH.q.length > 1 && !(CH.srv && CH.srv.q === CH.q) ? 'Qidirilmoqda…' : 'Hech narsa topilmadi') : (snowOn() ? '<span class="empty-snow">Hali xabar yo‘q. Birinchi bo‘lib yozing ❄️</span>' : 'Hali xabar yo‘q. Birinchi bo‘lib yozing 👋')}</div>`;
}
// 🏁 Turnir paneli: qolgan vaqt va jonli reyting
function tourBar(c) {
  const T = c.tour, g = GAMES.find(x => x.k === T.game), left = Math.max(0, T.ends - now()), mm = Math.floor(left / 60000), ss = Math.floor(left % 60000 / 1000);
  const top = T.sc.slice(0, 3).map((r, i) => `${['🥇', '🥈', '🥉'][i]} @${esc((user(r.u) || { u: '?' }).u)} ${r.s}`).join(' · ');
  return `<div class="tourbar"><span class="tb-i">${g ? g.ico(30) : ''}</span><span style="flex:1;min-width:0"><b>🏁 ${g ? g.name : ''} turniri · <span class="tb-t" data-ends="${T.ends}">${mm}:${String(ss).padStart(2, '0')}</span></b><span class="tb-s">${top || 'Hali hech kim o‘ynamadi: birinchi bo‘ling!'}</span></span><button class="btn acc tb-go" data-act="tplay" data-id="${c.id}">O‘ynash</button></div>`;
}
setInterval(() => document.querySelectorAll('.tb-t').forEach(e => { const l = Math.max(0, +e.dataset.ends - now()); e.textContent = `${Math.floor(l / 60000)}:${String(Math.floor(l % 60000 / 1000)).padStart(2, '0')}`; if (!l) e.textContent = 'tugadi'; }), 1000);
function dmBlockBar(c, k) { const o = peer(c, me());
  return k === 'me' ? `<div class="chat-blk" role="status"><b>🚫 Siz ${esc(o.name)}ni bloklagansiz</b><span class="muted">U sizga yoza olmaydi, siz ham unga yoza olmaysiz.</span><button class="btn ghost" data-act="block" data-id="${o.id}" data-v="0">Blokdan chiqarish</button></div>`
    : `<div class="chat-blk" role="status"><b>Bu foydalanuvchiga xabar yubora olmaysiz</b><span class="muted">Yozishmalar cheklangan.</span></div>`; }
const dmWarnOff = () => { try { return localStorage.getItem('lz_dmwarn_off') === '1'; } catch (e) { return false; } };
function chat(id) {
  const u = me(), c = DB.chats.find(x => x.id === id);
  const peek = c && c.full && isAdmin() && c.type === 'group' && c.access === 'open';
  if (!c || (!c.members.includes(u.id) && !peek)) return notFound();
  if (CH.cid !== id) CH = { cid: id, reply: null, edit: null, q: '', search: false, srv: null };
  let title, sub, link;
  const dmPeer = c.type === 'dm' && !isSaved(c) ? peer(c, u) : null, dmBlk = dmPeer ? (iBlocked(dmPeer.id) ? 'me' : blockedMe(dmPeer.id) ? 'them' : '') : '';
  if (c.type === 'group') { title = esc(c.name); sub = `${c.members.length} a‘zo`; link = `/g/${c.id}`; }
  else if (isSaved(c)) { title = 'Saqlangan xabarlar'; sub = 'Faqat siz ko‘rasiz'; link = '/shaxsiy'; }
  else { const o = peer(c, u); title = NM(o); sub = seenHtml(o); link = `/@${o.u}`; }
  if (typingText(c)) sub = `<span class="typing">${typingText(c).replace(/[….]+$/, '')}<i></i><i></i><i></i></span>`;
  const pin = c.pin && c.msgs.find(m => m.id === c.pin);
  const editing = CH.edit && c.msgs.find(m => m.id === CH.edit), replying = CH.reply && c.msgs.find(m => m.id === CH.reply);
  const bar = editing ? `<div class="cbar"><span>✏️ <b>Tahrirlash</b><em>${esc(msgPreview(editing)).slice(0, 80)}</em></span><button type="button" data-act="cancelbar" aria-label="Bekor qilish">✕</button></div>`
    : replying ? `<div class="cbar"><span data-act="jump" data-m="${replying.id}" style="cursor:pointer" title="Xabarga o‘tish">↩️ <b>${esc(user(replying.uid).name)}</b><em>${esc(msgPreview(replying)).slice(0, 80)}</em></span><button type="button" data-act="cancelbar" aria-label="Bekor qilish">✕</button></div>` : '';
  return `<div class="shell chatv" style="padding-bottom:0"><div class="chat-scene" aria-hidden="true"></div>
    <div class="chat-top"><button class="ibtn" data-act="back" aria-label="Orqaga">${I.back}</button>
      <a href="${link}" data-link class="row" style="text-decoration:none;color:#fff;gap:10px;flex:1;min-width:0">${chatAv(c, u, 42)}
      <span style="min-width:0"><b style="display:block;font-family:var(--head);font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${title}</b><span class="sub-h" id="chat-sub" style="font-size:13px">${sub}</span></span></a>
      ${isSaved(c) ? '' : `<button class="ibtn" data-act="mute" data-id="${c.id}" aria-label="${c.muted ? 'Bildirishnomalarni yoqish' : 'Ovozsiz qilish'}" aria-pressed="${!!c.muted}">${c.muted ? I.bell.replace('</svg>', '<path d="M3 3l18 18"/></svg>') : I.bell}</button>`}
      <button class="ibtn" data-act="chatsearch" aria-label="Chatda qidirish" aria-pressed="${CH.search}">${I.search}</button>${dmPeer && !dmPeer.system ? `<button class="ibtn" data-act="dmmenu" data-id="${dmPeer.id}" data-c="${c.id}" aria-label="Boshqa amallar">⋯</button>` : ''}</div>
    ${CH.search ? `<label class="csearch"><span class="sr">Chatda qidirish</span><input id="cq" autocomplete="off" placeholder="Xabarlardan qidirish…" value="${esc(CH.q)}"></label>` : ''}
    ${c.tour ? tourBar(c) : ''}
    ${pin ? `<button class="pinbar" data-act="jump" data-m="${pin.id}"><span>📌 <b>Qadalgan xabar</b><em>${esc(msgPreview(pin)).slice(0, 90)}</em></span></button>` : ''}
    <div class="msgs" id="msgs">${msgList(c)}</div>
    <button type="button" id="tobot" data-act="tobot" tabindex="-1"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg><b hidden></b></button>
    ${dmBlk ? dmBlockBar(c, dmBlk) : `<form class="chat-in" data-form="msg" data-id="${c.id}">${c.type === 'dm' && !isSaved(c) ? (c.vanish ? '<p class="dm-warn" role="note">⏳ Yo‘qoladigan xabarlar yoqilgan: xabarlar 24 soatdan keyin o‘chadi</p>' : '') + (dmWarnOff() ? '' : `<p class="dm-warn dm-warn-x" role="note"><span>🔒 Shaxsiy ma’lumot (parol, karta, manzil) va shaxsiy rasmlarni ulashmang</span><button type="button" data-act="dmwarnx" aria-label="Ogohlantirishni yopish">✕</button></p>`) : ''}${bar}${CH.pimg && !editing ? cimgHtml() : ''}${EMO_OPEN ? emoPanel() : ''}<div class="cin-row">
      <button type="button" class="attach cin-ic" data-act="attach" data-id="${c.id}" aria-label="Biriktirish: rasm, so‘rovnoma, o‘yin">${CIN_I.clip}</button>
      <div class="cin-field"><label class="cin-lbl"><span class="sr">Xabar</span><textarea id="msg-in" rows="1" maxlength="2000" autocomplete="off" enterkeyhint="send" placeholder="${editing ? 'Yangi matn' : 'Xabar yozing…'}">${editing ? esc(editing.text) : ''}</textarea></label>
      <button type="button" class="cin-ic in" data-act="stickers" data-id="${c.id}" aria-label="Stikerlar">${CIN_I.stk}</button><button type="button" class="cin-ic in emo-btn${EMO_OPEN ? ' on' : ''}" data-act="emojis" aria-label="Emoji">${CIN_I.emo}</button></div>
      <button class="round" aria-label="${editing ? 'Saqlash' : 'Yuborish'}">${editing ? '✓' : I.send.replace('<svg', '<svg width="18" height="18"')}</button>${editing ? '' : `<button type="button" class="round mic" data-act="vrec" data-id="${c.id}" aria-label="Ovozli xabar yozish">${MIC_SVG}</button>`}</div>
      <input type="file" id="img-file" accept="image/*" class="sr" tabindex="-1"></form>`}</div>`;
}
// Chatga kirganda eng oxirgi xabar ko'rinadi (rasmlar yuklangach ham pastda qoladi)
function msgMore(all) {
  const c = DB.chats.find(x => x.id === CH.cid), box = $('#msgs'); if (!c || !box || !box.querySelector('.mmore')) return false;
  const h0 = document.body.scrollHeight, y0 = scrollY; CH.lim = all ? 1e9 : (CH.lim || 70) + 120; MSG_BOT = false;
  const html = msgList(c); box.innerHTML = html; box._last = html; scrollTo(0, y0 + document.body.scrollHeight - h0); return true;
}
{ let q = 0; addEventListener('scroll', () => { if (q || scrollY > 260 || route()[0] !== 'chat' || MSG_BOT) return; q = requestAnimationFrame(() => { q = 0; if (scrollY <= 260 && !MSG_BOT) msgMore(); }); }, { passive: true }); }
function chatBottom() {
  MSG_BOT = true;
  const go2 = () => window.scrollTo(0, document.body.scrollHeight);
  go2(); requestAnimationFrame(go2); setTimeout(go2, 120); setTimeout(go2, 400);
  const box = $('#msgs'); if (box) box.querySelectorAll('img').forEach(im => { if (!im.complete) im.addEventListener('load', () => { if (innerHeight + scrollY >= document.body.scrollHeight - im.clientHeight - 200) go2(); }, { once: true }); });
}
// ↕️ Yozish paneli balandligi o'zgarsa (ko'p qator, emoji paneli, ogohlantirish yopilsa) yoki klaviatura ochilib-yopilsa:
// ro'yxat ostidagi joy panelga teng bo'ladi (ortiqcha bo'sh joy qolmaydi) va pastda turgan bo'lsangiz — pastda qolasiz (Telegram kabi)
let CIN_RO = null, CIN_H = 0;
function cinFit() {
  const f = document.querySelector('.chatv .chat-in'); if (!f || route()[0] !== 'chat') return;
  const h = f.offsetHeight; if (h && h !== CIN_H) { CIN_H = h; document.documentElement.style.setProperty('--cin-h', h + 'px'); }
  if (MSG_BOT) scrollTo(0, document.body.scrollHeight);
}
{ let q = 0; const on = () => { if (route()[0] !== 'chat' || q) return; q = requestAnimationFrame(() => { q = 0; cinFit(); }); }; addEventListener('resize', on); if (window.visualViewport) visualViewport.addEventListener('resize', on); }
after.chat = () => {
  { const f = $('.chat-in'); if (f && 'ResizeObserver' in window) { if (CIN_RO) CIN_RO.disconnect(); CIN_H = 0; CIN_RO = new ResizeObserver(() => cinFit()); CIN_RO.observe(f); } }
  { const b = $('#msgs'), c = DB.chats.find(x => x.id === CH.cid); if (b && c && c.msgs.length) b._lastId = c.msgs[c.msgs.length - 1].id; requestAnimationFrame(toBot); }
  const c0 = DB.chats.find(x => x.id === CH.cid);
  if (c0 && MSEEN.cid !== c0.id) { MSEEN.cid = c0.id; MSEEN.ids = new Set(c0.msgs.map(x => x.id)); c0.msgs.forEach(x => x.tmp && MSEEN.ids.add('tmp-of-' + x.text)); }
  markRead(DB.chats.find(x => x.id === CH.cid));
  const q = $('#cq');
  if (q) { q.addEventListener('input', () => { CH.q = q.value.trim().toLowerCase(); const c = DB.chats.find(x => x.id === CH.cid); $('#msgs').innerHTML = msgList(c); srvSearch(c); }); if (!CH.q) q.focus(); return; }
  const mi = $('#msg-in'), cc = DB.chats.find(x => x.id === CH.cid); setTimeout(() => growMsg($('#msg-in')), 0);
  // "yozyapti…" o'chirildi: har harfda serverga so'rov ketardi (tejash)
  // ↕️ Pastga faqat kerak bo'lganda tushamiz: chat yangi ochilganda, yangi xabar qo'shilganda yoki allaqachon pastda bo'lsangiz.
  // (Avval har qayta chizishda — masalan, eski xabarga javob tanlanganda — chat pastga sakrab, qayta-qayta surilib ketardi)
  const lastId = cc && cc.msgs.length ? cc.msgs[cc.msgs.length - 1].id : '';
  if (CH.botCid !== CH.cid || CH.botLast !== lastId || MSG_BOT) chatBottom();
  CH.botCid = CH.cid; CH.botLast = lastId;
  if (CH.reply || CH.edit) { const i = $('#msg-in'); i && i.focus({ preventScroll: true }); }
  XOQ.idle = 0; xoPoll();
};
const CDIM = new Map(); // siqilgan rasm → [eni, bo'yi]
function compressImage(file, max = 1080) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      let q = 0.72, out = c.toDataURL('image/jpeg', q);
      while (out.length > 260000 && q > 0.35) { q -= 0.1; out = c.toDataURL('image/jpeg', q); }
      CDIM.set(out, [c.width, c.height]); if (CDIM.size > 6) CDIM.delete(CDIM.keys().next().value); res(out);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(); };
    img.src = url;
  });
}
/* 👥 Guruh sahifasi (Telegram uslubida): katta rasm, amallar qatori, ma'lumot kartalari, bo'limlar */
const GP = { id: null, tab: 'mem' };
const GIC = { send: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', link: '<path d="M10 14a4.500 4.500 0 0 0 6.400 0l3-3a4.500 4.500 0 0 0-6.400-6.400L12 5.600"/><path d="M14 10a4.500 4.500 0 0 0-6.400 0l-3 3a4.500 4.500 0 0 0 6.400 6.400l1-1"/>', msg: '<path d="M12 4c5 0 9 3.2 9 7.3s-4 7.3-9 7.3c-1 0-2-.1-2.9-.4L4.5 20l1-3.6C4 15 3 13.300 3 11.300 3 7.200 7 4 12 4z" fill="currentColor"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15z"/><path d="M10 20.500a2 2 0 0 0 4 0"/>', belloff: '<path d="M6 16V11a6 6 0 0 1 9.500-4.900M18 10.500V16l1.500 2H9"/><path d="M10 20.500a2 2 0 0 0 4 0M4 4l16 16"/>', share: '<path d="M12 15V4m0 0L8 8m4-4l4 4"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>', leave: '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/><path d="M15 8l4 4-4 4M19 12H9"/>', add: '<circle cx="10" cy="8" r="3.600"/><path d="M3.500 19.500c.4-3.500 3-5.500 6.500-5.500s6.100 2 6.500 5.500"/><path d="M19 7.500v5M16.500 10h5"/>', copy: '<rect x="8.500" y="8.500" width="11.500" height="11.500" rx="2.500"/><path d="M15.500 8.500V6A2 2 0 0 0 13.500 4H6a2 2 0 0 0-2 2v7.500a2 2 0 0 0 2 2h2.500"/>', qr: '<rect x="4" y="4" width="6" height="6" rx="1.300"/><rect x="14" y="4" width="6" height="6" rx="1.300"/><rect x="4" y="14" width="6" height="6" rx="1.300"/><path d="M14 14h2.500v2.500H14zM20 14v.01M17.500 20h2.500v-2.500"/>', pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', dots: '<path d="M12 5.500v.01M12 12v.01M12 18.500v.01" stroke-width="3.600"/>', chev: '<path d="M9 6l6 6-6 6"/>', dl: '<path d="M12 4v11m0 0l-4.500-4.500M12 15l4.500-4.500"/><path d="M5 19.500h14"/>', cam: '<path d="M4 8.500A1.500 1.500 0 0 1 5.500 7H8l1.500-2.500h5L16 7h2.500A1.500 1.500 0 0 1 20 8.500v9a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 17.500z"/><circle cx="12" cy="13" r="3.300"/>' };
const GI = (n, s = 22) => `<svg class="gi" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GIC[n]}</svg>`;
const URLRE = /https?:\/\/[^\s<>"']+/g;
function gpBody(c) {
  const u = me(), inG = c.members.includes(u.id), can = isGA(c) || isAdmin(), nil = t => `<p class="gp-nil">${t}</p>`;
  if (GP.tab === 'media') { const L = c.msgs.filter(m => m.img && !m.tmp).reverse(); return !inG ? nil('Rasmlarni ko‘rish uchun guruhga qo‘shiling') : L.length ? `<div class="gp-grid">${L.map(m => `<button data-act="viewimg" data-c="${c.id}" data-m="${m.id}" aria-label="Rasmni ochish"><img src="${esc(m.img)}" alt="" loading="lazy"></button>`).join('')}</div>` : nil('Hali rasm yo‘q'); }
  if (GP.tab === 'links') { const L = c.msgs.filter(m => !m.sys && URLRE.test(m.text || '') | (URLRE.lastIndex = 0)).reverse().flatMap(m => (m.text.match(URLRE) || []).map(x => [x, m])).slice(0, 100); return !inG ? nil('Havolalarni ko‘rish uchun guruhga qo‘shiling') : L.length ? `<div class="card gp-c">${L.map(([x, m]) => `<a class="gp-r" href="${esc(x)}" target="_blank" rel="noopener noreferrer nofollow"><span class="gp-t"><b>${esc(x.replace(/^https?:\/\/(www\.)?/, ''))}</b><i>${esc((user(m.uid) || {}).name || '')} · ${ago(m.t)}</i></span></a>`).join('')}</div>` : nil('Hali havola yo‘q'); }
  const rank = m => m === c.admin ? 0 : (c.admins || []).includes(m) ? 1 : 2;
  const M = c.members.map(user).filter(Boolean).sort((a, b) => rank(a.id) - rank(b.id) || (b.on ? 1 : 0) - (a.on ? 1 : 0) || (b.ls || 0) - (a.ls || 0));
  return `<div class="card gp-c">${M.map(m => { const rk = rank(m.id), menu = m.id !== u.id && rk !== 0 && (c.admin === u.id || isAdmin() || (can && rk === 2));
    return `<div class="gp-m"><a href="/@${esc(m.u)}" data-link>${avatar(m, 46)}<span class="gp-t"><b>${NM(m)}</b><i class="${m.on || m.id === u.id ? 'on' : ''}">${m.id === u.id ? 'onlayn' : seenText(m)}</i></span></a>${rk < 2 ? `<span class="gp-tag${rk ? '' : ' own'}">${rk ? 'Admin' : 'Egasi'}</span>` : ''}${menu ? `<button class="gp-b" data-act="gpmem" data-id="${c.id}" data-u="${m.id}" aria-label="${esc(m.name)}: amallar">${GI('dots', 20)}</button>` : ''}</div>`; }).join('')}</div>`;
}
function gpTab(t) { if (GP.tab === t) return; GP.tab = t; const c = DB.chats.find(x => x.id === GP.id), b = $('#gp-body'); if (!c || !b) return; document.querySelectorAll('.gp-tabs button').forEach(x => { const on = x.dataset.t === t; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); }); gpInd(); b.innerHTML = gpBody(c); mov(b, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 'mo-page', 'ez-in', true); }
function gpInd() { const w = $('.gp-tabs'), a = w && w.querySelector('.on'), i = w && w.querySelector('i'); if (a && i) { i.style.width = a.offsetWidth + 'px'; i.style.transform = `translateX(${a.offsetLeft}px)`; } }
after.group = gpInd;
function group(id) {
  const u = me(), c = DB.chats.find(x => x.id === id && x.type === 'group');
  if (!c || (c.access === 'closed' && !c.members.includes(u.id))) return notFound();
  if (GP.id !== id) { GP.id = id; GP.tab = 'mem'; }
  const inG = c.members.includes(u.id), can = isGA(c) || isAdmin(), on = c.members.filter(m => m === u.id || (user(m) || {}).on).length;
  const av = gAvIn(c, `background:${c.color};width:112px;height:112px;border-radius:50%;font-size:42px`);
  const tile = (attr, ic, l, tag = 'button') => `<${tag} class="gp-a" ${attr}>${GI(ic, 24)}<span>${l}</span></${tag}>`;
  const wait = c.pending.includes(u.id);
  const tiles = inG ? tile(`href="/c/${c.id}" data-link`, 'msg', 'Yozish', 'a') + tile(`data-act="mute" data-id="${c.id}"`, c.muted ? 'belloff' : 'bell', c.muted ? 'Yoqish' : 'Ovozsiz') + tile(`data-act="shareg" data-text="${location.origin}/g/${c.id}" data-n="${esc(c.name)}"`, 'share', 'Ulashish') + (c.admin !== u.id ? tile(`data-act="leave" data-id="${c.id}"`, 'leave', 'Chiqish') : tile(`data-act="gpqr" data-id="${c.id}"`, 'qr', 'QR kod'))
    : c.isBanned ? '' : tile(`data-act="join" data-id="${c.id}"${wait ? ' disabled' : ''}`, 'add', wait ? 'So‘rov yuborildi' : c.access === 'ask' ? 'So‘rov yuborish' : 'Qo‘shilish') + tile(`data-act="shareg" data-text="${location.origin}/g/${c.id}" data-n="${esc(c.name)}"`, 'share', 'Ulashish') + (isAdmin() && c.access === 'open' ? tile(`href="/c/${c.id}" data-link`, 'msg', 'Ko‘rish', 'a') : '');
  return `<div class="shell gp">
    <div class="gp-bar"><button class="gp-b" data-act="back" aria-label="Orqaga">${I.back}</button><span></span>${can ? `<button class="gp-b" data-act="gpedit" data-id="${c.id}" aria-label="Guruhni tahrirlash">${GI('pen')}</button>` : ''}${inG || can ? `<button class="gp-b" data-act="gpmenu" data-id="${c.id}" aria-label="Boshqa amallar">${GI('dots')}</button>` : ''}</div>
    <div class="gp-h"><span class="av-edit orb">${c.photo ? `<button class="av-open" data-act="avview" data-src="${esc(c.photo)}" data-n="${esc(c.name)}" aria-label="Guruh rasmini ochish">${av}</button>` : av}${can ? `<label class="cam" aria-label="Guruh rasmini qo‘yish">${GI('cam', 18)}<input type="file" accept="image/*" class="sr" id="gph-file" data-c="${c.id}"></label>` : ''}</span>
      <h1>${esc(c.name)}</h1><p>${c.members.length} a‘zo, ${on} onlayn</p></div>
    <div class="pad stack" style="gap:14px">
      ${c.isBanned ? '<p class="gp-nil">🚫 Guruh admini sizni bu guruhdan chetlatgan.</p>' : `<div class="gp-as">${tiles}</div>`}
      ${c.desc || c.cat || (inG && c.access !== 'closed') || can ? `<div class="card gp-c">
        ${c.desc ? `<div class="gp-r"><span class="gp-t"><b class="wrap">${linkify(c.desc)}</b><i>Tavsif</i></span></div>` : can ? `<button class="gp-r" data-act="gpedit" data-id="${c.id}"><span class="gp-t"><b>Tavsif qo‘shish</b><i>Guruh nima haqida?</i></span>${GI('chev', 20)}</button>` : ''}
        <div class="gp-r"><button class="gp-t gp-ln" data-act="gplink" data-id="${c.id}"><b>Havolani nusxalash</b><i>Taklif havolasi</i></button><button class="gp-b" data-act="gplink" data-id="${c.id}" aria-label="Havolani nusxalash">${GI('copy')}</button><button class="gp-b" data-act="gpqr" data-id="${c.id}" aria-label="QR kod">${GI('qr')}</button></div>
        <div class="gp-r"><span class="gp-t"><b>${[ACCESS[c.access], c.cat && esc(c.cat)].filter(Boolean).join(' · ')}</b><i>Guruh turi</i></span></div></div>` : ''}
      ${can || (inG && c.access === 'open') ? `<button class="card gp-c gp-r gp-add" data-act="gpadd" data-id="${c.id}">${GI('add', 26)}<b>A‘zo qo‘shish</b></button>` : ''}
      ${c.record ? `<div class="card row" style="background:#121212;color:#fff">${Flappy.birdSVG(40)}<span>Flappy rekordi: <b>${c.record.score}</b> · @${esc((user(c.record.uid) || {}).u || '')}</span></div>` : ''}
      ${can && c.pending.length ? `<div class="card gp-c"><div class="gp-st">Qo‘shilish so‘rovlari · ${c.pending.length}</div>${c.pending.map(user).filter(Boolean).map(p => `<div class="gp-m"><a href="/@${esc(p.u)}" data-link>${avatar(p, 46)}<span class="gp-t"><b>${NM(p)}</b><i>@${esc(p.u)}</i></span></a><button class="btn acc" data-act="approve" data-id="${c.id}" data-u="${p.id}">Qabul qilish</button></div>`).join('')}</div>` : ''}
      <div class="gp-tabs" role="tablist"><i></i>${[['mem', 'A‘zolar'], ['media', 'Rasmlar'], ['links', 'Havolalar']].map(([k, l]) => `<button role="tab" class="${GP.tab === k ? 'on' : ''}" aria-selected="${GP.tab === k}" data-act="gptab" data-t="${k}">${l}</button>`).join('')}</div>
      <div id="gp-body">${gpBody(c)}</div>
      ${can && (c.banned || []).length ? `<div class="card gp-c"><div class="gp-st">Chetlatilganlar</div>${c.banned.map(user).filter(Boolean).map(m => `<div class="gp-m"><a href="/@${esc(m.u)}" data-link>${avatar(m, 46)}<span class="gp-t"><b>${esc(m.name)}</b><i>@${esc(m.u)}</i></span></a><button class="btn ghost" data-act="gunban" data-id="${c.id}" data-u="${m.id}">Qaytarish</button></div>`).join('')}</div>` : ''}
    </div></div>`;
}
function gpMenu(id) {
  const u = me(), c = DB.chats.find(x => x.id === id); if (!c) return; const can = isGA(c) || isAdmin(), B = (a, l, x = '') => `<button class="btn ghost full" style="justify-content:flex-start${x}" data-act="${a}" data-id="${id}">${l}</button>`;
  sheet(`<h2>${esc(c.name)}</h2><div class="stack" style="gap:8px">${can ? B('gpedit', 'Guruhni tahrirlash') : ''}${B('gplink', 'Havolani nusxalash')}${B('gpqr', 'QR kod')}${can && c.photo ? B('gphotodel', 'Guruh rasmini olib tashlash') : ''}${c.members.includes(u.id) && c.admin !== u.id ? B('leave', 'Guruhdan chiqish', ';color:var(--danger)') : ''}${c.admin === u.id || isAdmin() ? B('delgroup', 'Guruhni o‘chirish', ';color:var(--danger)') : ''}</div>`);
}
function gpMember(id, uid2) {
  const u = me(), c = DB.chats.find(x => x.id === id), w = user(uid2); if (!c || !w) return; const adm = (c.admins || []).includes(uid2), own = c.admin === u.id || isAdmin();
  sheet(`<div class="gp-m" style="padding:0 0 14px">${avatar(w, 52)}<span class="gp-t"><b>${NM(w)}</b><i>@${esc(w.u)}</i></span></div><div class="stack" style="gap:8px">${own ? `<button class="btn acc full" data-act="gpadm" data-id="${id}" data-u="${uid2}" data-on="${adm ? 0 : 1}">${adm ? 'Adminlikdan olish' : '👑 Admin qilish'}</button>${adm ? '' : '<p class="muted" style="margin:0;font-size:13px;text-align:center">Admin guruhni tahrirlaydi, a‘zo qo‘shadi va chetlatadi, xabarlarni o‘chiradi va qadaydi.</p>'}` : ''}<a class="btn ghost full" href="/@${esc(w.u)}" data-link>Profilni ochish</a>${own || !adm ? `<button class="btn ghost full" style="color:var(--danger)" data-act="gban" data-id="${id}" data-u="${uid2}">Guruhdan chetlatish</button>` : ''}</div>`);
}
// ➕ Qo'shsa bo'ladigan odamlar: meni kuzatadiganlar va men bilan yozishganlar (server ham shuni tekshiradi)
function gpCand(c) {
  const u = me(), ids = new Set(followers(u.id)); DB.chats.forEach(d => { if (d.type === 'dm' && !isSaved(d)) { const o = peer(d, u); if (o && o.dmFrom !== 'fol' && d.msgs.some(m => m.uid === o.id)) ids.add(o.id); } });
  return [...ids].map(user).filter(x => x && !x.system && !x.blocked && x.id !== u.id && !(c && (c.members.includes(x.id) || (c.banned || []).includes(x.id))) && !iBlocked(x.id) && !blockedMe(x.id)).sort((a, b) => (b.on ? 1 : 0) - (a.on ? 1 : 0) || String(a.name).localeCompare(b.name));
}
function gpAdd(id) {
  const c = DB.chats.find(x => x.id === id); if (!c) return; const L = gpCand(c);
  sheet(`<h2>A‘zo qo‘shish</h2>${L.length ? `<input id="gpa-q" class="inp" placeholder="Qidirish" autocomplete="off" aria-label="Qidirish"><div class="gpa-l">${L.map(x => `<button class="gp-m" role="checkbox" aria-checked="false" data-act="gpaddt" data-u="${x.id}" data-q="${esc((x.name + ' ' + x.u).toLowerCase())}">${avatar(x, 42)}<span class="gp-t"><b>${esc(x.name)}</b><i>@${esc(x.u)}</i></span><em></em></button>`).join('')}</div><button class="btn acc full" id="gpa-go" data-act="gpaddgo" data-id="${id}" disabled>Qo‘shish</button>` : '<p class="muted">Hozircha to‘g‘ridan-to‘g‘ri qo‘shadigan odam yo‘q: bu yerda sizni kuzatadigan yoki siz bilan yozishgan odamlar chiqadi.</p>'}<button class="btn ghost full" style="margin-top:8px" data-act="gplink" data-id="${id}">${GI('copy', 18)} Taklif havolasini nusxalash</button>`);
}
document.addEventListener('input', e => { if (e.target.id !== 'gpa-q') return; const q = e.target.value.trim().toLowerCase(); document.querySelectorAll('.gpa-l [data-q]').forEach(b => { b.hidden = !b.dataset.q.includes(q); }); });
function gpAddN() { const n = document.querySelectorAll('.gpa-l .on').length, b = $('#gpa-go'); if (b) { b.disabled = !n; b.textContent = n ? `Qo‘shish (${n})` : 'Qo‘shish'; } }
async function gpAddGo(id, el) {
  const us = [...document.querySelectorAll('.gpa-l .on')].map(b => +b.dataset.u).slice(0, 20), c = DB.chats.find(x => x.id === id); if (!us.length || !c) return;
  el.disabled = true; const r = await server({ t: 'gadd', chat: id, users: us }); if (!r.ok) { el.disabled = false; return; }
  toast(`✅ ${r.n} kishi qo‘shildi`); closeSheet(); await syncNow(); if (route()[0] === 'group') render();
}
function gpEdit(id) {
  const c = DB.chats.find(x => x.id === id); if (!c) return;
  sheet(`<h2>Guruhni tahrirlash</h2><form id="gpe" class="stack" data-id="${id}" style="gap:10px"><label class="fld">Nomi<input class="inp" name="n" maxlength="40" required value="${esc(c.name)}"></label><label class="fld">Tavsif<textarea class="inp" name="d" maxlength="160" rows="3" placeholder="Guruh nima haqida?">${esc(c.desc || '')}</textarea></label><label class="fld">Turi<select class="inp" name="a">${Object.entries(ACCESS).map(([k, l]) => `<option value="${k}"${k === c.access ? ' selected' : ''}>${l}</option>`).join('')}</select></label><button class="btn acc full">Saqlash</button></form>`);
}
document.addEventListener('submit', async e => {
  if (e.target.id !== 'gpe') return; e.preventDefault(); const f = e.target, id = f.dataset.id, c = DB.chats.find(x => x.id === id), b = f.querySelector('button'), v = { name: f.n.value.trim(), desc: f.d.value.trim(), access: f.a.value }; if (!v.name || !c) return;
  b.disabled = true; const r = await server({ t: 'gedit', chat: id, ...v }, 'Saqlandi ✅'); b.disabled = false; if (r.ok) { Object.assign(c, v); closeSheet(); render(); }
});

/* profile */
let SHOW_ALL = false;
const PF = { u: null, tab: 'post' };
// 🔗 Profil havolalari: tugmada faqat nomi turadi, bosilganda sayt ochiladi
const plRow = l => `<div class="pl-r"><input class="inp pl-t" maxlength="30" placeholder="Nomi: Saytim" aria-label="Havola nomi" value="${esc(l.t || '')}"><input class="inp pl-u" maxlength="300" inputmode="url" autocapitalize="none" spellcheck="false" placeholder="saytim.uz" aria-label="Havola manzili" value="${esc(l.u || '')}"><button type="button" class="pl-x" data-act="plx" aria-label="Havolani o‘chirish">✕</button></div>`;
const pfLinks = p => { const L = (p.links || []).filter(l => l && /^https?:\/\//i.test(l.u)); return L.length && !p.blocked ? `<div class="pf-links">${L.map(l => `<a href="${esc(l.u)}" target="_blank" rel="noopener noreferrer nofollow ugc" title="${esc(l.u)}">${GI('link', 17)}<span>${esc(l.t)}</span></a>`).join('')}</div>` : ''; };
/* 🎭 Anonim xabar va savollar: profilda yoziladi, /anonim da o'qiladi va javob beriladi. Kim yozgani hech qachon kelmaydi */
const AN = { inn: null, out: null, tab: 'in', q: '', busy: false, at: 0, qa: {} };
const anNew = () => me() ? DB.notifs.filter(n => n.to === me().id && !n.read && n.link === '/anonim').length : 0;
const anForm = (p, big) => `<form class="an-f" data-form="ansend" data-id="${p.id}"><div class="an-in"><textarea rows="${big ? 3 : 1}" maxlength="300" placeholder="${big ? 'Savolingizni yozing…' : 'Savol yoki xabar yozing…'}" aria-label="Anonim xabar"></textarea><button class="an-go" aria-label="Anonim yuborish">${GI('send', 20)}</button></div><p class="an-h">Ismingiz ko‘rinmaydi. Javob bersa, savolingiz profilida ismingizsiz chiqadi. Haqorat bo‘lsa, moderator kim yozganini ko‘radi.</p></form>`;
const anCard = p => p.system || p.blocked || p.ax || p.ghost ? '' : `<section class="card an-card" aria-label="Anonim xabar">${e3('🎭', 84, 'an-3d')}<b class="an-t">Anonim xabar qoldiring</b><span class="an-s">${esc(p.name.split(' ')[0])} kim yozganini bilmaydi</span>${me() ? anForm(p) : '<a href="/kirish" data-link class="btn an-lg">Yozish uchun kiring</a>'}</section>`;
const anEntry = () => { const n = anNew(); return `<a href="/anonim" data-link class="card an-home">${e3('🎭', 58)}<span class="an-ht"><b>Anonim savollar</b><small>${n ? n + ' ta yangi xabaringiz bor' : 'Do‘stingizga ismingizsiz savol bering'}</small></span>${n ? `<span class="an-n">${n}</span>` : GI('chev', 22)}</a>`; };
async function anLoad(force) {
  if (AN.busy || (!force && AN.inn && Date.now() - AN.at < 15e3)) return; AN.busy = true;
  const r = await api('act', { method: 'POST', body: { t: 'anlist' } }); AN.busy = false; AN.at = Date.now();
  if (r.ok) { AN.inn = r.inn || []; AN.out = r.out || []; } else if (!AN.inn) { AN.inn = false; }
  const L = DB.notifs.filter(n => !n.read && n.link === '/anonim'); L.forEach(n => { n.read = true; }); // serverda anlist o'zi o'qilgan qiladi
  anPaint();
}
const anPaint = () => { const b = $('#an-body'); if (b && !(b.contains(document.activeElement) && document.activeElement.value)) b.innerHTML = anBody(); };
function anBody() {
  const nil = (ic, t, d, x = '') => `<div class="an-nil">${e3(ic, 84)}<b>${t}</b><p>${d}</p>${x}</div>`;
  if (AN.tab === 'ask') { const u = me(), fw = new Set(following(u.id)), q = AN.q.trim().toLowerCase().replace(/^@/, '');
    const L = DB.users.filter(w => !w.system && !w.blocked && !w.ax && w.id !== u.id && !iBlocked(w.id) && !blockedMe(w.id) && (!q || (w.name + ' ' + w.u).toLowerCase().includes(q))).sort((a, b) => fw.has(b.id) - fw.has(a.id) || (b.on ? 1 : 0) - (a.on ? 1 : 0) || (b.ls || 0) - (a.ls || 0)).slice(0, 40);
    return L.length ? `<div class="card gp-c">${L.map(w => `<button class="gp-m an-p" data-act="anask" data-id="${w.id}">${avatar(w, 46)}<span class="gp-t"><b>${NM(w)}</b><i class="${w.on ? 'on' : ''}">${w.on ? 'onlayn' : '@' + esc(w.u)}</i></span><span class="an-ask">So‘rash</span></button>`).join('')}</div>` : nil('🔍', 'Topilmadi', 'Boshqa ism yoki username yozib ko‘ring.'); }
  const L = AN.tab === 'in' ? AN.inn : AN.out;
  if (L === false) return nil('⚙️', 'Yuklab bo‘lmadi', 'Internetni tekshirib, qayta urinib ko‘ring.', '<button class="btn acc" data-act="anre">Qayta yuklash</button>');
  if (!L) return '<div class="an-sk"></div><div class="an-sk"></div>';
  if (AN.tab === 'in') return L.map(m => `<article class="card an-m${m.nw ? ' nw' : ''}" data-id="${m.id}"><div class="an-mh"><span>${e3('🎭', 26)}</span><b>Anonim</b><i>${ago(m.t)}</i><button class="gp-b" data-act="anmenu" data-id="${m.id}" aria-label="Amallar">${GI('dots', 20)}</button></div><p class="an-q">${esc(m.q)}</p>${m.a ? `<div class="an-a"><small>Javobingiz · profilingizda ko‘rinadi</small>${esc(m.a)}</div>` : `${!DESK.matches ? `<button type="button" class="an-rep" data-act="anopen" aria-label="Javob berish"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 6 6v4"/></svg>Javob berish</button>` : ''}<form class="an-f" data-form="anans" data-id="${m.id}"><div class="an-in"><textarea rows="1" maxlength="500" placeholder="Ochiq javob yozing…" aria-label="Javob"></textarea><button class="an-go" aria-label="Javobni joylash">${GI('send', 20)}</button></div></form>`}</article>`).join('') || nil('🎭', 'Hali xabar yo‘q', 'Havolangizni Instagram yoki Telegram’ga qo‘ying: odamlar sizga ismini aytmasdan yozadi.', '<button class="btn acc" data-act="anshare">Havolani ulashish</button>');
  return L.map(m => { const w = user(m.to); return `<article class="card an-m" data-id="${m.id}"><div class="an-mh"><a href="/@${esc(w.u)}" data-link>${avatar(w, 28)}</a><b>${esc(w.name)}</b><i>${ago(m.t)}</i><button class="gp-b" data-act="andel" data-out="1" data-id="${m.id}" aria-label="Ro‘yxatimdan o‘chirish">${GI('x', 20)}</button></div><p class="an-q">${esc(m.q)}</p>${m.a ? `<div class="an-a"><small>${esc(w.name.split(' ')[0])} javobi</small>${esc(m.a)}</div>` : '<small class="muted">Hali javob yo‘q</small>'}</article>`; }).join('') || nil('💬', 'Hali savol bermagansiz', 'Biror do‘stingizni tanlab, ismingizsiz savol bering.', '<button class="btn acc" data-act="antab" data-t="ask">Savol berish</button>');
}
function anonPage() {
  const S = SESSION || {}, ps = pushState(), T = [['in', 'Kelganlar'], ['ask', 'Savol berish'], ['out', 'Yuborilgan']];
  // 📱 v1.87: telefonda — Kelgan / Yuborilgan, kartalarda "Javob berish", pastda katta "+ Savol berish"
  if (!DESK.matches) { const T2 = [['in', 'Kelgan'], ['out', 'Yuborilgan']], ask = AN.tab === 'ask';
    return `<div class="shell an2"><header class="an2-top"><button class="ibtn" data-act="${ask ? 'antab" data-t="in' : 'back'}" aria-label="Orqaga">${I.back}</button><span class="an2-t"><svg width="30" height="20" viewBox="0 0 30 20" aria-hidden="true"><path fill="#FF6A1A" d="M2 3c4-2 8-1 13 2 5-3 9-4 13-2 1 6-1 12-6 14-3 1-5-1-7-4-2 3-4 5-7 4C3 15 1 9 2 3Zm6 4c-2 0-3 1-3 2 2 1 4 1 6-1-1-1-2-1-3-1Zm14 0c-1 0-2 0-3 1 2 2 4 2 6 1 0-1-1-2-3-2Z"/></svg><b>${ask ? 'Savol berish' : 'Anonim'}</b></span><span style="width:40px"></span></header>
      <div class="pad stack">${ask ? `<input class="inp" id="an-s" placeholder="Ism yoki username" aria-label="Odam qidirish" autocomplete="off" value="${esc(AN.q)}">` : `<div class="an2-seg" role="tablist">${T2.map(([k, l]) => `<button role="tab" class="${AN.tab === k ? 'on' : ''}" aria-selected="${AN.tab === k}" data-act="antab" data-t="${k}">${l}</button>`).join('')}</div>`}
      <div id="an-body" class="stack">${anBody()}</div>
      ${ask ? '' : `<button class="btn acc full an2-ask" data-act="antab" data-t="ask"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Savol berish</button>
      <div class="an2-set"><button class="an2-row" data-act="anshare">${GI('share', 20)}<span><b>Havolani ulashish</b><small>Kim yozgani sir qoladi</small></span></button>
        ${ps === 'off' || ps === 'ios' ? `<button class="an2-row" data-act="pushon">${GI('bell', 20)}<span><b>Telefonga xabar kelsin</b><small>${ps === 'ios' ? 'iPhone’da avval ilovani ekranga o‘rnating' : 'Anonim xabar kelganda darhol bilasiz'}</small></span></button>` : ''}
        <div class="an2-row"><span style="flex:1"><b>Anonim xabar qabul qilish</b><small>${S.anonOff ? 'O‘chiq' : 'Yoqilgan'}</small></span><button class="switch${S.anonOff ? '' : ' on'}" data-act="anset" role="switch" aria-checked="${!S.anonOff}" aria-label="Anonim xabar qabul qilish"><i></i></button></div></div>`}
      </div>${dock('anon')}</div>`; }
  return `<div class="shell">${backBar('Anonim savollar')}<div class="pad stack">
    <section class="card an-hero">${e3('🎭', 118, 'an-3d')}<b class="an-t">Menga anonim savol bering</b><span class="an-s">Havolani ulashing, kim yozgani sir qoladi</span><button class="btn an-lg" data-act="anshare">${GI('share', 20)} Havolani ulashish</button></section>
    ${ps === 'off' || ps === 'ios' ? `<button class="card an-push" data-act="pushon">${e3('🔔', 40)}<span><b>Telefonga xabar kelsin</b><small>${ps === 'ios' ? 'iPhone’da avval ilovani ekranga o‘rnating' : 'Anonim xabar kelganda darhol bilasiz'}</small></span><span class="an-ask">Yoqish</span></button>` : ''}
    <div class="card an-sw"><span><b>Anonim xabar qabul qilish</b><small>${S.anonOff ? 'O‘chiq: profilingizda yozish joyi ko‘rinmaydi' : 'Yoqilgan'}</small></span><button class="switch${S.anonOff ? '' : ' on'}" data-act="anset" role="switch" aria-checked="${!S.anonOff}" aria-label="Anonim xabar qabul qilish"><i></i></button></div>
    <div class="gp-tabs an-tabs" role="tablist"><i></i>${T.map(([k, l]) => `<button role="tab" class="${AN.tab === k ? 'on' : ''}" aria-selected="${AN.tab === k}" data-act="antab" data-t="${k}">${l}</button>`).join('')}</div>
    ${AN.tab === 'ask' ? `<input class="inp" id="an-s" placeholder="Ism yoki username" aria-label="Odam qidirish" autocomplete="off" value="${esc(AN.q)}">` : ''}
    <div id="an-body" class="stack">${anBody()}</div></div>${dock('anon')}</div>`;
}
after.anon = () => { gpInd(); anLoad(); };
document.addEventListener('input', e => { if (e.target.id === 'an-s') { AN.q = e.target.value; const b = $('#an-body'); if (b) b.innerHTML = anBody(); } });
async function qaLoad(id) {
  const c = AN.qa[id]; if (!me() || (c && Date.now() - c.at < 20e3)) return;
  const r = await api('act', { method: 'POST', body: { t: 'anqa', user: id } }); if (!r.ok) { if (!c) AN.qa[id] = { at: Date.now(), rows: [] }; } else AN.qa[id] = { at: Date.now(), rows: r.rows || [] };
  const b = $('#pf-body'), p = byName(PF.u); if (b && p && p.id === id && PF.tab === 'qa') b.innerHTML = pfBody(p, []);
}
function pfBody(p, L, pin) {
  if (PF.tab === 'qa') { const c = AN.qa[p.id], own = me() && me().id === p.id; if (!me()) return '<p class="gp-nil">Savollarni ko‘rish uchun kiring</p>'; if (!c) { setTimeout(() => qaLoad(p.id)); return '<div class="an-sk" style="margin-top:14px"></div>'; }
    return c.rows.map(m => `<article class="card an-m" style="margin-top:12px"><div class="an-mh"><span>${e3('🎭', 26)}</span><b>Anonim savol</b><i>${ago(m.t)}</i>${own ? `<button class="gp-b" data-act="anmenu" data-id="${m.id}" aria-label="Amallar">${GI('dots', 20)}</button>` : ''}</div><p class="an-q">${esc(m.q)}</p><div class="an-a"><small>${esc(p.name.split(' ')[0])} javobi</small>${esc(m.a)}</div></article>`).join('') || `<p class="gp-nil">${own ? 'Anonim savollarga javob bersangiz, shu yerda chiqadi. Ularni faqat siz va savolni yozgan odam ko‘radi' : 'Hali javob berilgan savol yo‘q'}</p>`; }
  if (PF.tab === 'gifts') { const c = loadGifts(p.id); return c && c.list && c.list.length ? `<div class="g-gridm">${c.list.map(x => `<button class="g-mini" style="--glow:${GIFT_GLOW[x.k] || '#333'};--gl:${giftLight(x)}" data-act="giftown" data-u="${p.id}" data-id="${x.id}" aria-label="${esc((GIFTS[x.k] || {}).n || 'Sovg‘a')} #${x.s}">${giftArt(x.k, x.m, 64)}<span>${esc((GIFTS[x.k] || {}).n || '')}</span></button>`).join('')}</div>` : `<p class="gp-nil">Hali sovg‘a yo‘q${me() && me().id !== p.id ? ` · <a href="/sovgalar" data-link>Sovg‘a qilish</a>` : ''}</p>`; }
  if (PF.tab === 'media') { const M = L.filter(x => x.img && !x.lahza).flatMap(x => x.img2 ? [[x, 1], [x, 2]] : [[x, 1]]); return M.length ? `<div class="gp-grid">${M.map(([x, n]) => `<button data-act="viewpimg" data-id="${x.id}"${n === 2 ? ' data-n="2"' : ''} aria-label="Rasmni ochish"><img src="${esc(n === 2 ? x.img2 : x.img)}" alt="" loading="lazy"></button>`).join('')}</div>` : '<p class="gp-nil">Hali rasm yo‘q</p>'; }
  const R = L.filter(x => x !== pin), cut = SHOW_ALL ? R : R.slice(0, 12);
  return (pin ? `<div class="pin-lbl">📌 Qadalgan post</div>${postCard(pin)}` : '') + cut.map(x => postCard(x)).join('') + (R.length > cut.length ? `<button class="btn ghost full" style="margin-top:14px" data-act="allposts">Yana ${R.length - cut.length} ta post</button>` : '') || '<p class="gp-nil">Hali post yo‘q</p>';
}
function pfTab(t) {
  if (t === 'arch') return go('/arxiv');
  if (PF.tab === t) return; PF.tab = t; const p = byName(PF.u), b = $('#pf-body'); if (!p || !b) return;
  document.querySelectorAll('.pf-tabs button').forEach(x => { const on = x.dataset.t === t; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); }); gpInd();
  b.innerHTML = pfBody(p, DB.posts.filter(x => (x.uid === p.id || x.co === p.id) && alive(x)).sort((a, c) => c.t - a.t), p.star && p.pin && DB.posts.find(x => x.id === p.pin));
  mov(b, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 'mo-page', 'ez-in', true);
}
function profile(name) {
  const p = byName(name); if (!p) return notFound();
  const u = me(), own = u && u.id === p.id;
  const fl = followers(p.id), fw = following(p.id);
  const myPosts = DB.posts.filter(x => (x.uid === p.id || x.co === p.id) && alive(x)).sort((a, b) => b.t - a.t);
  if (PF.u !== p.u) { PF.u = p.u; PF.tab = 'post'; SHOW_ALL = false; }
  if (location.search === '?savol') { if (!own) { history.replaceState(history.state, '', location.pathname); setTimeout(() => go('/anonim', true)); } else { PF.tab = 'qa'; delete AN.qa[p.id]; history.replaceState(history.state, '', location.pathname); } }
  if (PF.tab === 'qa' && !own) PF.tab = 'post'; // 🎭 anonim savol-javoblar faqat o'z profilingizda
  const followBtn = u && !own ? `<button class="btn ${isFollowing(u.id, p.id) ? 'ghost' : 'acc'} fol" style="flex:1" data-act="follow" data-id="${p.id}">${isFollowing(u.id, p.id) ? 'Kuzatilmoqda' : 'Kuzatish'}</button>` : (!u ? `<a href="/kirish" data-link class="btn acc fol" style="flex:1">Kuzatish</a>` : '');
  if (p.system) {
    return `<div class="shell"><div class="phead"><button class="ibtn" data-act="back" aria-label="Orqaga">${I.back}</button></div>
    <div class="pmain">${avatar(p, 112)}<div class="pname">${NM(p, true)}</div><div class="muted">@${esc(p.u)} · mini o‘yin</div>
      <p style="margin:10px 0 0;max-width:340px">${esc(p.bio)}</p>${gameOf(p) ? `<div class="row" style="gap:8px;margin-top:12px"><button class="btn acc" style="height:46px;border-radius:999px;padding:0 22px" data-act="solo" data-id="${p.u}">▶ O‘ynash</button><button class="btn ghost" style="height:46px;border-radius:999px;padding:0 22px" data-act="gamesend" data-id="${p.u}">↗ Chatga yuborish</button></div>` : ''}</div>
    <div class="pad stack"><div class="card row" style="justify-content:space-between"><span><b style="font-size:22px">${fl.length}</b> <span class="muted">kuzatuvchi</span></span>${followBtn}</div>
      <div class="card"><b>Kuzatuvchilar</b>${fl.map(f => `<a href="/@${esc(user(f).u)}" data-link class="li">${avatar(user(f), 40)}<span style="flex:1"><b>${NM(user(f))}</b>${founderPill(user(f))}<span class="muted" style="display:block">@${esc(user(f).u)}</span></span></a>`).join('') || '<p class="muted">Hali kuzatuvchi yo‘q.</p>'}</div></div>${u ? dock('') : ''}</div>`;
  }
  const pinP = p.star && p.pin && DB.posts.find(x => x.id === p.pin);
  const ownr = !!p.owner; // 👑 Owner profili: «Oq minimal» dizayn (oq-qora, toza)
  const hasCover = !ownr && (!!(p.star && p.cover) || !!(me() && GOWN[p.id] && GOWN[p.id].list && GOWN[p.id].list.length));
  const pAv = s => ownr ? avatar({ ...p, _in: 1 }, s) : avatar(p, s);
  return `<div class="shell pm3${hasCover ? ' pm3-cv' : ''}${ownr ? ' pm-own' : ' pm4'}">
    <div class="phead${!ownr && me() && GOWN[p.id] && GOWN[p.id].list && GOWN[p.id].list.length ? ' has-g' : ''}" style="${!ownr && p.star && p.cover ? coverCss(p.cover) : ''}">${ownr ? '<span class="po-lbl" aria-hidden="true">LAHZAM · OWNER</span>' : giftCover(p)}<button class="ibtn" data-act="back" aria-label="Orqaga">${I.back}</button>
      ${own ? `<div class="row" style="gap:6px"><button class="ibtn pf-gear" data-act="topmenu" aria-label="Boshqa: sozlamalar, reyting, o‘yinlar${unreadUpdates() ? ', ' + unreadUpdates() + ' ta yangilik' : ''}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>${unreadUpdates() ? '<i class="pf-gdot" aria-hidden="true"></i>' : ''}</button><button class="ibtn" data-act="proflink" aria-label="Profil havolasi">🔗</button><button class="ibtn" data-act="qr" aria-label="QR kod"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg></button><button class="ibtn" data-act="logoutask" aria-label="Akkauntdan chiqish"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l5-5-5-5M15 12H4"/></svg></button><a href="/sozlamalar" data-link class="ibtn" aria-label="Sozlamalar">${I.gear}</a></div>` : ''}</div>
    <div class="pmain">${ownr ? '<div class="po-top">' : ''}<span class="pav${ownr || hasCover ? '' : ' orb'}">${own ? `<span class="av-edit">${p.photo ? `<button class="av-open" data-act="avview" data-src="${esc(p.photo)}" data-n="${esc(p.name)}" aria-label="Profil rasmini ochish">${pAv(112)}</button>` : `<button class="av-open" data-act="editprofile" aria-label="Profil rasmini qo‘yish">${pAv(112)}</button>`}<button class="cam" data-act="editprofile" aria-label="Profil rasmini almashtirish">📷</button></span>`
      : p.photo ? `<button class="av-open" data-act="avview" data-src="${esc(p.photo)}" data-n="${esc(p.name)}" aria-label="Profil rasmini ochish">${pAv(112)}</button>` : pAv(112)}</span>
${ownr ? '<span class="po-pill"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>LAHZAM ASOSCHISI</span></div>' : ''}
      <div class="pname">${ownr ? `<span class="po-name">${esc(p.name)}</span>` : NM(p, true)}</div>${p.cn && !own ? `<button class="ct-real" data-act="contact" data-id="${p.id}">📇 Kontaktingiz · asl ismi: <b>${esc(p.rname)}</b></button>` : ''}
      <div class="row pm-sub" style="justify-content:center;gap:8px;margin-top:2px"><span class="muted" style="font-size:14px">@${esc(p.u)}</span>${p.owner ? '' : (p.badge || isFounder(p)) ? badgeHtml(p) : ''}${elchiPill(p)}${p.star && !p.owner ? '<a href="/plus" data-link class="founder star-pill">✦ Lahzam+</a>' : ''}</div>
      ${medalsOf(p.id).length ? `<a href="/oyinlar" data-link class="medals">${medalsOf(p.id).map(x => `<span>${x.m} ${esc(x.g)}</span>`).join('')}</a>` : ''}
      ${p.bd || p.sk ? `<div class="row" style="justify-content:center;gap:6px;margin-top:8px;flex-wrap:wrap">${p.sk ? `<span class="pchip" title="Kun savoliga ketma-ket javob bergan kunlar">🔥 ${p.sk} kun</span>` : ''}${p.bd ? `<span class="pchip${bdToday(p.bd) ? ' bd-on' : ''}">${bdToday(p.bd) ? '🎉 Bugun tug‘ilgan kuni!' : '🎂 ' + bdText(p.bd)}</span>` : ''}</div>` : ''}
      ${p.bio ? `<p style="margin:10px 0 0;max-width:320px">${linkify(p.bio, canLink(p))}</p>` : ''}
      ${pfLinks(p)}
      ${giftShelf(p)}
      <div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap">${own ? '<a href="/arxiv" data-link class="pchip" style="margin-top:10px;text-decoration:none">🗓 Lahza arxivi</a><button type="button" class="pchip" data-act="invite" style="margin-top:10px">💌 Taklif qilish · ' + Math.min(p.inv || 0, INV_GOAL) + '/' + INV_GOAL + '</button>' : ''}</div>

      ${own && (!p.bio || !p.photo) ? `<button class="link-btn" style="margin-top:8px" data-act="editprofile">+ ${!p.photo ? 'Rasm' : ''}${!p.photo && !p.bio ? ' va ' : ''}${!p.bio ? 'bio' : ''} qo‘shish</button>` : ''}
      ${p.blocked ? '<span class="tag red" style="margin-top:8px">Bloklangan</span>' : ''}</div>
    ${!DESK.matches ? `<div class="stats st3"><div class="stat"><b>${fmt(myPosts.length)}</b><span>Postlar</span></div><button class="stat" data-act="follist" data-id="${p.id}" data-v="fl"><b>${fmt(fl.length)}</b><span>Obunachi</span></button><button class="stat" data-act="follist" data-id="${p.id}" data-v="fw"><b>${fmt(fw.length)}</b><span>Obuna</span></button></div>` : `    <div class="stats">
      <button class="stat" data-act="follist" data-id="${p.id}" data-v="fl"><b>${fmt(fl.length)}</b><span>kuzatuvchi</span></button><button class="stat" data-act="follist" data-id="${p.id}" data-v="fw"><b>${fmt(fw.length)}</b><span>kuzatmoqda</span></button>
      <div class="stat"><b>${myPosts.length}</b><span>post</span></div><div class="stat" title="Guruhlarda ⭐ Foydali bosgan turli odamlar soni"><b>⭐ ${foydaliCount(p.id)}</b><span>foydali</span></div></div>`}
    <div class="row pf-act" style="gap:8px;margin:12px 16px 0">
      ${own ? `<button class="btn acc" style="flex:1" data-act="editprofile">Profilni tahrirlash</button><button class="btn ghost pm3-sq" data-act="proflink" aria-label="Profil havolasini ulashish"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/></svg></button>` : followBtn}
      ${!own ? `<button class="btn ink pf-msg" style="flex:1" data-act="dm" data-id="${p.id}">Xabar yozish</button>` : ''}
      ${!own && u && !p.system ? `<button class="btn ghost ct-btn${p.cn ? ' on' : ''}" data-act="contact" data-id="${p.id}" aria-label="${p.cn ? 'Kontaktni tahrirlash' : 'Kontaktga saqlash'}" title="${p.cn ? 'Kontaktni tahrirlash' : 'Kontaktga saqlash'}">${GI(p.cn ? 'pen' : 'add', 22)}</button>` : ''}</div>
    ${!DESK.matches ? giftRowM(p) : ''}
    ${isAdmin() && !own ? `<div class="row" style="gap:8px;margin:8px 16px 0"><button class="btn ghost" style="flex:1;height:42px;font-size:14px" data-act="adm-block" data-u="${p.id}">${p.blocked ? 'Blokdan chiqarish' : 'Bloklash'}</button><button class="btn ghost" style="flex:1;height:42px;font-size:14px;color:var(--danger)" data-act="adm-del" data-u="${p.id}">O‘chirish</button></div>` : ''}
    <div class="pad stack">
      ${own ? (DESK.matches ? anEntry() + suggestCard() : '') : anCard(p)}
      <div class="gp-tabs pf-tabs" role="tablist"><i></i>${(!DESK.matches ? [['post', 'Postlar'], own ? ['arch', 'Arxiv'] : ['media', 'Rasmlar'], ['gifts', 'Sovg‘alar']] : [['post', 'Postlar'], ['media', 'Rasmlar'], ...(own ? [['qa', 'Savollar']] : [])]).map(([k, l]) => `<button role="tab" class="${PF.tab === k ? 'on' : ''}" aria-selected="${PF.tab === k}" data-act="pftab" data-t="${k}">${l}</button>`).join('')}</div>
      <div id="pf-body" class="stack" style="gap:0">${pfBody(p, myPosts, pinP)}</div>
    </div>${u ? dock(own ? 'profile' : '') : ''}</div>`;
}
function post(id) {
  const p = DB.posts.find(x => x.id === id || x.id === 'p' + id); if (!p || !alive(p)) return notFound();
  const u = me();
  return `<div class="shell">${backBar('Suhbat', `${p.replies.length} javob`)}
  <div class="pad stack">${postCard(p, true)}
    ${u ? '' : `<a href="/kirish" data-link class="btn acc full">Javob yozish uchun kiring</a>`}
    <div class="card" style="padding:4px 16px">${threadOrder(p.replies).map(r => { const a = user(r.uid), par = r.parent && p.replies.find(x => x.id === r.parent), pa = par && user(par.uid); const real = !String(r.id).startsWith('tmp'); return `<div class="li${r.parent ? ' sub' : ''}" id="r-${r.id}" style="align-items:flex-start">${avatar(a, r.parent ? 32 : 38)}<span style="flex:1;min-width:0"><span><a href="/@${esc(a.u)}" data-link style="text-decoration:none" class="name">${NM(a)}</a>${founderPill(a)} <span class="muted">· ${ago(r.t)}</span></span>
      ${r.parent ? `<button class="rquote" data-act="jumpr" data-r="${r.parent}">↩ ${par ? `<b>@${esc(pa.u)}</b> ${esc(par.text.slice(0, 60))}` : 'o‘chirilgan komment'}</button>` : ''}
      <p class="txt" style="font-size:15px">${linkify(r.text, canLink(a))}</p>
      <span class="row" style="gap:14px;margin-top:2px">${u && real ? `<button class="link-btn" style="font-size:13px" data-act="replyto" data-id="${p.id}" data-r="${r.id}">↩ Javob berish</button>` : ''}${u && (r.uid === u.id || isAdmin()) && real ? `<button class="link-btn" style="font-size:13px;color:var(--mute)" data-act="delreply" data-id="${p.id}" data-r="${r.id}">O‘chirish</button>` : ''}</span></span></div>`; }).join('') || '<p class="muted">Birinchi bo‘lib javob yozing.</p>'}</div>
  </div><div style="height:${u ? 150 : 40}px"></div>
  ${u ? `<form class="cmt-bar" data-form="reply" data-id="${p.id}">${RTO && RTO.post === p.id ? `<div class="cbar"><span>↩️ <b>@${esc(user(RTO.uid).u)}</b> ga javob<em>${esc(RTO.text.slice(0, 80))}</em></span><button type="button" data-act="replyto-x" aria-label="Bekor qilish">✕</button></div>` : ''}
    <div class="cmt-row">${avatar(u, 34)}<label style="flex:1;min-width:0"><span class="sr">Javob</span><textarea id="reply-text" rows="1" maxlength="400" enterkeyhint="enter" placeholder="${RTO && RTO.post === p.id ? '@' + esc(user(RTO.uid).u) + ' ga javob…' : 'Javob yozing…'}"></textarea></label>
    <button class="btn cmt-send" aria-label="Yuborish"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button></div>
    <span class="counter" id="reply-count"></span></form>` : ''}</div>`;
}
// 💬 Instagramdek: javob maydoni pastda, klaviatura ustida; bosilganda 3 qatorlik bo'lib ochiladi va yozgan sari o'sadi
function cmtGrow(t) { if (!t) return; t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 150) + 'px'; }
after.post = () => { bindCounter('#reply-text', '#reply-count', LIMIT.reply); const t = $('#reply-text'); if (!t) return; cmtGrow(t);
  t.addEventListener('input', () => cmtGrow(t)); t.addEventListener('focus', () => { t.closest('.cmt-bar').classList.add('on'); cmtGrow(t); }); t.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== t && !t.value) t.closest('.cmt-bar')?.classList.remove('on'); }, 150)); };
// ⌨️ klaviatura balandligi (iPhone va Android): pastdagi maydonlar klaviatura ustida tursin
if (window.visualViewport) { const kb = () => { const v = visualViewport, h = Math.max(0, Math.round(innerHeight - v.height - v.offsetTop)); document.documentElement.style.setProperty('--kb', (h > 60 ? h : 0) + 'px'); }; visualViewport.addEventListener('resize', kb); visualViewport.addEventListener('scroll', kb); }
// Kommentlar: har bir javob o'z kommenti ostida (vaqt bo'yicha)
function threadOrder(list) {
  const byId = new Map(list.map(r => [r.id, r])), root = r => { let x = r, n = 0; while (x.parent && byId.has(x.parent) && n++ < 50) x = byId.get(x.parent); return x; };
  const roots = list.filter(r => root(r) === r), out = [];
  roots.forEach(rt => { out.push(rt); list.filter(r => r !== rt && root(r) === rt).forEach(r => out.push(r)); });
  return out;
}
let RTO = null; // kommentga javob: { post, id, uid, text }
let SEARCH_TAB = 'people', SEARCH_Q = '';
function search() {
  return `<div class="shell">${backBar('Qidiruv', SEARCH_TAB === 'people' ? 'Odamlar' : 'Guruhlar')}
  <div class="pad stack"><div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr))" role="tablist">
    <button type="button" class="${SEARCH_TAB === 'people' ? 'on' : ''}" data-act="stab" data-v="people" role="tab" aria-selected="${SEARCH_TAB === 'people'}">Odamlar</button>
    <button type="button" class="${SEARCH_TAB === 'groups' ? 'on' : ''}" data-act="stab" data-v="groups" role="tab" aria-selected="${SEARCH_TAB === 'groups'}">Guruhlar</button></div>
  <label class="card row"><span class="sr">Qidiruv</span>${I.search}<input id="q" class="inp" style="border:0;height:40px;padding:0" placeholder="${SEARCH_TAB === 'people' ? 'Ism yoki @username' : 'Guruh nomi, bo‘lim yoki tavsif'}" autocomplete="off" autocapitalize="none" value="${esc(SEARCH_Q)}"></label>
  ${SEARCH_TAB === 'people' ? `<button class="btn ink full rnd-btn" data-act="rnduser">🎲 Random odam topish</button>` : ''}
  <div class="card" style="padding:4px 16px" id="results"></div></div></div>`;
}
// 🔍 Bo'sh qidiruv: eng taniqlilar, trend teglar, yangi a'zolar (hammasi telefondagi ma'lumotdan — serverga so'rov yo'q)
function searchHome(u) {
  const real = DB.users.filter(x => !x.system && !x.blocked);
  const fc = {}; (DB.follows || []).forEach(f => { const k = f.followee ?? f[1] ?? f.to; if (k != null) fc[k] = (fc[k] || 0) + 1; });
  const cnt = x => fc[x.id] != null ? fc[x.id] : followers(x.id).length;
  const top = [...real].sort((a, b) => cnt(b) - cnt(a)).filter(x => cnt(x) > 0).slice(0, 5);
  const fresh = [...real].filter(x => x.id !== u.id).sort((a, b) => (b.joined || 0) - (a.joined || 0)).slice(0, 5);
  const tags = {}; DB.posts.filter(p => alive(p) && now() - p.t < 7 * DAY).forEach(p => (String(p.text || '').match(/#[\p{L}0-9_]{2,30}/gu) || []).forEach(t => { const k = t.slice(1).toLowerCase(); tags[k] = (tags[k] || 0) + 1; }));
  const tt = Object.entries(tags).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const row = (x, i, medal) => `<div class="li"><a href="/@${esc(x.u)}" data-link class="row" style="flex:1;text-decoration:none;min-width:0">${medal ? `<span class="srank">${['🥇', '🥈', '🥉'][i] || i + 1}</span>` : ''}${avatar(x, 44)}<span style="min-width:0"><b>${NM(x)}</b>${founderPill(x)}<span class="muted" style="display:block">@${esc(x.u)} · ${cnt(x)} kuzatuvchi</span></span></a>${x.id !== u.id ? `<button class="btn ${isFollowing(u.id, x.id) ? 'ghost' : 'ink'}" style="height:38px;font-size:13px;border-radius:999px" data-act="follow" data-id="${x.id}">${isFollowing(u.id, x.id) ? 'Kuzatilmoqda' : 'Kuzatish'}</button>` : ''}</div>`;
  // 🟢 Hozir onlayn: oxirgi ~5 daqiqada ilovada bo'lganlar (onlayn holatini yashirganlar ko'rinmaydi)
  const onl = real.filter(x => x.id !== u.id && (x.on || (x.ls && now() - x.ls < 5 * 60e3))).sort((a, b) => (b.on ? 1 : 0) - (a.on ? 1 : 0) || (b.ls || 0) - (a.ls || 0)).slice(0, 30);
  const onRow = onl.length ? `<h3 class="s-h">🟢 Hozir onlayn <span class="muted" style="font-weight:600">${onl.length}</span></h3><div class="on-row">${onl.map(x => `<a href="/@${esc(x.u)}" data-link class="on-it" title="${esc(x.name)} — ${x.on ? 'onlayn' : ago(x.ls) + ' oldin'}"><span class="on-av${x.on ? ' live' : ''}">${avatar(x, 54)}</span><span class="on-nm">${esc(x.name.split(' ')[0])}</span></a>`).join('')}</div>` : '';
  return `${onRow}${top.length ? `<h3 class="s-h">🏆 Eng taniqli</h3>${top.map((x, i) => row(x, i, true)).join('')}` : ''}
    ${tt.length ? `<h3 class="s-h">🔥 Trenddagi teglar</h3><div class="s-tags">${tt.map(([t, n]) => `<a href="/t/${encodeURIComponent(t)}" data-link class="pchip">#${esc(t)} <span class="muted">${n}</span></a>`).join('')}</div>` : ''}
    ${fresh.length ? `<h3 class="s-h">🆕 Yangi a’zolar</h3>${fresh.map(x => row(x, 0, false)).join('')}` : ''}
    <p class="muted" style="padding:10px 0;text-align:center;font-size:13px">Ism yoki @username yozing, yoki 🎲 Random tugmasini bosing</p>`;
}
let RND = null;
after.search = () => {
  const q = $('#q'), r = $('#results'), u = me();
  const draw = () => {
    const v = q.value.trim().toLowerCase().replace(/^@/, ''); SEARCH_Q = q.value;
    if (SEARCH_TAB === 'groups') {
      const gl = DB.chats.filter(c => c.type === 'group' && (c.access !== 'closed' || c.members.includes(u.id)) && (!v || [c.name, c.desc, c.cat].join(' ').toLowerCase().includes(v))).slice(0, 30);
      r.innerHTML = gl.map(c => `<a href="/g/${c.id}" data-link class="li">${gAvIn(c, `background:${c.color}`)}<span style="flex:1"><b>${esc(c.name)}</b><span class="muted" style="display:block">${esc(c.cat)} · ${c.members.length} a‘zo · ${ACCESS[c.access]}${c.members.includes(u.id) ? ' · siz a‘zosiz' : ''}</span></span></a>`).join('') || '<p class="muted" style="padding:10px 0">Bunday guruh topilmadi.</p>';
      return;
    }
    // Bo'sh qidiruvda hamma ko'rsatilmaydi: faqat yozilganda yoki "Random" bosilganda
    const list = v ? DB.users.filter(x => x.id !== u.id && !x.blocked && (x.u.includes(v) || x.name.toLowerCase().includes(v))).slice(0, 30) : RND ? [user(RND)].filter(Boolean) : [];
    if (!v && !list.length) { r.innerHTML = searchHome(u); return; }
    r.innerHTML = list.map(x => `<div class="li"><a href="/@${esc(x.u)}" data-link class="row" style="flex:1;text-decoration:none">${avatar(x, 44)}<span><b>${NM(x)}</b>${founderPill(x)}<span class="muted" style="display:block">@${esc(x.u)} · ${followers(x.id).length} kuzatuvchi</span></span></a>
      <button class="btn ${isFollowing(u.id, x.id) ? 'ghost' : 'ink'}" style="height:38px;font-size:13px;border-radius:999px" data-act="follow" data-id="${x.id}">${isFollowing(u.id, x.id) ? 'Kuzatilmoqda' : 'Kuzatish'}</button></div>`).join('') || '<p class="muted" style="padding:10px 0">Bunday odam topilmadi.</p>';
  };
  q.addEventListener('input', draw); draw(); q.focus(); q.setSelectionRange(q.value.length, q.value.length);
};
function notifs() {
  const u = me(), list = DB.notifs.filter(n => n.to === u.id).sort((a, b) => b.t - a.t);
  const html = `<div class="shell">${backBar('Bildirishnomalar', `${list.filter(n => !n.read).length} ta yangi`)}
  <div class="pad"><div class="card" style="padding:4px 16px">${list.map(n => `<a href="${esc(n.link)}" data-link class="li" style="${n.read ? '' : 'font-weight:600'}"><span style="flex:1">${esc(n.text).replace(/(^|[^\w/])@([a-z0-9._]{3,20})/gi, '$1<b>@$2</b>')}<span class="muted" style="display:block">${ago(n.t)}</span></span>${n.read ? '' : '<span class="dot" style="min-width:10px;height:10px;padding:0"></span>'}</a>`).join('') || '<p class="muted">Hozircha bildirishnoma yo‘q. Sizni belgilashsa yoki javob yozishsa, shu yerda chiqadi.</p>'}</div></div></div>`;
  if (list.some(n => !n.read)) { list.forEach(n => n.read = true); api('act', { method: 'POST', body: { t: 'notifread' } }); }
  return html;
}
function tag(t) {
  const posts = DB.posts.filter(p => alive(p) && new RegExp('#' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}0-9_])', 'iu').test(p.text)).sort((a, b) => b.t - a.t);
  const tl = t.toLowerCase(), on = SESSION && (SESSION.tags || []).includes(tl);
  return `<div class="shell">${backBar('#' + esc(t), `${posts.length} post`)}<div class="pad stack">
    ${SESSION ? `<button class="btn ${on ? 'ghost' : 'acc'} full" data-act="tagfollow" data-id="${esc(tl)}">${on ? '✓ Kuzatilmoqda — bekor qilish' : '🏷 #' + esc(t) + ' tegini kuzatish'}</button>` : ''}
    ${posts.map(p => postCard(p)).join('') || '<div class="card muted">Bu heshteg bilan post yo‘q.</div>'}</div></div>`;
}
// ⚙️ Sozlamalar: asosiy sahifada bo'limlar ro'yxati (iOS uslubi), har bo'lim alohida sahifada — tushunarli va qisqa
const SET_SECS = { akkaunt: 'Akkaunt va xavfsizlik', maxfiylik: 'Maxfiylik', bildirishnoma: 'Bildirishnomalar', korinish: 'Ko‘rinish', plus: '✦ Lahzam+', yordam: 'Yordam va ma’lumot' };
function settings(sec) {
  const u = me(), sw = (act2, on, label) => `<button class="switch${on ? ' on' : ''}" data-act="${act2}" role="switch" aria-checked="${on}" aria-label="${label}"><i></i></button>`;
  const row = (title, sub, right) => `<div class="li set-row"><span style="flex:1;min-width:0"><b>${title}</b>${sub ? `<span class="muted" style="display:block">${sub}</span>` : ''}</span>${right}</div>`;
  const S = SESSION || {}, fs = DB.fs || 'md', dmw = S.dmFrom || 'all';
  const it = (href, ico, bg, title, sub, right = '›', act = '') => `<${act ? 'button type="button"' : 'a'} ${act ? `data-act="${act}"` : `href="${href}" data-link`} class="st-it"><span class="st-ic" style="background:${bg}">${e3(ico, 28)}</span><span class="st-t"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span><span class="st-r">${right}</span></${act ? 'button' : 'a'}>`;
  const box = (title, sub, body) => `<div class="shell">${backBar(title, sub)}<div class="pad stack">${body}</div></div>`;
  if (sec === 'akkaunt') return box('Akkaunt va xavfsizlik', '@' + esc(u.u), `<div class="card st-card">
      ${S.email ? row('📧 Gmail', esc(S.email), '<span class="tag green">Google ✓</span>') : `<div class="li set-row"><span style="flex:1;min-width:0"><b>📧 Gmail</b><span class="muted" style="display:block">Ulanmagan — parolni unutsangiz tiklab bo‘lmaydi</span></span><button class="btn acc" style="height:38px;border-radius:999px" data-act="glink">Ulash</button></div>`}
      ${row('🏅 Raqamingiz', `Lahzamdagi #${realUsers().findIndex(x => x.id === u.id) + 1}-foydalanuvchi`, u.owner ? OWNER_PILL : (u.badge || isFounder(u)) ? badgeHtml(u) : '')}
      ${row('📅 Qo‘shilgan sana', uzDate(u.joined, true), '')}
      ${IS_PWA ? lockRows() : ''}
      ${isOwnerSession() ? '' : `<button class="li set-row" id="set-pw" style="width:100%;text-align:left" data-act="pwchange"><span style="flex:1"><b>🔑 ${S.hasPassword ? 'Parolni almashtirish' : 'Parol qo‘yish'}</b><span class="muted" style="display:block">Username va parol bilan kirish uchun</span></span>›</button>
      ${S.email ? `<div class="li set-row" id="set-gonly"><span style="flex:1;min-width:0"><b>🔒 Faqat Gmail bilan kirish ${u.star ? '' : '<span class="tag" style="margin-left:4px">✦ Lahzam+</span>'}</b><span class="muted" style="display:block">Yoqilsa, akkauntga username va parol bilan kirib bo‘lmaydi — faqat Google orqali. Parolingiz o‘g‘irlansa ham xavfsiz</span></span><button class="switch${S.googleOnly ? ' on' : ''}" data-act="gonly" role="switch" aria-checked="${!!S.googleOnly}" aria-label="Faqat Gmail bilan kirish"><i></i></button></div>` : ''}`}
      ${isOwnerSession() ? '' : `<button class="li set-row" style="width:100%;text-align:left" data-act="delme"><span style="flex:1"><b style="color:var(--danger,#E8423A)">🗑 Akkauntni o‘chirish</b><span class="muted" style="display:block">Hamma ma’lumotlaringiz butunlay o‘chadi</span></span>›</button>`}
    </div>`);
  if (sec === 'maxfiylik') return box('Maxfiylik', 'Kim yoza oladi, bloklar', `<div class="card st-card">
      <div class="li set-row" style="flex-wrap:wrap"><span style="flex:1;min-width:160px"><b>✉️ Menga kim yoza oladi</b><span class="muted" style="display:block">Shaxsiy xabarlar</span></span>
        <div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr));min-width:200px">${[['all', 'Hamma'], ['fol', 'Kuzatganlarim']].map(([k, l]) => `<button type="button" class="${dmw === k ? 'on' : ''}" data-act="dmfrom" data-v="${k}" aria-pressed="${dmw === k}">${l}</button>`).join('')}</div></div>
      <div class="li set-row"><span style="flex:1;min-width:0"><b>🎭 Anonim xabar qabul qilish</b><span class="muted" style="display:block">Profilingizda “Anonim xabar qoldiring” ko‘rinadi</span></span>${sw('anset', !S.anonOff, 'Anonim xabar qabul qilish')}</div>
      <button class="li set-row" style="width:100%;text-align:left" data-act="contacts"><span style="flex:1"><b>📇 Kontaktlarim</b><span class="muted" style="display:block">${Object.keys(MYR().contacts || {}).length} ta · o‘zingiz bergan nomlar</span></span>›</button>
      <button class="li set-row" style="width:100%;text-align:left" data-act="blocklist"><span style="flex:1"><b>🚫 Bloklanganlar</b><span class="muted" style="display:block">${(MYR().blocks || []).length} ta · shaxsiy xabarlar</span></span>›</button>
    </div>`);
  if (sec === 'bildirishnoma') return box('Bildirishnomalar', 'Ilovada va telefonda', `<div class="card st-card">
      ${row('🔔 Bildirishnomalar', 'Javob, belgilash va kuzatuvlar haqida', sw('notif', !S.notifOff, 'Bildirishnomalar'))}
      ${row('📲 Telefonga push', pushState() === 'on' ? 'Yoqilgan: xabarlar telefoningizga keladi' : pushState() === 'ios' ? 'iPhone’da avval ilovani o‘rnating' : pushState() === 'no' ? 'Bu brauzerda ishlamaydi' : 'Ilova yopiq bo‘lsa ham xabar keladi', pushState() === 'no' ? '' : sw(pushState() === 'on' ? 'pushoff' : 'pushon', pushState() === 'on', 'Telefonga push'))}
    </div>`);
  if (sec === 'korinish') return box('Ko‘rinish', 'Rejim, matn, yozuv', `<div class="card st-card">
      <div class="li set-row" style="flex-wrap:wrap"><span style="flex:1;min-width:160px"><b>🔤 Yozuv</b><span class="muted" style="display:block">Butun ilovani lotin yoki kirillda ko‘rish (tugmalar, menyular, postlar, xabarlar)</span></span>
        <div class="seg" style="grid-template-columns:repeat(3,64px)">${[['', 'Asl'], ['lat', 'Lotin'], ['cyr', 'Кирилл']].map(([k, l]) => `<button type="button" class="${(DB.script || '') === k ? 'on' : ''}" data-act="setscript" data-v="${k}" aria-pressed="${(DB.script || '') === k}">${l}</button>`).join('')}</div></div>
      ${row('❄️ Qor yog‘sin', 'Ekranda qor parchalari, logoda qor qalpoq', sw('snow', snowOn(), 'Qor yog‘sin'))}
      ${row('🌙 Tungi rejim', 'Qorong‘i ko‘rinish, ko‘zni charchatmaydi', sw('theme', DB.theme === 'dark', 'Tungi rejim'))}
      <button class="li set-row" style="width:100%;text-align:left" data-act="giftplace"><span style="flex:1"><b>📍 Sovg‘alar joylashuvi</b><span class="muted" style="display:block">Muqovadagi sovg‘ani bosib turib, istalgan joyga suring</span></span><span class="muted">›</span></button>
      <button class="li set-row" style="width:100%;text-align:left" data-act="giftorder"><span style="flex:1"><b>🔀 Sovg‘alar tartibi</b><span class="muted" style="display:block">Qaysi sovg‘alar muqovada, qaysilari bio ostida turishi</span></span><span class="muted">›</span></button>
      ${GLASS_OK && (IS_PWA || IS_DESK) ? `<div class="li set-row" style="flex-wrap:wrap"><span style="flex:1;min-width:160px"><b>💧 Liquid glass</b><span class="muted" style="display:block">${glassPref() === 'auto' ? (glassTier() === 'liquid' ? 'Avto: Liquid — eng kuchli daraja yoqilgan ✨' : glassOn() ? 'Avto: yoqilgan — qurilmangiz bemalol tortadi' : 'Avto: o‘chirilgan — qurilmani sekinlashtirmaslik uchun') : glassPref() === 'on' ? 'Panel va menyular shaffof shishadek ko‘rinadi' : 'Oddiy ko‘rinish'}</span></span>
        <div class="seg" style="grid-template-columns:repeat(3,64px)">${[['auto', 'Avto'], ['on', 'Liquid'], ['off', 'Oddiy']].map(([k, l]) => `<button type="button" class="${glassPref() === k ? 'on' : ''}" data-act="glass" data-v="${k}" aria-pressed="${glassPref() === k}">${l}</button>`).join('')}</div></div>` : ''}
      <div class="li set-row" style="flex-wrap:wrap"><span style="flex:1;min-width:160px"><b>🔠 Matn o‘lchami</b><span class="muted" style="display:block">Postlar va xabarlar</span></span>
        <div class="seg" style="grid-template-columns:repeat(3,64px)">${[['sm', 'A-'], ['md', 'A'], ['lg', 'A+']].map(([k, l]) => `<button type="button" class="${fs === k ? 'on' : ''}" data-act="fs" data-v="${k}" aria-pressed="${fs === k}">${l}</button>`).join('')}</div></div>
    </div>`);
  if (sec === 'plus') return box('✦ Lahzam+', u.star ? 'Shaxsiylashtirish' : 'Obuna', u.star ? `<a href="/plus" data-link class="card ph-link"><span style="font-size:24px">✦</span><span style="flex:1"><b>Lahzam+ boshqaruvi</b><span class="muted" style="display:block">Holat, jonli ko‘rinish va barcha imkoniyatlar qayerdaligi — bir joyda</span></span>›</a>` + starSettings(u) : starPromo());
  if (sec === 'yordam') return box('Yordam va ma’lumot', 'Hujjatlar, o‘yinlar', `<div class="card st-card">
      <a href="/yangiliklar" data-link class="li set-row"><span style="flex:1"><b>✨ Lahzam Updates</b><span class="muted" style="display:block">Ilovada nimalar yangilandi</span></span>${unreadUpdates() ? `<span class="dot">${unreadUpdates()}</span>` : '›'}</a>
      ${standalone() ? '' : `<button class="li set-row" style="width:100%;text-align:left" data-act="install"><span style="flex:1"><b>📲 Ilovani o‘rnatish</b><span class="muted" style="display:block">Lahzam telefon ekraningizda alohida ilova bo‘ladi</span></span>›</button>`}
      <a href="/oyinlar" data-link class="li set-row"><span style="flex:1"><b>🎮 O‘yinlar</b><span class="muted" style="display:block">Flappy, Tetris va 2048</span></span>›</a>
      <button class="li set-row" style="width:100%;text-align:left" data-act="opensaved"><span style="flex:1"><b>🔖 Saqlangan xabarlar</b><span class="muted" style="display:block">Faqat siz ko‘radigan shaxsiy chat</span></span>›</button>

      <a href="/shartlar" data-link class="li set-row"><span style="flex:1"><b>📄 Foydalanish shartlari</b></span>›</a>
      <a href="/maxfiylik" data-link class="li set-row"><span style="flex:1"><b>🔒 Maxfiylik siyosati</b></span>›</a>
      <a href="/qoidalar" data-link class="li set-row"><span style="flex:1"><b>🤝 Jamiyat qoidalari</b></span>›</a>
      <a href="/reyting" data-link class="li set-row"><span style="flex:1"><b>🏆 Foydali reytingi</b><span class="muted" style="display:block">Eng ko‘p ⭐ olganlar</span></span>›</a>
      <button class="li set-row" style="width:100%;text-align:left" data-act="invite"><span style="flex:1"><b>💌 Do‘stlarni taklif qilish</b><span class="muted" style="display:block">3 do‘st = 🎖 Elchi + 1 hafta ✦ Lahzam+ bepul</span></span>›</button>
    </div>`);
  const pst = pushState(), unr = unreadUpdates();
  return `<div class="shell">${backBar('Sozlamalar')}
  <div class="pad stack">
    <div class="card"><div class="row" style="gap:14px">
      <button class="av-edit" data-act="editprofile" aria-label="Profil rasmini almashtirish">${avatar(u, 72)}<span class="cam" aria-hidden="true">📷</span></button>
      <span style="flex:1;min-width:0"><b style="font-family:var(--head);font-size:18px;display:block">${NM(u)}${founderPill(u)}</b><span class="muted">@${esc(u.u)}</span>
        <span style="display:block;font-size:14px;margin-top:4px;color:${u.bio ? 'var(--ink)' : 'var(--mute)'}">${u.bio ? esc(u.bio) : 'Bio yozilmagan'}</span></span></div>
      <div class="row" style="gap:8px;margin-top:12px"><button class="btn ghost" style="flex:1;height:42px" data-act="editprofile">✏️ Tahrirlash</button><a href="/@${esc(u.u)}" data-link class="btn ghost" style="flex:1;height:42px">👤 Profilim</a></div></div>
    ${!S.email && !isOwnerSession() ? `<div class="card st-cta"><b>📧 Gmailingizni ulang</b><span>Parolni unutsangiz ham akkauntingiz yo‘qolmaydi va Google bilan bir tugmada kirasiz</span><button class="btn acc full" data-act="glink">Gmail ulash</button></div>` : ''}
    <div class="card st-list">
      <div class="st-it"><span class="st-ic" style="background:#3A3A55">${e3('🌙', 28)}</span><span class="st-t"><b>Tungi rejim</b><small>Qorong‘i ko‘rinish</small></span>${sw('theme', DB.theme === 'dark', 'Tungi rejim')}</div>
    </div>
    <div class="card st-list">
      ${it('/sozlamalar/akkaunt', '🛡️', '#CFE3FF', 'Akkaunt va xavfsizlik', S.email ? esc(S.email) : '⚠️ Gmail ulanmagan')}
      ${it('/sozlamalar/maxfiylik', '🔒', '#DCD6FF', 'Maxfiylik', dmw === 'fol' ? 'Faqat kuzatganlarim yoza oladi' : 'Hamma yoza oladi')}
      ${it('/sozlamalar/bildirishnoma', '🔔', '#FFD0CC', 'Bildirishnomalar', pst === 'on' ? 'Telefonga push yoqilgan' : 'Push o‘chiq')}
    </div>
    <div class="card st-list">
      ${it('/sozlamalar/korinish', '🎨', '#FFE0BF', 'Ko‘rinish', 'Matn o‘lchami, yozuv, qor')}
      ${it('/sozlamalar/plus', '⭐', '#FF8A3D', 'Lahzam+', u.star ? 'Rang, muqova, nametag' : 'Obuna bo‘lish')}
    </div>
    <div class="card st-list">
      ${it('', '🔖', '#C4F0E6', 'Saqlangan xabarlar', 'Faqat sizga ko‘rinadi', '›', 'opensaved')}
      ${it('', '💌', '#FFD3EA', 'Do‘stlarni taklif qilish', '3 do‘st = 1 hafta Lahzam+', '›', 'invite')}
      ${it('/yangiliklar', '✨', '#E7D6FF', 'Lahzam Updates', 'Nimalar yangilandi', unr ? `<span class="dot">${unr}</span>` : '›')}
      ${standalone() ? '' : it('', '📲', '#CFE9FF', 'Ilovani o‘rnatish', 'Telefon ekraniga', '›', 'install')}
      ${it('/sozlamalar/yordam', 'savol', '#E4E3EA', 'Yordam va ma’lumot', 'O‘yinlar, reyting, hujjatlar')}
    </div>
    ${isAdminSession() ? '<a href="/musoojon" data-link class="btn ink full">Admin panel 🔐</a>' : ''}
    <button class="btn ghost full" data-act="logout">Chiqish</button>
    <button class="btn ghost full" data-act="reset">🔄 Qayta yuklash (keshni tozalash)</button>
    <p class="muted" style="text-align:center;margin:0">Lahzam v${VERSION} · Lahza hammamizni birlashtiradi</p>
  </div></div>`;
}
function notFound() { return `<div class="shell">${backBar('Topilmadi')}<div class="pad"><div class="card"><p>Bu sahifa mavjud emas yoki o‘chirilgan.</p><a href="/" data-link class="btn acc">Bosh sahifaga</a></div></div></div>`; }


/* Lahzam Updates: ega yozadi, hamma o'qiydi (serverda) */
let UPD = { list: null, p: null, failed: false };
const unreadUpdates = () => UPD.list ? UPD.list.filter(x => Date.parse(x.createdAt) > (DB.updSeen || 0)).length : 0;
function loadUpdates() {
  if (!UPD.p) UPD.p = api('updates').then(r => { if (r.ok) UPD.list = r.updates; else UPD.failed = true; });
  return UPD.p;
}
function updates() {
  const u = me(), list = UPD.list;
  const fmtD = t => uzDate(t, true);
  const writer = isAdmin() ? `<form class="card stack" data-form="update" style="gap:10px"><b style="font-family:var(--head);font-size:16px">Yangilik yozish ✍️</b>
      <label><span class="sr">Sarlavha</span><input class="inp" id="up-t" maxlength="80" required placeholder="Masalan: Endi rasm yuborsa bo‘ladi 📸"></label>
      <label><span class="sr">Matn</span><textarea class="inp" id="up-b" maxlength="2000" style="height:120px;padding:12px 16px" placeholder="Nima yangilandi? Har bir o‘zgarishni yangi qatordan yozing"></textarea></label>
      <button class="btn acc full">E‘lon qilish</button></form>`
    : isAdminSession() ? `<a href="/musoojon" data-link class="card" style="display:block;text-decoration:none;background:#121212;color:#fff"><b>Yangilik yozish uchun admin frazani kiriting 🔐</b><span style="display:block;color:#bbb;font-size:13px;margin-top:4px">Admin panelga o‘tish →</span></a>` : '';
  const items = list === null ? `<div class="card muted">${UPD.failed ? 'Yuklab bo‘lmadi. Internetni tekshiring.' : '<span class="ld-sf" aria-hidden="true"></span>Yuklanmoqda…'}</div>`
    : list.map(x => `<article class="card stack upd" style="gap:6px"><div class="row" style="justify-content:space-between"><span class="tag">${fmtD(x.createdAt)}</span>${isAdmin() ? `<button class="link-btn" style="font-size:13px;color:var(--danger)" data-act="delupdate" data-id="${x.id}">O‘chirish</button>` : ''}</div>
        <h2 style="font-family:var(--head);font-size:18px;margin:0">${esc(x.title)}</h2>${x.body ? `<p class="txt" style="font-size:15px">${linkify(x.body)}</p>` : ''}</article>`).join('') || '<div class="card muted">Hozircha yangilik yo‘q. Tez orada shu yerda Lahzamdagi o‘zgarishlar chiqadi ✨</div>';
  if (list) DB.updSeen = now();
  return `<div class="shell">${header(`<div style="margin-top:12px"><div class="title-h" style="margin:0">Lahzam Updates ✨</div><div class="sub-h">Ilovada nimalar yangilandi</div></div>`)}
  <div class="pad stack">${writer}${items}</div>${u ? dock('updates') : ''}</div>`;
}
after.updates = () => { if (UPD.list === null && !UPD.failed) loadUpdates().then(() => route()[0] === 'updates' && (UPD.list || UPD.failed) && render()); };

/* Foydali reytingi */
let LB_TAB = 'week';
function leaders() {
  const u = me(), since = LB_TAB === 'week' ? now() - 7 * DAY : 0;
  const rows = realUsers().filter(x => !x.blocked).map(x => ({ x, n: foydaliCount(x.id, since) })).filter(r => r.n > 0).sort((a, b) => b.n - a.n || a.x.id - b.x.id);
  const mine = rows.findIndex(r => r.x.id === u.id), medal = i => ['🥇', '🥈', '🥉'][i] || `<b class="rank">${i + 1}</b>`;
  const podium = rows.slice(0, 3);
  return `<div class="shell">${backBar('Foydali reytingi 🏆', LB_TAB === 'week' ? 'Oxirgi 7 kun' : 'Butun vaqt')}
  <div class="pad stack">
    <div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr))" role="tablist">
      <button type="button" class="${LB_TAB === 'week' ? 'on' : ''}" data-act="lbtab" data-v="week" role="tab" aria-selected="${LB_TAB === 'week'}">Shu hafta</button>
      <button type="button" class="${LB_TAB === 'all' ? 'on' : ''}" data-act="lbtab" data-v="all" role="tab" aria-selected="${LB_TAB === 'all'}">Umumiy</button></div>
    ${podium.length ? `<div class="podium">${[1, 0, 2].filter(i => podium[i]).map(i => `<a href="/@${esc(podium[i].x.u)}" data-link class="pod p${i + 1}">${avatar(podium[i].x, i === 0 ? 76 : 60)}<b>${esc(podium[i].x.name.split(' ')[0])}</b><span>⭐ ${podium[i].n}</span><i>${['🥇', '🥈', '🥉'][i]}</i></a>`).join('')}</div>` : ''}
    <div class="card" style="background:#121212;color:#fff"><b>${mine >= 0 ? `Siz ${mine + 1}-o‘rindasiz · ⭐ ${rows[mine].n}` : 'Siz hali reytingda yo‘qsiz'}</b>
      <p style="margin:6px 0 0;color:#ccc;font-size:14px">Guruhlarda foydali javob yozing. Boshqalar xabaringizga ⭐ bossa, reytingga chiqasiz. Har bir odamning ⭐ si bir marta hisoblanadi.</p></div>
    <div class="card" style="padding:4px 16px">${rows.map((r, i) => `<a href="/@${esc(r.x.u)}" data-link class="li${r.x.id === u.id ? ' me-row' : ''}"><span style="width:30px;text-align:center;font-size:20px">${medal(i)}</span>${avatar(r.x, 42)}<span style="flex:1"><b>${NM(r.x)}</b>${founderPill(r.x)}<span class="muted" style="display:block">@${esc(r.x.u)}</span></span><b style="font-size:16px">⭐ ${r.n}</b></a>`).join('') || `<p class="muted">${LB_TAB === 'week' ? 'Bu hafta hali hech kim ⭐ olmadi. Birinchi bo‘ling!' : 'Hali hech kim ⭐ olmadi.'}</p>`}</div>
  </div>${dock('')}</div>`;
}

/* admin /musoojon */
function admin() {
  if (isAdminSession() && !ADM.verified) {
    const setup = ADM.checked && !ADM.configured;
    return `<div class="shell">${backBar('Admin', '2-bosqichli himoya')}<div class="pad"><form class="card stack" data-form="phrase" style="gap:12px">
      <b style="font-family:var(--head);font-size:18px">${!ADM.checked ? 'Tekshirilmoqda…' : setup ? 'Sirli frazani o‘rnating 🔐' : 'Sirli frazani kiriting 🔐'}</b>
      ${!ADM.checked ? '' : `<p class="muted" style="margin:0">${setup ? 'Bu admin panelning ikkinchi qulfi. Kamida 12 belgi: bir nechta so‘zdan iborat, faqat siz biladigan ibora tanlang. Fraza hech qayerda ochiq saqlanmaydi, uni tiklab bo‘lmaydi: yodda tuting.' : 'Google bilan kirdingiz. Endi faqat siz biladigan frazani yozing.'}</p>
      <div class="field"><label for="ph1">Sirli fraza</label><input class="inp" id="ph1" type="password" required minlength="${setup ? 12 : 1}" maxlength="200" autocomplete="off"></div>
      ${setup ? '<div class="field"><label for="ph2">Yana bir marta</label><input class="inp" id="ph2" type="password" required maxlength="200" autocomplete="off"></div>' : ''}
      <div class="hint bad" id="ph-hint"></div>
      <button class="btn acc full">${setup ? 'O‘rnatish' : 'Kirish'}</button>`}
    </form></div></div>`;
  }
  if (!isAdmin()) return `<div class="shell">${backBar('Admin')}<div class="pad"><div class="card stack"><b style="font-family:var(--head);font-size:18px">Ruxsat yo‘q 🔒</b><p class="muted" style="margin:0">Admin panelga faqat Lahzam egasi o‘z Gmail'i bilan kirgan holda kira oladi.</p>${SESSION ? `<p class="muted" style="margin:0">Hozir <b>@${esc(SESSION.username || '')}</b> akkauntidasiz.</p><button class="btn acc" data-act="logout">Chiqib, egasi sifatida kirish</button>` : '<a href="/kirish" data-link class="btn acc">Kirish</a>'}</div></div></div>`;
  const t = now(), users = realUsers();
  const msgs = DB.chats.reduce((n, c) => n + c.msgs.length, 0);
  const activeToday = new Set([...DB.posts.filter(p => t - p.t < DAY).map(p => p.uid), ...DB.chats.flatMap(c => c.msgs.filter(m => !m.sys && t - m.t < DAY).map(m => m.uid))]).size;
  const reported = DB.posts.filter(p => p.reports).sort((a, b) => b.reports - a.reports);
  const topGroups = DB.chats.filter(c => c.type === 'group' && (c.access !== 'closed' || c.members.includes(me().id))).map(c => ({ c, n: c.msgs.filter(m => t - m.t < 7 * DAY).length })).sort((a, b) => b.n - a.n);
  return `<div class="shell wide" style="padding:20px 16px 60px">
    <div class="row" style="justify-content:space-between;margin-bottom:16px"><div class="row">${I.logo('#FF5A1F', '#121212', 34)}<div><b style="font-family:var(--head);font-size:22px">Lahzam admin</b><div class="muted">Moderator paneli va statistika</div></div></div>
      <div class="row" style="gap:8px"><button class="btn ghost" style="height:40px" data-act="admrefresh">↻ Yangilash</button><a href="/" data-link class="btn ghost" style="height:40px">Saytga qaytish</a></div></div>
    <div class="card stack" style="margin:0 0 14px;gap:10px"><b style="font-family:var(--head);font-size:17px">🎁 Sovg‘a berish</b>
      <p class="muted" style="margin:0">To‘lovni olgach: sovg‘ani, rangini va username’ni tanlang. Keyingi raqam va narx o‘zi hisoblanadi.</p>
      <div class="row" style="gap:8px;flex-wrap:wrap"><select class="inp" id="gg-k" style="width:auto">${Object.entries(GIFTS).map(([k, g]) => `<option value="${k}">${g.n} (${g.total})</option>`).join('')}</select>
      <select class="inp" id="gg-m" style="width:auto"><option value="">Rang (Olmos/Kepka)</option>${Object.entries(GIFT_MODEL_N).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>
      <input class="inp" id="gg-to" placeholder="@username" style="width:180px" autocomplete="off"><button class="btn acc" data-act="giftgive">Berish</button></div></div>
    <div class="card stack" style="margin:0 0 14px;gap:10px;${MAINT ? 'border:2px solid #FF5A1F' : ''}"><div class="row" style="justify-content:space-between"><b style="font-family:var(--head);font-size:17px">🛠 Texnik rejim</b>${MAINT ? '<span class="tag red">Yoqilgan</span>' : '<span class="tag green">Sayt ochiq</span>'}</div>
      <p class="muted" style="margin:0">Yoqilsa, ilovada hamma uchun “Sayt ustida ishlanmoqda” ekrani chiqadi, yozish va o‘qish to‘xtaydi. Siz (egasi) saytni odatdagidek ko‘rasiz. Tanishtiruv sahifasi ishlayveradi.</p>
      <textarea class="inp" id="mt-t" maxlength="200" style="height:70px;padding:10px 14px" placeholder="Foydalanuvchilarga xabar (ixtiyoriy): masalan, 20:00 gacha yangilanish">${esc(MAINT || '')}</textarea>
      <div class="row" style="gap:8px;flex-wrap:wrap">${MAINT ? '<button class="btn acc" data-act="maint" data-on="1">Xabarni yangilash</button><button class="btn ghost" data-act="maint">✅ O‘chirish: saytni ochish</button>' : '<button class="btn acc" data-act="maint" data-on="1">🛠 Yoqish</button>'}</div></div>
    <div class="card stack" style="margin:0 0 14px;gap:10px"><b style="font-family:var(--head);font-size:17px">🧹 Reels</b><p class="muted" style="margin:0">Reels bo‘limi olib tashlandi: endi videolar postga qo‘yiladi. Eski reellarni (izoh, layk va videolari bilan) bir bosishda o‘chirasiz.</p><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" style="background:#E5484D;color:#fff" data-act="rlwipe">Barcha reelslarni o‘chirish</button><button class="btn ghost" data-act="rlscan">Qolgan fayllarni tekshirish</button></div><div id="rl-scan" class="muted" style="font-size:14px"></div></div>
    <p class="card" style="background:#E3F4EC;color:#0F5A43;margin:0 0 14px">✅ Hamma ma‘lumot serverda: postlar, guruhlar, chatlar va akkauntlar. Bloklash va o‘chirish hamma uchun darhol amal qiladi.</p>
    <div class="grid4">
      <div class="kpi"><span class="muted">Jami foydalanuvchi</span><b>${users.length}</b></div>
      <div class="kpi"><span class="muted">Bugun qo‘shilgan</span><b>${users.filter(u => t - u.joined < DAY).length}</b></div>
      <div class="kpi"><span class="muted">Bugun faol</span><b>${activeToday}</b></div>
      <div class="kpi"><span class="muted">Postlar</span><b>${DB.posts.length}</b></div>
      <div class="kpi"><span class="muted">Xabarlar</span><b>${msgs}</b></div>
      <div class="kpi"><span class="muted">OG o‘rinlari</span><b>${Math.max(0, 50 - users.length)}</b><span class="muted">50 tadan qoldi</span></div>
    </div>
    <h2 style="font-family:var(--head);font-size:18px;margin:24px 0 10px">Server</h2>
    <div id="srv-stats" class="grid4"><div class="kpi"><span class="muted"><span class="ld-sf" aria-hidden="true"></span>Yuklanmoqda…</span></div></div>
    <label class="card row" style="margin-top:14px;position:sticky;top:8px;z-index:5"><span class="sr">Admin qidiruv</span>${I.search}<input id="adm-q" class="inp" style="border:0;height:40px;padding:0" placeholder="Foydalanuvchi, Gmail yoki guruh qidirish…" autocomplete="off" autocapitalize="none"></label>
    <h2 style="font-family:var(--head);font-size:18px;margin:24px 0 10px">Shikoyatlar</h2>
    <div class="card scroll"><table><thead><tr><th>Post</th><th>Muallif</th><th>Shikoyat</th><th>Holat</th><th>Amal</th></tr></thead><tbody>
      ${reported.map(p => `<tr><td style="max-width:320px">${esc(p.text.slice(0, 120))}</td><td>@${esc(user(p.uid).u)}</td><td>${p.reports}</td><td>${p.hidden ? '<span class="tag red">yashirilgan</span>' : '<span class="tag green">ko‘rinadi</span>'}</td>
        <td class="row" style="gap:6px;flex-wrap:wrap"><button class="pill" data-act="adm-hide" data-id="${p.id}">${p.hidden ? 'Qaytarish' : 'Yashirish'}</button><button class="pill" data-act="adm-warn" data-u="${p.uid}">Ogohlantirish</button><button class="pill" style="color:var(--danger)" data-act="adm-block" data-u="${p.uid}">${user(p.uid).blocked ? 'Blokdan chiqarish' : 'Bloklash'}</button></td></tr>`).join('') || '<tr><td colspan="5" class="muted">Shikoyat yo‘q 🎉</td></tr>'}
    </tbody></table></div>
    <h2 style="font-family:var(--head);font-size:18px;margin:24px 0 10px">Spam jurnali</h2>
    <div class="card scroll"><table><thead><tr><th>Vaqt</th><th>Foydalanuvchi</th><th>Sabab</th></tr></thead><tbody>
      ${DB.spam.slice(-30).reverse().map(s => `<tr><td>${ago(s.t)}</td><td>@${esc(user(s.uid).u)}</td><td>${esc(s.reason)}</td></tr>`).join('') || '<tr><td colspan="3" class="muted">Hozircha toza.</td></tr>'}
    </tbody></table></div>
    <h2 style="font-family:var(--head);font-size:18px;margin:24px 0 10px">Foydalanuvchilar</h2>
    <div class="card scroll" id="srv-users"><p class="muted"><span class="ld-sf" aria-hidden="true"></span>Yuklanmoqda…</p></div>
    <h2 style="font-family:var(--head);font-size:18px;margin:24px 0 10px">Guruhlar (7 kunlik faollik)</h2>
    <div class="card">${topGroups.map(({ c, n }) => `<div class="li" data-q="${esc([c.name, c.cat, c.desc].join(' ').toLowerCase())}">${gAvIn(c, `background:${c.color};width:40px;height:40px;border-radius:12px`)}<span style="flex:1"><a href="/g/${c.id}" data-link style="text-decoration:none"><b>${esc(c.name)}</b></a><span class="muted" style="display:block">${esc(c.cat)} · ${c.members.length} a‘zo · ${ACCESS[c.access]} · ${n} xabar</span></span>
      <div class="row" style="gap:6px">${c.access === 'open' && c.full ? `<a class="pill" href="/c/${c.id}" data-link>Kirish</a>` : '<span class="tag" title="Shaxsiy guruh yozishmalari admin uchun ham yopiq">🔒 Shaxsiy</span>'}<button class="pill" style="color:var(--danger)" data-act="delgroup" data-id="${c.id}">O‘chirish</button></div></div>`).join('') || '<p class="muted">Guruh yo‘q.</p>'}</div>
  </div>`;
}

const fmtBytes = b => b >= 1073741824 ? (b / 1073741824).toFixed(2) + ' GB' : b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
function admFilter() {
  const q = ($('#adm-q') && $('#adm-q').value || '').trim().toLowerCase();
  document.querySelectorAll('[data-q]').forEach(el => { el.hidden = !!q && !el.dataset.q.includes(q); });
}
after.admin = async () => {
  if (isAdminSession() && !ADM.checked) { await refreshAdm(); if (route()[0] === 'admin') render(); return; }
  const aq = $('#adm-q'); if (aq) aq.addEventListener('input', admFilter);
  const stT = setTimeout(() => { const el = $('#srv-stats'); if (el && /Yuklanmoqda/.test(el.textContent)) el.innerHTML = '<div class="kpi"><span class="muted">Statistika kechikyapti… sahifani yangilang</span></div>'; }, 12000);
  const statsP = ADM.st && Date.now() - ADM.stAt < 60000 ? Promise.resolve(ADM.st) : api('admin/users?stats=1').then(st => { if (st.ok) { ADM.st = st; ADM.stAt = Date.now(); } return st; });
  statsP.then(st => { clearTimeout(stT);
    const el = $('#srv-stats'); if (!el || !st.ok) { if (el) el.innerHTML = '<div class="kpi"><span class="muted">Statistika yuklanmadi</span></div>'; return; }
    const bar = (title, used, limit, extra = '') => { const pct = Math.min(100, used / limit * 100), col = pct > 85 ? 'var(--danger)' : pct > 60 ? '#D97706' : 'var(--ok)';
      return `<div class="kpi" style="grid-column:1/-1"><span class="muted">${title}</span><b>${fmtBytes(used)} <span class="muted" style="font-size:15px;font-family:var(--font)">/ ${fmtBytes(limit)} · ${pct.toFixed(pct < 1 ? 2 : 1)}%</span></b>
      <div style="height:12px;background:var(--soft);border-radius:99px;overflow:hidden;margin-top:8px" role="progressbar" aria-valuenow="${pct.toFixed(1)}" aria-valuemin="0" aria-valuemax="100"><i style="display:block;height:100%;width:${Math.max(pct, 1)}%;background:${col};border-radius:99px"></i></div>
      <span class="muted" style="font-size:12px">${extra}${pct > 85 ? 'Diqqat: joy tugayapti, tarifni oshirish kerak bo‘ladi' : 'Joy yetarli ✅'}</span></div>`; };
    const R2 = st.r2;
    el.innerHTML = bar('Baza (Neon) hajmi', st.dbBytes, st.limitBytes)
      + (R2 && !R2.error ? bar('Rasmlar (Cloudflare R2)', R2.bytes, R2.limitBytes, `${R2.count}${R2.more ? '+' : ''} ta fayl · `)
        : `<div class="kpi" style="grid-column:1/-1"><span class="muted">Rasmlar (Cloudflare R2)</span><b style="font-size:18px">${R2 ? '⚠️ Ulanmadi' : 'Sozlanmagan'}</b><span class="muted" style="font-size:12px">${R2 ? 'Vercel’dagi R2 kalitlarini tekshiring: ' + esc(R2.error) : 'Vercel’da R2_* kalitlari yo‘q'}</span></div>`) + `
      <div class="kpi"><span class="muted">Ro‘yxatdan o‘tganlar</span><b>${st.users}</b></div>
      <div class="kpi"><span class="muted">Oxirgi 24 soatda</span><b>${st.today}</b></div>
      <div class="kpi"><span class="muted">Bloklangan</span><b>${st.blocked}</b></div>
      <div class="kpi"><span class="muted">Bloklangan Gmail</span><b>${st.banned}</b></div>`;
  });
  const box = $('#srv-users'); if (!box) return;
  const r = await api('admin/users');
  if (!$('#srv-users')) return;
  if (r.status === 401) { ADM.verified = false; render(); return; }
  if (!r.ok) { box.innerHTML = '<p class="muted">Serverdan yuklab bo‘lmadi.</p>'; return; }
  box.innerHTML = `<table><thead><tr><th>#</th><th>Username</th><th>Ism</th><th>Gmail</th><th>Holat</th><th>Amal</th></tr></thead><tbody>${r.users.map((x, i) => `<tr data-q="${esc([x.username, x.name, x.email].join(' ').toLowerCase())}"><td>${i + 1}</td><td>@${esc(x.username)}</td><td>${esc(x.name)}</td><td class="muted">${esc(x.email || '')}</td><td>${x.is_blocked ? '<span class="tag red">bloklangan</span>' : '<span class="tag green">faol</span>'}</td>
    <td>${x.email === OWNER_EMAIL ? '<span class="tag green">Ega</span>' : `<div class="row" style="gap:6px;flex-wrap:wrap"><button class="pill" data-act="srv" data-a="${x.is_blocked ? 'unblock' : 'block'}" data-id="${x.id}">${x.is_blocked ? 'Blokdan chiqarish' : 'Bloklash'}</button><button class="pill" style="color:var(--danger)" data-act="srv" data-a="delete" data-id="${x.id}">O‘chirish</button><button class="pill star-adm" data-act="admstar" data-a="star" data-m="1" data-id="${x.id}">✦ +1 oy</button><button class="pill star-adm" data-act="admstar" data-a="star" data-m="3" data-id="${x.id}">✦ +3 oy</button><button class="pill star-adm" data-act="admstar" data-a="star" data-m="6" data-id="${x.id}">✦ +6 oy</button><button class="pill star-adm" data-act="admstar" data-a="star" data-m="12" data-id="${x.id}">✦ +1 yil</button>${x.star_until ? `<button class="pill" data-act="admstar" data-a="unstar" data-id="${x.id}">Lahzam+ ni olish</button><span class="muted" style="font-size:12px">✦ ${uzDate(new Date(x.star_until).getTime(), true)} gacha</span>` : ''}</div>`}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">Hali hech kim yo‘q.</td></tr>'}</tbody></table>
    ${r.banned.length ? `<p class="muted" style="margin:10px 0 4px">Bloklangan Gmail'lar:</p>${r.banned.map(e => `<div class="li"><span style="flex:1">${esc(e)}</span><button class="pill" data-act="adm-unban" data-e="${esc(e)}">Blokdan chiqarish</button></div>`).join('')}` : ''}
    <details class="adm-del" style="margin-top:14px"><summary><b>🗑 O‘chirilgan akkauntlar</b> <span class="muted">(${(r.deleted || []).length})</span></summary>
    ${(r.deleted || []).length ? `<table style="margin-top:8px"><thead><tr><th>#</th><th>Username</th><th>Ism</th><th>Gmail</th><th>Kim o‘chirdi</th><th>Qachon</th></tr></thead><tbody>${r.deleted.map((d, i) => `<tr><td>${i + 1}</td><td>${d.username ? '@' + esc(d.username) : `<span class="muted">id ${d.user_id}</span>`}</td><td>${esc(d.name || '—')}</td><td class="muted">${esc(d.email || '—')}</td><td>${d.by_admin ? '<span class="tag">Admin</span>' : '<span class="tag green">O‘zi</span>'}</td><td class="muted">${admWhen(d.deleted_at)}${d.joined_at ? `<span style="display:block;font-size:12px">qo‘shilgan: ${admWhen(d.joined_at)}</span>` : ''}</td></tr>`).join('')}</tbody></table>` : '<p class="muted" style="margin:8px 0 0">Hozircha yo‘q.</p>'}</details>`;
  admFilter();
};

const admWhen = t => { const d = new Date(t); return isNaN(d) ? '' : `${d.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' })} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
/* ---------------- modals ---------------- */
// ❄️ Qor: telefon/planshetda orqa fonda qor parchalari yog'adi (kompyuterda yo'q). Ko'rinish oynasidan o'chiriladi.
// Hammasi telefonda chiziladi; ilova yashirin bo'lsa yoki "harakatni kamaytirish" yoqilgan bo'lsa to'xtaydi.
const snowOn = () => { let v = null; try { v = localStorage.getItem('lz_snow'); } catch (e) {} if (v) return v === 'on'; try { return !matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return true; } };
const SN = { cv: null, raf: 0, F: null };
function snowApply() {
  const on = snowOn() && !window.__snowOff; document.documentElement.classList.toggle('snowy', on); // 🔐 kirish sahifasida qor yo'q setTimeout(() => { try { logoSnow(); } catch (e) {} }, 0); // ❄️ Lahzam yozuvi ustida qor qalpoq + ostida mayda qor
  if (!on) { cancelAnimationFrame(SN.raf); SN.raf = 0; if (SN.cv) { SN.cv.remove(); SN.cv = null; } return; }
  if (!SN.cv) { SN.cv = document.createElement('canvas'); SN.cv.id = 'snow'; SN.cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(SN.cv); }
  if (!SN.raf && !document.hidden) SN.raf = requestAnimationFrame(snowFrame);
}
function snowInit(W, H) {
  const mk = z => { const r = z === 0 ? 1.6 + Math.random() * 1.2 : z === 1 ? 2.8 + Math.random() * 1.8 : 5 + Math.random() * 4; return { z, x: Math.random() * W, y: Math.random() * H, r, v: [16, 28, 44][z] * (.8 + Math.random() * .4), a: Math.random() * 6.28, w: .3 + Math.random() * .9, sw: [6, 10, 16][z] * (.5 + Math.random()), rot: Math.random() * 6.28, rv: (Math.random() - .5) * 1.2, o: [.5, .75, .9][z] }; };
  const n = Math.min(IS_DESK ? 120 : 160, Math.round(W * H / (IS_DESK ? 11000 : 9000))); SN.S = {}; SN.F = [...Array.from({ length: Math.round(n * .56) }, () => mk(0)), ...Array.from({ length: Math.round(n * .32) }, () => mk(1)), ...Array.from({ length: Math.max(3, Math.round(n * .12)) }, () => mk(2))];
}
// Har bir qor parchasi bir marta kichik rasmga chiziladi, keyin faqat ko'chiriladi — kompyuterda ham protsessorni yemaydi
function snowSprite(f, dark, dpr) {
  const R = f.r * 1.6, key = f.z + ':' + Math.round(R * 2) + ':' + (dark ? 1 : 0) + ':' + dpr; SN.S = SN.S || {};
  if (SN.S[key]) return SN.S[key];
  const pad = 8, sz = Math.ceil((R + pad) * 2), c = document.createElement('canvas'); c.width = c.height = Math.ceil(sz * dpr);
  const g = c.getContext('2d'); g.scale(dpr, dpr); g.translate(sz / 2, sz / 2); g.lineCap = 'round';
  g.strokeStyle = `rgba(255,255,255,${f.o})`; g.lineWidth = f.z === 2 ? 1.5 : f.z === 1 ? 1.1 : .8;
  if (dark) { g.shadowColor = 'rgba(190,215,255,.55)'; g.shadowBlur = f.z === 2 ? 6 : 2; } else { g.shadowColor = 'rgba(40,60,95,.6)'; g.shadowBlur = f.z === 2 ? 4 : 2; }
  g.beginPath();
  for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.moveTo(0, 0); g.lineTo(0, -R); g.moveTo(0, -R * .5); g.lineTo(-R * .3, -R * .72); g.moveTo(0, -R * .5); g.lineTo(R * .3, -R * .72); if (f.z > 0) { g.moveTo(0, -R * .78); g.lineTo(-R * .17, -R * .93); g.moveTo(0, -R * .78); g.lineTo(R * .17, -R * .93); } }
  g.stroke(); return (SN.S[key] = c);
}
let SN_LAST = 0, SN_DRAW = 0, SN_TOUCH = 0, SN_BOX = 0;
function snowBox() {
  const H = innerHeight; let t = 0, b = H;
  document.querySelectorAll('.top,.chat-top').forEach(el => { /* faqat yopishqoq panellar; profil muqovasi hisobga olinmaydi */ const r = el.getBoundingClientRect(); if (r.height && r.top <= 2 && r.bottom > t && r.bottom < H / 2) t = r.bottom; });
  document.querySelectorAll('.dock,.chat-in').forEach(el => { const r = el.getBoundingClientRect(); if (r.height && r.bottom >= H - 4 && r.top < b && r.top > H / 2) b = r.top; });
  return { t: Math.round(t), b: Math.round(b) };
}
function snowFrame(now) {
  SN.raf = 0; const cv = SN.cv; if (!cv || document.hidden) return;
  // 📱 Telefonda: 30 kadr/s, barmoq ekranda yoki sahifa aylanayotganda qor bir lahza to'xtaydi (chat silliq aylanadi)
  if (!IS_DESK && now - SN_DRAW < 31) { SN.raf = requestAnimationFrame(snowFrame); return; } // telefonda 30 kadr/s; aylantirganda ham qor to'xtamaydi
  SN_DRAW = now;
  // Qor faqat tepa panel va pastki panel ORASIDA chiziladi: shisha (blur) panellar har kadrda qayta xiralashtirilmaydi — lag yo'qoladi
  if (now - SN_BOX > 400) { SN_BOX = now; const b = snowBox(); if (b.t !== SN.t || b.b !== SN.b) { SN.t = b.t; SN.b = b.b; cv.style.top = b.t + 'px'; cv.style.height = (b.b - b.t) + 'px'; } }
  const dpr = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = Math.max(40, (SN.b || innerHeight) - (SN.t || 0));
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); snowInit(W, innerHeight); }
  else if (cv.height !== Math.round(H * dpr)) cv.height = Math.round(H * dpr);
  const inChat = !IS_DESK && route()[0] === 'chat';
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const dt = Math.min(.05, SN_LAST ? (now - SN_LAST) / 1000 : .016); SN_LAST = now;
  const dark = DB.theme === 'dark';
  for (let i = 0; i < SN.F.length; i++) {
    const f = SN.F[i]; if (inChat && i % 5 > 2) continue; // chatda qor kamroq (60%)
    f.y += f.v * dt; f.a += f.w * dt; f.rot += f.rv * dt; const x = f.x + Math.sin(f.a) * f.sw;
    // parchalar EKRAN koordinatasida yashaydi: kanvas chegarasi o'zgarsa ham (panel yashirinsa/chat ochilsa) ular sakramaydi
    if (f.y > (SN.b || innerHeight) + 12) { f.y = (SN.t || 0) - 12; f.x = Math.random() * W; }
    const yy = f.y - (SN.t || 0); if (yy < -14 || yy > H + 14) continue;
    const sp = snowSprite(f, dark, dpr), hs = sp.width / dpr / 2;
    g.save(); g.translate(x, yy); g.rotate(f.rot); g.drawImage(sp, -hs, -hs, hs * 2, hs * 2); g.restore();
  }
  SN.raf = requestAnimationFrame(snowFrame);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && SN.cv && !SN.raf) { SN_LAST = 0; SN.raf = requestAnimationFrame(snowFrame); } });
// ❄️ Qish: qor hammada bir marta avtomatik yoqiladi (avval o'chirgan bo'lsa ham) va qayerdan o'chirish ko'rsatiladi
function snowFirst() {
  let first = false; try { if (!localStorage.getItem('lz_snow_v2')) { first = true; localStorage.setItem('lz_snow_v2', '1'); localStorage.setItem('lz_snow', 'on'); } } catch (e) {}
  snowApply(); if (first && SESSION) setTimeout(snowHint, 2500);
}
// ❤️ Like bosilganda qor parchalari sochiladi (faqat qish rejimida)
function snowBurst(el) {
  if (!snowOn() || !el || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const r = el.getBoundingClientRect(), x = r.left + Math.min(22, r.width / 2), y = r.top + r.height / 2;
  for (let i = 0; i < 8; i++) {
    const f = document.createElement('span'), a = (i / 8) * Math.PI * 2 + Math.random() * .4, d = 26 + Math.random() * 22;
    f.className = 'sburst'; f.textContent = '❄'; f.setAttribute('aria-hidden', 'true');
    f.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 10}px;--r:${(Math.random() * 240 - 120) | 0}deg;font-size:${9 + Math.random() * 7}px;animation-delay:${i * 12}ms`;
    document.body.appendChild(f); setTimeout(() => f.remove(), 1100);
  }
}
// ❄️ "lahzam+" yozuvida HAQIQIY qor: har bir harfning tepasiga alohida qor uyumi o'tiradi (harf shakli o'lchanadi),
// ba'zilaridan muzli tomchi osiladi. Tasma emas — har harfga o'z qori.
function logoSnow() {
  // ❄️ "lahzam" so'zi ustida bitta yaxlit, tabiiy qor qatlami: harflar tepasiga yotadi, harflar orasida biroz egiladi,
  // ustida notekis do'mboqlar, pastidan bir-ikki muzli tomchi. "+" belgisiga qor qo'yilmaydi.
  const on = document.documentElement.classList.contains('snowy');
  document.querySelectorAll('.brand b, .side-brand b').forEach(el => {
    let sv = el.querySelector(':scope > svg.lsnow');
    if (!on) { if (sv) sv.remove(); return; }
    const tn = [...el.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()); if (!tn) return;
    const cs = getComputedStyle(el), txt = tn.textContent, r0 = el.getBoundingClientRect(), H = r0.height;
    const rg = document.createRange(); rg.selectNodeContents(tn); const tr = rg.getBoundingClientRect(), W = tr.width, X0 = tr.left - r0.left;
    const key = txt + cs.font + W + X0; if (sv && sv._k === key) return;
    const bm = document.createElement('span'); bm.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'; el.insertBefore(bm, tn.nextSibling);
    const base = bm.getBoundingClientRect().top - r0.top; bm.remove();
    const S = 3, cw = Math.ceil(W * S) + 4, ch = Math.ceil(H * S) + 4, c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); g.scale(S, S); g.font = cs.font; try { g.letterSpacing = cs.letterSpacing; } catch (e) {} g.fillText(txt, 0, base);
    const px = g.getImageData(0, 0, cw, ch).data, T = [];
    for (let x = 0; x < cw; x += S) { let t = -1; for (let y = 0; y < ch; y++) if (px[(y * cw + x) * 4 + 3] > 110) { t = y / S; break; } T.push(t); }
    const n = T.length, fs = parseFloat(cs.fontSize), first = T.findIndex(t => t >= 0), last = n - 1 - [...T].reverse().findIndex(t => t >= 0);
    if (first < 0) return;
    // yuqori konturni silliqlash: qor harflar orasidagi bo'shliqni ko'prikdek yopadi
    const R = Math.max(2, Math.round(fs * .3)), E = [];
    for (let x = first; x <= last; x++) { let m = 1e9; for (let k = -R; k <= R; k++) { const t = T[x + k]; if (t >= 0 && t < m) m = t; } E.push(m); }
    const sm = (a, w) => a.map((_, i) => { let s = 0, c = 0; for (let k = -w; k <= w; k++) { const v = a[i + k]; if (v != null) { s += v; c++; } } return s / c; });
    const Es = sm(E, Math.round(fs * .18));
    let seed = 5; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const L = Es.length, top = [], bot = [], th = fs * .2, ph = rnd() * 6.28;
    for (let i = 0; i < L; i++) {
      const x = first + i, t = T[x], u = i / (L - 1), sag = t >= 0 ? Math.min(t + .5, Es[i] + (t - Es[i]) * .55) : Es[i] + fs * .09;
      const end = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u * 1.0))), .35);
      const lump = 1 + .22 * Math.sin(ph + u * 11) + .12 * Math.sin(ph * 1.7 + u * 23) + .06 * Math.sin(u * 47);
      bot.push([x, sag]); top.push([x, Es[i] - th * end * lump]);
    }
    const bs = sm(bot.map(p => p[1]), 1); bot.forEach((p, i) => p[1] = bs[i]);
    const ov = fs * .06; top[0][0] -= ov; bot[0][0] -= ov; top[L - 1][0] += ov; bot[L - 1][0] += ov;
    const f = v => v.toFixed(2);
    let d = `M${f(bot[0][0])} ${f(bot[0][1])}`;
    for (let i = 0; i < L; i += 2) d += `L${f(top[i][0])} ${f(top[i][1])}`;
    d += `L${f(top[L - 1][0])} ${f(top[L - 1][1])}L${f(bot[L - 1][0])} ${f(bot[L - 1][1])}`;
    for (let i = L - 1; i >= 0; i -= 2) d += `L${f(bot[i][0])} ${f(bot[i][1])}`;
    d += 'Z';
    let drips = '';
    [.22, .58, .83].forEach((q, k) => { const i = Math.floor(L * q), x = bot[i][0], y = bot[i][1], dl = fs * (.09 + .05 * k % 2 + rnd() * .05); if (T[first + i] >= 0) drips += `<path d="M${f(x - fs * .045)} ${f(y - .3)}Q${f(x - fs * .04)} ${f(y + dl)} ${f(x)} ${f(y + dl)}Q${f(x + fs * .04)} ${f(y + dl)} ${f(x + fs * .045)} ${f(y - .3)}Z"/>`; });
    // yengil havorang ichki soya qor qatlamining pastki qismida — hajm beradi
    let shd = `M${f(bot[0][0])} ${f(bot[0][1])}`; for (let i = 0; i < L; i += 2) shd += `L${f(bot[i][0])} ${f(bot[i][1] - th * .28)}`; for (let i = L - 1; i >= 0; i -= 2) shd += `L${f(bot[i][0])} ${f(bot[i][1])}`; shd += 'Z';
    if (!sv) { sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('class', 'lsnow'); sv.setAttribute('aria-hidden', 'true'); el.appendChild(sv); }
    sv._k = key; sv.style.left = X0 + 'px'; sv.setAttribute('width', Math.ceil(W)); sv.setAttribute('height', H); sv.setAttribute('viewBox', `0 0 ${Math.ceil(W)} ${H}`);
    sv.innerHTML = `<g fill="#fff">${drips}<path d="${d}" stroke="#fff" stroke-width=".6" stroke-linejoin="round"/></g><path d="${shd}" fill="#cfe0f4" opacity=".7"/>`;
  });
}
addEventListener('resize', () => setTimeout(logoSnow, 50));
// 🖱 Kompyuterda sichqoncha ortidan mayda qor uchqunlari (qish rejimida, juda yengil: 45 ms da ko'pi bilan bittasi, bir vaqtda 18 tadan oshmaydi)
(() => {
  if (!IS_DESK) return; let last = 0, live = 0;
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || !document.documentElement.classList.contains('snowy') || live > 18) return;
    const t = performance.now(); if (t - last < 45) return; last = t;
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const f = document.createElement('span'); f.className = 'csnow'; f.setAttribute('aria-hidden', 'true');
    f.style.cssText = `left:${e.clientX + (Math.random() * 10 - 5)}px;top:${e.clientY + 6}px;--dx:${(Math.random() * 24 - 12).toFixed(1)}px;font-size:${(6 + Math.random() * 6).toFixed(1)}px`;
    f.textContent = Math.random() < .5 ? '❄' : '•'; live++;
    document.body.appendChild(f); setTimeout(() => { f.remove(); live--; }, 1200);
  }, { passive: true });
})();
function snowHint() {
  if (document.getElementById('snow-hint') || !snowOn()) return;
  const d = document.createElement('div'); d.id = 'snow-hint'; d.setAttribute('role', 'status');
  d.innerHTML = `<b>❄️ Qish keldi!</b><span>Qorni o‘chirish: <b>🌙 tugmasi → “Qor yog‘sin”</b> yoki <b>Sozlamalar → Ko‘rinish</b></span><div class="row" style="gap:8px;margin-top:8px"><button class="btn acc" data-act="snowshow">Ko‘rsat</button><button class="btn" data-act="snowok">Yaxshi</button></div>`;
  document.body.appendChild(d); setTimeout(() => d.classList.add('on'), 30); setTimeout(() => { d.classList.remove('on'); setTimeout(() => d.remove(), 400); }, 12000);
}
if (document.body) setTimeout(snowFirst, 600); else addEventListener('DOMContentLoaded', () => setTimeout(snowFirst, 600));
// 🌗 Ko'rinish tanlash: Kunduzgi / Tungi, ilovada esa yana Liquid glass / Oddiy
function themeSheet() {
  const t = DB.theme === 'dark' ? 'dark' : 'light', gl = glassPref() === 'off' ? 'off' : glassTier() ? 'on' : 'off';
  const opt = (act, v, on, ico, lb, sub) => `<button type="button" class="th-opt${on ? ' on' : ''}" data-act="${act}" data-v="${v}" aria-pressed="${on}"><span class="th-ico" aria-hidden="true">${ico}</span><b>${lb}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
  sheet(`<h2>Ko‘rinish</h2>
    <div class="th-grid">${opt('settheme', 'light', t === 'light', '☀️', 'Kunduzgi')}${opt('settheme', 'dark', t === 'dark', '🌙', 'Tungi')}</div>
    ${GLASS_OK && (IS_PWA || IS_DESK) ? `<div class="th-grid" style="margin-top:10px">${opt('setglass', 'on', gl === 'on', '💧', 'Liquid glass', 'shaffof shisha')}${opt('setglass', 'off', gl === 'off', '▢', 'Oddiy', 'tejamkor')}</div>` : (GLASS_OK ? '<p class="muted" style="margin:12px 2px 0;font-size:13px">💧 Liquid glass faqat Lahzam ilovasida: brauzer menyusidan “Asosiy ekranga qo‘shish”ni bosing</p>' : '')}
    ${`<button type="button" class="th-snow${snowOn() ? ' on' : ''}" data-act="setsnow" aria-pressed="${snowOn()}"><span class="th-ico" aria-hidden="true">❄️</span><span style="flex:1;text-align:left"><b>Qor yog‘sin</b><small>Orqa fonda sekin qor tushadi</small></span><i class="switch${snowOn() ? ' on' : ''}" aria-hidden="true"><i></i></i></button>`}`);
}
// 🔒 Ilova qulfi — faqat o'rnatilgan ilovada, hammasi telefon xotirasida (serverga hech narsa ketmaydi).
// 4 xonali parol (to'g'ri yozilsa o'zi ochiladi) + iPhone'da Face ID / Android'da barmoq izi (WebAuthn, platforma autentifikatori).
const LK = { key: 'lz_lock', get() { try { return JSON.parse(localStorage.getItem(this.key) || 'null'); } catch (e) { return null; } }, set(v) { try { v ? localStorage.setItem(this.key, JSON.stringify(v)) : localStorage.removeItem(this.key); } catch (e) {} } };
const BIO_NAME = /iPhone|iPad|Macintosh/.test(navigator.userAgent) ? 'Face ID' : 'Yuz yoki barmoq izi'; // Android: telefonda o'rnatilgan biometrika (yuz yoki barmoq) — tizim o'zi tanlaydi
async function pinHash(pin, salt) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin + ':lahzam')); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function bioAvailable() { try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { return false; } }
async function bioRegister() {
  const cred = await navigator.credentials.create({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: 'Lahzam', id: location.hostname }, user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'lahzam-qulf', displayName: 'Lahzam qulfi' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000, attestation: 'none' } });
  return b64u(cred.rawId);
}
async function bioCheck(id) {
  const r = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rpId: location.hostname, allowCredentials: [{ type: 'public-key', id: unb64u(id), transports: ['internal'] }], userVerification: 'required', timeout: 60000 } });
  return !!(r && r.response && r.response.authenticatorData && (new Uint8Array(r.response.authenticatorData)[32] & 4)); // UV bayrog'i: egasi tasdiqladi
}
function lockRows() {
  const L = LK.get();
  return `<div class="li set-row" style="flex-wrap:wrap"><span style="flex:1;min-width:160px"><b>🔒 Ilova qulfi</b><span class="muted" style="display:block">${L ? 'Yoqilgan' + (L.bio ? ` · ${BIO_NAME}` : '') + ' · ' + ({ 0: 'darhol', 60: '1 daqiqadan keyin', 300: '5 daqiqadan keyin' }[L.after] || 'darhol') + ' qulflanadi' : 'Ilovani parol va ' + BIO_NAME + ' bilan ochish'}</span></span>
    ${L ? '<button type="button" class="pill" data-act="lockoff">O‘chirish</button>' : '<button type="button" class="pill acc" data-act="lockset">Parol qo‘shish</button>'}</div>
    ${L ? `<div class="li set-row" style="flex-wrap:wrap"><span style="flex:1;min-width:160px"><b>⏱ Qachon qulflansin</b><span class="muted" style="display:block">Ilovadan chiqqandan keyin</span></span><div class="seg" style="grid-template-columns:repeat(3,64px)">${[[0, 'Darhol'], [60, '1 daq'], [300, '5 daq']].map(([v, l]) => `<button type="button" class="${(L.after || 0) === v ? 'on' : ''}" data-act="lockafter" data-v="${v}">${l}</button>`).join('')}</div></div>
    <div class="li set-row"><span style="flex:1"><b>${BIO_NAME === 'Face ID' ? '🙂' : '👆'} ${BIO_NAME} bilan ochish</b></span>${`<button type="button" class="switch${L.bio ? ' on' : ''}" role="switch" aria-checked="${!!L.bio}" data-act="lockbio" aria-label="${BIO_NAME}"><i></i></button>`}</div>` : ''}`;
}
// Parol tugmalari (qulf ekrani va parol o'rnatish uchun bir xil)
const padHTML = (act, title, sub, bio) => `<div class="lk-box"><img src="/icon-192.png" alt="" width="56" height="56" class="lk-logo"><b class="lk-t">${title}</b><span class="lk-s" id="lk-s">${sub}</span>
  <div class="lk-dots" id="lk-dots" aria-live="polite"><i></i><i></i><i></i><i></i></div>
  <div class="lk-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-act="${act}" data-v="${n}" aria-label="${n}">${n}</button>`).join('')}
  ${bio ? `<button type="button" class="lk-bio" data-act="lkbio" aria-label="${BIO_NAME}">${BIO_NAME === 'Face ID' ? '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 9v1M15 9v1M12 9v4h-1M9 15.5c1.7 1.3 4.3 1.3 6 0"/></svg>' : '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 11v3M8.5 7.5A5 5 0 0 1 17 11v1.5M7 11a5 5 0 0 1 .3-1.7M7 14c0 2.5.8 4.5 2 6M15 15.5c-.2 1.7-.7 3.3-1.5 4.5M10 12v1.5c0 2.3.5 4.4 1.3 6M12 3a8 8 0 0 1 8 8M4 11a8 8 0 0 1 3-6.2"/></svg>'}</button>` : '<span></span>'}
  <button type="button" data-act="${act}" data-v="0" aria-label="0">0</button><button type="button" class="lk-del" data-act="${act}" data-v="del" aria-label="O‘chirish">⌫</button></div></div>`;
let LKS = null; // { mode: 'set1'|'set2'|'unlock', pin, first }
function lockDots(n, bad) { const d = $('#lk-dots'); if (!d) return; [...d.children].forEach((x, i) => x.classList.toggle('on', i < n)); d.classList.toggle('bad', !!bad); if (bad) { navigator.vibrate && navigator.vibrate([40, 40, 40]); setTimeout(() => { d.classList.remove('bad'); lockDots(0); }, 450); } }
function lockSetSheet() { LKS = { mode: 'set1', pin: '' }; sheet(`<div class="lk-sheet">${padHTML('lkkey', 'Parol o‘ylab toping', '4 ta raqam', false)}</div>`); }
let LOCKED = false, HIDDEN_AT = 0, BIO_BUSY = 0; // Face ID oynasi ochilganda iOS sahifani "yashirin" deb biladi — bu paytda qayta qulflamaymiz
function lockShow() {
  const L = LK.get(); if (!L || !IS_PWA || document.getElementById('lk-scr')) return;
  try { if (Date.now() - (+sessionStorage.getItem('lz_unl') || 0) < 90000 && !document.hidden && !HIDDEN_AT) return; } catch (e) {} // yangilanish (sahifa qayta yuklanishi) qayta qulflamasin
  LOCKED = true; LKS = { mode: 'unlock', pin: '' };
  const d = document.createElement('div'); d.id = 'lk-scr'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Ilova qulflangan');
  d.innerHTML = padHTML('lkkey', 'Lahzam qulflangan', 'Parolni kiriting', !!L.bio) + '<button type="button" class="lk-forgot" data-act="lkforgot">Parolni unutdim</button>';
  document.body.appendChild(d); document.documentElement.classList.add('lk-on');
  if (L.bio) setTimeout(() => lockBio(true), 350); // ochilishi bilan Face ID / barmoq izi o'zi so'raladi; brauzer ruxsat bermasa — belgini bosish kifoya
}
function lockHide() { try { sessionStorage.setItem('lz_unl', String(Date.now())); } catch (e) {} const d = document.getElementById('lk-scr'); if (d) { d.classList.add('out'); setTimeout(() => d.remove(), 260); } LOCKED = false; LKS = null; document.documentElement.classList.remove('lk-on'); }
let BIO_RUN = false;
function lockBio(auto) { const L = LK.get(); if (!L || !L.bio || BIO_RUN) return; BIO_RUN = true; BIO_BUSY = Date.now(); bioCheck(L.bio).then(ok => { if (ok) lockHide(); }).catch(e => { const s = $('#lk-s'); if (s) s.textContent = auto ? BIO_NAME + ' belgisini bosing yoki parolni kiriting' : 'Parolni kiriting'; const b = document.querySelector('.lk-bio'); if (b && auto) b.classList.add('pulse'); }).finally(() => { BIO_BUSY = Date.now(); BIO_RUN = false; }); }
async function lockKey(v) {
  if (!LKS) return; const L = LK.get();
  if (LKS.wait && Date.now() < LKS.wait) { const s = $('#lk-s'); if (s) s.textContent = `Biroz kuting: ${Math.ceil((LKS.wait - Date.now()) / 1000)} s`; return; }
  if (v === 'del') { LKS.pin = LKS.pin.slice(0, -1); lockDots(LKS.pin.length); return; }
  if (LKS.pin.length >= 4) return; LKS.pin += v; lockDots(LKS.pin.length);
  if (LKS.pin.length < 4) return;
  const pin = LKS.pin;
  if (LKS.mode === 'set1') { LKS = { mode: 'set2', pin: '', first: pin }; setTimeout(() => { lockDots(0); const t = document.querySelector('.lk-sheet .lk-t'), s = $('#lk-s'); if (t) t.textContent = 'Yana bir marta kiriting'; if (s) s.textContent = 'Tasdiqlash uchun'; }, 200); return; }
  if (LKS.mode === 'set2') {
    if (pin !== LKS.first) { lockDots(4, true); LKS = { mode: 'set1', pin: '' }; const t = document.querySelector('.lk-sheet .lk-t'), s = $('#lk-s'); if (t) t.textContent = 'Parol o‘ylab toping'; if (s) s.textContent = 'Mos kelmadi, qaytadan'; return; }
    const salt = b64u(crypto.getRandomValues(new Uint8Array(12)));
    LK.set({ salt, h: await pinHash(pin, salt), after: 0, bio: null }); LKS = null; closeSheet();
    toast('🔒 Ilova qulfi yoqildi');
    if (await bioAvailable()) { sheet(`<h2>${BIO_NAME === 'Face ID' ? '🙂' : '👆'} ${BIO_NAME} ham qo‘shilsinmi?</h2><p class="muted">Ilovani parol yozmasdan ${BIO_NAME === 'Face ID' ? 'yuzingiz' : 'barmog‘ingiz'} bilan ochasiz. Ma’lumot faqat telefoningizda qoladi.</p><button class="btn acc full" data-act="lockbio">Ha, qo‘shish</button><button class="btn ghost full" style="margin-top:8px" data-act="closesheet0">Keyinroq</button>`); }
    else { const y = scrollY; render(); scrollTo(0, y); }
    return;
  }
  if (LKS.mode === 'unlock' || LKS.mode === 'off') {
    const ok = L && (await pinHash(pin, L.salt)) === L.h;
    if (ok) { if (LKS.mode === 'off') { LK.set(null); LKS = null; closeSheet(); toast('🔓 Ilova qulfi o‘chirildi'); const y = scrollY; render(); scrollTo(0, y); } else lockHide(); return; }
    LKS.bad = (LKS.bad || 0) + 1; LKS.pin = ''; lockDots(4, true);
    if (LKS.bad >= 5) { LKS.wait = Date.now() + 30000; LKS.bad = 0; const s = $('#lk-s'); if (s) s.textContent = 'Ko‘p xato. 30 soniya kuting'; }
    else { const s = $('#lk-s'); if (s) s.textContent = 'Noto‘g‘ri parol'; }
  }
}
document.addEventListener('visibilitychange', () => {
  const L = LK.get(); if (!L || !IS_PWA) return;
  if (Date.now() - BIO_BUSY < 4000 || document.getElementById('lk-scr')) { HIDDEN_AT = 0; return; }
  if (document.hidden) HIDDEN_AT = Date.now();
  else if (HIDDEN_AT && Date.now() - HIDDEN_AT >= Math.max(2000, (L.after || 0) * 1000)) { HIDDEN_AT = 0; try { sessionStorage.removeItem('lz_unl'); } catch (e) {} lockShow(); }
});
if (LK.get() && IS_PWA) { if (document.body) lockShow(); else document.addEventListener('DOMContentLoaded', lockShow); }
let SHOP = null; // oynani ochgan tugma: yopilganda fokus o'shanga qaytadi
function sheet(html) {
  const root = $('#modal-root'), ae = document.activeElement; if (!root.innerHTML) SHOP = ae && ae !== document.body && !/INPUT|TEXTAREA/.test(ae.tagName) ? { el: ae, q: ae.dataset && ae.dataset.act ? `[data-act="${ae.dataset.act}"]${ae.dataset.id ? `[data-id="${ae.dataset.id}"]` : ''}` : null } : null;
  root.innerHTML = `<div class="scrim" data-act="close-sheet"><div class="sheet" role="dialog" aria-modal="true"><button type="button" class="sheet-x" data-act="close-sheet-btn" aria-label="Yopish"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>${html}</div></div>`;
  const f = root.querySelector('input,textarea,button:not(.sheet-x)') || root.querySelector('button'); f && f.focus({ preventScroll: true });
}
// Oyna yopilganda ham silliq pastga tushib ketadi (nusxasi, bosilmaydi)
function sheetGhost() {
  const sc = $('#modal-root .scrim'); if (!sc || !sc.querySelector('.sheet') || sc.closest('.consent') || document.hidden) return;
  document.querySelectorAll('.sheet-out').forEach(x => x.remove());
  const g = sc; g.remove(); g.classList.add('sheet-out'); g.removeAttribute('data-act'); g.inert = true; g.setAttribute('aria-hidden', 'true'); g.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); document.body.appendChild(g); setTimeout(() => g.remove(), 240);
}
const closeSheet = () => { const had = !!$('#modal-root').innerHTML; sheetGhost(); $('#modal-root').innerHTML = ''; const k = document.getElementById('lk-scr'); if (k) k.style.zIndex = ''; if (had && SHOP) { const o = SHOP; SHOP = null; const e = o.el.isConnected ? o.el : o.q && document.querySelector(o.q); if (e) e.focus({ preventScroll: true }); } };
document.addEventListener('keydown', e => { // Tab oyna ichida aylanadi
  if (e.key !== 'Tab') return; const b = document.getElementById('lb') || $('#modal-root .sheet'); if (!b) return; const L = [...b.querySelectorAll('a[href],button:not([disabled]),input,textarea,select')].filter(x => x.offsetParent !== null); if (!L.length) return; const f = L[0], l = L[L.length - 1], a = document.activeElement;
  if (!b.contains(a) || (e.shiftKey && a === f)) { e.preventDefault(); (e.shiftKey ? l : f).focus(); } else if (!e.shiftKey && a === l) { e.preventDefault(); f.focus(); }
});
document.addEventListener('keydown', e => { if (e.key !== 'Escape' || document.querySelector('.consent')) return; if ($('#cam')) { camClose(); return; } if ($('#vfs')) { vfsClose(); return; } if (document.getElementById('lb')) { if (!lbMenu(false)) lbClose(); } else if ($('#rl-cp')) rlCmtClose(); else if ($('#modal-root').innerHTML) closeSheet(); else if (document.getElementById('mctx')) ctxClose(); else if (CH.cid && (CH.reply || CH.edit) && $('#msg-in')) { CH.reply = null; CH.edit = null; render(); } else closeCompose(); });
document.addEventListener('input', e => { if (e.target.id === 'ep-t') { const n = $('#ep-n'); if (n) n.textContent = e.target.value.length + ' / ' + LIMIT.post; } if (e.target.id === 'pb') { const v = e.target.value, bp = bioProblem(v.trim()); $('#pb-n').textContent = v.length + '/' + (me().star ? 200 : 100); $('#pb-h').textContent = bp ? '❌ ' + bp : ''; } if (e.target.id === 'lp' || e.target.id === 'lu') { $('#lp') && $('#lp').classList.remove('inp-bad'); } });
// Xabarni chapga sursangiz javob berish (Telegram'dagidek) — barmoq, sichqoncha va qalam bilan ham ishlaydi
(() => {
  let el = null, sx = 0, sy = 0, dx = 0, lock = null, pid = null;
  document.addEventListener('pointerdown', e => {
    if (e.button > 0) return; const m = e.target.closest('#msgs .m[data-msg]');
    if (!m || !CH.cid || String(m.dataset.msg).startsWith('tmp') || m.classList.contains('schedm') || e.target.closest('.xo-board, .mimg, button, a, input, textarea, .popt, .game-card')) return;
    el = m; sx = e.clientX; sy = e.clientY; dx = 0; lock = null; pid = e.pointerId;
  }, { passive: true });
  document.addEventListener('pointermove', e => {
    if (!el || e.pointerId !== pid) return; const x = e.clientX - sx, y = e.clientY - sy;
    if (lock == null && Math.abs(x) + Math.abs(y) > 10) { lock = Math.abs(x) > Math.abs(y) * 1.2 && x < 0 ? 'x' : 'y'; if (lock === 'x') { el.classList.add('sw-on'); try { getSelection().removeAllRanges(); } catch (err) {} } }
    if (lock !== 'x') return;
    dx = Math.max(-90, Math.min(0, x)); el.style.transform = `translateX(${dx}px)`; el.style.setProperty('--sw', Math.min(1, -dx / 60).toFixed(2));
    const was = el.classList.contains('sw-ok'), ok = dx < -60; el.classList.toggle('sw-ok', ok); if (ok && !was) navigator.vibrate && navigator.vibrate(8);
  }, { passive: true });
  const end = e => {
    if (!el || (e && e.pointerId !== pid)) return; const m = el, ok = lock === 'x' && dx < -60; el = null; pid = null;
    if (lock === 'x') { SW_AT = Date.now(); m.style.transition = 'transform .22s cubic-bezier(.2,.9,.3,1.2)'; m.style.transform = ''; setTimeout(() => { m.style.transition = ''; m.classList.remove('sw-ok', 'sw-on'); m.style.removeProperty('--sw'); }, 240); }
    if (ok) { CH.reply = m.dataset.msg; CH.edit = null; render(); setTimeout(() => { const t = $('#msg-in'); t && t.focus({ preventScroll: true }); }, 30); }
  };
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
})();
let SW_AT = 0;
// ↩️ Telegram Desktop'dagidek javob: sichqoncha bilan xabar ustiga kelsangiz ↩ tugma chiqadi, 2 marta bosish = javob,
// trackpad'da ikki barmoq bilan chapga surish = javob, Ctrl/⌘+↑/↓ — xabarlar bo'ylab javob tanlash, Esc — bekor qilish,
// bo'sh maydonda ↑ — oxirgi xabaringizni tahrirlash. Hammasi telefonning o'zida, serverga qo'shimcha so'rov yo'q.
const IS_FINE = () => { try { return matchMedia('(hover:hover) and (pointer:fine)').matches; } catch (e) { return false; } };
function replyTo(id) {
  if (!id || String(id).startsWith('tmp')) return; CH.reply = id; CH.edit = null; render();
  setTimeout(() => { const t = $('#msg-in'); t && t.focus({ preventScroll: true }); const m = document.getElementById('m-' + id); if (m) { m.classList.add('flash'); setTimeout(() => m.classList.remove('flash'), 900); } }, 30);
}
(() => {
  // 🖐 Bitta surish = bitta javob: javob tanlangach trackpad inersiyasi (davomli wheel hodisalari) to'liq to'xtaguncha yangi surish qabul qilinmaydi
  let el = null, acc = 0, tm = 0, done = false, cool = false, coolT = 0;
  const calm = () => { clearTimeout(coolT); coolT = setTimeout(() => { cool = false; }, 450); };
  const reset = () => { if (!el) return; const m = el; el = null; m.style.transition = 'transform .22s cubic-bezier(.2,.9,.3,1.2)'; m.style.transform = ''; setTimeout(() => { m.style.transition = ''; m.classList.remove('sw-ok', 'sw-on'); m.style.removeProperty('--sw'); }, 240); };
  document.addEventListener('wheel', e => {
    if (!CH.cid) return;
    if (cool) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.preventDefault(); calm(); return; }
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.2) return;
    const m = e.target.closest && e.target.closest('#msgs .m[data-msg]'); if (!m || String(m.dataset.msg).startsWith('tmp') || m.classList.contains('schedm')) return;
    e.preventDefault(); clearTimeout(tm);
    if (el !== m) { reset(); el = m; acc = 0; done = false; m.classList.add('sw-on'); }
    acc = Math.max(0, Math.min(90, acc + e.deltaX)); const dx = -acc;
    el.style.transform = `translateX(${dx}px)`; el.style.setProperty('--sw', Math.min(1, acc / 60).toFixed(2)); el.classList.toggle('sw-ok', acc > 60);
    if (acc > 60 && !done) { done = true; cool = true; calm(); const id = m.dataset.msg; clearTimeout(tm); setTimeout(() => { reset(); replyTo(id); }, 120); return; }
    tm = setTimeout(reset, 140);
  }, { passive: false });
})();
document.addEventListener('keydown', e => {
  if (!CH.cid || e.isComposing) return; const inp = $('#msg-in'); if (!inp) return;
  const c = DB.chats.find(x => x.id === CH.cid); if (!c) return;
  const list = c.msgs.filter(m => !m.sys && !m.tmp && !m.sched), u = me();
  if ((e.ctrlKey || e.metaKey) && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    if (!list.length) return; e.preventDefault();
    let i = CH.reply ? list.findIndex(m => m.id === CH.reply) : list.length;
    i += e.key === 'ArrowUp' ? -1 : 1;
    if (i >= list.length) { CH.reply = null; render(); setTimeout(() => { const t = $('#msg-in'); t && t.focus(); }, 30); return; }
    i = Math.max(0, i); replyTo(list[i].id);
    setTimeout(() => { const t = document.getElementById('m-' + list[i].id); t && t.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60);
    return;
  }
  if (e.key === 'ArrowUp' && !e.shiftKey && !e.altKey && e.target === inp && !inp.value && !CH.edit && IS_FINE()) {
    const last = [...list].reverse().find(m => u && m.uid === u.id && m.text && !m.game && !m.poll && !m.xo); if (!last) return;
    e.preventDefault(); CH.edit = last.id; CH.reply = null; render(); setTimeout(() => { const t = $('#msg-in'); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }, 30);
  }
});
// 🖱 Kompyuterda chap menyuni ham ushlab surish mumkin: shisha pufak sichqoncha ortidan suzadi, qo'yib yuborilganda eng yaqin bo'limga o'tadi
(() => {
  let D = null, SUP = false;
  const items = box => [...box.querySelectorAll('nav a.snav')]; // faqat sahifa havolalari (Tungi rejim tugmasi emas)
  document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('.side nav')) e.preventDefault(); }, true);
  document.addEventListener('pointerdown', e => {
    const it = e.target.closest && e.target.closest('.side nav a.snav'); if (!it || (e.pointerType === 'mouse' && e.button !== 0)) return;
    D = { box: it.closest('.side'), y0: e.clientY, id: e.pointerId, drag: false, near: null };
  }, true);
  document.addEventListener('pointermove', e => {
    if (!D || e.pointerId !== D.id) return;
    const dy = e.clientY - D.y0;
    if (!D.drag) { if (Math.abs(dy) < 8) return; D.drag = true; D.box.classList.add('dragging'); try { D.box.setPointerCapture(e.pointerId); } catch (er) {}
      sideInd(D.box); if (!SL.init) { const f = D.box.querySelector('nav .snav'); sideTo({ x: f.offsetLeft, y: f.offsetTop, w: f.offsetWidth, h: f.offsetHeight }, true); } }
    const its = items(D.box); if (!its.length) return;
    const r = D.box.getBoundingClientRect(), y = e.clientY - r.top + D.box.scrollTop;
    let best = its[0], bd = 1e9; its.forEach(it => { const c = it.offsetTop + it.offsetHeight / 2, d = Math.abs(c - y); if (d < bd) { bd = d; best = it; } });
    if (best !== D.near) { D.near && D.near.classList.remove('hov'); best.classList.add('hov'); D.near = best; }
    const h = best.offsetHeight, w = best.offsetWidth, f = its[0], l = its[its.length - 1];
    const top = Math.max(f.offsetTop - 6, Math.min(l.offsetTop + l.offsetHeight - h + 6, y - h / 2));
    sideTo({ x: best.offsetLeft, y: top, w, h });
  }, true);
  const end = e => {
    if (!D || e.pointerId !== D.id) return; const d = D; D = null; if (!d.drag) return;
    d.box.classList.remove('dragging'); d.near && d.near.classList.remove('hov'); SUP = true;
    setTimeout(() => { SUP = false; const t = d.near; if (!t) return; if (t.classList.contains('on')) { sideNav(); return; } t.click(); if (t.tagName !== 'A') sideNav(); }, 0);
  };
  document.addEventListener('pointerup', end, true); document.addEventListener('pointercancel', end, true);
  document.addEventListener('click', e => { if (SUP && e.target.closest && e.target.closest('.side nav')) { e.preventDefault(); e.stopPropagation(); SUP = false; } }, true);
})();
// Xabarni ikki marta bossangiz ❤️ reaksiya qo'yiladi (Telegram'dagidek)
document.addEventListener('dblclick', e => {
  const mEl = e.target.closest('.m[data-msg]'); if (!mEl || e.target.closest('button,a,input') || !CH.cid || String(mEl.dataset.msg).startsWith('tmp')) return;
  if (IS_FINE()) { if (mEl.classList.contains('schedm')) return; try { getSelection().removeAllRanges(); } catch (er) {} replyTo(mEl.dataset.msg); return; } // kompyuterda: 2 marta bosish = javob (Telegram Desktop'dagidek)
  const b = document.createElement('button'); b.hidden = true; Object.assign(b.dataset, { act: 'react', c: CH.cid, m: mEl.dataset.msg, e: '❤️' });
  mEl.appendChild(b); b.click(); b.remove(); getSelection && getSelection().removeAllRanges();
});

/* ---------------- actions ---------------- */
document.addEventListener('click', async e => {
  if (Date.now() - SW_AT < 350 && e.target.closest('#msgs')) return;
  // bosib turishdan keyin barmoq qo'yib yuborilganda keladigan "click" yangi ochilgan menyuni yopib qo'ymasin
  if (Date.now() - LP_FIRED < 600 && e.target.closest('.scrim, #mctx-dim') && !e.target.closest('.sheet, #mctx')) return;
  if (document.getElementById('mctx')) { if (Date.now() - LP_FIRED < 600 && !e.target.closest('#mctx')) return; if (e.target.closest('#mctx, #mctx-dim')) { const it = e.target.closest('#mctx [data-act]'); setTimeout(() => { if (it && (it.dataset.act === 'rxmore' || (it.dataset.sure && it.isConnected))) return; ctxClose(); }); } }
  const a = e.target.closest('a[data-link]');
  if (a && (a.classList.contains('dk-me') || a.dataset.chat) && Date.now() - DK_LP < 800) { e.preventDefault(); return; }
  if (a && !e.metaKey && !e.ctrlKey) { e.preventDefault(); closeSheet(); const hr = a.getAttribute('href'); const tb = !!a.closest('.dock, .side nav'); if (tb && hr === location.pathname) { go(hr, false, true); return; } vtRun(() => go(hr, false, tb), false, hr.split(/[?#]/)[0]); return; }
  const el = e.target.closest('[data-act]'); if (!el) { document.querySelectorAll('.rx-bar').forEach(b => b.remove()); return; }
  const act = el.dataset.act, id = el.dataset.id, u = me();
  if (act === 'close-sheet') { if (e.target === el && Date.now() - DRAG_AT > 250) closeSheet(); return; }
  e.preventDefault();
  const P = () => DB.posts.find(p => p.id === id);
  switch (act) {
    case 'back': if (history.length > 1) history.back(); else go('/'); break;
    case 'auth-un': AUTH.step = 'username'; if ($('#nm')) AUTH.name = $('#nm').value.trim() || AUTH.name; render(); break;
    case 'aulogin': auLogin(); break;
    case 'aulast': { const l = auLast(); if (!l) break; if (l.g && $('#glink') && $('#glink').href) { location.href = $('#glink').href; break; } auLogin(l.u); break; }
    case 'aulastx': try { localStorage.removeItem('lz_last'); } catch (er) {} render(); break;
    case 'aueye': { const p = $('#lp'), on = p.type === 'password'; p.type = on ? 'text' : 'password'; el.innerHTML = EYE(on); el.setAttribute('aria-label', on ? 'Parolni yashirish' : 'Parolni ko‘rsatish'); break; }
    case 'auforgot': $('#au-fgt').hidden = !$('#au-fgt').hidden; break;
    case 'ausug': { const i = $('#un'); i.value = el.dataset.v; i.dispatchEvent(new Event('input')); break; }
    case 'auopen': { const f = AUF.w ? '?ref=' + AUF.w.u : '', url = location.origin + '/kirish' + f; if (ANDROID) { location.href = 'intent://' + location.host + '/kirish' + f + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(url) + ';end'; break; } try { await navigator.clipboard.writeText(url); toast('Nusxalandi. Safari’ni ochib, havolani qo‘ying'); } catch (er) { toast(url); } break; }
    case 'welf': { const t = +id; if (!isFollowing(u.id, t)) { DB.follows.push([u.id, t]); save(); server({ t: 'follow', user: t }); } el.textContent = '✓'; el.classList.add('ok'); el.disabled = true; break; }
    case 'welx': { const d = document.getElementById('wel'); try { sessionStorage.removeItem('lz_wel'); } catch (er) {} if (d) { d.classList.add('out'); setTimeout(() => d.remove(), 260); } let p = afterLogin(); if (p !== '/') go(p); else render(); break; }
    case 'auth-start': AUTH.step = 'start'; render(); break;
    case 'compose': openCompose(); break;
    case 'cmpclose': closeCompose(); break;
    case 'intro': openCompose(t => { t.value = `Salom! Men ${u.name}. `; t.dispatchEvent(new Event('input', { bubbles: true })); }); break;
    case 'like': { if (!u) return go('/kirish'); const p = P(); if (!p) break; const on = !p.likes.includes(u.id); if (on) snowBurst(el); likeSet(p, on); break; }
    case 'fnew': FEED.hold.clear(); render(); { const f = document.querySelector('article[data-post]'); if (f) scrollTo({ top: Math.max(0, scrollY + f.getBoundingClientRect().top - 90), behavior: RMQ.matches ? 'auto' : 'smooth' }); } break;
    case 'lbclose': if (Date.now() - DRAG_AT > 250 && !lbMenu(false)) lbClose(); break;
    case 'lbmenu': lbMenu($('#lb .lb-m').hidden); break;
    case 'shareimg': { lbMenu(false); try { const b = await imgBlob(el.dataset.src), f = new File([b], imgName(b), { type: b.type }); if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f] }); else { await navigator.clipboard.writeText(new URL(el.dataset.src, location.origin).href.split('#')[0]); toast('Bu brauzer rasm ulasholmaydi, havola nusxalandi'); } } catch (er) { if (er && er.name !== 'AbortError') toast('Ulashib bo‘lmadi', true); } break; }
    case 'tobot': CH.un = 0; MSG_BOT = true; scrollTo({ top: document.body.scrollHeight, behavior: RMQ.matches || document.body.scrollHeight - scrollY > 6000 ? 'auto' : 'smooth' }); break;
    case 'sharepost': { const url = location.origin + '/p/' + id; try { await navigator.clipboard.writeText(url); toast('Havola nusxalandi'); } catch (err) { sheet(`<h2>Havola</h2><input class="inp" readonly value="${esc(url)}"><button class="btn ghost full" style="margin-top:10px" data-act="close-sheet-btn">Yopish</button>`); } break; }
    case 'copy': try { await navigator.clipboard.writeText(el.dataset.text); toast('Nusxalandi'); } catch (err) { toast(el.dataset.text); } break;
    case 'sendpost': {
      if (!u) return go('/kirish');
      const sv = DB.chats.find(c => isSaved(c) && c.members.includes(u.id));
      const list = DB.chats.filter(c => c.members.includes(u.id) && !isSaved(c)).sort((a, b) => (b.msgs.at(-1)?.t || 0) - (a.msgs.at(-1)?.t || 0));
      const svBtn = `<button class="li" style="width:100%;text-align:left" data-act="sendto" data-id="${id}" data-c="${sv ? sv.id : 'saved'}">${savedAv(40)}<b>Saqlangan xabarlar</b></button>`;
      sheet(`<h2>Chatga yuborish</h2><div class="card" style="padding:4px 16px">${svBtn}${list.map(c => `<button class="li" style="width:100%;text-align:left" data-act="sendto" data-id="${id}" data-c="${c.id}">${chatAv(c, u, 40)}<b>${esc(chatName(c, u))}</b></button>`).join('') || '<p class="muted">Hali chat yo‘q.</p>'}</div>`);
      break;
    }
    case 'sendto': {
      const p = P(); if (!p || !guard('msg', 'post')) return; let cid = el.dataset.c;
      if (cid === 'saved') { const r = await api('act', { method: 'POST', body: { t: 'saved' } }); if (!r.chat) { toast(r.message || 'Bo‘lmadi', true); break; } cid = r.chat; }
      closeSheet(); const r2 = await server({ t: 'msg', chat: cid, body: `[post:${String(p.id).replace('p', '')}]\n${p.text.slice(0, 120)}` }, cid === el.dataset.c ? 'Yuborildi ↪️' : 'Saqlandi 🔖'); break;
    }
    case 'editpost': {
      const p = P(); if (!p || p.uid !== u.id) break;
      sheet(`<h2>Postni tahrirlash ✏️</h2><form class="stack" data-form="editpost" data-id="${id}"><label><span class="sr">Post matni</span><textarea class="inp" id="ep-t" maxlength="${LIMIT.post}" style="height:160px;padding:12px 16px">${esc(p.text)}</textarea></label><span class="hint" id="ep-n" style="text-align:right">${p.text.length} / ${LIMIT.post}</span>
        <button class="btn acc full">Saqlash</button><button type="button" class="btn ghost full" data-act="close-sheet-btn">Bekor qilish</button></form>`); break;
    }
    case 'postmenu': {
      const p = P(); if (!p) break; const own = u && (p.uid === u.id || p.co === u.id || isAdmin());
      sheet(`<h2>Post</h2><div class="stack">${u && !p.lahza && !p.sched ? `<button class="btn ghost full" data-act="quotepost" data-id="${id}">🔁 Iqtibos bilan ulashish</button>` : ''}${u && p.uid === u.id ? `<button class="btn ghost full" data-act="editpost" data-id="${id}">✏️ Tahrirlash</button>` : ''}${u && p.uid === u.id && !p.lahza && !p.sched && !String(id).startsWith('tmp') ? (u.star ? `<button class="btn ghost full" data-act="boost" data-id="${id}">🚀 Boost: 1 soat tepada${p.boost > now() ? ' (faol)' : ''}</button>` : '<a href="/plus" data-link class="btn ghost full">🚀 Boost <span class="tag" style="margin-left:6px">✦ Lahzam+</span></a>') : ''}${u && p.uid === u.id && u.star ? `<button class="btn ghost full" data-act="pinpost" data-id="${id}">${u.pin === id ? '📌 Profildan olib tashlash' : '📌 Profilga qadash'}</button>` : ''}${own ? `<button class="btn ghost full" style="color:var(--danger)" data-act="delpost" data-id="${id}">O‘chirish</button>` : p.reported ? '<p class="muted" style="margin:0">Shikoyatingiz qabul qilingan ✅</p>' : `<button class="btn ghost full" data-act="report" data-id="${id}">Shikoyat qilish</button>`}<button class="btn ghost full" data-act="sharepost" data-id="${id}">Havolani nusxalash</button></div>`);
      break;
    }
    case 'delpost': { const p = P(); if (!p || !(p.uid === u.id || p.co === u.id || isAdmin())) break; DB.posts = DB.posts.filter(x => x.id !== id); closeSheet(); server({ t: 'delpost', post: id }, 'O‘chirildi'); if (route()[0] === 'post') go('/'); else render(); break; }
    case 'delreply': { const p = P(); if (!p) break; p.replies = p.replies.filter(r => r.id !== el.dataset.r || !(r.uid === u.id || isAdmin())); render(); server({ t: 'delreply', reply: el.dataset.r }, 'Javob o‘chirildi'); break; }
    case 'chatclear': { const c = DB.chats.find(x => x.id === id); if (!c || !confirm('Bu chat tarixi faqat sizdan tozalansinmi? Boshqalarda qoladi.')) break; c.msgs = []; render(); const r = await server({ t: 'chatclear', chat: id }, 'Tarix tozalandi 🧹'); if (r.ok) sync(true); break; }
    case 'chatdel': { const c = DB.chats.find(x => x.id === id); if (!c || !confirm('Chat ikkala tomondan butunlay o‘chirilsinmi? Buni qaytarib bo‘lmaydi.')) break; DB.chats = DB.chats.filter(x => x.id !== id); if (route()[0] === 'chat') go('/shaxsiy'); else render(); const r = await server({ t: 'chatdel', chat: id }, 'Chat o‘chirildi 🗑'); if (r.ok) sync(true); break; }
    case 'gdel': { const c = DB.chats.find(x => x.id === id); if (!c || !(isAdmin() || c.admin === u.id) || !confirm(`“${c.name}” guruhi butunlay o‘chirilsinmi? Buni qaytarib bo‘lmaydi.`)) break; DB.chats = DB.chats.filter(x => x.id !== id); render(); server({ t: 'delgroup', chat: id }, 'Guruh o‘chirildi'); break; }
    case 'delgroup': {
      const c = DB.chats.find(x => x.id === id); if (!c || !(isAdmin() || c.admin === u.id)) break;
      if (!confirmInline(el, 'Rostdan o‘chirilsinmi? Yana bosing')) break;
      DB.chats = DB.chats.filter(x => x.id !== id); closeSheet(); server({ t: 'delgroup', chat: id }, 'Guruh o‘chirildi');
      if (route()[0] === 'admin') render(); else go('/guruhlar'); break;
    }
    case 'ph-clear': { PHOTO = null; const pv = $('#ph-prev'); const tg = user(+el.dataset.u); if (pv && tg) pv.innerHTML = avatar({ ...tg, photo: null }, 64); el.remove(); break; }
    case 'report': {
      if (!u) return go('/kirish'); const p = P(); if (!p) break;
      sheet(`<h2>🚩 Shikoyat sababi</h2><div class="stack" style="gap:8px">${[['spam', '📢 Spam yoki reklama'], ['haqorat', '🤬 Haqorat yoki bezorilik'], ['18', '🔞 Behayo kontent'], ['yolgon', '❌ Yolg‘on ma’lumot'], ['boshqa', '❔ Boshqa']].map(([k, l]) => `<button class="btn ghost full" style="justify-content:flex-start" data-act="reportgo" data-id="${id}" data-r="${k}">${l}</button>`).join('')}</div>`); break;
    }
    case 'reportgo': { const p = P(); if (!p) break; p.reported = true; closeSheet(); server({ t: 'report', post: id, reason: el.dataset.r }, 'Rahmat! Shikoyatingiz moderatorga yuborildi 🚩'); break; }
    case 'follow': {
      if (!u) return go('/kirish'); const t = +id; if (t === u.id) return;
      const i = DB.follows.findIndex(f => f[0] === u.id && f[1] === t);
      if (i >= 0) DB.follows.splice(i, 1); else DB.follows.push([u.id, t]);
      server({ t: 'follow', user: t });
      if (el.closest('.sheet')) { el.className = 'btn ' + (isFollowing(u.id, t) ? 'ghost' : 'ink'); el.textContent = isFollowing(u.id, t) ? 'Kuzatilmoqda' : 'Kuzatish'; save(); break; }
      if (route()[0] === 'search') { // 🔍 qidiruvda: tugma joyida o'zgaradi — sahifa tepaga sakramaydi, fokus qidiruv qatoriga qaytmaydi
        save(); const on = isFollowing(u.id, t); el.className = 'btn ' + (on ? 'ghost' : 'ink'); el.textContent = on ? 'Kuzatilmoqda' : 'Kuzatish';
        const cnt = el.closest('.li')?.querySelector('.muted'); if (cnt) cnt.textContent = cnt.textContent.replace(/\d+ kuzatuvchi/, followers(t).length + ' kuzatuvchi');
        if (el.animate) el.animate([{ scale: .9 }, { scale: 1 }], { duration: 260, easing: 'cubic-bezier(.3,1.6,.5,1)' });
        QUIET_UNTIL = Date.now() + 5000; break;
      }
      // 👆 v1.86.2: ro'yxatlarda (Yangilar, tavsiyalar, reyting) faqat tugmaning o'zi o'zgaradi — sahifa qayta chizilmaydi
      if (route()[0] !== 'profile' && (el.classList.contains('btn') || el.classList.contains('pill'))) {
        save(); const on = isFollowing(u.id, t);
        if (el.classList.contains('pill')) el.classList.toggle('on', on);
        else { const base = el.dataset.fc || (el.classList.contains('acc') ? 'acc' : 'ink'); el.dataset.fc = base; el.classList.remove('ghost', 'ink', 'acc'); el.classList.add(on ? 'ghost' : base); }
        el.textContent = on ? 'Kuzatilmoqda' : 'Kuzatish';
        const cnt = el.closest('.li')?.querySelector('.muted'); if (cnt) cnt.textContent = cnt.textContent.replace(/\d+ kuzatuvchi/, followers(t).length + ' kuzatuvchi');
        if (el.animate) el.animate([{ scale: .9 }, { scale: 1 }], { duration: 260, easing: 'cubic-bezier(.3,1.6,.5,1)' });
        QUIET_UNTIL = Date.now() + 5000; break;
      }
      softRender(); break;
    }
    case 'dm': {
      const t = +id, ex = DB.chats.find(x => x.type === 'dm' && x.members.includes(u.id) && x.members.includes(t));
      if (ex) { go('/c/' + ex.id); break; }
      el.disabled = true; const lbl = el.innerHTML; el.innerHTML = 'Ochilmoqda…'; const r = await server({ t: 'dm', user: t });
      if (r.chat) { await syncNow(() => hasChat(r.chat)); go('/c/' + r.chat); } else if (el.isConnected) { el.disabled = false; el.innerHTML = lbl; }
      break;
    }
    case 'allposts': SHOW_ALL = true; render(); break;
    case 'antab': { AN.tab = el.dataset.t; AN.q = ''; render(); break; }
    case 'anre': AN.inn = null; anPaint(); anLoad(true); break;
    case 'anask': { const w = user(+id); sheet(`<div class="an-sh">${avatar(w, 64)}<b>${esc(w.name)}</b><span class="muted">@${esc(w.u)} kim so‘raganini bilmaydi</span>${anForm(w, true)}</div>`); setTimeout(() => { const t = $('.an-sh textarea'); t && t.focus(); }, 250); break; }
    case 'anshare': { const url = location.origin + '/@' + u.u; try { if (navigator.share) await navigator.share({ title: u.name + ' · Lahzam', text: 'Menga anonim savol bering. Kim yozganingizni bilmayman 🎭', url }); else { await navigator.clipboard.writeText(url); toast('Havola nusxalandi'); } } catch (err) {} break; }
    case 'anset': { const r = await api('auth/me', { method: 'PATCH', body: { anonOff: !(SESSION && SESSION.anonOff) } }); if (r.user) { SESSION = r.user; DB.sess = SESSION; u.ax = r.user.anonOff || undefined; toast(r.user.anonOff ? 'Anonim xabarlar o‘chirildi' : 'Anonim xabarlar yoqildi'); } else toast('Saqlab bo‘lmadi', true); render(); break; }
    case 'anmenu': sheet(`<h2>Anonim xabar</h2><div class="card" style="padding:4px 16px"><button class="li" style="width:100%;text-align:left" data-act="andel" data-id="${id}"><b>O‘chirish</b></button><button class="li" style="width:100%;text-align:left" data-act="anmute" data-id="${id}"><span><b>Bu odamdan boshqa kelmasin</b><span class="muted" style="display:block;font-size:13px">Kimligi sizga aytilmaydi, unga ham bilinmaydi</span></span></button><button class="li" style="width:100%;text-align:left;color:var(--danger)" data-act="anrep" data-id="${id}"><span><b>Shikoyat qilish</b><span class="muted" style="display:block;font-size:13px">Moderator kim yozganini ko‘radi</span></span></button></div>`); break;
    case 'andel': case 'anmute': case 'anrep': { const out = !!el.dataset.out, r = await api('act', { method: 'POST', body: { t: act, id: +id, out } }); if (!r.ok) { toast(r.message || 'Bo‘lmadi', true); break; }
      if (AN.inn && !out) AN.inn = AN.inn.filter(m => m.id !== +id); if (AN.out && out) AN.out = AN.out.filter(m => m.id !== +id); if (AN.qa[u.id]) AN.qa[u.id].rows = AN.qa[u.id].rows.filter(m => m.id !== +id);
      if (!out) closeSheet(); toast(act === 'anrep' ? 'Shikoyat yuborildi. Bu odam sizga boshqa yoza olmaydi' : act === 'anmute' ? 'Bu odamdan boshqa anonim xabar kelmaydi' : 'O‘chirildi'); render(); break; }
    case 'pladd': { const l = $('#pl-l'); if (l.children.length >= 5) { toast('Ko‘pi bilan 5 ta havola'); break; } l.insertAdjacentHTML('beforeend', plRow({ t: '', u: '' })); l.lastElementChild.querySelector('input').focus(); break; }
    case 'plx': { const w = el.closest('.pl-r'); if ($('#pl-l').children.length > 1) w.remove(); else w.querySelectorAll('input').forEach(i => { i.value = ''; }); break; }
    case 'editprofile': {
      const tg = u; if (!tg) break;
      PHOTO = undefined;
      sheet(`<h2>Profilni tahrirlash</h2><form class="stack" data-form="profile" data-u="${tg.id}">
      <div class="field"><span style="font-size:14px;font-weight:700">Profil rasmi</span><div class="row" style="flex-wrap:wrap"><span id="ph-prev">${avatar(tg, 64)}</span>
        <label class="btn ghost" style="height:42px;cursor:pointer;position:relative">📷 Rasm tanlash<input type="file" accept="image/*" id="ph-file" class="sr"></label>
        ${tg.photo ? `<button type="button" class="btn ghost" style="height:42px;color:var(--danger)" data-act="ph-clear" data-u="${tg.id}">Olib tashlash</button>` : ''}</div></div>
      <div class="field"><label for="pn">Ism</label><input class="inp" id="pn" maxlength="40" required value="${esc(tg.name)}"></div>
      <div class="field"><label for="pb">Bio</label><textarea class="inp" id="pb" maxlength="${tg.star ? 200 : 100}" style="height:96px;padding:12px 16px" placeholder="O‘zingiz haqingizda qisqacha">${esc(tg.bio || '')}</textarea><div class="row" style="justify-content:space-between"><span class="hint bad" id="pb-h"></span><span class="hint" id="pb-n">${(tg.bio || '').length}/${tg.star ? 200 : 100}</span></div><span class="muted" style="font-size:12px">Ko‘pi bilan ${tg.star ? 200 : 100} belgi va 3 qator · havola va telefon raqam mumkin emas</span></div>
      <div class="field"><span style="font-size:14px;font-weight:700">🔗 Havola <span class="muted" style="font-weight:400">· profilda faqat nomi ko‘rinadi</span></span><div id="pl-l">${(tg.links && tg.links.length ? tg.links : [{ t: '', u: '' }]).map(plRow).join('')}</div>${tg.star ? '<button type="button" class="link-btn" data-act="pladd" style="align-self:flex-start">+ Yana havola</button>' : '<span class="muted" style="font-size:12px">✦ Lahzam+ bilan 5 tagacha havola</span>'}</div>
      <div class="field"><span style="font-size:14px;font-weight:700">🎂 Tug‘ilgan kun <span class="muted" style="font-weight:400">· ixtiyoriy, yil ko‘rinmaydi</span></span><div class="row" style="gap:8px"><select class="inp" id="bd-d" aria-label="Kun" style="flex:1"><option value="">Kun</option>${Array.from({ length: 31 }, (_, i) => `<option value="${String(i + 1).padStart(2, '0')}"${(tg.bd || '').slice(3) === String(i + 1).padStart(2, '0') ? ' selected' : ''}>${i + 1}</option>`).join('')}</select><select class="inp" id="bd-m" aria-label="Oy" style="flex:2"><option value="">Oy</option>${OYLAR.map((o, i) => `<option value="${String(i + 1).padStart(2, '0')}"${(tg.bd || '').slice(0, 2) === String(i + 1).padStart(2, '0') ? ' selected' : ''}>${o}</option>`).join('')}</select></div></div>
      <div class="field"><span style="font-size:14px;font-weight:700">Rang</span><div class="row" style="flex-wrap:wrap">${COLORS.map(c => `<label style="cursor:pointer"><input type="radio" name="pc" value="${c}" class="sr" ${c === tg.color ? 'checked' : ''}><span class="av swatch" style="width:40px;height:40px;background:${c}"></span></label>`).join('')}</div></div>
      <button class="btn acc full">Saqlash</button></form>`); break;
    }
    case 'qr': {
      const url = `${location.origin}/@${u.u}`;
      sheet(`<h2>Mening QR kodim</h2><p class="muted" style="margin-top:-6px">Buni faqat siz ko‘rasiz. Do‘stingiz skanerlasa, profilingiz ochiladi.</p><div class="card" style="display:flex;justify-content:center" id="qr-box"><span class="ld-sf" aria-hidden="true"></span>Yuklanmoqda…</div><p style="text-align:center;font-weight:700">${esc(location.host)}/@${esc(u.u)}</p><button class="btn ghost full" data-act="copy" data-text="${esc(url)}">Havolani nusxalash</button>`);
      loadQR(url); break;
    }
    case 'tour': { try { localStorage.removeItem(tourKey()); } catch (e) {} go('/'); setTimeout(() => tourOpen(0), 500); break; }
    case 'themes': themeSheet(); break;
    case 'lockset': lockSetSheet(); break;
    case 'lkkey': lockKey(el.dataset.v); break;
    case 'lkbio': lockBio(); break;
    case 'lkforgot': sheet(`<h2>Parolni unutdingizmi?</h2><p class="muted">Akkauntdan chiqib, qayta kirasiz (username va parolingiz yoki Google bilan). Ilova qulfi o‘chiriladi.</p><button class="btn acc full" data-act="lkreset">Chiqish va qulfni o‘chirish</button>`); { const s = document.getElementById('lk-scr'); if (s) s.style.zIndex = 50; } break; // oyna qulf ekranidan YUQORIDA chiqsin (avval ostida qolib ketardi)
    case 'lkreset': { LK.set(null); closeSheet(); lockHide(); const b = document.createElement('button'); b.dataset.act = 'logout'; b.hidden = true; document.body.appendChild(b); b.click(); break; }
    case 'lockoff': { LKS = { mode: 'off', pin: '' }; sheet(`<div class="lk-sheet">${padHTML('lkkey', 'Qulfni o‘chirish', 'Hozirgi parolni kiriting', false)}</div>`); break; }
    case 'lockafter': { const L = LK.get(); if (L) { L.after = +el.dataset.v; LK.set(L); const y = scrollY; render(); scrollTo(0, y); } break; }
    case 'closesheet0': closeSheet(); { const y = scrollY; render(); scrollTo(0, y); } break;
    case 'lockbio': { const L = LK.get(); if (!L) break;
      if (L.bio) { L.bio = null; LK.set(L); closeSheet(); toast(BIO_NAME + ' o‘chirildi'); const y = scrollY; render(); scrollTo(0, y); break; }
      { if (!window.PublicKeyCredential) { toast(`Bu telefonda ${BIO_NAME} ishlamaydi`, true); break; }
        BIO_BUSY = Date.now(); const pr = bioRegister(); // Safari: create() bosish ichida darhol chaqirilishi shart (oldidan await bo'lmasin)
        pr.then(id => { const L2 = LK.get(); if (L2) { L2.bio = id; LK.set(L2); } closeSheet(); toast(`✅ ${BIO_NAME} qo‘shildi`); const y = scrollY; render(); scrollTo(0, y); })
          .catch(e => toast(`${BIO_NAME} qo‘shilmadi${e && e.name === 'NotAllowedError' ? ' (bekor qilindi)' : e && e.name ? ': ' + e.name : ''}`, true)).finally(() => { BIO_BUSY = Date.now(); }); }
      break; }
    case 'giftorder': giftOrderSheet(); break;
    case 'giftplace': { go('/@' + u.u); setTimeout(() => { toast('📍 Muqovadagi sovg‘ani bosib turing va istalgan joyga suring'); const b = document.querySelector('.g-cover.mine .g-cv'); b && b.classList.add('hint'); setTimeout(() => b && b.classList.remove('hint'), 2400); }, 500); break; }
    case 'closesheet': closeSheet(); loadGifts(me().id, true); break;
    case 'settheme': { if (DB.theme !== el.dataset.v) { DB.theme = el.dataset.v; save(); const y = scrollY; render(); scrollTo(0, y); } themeSheet(); break; }
    case 'snowok': { const h = document.getElementById('snow-hint'); h && h.remove(); break; }
    case 'snowshow': { const h = document.getElementById('snow-hint'); h && h.remove(); themeSheet(); setTimeout(() => { const t = document.querySelector('.th-snow'); if (t) { t.scrollIntoView({ block: 'nearest' }); t.classList.add('pulse'); setTimeout(() => t.classList.remove('pulse'), 2400); } }, 120); break; }
    case 'snow': { try { localStorage.setItem('lz_snow', snowOn() ? 'off' : 'on'); } catch (e) {} snowApply(); { const y = scrollY; render(); scrollTo(0, y); } break; }
    case 'setsnow': { try { localStorage.setItem('lz_snow', snowOn() ? 'off' : 'on'); } catch (e) {} snowApply(); themeSheet(); break; }
    case 'setglass': { try { localStorage.setItem('lz_glass', el.dataset.v); localStorage.removeItem('lz_glass_slow'); } catch (e) {} glassApply(); const y = scrollY; render(); scrollTo(0, y); themeSheet(); break; }
    case 'glass': { try { localStorage.setItem('lz_glass', el.dataset.v); if (el.dataset.v !== 'auto') localStorage.removeItem('lz_glass_slow'); } catch (e) {} glassApply(); const y = scrollY; render(); scrollTo(0, y); break; }
    case 'glink': { // 📧 Gmailsiz akkauntga Gmail ulash: imzolangan cookie olamiz va Google'ga o'tamiz
      el.disabled = true; const r = await api('auth/google', { method: 'POST', body: { linkStart: true } });
      if (!r.ok) { el.disabled = false; toast(r.message || 'Bo‘lmadi', true); break; }
      if (GCFG === undefined) { const c = await api('auth/config'); GCFG = c.ok ? c.googleClientId : null; }
      const h = gHref(); if (!h) { el.disabled = false; toast('Google hozircha sozlanmagan', true); break; }
      location.href = h; break;
    }
    case 'theme': { DB.theme = DB.theme === 'dark' ? 'light' : 'dark'; save(); closeSheet(); const y = scrollY; render(); scrollTo(0, y); break; }
    case 'logout': $('#modal-root').innerHTML = ''; el.disabled = true; try { localStorage.setItem('lahzam_noauto', '1'); window.google && google.accounts && google.accounts.id.disableAutoSelect(); } catch (e) {} const lo = await api(el.dataset.all ? 'auth/me?all=1' : 'auth/me', { method: 'DELETE' }); ADM = { checked: false, configured: false, verified: false }; if (lo.user) { adoptSession(lo.user); ALT = null; save(); location.href = '/'; break; } adoptSession(null); AUTH = { step: 'start' }; save(); $('#modal-root').innerHTML = ''; go('/kirish'); toast('Akkauntdan chiqdingiz 👋'); break;
    case 'reset': { const keep = DB; DB = Object.assign(fresh(keep), { me: keep.me, sess: keep.sess, users: keep.users.filter(x => x.id === keep.me) }); SYNC.sig = ''; SYNC.fs = ''; save(); toast('Yangilanmoqda…'); await sync(true); render(); break; }
    case 'obx': { try { localStorage.setItem('lz_ob_x', '1'); } catch (er) {} el.closest('.ob')?.remove(); break; }
    case 'newgroup': sheet(`<h2>Yangi guruh</h2><form class="stack" data-form="group">
      <div class="field"><label for="gn">Nomi</label><input class="inp" id="gn" required maxlength="40" placeholder="Masalan: SAT tayyorgarlik"></div>
      <div class="field"><label for="gd">Tavsif</label><input class="inp" id="gd" maxlength="160" placeholder="Guruh nima haqida?"></div>
      <div class="field"><label for="gc">Katalog bo‘limi</label><select class="inp" id="gc">${CATS.map(c => `<option>${c}</option>`).join('')}</select></div>
      <div class="field"><span style="font-size:14px;font-weight:700">Kim qo‘shila oladi?</span><div class="seg" role="radiogroup">${Object.entries(ACCESS).map(([k, v], i) => `<button type="button" class="${i === 0 ? 'on' : ''}" data-act="seg" data-v="${k}" role="radio" aria-checked="${i === 0}">${v}</button>`).join('')}</div>
        <div class="muted" id="acc-hint">Hamma uchun: katalogdan topib, darhol qo‘shilsa bo‘ladi.</div></div>
      <button class="btn acc full">Guruh ochish</button></form>`); break;
    case 'seg': {
      el.parentElement.querySelectorAll('button').forEach(b => { b.classList.toggle('on', b === el); b.setAttribute('aria-checked', b === el); });
      $('#acc-hint').textContent = { open: 'Hamma uchun: katalogdan topib, darhol qo‘shilsa bo‘ladi.', ask: 'Ruxsatli: qo‘shilish so‘rovini siz tasdiqlaysiz.', closed: 'Yopiq: katalogda ko‘rinmaydi, faqat taklif bilan.' }[el.dataset.v];
      break;
    }
    case 'join': {
      el.disabled = true; const r = await server({ t: 'join', chat: id }); el.disabled = false;
      if (r.status === 'pending') { toast('So‘rov yuborildi ✅'); render(); }
      else if (r.status === 'member') { await syncNow(() => hasChat(id)); vtRun(() => go('/c/' + id), false, '/c/' + id); }
      break;
    }
    case 'pftab': pfTab(el.dataset.t); break;
    case 'gptab': gpTab(el.dataset.t); break;
    case 'gpmenu': gpMenu(id); break;
    case 'gpmem': gpMember(id, +el.dataset.u); break;
    case 'gpadd': gpAdd(id); break;
    case 'gpaddt': { el.classList.toggle('on'); el.setAttribute('aria-checked', el.classList.contains('on')); gpAddN(); break; }
    case 'gpaddgo': gpAddGo(id, el); break;
    case 'gpedit': gpEdit(id); break;
    case 'gplink': { const url = location.origin + '/g/' + id; if (await copyText(url)) toast('🔗 Havola nusxalandi'); else toast('Nusxalab bo‘lmadi. «Ulashish»ni bosing', true); break; }
    case 'gpqr': { const c = DB.chats.find(x => x.id === id); if (!c) break; const url = location.origin + '/g/' + id; sheet(`<h2>${esc(c.name)}</h2><p class="muted" style="margin-top:-6px">Do‘stingiz kamerasi bilan skanerlasa, guruh ochiladi.</p><div class="card" style="display:flex;justify-content:center" id="qr-box"><span class="ld-sf" aria-hidden="true"></span>Yuklanmoqda…</div><button class="btn acc full" data-act="gplink" data-id="${id}">Havolani nusxalash</button>`); loadQR(url); break; }
    case 'gpadm': { const c = DB.chats.find(x => x.id === id), t2 = +el.dataset.u, on = el.dataset.on === '1', w = user(t2); if (!c || !w) break; el.disabled = true; const r = await server({ t: 'gadmin', chat: id, user: t2, on }, on ? `👑 ${w.name} endi admin` : `${w.name} endi admin emas`); el.disabled = false; if (r.ok) { c.admins = (c.admins || []).filter(x => x !== t2); if (on) c.admins.push(t2); closeSheet(); render(); } break; }
    case 'imgdl': imgDownload(el); return;
    case 'imgsv': imgSave(el); return;
    case 'mupx': { const U = IMGUP.get(el.dataset.m); if (U && U.x) try { U.x.abort(); } catch (er) {} IMGUP.delete(el.dataset.m); const c = U && U.c; if (c) { c.msgs = c.msgs.filter(x => x.id !== el.dataset.m); render(); } toast('Bekor qilindi'); break; }
    case 'mupre': { const U = IMGUP.get(el.dataset.m), c = U && U.c, tmp = c && c.msgs.find(x => x.id === el.dataset.m); if (!tmp) break; U.fail = false; U.k = .02; softRender(); imgUpStart(c, tmp, U.body); break; }
    case 'vrec': vrTap(el.dataset.id); break;
    case 'micgo': vrStart(el.dataset.id); break;
    case 'miclink': { if (await copyText(location.href)) toast('🔗 Havola nusxalandi. Chrome yoki Safari’da oching'); else toast('Nusxalab bo‘lmadi', true); break; }
    case 'vrx': vrStop(false); break;
    case 'vrgo': vrStop(true); break;
    case 'vplay': vPlay(el); return;
    case 'vseek': vSeek(el, e); return;
    case 'pvtap': pvTap(el); return;
    case 'pvfs': vfsOpen(el.closest('.pvid')); return;
    case 'vfsx': vfsClose(); return;
    case 'pvsnd': pvSndToggle(el); return;
    case 'msave': mediaSave(el); return;
    case 'postvid-mute': if (POSTVID) { POSTVID.mute = !POSTVID.mute; const pv = $('#post-prev'); if (pv) pv.innerHTML = pvidHtml(); } break;
    case 'postvid-x': POSTVID = null; { const pv = $('#post-prev'); if (pv) pv.innerHTML = ''; } break;
    case 'lzviews': lzViews(el.dataset.id); return;
    case 'lzvwx': { const pn = document.querySelector('#lz-view .lz-vw'); if (pn) pn.remove(); lzShow(); return; }
    case 'jlnew': closeSheet(); jlShoot({ chat: id }); break;
    case 'jlpick': jlPick(); break;
    case 'jlto': jlShoot({ user: +el.dataset.u }); break;
    case 'jlans': jlShoot({ msg: el.dataset.m, chat: el.dataset.c }); break;
    case 'jlsend': jlSend(el); break;
    case 'camx': camClose(); break;
    case 'camshot': camShot(); break;
    case 'camflip': CAM.face = CAM.face === 'user' ? 'environment' : 'user'; camStart(); break;
    case 'camgal': camGal(); break;
    case 'camretry': camStart(); break;
    case 'jlretake': jlShoot(JL.to); break;
    case 'jlopen': jlOpen(el.dataset.c, el.dataset.m); break;
    case 'jlpost': jlPost(el); break;
    case 'jlsave': jlOut(el, false); break;
    case 'jlshare': jlOut(el, true); break;
    case 'approve': { const c = DB.chats.find(x => x.id === id), p = +el.dataset.u; if (!c) break; c.pending = c.pending.filter(x => x !== p); c.members.push(p); render(); server({ t: 'approve', chat: id, user: p }, 'Qabul qilindi'); break; }
    case 'leave': { const c = DB.chats.find(x => x.id === id); if (!c) break; if (c.admin === u.id) { toast('Guruh egasi chiqa olmaydi. Guruhni o‘chirishingiz mumkin'); break; } if (route()[0] === 'group' && !confirmInline(el, 'Rostdan chiqasizmi? Yana bosing')) break; c.members = c.members.filter(x => x !== u.id); closeSheet(); server({ t: 'leave', chat: id }, 'Guruhdan chiqdingiz'); go('/guruhlar'); break; }
    case 'rxbar': {
      document.querySelectorAll('.rx-bar').forEach(b => b.remove());
      const box = el.closest('.m'); const bar = document.createElement('div'); bar.className = 'rx-bar';
      bar.innerHTML = REACTS.map(r => `<button data-act="react" data-c="${el.dataset.c}" data-m="${el.dataset.m}" data-e="${r}" aria-label="${r}">${r}</button>`).join('') + rxMoreBtn(el.dataset.c, el.dataset.m);
      if (box.getBoundingClientRect().top < 150) bar.classList.add('below');
      box.appendChild(bar); break;
    }
    case 'rxmore': { // ➕: barcha reaksiyalar ochiladi
      const row = el.parentElement; if (!row) break; const c = DB.chats.find(x => x.id === el.dataset.c), m = c && c.msgs.find(x => x.id === el.dataset.m);
      row.classList.add('all');
      row.innerHTML = [...REACTS, ...REACTS_MORE].map(r => `<button data-act="react" data-c="${el.dataset.c}" data-m="${el.dataset.m}" data-e="${r}" class="${m && m.reacts && (m.reacts[r] || []).includes(u.id) ? 'on' : ''}" aria-label="${r} reaksiya">${r}</button>`).join('');
      const box = document.getElementById('mctx'); if (box && row.closest('#mctx')) { const r = box.getBoundingClientRect(); if (r.bottom > innerHeight - 10) box.style.top = Math.max(10, innerHeight - r.height - 10) + 'px'; if (r.right > innerWidth - 10) box.style.left = Math.max(10, innerWidth - r.width - 10) + 'px'; }
      break;
    }
    case 'emojis': { // 😊 emoji paneli
      EMO_OPEN = !EMO_OPEN; const f = el.closest('form'), old = document.getElementById('emo-pan');
      if (old) old.remove(); el.classList.toggle('on', EMO_OPEN);
      if (EMO_OPEN && f) { f.querySelector('.cin-row').insertAdjacentHTML('beforebegin', emoPanel()); if (innerHeight + scrollY >= document.body.scrollHeight - 320) scrollTo(0, document.body.scrollHeight); }
      break;
    }
    case 'emoput': {
      const t = $('#msg-in'); if (!t) break; const e2 = el.dataset.e;
      const a = EMO_POS && EMO_POS[0] <= t.value.length ? EMO_POS[0] : t.value.length, z = EMO_POS && EMO_POS[1] <= t.value.length ? EMO_POS[1] : a;
      if ((t.value.length - (z - a) + e2.length) > 2000) break;
      t.value = t.value.slice(0, a) + e2 + t.value.slice(z); EMO_POS = [a + e2.length, a + e2.length];
      t.dispatchEvent(new Event('input', { bubbles: true }));
      if (matchMedia('(hover:hover)').matches) { t.focus({ preventScroll: true }); t.setSelectionRange(EMO_POS[0], EMO_POS[0]); } // kompyuterda kursor joyida qoladi, telefonda klaviatura ochilib panelni yopmaydi
      break;
    }
    case 'react': {
      if (el.classList.contains('rx') && Date.now() - LP_FIRED < 800) break; // bosib turilgan edi — reaksiya almashmaydi
      const c = DB.chats.find(x => x.id === el.dataset.c), m = c && c.msgs.find(x => x.id === el.dataset.m), e2 = el.dataset.e; if (!m) break;
      m.reacts = m.reacts || {};
      const had = (m.reacts[e2] || []).includes(u.id), mineN = Object.keys(m.reacts).filter(k => (m.reacts[k] || []).includes(u.id)).length;
      if (had) m.reacts[e2] = m.reacts[e2].filter(x => x !== u.id);
      else if (u.star) { if (mineN >= 3) { toast('Bitta xabarga ko‘pi bilan 3 ta reaksiya', true); break; } (m.reacts[e2] = m.reacts[e2] || []).push(u.id); }
      else { Object.keys(m.reacts).forEach(k => m.reacts[k] = m.reacts[k].filter(x => x !== u.id)); (m.reacts[e2] = m.reacts[e2] || []).push(u.id); if (mineN >= 1 && !RX_HINT) { RX_HINT = 1; toast('✦ Lahzam+ bilan bitta xabarga 3 ta reaksiya qo‘yish mumkin'); } }
      document.querySelectorAll('.rx-bar').forEach(b => b.remove());
      { const box = $('#msgs'), y = scrollY; if (box && route()[0] === 'chat') { setHTML(box, msgList(c)); scrollTo(0, y); } else render(); }
      RXP.set(m.id, { t: Date.now(), r: JSON.parse(JSON.stringify(m.reacts)) }); setTimeout(() => { const p = RXP.get(m.id); if (p && Date.now() - p.t >= 14900) RXP.delete(m.id); }, 15000);
      if (!m.tmp) server({ t: 'react', msg: m.id, emoji: e2 }); break;
    }
    case 'play': {
      const c = DB.chats.find(x => x.id === id); if (!c) break;
      Flappy.open({ record: c.record && c.record.score, recordBy: c.record && user(c.record.uid).u, onEnd: score => {
        if (score > 0 && (!c.record || score > c.record.score) && c.members.includes(u.id)) {
          c.record = { score, uid: u.id };
          server({ t: 'flappy', chat: c.id, score });
          toast(`Yangi rekord: ${score} 🏆`);
          return { record: score, recordBy: u.u };
        }
        return null;
      } });
      break;
    }
    case 'playtet': {
      const c = DB.chats.find(x => x.id === id); if (!c) break;
      Tetris.open({ record: c.trecord && c.trecord.score, recordBy: c.trecord && user(c.trecord.uid).u, onEnd: score => {
        if (score > 0 && (!c.trecord || score > c.trecord.score) && c.members.includes(u.id)) {
          c.trecord = { score, uid: u.id }; server({ t: 'tetris', chat: c.id, score }); toast(`Yangi Tetris rekordi: ${score} 🏆`);
          return { record: score, recordBy: u.u };
        }
        return null;
      } });
      break;
    }
    case 'playmn': {
      const c = DB.chats.find(x => x.id === id); if (!c) break;
      Mines.open({ record: c.mrecord && c.mrecord.score, recordBy: c.mrecord && user(c.mrecord.uid).u, onEnd: score => {
        if (score > 0 && (!c.mrecord || score > c.mrecord.score) && c.members.includes(u.id)) {
          c.mrecord = { score, uid: u.id }; server({ t: 'mines', chat: c.id, score }); toast(`Yangi Mina rekordi: ${score} 🏆`);
          return { record: score, recordBy: u.u };
        }
        return null;
      } });
      break;
    }
    case 'play48': {
      const c = DB.chats.find(x => x.id === id); if (!c) break;
      G2048.open({ record: c.grecord && c.grecord.score, recordBy: c.grecord && user(c.grecord.uid).u, onEnd: score => {
        if (score > 0 && (!c.grecord || score > c.grecord.score) && c.members.includes(u.id)) {
          c.grecord = { score, uid: u.id }; server({ t: '2048', chat: c.id, score }); toast(`Yangi 2048 rekordi: ${score} 🏆`);
          return { record: score, recordBy: u.u };
        }
        return null;
      } });
      break;
    }
    case 'opensaved': {
      const ex = DB.chats.find(c => isSaved(c) && c.members.includes(u.id)); if (ex) { go('/c/' + ex.id); break; }
      const r = await api('act', { method: 'POST', body: { t: 'saved' } }); if (r.chat) { await syncNow(() => hasChat(r.chat)); go('/c/' + r.chat); } else toast(r.message || 'Ochib bo‘lmadi', true); break;
    }
    case 'm-save': {
      closeSheet(); let sv = DB.chats.find(c => isSaved(c) && c.members.includes(u.id));
      if (!sv) { const r = await api('act', { method: 'POST', body: { t: 'saved' } }); if (!r.chat) { toast(r.message || 'Saqlab bo‘lmadi', true); break; } await syncNow(() => hasChat(r.chat)); sv = DB.chats.find(c => c.id === r.chat); }
      if (sv) await server({ t: 'fwd', msg: el.dataset.m, chat: sv.id }, 'Saqlandi 🔖'); break;
    }
    case 'oldmsg': {
      const r = await api('act', { method: 'POST', body: { t: 'mctx', chat: el.dataset.c, msg: el.dataset.m } }); if (!r.ok) { toast(r.message || 'Topilmadi', true); break; }
      sheet(`<h2>Eski xabar</h2><div class="ctx-list">${r.list.map(m => { const a = user(m.uid) || { name: '—' }, st = window.Stickers && (Stickers.re.exec(m.text || '') || [])[1];
        return `<div class="ctx${m.id === el.dataset.m ? ' hit' : ''}"><b>${esc(a.name)}</b> <span class="muted">${uzDate(m.t)} ${clock(m.t)}</span><div>${m.img ? '📷 ' : ''}${st ? '🎨 Stiker' : linkify(m.text || '')}</div></div>`; }).join('')}</div>`);
      setTimeout(() => { const h = document.querySelector('.ctx.hit'); h && h.scrollIntoView({ block: 'center' }); }, 30); break;
    }
    case 'gfake': break;
    case 'gban': {
      const c = DB.chats.find(x => x.id === id), t2 = +el.dataset.u, w = user(t2); if (!c || !w) break;
      if (!confirmInline(el, 'Rostdan? Yana bosing')) break;
      const r = await server({ t: 'ban', chat: c.id, user: t2 }, `@${w.u} guruhdan chetlatildi 🚫`); if (r.ok) { c.members = c.members.filter(x => x !== t2); c.admins = (c.admins || []).filter(x => x !== t2); c.banned = [...(c.banned || []), t2]; closeSheet(); render(); } break;
    }
    case 'gunban': { const c = DB.chats.find(x => x.id === id), t2 = +el.dataset.u; if (!c) break; const r = await server({ t: 'unban', chat: c.id, user: t2 }, 'Qaytarildi: endi qayta qo‘shila oladi'); if (r.ok) { c.banned = (c.banned || []).filter(x => x !== t2); render(); } break; }
    case 'glock': { const a = $('#agree'); toast('Avval rozilik belgisini qo‘ying ☑️', true); if (a) { const l = a.closest('.agree'); l.classList.remove('shake'); void l.offsetWidth; l.classList.add('shake'); a.focus(); } break; }
    case 'agree-go': {
      if (!$('#agree3') || !$('#agree3').checked) break; el.disabled = true;
      const r = await api('act', { method: 'POST', body: { t: 'agree', agree: true } });
      if (!r.ok) { el.disabled = false; toast(r.message || 'Bajarilmadi', true); break; }
      SESSION.termsOk = true; DB.sess = SESSION; save(); $('#modal-root').innerHTML = ''; toast('Rahmat! Xush kelibsiz 👋'); render(); break;
    }
    case 'logoutask': sheet(`<h2>Akkauntdan chiqasizmi? 👋</h2><p class="muted" style="margin:-4px 0 14px">Qayta kirish uchun Google yoki username va parol kerak bo‘ladi.</p>
      <div class="stack" style="gap:8px"><button class="btn full" style="background:var(--danger,#E8423A);color:#fff" data-act="logout">Ha, chiqish</button><button class="btn ghost full" data-act="logout" data-all="1">🔒 Barcha qurilmalardan chiqish</button><button class="btn ghost full" data-act="close-sheet-btn">Bekor qilish</button></div>`); break;
    case 'solo': { const g = GAMES.find(x => x.k === id); if (g) g.open({ solo: true, onEnd: () => null }); break; }
    case 'gamesend': {
      const g = GAMES.find(x => x.k === id); if (!g || !u) break;
      const list = DB.chats.filter(c => c.members.includes(u.id) && !isSaved(c)).sort((a, b) => (b.msgs.at(-1)?.t || 0) - (a.msgs.at(-1)?.t || 0));
      sheet(`<h2>${g.name}ni qayerga yuboramiz?</h2><div class="card" style="padding:4px 16px">${list.map(c => `<button class="li" style="width:100%;text-align:left" data-act="gamesendto" data-id="${g.k}" data-c="${c.id}">${chatAv(c, u, 40)}<b>${esc(chatName(c, u))}</b></button>`).join('') || '<p class="muted">Hali chat yo‘q. Avval biror guruhga qo‘shiling yoki kimgadir yozing.</p>'}</div>`); break;
    }
    case 'gamesendto': {
      const g = GAMES.find(x => x.k === id), c = DB.chats.find(x => x.id === el.dataset.c); if (!g || !c || !guard('msg', g.tag)) break;
      closeSheet(); c.msgs.push({ id: 'tmp' + uid(), tmp: true, uid: u.id, text: g.tag, t: now(), reacts: {}, ...(g.k === 'xo' ? { xo: { x: u.id, o: null, b: '.........', t: 'x', w: null } } : { game: true }) });
      await server({ t: 'msg', chat: c.id, body: g.tag }, `${g.name} yuborildi 🎮`); go('/c/' + c.id); break;
    }
    case 'delme': sheet(`<h2>Akkauntni o‘chirish 🗑</h2>
      <p style="margin:-4px 0 10px">Akkauntingiz <b>butunlay</b> o‘chadi: postlar, javoblar, xabarlar, reaksiyalar, kuzatuvlar va profil. Buni <b>qaytarib bo‘lmaydi</b>.</p>
      <form class="stack" data-form="delme"><div class="field"><label for="dm-c">Tasdiqlash uchun username’ingizni yozing: <b>${esc(u.u)}</b></label><input class="inp" id="dm-c" autocomplete="off" autocapitalize="none" spellcheck="false"></div>
      <div class="hint bad" id="dm-h"></div><button class="btn full" style="background:var(--danger,#E8423A);color:#fff">Butunlay o‘chirish</button><button type="button" class="btn ghost full" data-act="close-sheet-btn">Bekor qilish</button></form>`); break;
    case 'rnduser': {
      const pool = DB.users.filter(x => !x.system && !x.blocked && x.id !== u.id && x.id !== RND);
      if (!pool.length) { toast('Hozircha boshqa odam yo‘q'); break; }
      RND = pool[Math.floor(Math.random() * pool.length)].id; const q = $('#q'); if (q) q.value = ''; SEARCH_Q = '';
      el.classList.remove('spin'); void el.offsetWidth; el.classList.add('spin'); after.search(); break;
    }
    case 'starcolor': patchMe({ starColor: el.dataset.v }, 'Rang saqlandi ✨'); break;
    case 'cover': patchMe({ cover: el.dataset.g === '0' ? null : 'g' + el.dataset.g + (+el.dataset.p ? '.p' + el.dataset.p : '') }); break;
    case 'hideonline': patchMe({ hideOnline: !(SESSION && SESSION.hideOnline) }); break;
    case 'pinpost': { closeSheet(); const unpin = u.pin === id; patchMe({ pinned: unpin ? null : id }, unpin ? 'Profildan olib tashlandi' : 'Profilga qadaldi 📌'); break; }
    case 'chun': sheet(`<h2>🔤 Username’ni almashtirish</h2><form class="stack" data-form="chun"><div class="field"><label for="cu">Yangi username</label><div style="position:relative"><span style="position:absolute;left:16px;top:14px;color:var(--mute);font-weight:700">@</span><input class="inp" id="cu" style="padding-left:34px" maxlength="15" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(u.u)}"></div><div class="hint" id="cu-h">3–15 belgi · oyiga bir marta almashtirish mumkin</div></div><button class="btn acc full">Saqlash</button></form>`); break;
    case 'admstar': { const r = await api('admin/users', { method: 'POST', body: { action: el.dataset.a, id: +id, months: +el.dataset.m || undefined } }); if (r.status === 401) { ADM.verified = false; render(); break; } toast(r.ok ? (el.dataset.a === 'star' ? `✦ ${el.dataset.m} oyga Lahzam+ berildi` : 'Lahzam+ olib tashlandi') : (r.message || 'Bajarilmadi'), !r.ok); if (r.ok) { await sync(true); render(); } break; }
    case 'schedmsg': {
      if (!u.star) { closeSheet(); go('/yulduz'); toast('Keyinroq yuborish ✦ Lahzam+ a’zolari uchun'); break; }
      const d = new Date(Date.now() + 3600e3), pad = n => String(n).padStart(2, '0'), v = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
      const cur = ($('#msg-in') && $('#msg-in').value) || '';
      sheet(`<h2>⏰ Keyinroq yuborish</h2><form class="stack" data-form="sched" data-id="${id}"><div class="field"><label for="sc-t">Xabar</label><textarea class="inp" id="sc-t" maxlength="2000" style="height:100px;padding:12px 16px" required>${esc(cur)}</textarea></div>
        <div class="field"><label for="sc-d">Qachon yuborilsin</label><input class="inp" id="sc-d" type="datetime-local" value="${v}" required></div><div class="hint bad" id="sc-h"></div>
        <button class="btn acc full">Rejalashtirish</button><p class="muted" style="margin:0;font-size:13px">Belgilangan vaqtgacha xabarni faqat siz ko‘rasiz. Bekor qilish uchun xabarni o‘chiring.</p></form>`); break;
    }
    case 'appicon': {
      await patchMe({ appIcon: el.dataset.v || null }); applyIcon();
      // sahifa avtomatik qayta yuklanadi: brauzer yangi manifest va ikonkani darhol oladi
      try { sessionStorage.setItem('lahzam_icon_done', '1'); } catch (err) {}
      closeSheet(); toast('Ikonka tanlandi ✅ Yangilanmoqda…'); setTimeout(() => location.reload(), 700); break;
    }
    case 'restats': STATS = null; render(); break;
    case 'script': { DB.script = DB.script === 'cyr' ? 'lat' : DB.script === 'lat' ? '' : 'cyr'; save(); closeSheet(); location.reload(); break; toast(DB.script === 'cyr' ? 'Матнлар кириллда' : DB.script === 'lat' ? 'Matnlar lotinda' : 'Matnlar asl holida'); break; }
    case 'setscript': { DB.script = el.dataset.v || ''; save(); location.reload(); break; } // yozuv o'zgarsa sahifa qayta yuklanadi — hammasi toza o'giriladi
    case 'tnew': sheet(`<h2>🏁 Turnir boshlash</h2><p class="muted" style="margin:-4px 0 10px">Belgilangan vaqt ichida eng ko‘p ochko yiqqan a’zo g‘olib bo‘ladi. Natija chatga e’lon qilinadi.</p>
      <form class="stack" data-form="tnew" data-id="${id}"><div class="field"><span style="font-size:14px;font-weight:700">O‘yin</span><div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr))">${GAMES.filter(g => !g.duo).map((g, i) => `<label class="tn-opt"><input type="radio" name="tg" value="${g.k}" ${i ? '' : 'checked'}><span>${g.name}</span></label>`).join('')}</div></div>
      <div class="field"><span style="font-size:14px;font-weight:700">Davomiyligi</span><div class="seg" style="grid-template-columns:repeat(4,minmax(0,1fr))">${[5, 10, 30, 60].map((n, i) => `<label class="tn-opt"><input type="radio" name="tm" value="${n}" ${i === 1 ? 'checked' : ''}><span>${n} daq</span></label>`).join('')}</div></div>
      <button class="btn acc full">Boshlash 🏁</button></form>`); break;
    case 'tplay': {
      const c = DB.chats.find(x => x.id === id); if (!c || !c.tour) break; const T = c.tour, g = GAMES.find(x => x.k === T.game);
      const mine = (T.sc.find(r => r.u === u.id) || {}).s || 0, lead = T.sc[0];
      g.open({ record: lead && lead.s, recordBy: lead && (user(lead.u) || {}).u, onEnd: score => {
        if (score > 0 && score > mine && T.ends > now()) { api('act', { method: 'POST', body: { t: 'tscore', tid: T.id, score } }).then(() => sync(true)); const r = T.sc.find(x => x.u === u.id); if (r) r.s = score; else T.sc.push({ u: u.id, s: score }); T.sc.sort((a, b) => b.s - a.s); toast(`Turnir natijangiz: ${score} 🏁`); }
        return lead && score > lead.s ? { record: score, recordBy: u.u } : null;
      } });
      break;
    }
    case 'topmenu': {
      const li = (href, ico, t, sub = '') => `<a href="${href}" data-link class="li"><span class="perk-i">${e3(ico, 34)}</span><span style="flex:1"><b>${t}</b>${sub ? `<span class="muted" style="display:block;font-size:13px">${sub}</span>` : ''}</span>›</a>`;
      sheet(`<h2>Boshqa</h2><a href="/plus" data-link class="plus-row"><span class="plus-ic">✦</span><span style="flex:1"><b>Lahzam+</b><span style="display:block;font-size:13px;opacity:.8">${me() && me().star ? 'Faol · imkoniyatlar' : 'Boost, bio’da havola va boshqalar'}</span></span>›</a><a href="/anonim" data-link class="an-row">${e3('🎭', 40)}<span style="flex:1"><b>Anonim savollar</b><span style="display:block;font-size:13px;opacity:.8">${anNew() ? anNew() + ' ta yangi xabar' : 'Ismingizsiz so‘rang yoki savol oling'}</span></span>›</a><a href="/sovgalar" data-link class="gift-row"><span class="plus-ic">${e3('🎁', 30)}</span><span style="flex:1"><b>Sovg‘alar do‘koni</b><span class="muted" style="display:block;font-size:13px">Kolleksion, soni cheklangan · hammasi 5 000 so‘m</span></span>›</a><div class="card" style="padding:4px 16px;margin-bottom:10px">
        <button class="li" style="width:100%;text-align:left" data-act="themes"><span class="perk-i">${e3(DB.theme === 'dark' ? '☀️' : '🌙', 34)}</span><span style="flex:1"><b>${DB.theme === 'dark' ? 'Kunduzgi rejim' : 'Tungi rejim'}</b></span></button>
        <button class="li" style="width:100%;text-align:left" data-act="script"><span class="perk-i" style="font-weight:800;font-size:14px">A/Я</span><span style="flex:1"><b>Yozuv: ${DB.script === 'cyr' ? 'Кирилл' : DB.script === 'lat' ? 'Lotin' : 'Asl holida'}</b><span class="muted" style="display:block;font-size:13px">Bosib almashtiring: Кирилл → Lotin → Asl</span></span></button></div>
        <div class="card" style="padding:4px 16px">${me() ? `<button class="li" style="width:100%;text-align:left" data-act="invite"><span class="perk-i">${e3('💌', 34)}</span><span style="flex:1"><b>Do‘stlarni taklif qilish</b><span class="muted" style="display:block;font-size:13px">${Math.min(me().inv || 0, INV_GOAL)}/${INV_GOAL}</span></span>›</button>` : ''}${li('/reyting', '🏆', 'Foydali reytingi', 'Haftaning foydalilari')}<button class="li" style="width:100%;text-align:left" data-act="qtop"><span class="perk-i">${e3('🔥', 34)}</span><span style="flex:1"><b>Faol obunachilar</b><span class="muted" style="display:block;font-size:13px">Kun savoli seriyalari</span></span>›</button>${li('/oyinlar', '🎮', 'O‘yinlar', 'Flappy, Tetris, 2048')}${li('/yangiliklar', '✨', 'Lahzam Updates')}${li('/sozlamalar', '⚙️', 'Sozlamalar')}</div>`); break;
    }
    case 'admrefresh': { ADM.st = null; await sync(true); render(); toast('Yangilandi ✅'); break; }
    case 'install': if (DEFER) doInstall(); else showInstall(true); break;
    case 'pushon': { try { localStorage.setItem('lahzam_push_asked', '1'); } catch (err) {} const r = await pushEnable(true); toast(r === 'ok' ? 'Bildirishnomalar yoqildi 🔔' : r === 'ios' ? 'iPhone’da avval Lahzam’ni ekranga o‘rnating 📲' : r === 'denied' ? 'Brauzer sozlamalarida Lahzam’ga ruxsat bering' : 'Bu brauzer push’ni qo‘llamaydi', r !== 'ok'); closeSheet(); render(); break; }
    case 'pushoff': { await pushDisable(); toast('Push o‘chirildi'); render(); break; }
    case 'pushlater': closeSheet(); break;
    case 'pushnever': try { localStorage.setItem('lahzam_push_never', '1'); } catch (err) {} closeSheet(); break;
    case 'inst-go': doInstall(); break;
    case 'and-go': doInstall().then(() => andGate()); break;
    case 'and-skip': AND_OK = true; try { sessionStorage.setItem('lz_and_ok', '1'); } catch (e) {} andGate(); instFab(); break;
    case 'inst-fab-x': FAB_OFF = true; instFab(); break;
    case 'inst-copy': { try { await navigator.clipboard.writeText(location.origin); toast('Havola nusxalandi'); } catch (err) { toast(location.origin); } break; }
    case 'inst-close': if (DEFER) { instLater(); closeSheet(); instMaybe(); } else closeSheet(); setTimeout(maybeAskPush, 800); break;
    case 'inst-yes': if (DEFER) doInstall(); else showInstall(true); break;
    case 'inst-later': { instLater(); closeSheet(); instMaybe(); setTimeout(maybeAskPush, 800); break; }
    case 'inst-never': instDone(); closeSheet(); toast('Kerak bo‘lsa: Sozlamalar → “Ilovani o‘rnatish”'); setTimeout(maybeAskPush, 800); break;
    case 'adm-hide': { if (!isAdmin()) break; const p = P(); if (!p) break; p.hidden = !p.hidden; render(); server({ t: 'hide', post: id }); break; }
    case 'adm-warn': { if (!isAdmin()) break; server({ t: 'warn', user: +el.dataset.u }, 'Ogohlantirish yuborildi'); break; }
    case 'adm-block': {
      if (!isAdmin()) break; const t = user(+el.dataset.u); if (!t || t.system || t.ghost || t.id === u.id) break;
      const r = await api('admin/users', { method: 'POST', body: { action: t.blocked ? 'unblock' : 'block', id: t.id } });
      if (r.status === 401) { ADM.verified = false; render(); break; }
      if (!r.ok) { toast(r.message || 'Serverda bajarilmadi', true); break; }
      toast(t.blocked ? 'Blokdan chiqarildi' : 'Bloklandi: Gmail ham bloklandi'); await syncNow(); render(); break;
    }
    case 'adm-unban': { if (!isAdmin()) break; const r = await api('admin/users', { method: 'POST', body: { action: 'unban', email: el.dataset.e } }); if (!r.ok) { toast('Serverda bajarilmadi', true); break; } toast('Gmail blokdan chiqarildi'); await sync(true); render(); break; }
    case 'adm-del': {
      if (!isAdmin()) break; const t = user(+el.dataset.u); if (!t || t.system || t.ghost || t.id === u.id) break;
      if (!confirmInline(el, 'Rostdan? Yana bosing')) break;
      const r = await api('admin/users', { method: 'POST', body: { action: 'delete', id: t.id } });
      if (!r.ok) { toast(r.message || 'Serverda bajarilmadi', true); break; }
      toast(`@${t.u} o‘chirildi`); await syncNow();
      if (route()[0] === 'profile') go('/musoojon'); else render(); break;
    }
    case 'srv': {
      if (!isAdmin()) break; const a2 = el.dataset.a;
      if (a2 === 'delete' && !confirmInline(el, 'Rostdan? Yana bosing')) break;
      const r = await api('admin/users', { method: 'POST', body: { action: a2, id: +id } });
      if (r.status === 401) { ADM.verified = false; render(); break; }
      if (!r.ok) { toast(r.message || 'Serverda bajarilmadi', true); break; }
      toast(a2 === 'delete' ? 'O‘chirildi' : a2 === 'block' ? 'Bloklandi: Gmail ham bloklandi' : 'Blokdan chiqarildi'); await syncNow(); render(); break;
    }
    case 'msgmenu': {
      const c = DB.chats.find(x => x.id === el.dataset.c), m = c && c.msgs.find(x => x.id === el.dataset.m); if (!m) break;
      const mine = m.uid === u.id, canDel = canDelMsg(c, m), plain = !m.game && !m.poll;
      const B = (act2, label, extra = '') => `<button class="btn ghost full" style="justify-content:flex-start;${extra}" data-act="${act2}" data-c="${c.id}" data-m="${m.id}">${label}</button>`;
      sheet(`<h2>Xabar</h2><p class="muted" style="margin:-6px 0 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(msgPreview(m))}</p><div class="stack" style="gap:8px">
        ${B('m-reply', '↩️ Javob berish')}${m.img ? B('m-copyimg', '🖼 Rasmni nusxalash') : ''}${m.text ? B('m-copy', m.img ? '📋 Matnni nusxalash' : '📋 Nusxa olish') : ''}${mine && plain && m.text && !m.tmp ? B('m-edit', '✏️ Tahrirlash') : ''}
        ${!m.game && !m.tmp ? B('m-fwd', '↪️ Uzatish') : ''}${!m.game && !m.tmp && !isSaved(c) ? B('m-save', '🔖 Saqlash') : ''}${canPin(c) && !m.tmp ? B('m-pin', c.pin === m.id ? '📌 Qadashni olib tashlash' : '📌 Qadash') : ''}
        ${canDel ? B('delmsg', '🗑 O‘chirish', 'color:var(--danger)') : ''}</div>`);
      break;
    }
    case 'readers': {
      const c = DB.chats.find(x => x.id === el.dataset.c), m = c && c.msgs.find(x => x.id === el.dataset.m); if (!m) break;
      // 👁 o'qiganlar + 😍 kim qanday reaksiya bosgan (reaksiya bosgan — albatta o'qigan)
      const rx = {}; Object.entries(m.reacts || {}).forEach(([e, ids]) => (ids || []).forEach(id => { (rx[id] = rx[id] || []).push(e); }));
      const ids = [...new Set([...readersOf(c, m), ...Object.keys(rx).map(Number).filter(id => id !== m.uid)])].sort((a, b) => (rx[b] ? 1 : 0) - (rx[a] ? 1 : 0) || (c.read[a] || 0) - (c.read[b] || 0));
      const r = ids.map(id => user(id)).filter(Boolean), nrx = r.filter(x => rx[x.id]).length;
      sheet(`<h2>👁 O‘qiganlar (${r.length})</h2>${nrx ? `<p class="muted" style="margin:-6px 0 10px">😍 ${nrx} kishi reaksiya bosgan</p>` : ''}<div class="card" style="padding:4px 16px">${r.map(x => `<a href="/@${esc(x.u)}" data-link class="li">${avatar(x, 40)}<span style="flex:1;min-width:0"><b>${esc(x.name)}</b><span class="muted" style="display:block">${c.read[x.id] && c.read[x.id] >= m.t ? clock(c.read[x.id]) + ' da o‘qidi' : 'reaksiya bosdi'}</span></span>${rx[x.id] ? `<span class="rd-rx">${rx[x.id].map(e => esc(e)).join('')}</span>` : ''}</a>`).join('')}</div>`); break;
    }
    case 'm-reply': closeSheet(); ctxClose(); replyTo(el.dataset.m); break;
    case 'm-edit': CH.edit = el.dataset.m; CH.reply = null; closeSheet(); render(); break;
    case 'cancelbar': CH.reply = null; CH.edit = null; render(); break;
    case 'cimg-x': CH.pimg = null; { const x = $('#cimg'); if (x) x.remove(); const i = $('#msg-in'); if (i) { i.focus(); growMsg(i); } } break;
    case 'm-copy': { const m = DB.chats.find(x => x.id === el.dataset.c).msgs.find(x => x.id === el.dataset.m); closeSheet(); try { await navigator.clipboard.writeText(m.text); toast('Nusxa olindi'); } catch (err) { toast('Nusxa olib bo‘lmadi', true); } break; }
    case 'm-pin': { const c = DB.chats.find(x => x.id === el.dataset.c); if (!c || !canPin(c)) break; const next = c.pin === el.dataset.m ? null : el.dataset.m; c.pin = next; closeSheet(); render(); server({ t: 'pin', chat: c.id, msg: next }, next ? 'Qadaldi 📌' : 'Olib tashlandi'); break; }
    case 'gnew-go': giftNewDone(true); break;
    case 'gnew-x': giftNewDone(false); break;
    case 'rxwho': { const c = DB.chats.find(x => x.id === el.dataset.c), m = c && c.msgs.find(x => x.id === el.dataset.m); if (m) rxWho(c, m, el.dataset.e); break; }
    case 'm-fwd': {
      const list = DB.chats.filter(x => x.members.includes(u.id)).sort((a, b) => (b.msgs.at(-1)?.t || 0) - (a.msgs.at(-1)?.t || 0)); // eng so'nggi suhbatlar tepada
      sheet(`<h2>Kimga uzatamiz?</h2><div class="card" style="padding:4px 16px">${list.map(x => `<button class="li" style="width:100%;text-align:left" data-act="fwdto" data-c="${el.dataset.c}" data-m="${el.dataset.m}" data-to="${x.id}">${chatAv(x, u, 40)}<b>${esc(chatName(x, u))}</b></button>`).join('')}</div>`);
      break;
    }
    case 'fwdto': {
      const to = DB.chats.find(x => x.id === el.dataset.to); if (!to || !guard('msg', 'uzatish')) break;
      closeSheet(); const r = await server({ t: 'fwd', msg: el.dataset.m, chat: to.id }, 'Uzatildi ↪️');
      if (r.ok) { await syncNow(() => hasChat(to.id)); go('/c/' + to.id); } break;
    }
    case 'mmore': msgMore(); break;
    case 'jump': {
      if (CH.q) { CH.q = ''; CH.search = false; render(); }
      if (!document.getElementById('m-' + el.dataset.m)) msgMore(true);
      const t = document.getElementById('m-' + el.dataset.m); if (!t) { toast('Bu xabar o‘chirilgan'); break; }
      t.scrollIntoView({ block: 'center', behavior: 'smooth' }); t.classList.add('flash'); setTimeout(() => t.classList.remove('flash'), 1400); return;
    }
    case 'chatsearch': CH.search = !CH.search; CH.q = ''; CH.srv = null; render(); break;
    case 'attach': sheet(`<h2>Biriktirish</h2><div class="stack" style="gap:8px">
        <button class="btn ghost full" style="justify-content:flex-start" data-act="pickimg">📷 Rasm yuborish</button>
        ${isSaved(DB.chats.find(x => x.id === id) || {}) ? '' : `<button class="btn ghost full" style="justify-content:flex-start" data-act="jlnew" data-id="${id}">📸 Juft lahza <span class="tag" style="margin-left:auto">yangi</span></button>`}
        <button class="btn ghost full" style="justify-content:flex-start" data-act="newpoll" data-id="${id}">📊 So‘rovnoma</button>
        <button class="btn ghost full" style="justify-content:flex-start" data-act="sendflappy" data-id="${id}">🐤 Flappy o‘yini</button>
        <button class="btn ghost full" style="justify-content:flex-start" data-act="sendtetris" data-id="${id}">🧱 Tetris</button>
        <button class="btn ghost full" style="justify-content:flex-start" data-act="send2048" data-id="${id}">🔢 2048</button>
        <button class="btn ghost full" style="justify-content:flex-start" data-act="sendmines" data-id="${id}">💣 Mina</button>
        <button class="btn ghost full" style="justify-content:flex-start" data-act="sendxo" data-id="${id}">❌⭕ X/O (do‘stingiz bilan)</button>
        <button class="btn ghost full" style="justify-content:flex-start" data-act="stickers" data-id="${id}">🎨 Stikerlar</button>
        ${(DB.chats.find(x => x.id === id) || {}).type === 'group' ? `<button class="btn ghost full" style="justify-content:flex-start" data-act="tnew" data-id="${id}">🏁 Turnir boshlash</button>` : ''}
        <button class="btn ghost full" style="justify-content:flex-start" data-act="schedmsg" data-id="${id}">⏰ Keyinroq yuborish ${u.star ? '' : '<span class="tag" style="margin-left:auto">✦ Lahzam+</span>'}</button></div>`); break;
    case 'sendmines': { closeSheet(); const i = $('#msg-in'); i.value = '@mines'; i.form.requestSubmit(); break; }
    case 'sendxo': { closeSheet(); const i = $('#msg-in'); if (!i) break; i.value = '@xo'; i.form.requestSubmit(); break; }
    case 'xomove': {
      const c = DB.chats.find(x => x.id === el.dataset.c), m = c && c.msgs.find(x => x.id === el.dataset.m), i = +el.dataset.i; if (!m || !m.xo || m.xo.w || XOQ.busy) break;
      const G = m.xo, prev = JSON.stringify(G);
      if (G.t === 'o' && G.o == null) G.o = u.id;
      G.b = G.b.slice(0, i) + G.t + G.b.slice(i + 1); const r0 = XO.winner(G.b); G.w = r0 ? r0.w : null; G.t = G.t === 'x' ? 'o' : 'x';
      navigator.vibrate && navigator.vibrate(12); xoPatch(c, m); XOQ.busy = true;
      const r = await api('act', { method: 'POST', body: { t: 'xomove', msg: m.id, cell: i } }); XOQ.busy = false;
      if (r.ok && r.xo) m.xo = r.xo; else { m.xo = JSON.parse(prev); toast(r.message || 'Bo‘lmadi', true); }
      xoPatch(c, m); xoPoll(); if (m.xo.w) setTimeout(() => sync(true), 400); break;
    }
    case 'send2048': { closeSheet(); const i = $('#msg-in'); i.value = '@2048'; i.form.requestSubmit(); break; }
    case 'stickers': { const pick = k => `<button class="stk-pick${!u.star && k.startsWith('plus') ? ' locked' : ''}" data-act="sendstk" data-id="${id}" data-k="${k}" aria-label="${esc(Stickers.label(k))}">${Stickers.svg(k)}</button>`; sheet(`<h2>Lahzam stikerlari 🎨</h2><div class="stk-grid">${Stickers.free.map(pick).join('')}</div><h3 style="margin:16px 0 8px">✦ Lahzam+ stikerlari${u.star ? '' : ' 🔒'}</h3><div class="stk-grid">${Stickers.plus.map(pick).join('')}</div>`); break; }
    case 'sendstk': {
      if (el.dataset.k && el.dataset.k.startsWith('plus') && !u.star) { closeSheet(); go('/plus'); toast('Bu stikerlar ✦ Lahzam+ a’zolari uchun'); break; }
      const c = DB.chats.find(x => x.id === id), k = el.dataset.k; if (!c || !Stickers.list.includes(k) || !guard('msg', 'stiker')) break;
      closeSheet(); const body = `[s:${k}]`, replyTo = CH.reply && !String(CH.reply).startsWith('tmp') ? CH.reply : null; CH.reply = null;
      c.msgs.push({ id: 'tmp' + uid(), tmp: true, uid: u.id, text: body, t: now(), reacts: {}, ...(replyTo ? { replyTo } : {}) }); render();
      server({ t: 'msg', chat: c.id, body, replyTo }); break;
    }
    case 'pickimg': closeSheet(); $('#img-file') && $('#img-file').click(); break;
    case 'sendflappy': { closeSheet(); const i = $('#msg-in'); i.value = '@flappy'; i.form.requestSubmit(); break; }
    case 'sendtetris': { closeSheet(); const i = $('#msg-in'); i.value = '@tetris'; i.form.requestSubmit(); break; }
    case 'newpoll': sheet(`<h2>So‘rovnoma 📊</h2><form class="stack" data-form="poll" data-id="${id}">
        <div class="field"><label for="pq">Savol</label><input class="inp" id="pq" required maxlength="200" placeholder="Masalan: Shanba qayerda uchrashamiz?"></div>
        <div class="field"><span style="font-size:14px;font-weight:700">Variantlar</span>${[1, 2, 3, 4].map(i => `<input class="inp po" maxlength="80" ${i < 3 ? 'required' : ''} placeholder="${i}-variant${i > 2 ? ' (ixtiyoriy)' : ''}">`).join('')}</div>
        <button class="btn acc full">Yuborish</button></form>`); break;
    case 'vote': {
      const c = DB.chats.find(x => x.id === el.dataset.c), m = c && c.msgs.find(x => x.id === el.dataset.m), i = +el.dataset.i; if (!m || m.tmp) break;
      const had = m.poll.opts[i].v.includes(u.id);
      m.poll.opts.forEach(o => o.v = o.v.filter(x => x !== u.id)); if (!had) m.poll.opts[i].v.push(u.id);
      const y = window.scrollY; render(); window.scrollTo(0, y); server({ t: 'vote', msg: m.id, opt: i }); break;
    }
    case 'viewimg': { const m = DB.chats.find(x => x.id === el.dataset.c).msgs.find(x => x.id === el.dataset.m); lbOpen(el, m.img); break; }
    case 'delmsg': {
      const c = DB.chats.find(x => x.id === el.dataset.c); if (!c) break;
      const m = c.msgs.find(x => x.id === el.dataset.m); if (!m || !canDelMsg(c, m)) break;
      if (!confirmInline(el, 'O‘chirilsinmi? ✓')) break;
      GONE.set(m.id, Date.now()); c.msgs = c.msgs.filter(x => x.id !== m.id); if (c.pin === m.id) c.pin = null; closeSheet(); render(); if (!m.tmp) server({ t: 'delmsg', msg: m.id }, 'Xabar o‘chirildi'); break;
    }
    case 'stab': SEARCH_TAB = el.dataset.v; render(); break;
    case 'fs': DB.fs = el.dataset.v; render(); break;
    case 'dmfrom': { const r = await api('auth/me', { method: 'PATCH', body: { dmFrom: el.dataset.v } }); if (r.user) { SESSION = r.user; DB.sess = SESSION; toast('Saqlandi'); } else toast('Saqlab bo‘lmadi', true); render(); break; }
    case 'notif': { const r = await api('auth/me', { method: 'PATCH', body: { notifOff: !(SESSION && SESSION.notifOff) } }); if (r.user) { SESSION = r.user; DB.sess = SESSION; } else toast('Saqlab bo‘lmadi', true); render(); break; }
    /* 👥 Kuzatuvchini olib tashlash */
    case 'rmfol': { const x = user(+id); if (!x) break;
      sheet(`<div style="text-align:center">${avatar(x, 64)}<h3 style="margin:10px 0 4px">Kuzatuvchini olib tashlaysizmi?</h3><p class="muted" style="margin:0 0 14px">${esc(x.name)} (@${esc(x.u)}) kuzatuvchilaringizdan olib tashlanadi. Unga xabar berilmaydi.</p>
        <button class="btn full" style="background:var(--danger);color:#fff" data-act="rmfolok" data-id="${x.id}">Olib tashlash</button><button class="btn ghost full" style="margin-top:8px" data-act="close-sheet-btn">Bekor qilish</button></div>`); break; }
    case 'rmfolok': { const x = user(+id), u0 = me(); if (!x || !u0) break; el.disabled = true;
      const r = await server({ t: 'rmfol', user: x.id }); if (!r || !r.ok) { el.disabled = false; break; }
      DB.follows = DB.follows.filter(f => !(f[0] === x.id && f[1] === u0.id)); save(); toast(`${x.name} kuzatuvchilardan olib tashlandi`);
      const b = document.createElement('button'); b.dataset.act = 'follist'; b.dataset.id = u0.id; b.dataset.v = 'fl'; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); render(); break; }
    /* 🚫 Shaxsiy xabarlarda bloklash */
    case 'dmmenu': { const x = user(+id); if (!x) break; const on = iBlocked(x.id);
      sheet(`<h2>${esc(x.name)}</h2><p class="muted" style="margin:-6px 0 12px">@${esc(x.u)}</p><div class="card" style="padding:4px 16px">
        <a href="/@${esc(x.u)}" data-link class="li set-row"><span style="flex:1"><b>👤 Profilni ko‘rish</b></span>›</a>
        ${el.dataset.c ? (() => { const cc = DB.chats.find(z => z.id === el.dataset.c); return cc ? `<button class="li set-row" style="width:100%;text-align:left" data-act="mute" data-id="${cc.id}" aria-pressed="${!!cc.muted}"><span style="flex:1"><b>${cc.muted ? '🔔 Bildirishnomalarni yoqish' : '🔕 Ovozsiz qilish'}</b></span></button><button class="li set-row" style="width:100%;text-align:left" data-act="vanish" data-id="${cc.id}" aria-pressed="${!!cc.vanish}"><span style="flex:1"><b>⏳ Yo‘qoladigan xabarlar</b><span class="muted" style="display:block">${cc.vanish ? 'Yoqilgan · xabarlar 24 soatda o‘chadi' : 'O‘chiq'}</span></span></button>` : ''; })() : ''}
        <button class="li set-row" style="width:100%;text-align:left;${on ? '' : 'color:var(--danger)'}" data-act="block" data-id="${x.id}" data-v="${on ? 0 : 1}"><span style="flex:1"><b>${on ? '✅ Blokdan chiqarish' : '🚫 Bloklash'}</b><span class="muted" style="display:block">${on ? 'Yana yozisha olasiz' : 'U sizga shaxsiy xabar yoza olmaydi'}</span></span></button></div>`); break; }
    case 'block': { const x = user(+id); if (!x) break; const on = el.dataset.v === '1';
      if (on && !el.dataset.ok) { sheet(`<div style="text-align:center">${avatar(x, 64)}<h3 style="margin:10px 0 4px">${esc(x.name)}ni bloklaysizmi?</h3><p class="muted" style="margin:0 0 14px">U sizga shaxsiy xabar yoza olmaydi va siz ham unga yoza olmaysiz. Bloklaganingiz haqida unga xabar berilmaydi. Istalgan vaqtda blokdan chiqarishingiz mumkin.</p>
        <button class="btn full" style="background:var(--danger);color:#fff" data-act="block" data-id="${x.id}" data-v="1" data-ok="1">Bloklash</button><button class="btn ghost full" style="margin-top:8px" data-act="close-sheet-btn">Bekor qilish</button></div>`); break; }
      el.disabled = true; const r = await server({ t: 'block', user: x.id, on });
      if (r && r.ok) { const M = DB.my = { blocks: [], blockedBy: [], contacts: {}, ...(DB.my || {}) }; M.blocks = on ? [...new Set([...(M.blocks || []), x.id])] : (M.blocks || []).filter(i => i !== x.id); save();
        closeSheet(); toast(on ? `🚫 ${x.name} bloklandi` : `✅ ${x.name} blokdan chiqarildi`); render(); } else el.disabled = false; break; }
    case 'blocklist': { const L = (MYR().blocks || []).map(user).filter(Boolean);
      sheet(`<h2>🚫 Bloklanganlar · ${L.length}</h2><p class="muted" style="margin:-6px 0 10px">Ular sizga shaxsiy xabar yoza olmaydi</p>${L.length ? `<div class="card" style="padding:4px 16px">${L.map(x => `<div class="li">${avatar(x, 42)}<span style="flex:1;min-width:0"><b>${esc(x.name)}</b><span class="muted" style="display:block">@${esc(x.u)}</span></span><button class="btn ghost" style="height:36px;font-size:13px;border-radius:999px" data-act="block" data-id="${x.id}" data-v="0">Blokdan chiqarish</button></div>`).join('')}</div>` : '<div class="card muted" style="text-align:center">Hech kim bloklanmagan</div>'}`); break; }
    /* 📇 Kontaktga saqlash (o'zingiz bergan nom faqat sizga ko'rinadi) */
    case 'contact': { const x = user(+id); if (!x) break; const cur = (MYR().contacts || {})[x.id] || '';
      sheet(`<h2>${cur ? '📇 Kontaktni tahrirlash' : '👤 Kontaktga saqlash'}</h2><p class="muted" style="margin:-6px 0 12px">Bu nomni faqat siz ko‘rasiz. Chatlarda, lentada va qidiruvda shu nom chiqadi.</p>
        <div class="li" style="padding:0 0 12px">${avatar(x, 44)}<span style="min-width:0"><b>${esc(x.rname || x.name)}</b><span class="muted" style="display:block">@${esc(x.u)} · asl ismi</span></span></div>
        <div class="field"><label for="ct-name">Kontakt nomi</label><input class="inp" id="ct-name" maxlength="40" autocomplete="off" value="${esc(cur || x.rname || x.name)}" placeholder="Masalan: Aziz (sinfdosh)"></div>
        <button class="btn acc full" style="margin-top:12px" data-act="ctsave" data-id="${x.id}">Saqlash</button>${cur ? `<button class="btn ghost full" style="margin-top:8px;color:var(--danger)" data-act="ctdel" data-id="${x.id}">Kontaktdan o‘chirish</button>` : ''}`);
      setTimeout(() => { const i = $('#ct-name'); if (i) { i.focus(); i.select(); } }, 60); break; }
    case 'ctsave': case 'ctdel': { const x = user(+id); if (!x) break; const nm = act === 'ctdel' ? '' : (($('#ct-name') || {}).value || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      if (act === 'ctsave' && !nm) { toast('Nom yozing', true); break; } el.disabled = true;
      const r = await server({ t: 'contact', user: x.id, name: nm });
      if (r && r.ok) { const M = DB.my = { blocks: [], blockedBy: [], contacts: {}, ...(DB.my || {}) }; M.contacts = { ...(M.contacts || {}) }; if (nm) M.contacts[x.id] = nm; else delete M.contacts[x.id];
        applyContacts(); save(); closeSheet(); toast(nm ? '📇 Kontakt saqlandi' : 'Kontaktdan o‘chirildi'); render(); } else el.disabled = false; break; }
    case 'contacts': { const C = MYR().contacts || {}, L = Object.keys(C).map(k => user(+k)).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
      sheet(`<h2>📇 Kontaktlarim · ${L.length}</h2><p class="muted" style="margin:-6px 0 10px">Odamlarga o‘zingiz bergan nomlar. Faqat siz ko‘rasiz.</p>${L.length ? `<div class="card" style="padding:4px 16px">${L.map(x => `<div class="li"><a href="/@${esc(x.u)}" data-link class="row" style="flex:1;min-width:0;text-decoration:none;gap:10px">${avatar(x, 42)}<span style="min-width:0"><b>${esc(x.name)}</b><span class="muted" style="display:block">${esc(x.rname)} · @${esc(x.u)}</span></span></a><button class="btn ghost" style="height:36px;font-size:13px;border-radius:999px" data-act="contact" data-id="${x.id}">Tahrirlash</button></div>`).join('')}</div>` : '<div class="card muted" style="text-align:center">Hali kontakt yo‘q. Profildagi 👤+ tugmasi bilan saqlang.</div>'}`); break; }
    case 'invite': { const m0 = me(); if (!m0) break; const n = m0.inv || 0, done = n >= INV_GOAL, pct = Math.min(100, Math.round(n / INV_GOAL * 100)), link = location.origin + '/?ref=' + m0.u;
      sheet(`<div class="inv"><div class="inv-top">💌</div><h3 style="margin:6px 0 4px">Do‘stlarni taklif qiling</h3>
        <p class="muted" style="margin:0 0 14px">Havolangiz orqali <b>${INV_GOAL} ta</b> do‘stingiz ro‘yxatdan o‘tsa: <b>🎖 Elchi</b> nishoni + <b>1 hafta ✦ Lahzam+ bepul</b>!</p>
        <div class="inv-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${INV_GOAL}" aria-valuenow="${Math.min(n, INV_GOAL)}"><i style="width:${pct}%"></i></div>
        <div class="row" style="justify-content:space-between;margin:8px 0 14px"><span class="muted">Taklif qilganlaringiz</span><b>${n} / ${INV_GOAL}${done ? ' · 🎖 Elchi' : ''}</b></div>
        <div class="inv-link"><span>${esc(link.replace(/^https?:\/\//, ''))}</span></div>
        <div class="row" style="gap:8px;margin-top:12px"><button class="btn acc" style="flex:1" data-act="invshare">📤 Ulashish</button><button class="btn" style="flex:1" data-act="invcopy">🔗 Nusxalash</button></div></div>`); break; }
    case 'invcopy': case 'invshare': { const m0 = me(); if (!m0) break; const url = location.origin + '/?ref=' + m0.u, txt = 'Lahzam — Lahza hammamizni birlashtiradi! Men bilan qo‘shil 👋';
      try { if (act === 'invshare' && navigator.share) await navigator.share({ title: 'Lahzam', text: txt, url }); else { await navigator.clipboard.writeText(url); toast('🔗 Havola nusxalandi'); } } catch (err) {} break; }
    case 'sharelahzam': { const url = location.origin + (me() ? '/?ref=' + me().u : ''); try { if (navigator.share) await navigator.share({ title: 'Lahzam', text: 'Lahzam — Lahza hammamizni birlashtiradi! Qo‘shil:', url }); else { await navigator.clipboard.writeText(url); toast('Havola nusxalandi 💌'); } } catch (err) {} break; }
    case 'lbtab': LB_TAB = el.dataset.v; render(); break;
    case 'delupdate': {
      if (!isAdmin() || !confirmInline(el, 'O‘chirilsinmi? Yana bosing')) break;
      const r = await api('updates', { method: 'DELETE', body: { id: +id } });
      if (r.status === 401) { ADM.verified = false; render(); break; }
      if (!r.ok) { toast('O‘chirib bo‘lmadi', true); break; }
      UPD.list = UPD.list.filter(x => x.id !== +id); toast('O‘chirildi'); render(); break;
    }
    case 'qtop': sheet(qTopSheet()); break;
    case 'shareg': { const url = el.dataset.text, t = `👥 “${el.dataset.n}” guruhiga qo‘shiling — Lahzam`; if (navigator.share) { try { await navigator.share({ title: t, text: t, url }); } catch (e) {} } else { try { await navigator.clipboard.writeText(url); toast('Havola nusxalandi 📋'); } catch (e) { toast(url); } } break; }
    case 'lvshoot': { const f = lvInput(); f.removeAttribute('capture'); f.click(); break; }
    case 'lvsend': { if (!LV_IMG) return; el.disabled = true; el.textContent = 'Yuklanmoqda…'; const rt = LV_RETAKE; const r = await server({ t: 'lvpost', img: LV_IMG, cap: ($('#lv-cap') || {}).value || '', retake: rt || undefined }); if (r.ok && rt) { LV_RETAKE = false; LV_RETAKEN = true; }
      if (r.ok) { LV_IMG = null; closeSheet(); toast(rt ? '🔁 Lahza yangilandi' : r.late ? `⏰ ${r.late} daqiqa kechikib joylandi. Endi hammanikini ko‘ra olasiz!` : '⚡ O‘z vaqtida! Endi hammanikini ko‘ra olasiz'); } else { el.disabled = false; el.textContent = 'Joylash'; } break; }
    case 'lvview': { const p = ((DB.lv && DB.lv.posts) || []).find(x => x.id === el.dataset.id); if (!p) return; const w = user(p.uid), own = p.uid === me().id;
      sheet(`<div class="row" style="gap:10px;margin-bottom:10px">${avatar(w, 40)}<span style="flex:1;min-width:0"><b>${NM(w)}</b><span class="muted" style="display:block">${clock(p.t)} · ${p.late ? `⏰ ${p.late} daqiqa kechikdi` : '⚡ O‘z vaqtida'}</span></span></div>
        <img src="${esc(p.img)}" alt="${esc(w.name)} lahzasi" style="width:100%;border-radius:18px;display:block">${p.cap ? `<p style="margin:10px 2px 0">${esc(p.cap)}</p>` : ''}
        ${(() => { const L = p.likes || [], on = L.includes(me().id); return `<button class="lv-like${on ? ' on' : ''}" data-act="lvlike" data-id="${p.id}" aria-pressed="${on}" aria-label="Yoqtirish">${I.heart(on)}<b>${L.length}</b>${own ? '<span class="muted">yoqtirdi</span>' : ''}</button>`; })()}
        ${own || isAdmin() ? `<button class="btn ghost full" style="margin-top:12px;color:var(--danger)" data-act="lvdel" data-id="${p.id}">O‘chirish</button>` : ''}<button class="btn ghost full" style="margin-top:8px" data-act="close-sheet-btn">Yopish</button>`); break; }
    case 'avview': lbOpen(el, el.dataset.src); break;
    case 'copyimg': lbMenu(false); copyImg(el.dataset.src); break;
    case 'm-saveimg': { const m = DB.chats.find(x => x.id === el.dataset.c).msgs.find(x => x.id === el.dataset.m); ctxClose(); if (m && m.img) saveImg(m.img); break; }
    case 'saveimg': saveImg(el.dataset.src, el.closest('.lb-m') ? null : el); lbMenu(false); break;
    case 'm-copyimg': { const m = DB.chats.find(x => x.id === el.dataset.c).msgs.find(x => x.id === el.dataset.m); closeSheet(); ctxClose(); if (m && m.img) copyImg(m.img); break; }
    case 'gphotodel': { if (!confirm('Guruh rasmini olib tashlaysizmi?')) break; const r = await server({ t: 'gphoto', chat: id, photo: null }, 'Olib tashlandi'); if (r.ok) sync(true); break; }
    case 'lvlike': {
      const p = ((DB.lv && DB.lv.posts) || []).find(x => x.id === el.dataset.id); if (!p) break; p.likes = p.likes || [];
      const i = p.likes.indexOf(u.id); if (i >= 0) p.likes.splice(i, 1); else { p.likes.push(u.id); navigator.vibrate && navigator.vibrate(10); }
      const on = i < 0; el.classList.toggle('on', on); el.setAttribute('aria-pressed', on); el.querySelector('b').textContent = p.likes.length; el.querySelector('svg') && (el.querySelector('svg').outerHTML = I.heart(on));
      const r = await server({ t: 'lvlike', id: p.id }); if (r.ok && r.n != null) el.querySelector('b').textContent = r.n; break;
    }
    case 'lvdel': { const r = await server({ t: 'lvdel', id: el.dataset.id }, 'O‘chirildi'); if (r.ok) closeSheet(); break; }
    case 'rlwipe': sheet(`<h2>🧹 Barcha reelslar o‘chirilsinmi?</h2><p class="muted" style="margin:-4px 0 12px">Hamma foydalanuvchilarning reellari, ularning izohlari, layklari va videolari butunlay o‘chadi. Buni qaytarib bo‘lmaydi.</p><label class="stack" style="gap:6px"><span class="muted" style="font-size:14px">Tasdiqlash uchun <b>HAMMASI</b> deb yozing</span><input id="rlw-in" class="inp" autocomplete="off" placeholder="HAMMASI"></label><button class="btn full" style="margin-top:12px;background:#E5484D;color:#fff" data-act="rlwipego">Ha, hammasini o‘chirish</button>`); break;
    case 'rlwipego': { const v = (($('#rlw-in') || {}).value || '').trim().toUpperCase(); if (v !== 'HAMMASI') { toast('Tasdiqlash uchun HAMMASI deb yozing', true); break; } el.disabled = true; el.textContent = 'O‘chirilmoqda…'; const r = await api('act', { method: 'POST', body: { t: 'rwipe', sure: 'HAMMASI' } }); el.disabled = false; if (r.ok) { closeSheet(); try { caches.delete('lahzam-reels'); localStorage.removeItem('lz_rl_feed'); } catch (er) {} toast(`🧹 ${r.n} ta reel bazadan o‘chirildi. Endi fayllarini tekshiring`); rlScan(); } else { el.textContent = 'Ha, hammasini o‘chirish'; toast(r.message || 'O‘chirib bo‘lmadi', true); } break; }
    case 'rlscan': rlScan(); break;
    case 'rlpurge': rlPurge(el); break;
    case 'maint': { const on = !!el.dataset.on; el.disabled = true; const r = await server({ t: 'maint', on, text: ($('#mt-t') || {}).value || '' }, on ? '🛠 Texnik rejim yoqildi' : '✅ Sayt hamma uchun ochildi'); el.disabled = false; if (r.ok) { setMaint(r.maint); render(); } break; }
    case 'maintlogin': go('/musoojon'); break;
    case 'vpnretry': if (SESSION) { await sync(true); if (document.getElementById('vpnblock')) toast('VPN hali yoqilgan ko‘rinadi', true); } else vpnScreen(false); break;
    case 'qall': sheet(qSheet()); break;
    case 'hometab': HOMETAB = id; render(); break;
    case 'sughide': { let h = []; try { h = JSON.parse(localStorage.getItem('lahzam_sug_hide') || '[]'); } catch (err) {} h.push(+id); try { localStorage.setItem('lahzam_sug_hide', JSON.stringify(h.slice(-200))); } catch (err) {} render(); break; }
    case 'tagfollow': { if (!SESSION) return go('/kirish'); const cur = SESSION.tags || [], on = cur.includes(id); SESSION.tags = on ? cur.filter(x => x !== id) : [...cur, id]; render(); toast(on ? 'Teg kuzatilmaydi' : `🏷 #${id} kuzatilmoqda — bosh sahifada “Teglarim”da chiqadi`);
      const r = await api('act', { method: 'POST', body: { t: 'tagfollow', tag: id } }); if (r.ok) SESSION.tags = r.tags; else { SESSION.tags = cur; toast(r.message || 'Bo‘lmadi', true); render(); } break; }
    case 'pvote': { if (!u) return go('/kirish'); const p = P(); if (!p || !p.poll) break; const i = +el.dataset.i, had = p.poll.opts[i].v.includes(u.id);
      p.poll.opts.forEach(o => { const j = o.v.indexOf(u.id); if (j > -1) o.v.splice(j, 1); }); if (!had) p.poll.opts[i].v.push(u.id);
      navigator.vibrate && navigator.vibrate(10); render(); server({ t: 'pvote', post: id, opt: i }); break; }
    case 'cmppoll': { CMP.poll = CMP.poll ? null : { q: '', opts: ['', ''] }; cmpRefresh(); break; }
    case 'ppadd': { CMP.poll.q = $('#pp-q').value; CMP.poll.opts = [...document.querySelectorAll('.pp-o')].map(x => x.value); CMP.poll.opts.push(''); cmpRefresh(); break; }
    case 'cmpunquote': CMP.quote = null; cmpRefresh(); break;
    case 'quotepost': { closeSheet(); CMP.quote = id; closeCompose(); openCompose(); break; }
    case 'cmpsched': { if (CMP.at) { CMP.at = null; cmpRefresh(); break; } const d = new Date(Date.now() + 3600e3); const v = new Date(d.getTime() - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 16);
      sheet(`<h2>⏰ Postni rejalashtirish</h2><form class="stack" data-form="psched"><input class="inp" type="datetime-local" id="ps-at" value="${v}" required><p class="muted" style="margin:0;font-size:13px">Post shu vaqtda hammaga ko‘rinadi. Ungacha faqat siz ko‘rasiz.</p><button class="btn acc full">Tanlash</button></form>`); break; }
    case 'proflink': { const url = location.origin + '/@' + u.u;
      sheet(`<h2>🔗 Profil havolangiz</h2><div class="plink" style="--pc:${u.color || '#FF5A1F'}">${avatar(u, 64)}<b>${esc(u.name)}</b><span>@${esc(u.u)}</span><code>${esc(url.replace(/^https?:\/\//, ''))}</code></div>
        <div class="stack" style="gap:8px;margin-top:12px"><button class="btn acc full" data-act="copy" data-text="${esc(url)}">📋 Havolani nusxalash</button><button class="btn ghost full" data-act="shareprof">📤 Ulashish</button>
        <p class="muted" style="margin:0;font-size:13px;text-align:center">Instagram, Telegram bio yoki istalgan joyga qo‘ying: bosgan odam profilingizni ko‘radi va Lahzam’ga qo‘shiladi ✨</p></div>`); break; }
    case 'shareprof': { const url = location.origin + '/@' + u.u; try { if (navigator.share) await navigator.share({ title: u.name + ' · Lahzam', text: 'Meni Lahzam’da kuzating 👋', url }); else { await navigator.clipboard.writeText(url); toast('Havola nusxalandi 💌'); } } catch (err) {} break; }
    case 'anopen': { const a = el.closest('.an-m'); if (!a) break; a.classList.add('an-open'); const t = a.querySelector('.an-f textarea'); t && t.focus(); break; }
    case 'mute': { const c = DB.chats.find(x => x.id === id); if (!c) break; c.muted = !c.muted; if (el.closest('.sheet')) closeSheet(); render(); toast(c.muted ? '🔕 Bildirishnomalar o‘chirildi' : '🔔 Bildirishnomalar yoqildi'); server({ t: 'mute', chat: id, on: c.muted }); break; }
    case 'lzopen': { LZ.q = lzGroups(); LZ.ui = Math.max(0, LZ.q.findIndex(g => g.uid === +id || String(g.uid) === id)); const g = LZ.q[LZ.ui]; LZ.pi = Math.max(0, g ? g.ps.findIndex(p => !LZ.seen.has(p.id)) : 0); lzShow(); break; }
    case 'lznext': lzNext(); break;
    case 'lzprev': lzPrev(); break;
    case 'lzclose': lzClose(); break;
    case 'lzgo': lzClose(); go(el.dataset.href); break;
    case 'lzlike': { const p = DB.posts.find(x => x.id === id); if (!p) break; const i = p.likes.indexOf(u.id); if (i >= 0) p.likes.splice(i, 1); else { p.likes.push(u.id); navigator.vibrate && navigator.vibrate(15); } el.className = 'lz-like' + (i < 0 ? ' on' : ''); el.textContent = `${i < 0 ? '❤️' : '🤍'} ${p.likes.length || ''}`; server({ t: 'like', post: id }); break; }
    case 'lzadd': {
      { const lim = u.star ? 8 : 1, n = DB.posts.filter(p => p.uid === u.id && p.lahza && now() - p.t < DAY).length;
        if (n >= lim) { if (u.star) toast('Bugun 8 ta Lahza joyladingiz — ertaga yana ✨', true); else sheet(`<h2>⏳ Bugungi Lahza joylandi</h2><p class="muted" style="margin:0 0 14px">Oddiy akkauntda kuniga <b>1 ta</b> Lahza joylash mumkin. ✦ Lahzam+ a’zolari kuniga <b>8 tagacha</b> Lahza joylaydi.</p><a href="/plus" data-link class="btn acc full">✦ Lahzam+ haqida</a><button class="btn ghost full" style="margin-top:8px" data-act="close-sheet-btn">Keyinroq</button>`); break; } } openCompose(ta => { const lz = $('#post-lahza'); if (lz && !lz.checked) { lz.checked = true; lz.dispatchEvent(new Event('change', { bubbles: true })); } ta.placeholder = '⏳ 24 soatlik lahzangizni yozing yoki rasm qo‘shing…'; }); break; }
    case 'glbtab': GLB.tab = id; render(); break;
    case 'glbgame': GLB.g = id; render(); break;
    case 'qedit': if (!isAdmin()) { toast('🔐 Avval admin sirli frazasini kiriting, keyin ✏️ ni qayta bosing'); go('/musoojon'); break; }
      sheet(`<h2>Kun savolini o‘zgartirish ✏️</h2><form class="stack" data-form="qset"><textarea class="inp" id="qs-t" maxlength="160" style="height:110px;padding:12px 16px" placeholder="Bugungi savol…">${esc(qText())}</textarea><p class="muted" style="margin:0;font-size:13px">Faqat bugungi savol o‘zgaradi. Bo‘sh qoldirsangiz, avtomatik savol qaytadi.</p><button class="btn full">Saqlash</button></form>`); break;
    case 'qlike': { const a = (DB.daily || []).find(x => x.id === el.dataset.id); if (a) { a.liked = !a.liked; a.likes = (a.likes || 0) + (a.liked ? 1 : -1);
        // 👆 v1.86.2: faqat yurakcha va son o'zgaradi — oyna qayta chizilmaydi
        el.classList.toggle('on', !!a.liked); el.innerHTML = I.heart(a.liked) + (a.likes || ''); if (el.animate) el.animate([{ scale: .8 }, { scale: 1.12 }, { scale: 1 }], { duration: 320, easing: 'cubic-bezier(.3,1.6,.5,1)' }); save(); }
      QUIET_UNTIL = Date.now() + 5000; api('act', { method: 'POST', body: { t: 'qlike', id: el.dataset.id } }); break; }
    case 'qdel': { DB.daily = (DB.daily || []).filter(x => x.id !== el.dataset.id); closeSheet(); render(); server({ t: 'qdel', id: el.dataset.id }); break; }
    case 'cd-ins': { const ta = $('#post-text'); if (!ta) break; const v = el.dataset.v, pre = ta.value && !/\s$/.test(ta.value) ? ' ' : ''; ta.value += pre + v; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); ta.dispatchEvent(new Event('input', { bubbles: true })); break; }
    case 'postimg-x': POSTIMG = POSTIMG2; POSTIMG2 = null; $('#post-prev').innerHTML = pprevHtml(); break;
    case 'postimg2-x': POSTIMG2 = null; $('#post-prev').innerHTML = pprevHtml(); break;
    case 'viewpimg': { const p = P(); if (p && p.img) { const src = el.dataset.n === '2' && p.img2 ? p.img2 : p.img; lbOpen(el, src); } break; }
    case 'follist': {
      const pid = +id, isFl = el.dataset.v === 'fl', ids = isFl ? followers(pid) : following(pid), who = user(pid);
      const list = ids.map(user).filter(x => x && !x.ghost && !x.blocked);
      sheet(`<h2>${isFl ? 'Kuzatuvchilar' : 'Kuzatmoqda'} · ${list.length}</h2><p class="muted" style="margin:-6px 0 10px">@${esc(who.u)}</p><div class="card" style="padding:4px 16px">${list.map(x => `<div class="li"><a href="/@${esc(x.u)}" data-link class="row" style="flex:1;text-decoration:none;min-width:0">${avatar(x, 42)}<span style="min-width:0"><b>${esc(x.name)}</b>${founderPill(x)}<span class="muted" style="display:block">@${esc(x.u)}</span></span></a>${u && isFl && pid === u.id ? `<button class="btn ghost" style="height:36px;font-size:13px;border-radius:999px" data-act="rmfol" data-id="${x.id}">Olib tashlash</button>` : u && x.id !== u.id && !x.system ? `<button class="btn ${isFollowing(u.id, x.id) ? 'ghost' : 'ink'}" style="height:36px;font-size:13px;border-radius:999px" data-act="follow" data-id="${x.id}">${isFollowing(u.id, x.id) ? 'Kuzatilmoqda' : 'Kuzatish'}</button>` : ''}</div>`).join('') || `<p class="muted">${isFl ? 'Hali hech kim kuzatmayapti.' : 'Hali hech kimni kuzatmayapti.'}</p>`}</div>`);
      break;
    }
    case 'replyto': { const p = P(), r = p && p.replies.find(x => x.id === el.dataset.r); if (!r) break; const keep = $('#reply-text')?.value || ''; RTO = { post: p.id, id: r.id, uid: r.uid, text: r.text }; render(); const t = $('#reply-text'); if (t) { if (keep) t.value = keep; t.focus(); cmtGrow(t); } break; } // ⚡ darhol klaviatura ochiladi
    case 'replyto-x': { const keep = $('#reply-text')?.value || ''; RTO = null; render(); const t = $('#reply-text'); if (t) { t.value = keep; t.focus(); cmtGrow(t); } break; }
    case 'jumpr': { const t = document.getElementById('r-' + el.dataset.r); if (t) { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); t.classList.add('flash'); setTimeout(() => t.classList.remove('flash'), 1400); } return; }
    case 'boost': { closeSheet(); const r = await server({ t: 'boost', id }, '🚀 Post 1 soat Ochiq maydon tepasida turadi'); break; }
    case 'vanish': { const c = DB.chats.find(x => x.id === id); if (!c) break; if (!u.star) { closeSheet(); go('/plus'); toast('Yo‘qoladigan xabarlar ✦ Lahzam+ a’zolari uchun'); break; } closeSheet(); c.vanish = !c.vanish; render(); server({ t: 'vanish', chat: c.id, on: c.vanish }, c.vanish ? '⏳ Yangi xabarlar 24 soatdan keyin o‘chadi' : 'Yo‘qoladigan xabarlar o‘chirildi'); break; }
    case 'acc': { if (!u.star) break; try { localStorage.setItem('lz_acc', el.dataset.v); } catch (e) {} const y = scrollY; render(); scrollTo(0, y); break; }
    case 'cbg': { if (!u.star) break; try { localStorage.setItem('lz_cbg', el.dataset.v); } catch (e) {} const y = scrollY; render(); scrollTo(0, y); break; }
    case 'phjump': { const t = document.getElementById(el.dataset.id); if (t) { t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); t.classList.remove('hl-flash'); void t.offsetWidth; t.classList.add('hl-flash'); setTimeout(() => t.classList.remove('hl-flash'), 1600); } break; }
    case 'plusgo': { const to = el.dataset.to, me1 = me();
      const T = { gifts: ['/sovgalar', '.g-banner.plus'], acc: ['/plus', '#set-acc'], cbg: ['/plus', '#set-cbg'], nametag: ['/plus', '#set-nametag'], cover: ['/plus', '#set-cover'], gonly: ['/sozlamalar/akkaunt', '#set-gonly'], hide: ['/plus', '#set-hide'], chun: ['/plus', '#set-chun'], stats: ['/plus', '#set-stats'],
        post: ['/', '.home-new', '✍️ Post yozing: 1500 belgi va 2 ta rasm'], lahza: ['/', '.lz-ring, .lv-card', '⏳ Kuniga 8 tagacha Lahza'], lv: ['/', '.lv-card', '🔁 Lahza vaqtida “Qayta olish” tugmasi chiqadi'], boost: ['/', '.card[data-post] [data-act="postmenu"]', '🚀 Postingizning ⋯ menyusida “Boost”'],
        stk: ['/shaxsiy', '.dock [href="/shaxsiy"], .side [href="/shaxsiy"]', '😎 Chatda 🎨 tugmasini bosing: pastda Lahzam+ stikerlari'], vanish: ['/shaxsiy', '.dock [href="/shaxsiy"], .side [href="/shaxsiy"]', '⏳ Shaxsiy chatni oching: tepadagi ⏳ tugmasi'],
        bio: ['/@' + me1.u, '[data-act="editprofile"], .pmain p', '🔗 Profilni tahrirlab bio’ga havola yozing'], acc2: ['/', '.dock .dk-me, .top-av', '👥 Profil tugmasini bosib turing (kompyuterda o‘ng tugma)'] }[to];
      if (!T) break; const [path, sel, msg] = T; if (to === 'boost') { const mine = DB.posts.find(p => p.uid === me1.id && alive(p) && !p.lahza); if (!mine) { go('/'); toast('🚀 Avval post joylang, keyin ⋯ menyusidan Boost', false); break; } }
      go(path); if (msg) toast(msg); hlFlash(sel, to === 'boost' ? me1.id : null); break; }
    case 'dmwarnx': { try { localStorage.setItem('lz_dmwarn_off', '1'); } catch (e) {} const w = el.closest('.dm-warn'); if (w) w.remove(); break; }
    case 'lvarchview': { const x = LVA && LVA.list.find(y => y.id === +id); if (!x) break; const d = new Date(x.d + 'T00:00:00Z'); sheet(`<img src="${esc(x.img)}" alt="Lahza" style="width:100%;max-height:65vh;object-fit:cover;border-radius:18px;display:block"><h2 style="padding:12px 0 0">${d.getUTCDate()}-${UZ_MON[d.getUTCMonth()].toLowerCase()}, ${d.getUTCFullYear()}</h2>${x.cap ? `<p style="margin:6px 0 0">${esc(x.cap)}</p>` : ''}<p class="muted" style="margin:6px 0 0">${x.late ? `⏰ ${x.late} daqiqa kechikib` : '⚡ O‘z vaqtida'}${x.likes ? ` · ❤️ ${x.likes} ta yoqtirish` : ''}</p>`); break; }
    case 'bdoff': { try { localStorage.setItem('lz_bd_off', new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10)); } catch (e) {} const b = el.closest('.bd-ban'); if (b) b.remove(); break; }
    case 'bdwish': { const x = user(+id); if (!x) break; const ex = DB.chats.find(c => c.type === 'dm' && c.members.includes(u.id) && c.members.includes(x.id) && c.members.length === 2); if (ex) go('/c/' + ex.id); else go('/@' + x.u); setTimeout(() => { const i = $('#msg-in'); if (i && !i.value) { i.value = `🎂 Tug‘ilgan kuningiz muborak, ${String(x.name || x.u).split(' ')[0]}! Alloh umringizni barakali qilsin 🤲`; i.focus(); } else if (!ex) toast('Profilidan “Xabar yozish” orqali tabriklang 🎉'); }, 400); break; }
    case 'updnow': updGo(); break;
    case 'updlater': { const pr = document.getElementById('upd-pr'); if (pr) pr.remove(); updAuto(60); toast('1 daqiqadan keyin avtomatik yangilanadi ✨'); break; }
    case 'pwchange': { const has = SESSION && SESSION.hasPassword; sheet(`<h2>🔑 ${has ? 'Parolni almashtirish' : 'Parol qo‘yish'}</h2><form class="stack" data-form="pwchange" style="gap:10px">${has ? '<div class="field"><label for="pw-old">Hozirgi parol</label><input class="inp" id="pw-old" type="password" required autocomplete="current-password"></div>' : ''}<div class="field"><label for="pw-new">Yangi parol</label><input class="inp" id="pw-new" type="password" required minlength="6" autocomplete="new-password"></div><div class="field"><label for="pw-new2">Yangi parol (yana bir marta)</label><input class="inp" id="pw-new2" type="password" required minlength="6" autocomplete="new-password"></div><div class="hint bad" id="pw-hint2"></div><button class="btn acc full">Saqlash</button></form>`); break; }
    case 'gonly': { if (!u.star && !(SESSION && SESSION.googleOnly)) { go('/plus'); toast('Bu himoya ✦ Lahzam+ a’zolari uchun'); break; } const on = !(SESSION && SESSION.googleOnly); if (on && !confirm('Endi bu akkauntga faqat Google (Gmail) orqali kiriladi. Username va parol bilan kirish o‘chadi. Davom etamizmi?')) break; const r = await api('auth/me', { method: 'POST', body: { op: 'gonly', on } }); if (r.user) { SESSION = r.user; DB.sess = SESSION; toast(on ? '🔒 Endi faqat Gmail bilan kiriladi' : 'Username va parol bilan kirish yana yoqildi'); const y = scrollY; render(); scrollTo(0, y); } else toast(r.message || 'Bajarilmadi', true); break; }
    case 'giftshop': { if (!GSHOP) loadShop(); giftShopSheet(id, el.dataset.m); break; }
    case 'giftown': { giftOwnSheet(+el.dataset.u, id); break; }
    case 'giftsendask': { sheet(`<h2>🎁 Do‘stga jo‘natish</h2><form class="stack" data-form="giftsend" data-id="${id}" style="gap:10px"><div class="field"><label for="gs-to">Do‘stingizning username’i</label><input class="inp" id="gs-to" required maxlength="30" placeholder="@username" autocomplete="off"></div><p class="muted" style="margin:0;font-size:13px">Jo‘natilgan sovg‘ani qaytarib bo‘lmaydi. 3-jo‘natishdan keyin sovg‘a oxirgi egasida umrbod qoladi.</p><button class="btn acc full">Jo‘natish</button></form>`); setTimeout(() => { const i = $('#gs-to'); if (i) i.focus(); }, 50); break; }
    case 'giftgive': { const k = $('#gg-k').value, mm = $('#gg-m').value, to = $('#gg-to').value.trim(); if (!to) { toast('Username yozing', true); break; } const r = await api('act', { method: 'POST', body: { t: 'giftgive', kind: k, model: mm, to } }); toast(r.ok ? `🎁 ${GIFTS[k].n} #${r.serial} berildi · ${som(r.price)}` : (r.message || 'Bajarilmadi'), !r.ok); if (r.ok) { $('#gg-to').value = ''; GSHOP = null; Object.keys(GOWN).forEach(x => delete GOWN[x]); } break; }
    case 'close-sheet-btn': closeSheet(); break;
    case 'accswitch': accSwitch(); break;
    case 'accadd': {
      if (!u.star) { sheet(`<div style="text-align:center"><div style="font-size:46px">⭐</div><h2 style="padding:0">Siz Lahzam+ a’zosi emassiz</h2><p class="muted" style="margin:0 0 16px">Ikkinchi akkaunt qo‘shish va ular orasida bir bosishda o‘tish — ✦ Lahzam+ a’zolari uchun.</p><a href="/plus" data-link class="btn acc full">✦ Lahzam+ haqida</a></div>`); break; }
      const r = await api('auth/me', { method: 'POST', body: { op: 'stash' } });
      if (!r.ok) { toast(r.message || 'Bo‘lmadi', true); break; }
      closeSheet(); try { sessionStorage.setItem('lz_adding', u.u); localStorage.setItem('lahzam_noauto', '1'); window.google && google.accounts && google.accounts.id.disableAutoSelect(); } catch (err) {}
      ADM = { checked: false, configured: false, verified: false }; adoptSession(null); AUTH = { step: 'start' }; save(); go('/kirish'); toast('Ikkinchi akkauntga kiring 👤'); break;
    }
    case 'accback': { try { sessionStorage.removeItem('lz_adding'); } catch (err) {} accSwitch(); break; }
  }
  save();
});
function confirmInline(el, msg) { if (el.dataset.sure) return true; el.dataset.sure = '1'; el.textContent = msg; setTimeout(() => delete el.dataset.sure, 4000); return false; }
function loadQR(url) {
  const drawQR = () => { const q = window.qrcode(0, 'M'); q.addData(url); q.make(); const box = $('#qr-box'); if (box) box.innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }).replace('<svg', '<svg style="width:220px;height:220px" role="img" aria-label="Profil QR kodi"'); };
  if (window.qrcode) return drawQR();
  const s = document.createElement('script'); s.src = '/qrcode.js?v=1'; // 🔒 o'zimizning serverdan (CDN'siz)
  s.onload = drawQR; s.onerror = () => { const b = $('#qr-box'); if (b) b.textContent = 'QR kodni yuklab bo‘lmadi. Havolani nusxalang.'; };
  document.head.appendChild(s);
}

document.addEventListener('submit', async e => {
  const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault();
  const kind = f.dataset.form, u = me();
  if (kind === 'pwchange') {
    const o = $('#pw-old'), n1 = $('#pw-new').value, n2 = $('#pw-new2').value, h = $('#pw-hint2');
    if (n1.length < 6) { h.textContent = 'Kamida 6 belgi'; return; } if (n1 !== n2) { h.textContent = 'Ikkala parol bir xil emas'; return; }
    const r = await api('auth/me', { method: 'POST', body: { op: 'passwd', old: o ? o.value : '', new: n1 } });
    if (!r.ok) { h.textContent = r.message || 'Bajarilmadi'; return; }
    if (SESSION) SESSION.hasPassword = true; closeSheet(); toast('🔑 Parol saqlandi'); return;
  }
  if (kind === 'giftsend') {
    const to = $('#gs-to').value.trim().replace(/^@/, ''), btn = f.querySelector('button.btn'); if (!to) return;
    btn.disabled = true; const r = await api('act', { method: 'POST', body: { t: 'giftsend', id: +f.dataset.id, to } }); btn.disabled = false;
    if (!r.ok) { toast(r.message || 'Jo‘natib bo‘lmadi', true); return; }
    closeSheet(); toast(`🎁 Sovg‘a @${to} ga jo‘natildi`); if (u) delete GOWN[u.id]; const y = scrollY; render(); scrollTo(0, y); return;
  }
  if (kind === 'phrase') {
    const ph1 = $('#ph1').value, ph2 = $('#ph2') ? $('#ph2').value : undefined, btn = f.querySelector('button.btn');
    if (ph2 !== undefined && ph1 !== ph2) { $('#ph-hint').textContent = 'Ikkala fraza bir xil emas'; return; }
    btn.disabled = true;
    const r = await api('admin/2fa', { method: 'POST', body: { phrase: ph1, confirm: ph2 } });
    btn.disabled = false;
    if (!r.ok) { $('#ph-hint').textContent = r.message || 'Bo‘lmadi'; $('#ph1').value = ''; return; }
    ADM = { checked: true, configured: true, verified: true }; render(); toast('Admin panel ochildi 🔓'); return;
  }
  if (kind === 'poll') {
    const c = DB.chats.find(x => x.id === f.dataset.id); if (!c || !c.members.includes(u.id)) return;
    const q = $('#pq').value.trim(), opts = [...f.querySelectorAll('.po')].map(i => i.value.trim()).filter(Boolean);
    if (!q || opts.length < 2) { toast('Savol va kamida 2 ta variant yozing', true); return; }
    if (!guard('msg', q)) return save();
    c.msgs.push({ id: 'tmp' + uid(), tmp: true, uid: u.id, text: '', poll: { q, opts: opts.map(t => ({ t, v: [] })) }, t: now(), reacts: {} });
    closeSheet(); render(); server({ t: 'msg', chat: c.id, poll: { q, opts } }); return;
  }
  if (kind === 'update') {
    const btn = f.querySelector('button.btn'); btn.disabled = true;
    const r = await api('updates', { method: 'POST', body: { title: $('#up-t').value, body: $('#up-b').value } });
    btn.disabled = false;
    if (r.status === 401) { ADM.verified = false; go('/musoojon'); return; }
    if (!r.update) { toast(r.message || 'E‘lon qilib bo‘lmadi', true); return; }
    UPD.list = [r.update, ...(UPD.list || [])]; render(); toast('E‘lon qilindi 🎉'); return;
  }
  if (kind === 'auun') { if ($('#su-btn').disabled) return; AUTH.un = $('#un').value.trim(); AUTH.step = 'name'; render(); return; }
  if (kind === 'signup') {
    const nm = $('#nm').value.trim(), h = $('#su-hint'), btn = $('#su-btn'); if (!nm) { h.textContent = 'Ismingizni yozing'; $('#nm').focus(); return; }
    AUTH.name = nm; btn.disabled = true; btn.textContent = 'Ochilmoqda…'; const ph = AUTH.photo;
    const r = await api('auth/signup', { method: 'POST', body: { ticket: AUTH.ticket, username: AUTH.un, name: nm, ref: lsG('lz_ref') || undefined } });
    if (!r.user) { btn.disabled = false; btn.textContent = 'Davom etish'; if (r.error === 'ticket') { AUTH = { step: 'start' }; render(); toast(r.message, true); return; } if (r.error === 'username' || r.error === 'taken') { AUTH.step = 'username'; render(); toast(r.message, true); return; } h.textContent = r.message || 'Akkaunt ochilmadi, qayta urinib ko‘ring'; return; }
    adoptSession(r.user); AUTH = { step: 'start' }; try { sessionStorage.setItem('lz_wel', '1'); localStorage.removeItem('lz_ref'); } catch (e) {}
    save(); go('/'); try { sessionStorage.removeItem('lz_from'); } catch (e) {}
    if (ph) { const q = await api('auth/me', { method: 'PATCH', body: { photo: ph } }); if (q.user) { SESSION = { ...SESSION, ...q.user }; DB.sess = SESSION; } }
    sync(true); return;
  }
  if (kind === 'editpost') {
    const p = DB.posts.find(x => x.id === f.dataset.id || x.id === 'p' + f.dataset.id), t = $('#ep-t').value.trim(); if (!p || (!t && !p.img && !p.poll)) return toast('Matn bo‘sh bo‘lmasin', true);
    if (t.length > LIMIT.post) return toast(`Ko‘pi bilan ${LIMIT.post} belgi`, true);
    const r = await server({ t: 'editpost', post: p.id, body: t }, 'Saqlandi ✅'); if (r.ok) { p.text = t; p.edited = true; closeSheet(); render(); } return;
  }
  if (kind === 'tnew') {
    const game = (f.querySelector('input[name=tg]:checked') || {}).value, mins = +(f.querySelector('input[name=tm]:checked') || {}).value;
    const r = await server({ t: 'tstart', chat: f.dataset.id, game, mins }, 'Turnir boshlandi! 🏁'); if (r.ok) { closeSheet(); await syncNow(); render(); } return;
  }
  if (kind === 'ansend' || kind === 'anans') {
    const t = f.querySelector('textarea'), v = t.value.trim(), id = +f.dataset.id, bt = f.querySelector('.an-go'), sh = f.closest('.sheet'); if (v.length < (kind === 'ansend' ? 2 : 1)) { t.focus(); return toast('Avval yozing'); }
    if (bt.disabled) return; bt.disabled = true;
    const r = await api('act', { method: 'POST', body: kind === 'ansend' ? { t: kind, to: id, text: v } : { t: kind, id, text: v } }); bt.disabled = false;
    if (!r.ok) return toast(r.message || 'Yuborilmadi, qayta urinib ko‘ring', true);
    t.value = ''; t.blur();
    if (kind === 'ansend') { AN.at = 0; if (sh) closeSheet(); toast('Anonim yuborildi 🎭'); if (route()[0] === 'anon') anLoad(true); return; }
    const m = (AN.inn || []).find(x => x.id === id); if (m) { m.a = v; m.nw = undefined; } delete AN.qa[u.id]; anPaint(); toast('Javob profilingizda chiqdi'); return;
  }
  if (kind === 'qans') {
    const v = ((f.querySelector('input,textarea') || {}).value || '').trim(); if (v.length < 2) return toast('Javob juda qisqa');
    DB.daily = [{ id: 'qtmp', uid: u.id, text: v, t: now(), likes: 0 }, ...(DB.daily || [])]; if (f.closest('.sheet')) closeSheet(); render();
    server({ t: 'qans', text: v }).then(r => { if (!r || !r.ok) return; if (r.up) streakPop(r.streak, r.lost); else toast('Javobingiz yangilandi ✨'); }); return;
  }
  if (kind === 'qset') {
    const v = $('#qs-t').value.trim(); if (v && v.length < 5) return toast('Savol juda qisqa');
    if (v && v !== qText() && (DB.daily || []).length && !confirm(`Savol o‘zgarsa, bugungi ${DB.daily.length} ta javob o‘chadi. Davom etamizmi?`)) return;
    const changed = v !== qText(); DB.dq = v || null; if (changed && v) DB.daily = []; closeSheet(); render();
    server({ t: 'qset', text: v }).then(r => { if (r && r.ok) { toast(r.cleared ? `Kun savoli yangilandi ✨ ${r.cleared} ta eski javob o‘chirildi` : 'Kun savoli yangilandi ✨'); sync(); } }); return;
  }
  if (kind === 'psched') {
    const t = new Date($('#ps-at').value).getTime(); if (!(t > now() + 60e3)) return toast('Kamida 1 daqiqa keyingi vaqtni tanlang', true);
    CMP.at = t; closeSheet(); cmpRefresh(); return;
  }
  if (kind === 'sched') {
    const c = DB.chats.find(x => x.id === f.dataset.id), text = $('#sc-t').value.trim(), ts = new Date($('#sc-d').value).getTime(), h = $('#sc-h');
    if (!c || !text) return; if (!(ts > Date.now() + 50e3)) { h.textContent = '❌ Kelajakdagi vaqtni tanlang'; return; }
    const r = await api('act', { method: 'POST', body: { t: 'msg', chat: c.id, body: text, at: ts } });
    if (!r.ok) { h.textContent = '❌ ' + (r.message || 'Bo‘lmadi'); return; }
    closeSheet(); const mi = $('#msg-in'); if (mi) mi.value = ''; toast(`⏰ ${clock(ts)} da yuboriladi`); await syncNow(); render(); return;
  }
  if (kind === 'chun') {
    const v = $('#cu').value.trim().toLowerCase(), h = $('#cu-h'); if (v === me().u) { closeSheet(); return; }
    const [msg, ok] = checkUsername(v, true); if (!ok) { h.textContent = '❌ ' + msg; h.className = 'hint bad shake'; return; }
    const r = await patchMe({ username: v }); if (r.user) { closeSheet(); toast(`Endi siz @${v} ✅`); go('/@' + v); } else { h.textContent = '❌ ' + (r.message || 'Bo‘lmadi'); h.className = 'hint bad shake'; }
    return;
  }
  if (kind === 'delme') {
    const h = $('#dm-h'), v = $('#dm-c').value.trim().toLowerCase(); h.classList.remove('shake');
    if (v !== me().u) { h.textContent = '❌ Username mos kelmadi'; void h.offsetWidth; h.classList.add('shake'); return; }
    const r = await api('act', { method: 'POST', body: { t: 'deleteme', confirm: v } });
    if (!r.ok) { h.textContent = '❌ ' + (r.message || 'O‘chirib bo‘lmadi'); void h.offsetWidth; h.classList.add('shake'); return; }
    try { localStorage.setItem('lahzam_noauto', '1'); } catch (e) {}
    $('#modal-root').innerHTML = ''; adoptSession(null); AUTH = { step: 'start' }; save(); try { localStorage.removeItem('lz_last'); } catch (e) {} go('/kirish'); toast('Akkauntingiz o‘chirildi. Xayr 👋'); return;
  }
  if (kind === 'login') {
    const btn = f.querySelector('button.btn.acc, button[type=submit], button:not([type=button])'), hint = $('#li-hint'), old = btn && btn.textContent;
    if (btn) { btn.disabled = true; btn.textContent = 'Tekshirilmoqda…'; } hint.classList.remove('shake');
    const r = await api('auth/login', { method: 'POST', body: { username: $('#lu').value.trim().toLowerCase().replace(/^@/, ''), password: $('#lp').value } });
    if (btn) { btn.disabled = false; btn.textContent = old; }
    if (r.error === 'blocked') { toast('Xatolik yuz berdi', true); return; }
    if (!r.user) {
      // har safar xato bo'lganda yozuv silkinadi: foydalanuvchi sayt qotib qolgan deb o'ylamasin
      hint.textContent = '❌ ' + (r.message || 'Kirib bo‘lmadi'); void hint.offsetWidth; hint.classList.add('shake');
      $('#lp').classList.add('inp-bad'); $('#lp').select(); if (navigator.vibrate) navigator.vibrate(120); return;
    }
    closeSheet(); adoptSession(r.user); AUTH = { step: 'start' }; save(); go(afterLogin()); sync(true);
    return;
  }
  if (kind === 'post') {
    const ta = $('#post-text'), text = ta.value, img = POSTIMG, img2 = img && u.star ? POSTIMG2 : null;
    let poll = null;
    if (CMP.poll) { const q = $('#pp-q').value.trim(), opts = [...document.querySelectorAll('.pp-o')].map(x => x.value.trim()).filter(Boolean); if (!q || opts.length < 2) return toast('So‘rovnomaga savol va kamida 2 variant yozing', true); poll = { q, opts }; }
    const quote = CMP.quote, at = CMP.at;
    if (/(^|[^\w])@everyone(?![\w])/i.test(text) && !(u.star || isOwnerSession())) return toast('📣 @everyone faqat ✦ Lahzam+ a’zolari uchun', true);
    const V = !img && !poll ? POSTVID : null;
    if (!guard('post', text.trim() || (img ? 'rasm' : '') || (V ? 'video' : '') || (poll ? poll.q : '') || (quote ? 'iqtibos' : ''))) return save();
    if (V) { // 🎬 video: kartada darhol ko'rinadi, ustida yuklanish halqasi; tayyor bo'lgach post serverga yoziladi
      const lahza = $('#post-lahza').checked, tmp = { id: 'tmp' + uid(), uid: u.id, text: text.trim(), t: now(), lahza, likes: [], views: 1, seen: true, replies: [], video: { u: V.meta.url, local: true, k: .02, w: V.meta.w, h: V.meta.h, m: V.mute ? 1 : undefined } };
      DB.posts.unshift(tmp); ta.value = ''; try { localStorage.removeItem('lz_d:p'); } catch (er) {} POSTVID = null; CMP.quote = null; CMP.at = null; closeCompose(); if (route()[0] !== 'home') go('/'); else render();
      const card = () => document.querySelector(`[data-post="${tmp.id}"] .pv-up`), onP = (k) => { tmp.video.k = k; const c = card(); if (c) { ringSet(c, k); const b = c.querySelector('b'); if (b) b.textContent = Math.round(k * 100) + '%'; } };
      try { const video = await postVidPrepare(V, onP); onP(.99); const r = await server({ t: 'post', body: tmp.text, lahza, video, quote: quote || undefined }, 'Joylandi ✅'); if (!r.ok) { DB.posts = DB.posts.filter(x => x !== tmp); render(); } }
      catch (er) { DB.posts = DB.posts.filter(x => x !== tmp); render(); toast(er.message || 'Video yuklanmadi', true); }
      return;
    }
    const lahza = $('#post-lahza').checked, tmp = { id: 'tmp' + uid(), uid: u.id, text: text.trim(), img, img2: img2 || undefined, t: at || now(), lahza, likes: [], views: 1, seen: true, replies: [], quote: quote || undefined, sched: at || undefined, poll: poll ? { q: poll.q, opts: poll.opts.map(t => ({ t, v: [] })) } : undefined };
    DB.posts.unshift(tmp); ta.value = ''; try { localStorage.removeItem('lz_d:p'); } catch (e) {} POSTIMG = null; POSTIMG2 = null; CMP.poll = null; CMP.quote = null; CMP.at = null; closeCompose(); if (route()[0] !== 'home') go('/'); else render(); toast(at ? '⏰ Rejalashtirildi' : img ? 'Rasm yuklanmoqda…' : 'Joylandi ✅');
    const r = await server({ t: 'post', body: tmp.text, lahza, img, img2: img2 || undefined, dim: (img && CDIM.get(img)) || undefined, poll, quote, at }, img ? 'Joylandi ✅' : '');
    if (!r.ok) { DB.posts = DB.posts.filter(x => x !== tmp); render(); }
    return;
  }
  if (kind === 'reply') {
    const p = DB.posts.find(x => x.id === f.dataset.id), ta = $('#reply-text'), text = ta.value; if (!p) return;
    if (!guard('reply', text)) return save();
    const parent = RTO && RTO.post === p.id ? RTO.id : undefined; RTO = null;
    p.replies.push({ id: 'tmp' + uid(), uid: u.id, text: text.trim(), t: now(), parent });
    render(); const nt = $('#reply-text'); if (nt) { nt.focus(); cmtGrow(nt); } // ⚡ klaviatura yopilmaydi — ketma-ket yozish tez
    const last = p.replies[p.replies.length - 1], el2 = last && document.getElementById('r-' + last.id); if (el2) el2.scrollIntoView({ block: 'center' });
    server({ t: 'reply', post: p.id, body: text.trim(), parent }); return;
  }
  if (kind === 'msg') {
    const c = DB.chats.find(x => x.id === f.dataset.id), inp = $('#msg-in'), text = inp.value; if (!c) return;
    if (CH.edit) {
      const m = c.msgs.find(x => x.id === CH.edit); CH.edit = null;
      if (m && m.uid === u.id && text.trim() && text.trim().length <= LIMIT.msg && m.text !== text.trim()) { m.text = text.trim(); m.edited = true; server({ t: 'edit', msg: m.id, body: m.text }, 'Tahrirlandi'); }
      render(); return;
    }
    if (CH.pimg) return sendChatImg(CH.pimg, f);
    if (!c.members.includes(u.id)) { toast('Yozish uchun guruhga qo‘shiling', true); return; }
    if (!guard('msg', text)) return save();
    if (c.type === 'group' && /(^|[^\w])@everyone(?![\w])/i.test(text) && !(u.star || isOwnerSession())) { toast('📣 @everyone faqat ✦ Lahzam+ a’zolari uchun', true); return; }
    const isXo = /@xo(?!\w)/i.test(text), game = !isXo && /@(flappy|tetris|2048|mines)(?!\w)/i.test(text), replyTo = CH.reply && !String(CH.reply).startsWith('tmp') ? CH.reply : null;
    c.msgs.push({ id: 'tmp' + uid(), tmp: true, uid: u.id, text: text.trim(), t: now(), reacts: {}, game, ...(isXo ? { xo: { x: u.id, o: null, b: '.........', t: 'x', w: null } } : {}), ...(replyTo ? { replyTo } : {}) });
    CH.reply = null; inp.value = '';
    // ⌨️ sahifa qayta chizilmaydi: klaviatura yopilib-ochilmaydi, ekran sakramaydi
    { const cb = f.querySelector('.cbar'); if (cb) cb.remove(); } CH.botLast = c.msgs[c.msgs.length - 1].id; CH.un = 0; MSG_BOT = true; growMsg(inp); softRender(); scrollTo(0, document.body.scrollHeight); inp.focus({ preventScroll: true }); save();
    server({ t: 'msg', chat: c.id, body: text.trim(), replyTo }); return;
  }
  if (kind === 'profile') {
    const tg = u; if (!tg) return;
    const name = $('#pn').value.trim() || tg.name, bio = $('#pb').value.replace(/\n{2,}/g, '\n').trim();
    { const bp = bio !== (tg.bio || '') && bioProblem(bio), h = $('#pb-h'); if (bp) { h.textContent = '❌ ' + bp; h.classList.remove('shake'); void h.offsetWidth; h.classList.add('shake'); return; } }
    const c = f.querySelector('input[name=pc]:checked'), color = c ? c.value : tg.color;
    const btn = f.querySelector('button.btn.acc'); btn.disabled = true; btn.textContent = 'Saqlanmoqda…';
    const bdd = $('#bd-d').value, bdm = $('#bd-m').value;
    if (!!bdd !== !!bdm) { toast('Tug‘ilgan kun uchun kun va oyni birga tanlang', true); btn.disabled = false; btn.textContent = 'Saqlash'; return; }
    if (bdd && new Date(Date.UTC(2024, bdm - 1, bdd)).getUTCMonth() !== bdm - 1) { toast('Bunday sana yo‘q', true); btn.disabled = false; btn.textContent = 'Saqlash'; return; }
    const bd = bdd ? bdm + '-' + bdd : null;
    const links = [...f.querySelectorAll('.pl-r')].map(w => ({ t: w.querySelector('.pl-t').value.trim(), u: w.querySelector('.pl-u').value.trim() })).filter(l => l.u || l.t);
    if (links.some(l => !l.u)) { toast('Havola manzilini ham yozing', true); btn.disabled = false; btn.textContent = 'Saqlash'; return; }
    const body = { name, bio, color, bday: bd, links }; if (PHOTO !== undefined) body.photo = PHOTO || null;
    const r = await api('auth/me', { method: 'PATCH', body });
    if (!r.user) { btn.disabled = false; btn.textContent = 'Saqlash'; toast(r.message || 'Saqlab bo‘lmadi', true); return; }
    SESSION = r.user; DB.sess = SESSION;
    Object.assign(tg, { name, bio, color, bd: bd || undefined }); if (PHOTO !== undefined) tg.photo = PHOTO || null;
    PHOTO = undefined;
    tg.links = links.map(l => ({ t: l.t || l.u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0], u: /^https?:/i.test(l.u) ? l.u : 'https://' + l.u }));
    closeSheet(); render(); toast('Saqlandi ✅'); sync(true); return;
  }
  if (kind === 'group') {
    const name = $('#gn').value.trim(); if (!name) return;
    const btn = f.querySelector('button.btn.acc'); btn.disabled = true;
    const r = await server({ t: 'group', name, desc: $('#gd').value.trim(), cat: $('#gc').value, access: f.querySelector('.seg .on').dataset.v });
    btn.disabled = false;
    if (r.chat) { closeSheet(); await syncNow(() => hasChat(r.chat)); go('/c/' + r.chat); }
    return;
  }
});

let POSTIMG = null, POSTIMG2 = null; // postga tanlangan rasm(lar) (siqilgan); 2-rasm ✦ Lahzam+
const pprevHtml = () => POSTIMG ? `<div class="pprev-row"><div class="pprev"><img src="${POSTIMG}" alt="Tanlangan rasm"><button type="button" data-act="postimg-x" aria-label="Rasmni olib tashlash">✕</button></div>${POSTIMG2 ? `<div class="pprev"><img src="${POSTIMG2}" alt="2-rasm"><button type="button" data-act="postimg2-x" aria-label="2-rasmni olib tashlash">✕</button></div>` : me() && me().star ? '<label class="pprev-add ic" aria-label="Yana rasm qo‘shish"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><input type="file" id="post-img2" accept="image/*" class="sr"></label>' : ''}</div>` : '';


/* 📷 Chatga rasm yuborish — fayl tanlash uchun (Ctrl+V va sudrab tashlash esa avval qo'yadi, keyin yuboriladi) */
async function sendChatImage(file, f) {
  f = f || ($('#img-file') && $('#img-file').form); if (!file || !f) return;
  if (!/^image\//.test(file.type)) { toast('Faqat rasm tashlash mumkin', true); return; }
  let img; try { img = await compressImage(file); } catch (err) { toast('Rasmni ochib bo‘lmadi', true); return; }
  return sendChatImg(img, f);
}
async function sendChatImg(img, f) {
  const c = DB.chats.find(x => x.id === f.dataset.id), u = me(), inp = $('#msg-in'), cap = inp ? inp.value.trim() : ''; if (!c || !u || !img) return;
  if (!c.members.includes(u.id)) { toast('Yozish uchun guruhga qo‘shiling', true); return; }
  if (!guard('msg', cap || 'rasm')) return save();
  CH.pimg = null;
  const replyTo = CH.reply && !String(CH.reply).startsWith('tmp') ? CH.reply : null;
  const tmp = { id: 'tmp' + uid(), tmp: true, uid: u.id, text: cap, img, t: now(), reacts: {} }; c.msgs.push(tmp);
  CH.reply = null; if (inp) inp.value = ''; render();
  imgUpStart(c, tmp, { t: 'msg', chat: c.id, img, body: cap, replyTo }); // 📤 xira rasm ustida halqa: haqiqiy yuklanish foizi
}
/* 📋 Ctrl+V / sudrab tashlangan rasm chatda darhol yuborilmaydi: yozish maydoni ustida ko'rinadi, izoh yozib «Yuborish» bosiladi */
const cimgHtml = () => `<div class="cimg" id="cimg"><img src="${CH.pimg}" alt="Qo‘yilgan rasm"><span><b>Rasm tayyor</b><em>Izoh yozing va yuboring</em></span><button type="button" data-act="cimg-x" aria-label="Rasmni olib tashlash">✕</button></div>`;
async function stageChatImage(file) {
  if (!file || !/^image\//.test(file.type)) { toast('Faqat rasm tashlash mumkin', true); return; }
  if (CH.edit) { toast('Avval tahrirlashni tugating', true); return; }
  let img; try { img = await compressImage(file); } catch (err) { toast('Rasmni ochib bo‘lmadi', true); return; }
  CH.pimg = img;
  const f = $('#img-file') && $('#img-file').form; if (!f) return;
  const old = $('#cimg'), row = f.querySelector('.cin-row'), tmp = document.createElement('div'); tmp.innerHTML = cimgHtml();
  if (old) old.replaceWith(tmp.firstChild); else if (row) row.before(tmp.firstChild);
  const inp = $('#msg-in'); if (inp) { inp.focus(); growMsg(inp); }
}
/* ✍️ Post oynasiga rasm (Ctrl+V / sudrab tashlash) */
async function setPostImage(file) {
  if (!file || !/^image\//.test(file.type)) return false;
  try { const d = await compressImage(file); if (POSTIMG && me() && me().star && !POSTIMG2) POSTIMG2 = d; else POSTIMG = d; } catch (err) { toast('Rasmni ochib bo‘lmadi', true); return true; }
  const pv = $('#post-prev'); if (pv) pv.innerHTML = pprevHtml(); toast('Rasm qo‘shildi 🖼'); return true;
}
const imgFiles = dt => dt ? [...(dt.files && dt.files.length ? dt.files : [])].concat([...(dt.items || [])].filter(i => i.kind === 'file' && !(dt.files && dt.files.length)).map(i => i.getAsFile()).filter(Boolean)).filter(f => /^image\//.test(f.type)) : [];
const imgTarget = () => $('#post-img') ? 'post' : ($('#img-file') && $('#img-file').form) ? 'chat' : '';
async function takeImages(files) {
  const t = imgTarget(); if (!t || !files.length) return false;
  if (t === 'post') { for (const f of files.slice(0, 2)) await setPostImage(f); return true; }
  if (files.length > 1) toast('Bittadan rasm qo‘yiladi — birinchisi olindi');
  await stageChatImage(files[0]); return true;
}
// 📋 Ctrl+V / ⌘V: chatda yoki post oynasida rasm bo'lsa — darhol qo'yiladi (matn odatdagidek qo'yiladi)
document.addEventListener('paste', e => { const fs = imgFiles(e.clipboardData); if (!fs.length || !imgTarget()) return; e.preventDefault(); takeImages(fs); });
// 🖱 Drag & drop: rasmni chat yoki post oynasi ustiga sudrab tashlang
{ let dd = 0;
  const hasFiles = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
  const show = on => { let o = $('#drop-ov'); if (on && !o) { o = document.createElement('div'); o.id = 'drop-ov'; o.innerHTML = '<div><b>🖼</b><span>Rasmni shu yerga tashlang</span><small>' + (imgTarget() === 'post' ? 'Postga qo‘shiladi' : 'Yozish maydoniga qo‘yiladi') + '</small></div>'; document.body.appendChild(o); } if (!on && o) o.remove(); };
  document.addEventListener('dragenter', e => { if (!hasFiles(e) || !imgTarget()) return; e.preventDefault(); dd++; show(true); });
  document.addEventListener('dragover', e => { if (!hasFiles(e) || !imgTarget()) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
  document.addEventListener('dragleave', e => { if (!hasFiles(e)) return; dd = Math.max(0, dd - 1); if (!dd) show(false); });
  document.addEventListener('drop', e => { if (!hasFiles(e)) return; dd = 0; show(false); if (!imgTarget()) return; e.preventDefault(); const fs = imgFiles(e.dataTransfer); if (!fs.length) { toast('Faqat rasm tashlash mumkin', true); return; } takeImages(fs); });
}
/* ⬇️ Rasmni telefonga saqlash: Android/kompyuter — yuklab olish (galereyada chiqadi), iPhone — «Rasmni saqlash» oynasi */
const ivRow = src => `<div class="iv-row"><button class="btn acc" data-act="saveimg" data-src="${esc(src)}">${GI('dl')} Saqlash</button><button class="btn ghost" data-act="copyimg" data-src="${esc(src)}">Nusxa olish</button></div>`;
async function imgBlob(u) {
  const get = async x => { const r = await fetch(x, { mode: 'cors', credentials: /^\/|^https:\/\/app\.lahzam\.uz/.test(x) ? 'include' : 'omit' }); if (!r.ok) throw new Error('http'); return r.blob(); };
  try { return await get(u); } catch (e) { if (/^https:\/\//.test(u)) return get('/api/img?src=' + encodeURIComponent(u)); throw e; }
}
async function saveBlob(b, name, msg) {
  const f = new File([b], name, { type: b.type || 'image/jpeg' });
  if (IOS && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e && e.name === 'AbortError') throw e; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000);
  toast(msg || '⬇️ Rasm saqlandi');
}
const imgName = b => 'lahzam-' + new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '') + ({ 'image/png': '.png', 'image/webp': '.webp' }[b.type] || '.jpg');
async function saveImg(src, btn) {
  if (!src) return; if (btn) btn.disabled = true;
  try { const b = await imgBlob(src); await saveBlob(b, imgName(b)); } catch (e) { if (!e || e.name !== 'AbortError') toast('Rasmni saqlab bo‘lmadi', true); }
  if (btn) btn.disabled = false;
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
  const i = document.createElement('textarea'); i.value = t; i.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(i); i.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} i.remove(); return ok;
}
/* 📸 Juft lahza: ikki do'st bittadan rasm oladi. Ikkinchisi olmaguncha birinchisining rasmi yopiq, keyin ikkalasi bitta kartada ochiladi */
const JL = { to: null, img: null }, JLQ = 'Hozir nima qilyapsan?';
function jlCard(c, m) {
  const u = me(), J = m.jl, A = user(J.a) || { name: '?' }, B = J.b && user(J.b), f = x => esc(String((x || {}).name || '?').split(' ')[0]);
  const side = (src, who, wait) => `<span class="jl-s">${src ? `<img src="${esc(src)}" alt="${who} rasmi" decoding="async">` : `<span class="jl-w">${wait}</span>`}<em>${who}</em></span>`;
  const mineA = J.a === u.id, open = !!J.b;
  const lock = `${GI('cam', 26)}<small>Yopiq</small>`, plus = `${GI('cam', 26)}<small>${mineA ? 'Kutilmoqda…' : 'Siz'}</small>`;
  return `<div class="jl${open ? ' open' : ''}"><b class="jl-q">${esc(m.text || JLQ)}</b><${open ? `button class="jl-p" data-act="jlopen" data-c="${c.id}" data-m="${m.id}" aria-label="Juft lahzani ochish"` : 'div class="jl-p"'}>${side(J.ia, f(A), lock)}${side(J.ib, open ? f(B) : mineA ? 'Do‘stingiz' : 'Siz', plus)}</${open ? 'button' : 'div'}>
    ${open ? `<button class="btn acc full" data-act="jlsave" data-c="${c.id}" data-m="${m.id}">${GI('dl', 18)} Yuklab olish</button>${J.pid || (J.a !== u.id && J.b !== u.id) ? '' : `<button class="btn ghost full" data-act="jlopen" data-c="${c.id}" data-m="${m.id}">${J.pr && J.pr !== u.id ? 'Lentaga qo‘yilsinmi?' : J.pr ? 'Rozilik kutilmoqda' : 'Birga lentaga qo‘yish'}</button>`}` : mineA || m.tmp || !c.members.includes(u.id) ? '' : `<button class="btn acc full" data-act="jlans" data-c="${c.id}" data-m="${m.id}">Rasmga olib ochish</button>`}</div>`;
}
function jlPick() { const u = me(), L = []; DB.chats.filter(d => d.type === 'dm' && !isSaved(d) && d.members.includes(u.id) && d.msgs.length).sort((a, b) => b.msgs.at(-1).t - a.msgs.at(-1).t).forEach(d => { const o = peer(d, u); if (o) L.push(o); }); gpCand(null).forEach(x => { if (!L.some(y => y.id === x.id)) L.push(x); });
  const R = L.filter(o => !o.system && !iBlocked(o.id) && !blockedMe(o.id)).slice(0, 60);
  sheet(`<h2>Kim bilan?</h2><p class="muted" style="margin-top:-6px">Rasmga olasiz, do‘stingiz ham olguncha u yopiq turadi. Keyin ikkalasi birga ochiladi.</p>${R.length ? `<div class="gpa-l">${R.map(o => `<button class="gp-m" data-act="jlto" data-u="${o.id}">${avatar(o, 42)}<span class="gp-t"><b>${esc(o.name)}</b><i class="${o.on ? 'on' : ''}">${seenText(o)}</i></span>${GI('cam')}</button>`).join('')}</div>` : '<p class="muted">Avval biror do‘stingizga xabar yozing, keyin u shu yerda chiqadi.</p>'}`); }
function jlShoot(to) { JL.to = to; camOpen(url => { JL.img = url; jlPreview(); }); }
/* 📸 Ilova ichidagi kamera: telefon kamera ilovasiga o'tmaydi (Android sahifani yopib, rasm yo'qolmasin).
   Old/orqa kamera, galereyadan tanlash. Kamera ochilmasa, sababi va galereya tugmasi chiqadi. */
const CAM = { st: null, face: 'environment', cb: null };
const CAM_ICO = { x: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', flip: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><path d="M9 13a3 3 0 0 1 5.2-2M15 13a3 3 0 0 1-5.2 2"/><path d="M14.5 9.5l-.3 1.6 1.6.2M9.5 16.5l.3-1.6-1.6-.2"/></svg>', gal: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/></svg>' };
function camOpen(cb) {
  CAM.cb = cb; const old = $('#cam'); if (old) old.remove(); closeSheet();
  const o = document.createElement('div'); o.id = 'cam'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Kamera');
  o.innerHTML = `<video playsinline webkit-playsinline muted autoplay></video><div class="cam-msg" hidden></div><div class="cam-top"><button type="button" class="cam-b" data-act="camx" aria-label="Yopish">${CAM_ICO.x}</button></div><div class="cam-bot"><button type="button" class="cam-b" data-act="camgal" aria-label="Galereyadan tanlash">${CAM_ICO.gal}</button><button type="button" class="cam-shot" data-act="camshot" aria-label="Suratga olish"><i></i></button><button type="button" class="cam-b" data-act="camflip" aria-label="Old yoki orqa kamera">${CAM_ICO.flip}</button></div>`;
  document.body.appendChild(o); document.body.style.overflow = 'hidden';
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return camErr('Bu brauzer kamerani ochmaydi.', '');
  camStart();
}
async function camStart() {
  camStopTracks(); const o = $('#cam'); if (!o) return; o.classList.add('ld'); PICK_AT = Date.now();
  try {
    let st; try { st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: CAM.face }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false }); }
    catch (e) { if (e && (e.name === 'OverconstrainedError' || e.name === 'NotReadableError')) st = await navigator.mediaDevices.getUserMedia({ video: true, audio: false }); else throw e; }
    PICK_AT = 0; if (!$('#cam')) { st.getTracks().forEach(t => t.stop()); return; }
    CAM.st = st; const v = o.querySelector('video'); v.srcObject = st; v.classList.toggle('mir', CAM.face === 'user'); await v.play().catch(() => {});
    o.classList.remove('ld'); const m = o.querySelector('.cam-msg'); m.hidden = true;
  } catch (e) {
    PICK_AT = 0; o.classList.remove('ld'); const n = e && e.name, msg = (e && e.message) || '', det = (n || 'Error') + (msg ? ': ' + msg : '');
    if (n === 'NotFoundError') return camErr('Qurilmada kamera topilmadi.', det);
    if (n === 'NotReadableError') return camErr('Kamerani hozir boshqa ilova ishlatyapti. Uni yopib, qayta urinib ko‘ring.', det);
    if (MIC_INAPP) return camErr('Telegram yoki Instagram ichidagi brauzer kamerani bermaydi. Lahzamni Chrome yoki Safari’da oching, yoki rasmni galereyadan tanlang.', det);
    if (/system/i.test(msg)) return camErr(MIC_MOB ? 'Telefon sozlamalarida brauzerga kamera berilmagan: Sozlamalar → Ilovalar → brauzer → Ruxsatlar → Kamera.' : 'Kompyuter sozlamalarida brauzerga kamera berilmagan (Mac: System Settings → Privacy & Security → Camera).', det);
    camErr('Kameraga ruxsat berilmadi. Manzil qatoridagi 🔒 belgisini bosib, Kamera → Ruxsat berish ni tanlang, keyin qayta urinib ko‘ring.', det);
  }
}
function camErr(t, det) { const o = $('#cam'); if (!o) return; const m = o.querySelector('.cam-msg'); m.hidden = false; m.innerHTML = `<b>📷 Kamera ochilmadi</b><p>${esc(t)}</p><div class="cam-mb"><button type="button" class="btn acc" data-act="camgal">Galereyadan tanlash</button><button type="button" class="btn ghost" data-act="camretry">Qayta urinish</button></div>${det ? `<small>Brauzer javobi: ${esc(String(det).slice(0, 120))}</small>` : ''}`; }
function camStopTracks() { if (CAM.st) { CAM.st.getTracks().forEach(t => { try { t.stop(); } catch (e) {} }); CAM.st = null; } }
function camClose() { camStopTracks(); const o = $('#cam'); if (o) { o.classList.add('out'); setTimeout(() => o.remove(), 180); } document.body.style.overflow = ''; }
function camShot() {
  const o = $('#cam'), v = o && o.querySelector('video'); if (!v || !v.videoWidth) return toast('Kamera hali tayyor emas', true);
  const k = Math.min(1, 1080 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
  const g = c.getContext('2d'); if (CAM.face === 'user') { g.translate(c.width, 0); g.scale(-1, 1); } g.drawImage(v, 0, 0, c.width, c.height);
  let q = .78, out = c.toDataURL('image/jpeg', q); while (out.length > 260000 && q > .35) { q -= .1; out = c.toDataURL('image/jpeg', q); }
  try { CDIM.set(out, [c.width, c.height]); } catch (e) {}
  o.classList.add('flash'); navigator.vibrate && navigator.vibrate(12); const cb = CAM.cb; setTimeout(() => { camClose(); cb && cb(out); }, 140);
}
function camGal() {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.className = 'sr'; document.body.appendChild(i);
  i.addEventListener('change', async () => { const f = i.files[0]; i.remove(); if (!f) return; let url; try { url = await compressImage(f); } catch (e) { toast('Rasmni o‘qib bo‘lmadi', true); return; } const cb = CAM.cb; camClose(); cb && cb(url); });
  i.click();
}
function jlPreview() {
  const ans = !!JL.to.msg; sheet(`<h2>Juft lahza</h2><img class="jl-pv" src="${JL.img}" alt="Siz olgan rasm">${ans ? '' : `<label class="fld" style="margin-top:10px">Savolingiz<input id="jl-q" class="inp" maxlength="120" value="${JLQ}"></label>`}<div class="iv-row"><button class="btn acc" data-act="jlsend">${ans ? 'Yuborish va ochish' : 'Yuborish'}</button><button class="btn ghost" data-act="jlretake">Qayta olish</button></div>`);
}
async function jlSend(btn) {
  const to = JL.to, img = JL.img, u = me(); if (!to || !img || !u) return; btn.disabled = true; btn.textContent = 'Yuborilmoqda…';
  const fail = () => { btn.disabled = false; btn.textContent = 'Qayta yuborish'; };
  if (to.msg) { const r = await server({ t: 'jlans', msg: to.msg, img }); if (!r.ok) return fail(); JL.img = null; await syncNow(); closeSheet(); if (route()[0] === 'chat') render(); jlOpen(to.chat, to.msg); return; }
  let cid = to.chat; const q = (($('#jl-q') || {}).value || '').trim() || JLQ;
  if (!cid) { const r = await server({ t: 'dm', user: to.user }); if (!r.ok) return fail(); cid = r.chat; to.chat = cid; }
  const r = await server({ t: 'msg', chat: cid, img, body: q, jl: true }); if (!r.ok) return fail();
  JL.img = null; closeSheet(); await syncNow(() => hasChat(cid)); toast('📸 Yuborildi. Do‘stingiz ham olsa, ikkalasi ochiladi'); if (location.pathname !== '/c/' + cid) go('/c/' + cid); else render();
}
const jlOf = (cid, mid) => { const c = DB.chats.find(x => x.id === cid); return c && c.msgs.find(x => x.id === mid && x.jl && x.jl.b); };
// Lentaga faqat ikkalasi ham rozi bo'lsa chiqadi
function jlFeed(cid, m) {
  const u = me(), J = m.jl; if (!u || (J.a !== u.id && J.b !== u.id)) return ''; const o = user(J.a === u.id ? J.b : J.a) || { name: 'Do‘stingiz' }, f = esc(String(o.name).split(' ')[0]), B = (l, no, c = 'ghost') => `<button class="btn ${c} full jl-f" data-act="jlpost" data-c="${cid}" data-m="${m.id}"${no ? ' data-no="1"' : ''}>${l}</button>`;
  if (J.pid) return `<a class="btn ghost full jl-f" href="/p/${J.pid.slice(1)}" data-link>Lentadagi postni ochish</a>`;
  if (!J.pr) return B('Birga lentaga qo‘yish') + `<p class="muted jl-n">${f} ham rozi bo‘lsa, ikkalangiz nomingizdan chiqadi.</p>`;
  if (J.pr === u.id) return `<p class="muted jl-n">⏳ ${f} rozi bo‘lishi kutilmoqda</p>` + B('Taklifni bekor qilish', 1);
  return `<p class="jl-n"><b>${f}</b> buni ikkalangiz nomingizdan lentaga qo‘ymoqchi. Rasmlarni hamma ko‘radi.</p>` + B('Roziman, qo‘yilsin') + B('Yo‘q', 1);
}
async function jlPost(el) {
  const cid = el.dataset.c, mid = el.dataset.m, no = !!el.dataset.no; el.disabled = true; const r = await server({ t: 'jlpost', msg: mid, no }); el.disabled = false; if (!r.ok) return;
  const m = jlOf(cid, mid); if (m) { if (r.status === 'asked') m.jl.pr = me().id; else if (r.status === 'no') delete m.jl.pr; else if (r.status === 'posted') m.jl.pid = r.id; }
  toast(r.status === 'posted' ? '🤝 Lentaga chiqdi!' : r.status === 'asked' ? 'Taklif yuborildi 🤝' : 'Bekor qilindi'); await syncNow(); if (route()[0] === 'chat') render(); if (r.status === 'no') closeSheet(); else jlOpen(cid, mid);
}
function jlOpen(cid, mid) {
  const m = jlOf(cid, mid); if (!m) return; const J = m.jl, f = x => esc(String((user(x) || {}).name || '?').split(' ')[0]);
  sheet(`<div class="jl-big"><b class="jl-q">${esc(m.text || JLQ)}</b><div class="jl-p">${[[J.ia, J.a], [J.ib, J.b]].map(([s, w]) => `<span class="jl-s"><img src="${esc(s)}" alt="${f(w)} rasmi"><em>${f(w)}</em></span>`).join('')}</div></div><div class="iv-row"><button class="btn acc" data-act="jlsave" data-c="${cid}" data-m="${mid}">${GI('dl')} Yuklab olish</button><button class="btn ghost" data-act="jlshare" data-c="${cid}" data-m="${mid}">Ulashish</button></div>${jlFeed(cid, m)}`);
}
// Instagram/Telegram uchun tayyor rasm: 1080×1350, ikki rasm yonma-yon, pastida ismlar va lahzam.uz
async function jlImage(m) {
  const J = m.jl, [a, b] = await Promise.all([J.ia, J.ib].map(async s => createImageBitmap(await imgBlob(s)))), W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  try { await Promise.all([document.fonts.load('800 60px Unbounded'), document.fonts.load('700 34px Manrope')]); } catch (e) {}
  x.fillStyle = '#0A0A0A'; x.fillRect(0, 0, W, H); const P = 40, g = 16, w = (W - 2 * P - g) / 2, h = 930, y = 190;
  const fit = (t, max, sz, wt, fam) => { do { x.font = `${wt} ${sz}px ${fam}`; sz -= 2; } while (x.measureText(t).width > max && sz > 18); };
  x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; const q = m.text || JLQ; fit(q, W - 2 * P, 54, 800, 'Unbounded, sans-serif'); x.fillText(q, P, 118);
  [[a, P, J.a], [b, P + w + g, J.b]].forEach(([im, px, who]) => {
    x.save(); x.beginPath(); x.roundRect ? x.roundRect(px, y, w, h, 40) : x.rect(px, y, w, h); x.clip(); const k = Math.max(w / im.width, h / im.height), iw = im.width * k, ih = im.height * k; x.drawImage(im, px + (w - iw) / 2, y + (h - ih) / 2, iw, ih); x.restore();
    const n = String((user(who) || {}).name || '?').split(' ')[0]; x.fillStyle = '#fff'; fit(n, w - 20, 40, 800, 'Manrope, sans-serif'); x.fillText(n, px + 6, y + h + 62);
  });
  x.fillStyle = '#8b8b90'; x.font = '700 32px Manrope, sans-serif'; x.fillText(uzDate(m.t), P + 6, H - 52);
  x.textAlign = 'right'; x.fillStyle = '#fff'; x.font = '800 34px Unbounded, sans-serif'; const uz = x.measureText('uz').width; x.fillText('uz', W - P, H - 52); const lw = x.measureText('Lahzam').width; x.fillText('Lahzam', W - P - uz - 20, H - 52); x.fillStyle = '#FF5A1F'; x.beginPath(); x.arc(W - P - uz - 9, H - 57, 6, 0, 7); x.fill();
  return new Promise((ok, no) => cv.toBlob(z => z ? ok(z) : no(new Error('jl')), 'image/jpeg', .93));
}
async function jlOut(el, share) {
  const m = jlOf(el.dataset.c, el.dataset.m); if (!m) return; el.disabled = true;
  try { const b = await jlImage(m), n = 'juft-lahza-' + Date.now() + '.jpg', f = new File([b], n, { type: 'image/jpeg' }); if (share && navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], text: 'Juft lahza — lahzam.uz' }); else await saveBlob(b, n); }
  catch (e) { if (!e || e.name !== 'AbortError') toast('Rasmni tayyorlab bo‘lmadi', true); }
  el.disabled = false;
}

/* 📋 Rasmni nusxalash: buferga PNG qilib yoziladi; bo'lmasa — ulashish yoki yuklab olish */
async function imgPng(src) {
  const get = async u => { const r = await fetch(u, { mode: 'cors', credentials: /^\/|^https:\/\/app\.lahzam\.uz/.test(u) ? 'include' : 'omit' }); if (!r.ok) throw new Error('http'); return r.blob(); };
  let b;
  try { b = await get(src); } catch (e) { if (/^https:\/\//.test(src)) b = await get('/api/img?src=' + encodeURIComponent(src)); else throw e; }
  if (b.type === 'image/png') return b;
  const bm = await createImageBitmap(b), cv = document.createElement('canvas'); cv.width = bm.width; cv.height = bm.height; cv.getContext('2d').drawImage(bm, 0, 0);
  return await new Promise((ok, no) => cv.toBlob(x => x ? ok(x) : no(new Error('png')), 'image/png'));
}
async function copyImg(src) {
  if (!src) return;
  try {
    if (!navigator.clipboard || !window.ClipboardItem) throw new Error('noclip');
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': imgPng(src) })]);
    toast('📋 Rasm nusxalandi — Ctrl+V bilan istalgan joyga qo‘ying');
  } catch (e) {
    try {
      const b = await imgPng(src), f = new File([b], 'lahzam.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'lahzam.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast('Brauzer nusxalashga ruxsat bermadi — rasm yuklab olindi ⬇️');
    } catch (e2) { if (e2 && e2.name === 'AbortError') return; toast('Rasmni nusxalab bo‘lmadi', true); }
  }
}
let PHOTO; // undefined: o'zgarmagan, null: olib tashlandi, string: yangi rasm
document.addEventListener('change', async e => {
  if (e.target.id === 'img-file') {
    const file = e.target.files[0], f = e.target.form; e.target.value = ''; if (!file || !f) return;
    return sendChatImage(file, f);
  }
  if (e.target.id === 'post-vid') { const f = e.target.files[0]; e.target.value = ''; if (f) await postVidPick(f); return; }
  if (e.target.id === 'post-img') {
    const all = [...e.target.files], fs = all.filter(f => /^image\//.test(f.type)), file = fs[0]; e.target.value = ''; if (!file) { if (all.length) toast('Faqat rasm tanlang', true); return; }
    try { POSTIMG = await compressImage(file); POSTVID = null; } catch (err) { toast('Rasmni ochib bo‘lmadi', true); return; }
    if (fs[1] && me() && me().star) { try { POSTIMG2 = await compressImage(fs[1]); } catch (err) {} } // ✦ ikkita rasm bir yo'la tanlansa, ikkalasi ham qo'yiladi
    const pv = $('#post-prev'); if (pv) pv.innerHTML = pprevHtml();
    return;
  }
  if (e.target.id === 'post-img2') {
    const file = e.target.files[0]; e.target.value = ''; if (!file || !/^image\//.test(file.type)) return;
    try { POSTIMG2 = await compressImage(file); } catch (err) { toast('Rasmni ochib bo‘lmadi', true); return; }
    const pv = $('#post-prev'); if (pv) pv.innerHTML = pprevHtml(); return;
  }
  if (e.target.id !== 'ph-file') return;
  const file = e.target.files[0]; if (!file) return;
  if (!/^image\//.test(file.type)) { toast('Faqat rasm fayli tanlang', true); return; }
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    const s = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = 256;
    c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 256, 256);
    PHOTO = c.toDataURL('image/jpeg', 0.82); URL.revokeObjectURL(url);
    const pv = $('#ph-prev'); if (pv) pv.innerHTML = `<span class="av" style="width:64px;height:64px"><img src="${PHOTO}" alt="" style="width:100%;height:100%;object-fit:cover"></span>`;
  };
  img.onerror = () => toast('Rasmni ochib bo‘lmadi', true);
  img.src = url;
});

SESSION = DB.sess || null;
if (!SESSION) { DB.me = null; }
/* ---------- Ilovani o'rnatish (Android, iPhone/iPad, Mac, Windows) ---------- */
const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ANDROID = /Android/i.test(UA), MAC = /Macintosh/.test(UA) && !IOS, INAPP = /Telegram|FBAN|FBAV|Instagram|Line\/|TikTok|Snapchat|wv\)/i.test(UA);
const SAFARI = /Safari/.test(UA) && !/Chrome|CriOS|FxiOS|EdgiOS|Edg\/|OPR|SamsungBrowser/.test(UA), FIREFOX = /Firefox|FxiOS/.test(UA), SAMSUNG = /SamsungBrowser/.test(UA);
const standalone = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: window-controls-overlay)').matches || navigator.standalone === true;
let DEFER = null;
// Android/Chrome: brauzer "o'rnatish mumkin" deganda haqiqiy O'rnatish tugmasi chiqadi
addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); DEFER = e; instFab();
  if (document.querySelector('.inst-sheet')) showInstall(true); else instMaybe();
});
addEventListener('appinstalled', () => { try { localStorage.setItem('lz_and_inst', '1'); } catch (e) {} instDone(); DEFER = null; instFab(); if (document.querySelector('.inst-sheet')) closeSheet(); toast('📲 Lahzam 5 daqiqa ichida bosh ekraningizga avtomatik tushadi', false, 6000); setTimeout(maybeAskPush, 1500); });
let FAB_OFF = false;
// 🤖 Android'da ro'yxatdan o'tgandan keyin sayt o'rniga katta "O'rnatish" ekrani chiqadi — Lahzam ilova sifatida ishlatiladi
const andNeed = () => ANDROID && !standalone() && !!SESSION && route()[0] !== 'auth';
let AND_OK = (() => { try { return sessionStorage.getItem('lz_and_ok') === '1'; } catch (e) { return false; } })();
function andGate() {
  let g = document.getElementById('and-gate');
  if (!andNeed() || AND_OK) { if (g) { g.remove(); document.documentElement.classList.remove('and-on'); } return; }
  const chromeUrl = `intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end`;
  const inst = (() => { try { return localStorage.getItem('lz_and_inst') === '1'; } catch (e) { return false; } })();
  const body = INAPP
    ? `<a class="btn acc full and-big" href="${chromeUrl}">🌐 Chrome’da ochish</a><p class="and-sub">Telegram/Instagram ichidan o‘rnatib bo‘lmaydi. Chrome’da ochilgach, shu yerda <b>O‘rnatish</b> tugmasi chiqadi.</p><button class="btn ghost full" data-act="inst-copy">📋 Havolani nusxalash</button>`
    : DEFER
      ? `<button class="btn acc full and-big" data-act="and-go">📲 O‘rnatish</button><p class="and-sub">Bir bosishda o‘rnatiladi — 1 MB dan ham kichik</p><button class="btn ghost full" data-act="and-skip">Boshlash — saytda davom etish</button>`
      : inst
        ? `<div class="and-ok">✅ O‘rnatish boshlandi!</div><p class="and-sub">Lahzam <b>5 daqiqa ichida</b> bosh ekraningizga avtomatik tushadi. Ungacha saytda davom etavering.</p><button class="btn acc full and-big" data-act="and-skip">🚀 Boshlash</button><a class="btn ghost full" href="/" target="_blank" rel="noopener">📱 Ilova tushgan bo‘lsa — ochish</a>`
        : `<div class="and-wait"><i></i> Tayyorlanmoqda…</div>${installSteps()}<p class="and-sub">Bosh ekraningizda <b>Lahzam</b> belgisi bo‘lsa — o‘shani oching.</p><button class="btn ghost full" data-act="and-skip">🚀 Boshlash — saytda davom etish</button>`;
  const html = `<div class="and-card"><span class="and-logo">${I.logo('#FF5A1F', '#121212', 64)}</span><h1>Lahzam’ni o‘rnating</h1><p class="and-lead">Lahzam — telefon ilovasi. O‘rnating: tez ochiladi, xabarlar telefonga keladi 🔔</p>${body}</div>`;
  if (!g) { g = document.createElement('div'); g.id = 'and-gate'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true'); document.body.appendChild(g); }
  if (g._h !== html) { g._h = html; g.innerHTML = html; }
  document.documentElement.classList.add('and-on');
}
function instFab() {
  andGate();
  let b = document.getElementById('inst-fab');
  if (andNeed() || !DEFER || standalone() || FAB_OFF || route()[0] === 'auth') { if (b) b.remove(); return; }
  if (b) return;
  b = document.createElement('div'); b.id = 'inst-fab';
  b.innerHTML = `<button class="inst-fab-go" data-act="inst-go">📲 Lahzam’ni o‘rnatish</button><button class="inst-fab-x" data-act="inst-fab-x" aria-label="Yopish">✕</button>`;
  document.body.appendChild(b);
}
async function doInstall() {
  if (!DEFER) { showInstall(true); return; }
  const d = DEFER; DEFER = null; instFab(); d.prompt();
  const ch = await d.userChoice.catch(() => ({}));
  if (ch.outcome === 'accepted') { instDone(); try { localStorage.setItem('lz_and_inst', '1'); } catch (e) {} closeSheet(); toast('📲 Lahzam 5 daqiqa ichida bosh ekraningizga avtomatik tushadi', false, 6000); }
  else { instLater(); closeSheet(); toast('1 daqiqadan keyin yana eslatamiz 📲'); }
}
const instKey = 'lahzam_inst_never', INST_LATER = 'lahzam_inst_later';
// Keyinroq: 1 daqiqadan keyin (yoki saytga qayta kirganda) o'rnatish oynasi yana chiqadi. Brauzer o'zi o'rnatishga ruxsat bermaydi — faqat foydalanuvchi bosganda
function instLater() { try { localStorage.setItem(INST_LATER, String(Date.now() + 60e3)); } catch (e) {} }
function instDone() { try { localStorage.setItem(instKey, '1'); } catch (e) {} }
const instSeen = () => { try { return localStorage.getItem(instKey) === '1'; } catch (e) { return true; } };
const stp = (n, html) => `<li><span class="inst-n">${n}</span><span>${html}</span></li>`;
function installSteps() {
  if (DEFER) return `<button class="btn acc full inst-big" data-act="inst-go">📲 O‘rnatish</button><p class="muted" style="text-align:center;margin:8px 0 0">Bir bosishda telefon yoki kompyuteringizga o‘rnatiladi</p>`;
  const shareIco = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';
  if (IOS && INAPP) return `<ol class="inst-steps">${stp(1, 'Bu oyna Telegram/Instagram ichida ochilgan, bu yerdan o‘rnatib bo‘lmaydi')}${stp(2, 'Pastdagi tugma bilan havolani nusxalang')}${stp(3, '<b>Safari</b>’ni ochib, havolani joylashtiring va shu oynani qayta oching')}</ol><button class="btn ghost full" data-act="inst-copy">📋 Havolani nusxalash</button>`;
  if (IOS) return `<ol class="inst-steps">${stp(1, `${/CriOS|EdgiOS|FxiOS/.test(UA) ? 'Manzil qatoridagi' : 'Pastdagi'} <b>Ulashish</b> ${shareIco} tugmasini bosing`)}${stp(2, 'Ro‘yxatni pastga surib, <b>“Bosh ekranga qo‘shish”</b> (Add to Home Screen) ni tanlang')}${stp(3, 'Yuqori o‘ng burchakdagi <b>“Qo‘shish”</b> (Add) ni bosing')}</ol>`;
  if (ANDROID && INAPP) return `<ol class="inst-steps">${stp(1, 'Yuqoridagi <b>⋮</b> menyuni bosing')}${stp(2, '<b>“Brauzerda ochish”</b> (Open in Chrome) ni tanlang')}${stp(3, 'Chrome’da shu oyna yana chiqadi, <b>O‘rnatish</b>ni bosing')}</ol><button class="btn ghost full" data-act="inst-copy">📋 Havolani nusxalash</button>`;
  if (ANDROID && SAMSUNG) return `<ol class="inst-steps">${stp(1, 'Pastdagi <b>☰</b> menyuni bosing')}${stp(2, '<b>“Sahifani qo‘shish”</b> → <b>“Bosh ekran”</b> ni tanlang')}${stp(3, '<b>“Qo‘shish”</b> ni bosing')}</ol>`;
  if (ANDROID && FIREFOX) return `<ol class="inst-steps">${stp(1, 'Yuqoridagi <b>⋮</b> menyuni bosing')}${stp(2, '<b>“O‘rnatish”</b> (Install) ni tanlang')}${stp(3, '<b>“Qo‘shish”</b> ni bosing')}</ol>`;
  if (ANDROID) return `<ol class="inst-steps">${stp(1, 'Yuqori o‘ngdagi <b>⋮</b> menyuni bosing')}${stp(2, '<b>“Ilovani o‘rnatish”</b> yoki <b>“Bosh ekranga qo‘shish”</b> ni tanlang')}${stp(3, '<b>“O‘rnatish”</b> ni bosing')}</ol>`;
  if (MAC && SAFARI) return `<ol class="inst-steps">${stp(1, 'Yuqoridagi menyudan <b>Fayl</b> (File) ni oching')}${stp(2, '<b>“Dock’ga qo‘shish”</b> (Add to Dock) ni tanlang')}${stp(3, '<b>“Qo‘shish”</b> ni bosing. Lahzam Dock’da paydo bo‘ladi')}</ol>`;
  if (FIREFOX) return `<ol class="inst-steps">${stp(1, 'Firefox kompyuterda ilova o‘rnatishni qo‘llamaydi')}${stp(2, 'Lahzam’ni <b>Chrome</b> yoki <b>Edge</b>’da oching')}${stp(3, 'Manzil qatoridagi <b>⊕ O‘rnatish</b> belgisini bosing')}</ol><button class="btn ghost full" data-act="inst-copy">📋 Havolani nusxalash</button>`;
  return `<ol class="inst-steps">${stp(1, 'Manzil qatorining o‘ng tomonidagi <b>⊕ O‘rnatish</b> belgisini bosing')}${stp(2, 'Ko‘rinmasa: <b>⋮</b> menyu → <b>“Lahzam’ni o‘rnatish”</b> (Edge’da: Ilovalar → O‘rnatish)')}${stp(3, '<b>“O‘rnatish”</b> ni bosing')}</ol>`;
}
function showInstall(force) {
  if (andNeed() && !AND_OK) { andGate(); return; } // Android: alohida katta ekran
  if (standalone()) { if (force) toast('Lahzam allaqachon o‘rnatilgan ✅'); return; }
  if (!force && (instSeen() || $('#modal-root').innerHTML)) return;
  const hero = `<div class="inst-hero">${I.logo('#FF5A1F', '#121212', 56)}<div><b>Lahzam’ni o‘rnating</b><span>Telegram kabi alohida ilova: tez ochiladi, xabarlar telefonga keladi 🔔</span></div></div>`;
  if (force) return sheet(`<div class="inst-sheet">${hero}${installSteps()}<button class="btn ghost full" style="margin-top:10px" data-act="inst-close">${DEFER ? 'Keyinroq' : 'Tushunarli'}</button></div>`);
  sheet(`<div class="inst-sheet">${hero}<button class="btn acc full inst-big" data-act="inst-yes">📲 O‘rnatish</button>
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn ghost" style="flex:1" data-act="inst-later">Keyinroq</button><button class="btn ghost" style="flex:1" data-act="inst-never">Qayta ko‘rsatilmasin</button></div></div>`);
}
// 📲 Saytga kirganda o'rnatish oynasi: tanishuv, boshqa oyna yoki ekranlar ustiga chiqmaydi, bo'shashini kutadi
let INST_T = null;
function instMaybe() {
  clearTimeout(INST_T); INST_T = null;
  if (standalone() || instSeen()) return;
  let later = 0; try { later = +localStorage.getItem(INST_LATER) || 0; } catch (e) {}
  if (Date.now() < later) { INST_T = setTimeout(instMaybe, later - Date.now() + 300); return; }
  if (route()[0] === 'auth' || TR.wait || $('#modal-root').innerHTML || document.querySelector('#lz-tour, #lz-splash, #lz-view, #maint, #vpnblock, #upd-ov') || (SESSION && SESSION.termsOk === false)) { INST_T = setTimeout(instMaybe, 3000); return; }
  showInstall(false);
}
/* ---------- Push bildirishnomalar ---------- */
const PUSH_OK = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
function pushState() { if (IOS && !standalone()) return 'ios'; if (!PUSH_OK) return 'no'; let v = null; try { v = localStorage.getItem('lahzam_push'); } catch (e) {} return Notification.permission === 'granted' && v === '1' ? 'on' : 'off'; }
const u8 = b64 => { const s = atob((b64 + '='.repeat((4 - b64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, c => c.charCodeAt(0)); };
async function pushEnable(ask) {
  if (IOS && !standalone()) return 'ios'; if (!PUSH_OK) return 'no';
  let perm = Notification.permission; if (perm === 'default' && ask) perm = await Notification.requestPermission();
  try { localStorage.setItem('lahzam_push_asked', '1'); } catch (e) {}
  if (perm !== 'granted') return perm === 'denied' ? 'denied' : 'off';
  try {
    const cfg = await api('auth/config'); if (!cfg.vapid) return 'no';
    const reg = await navigator.serviceWorker.ready, key = u8(cfg.vapid); let sub = await reg.pushManager.getSubscription();
    if (sub && sub.options && sub.options.applicationServerKey && new Uint8Array(sub.options.applicationServerKey).join() !== key.join()) { await sub.unsubscribe(); sub = null; }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    // 🐘 Neon tejash: obuna o'zgarmagan bo'lsa serverga har ochilishda qayta yubormaymiz (haftada bir yangilaymiz)
    let pk = null; try { pk = JSON.parse(localStorage.getItem('lz_push_ep') || 'null'); } catch (e) {}
    if (!ask && pk && pk.e === sub.endpoint && Date.now() - pk.t < 7 * 864e5) { try { localStorage.setItem('lahzam_push', '1'); } catch (e) {} return 'ok'; }
    const r = await api('act', { method: 'POST', body: { t: 'pushsub', sub: sub.toJSON() } }); if (!r.ok) return 'no';
    try { localStorage.setItem('lz_push_ep', JSON.stringify({ e: sub.endpoint, t: Date.now() })); } catch (e) {}
    try { localStorage.setItem('lahzam_push', '1'); } catch (e) {} return 'ok';
  } catch (e) { return 'no'; }
}
async function pushDisable() {
  try { localStorage.setItem('lahzam_push', '0'); localStorage.removeItem('lz_push_ep'); const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
    if (sub) { await api('act', { method: 'POST', body: { t: 'pushoff', endpoint: sub.endpoint } }); await sub.unsubscribe(); } } catch (e) {}
}
// Ilovada (o'rnatilgan) bildirishnomaga ruxsat har ochilganda so'raladi, "Qayta ko'rsatilmasin" bosilmaguncha
let PUSH_TRY = 0;
function maybeAskPush() {
  if (!SESSION || !PUSH_OK || (IOS && !standalone())) return;
  let never = null, off = null; try { never = localStorage.getItem('lahzam_push_never'); off = localStorage.getItem('lahzam_push') === '0'; } catch (e) {}
  if (Notification.permission === 'granted') { if (!off) pushEnable(false); return; } // obunani jimgina yangilab turamiz
  if (never || !standalone() && localStorage.getItem('lahzam_push_asked')) return;
  if ($('#modal-root').innerHTML || (SESSION && SESSION.termsOk === false)) { if (PUSH_TRY++ < 20) setTimeout(maybeAskPush, 4000); return; }
  const denied = Notification.permission === 'denied';
  sheet(`<div class="inst-sheet"><div class="inst-hero"><span style="font-size:44px">🔔</span><div><b>Bildirishnomalarga ruxsat bering</b><span>${denied ? 'Bildirishnomalar telefoningizda o‘chirilgan. Yoqish uchun: <b>Sozlamalar → Ilovalar → Lahzam → Bildirishnomalar → Yoqish</b>' : 'Kimdir yozsa, javobingizni yoqtirsa yoki X/O’da navbatingiz kelsa, telefoningizga darhol xabar keladi'}</span></div></div>
    <button class="btn acc full inst-big" data-act="pushon">${denied ? '🔔 Qayta tekshirish' : '🔔 Ruxsat berish'}</button><button class="btn ghost full" style="margin-top:10px" data-act="pushnever">Qayta ko‘rsatilmasin</button></div>`);
}
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.sync && SESSION) sync(true); if (e.data && e.data.go) { closeSheet(); go(e.data.go); } });
const WAIT_BIP = ANDROID && !INAPP && !FIREFOX; // bu brauzerlarda haqiqiy "O'rnatish" tugmasi bo'ladi
setTimeout(() => { if (standalone() || instSeen()) { maybeAskPush(); return; } if (!WAIT_BIP || DEFER) instMaybe(); }, 2500);
if (WAIT_BIP) setTimeout(() => { if (!DEFER) instMaybe(); }, 15000);

render();
api('auth/me').then(async r => {
  if (r.status === 0) return; // internet yo'q: keshdagi holat qoladi
  if (!r.ok || !('user' in r)) return; // 🔐 server vaqtincha javob bermasa (baza uyg'onayotgan bo'lsa) akkauntdan CHIQARMAYMIZ — keshdagi holat qoladi
  const before = DB.me; adoptSession(r.user || null); ALT = r.alt || null; save();
  if (isAdminSession()) await refreshAdm();
  if (DB.me !== before) render();
  if (SESSION) await sync(true); else render();
  if (G_WELCOME !== null && SESSION) { go(afterLogin()); toast(`Xush kelibsiz${G_WELCOME ? ', ' + G_WELCOME : ''} 👋`); if (isAdminSession()) refreshAdm(); } G_WELCOME = null;
  if (SESSION) { applyIcon(); g48Fix(); setTimeout(() => { if (standalone() || instSeen()) maybeAskPush(); }, 3000); }
});
// Jonli yangilanish (CPU tejamkor): chat 3 s, boshqa sahifalar 20 s, fonda 30 s
// 💤 30 soniya hech narsa qilinmasa (bosish, yozish, aylantirish) so'rovlar butunlay to'xtaydi — onlayn ham ko'rinmaydi; qimirlashi bilan darhol yangilanadi
let LAST_ACT = Date.now();
const wake = () => { const idle = Date.now() - LAST_ACT > IDLE_MS; LAST_ACT = Date.now(); if (idle && SESSION && document.visibilityState === 'visible') { sync(); XOQ.idle = 0; xoPoll(); } }; // uyg'onganda: faqat o'zgargan bo'limlar keladi (to'liq yuklash emas)
['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(ev => addEventListener(ev, wake, { passive: true, capture: true }));
addEventListener('scroll', () => { if (Date.now() - USR_SC < 1500) wake(); }, { passive: true, capture: true }); // faqat odam o'zi aylantirganda (avtomatik scroll ilovani "uyg'oq" ushlab turmasin)
let MM = 0; addEventListener('mousemove', () => { const t = Date.now(); if (t - MM > 2000) { MM = t; wake(); } }, { passive: true });
setInterval(() => {
  if (!SESSION || document.visibilityState !== 'visible') return;
  const idle = Date.now() - LAST_ACT, chatOpen = route()[0] === 'chat';
  // 💬 ochiq chatda javob kutib turgan bo'lsangiz ham yangi xabar tez kelsin: 5 daqiqagacha tekshiramiz (keyin push signali bilan)
  if (idle > (chatOpen ? 300e3 : IDLE_MS)) return; // 💤 harakatsiz — hech qanday so'rov yo'q
  // ⚡ CPU tejash: texnik rejim yoki VPN ekranida faqat daqiqada bir tekshiramiz
  const blocked = document.getElementById('maint') || document.getElementById('vpnblock');
    // ⚡ CPU tejash: chatda 10 s, boshqa sahifalarda 60 s; oyna fokusda bo'lmasa 2–6 baravar siyrak (yangiliklar baribir push orqali darhol keladi)
  // 🐘 Neon tejash: lenta 3 daqiqada bir (yangi xabar/bildirishnoma baribir push orqali darhol keladi), chatda 15 s
  const inChat = chatOpen, gap = blocked ? 120000 : inChat ? (document.hasFocus() ? (idle < 60e3 ? 2500 : 5000) : 15000) : (document.hasFocus() ? 180000 : 300000);
  if (now() - SYNC.last >= gap - 200) sync();
}, 1000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { LAST_ACT = Date.now(); if (SESSION) sync(); } });
addEventListener('online', () => SESSION && sync(true));
addEventListener('focus', () => { LAST_ACT = Date.now(); if (SESSION && now() - SYNC.last > 3000) sync(); });
loadUpdates().then(() => { if (!busy() && route()[0] !== 'chat') render(); });
// Har push'dan keyin: server build raqami o'zgarsa, ilova o'zini yangilaydi (yozayotgan bo'lsangiz, tugatishingizni kutadi)
let BUILD = null, buildReload = false;
// ⚡ Yangi versiyani tekshirish: statik /version.json (server funksiyasi ishlamaydi → Fluid CPU sarflanmaydi)
const verGt = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
let CFG_AT = 0;
async function checkBuild() {
  if (buildReload) return;
  if (!SESSION && Date.now() - CFG_AT > 180e3) { CFG_AT = Date.now(); const r = await api('auth/config?m=1'); if (r.ok) setMaint(r.maint); } // mehmonlar uchun texnik rejim: 3 daqiqada bir
  try { const r = await fetch('/version.json?t=' + Date.now(), { cache: 'no-store' }); const j = await r.json(); if (j && j.v && verGt(j.v, VERSION)) { buildReload = true; updPrompt(j.v); } } catch (e) {} // 🔔 yangi versiya: “Yangilash” oynasi chiqadi
}
// 🔔 Yangi versiya chiqsa: sahifalar o'zi yangilanmaydi — pastda “Yangilash” oynasi chiqadi, bosilsa hammasi bir martada yuklanadi
let UPD_V = '';
// ✨ Yangi versiya: oyna 10 soniya sanaydi va o'zi yangilaydi. "Keyinroq" → 1 daqiqadan keyin o'zi yangilanadi.
// Foydalanuvchi yozayotgan bo'lsa (yoki oyna ochiq bo'lsa) yozib bo'lguncha kutadi — matn yo'qolmaydi. Saytdan chiqib qayta kirsa, yangi versiya o'zi ochiladi.
let UPD_T = null, UPD_AT = 0, UPD_W = 0;
function updGo() { clearInterval(UPD_T); UPD_T = null; const pr = document.getElementById('upd-pr'); if (pr) pr.remove(); buildReload = false; updScreen(); }
// 🎮 O'yin ochiq bo'lsa (Flappy, Tetris, 2048, Mina) yangilanish kutib turadi — o'yinni yopganingizdan keyin o'zi yangilanadi
const playing = () => !!document.querySelector('.game-wrap') || route()[0] === 'reels'; // 🎬 Reels ko'rilayotganda ham kutadi
function updAuto(sec) {
  clearInterval(UPD_T); UPD_AT = Date.now() + sec * 1000;
  UPD_T = setInterval(() => {
    const left = Math.ceil((UPD_AT - Date.now()) / 1000), b = document.querySelector('#upd-pr .upd-pr-go');
    if (b) b.textContent = left > 0 ? `Yangilash (${left})` : 'Yangilash';
    if (left > 0) return;
    if (noReload() || document.hidden || playing()) return; // yozib bo'lishini yoki o'yin tugashini kutamiz
    updGo();
  }, 500);
}
let UPD_HID = 0, UPD_AT0 = 0;
function updPrompt(v) {
  // ✨ Yangi versiya: pastda “Yangi versiya tayyor” oynasi chiqadi va 10 soniyada o'zi yangilaydi.
  // Yozayotgan bo'lsangiz yoki o'yin/Reels ochiq bo'lsa — tugatguningizcha kutadi. Ilova fonga o'tsa, jimgina yangilanadi.
  if (v) UPD_V = v;
  if (!UPD_HID) { UPD_HID = 1; document.addEventListener('visibilitychange', () => { if (!document.hidden || noReload() || !!document.querySelector('.game-wrap')) return; try { sessionStorage.setItem('lahzam_upd', UPD_V || 'q'); } catch (e) {} location.reload(); }); }
  if (playing()) { clearTimeout(UPD_W); UPD_W = setTimeout(() => updPrompt(''), 3000); return; } // o'yin paytida oyna chiqmaydi
  // 🔕 v1.86.2: "Yangi versiya" oynasi qayta-qayta chiqmasin — yangilanish sezdirmasdan bo'ladi (boshqa sahifaga o'tganda yoki ilova fonga o'tganda).
  // Oyna faqat 20 daqiqa davomida jimgina yangilanish imkoni bo'lmasa chiqadi
  if (!UPD_AT0) UPD_AT0 = Date.now();
  if (Date.now() - UPD_AT0 < 20 * 60e3) { clearTimeout(UPD_W); UPD_W = setTimeout(() => updPrompt(''), 60e3); return; }
  if (document.getElementById('upd-pr') || UPD_T) return;
  const d = document.createElement('div'); d.id = 'upd-pr'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Yangi versiya');
  d.innerHTML = `<div class="upd-pr-in"><span class="upd-pr-ic">✨</span><span style="flex:1;min-width:0"><b>Yangi versiya tayyor</b><span class="upd-pr-s">${UPD_V ? 'v' + UPD_V + ' · ' : ''}10 soniyada o‘zi yangilanadi</span></span>
    <button class="upd-pr-later" data-act="updlater">Keyinroq</button><button class="upd-pr-go" data-act="updnow">Yangilash (10)</button></div>`;
  document.body.appendChild(d); updAuto(10);
}
// Yangi versiya tayyor bo'lsa: chatda emas, yozmayotgan paytda, sezdirmasdan yuklaymiz
function quietUpdate(path) {
  // kirish sahifasida (Google oynasi ochiq bo'lishi mumkin) fon yangilanishi qilinmaydi — aks holda kirish uzilib, qora ekran qolardi
  if (!buildReload || noReload() || (['chat', 'auth'].includes(route()[0]) && !path)) return false;
  buildReload = false; updScreen(path); return true;
}
// Yangilanish ekrani: "vX.Y.Z yuklanmoqda…" (yangi versiya raqami app.js'dan olinadi)
async function updScreen(path) {
  let v = '';
  showUpd('');
  try { const ac = new AbortController(); setTimeout(() => ac.abort(), 2500); const j = await (await fetch('/version.json?u=' + Date.now(), { cache: 'no-store', signal: ac.signal })).json(); v = (j && j.v) || ''; } catch (e) {} // versiya — version.json'dan (app.js siqilgan bo'lishi mumkin)
  try { sessionStorage.setItem('lahzam_upd', v || '1'); } catch (e) {}
  showUpd(v);
  setTimeout(() => { if (path) location.href = path; else location.reload(); }, 700);
  setTimeout(() => { const o = document.getElementById('upd-ov'); if (o) o.remove(); }, 9000); // ehtiyot: ekran hech qachon qotib qolmasin
}
function showUpd(v) {
  let o = document.getElementById('upd-ov');
  if (!o) { o = document.createElement('div'); o.id = 'upd-ov'; document.body.appendChild(o); }
  o.innerHTML = `<div class="upd-box"><div class="upd-logo">${I.logo('#fff', '#121212', 54)}</div><b>${v ? 'v' + v + ' yuklanmoqda' : 'Yangi versiya yuklanmoqda'}</b><span>Bu bir necha soniya vaqt oladi</span><i class="upd-bar"><em></em></i></div>`;
}
// yangilangandan keyin: ekran sekin yo'qoladi
setTimeout(() => { const o = document.getElementById('upd-ov'); let v = null; try { v = sessionStorage.getItem('lahzam_upd'); sessionStorage.removeItem('lahzam_upd'); } catch (e) {}
  if (o) { o.classList.add('done'); setTimeout(() => o.remove(), 500); if (v && v.length > 1) toast(`Lahzam v${v} ga yangilandi ✨`); } }, 600);
setTimeout(() => { let f = null; try { f = sessionStorage.getItem('lahzam_icon_done'); sessionStorage.removeItem('lahzam_icon_done'); } catch (e) {} if (f && SESSION) iconHelp(); }, 1200);
checkBuild(); setInterval(() => document.visibilityState === "visible" && Date.now() - LAST_ACT < IDLE_MS && checkBuild(), 60e3); // daqiqada bir (statik fayl — server yuklanmaydi)
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkBuild(); });
// Avtomatik yangilanish: yangi versiya chiqsa, telefon o'zi aniqlaydi va sahifani yangilaydi
if ('serviceWorker' in navigator) addEventListener('load', () => {
  const hadSW = !!navigator.serviceWorker.controller; let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadSW || reloading) return; reloading = true;
    buildReload = true; updPrompt(''); // yangi servis-worker: “Yangilash” oynasi
  });
  navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(reg => {
    const check = () => { if (reg && reg.update) reg.update().catch(() => {}); };
    setInterval(check, 600e3); // 10 daqiqada bir (so'rovlarni tejash)
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
  }).catch(() => {});
});

/* 🎬 Lahzam Reels — qisqa videolar (1 daqiqagacha).
   • Videolar Cloudflare R2'da, img.lahzam.uz (CDN) orqali keladi.
   • Ko'rilgan va keyingi 2 ta video telefonga (Cache Storage) saqlanadi → tez ochiladi va internet yo'q bo'lsa ham ko'rinadi.
   • Yuklashdan oldin telefonning o'zida 720p gacha siqiladi → kam trafik, tez yuklanadi.
   • Reels sync'ga kirmaydi: faqat bu sahifa ochilganda 6 tadan olinadi (Neon tejaladi).
*/
const RL = { list: [], off: 0, end: false, loading: false, idx: 0, forced: false, muted: (() => { try { return localStorage.getItem('lz_rl_mute') === '1'; } catch (e) { return false; } })(), /* 🔊 ovoz odatda yoniq; tanlov eslab qolinadi */ left: null, lim: 2, key: '', start: null, byUser: null, io: null, vq: new Set(), vt: 0, offline: false, built: '' };
const RL_CACHE = 'lahzam-reels', RL_MAX = 60, RL_URLS = new Map();
// ❤️ qaysi reelni layk qilganim telefonda saqlanadi (server har safar bazadan so'ramasin — Neon tejaladi)
const RL_LIKED = (() => { try { return new Set(JSON.parse(localStorage.getItem('lz_rl_liked')) || []); } catch (e) { return new Set(); } })();
const rlLikedSave = () => { try { localStorage.setItem('lz_rl_liked', JSON.stringify([...RL_LIKED].slice(-2000))); } catch (e) {} };
const rlEsc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rlNum = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'K' : n >= 1e3 ? (n / 1e3).toFixed(1).replace('.0', '') + 'K' : String(n || 0);
const RLI = {
  heart: on => `<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.6 3.7 4 7.2 4c2 0 3.6 1.1 4.8 2.8C13.2 5.1 14.8 4 16.8 4c3.5 0 5.8 3.6 4.5 7.1-1.8 4.8-9.3 9.4-9.3 9.4z" fill="${on ? '#FF3B5C' : 'none'}" stroke="${on ? '#FF3B5C' : '#fff'}" stroke-width="2" stroke-linejoin="round"/></svg>`,
  cmt: `<svg width="29" height="29" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.6-4.2A8.5 8.5 0 1 1 20.5 11.5z"/></svg>`,
  share: `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/></svg>`,
  more: `<svg width="26" height="26" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>`,
  snd: on => on ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#fff"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>`
    : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#fff"/><path d="M17 9l5 6M22 9l-5 6"/></svg>`,
  plus: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 8v8M8 12h8"/></svg>`,
  refresh: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>`,
  back: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>`
};

/* ---------------- 📦 Qurilmadagi video keshi ---------------- */
const rlIdx = () => { try { return JSON.parse(localStorage.getItem('lz_rl_idx')) || []; } catch (e) { return []; } };
const rlIdxSave = a => { try { localStorage.setItem('lz_rl_idx', JSON.stringify(a.slice(-RL_MAX))); } catch (e) {} };
async function rlCached(url) {
  if (RL_URLS.has(url)) return RL_URLS.get(url);
  if (!('caches' in window)) return null;
  try { const c = await caches.open(RL_CACHE), hit = await c.match(url); if (!hit) return null; const b = await hit.blob(); if (!b.size) return null; const u = URL.createObjectURL(b); RL_URLS.set(url, u); return u; } catch (e) { return null; }
}
const RL_FETCHING = new Map();
// Videoni to'liq yuklab telefonga saqlaydi. CORS bo'lmasa (iPhone'da "opaque" javob keshni og'irlashtiradi) — saqlamaydi
function rlStore(url) {
  if (!('caches' in window) || RL_URLS.has(url)) return Promise.resolve(RL_URLS.has(url) || null);
  if (RL_FETCHING.has(url)) return RL_FETCHING.get(url);
  const p = (async () => {
    try {
      const c = await caches.open(RL_CACHE); if (await c.match(url)) return true;
      const r = await fetch(url, { mode: 'cors', credentials: 'omit' }); if (!r.ok || r.type === 'opaque') return null;
      await c.put(url, r); /* ⚡ xotirani tejash: videoni RAM'ga o'qimaymiz — kerak bo'lganda rlCached o'qiydi */
      const idx = rlIdx().filter(x => x !== url); idx.push(url);
      while (idx.length > RL_MAX) { const old = idx.shift(); c.delete(old).catch(() => {}); const o = RL_URLS.get(old); if (o) { URL.revokeObjectURL(o); RL_URLS.delete(old); } }
      rlIdxSave(idx); return true;
    } catch (e) { return null; } finally { RL_FETCHING.delete(url); }
  })();
  RL_FETCHING.set(url, p); return p;
}
// 📍 Lenta va qayerda to'xtaganingiz telefonda saqlanadi: Reels'ga qaytsangiz yoki sahifani yangilasangiz — o'sha reeldan davom etadi
const rlFeedSave = () => { try { const a = Math.max(0, RL.idx - 20); localStorage.setItem('lz_rl_feed', JSON.stringify(RL.list.slice(a, a + 80).map(x => (x.url && x.url.startsWith('blob:') ? null : x)).filter(Boolean))); localStorage.setItem('lz_rl_pos', JSON.stringify({ id: RL.list[RL.idx] && RL.list[RL.idx].id, off: RL.off })); } catch (e) {} };
let RL_PS = 0; const rlPosSave = () => { clearTimeout(RL_PS); RL_PS = setTimeout(() => { if (!RL.byUser && !RL.offline) rlFeedSave(); }, 800); };
// 🔄 yangi reellarni tekshirish: topilganlari hozirgi reeldan KEYIN qo'shiladi (joyingiz o'zgarmaydi)
async function rlCheckNew(manual) {
  if (RL.byUser || RL.checking) return; RL.checking = true;
  try {
    const r = await api('act', { method: 'POST', body: { t: 'rfeed', off: 0 } });
    if (!r.ok) { if (manual) toast(r.status === 0 ? '📴 Internet yo‘q' : r.message || 'Bo‘lmadi', true); return; }
    if (r.gone && rlForget(r.gone)) { rlBuild(true); rlPosSave(); }
    const have = new Set(RL.list.map(x => x.id)), fresh = r.list.filter(x => !have.has(x.id) && !RL_SEEN.has(x.id));
    fresh.forEach(x => { if (RL_LIKED.has(x.id)) x.liked = true; });
    if (!RL.list.length) { RL.off = r.list.length; RL.list = RL.replay ? r.list : r.list.filter(x => !RL_SEEN.has(x.id)); if (!RL.list.length) { rlMore(); return; } rlBuild(true); return; }
    if (!fresh.length) { if (manual) toast('Hozircha yangi reel yo‘q ✓'); return; }
    RL.list.splice(RL.idx + 1, 0, ...fresh);
    const feed = $('#rl-feed'), cur = feed && feed.children[RL.idx];
    if (cur && cur.classList.contains('rl-s')) { cur.insertAdjacentHTML('afterend', fresh.map((x, j) => rlSlide(x, RL.idx + 1 + j)).join('')); [...feed.querySelectorAll('.rl-s')].forEach((el, i) => el.dataset.i = i); rlObserve(); rlActivate(RL.idx, true); }
    else rlBuild(true);
    rlPosSave(); if (manual) toast(`🎬 ${fresh.length} ta yangi reel — pastga suring`);
  } finally { RL.checking = false; }
}

/* ---------------- 📄 Sahifa ---------------- */
function reelsPage(arg) {
  const key = (arg || '') + '';
  if (RL.key !== key) { RL.key = key; RL.list = []; RL.off = 0; RL.end = false; RL.idx = 0; RL.built = ''; RL.start = /^\d+$/.test(key) ? Number(key) : null; RL.byUser = /^@/.test(key) ? key.slice(1) : null; }
  const bu = RL.byUser ? user(DB.users.find(x => x.u === RL.byUser)?.id) : null;
  return `<div class="rl-page${DESK.matches ? ' desk' : ''}">
    <div class="rl-top"><button class="rl-ib" data-ract="back" aria-label="Orqaga">${RLI.back}</button>
      <b>${RL.byUser ? '@' + rlEsc(RL.byUser) + ' reellari' : 'Reels'}</b>
      ${isAdmin() ? `<button class="rl-ib" data-ract="mod" aria-label="Moderatsiya">🚩</button>` : ''}
      <button class="rl-ib" data-ract="refresh" id="rl-rf" aria-label="Yangilash">${RLI.refresh}</button>
      <button class="rl-ib" data-ract="up" aria-label="Reel joylash">${RLI.plus}</button></div>
    <div class="rl-feed" id="rl-feed" aria-label="Reels lentasi"><div class="rl-empty"><span class="rl-spin"></span></div></div>
    ${matchMedia('(hover:hover) and (pointer:fine)').matches ? `<div class="rl-nav"><button class="rl-ib" data-ract="prev" aria-label="Oldingi reel (↑)">▲</button><button class="rl-ib" data-ract="next" aria-label="Keyingi reel (↓)">▼</button></div>` : ''}
  </div>${DESK.matches ? '' : dock('reels')}`;
}
after.reels = () => {
  document.body.classList.add('rl-on');
  const feed = $('#rl-feed'); if (!feed) return;
  // 📍 sahifa yangilangan bo'lsa — telefondagi lenta va oxirgi ko'rilgan reeldan davom etamiz, yangilari fonda tekshiriladi
  if (!RL.list.length && !RL.start && !RL.byUser) {
    try { const saved = JSON.parse(localStorage.getItem('lz_rl_feed')) || [], pos = JSON.parse(localStorage.getItem('lz_rl_pos')) || {};
      const saved0 = saved.filter(x => x.id === pos.id || !RL_SEEN.has(x.id)); saved.length = 0; saved.push(...saved0); if (saved.length) { saved.forEach(x => { if (RL_LIKED.has(x.id)) x.liked = true; }); RL.list = saved; RL.off = pos.off || saved.length; RL.end = false; RL.idx = Math.max(0, saved.findIndex(x => x.id === pos.id)); RL.built = ''; RL.restored = true; } } catch (e) {}
  }
  if (RL.list.length) { rlBuild(true); if (!RL.start && Date.now() - (RL.at || 0) > 60e3) { RL.at = Date.now(); rlCheckNew(false); } } else rlMore();
};
// boshqa sahifaga o'tilganda videolar to'xtaydi va xotira bo'shaydi
window.addEventListener('popstate', () => setTimeout(rlLeaveCheck, 0));
document.addEventListener('click', e => { if (e.target.closest('a[data-link]')) setTimeout(rlLeaveCheck, 0); }, true);
/* 💻 Kompyuterda: g'ildirak/trackpad, ↑↓ tugmalari va ekrandagi ▲▼ — har safar aniq bitta reel */
function rlStep(d) { const f = $('#rl-feed'); if (!f || route()[0] !== 'reels') return; const ss = f.querySelectorAll('.rl-s'); if (!ss.length) return;
  const i = Math.max(0, Math.min(ss.length - 1, RL.idx + d)); if (i === RL.idx) return; f.scrollTo({ top: ss[i].offsetTop, behavior: 'smooth' }); }
(() => { let lock = 0, acc = 0, at = 0;
  document.addEventListener('wheel', e => { const f = e.target.closest && e.target.closest('#rl-feed'); if (!f || Math.abs(e.deltaY) <= Math.abs(e.deltaX) || e.ctrlKey) return;
    e.preventDefault(); const t = Date.now(); if (t - at > 220) acc = 0; at = t;
    if (t < lock) { lock = Math.max(lock, t + 140); return; } // trackpad inersiyasi tugaguncha kutamiz — 2 ta reel sakrab ketmasin
    acc += e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY; if (Math.abs(acc) >= 25) { rlStep(acc > 0 ? 1 : -1); acc = 0; lock = t + 450; } }, { passive: false });
  document.addEventListener('keydown', e => { if (route()[0] !== 'reels' || $('#rl-cp') || $('#modal-root .sheet') || (e.target.closest && e.target.closest('input,textarea,[contenteditable="true"]'))) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); rlStep(1); } else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); rlStep(-1); } });
})();
function rlLeaveCheck() { if (route()[0] === 'reels') return; if ($('#rl-cp')) rlCmtClose(true); document.body.classList.remove('rl-on'); document.querySelectorAll('.rl-s video').forEach(v => { try { v.pause(); } catch (e) {} }); rlViewFlush(); }

async function rlMore() {
  if (RL.loading || RL.end) return; RL.loading = true;
  try {
    let list = [];
    if (RL.start && !RL.list.length) { const r = await api('act', { method: 'POST', body: { t: 'rget', id: RL.start } }); if (r.ok && r.reel) list.push(r.reel); else if (r.status && r.status !== 0) toast(r.message || 'Reel topilmadi', true); }
    const uid = RL.byUser ? (DB.users.find(x => x.u === RL.byUser) || {}).id : null;
    // 👁 Asosiy lentada bir marta ko'rilgan reel qayta chiqmaydi (qayta ko'rish tugmasi bosilmaguncha); bo'sh sahifalar o'tkazib yuboriladi
    const skipSeen = !uid && !RL.replay;
    let r, pages = 0;
    do {
      r = await api('act', { method: 'POST', body: { t: 'rfeed', off: RL.off, user: uid || undefined } });
      if (!r.ok) break;
      RL.offline = false; if (r.gone && rlForget(r.gone)) RL.built = null; /* o'chirilgan bo'lsa lenta qayta chiziladi */
      const seen = new Set(RL.list.map(x => x.id).concat(list.map(x => x.id)));
      list = list.concat(r.list.filter(x => !seen.has(x.id) && !(skipSeen && RL_SEEN.has(x.id) && x.id !== RL.start)));
      RL.off += r.list.length; if (r.list.length < (uid ? 12 : 6) || RL.off >= 600) RL.end = true;
    } while (skipSeen && !RL.end && list.length < 3 && ++pages < 8);
    if (r.ok) {} else if (r.status === 0 && !RL.list.length) { // 📴 internet yo'q: telefonda saqlanganlar
      RL.offline = true; RL.end = true; let saved = []; try { saved = JSON.parse(localStorage.getItem('lz_rl_feed')) || []; } catch (e) {}
      for (const x of saved) if (await rlCached(x.url)) list.push(x);
      if (list.length) toast('📴 Internet yo‘q — telefonda saqlangan reellar');
    } else if (!r.ok) RL.end = true;
    list.forEach(x => { if (RL_LIKED.has(x.id)) x.liked = true; });
    if (!RL.list.length) RL.at = Date.now();
    RL.list = RL.list.concat(list);
    if (RL_START_ID && RL.byUser) { const k = RL.list.findIndex(x => x.id === RL_START_ID); if (k > 0) RL.idx = k; RL_START_ID = null; }
    if (!RL.offline && !RL.byUser) rlFeedSave();
  } finally { RL.loading = false; }
  rlBuild();
}
function rlSlide(x, i) {
  const a = x.uid && user(x.uid), nm = (a && a.name) || x.nm || x.un, un = (a && a.u) || x.un;
  const av = a ? avatar(a, 34) : `<span class="av" style="width:34px;height:34px;border-radius:50%;background:#444;display:inline-flex;align-items:center;justify-content:center;font-weight:700">${rlEsc((nm || '?')[0])}</span>`;
  const tall = x.w && x.h ? x.h / x.w > 1.4 : true;
  return `<section class="rl-s" data-i="${i}" data-id="${x.id}">
    <video class="${tall ? 'cover' : ''}" playsinline webkit-playsinline loop muted preload="none" ${x.poster ? `poster="${rlEsc(x.poster)}"` : ''} disablepictureinpicture></video>
    <div class="rl-tap" data-ract="tap" aria-hidden="true"></div>
    <span class="rl-big" aria-hidden="true"></span>
    <span class="rl-2x" aria-hidden="true">2x ▶▶</span>
    ${x.hid ? '<span class="rl-hid">🚫 Yashirilgan (faqat siz va moderator ko‘radi)</span>' : ''}
    <div class="rl-side">
      <button data-ract="like" aria-label="Yoqtirish" class="${x.liked ? 'on' : ''}">${RLI.heart(x.liked)}<span>${rlNum(x.likes)}</span></button>
      <button data-ract="cmts" aria-label="Izohlar">${RLI.cmt}<span>${rlNum(x.cmts)}</span></button>
      <button data-ract="share" aria-label="Ulashish">${RLI.share}<span>Ulash</span></button>
      <button data-ract="menu" aria-label="Boshqa">${RLI.more}</button>
    </div>
    <div class="rl-info">
      <a href="/@${rlEsc(un)}" data-link class="rl-u">${av}<b>${rlEsc(nm)}</b>${x.st ? '<span class="rl-plus">✦</span>' : ''}<span class="rl-ago">· ${ago(x.t)}</span></a>
      ${x.cap ? `<p class="rl-cap">${linkify(x.cap, false)}</p>` : ''}
      <span class="rl-views">▶ ${rlNum(x.views)} marta ko‘rildi</span>
    </div>
    <button class="rl-snd" data-ract="mute" aria-label="Ovoz">${RLI.snd(!RL.muted)}</button>
    <div class="rl-bar"><i></i></div>
  </section>`;
}
function rlBuild(force) {
  const feed = $('#rl-feed'); if (!feed) return;
  if (!RL.list.length) {
    if (RL.end && !RL.offline && !RL.byUser && RL_SEEN.size && !RL.replay) { feed.innerHTML = rlDoneHtml(true); RL.built = ''; return; }
    feed.innerHTML = `<div class="rl-empty"><div style="font-size:54px">🎬</div><b>${RL.offline ? 'Internet yo‘q va saqlangan reel ham yo‘q' : RL.byUser ? 'Hali reel joylanmagan' : 'Hali reel yo‘q'}</b>
      <span>${RL.offline ? 'Internetga ulanganingizda reellar telefonga ham saqlanadi' : 'Birinchi bo‘lib joylang — 1 daqiqagacha video'}</span>${RL.offline ? '' : '<button class="btn acc" data-ract="up" style="border-radius:999px;margin-top:8px">+ Reel joylash</button>'}</div>`;
    RL.built = ''; return;
  }
  const have = feed.querySelectorAll('.rl-s').length;
  if (force || !have || RL.built !== RL.key) { feed.innerHTML = RL.list.map(rlSlide).join(''); RL.built = RL.key; rlObserve(); if (RL.idx) { const el = feed.children[RL.idx]; if (el) feed.scrollTop = el.offsetTop; } }
  else if (RL.list.length > have) { feed.querySelector('.rl-done')?.remove(); feed.insertAdjacentHTML('beforeend', RL.list.slice(have).map((x, j) => rlSlide(x, have + j)).join('')); rlObserve(); }
  const dn = feed.querySelector('.rl-done'), wantDone = RL.end && !RL.byUser && !RL.offline;
  if (wantDone && !dn) feed.insertAdjacentHTML('beforeend', rlDoneHtml(false)); else if (!wantDone && dn) dn.remove();
  rlActivate(RL.idx, true);
}
// 🏁 Lenta tugadi: hammasi ko'rilgan — qayta ko'rish tugmasi
const rlDoneHtml = empty => `<div class="rl-empty rl-done"><div style="font-size:54px">✅</div><b>Hamma reellarni ko‘rdingiz!</b><span>Yangilari chiqishi bilan shu yerda paydo bo‘ladi</span>
  <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap;justify-content:center"><button class="btn acc" data-ract="replay" style="border-radius:999px">🔁 Qayta ko‘rish</button>${empty ? '' : '<button class="btn" data-ract="top" style="border-radius:999px;background:rgba(255,255,255,.16);color:#fff">⬆ Boshiga</button>'}<button class="btn" data-ract="up" style="border-radius:999px;background:rgba(255,255,255,.16);color:#fff">+ Reel joylash</button></div></div>`;
function rlObserve() {
  const feed = $('#rl-feed'); if (!feed) return;
  if (RL.io) RL.io.disconnect();
  RL.io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting && e.intersectionRatio > .6) rlActivate(Number(e.target.dataset.i)); }, { root: feed, threshold: [.6] });
  feed.querySelectorAll('.rl-s').forEach(s => RL.io.observe(s));
}
async function rlSetSrc(v, x, direct) {
  if (v._url === x.url) return;
  v._url = x.url;
  const blob = await rlCached(x.url);
  if (v._url !== x.url) return;
  if (blob) { v.src = blob; return; }
  if (direct) { v.preload = 'auto'; v.src = x.url; setTimeout(() => { if (v._url === x.url) rlStore(x.url); }, 2500); } // ⚡ avval tomosha, keyin (2.5s) fonda saqlash — tarmoq ikkiga bo'linmaydi // birinchi ko'rilayotgani darhol oqim bilan; fonda telefonga saqlanadi
  else { const ok = await rlStore(x.url); if (v._url !== x.url || v.src) return; const u = ok ? await rlCached(x.url) : null; if (v._url === x.url && !v.src) { v.preload = 'auto'; v.src = u || x.url; } }
}
let RL_T = 0;
const RL_AHEAD = matchMedia('(pointer:coarse)').matches ? 1 : 2; // telefonda 1 ta oldindan, kompyuterda 2 ta
// 🧹 Videoni xotiradan bo'shatish: src olib tashlanadi va blob URL qaytarib beriladi (telefon qotmasligi uchun)
function rlFree(v) { const k = v._url; try { v.removeAttribute('src'); v.load(); } catch (e) {} v._url = null; v._pg = 0;
  if (k && !k.startsWith('blob:')) { const o = RL_URLS.get(k); if (o && o.startsWith('blob:') && o !== k && !RL_OWN.has(k)) { URL.revokeObjectURL(o); RL_URLS.delete(k); } } }
const RL_OWN = new Set(); // o'zim joylagan (hali serverda tayyor bo'lmagan) reel blob'lari — bo'shatilmaydi
function rlActivate(i, force) {
  const feed = $('#rl-feed'); if (!feed || route()[0] !== 'reels') return;
  if (i === RL.idx && !force && feed._act === i) return; RL.idx = i; feed._act = i;
  const ss = feed.querySelectorAll('.rl-s');
  ss.forEach((s, j) => {
    const v = s.querySelector('video'), x = RL.list[j]; if (!x) return;
    if (j === i) { rlSetSrc(v, x, true).then(() => { if (RL.idx !== j) return; v.muted = RL.muted && true; if (RL.forced) v.muted = true; const p = v.play(); p && p.then(() => { if (!v.muted && RL.forced) { RL.forced = false; rlSndIcons(); } }, () => { if (v.muted) return; v.muted = true; RL.forced = true; rlSndIcons(); v.play().catch(() => {}); }); }); rlProgress(s, v); }
    else if (j > i && j - i <= RL_AHEAD && !(navigator.connection && navigator.connection.saveData && j > i + 1)) { try { v.pause(); } catch (e) {} if (!v._url) setTimeout(() => { if (RL.idx === i) rlSetSrc(v, x, false); }, j === i + 1 ? 700 : 1600); } // ⚡ keyingisi oldindan (joriy video boshlangach)
    else { try { v.pause(); } catch (e) {} if (Math.abs(j - i) > 2 && (v.src || v._url)) { rlFree(v); } } // uzoqdagilar xotiradan to'liq chiqadi
  });
  rlPosSave(); clearTimeout(RL_T); const x = RL.list[i]; if (x && !RL.offline) RL_T = setTimeout(() => { if (RL.idx === i) rlSeen(x.id); }, 1500);
  if (i >= RL.list.length - 3) rlMore();
  rlLastHint(i);
}
// 🏁 Oxirgi reelga yetganda aniq aytamiz: oxirgi video aylanib turaveradi, shuning uchun "tugadi" ko'rinmay qolardi
function rlLastHint(i) {
  const feed = $('#rl-feed'); if (!feed) return;
  const last = RL.end && !RL.byUser && !RL.offline && i === RL.list.length - 1;
  feed.querySelectorAll('.rl-last').forEach(e => { if (!last || e.closest('.rl-s') !== feed.children[i]) e.remove(); });
  if (!last) return;
  const s = feed.children[i]; if (s && !s.querySelector('.rl-last')) s.insertAdjacentHTML('beforeend', '<button class="rl-last" data-ract="next">✅ Bu oxirgi reel · pastga suring ↓</button>');
}
function rlProgress(s, v) {
  const bar = s.querySelector('.rl-bar i'); if (!bar || s._pg) return; s._pg = 1; // ⚡ bitta reelga faqat bitta tsikl
  const tick = () => { if (!s.isConnected || RL.list[RL.idx]?.id !== Number(s.dataset.id)) { s._pg = 0; return; } if (v.duration) bar.style.transform = `scaleX(${v.currentTime / v.duration})`; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
const rlSndIcons = () => document.querySelectorAll('.rl-snd').forEach(b => { b.innerHTML = RLI.snd(!RL.muted && !RL.forced); b.classList.toggle('pulse', RL.forced); });
// 👁 bir odam bitta reelni necha marta ko'rsa ham 1 ta prosmotr: ko'rilganlar telefonda eslab qolinadi (serverga ham qayta yuborilmaydi)
const RL_SEEN = (() => { try { return new Set(JSON.parse(localStorage.getItem('lz_rl_seen')) || []); } catch (e) { return new Set(); } })();
function rlSeen(id) { const x = RL.list.find(r => r.id === id), u = me(); if (!x || x.mine || (u && x.uid === u.id) || RL.vq.has(id) || RL_SEEN.has(id)) return; /* o'zimnikini ko'rish hisoblanmaydi */ RL.vq.add(id); RL_SEEN.add(id); try { localStorage.setItem('lz_rl_seen', JSON.stringify([...RL_SEEN].slice(-3000))); } catch (e) {} x.views++; if (RL.vq.size >= 30) rlViewFlush(); else if (!RL.vt) RL.vt = setTimeout(rlViewFlush, 300e3); /* 🐘 30 tadan yoki 5 daqiqada bir */ }
function rlViewFlush() { clearTimeout(RL.vt); RL.vt = 0; if (!RL.vq.size) return; const ids = [...RL.vq]; RL.vq.clear(); api('act', { method: 'POST', body: { t: 'rview', ids } }); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { rlViewFlush(); document.querySelectorAll('.rl-s video').forEach(v => { try { v.pause(); } catch (e) {} }); } else if (route()[0] === 'reels') rlActivate(RL.idx, true); });

/* 👤 Profildagi reellar: 3 ustunli muqovalar. Telefonda 2 daqiqa eslab qolinadi (server ham keshdan beradi) */
const RL_PF = new Map(); let RL_START_ID = null;
async function rlProfile() {
  const box = $('#pf-reels'); if (!box) return; const uid = Number(box.dataset.uid), un = box.dataset.u, own = !!box.dataset.own;
  const draw = list => { const b = $('#pf-reels'); if (!b || Number(b.dataset.uid) !== uid) return;
    b.innerHTML = list.length ? `<div class="pf-rh"><b>🎬 Reels</b>${list.length >= 12 ? `<a href="/reels/@${rlEsc(un)}" data-link>Hammasi ›</a>` : ''}</div><div class="pf-rg">${list.map(x => `<button class="pf-rt" data-ract="pfopen" data-id="${x.id}" data-u="${rlEsc(un)}">${x.poster ? `<img src="${rlEsc(x.poster)}" alt="" loading="lazy">` : '<span>🎬</span>'}<i>▶ ${rlNum(x.views)}</i>${x.hid ? '<em>🚫</em>' : ''}</button>`).join('')}</div>`
      : own ? `<button class="pchip" data-ract="up" style="margin-top:12px">🎬 Birinchi reelni joylash</button>` : ''; };
  const c = RL_PF.get(uid); if (c) { draw(c.list); if (Date.now() - c.at < 120e3) return; }
  const r = await api('act', { method: 'POST', body: { t: 'rfeed', user: uid, off: 0 } }); if (!r.ok) return; if (r.gone) rlForget(r.gone);
  const lst = Array.isArray(r.list) ? r.list : []; RL_PF.set(uid, { at: Date.now(), list: lst }); draw(lst);
}
/* ---------------- 👆 Amallar ---------------- */
let RL_TAPT = 0, RL_TAPX = null, RL_FAST = 0;
// ⏩ chekkasini bosib tursa — 2x tezlik (qo'yib yuborsa — oddiy). O'rtasi — oddiy bosish
(() => { let t = null, v = null, sx = 0, sy = 0;
  const stop = () => { clearTimeout(t); t = null; if (v) { v.playbackRate = 1; v.closest('.rl-s')?.classList.remove('fast'); v = null; RL_FAST = Date.now(); } };
  document.addEventListener('pointerdown', e => { const tap = e.target.closest('.rl-tap'); if (!tap || e.button > 0) return; const r = tap.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width; if (fx > .28 && fx < .72) return;
    sx = e.clientX; sy = e.clientY; const vid = tap.closest('.rl-s').querySelector('video');
    t = setTimeout(() => { t = null; if (vid.paused) return; v = vid; v.playbackRate = 2; v.closest('.rl-s').classList.add('fast'); navigator.vibrate && navigator.vibrate(10); }, 300); });
  document.addEventListener('pointermove', e => { if (t && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) { clearTimeout(t); t = null; } });
  ['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, stop));
  document.addEventListener('contextmenu', e => { if (e.target.closest('.rl-tap')) e.preventDefault(); });
})();
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-ract]'); if (!el) return;
  e.preventDefault();
  const a = el.dataset.ract, s = el.closest('.rl-s'), x = s ? RL.list[Number(s.dataset.i)] : null;
  switch (a) {
    case 'back': if (history.length > 1) history.back(); else go('/'); break;
    case 'prev': rlStep(-1); break;
    case 'next': rlStep(1); break;
    case 'refresh': { // 🔄 yangi reellar: joyingiz saqlanadi, yangilari keyingi bo'lib qo'shiladi
      if (RL.loading || RL.checking) break; el.classList.add('spin'); await rlCheckNew(true); el.classList.remove('spin'); break;
    }
    case 'replay': { // 🔁 ko'rilganlar ham qaytadan (shu safar uchun)
      if (RL.loading) break; document.querySelectorAll('.rl-s video').forEach(v => { try { v.pause(); } catch (er) {} });
      RL.replay = true; RL.list = []; RL.off = 0; RL.end = false; RL.idx = 0; RL.built = ''; RL.start = null; const f = $('#rl-feed'); if (f) { f.scrollTop = 0; f.innerHTML = '<div class="rl-empty"><span class="rl-spin"></span></div>'; }
      await rlMore(); break;
    }
    case 'top': { const f = $('#rl-feed'); if (f) f.scrollTo({ top: 0, behavior: 'smooth' }); break; }
    case 'refresh_old': {
      if (RL.loading) break; el.classList.add('spin'); document.querySelectorAll('.rl-s video').forEach(v => { try { v.pause(); } catch (er) {} });
      RL.list = []; RL.off = 0; RL.end = false; RL.idx = 0; RL.built = ''; RL.start = null; const f = $('#rl-feed'); if (f) { f.scrollTop = 0; f.innerHTML = '<div class="rl-empty"><span class="rl-spin"></span></div>'; }
      await rlMore(); el.classList.remove('spin'); break;
    }
    case 'mute': if (RL.forced) { RL.forced = false; RL.muted = false; } else RL.muted = !RL.muted; try { localStorage.setItem('lz_rl_mute', RL.muted ? '1' : '0'); } catch (er) {} document.querySelectorAll('.rl-s video').forEach(v => v.muted = RL.muted); { const cv = document.querySelectorAll('.rl-s video')[RL.idx]; cv && cv.play().catch(() => {}); } rlSndIcons(); break;
    case 'tap': { // bir marta: pauza/davom; ikki marta: layk ❤️
      if (Date.now() - RL_FAST < 400) break; // 2x tezlikdan qo'yib yuborildi — pauza qilinmaydi
      const v = s.querySelector('video'), t = Date.now();
      if (RL.forced && !RL.muted) { RL.forced = false; document.querySelectorAll('.rl-s video').forEach(x => x.muted = false); v.play().catch(() => {}); rlSndIcons(); break; } // brauzer ovozni to'sgan bo'lsa — birinchi bosish ovozni yoqadi
      if (t - RL_TAPT < 300) { clearTimeout(RL_TAPX); RL_TAPT = 0; rlBurst(s, e); if (!x.liked) rlLike(s, x); break; }
      RL_TAPT = t; RL_TAPX = setTimeout(() => { if (v.paused) { v.play().catch(() => {}); s.classList.remove('paused'); } else { v.pause(); s.classList.add('paused'); } }, 260); break;
    }
    case 'like': rlLike(s, x); break;
    case 'cmts': rlCmts(x); break;
    case 'share': rlShare(x); break;
    case 'menu': rlMenu(x); break;
    case 'up': rlUpSheet(); break;
    case 'mod': rlMod(); break;
    case 'report': { const id = Number(el.dataset.id); closeSheet(); const r = await api('act', { method: 'POST', body: { t: 'rreport', id, reason: el.dataset.r } }); toast(r.ok ? '🚩 Shikoyat yuborildi. Rahmat, moderator ko‘rib chiqadi' : r.message || 'Bo‘lmadi', !r.ok); break; }
    case 'del': { const id = Number(el.dataset.id); if (!confirm('Reel o‘chirilsinmi? Bu qaytarilmaydi.')) break; closeSheet(); const r = await api('act', { method: 'POST', body: { t: 'rdel', id } }); if (r.ok) { rlDrop(id); toast('🗑 Reel o‘chirildi'); } else toast(r.message || 'Bo‘lmadi', true); break; }
    case 'hide': case 'unhide': { const id = Number(el.dataset.id); const r = await api('act', { method: 'POST', body: { t: 'rhide', id, hide: a === 'hide' } }); if (r.ok) { toast(r.hidden ? '🚫 Yashirildi' : '✅ Qaytarildi, shikoyatlar tozalandi'); const xx = RL.list.find(q => q.id === id); if (xx) xx.hid = r.hidden || undefined; if (el.closest('#rl-mod')) rlMod(); else closeSheet(); } else toast(r.message || 'Bo‘lmadi', true); break; }
    case 'open': closeSheet(); go('/r/' + el.dataset.id); break;
    case 'sendto': rlSendTo(Number(el.dataset.id), el.dataset.c); break;
    case 'copy': { const url = location.origin + '/r/' + el.dataset.id; closeSheet(); try { if (navigator.share) await navigator.share({ title: 'Lahzam Reels', url }); else { await navigator.clipboard.writeText(url); toast('🔗 Havola nusxalandi'); } } catch (er) {} break; }
    case 'csend': rlCmtSend(); break;
    case 'cclose': rlCmtClose(); break;
    case 'clike': rlCLike(Number(el.dataset.cid)); break;
    case 'creply': { const c = RLC.list.find(q => q.id === Number(el.dataset.cid)); if (!c) break; RLC.reply = { id: c.id, un: c.un }; rlReplyBar(); const t = $('#rl-ct'); if (t) t.focus(); break; }
    case 'creply-x': RLC.reply = null; rlReplyBar(); $('#rl-ct')?.focus(); break;
    case 'cdel': { const cid = Number(el.dataset.cid), id = RLC.id; if (!confirm('Izoh o‘chirilsinmi?')) break; const gone = new Set([cid, ...RLC.list.filter(c => c.p === cid).map(c => c.id)]); RLC.list = RLC.list.filter(c => !gone.has(c.id)); rlCmtDraw(); RL_CMTS.set(id, RLC.list.slice()); const xx = RL.list.find(q => q.id === id); if (xx) { xx.cmts = Math.max(0, xx.cmts - gone.size); rlCounts(xx); } const r = await api('act', { method: 'POST', body: { t: 'rcdel', cid } }); if (!r.ok) toast(r.message || 'Bo‘lmadi', true); break; }
    case 'pick': $('#rl-file')?.click(); break;
    case 'pfopen': RL_START_ID = Number(el.dataset.id); RL.key = '#'; go('/reels/@' + el.dataset.u); break;
    case 'post': rlUpload(); break;
  }
});
function rlBurst(s, e) { const b = document.createElement('span'); b.className = 'rl-burst'; b.textContent = '❤️'; const r = s.getBoundingClientRect(); b.style.left = (e.clientX - r.left) + 'px'; b.style.top = (e.clientY - r.top) + 'px'; s.querySelectorAll('.rl-burst').forEach(x => x.remove()); s.appendChild(b); setTimeout(() => b.remove(), RMQ.matches ? 250 : 440); navigator.vibrate && navigator.vibrate(12); }
function rlCounts(x) { const s = document.querySelector(`.rl-s[data-id="${x.id}"]`); if (!s) return; const l = s.querySelector('[data-ract=like]'); l.classList.toggle('on', !!x.liked); l.innerHTML = RLI.heart(x.liked) + `<span>${rlNum(x.likes)}</span>`; s.querySelector('[data-ract=cmts] span').textContent = rlNum(x.cmts); }
// ❤️ layk darhol ko'rinadi, serverga esa 0,7 s dan keyin faqat oxirgi holat boradi (tez-tez bosilsa ham 1 ta so'rov)
const RL_LK = new Map();
function rlLike(s, x) {
  if (!x || RL.offline) return; const on = !x.liked; x.liked = on || undefined; x.likes = Math.max(0, x.likes + (on ? 1 : -1)); rlCounts(x);
  if (on) RL_LIKED.add(x.id); else RL_LIKED.delete(x.id); rlLikedSave();
  const st = RL_LK.get(x.id) || { sent: !on }; clearTimeout(st.t);
  st.t = setTimeout(async () => { const want = !!x.liked; if (want === st.sent) return; st.sent = want;
    const r = await api('act', { method: 'POST', body: { t: 'rlike', id: x.id, on: want } });
    if (r.ok) { if (!!x.liked === want) { x.likes = r.likes; rlCounts(x); } } else { st.sent = !want; toast(r.message || 'Bo‘lmadi', true); } }, 700);
  RL_LK.set(x.id, st);
}
// 🗑 reel butunlay yo'qoladi: lenta, profil, telefondagi video nusxasi, saqlangan ro'yxat — hammasidan
function rlForget(ids) {
  ids = (ids || []).map(Number).filter(Boolean); if (!ids.length) return false; const set = new Set(ids); let changed = false;
  const urls = RL.list.filter(x => set.has(x.id)).map(x => x.url);
  try { const saved = JSON.parse(localStorage.getItem('lz_rl_feed')) || []; saved.filter(x => set.has(x.id)).forEach(x => urls.push(x.url)); const keep = saved.filter(x => !set.has(x.id)); if (keep.length !== saved.length) localStorage.setItem('lz_rl_feed', JSON.stringify(keep)); } catch (e) {}
  if ('caches' in window) caches.open(RL_CACHE).then(c => urls.forEach(u => { c.delete(u); const o = RL_URLS.get(u); if (o) { URL.revokeObjectURL(o); RL_URLS.delete(u); } })).catch(() => {});
  try { const idx = rlIdx().filter(u => !urls.includes(u)); rlIdxSave(idx); } catch (e) {}
  RL_PF.forEach((v, k) => { const n = v.list.filter(x => !set.has(x.id)); if (n.length !== v.list.length) RL_PF.set(k, { at: 0, list: n }); });
  const cur = RL.list[RL.idx], before = RL.list.length; RL.list = RL.list.filter(x => !set.has(x.id));
  if (RL.list.length !== before) { changed = true; const k = cur ? RL.list.findIndex(x => x.id === cur.id) : -1; RL.idx = k >= 0 ? k : Math.min(RL.idx, Math.max(0, RL.list.length - 1)); }
  return changed;
}
function rlDrop(id) { rlForget([id]); rlFeedSave(); if (route()[0] === 'reels') rlBuild(true); else if (route()[0] === 'profile') rlProfile(); }

/* 💬 Izohlar — Instagramdek butun ekran: layk, javob, yozish maydoni klaviatura ustida */
const RLC = { id: 0, list: [], reply: null };
const RL_CLIKED = (() => { try { return new Set(JSON.parse(localStorage.getItem('lz_rl_cliked')) || []); } catch (e) { return new Set(); } })();
const rlCLikedSave = () => { try { localStorage.setItem('lz_rl_cliked', JSON.stringify([...RL_CLIKED].slice(-3000))); } catch (e) {} };
function rlCmtRow(c, own) {
  const a = user(c.uid), u = me(), liked = RL_CLIKED.has(c.id), n = (c.lk || 0);
  return `<div class="rl-c${c.p ? ' sub' : ''}" data-cid="${c.id}">${a ? avatar(a, c.p ? 28 : 34) : `<span class="av" style="width:34px;height:34px;border-radius:50%;background:#555;display:inline-flex;align-items:center;justify-content:center">${rlEsc((c.nm || '?')[0])}</span>`}
    <div class="rl-cb"><div><b>${rlEsc(c.nm || c.un)}</b> <span class="muted">${c.tmp ? 'yuborilmoqda…' : ago(c.t)}</span></div><p>${linkify(c.text, false)}</p>
      <div class="rl-ca">${c.tmp ? '' : `<button data-ract="creply" data-cid="${c.id}">Javob berish</button>`}${u && !c.tmp && (c.uid === u.id || own || isAdmin()) ? `<button data-ract="cdel" data-cid="${c.id}" data-id="${RLC.id}">O‘chirish</button>` : ''}</div></div>
    ${c.tmp ? '' : `<button class="rl-cl-h${liked ? ' on' : ''}" data-ract="clike" data-cid="${c.id}" aria-label="Yoqtirish">${RLI.heart(liked).replace('width="30" height="30"', 'width="18" height="18"').replace(/stroke="#fff"/, 'stroke="currentColor"')}<span>${n ? rlNum(n) : ''}</span></button>`}</div>`;
}
function rlCmtDraw() {
  const cl = $('#rl-cl'); if (!cl) return; const x = RL.list.find(q => q.id === RLC.id), own = x && x.mine;
  const top = RLC.list.filter(c => !c.p || !RLC.list.some(p => p.id === c.p)), kids = id => RLC.list.filter(c => c.p === id);
  cl.innerHTML = RLC.list.length ? top.map(c => rlCmtRow(c, own) + kids(c.id).map(k => rlCmtRow(k, own)).join('')).join('') : '<div class="rl-cp-e"><div style="font-size:44px">💬</div><b>Hali izoh yo‘q</b><span class="muted">Birinchi bo‘lib yozing</span></div>';
  const h = $('#rl-cp .rl-cp-h b span'); if (h) h.textContent = RLC.list.length || '';
}
function rlReplyBar() { const r = $('#rl-rbar'), t = $('#rl-ct'); if (!r) return; r.innerHTML = RLC.reply ? `<span>↩️ <b>@${rlEsc(RLC.reply.un)}</b> ga javob</span><button type="button" data-ract="creply-x" aria-label="Bekor qilish">✕</button>` : ''; r.hidden = !RLC.reply; if (t) t.placeholder = RLC.reply ? '@' + RLC.reply.un + ' ga javob…' : 'Izoh yozing…'; }
const rlGrow = t => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 130) + 'px'; };
async function rlCmts(x) {
  if (!x) return; const u = me(); RLC.id = x.id; RLC.reply = null;
  if (!$('#rl-cp')) {
    const d = document.createElement('div'); d.id = 'rl-cp'; d.className = 'rl-cp'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Izohlar');
    d.innerHTML = `<div class="rl-cp-h"><i class="rl-gr" aria-hidden="true"></i><b>Izohlar <span></span></b><button class="rl-cp-x" data-ract="cclose" aria-label="Yopish">✕</button></div>
      <div class="rl-cp-l" id="rl-cl"><div class="rl-cp-e"><span class="rl-spin dark"></span></div></div>
      ${u ? `<div class="rl-cp-in"><div class="cbar" id="rl-rbar" hidden></div><div class="rl-cp-row">${avatar(u, 32)}<textarea id="rl-ct" rows="1" maxlength="300" placeholder="Izoh yozing…" enterkeyhint="send" autocomplete="off"></textarea><button class="rl-cp-s" data-ract="csend" aria-label="Yuborish"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button></div></div>` : ''}`;
    const dm = document.createElement('div'); dm.id = 'rl-dim'; dm.addEventListener('click', () => rlCmtClose()); document.body.append(dm, d); RLC.op = document.activeElement; void d.offsetWidth; dm.classList.add('open'); d.classList.add('open');
    const t = $('#rl-ct'); if (t) { t.addEventListener('input', () => rlGrow(t)); t.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); rlCmtSend(); } }); }
    try { history.pushState({ rlcp: 1 }, ''); } catch (e) {}
  }
  rlReplyBar();
  const hit = RL_CMTS.get(x.id); if (hit) { RLC.list = hit.slice(); rlCmtDraw(); }
  const r = await api('act', { method: 'POST', body: { t: 'rcmts', id: x.id } }); if (RLC.id !== x.id || !$('#rl-cp')) return;
  if (!r.ok) { if (!hit) $('#rl-cl').innerHTML = `<div class="rl-cp-e"><span class="muted">${rlEsc(r.message || 'Yuklab bo‘lmadi')}</span></div>`; return; }
  RLC.list = r.list.concat(RLC.list.filter(c => c.tmp)); RL_CMTS.set(x.id, r.list); rlCmtDraw();
}
const RL_CMTS = new Map();
function rlCmtClose(fromPop) { const d = $('#rl-cp'); if (!d) return; d.removeAttribute('id'); d.inert = true; d.style.transform = ''; d.classList.remove('open'); const dm = $('#rl-dim'); if (dm) { dm.removeAttribute('id'); dm.style.opacity = ''; dm.classList.remove('open'); dm.classList.add('rl-dimo'); setTimeout(() => dm.remove(), 260); } setTimeout(() => d.remove(), 260); if (RLC.op && RLC.op.isConnected) RLC.op.focus({ preventScroll: true }); RLC.reply = null; if (!fromPop) try { if (history.state && history.state.rlcp) history.back(); } catch (e) {} }
window.addEventListener('popstate', () => { if ($('#rl-cp')) rlCmtClose(true); });
async function rlCmtSend() {
  const t = $('#rl-ct'), id = RLC.id; const body = (t && t.value || '').trim(); if (!body || !id) return; if (typeof guard === 'function' && !guard('reply', body)) return;
  const u = me(), parent = RLC.reply ? RLC.reply.id : undefined, tmp = { id: 'tmp' + Date.now(), uid: u.id, un: u.u, nm: u.name, text: body, t: Date.now(), tmp: true, p: parent };
  if (parent) { const pc = RLC.list.find(c => c.id === parent); if (pc && pc.p) tmp.p = pc.p; }
  RLC.list.push(tmp); t.value = ''; rlGrow(t); RLC.reply = null; rlReplyBar(); rlCmtDraw(); t.focus(); // ⚡ darhol ko'rinadi, klaviatura yopilmaydi
  const row = document.querySelector(`.rl-c[data-cid="${tmp.id}"]`); row && row.scrollIntoView({ block: 'nearest' });
  const r = await api('act', { method: 'POST', body: { t: 'rcmt', id, body, parent } });
  const i = RLC.list.indexOf(tmp);
  if (!r.ok) { if (i > -1) RLC.list.splice(i, 1); rlCmtDraw(); if (t && !t.value) t.value = body; toast(r.message || 'Bo‘lmadi', true); return; }
  if (i > -1) { RLC.list[i] = { ...tmp, id: r.id, tmp: undefined }; } RL_CMTS.set(id, RLC.list.filter(c => !c.tmp)); rlCmtDraw();
  const x = RL.list.find(q => q.id === id); if (x) { x.cmts++; rlCounts(x); }
}
const RL_CLK = new Map();
function rlCLike(cid) {
  const c = RLC.list.find(q => q.id === cid); if (!c || c.tmp) return; const on = !RL_CLIKED.has(cid);
  if (on) RL_CLIKED.add(cid); else RL_CLIKED.delete(cid); rlCLikedSave(); c.lk = Math.max(0, (c.lk || 0) + (on ? 1 : -1)); rlCmtDraw(); navigator.vibrate && navigator.vibrate(8);
  const st = RL_CLK.get(cid) || { sent: !on }; clearTimeout(st.t);
  st.t = setTimeout(async () => { const want = RL_CLIKED.has(cid); if (want === st.sent) return; st.sent = want; const r = await api('act', { method: 'POST', body: { t: 'rclike', cid, on: want } }); if (!r.ok) st.sent = !want; }, 700);
  RL_CLK.set(cid, st);
}
/* 📤 Ulashish: chatga (karta bo'lib boradi) yoki havola */
function rlShare(x) {
  if (!x) return; const u = me(); if (!u) return go('/kirish');
  const list = DB.chats.filter(c => c.members.includes(u.id) && !isSaved(c)).sort((a, b) => (b.msgs.at(-1)?.t || 0) - (a.msgs.at(-1)?.t || 0)).slice(0, 30);
  sheet(`<h2>Ulashish</h2><button class="btn full" data-ract="copy" data-id="${x.id}" style="border-radius:999px;margin-bottom:10px">🔗 Havolani ulashish / nusxalash</button>
    <div class="card" style="padding:4px 16px"><button class="li" style="width:100%;text-align:left" data-ract="sendto" data-id="${x.id}" data-c="saved">${savedAv(40)}<b>Saqlangan xabarlar</b></button>
    ${list.map(c => `<button class="li" style="width:100%;text-align:left" data-ract="sendto" data-id="${x.id}" data-c="${c.id}">${chatAv(c, u, 40)}<b>${rlEsc(chatName(c, u))}</b></button>`).join('')}</div>`);
}
async function rlSendTo(id, cid) {
  const x = RL.list.find(q => q.id === id); if (!x) return;
  if (cid === 'saved') { const sv = DB.chats.find(c => isSaved(c) && c.members.includes(me().id)); if (sv) cid = sv.id; else { const r = await api('act', { method: 'POST', body: { t: 'saved' } }); if (!r.chat) { toast(r.message || 'Bo‘lmadi', true); return; } cid = r.chat; } }
  closeSheet(); await server({ t: 'msg', chat: cid, body: `[reel:${x.id}]\n${x.poster || ''}\n${(x.cap || '').slice(0, 100)}` }, 'Yuborildi 🎬');
}
const REELRE = /^\[reel:(\d+)\]\n?(https:\/\/[^\s]+)?\n?([\s\S]*)$/;
const reelOf = m => m && !m.img && !m.poll && !m.game && REELRE.exec(m.text || '');
function chatReelCard(m) {
  const [, id, poster, cap] = reelOf(m), ok = poster && /^https:\/\/(img\.lahzam\.uz|pub-[a-z0-9]+\.r2\.dev)\//.test(poster);
  return `<a href="/r/${id}" data-link class="pcard rl-card">${ok ? `<img src="${rlEsc(poster)}" alt="" loading="lazy">` : '<span class="rl-card-ph">🎬</span>'}<span class="rl-card-play">▶</span>
    <span class="pc-t">${rlEsc(cap || 'Lahzam Reel')}</span><span class="pc-f">🎬 Reelni ochish ›</span></a>`;
}

/* ⋯ Menyu: shikoyat, o'chirish, moderator */
function rlMenu(x) {
  if (!x) return;
  const R = [['musiqa', '🎵 Musiqa bor'], ['18', '🔞 Behayo / nomaqbul'], ['haqorat', '🤬 Haqorat'], ['spam', '📢 Spam'], ['yolgon', '❌ Yolg‘on ma’lumot'], ['boshqa', '❓ Boshqa']];
  sheet(`<h2>Reel</h2>${x.mine || isAdmin() ? `<button class="btn full" data-ract="del" data-id="${x.id}" style="border-radius:999px;margin-bottom:8px;background:#E5484D;color:#fff">🗑 Reelni o‘chirish</button>` : ''}
    ${isAdmin() ? `<button class="btn full" data-ract="${x.hid ? 'unhide' : 'hide'}" data-id="${x.id}" style="border-radius:999px;margin-bottom:8px">${x.hid ? '✅ Qaytarish' : '🚫 Yashirish (moderator)'}</button>` : ''}
    ${!x.mine ? `<p class="muted" style="margin:8px 0 6px">🚩 Shikoyat qilish — sababi:</p><div class="card" style="padding:4px 16px">${R.map(([k, t]) => `<button class="li" style="width:100%;text-align:left" data-ract="report" data-id="${x.id}" data-r="${k}">${t}</button>`).join('')}</div>
    <p class="muted" style="font-size:12px;margin-top:8px">3 ta shikoyat bo‘lsa reel avtomatik yashiriladi va moderator tekshiradi.</p>` : ''}`);
}
async function rlMod() {
  const open = !!$('#rl-mod');
  if (!open) sheet(`<h2>🚩 Reels moderatsiyasi</h2><div id="rl-mod"><div class="rl-empty" style="min-height:120px"><span class="rl-spin dark"></span></div></div>`);
  const r = await api('act', { method: 'POST', body: { t: 'rmod' } }), box = $('#rl-mod'); if (!box) return;
  if (!r.ok) { box.innerHTML = `<p class="muted">${rlEsc(r.message || 'Bo‘lmadi')}</p>`; return; }
  box.innerHTML = r.list.length ? r.list.map(x => `<div class="rl-mrow">${x.poster ? `<img src="${rlEsc(x.poster)}" alt="">` : '<span class="rl-card-ph">🎬</span>'}
    <div style="flex:1;min-width:0"><b>@${rlEsc(x.un)}</b> ${x.hid ? '<span class="rl-tag">yashirin</span>' : ''}<span class="muted" style="display:block;font-size:12px">🚩 ${x.rep || 0} ta · ${rlEsc(x.why || '—')}</span><span class="muted" style="display:block;font-size:12px">${rlEsc((x.cap || '').slice(0, 60))}</span>
    <div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap"><button class="pill" data-ract="open" data-id="${x.id}">▶ Ko‘rish</button><button class="pill" data-ract="${x.hid ? 'unhide' : 'hide'}" data-id="${x.id}">${x.hid ? '✅ Qaytarish' : '🚫 Yashirish'}</button><button class="pill" data-ract="del" data-id="${x.id}" style="color:#E5484D">🗑 O‘chirish</button></div></div></div>`).join('')
    : '<p class="muted" style="text-align:center;padding:20px 0">Shikoyat yo‘q ✅</p>';
}

/* ---------------- ⬆️ Yuklash: telefonda siqish → R2'ga to'g'ridan-to'g'ri ---------------- */
const RLUP = { file: null, meta: null, busy: false };
function rlUpSheet() {
  const u = me(); if (!u) return go('/kirish');
  if (RL.offline) return toast('Internet yo‘q', true);
  RLUP.file = null; RLUP.meta = null;
  const lim = u.star ? 10 : 2;
  sheet(`<h2>🎬 Reel joylash</h2>
    <div class="rl-rules"><b>Qoidalar</b><span>🚫 Musiqa qo‘yilgan videolar</span><span>🚫 Behayo, avrat ochiq yoki haqoratli kontent</span><span>🚫 Birovning videosini ruxsatsiz joylash</span><span class="muted">Qoidaga zid reel shikoyatdan keyin o‘chiriladi.</span></div>
    <p class="muted" style="margin:10px 0" id="rl-left">1 daqiqagacha · kuniga ${lim} ta${u.star ? '' : ' · ✦ Lahzam+ bilan kuniga 10 ta'}</p>
    <input type="file" id="rl-file" accept="video/mp4,video/quicktime,video/webm,video/*" hidden>
    <button class="rl-pick" data-ract="pick" id="rl-pk"><span style="font-size:40px">📹</span><b>Video tanlash</b><span class="muted">yoki kameradan</span></button>
    <textarea id="rl-cap" maxlength="${u.star ? 500 : 200}" rows="2" placeholder="Izoh (ixtiyoriy)" style="width:100%;margin-top:10px"></textarea>
    <div id="rl-prog" class="rl-prog" hidden><i></i><span></span></div>
    <button class="btn acc full" id="rl-go" data-ract="post" style="border-radius:999px;margin-top:10px" disabled>Joylash</button>`);
  api('act', { method: 'POST', body: { t: 'rleft' } }).then(r => { const el = $('#rl-left'); if (!r.ok || !el) return; RL.left = r.left; el.innerHTML = `1 daqiqagacha · bugun <b>${r.left}</b> ta qoldi${u.star ? '' : ' · ✦ Lahzam+ bilan kuniga 10 ta'}`; });
}
document.addEventListener('change', async e => {
  if (e.target.id !== 'rl-file') return; const f = e.target.files && e.target.files[0]; if (!f) return;
  const pk = $('#rl-pk'), go_ = $('#rl-go');
  try {
    const meta = await rlProbe(f);
    if (meta.dur > 61) { toast('Reel 1 daqiqagacha bo‘lsin ⏱', true); return; }
    RLUP.file = f; RLUP.meta = meta;
    pk.innerHTML = `<video src="${meta.url}" muted playsinline loop autoplay style="max-height:220px;border-radius:14px;max-width:100%"></video><span class="muted">${Math.round(meta.dur)} s · ${(f.size / 1048576).toFixed(1)} MB · boshqasini tanlash</span>`;
    go_.disabled = false;
  } catch (er) { toast('Bu videoni o‘qib bo‘lmadi 😕 Galereyadagi boshqa videoni yoki kameradan yangi video tanlang', true); }
});
// 🎞 MP4/MOV ichidan davomiylik va o'lchamni o'qiydi (brauzer videoni ocha olmasa ham, masalan iPhone HEVC)
async function rlBoxMeta(f) { // moov boshida yoki oxirida bo'ladi — faqat shu qismlar o'qiladi (katta faylda ham xotira yetadi)
  const M = 6 * 1048576, parts = f.size <= 2 * M ? [f] : [f.slice(0, M), f.slice(f.size - M)];
  for (const part of parts) { const r = await rlBoxScan(new Uint8Array(await part.arrayBuffer())); if (r.dur > 0) return r; }
  return { dur: 0, w: 0, h: 0 };
}
function rlBoxScan(buf) {
  const dv = new DataView(buf.buffer); let dur = 0, w = 0, h = 0;
  const find = (tag, from = 0) => { const t = [...tag].map(c => c.charCodeAt(0)); for (let i = from; i < buf.length - 4; i++) if (buf[i] === t[0] && buf[i + 1] === t[1] && buf[i + 2] === t[2] && buf[i + 3] === t[3]) return i; return -1; };
  const mv = find('mvhd'); if (mv > 0) { const ver = buf[mv + 4], o = mv + 8; if (ver === 1) { const ts = dv.getUint32(o + 16), d = Number(dv.getBigUint64(o + 20)); dur = d / ts; } else { const ts = dv.getUint32(o + 8), d = dv.getUint32(o + 12); dur = d / ts; } }
  for (let at = 0, k = 0; k < 4; k++) { const th = find('tkhd', at); if (th < 0) break; at = th + 4; const ver = buf[th + 4], end = th + 4 + (ver === 1 ? 92 : 80); const ww = dv.getUint32(end - 4) / 65536 - 0, hh = dv.getUint32(end) / 65536; if (ww > 0 && hh > 0) { w = Math.round(dv.getUint32(end - 4) / 65536); h = Math.round(hh); break; } }
  return { dur, w, h };
}
function rlProbe(f) {
  const url = URL.createObjectURL(f);
  const viaVideo = new Promise(ok => {
    const v = document.createElement('video'); v.preload = 'metadata'; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', '');
    v.style.cssText = 'position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0'; document.body.appendChild(v); // iPhone: DOMda bo'lmasa metadata yuklamaydi
    const fin = r => { clearTimeout(t); v.remove(); ok(r); };
    const t = setTimeout(() => fin(null), 8000);
    v.onloadedmetadata = () => { if (isFinite(v.duration) && v.duration > 0) fin({ dur: v.duration, w: v.videoWidth, h: v.videoHeight, ok: true }); };
    v.ondurationchange = v.onloadedmetadata;
    v.onerror = () => fin(null);
    v.src = url; v.load();
  });
  return viaVideo.then(async r => {
    if (r && r.w && r.h) return { url, ...r };
    const b = await rlBoxMeta(f).catch(() => ({})); // ochilmasa — fayl ichidan o'qiymiz
    const dur = (r && r.dur) || b.dur;
    if (!(dur > 0)) throw new Error('nometa');
    return { url, dur, w: (r && r.w) || b.w || 720, h: (r && r.h) || b.h || 1280, ok: !!r };
  });
}
const rlProg = (k, txt) => { const p = $('#rl-prog'); if (!p) return; p.hidden = false; p.querySelector('i').style.transform = `scaleX(${Math.max(0, Math.min(1, k))})`; p.querySelector('span').textContent = txt; };
function rlRecType() {
  if (!window.MediaRecorder) return null;
  for (const t of ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']) try { if (MediaRecorder.isTypeSupported(t)) return t; } catch (e) {}
  return null;
}
// 🗜 720p gacha qayta yozish (video real vaqtda o'ynaladi — 1 daqiqalik video ~1 daqiqa)
// 🗜 720p gacha qayta yozish (video real vaqtda o'ynaladi — 1 daqiqalik video ~1 daqiqa).
// iPhone: video va ovoz "Joylash" bosilgan zahoti (sinxron) ishga tushadi, aks holda brauzer ovozni bloklaydi
function rlCompress(f, meta, onP, opt = {}) {
  const type = rlRecType(); if (!type || !meta.ok) return Promise.reject(new Error('norec'));
  const sc = Math.min(1, 720 / Math.min(meta.w, meta.h), 1280 / Math.max(meta.w, meta.h));
  const W = Math.round(meta.w * sc / 2) * 2, H = Math.round(meta.h * sc / 2) * 2;
  const v = document.createElement('video'); v.playsInline = true; v.setAttribute('playsinline', ''); v.muted = !!opt.noAudio; v.volume = 1; v.src = meta.url;
  v.style.cssText = 'position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0'; document.body.appendChild(v);
  let ac = null, dst = null; try { ac = new (window.AudioContext || window.webkitAudioContext)(); const src = ac.createMediaElementSource(v); dst = ac.createMediaStreamDestination(); src.connect(dst); ac.resume(); } catch (e) { ac = null; dst = null; }
  const started = v.play().catch(() => { v.muted = true; return v.play(); }); // shu yerda — bosish ichida
  return (async () => {
    try {
      await started; v.pause(); v.currentTime = 0; await new Promise(r => { v.onseeked = r; setTimeout(r, 1500); });
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
      const stream = cv.captureStream(30); if (dst && !v.muted && !opt.noAudio) dst.stream.getAudioTracks().forEach(t => stream.addTrack(t));
      const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 1_500_000, audioBitsPerSecond: 96_000 }), parts = [];
      rec.ondataavailable = e => e.data && e.data.size && parts.push(e.data);
      const done = new Promise(r => rec.onstop = r);
      g.drawImage(v, 0, 0, W, H); rec.start(1000); await v.play();
      await new Promise(res => {
        const draw = () => { g.drawImage(v, 0, 0, W, H); onP(v.currentTime / meta.dur); if (v.ended || v.currentTime >= meta.dur - 0.05) return res(); v.requestVideoFrameCallback ? v.requestVideoFrameCallback(draw) : requestAnimationFrame(draw); };
        v.onended = () => res(); draw();
      });
      rec.stop(); await done;
      const out = new Blob(parts, { type: type.startsWith('video/mp4') ? 'video/mp4' : 'video/webm' });
      if (out.size < 2000) throw new Error('empty');
      return { blob: out, w: W, h: H };
    } finally { try { v.pause(); v.remove(); } catch (e) {} try { ac && ac.close(); } catch (e) {} }
  })();
}
function rlPoster(url) {
  return new Promise(ok => {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    const fin = () => { try { const sc = Math.min(1, 480 / v.videoWidth), c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * sc); c.height = Math.round(v.videoHeight * sc); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', .72)); } catch (e) { ok(null); } };
    v.onloadeddata = () => { v.currentTime = Math.min(0.5, (v.duration || 1) / 3); }; v.onseeked = fin; v.onerror = () => ok(null); setTimeout(() => ok(null), 8000);
  });
}
async function rlUpload() {
  if (RLUP.busy) return; const f = RLUP.file, meta = RLUP.meta; if (!f || !meta) return toast('Avval video tanlang', true);
  const cap = ($('#rl-cap') && $('#rl-cap').value || '').trim(); if (cap && typeof guard === 'function' && !guard('post', cap)) return;
  RLUP.busy = true; const btn = $('#rl-go'); if (btn) btn.disabled = true;
  try {
    let blob = f, w = meta.w, h = meta.h;
    const okType = /^video\/(mp4|webm|quicktime)$/.test(f.type) || /\.(mp4|mov|m4v|webm)$/i.test(f.name || ''), big = f.size > 15 * 1048576 || Math.max(meta.w, meta.h) > 1930; // ⚡ 15 MB gacha va 1080p gacha bo'lsa siqilmaydi — darhol yuklanadi
    if (big || !okType) {
      rlProg(0, 'Video siqilmoqda… ilovadan chiqmang');
      try { const c = await rlCompress(f, meta, k => rlProg(k * .5, `Siqilmoqda… ${Math.round(k * 100)}%`)); blob = c.blob; w = c.w; h = c.h; }
      catch (e) { if (!okType || f.size > 40 * 1048576) throw new Error('Videoni siqib bo‘lmadi. 40 MB gacha video tanlang (yoki kamerada 720p/1080p qilib yozing)'); blob = f; }
    }
    const type = /webm/.test(blob.type) ? 'video/webm' : 'video/mp4'; blob = blob.type === type ? blob : new Blob([blob], { type });
    if (blob.size > 40 * 1048576) throw new Error('Video juda katta (40 MB gacha)');
    rlProg(.5, 'Muqova tayyorlanmoqda…'); const poster = await rlPoster(meta.url);
    const r = await api('act', { method: 'POST', body: { t: 'rup', type, size: blob.size, dur: meta.dur } });
    if (!r.ok) throw new Error(r.message || 'Yuklab bo‘lmadi');
    if (r.cors) console.warn('R2 CORS:', r.cors);
    await new Promise((ok, no) => {
      const x = new XMLHttpRequest(); x.open('PUT', r.put); x.setRequestHeader('Content-Type', type);
      x.upload.onprogress = e => e.lengthComputable && rlProg(.5 + .48 * e.loaded / e.total, `Yuklanmoqda… ${Math.round(e.loaded / e.total * 100)}%`);
      x.onload = () => x.status >= 200 && x.status < 300 ? ok() : no(new Error('Yuklash xatosi ' + x.status)); x.onerror = () => no(new Error(isAdmin() && r.cors ? 'R2 CORS sozlanmagan: ' + r.cors : 'Internet uzildi, qayta urinib ko‘ring')); x.send(blob);
    });
    rlProg(.99, 'Joylanmoqda…');
    const p = await api('act', { method: 'POST', body: { t: 'rpost', key: r.key, poster, dur: meta.dur, w, h, cap } });
    if (!p.ok) throw new Error(p.message || 'Joylab bo‘lmadi');
    closeSheet(); toast('🎬 Reel joylandi!'); if (RL.left != null) RL.left = Math.max(0, RL.left - 1);
    const u = me(), x = { id: p.id, uid: u.id, un: u.u, nm: u.name, url: '', poster, dur: meta.dur, w, h, cap, likes: 0, cmts: 0, views: 0, t: Date.now(), mine: true };
    x.url = URL.createObjectURL(blob); RL_URLS.set(x.url, x.url); // o'zimniki darhol telefondan o'ynaydi
    const g = await api('act', { method: 'POST', body: { t: 'rget', id: p.id } }); if (g.ok && g.reel) { RL_OWN.add(g.reel.url); RL_URLS.set(g.reel.url, x.url); Object.assign(x, g.reel); }
    if (route()[0] !== 'reels' || RL.byUser) go('/reels');
    RL.list.unshift(x); RL.idx = 0; rlFeedSave(); rlBuild(true); $('#rl-feed')?.scrollTo(0, 0);
  } catch (e) { toast(e.message || 'Bo‘lmadi', true); const pr = $('#rl-prog'); if (pr) pr.hidden = true; }
  finally { RLUP.busy = false; const b2 = $('#rl-go'); if (b2) b2.disabled = false; }
}

// video ochilmasa (serverda o'chirilgan bo'lishi mumkin): tekshiramiz va ro'yxatdan ham chiqaramiz. CSP tufayli inline onerror emas — capture listener
document.addEventListener('error', e => { const v = e.target; if (!v || v.tagName !== 'VIDEO') return; const s = v.closest && v.closest('.rl-s'); if (!s || navigator.onLine === false || RL.offline) return; const id = Number(s.dataset.id);
  api('act', { method: 'POST', body: { t: 'rget', id } }).then(r => { if (r.status === 404) rlDrop(id); }); }, true);
window.__rl = 1; // birinchi chizish bu bo'limdan oldin bo'lgan bo'lsa — /reels yoki /r/ID qayta chiziladi

if (route()[0] === 'reels') render();

})();

/* 🖱 Glitch uchqun kursor: sichqoncha bilan ishlaydigan kompyuterlarda. Strelka hamma joyda bir xil (tugma ustida ham), harakatda uchqunlar, bosganda glitch portlash */
(() => {
  const fine = matchMedia('(hover:hover) and (pointer:fine)'); if (!fine.matches) return;
  const root = document.documentElement; root.classList.add('gcur');
  const PTR = 'a,button,[data-act],label,summary,select,[role=button],[role=tab],[role=menuitem]'; // bosilganda uchqun ko'proq
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const cv = document.createElement('canvas'); cv.id = 'gspark'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
  const cx = cv.getContext('2d'), Q = [], C = ['#00F0FF', '#FF2BD6', '#FF5A1F', '#FFB020', '#ffffff'];
  let dpr = 1, raf = 0, lx = null, ly = null;
  const fit = () => { dpr = Math.min(1.5, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  fit(); addEventListener('resize', fit);
  const emit = (x, y, n, burst) => { if (Q.length > 260) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, sp = burst ? 2 + Math.random() * 5 : Math.random() * 1.4; Q.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + (burst ? 0 : .35), l: 1, c: C[Math.random() * 5 | 0], s: 1.5 + Math.random() * 2.5, b: Math.random() < (burst ? .6 : .28) }); } if (!raf) raf = requestAnimationFrame(loop); };
  const loop = () => {
    raf = 0; cx.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = Q.length - 1; i >= 0; i--) { const p = Q[i]; p.x += p.vx; p.y += p.vy; p.vx *= .97; p.vy *= .97; p.l -= .028; if (p.l <= 0) { Q.splice(i, 1); continue; }
      cx.globalAlpha = p.l;
      if (p.b) { const jx = Math.random() < .15 ? (Math.random() - .5) * 10 : 0, w = p.s * 3.2 * (Math.random() < .2 ? 2.4 : 1), h = p.s * 1.1;
        cx.fillStyle = '#00F0FF'; cx.fillRect(p.x + jx - 1.5, p.y, w, h); cx.fillStyle = '#FF2BD6'; cx.fillRect(p.x + jx + 1.5, p.y, w, h); cx.fillStyle = p.c; cx.fillRect(p.x + jx, p.y, w, h); }
      else { cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, p.s * p.l, 0, 7); cx.fill(); } }
    cx.globalAlpha = 1; if (Q.length) raf = requestAnimationFrame(loop);
  };
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || RM.matches) return; const sp = lx == null ? 0 : Math.hypot(e.clientX - lx, e.clientY - ly); lx = e.clientX; ly = e.clientY; emit(lx, ly, 1 + Math.min(4, sp / 8 | 0), false); }, { passive: true });
  addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || RM.matches) return; emit(e.clientX, e.clientY, e.target instanceof Element && e.target.closest(PTR) ? 14 : 6, true); }, { passive: true }); // 🖱 v1.86.2: bosganda uchqunlar kamroq
  document.addEventListener('mouseleave', () => { lx = ly = null; });
})();

/* 👆 Har bir tugma bosilganda silliq "cho'kadi" va qaytadi (tez bosishda ham ko'rinadi). transform'ga tegmaydi — `scale` alohida xususiyat */
(() => {
  if (!Element.prototype.animate || !CSS.supports('scale', '1') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('prs'); const MO = window.__mo;
  const SEL = 'button,.btn,.pill,.ibtn,[data-act],a[data-link],label.cam,.chip,summary', NO = '.xo-c,.mn-c,.tet-pad *,.scrim,.dock *,video,.rl-s,#mctx-dim,[data-noprs]'; let P = null;
  const end = () => { if (!P) return; const p = P; P = null; const wait = Math.max(0, MO('mo-press') - (performance.now() - p.t)); setTimeout(() => { const s = getComputedStyle(p.el).scale; p.a.cancel(); p.el.animate([{ scale: s === 'none' ? 1 : s }, { scale: 1 }], { duration: MO('mo-state'), easing: MO('ez-in') }); }, wait); };
  document.addEventListener('pointerdown', e => {
    if (e.button) return; const el = e.target.closest && e.target.closest(SEL); if (!el || el.disabled || el.matches(NO) || el.closest('.scrim') === el) return; end();
    const r = el.getBoundingClientRect(); if (r.height > 460) return; const ic = el.closest('article') && el.matches('.pill') && el.querySelector('svg'), k = ic ? .94 : r.width > 300 ? .98 : r.width > 120 ? .96 : .94, x = ic || el; // post tugmalarida faqat belgi kichrayadi, bosish joyi qimirlamaydi
    P = { el: x, t: performance.now(), a: x.animate([{ scale: 1 }, { scale: k }], { duration: MO('mo-press'), easing: MO('ez-in'), fill: 'forwards' }) };
  }, { passive: true, capture: true });
  ['pointerup', 'pointercancel', 'blur'].forEach(v => addEventListener(v, end, { passive: true, capture: true }));
})();
