import { TERMS_VER, sql, unsign, checkUsername, hashPassword, setSession, publicUser, send, onlyMethod, sameOrigin, isOwnerEmail, rateLimit, clientIp, tooMany, vpnBlocked, vpnRes } from '../_lib.js';
const COLORS = ['#FFD9C7', '#C9E4FF', '#FFE3A3', '#BDEBD6', '#D9D0FF', '#FFC9DA', '#E8E2D8', '#CDEBF2'];
// POST /api/auth/signup { ticket, username, name, password }
export default async function handler(req, res) {
  if (res && !res.req) res.req = req; // send() yozishni aniqlashi uchun (kesh versiyasi)
  if (!onlyMethod(req, res, 'POST')) return;
  if (!sameOrigin(req)) return send(res, 403, { error: 'origin' });
  if (vpnBlocked(req)) return vpnRes(res);
  const { ticket, username, name, password, agree, ref } = req.body || {};
  const t = unsign(ticket);
  if (!t || t.k !== 't') return send(res, 401, { error: 'ticket', message: 'Vaqt tugadi, Google bilan qayta kiring' });
  const owner = isOwnerEmail(t.email);
  const un = String(username || '').trim().toLowerCase();
  const nm = String(name || '').trim().slice(0, 40);
  const bad = checkUsername(un, t.email);
  if (bad) return send(res, 400, { error: 'username', message: bad });
  if (!nm) return send(res, 400, { error: 'name', message: 'Ismingizni yozing' });
  const pw = owner || password == null || password === '' ? null : password; // parol ixtiyoriy: kirish Google orqali, keyin Sozlamalarda qo'yish mumkin
  if (pw !== null && (typeof pw !== 'string' || pw.length < 6 || pw.length > 200)) return send(res, 400, { error: 'password', message: 'Parol kamida 6 belgi' });
  try {
    if (!(await rateLimit('signup:' + clientIp(req), 10, 3600))) return tooMany(res);
    const db = sql();
    const [ban] = await db`select 1 from banned_emails where email = ${t.email}`;
    if (ban) return send(res, 403, { error: 'banned', message: 'Xatolik yuz berdi' });
    const ph = pw === null ? null : await hashPassword(pw);
    const [{ n, real }] = await db`select count(*)::int as n, count(*) filter (where not is_system)::int as real from users`;
    const promo = Date.now() < Date.UTC(2026, 11, 31, 19, 0, 0); // 🎁 Yangi yilgacha (2027-yil 1-yanvar 00:00, Toshkent) qo'shilgan hammaga 1 oy ✦ Lahzam+ bepul
    const [u] = await db`insert into users (username, name, email, google_sub, password_hash, photo, color, terms_ver, terms_at, star_until)
      values (${un}, ${nm}, ${t.email}, ${t.sub}, ${ph}, ${t.picture || null}, ${COLORS[n % COLORS.length]}, ${agree === true ? TERMS_VER : 0}, ${agree === true ? new Date().toISOString() : null}, ${promo ? new Date(Date.now() + 30 * 864e5).toISOString() : null}) returning *`;
    if (promo) try { await db`insert into notifications (user_id, body, link) values (${u.id}, ${'🎁 Yangi yilgacha qo‘shilganingiz uchun 1 oy ✦ Lahzam+ bepul sovg‘a qilindi!'}, ${'/plus'})`; } catch (e) {}
    // 🔗 Taklif: kim olib kelgan bo'lsa, unga +1 (o'zini o'zi taklif qila olmaydi)
    const rf = String(ref || '').trim().toLowerCase();
    if (/^[a-z0-9_.]{3,32}$/.test(rf) && rf !== un) {
      try { const [r] = await db`update users set invites = coalesce(invites, 0) + 1 where username = ${rf} and not is_blocked and id <> ${u.id} returning id, invites, elchi_bonus`;
        if (r) {
          await db`update users set invited_by = ${r.id} where id = ${u.id}`;
          await db`insert into follows (follower_id, followee_id) values (${u.id}, ${r.id}) on conflict do nothing`; // yangi odam uni chaqirgan do'stini kuzatadi (teskarisi emas)
          const n = Number(r.invites) || 0;
          // 🎖 3 do'st = Elchi nishoni + 1 hafta ✦ Lahzam+ bepul (bir marta)
          if (n >= 3 && !r.elchi_bonus) {
            await db`update users set elchi_bonus = true, star_until = greatest(coalesce(star_until, now()), now()) + interval '7 days' where id = ${r.id}`;
            await db`insert into notifications (user_id, body, link) values (${r.id}, ${'🎖 Tabriklaymiz! 3 do‘stingiz qo‘shildi — Elchi nishoni va 1 hafta ✦ Lahzam+ sovg‘a qilindi!'}, ${'/plus'})`;
          } else if (n < 3) {
            await db`insert into notifications (user_id, body, link) values (${r.id}, ${'🎉 @' + un + ' havolangiz orqali qo‘shildi (' + n + '/3). Yana ' + (3 - n) + ' ta — va 1 hafta ✦ Lahzam+ bepul!'}, ${'/@' + un})`;
          }
        } } catch (e) {}
    }
    setSession(res, u);
    return send(res, 201, { user: publicUser(u) });
  } catch (e) {
    if (String(e.message).includes('duplicate') || e.code === '23505') return send(res, 409, { error: 'taken', message: 'Bu username yoki Gmail allaqachon band' });
    return send(res, 500, { error: 'server', message: 'Server xatosi' });
  }
}
