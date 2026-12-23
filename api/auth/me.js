import { clean } from '../_clean.js';
import { isStar, isOwnerEmail, checkPassword, hashPassword, STAR_COLORS, COVER_RE, checkUsername, sql, currentUser, publicUser, clearSession, send, sameOrigin, rateLimit, tooMany, readCookie, ACC_COOKIE, sessCookie, userFromToken } from '../_lib.js';
import { r2PutDataUrl } from '../_r2.js';
// Bio cheklovlari: qisqa, havolasiz, telefon raqamsiz, spamsiz
function bioProblem(v, max = 100, plus = false) {
  if (v.length > max) return `Bio ko‘pi bilan ${max} belgi`;
  if (v.split('\n').length > 3) return 'Bio ko‘pi bilan 3 qator';
  if (!plus && /(https?:\/\/|www\.|t\.me\/|\b[a-z0-9-]+\.(uz|com|ru|net|org|me|io|link|app)\b)/i.test(v)) return 'Bioga havola qo‘yish ✦ Lahzam+ a’zolari uchun';
  if (/(javascript|data|vbscript):/i.test(v)) return 'Bunday havola mumkin emas';
  if ((v.replace(/\S*[./]\S*/g, '').match(/\d/g) || []).length >= 9) return 'Bioga telefon raqam yozmang: xavfsizligingiz uchun';
  if (/(.)\1{5,}/u.test(v)) return 'Bir belgini ko‘p takrorlamang';
  return null;
}
// GET /api/auth/me — kim kirgan; PATCH — profil (ism, bio, rang, rasm); DELETE — chiqish
const PHOTO_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const mini = u => u && { id: Number(u.id), username: u.username, name: u.name, color: u.color, photo: u.photo || null, star: isStar(u) || undefined };
// Faqat http(s) manzil; nomi boshqa saytga o'xshab aldamasin (masalan nomi "google.com", manzili boshqa)
export function cleanLinks(v, max) {
  const A = (Array.isArray(v) ? v : []).filter(x => x && (String(x.u || '').trim())).slice(0, 10), ok = [];
  if (A.length > max) return { error: max === 1 ? 'Bepul akkauntda 1 ta havola. ✦ Lahzam+ bilan 5 tagacha' : `Ko‘pi bilan ${max} ta havola` };
  for (const x of A) {
    let s = String(x.u).trim(); if (!/^[a-z][a-z0-9+.-]*:/i.test(s) || /^[a-z0-9.-]+\.[a-z]{2,}:\d/i.test(s)) s = 'https://' + s;
    let q; try { q = new URL(s); } catch (e) { return { error: 'Havola noto‘g‘ri. Masalan: saytim.uz' }; }
    if (!/^https?:$/.test(q.protocol) || q.username || q.password || !/^[^.\s]+(\.[^.\s]+)*\.[a-z][a-z0-9-]+$/i.test(q.hostname) || q.href.length > 300) return { error: 'Havola noto‘g‘ri. Masalan: saytim.uz' };
    const host = q.hostname.replace(/^www\./, ''), t = clean(String(x.t || '').replace(/\s+/g, ' ').trim().slice(0, 30)) || host.slice(0, 30);
    const m = t.toLowerCase().match(/[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}/); if (m && !(host === m[0].replace(/^www\./, '') || host.endsWith('.' + m[0]))) return { error: `Havola nomi «${t}» boshqa saytga o‘xshaydi. Boshqa nom yozing` };
    ok.push({ t, u: q.href });
  }
  return { ok };
}
export default async function handler(req, res) {
  if (res && !res.req) res.req = req; // send() yozishni aniqlashi uchun (kesh versiyasi)
  // 👥 Akkauntlar: { op: 'stash' } — joriy akkauntni chetga qo'yib, ikkinchisiga kirish (faqat ⭐ Yulduz, ko'pi bilan 2 ta); { op: 'switch' } — almashtirish
  if (req.method === 'POST') {
    if (!sameOrigin(req)) return send(res, 403, { error: 'origin' });
    try {
      if (!(await rateLimit('acc:' + (readCookie(req) || '').slice(-16), 30, 600))) return tooMany(res);
      const curTok = readCookie(req), altTok = readCookie(req, ACC_COOKIE);
      const cur = curTok ? await userFromToken(curTok) : null, alt = altTok ? await userFromToken(altTok) : null;
      const op = (req.body || {}).op;
      if (op === 'stash') {
        if (!cur) return send(res, 401, { error: 'auth' });
        if (!isStar(cur)) return send(res, 403, { error: 'star', message: 'Siz ✦ Lahzam+ a’zosi emassiz' });
        if (alt && Number(alt.id) !== Number(cur.id)) return send(res, 409, { error: 'max', message: 'Ko‘pi bilan 2 ta akkaunt' });
        res.setHeader('Set-Cookie', [sessCookie('lz_s', ''), sessCookie(ACC_COOKIE, curTok), 'lz_a=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0']);
        return send(res, 200, { ok: true });
      }
      if (op === 'switch') {
        if (!alt) { res.setHeader('Set-Cookie', sessCookie(ACC_COOKIE, '')); return send(res, 404, { error: 'none', message: 'Ikkinchi akkaunt topilmadi, qayta kiring' }); }
        const keep = cur && Number(cur.id) !== Number(alt.id) ? curTok : '';
        res.setHeader('Set-Cookie', [sessCookie('lz_s', altTok), sessCookie(ACC_COOKIE, keep), 'lz_a=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0']);
        return send(res, 200, { user: publicUser(alt), alt: keep ? mini(cur) : null });
      }
      if (op === 'passwd') { // 🔑 parolni almashtirish (eski parol bilan tasdiqlanadi)
        if (!cur) return send(res, 401, { error: 'auth' });
        if (isOwnerEmail(cur.email)) return send(res, 400, { error: 'owner', message: 'Ega akkauntiga faqat Google orqali kiriladi' });
        const b = req.body || {}, nw = String(b.new || ''), old = String(b.old || '');
        if (nw.length < 6 || nw.length > 100) return send(res, 400, { error: 'pw', message: 'Yangi parol kamida 6 belgi bo‘lsin' });
        if (cur.password_hash && !(await checkPassword(old, cur.password_hash))) return send(res, 400, { error: 'old', message: 'Hozirgi parol noto‘g‘ri' });
        await sql()`update users set password_hash = ${await hashPassword(nw)} where id = ${cur.id}`;
        return send(res, 200, { ok: true });
      }
      if (op === 'gonly') { // 🔒 ✦ Lahzam+: faqat Google (Gmail) bilan kirish — username/parol bilan kirib bo'lmaydi
        if (!cur) return send(res, 401, { error: 'auth' });
        const on = !!(req.body || {}).on;
        if (on && !isStar(cur)) return send(res, 403, { error: 'star', message: 'Bu himoya ✦ Lahzam+ a’zolari uchun' });
        const [r] = await sql()`update users set google_only = ${on} where id = ${cur.id} returning *`;
        return send(res, 200, { ok: true, user: publicUser(r) });
      }
      if (op === 'forget') { res.setHeader('Set-Cookie', sessCookie(ACC_COOKIE, '')); return send(res, 200, { ok: true }); }
      return send(res, 400, { error: 'op' });
    } catch { return send(res, 500, { error: 'server', message: 'Server xatosi' }); }
  }
  if (req.method === 'DELETE') {
    if (!sameOrigin(req)) return send(res, 403, { error: 'origin' });
    // ?all=1 — barcha qurilmalardan chiqish: sessiya versiyasi oshadi, hamma eski cookie'lar bekor bo'ladi
    if ((req.query || {}).all === '1') { try { const u = await currentUser(req); if (u) await sql()`update users set session_ver = session_ver + 1 where id = ${u.id}`; } catch (e) {} }
    const altTok = readCookie(req, ACC_COOKIE), alt = altTok ? await userFromToken(altTok).catch(() => null) : null;
    if (alt && (req.query || {}).all !== '1') { res.setHeader('Set-Cookie', [sessCookie('lz_s', altTok), sessCookie(ACC_COOKIE, ''), 'lz_a=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0']); return send(res, 200, { ok: true, user: publicUser(alt) }); }
    clearSession(res); if (altTok) res.setHeader('Set-Cookie', [...[].concat(res.getHeader('Set-Cookie') || []), sessCookie(ACC_COOKIE, '')]); return send(res, 200, { ok: true });
  }
  if (req.method === 'PATCH') {
    if (!sameOrigin(req)) return send(res, 403, { error: 'origin' });
    try {
      const u = await currentUser(req); if (!u) return send(res, 401, { error: 'auth' });
      if (!(await rateLimit('profile:' + u.id, 30, 600))) return tooMany(res);
      const b = req.body || {};
      const name = clean(String(b.name ?? u.name).trim().slice(0, 40)) || u.name;
      const bio = clean(String(b.bio ?? u.bio ?? '').replace(/\r/g, '').replace(/\n{2,}/g, '\n').trim());
      const star = isStar(u);
      if (b.bio != null && bio !== (u.bio || '')) { const bp = bioProblem(bio, star ? 200 : 100, star); if (bp) return send(res, 400, { error: 'bio', message: bp }); }
      // ⭐ Yulduz sozlamalari: faqat faol obunada o'zgaradi
      const yz = k => b[k] !== undefined && star;
      const starColor = yz('starColor') && STAR_COLORS.includes(b.starColor) ? b.starColor : u.star_color;
      const cover = yz('cover') ? (b.cover === null ? null : COVER_RE.test(String(b.cover)) ? String(b.cover) : u.cover) : u.cover;
      const appIcon = yz('appIcon') ? (['qora', 'tilla', 'kok'].includes(b.appIcon) ? b.appIcon : null) : u.app_icon;
      const hideOnline = yz('hideOnline') ? !!b.hideOnline : !!u.hide_online, hideRead = yz('hideRead') ? !!b.hideRead : !!u.hide_read;
      let pinned = u.pinned_post;
      if (yz('pinned')) { if (b.pinned === null) pinned = null; else { const pid = Number(String(b.pinned).replace('p', '')); const [pp] = Number.isSafeInteger(pid) ? await sql()`select id from posts where id = ${pid} and user_id = ${u.id}` : []; if (!pp) return send(res, 400, { error: 'pin', message: 'Post topilmadi' }); pinned = pid; } }
      let username = u.username, unAt = u.un_changed_at;
      if (b.username !== undefined && String(b.username).toLowerCase() !== u.username) {
        if (!star) return send(res, 403, { error: 'star', message: 'Username’ni almashtirish faqat ✦ Lahzam+ a’zolari uchun' });
        if (u.un_changed_at && Date.now() - new Date(u.un_changed_at).getTime() < 30 * 864e5) return send(res, 400, { error: 'username', message: 'Username’ni oyiga bir marta almashtirish mumkin' });
        const nu = String(b.username).trim().toLowerCase(), bad = checkUsername(nu, u.email, true); if (bad) return send(res, 400, { error: 'username', message: bad });
        const [tk] = await sql()`select 1 from users where username = ${nu}`; if (tk) return send(res, 409, { error: 'taken', message: `@${nu} band` });
        username = nu; unAt = new Date();
      }
      // 🔗 Profil havolalari: [{t: ko'rinadigan nom, u: manzil}]. Oddiy — 1 ta, Lahzam+ — 5 ta
      let links = u.links || null;
      if (b.links !== undefined) { const L = cleanLinks(b.links, star ? 5 : 1); if (L.error) return send(res, 400, { error: 'links', message: L.error }); links = L.ok.length ? JSON.stringify(L.ok) : null; }
      const color = /^#[0-9A-Fa-f]{6}$/.test(b.color || '') ? b.color : u.color;
      let photo = u.photo;
      if (b.photo === null) photo = null;
      else if (b.photo !== undefined) {
        if (typeof b.photo !== 'string' || b.photo.length > 150000 || !PHOTO_RE.test(b.photo)) return send(res, 400, { error: 'photo', message: 'Rasm juda katta yoki noto‘g‘ri formatda' });
        photo = (await r2PutDataUrl(b.photo, 'u').catch(() => null)) || b.photo; // R2 bo'lsa havola, bo'lmasa bazada
      }
      const dmFrom = b.dmFrom === 'fol' || b.dmFrom === 'all' ? b.dmFrom : (u.dm_from || 'all');
      const bday = b.bday === null || b.bday === '' ? null : b.bday !== undefined ? (/^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/.test(String(b.bday)) ? String(b.bday) : u.bday) : u.bday;
      const notifOff = typeof b.notifOff === 'boolean' ? b.notifOff : !!u.notif_off, rrOff = typeof b.rrOff === 'boolean' ? b.rrOff : !!u.rr_off, anonOff = typeof b.anonOff === 'boolean' ? b.anonOff : !!u.anon_off;
      const [r] = await sql()`update users set name = ${name}, bio = ${bio}, color = ${color}, photo = ${photo}, dm_from = ${dmFrom}, notif_off = ${notifOff}, rr_off = ${rrOff},
        star_color = ${starColor}, cover = ${cover}, hide_online = ${hideOnline}, hide_read = ${hideRead}, pinned_post = ${pinned}, app_icon = ${appIcon}, username = ${username}, un_changed_at = ${unAt}, bday = ${bday}, links = ${links}, anon_off = ${anonOff} where id = ${u.id} returning *`;
      return send(res, 200, { user: publicUser(r) });
    } catch { return send(res, 500, { error: 'server' }); }
  }
  try {
    const u = await currentUser(req), altTok = readCookie(req, ACC_COOKIE);
    let alt = altTok ? await userFromToken(altTok) : null;
    if (altTok && (!alt || (u && Number(alt.id) === Number(u.id)))) { res.setHeader('Set-Cookie', sessCookie(ACC_COOKIE, '')); alt = null; }
    send(res, 200, { user: publicUser(u), alt: mini(alt) || undefined });
  }
  catch { send(res, 503, { error: 'server' }); } // xato = "chiqib ketdi" emas: telefon sessiyani saqlab qoladi
}
