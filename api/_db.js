// 🐘 Supabase Postgres ulanishi (Cloudflare Workers uchun)
// Har bir so'rovga bitta ulanish (Workers'da I/O obyektlarini so'rovlar orasida bo'lishib bo'lmaydi).
// Ulanish Hyperdrive orqali bo'lsa — tez va arzon (pool Cloudflare tomonida); bo'lmasa DATABASE_URL ga to'g'ridan-to'g'ri.
// Neon drayveri bilan bir xil ishlaydi: db`select ...` → qatorlar massivi; int8/numeric → string, timestamptz → Date.
import postgres from 'postgres';
import { AsyncLocalStorage } from 'node:async_hooks';

export const REQ = new AsyncLocalStorage();

// Massivlarni o'qish (Neon kabi): fetch_types o'chiq bo'lgani uchun asosiy massiv turlarini o'zimiz tanitamiz
function parseArr(str, el) {
  if (str == null) return null;
  const out = []; let i = 1, n = str.length - 1;
  if (str[0] !== '{') return str;
  while (i < n) {
    if (str[i] === ',') { i++; continue; }
    if (str[i] === '"') { let v = ''; i++; while (i < n && str[i] !== '"') { if (str[i] === '\\') i++; v += str[i++]; } i++; out.push(el(v)); }
    else if (str[i] === '{') { let d = 0, j = i; do { if (str[j] === '{') d++; else if (str[j] === '}') d--; j++; } while (d && j <= n); out.push(parseArr(str.slice(i, j), el)); i = j; }
    else { let j = i; while (j < n && str[j] !== ',') j++; const v = str.slice(i, j); out.push(v === 'NULL' ? null : el(v)); i = j; }
  }
  return out;
}
const T = (oids, el) => ({ to: oids[0], from: oids, serialize: x => x, parse: s => parseArr(s, el) });
const id = v => v, num = v => Number(v), bool = v => v === 't', date = v => new Date(v);
const ARRAYS = {
  text_arr: T([1009, 1015, 1014], id), int8_arr: T([1016, 1231], id), int4_arr: T([1007, 1005, 1021, 1022], num),
  bool_arr: T([1000], bool), json_arr: T([199, 3807], v => JSON.parse(v)), ts_arr: T([1185, 1115], date), date_arr: T([1182], date)
};

function make(url) {
  return postgres(url, {
    prepare: false, // Supavisor/Hyperdrive tranzaksiya rejimi bilan mos
    max: 4, // bitta so'rov ichida parallel so'rovlar (Promise.all) uchun
    idle_timeout: 5,
    connect_timeout: 10,
    fetch_types: false, // har ulanishda pg_type o'qimaymiz (CPU va vaqt tejaladi)
    onnotice: () => {},
    transform: { undefined: null },
    types: ARRAYS
  });
}

// Neon drayveridagidek parametrlar: JS massiv → Postgres massivi ('{a,b}'), oddiy obyekt → JSON matni
const pgArr = a => '{' + a.map(x => x == null ? 'NULL' : Array.isArray(x) ? pgArr(x)
  : typeof x === 'number' || typeof x === 'bigint' ? String(x) : typeof x === 'boolean' ? (x ? 't' : 'f')
  : '"' + String(x instanceof Date ? x.toISOString() : typeof x === 'object' ? JSON.stringify(x) : x).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"').join(',') + '}';
const conv = v => v == null || v instanceof Date || v instanceof Uint8Array ? v : Array.isArray(v) ? pgArr(v) : typeof v === 'object' ? JSON.stringify(v) : v;
function wrap(raw) {
  const f = (strings, ...vals) => raw(strings, ...vals.map(conv));
  f.end = o => raw.end(o); f.raw = raw;
  return f;
}

// Neon bilan mos: sql() har chaqirilganda bir xil "db" funksiyasini qaytaradi (so'rov doirasida)
export function sql() {
  const st = REQ.getStore();
  if (!st) throw new Error('db: so‘rov konteksti yo‘q');
  if (!st.db) {
    const url = (st.env.HYPERDRIVE && st.env.HYPERDRIVE.connectionString) || st.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL missing');
    st.db = wrap(make(url));
  }
  return st.db;
}

// So'rov tugagach ulanishni yopamiz (javob ketgandan keyin, fonda)
export async function closeDb(st) {
  if (st && st.db) { const d = st.db; st.db = null; try { await d.end({ timeout: 2 }); } catch (e) {} }
}
