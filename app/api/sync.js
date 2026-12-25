import { createHash } from 'node:crypto';
import { sql, currentUser, isOwnerEmail, isAdminEmail, hasAdminPass, send, OWNER_EMAILS, vpnBlocked, vpnRes, lvDay, lvAt, LV_WIN, readCookie, isStar, unsign } from './_lib.js';
import { gver, uver, cget, cset, bump, skey, touch, cacheOn } from './_cache.js';
import { pushTo } from './_push.js';
import { r2Ready, r2List, sigV4 } from './_r2.js';
// 🧹 R2'dagi bitta faylni o'chiradi va HTTP holatini qaytaradi (xato jim yutilmaydi — nima bo'lganini bazaga yozamiz)
async function r2Del(key) {
  const E = process.env, host = `${E.R2_ACCOUNT_ID.trim()}.r2.cloudflarestorage.com`, path = `/${E.R2_BUCKET.trim()}/${key}`;
  const amzDate = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''), payloadHash = createHash('sha256').update('').digest('hex');
  const { headers } = sigV4({ method: 'DELETE', host, path, payloadHash, amzDate, region: 'auto', service: 's3', headers: {}, accessKey: E.R2_ACCESS_KEY_ID.trim(), secret: E.R2_SECRET_ACCESS_KEY.trim() });
  delete headers.host;
  try { const r = await fetch(`https://${host}${path}`, { method: 'DELETE', headers, redirect: 'manual', signal: AbortSignal.timeout(8000) }); return r.status; } catch (e) { return 'x:' + String(e && e.message || e).slice(0, 40); }
}
// 🔔 Aqlli bildirishnomalar: cron kerak emas — vaqti kelgach birinchi sync bajaradi (kuniga bir marta, bazadagi qulf bilan)
const JOBS_DONE = new Set();
// ⚡ Umumiy ma'lumot (odamlar, layklar, javoblar, yulduzlar…) 5 soniya xotirada: bir vaqtda kelgan foydalanuvchilar bazaga qayta-qayta bormaydi.
// Kalitga bo'lim barmoq izi kiradi — ma'lumot o'zgarsa, darhol yangisi olinadi.
const MEMO = new Map();
// 📝 Postlar ro'yxati (oxirgi 200 ta). admin=true — yashirinlari ham
const postsQ = (db, adm) => db`select p.id, p.user_id, p.body, p.is_lahza, p.is_hidden, p.created_at, p.edited, p.poll, p.quote_id, p.co_id,
           case when p.img like 'https://%' then p.img when p.img is not null then '' end as img_url, case when p.img2 like 'https://%' then p.img2 end as img2_url, p.boost_until, p.video,
           (select count(*)::int from post_views v where v.post_id = p.id) as views,
           (select count(*)::int from reports r where r.post_id = p.id) as reports
         from posts p
         where (${adm} or not p.is_hidden) and (not p.is_lahza or p.created_at > now() - interval '1 day') and p.created_at <= now()
         order by p.created_at desc limit 200`;
const memo = (k, ttl, fn) => {
  const h = MEMO.get(k), t = Date.now(); if (h && t - h.t < ttl) return h.p;
  if (MEMO.size > 60) for (const [kk, v] of MEMO) if (t - v.t > 90e3) MEMO.delete(kk);
  const p = Promise.resolve(fn()); MEMO.set(k, { t, p }); p.catch(() => MEMO.delete(k)); return p;
};
let TOUR_AT = 0, LOGGED = false; // tugagan turnirlarni tekshirish: 30 soniyada bir
async function once(db, job, day) {
  const k = job + day; if (JOBS_DONE.has(k)) return false;
  const [r] = await db`insert into daily_jobs (job, day) values (${job}, ${day}::date) on conflict do nothing returning job`;
  JOBS_DONE.add(k); if (r) await bump(); return !!r; // yangi bildirishnomalar → hamma telefon yangilansin
}
async function dailyJobs(db, day, lvState) {
  const hour = new Date(Date.now() + 5 * 36e5).getUTCHours();
  // 🧹 v1.86.3: reellar butunlay olib tashlandi — R2'da qolgan reel fayllari (r/, rp/) har 10 daqiqada 20 tadan o'zi o'chadi, tugagach to'xtaydi
  if (!JOBS_DONE.has('rpurge0') && r2Ready()) {
    const [fin] = await db`select 1 from daily_jobs where job = 'rpurge0' limit 1`;
    if (fin) JOBS_DONE.add('rpurge0');
    else if (await once(db, 'rp' + Math.floor(Date.now() / 6e5), day)) {
      const [{ n }] = await db`select count(*)::int as n from reels`;
      if (n === 0) {
        // faqat reel fayllari: r/<uid>/<oy>/<hex>.<video> va rp/<oy>/<hex>.<rasm> — post (v/, vp/) va Lahza fayllariga tegilmaydi
        const reelKey = k => /^r\/\d+\/\d{4}-\d{2}\/[0-9a-f]{32}\.(mp4|webm|mov|m4v)$/.test(k) || /^rp\/\d{4}-\d{2}\/[0-9a-f]{32}\.(jpg|png|webp)$/.test(k);
        const [a, c] = await Promise.all([r2List('r/'), r2List('rp/')]); const all = [...a.list, ...c.list], files = all.filter(f => reelKey(f.key)), part = files.slice(0, 20);
        const st = { other: all.length - files.length }; let done = 0, skip = 0;
        for (let i = 0; i < part.length; i += 5) await Promise.all(part.slice(i, i + 5).map(async f => { if (!reelKey(f.key)) { skip++; st['skip:' + f.key.slice(0, 40)] = 1; return; } const s = await r2Del(f.key); st[s] = (st[s] || 0) + 1; if (s === 204 || s === 200) done++; }));
        const left = files.length - done + (a.more || c.more ? 1 : 0);
        await db`insert into api_errors (act, msg) values ('rpurge', ${'reel fayllari: ' + done + ' ta o‘chdi, qoldi ' + left + ' · ' + JSON.stringify(st).slice(0, 300)})`.catch(() => {});
        if (!files.length) { await once(db, 'rpurge0', day); JOBS_DONE.add('rpurge0'); }
      }
    }
  }
  // 🧹 Har kuni: 3 kun javob bermaganlarning seriyasi 0 ga tushadi (o'chiriladi).
  // 🧊 Lahzam+ a'zolari: oyiga 2 ta muzlatgich — seriya o'chish o'rniga 1 kunga uzaytiriladi (avtomatik)
  // 📲 1.67.0 chiqdi: hamma telefonga bir marta "Lahzam yangilandi" push
  if (await once(db, 'rel1670', '2026-12-17')) {
    const all = await db`select id from users where not is_system and not is_blocked`;
    await pushTo(db, all.map(r => Number(r.id)), { title: '🎉 Lahzam yangilandi!', body: 'Yangi tungi dizayn, Yangi yil taymeri va sizga sovg‘a: ✦ Lahzam+ ga +1 oy! Kirib ko‘ring 🎁', url: '/plus', tag: 'rel1670', always: true }).catch(() => {});
  }
  if (await once(db, 'skclean', day)) {
    const mon = new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 7);
    const frz = await db`update users set streak_day = (now() at time zone 'Asia/Tashkent')::date - 3,
        frz_used = case when frz_month = ${mon} then coalesce(frz_used, 0) + 1 else 1 end, frz_month = ${mon}
      where streak > 0 and streak_day < (now() at time zone 'Asia/Tashkent')::date - 3 and streak_day >= (now() at time zone 'Asia/Tashkent')::date - 5
        and not is_system and not is_blocked and star_until > now() and (frz_month is distinct from ${mon} or coalesce(frz_used, 0) < 2)
      returning id, streak, frz_used`.catch(() => []);
    for (const r of frz) await db`insert into notifications (user_id, body, link) values (${r.id}, ${`🧊 Seriyangiz (${r.streak} kun) muzlatildi! Lahzam+ muzlatgichi ishlatildi (${r.frz_used}/2). Bugun javob bering!`}, '/')`.catch(() => {});
    await db`update users set streak = 0 where streak > 0 and (streak_day is null or streak_day < (now() at time zone 'Asia/Tashkent')::date - 3)`;
    await db`update duo_streaks set streak = 0 where status = 'active' and streak > 0 and (day is null or day < (now() at time zone 'Asia/Tashkent')::date - 3)`.catch(() => {});
  }
  // ✦ Har kuni 10:00 dan keyin: bugun hali javob bermaganlarga "Kun savoli tayyor" bildirishnomasi (bir kunda bir marta)
  if (hour >= 10 && await once(db, 'dqpush', day)) {
    const rows = await db`select u.id from users u where not u.is_system and not u.is_blocked and not coalesce(u.notif_off, false)
      and exists(select 1 from push_subs s where s.user_id = u.id)
      and not exists(select 1 from daily_answers a where a.user_id = u.id and a.day = (now() at time zone 'Asia/Tashkent')::date)`.catch(() => []);
    if (rows.length) await pushTo(db, rows.map(r => Number(r.id)), { title: '✦ Kun savoli tayyor!', body: 'Bugungi savolga javob bering, boshqalar nima deganini ko‘ring va olovingizni saqlang 🔥', url: '/', tag: 'dq' + day }).catch(() => {});
  }
  // 🔥 20:00 dan keyin: seriyasi bugun tugaydiganlarga eslatma (oxirgi javobdan beri 2 kun o'tkazib yuborilgan — bugun oxirgi imkoniyat)
  if (hour >= 20 && await once(db, 'streak', day)) {
    const rows = await db`select id, streak from users where not is_system and not is_blocked and streak >= 1
      and streak_day = (now() at time zone 'Asia/Tashkent')::date - 3`;
    for (const r of rows) await pushTo(db, [Number(r.id)], { title: '🔥 Seriyangiz yonib ketmoqda!', body: `${r.streak} kunlik seriyangiz bugun tugaydi. Kun savoliga javob bering va olovni saqlang!`, url: '/', tag: 'sk' + day }).catch(() => {});
  }
  // 📬 Dushanba 09:00 dan keyin: o'tgan haftaning shaxsiy xulosasi (faqat bildirishnomaga obuna bo'lganlarga)
  const dow = new Date(Date.now() + 5 * 36e5).getUTCDay();
  if (dow === 1 && hour >= 9 && await once(db, 'weekly', day)) {
    const rows = await db`select u.id, u.streak, (u.streak_day >= (now() at time zone 'Asia/Tashkent')::date - 3) as sk_on,
        (select count(*)::int from posts p where p.user_id = u.id and p.created_at > now() - interval '7 days' and not p.is_hidden) as posts,
        (select count(*)::int from post_likes l join posts p on p.id = l.post_id where p.user_id = u.id and l.user_id <> u.id and p.created_at > now() - interval '7 days') as likes,
        (select count(*)::int from follows f where f.followee_id = u.id and f.created_at > now() - interval '7 days') as fols
      from users u where not u.is_system and not u.is_blocked and exists (select 1 from push_subs s where s.user_id = u.id)`;
    for (const r of rows) {
      const parts = [r.likes && `❤️ ${r.likes} like`, r.fols && `👥 ${r.fols} yangi obunachi`, r.posts && `✍️ ${r.posts} post`, r.sk_on && r.streak > 0 && `🔥 ${r.streak} kun seriya`].filter(Boolean);
      const body = parts.length ? `O‘tgan hafta: ${parts.join(', ')}. Yangi haftani zo‘r boshlang! 💪` : 'Yangi hafta boshlandi! Kun savoliga javob bering va 🔥 seriyani boshlang 💪';
      await pushTo(db, [Number(r.id)], { title: '📬 Haftalik xulosangiz', body, url: '/', tag: 'wk' + day }).catch(() => {});
    }
  }
  // 👀 Lahza vaqti tugagach: hali joylamaganlarga "N kishi joyladi"
  if (lvState === 2 && await once(db, 'lvrecap', day)) {
    const [{ n }] = await db`select count(*)::int as n from lv_posts where day = ${day}::date`;
    if (n > 0) {
      const top = await db`select u.name from lv_posts p join users u on u.id = p.user_id where p.day = ${day}::date order by p.late_min, p.created_at limit 1`;
      const ids = (await db`select id from users u where not is_system and not is_blocked and not exists (select 1 from lv_posts p where p.day = ${day}::date and p.user_id = u.id)`).map(r => Number(r.id));
      const who = top[0] ? String(top[0].name).split(' ')[0] : 'Kimdir';
      await pushTo(db, ids, { title: '👀 Bugungi lahzalar', body: n > 1 ? `${who} va yana ${n - 1} kishi lahzasini joyladi. Siznikini kutishyapti!` : `${who} bugungi lahzasini joyladi. Siznikini kutishyapti!`, url: '/', tag: 'lvr' + day }).catch(() => {});
    }
  }
}
// GET /api/sync — ilova uchun hamma umumiy ma'lumot bitta so'rovda: odamlar, postlar, guruhlar, chatlar, bildirishnomalar
// Rasmlar bu yerga kirmaydi (og'ir): ular /api/img orqali alohida, keshlanib yuklanadi
const ms = t => new Date(t).getTime();
// Rasmlar doim o'z domenimiz orqali (r2.dev ba'zi tarmoqlarda sekin/bloklangan bo'lishi mumkin)
// 🖼 R2 rasmlari o'z domenimiz img.lahzam.uz orqali (Cloudflare CDN, r2.dev cheklovlarisiz)
const PUB = u => u ? u.replace(/^https:\/\/pub-[a-z0-9]+\.r2\.dev\//, 'https://img.lahzam.uz/') : u;
const photoUrl = (id, hash) => hash ? `/api/img?u=${id}&v=${hash}` : null;

export default async function handler(req, res) {
  if (res && !res.req) res.req = req; // send() yozishni aniqlashi uchun (kesh versiyasi)
  if (req.method !== 'GET') return send(res, 405, { error: 'method' });
  try {
    // ⚡🐘 TEZKOR YO'L (Runtime Cache): oxirgi sync'dan beri hech kim hech narsa yozmagan bo'lsa — bazaga umuman tegmaymiz, Neon uxlab turadi.
    // Kalit = umumiy versiya (har yozishda yangilanadi) + kun + lahza holati + admin. Rejalashtirilgan post/xabar vaqti kelsa ham to'liq yo'lga o'tadi.
    const q = req.query || {}, token = readCookie(req), gv = await gver();
    const lvD0 = lvDay(), lvT0 = lvAt(lvD0), n0 = Date.now(), lvS0 = n0 < lvT0 ? 0 : n0 < lvT0 + LV_WIN ? 1 : 2;
    const gkey = (adm, uv) => gv ? [gv, uv || '', lvD0, lvS0, adm ? 1 : 0, Math.floor(n0 / 3600e3)].join('.') : undefined; // + 1 soatlik xavfsizlik oralig'i (har yarim soatda bazani uyg'otmasin)
    if (gv && token && q.g && q.s) {
      const sc = await cget(skey(token));
      const tp = sc && sc.id ? unsign(token) : null; // imzo tekshiriladi (bazasiz, tez)
      if (tp && tp.k === 's' && Number(tp.uid) === Number(sc.id)) {
        if (!isOwnerEmail(sc.email) && vpnBlocked(req)) return vpnRes(res);
        const adm0 = isAdminEmail(sc.email) && hasAdminPass(req, { id: sc.id }), key = gkey(adm0, await uver(Number(sc.id))), nt = await cget('nt');
        if (q.g === key && !(nt && n0 >= nt)) {
          const on = await touch(Number(sc.id), !!sc.hid);
          res.setHeader('Cache-Control', 'private, no-store');
          res.setHeader('X-Lz-C', 'hit');
          return send(res, 200, { same: 1, fs: String(q.s), g: key, on: on || undefined });
        }
      }
    }
    res.setHeader('X-Lz-C', gv ? 'miss' : 'off');
    if (!LOGGED) { LOGGED = true; console.log('lzcache', gv ? 'on' : 'off'); }
    const me = await currentUser(req);
    if (!me) return send(res, 401, { error: 'auth' });
    const uvMe = gv ? await uver(Number(me.id)) : null; // 👤 shaxsiy versiya (o'z chatlarim) — bazadan OLDIN o'qiladi
    const hid = isStar(me) && !!me.hide_online;
    if (gv && token) cset(skey(token), { id: Number(me.id), email: me.email, hid }, 300); // fonda; javobni kutmaydi
    if (!isOwnerEmail(me.email) && vpnBlocked(req)) return vpnRes(res);
    const db = sql(), uid = Number(me.id);
    const admin = isAdminEmail(me.email) && hasAdminPass(req, me);

    // onlayn holat: har sync'da "oxirgi marta ko'rildi" yangilanadi (10 soniyada bir martadan ko'p emas)
    // onlayn belgisi: bazaga yozish faqat 30 soniyada bir marta (Neon'ni tejash)
    const onQ = gv ? touch(uid, hid) : Promise.resolve(null);
    // 🐘 kesh ishlasa onlayn holat keshda — bazaga faqat 15 daqiqada bir zaxira uchun yoziladi
    const seenQ = me.last_seen && Date.now() - new Date(me.last_seen).getTime() < (gv ? 900e3 : 30e3) ? Promise.resolve() : db`update users set last_seen = now() where id = ${uid}`;
    // ⚡ Yengil tekshiruv: bitta kichik so'rov bilan "biror narsa o'zgardimi?" barmoq izi (fingerprint).
    // O'zgarmagan bo'lsa og'ir so'rovlar umuman ishlamaydi — server CPU'si ~10 baravar kam sarflanadi.
    // ⚡ Qisman sync: ma'lumot 7 bo'limga bo'lingan, har birining o'z barmoq izi bor. Telefon o'zidagi izlarni yuboradi,
    // server faqat o'zgargan bo'limlarni yig'adi. Boshqalarning chatidagi xabar sizning chatlaringizni qayta yuklatmaydi.
    const [fpRow] = await db`with my as (select chat_id from chat_members where user_id = ${uid} and status = 'member'),
        rd as (select chat_id from my union select id from chats where ${admin} and kind = 'group' and access = 'open'),
        vis as (select id from chats where id in (select chat_id from chat_members where user_id = ${uid}) or (kind = 'group' and access in ('open', 'ask')))
      select (now() at time zone 'Asia/Tashkent')::date::text as day,
      concat_ws(':', (select count(*) || '.' || coalesce(sum(hashtext(concat_ws('|', username, name, bio, links, anon_off, color, star_color, cover, star_until, is_blocked, pinned_post, hide_online, length(photo), right(photo, 24), warns, dm_from, bday, streak, streak_day, badge, gift_new, invites))), 0) from users),
        (select count(*) || '.' || coalesce(sum(hashtext(follower_id || '>' || followee_id)), 0) from follows)) as u,
      concat_ws(':', (select count(*) || '.' || coalesce(max(id), 0) || '.' || coalesce(sum(length(body)), 0) || '.' || count(*) filter (where is_hidden) || '.' || count(*) filter (where created_at > now()) || '.' || coalesce(sum(hashtext(coalesce(poll::text, ''))), 0) || '.' || coalesce(sum(hashtext(coalesce(boost_until::text, '') || coalesce(right(img2, 24), ''))), 0) from posts),
        (select count(*) || '.' || coalesce(sum(hashtext(post_id || '>' || user_id)), 0) from post_likes), (select count(*) || '.' || coalesce(sum(opt), 0) from post_votes),
        (select count(*) || '.' || coalesce(max(id), 0) || '.' || coalesce(sum(length(body)), 0) from replies), (select count(*) from reports)) as p,
      concat_ws(':', (select count(*) || '.' || coalesce(sum(hashtext(concat_ws('|', id, name, description, access, color, pin_id, vanish, flappy_score, tetris_score, g2048_score, mines_score, admin_id, length(photo), right(photo, 24)))), 0) from chats where id in (select id from vis)),
        (select count(*) || '.' || coalesce(sum(hashtext(concat_ws('|', chat_id, user_id, status, is_admin))), 0) from chat_members where chat_id in (select id from vis)),
        (select coalesce(sum(hashtext(concat_ws('|', chat_id, user_id, last_read, muted, cleared_at))), 0) from chat_members where chat_id in (select chat_id from my)),
        (select count(*) || '.' || coalesce(sum(score), 0) from tourney_scores), (select count(*) || '.' || count(*) filter (where done) from tournaments)) as c,
      concat_ws(':', (select count(*) || '.' || coalesce(max(id), 0) || '.' || count(*) filter (where edited) || '.' || coalesce(sum(length(coalesce(xo::text, '')) + length(coalesce(jl::text, ''))), 0) || '.' || count(*) filter (where read_at is not null) || '.' || count(*) filter (where created_at > now()) || '.' || coalesce(sum(length(coalesce(body, ''))), 0) from messages where chat_id in (select chat_id from rd)), (select count(*) || '.' || coalesce(sum(hashtext(r.emoji || r.user_id)), 0) from reactions r join messages m on m.id = r.message_id where m.chat_id in (select chat_id from rd)), (select count(*) || '.' || coalesce(sum(v.opt), 0) from poll_votes v join messages m on m.id = v.message_id where m.chat_id in (select chat_id from rd)), (select coalesce(max(cleared_at)::text, '') from chat_members where user_id = ${uid})) as m,
      (select count(*) || '.' || count(*) filter (where is_read) from notifications where user_id = ${uid}) as n,
      concat_ws(':', (select count(*) from daily_answers), (select count(*) from daily_likes), (select coalesce(max(body), '') from daily_q where day = (now() at time zone 'Asia/Tashkent')::date)) as d,
      (select count(*) || '.' || coalesce(max(id), 0) || '.' || (select count(*) from lv_likes k join lv_posts q on q.id = k.post_id where q.day = ${lvDay()}::date) from lv_posts where day = ${lvDay()}::date) as l,
      (select count(*) from reactions where emoji = '⭐') as s,
      (select max(value) from app_flags where key = 'maint') as maint,
      least((select min(created_at) from posts where created_at > now()), (select min(created_at) from messages where created_at > now()), (select min(ends_at) from tournaments where not done)) as nt`;
    // 🛠 Texnik ishlar: egasidan boshqa hamma uchun sayt yopiq
    if (fpRow.maint && !isAdminEmail(me.email)) { res.setHeader('Cache-Control', 'no-store'); return send(res, 503, { error: 'maint', maint: fpRow.maint }); }
    // 📸 Lahza vaqti: vaqti kelganda birinchi sync hammaga bildirishnoma yuboradi (bir kunda bir marta)
    const lvD = lvDay(), lvT = lvAt(lvD), lvNow = Date.now(), lvState = lvNow < lvT ? 0 : lvNow < lvT + LV_WIN ? 1 : 2;
    if (lvState === 1) {
      const [first] = await db`insert into lv_sent (day) values (${lvD}::date) on conflict do nothing returning day`;
      if (first) { await bump(); const all = await db`select id from users where not is_system and not is_blocked`;
        await pushTo(db, all.map(r => Number(r.id)), { title: '📸 Lahza vaqti!', body: '2 daqiqa ichida hozirgi lahzangizni suratga oling. Hamma bir vaqtda!', url: '/', tag: 'lv' + lvD, always: true }).catch(() => {}); }
    }
    await dailyJobs(db, lvD, lvState).catch(() => {});
    if (gv) cset('nt', fpRow.nt ? new Date(fpRow.nt).getTime() : 0, 7 * 86400); // keyingi rejalashtirilgan post/xabar vaqti
    const H = x => createHash('sha1').update(String(x)).digest('base64url').slice(0, 8);
    const SALT = 'img1'; // o'zgartirilsa — hamma telefon bo'limlarni qaytadan oladi
    const F = { u: H(fpRow.u + admin + SALT), p: H(fpRow.p + admin + fpRow.day + SALT), c: H(fpRow.c + fpRow.u + admin + SALT), m: H(fpRow.m + admin + SALT), n: H(fpRow.n), d: H(fpRow.d + fpRow.day), l: H(fpRow.l + ':' + lvState + fpRow.day), s: H(fpRow.s) };
    const KEYS = Object.keys(F), fs = KEYS.map(k => F[k]).join('.'), fp = H(fs);
    const cs = String((req.query && req.query.s) || '').split('.'), cl = cs.length === KEYS.length ? Object.fromEntries(KEYS.map((k, i) => [k, cs[i]])) : null;
    const need = k => !cl || cl[k] !== F[k];
    const needC = need('c') || need('m'); // chatlar ro'yxati; xabarlarning o'zi faqat need('m') da (o'qildi belgisi o'zgarsa xabarlar qayta yuklanmaydi)
    if ((req.query && req.query.fp === fp) || (cl && !KEYS.some(need))) { await seenQ.catch(() => {}); res.setHeader('Cache-Control', 'private, no-store'); const on = await onQ.catch(() => null); return send(res, 200, { same: 1, fs, g: gkey(admin, uvMe), on: on || undefined }); }
    const [users, follows, posts0, likes, replies, myReports, chats, members, notifs, stars, daily, dq, pvotes, myRel] = await Promise.all([
      need('u') ? memo('u' + F.u, 60000, () => db`select id, username, name, bio, links, anon_off, color, badge, gift_new, invites, is_system, is_blocked, created_at, dm_from, warns, lower(email) = any(${OWNER_EMAILS}) as is_owner, coalesce(star_until > now(), false) or lower(email) = any(${OWNER_EMAILS}) as is_star, star_color, cover, pinned_post, hide_online, bday,
           case when streak_day >= (now() at time zone 'Asia/Tashkent')::date - 3 then streak else 0 end as sk,
           case when photo is null then null else substr(md5(photo), 1, 10) end as ph, case when photo like 'https://%' then photo end as purl,
           coalesce(last_seen > now() - interval '150 seconds', false) as online, (extract(epoch from date_trunc('minute', last_seen)) * 1000)::bigint as ls
         from users order by id limit 2000`) : [],
      need('u') ? memo('f' + F.u, 60000, () => db`select follower_id, followee_id from follows limit 20000`) : [],
      // ⚡ postlar umumiy (hammaga bir xil) qismi xotirada; faqat menga tegishli qismi ("ko'rdimmi", rejalashtirilgan postlarim) alohida kichik so'rovda
      need('p') ? (admin ? postsQ(db, true) : memo('P' + F.p, 60000, () => postsQ(db, false))) : [],
      need('p') ? memo('l' + F.p, 60000, () => db`select l.post_id, l.user_id from post_likes l join (select id from posts order by created_at desc limit 200) p on p.id = l.post_id`) : [],
      need('p') ? memo('r' + F.p, 60000, () => db`select r.id, r.post_id, r.user_id, r.body, r.created_at, r.parent_id from replies r join (select id from posts order by created_at desc limit 200) p on p.id = r.post_id order by r.created_at`) : [],
      need('p') ? db`select post_id from reports where reporter_id = ${uid}` : [],
      needC ? db`select c.id, c.kind, c.name, c.description, c.category, c.access, c.color, c.admin_id, c.vanish, c.flappy_score, c.flappy_user, c.created_at, c.pin_id, c.tetris_score, c.tetris_user, c.g2048_score, c.g2048_user, c.mines_score, c.mines_user,
           case when c.photo is null then null else substr(md5(c.photo), 1, 10) end as ph, case when c.photo like 'https://%' then c.photo end as purl from chats c
         where exists(select 1 from chat_members m where m.chat_id = c.id and m.user_id = ${uid})
            or (c.kind = 'group' and c.access in ('open', 'ask'))
         order by c.id limit 500` : [],
      needC ? db`select m.chat_id, m.user_id, m.status, m.is_admin, m.last_read, m.muted, false as typing from chat_members m
         join chats c on c.id = m.chat_id
         where exists(select 1 from chat_members x where x.chat_id = c.id and x.user_id = ${uid}) or (c.kind = 'group' and c.access in ('open', 'ask'))` : [],
      need('n') ? db`select id, body, link, is_read, created_at from notifications where user_id = ${uid} and link not like '/c/%' order by created_at desc limit 60` : [],
      need('s') ? memo('s' + F.s, 60000, () => db`select m.user_id as receiver,
           count(distinct r.user_id)::int as total,
           count(distinct r.user_id) filter (where m.created_at > now() - interval '7 days')::int as week
         from reactions r join messages m on m.id = r.message_id join chats c on c.id = m.chat_id
         where r.emoji = '⭐' and c.kind = 'group' and r.user_id <> m.user_id
         group by m.user_id`) : [],
      need('d') ? db`select d.id, d.user_id, d.body, d.created_at,
           (select count(*)::int from daily_likes l where l.answer_id = d.id) as likes,
           exists(select 1 from daily_likes l where l.answer_id = d.id and l.user_id = ${uid}) as liked
         from daily_answers d where d.day = (now() at time zone 'Asia/Tashkent')::date
         order by likes desc, d.created_at desc limit 100` : [],
      need('d') ? memo('q' + F.d, 60000, () => db`select body from daily_q where day = (now() at time zone 'Asia/Tashkent')::date`) : [],
      need('p') ? memo('v' + F.p, 60000, () => db`select v.post_id, v.user_id, v.opt from post_votes v join (select id from posts where poll is not null order by created_at desc limit 200) p on p.id = v.post_id`) : [],
      // 🚫 bloklar va 📇 kontaktlar — faqat meniki (bitta kichik so'rov)
      db`select 'b' as k, blocked_id as id, null as n from user_blocks where blocker_id = ${uid}
         union all select 'B', blocker_id, null from user_blocks where blocked_id = ${uid}
         union all select 'c', user_id, name from contacts where owner_id = ${uid}
         union all select 'd', case when a = ${uid} then b else a end, status || ':' || (case when status = 'active' and day >= (now() at time zone 'Asia/Tashkent')::date - 3 then streak else 0 end) || ':' || coalesce(day::text, '') || ':' || inviter from duo_streaks where a = ${uid} or b = ${uid}
         union all select 'f', id, coalesce(frz_month, '') || ':' || coalesce(frz_used, 0) from users where id = ${uid}`.catch(() => [])
    ]);
    // 👤 menga tegishli qism: rejalashtirilgan postlarim va qaysilarini ko'rganim (kichik so'rovlar)
    let posts = posts0, seenSet = new Set();
    if (need('p')) {
      const ids = posts0.map(p => Number(p.id));
      const [fut, sv] = await Promise.all([
        db`select p.id, p.user_id, p.body, p.is_lahza, p.is_hidden, p.created_at, p.edited, p.poll, p.quote_id, p.co_id,
             case when p.img like 'https://%' then p.img when p.img is not null then '' end as img_url, case when p.img2 like 'https://%' then p.img2 end as img2_url, p.boost_until, p.video, 0 as views, 0 as reports
           from posts p where p.user_id = ${uid} and p.created_at > now() order by p.created_at desc limit 50`,
        ids.length ? db`select post_id from post_views where user_id = ${uid} and post_id = any(${ids}::bigint[])` : []]);
      posts = fut.length ? [...fut, ...posts0] : posts0; seenSet = new Set(sv.map(r => Number(r.post_id)));
    }
    await seenQ.catch(() => {});
    // 🏁 Vaqti tugagan turnirlar yakunlanadi: g'olib chatga e'lon qilinadi (faqat bir marta)
    const ended = (needC || Date.now() - TOUR_AT > 30e3) ? (TOUR_AT = Date.now(), await db`update tournaments set done = true where not done and ends_at <= now() returning id, chat_id, game`) : [];
    if (ended.length) await bump();
    for (const tn of ended) {
      const top = await db`select u.username, s.score from tourney_scores s join users u on u.id = s.user_id where s.tid = ${tn.id} order by s.score desc limit 3`;
      const g = { flappy: 'Flappy', tetris: 'Tetris', '2048': '2048', mines: 'Mina' }[tn.game];
      const body = top.length ? `🏆 ${g} turniri tugadi! G‘olib: @${top[0].username} (${top[0].score} ochko)` + (top[1] ? ` · 🥈 @${top[1].username} (${top[1].score})` : '') + (top[2] ? ` · 🥉 @${top[2].username} (${top[2].score})` : '') : `🏁 ${g} turniri tugadi: hech kim o‘ynamadi`;
      await db`insert into messages (chat_id, user_id, body, is_sys) values (${tn.chat_id}, null, ${body}, true)`;
    }
    const tours = !needC ? [] : await db`select t.id, t.chat_id, t.game, t.ends_at, coalesce(json_agg(json_build_object('u', s.user_id, 's', s.score) order by s.score desc) filter (where s.user_id is not null), '[]') as sc
      from tournaments t left join tourney_scores s on s.tid = t.id where not t.done and t.ends_at > now() group by t.id`;
    const tourBy = Object.fromEntries(tours.map(x => [Number(x.chat_id), { id: Number(x.id), game: x.game, ends: ms(x.ends_at), sc: (typeof x.sc === 'string' ? JSON.parse(x.sc) : x.sc).map(r => ({ u: Number(r.u), s: Number(r.s) })) }]));

    // Xabarlar: faqat a'zo bo'lgan chatlar (admin esa ochiq guruhlarni ham ko'radi)
    const mem = members.filter(m => Number(m.user_id) === uid && m.status === 'member').map(m => Number(m.chat_id));
    const peek = admin ? chats.filter(c => c.kind === 'group' && c.access === 'open').map(c => Number(c.id)) : [];
    const readable = [...new Set([...mem, ...peek])];
    let msgs = [], reacts = [], votes = [];
    // 💬 Har bir chat uchun alohida iz: telefonda bori o'zgarmagan chatlarning xabarlari qayta yuborilmaydi
    const mfMap = {}, sendM = new Set(), partM = new Set();
    if (need('m') && readable.length) {
      const cmIn = new Map(String(q.cm || '').split(',').map(x => x.split(':')).filter(x => x.length === 2).map(([a, b]) => [Number(a), b]));
      const cf = await db`select c.id as chat_id, concat_ws(':',
          (select count(*) || '.' || coalesce(max(id), 0) || '.' || count(*) filter (where edited) || '.' || coalesce(sum(length(coalesce(xo::text, '')) + length(coalesce(jl::text, ''))), 0) || '.' || count(*) filter (where read_at is not null) || '.' || count(*) filter (where created_at > now()) || '.' || coalesce(sum(length(coalesce(body, ''))), 0) from messages where chat_id = c.id),
          (select count(*) || '.' || coalesce(sum(hashtext(r.emoji || r.user_id)), 0) from reactions r join messages m on m.id = r.message_id where m.chat_id = c.id),
          (select count(*) || '.' || coalesce(sum(v.opt), 0) from poll_votes v join messages m on m.id = v.message_id where m.chat_id = c.id),
          (select coalesce(cleared_at::text, '') from chat_members where chat_id = c.id and user_id = ${uid}),
          (select vanish::text from chats where id = c.id)) as f
        from unnest(${readable}::bigint[]) as c(id)`;
      const diff = [];
      for (const r of cf) { const id = Number(r.chat_id), f = H(r.f + ':' + uid + SALT), [n, last] = String(r.f).split(':')[0].split('.').map(Number); mfMap[id] = f; if (cmIn.get(id) !== f) diff.push({ id, n: n || 0, last: last || 0, had: cmIn.get(id) }); }
      // ⚡ Bitta javobda ~350 tagacha xabar: eng faol chatlar to'liq, qolganlari oxirgi 30 tasi ('p') yoki keyingi sync'ga qoladi.
      // Yangi telefonda ham birinchi ochilish yengil bo'ladi (Workers CPU limiti); hammasi bir necha soniyada to'liq keladi.
      let budget = q.lite ? 120 : 350; // lite: oldingi javob og'irlikdan yiqilgan — kichikroq bo'lak
      for (const d of diff.sort((a, b) => b.last - a.last)) {
        const full = Math.min(d.n, 300);
        if (full <= budget) { sendM.add(d.id); budget -= full; continue; }
        if (d.had === 'p') { mfMap[d.id] = 'p'; partM.add(d.id); continue; } // telefonda 30 tasi bor — kutib turadi
        if (d.had === undefined && budget >= 30) { sendM.add(d.id); partM.add(d.id); mfMap[d.id] = 'p'; budget -= 30; continue; }
        mfMap[d.id] = d.had === undefined ? undefined : 'p'; partM.add(d.id);
      }
    }
    if (need('m') && sendM.size) {
      msgs = await db`select * from (select id, chat_id, user_id, body, is_game, is_sys, reply_to, edited, case when img like 'https://%' then img when img is not null then '' end as img_url, poll, fwd_user, xo, jl, audio, read_at, created_at,
          row_number() over (partition by chat_id order by created_at desc) rn from messages where chat_id = any(${[...sendM]}::bigint[]) and (created_at <= now() or user_id = ${uid})
          and created_at > coalesce((select cm.cleared_at from chat_members cm where cm.chat_id = messages.chat_id and cm.user_id = ${uid}), '-infinity'::timestamptz)
          and (created_at > now() - interval '24 hours' or not exists (select 1 from chats vc where vc.id = messages.chat_id and vc.vanish))) x where rn <= case when chat_id = any(${[...partM, 0]}::bigint[]) then 30 else 300 end order by created_at`;
      if (msgs.length) {
        const mids = msgs.map(m => Number(m.id));
        [reacts, votes] = await Promise.all([
          db`select message_id, user_id, emoji from reactions where message_id = any(${mids}::bigint[])`,
          db`select message_id, user_id, opt from poll_votes where message_id = any(${mids}::bigint[])`
        ]);
      }
    }

    // ⭐ "o'qildi" belgisini yashirgan Yulduz a'zolari
    const likeMap = {}, repMap = {};
    likes.forEach(l => (likeMap[l.post_id] = likeMap[l.post_id] || []).push(Number(l.user_id)));
    replies.forEach(r => (repMap[r.post_id] = repMap[r.post_id] || []).push({ id: 'r' + r.id, uid: Number(r.user_id), text: r.body, t: ms(r.created_at), parent: r.parent_id ? 'r' + r.parent_id : undefined }));
    const reported = new Set(myReports.map(r => Number(r.post_id)));
    const rxMap = {}, voteMap = {};
    reacts.forEach(r => { const m = (rxMap[r.message_id] = rxMap[r.message_id] || {}); (m[r.emoji] = m[r.emoji] || []).push(Number(r.user_id)); });
    votes.forEach(v => (voteMap[v.message_id] = voteMap[v.message_id] || []).push({ u: Number(v.user_id), o: v.opt }));
    const byChat = {};
    msgs.forEach(m => {
      const P = m.poll ? (typeof m.poll === 'string' ? JSON.parse(m.poll) : m.poll) : null;
      const out = { id: 'm' + m.id, uid: m.user_id == null ? null : Number(m.user_id), text: m.body, t: ms(m.created_at), reacts: rxMap[m.id] || {} };
      if (m.is_sys) out.sys = true;
      if (m.is_game) out.game = true;
      if (m.xo) { const X = typeof m.xo === 'string' ? JSON.parse(m.xo) : m.xo; out.xo = { x: Number(X.x), o: X.o == null ? null : Number(X.o), b: X.b, t: X.t, w: X.w }; }
      if (new Date(m.created_at) > new Date()) out.sched = true;
      if (m.reply_to) out.replyTo = 'm' + m.reply_to;
      if (m.edited) out.edited = true;
      if (m.jl) { const J = typeof m.jl === 'string' ? JSON.parse(m.jl) : m.jl, done = !!J.b; // 📸 juftlik to'lmaguncha rasmni faqat olgan odam ko'radi
        out.jl = { a: Number(J.a), b: done ? Number(J.b) : undefined, ia: done || Number(J.a) === uid ? PUB(J.ia) : undefined, ib: done ? PUB(J.ib) : undefined, pr: J.pr ? Number(J.pr) : undefined, pid: J.pid > 0 ? 'p' + J.pid : undefined }; }
      if (m.img_url != null) out.img = PUB(m.img_url) || `/api/img?m=${m.id}`;
      if (m.fwd_user) out.fwd = Number(m.fwd_user);
      if (m.audio) { const A = typeof m.audio === 'string' ? JSON.parse(m.audio) : m.audio; out.audio = { u: PUB(A.u), d: A.d, w: A.w }; }
      if (m.read_at && Number(m.user_id) === uid) out.ra = ms(m.read_at); // 👁 faqat yuboruvchi ko'radi: suhbatdosh qachon o'qigani
      if (P) out.poll = { q: P.q, opts: P.opts.map((t, i) => ({ t, v: (voteMap[m.id] || []).filter(v => v.o === i).map(v => v.u) })) };
      (byChat[m.chat_id] = byChat[m.chat_id] || []).push(out);
    });
    const memByChat = {};
    members.forEach(m => (memByChat[m.chat_id] = memByChat[m.chat_id] || []).push(m));

    let lv;
    if (lvState && need('l')) {
      const lvRows = await db`select id, user_id, img, caption, late_min, created_at from lv_posts where day = ${lvD}::date order by late_min, created_at`;
      const mine = lvRows.some(r => Number(r.user_id) === uid);
      const lk = {}; if ((mine || admin) && lvRows.length) (await db`select post_id, user_id from lv_likes where post_id = any(${lvRows.map(r => Number(r.id))}::bigint[])`).forEach(x => (lk[x.post_id] = lk[x.post_id] || []).push(Number(x.user_id)));
      lv = { at: lvT, win: LV_WIN, mine, n: lvRows.length,
        posts: mine || admin ? lvRows.map(r => ({ id: 'v' + r.id, uid: Number(r.user_id), img: PUB(r.img), cap: r.caption || undefined, late: r.late_min || undefined, t: ms(r.created_at), likes: lk[r.id] || [] })) : undefined };
    }
    const payload = {
      lv: need('l') ? (lv || null) : undefined,
      me: Number(me.id), admin, maint: fpRow.maint || undefined, fs: partM.size ? KEYS.map(k => k === 'm' ? 'p' : F[k]).join('.') : fs, g: gkey(admin, uvMe), on: (await onQ.catch(() => null)) || undefined,
      users: !need('u') ? undefined : users.filter(u => !u.is_blocked || admin || Number(u.id) === uid).map(u => ({
        id: Number(u.id), u: u.username, name: u.name, bio: u.bio, links: u.links ? JSON.parse(u.links) : undefined, ax: u.anon_off || undefined, color: u.color, system: u.is_system || undefined,
        blocked: u.is_blocked || undefined, joined: ms(u.created_at), photo: PUB(u.purl) || photoUrl(u.id, u.ph), // R2/Google rasmi — to'g'ridan-to'g'ri (server orqali emas: tezroq, CPU sarflanmaydi)
        owner: u.is_owner || undefined,
        badge: u.badge || undefined, inv: u.invites > 0 ? u.invites : undefined, gnew: u.gift_new && Number(u.id) === Number(me.id) ? Number(u.gift_new) : undefined, star: u.is_star || undefined, starColor: u.is_star ? (u.star_color || 'tilla') : undefined, cover: u.is_star && u.cover ? u.cover : undefined, pin: u.is_star && u.pinned_post ? 'p' + u.pinned_post : undefined,
        // ⭐ Ko'rinmas rejim: onlayn holat va oxirgi ko'rilgan vaqt boshqalarga ko'rinmaydi
        on: u.online && Number(u.id) !== uid && !(u.is_star && u.hide_online) || undefined, ls: u.ls && !(u.is_star && u.hide_online && Number(u.id) !== uid) ? Number(u.ls) : undefined,
        bd: u.bday || undefined, sk: u.sk > 0 ? u.sk : undefined,
        dmFrom: u.dm_from === 'fol' ? 'fol' : undefined, warns: admin ? u.warns : undefined
      })),
      follows: !need('u') ? undefined : follows.map(f => [Number(f.follower_id), Number(f.followee_id)]),
      posts: !need('p') ? undefined : posts.map(p => { const P = p.poll ? (typeof p.poll === 'string' ? JSON.parse(p.poll) : p.poll) : null; return {
        id: 'p' + p.id, uid: Number(p.user_id), co: p.co_id ? Number(p.co_id) : undefined, text: p.body, t: ms(p.created_at), edited: p.edited || undefined, lahza: p.is_lahza || undefined, hidden: p.is_hidden || undefined,
        img: p.img_url == null ? undefined : PUB(p.img_url) || `/api/img?p=${p.id}`, img2: p.img2_url ? PUB(p.img2_url) : undefined, video: p.video ? (V => ({ u: PUB(V.u), p: PUB(V.p) || undefined, d: V.d, w: V.w, h: V.h, m: V.m || undefined }))(typeof p.video === 'string' ? JSON.parse(p.video) : p.video) : undefined, boost: p.boost_until && new Date(p.boost_until) > new Date() ? ms(p.boost_until) : undefined,
        likes: likeMap[p.id] || [], views: p.views, seen: seenSet.has(Number(p.id)), replies: repMap[p.id] || [],
        reports: admin ? p.reports : undefined, reported: reported.has(Number(p.id)) || undefined,
        poll: P ? { q: P.q, opts: P.opts.map((t, i) => ({ t, v: pvotes.filter(v => v.post_id == p.id && v.opt === i).map(v => Number(v.user_id)) })) } : undefined,
        quote: p.quote_id ? 'p' + p.quote_id : undefined, sched: ms(p.created_at) > Date.now() || undefined
      }; }),
      chats: !needC ? undefined : chats.map(c => {
        const ms2 = memByChat[c.id] || [], mine = ms2.find(m => Number(m.user_id) === uid);
        const isMember = !!mine && mine.status === 'member', gA = isMember && (Number(c.admin_id) === uid || !!mine.is_admin), canRead = readable.includes(Number(c.id));
        const read = {};
        if (isMember) ms2.filter(m => m.status === 'member').forEach(m => { read[m.user_id] = ms(m.last_read); });
        return {
          id: 'c' + c.id, type: c.kind, name: c.name, desc: c.description, photo: PUB(c.purl) || (c.ph ? `/api/img?gp=${c.id}&v=${c.ph}` : undefined), cat: c.category, access: c.access, color: c.color,
          admin: c.admin_id == null ? null : Number(c.admin_id), vanish: c.vanish || undefined,
          members: ms2.filter(m => m.status === 'member').map(m => Number(m.user_id)),
          admins: c.kind === 'group' ? ms2.filter(m => m.is_admin && m.status === 'member').map(m => Number(m.user_id)) : undefined,
          banned: gA ? ms2.filter(m => m.status === 'banned').map(m => Number(m.user_id)) : undefined,
          isBanned: mine && mine.status === 'banned' || undefined,
          pending: gA || (mine && mine.status === 'pending') ? ms2.filter(m => m.status === 'pending').map(m => Number(m.user_id)) : [],
          record: c.flappy_score ? { score: c.flappy_score, uid: Number(c.flappy_user) } : null,
          trecord: c.tetris_score ? { score: c.tetris_score, uid: Number(c.tetris_user) } : null,
          tour: isMember ? tourBy[Number(c.id)] || null : null,
          mrecord: c.mines_score ? { score: c.mines_score, uid: Number(c.mines_user) } : null,
          grecord: c.g2048_score ? { score: c.g2048_score, uid: Number(c.g2048_user) } : null,
          typing: isMember ? ms2.filter(m => m.typing && Number(m.user_id) !== uid).map(m => Number(m.user_id)) : [],
          muted: mine && mine.muted || undefined,
          pin: c.pin_id ? 'm' + c.pin_id : null, read, msgs: !canRead ? [] : need('m') && sendM.has(Number(c.id)) ? (byChat[c.id] || []) : undefined, mf: canRead ? mfMap[Number(c.id)] : undefined, full: canRead
        };
      }),
      dq: !need('d') ? undefined : dq[0] ? dq[0].body : null,
      daily: !need('d') ? undefined : (() => { const mine = daily.some(d => Number(d.user_id) === uid); /* 🔒 o'zi javob bermaguncha boshqalarning javob matni yuborilmaydi */ return daily.map(d => ({ id: 'q' + d.id, uid: Number(d.user_id), text: mine || Number(d.user_id) === uid ? d.body : '', n: mine ? undefined : String(d.body || '').length, t: ms(d.created_at), likes: d.likes, liked: d.liked || undefined })); })(),
      notifs: !need('n') ? undefined : notifs.map(n => ({ id: 'n' + n.id, text: n.body, link: n.link, read: n.is_read, t: ms(n.created_at) })),
      stars: !need('s') ? undefined : Object.fromEntries(stars.map(s => [Number(s.receiver), { all: s.total, week: s.week }])),
      my: { blocks: myRel.filter(r => r.k === 'b').map(r => Number(r.id)), blockedBy: myRel.filter(r => r.k === 'B').map(r => Number(r.id)), contacts: Object.fromEntries(myRel.filter(r => r.k === 'c').map(r => [Number(r.id), r.n])),
        duos: myRel.filter(r => r.k === 'd').map(r => { const [st, sk, day, inv] = String(r.n).split(':'); return { u: Number(r.id), st, sk: Number(sk) || 0, today: day === new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10), mine: Number(inv) === uid }; }),
        frz: (() => { const f = myRel.find(r => r.k === 'f'); if (!f) return 2; const [m, used] = String(f.n).split(':'); return m === new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 7) ? Math.max(0, 2 - (Number(used) || 0)) : 2; })() },
      fp
    };
    // O'zgarmagan bo'lsa 304: telefon hech narsa yuklamaydi (trafik va tezlik)
    const body = JSON.stringify(payload), tag = '"' + createHash('sha1').update(body).digest('base64url') + '"';
    res.setHeader('ETag', tag); res.setHeader('Cache-Control', 'private, no-cache');
    if (req.headers['if-none-match'] === tag) return res.status(304).end();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.status(200).end(body);
  } catch (e) { send(res, 500, { error: 'server' }); }
}
