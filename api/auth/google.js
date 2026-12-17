import { sql, verifyGoogle, setSession, publicUser, sign, send, onlyMethod, sameOrigin, isOwnerEmail, rateLimit, clientIp, tooMany, readCookie } from '../_lib.js';
// POST /api/auth/google { credential } — Google bilan kirish yoki ro'yxatdan o'tishni boshlash
export default async function handler(req, res) {
  if (res && !res.req) res.req = req; // send() yozishni aniqlashi uchun (kesh versiyasi)
  if (!onlyMethod(req, res, 'POST')) return;
  // 🔗 Oddiy havola orqali kirish: Google id_token'ni shu manzilga form_post qiladi (Google skripti yuklanmaydi — tezroq).
  // Himoya: id_token ichidagi nonce brauzerdagi lz_gn cookie bilan bir xil bo'lishi shart (begona sayt kirgizib qo'ya olmaydi).
  if (req.body && typeof req.body.id_token === 'string' && !req.body.credential) return linkFlow(req, res);
  if (!sameOrigin(req)) return send(res, 403, { error: 'origin' });
  try {
    if (!(await rateLimit('google:' + clientIp(req), 30, 600))) return tooMany(res);
    const g = await verifyGoogle(req.body && req.body.credential);
    if (!g) return send(res, 401, { error: 'google_invalid', message: 'Google tasdiqlamadi, qayta urinib ko‘ring' });
    const db = sql();
    const [ban] = await db`select 1 from banned_emails where email = ${g.email}`;
    if (ban) return send(res, 403, { error: 'banned', message: 'Xatolik yuz berdi' });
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
