import { createHash } from 'node:crypto';
import { ADMIN_EMAILS, TERMS_VER, OWNER_EMAIL, isStar, clearSession, sql, currentUser, isOwnerEmail, isAdminEmail, hasAdminPass, rateLimit, tooMany, send, sameOrigin, vpnBlocked, vpnRes, lvDay, lvAt, LV_WIN, GIFTS, GIFT_SENDS, giftPrice, logDeleted } from './_lib.js';
import { r2PutDataUrl, r2DeleteUrl, r2Ready, r2PresignPut, r2PublicUrl, r2Head, r2DeleteKey, r2EnsureCors } from './_r2.js';
import { randomBytes } from 'node:crypto';
import { cget, cset } from './_cache.js';
import { pushTo, pushHostOk } from './_push.js';
import { clean } from './_clean.js';
import { REEL_ACTS, reelAct } from './_reels.js';
// POST /api/act — ilovadagi har bir amal: post, javob, layk, kuzatish, guruh, xabar, reaksiya, so'rovnoma...
// Har bir amalda: kim qilayotgani (sessiya), ruxsati (a'zo/admin/egasi) va chegaralar serverda tekshiriladi.
const REACTS = ['❤️', '👎', '⭐', '🫶', '😂', '😮', '😢', '🤲'].concat(['👍', '🔥', '🥰', '👏', '😁', '🤔', '🤯', '😱', '🤩', '🥳', '😍', '😎', '🙏', '💯', '⚡', '🎉', '💔', '😡', '🤝', '✅', '👀', '🙈', '😴', '🤗', '😇', '😅', '🫡', '💪', '🌙', '🕌', '📿', '🌹']); // app.js REACTS + REACTS_MORE bilan bir xil
// 🎬🎤 v1.83: post/Lahza videosi va ovozli xabar — fayl telefondan to'g'ridan-to'g'ri R2'ga yuklanadi (Worker CPU sarflanmaydi)
const MEDIA = { v: { types: { 'video/mp4': 'mp4', 'video/webm': 'webm' }, max: 40 * 1048576, dur: 61 }, a: { types: { 'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg', 'audio/mpeg': 'mp3' }, max: 3 * 1048576, dur: 181 } };
const mediaKeyOk = (k, kind, uid) => new RegExp(`^${kind}/${uid}/\\d{4}-\\d{2}/[0-9a-f]{32}\\.(mp4|webm|m4a|ogg|mp3)$`).test(String(k || ''));
const keyOfUrl = url => { const m = /^https:\/\/[^/]+\/(.+)$/.exec(url || ''); return m ? m[1] : null; };
const CATS = ['Ta‘lim', 'Sport', 'Kitoblar', 'Biznes', 'IT', 'Oila', 'Boshqa'];
const COLORS = ['#FFD9C7', '#C9E4FF', '#FFE3A3', '#BDEBD6', '#D9D0FF', '#FFC9DA', '#E8E2D8', '#CDEBF2'];
const IMG_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const str = (v, max) => String(v ?? '').replace(/\r/g, '').trim().slice(0, max);
const idOf = (v, prefix) => { const n = Number(String(v ?? '').replace(prefix, '')); return Number.isSafeInteger(n) && n > 0 ? n : null; };
const bad = (res, message, status = 400) => send(res, status, { error: 'bad', message });
const mentions = t => [...new Set((t.match(/@([a-z0-9._]{3,20})/gi) || []).map(s => s.slice(1).toLowerCase()))].slice(0, 5);

async function notify(db, to, body, link, from) {
  if (!to || to === from) return;
  const ins = await db`insert into notifications (user_id, body, link) select ${to}, ${body}, ${link} from users where id = ${to} and not notif_off and not is_system returning id`;
  if (ins.length) await pushTo(db, [to], { title: 'Lahzam', body, url: link || '/', tag: 'n' + ins[0].id, always: true });
}
async function notifyMentions(db, text, from, fromName, where, link, only) {
  for (const n of mentions(text)) {
    if (n === 'flappy' || n === 'tetris') continue;
    const [t] = await db`select id from users where username = ${n}`;
    if (t && (!only || only.includes(Number(t.id)))) await notify(db, Number(t.id), `@${fromName} sizni ${where} belgiladi`, link, from);
  }
}
async function chatOf(db, id, uid) {
  const [c] = await db`select c.*, m.status as my_status, coalesce(m.is_admin and m.status = 'member', false) as my_admin from chats c left join chat_members m on m.chat_id = c.id and m.user_id = ${uid} where c.id = ${id}`;
  return c || null;
}
const isMember = c => c && c.my_status === 'member';
// 👑 Guruhni boshqarish huquqi: egasi (yaratgan odam) yoki u tayinlagan admin
// 👁 Shaxsiy chat: suhbatdosh xabarni qachon o'qigani ("O'qildi 18:59") — har xabarga bir marta yoziladi
const dmReadMark = (db, cid, uid) => db`update messages set read_at = now() where chat_id = ${cid} and user_id <> ${uid} and read_at is null and created_at <= now()`.catch(() => {});
const jlOf = v => v ? (typeof v === 'string' ? JSON.parse(v) : v) : null;
const gAdm = (c, uid) => !!c && c.kind === 'group' && (Number(c.admin_id) === uid || !!c.my_admin);
// 🐘 Chat ichidagi o'zgarish (xabar, reaksiya, o'qildi...) faqat shu chat a'zolari va adminlarning versiyasini yangilaydi.
// Katta guruhda (40+ a'zo) — umumiy versiya (keshga juda ko'p yozilmasin).
let ADM_IDS = null;
// 🚫 Ikki odam o'rtasida blok bormi (qaysi tomondan bo'lsa ham)
async function blockedPair(db, a, b) {
  const [r] = await db`select 1 from user_blocks where (blocker_id = ${a} and blocked_id = ${b}) or (blocker_id = ${b} and blocked_id = ${a}) limit 1`;
  return !!r;
}
// 🐘 Texnik rejim bayrog'i: 60 soniya keshda (har harakatda bazadan o'qilmaydi)
// ✍️ Lahza izohi: oddiy 140 belgi; @none uchun cheksiz (amalda 10 000)
const LV_CAP_MAX = u => (u && u.username === 'none') ? 10000 : 140;
async function maintFlag(db) {
  const c = await cget('maint'); if (c && typeof c === 'object') return c.v ? { value: c.v } : null;
  const [mt] = await db`select value from app_flags where key = 'maint' and value is not null`;
  await cset('maint', { v: mt ? mt.value : null }, 60); return mt || null;
}
async function chatBump(db, res, cid) {
  if (!cid) return;
  const rows = await db`select user_id from chat_members where chat_id = ${cid} and status = 'member'`;
  if (rows.length > 40) return;
  if (!ADM_IDS) ADM_IDS = (await db`select id from users where lower(email) = any(${ADMIN_EMAILS}::text[])`).map(r => Number(r.id));
  res._ubump = [...rows.map(r => Number(r.user_id)), ...ADM_IDS];
}

export default async function handler(req, res) {
  if (res && !res.req) res.req = req; // send() yozishni aniqlashi uchun (kesh versiyasi)
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  if (!sameOrigin(req)) return send(res, 403, { error: 'origin' });
  let euid = null; const eb = req.body || {};
  try {
    const me = await currentUser(req);
    if (!me) return send(res, 401, { error: 'auth', message: 'Avval kiring' });
    const db = sql(), uid = Number(me.id), b = req.body || {}, t = String(b.t || '');
    const admin = isAdminEmail(me.email) && hasAdminPass(req, me); euid = uid;
    if (!(await rateLimit('act:' + uid, 240, 60))) return tooMany(res);
    if (!isOwnerEmail(me.email) && vpnBlocked(req)) return vpnRes(res);
    if (!isAdminEmail(me.email)) { const mt = await maintFlag(db); if (mt) return send(res, 503, { error: 'maint', maint: mt.value, message: '🛠 Sayt ustida ishlanmoqda. Birozdan keyin urinib ko‘ring' }); }

    if (t === 'stats') {
      // ⭐ Kengaytirilgan statistika: oxirgi 14 kun
      if (!isStar(me)) return send(res, 403, { error: 'star', message: 'Statistika faqat ✦ Lahzam+ a’zolari uchun' });
      const [tot, views, fols, top] = await Promise.all([
        db`select (select count(*)::int from posts where user_id = ${uid}) as posts,
             (select count(*)::int from post_views v join posts p on p.id = v.post_id where p.user_id = ${uid}) as views,
             (select count(*)::int from post_likes l join posts p on p.id = l.post_id where p.user_id = ${uid}) as likes,
             (select count(*)::int from replies r join posts p on p.id = r.post_id where p.user_id = ${uid} and r.user_id <> ${uid}) as replies,
             (select count(*)::int from follows where followee_id = ${uid}) as followers`,
        db`select to_char(date_trunc('day', v.created_at at time zone 'Asia/Tashkent'), 'YYYY-MM-DD') as d, count(*)::int as n from post_views v join posts p on p.id = v.post_id
           where p.user_id = ${uid} and v.created_at > now() - interval '14 days' group by 1 order by 1`,
        db`select to_char(date_trunc('day', created_at at time zone 'Asia/Tashkent'), 'YYYY-MM-DD') as d, count(*)::int as n from follows
           where followee_id = ${uid} and created_at > now() - interval '14 days' group by 1 order by 1`,
        db`select p.id, p.body, (select count(*)::int from post_views v where v.post_id = p.id) as views, (select count(*)::int from post_likes l where l.post_id = p.id) as likes
           from posts p where p.user_id = ${uid} order by views desc, p.created_at desc limit 5`]);
      return send(res, 200, { ok: true, total: tot[0], views, fols, top: top.map(x => ({ id: 'p' + x.id, text: x.body, views: x.views, likes: x.likes })) });
    }
    if (t === 'deleteme') {
      // Foydalanuvchi o'z akkauntini butunlay o'chiradi: postlar, xabarlar, reaksiyalar ham o'chadi (cascade)
      if (isOwnerEmail(me.email)) return bad(res, 'Owner akkauntini o‘chirib bo‘lmaydi');
      if (String(b.confirm || '').trim().toLowerCase() !== me.username) return bad(res, 'Tasdiqlash uchun username’ingizni to‘g‘ri yozing');
      await db`update gifts set owner_id = giver_id, giver_id = null, updated_at = now() where owner_id = ${uid} and giver_id is not null and giver_id <> ${uid}`; // 🎁 sovg'a o'chirilgan akkauntdan sovg'a qilgan odamga qaytadi (aks holda do'konga qaytadi)
      await logDeleted(db, me, false);
      await db`delete from users where id = ${uid} and not is_system`;
      clearSession(res);
      return send(res, 200, { ok: true });
    }
    if (t === 'agree') {
      if (b.agree !== true) return bad(res, 'Rozilik belgilanmagan');
      await db`update users set terms_ver = ${TERMS_VER}, terms_at = now() where id = ${uid}`;
      return send(res, 200, { ok: true });
    }
    // 📜 13 yosh va shartlarga rozilik bermaganlar hech narsa yoza olmaydi (faqat o'qish va akkauntni o'chirish mumkin)
    if (Number(me.terms_ver || 0) < TERMS_VER && !['agree', 'deleteme', 'read', 'views', 'rfeed', 'rget', 'rview'].includes(t)) return send(res, 403, { error: 'terms', message: 'Avval 13 yoshdan kattaligingizni va shartlarga rozilikni tasdiqlang' });
    if (REEL_ACTS.includes(t)) { const out = await reelAct(t, { db, me, uid, b, res, admin, notify }); if (out !== null) return out; }
    // 🐘 faqat o'qiydigan yoki faqat o'zingizga tegishli amallar umumiy versiyani yangilamaydi (boshqalarning telefoni behuda to'liq sync qilmasin)
    if (['xoget', 'msearch', 'lboard', 'gifts', 'mctx', 'typing', 'pushsub', 'pushoff', 'views', 'xobot', 'xobotsync', 'gscore', 'giftpos', 'giftorder', 'lvarch', 'stats', 'anqa', 'anrep', 'anmute'].includes(t)) res._noBump = true;
    if (t === 'notifread') res._ubump = [uid]; // faqat o'zimning bildirishnomalarim
    switch (t) {
      /* ---------- 🎭 Anonim xabar va savollar ----------
         Oluvchiga yuboruvchi HECH QACHON aytilmaydi (javoblarda from yo'q). Baza yuboruvchini faqat moderatsiya uchun saqlaydi. */
      case 'ansend': {
        const to = idOf(b.to), body = clean(str(b.text, 300)).replace(/\n{3,}/g, '\n\n'); if (!to || to === uid) return bad(res, 'O‘zingizga yozib bo‘lmaydi');
        if (body.length < 2) return bad(res, 'Xabar juda qisqa');
        if (/https?:|www\.|t\.me\/|(^|[^\w@])[a-z0-9-]+\.(uz|com|ru|net|org|io|me|app|link|xyz|site|online|info|shop)\b/i.test(body) || /(\d[\s().-]*){9,}/.test(body)) return bad(res, 'Anonim xabarda havola va telefon raqam mumkin emas');
        const [tu] = await db`select id, is_system, is_blocked, anon_off from users where id = ${to}`; if (!tu || tu.is_system || tu.is_blocked) return bad(res, 'Foydalanuvchi topilmadi');
        if (tu.anon_off) return bad(res, 'Bu odam anonim xabarlarni o‘chirib qo‘ygan', 403);
        const [no] = await db`select (select count(distinct to_id)::int from anon_msgs where from_id = ${uid} and reported and created_at > now() - interval '30 days') as rep, exists(select 1 from anon_mutes where owner_id = ${to} and muted_id = ${uid}) as mut`;
        if (no.rep >= 3) return bad(res, 'Shikoyatlar sababli anonim yozish sizga vaqtincha yopilgan', 403);
        if (await blockedPair(db, uid, to)) return bad(res, 'Bu foydalanuvchiga yozib bo‘lmaydi', 403);
        if (!(await rateLimit('an:m:' + uid, 4, 60))) return send(res, 429, { error: 'rate', message: 'Biroz sekinroq: bir daqiqadan keyin yozing' });
        if (!(await rateLimit('an:p:' + uid + ':' + to, 5, 86400))) return send(res, 429, { error: 'rate', message: 'Bugun bu odamga yetarlicha yozdingiz' });
        if (!(await rateLimit('an:d:' + uid, 25, 86400))) return send(res, 429, { error: 'rate', message: 'Bugungi anonim xabarlar tugadi' });
        await db`insert into anon_msgs (to_id, from_id, body, gone) values (${to}, ${uid}, ${body}, ${no.mut})`;
        res._ubump = [uid, to];
        if (!no.mut) await notify(db, to, '🎭 Sizga anonim xabar keldi. O‘qish uchun bosing', '/anonim', uid);
        return send(res, 200, { ok: true });
      }
      case 'anlist': {
        const inn = await db`select id, body, answer, created_at, answered_at, is_read from anon_msgs where to_id = ${uid} and not gone order by id desc limit 100`;
        const out = await db`select m.id, m.body, m.answer, m.created_at, m.answered_at, m.to_id from anon_msgs m where m.from_id = ${uid} and not m.sender_gone order by m.id desc limit 50`;
        await db`update notifications set is_read = true where user_id = ${uid} and link = '/anonim' and not is_read`; res._ubump = [uid];
        if (inn.some(x => !x.is_read)) await db`update anon_msgs set is_read = true where to_id = ${uid} and not is_read`;
        const f = x => ({ id: Number(x.id), q: x.body, a: x.answer || undefined, t: new Date(x.created_at).getTime(), at: x.answered_at ? new Date(x.answered_at).getTime() : undefined });
        return send(res, 200, { ok: true, inn: inn.map(x => ({ ...f(x), nw: x.is_read ? undefined : 1 })), out: out.map(x => ({ ...f(x), to: Number(x.to_id) })) });
      }
      case 'anans': { // javob berilsa, savol ham javob ham profilda ko'rinadi (so'ragan odamning ismisiz)
        const id = idOf(b.id), a = clean(str(b.text, 500)); if (!id || a.length < 1) return bad(res, 'Javob yozing');
        const [m] = await db`update anon_msgs set answer = ${a}, answered_at = coalesce(answered_at, now()) where id = ${id} and to_id = ${uid} and not gone and not reported returning from_id, (answered_at >= now()) as fst`;
        if (!m) return bad(res, 'Xabar topilmadi');
        res._ubump = [uid, Number(m.from_id)];
        if (m.fst) await notify(db, Number(m.from_id), `🎭 @${me.username} anonim savolingizga javob berdi`, '/anonim', uid);
        return send(res, 200, { ok: true });
      }
      case 'anqa': {
        const who = idOf(b.user); if (!who) return bad(res, 'user');
        const L = await db`select m.id, m.body, m.answer, m.answered_at from anon_msgs m join users u on u.id = m.to_id where m.to_id = ${who} and (m.to_id = ${uid} or (m.from_id = ${uid} and not m.sender_gone)) and m.answer is not null and not m.gone and not u.is_blocked order by m.answered_at desc limit 50`; // 🎭 faqat javob bergan (oluvchi) va savolni yozgan odam ko'radi
        return send(res, 200, { ok: true, rows: L.map(x => ({ id: Number(x.id), q: x.body, a: x.answer, t: new Date(x.answered_at).getTime() })) });
      }
      case 'andel': {
        const id = idOf(b.id); if (!id) return bad(res, 'id');
        if (b.out) await db`update anon_msgs set sender_gone = true where id = ${id} and from_id = ${uid}`; // faqat o'z ro'yxatidan
        else await db`update anon_msgs set gone = true, answer = null where id = ${id} and to_id = ${uid}`;
        res._ubump = [uid]; return send(res, 200, { ok: true });
      }
      case 'anmute': { // kimligi aytilmasdan: shu odamdan boshqa anonim xabar kelmaydi (yuboruvchi buni bilmaydi)
        const id = idOf(b.id); if (!id) return bad(res, 'id');
        await db`insert into anon_mutes (owner_id, muted_id) select to_id, from_id from anon_msgs where id = ${id} and to_id = ${uid} on conflict do nothing`;
        await db`update anon_msgs set gone = true, answer = null where id = ${id} and to_id = ${uid}`;
        return send(res, 200, { ok: true });
      }
      case 'anrep': {
        const id = idOf(b.id); if (!id) return bad(res, 'id');
        const [m] = await db`update anon_msgs set reported = true, gone = true, answer = null where id = ${id} and to_id = ${uid} and not reported returning from_id, body`;
        if (m) { await db`insert into anon_mutes (owner_id, muted_id) values (${uid}, ${Number(m.from_id)}) on conflict do nothing`;
          const [own] = await db`select id from users where lower(email) = ${OWNER_EMAIL} limit 1`, [fu] = await db`select username from users where id = ${Number(m.from_id)}`;
          // faqat Owner ko'radi; Owner o'zi shikoyat qilsa, kim yozgani unga ham aytilmaydi
          if (own && fu) await notify(db, Number(own.id), `🚩 Anonim xabarga shikoyat: @${me.username} oldi, @${fu.username} yozgan: “${String(m.body).slice(0, 120)}”`, '/@' + fu.username, uid); }
        return send(res, 200, { ok: true });
      }
      /* ---------- Ochiq maydon ---------- */
      case 'post': {
        const body = clean(str(b.body, isStar(me) ? 1500 : 500)); let img = null;
        if (b.img != null) { if (typeof b.img !== 'string' || b.img.length > 400000 || !IMG_RE.test(b.img)) return bad(res, 'Rasm juda katta yoki noto‘g‘ri'); img = (await r2PutDataUrl(b.img, 'p').catch(() => null)) || b.img; }
        let img2 = null; // ✦ Lahzam+: postga 2-rasm (faqat R2'ga yuklansa)
        if (b.img2 != null && img) { if (!isStar(me)) return send(res, 403, { error: 'star', message: '2 ta rasm ✦ Lahzam+ a’zolari uchun' }); if (typeof b.img2 !== 'string' || b.img2.length > 400000 || !IMG_RE.test(b.img2)) return bad(res, '2-rasm juda katta yoki noto‘g‘ri'); img2 = await r2PutDataUrl(b.img2, 'p').catch(() => null); }
        // 📐 rasm o'lchami havola oxirida (#1080x1350): telefon rasm yuklanmasdan oldin joyini ajratadi, lenta sakramaydi
        if (img && /^https:/.test(img) && Array.isArray(b.dim) && b.dim.length === 2 && b.dim.every(n => Number.isInteger(n) && n > 0 && n <= 8000)) img += '#' + b.dim.join('x');
        // 📊 so'rovnoma, 🔁 iqtibos (repost), ⏰ rejalashtirish (Yulduz)
        let poll = null, quote = null, at = null;
        if (b.poll) { const q = clean(str(b.poll.q, 140)).trim(), opts = (Array.isArray(b.poll.opts) ? b.poll.opts : []).map(o => clean(str(o, 60)).trim()).filter(Boolean).slice(0, 4);
          if (!q || opts.length < 2) return bad(res, 'So‘rovnomaga savol va kamida 2 variant kerak'); poll = { q, opts }; }
        if (b.quote) { quote = idOf(b.quote, 'p'); const [qp] = quote ? await db`select id from posts where id = ${quote} and not is_hidden and not is_lahza` : []; if (!qp) return bad(res, 'Iqtibos qilinadigan post topilmadi'); }
        if (b.at) { if (!isStar(me)) return send(res, 403, { error: 'star', message: 'Postni rejalashtirish faqat ✦ Lahzam+ a’zolari uchun' });
          const t = Number(b.at); if (!(t > Date.now() + 60e3 && t < Date.now() + 30 * 864e5)) return bad(res, 'Vaqt 1 daqiqadan 30 kungacha bo‘lishi kerak'); at = new Date(t).toISOString(); }
        let video = null;
        if (b.video && !img && !poll) { // 🎬 postga yoki Lahzaga video
          const V = b.video, key = String(V.key || ''); if (!mediaKeyOk(key, 'v', uid)) return bad(res, 'Video topilmadi');
          const h = await r2Head(key); if (!h || h.size > MEDIA.v.max) { if (h) await r2DeleteKey(key).catch(() => {}); return bad(res, 'Video yuklanmadi, qayta urinib ko‘ring'); }
          const poster = typeof V.poster === 'string' && V.poster.length < 300000 && IMG_RE.test(V.poster) ? await r2PutDataUrl(V.poster, 'vp').catch(() => null) : null;
          video = { u: r2PublicUrl(key), p: poster || undefined, d: Math.min(MEDIA.v.dur, Math.max(0, Number(V.d) || 0)), w: Math.min(4000, Math.max(0, Math.round(Number(V.w) || 0))) || undefined, h: Math.min(4000, Math.max(0, Math.round(Number(V.h) || 0))) || undefined, m: V.m ? 1 : undefined };
        }
        if (!body && !img && !poll && !quote && !video) return bad(res, 'Avval biror narsa yozing');
        // 📣 @everyone Ochiq maydonda: hamma foydalanuvchiga push — faqat ⭐ Yulduz a'zolari (va ega), har kimga soatiga bir marta
        const pubEvr = /(^|[^\w])@everyone(?![\w])/i.test(body) && !at;
        if (pubEvr) {
          if (!isStar(me) && !isOwnerEmail(me.email)) return send(res, 403, { error: 'star', message: '📣 @everyone faqat ✦ Lahzam+ a’zolari uchun' });
          if (!(await rateLimit('evr:pub:' + uid, 1, 3600))) return send(res, 429, { error: 'rate', message: '@everyone ni soatiga bir marta ishlatish mumkin' });
        }
        // ⏳ Lahza cheklovi: 24 soatda oddiy userga 1 ta, ⭐ Yulduz a'zosiga 8 ta
        if (b.lahza) { const lim = isStar(me) ? 8 : 1, [{ n }] = await db`select count(*)::int as n from posts where user_id = ${uid} and is_lahza and created_at > now() - interval '1 day'`;
          if (n >= lim) return send(res, 429, { error: 'lahza', message: isStar(me) ? 'Kuniga ko‘pi bilan 8 ta Lahza joylash mumkin' : 'Kuniga 1 ta Lahza joylash mumkin. ✦ Lahzam+ bilan — kuniga 8 tagacha!' }); }
        if (!(await rateLimit('post:' + uid, 10, 3600))) return send(res, 429, { error: 'rate', message: 'Soatiga ko‘pi bilan 10 ta post' });
        // Yangi akkaunt birinchi haftada ko'pi bilan 7 ta post saqlay oladi (eskisini o'chirsa, joy bo'shaydi)
        if (!isOwnerEmail(me.email) && Date.now() - new Date(me.created_at).getTime() < 7 * 864e5) {
          const [{ n }] = await db`select count(*)::int as n from posts where user_id = ${uid}`;
          if (n >= 7) return send(res, 429, { error: 'newlimit', message: 'Yangi akkauntlar birinchi haftada ko‘pi bilan 7 ta post joylay oladi. Yozish uchun eski postlaringizni o‘chiring' });
        }
        const hash = createHash('sha256').update(body.toLowerCase().replace(/\s+/g, ' ') + (img ? '|' + img.slice(-40) : '')).digest('hex');
        const [dup] = body ? await db`select 1 from posts where user_id = ${uid} and body_hash = ${hash} and created_at > now() - interval '1 day'` : [];
        if (dup) return bad(res, 'Bu matnni 24 soat ichida allaqachon joylagansiz');
        const [p] = at
          ? await db`insert into posts (user_id, body, body_hash, is_lahza, img, img2, poll, quote_id, created_at, video) values (${uid}, ${body}, ${hash}, ${!!b.lahza}, ${img}, ${img2}, ${poll ? JSON.stringify(poll) : null}::jsonb, ${quote}, ${at}, (${video ? JSON.stringify(video) : null}::text)::jsonb) returning id`
          : await db`insert into posts (user_id, body, body_hash, is_lahza, img, img2, poll, quote_id, video) values (${uid}, ${body}, ${hash}, ${!!b.lahza}, ${img}, ${img2}, ${poll ? JSON.stringify(poll) : null}::jsonb, ${quote}, (${video ? JSON.stringify(video) : null}::text)::jsonb) returning id`;
        if (quote) { const [qo] = await db`select user_id from posts where id = ${quote}`; if (qo) await notify(db, Number(qo.user_id), `🔁 @${me.username} postingizni iqtibos qildi`, `/p/${p.id}`, uid).catch(() => {}); }
        await db`insert into post_views (post_id, user_id) values (${p.id}, ${uid}) on conflict do nothing`;
        await notifyMentions(db, body, uid, me.username, 'postda', `/p/${p.id}`);
        if (pubEvr) { const all = await db`select id from users where not is_system and not is_blocked and id <> ${uid}`;
          await pushTo(db, all.map(r => Number(r.id)), { title: '📣 Lahzam', body: body.replace(/@everyone/ig, '').trim().slice(0, 160) || 'Yangi e’lon', url: `/p/${p.id}`, tag: 'evr' + p.id, always: true }).catch(() => {}); }
        return send(res, 200, { ok: true, id: 'p' + p.id });
      }
      case 'mup': { // 🎬🎤 yuklashga ruxsat: imzolangan havola (15 daqiqa)
        const kind = b.kind === 'a' ? 'a' : 'v', M = MEDIA[kind]; if (!r2Ready()) return bad(res, 'Fayl saqlash hali sozlanmagan');
        if (!(await rateLimit('mup:' + kind + ':' + uid, kind === 'a' ? 120 : (isStar(me) ? 30 : 8), 86400))) return send(res, 429, { error: 'rate', message: kind === 'a' ? 'Bugun juda ko‘p ovozli xabar yubordingiz' : isStar(me) ? 'Bugungi video limiti tugadi' : 'Bugun 8 ta video joyladingiz. ✦ Lahzam+ bilan kuniga 30 ta' });
        const type = String(b.type || '').split(';')[0], size = Number(b.size), dur = Number(b.dur);
        if (!M.types[type]) return bad(res, kind === 'a' ? 'Ovoz formati qo‘llab-quvvatlanmaydi' : 'Video MP4 yoki WebM bo‘lsin');
        if (!(size > 200 && size <= M.max)) return bad(res, kind === 'a' ? 'Ovozli xabar juda katta' : 'Video juda katta (40 MB gacha)');
        if (!(dur > 0.3 && dur <= M.dur)) return bad(res, kind === 'a' ? 'Ovozli xabar 3 daqiqagacha bo‘lsin' : 'Video 1 daqiqagacha bo‘lsin');
        let cors = await cget('r2cors'); if (cors == null) { const err = await r2EnsureCors(); cors = err ? 'err' : 'ok'; await cset('r2cors', cors, err ? 600 : 86400 * 30); }
        const key = `${kind}/${uid}/${new Date().toISOString().slice(0, 7)}/${randomBytes(16).toString('hex')}.${M.types[type]}`;
        res._noBump = true; return send(res, 200, { ok: true, key, type, put: r2PresignPut(key, type, size) });
      }
      case 'lzviews': { // 👁 Lahzamni kimlar ko'rdi (faqat egasi ko'radi)
        const pid = idOf(b.post, 'p'); if (!pid) return bad(res, 'post');
        const [p] = await db`select user_id, co_id from posts where id = ${pid}`; if (!p || (Number(p.user_id) !== uid && Number(p.co_id || 0) !== uid)) return send(res, 403, { error: 'forbidden' });
        const rows = await db`select v.user_id, v.created_at from post_views v join users u on u.id = v.user_id where v.post_id = ${pid} and v.user_id <> ${uid} and not u.is_blocked order by v.created_at desc limit 300`;
        res._noBump = true; return send(res, 200, { ok: true, list: rows.map(r => ({ u: Number(r.user_id), t: r.created_at ? new Date(r.created_at).getTime() : 0 })) });
      }
      case 'reply': {
        const pid = idOf(b.post, 'p'), body = clean(str(b.body, 300)); if (!pid || !body) return bad(res, 'Javob bo‘sh');
        if (!(await rateLimit('reply:' + uid, 30, 3600))) return send(res, 429, { error: 'rate', message: 'Soatiga ko‘pi bilan 30 ta javob' });
        const [p] = await db`select user_id from posts where id = ${pid} and not is_hidden`; if (!p) return bad(res, 'Post topilmadi', 404);
        const parentId = idOf(b.parent, 'r');
        const [par] = parentId ? await db`select id, user_id from replies where id = ${parentId} and post_id = ${pid}` : [];
        await db`insert into replies (post_id, user_id, body, parent_id) values (${pid}, ${uid}, ${body}, ${par ? par.id : null})`;
        if (par && Number(par.user_id) !== Number(p.user_id)) await notify(db, Number(par.user_id), `@${me.username} kommentingizga javob yozdi`, `/p/${pid}`, uid);
        await notify(db, Number(p.user_id), `@${me.username} postingizga javob yozdi`, `/p/${pid}`, uid);
        await notifyMentions(db, body, uid, me.username, 'javobda', `/p/${pid}`);
        return send(res, 200, { ok: true });
      }
      case 'like': {
        const pid = idOf(b.post, 'p'); if (!pid) return bad(res, 'post');
        // on — oxirgi tanlov aniq keladi (tez-tez bosilganda teskari bo'lib qolmasin); eski ilovalar on'siz — almashtirgich
        const del = b.on === true ? [] : await db`delete from post_likes where post_id = ${pid} and user_id = ${uid} returning post_id`;
        if (b.on === true || (b.on !== false && !del.length)) {
          const [p] = await db`insert into post_likes (post_id, user_id) select id, ${uid} from posts where id = ${pid} on conflict do nothing returning (select user_id from posts where id = ${pid}) as owner`;
          const body = `@${me.username} postingizni yoqtirdi ❤️`, link = `/p/${pid}`;
          // bir odam layk bosib-o'chirib qayta bossa, bildirishnoma takrorlanmaydi
          if (p && Number(p.owner) !== uid) { const [ex] = await db`select 1 from notifications where user_id = ${p.owner} and body = ${body} and link = ${link}`; if (!ex) await notify(db, Number(p.owner), body, link, uid); }
        }
        return send(res, 200, { ok: true });
      }
      case 'views': {
        const ids = (Array.isArray(b.posts) ? b.posts : []).slice(0, 100).map(x => idOf(x, 'p')).filter(Boolean);
        if (ids.length) await db`insert into post_views (post_id, user_id) select id, ${uid} from posts where id = any(${ids}::bigint[]) on conflict do nothing`;
        return send(res, 200, { ok: true });
      }
      case 'editpost': {
        const pid = idOf(b.post, 'p'), body = clean(str(b.body, isStar(me) ? 1500 : 500)).trim(); if (!pid) return bad(res, 'post');
        if (!body) { const [hp] = await db`select 1 from posts where id = ${pid} and user_id = ${uid} and (img is not null or poll is not null)`; if (!hp) return bad(res, 'Matn bo‘sh bo‘lmasin'); }
        const up = await db`update posts set body = ${body}, edited = true where id = ${pid} and user_id = ${uid} and body <> ${body} returning id`;
        return send(res, 200, { ok: true, changed: up.length > 0 });
      }
      case 'delpost': {
        const pid = idOf(b.post, 'p'); if (!pid) return bad(res, 'post');
        const [dp] = await db`delete from posts where id = ${pid} and (user_id = ${uid} or co_id = ${uid} or ${admin}) returning co_id, img, img2, video`; // 🤝 hamkorlikdagi postni ikkalasidan biri o'chira oladi
        if (dp && dp.co_id) {
          const up = await db`update messages set jl = jl - 'pid' - 'pr' where jl->>'pid' = ${String(pid)} returning chat_id`;
          if (!up.length) for (const x of [dp.img, dp.img2]) if (x) await r2DeleteUrl(x).catch(() => {}); // chatdagi asl nusxasi ham yo'q — fayl kerak emas
        }
        if (dp && dp.video) { const V = typeof dp.video === 'string' ? JSON.parse(dp.video) : dp.video; const k = keyOfUrl(V.u); if (k) await r2DeleteKey(k).catch(() => {}); if (V.p) await r2DeleteUrl(V.p).catch(() => {}); }
        return send(res, 200, { ok: true });
      }
      case 'delreply': {
        const rid = idOf(b.reply, 'r'); if (!rid) return bad(res, 'reply');
        await db`delete from replies where id = ${rid} and (user_id = ${uid} or ${admin})`;
        return send(res, 200, { ok: true });
      }
      case 'report': {
        const pid = idOf(b.post, 'p'); if (!pid) return bad(res, 'post');
        const REASONS = { spam: 'Spam', haqorat: 'Haqorat', '18': 'Behayo kontent', yolgon: 'Yolg‘on ma’lumot', boshqa: 'Boshqa' }, why = REASONS[b.reason] || 'Boshqa';
        const ins = await db`insert into reports (post_id, reporter_id, reason) select id, ${uid}, ${why} from posts where id = ${pid} and user_id <> ${uid} on conflict do nothing returning post_id`;
        await db`update posts set is_hidden = true where id = ${pid} and (select count(*) from reports where post_id = ${pid}) >= 5`;
        if (ins.length) {
          // 🚩 Owner'ga darhol bildirishnoma va push
          const [own] = await db`select id from users where lower(email) = ${OWNER_EMAIL} limit 1`;
          const [pp] = await db`select p.body, u.username, (select count(*)::int from reports r where r.post_id = p.id) as n from posts p join users u on u.id = p.user_id where p.id = ${pid}`;
          if (own && pp) await notify(db, Number(own.id), `🚩 Shikoyat (${why}): @${me.username} → @${pp.username} posti${pp.n > 1 ? ` · jami ${pp.n} ta` : ''}: “${pp.body.slice(0, 60)}”`, `/p/${pid}`, uid);
        }
        return send(res, 200, { ok: true });
      }
      case 'hide': {
        if (!admin) return send(res, 403, { error: 'forbidden' });
        const pid = idOf(b.post, 'p'); if (!pid) return bad(res, 'post');
        await db`update posts set is_hidden = not is_hidden where id = ${pid}`;
        return send(res, 200, { ok: true });
      }
      case 'warn': {
        if (!admin) return send(res, 403, { error: 'forbidden' });
        const to = idOf(b.user); if (!to) return bad(res, 'user');
        await db`update users set warns = warns + 1 where id = ${to} and not is_system`;
        await db`insert into notifications (user_id, body, link) values (${to}, 'Moderator ogohlantirishi: iltimos, Lahzam qoidalariga amal qiling.', '/')`;
        return send(res, 200, { ok: true });
      }
      case 'duo': { // 👯 Juftlik seriyasi: taklif / qabul / rad / bekor
        const who = idOf(b.user); if (who == null || who === uid) return bad(res, 'user');
        const a = Math.min(uid, who), bb = Math.max(uid, who), op = String(b.op || '');
        const [tu] = await db`select id, is_system from users where id = ${who}`; if (!tu || tu.is_system) return bad(res, 'user');
        const [ex] = await db`select status, inviter from duo_streaks where a = ${a} and b = ${bb}`;
        if (op === 'inv') {
          if (ex) return bad(res, ex.status === 'active' ? 'Siz allaqachon juftliksiz' : 'Taklif allaqachon yuborilgan');
          if (await blockedPair(db, uid, who)) return bad(res, 'Bu foydalanuvchi bilan bo‘lmaydi', 403);
          const [cnt] = await db`select count(*)::int as n from duo_streaks where a = ${uid} or b = ${uid}`; if (cnt.n >= 10) return bad(res, 'Ko‘pi bilan 10 ta juftlik');
          if (!(await rateLimit('duo:' + uid, 15, 86400))) return send(res, 429, { error: 'rate', message: 'Bugun yetarlicha taklif yubordingiz' });
          await db`insert into duo_streaks (a, b, inviter, status) values (${a}, ${bb}, ${uid}, 'pending')`;
          await notify(db, who, `👯 @${me.username} sizni juftlik seriyasiga taklif qildi! Har kuni ikkalangiz Kun savoliga javob bersangiz, umumiy 🔥 o‘sadi.`, '/?duo=1', uid);
        } else if (op === 'acc') {
          if (!ex || ex.status !== 'pending' || Number(ex.inviter) === uid) return bad(res, 'Taklif topilmadi');
          await db`update duo_streaks set status = 'active', streak = 0, day = null where a = ${a} and b = ${bb}`;
          await notify(db, who, `👯 @${me.username} juftlik seriyasini qabul qildi! Bugundan boshlang 🔥`, '/?duo=1', uid);
        } else if (op === 'del') {
          if (!ex) return bad(res, 'Topilmadi');
          await db`delete from duo_streaks where a = ${a} and b = ${bb}`;
        } else return bad(res, 'op');
        res._ubump = [uid, who]; return send(res, 200, { ok: true });
      }
      case 'rmfol': { // 👥 Kuzatuvchini olib tashlash (Instagram kabi): u menga xabarsiz kuzatuvchilikdan chiqadi
        const who = idOf(b.user); if (who == null || who === uid) return bad(res, 'user');
        await db`delete from follows where follower_id = ${who} and followee_id = ${uid}`;
        return send(res, 200, { ok: true });
      }
      case 'block': { // 🚫 Shaxsiy xabarlarda bloklash / blokdan chiqarish
        const who = idOf(b.user); if (who == null || who === uid) return bad(res, 'user');
        const [tu] = await db`select id, is_system from users where id = ${who}`; if (!tu || tu.is_system) return bad(res, 'user');
        if (b.on) await db`insert into user_blocks (blocker_id, blocked_id) values (${uid}, ${who}) on conflict do nothing`;
        else await db`delete from user_blocks where blocker_id = ${uid} and blocked_id = ${who}`;
        res._ubump = [uid, who]; return send(res, 200, { ok: true });
      }
      case 'contact': { // 📇 Kontakt: odamni o'zimga boshqa nom bilan saqlash (faqat men ko'raman)
        const who = idOf(b.user); if (who == null || who === uid) return bad(res, 'user');
        const nm = clean(str(b.name, 40)).replace(/\s+/g, ' ').trim();
        if (!nm) await db`delete from contacts where owner_id = ${uid} and user_id = ${who}`;
        else { const [tu] = await db`select id from users where id = ${who} and not is_system`; if (!tu) return bad(res, 'user');
          const [cnt] = await db`select count(*)::int as n from contacts where owner_id = ${uid}`; if (cnt.n >= 2000) return bad(res, 'Kontaktlar soni ko‘p');
          await db`insert into contacts (owner_id, user_id, name) values (${uid}, ${who}, ${nm}) on conflict (owner_id, user_id) do update set name = excluded.name, updated_at = now()`; }
        res._ubump = [uid]; return send(res, 200, { ok: true });
      }
      case 'follow': {
        const to = idOf(b.user); if (to == null || to === uid) return bad(res, 'user');
        const del = await db`delete from follows where follower_id = ${uid} and followee_id = ${to} returning followee_id`;
        if (!del.length) {
          const ins = await db`insert into follows (follower_id, followee_id) select ${uid}, id from users where id = ${to} on conflict do nothing returning followee_id`;
          if (ins.length) await notify(db, to, `@${me.username} sizni kuzata boshladi`, `/@${me.username}`, uid);
        }
        return send(res, 200, { ok: true });
      }
      case 'notifread': {
        await db`update notifications set is_read = true where user_id = ${uid} and not is_read`;
        return send(res, 200, { ok: true });
      }

      /* ---------- Guruhlar va shaxsiy chatlar ---------- */
      case 'dm': {
        const to = idOf(b.user); if (!to || to === uid) return bad(res, 'user');
        const [tu] = await db`select id, username, dm_from, is_system, is_blocked from users where id = ${to}`;
        if (!tu || tu.is_system || tu.is_blocked) return bad(res, 'Bu odamga yozib bo‘lmaydi');
        const [ex] = await db`select c.id from chats c where c.kind = 'dm'
          and exists(select 1 from chat_members a where a.chat_id = c.id and a.user_id = ${uid})
          and exists(select 1 from chat_members z where z.chat_id = c.id and z.user_id = ${to}) limit 1`;
        if (ex) return send(res, 200, { ok: true, chat: 'c' + ex.id });
        if (await blockedPair(db, uid, to)) return bad(res, 'Bu foydalanuvchi bilan yozishib bo‘lmaydi', 403);
        if (tu.dm_from === 'fol' && !admin) {
          const [f] = await db`select 1 from follows where follower_id = ${to} and followee_id = ${uid}`;
          if (!f) return bad(res, `@${tu.username} faqat o‘zi kuzatganlardan xabar oladi`, 403);
        }
        const [c] = await db`insert into chats (kind) values ('dm') returning id`;
        await db`insert into chat_members (chat_id, user_id) values (${c.id}, ${uid}), (${c.id}, ${to})`;
        return send(res, 200, { ok: true, chat: 'c' + c.id });
      }
      case 'group': {
        const name = str(b.name, 40), desc = str(b.desc, 160), cat = CATS.includes(b.cat) ? b.cat : 'Boshqa', access = ['open', 'ask', 'closed'].includes(b.access) ? b.access : 'open';
        if (!name) return bad(res, 'Guruh nomini yozing');
        if (!(await rateLimit('group:' + uid, 5, 86400))) return send(res, 429, { error: 'rate', message: 'Kuniga ko‘pi bilan 5 ta guruh' });
        if (!isOwnerEmail(me.email)) {
          const [{ n }] = await db`select count(*)::int as n from chats where kind = 'group' and admin_id = ${uid}`, max = isStar(me) ? 10 : 3;
          if (n >= max) return send(res, 403, { error: 'glimit', message: isStar(me) ? 'Ko‘pi bilan 10 ta guruh yarata olasiz' : 'Bepul akkaunt ko‘pi bilan 3 ta guruh yarata oladi. ✦ Lahzam+ bilan 10 tagacha', star: !isStar(me) });
        }
        const color = COLORS[Math.floor(Math.random() * COLORS.length)];
        const [c] = await db`insert into chats (kind, name, description, category, access, color, admin_id) values ('group', ${name}, ${desc}, ${cat}, ${access}, ${color}, ${uid}) returning id`;
        await db`insert into chat_members (chat_id, user_id) values (${c.id}, ${uid})`;
        await db`insert into messages (chat_id, user_id, body, is_sys) values (${c.id}, null, ${'@' + me.username + ' guruhni yaratdi'}, true)`;
        return send(res, 200, { ok: true, chat: 'c' + c.id });
      }
      case 'join': {
        const cid = idOf(b.chat, 'c'); const c = cid && await chatOf(db, cid, uid);
        if (!c || c.kind !== 'group' || c.access === 'closed') return bad(res, 'Bu guruhga faqat taklif bilan qo‘shiladi', 403);
        if (c.my_status === 'banned') return bad(res, 'Guruh admini sizni bu guruhdan chetlatgan', 403);
        if (c.my_status) return send(res, 200, { ok: true, status: c.my_status });
        if (c.access === 'ask') {
          await db`insert into chat_members (chat_id, user_id, status) values (${cid}, ${uid}, 'pending') on conflict do nothing`;
          await notify(db, Number(c.admin_id), `@${me.username} “${c.name}” guruhiga qo‘shilmoqchi`, `/g/c${cid}`, uid);
          return send(res, 200, { ok: true, status: 'pending' });
        }
        await db`insert into chat_members (chat_id, user_id) values (${cid}, ${uid}) on conflict do nothing`;
        await db`insert into messages (chat_id, user_id, body, is_sys) values (${cid}, null, ${'@' + me.username + ' guruhga qo‘shildi'}, true)`;
        return send(res, 200, { ok: true, status: 'member' });
      }
      case 'ban': case 'unban': {
        const cid = idOf(b.chat, 'c'), who = idOf(b.user); const c = cid && await chatOf(db, cid, uid);
        if (!c || c.kind !== 'group' || !who || (!gAdm(c, uid) && !admin)) return send(res, 403, { error: 'forbidden', message: 'Faqat guruh admini' });
        if (t === 'ban' && Number(c.admin_id) !== uid && !admin) { const [x] = await db`select 1 from chat_members where chat_id = ${cid} and user_id = ${who} and is_admin`; if (x) return bad(res, 'Adminni faqat guruh egasi chetlata oladi', 403); }
        if (who === uid || who === Number(c.admin_id)) return bad(res, 'Adminni chetlatib bo‘lmaydi');
        const [w] = await db`select username from users where id = ${who}`; if (!w) return bad(res, 'user');
        if (t === 'ban') {
          await db`insert into chat_members (chat_id, user_id, status) values (${cid}, ${who}, 'banned') on conflict (chat_id, user_id) do update set status = 'banned', is_admin = false, typing_at = null`;
          await db`insert into messages (chat_id, user_id, body, is_sys) values (${cid}, null, ${'🚫 @' + w.username + ' guruhdan chetlatildi'}, true)`;
        } else await db`delete from chat_members where chat_id = ${cid} and user_id = ${who} and status = 'banned'`;
        return send(res, 200, { ok: true });
      }
      case 'gadmin': { // 👑 admin tayinlash / olish: faqat guruh egasi
        const cid = idOf(b.chat, 'c'), who = idOf(b.user); const c = cid && await chatOf(db, cid, uid);
        if (!c || c.kind !== 'group' || !who || (Number(c.admin_id) !== uid && !admin)) return send(res, 403, { error: 'forbidden', message: 'Adminlarni faqat guruh egasi tayinlaydi' });
        if (who === Number(c.admin_id)) return bad(res, 'Bu odam guruh egasi');
        const on = !!b.on;
        if (on) { const [{ n }] = await db`select count(*)::int as n from chat_members where chat_id = ${cid} and is_admin and status = 'member'`; if (n >= 10) return bad(res, 'Guruhda ko‘pi bilan 10 ta admin bo‘ladi'); }
        const up = await db`update chat_members set is_admin = ${on} where chat_id = ${cid} and user_id = ${who} and status = 'member' and is_admin <> ${on} returning user_id`;
        if (up.length) {
          const [w] = await db`select username from users where id = ${who}`;
          await db`insert into messages (chat_id, user_id, body, is_sys) values (${cid}, null, ${on ? '👑 @' + w.username + ' endi guruh admini' : '@' + w.username + ' endi admin emas'}, true)`;
          if (on) await notify(db, who, `👑 “${c.name}” guruhida admin bo‘ldingiz`, `/g/c${cid}`, uid);
        }
        return send(res, 200, { ok: true });
      }
      case 'gadd': { // ➕ a'zo qo'shish: ochiq guruhga — istalgan a'zo, qolganiga — admin. Faqat sizni kuzatadigan yoki siz bilan yozishgan odamlar (spam bo'lmasin)
        const cid = idOf(b.chat, 'c'); const c = cid && await chatOf(db, cid, uid);
        if (!c || c.kind !== 'group' || (!admin && !gAdm(c, uid) && !(isMember(c) && c.access === 'open'))) return send(res, 403, { error: 'forbidden', message: 'Bu guruhga faqat admin a‘zo qo‘shadi' });
        const ids = [...new Set((Array.isArray(b.users) ? b.users : []).map(x => idOf(x)).filter(Boolean))].slice(0, 20); if (!ids.length) return bad(res, 'Kimni qo‘shishni tanlang');
        if (!(await rateLimit('gadd:' + uid, 10, 3600))) return tooMany(res);
        const ok = await db`select u.id, u.username from users u where u.id = any(${ids}::bigint[]) and u.id <> ${uid} and not u.is_system and not u.is_blocked
          and (${admin} or exists (select 1 from follows f where f.follower_id = u.id and f.followee_id = ${uid})
            or (u.dm_from is distinct from 'fol' and exists (select 1 from chats d join chat_members x on x.chat_id = d.id and x.user_id = ${uid} join chat_members y on y.chat_id = d.id and y.user_id = u.id join messages g on g.chat_id = d.id and g.user_id = u.id where d.kind = 'dm')))
          and not exists (select 1 from chat_members z where z.chat_id = ${cid} and z.user_id = u.id and z.status in ('member', 'banned'))`;
        const add = []; for (const w of ok) if (!(await blockedPair(db, uid, Number(w.id)))) add.push(w);
        if (!add.length) return bad(res, 'Bu odamlarni qo‘shib bo‘lmadi. Ularga taklif havolasini yuboring');
        for (const w of add) await db`insert into chat_members (chat_id, user_id) values (${cid}, ${w.id}) on conflict (chat_id, user_id) do update set status = 'member', last_read = now()`;
        await db`insert into messages (chat_id, user_id, body, is_sys) values (${cid}, null, ${'➕ @' + me.username + ' qo‘shdi: ' + add.map(w => '@' + w.username).join(', ')}, true)`;
        for (const w of add) await notify(db, Number(w.id), `@${me.username} sizni “${c.name}” guruhiga qo‘shdi`, `/g/c${cid}`, uid);
        return send(res, 200, { ok: true, n: add.length });
      }
      case 'gedit': { // ✏️ guruh nomi, tavsifi, turi
        const cid = idOf(b.chat, 'c'); const c = cid && await chatOf(db, cid, uid);
        if (!gAdm(c, uid) && !(admin && c && c.kind === 'group')) return send(res, 403, { error: 'forbidden', message: 'Faqat guruh admini' });
        const name = str(b.name, 40), desc = str(b.desc, 160), access = ['open', 'ask', 'closed'].includes(b.access) ? b.access : c.access; if (!name) return bad(res, 'Guruh nomini yozing');
        if (!(await rateLimit('gedit:' + uid, 20, 3600))) return tooMany(res);
        await db`update chats set name = ${name}, description = ${desc}, access = ${access} where id = ${cid}`;
        return send(res, 200, { ok: true });
      }
      case 'jlpost': { // 🤝 Juft lahzani lentaga qo'yish: biri taklif qiladi, ikkinchisi rozi bo'lsagina post chiqadi (Instagram collab kabi)
        const mid = idOf(b.msg, 'm'); if (!mid) return bad(res, 'msg');
        const [m] = await db`select m.id, m.chat_id, m.body, m.jl from messages m join chat_members a on a.chat_id = m.chat_id and a.user_id = ${uid} and a.status = 'member' where m.id = ${mid} and m.jl is not null`;
        const J = m && jlOf(m.jl), A = J && Number(J.a), B = J && Number(J.b); if (!J || !B || (uid !== A && uid !== B)) return bad(res, 'Juft lahza topilmadi', 404);
        if (J.pid) return send(res, 200, { ok: true, status: 'posted', id: 'p' + J.pid });
        const other = uid === A ? B : A;
        if (b.no) { await db`update messages set jl = jl - 'pr' where id = ${mid} and jl->>'pid' is null`; await chatBump(db, res, Number(m.chat_id)); return send(res, 200, { ok: true, status: 'no' }); }
        if (!J.pr) {
          if (!(await rateLimit('jlp:' + uid, 10, 3600))) return tooMany(res);
          await db`update messages set jl = jl || (${JSON.stringify({ pr: uid })}::text)::jsonb where id = ${mid} and jl->>'pr' is null`;
          await notify(db, other, `🤝 @${me.username} Juft lahzani lentaga qo‘ymoqchi. Rozimisiz?`, '/c/c' + m.chat_id, uid);
          await chatBump(db, res, Number(m.chat_id));
          return send(res, 200, { ok: true, status: 'asked' });
        }
        if (Number(J.pr) === uid) return send(res, 200, { ok: true, status: 'asked' });
        const [pu] = await db`select id, username, is_blocked from users where id = ${other}`; if (!pu || pu.is_blocked) return bad(res, 'Bu akkaunt bilan qo‘yib bo‘lmaydi');
        const lock = await db`update messages set jl = jl || (${JSON.stringify({ pid: -1 })}::text)::jsonb where id = ${mid} and jl->>'pid' is null and jl->>'pr' = ${String(other)} returning id`;
        if (!lock.length) return bad(res, 'Allaqachon qo‘yilgan', 409);
        // muallif — taklif qilgan odam, hamkor — rozi bo'lgan; rasmlar olingan tartibda
        const [p] = await db`insert into posts (user_id, co_id, body, body_hash, img, img2) values (${other}, ${uid}, ${m.body || 'Hozir nima qilyapsan?'}, ${'jl' + mid}, ${J.ia}, ${J.ib}) returning id`;
        await db`update messages set jl = jl || (${JSON.stringify({ pid: Number(p.id) })}::text)::jsonb where id = ${mid}`;
        await notify(db, other, `🤝 @${me.username} rozi bo‘ldi: Juft lahzangiz lentada`, `/p/${p.id}`, uid);
        return send(res, 200, { ok: true, status: 'posted', id: 'p' + p.id });
      }
      case 'jlans': { // 📸 Juft lahzaga javob rasmi: birinchi javob bergan odam juftlik bo'ladi
        const mid = idOf(b.msg, 'm'); if (!mid) return bad(res, 'msg');
        if (typeof b.img !== 'string' || b.img.length > 400000 || !IMG_RE.test(b.img)) return bad(res, 'Rasm juda katta yoki noto‘g‘ri');
        if (!(await rateLimit('jl:' + uid, 20, 3600))) return tooMany(res);
        const [m] = await db`select m.id, m.chat_id, m.user_id, m.jl from messages m join chat_members a on a.chat_id = m.chat_id and a.user_id = ${uid} and a.status = 'member' where m.id = ${mid} and m.jl is not null`;
        const J = m && jlOf(m.jl); if (!J) return bad(res, 'Juft lahza topilmadi', 404);
        if (Number(J.a) === uid) return bad(res, 'Bu sizning lahzangiz — do‘stingiz javob beradi');
        if (J.b) return bad(res, 'Bu lahzaga allaqachon javob berilgan', 409);
        if (await blockedPair(db, uid, Number(J.a))) return send(res, 403, { error: 'blocked', message: 'Bu foydalanuvchi bilan yozishib bo‘lmaydi' });
        const url = await r2PutDataUrl(b.img, 'm').catch(() => null); if (!url) return bad(res, 'Rasm saqlanmadi, qayta urinib ko‘ring', 503);
        const up = await db`update messages set jl = jl || (${JSON.stringify({ b: uid, ib: url, t: Date.now() })}::text)::jsonb where id = ${mid} and jl->>'b' is null returning id`;
        if (!up.length) { await r2DeleteUrl(url).catch(() => {}); return bad(res, 'Bu lahzaga allaqachon javob berilgan', 409); }
        await pushTo(db, [Number(J.a)], { title: '📸 Juft lahza ochildi!', body: `@${me.username} ham rasm oldi — ko‘ring`, url: '/c/c' + m.chat_id, tag: 'jl' + mid }).catch(() => {});
        await chatBump(db, res, Number(m.chat_id));
        return send(res, 200, { ok: true });
      }
      case 'approve': {
        const cid = idOf(b.chat, 'c'), who = idOf(b.user); const c = cid && await chatOf(db, cid, uid);
        if (!c || !who || (!gAdm(c, uid) && !admin)) return send(res, 403, { error: 'forbidden' });
        const up = await db`update chat_members set status = 'member', last_read = now() where chat_id = ${cid} and user_id = ${who} and status = 'pending' returning user_id`;
        if (up.length) {
          const [w] = await db`select username from users where id = ${who}`;
          await db`insert into messages (chat_id, user_id, body, is_sys) values (${cid}, null, ${'@' + (w ? w.username : '') + ' guruhga qo‘shildi'}, true)`;
          await notify(db, who, `“${c.name}” guruhiga qabul qilindingiz`, `/c/c${cid}`, uid);
        }
        return send(res, 200, { ok: true });
      }
      case 'leave': {
        const cid = idOf(b.chat, 'c'); const c = cid && await chatOf(db, cid, uid);
        if (!c || c.kind !== 'group') return bad(res, 'chat');
        if (Number(c.admin_id) === uid) return bad(res, 'Admin guruhdan chiqa olmaydi');
        const left = await db`delete from chat_members where chat_id = ${cid} and user_id = ${uid} and status = 'member' returning user_id`;
        if (left.length) await db`insert into messages (chat_id, user_id, body, is_sys) values (${cid}, null, ${'👋 @' + me.username + ' guruhdan chiqdi'}, true)`;
        else await db`delete from chat_members where chat_id = ${cid} and user_id = ${uid}`;
        return send(res, 200, { ok: true });
      }
      case 'chatclear': { // 🧹 tarixni faqat o'zimdan tozalash (boshqalarda qoladi)
        const cid = idOf(b.chat, 'c'); if (!cid) return bad(res, 'chat');
        const up = await db`update chat_members set cleared_at = now() where chat_id = ${cid} and user_id = ${uid} returning chat_id`;
        res._ubump = [uid]; return up.length ? send(res, 200, { ok: true }) : bad(res, 'chat');
      }
      case 'chatdel': { // 🗑 shaxsiy chatni ikkala tomondan o'chirish
        const cid = idOf(b.chat, 'c'); if (!cid) return bad(res, 'chat');
        const [c] = await db`select c.id from chats c join chat_members m on m.chat_id = c.id and m.user_id = ${uid} where c.id = ${cid} and c.kind = 'dm'`;
        if (!c) return send(res, 403, { error: 'forbidden' });
        const imgs = await db`select img from messages where chat_id = ${cid} and img like 'https://%' union all select jl->>'ia' from messages where chat_id = ${cid} and jl is not null union all select jl->>'ib' from messages where chat_id = ${cid} and jl->>'ib' is not null`;
        await db`delete from chats where id = ${cid}`;
        for (const r of imgs) await r2DeleteUrl(r.img).catch(() => {});
        return send(res, 200, { ok: true });
      }
      case 'delgroup': {
        const cid = idOf(b.chat, 'c'); const c = cid && await chatOf(db, cid, uid);
        if (!c || c.kind !== 'group' || (!admin && Number(c.admin_id) !== uid)) return send(res, 403, { error: 'forbidden' });
        await db`delete from chats where id = ${cid}`;
        return send(res, 200, { ok: true });
      }
      case 'msg': case 'fwd': {
        const cid = idOf(b.chat, 'c'); const c = cid && await chatOf(db, cid, uid);
        if (!isMember(c)) return send(res, 403, { error: 'forbidden', message: 'Siz bu chat a‘zosi emassiz' });
        if (!(await rateLimit('msg:' + uid, 40, 60))) return send(res, 429, { error: 'rate', message: 'Shoshmang 🙂 Biroz dam olib yozing' });
        if (c.kind === 'dm') { const [o] = await db`select user_id from chat_members where chat_id = ${cid} and user_id <> ${uid} limit 1`;
          if (o && await blockedPair(db, uid, Number(o.user_id))) return send(res, 403, { error: 'blocked', message: 'Bu foydalanuvchi bilan yozishib bo‘lmaydi' }); }
        let body = t === 'fwd' ? '' : clean(str(b.body, 2000)), img = null, poll = null, fwd = null, replyTo = null, game = false, xo = null, jl = null, audio = null;
        if (/^\[s:plus[a-z]*\]$/.test(body) && !isStar(me)) return send(res, 403, { error: 'star', message: 'Bu stiker ✦ Lahzam+ a’zolari uchun' });
        if (c.vanish) await db`delete from messages where chat_id = ${cid} and created_at < now() - interval '24 hours'`.catch(() => {}); // ⏳ muddati o'tganlar
        if (t === 'fwd') {
          const mid = idOf(b.msg, 'm');
          const [src] = await db`select m.* from messages m join chat_members a on a.chat_id = m.chat_id and a.user_id = ${uid} and a.status = 'member' where m.id = ${mid} and not m.is_game and not m.is_sys and m.xo is null and m.jl is null`;
          if (!src) return bad(res, 'Xabar topilmadi', 404);
          body = src.body; img = src.img; fwd = Number(src.fwd_user || src.user_id);
          if (src.poll) { const P = typeof src.poll === 'string' ? JSON.parse(src.poll) : src.poll; poll = { q: P.q, opts: P.opts }; }
        } else {
          if (b.img != null) { if (typeof b.img !== 'string' || b.img.length > 400000 || !IMG_RE.test(b.img)) return bad(res, 'Rasm juda katta yoki noto‘g‘ri'); img = b.img; const url = await r2PutDataUrl(img, 'm').catch(() => null); if (url) img = url; }
          if (b.jl) { // 📸 Juft lahza: rasm qabul qiluvchidan yashirin turadi, u ham rasm olgach ikkalasi ochiladi
            if (!img) return bad(res, 'Avval rasm oling');
            if (!/^https:/.test(img)) return bad(res, 'Rasm saqlanmadi, qayta urinib ko‘ring', 503);
            if (!(await rateLimit('jl:' + uid, 20, 3600))) { await r2DeleteUrl(img).catch(() => {}); return tooMany(res); }
            jl = { a: uid, ia: img }; img = null; body = body.slice(0, 120);
          }
          if (b.audio && !img && !jl) { // 🎤 ovozli xabar
            const A = b.audio, key = String(A.key || ''); if (!mediaKeyOk(key, 'a', uid)) return bad(res, 'Ovozli xabar topilmadi');
            const h = await r2Head(key); if (!h || h.size > MEDIA.a.max) { if (h) await r2DeleteKey(key).catch(() => {}); return bad(res, 'Ovozli xabar yuklanmadi, qayta urinib ko‘ring'); }
            audio = { u: r2PublicUrl(key), d: Math.min(MEDIA.a.dur, Math.max(0, Math.round((Number(A.d) || 0) * 10) / 10)), w: typeof A.w === 'string' && /^[0-9a-v]{0,64}$/.test(A.w) ? A.w : undefined };
          }
          if (b.poll && !jl) {
            const q = clean(str(b.poll.q, 200)), opts = (Array.isArray(b.poll.opts) ? b.poll.opts : []).map(o => clean(str(o, 80))).filter(Boolean).slice(0, 4);
            if (!q || opts.length < 2) return bad(res, 'Savol va kamida 2 ta variant yozing'); poll = { q, opts }; body = '';
          }
          if (!body && !img && !poll && !jl && !audio) return bad(res, 'Avval biror narsa yozing');
          game = !poll && !img && !jl && /@(flappy|tetris|2048|mines)(?![\w])/i.test(body);
          if (!poll && !img && !jl && /@xo(?![\w])/i.test(body)) { game = false; xo = { x: uid, o: null, b: '.........', t: 'x', w: null }; }
          const rt = idOf(b.replyTo, 'm');
          if (rt) { const [r] = await db`select id, user_id from messages where id = ${rt} and chat_id = ${cid}`; if (r) replyTo = Number(r.id); }
        }
        // ⭐ Keyinroq yuborish: xabar belgilangan vaqtgacha faqat yuboruvchiga ko'rinadi
        let at = null;
        if (b.at != null && t === 'msg' && !jl && !audio) {
          if (!isStar(me)) return send(res, 403, { error: 'star', message: 'Keyinroq yuborish faqat ✦ Lahzam+ a’zolari uchun' });
          const ts = Number(b.at); if (!Number.isFinite(ts) || ts < Date.now() + 50e3 || ts > Date.now() + 30 * 864e5) return bad(res, 'Vaqt 1 daqiqadan 30 kungacha bo‘lsin');
          at = new Date(ts);
        }
        // 📣 @everyone: guruhdagi hammaga bildirishnoma — faqat ⭐ Yulduz a'zolari (va ega), guruhda 10 daqiqada bir marta
        const everyone = c.kind === 'group' && /(^|[^\w])@everyone(?![\w])/i.test(body);
        if (everyone) {
          if (!isStar(me) && !isOwnerEmail(me.email)) return send(res, 403, { error: 'star', message: '📣 @everyone faqat ✦ Lahzam+ a’zolari uchun' });
          if (!(await rateLimit('evr:' + cid, 1, 600))) return send(res, 429, { error: 'rate', message: '@everyone ni 10 daqiqada bir marta ishlatish mumkin' });
        }
        const [m] = at ? await db`insert into messages (chat_id, user_id, body, is_game, reply_to, img, poll, fwd_user, created_at, scheduled)
          values (${cid}, ${uid}, ${body}, ${game}, ${replyTo}, ${img}, ${poll ? JSON.stringify(poll) : null}::jsonb, ${fwd}, ${at}, true) returning id`
          : await db`insert into messages (chat_id, user_id, body, is_game, reply_to, img, poll, fwd_user, xo, jl, audio)
          values (${cid}, ${uid}, ${body}, ${game}, ${replyTo}, ${img}, ${poll ? JSON.stringify(poll) : null}::jsonb, ${fwd}, ${xo ? JSON.stringify(xo) : null}::jsonb, (${jl ? JSON.stringify(jl) : null}::text)::jsonb, (${audio ? JSON.stringify(audio) : null}::text)::jsonb) returning id`;
        if (at) { res._ubump = [uid]; return send(res, 200, { ok: true, id: 'm' + m.id, scheduled: true }); }
        await db`update chat_members set last_read = now() where chat_id = ${cid} and user_id = ${uid}`;
        if (c.kind === 'dm') await dmReadMark(db, cid, uid); // javob yozgan odam oldingi xabarlarni o'qigan
        // ⚡ javob darhol qaytadi (xabar telefonda bir zumda "yuborildi" bo'ladi); push bildirishnomasi javobdan KEYIN yuboriladi
        await chatBump(db, res, cid);
        await send(res, 200, { ok: true, id: 'm' + m.id });
        try {
        // chat xabarlari bildirishnomalar ro'yxatiga tushmaydi, lekin telefonga push keladi
        const others = await db`select user_id, muted from chat_members where chat_id = ${cid} and status = 'member' and user_id <> ${uid}`;
        if (others.length) {
          const st = /^\[s:[a-z0-9]+\]$/.test(body), pp = /^\[post:\d+\]\n?/.exec(body), rl = /^\[reel:\d+\]/.test(body), prev = jl ? '📸 Juft lahza! Ochish uchun siz ham rasmga oling' : audio ? '🎤 Ovozli xabar' : rl ? '🎬 Reel' : pp ? '📝 Post: ' + body.slice(pp[0].length) : poll ? '📊 ' + poll.q : img ? '📷 Rasm' + (body ? ': ' + body : '') : xo ? '❌⭕ X/O o‘yini' : game ? '🎮 O‘yin' : st ? '🎨 Stiker' : body;
          const grp = c.kind === 'group', who = me.name || '@' + me.username;
          // shaxsiy chat: hammaga push; guruh: faqat @belgilangan odamlarga
          let to = others.filter(o => !o.muted).map(o => Number(o.user_id));
          if (grp && everyone) { /* hamma (ovozsiz qilganlardan tashqari) */ }
          else if (grp) { const ns = mentions(body); if (!ns.length) to = []; else { const rows = await db`select id from users where lower(username) = any(${ns}::text[])`; const ok = new Set(rows.map(r => Number(r.id))); to = to.filter(x => ok.has(x)); } }
          if (to.length) await pushTo(db, to, { title: grp ? (everyone ? '📣 ' : '') + c.name : who, body: (grp ? who + ': ' : '') + prev.slice(0, 160), url: '/c/c' + cid, tag: 'c' + cid, always: everyone });
        }
        } catch (e) { console.error('msg push', e && e.message); }
        return;
      }
      case 'edit': {
        const mid = idOf(b.msg, 'm'), body = clean(str(b.body, 2000)); if (!mid || !body) return bad(res, 'Matn bo‘sh');
        const ed = await db`update messages set body = ${body}, edited = true where id = ${mid} and user_id = ${uid} and not is_game and poll is null and body <> ${body} returning chat_id`;
        if (ed.length) await chatBump(db, res, Number(ed[0].chat_id)); else res._noBump = true;
        return send(res, 200, { ok: true });
      }
      case 'delmsg': {
        const mid = idOf(b.msg, 'm'); if (!mid) return bad(res, 'msg');
        const [m] = await db`select m.chat_id, m.user_id, c.kind, c.admin_id, exists(select 1 from chat_members a where a.chat_id = c.id and a.user_id = ${uid} and a.status = 'member' and a.is_admin) as my_admin from messages m join chats c on c.id = m.chat_id where m.id = ${mid}`;
        if (!m) return send(res, 200, { ok: true });
        const own = Number(m.user_id) === uid, gAdmin = admin && m.kind === 'group' || gAdm(m, uid);
        if (!own && !gAdmin) return send(res, 403, { error: 'forbidden' });
        await db`update chats set pin_id = null where id = ${m.chat_id} and pin_id = ${mid}`;
        const [gone] = await db`delete from messages where id = ${mid} returning img, jl, audio`;
        if (gone && gone.audio) { const A = typeof gone.audio === 'string' ? JSON.parse(gone.audio) : gone.audio, k = keyOfUrl(A.u); if (k) await r2DeleteKey(k).catch(() => {}); }
        // xabar o'chsa, rasmi ham R2'dan o'chadi (havola tarqalgan bo'lsa ham endi ochilmaydi)
        if (gone && gone.img) await r2DeleteUrl(gone.img);
        { const J = gone && jlOf(gone.jl); if (J && !(J.pid && (await db`select 1 from posts where id = ${Number(J.pid)}`).length)) for (const x of [J.ia, J.ib]) if (x) await r2DeleteUrl(x).catch(() => {}); }
        await chatBump(db, res, Number(m.chat_id));
        return send(res, 200, { ok: true });
      }
      case 'react': {
        const mid = idOf(b.msg, 'm'), emoji = String(b.emoji || ''); if (!mid || !REACTS.includes(emoji)) return bad(res, 'reaksiya');
        const [m] = await db`select m.id, m.chat_id from messages m join chat_members a on a.chat_id = m.chat_id and a.user_id = ${uid} and a.status = 'member' where m.id = ${mid}`;
        if (!m) return send(res, 403, { error: 'forbidden' });
        await chatBump(db, res, Number(m.chat_id));
        // ✦ Lahzam+: bitta xabarga 3 tagacha reaksiya; oddiy foydalanuvchi — 1 ta (boshqasini bossa almashadi)
        const del = await db`delete from reactions where message_id = ${mid} and user_id = ${uid} and emoji = ${emoji} returning emoji`;
        if (!del.length) {
          if (isStar(me)) { const [{ n }] = await db`select count(*)::int as n from reactions where message_id = ${mid} and user_id = ${uid}`; if (n >= 3) return bad(res, 'Bitta xabarga ko‘pi bilan 3 ta reaksiya'); }
          else await db`delete from reactions where message_id = ${mid} and user_id = ${uid}`;
          await db`insert into reactions (message_id, user_id, emoji) values (${mid}, ${uid}, ${emoji}) on conflict do nothing`;
        }
        return send(res, 200, { ok: true });
      }
      case 'pvote': {
        const pid = idOf(b.post, 'p'), opt = Number(b.opt);
        const [p] = pid ? await db`select poll from posts where id = ${pid} and poll is not null and not is_hidden` : [];
        if (!p) return bad(res, 'So‘rovnoma topilmadi', 404);
        const P = typeof p.poll === 'string' ? JSON.parse(p.poll) : p.poll;
        if (!Number.isInteger(opt) || opt < 0 || opt >= P.opts.length) return bad(res, 'variant');
        const del = await db`delete from post_votes where post_id = ${pid} and user_id = ${uid} and opt = ${opt} returning opt`;
        if (!del.length) await db`insert into post_votes (post_id, user_id, opt) values (${pid}, ${uid}, ${opt}) on conflict (post_id, user_id) do update set opt = excluded.opt`;
        return send(res, 200, { ok: true });
      }
      case 'tagfollow': {
        const tg = String(b.tag || '').toLowerCase().replace(/^#/, '').slice(0, 30);
        if (!/^[\p{L}0-9_]{2,30}$/u.test(tg)) return bad(res, 'Teg noto‘g‘ri');
        const cur = (me.tags || []).map(String), has = cur.includes(tg);
        if (!has && cur.length >= 30) return bad(res, 'Ko‘pi bilan 30 ta teg kuzatish mumkin');
        const next = has ? cur.filter(x => x !== tg) : [...cur, tg];
        await db`update users set tags = ${next}::text[] where id = ${uid}`;
        return send(res, 200, { ok: true, tags: next });
      }
      case 'mute': {
        const cid = idOf(b.chat, 'c'); if (!cid) return bad(res, 'chat');
        await db`update chat_members set muted = ${!!b.on} where chat_id = ${cid} and user_id = ${uid}`;
        res._ubump = [uid]; return send(res, 200, { ok: true });
      }
      case 'vote': {
        const mid = idOf(b.msg, 'm'), opt = Number(b.opt);
        const [m] = await db`select m.poll, m.chat_id from messages m join chat_members a on a.chat_id = m.chat_id and a.user_id = ${uid} and a.status = 'member' where m.id = ${mid} and m.poll is not null`;
        if (!m) return send(res, 403, { error: 'forbidden' });
        await chatBump(db, res, Number(m.chat_id));
        const P = typeof m.poll === 'string' ? JSON.parse(m.poll) : m.poll;
        if (!Number.isInteger(opt) || opt < 0 || opt >= P.opts.length) return bad(res, 'variant');
        const del = await db`delete from poll_votes where message_id = ${mid} and user_id = ${uid} and opt = ${opt} returning opt`;
        if (!del.length) await db`insert into poll_votes (message_id, user_id, opt) values (${mid}, ${uid}, ${opt}) on conflict (message_id, user_id) do update set opt = excluded.opt`;
        return send(res, 200, { ok: true });
      }
      case 'pin': {
        const cid = idOf(b.chat, 'c'); const c = cid && await chatOf(db, cid, uid);
        if (!isMember(c) || (c.kind === 'group' && !gAdm(c, uid) && !admin)) return send(res, 403, { error: 'forbidden', message: 'Faqat guruh admini qadaydi' });
        const mid = b.msg ? idOf(b.msg, 'm') : null;
        if (mid) { const [m] = await db`select 1 from messages where id = ${mid} and chat_id = ${cid}`; if (!m) return bad(res, 'msg'); }
        await db`update chats set pin_id = ${mid} where id = ${cid}`;
        await chatBump(db, res, cid);
        return send(res, 200, { ok: true });
      }
      case 'read': {
        const cid = idOf(b.chat, 'c'); if (!cid) return bad(res, 'chat');
        const rd = await db`update chat_members set last_read = now() where chat_id = ${cid} and user_id = ${uid} and status = 'member' returning (select kind from chats where id = ${cid}) as kind`;
        if (rd.length && rd[0].kind === 'dm') await dmReadMark(db, cid, uid);
        await chatBump(db, res, cid);
        return send(res, 200, { ok: true });
      }
      case 'flappy': {
        const cid = idOf(b.chat, 'c'), score = Number(b.score); const c = cid && await chatOf(db, cid, uid);
        if (!isMember(c) || !Number.isInteger(score) || score < 1 || score > 999) return bad(res, 'score');
        const up = await db`update chats set flappy_score = ${score}, flappy_user = ${uid} where id = ${cid} and coalesce(flappy_score, 0) < ${score} returning id`;
        if (up.length) {
          await db`insert into messages (chat_id, user_id, body, is_sys) values (${cid}, null, ${'@' + me.username + ' dan rekord ' + score + ' ta!'}, true)`;
        }
        if (up.length) await chatBump(db, res, cid); else res._noBump = true;
        return send(res, 200, { ok: true, record: up.length > 0 });
      }
      case '2048': {
        const cid = idOf(b.chat, 'c'), score = Number(b.score); const c = cid && await chatOf(db, cid, uid);
        if (!isMember(c) || !Number.isInteger(score) || score < 4 || score > 9999999) return bad(res, 'score');
        const up = await db`update chats set g2048_score = ${score}, g2048_user = ${uid} where id = ${cid} and coalesce(g2048_score, 0) < ${score} returning id`;
        if (up.length) await db`insert into messages (chat_id, user_id, body, is_sys) values (${cid}, null, ${'🔢 @' + me.username + ' 2048 rekordi: ' + score + ' ochko!'}, true)`;
        if (up.length) await chatBump(db, res, cid); else res._noBump = true;
        return send(res, 200, { ok: true, record: up.length > 0 });
      }
      case 'mines': {
        const cid = idOf(b.chat, 'c'), score = Number(b.score); const c = cid && await chatOf(db, cid, uid);
        if (!isMember(c) || !Number.isInteger(score) || score < 1 || score > 1000) return bad(res, 'score');
        const up = await db`update chats set mines_score = ${score}, mines_user = ${uid} where id = ${cid} and coalesce(mines_score, 0) < ${score} returning id`;
        if (up.length) await db`insert into messages (chat_id, user_id, body, is_sys) values (${cid}, null, ${'💣 @' + me.username + ' Mina rekordi: ' + score + ' ochko!'}, true)`;
        if (up.length) await chatBump(db, res, cid); else res._noBump = true;
        return send(res, 200, { ok: true, record: up.length > 0 });
      }
      /* ---------- O'yinlar reytingi (har o'yinchiga o'yin boshiga ko'pi bilan 3 qator: umrbod, bu hafta, o'tgan hafta) ---------- */
      /* ---------- 📸 Lahza vaqti ---------- */
      case 'lvpost': {
        const d = lvDay(), at = lvAt(d), nowT = Date.now();
        if (nowT < at) return send(res, 400, { error: 'early', message: 'Lahza vaqti hali kelmadi. Bildirishnomani kuting 📸' });
        if (typeof b.img !== 'string' || b.img.length > 400000 || !IMG_RE.test(b.img)) return bad(res, 'Rasm juda katta yoki noto‘g‘ri');
        const [had] = await db`select id, img, retaken, late_min from lv_posts where day = ${d}::date and user_id = ${uid}`;
        if (had && b.retake) { // ✦ Lahzam+: 2 daqiqalik oynada bir marta qayta olish
          if (!isStar(me)) return send(res, 403, { error: 'star', message: 'Qayta olish ✦ Lahzam+ a’zolari uchun' });
          if (had.retaken) return bad(res, 'Bugun allaqachon qayta oldingiz');
          if (nowT - at > LV_WIN) return bad(res, 'Qayta olish faqat 2 daqiqalik oynada mumkin');
          const nimg = (await r2PutDataUrl(b.img, 'lv').catch(() => null)) || b.img;
          await db`update lv_posts set img = ${nimg}, caption = ${clean(str(b.cap, LV_CAP_MAX(me))).trim() || null}, retaken = true where id = ${had.id}`;
          if (had.img && had.img !== nimg) await r2DeleteUrl(had.img).catch(() => {});
          return send(res, 200, { ok: true, late: 0 });
        }
        if (had) return send(res, 409, { error: 'dup', message: 'Bugun allaqachon joyladingiz' });
        const cap = clean(str(b.cap, LV_CAP_MAX(me))).trim() || null, late = nowT - at <= LV_WIN ? 0 : Math.ceil((nowT - at) / 60e3); // signaldan necha daqiqa keyin
        const img = (await r2PutDataUrl(b.img, 'lv').catch(() => null)) || b.img;
        const [ins] = await db`insert into lv_posts (day, user_id, img, caption, late_min) values (${d}::date, ${uid}, ${img}, ${cap}, ${late}) on conflict (day, user_id) do nothing returning id`;
        if (!ins) { if (img !== b.img) await r2DeleteUrl(img).catch(() => {}); return send(res, 409, { error: 'dup', message: 'Bugun allaqachon joyladingiz' }); }
        return send(res, 200, { ok: true, late });
      }
      case 'gphoto': { // 🖼 guruh rasmi: faqat guruh admini (yoki sayt admini)
        const cid = idOf(b.chat, 'c'); if (!cid) return bad(res, 'chat');
        if (!(await rateLimit('gph:' + uid, 10, 600))) return tooMany(res);
        const [c] = await db`select id, admin_id, photo from chats where id = ${cid} and kind = 'group'`; if (!c) return send(res, 404, { error: 'nf' });
        if (!gAdm(await chatOf(db, cid, uid), uid) && !admin) return send(res, 403, { error: 'admin', message: 'Guruh rasmini faqat admin o‘zgartiradi' });
        let photo = null;
        if (b.photo != null) {
          if (typeof b.photo !== 'string' || b.photo.length > 150000 || !IMG_RE.test(b.photo)) return bad(res, 'Rasm juda katta yoki noto‘g‘ri formatda');
          photo = (await r2PutDataUrl(b.photo, 'g').catch(() => null)) || b.photo;
        }
        await db`update chats set photo = ${photo} where id = ${cid}`;
        if (c.photo && /^https:/.test(c.photo)) await r2DeleteUrl(c.photo).catch(() => {});
        return send(res, 200, { ok: true });
      }
      case 'lvlike': { // ❤️ kundalik lahzaga layk: faqat bugun o'zi ham joylagan odam (hammanikini ko'ra oladigan) bosadi
        const id = idOf(b.id, 'v'); if (!id) return bad(res, 'id');
        if (!(await rateLimit('lvl:' + uid, 60, 300))) return tooMany(res);
        const [p] = await db`select id, user_id, day from lv_posts where id = ${id}`; if (!p) return send(res, 404, { error: 'nf', message: 'Lahza topilmadi' });
        const [can] = await db`select 1 from lv_posts where day = ${p.day} and user_id = ${uid}`;
        if (!can && !admin) return send(res, 403, { error: 'lv', message: 'Avval o‘z lahzangizni joylang 📸' });
        const [del] = await db`delete from lv_likes where post_id = ${id} and user_id = ${uid} returning post_id`;
        if (!del) { await db`insert into lv_likes (post_id, user_id) values (${id}, ${uid}) on conflict do nothing`;
          if (Number(p.user_id) !== uid) await notify(db, Number(p.user_id), `@${me.username} lahzangizni yoqtirdi ❤️`, '/l/' + p.id, uid).catch(() => {}); }
        const [{ n }] = await db`select count(*)::int as n from lv_likes where post_id = ${id}`;
        return send(res, 200, { ok: true, liked: !del, n });
      }
      case 'lvdel': {
        const id = idOf(b.id, 'v'); if (!id) return bad(res, 'id');
        const [r] = await db`delete from lv_posts where id = ${id} and (user_id = ${uid} or ${admin}) returning img`;
        if (r) await r2DeleteUrl(r.img).catch(() => {});
        return send(res, 200, { ok: true });
      }
      case 'xobot': { // kompyuterga qarshi X/O g'alabasi: +1 (aldovga qarshi: 4 soniyada 1 ta, kuniga 150 ta)
        // Avval 20 soniya / kuniga 30 ta cheklov tez yutilgan o'yinlarni sanamasdi — o'yindagi va reytingdagi son farq qilardi.
        // Endi umrbod reyting telefondagi jami g'alabalar soniga (w) yetib oladi (bir martada ko'pi bilan +100).
        if (!(await rateLimit('xob:' + uid, 1, 4)) || !(await rateLimit('xobd:' + uid, 150, 86400))) return send(res, 200, { ok: true, counted: false });
        const w = Math.max(0, Math.min(1e6, Math.floor(Number(b.w) || 0)));
        await db`insert into game_best (game, wk, user_id, score) values
          ('xo', date_trunc('week', now() at time zone 'Asia/Tashkent')::date, ${uid}, 1)
          on conflict (game, wk, user_id) do update set score = game_best.score + 1`;
        await db`insert into game_best (game, wk, user_id, score) values ('xo', '2000-01-01', ${uid}, greatest(1, least(${w}, 100)))
          on conflict (game, wk, user_id) do update set score = greatest(game_best.score + 1, least(${w}, game_best.score + 100))`;
        return send(res, 200, { ok: true, counted: true });
      }
      case 'xobotsync': { // bir martalik: avvalgi (qurilmada saqlangan) kompyuterga qarshi g'alabalar umrbod reytingga
        const n = Math.min(100, Math.max(0, Math.floor(Number(b.n) || 0)));
        if (!n || !(await rateLimit('xobsync:' + uid, 1, 315360000))) return send(res, 200, { ok: true, counted: false });
        await db`insert into game_best (game, wk, user_id, score) values ('xo', '2000-01-01', ${uid}, ${n})
          on conflict (game, wk, user_id) do update set score = greatest(game_best.score, excluded.score)`;
        return send(res, 200, { ok: true, counted: true });
      }
      case 'gscore': {
        const MAX = { flappy: 999, tetris: 999999, '2048': 300000, mines: 1000 }, g = String(b.game || ''), sc = Number(b.score);
        if (!MAX[g] || !Number.isInteger(sc) || sc < 1 || sc > MAX[g]) return bad(res, 'score');
        // 🏆 Umrbod 1-o'rindagi odamdan o'tib ketsa — unga bildirishnoma
        const [top] = await db`select user_id, score from game_best where game = ${g} and wk = '2000-01-01' order by score desc, user_id limit 1`;
        if (top && Number(top.user_id) !== uid && sc > Number(top.score)) {
          const GN = { flappy: 'Flappy', tetris: 'Tetris', '2048': '2048', mines: 'Mina' }[g];
          await pushTo(db, [Number(top.user_id)], { title: '🏆 Rekordingiz yangilandi!', body: `@${me.username} ${GN}'da ${sc} ochko bilan sizdan o‘tib ketdi. Qaytarib oling!`, url: '/oyinlar', tag: 'rec' + g }).catch(() => {});
        }
        await db`insert into game_best (game, wk, user_id, score) values
          (${g}, '2000-01-01', ${uid}, ${sc}), (${g}, date_trunc('week', now() at time zone 'Asia/Tashkent')::date, ${uid}, ${sc})
          on conflict (game, wk, user_id) do update set score = greatest(game_best.score, excluded.score)`;
        return send(res, 200, { ok: true });
      }
      case 'lboard': {
        if (Math.random() < 0.03) await db`delete from game_best where wk <> '2000-01-01' and wk < date_trunc('week', now() at time zone 'Asia/Tashkent')::date - 7`;
        const rows = await db`with w as (select date_trunc('week', now() at time zone 'Asia/Tashkent')::date as wk),
          r as (select g.game, g.wk, g.user_id, g.score, row_number() over (partition by g.game, g.wk order by g.score desc, g.user_id) as rn
                from game_best g, w where g.wk in ('2000-01-01', w.wk, w.wk - 7))
          select r.game, case when r.wk = '2000-01-01' then 'all' when r.wk = w.wk then 'week' else 'last' end as k, r.user_id, r.score, r.rn
          from r, w where r.rn <= 3 or r.user_id = ${uid}`;
        return send(res, 200, { ok: true, rows: rows.map(r => ({ g: r.game, k: r.k, u: Number(r.user_id), s: Number(r.score), n: Number(r.rn) })) });
      }
      case 'xoget': {
        // X/O holatini tez olish (faqat shu o'yinlar, butun sync emas)
        const ids = (Array.isArray(b.msgs) ? b.msgs : []).slice(0, 10).map(x => idOf(x, 'm')).filter(Boolean);
        if (!ids.length) return send(res, 200, { ok: true, xo: {} });
        const rows = await db`select m.id, m.xo from messages m join chat_members a on a.chat_id = m.chat_id and a.user_id = ${uid} and a.status = 'member' where m.id = any(${ids}::bigint[]) and m.xo is not null`;
        return send(res, 200, { ok: true, xo: Object.fromEntries(rows.map(r => { const X = typeof r.xo === 'string' ? JSON.parse(r.xo) : r.xo; return ['m' + r.id, { x: Number(X.x), o: X.o == null ? null : Number(X.o), b: X.b, t: X.t, w: X.w }]; })) });
      }
      case 'xomove': {
        // X/O: navbat bilan yurish. Birinchi bo'lib ⭕ bilan yurgan odam raqib bo'ladi
        const mid = idOf(b.msg, 'm'), i = Number(b.cell);
        if (!mid || !Number.isInteger(i) || i < 0 || i > 8) return bad(res, 'cell');
        const [m] = await db`select m.id, m.chat_id, m.xo from messages m join chat_members a on a.chat_id = m.chat_id and a.user_id = ${uid} and a.status = 'member' where m.id = ${mid} and m.xo is not null`;
        if (!m) return bad(res, 'O‘yin topilmadi', 404);
        const G = typeof m.xo === 'string' ? JSON.parse(m.xo) : m.xo;
        if (G.w) return bad(res, 'O‘yin tugagan');
        if (G.b[i] !== '.') return bad(res, 'Bu katak band');
        if (G.t === 'x' && Number(G.x) !== uid) return bad(res, G.o == null && Number(G.x) !== uid ? 'Hozir ❌ ning navbati' : 'Hozir raqibingizning navbati');
        if (G.t === 'o') { if (G.o == null) { if (Number(G.x) === uid) return bad(res, 'Raqib kutilmoqda: boshqa odam ⭕ bilan yursin'); G.o = uid; } else if (Number(G.o) !== uid) return bad(res, 'Hozir raqibingizning navbati'); }
        const old = G.b; G.b = old.slice(0, i) + G.t + old.slice(i + 1);
        const L = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
        const wl = L.find(([a, c2, d]) => G.b[a] !== '.' && G.b[a] === G.b[c2] && G.b[a] === G.b[d]);
        G.w = wl ? G.t : G.b.includes('.') ? null : 'd'; G.t = G.t === 'x' ? 'o' : 'x';
        const up = await db`update messages set xo = ${JSON.stringify(G)}::jsonb where id = ${mid} and xo->>'b' = ${old} returning id`;
        if (!up.length) return bad(res, 'Raqib sizdan oldin yurdi, qayta urinib ko‘ring');
        try {
          if (G.w && G.w !== 'd') await db`insert into game_best (game, wk, user_id, score) values
            ('xo', '2000-01-01', ${uid}, 1), ('xo', date_trunc('week', now() at time zone 'Asia/Tashkent')::date, ${uid}, 1)
            on conflict (game, wk, user_id) do update set score = game_best.score + 1`;
          if (G.w) await db`insert into messages (chat_id, user_id, body, is_sys) values (${m.chat_id}, null, ${G.w === 'd' ? '🤝 X/O: durang!' : (G.w === 'x' ? '❌' : '⭕') + ' @' + me.username + ' X/O o‘yinida yutdi! 🏆'}, true)`;
          else { const nxt = G.t === 'x' ? G.x : G.o; if (nxt) await pushTo(db, [nxt], { title: 'X/O ❌⭕', body: 'Sizning navbatingiz!', url: '/c/c' + m.chat_id, tag: 'xo' + mid }); }
        } catch (e) {}
        if (!G.w) await chatBump(db, res, Number(m.chat_id)); // g'alaba reytingga yoziladi — unda umumiy versiya
        return send(res, 200, { ok: true, xo: G });
      }
      case 'pushsub': {
        const s = b.sub || {}, ep = str(s.endpoint, 800), k = s.keys || {};
        if (!pushHostOk(ep) || !/^[A-Za-z0-9_-]{80,100}$/.test(k.p256dh || '') || !/^[A-Za-z0-9_-]{16,32}$/.test(k.auth || '')) return bad(res, 'sub');
        await db`insert into push_subs (user_id, endpoint, p256dh, auth) values (${uid}, ${ep}, ${k.p256dh}, ${k.auth})
          on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth`;
        await db`delete from push_subs where user_id = ${uid} and id not in (select id from push_subs where user_id = ${uid} order by created_at desc limit 5)`;
        return send(res, 200, { ok: true });
      }
      case 'pushoff': { await db`delete from push_subs where user_id = ${uid} and endpoint = ${str(b.endpoint, 800)}`; return send(res, 200, { ok: true }); }
      case 'typing': return send(res, 200, { ok: true }); // o'chirilgan (eski ilovalar uchun)
      case 'typing_old': {
        const cid = idOf(b.chat, 'c'); if (!cid) return bad(res, 'chat');
        await db`update chat_members set typing_at = ${b.stop ? null : new Date()} where chat_id = ${cid} and user_id = ${uid} and status = 'member'`;
        return send(res, 200, { ok: true });
      }
      case 'saved': {
        const [ex] = await db`select c.id from chats c where c.kind = 'dm' and exists(select 1 from chat_members a where a.chat_id = c.id and a.user_id = ${uid})
          and (select count(*) from chat_members z where z.chat_id = c.id) = 1 limit 1`;
        if (ex) return send(res, 200, { ok: true, chat: 'c' + ex.id });
        const [c] = await db`insert into chats (kind) values ('dm') returning id`;
        await db`insert into chat_members (chat_id, user_id, status) values (${c.id}, ${uid}, 'member')`;
        return send(res, 200, { ok: true, chat: 'c' + c.id });
      }
      case 'msearch': {
        const cid = idOf(b.chat, 'c'), q = str(b.q, 100); const c = cid && await chatOf(db, cid, uid);
        if (!isMember(c) || q.length < 2) return send(res, 200, { ok: true, list: [] });
        const like = '%' + q.replace(/[\\%_]/g, m => '\\' + m) + '%';
        const rows = await db`select id, user_id, body, created_at from messages where chat_id = ${cid} and not is_sys and not is_game and (created_at <= now() or user_id = ${uid}) and body ilike ${like} order by created_at desc limit 60`;
        return send(res, 200, { ok: true, list: rows.map(r => ({ id: 'm' + r.id, uid: Number(r.user_id), text: r.body, t: new Date(r.created_at).getTime() })) });
      }
      case 'mctx': {
        const cid = idOf(b.chat, 'c'), mid = idOf(b.msg, 'm'); const c = cid && await chatOf(db, cid, uid);
        if (!isMember(c) || !mid) return bad(res, 'msg');
        const [at] = await db`select created_at from messages where id = ${mid} and chat_id = ${cid}`; if (!at) return bad(res, 'Xabar topilmadi', 404);
        const [before, after] = await Promise.all([
          db`select id, user_id, body, created_at, img is not null as has_img from messages where chat_id = ${cid} and created_at < ${at.created_at} and not is_sys order by created_at desc limit 12`,
          db`select id, user_id, body, created_at, img is not null as has_img from messages where chat_id = ${cid} and created_at >= ${at.created_at} and not is_sys order by created_at limit 13`]);
        const rows = [...before.reverse(), ...after];
        return send(res, 200, { ok: true, list: rows.map(r => ({ id: 'm' + r.id, uid: Number(r.user_id), text: r.body, img: r.has_img || undefined, t: new Date(r.created_at).getTime() })) });
      }
      case 'tstart': {
        // 🏁 Guruhda o'yin turniri: belgilangan vaqt ichida eng ko'p ochko yiqqan g'olib
        const cid = idOf(b.chat, 'c'), game = String(b.game || ''), mins = Number(b.mins); const c = cid && await chatOf(db, cid, uid);
        if (!isMember(c) || c.kind !== 'group') return bad(res, 'Turnir faqat guruhlarda');
        if (!['flappy', 'tetris', '2048', 'mines'].includes(game) || ![5, 10, 30, 60].includes(mins)) return bad(res, 'O‘yin yoki vaqt noto‘g‘ri');
        const [act] = await db`select id from tournaments where chat_id = ${cid} and not done and ends_at > now() limit 1`;
        if (act) return bad(res, 'Bu guruhda turnir allaqachon ketyapti');
        const [tn] = await db`insert into tournaments (chat_id, game, ends_at, created_by) values (${cid}, ${game}, now() + make_interval(mins => ${mins}), ${uid}) returning id`;
        const gname = { flappy: 'Flappy', tetris: 'Tetris', '2048': '2048', mines: 'Mina' }[game];
        await db`insert into messages (chat_id, user_id, body, is_sys) values (${cid}, null, ${'🏁 @' + me.username + ' ' + gname + ' turnirini boshladi! ' + mins + ' daqiqa ichida eng ko‘p ochko yiqqan g‘olib bo‘ladi'}, true)`;
        const others = await db`select user_id from chat_members where chat_id = ${cid} and status = 'member' and user_id <> ${uid}`;
        if (others.length) await pushTo(db, others.map(o => o.user_id), { title: c.name, body: `🏁 ${gname} turniri boshlandi! ${mins} daqiqa`, url: '/c/c' + cid, tag: 't' + tn.id });
        return send(res, 200, { ok: true, id: Number(tn.id) });
      }
      case 'tscore': {
        const tid = Number(b.tid), score = Number(b.score); if (!Number.isSafeInteger(tid) || !Number.isInteger(score) || score < 1 || score > 9999999) return bad(res, 'score');
        const [tn] = await db`select t.id from tournaments t join chat_members m on m.chat_id = t.chat_id and m.user_id = ${uid} and m.status = 'member' where t.id = ${tid} and not t.done and t.ends_at > now()`;
        if (!tn) return bad(res, 'Turnir tugagan');
        await db`insert into tourney_scores (tid, user_id, score) values (${tid}, ${uid}, ${score}) on conflict (tid, user_id) do update set score = greatest(tourney_scores.score, excluded.score)`;
        return send(res, 200, { ok: true });
      }
      case 'tetris': {
        const cid = idOf(b.chat, 'c'), score = Number(b.score); const c = cid && await chatOf(db, cid, uid);
        if (!isMember(c) || !Number.isInteger(score) || score < 1 || score > 999999) return bad(res, 'score');
        const up = await db`update chats set tetris_score = ${score}, tetris_user = ${uid} where id = ${cid} and coalesce(tetris_score, 0) < ${score} returning id`;
        if (up.length) await db`insert into messages (chat_id, user_id, body, is_sys) values (${cid}, null, ${'🧱 @' + me.username + ' Tetris rekordi: ' + score + ' ochko!'}, true)`;
        if (up.length) await chatBump(db, res, cid); else res._noBump = true;
        return send(res, 200, { ok: true, record: up.length > 0 });
      }
      /* ---------- Kun savoli ---------- */
      case 'qans': {
        const body = clean(str(b.text, 200)).trim();
        if (body.length < 2) return bad(res, 'Javob juda qisqa');
        await db`insert into daily_answers (user_id, body) values (${uid}, ${body})
                 on conflict (day, user_id) do update set body = excluded.body, created_at = now()`;
        // 🔥 seriya: kecha ham javob bergan bo'lsa +1, bugun allaqachon bo'lsa o'zgarmaydi, aks holda 1 dan
        const [o] = await db`select streak_day = (now() at time zone 'Asia/Tashkent')::date as today, coalesce(streak_day >= (now() at time zone 'Asia/Tashkent')::date - 3, false) as kept, streak as best0 from users where id = ${uid}`;
        const [sk] = await db`update users set streak = case when streak_day = (now() at time zone 'Asia/Tashkent')::date then streak
            when streak_day >= (now() at time zone 'Asia/Tashkent')::date - 3 then streak + 1 else 1 end, /* 🔥 2 kungacha o'tkazib yuborsa ham seriya saqlanadi; 3 kun kirmasa — 0 */
          streak_day = (now() at time zone 'Asia/Tashkent')::date where id = ${uid} returning streak`;
        // 👯 Juftlik seriyalari: sherigim ham bugun javob bergan bo'lsa — umumiy olov +1 (3 kunlik qoida bilan)
        const duos = await db`update duo_streaks d set streak = case when d.day >= (now() at time zone 'Asia/Tashkent')::date - 3 then d.streak + 1 else 1 end, day = (now() at time zone 'Asia/Tashkent')::date
          where d.status = 'active' and (d.a = ${uid} or d.b = ${uid}) and d.day is distinct from (now() at time zone 'Asia/Tashkent')::date
          and exists (select 1 from daily_answers x where x.day = (now() at time zone 'Asia/Tashkent')::date and x.user_id = case when d.a = ${uid} then d.b else d.a end)
          returning case when d.a = ${uid} then d.b else d.a end as other, d.streak`.catch(() => []);
        if (duos.length) res._ubump = [uid, ...duos.map(x => Number(x.other))];
        else res._ubump = [uid];
        return send(res, 200, { ok: true, streak: sk ? sk.streak : 1, up: !(o && o.today), lost: !!(o && !o.today && !o.kept && o.best0 > 1) ? o.best0 : 0, duos: duos.map(x => ({ u: Number(x.other), sk: x.streak })) });
      }
      case 'maint': { // 🛠 Texnik rejim: faqat admin yoqadi/o'chiradi
        if (!admin) return send(res, 403, { error: 'forbidden' });
        const v = b.on ? (clean(str(b.text, 200)).trim() || 'Sayt yangilanmoqda. Tez orada qaytamiz!') : null;
        if (v) await db`insert into app_flags (key, value) values ('maint', ${v}) on conflict (key) do update set value = excluded.value, updated_at = now()`;
        else await db`delete from app_flags where key = 'maint'`;
        await cset('maint', { v }, 60);
        await db`insert into admin_log (admin_id, action, note) values (${uid}, ${v ? 'maint_on' : 'maint_off'}, ${v})`.catch(() => {});
        return send(res, 200, { ok: true, maint: v });
      }
      case 'qset': {
        if (!admin) return send(res, 403, { error: 'forbidden' });
        const q = clean(str(b.text, 160)).trim();
        if (!q) { await db`delete from daily_q where day = (now() at time zone 'Asia/Tashkent')::date`; return send(res, 200, { ok: true }); }
        if (q.length < 5) return bad(res, 'Savol juda qisqa');
        // savol o'zgarsa — bugungi eski javoblar (va ularning layklari) o'chadi; seriyalar saqlanadi
        const [old] = await db`select body from daily_q where day = (now() at time zone 'Asia/Tashkent')::date`;
        await db`insert into daily_q (day, body) values ((now() at time zone 'Asia/Tashkent')::date, ${q}) on conflict (day) do update set body = excluded.body`;
        let cleared = 0;
        if (!old || old.body !== q) { /* avtomatik savol (bazada yozuvi yo'q) o'zgartirilganda ham eski javoblar o'chadi */ const del = await db`delete from daily_answers where day = (now() at time zone 'Asia/Tashkent')::date returning id`; cleared = del.length; }
        return send(res, 200, { ok: true, cleared });
      }
      case 'qdel': { await db`delete from daily_answers where id = ${idOf(b.id, 'q')} and user_id = ${uid}`; return send(res, 200, { ok: true }); }
      case 'qlike': {
        const id = idOf(b.id, 'q'); if (!id) return bad(res, 'id');
        const del = await db`delete from daily_likes where answer_id = ${id} and user_id = ${uid} returning answer_id`;
        if (!del.length) {
          const ins = await db`insert into daily_likes (answer_id, user_id) select ${id}, ${uid} where exists(select 1 from daily_answers where id = ${id}) on conflict do nothing returning answer_id`;
          if (ins.length) {
            // bildirishnoma javobdan OLDIN yuboriladi (Vercel javobdan keyin funksiyani to'xtatishi mumkin)
            const [a] = await db`select user_id, body from daily_answers where id = ${id}`;
            if (a) await notify(db, Number(a.user_id), `❤️ ${me.name || '@' + me.username} Kun savolidagi javobingizni yoqtirdi: “${String(a.body).slice(0, 60)}”`, '/', uid).catch(() => {});
          }
        }
        return send(res, 200, { ok: true });
      }
      case 'lvarch': { // 🗓 Lahza arxivi: faqat o'zimniki, faqat bosilganda (sync'da emas)
        const rows = await db`select id, day::text as day, case when img like 'https://%' then img end as img, caption, late_min, (select count(*)::int from lv_likes l where l.post_id = lv_posts.id) as likes from lv_posts where user_id = ${uid} and day > (now() at time zone 'Asia/Tashkent')::date - 400 order by day desc limit 400`;
        const pub = u => u ? String(u).replace(/^https:\/\/pub-[a-z0-9]+\.r2\.dev\//, 'https://img.lahzam.uz/') : u;
        return send(res, 200, { ok: true, list: rows.filter(r => /^https:/.test(r.img || '')).map(r => ({ id: Number(r.id), d: r.day, img: pub(r.img), cap: r.caption || undefined, late: r.late_min || undefined, likes: r.likes || undefined })) });
      }
      case 'boost': { // ✦ Lahzam+: postni 1 soat Ochiq maydon tepasiga chiqarish — kuniga bir marta
        if (!isStar(me)) return send(res, 403, { error: 'star', message: 'Boost ✦ Lahzam+ a’zolari uchun' });
        const id = idOf(b.id, 'p'); if (!id) return bad(res, 'post');
        const up = await db`update users set boost_day = (now() at time zone 'Asia/Tashkent')::date where id = ${uid} and (boost_day is null or boost_day < (now() at time zone 'Asia/Tashkent')::date) returning id`;
        if (!up.length) return bad(res, 'Bugun boost ishlatgansiz. Ertaga yana 🚀');
        const ok = await db`update posts set boost_until = now() + interval '1 hour' where id = ${id} and user_id = ${uid} and not is_hidden and not is_lahza and created_at <= now() returning id`;
        if (!ok.length) { await db`update users set boost_day = null where id = ${uid}`; return bad(res, 'Bu postni boost qilib bo‘lmaydi'); }
        return send(res, 200, { ok: true });
      }
      case 'vanish': { // ✦ Lahzam+: shaxsiy chatda 24 soatda yo'qoladigan xabarlar
        const id = idOf(b.chat, 'c'); const c = id && await chatOf(db, id, uid);
        if (!c || c.kind !== 'dm' || !isMember(c)) return bad(res, 'Faqat shaxsiy chatda');
        if (!isStar(me)) return send(res, 403, { error: 'star', message: 'Yo‘qoladigan xabarlar ✦ Lahzam+ a’zolari uchun' });
        const on = !!b.on;
        await db`update chats set vanish = ${on} where id = ${id}`;
        await db`insert into messages (chat_id, user_id, body, is_sys) values (${id}, null, ${on ? `⏳ @${me.username} yo‘qoladigan xabarlarni yoqdi: yangi xabarlar 24 soatdan keyin o‘chadi` : `@${me.username} yo‘qoladigan xabarlarni o‘chirdi`}, true)`;
        return send(res, 200, { ok: true });
      }
      case 'gifts': { // 🎁 do'kon (sotilganlar soni) yoki bir odamning sovg'alari — faqat bosilganda, sync'da emas
        const who = idOf(b.uid);
        const [sold, list] = await Promise.all([
          db`select kind, count(*)::int as n from gifts group by kind`,
          who ? db`select g.id, g.kind, g.model, g.serial, g.sends, g.cx, g.cy, g.created_at, g.updated_at, gu.username as giver from gifts g left join users gu on gu.id = g.giver_id where g.owner_id = ${who} order by g.pos nulls first, g.updated_at desc limit 60` : []]);
        return send(res, 200, { ok: true, sold: Object.fromEntries(sold.map(x => [x.kind, x.n])), list: list.map(x => ({ id: Number(x.id), k: x.kind, cx: x.cx == null ? undefined : x.cx, cy: x.cy == null ? undefined : x.cy, m: x.model || undefined, s: x.serial, sends: x.sends, giver: x.giver || undefined, t: new Date(x.updated_at).getTime() })) });
      }
      case 'giftseen': { // 🎁 "yangi sovg'a" oynasi ko'rildi
        res._ubump = [uid]; await db`update users set gift_new = null where id = ${uid}`; return send(res, 200, { ok: true });
      }
      case 'giftpos': { // 📍 muqovadagi sovg'aning joyi (faqat o'z sovg'asi)
        const id = idOf(b.id), x = Math.max(-260, Math.min(260, Math.round(+b.x || 0))), y = Math.max(0, Math.min(320, Math.round(+b.y || 0)));
        if (!id) return bad(res, 'Sovg‘a');
        await db`update gifts set cx = ${x}, cy = ${y} where id = ${id} and owner_id = ${uid}`;
        return send(res, 200, { ok: true });
      }
      case 'giftorder': { // 🎁 profil muqovasidagi sovg'alar tartibi (faqat o'zinikini)
        const ids = Array.isArray(b.ids) ? b.ids.slice(0, 60).map(x => idOf(x)).filter(Boolean) : [];
        if (!ids.length) return bad(res, 'Bo‘sh');
        await db`update gifts g set pos = x.ord from unnest(${ids}::bigint[]) with ordinality as x(id, ord) where g.id = x.id and g.owner_id = ${uid}`;
        return send(res, 200, { ok: true });
      }
      case 'giftsend': { // 🎁 do'stga jo'natish: jami 3 marta, keyin oxirgi egasida qoladi
        const id = idOf(b.id), to = str(b.to, 30).replace(/^@/, '').toLowerCase();
        if (!id || !to) return bad(res, 'Kimga?');
        const [t] = await db`select id, username from users where username = ${to} and not is_blocked and not is_system`;
        if (!t) return bad(res, 'Bunday foydalanuvchi topilmadi');
        if (Number(t.id) === uid) return bad(res, 'O‘zingizga jo‘nata olmaysiz');
        const up = await db`update gifts set owner_id = ${t.id}, giver_id = ${uid}, sends = sends + 1, pos = null, cx = null, cy = null, updated_at = now() where id = ${id} and owner_id = ${uid} and sends < ${GIFT_SENDS} and kind not in ('ferz', 'xlop') returning kind, serial, sends`;
        if (!up.length) return bad(res, 'Bu sovg‘ani jo‘natib bo‘lmaydi');
        const g = GIFTS[up[0].kind];
        await notify(db, Number(t.id), `🎁 @${me.username} sizga ${g ? g.n : 'sovg‘a'} #${up[0].serial} sovg‘a qildi!`, '/@' + t.username, uid).catch(() => {});
        return send(res, 200, { ok: true, sends: up[0].sends });
      }
      case 'giftgive': { // 🛠 admin: to'lovdan keyin sovg'ani beradi
        if (!admin) return send(res, 403, { error: 'admin', message: 'Faqat admin' });
        const k = str(b.kind, 20), g = GIFTS[k]; if (!g) return bad(res, 'Sovg‘a turi');
        const model = g.models ? (g.models.includes(b.model) ? b.model : g.models[0]) : '';
        const to = str(b.to, 30).replace(/^@/, '').toLowerCase();
        const [t] = await db`select id, username, email, star_until from users where username = ${to} and not is_system`;
        if (!t) return bad(res, 'Bunday foydalanuvchi topilmadi');
        const [c] = await db`select count(*)::int as n, coalesce(max(serial), 0)::int as mx from gifts where kind = ${k}`;
        if (c.n >= g.total) return bad(res, 'Bu sovg‘a tugagan');
        const price = giftPrice(k, c.n, isStar(t));
        const [ins] = await db`insert into gifts (kind, model, serial, owner_id, price) values (${k}, ${model}, ${c.mx + 1}, ${t.id}, ${price}) returning id, serial`;
        await notify(db, Number(t.id), `🎁 ${g.n} #${ins.serial} profilingizga qo‘shildi!`, '/@' + t.username, uid).catch(() => {});
        return send(res, 200, { ok: true, serial: ins.serial, price });
      }
      case 'giftrevoke': { // 🛠 admin: xato berilgan sovg'ani qaytarib olish
        if (!admin) return send(res, 403, { error: 'admin', message: 'Faqat admin' });
        const id = idOf(b.id); if (!id) return bad(res, 'id');
        await db`delete from gifts where id = ${id}`;
        return send(res, 200, { ok: true });
      }
      default: return bad(res, 'Noma’lum amal');
    }
  } catch (e) {
    console.error('act', eb.t, e && (e.stack || e.message));
    if (!res.headersSent) send(res, 500, { error: 'server', message: 'Serverda xato, qayta urinib ko‘ring' });
    // 🧾 xatoni yozib qo'yamiz (qaysi amal, nima xato) — keyin tuzatish uchun. 7 kundan eskisi o'chadi
    try { const db2 = sql(); await db2`insert into api_errors (act, user_id, msg) values (${String(eb.t || '').slice(0, 30)}, ${euid}, ${String((e && (e.message || e)) || '').slice(0, 500)})`; await db2`delete from api_errors where at < now() - interval '7 days'`; } catch (er) {}
  }
}
