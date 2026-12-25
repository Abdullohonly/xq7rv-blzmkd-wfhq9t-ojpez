// ☁️ Lahzam — Cloudflare Workers kirish nuqtasi
// Rasmlar va shriftlar Workers Static Assets'dan bepul beriladi — bu kod ishlamaydi.
// 🛡️ v1.86.8: sahifa, kod (js/css) va API shu yerdan o'tadi — skaner va botlar to'xtatiladi (gate).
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
// 🛡️ v1.86.8: skaner va botlardan himoya. Oddiy brauzer, ilova (PWA/APK), Google/Bing va havola ko'rinishi botlari o'tadi.
// Sayt kodini yig'uvchi asboblar (curl, python, skanerlar, headless brauzerlar) 403 oladi.
const GOOD_BOT = /googlebot|google-inspectiontool|googleother|adsbot-google|mediapartners-google|bingbot|bingpreview|yandex(bot|images)|duckduckbot|applebot|telegrambot|whatsapp|facebookexternalhit|facebot|meta-externalagent|twitterbot|slackbot|discordbot|linkedinbot|vkshare|skypeuripreview|pinterestbot|redditbot|embedly|iframely/i;
const BAD_UA = /curl|wget|python|aiohttp|httpx|go-http|golang|java\/|okhttp|apache-httpclient|libwww|perl|ruby|php|node-fetch|axios|undici|got\s?\(|postman|insomnia|scrapy|httpclient|headlesschrome|phantomjs|puppeteer|playwright|selenium|webdriver|zgrab|masscan|nmap|nikto|sqlmap|wpscan|nuclei|gobuster|dirbuster|dirb|ffuf|feroxbuster|censys|shodan|internetmeasurement|expanse|semrush|ahrefs|mj12|dotbot|petalbot|bytespider|gptbot|chatgpt-user|oai-searchbot|ccbot|claudebot|claude-web|anthropic|perplexity|amazonbot|dataforseo|builtwith|wappalyzer|netcraft|securitytrails|whatweb|zoominfo|seokicks|blexbot|serpstat|screaming frog|siteaudit|sitecheck|site-shot|urlscan|virustotal|wordpress|^-?$|^mozilla\/5\.0$|^mozilla\/4\.0$/i;
const BAD_PATH = /^\/(\.(env|git|svn|hg|ds_store|aws|ssh|vscode|idea|htaccess|htpasswd|npmrc|dockerignore)|wp-|wordpress|xmlrpc\.php|phpmyadmin|pma|adminer|cgi-bin|server-status|server-info|vendor\/|node_modules|config(\.|\/)|backup|\.?bak|dump|db\.|database|package(-lock)?\.json|wrangler\.|composer\.|yarn\.lock|tsconfig|webpack|vite\.config|README|LICENSE|src\/|api\/_|supabase\/|tools\/)|\.(php\d?|asp|aspx|jsp|cgi|sql|bak|old|orig|swp|zip|tar|gz|rar|7z|map|ts|log|ini|yml|yaml|toml|sh|py|rb|pem|key)$/i;
const HUMAN_ONLY = /\.(js|css|json|webmanifest|html?)$/i;
const RL = new Map(); // har IP uchun 1 daqiqalik hisob (har bir Worker nusxasida alohida)
function rateHit(ip, api) {
  const now = Date.now(), k = (api ? 'a:' : 's:') + ip, lim = api ? 1200 : 2400; // mobil operatorlarda ko'p odam bitta IP'dan chiqadi — chegara keng
  let r = RL.get(k); if (!r || now - r.t > 60000) { r = { t: now, n: 0 }; RL.set(k, r); }
  if (RL.size > 20000) { for (const [kk, v] of RL) if (now - v.t > 60000) RL.delete(kk); }
  return ++r.n > lim;
}
const deny = (st = 403) => new Response(st === 429 ? 'Juda ko‘p so‘rov. Birozdan keyin urinib ko‘ring.' : 'Forbidden', { status: st, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...(st === 429 ? { 'Retry-After': '30' } : {}) } });
function gate(request, p) {
  const ua = (request.headers.get('user-agent') || '').trim(), h = request.headers;
  if (BAD_PATH.test(p)) return deny(404);
  const ip = h.get('cf-connecting-ip') || '';
  if (ip && rateHit(ip, p.startsWith('/api/'))) return deny(429);
  const vb = request.cf && (request.cf.verifiedBotCategory || (request.cf.botManagement && request.cf.botManagement.verifiedBot));
  if (vb) return null; // Cloudflare tasdiqlagan bot (Google, Bing…)
  if (GOOD_BOT.test(ua)) return HUMAN_ONLY.test(p) && !h.get('sec-fetch-dest') && !/googlebot|bingbot|google-inspectiontool|applebot|yandex/i.test(ua) ? deny() : null; // havola ko'rinishi botlari sahifani oladi, kodni emas
  if (BAD_UA.test(ua)) return deny();
  if (!/mozilla\/5\.0|opera/i.test(ua)) return deny(); // brauzer emas
  // Haqiqiy brauzer har doim til sarlavhasini yuboradi; skanerlar odatda yo'q
  if (!h.get('accept-language') && request.method === 'GET' && !p.startsWith('/api/') && p !== '/sw.js' && p !== '/version.json') return deny();
  return null;
}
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
    const blocked = gate(request, p); if (blocked) return blocked;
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
