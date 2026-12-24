// 📦 Lahzam build: asosiy repodagi o'qiladigan manba fayllarni siqib (minify) public/ ga yozadi.
// Ishlatish: node tools/build.mjs <manba papka>   (masalan: ../xq7rv-blzmkd-wfhq9t-ojpez/app)
import { transform } from 'esbuild';
import { readFile, writeFile, copyFile, cp } from 'node:fs/promises';
import { join } from 'node:path';
const src = process.argv[2]; if (!src) { console.error('manba papka kerak'); process.exit(1); }
const JS = ['app.js', 'boot.js', 'docs.js', 'flappy.js', 'tetris.js', 'game2048.js', 'mines.js', 'xo.js', 'stickers.js', 'sw.js'];
const COPY = ['qrcode.js', 'index.html', 'version.json', 'sitemap.xml', 'robots.txt', 'chat-bg.svg'];
let a = 0, b = 0;
for (const f of JS) {
  const code = await readFile(join(src, f), 'utf8');
  const out = (await transform(code, { loader: 'js', minify: true, target: 'es2020', legalComments: 'none' })).code;
  await writeFile(join('public', f), out); a += code.length; b += out.length;
}
const css = await readFile(join(src, 'styles.css'), 'utf8');
const cssOut = (await transform(css, { loader: 'css', minify: true })).code;
await writeFile('public/styles.css', cssOut); a += css.length; b += cssOut.length;
await cp(join(src, 'e3'), 'public/e3', { recursive: true }); // 🧊 3D ikonkalar
for (const f of COPY) await copyFile(join(src, f), join('public', f));
console.log(`siqildi: ${(a / 1024).toFixed(0)} KB → ${(b / 1024).toFixed(0)} KB`);
