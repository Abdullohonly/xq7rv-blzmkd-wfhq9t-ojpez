// ☁️ Lahzam — Cloudflare Workers kirish nuqtasi
// Statik fayllar (index.html, app.js, rasmlar…) Workers Static Assets'dan bepul va cheksiz beriladi — bu kod ishlamaydi.
// Bu yerga faqat /api/*, /g/* (botlar uchun), /manifest.webmanifest va /apple-touch-icon.png keladi.
// api/ papkadagi kod Vercel (Node) uslubida yozilgan: (req, res) => … — shu yerdagi kichik moslagich uni Workers'ga ulaydi.
import { REQ, closeDb } from '../api/_db.js';
import act from '../api/act.js';
import sync from '../api/sync.js';
import img from '../api/img.js';
import updates from '../api/updates.js';
import aConfig from '../api/auth/config.js';
import aGoogle from '../api/auth/google.js';
import aLogin from '../api/auth/login.js';
import aMe from '../api/auth/me.js';
import aSignup from '../api/auth/signup.js';
import aUsername from '../api/auth/username.js';
import adm2fa from '../api/admin/2fa.js';
import admUsers from '../api/admin/users.js';

const ROUTES = {
  '/api/act': act, '/api/sync': sync, '/api/img': img, '/api/updates': updates,
  '/api/auth/config': aConfig, '/api/auth/google': aGoogle, '/api/auth/login': aLogin, '/api/auth/me': aMe,
  '/api/auth/signup': aSignup, '/api/auth/username': aUsername, '/api/admin/2fa': adm2fa, '/api/admin/users': admUsers
};
const BOT_UA = /telegrambot|facebookexternalhit|facebot|twitterbot|whatsapp|slackbot|discordbot|linkedinbot|vkshare|skypeuripreview|pinterest|googlebot|bingbot|yandex/i;
const MAX_BODY = 6 * 1024 * 1024; // Vercel'dagi bilan bir xil chegara (rasm data-URL'lari uchun)

// Hamma javoblarga xavfsizlik sarlavhalari (statik fayllarga public/_headers orqali)
const SEC = {
  'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload'
};

let ENV_SET = false;
function setProcessEnv(env) {
  // api/ kodi process.env dan o'qiydi — Workers o'zgaruvchilari va maxfiy kalitlarini shu yerga ko'chiramiz (bir marta)
  if (ENV_SET) return; ENV_SET = true;
  for (const [k, v] of Object.entries(env)) if (typeof v === 'string' && process.env[k] === undefined) process.env[k] = v;
  if (env.CF_VERSION_METADATA && env.CF_VERSION_METADATA.id && !process.env.VERCEL_DEPLOYMENT_ID) process.env.VERCEL_DEPLOYMENT_ID = env.CF_VERSION_METADATA.id;
}

async function readBody(request, ct) {
  if (request.method === 'GET' || request.method === 'HEAD') return undefined;
  const len = Number(request.headers.get('content-length') || 0); if (len > MAX_BODY) throw Object.assign(new Error('big'), { status: 413 });
  const buf = await request.arrayBuffer(); if (buf.byteLength > MAX_BODY) throw Object.assign(new Error('big'), { status: 413 });
  if (!buf.byteLength) return undefined;
  const text = new TextDecoder().decode(buf);
  if (ct.includes('application/json')) { try { return JSON.parse(text); } catch (e) { throw Object.assign(new Error('json'), { status: 400 }); } }
  if (ct.includes('application/x-www-form-urlencoded')) return Object.fromEntries(new URLSearchParams(text));
  if (ct.startsWith('text/')) return text;
  return Buffer.from(buf);
}

function makeReq(request, url, body) {
  const headers = {};
  for (const [k, v] of request.headers) headers[k.toLowerCase()] = v;
  // 🔒 IP va mamlakatni faqat Cloudflare'ning o'zidan olamiz (mijoz soxta sarlavha yubora olmaydi)
  const ip = request.headers.get('cf-connecting-ip') || '';
  headers['x-real-ip'] = ip; headers['x-forwarded-for'] = ip;
  headers['x-vercel-ip-country'] = (request.cf && request.cf.country) || request.headers.get('cf-ipcountry') || '';
  const query = {};
  for (const [k, v] of url.searchParams) { if (k in query) query[k] = [].concat(query[k], v); else query[k] = v; }
  return { method: request.method, url: url.pathname + url.search, headers, query, body, cookies: {} };
}

function makeRes() {
  let done; const finished = new Promise(r => { done = r; });
  const H = new Map(); // kichik harf → [asl nom, qiymat]
  const res = {
    statusCode: 200, headersSent: false, finished,
    setHeader(n, v) { H.set(String(n).toLowerCase(), [n, v]); return res; },
    getHeader(n) { const x = H.get(String(n).toLowerCase()); return x && x[1]; },
    removeHeader(n) { H.delete(String(n).toLowerCase()); },
    status(c) { res.statusCode = c; return res; },
    json(o) { if (!res.getHeader('content-type')) res.setHeader('Content-Type', 'application/json; charset=utf-8'); return res.end(JSON.stringify(o)); },
    send(b) { if (b !== null && typeof b === 'object' && !(b instanceof Uint8Array)) return res.json(b); return res.end(b); },
    end(b) {
      if (res.headersSent) return res; res.headersSent = true;
      const h = new Headers();
      for (const [, [n, v]] of H) { if (Array.isArray(v)) v.forEach(x => h.append(n, String(x))); else h.set(n, String(v)); }
      for (const [k, v] of Object.entries(SEC)) if (!h.has(k)) h.set(k, v);
      if (!h.has('cache-control')) h.set('Cache-Control', 'no-store');
      const st = res.statusCode, noBody = st === 204 || st === 304;
      done(new Response(noBody || b == null ? null : b, { status: st, headers: h }));
      return res;
    }
  };
  return res;
}

async function runNode(handler, request, url, env, ctx) {
  const ct = (request.headers.get('content-type') || '').toLowerCase();
  let body;
  try { body = await readBody(request, ct); }
  catch (e) { return Response.json({ error: e.status === 413 ? 'big' : 'body' }, { status: e.status || 400, headers: { 'Cache-Control': 'no-store' } }); }
  const req = makeReq(request, url, body), res = makeRes();
  const st = { env, ctx, db: null };
  // Handler javobni yuborgandan keyin ham ishlashi mumkin (Vercel'dagidek) — waitUntil bilan oxirigacha kutamiz
  const run = REQ.run(st, async () => {
    try { await handler(req, res); }
    catch (e) { console.error('api', url.pathname, e && (e.stack || e.message)); if (!res.headersSent) res.status(500).json({ error: 'server', message: 'Server xatosi' }); }
    // Vercel'dagidek: handler qaytgandan keyin ham javob kechroq yuborilishi mumkin (masalan send() bump'dan keyin) — biroz kutamiz
    if (!res.headersSent) await Promise.race([res.finished, new Promise(r => setTimeout(r, 15000))]);
    if (!res.headersSent) res.status(500).json({ error: 'server', message: 'Server javob bermadi' });
  });
  ctx.waitUntil(run.then(() => closeDb(st)));
  return res.finished;
}

// SPA: ilovaning index.html sahifasi (manzil o'zgarmaydi)
// 🎤📷 Kamera va mikrofon ruxsati: _headers'ga tayanmasdan, sahifa javobiga o'zimiz yozamiz (aks holda brauzer so'rov oynasini ko'rsatmaydi)
const PP = 'camera=(self), microphone=(self), geolocation=(), payment=(), usb=()';
const pp = r => { const ct = r.headers.get('content-type') || ''; if (!/text\/html/.test(ct)) return r; const h = new Headers(r.headers); h.set('Permissions-Policy', PP); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h }); };
const spa = async (request, url, env) => pp(await env.ASSETS.fetch(new Request(new URL('/', url), { headers: request.headers })));

export default {
  async fetch(request, env, ctx) {
    setProcessEnv(env);
    const url = new URL(request.url);
    let p = url.pathname;
    if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
    // Vercel'dagi qayta yo'naltirishlar (rewrites)
    if (p === '/manifest.webmanifest') { url.searchParams.set('app', 'manifest'); return runNode(img, request, url, env, ctx); }
    if (p === '/apple-touch-icon.png') { url.searchParams.set('app', 'apple'); return runNode(img, request, url, env, ctx); }
    if (p.startsWith('/g/')) {
      if (BOT_UA.test(request.headers.get('user-agent') || '')) { url.searchParams.set('g', p.slice(3)); return runNode(img, request, url, env, ctx); }
      return spa(request, url, env); // oddiy odam — ilovaning o'zi
    }
    if (p.startsWith('/@')) return spa(request, url, env); // profil havolasi (/@username): '@' kodlanib qayta yo'naltirilmasin
    const h = ROUTES[p];
    if (h) return runNode(h, request, url, env, ctx);
    if (p.startsWith('/api/')) return Response.json({ error: 'not_found' }, { status: 404, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
    return pp(await env.ASSETS.fetch(request)); // boshqa hammasi — statik fayllar / SPA
  }
};
