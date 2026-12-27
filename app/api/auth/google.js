import { sql, verifyGoogle, setSession, publicUser, sign, send, onlyMethod, sameOrigin, isOwnerEmail, rateLimit, clientIp, tooMany, readCookie, currentUser, unsign } from '../_lib.js';
// 📧 Gmailsiz (username+parol bilan ochilgan) akkauntga Gmail ulash: kirgan odam Google tugmasini bossa — Gmail shu akkauntga ulanadi
// Google'dan qaytishda (form_post — boshqa saytdan POST) sessiya cookie'si (SameSite=Lax) kelmaydi,
// shuning uchun Sozlamalardan “Gmail ulash” bosilganda 15 daqiqalik imzolangan lz_lk cookie beriladi
const LK = 'lz_lk';
async function linkUser(req, db) {
  const p = unsign(readCookie(req, LK));
  if (p && p.k === 'lk') { const [u] = await db`select * from users where id = ${p.uid} and not is_system and not is_blocked`; if (u && Number(p.v || 0) === Number(u.session_ver || 0)) return u; }
  try { return await currentUser(req); } catch (e) { return null; }
}
async function tryLink(req, db, g) {
  const me = await linkUser(req, db);
  if (!me || me.email || me.google_sub) return null;
  const [other] = await db`select id from users where (google_sub = ${g.sub} or email = ${g.email}) and id <> ${me.id} limit 1`;
  if (other) return { err: 'Bu Gmail boshqa Lahzam akkauntiga ulangan. Boshqa Gmail tanlang' };
  const [u] = await db`update users set email = ${g.email}, google_sub = ${g.sub}, photo = coalesce(photo, ${g.picture || null}) where id = ${me.id} and email is null returning *`;
  if (!u) return null;
  try { await db`insert into notifications (user_id, body, link) values (${u.id}, ${'✅ Gmail ulandi: ' + g.email + '. Endi Google bilan ham kira olasiz'}, ${'/sozlamalar'})`; } catch (e) {}
  return { u, linked: true };
}
// POST /api/auth/google { credential } — Google bilan kirish yoki ro'yxatdan o'tishni boshlash
export default async function handler(req, res) {
  if (res && !res.req) res.req = req; // send() yozishni aniqlashi uchun (kesh versiyasi)
  // 🔁 v1.87.2: Google endi GET bilan qaytaradi (id_token manzilning # qismida). Chrome Android'da boshqa saytdan kelgan POST
  // ba'zan ERR_QUIC_PROTOCOL_ERROR bilan yiqilardi (POST qayta yuborilmaydi). GET esa xato bo'lsa o'zi qayta urinadi.
  // Bu yerdan bosh sahifaga yo'naltiramiz — brauzer # qismini o'zi olib o'tadi, ilova tokenni o'z sahifasidan yuboradi.
  if (req.method === 'GET' || req.method === 'HEAD') { res.statusCode = 303; res.setHeader('Location', '/?gf=1'); res.setHeader('Cache-Control', 'no-store'); return res.end(); }
  if (!onlyMethod(req, res, 'POST')) return;
  // 🔗 Oddiy havola orqali kirish: Google id_token'ni shu manzilga form_post qiladi (Google skripti yuklanmaydi — tezroq).
  // Himoya: id_token ichidagi nonce brauzerdagi lz_gn cookie bilan bir xil bo'lishi shart (begona sayt kirgizib qo'ya olmaydi).
  if (req.body && typeof req.body.id_token === 'string' && !req.body.credential) {
    if (req.body.fm) { if (!sameOrigin(req)) return send(res, 403, { error: 'origin' }); res._fm = true; }
    return linkFlow(req, res);
  }
  if (req.body && req.body.linkStart) { // 📧 Sozlamalar → Gmail ulash: Google'ga ketishdan oldin
    if (!sameOrigin(req)) return send(res, 403, { error: 'origin' });
    const me = await currentUser(req).catch(() => null);
    if (!me) return send(res, 401, { error: 'auth', message: 'Avval kiring' });
    if (me.email) return send(res, 400, { error: 'has_email', message: 'Gmail allaqachon ulangan' });
    const t = sign({ k: 'lk', uid: Number(me.id), v: Number(me.session_ver || 0), exp: Math.floor(Date.now() / 1000) + 900 });
    res.setHeader('Set-Cookie', `${LK}=${t}; Path=/api/auth; HttpOnly; Secure; SameSite=None; Max-Age=900`);
    res._noBump = true; return send(res, 200, { ok: true });
  }
  if (!sameOrigin(req)) return send(res, 403, { error: 'origin' });
  try {
    if (!(await rateLimit('google:' + clientIp(req), 30, 600))) return tooMany(res);
    const g = await verifyGoogle(req.body && req.body.credential);
    if (!g) return send(res, 401, { error: 'google_invalid', message: 'Google tasdiqlamadi, qayta urinib ko‘ring' });
    const db = sql();
    const [ban] = await db`select 1 from banned_emails where email = ${g.email}`;
    if (ban) return send(res, 403, { error: 'banned', message: 'Xatolik yuz berdi' });
    const L = await tryLink(req, db, g);
    if (L && L.err) return send(res, 409, { error: 'linked_other', message: L.err });
    if (L) { setSession(res, L.u); return send(res, 200, { user: publicUser(L.u), linked: true }); }
    let [u] = await db`select * from users where google_sub = ${g.sub} or email = ${g.email} limit 1`;
    if (u) {
      if (u.is_blocked) return send(res, 403, { error: 'blocked', message: 'Xatolik yuz berdi' });
      if (!u.google_sub) [u] = await db`update users set google_sub = ${g.sub} where id = ${u.id} returning *`;
      setSession(res, u);
      return send(res, 200, { user: publicUser(u) });
    }
    // Yangi odam: 20 daqiqalik ro'yxatdan o'tish chiptasi (imzolangan)
    const ticket = sign({ k: 't', sub: g.sub, email: g.email, picture: g.picture, exp: Math.floor(Date.now() / 1000) + 1200 });
    return send(res, 200, { needsSignup: true, ticket, email: g.email, name: g.name, owner: isOwnerEmail(g.email) });
  } catch (e) {
    return send(res, e.status || 500, { error: e.status === 503 ? 'not_configured' : 'server', message: e.status === 503 ? 'Google kirish hali sozlanmagan' : 'Server xatosi' });
  }
}

const GN = 'lz_gn';
function back(res, data, cookies = []) {
  const h = Buffer.from(JSON.stringify(data)).toString('base64url');
  res.setHeader('Set-Cookie', [...cookies, `${GN}=; Path=/api/auth; Secure; SameSite=None; Max-Age=0`]);
  res.setHeader('Cache-Control', 'no-store');
  if (res._fm) { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.statusCode = 200; return res.end(JSON.stringify({ g: h })); } // ilova o'zi yuborgan (fetch)
  res.statusCode = 303; res.setHeader('Location', '/#g=' + h); res.end();
}
async function linkFlow(req, res) {
  try {
    if (!(await rateLimit('google:' + clientIp(req), 30, 600))) return back(res, { err: 'Juda ko‘p urinish. Birozdan keyin qayta urining' });
    const nonce = readCookie(req, GN);
    const g = await verifyGoogle(req.body.id_token);
    if (!g || !nonce || nonce.length < 16 || g.nonce !== nonce) return back(res, { err: 'Google tasdiqlamadi, qayta urinib ko‘ring' });
    const db = sql();
    const [ban] = await db`select 1 from banned_emails where email = ${g.email}`;
    if (ban) return back(res, { err: 'Xatolik yuz berdi' });
    const L = await tryLink(req, db, g);
    if (L && L.err) return back(res, { err: L.err });
    if (L) { const fake = { h: null, setHeader(k, v) { this.h = v; } }; setSession(fake, L.u); return back(res, { ok: 1, n: String(L.u.name || '').split(' ')[0], linked: 1 }, [fake.h, `${LK}=; Path=/api/auth; HttpOnly; Secure; SameSite=None; Max-Age=0`]); }
    let [u] = await db`select * from users where google_sub = ${g.sub} or email = ${g.email} limit 1`;
    if (u) {
      if (u.is_blocked) return back(res, { err: 'Xatolik yuz berdi' });
      if (!u.google_sub) [u] = await db`update users set google_sub = ${g.sub} where id = ${u.id} returning *`;
      const fake = { h: null, setHeader(k, v) { this.h = v; } }; setSession(fake, u);
      return back(res, { ok: 1, n: String(u.name || '').split(' ')[0] }, [fake.h]);
    }
    const ticket = sign({ k: 't', sub: g.sub, email: g.email, picture: g.picture, exp: Math.floor(Date.now() / 1000) + 1200 });
    return back(res, { t: ticket, e: g.email, n: g.name, o: isOwnerEmail(g.email) ? 1 : 0 });
  } catch (e) {
    return back(res, { err: e.status === 503 ? 'Google kirish hali sozlanmagan' : 'Server xatosi' });
  }
}
