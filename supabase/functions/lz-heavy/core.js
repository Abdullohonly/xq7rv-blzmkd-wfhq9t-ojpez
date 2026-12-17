// 🏋️ lz-heavy yadrosi: scrypt va Web Push (RFC 8291 aes128gcm + RFC 8292 VAPID). Deno (Supabase) va Node'da bir xil ishlaydi.
const te = new TextEncoder();
const b64 = { d: s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), c => c.charCodeAt(0)),
  e: u => btoa(String.fromCharCode(...u)), u: u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') };
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
async function hmac(key, data) { const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return new Uint8Array(await crypto.subtle.sign('HMAC', k, data)); }
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /\.notify\.windows\.com$/];
const hostOk = ep => { try { const u = new URL(ep); return u.protocol === 'https:' && !u.port && PUSH_HOSTS.some(r => r.test(u.hostname)); } catch { return false; } };

export function makeHandler({ p256, scrypt, getKey }) {
  const jwtCache = new Map();
  async function jwt(d, aud, sub) {
    const k = aud + '|' + b64.u(d.slice(0, 4)), c = jwtCache.get(k); if (c && c.exp - 3600 > Date.now() / 1000) return c.t;
    const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
    const head = b64.u(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))), body = b64.u(te.encode(JSON.stringify({ aud, exp, sub })));
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(head + '.' + body)));
    const sig = p256.sign(hash, d, { prehash: false, lowS: false }).toCompactRawBytes();
    const t = head + '.' + body + '.' + b64.u(sig); jwtCache.set(k, { t, exp }); return t;
  }
  async function encrypt(payload, p256dh, authSecret) {
    const ua = b64.d(p256dh), auth = b64.d(authSecret);
    const asPriv = p256.utils.randomPrivateKey(), as = p256.getPublicKey(asPriv, false);
    const shared = p256.getSharedSecret(asPriv, ua, false).slice(1, 33), salt = crypto.getRandomValues(new Uint8Array(16));
    const prkKey = await hmac(auth, shared);
    const ikm = (await hmac(prkKey, cat(te.encode('WebPush: info\0'), ua, as, new Uint8Array([1])))).slice(0, 32);
    const prk = await hmac(salt, ikm);
    const cek = (await hmac(prk, cat(te.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
    const nonce = (await hmac(prk, cat(te.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
    const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(te.encode(payload), new Uint8Array([2]))));
    const rs = new Uint8Array([0, 0, 16, 0]); // 4096
    return cat(salt, rs, new Uint8Array([as.length]), as, ct);
  }
  async function push(b) {
    const d = b64.d(String(b.d || '')); if (d.length !== 32) return { error: 'd' };
    const pub = b64.u(p256.getPublicKey(d, false)), payload = JSON.stringify(b.data || {}), dead = [];
    const subs = (Array.isArray(b.subs) ? b.subs : []).slice(0, 500);
    await Promise.all(subs.map(async s => {
      try {
        if (!hostOk(s.endpoint)) { dead.push(s.id); return; }
        const aud = new URL(s.endpoint).origin, body = await encrypt(payload, s.p256dh, s.auth);
        const r = await fetch(s.endpoint, { method: 'POST', body, redirect: 'error', signal: AbortSignal.timeout(8000),
          headers: { TTL: '86400', Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Authorization: `vapid t=${await jwt(d, aud, String(b.sub || 'mailto:admin@lahzam.uz'))}, k=${pub}` } });
        if (r.status === 404 || r.status === 410) dead.push(s.id);
      } catch (e) {}
    }));
    return { ok: true, sent: subs.length, dead };
  }
  return async function handle(req) {
    if (req.method !== 'POST') return new Response('method', { status: 405 });
    const want = await getKey(), got = req.headers.get('x-lz-key') || '';
    if (!want || want.length < 32 || got.length !== want.length) return new Response('forbidden', { status: 403 });
    let diff = 0; for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ got.charCodeAt(i); if (diff) return new Response('forbidden', { status: 403 });
    let b; try { b = await req.json(); } catch (e) { return new Response('json', { status: 400 }); }
    const J = o => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } });
    if (b.op === 'scrypt') {
      const N = Number(b.N) || 16384, r = Number(b.r) || 8, p = Number(b.p) || 1, len = Number(b.len) || 64;
      if (![16384, 32768].includes(N) || r !== 8 || p !== 1 || len < 16 || len > 64) return new Response('params', { status: 400 });
      const key = await scrypt(b64.d(String(b.pw || '')), b64.d(String(b.salt || '')), len, { N, r, p, maxmem: 96 * 1024 * 1024 });
      return J({ key: b64.e(new Uint8Array(key)) });
    }
    if (b.op === 'push') return J(await push(b));
    return new Response('op', { status: 400 });
  };
}
