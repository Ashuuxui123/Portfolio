// `npm run bake 16` gives a quick rough pass, 64 is the real one.
// `npm run bake 64 noon` makes src/day.txt, the daylight; without `noon` it makes src/light.txt, the night and the lamps.
// Re-run both after moving furniture or lights: `npm run dev` in one terminal, `npm run bake` in another.
import fs from 'node:fs'; import zlib from 'node:zlib';
import { chromium } from 'playwright-core';
const noon = process.argv[3] === 'noon', C = noon ? 3 : 9, parts = 8, b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const t = Date.now(), queue = [...Array(parts).keys()], out = [];
await Promise.all([0, 1, 2, 3].map(async () => { while (queue.length) { const i = queue.shift(), p = await (await b.newContext()).newPage(); p.on('pageerror', (e) => console.log(e.message)); await p.goto(`http://localhost:5173/?bake=${i}&of=${parts}&rays=${process.argv[2] || 64}${noon ? '&noon' : ''}`, { waitUntil: 'commit' }); await p.waitForFunction(() => window.baked, null, { timeout: 900000 }); out[i] = Buffer.from(await p.evaluate(() => window.baked), 'base64'); await p.close(); } }));
// Colour planes compress better one after another than side by side.
const raw = Buffer.concat(out), n = raw.length / C, flat = Buffer.alloc(raw.length); for (let c = 0; c < C; c++) for (let i = 0, prev = 0; i < n; i++) { const v = raw[i * C + c]; flat[c * n + i] = (v - prev) & 255; prev = v; }
fs.writeFileSync(noon ? 'src/day.txt' : 'src/light.txt', zlib.gzipSync(flat, { level: 9 }).toString('base64')); // text, because some hosts refuse unknown file types
console.log(`${n} corners, ${(raw.length / 1024) | 0} KB, ${(zlib.gzipSync(flat).length / 1024) | 0} KB gzipped, ${((Date.now() - t) / 1000) | 0} s`); await b.close();
