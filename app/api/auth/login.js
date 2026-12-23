import { sql, checkPassword, setSession, publicUser, send, onlyMethod, sameOrigin, rateLimit, clearLimit, clientIp, tooMany } from '../_lib.js';
// POST /api/auth/login { username, password } — faqat bor akkauntga kirish. Yangi akkaunt: Google → signup.js
export default async function handler(req, res) {
  if (res && !res.req) res.req = req; // send() yozishni aniqlashi uchun (kesh versiyasi)
  if (!onlyMethod(req, res, 'POST')) return;
  if (!sameOrigin(req)) return send(res, 403, { error: 'origin' });
  const b = req.body || {};
  const un = String(b.username || '').trim().toLowerCase().replace(/^@/, '');
  const pw = String(b.password || '');
  const fail = () => send(res, 401, { error: 'bad', message: 'Parol noto‘g‘ri. Bu username band — o‘zingizniki bo‘lsa, parolni tekshiring' });
  if (!un || un.length > 20 || pw.length > 200) return send(res, 400, { error: 'bad', message: 'Username va parolni yozing' });
  try {
    const ip = clientIp(req);
    if (!(await rateLimit('login:ip:' + ip, 20, 900)) || !(await rateLimit('login:u:' + un, 8, 900))) return tooMany(res);
    const db = sql();
    const [u] = await db`select * from users where username = ${un} and not is_system`;
    if (u) {
      if (!u.password_hash || u.google_only) return send(res, 400, { error: 'google_only', message: 'Bu akkauntga Google orqali kiriladi — tepadagi Google tugmasini bosing' });
      const good = await checkPassword(pw, u.password_hash);
      if (!good) return fail();
      await clearLimit('login:u:' + un);
      if (u.is_blocked) return send(res, 403, { error: 'blocked', message: 'Xatolik yuz berdi' });
      setSession(res, u);
      return send(res, 200, { user: publicUser(u) });
    }
    // 🆕 Yangi akkaunt faqat Google orqali ochiladi: parolini unutgan odam ham qaytib kira oladi, soxta akkaunt kamayadi
    return send(res, 404, { error: 'nouser', message: `@${un} degan akkaunt yo‘q. Yangi akkaunt ochish uchun Google bilan davom eting` });
  } catch (e) { send(res, 500, { error: 'server', message: 'Server xatosi' }); }
}
