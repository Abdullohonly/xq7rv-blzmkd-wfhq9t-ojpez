// Supabase Edge Function: lz-heavy — Lahzam Worker uchun og'ir hisoblar (scrypt, Web Push)
import { p256 } from 'npm:@noble/curves@1.9.7/p256';
import { scrypt as _scrypt } from 'node:crypto';
import postgres from 'npm:postgres@3.4.7';
import { makeHandler } from './core.js';

const db = postgres(Deno.env.get('SUPABASE_DB_URL')!, { max: 1, prepare: false, idle_timeout: 20 });
let KEY: string | null = null, AT = 0;
async function getKey() {
  if (KEY && Date.now() - AT < 5 * 60e3) return KEY;
  const [r] = await db`select value from app_flags where key = 'edge_key'`;
  KEY = r ? r.value : null; AT = Date.now(); return KEY;
}
const scrypt = (pw: Uint8Array, salt: Uint8Array, len: number, o: Record<string, number>) =>
  new Promise<Uint8Array>((ok, no) => _scrypt(pw, salt, len, o, (e: Error | null, k: Uint8Array) => (e ? no(e) : ok(k))));

Deno.serve(makeHandler({ p256, scrypt, getKey }));
