// ⏳ VAQTINCHALIK (Cloudflare'ga ko'chish uchun, egasi ruxsati bilan): maxfiy sozlamalarni faqat egasining ochiq kaliti bilan shifrlab beradi.
// Bir martalik token (faqat xeshi shu yerda), 2026-12-17 13:30 (Toshkent) dan keyin umuman ishlamaydi. Ko'chishdan keyin o'chiriladi.
import { createHash, createCipheriv, publicEncrypt, randomBytes, constants } from 'node:crypto';
const HASH = '03a0dd0f7729ee19157a0e24d3529d3a35ef1377f00cbd67fb2f1a6aff0793e9';
const UNTIL = Date.parse('2026-12-17T08:30:00Z');
const PUB = '-----BEGIN PUBLIC KEY-----|MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA1DgIZbGbpBmI0G772JUX|Zc2m36Ztc0wc9TmIsHvAXikpIVmRtOjj2M/6SuLCmybNZCQFqaKKvMjs7cQospEE|9I7nRLbkZQOTCF6D2Qd8dOj2Z7yUvBHNOksdVVQh2xU/jFcu3pqkxW6tzPGrdDCf|50o6XnrrkSGZ9pp76iUOqCRBl3sncQqBs+KU9T4LMN/o7ZLvUKSCzqF6AdkFESf2|ggD4mcx97yw/uitz4V63LIjYl8IbtuMU9GCoQjeAL6rpXr4Q/8mhihE2RoPqYZvQ|TH7/Vlko5SaMqNvwrwPsCYgdHdYK7Ucm6N7kNxwLT1lnZQicVcw9yfzN4GAoPact|YwIDAQAB|-----END PUBLIC KEY-----|'.split('|').join('\n');
export default function handler(req, res) {
  const t = String((req.query && req.query.t) || '');
  if (Date.now() > UNTIL || createHash('sha256').update(t).digest('hex') !== HASH) { res.statusCode = 404; return res.end('not found'); }
  const keys = ['SESSION_SECRET', 'ADMIN_PEPPER', 'R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET', 'R2_PUBLIC_URL'];
  const data = Buffer.from(JSON.stringify(Object.fromEntries(keys.map(k => [k, process.env[k] || '']))));
  const key = randomBytes(32), iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(data), c.final()]), tag = c.getAuthTag();
  const ek = publicEncrypt({ key: PUB, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, key);
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Type', 'text/plain');
  res.end([ek, iv, tag, ct].map(b => b.toString('base64')).join('.'));
}
