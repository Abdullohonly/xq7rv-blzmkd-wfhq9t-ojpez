// Cloudflare R2 (S3 mos) ga rasm yuklash: AWS Signature V4, qo'shimcha kutubxonasiz
import { createHash, createHmac, randomBytes } from 'node:crypto';
const sha256 = d => createHash('sha256').update(d).digest('hex');
const hmac = (k, d) => createHmac('sha256', k).update(d).digest();
const enc = s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());

export function sigV4({ method, host, path, query = '', headers, payloadHash, accessKey, secret, region, service, amzDate }) {
  const date = amzDate.slice(0, 8);
  const all = { ...headers, host, 'x-amz-content-sha256': payloadHash, 'x-amz-date': amzDate };
  const names = Object.keys(all).map(h => h.toLowerCase()).sort();
  const lower = Object.fromEntries(Object.entries(all).map(([k, v]) => [k.toLowerCase(), String(v).trim()]));
  const canonHeaders = names.map(h => `${h}:${lower[h]}\n`).join('');
  const signed = names.join(';');
  const canon = [method, path.split('/').map(enc).join('/'), query, canonHeaders, signed, payloadHash].join('\n');
  const scope = `${date}/${region}/${service}/aws4_request`;
  const toSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256(canon)].join('\n');
  const kSign = hmac(hmac(hmac(hmac('AWS4' + secret, date), region), service), 'aws4_request');
  const signature = createHmac('sha256', kSign).update(toSign).digest('hex');
  return { headers: { ...lower, authorization: `AWS4-HMAC-SHA256 Credential=${accessKey}/${scope}, SignedHeaders=${signed}, Signature=${signature}` }, signature };
}

const E = () => process.env;
export const r2Ready = () => !!(E().R2_ACCOUNT_ID && E().R2_ACCESS_KEY_ID && E().R2_SECRET_ACCESS_KEY && E().R2_BUCKET && E().R2_PUBLIC_URL);
const TYPES = { jpeg: 'jpg', png: 'png', webp: 'webp' };

// dataURL (data:image/jpeg;base64,...) ni R2 ga yuklaydi va ochiq havolani qaytaradi; R2 sozlanmagan bo'lsa null
export async function r2PutDataUrl(dataUrl, prefix) {
  if (!r2Ready()) return null;
  const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(dataUrl || '');
  if (!m) return null;
  const body = Buffer.from(m[2], 'base64');
  const key = `${prefix}/${new Date().toISOString().slice(0, 7)}/${randomBytes(16).toString('hex')}.${TYPES[m[1]]}`;
  const host = `${E().R2_ACCOUNT_ID.trim()}.r2.cloudflarestorage.com`, path = `/${E().R2_BUCKET.trim()}/${key}`;
  const amzDate = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const { headers } = sigV4({
    method: 'PUT', host, path, payloadHash: sha256(body), amzDate, region: 'auto', service: 's3',
    headers: { 'content-type': `image/${m[1]}`, 'cache-control': 'public, max-age=31536000, immutable' },
    accessKey: E().R2_ACCESS_KEY_ID.trim(), secret: E().R2_SECRET_ACCESS_KEY.trim()
  });
  delete headers.host;
  const r = await fetch(`https://${host}${path}`, { method: 'PUT', headers, body, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error('r2 ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return `${E().R2_PUBLIC_URL.trim().replace(/\/+$/, '')}/${key}`;
}

// Ochiq havola bo'yicha faylni R2'dan o'chiradi (faqat o'z bucket'imizdagi fayl). Xato bo'lsa jim o'tadi
export async function r2DeleteUrl(url) {
  if (!r2Ready() || typeof url !== 'string') return;
  const base = E().R2_PUBLIC_URL.trim().replace(/\/+$/, '') + '/';
  if (!url.startsWith(base)) return;
  const key = url.slice(base.length).split('#')[0]; if (!/^[a-z]+\/\d{4}-\d{2}\/[0-9a-f]{32}\.(jpg|png|webp)$/.test(key)) return;
  const host = `${E().R2_ACCOUNT_ID.trim()}.r2.cloudflarestorage.com`, path = `/${E().R2_BUCKET.trim()}/${key}`;
  const amzDate = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const { headers } = sigV4({ method: 'DELETE', host, path, payloadHash: sha256(Buffer.alloc(0)), amzDate, region: 'auto', service: 's3', headers: {}, accessKey: E().R2_ACCESS_KEY_ID.trim(), secret: E().R2_SECRET_ACCESS_KEY.trim() });
  delete headers.host;
  await fetch(`https://${host}${path}`, { method: 'DELETE', headers, redirect: 'manual', signal: AbortSignal.timeout(8000) }).catch(() => {});
}

// R2 bucket'dagi fayllar soni va umumiy hajmi (ListObjectsV2, 1000 tadan; ko'pi bilan 20 sahifa)
export async function r2Usage() {
  if (!r2Ready()) return null;
  const host = `${E().R2_ACCOUNT_ID.trim()}.r2.cloudflarestorage.com`, path = `/${E().R2_BUCKET.trim()}`;
  let bytes = 0, count = 0, token = null, pages = 0, more = true;
  while (more && pages < 20) {
    const q = { 'list-type': '2', 'max-keys': '1000', ...(token ? { 'continuation-token': token } : {}) };
    const query = Object.keys(q).sort().map(k => `${enc(k)}=${enc(q[k])}`).join('&');
    const amzDate = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const { headers } = sigV4({ method: 'GET', host, path, query, headers: {}, payloadHash: sha256(''), amzDate, region: 'auto', service: 's3', accessKey: E().R2_ACCESS_KEY_ID.trim(), secret: E().R2_SECRET_ACCESS_KEY.trim() });
    delete headers.host;
    const r = await fetch(`https://${host}${path}?${query}`, { headers, signal: AbortSignal.timeout(6000) });
    const xml = await r.text();
    if (!r.ok) throw new Error('r2 list ' + r.status + ' ' + (/<Code>([^<]+)<\/Code>/.exec(xml) || [])[1]);
    for (const m of xml.matchAll(/<Size>(\d+)<\/Size>/g)) { bytes += Number(m[1]); count++; }
    more = /<IsTruncated>true<\/IsTruncated>/.test(xml);
    token = (/<NextContinuationToken>([^<]+)<\/NextContinuationToken>/.exec(xml) || [])[1] || null;
    pages++; if (!token) more = false;
  }
  return { bytes, count, more, limitBytes: 10 * 1024 ** 3 };
}

// ---------------- 🎬 Reels: videoni brauzer to'g'ridan-to'g'ri R2'ga yuklaydi (Vercel orqali o'tmaydi) ----------------
const host0 = () => `${E().R2_ACCOUNT_ID.trim()}.r2.cloudflarestorage.com`;
const amz = () => new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
// Imzolangan PUT havola: hajm (content-length) va turi (content-type) imzoga kiradi — boshqa fayl yuklab bo'lmaydi
export function r2PresignPut(key, type, size, expires = 900) {
  if (!r2Ready()) return null;
  const host = host0(), path = `/${E().R2_BUCKET.trim()}/${key}`, amzDate = amz(), date = amzDate.slice(0, 8);
  const scope = `${date}/auto/s3/aws4_request`, ak = E().R2_ACCESS_KEY_ID.trim();
  const q = { 'X-Amz-Algorithm': 'AWS4-HMAC-SHA256', 'X-Amz-Credential': `${ak}/${scope}`, 'X-Amz-Date': amzDate, 'X-Amz-Expires': String(expires), 'X-Amz-SignedHeaders': 'content-length;content-type;host' };
  const query = Object.keys(q).sort().map(k => `${enc(k)}=${enc(q[k])}`).join('&');
  const canon = ['PUT', path.split('/').map(enc).join('/'), query, `content-length:${size}\ncontent-type:${type}\nhost:${host}\n`, 'content-length;content-type;host', 'UNSIGNED-PAYLOAD'].join('\n');
  const toSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256(canon)].join('\n');
  const kSign = hmac(hmac(hmac(hmac('AWS4' + E().R2_SECRET_ACCESS_KEY.trim(), date), 'auto'), 's3'), 'aws4_request');
  const sig = createHmac('sha256', kSign).update(toSign).digest('hex');
  return `https://${host}${path}?${query}&X-Amz-Signature=${sig}`;
}
export const r2PublicUrl = key => `${E().R2_PUBLIC_URL.trim().replace(/\/+$/, '')}/${key}`;
// Fayl bormi va hajmi qancha (yuklash tugaganini tekshirish uchun)
export async function r2Head(key) {
  if (!r2Ready()) return null;
  const host = host0(), path = `/${E().R2_BUCKET.trim()}/${key}`;
  const { headers } = sigV4({ method: 'HEAD', host, path, payloadHash: sha256(''), amzDate: amz(), region: 'auto', service: 's3', headers: {}, accessKey: E().R2_ACCESS_KEY_ID.trim(), secret: E().R2_SECRET_ACCESS_KEY.trim() });
  delete headers.host;
  const r = await fetch(`https://${host}${path}`, { method: 'HEAD', headers, signal: AbortSignal.timeout(6000) });
  if (!r.ok) return null;
  return { size: Number(r.headers.get('content-length') || 0), type: r.headers.get('content-type') || '' };
}
export async function r2DeleteKey(key) {
  if (!r2Ready() || !/^(r[pv]?|v|a)\/\d+\/\d{4}-\d{2}\/[0-9a-f]{32}\.(mp4|webm|jpg|m4a|ogg|mp3)$/.test(key || '')) return; // r: reel, v: post videosi, a: ovozli xabar
  const host = host0(), path = `/${E().R2_BUCKET.trim()}/${key}`;
  const { headers } = sigV4({ method: 'DELETE', host, path, payloadHash: sha256(''), amzDate: amz(), region: 'auto', service: 's3', headers: {}, accessKey: E().R2_ACCESS_KEY_ID.trim(), secret: E().R2_SECRET_ACCESS_KEY.trim() });
  delete headers.host;
  await fetch(`https://${host}${path}`, { method: 'DELETE', headers, redirect: 'manual', signal: AbortSignal.timeout(8000) }).catch(() => {});
}
// 🧹 Berilgan prefiksdagi fayllar ro'yxati (ListObjectsV2, bitta sahifa: 1000 tagacha)
export async function r2List(prefix, max = 1000) {
  if (!r2Ready()) return null;
  const host = host0(), path = `/${E().R2_BUCKET.trim()}`;
  const q = { 'list-type': '2', 'max-keys': String(max), prefix };
  const query = Object.keys(q).sort().map(k => `${enc(k)}=${enc(q[k])}`).join('&');
  const { headers } = sigV4({ method: 'GET', host, path, query, headers: {}, payloadHash: sha256(''), amzDate: amz(), region: 'auto', service: 's3', accessKey: E().R2_ACCESS_KEY_ID.trim(), secret: E().R2_SECRET_ACCESS_KEY.trim() });
  delete headers.host;
  const r = await fetch(`https://${host}${path}?${query}`, { headers, signal: AbortSignal.timeout(8000) });
  const xml = await r.text(); if (!r.ok) throw new Error('r2 list ' + r.status);
  const out = []; for (const m of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) { const k = (/<Key>([^<]+)<\/Key>/.exec(m[1]) || [])[1], z = Number((/<Size>(\d+)<\/Size>/.exec(m[1]) || [])[1] || 0); if (k) out.push({ key: k, size: z }); }
  return { list: out, more: /<IsTruncated>true<\/IsTruncated>/.test(xml) };
}
// Bucket CORS: ilova domenidan PUT (yuklash) va GET (qurilmaga saqlash) ruxsat. Kalitda ruxsat bo'lmasa xato qaytaradi
export async function r2EnsureCors() {
  if (!r2Ready()) return 'R2 sozlanmagan';
  const origins = ['https://app.lahzam.uz', 'https://lahzam.uz', 'https://www.lahzam.uz'];
  const xml = `<?xml version="1.0" encoding="UTF-8"?><CORSConfiguration><CORSRule>${origins.map(o => `<AllowedOrigin>${o}</AllowedOrigin>`).join('')}<AllowedMethod>GET</AllowedMethod><AllowedMethod>HEAD</AllowedMethod><AllowedMethod>PUT</AllowedMethod><AllowedHeader>*</AllowedHeader><ExposeHeader>ETag</ExposeHeader><ExposeHeader>Content-Length</ExposeHeader><MaxAgeSeconds>86400</MaxAgeSeconds></CORSRule></CORSConfiguration>`;
  const body = Buffer.from(xml), md5 = createHash('md5').update(body).digest('base64');
  const host = host0(), path = `/${E().R2_BUCKET.trim()}`;
  const { headers } = sigV4({ method: 'PUT', host, path, query: 'cors=', payloadHash: sha256(body), amzDate: amz(), region: 'auto', service: 's3', headers: { 'content-md5': md5, 'content-type': 'application/xml' }, accessKey: E().R2_ACCESS_KEY_ID.trim(), secret: E().R2_SECRET_ACCESS_KEY.trim() });
  delete headers.host;
  const r = await fetch(`https://${host}${path}?cors`, { method: 'PUT', headers, body, signal: AbortSignal.timeout(8000) }).catch(e => ({ ok: false, status: 0, text: async () => String(e && e.message) }));
  if (r.ok) return null;
  const t = await r.text(); return `CORS ${r.status} ${(/<Code>([^<]+)<\/Code>/.exec(t) || [])[1] || t.slice(0, 80)}`;
}
