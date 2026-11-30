import { sql, requireAdmin, isOwnerEmail, isAdminEmail, send, sameOrigin, clientIp, logDeleted } from '../_lib.js';
import { r2Usage } from '../_r2.js';
// Faqat ega (musoxonshovkatov@gmail.com) uchun: GET — ro'yxat; POST { action, id } — block | unblock | delete
export default async function handler(req, res) {
  if (res && !res.req) res.req = req; // send() yozishni aniqlashi uchun (kesh versiyasi)
  try {
    const a = await requireAdmin(req);
    if (a.error === 403) return send(res, 403, { error: 'forbidden' });
    if (a.error === 401) return send(res, 401, { error: 'phrase', message: 'Sirli frazani kiriting' });
    const db = sql();
    if (req.method === 'GET' && (req.query || {}).stats) {
      // baza hajmi va akkaunt statistikasi (Neon bepul tarifi: 1 GB)
      const [r] = await db`select pg_database_size(current_database())::bigint as bytes,
        (select count(*)::int from users where not is_system) as users,
        (select count(*)::int from users where not is_system and created_at > now() - interval '1 day') as today,
        (select count(*)::int from users where is_blocked) as blocked,
        (select count(*)::int from banned_emails) as banned`;
      let r2 = null; try { r2 = await r2Usage(); } catch (e) { r2 = { error: 'R2 statistikasi olinmadi' }; }
      return send(res, 200, { dbBytes: Number(r.bytes), limitBytes: 1024 * 1024 * 1024, users: r.users, today: r.today, blocked: r.blocked, banned: r.banned, r2 });
    }
    if (req.method === 'GET') {
      const users = await db`select id, username, name, email, is_blocked, created_at, case when star_until > now() then star_until end as star_until from users where not is_system order by id`;
      const banned = await db`select email from banned_emails order by created_at desc`;
      const deleted = await db`select user_id, username, name, email, joined_at, deleted_at, by_admin from deleted_users order by deleted_at desc limit 200`;
      return send(res, 200, { users: users.map(u => ({ ...u, id: Number(u.id) })), banned: banned.map(b => b.email), deleted: deleted.map(d => ({ ...d, user_id: Number(d.user_id) })) });
    }
    if (req.method !== 'POST') return send(res, 405, { error: 'method' });
    if (!sameOrigin(req)) return send(res, 403, { error: 'origin' });
    const { action, id, email } = req.body || {};
    if (!['block', 'unblock', 'delete', 'unban', 'star', 'unstar'].includes(action)) return send(res, 400, { error: 'action' });
    if (action === 'unban') { await db`insert into admin_log (admin_id, action, ip, note) values (${a.me.id}, 'unban', ${clientIp(req)}, ${String(email || '').toLowerCase().slice(0, 120)})`; await db`delete from banned_emails where email = ${String(email || '').toLowerCase()}`; await db`update users set is_blocked = false where email = ${String(email || '').toLowerCase()}`; return send(res, 200, { ok: true }); }
    const [t] = await db`select * from users where id = ${Number(id)} and not is_system`;
    if (!t) return send(res, 404, { error: 'not_found' });
    if (isAdminEmail(t.email)) return send(res, 400, { error: 'owner' });
    // admin harakatlari jurnali
    await db`insert into admin_log (admin_id, action, target_id, ip) values (${a.me.id}, ${action}, ${t.id}, ${clientIp(req)})`;
    if (action === 'block') {
      await db`update users set is_blocked = true, session_ver = session_ver + 1 where id = ${t.id}`;
      if (t.email) await db`insert into banned_emails (email) values (${t.email}) on conflict do nothing`;
    } else if (action === 'unblock') {
      await db`update users set is_blocked = false where id = ${t.id}`;
      if (t.email) await db`delete from banned_emails where email = ${t.email}`;
    } else if (action === 'star') {
      // ⭐ Yulduz: 1 yoki 3 oy. Faol obuna bo'lsa, muddat ustiga qo'shiladi
      const months = Number((req.body || {}).months); if (![1, 3, 6, 12].includes(months)) return send(res, 400, { error: 'months' });
      await db`update users set star_until = greatest(coalesce(star_until, now()), now()) + make_interval(months => ${months}) where id = ${t.id}`;
    } else if (action === 'unstar') {
      await db`update users set star_until = null where id = ${t.id}`;
    } else if (action === 'delete') {
      await db`update gifts set owner_id = giver_id, giver_id = null, updated_at = now() where owner_id = ${t.id} and giver_id is not null and giver_id <> ${t.id}`; // 🎁 sovg'a o'chirilgan akkauntdan sovg'a qilgan odamga qaytadi (aks holda do'konga qaytadi)
      await logDeleted(db, t, true);
      await db`delete from users where id = ${t.id}`;
    } else return send(res, 400, { error: 'action' });
    send(res, 200, { ok: true });
  } catch { send(res, 500, { error: 'server' }); }
}
