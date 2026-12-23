import { sql, checkUsername, send, rateLimit, clientIp, tooMany } from '../_lib.js';
// GET /api/auth/username?u=aziz.k — username bo'shligini tez tekshirish (bitta yengil so'rov)
export default async function handler(req, res) {
  if (res && !res.req) res.req = req; // send() yozishni aniqlashi uchun (kesh versiyasi)
  // 👋 Taklif havolasi: kirish sahifasida chaqirgan do'stning ismi va rasmi
  if (req.query.who) {
    const w = String(req.query.who).toLowerCase(); if (!/^[a-z0-9_.]{3,32}$/.test(w)) return send(res, 200, { ok: false });
    try {
      if (!(await rateLimit('un:' + clientIp(req), 60, 60))) return tooMany(res);
      const [r] = await sql()`select id, username, name, color, case when photo is null then null else substr(md5(photo), 1, 10) end as ph from users where username = ${w} and not is_system and not is_blocked`;
      return send(res, 200, r ? { ok: true, u: r.username, name: r.name, color: r.color, photo: r.ph ? `/api/img?u=${r.id}&v=${r.ph}` : null } : { ok: false });
    } catch { return send(res, 500, { ok: false }); }
  }
  // 💡 Bo'sh username takliflari
  if (req.query.sug) {
    const p = String(req.query.sug).toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().split(/ +/).slice(0, 2), a = (p[0] || '').replace(/^[0-9]+/, '').slice(0, 11), z = (p[1] || '').slice(0, 11);
    if (a.length < 2) return send(res, 200, { ok: true, list: [] });
    const n = () => String(10 + Math.floor(Math.random() * 89));
    const C = [...new Set([a, z && a + '.' + z[0], z && a + '.' + z, a + '.uz', a + '_uz', z && z + '.' + a, a + '_' + n(), a + n(), a + '.' + n(), a + '_' + n()].filter(x => x && x.length <= 15 && !checkUsername(x, null)))];
    try {
      if (!(await rateLimit('un:' + clientIp(req), 60, 60))) return tooMany(res);
      const T = new Set((await sql()`select username from users where username = any(${C}::text[])`).map(r => r.username));
      return send(res, 200, { ok: true, list: C.filter(x => !T.has(x)).slice(0, 3) });
    } catch { return send(res, 500, { ok: false, list: [] }); }
  }
  const u = String(req.query.u || '').toLowerCase().slice(0, 40);
  if (!u) return send(res, 200, { ok: false, warm: true }); // oldindan uyg'otish
  const bad = checkUsername(u, req.query.e, req.query.s === '1'); // e — faqat ko'rsatma uchun (asl tekshiruv signup'da)
  try {
    if (!(await rateLimit('un:' + clientIp(req), 60, 60))) return tooMany(res);
    const [row] = await sql()`select exists(select 1 from users where username = ${u} and not is_system) as taken`;
    if (row.taken) return send(res, 200, { ok: false, taken: true, message: `@${u} band ❌` }); // kirish formasi: bor akkaunt → “Kirish”
    if (bad) return send(res, 200, { ok: false, message: bad });
    send(res, 200, { ok: true, message: `@${u} bo‘sh ✅` });
  } catch { send(res, 500, { ok: false, message: 'Tekshirib bo‘lmadi, qayta urinib ko‘ring' }); }
}
