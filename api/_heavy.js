// 🏋️ Og'ir hisob-kitoblar Supabase Edge Function'da (lz-heavy): scrypt (parollar) va Web Push shifrlash.
// Sabab: Cloudflare Workers bepul tarifida bitta so'rovga 10 ms CPU — scrypt (~50 ms) va ko'p push shifrlash sig'maydi.
// Himoya: har so'rovda maxfiy kalit (x-lz-key) yuboriladi. Kalit bazada (app_flags.edge_key) saqlanadi:
// uni faqat Worker va Edge Function o'qiy oladi (jadval Supabase API orqali yopiq, RLS).
// EDGE_URL sozlanmagan bo'lsa (masalan lokal test) — hammasi shu yerning o'zida hisoblanadi.
import { REQ, sql } from './_db.js';

let KEY = null, KEY_AT = 0;
async function edgeKey() {
  if (KEY && Date.now() - KEY_AT < 10 * 60e3) return KEY;
  const [r] = await sql()`select value from app_flags where key = 'edge_key'`;
  KEY = r && r.value; KEY_AT = Date.now();
  return KEY;
}
const env = () => { const st = REQ.getStore(); return (st && st.env) || {}; };
export const edgeOn = () => !!env().EDGE_URL;

export async function edgeCall(body, timeout = 15000) {
  const url = env().EDGE_URL, key = await edgeKey();
  if (!url || !key) throw new Error('edge: sozlanmagan');
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-lz-key': key }, body: JSON.stringify(body), signal: AbortSignal.timeout(timeout) });
  if (!r.ok) throw new Error('edge ' + r.status);
  return r.json();
}

// scrypt(pw, salt, len, opts) → Buffer — Node bilan aynan bir xil natija
export async function heavyScrypt(pw, salt, len, opts, local) {
  if (!edgeOn()) return local(pw, salt, len, opts);
  const o = opts || {};
  const r = await edgeCall({ op: 'scrypt', pw: Buffer.from(pw).toString('base64'), salt: Buffer.from(salt).toString('base64'), len, N: o.N || 16384, r: o.r || 8, p: o.p || 1 });
  if (!r || typeof r.key !== 'string') throw new Error('edge scrypt');
  return Buffer.from(r.key, 'base64');
}
