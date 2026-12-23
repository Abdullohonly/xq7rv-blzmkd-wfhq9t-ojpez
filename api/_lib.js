import { bump, ubump, cget, cset, cacheOn } from './_cache.js';
// Lahzam server yordamchilari: sessiya, Google tekshiruvi, parol xeshi
import { sql as dbSql } from './_db.js';
import { heavyScrypt } from './_heavy.js';
import { createHmac, timingSafeEqual, scrypt as _scrypt, randomBytes } from 'node:crypto';
import { promisify } from 'node:util';

const localScrypt = promisify(_scrypt);
// 🧮 scrypt og'ir (Workers bepul tarifida 10 ms CPU): Supabase Edge Function'da hisoblanadi; u sozlanmagan bo'lsa — shu yerda
const scrypt = (pw, salt, len, opts) => heavyScrypt(pw, salt, len, opts, localScrypt);
export const OWNER_EMAIL = 'musoxonshovkatov@gmail.com';
// 🚫 Taqiqlangan usernamelar (aniq mos kelsa)
export const RESERVED = [
  // tizim va rollar
  'admin', 'administrator', 'root', 'system', 'sys', 'moderator', 'mod', 'mods', 'owner', 'staff', 'team', 'support', 'help', 'yordam', 'security', 'xavfsizlik', 'bot', 'robot', 'null', 'undefined', 'anonymous', 'anonim', 'guest', 'mehmon', 'test', 'user', 'users',
  // Lahzam nomi va rasmiy akkauntlar
  'lahzam', 'lahza', 'lahzamuz', 'lahzam.uz', 'official', 'rasmiy', 'news', 'yangiliklar', 'updates', 'info', 'contact', 'aloqa', 'feedback', 'abuse', 'report', 'shikoyat',
  // hammani belgilash
  'everyone', 'here', 'all', 'hamma', 'barcha', 'channel',
  // ilova sahifalari va yo'llari
  'api', 'www', 'web', 'app', 'mail', 'email', 'me', 'home', 'login', 'kirish', 'logout', 'chiqish', 'signup', 'register', 'auth', 'account', 'profile', 'settings', 'sozlamalar', 'search', 'qidiruv', 'notifications', 'explore', 'groups', 'guruhlar', 'shaxsiy', 'oyinlar', 'reyting', 'statistika', 'shartlar', 'maxfiylik', 'qoidalar',
  // ⭐ Yulduz va to'lovlar (firibgarlikka qarshi)
  'yulduz', 'star', 'premium', 'pro', 'verified', 'verify', 'tasdiq', 'billing', 'payment', 'tolov', 'pay', 'click', 'payme', 'uzcard', 'humo',
  // o'yin akkauntlari
  'flappy', 'tetris', '2048', 'mines', 'xo',
  // ega
  'musoxon', 'musoojon'
];
// 🚫 Ichida shu so'z bo'lsa ham taqiqlanadi (soxta rasmiy akkauntlarga qarshi): masalan "lahzam_admin", "official.uz"
export const RESERVED_PARTS = ['admin', 'lahzam', 'official', 'rasmiy', 'moderator', 'support', 'everyone'];
const COOKIE = 'lz_s';
const MONTH = 30 * 24 * 3600;

export const sql = dbSql; // Supabase (Hyperdrive) — Neon bilan bir xil interfeys
// 👑 Egalar: birinchisi asosiy ega (eski frazasi shu), ikkinchisi — hammuassis. Ikkalasi ham to'liq Owner
export const OWNER_EMAILS = [OWNER_EMAIL, 'abdulloh05.01.2009@gmail.com'];
export const isOwnerEmail = e => OWNER_EMAILS.includes(String(e || '').toLowerCase());
// 🛡 Adminlar: ega + qo'shimcha adminlar. Har biri admin panelga o'z sirli frazasi bilan kiradi (birinchi kirishda o'rnatadi)
export const ADMIN_EMAILS = OWNER_EMAILS;
export const isAdminEmail = e => ADMIN_EMAILS.includes(String(e || '').toLowerCase());
export const phraseKey = u => String(u.email || '').toLowerCase() === OWNER_EMAIL ? 'phrase' : 'phrase:' + Number(u.id); // har egaga o'z frazasi

const b64u = b => Buffer.from(b).toString('base64url');
function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET missing');
  return s;
}
export function sign(payload) {
  const body = b64u(JSON.stringify(payload));
  return body + '.' + createHmac('sha256', secret()).update(body).digest('base64url');
}
export function unsign(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [body, mac] = token.split('.');
  const want = createHmac('sha256', secret()).update(body).digest();
  let got; try { got = Buffer.from(mac, 'base64url'); } catch { return null; }
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  let p; try { p = JSON.parse(Buffer.from(body, 'base64url').toString()); } catch { return null; }
  if (!p || typeof p.exp !== 'number' || p.exp < Date.now() / 1000) return null;
  return p;
}

export function readCookie(req, name = COOKIE) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) { const i = part.indexOf('='); if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim()); }
  return null;
}
export function setSession(res, user) {
  const token = sign({ uid: Number(user.id), exp: Math.floor(Date.now() / 1000) + MONTH, k: 's', v: Number(user.session_ver || 0) });
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${MONTH}`);
}
export function clearSession(res) {
  res.setHeader('Set-Cookie', [`${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`, `${ADMIN_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`]);
}

/* ---------- admin 2-bosqich: sirli fraza ---------- */
const ADMIN_COOKIE = 'lz_a';
const ADMIN_TTL = 8 * 3600; // 8 soat
// Fraza bazada faqat qaytarib bo'lmaydigan xesh ko'rinishida turadi: scrypt + serverdagi maxfiy "pepper".
// Baza o'g'irlansa ham pepper'siz frazani topib bo'lmaydi; pepper esa faqat Vercel'da.
const STRONG = { N: 32768, r: 8, p: 1, maxmem: 96 * 1024 * 1024 };
function pepper() { const p = process.env.ADMIN_PEPPER; if (!p || p.length < 32) throw new Error('ADMIN_PEPPER missing'); return p; }
const pep = phrase => createHmac('sha256', pepper()).update(String(phrase).normalize('NFKC')).digest();
export async function hashPhrase(phrase) {
  const salt = randomBytes(16);
  const key = await scrypt(pep(phrase), salt, 64, STRONG);
  return `scrypt2$${salt.toString('base64')}$${key.toString('base64')}`;
}
export async function checkPhrase(phrase, stored) {
  const [alg, s, k] = String(stored || '').split('$');
  if (alg !== 'scrypt2' || !s || !k) return false;
  const want = Buffer.from(k, 'base64');
  const got = await scrypt(pep(phrase), Buffer.from(s, 'base64'), want.length, STRONG);
  return timingSafeEqual(got, want);
}
export function setAdminPass(res, user) {
  const token = sign({ uid: Number(user.id), k: 'a', exp: Math.floor(Date.now() / 1000) + ADMIN_TTL });
  res.setHeader('Set-Cookie', `${ADMIN_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${ADMIN_TTL}`);
}
export function hasAdminPass(req, user) {
  const p = unsign(readCookie(req, ADMIN_COOKIE));
  return !!p && p.k === 'a' && user && p.uid === Number(user.id);
}
// Ega + sirli fraza tasdiqlangan bo'lsa, foydalanuvchini qaytaradi
export async function requireAdmin(req) {
  const me = await currentUser(req);
  if (!me || !isAdminEmail(me.email)) return { error: 403 };
  if (!hasAdminPass(req, me)) return { error: 401, me };
  return { me };
}

/* ---------- urinishlarni cheklash (brute-force himoyasi) ---------- */
export const clientIp = req => String(req.headers['x-real-ip'] || (req.headers['x-forwarded-for'] || '').split(',')[0] || 'unknown').trim().slice(0, 64);
// key bo'yicha window soniya ichida limit tadan ko'p urinish bo'lsa false qaytaradi
export async function rateLimit(key, limit, windowSec) {
  // 🐘 Neon tejash: hisoblagich Vercel keshida — har bir harakat bazani uyg'otmaydi
  if (windowSec <= 86400 && cacheOn()) {
    const k = 'rl:' + key, now = Date.now(), v = await cget(k);
    let n = 1, r = now + windowSec * 1000;
    if (v && typeof v === 'object' && v.r > now) { n = (Number(v.n) || 0) + 1; r = v.r; }
    if (await cset(k, { n, r }, Math.max(1, Math.ceil((r - now) / 1000)))) return n <= limit;
  }
  const [r] = await sql()`insert into rate_limits (k, n, reset_at) values (${key}, 1, now() + make_interval(secs => ${windowSec}))
    on conflict (k) do update set
      n = case when rate_limits.reset_at < now() then 1 else rate_limits.n + 1 end,
      reset_at = case when rate_limits.reset_at < now() then excluded.reset_at else rate_limits.reset_at end
    returning n`;
  return Number(r.n) <= limit;
}
export async function clearLimit(key) { await sql()`delete from rate_limits where k = ${key}`; }
// 🌐 VPN tekshiruvi: brauzerning soat mintaqasi bir davlatniki, IP esa boshqa davlatdan bo'lsa — VPN.
// Rossiyada turgan rossiyalik (Moskva vaqti + RU IP) kiradi; O'zbekistondagi odam Germaniya VPN'i bilan (Toshkent vaqti + DE IP) kira olmaydi.
const TZ_COUNTRY = { 'Asia/Tashkent': 'UZ', 'Asia/Samarkand': 'UZ',
  'Europe/Moscow': 'RU', 'Europe/Kaliningrad': 'RU', 'Europe/Samara': 'RU', 'Europe/Volgograd': 'RU', 'Europe/Saratov': 'RU', 'Europe/Ulyanovsk': 'RU', 'Europe/Astrakhan': 'RU', 'Europe/Kirov': 'RU',
  'Asia/Yekaterinburg': 'RU', 'Asia/Omsk': 'RU', 'Asia/Novosibirsk': 'RU', 'Asia/Barnaul': 'RU', 'Asia/Tomsk': 'RU', 'Asia/Novokuznetsk': 'RU', 'Asia/Krasnoyarsk': 'RU', 'Asia/Irkutsk': 'RU', 'Asia/Chita': 'RU', 'Asia/Yakutsk': 'RU', 'Asia/Vladivostok': 'RU', 'Asia/Magadan': 'RU', 'Asia/Sakhalin': 'RU', 'Asia/Kamchatka': 'RU',
  'Asia/Almaty': 'KZ', 'Asia/Qyzylorda': 'KZ', 'Asia/Aqtobe': 'KZ', 'Asia/Aqtau': 'KZ', 'Asia/Atyrau': 'KZ', 'Asia/Oral': 'KZ', 'Asia/Qostanay': 'KZ',
  'Asia/Dushanbe': 'TJ', 'Asia/Bishkek': 'KG', 'Asia/Ashgabat': 'TM' };
export function vpnBlocked(req) {
  const c = String(req.headers['x-vercel-ip-country'] || '').toUpperCase(), want = TZ_COUNTRY[String(req.headers['x-lz-tz'] || '')];
  return !!(c && want && c !== want);
}
export const vpnRes = res => send(res, 451, { error: 'vpn', message: 'VPN ni o‘chiring 🙏 Lahzamga VPN orqali kirib bo‘lmaydi' });
// 📸 Lahza vaqti: har kuni 10:00–21:00 (Toshkent) oralig'ida hamma uchun bir xil, oldindan bilib bo'lmaydigan daqiqa
export const lvDay = (t = Date.now()) => new Date(t + 5 * 36e5).toISOString().slice(0, 10);
export function lvAt(day) {
  const h = createHmac('sha256', process.env.SESSION_SECRET || 'lahzam').update('lv:' + day).digest();
  return Date.parse(day + 'T10:00:00+05:00') + (h.readUInt32BE(0) % 660) * 60e3;
}
export const LV_WIN = 2 * 60e3; // "o'z vaqtida" deb hisoblanadigan oyna
export const tooMany = res => send(res, 429, { error: 'rate', message: 'Juda ko‘p urinish. Birozdan keyin qayta urinib ko‘ring' });

// 👥 Ikkinchi akkaunt (⭐ Yulduz): uning sessiya tokeni alohida HttpOnly cookie'da turadi, almashtirilganda joylari almashadi
export const ACC_COOKIE = 'lz_acc';
export const sessCookie = (name, token, age = MONTH) => `${name}=${token || ''}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${token ? age : 0}`;
export async function userFromToken(token) {
  const p = unsign(token);
  if (!p || p.k !== 's') return null;
  const [u] = await sql()`select * from users where id = ${p.uid} and not is_system`;
  if (!u || u.is_blocked || Number(p.v || 0) !== Number(u.session_ver || 0)) return null;
  return u;
}
export async function currentUser(req) {
  const p = unsign(readCookie(req));
  if (!p || p.k !== 's') return null;
  const [u] = await sql()`select * from users where id = ${p.uid} and not is_system`;
  if (!u || u.is_blocked) return null;
  // sessiya versiyasi: "barcha qurilmalardan chiqish" yoki blokdan keyin eski cookie'lar ishlamaydi
  if (Number(p.v || 0) !== Number(u.session_ver || 0)) return null;
  return u;
}
export const TERMS_VER = 2; // hujjatlar o'zgarsa oshiriladi: hamma qayta rozilik beradi
// ⭐ Yulduz obunasi: muddati tugamagan bo'lsa faol (Owner'da hamma imkoniyat doim ochiq)
export const isStar = u => !!u && (isOwnerEmail(u.email) || (!!u.star_until && new Date(u.star_until) > new Date()));
export const STAR_COLORS = ['tilla', 'olov', 'platina', 'yoqut', 'zumrad'];
export const COVER_RE = /^g(10|[1-9])(\.p(10|[1-9]))?$/;
export const publicUser = u => u && ({
  id: Number(u.id), username: u.username, name: u.name, bio: u.bio, color: u.color, photo: u.photo || null,
  email: u.email, isOwner: isOwnerEmail(u.email), isAdmin: isAdminEmail(u.email), hasPassword: !!u.password_hash, googleOnly: !!u.google_only, createdAt: u.created_at,
  dmFrom: u.dm_from || 'all', notifOff: !!u.notif_off, rrOff: !!u.rr_off, termsOk: Number(u.terms_ver || 0) >= TERMS_VER,
  star: isStar(u), starUntil: u.star_until || null, starColor: u.star_color || 'tilla', cover: u.cover || null, hideOnline: !!u.hide_online, hideRead: !!u.hide_read, tags: u.tags || [],
  pinned: u.pinned_post ? 'p' + u.pinned_post : null, unChangedAt: u.un_changed_at || null, appIcon: u.app_icon || null, bday: u.bday || null, anonOff: !!u.anon_off
});

export function checkUsername(v, email, star) {
  v = String(v || '');
  if (v.length < 3) return 'Kamida 3 belgi';
  if (v.length < 4 && !star && !isOwnerEmail(email)) return '3 harfli username faqat ✦ Lahzam+ a’zolari uchun. Kamida 4 belgi';
  if (v.length > 15) return 'Ko‘pi bilan 15 belgi';
  if (!/^[a-z0-9._]+$/.test(v)) return 'Faqat kichik harf, raqam, nuqta (.) va pastki chiziq (_)';
  if (/^[0-9]/.test(v)) return 'Username raqam bilan boshlanmasin';
  if (!/[a-z]/.test(v)) return 'Username faqat raqamdan iborat bo‘lmasin: kamida bitta harf kerak';
  if ((v.match(/\./g) || []).length > 2) return 'Ko‘pi bilan 2 ta nuqta (.) ishlatish mumkin';
  if (/^\.|\.$/.test(v) || v.includes('..')) return 'Nuqta boshida, oxirida yoki ketma-ket bo‘lmasin';
  if (RESERVED.includes(v) && !(v === 'musoxon' && isOwnerEmail(email))) return `@${v} band`;
  { const part = RESERVED_PARTS.find(w => v.replace(/[._]/g, '').includes(w)); if (part && !isOwnerEmail(email)) return `Username ichida “${part}” so‘zi bo‘lmasin`; }
  return null;
}

// Google ID tokenini Google'ning o'zida tekshiramiz: imzo, muddat, kimga berilgani (aud)
// 🗑 O'chirilgan akkauntlar ro'yxati (admin panel uchun): o'chirishdan oldin yoziladi
export const logDeleted = (db, u, byAdmin) => db`insert into deleted_users (user_id, username, name, email, joined_at, by_admin) values (${u.id}, ${u.username || null}, ${u.name || null}, ${u.email || null}, ${u.created_at || null}, ${!!byAdmin})`;
export async function verifyGoogle(idToken) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw Object.assign(new Error('not_configured'), { status: 503 });
  if (typeof idToken !== 'string' || idToken.length > 4096) return null;
  const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken));
  if (!r.ok) return null;
  const t = await r.json();
  const okIss = t.iss === 'accounts.google.com' || t.iss === 'https://accounts.google.com';
  if (t.aud !== clientId || !okIss || String(t.email_verified) !== 'true' || Number(t.exp) * 1000 < Date.now()) return null;
  return { sub: String(t.sub), email: String(t.email).toLowerCase(), name: String(t.name || t.given_name || '').slice(0, 40), picture: t.picture || null, nonce: t.nonce ? String(t.nonce) : '' };
}

export async function hashPassword(pw) {
  const salt = randomBytes(16);
  const key = await scrypt(pw, salt, 64);
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}
const DUMMY = 'scrypt$AAAAAAAAAAAAAAAAAAAAAA==$' + Buffer.alloc(64).toString('base64');
export async function checkPassword(pw, stored) {
  const [alg, s, k] = String(stored || DUMMY).split('$');
  if (alg !== 'scrypt' || !s || !k) return false;
  const want = Buffer.from(k, 'base64');
  const got = await scrypt(pw, Buffer.from(s, 'base64'), want.length);
  return timingSafeEqual(got, want);
}

// 🔁 Har muvaffaqiyatli yozishdan (POST/DELETE…) keyin umumiy versiya yangilanadi → boshqa telefonlar keyingi sync'da yangisini oladi.
// Avval kesh yangilanadi, keyin javob ketadi: shunda yozgan odamning o'zi ham darhol yangi ma'lumotni ko'radi. Faqat o'qiydigan amallarda res._noBump = true.
export function send(res, status, data) {
  const out = () => { res.setHeader('Cache-Control', 'no-store'); res.status(status).json(data); };
  const m = res.req && res.req.method;
  if (m && m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS' && status < 400 && !res._noBump) return (Array.isArray(res._ubump) && res._ubump.length ? ubump(res._ubump) : bump()).catch(() => {}).then(out);
  out();
}
export function onlyMethod(req, res, ...methods) {
  if (methods.includes(req.method)) return true;
  res.setHeader('Allow', methods.join(', ')); send(res, 405, { error: 'method' }); return false;
}
// Faqat o'z saytimizdan kelgan POST so'rovlar (CSRF himoyasi)
export function sameOrigin(req) {
  const o = req.headers.origin;
  if (!o) return req.headers['sec-fetch-site'] ? req.headers['sec-fetch-site'] === 'same-origin' : true;
  try { return new URL(o).host === req.headers.host; } catch { return false; }
}

// 🎁 Kolleksion sovg'alar: soni cheklangan, narx oldindan ma'lum (tasodif yo'q, qayta sotish yo'q)
export const GIFTS = {
  humo: { n: 'Humo qushi', total: 10, base: 55000, r: 'afsonaviy' },
  toj: { n: 'Tilla toj', total: 25, base: 40000, r: 'afsonaviy' },
  olmos: { n: 'Olmos', total: 50, base: 30000, r: 'noyob', models: ['kok', 'oq', 'pushti'] },
  tuzuk: { n: 'Tilla uzuk', total: 100, base: 30000, r: 'noyob' },
  hilol: { n: 'Hilol', total: 100, base: 25000, r: 'noyob' },
  quzuk: { n: 'Qora uzuk', total: 150, base: 20000, r: 'kamyob' },
  tasbeh: { n: 'Tasbeh', total: 150, base: 15000, r: 'kamyob' },
  kuzuk: { n: 'Kumush uzuk', total: 200, base: 15000, r: 'kamyob' },
  kepka: { n: 'Kepka', total: 50, base: 12000, r: 'kamyob', models: ['kok', 'oq', 'qora'] },
  btc: { n: 'Bitcoin', total: 10, base: 10000, r: 'noyob', fixed: true },
  gramcoin: { n: 'Gramcoin', total: 10, base: 5000, r: 'noyob', fixed: true },
  ferz: { n: 'Ferz', total: 1, base: 0, r: 'yagona', special: true }, // 👑 faqat @raxmatullo uchun, sotilmaydi va jo'natilmaydi
  xlop: { n: 'Oltin xlopushka', total: 1, base: 0, r: 'yagona', special: true }, // 🎬 Lahzamdagi birinchi reel uchun (@zak1rovna_2502), sotilmaydi va jo'natilmaydi
};
export const GIFT_LAUNCH_END = Date.parse('2026-12-06T19:00:00+05:00'); // ilk hafta: 20% arzon
export const GIFT_SENDS = 3;
export const GIFT_FLAT = 5000; // hamma sotiladigan sovg'a narxi (so'm)
// narx: har 25% sotilganda ~+17%; ilk hafta −20%; Lahzam+ a'zosiga −10%
export function giftPrice(kind, sold, plus, at = Date.now()) {
  const g = GIFTS[kind]; if (!g) return 0;
  if (g.special) return 0;
  return GIFT_FLAT; // 💸 hozircha hamma sovg'a bir xil narxda (Boss qarori, 17.12.2026)
  if (g.fixed) return Math.round(g.base * (plus ? .9 : 1) / 1000) * 1000; // yangi tangalar: belgilangan narx (faqat Lahzam+ −10%)
  const step = Math.min(3, Math.floor(sold / (g.total / 4)));
  let p = g.base * (1 + step / 6);
  if (at < GIFT_LAUNCH_END) p *= 0.8;
  if (plus) p *= 0.9;
  return Math.round(p / 1000) * 1000;
}
