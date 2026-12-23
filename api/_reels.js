// 🎬 Reels: qisqa videolar. Videolar Cloudflare R2'da (img.lahzam.uz CDN orqali), bazada faqat kichik qatorlar.
// Reels sync'ga kirmaydi — faqat Reels ochilganda sahifalab olinadi (Neon tejaladi).
import { randomBytes } from 'node:crypto';
import { isStar, rateLimit, send, OWNER_EMAIL } from './_lib.js';
import { r2Ready, r2PresignPut, r2PublicUrl, r2Head, r2DeleteKey, r2EnsureCors, r2PutDataUrl, r2DeleteUrl, r2List } from './_r2.js';
import { cget, cset, cdel } from './_cache.js';
import { clean } from './_clean.js';

export const REEL_ACTS = ['rclike', 'rleft', 'rup', 'rpost', 'rfeed', 'rget', 'rlike', 'rview', 'rcmts', 'rcmt', 'rcdel', 'rreport', 'rhide', 'rdel', 'rmod', 'ruser', 'rwipe', 'rscan', 'rpurge'];
const LIMIT_FREE = 2, LIMIT_PLUS = 10, MAX_BYTES = 40 * 1024 * 1024, MAX_DUR = 61;
const TYPES = { 'video/mp4': 'mp4', 'video/webm': 'webm' };
const PUB = u => u ? String(u).replace(/^https:\/\/pub-[a-z0-9]+\.r2\.dev\//, 'https://img.lahzam.uz/') : u;
const keyOf = url => { const m = /^https:\/\/[^/]+\/(.+)$/.exec(url || ''); return m ? m[1] : null; };
const idOf = v => { const n = Number(String(v ?? '').replace('r', '')); return Number.isSafeInteger(n) && n > 0 ? n : null; };
const bad = (res, message, status = 400) => send(res, status, { error: 'bad', message });
const todayCount = async (db, uid) => (await db`select count(*)::int as n from reels where user_id = ${uid} and created_at >= (date_trunc('day', now() at time zone 'Asia/Tashkent') at time zone 'Asia/Tashkent')`)[0].n;
const row = (r, uid) => ({ id: Number(r.id), uid: Number(r.user_id), un: r.username, nm: r.name, ph: PUB(r.photo && /^https:/.test(r.photo) ? r.photo : null) || undefined, st: r.star || undefined,
  url: PUB(r.url), poster: PUB(r.poster) || undefined, dur: r.dur, w: r.w || undefined, h: r.h || undefined, cap: r.caption || '', likes: r.likes, cmts: r.cmts, views: r.views,
  liked: r.liked || undefined, t: new Date(r.created_at).getTime(), hid: r.is_hidden || undefined, rep: r.reps || undefined, mine: Number(r.user_id) === uid || undefined });

// 🐘 Neon tejash: lenta, bitta reel va izohlar Vercel keshida turadi. Kimdir reel qo'shsa/o'chirsa/yashirsa — versiya yangilanadi.
// "Men layk bosganmanmi" bazadan so'ralmaydi — telefon o'zi eslab qoladi. Shunda 100 kishi Reels ochsa ham Neon bir marta uyg'onadi.
const rnd = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
async function fver() { const v = await cget('rfv'); if (typeof v === 'string') return v; const n = rnd(); await cset('rfv', n, 30 * 86400); return n; }
const fbump = () => cset('rfv', rnd(), 30 * 86400);
// 🗑 o'chirilgan/yashirilgan reellar ro'yxati (keshda, bazasiz): telefonlar o'zida saqlab qo'yganini ham darhol olib tashlaydi
async function gone(id, add = true) { const g = (await cget('rgone')) || []; const n = g.filter(x => x !== id); if (add) n.push(id); await cset('rgone', n.slice(-500), 30 * 86400); }
export async function reelAct(t, { db, me, uid, b, res, admin, notify }) {
  res._noBump = true; // reels sync'ga kirmaydi: boshqalarning telefoni behuda to'liq sync qilmasin
  switch (t) {
    case 'rleft': { const lim = isStar(me) ? LIMIT_PLUS : LIMIT_FREE; return send(res, 200, { ok: true, left: Math.max(0, lim - (await todayCount(db, uid))), lim }); }
    case 'rup': { // 1) yuklashga ruxsat: imzolangan havola (15 daqiqa)
      if (!r2Ready()) return bad(res, 'Video saqlash hali sozlanmagan');
      const lim = isStar(me) ? LIMIT_PLUS : LIMIT_FREE, n = await todayCount(db, uid);
      if (n >= lim) return send(res, 429, { error: 'limit', message: isStar(me) ? `Bugun ${lim} ta reel joyladingiz. Ertaga yana 🙂` : `Bugun ${lim} ta reel joyladingiz. ✦ Lahzam+ bilan kuniga ${LIMIT_PLUS} ta` });
      if (!(await rateLimit('rup:' + uid, 15, 86400))) return send(res, 429, { error: 'rate', message: 'Bugun juda ko‘p urinish bo‘ldi' });
      const type = String(b.type || ''), size = Number(b.size), dur = Number(b.dur);
      if (!TYPES[type]) return bad(res, 'Video MP4 yoki WebM bo‘lsin');
      if (!(size > 1000 && size <= MAX_BYTES)) return bad(res, 'Video juda katta (40 MB gacha)');
      if (!(dur > 0.5 && dur <= MAX_DUR)) return bad(res, 'Reel 1 daqiqagacha bo‘lsin');
      let cors = await cget('r2cors');
      if (cors == null) { const err = await r2EnsureCors(); cors = err ? 'err:' + err : 'ok'; await cset('r2cors', cors, err ? 600 : 86400 * 30); if (err) console.warn('r2cors', err); }
      const hex = randomBytes(16).toString('hex'), ym = new Date().toISOString().slice(0, 7);
      const key = `r/${uid}/${ym}/${hex}.${TYPES[type]}`;
      return send(res, 200, { ok: true, key, put: r2PresignPut(key, type, size), cors: cors !== 'ok' && admin ? cors : undefined });
    }
    case 'rpost': { // 2) yuklangandan keyin: bazaga yozish
      const key = String(b.key || '');
      if (!new RegExp(`^r/${uid}/\\d{4}-\\d{2}/[0-9a-f]{32}\\.(mp4|webm)$`).test(key)) return bad(res, 'Video topilmadi');
      const lim = isStar(me) ? LIMIT_PLUS : LIMIT_FREE; if ((await todayCount(db, uid)) >= lim) { await r2DeleteKey(key); return send(res, 429, { error: 'limit', message: 'Bugungi limit tugadi' }); }
      const h = await r2Head(key); if (!h || h.size > MAX_BYTES) { if (h) await r2DeleteKey(key); return bad(res, 'Video yuklanmadi, qayta urinib ko‘ring'); }
      const url = r2PublicUrl(key), dup = await db`select id from reels where url = ${url}`; if (dup.length) return send(res, 200, { ok: true, id: Number(dup[0].id) });
      let poster = null; if (typeof b.poster === 'string' && b.poster.length < 300000) poster = await r2PutDataUrl(b.poster, 'rp').catch(() => null);
      const cap = clean(String(b.cap || '').replace(/\r/g, '').trim().slice(0, isStar(me) ? 500 : 200));
      const w = Math.min(4000, Math.max(0, Math.round(Number(b.w) || 0))) || null, hh = Math.min(4000, Math.max(0, Math.round(Number(b.h) || 0))) || null, dur = Math.min(MAX_DUR, Math.max(0, Number(b.dur) || 0));
      const [r] = await db`insert into reels (user_id, url, poster, dur, w, h, caption) values (${uid}, ${url}, ${poster}, ${dur}, ${w}, ${hh}, ${cap}) returning id`;
      await fbump();
      return send(res, 200, { ok: true, id: Number(r.id) });
    }
    case 'rfeed': { // lenta: yangi + mashhur aralash, 6 tadan. Keshdan (2 daqiqa); layklar telefonda
      const off = Math.max(0, Math.min(600, Number(b.off) || 0)), who = b.user ? Number(b.user) : null;
      if (who && !Number.isSafeInteger(who)) return bad(res, 'user');
      const own = who && (who === uid || admin), key = `rf:${await fver()}:${who || 0}:${off}`;
      let list = own ? null : await cget(key);
      if (!Array.isArray(list)) {
        const rows = who ? await db`select r.*, u.username, u.name, u.photo, (u.star_until > now()) as star from reels r join users u on u.id = r.user_id
              where r.user_id = ${who} and (not r.is_hidden or ${own}) order by r.created_at desc limit 12 offset ${off}`
          : await db`select r.*, u.username, u.name, u.photo, (u.star_until > now()) as star from reels r join users u on u.id = r.user_id where not r.is_hidden and not u.is_blocked
              order by (r.likes * 3 + r.cmts * 4 + r.views * 0.2 + 2) / power(extract(epoch from now() - r.created_at) / 3600 + 2, 1.4) desc, r.id desc limit 6 offset ${off}`;
        list = rows.map(r => row(r, 0));
        if (!own) await cset(key, list, 120);
      }
      const gn = await cget('rgone');
      return send(res, 200, { ok: true, list: list.map(x => (x.uid === uid ? { ...x, mine: true } : x)), gone: Array.isArray(gn) && gn.length ? gn : undefined });
    }
    case 'rget': {
      const id = idOf(b.id); if (!id) return bad(res, 'reel');
      let x = await cget(`rg:${await fver()}:${id}`);
      if (!x || x.hid) {
        const [r] = await db`select r.*, u.username, u.name, u.photo, (u.star_until > now()) as star from reels r join users u on u.id = r.user_id where r.id = ${id}`;
        x = r ? row(r, 0) : null; if (x && !x.hid) await cset(`rg:${await fver()}:${id}`, x, 300);
      }
      if (!x || (x.hid && x.uid !== uid && !admin)) return send(res, 404, { error: 'gone', message: 'Reel topilmadi yoki o‘chirilgan' });
      return send(res, 200, { ok: true, reel: x.uid === uid ? { ...x, mine: true } : x });
    }
    case 'rlike': {
      const id = idOf(b.id); if (!id) return bad(res, 'reel');
      if (!(await rateLimit('rlike:' + uid, 120, 60))) return send(res, 429, { error: 'rate' });
      const want = b.on !== false;
      if (want) {
        const ins = await db`insert into reel_likes (reel_id, user_id) select id, ${uid} from reels where id = ${id} on conflict do nothing returning reel_id`;
        if (ins.length) { const [r] = await db`update reels set likes = likes + 1 where id = ${id} returning user_id, likes`;
          if (r && Number(r.user_id) !== uid && [1, 10, 100, 1000].includes(r.likes)) { res._noBump = false; await notify(db, Number(r.user_id), r.likes === 1 ? `@${me.username} reelingizni yoqtirdi ❤️` : `🎬 Reelingiz ${r.likes} ta layk oldi ❤️`, `/r/${id}`, uid); } }
      } else { const del = await db`delete from reel_likes where reel_id = ${id} and user_id = ${uid} returning reel_id`; if (del.length) await db`update reels set likes = greatest(0, likes - 1) where id = ${id}`; }
      const [c] = await db`select likes from reels where id = ${id}`;
      return send(res, 200, { ok: true, likes: c ? c.likes : 0 });
    }
    case 'rview': { // ko'rishlar to'plab yuboriladi
      const ids = (Array.isArray(b.ids) ? b.ids : []).slice(0, 50).map(idOf).filter(Boolean);
      if (ids.length) { const ins = await db`insert into reel_views (reel_id, user_id) select id, ${uid} from reels where id = any(${ids}::bigint[]) and user_id <> ${uid} on conflict do nothing returning reel_id`;
        if (ins.length) await db`update reels set views = views + 1 where id = any(${ins.map(x => Number(x.reel_id))}::bigint[])`; }
      return send(res, 200, { ok: true });
    }
    case 'rcmts': {
      const id = idOf(b.id); if (!id) return bad(res, 'reel');
      const hit = await cget('rc:' + id); if (Array.isArray(hit)) return send(res, 200, { ok: true, list: hit });
      const rows = await db`select c.id, c.user_id, c.body, c.created_at, c.parent_id, c.likes, u.username, u.name, u.photo from reel_cmts c join users u on u.id = c.user_id where c.reel_id = ${id} order by c.id desc limit 300`;
      const list = rows.reverse().map(c => ({ id: Number(c.id), uid: Number(c.user_id), un: c.username, nm: c.name, ph: PUB(c.photo && /^https:/.test(c.photo) ? c.photo : null) || undefined, text: c.body, t: new Date(c.created_at).getTime(), p: c.parent_id ? Number(c.parent_id) : undefined, lk: c.likes || undefined }));
      await cset('rc:' + id, list, 600); return send(res, 200, { ok: true, list });
    }
    case 'rcmt': {
      const id = idOf(b.id), body = clean(String(b.body || '').replace(/\r/g, '').trim().slice(0, 300)); if (!id || !body) return bad(res, 'Izoh bo‘sh');
      if (!(await rateLimit('rcmt:' + uid, 20, 60))) return send(res, 429, { error: 'rate', message: 'Shoshmang 🙂' });
      let par = idOf(b.parent) || null, parUid = null;
      if (par) { const [pc] = await db`select id, user_id, parent_id from reel_cmts where id = ${par} and reel_id = ${id}`; if (!pc) par = null; else { parUid = Number(pc.user_id); if (pc.parent_id) par = Number(pc.parent_id); } } // javobga javob — o'sha ip ichida qoladi
      const ins = await db`insert into reel_cmts (reel_id, user_id, body, parent_id) select id, ${uid}, ${body}, ${par} from reels where id = ${id} and not is_hidden returning id`;
      if (!ins.length) return send(res, 404, { error: 'gone', message: 'Reel topilmadi' });
      const [r] = await db`update reels set cmts = cmts + 1 where id = ${id} returning user_id`; await cdel('rc:' + id);
      if (r && Number(r.user_id) !== uid) { res._noBump = false; await notify(db, Number(r.user_id), `@${me.username} reelingizga izoh yozdi: “${body.slice(0, 60)}”`, `/r/${id}`, uid); }
      if (parUid && parUid !== uid && (!r || parUid !== Number(r.user_id))) { res._noBump = false; await notify(db, parUid, `@${me.username} izohingizga javob berdi: “${body.slice(0, 60)}”`, `/r/${id}`, uid); }
      return send(res, 200, { ok: true, id: Number(ins[0].id) });
    }
    case 'rclike': { // ❤️ izohga layk
      const cid = idOf(b.cid); if (!cid) return bad(res, 'izoh');
      if (!(await rateLimit('rclike:' + uid, 120, 60))) return send(res, 429, { error: 'rate' });
      let rid = null;
      if (b.on !== false) { const ins = await db`insert into reel_cmt_likes (cmt_id, user_id) select id, ${uid} from reel_cmts where id = ${cid} on conflict do nothing returning cmt_id`;
        if (ins.length) { const [c] = await db`update reel_cmts set likes = likes + 1 where id = ${cid} returning reel_id, user_id, likes`; rid = c && Number(c.reel_id);
          if (c && Number(c.user_id) !== uid && [1, 10, 100].includes(c.likes)) { res._noBump = false; await notify(db, Number(c.user_id), `@${me.username} izohingizni yoqtirdi ❤️`, `/r/${rid}`, uid); } } }
      else { const del = await db`delete from reel_cmt_likes where cmt_id = ${cid} and user_id = ${uid} returning cmt_id`; if (del.length) { const [c] = await db`update reel_cmts set likes = greatest(0, likes - 1) where id = ${cid} returning reel_id`; rid = c && Number(c.reel_id); } }
      if (rid) await cdel('rc:' + rid);
      return send(res, 200, { ok: true });
    }
    case 'rcdel': {
      const cid = idOf(b.cid); if (!cid) return bad(res, 'izoh');
      const [kids] = await db`select count(*)::int as n from reel_cmts where parent_id = ${cid}`; // javoblari ham birga o'chadi
      const del = await db`delete from reel_cmts c using reels r where c.id = ${cid} and r.id = c.reel_id and (c.user_id = ${uid} or r.user_id = ${uid} or ${admin}) returning c.reel_id`;
      if (del.length) { await db`update reels set cmts = greatest(0, cmts - ${1 + kids.n}) where id = ${del[0].reel_id}`; await cdel('rc:' + Number(del[0].reel_id)); }
      return send(res, 200, { ok: true });
    }
    case 'rreport': { // 🚩 shikoyat: 3 ta bo'lsa avtomatik yashiriladi, owner'ga darhol xabar
      const id = idOf(b.id); if (!id) return bad(res, 'reel');
      const REASONS = { musiqa: 'Musiqa', '18': 'Behayo kontent', haqorat: 'Haqorat', spam: 'Spam', yolgon: 'Yolg‘on ma’lumot', boshqa: 'Boshqa' }, why = REASONS[b.reason] || 'Boshqa';
      const ins = await db`insert into reel_reports (reel_id, reporter_id, reason) select id, ${uid}, ${why} from reels where id = ${id} and user_id <> ${uid} on conflict do nothing returning reel_id`;
      if (ins.length) {
        const hid = await db`update reels set is_hidden = true where id = ${id} and not is_hidden and (select count(*) from reel_reports where reel_id = ${id}) >= 3 returning id`; if (hid.length) { await fbump(); await gone(id); }
        const [own] = await db`select id from users where lower(email) = ${OWNER_EMAIL} limit 1`;
        const [rr] = await db`select u.username, (select count(*)::int from reel_reports x where x.reel_id = r.id) as n from reels r join users u on u.id = r.user_id where r.id = ${id}`;
        if (own && rr) { res._noBump = false; await notify(db, Number(own.id), `🚩 Reel shikoyati (${why}): @${me.username} → @${rr.username} reeli${rr.n > 1 ? ` · jami ${rr.n} ta` : ''}`, `/r/${id}`, uid); }
      }
      return send(res, 200, { ok: true });
    }
    case 'rhide': {
      if (!admin) return send(res, 403, { error: 'forbidden' });
      const id = idOf(b.id); if (!id) return bad(res, 'reel');
      const [r] = await db`update reels set is_hidden = ${b.hide !== false} where id = ${id} returning is_hidden`;
      if (r && !r.is_hidden) await db`delete from reel_reports where reel_id = ${id}`; await fbump(); if (r) await gone(id, !!r.is_hidden); // tekshirildi — shikoyatlar tozalanadi
      return send(res, 200, { ok: true, hidden: !!(r && r.is_hidden) });
    }
    case 'rdel': {
      const id = idOf(b.id); if (!id) return bad(res, 'reel');
      const [r] = await db`delete from reels where id = ${id} and (user_id = ${uid} or ${admin}) returning url, poster, user_id`;
      if (r) { await fbump(); await gone(id); await r2DeleteKey(keyOf(r.url)); if (r.poster) await r2DeleteUrl(r.poster).catch(() => {});
        if (admin && Number(r.user_id) !== uid) { res._noBump = false; await notify(db, Number(r.user_id), 'Moderator reelingizni o‘chirdi: Lahzam qoidalariga zid (musiqa yoki nomaqbul kontent).', '/qoidalar', uid); } }
      return send(res, 200, { ok: true });
    }
    case 'rmod': { // 🛠 moderatsiya navbati: shikoyat qilingan yoki yashirilgan reellar
      if (!admin) return send(res, 403, { error: 'forbidden' });
      const rows = await db`select r.*, u.username, u.name, u.photo, false as liked, (select count(*)::int from reel_reports x where x.reel_id = r.id) as reps,
          (select string_agg(distinct x.reason, ', ') from reel_reports x where x.reel_id = r.id) as why
        from reels r join users u on u.id = r.user_id where r.is_hidden or exists(select 1 from reel_reports x where x.reel_id = r.id) order by r.created_at desc limit 50`;
      return send(res, 200, { ok: true, list: rows.map(r => ({ ...row(r, uid), why: r.why || undefined })) });
    }
    case 'rwipe': { // 🧹 admin: barcha reellar bazadan o'chadi (izoh, layk, ko'rishlar bilan). Fayllar keyin 'rpurge' bilan bo'laklab o'chiriladi
      if (!admin) return send(res, 403, { error: 'forbidden' });
      if (b.sure !== 'HAMMASI') return bad(res, 'Tasdiqlash kerak');
      const rows = await db`delete from reels returning id`;
      await fbump(); await cset('rgone', rows.map(r => Number(r.id)).slice(-500), 30 * 86400);
      return send(res, 200, { ok: true, n: rows.length });
    }
    case 'rscan': case 'rpurge': { // 🧹 admin: R2'da qolgan reel fayllari (r/ — videolar, rp/ — muqovalar). Bazada reel qolmagan bo'lsagina o'chiradi
      if (!admin) return send(res, 403, { error: 'forbidden' });
      if (!r2Ready()) return bad(res, 'R2 sozlanmagan');
      const [{ n }] = await db`select count(*)::int as n from reels`;
      const [a, c] = await Promise.all([r2List('r/'), r2List('rp/')]);
      const files = [...a.list, ...c.list], more = a.more || c.more, bytes = files.reduce((x, f) => x + f.size, 0);
      if (t === 'rscan') return send(res, 200, { ok: true, reels: n, files: files.length, bytes, more });
      if (n > 0) return bad(res, 'Avval reellarni o‘chiring');
      if (b.sure !== 'HAMMASI') return bad(res, 'Tasdiqlash kerak');
      const part = files.slice(0, 30); // Workers bepul tarifi: bitta so'rovda 50 tagacha tashqi chaqiruv
      let done = 0, freed = 0; for (let i = 0; i < part.length; i += 6) await Promise.all(part.slice(i, i + 6).map(async f => { try { await r2DeleteKey(f.key.startsWith('rp/') ? null : f.key); if (f.key.startsWith('rp/')) await r2DeleteUrl(r2PublicUrl(f.key)); done++; freed += f.size; } catch (e) {} }));
      return send(res, 200, { ok: true, deleted: done, freed, left: files.length - part.length + (more ? 1 : 0), more });
    }
    case 'ruser': { // profildagi reellar soni
      const u = Number(b.user); if (!Number.isSafeInteger(u)) return bad(res, 'user');
      const [c] = await db`select count(*)::int as n from reels where user_id = ${u} and not is_hidden`;
      return send(res, 200, { ok: true, n: c.n });
    }
  }
  return null;
}
