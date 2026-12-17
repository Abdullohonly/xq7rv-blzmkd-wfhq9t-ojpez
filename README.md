# Lahzam — Cloudflare Workers + Supabase

**app.lahzam.uz** ning yangi uyi. Avval Vercel + Neon'da edi.

| Qism | Qayerda |
|---|---|
| Statik fayllar (`public/`) | Workers Static Assets — bepul, cheksiz |
| API (`api/`, `src/index.js`) | Cloudflare Worker `lahzamworker` |
| Baza | Supabase Postgres (Frankfurt) ← Hyperdrive orqali |
| Og'ir hisob (parol scrypt, push shifrlash) | Supabase Edge Function `lz-heavy` |
| Rasm/video | Cloudflare R2 (`img.lahzam.uz`) — o'zgarmadi |

## Worker'ni ulash (bir marta)
1. Cloudflare → Workers & Pages → **Create** → **Import a repository** → `lahzamworker` reposi.
   Build buyrug'i kerak emas, deploy buyrug'i: `npx wrangler deploy` (standart).
2. Worker → **Settings → Variables and Secrets** → quyidagilarni **Secret** sifatida qo'shing.
   Qiymatlar Vercel'dagi (`lahzam-app` → Settings → Environment Variables) bilan **aynan bir xil** bo'lsin:
   - `SESSION_SECRET` — ⚠️ albatta bir xil (aks holda hamma tizimdan chiqib ketadi va push obunalar ishlamaydi)
   - `ADMIN_PEPPER`, `GOOGLE_CLIENT_ID`
   - `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL`
3. `EDGE_URL` va Hyperdrive `wrangler.jsonc` ichida allaqachon bor.

## Lokal ishga tushirish
```
npm install
# .dev.vars faylida SESSION_SECRET va boshqalar; lokal Postgres uchun:
CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE=postgres://user:pass@localhost:5432/lahzam npx wrangler dev
```

## Bepul tarif chegaralari
- Kuniga 100 000 ta API so'rov (statik fayllar hisobga kirmaydi), har so'rovga 10 ms CPU.
- Agar loglarda **1102 (Exceeded CPU)** ko'rinsa, Workers Paid ($5/oy) ga o'tish kifoya. Kod o'zgarmaydi.

## Build
Manba kod asosiy repoda (`app/`). Deploydan oldin: `node tools/build.mjs ../xq7rv-blzmkd-wfhq9t-ojpez/app` — JS/CSS siqilib `public/` ga yoziladi.
