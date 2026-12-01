import { createHash } from 'node:crypto';
// 🐘 Neon tejash: Vercel Runtime Cache (Hobby'da bepul: 1M o'qish, 200K yozish / oy).
// Hech narsa o'zgarmagan bo'lsa, sync bazaga umuman tegmaydi — Neon uxlab turadi.
// Xavfsizlik: kesh faqat Vercel'ning o'z so'rov konteksti orqali olinadi. Kesh yo'q, to'xtatilgan yoki xato bersa —
// hamma funksiya null qaytaradi va ilova avvalgidek to'g'ridan-to'g'ri Neon bilan ishlaydi (hech narsa buzilmaydi).
// Xotiradagi (instance ichidagi) zaxira kesh ataylab ISHLATILMAYDI: ikki xil instance har xil versiya ko'rib, eski ma'lumot berib qo'yishi mumkin.
const NS = 'lahzam:v1:'; // Hobby'da kesh jamoaning hamma loyihalari uchun umumiy — o'z prefiksimiz
const CTX = Symbol.for('@vercel/request-context');
let WARNED = false;
function rc() {
  try { const c = globalThis[CTX] && globalThis[CTX].get && globalThis[CTX].get(); return c && c.cache && typeof c.cache.get === 'function' ? c.cache : null; } catch (e) { return null; }
}
const withTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(undefined), ms))]);
export const cacheOn = () => !!rc();
export async function cget(k) {
  const c = rc(); if (!c) return null;
  try { const v = await withTimeout(c.get(NS + k), 400); if (v == null) return null; if (typeof v === 'string') { try { return JSON.parse(v); } catch (e) { return null; } } return v; }
  catch (e) { if (!WARNED) { WARNED = true; console.warn('lzcache get', e && e.message); } return null; }
}
export async function cset(k, v, ttl) {
  const c = rc(); if (!c) return false;
  try { await withTimeout(c.set(NS + k, JSON.stringify(v), { ttl, name: 'lahzam-' + k.split(':')[0] }), 400); return true; }
  catch (e) { if (!WARNED) { WARNED = true; console.warn('lzcache set', e && e.message); } return false; }
}
export async function cdel(k) { const c = rc(); if (!c) return; try { await withTimeout(c.delete(NS + k), 400); } catch (e) {} }
const rnd = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
// 🔁 Biror narsa yozilsa (post, xabar, like, javob…) umumiy versiya yangilanadi → hamma telefon keyingi sync'da yangisini oladi
let BLOG = false;
export async function bump() { let ok = await cset('gv', rnd(), 7 * 86400); for (let i = 0; !ok && i < 2 && rc(); i++) { const c = rc(); try { if (await withTimeout(c.set(NS + 'gv', JSON.stringify(rnd()), { ttl: 7 * 86400, name: 'lahzam-gv' }).then(() => 1), 1500)) ok = true; } catch (e) {}  } /* 💬 yozuv versiyasi yangilanmasa, telefonlar yangi xabarni ko'rmay qolardi */ if (ok && !BLOG) { BLOG = true; console.log('lzbump ok'); } }
// 👤 Shaxsiy versiya: chat xabari faqat o'sha chat a'zolarini yangilaydi (boshqalarning telefoni bazani uyg'otmaydi)
export async function ubump(ids) { await Promise.all([...new Set(ids)].map(id => cset('uv:' + id, rnd(), 7 * 86400))); }
export async function uver(uid) {
  if (!rc()) return null;
  const v = await cget('uv:' + uid); if (typeof v === 'string' && v) return v;
  const n = rnd(); return (await cset('uv:' + uid, n, 7 * 86400)) ? n : null;
}
// Joriy versiya; kesh bo'sh bo'lsa yangisini yozadi. Kesh ishlamasa null (unda tezkor yo'l o'chiq)
export async function gver() {
  if (!rc()) return null;
  const v = await cget('gv'); if (typeof v === 'string' && v) return v;
  const n = rnd(); return (await cset('gv', n, 7 * 86400)) ? n : null;
}
// 🔐 Sessiya keshi: cookie tokeni → kichik foydalanuvchi ma'lumoti (5 daqiqa). Faqat "yangi narsa yo'q" javobi uchun ishlatiladi
export const skey = token => 's:' + createHash('sha256').update(String(token || '')).digest('base64url').slice(0, 32);
// 🟢 Onlayn holat: { uid: oxirgi faollik vaqti } — bitta kalitda, bazaga emas keshga yoziladi
export async function presence() { const m = await cget('on'); return m && typeof m === 'object' ? m : null; }
export async function touch(uid, hidden, map) {
  const t = Date.now(); let m = map || (await presence()) || {};
  const cur = m[uid];
  if (hidden) { if (cur == null) return m; delete m[uid]; }
  else { if (cur && t - cur < 60e3) return m; m[uid] = t; }
  for (const k of Object.keys(m)) if (t - m[k] > 86400e3) delete m[k];
  await cset('on', m, 2 * 86400); return m;
}
