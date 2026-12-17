import { TERMS_VER, sql, checkPassword, hashPassword, checkUsername, setSession, publicUser, send, onlyMethod, sameOrigin, rateLimit, clearLimit, clientIp, tooMany, vpnBlocked, vpnRes } from '../_lib.js';
const COLORS = ['#FFD9C7', '#C9E4FF', '#FFE3A3', '#BDEBD6', '#D9D0FF', '#FFC9DA', '#E8E2D8', '#CDEBF2'];
// POST /api/auth/login { username, password, create? }
// 🔑 Bitta forma: username bor bo'lsa — kirish; yo'q bo'lsa — foydalanuvchi tasdiqlagach (create: true) yangi akkaunt ochiladi (Gmailsiz).
// Gmail keyin Sozlamalar → “Gmail ulash” orqali qo'shiladi. 13 yosh va shartlarga rozilik — kirgandan keyin ekranda so'raladi (rozi bo'lmaguncha ilova ishlamaydi).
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
    // 🆕 Bunday username yo'q. Akkaunt faqat foydalanuvchi aniq tasdiqlasa ochiladi (create: true):
    // aks holda username'da bitta harf xato (yoki brauzer avto-to'ldirishi) jimgina boshqa yangi akkaunt ochib, odamni unga kiritib qo'yardi.
    if (b.create !== true) return send(res, 404, { error: 'nouser', message: `@${un} degan akkaunt yo‘q. Username’ni tekshiring yoki shu nom bilan yangi akkaunt oching` });
    if (vpnBlocked(req)) return vpnRes(res);
    const bad = checkUsername(un, null);
    if (bad) return send(res, 400, { error: 'username', message: bad });
    if (pw.length < 6) return send(res, 400, { error: 'password', message: 'Yangi akkaunt uchun parol kamida 6 belgi bo‘lsin' });
    // 🛡 Spamga qarshi: bitta IP'dan soatiga 3 ta, kuniga butun sayt bo'yicha 300 ta parol bilan ochilgan akkaunt
    if (!(await rateLimit('pwsignup:' + ip, 3, 3600)) || !(await rateLimit('pwsignup:all', 300, 86400))) return tooMany(res);
    const ph = await hashPassword(pw);
    const [{ n, real }] = await db`select count(*)::int as n, count(*) filter (where not is_system)::int as real from users`;
    const promo = real < 200; // 🎁 Birinchi 200 kishiga 1 oy ✦ Lahzam+ bepul
    let nu;
    try {
      [nu] = await db`insert into users (username, name, password_hash, color, terms_ver, terms_at, star_until)
        values (${un}, ${un}, ${ph}, ${COLORS[n % COLORS.length]}, 0, null, ${promo ? new Date(Date.now() + 30 * 864e5).toISOString() : null}) returning *`;
    } catch (e) {
      if (String(e.message).includes('duplicate') || e.code === '23505') return fail(); // shu soniyada boshqa odam olib qo'ydi
      throw e;
    }
    try { await db`insert into notifications (user_id, body, link) values (${nu.id}, ${'📧 Gmailingizni ulang: parolni unutsangiz ham akkauntingiz saqlanib qoladi. Sozlamalar → Gmail ulash'}, ${'/sozlamalar'})`; } catch (e) {}
    if (promo) try { await db`insert into notifications (user_id, body, link) values (${nu.id}, ${'🎁 Siz birinchi 200 kishi qatoridasiz — 1 oy ✦ Lahzam+ bepul sovg‘a qilindi!'}, ${'/plus'})`; } catch (e) {}
    setSession(res, nu);
    return send(res, 201, { user: publicUser(nu), created: true });
  } catch (e) { send(res, 500, { error: 'server', message: 'Server xatosi' }); }
}
