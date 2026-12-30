// Day and night: the switch, the slow change both ways, turning round half way, and every stop by day. Needs `npm run preview` in another terminal.
import { chromium } from 'playwright-core';
const url = process.argv[2] || 'http://localhost:4173/', b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0; const errs = [], ok = (n, v, info = '') => { console.log(v ? 'ok  ' : 'FAIL', n, v ? '' : JSON.stringify(info)); if (!v) bad++; };
const page = async (o, q) => { const p = await (await b.newContext(o)).newPage(); p.setDefaultTimeout(60000); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => /out of date/.test(m.text()) && errs.push(m.text())); await p.goto(`${url}?dpr=.2&nointro${q || ''}`, { waitUntil: 'commit' }); await p.waitForFunction(() => window.room && !document.documentElement.classList.contains('intro-on')); return p; };
const day = (p) => p.evaluate(() => room.day), reach = (p, v) => p.waitForFunction((v) => Math.abs(room.day - v) < 0.001, v).then(() => true, () => false);
const desktop = async () => {
  const p = await page({ viewport: { width: 900, height: 560 } }), sw = p.locator('#daynight'), look = () => p.evaluate(() => ({ day: room.day, sun: room.lamps[0].color.r, back: room.O.chairBack.rotation.x, head: room.O.head.rotation.x, veil: +getComputedStyle(document.querySelector('#dim')).opacity }));
  ok('starts at night', await day(p) === 0 && await sw.getAttribute('aria-checked') === 'false'); const night = await look(); await sw.click(); ok('the switch answers at once', await sw.getAttribute('aria-checked') === 'true');
  // Record the change itself: it has to climb in small steps, never jump.
  const steps = await p.evaluate(() => new Promise((done) => { const a = [], t0 = performance.now(); const f = () => { a.push([performance.now() - t0, room.day]); room.day >= 1 || a.at(-1)[0] > 30000 ? done(a) : requestAnimationFrame(f); }; f(); })), took = steps.at(-1)[0] - steps.find((s) => s[1] > 0)[0];
  ok('night turns to day slowly', steps.at(-1)[1] === 1 && took > 5500 && took < 11000, took); ok('no sudden jump on the way', steps.every((s, i) => !i || s[1] - steps[i - 1][1] <= 0.02 + (s[0] - (steps[i - 2] || steps[0])[0]) / 7000 * 1.7), steps.map((s) => s.map((v) => +v.toFixed(3)))) /* two frames of slack: the clock is read a frame after the light moves */;
  await p.waitForTimeout(600); const noon = await look(); ok('the sleeper leans back in the chair', noon.back > night.back + 0.2 && noon.head > 0.4, noon); ok('the veil lifts', noon.veil < 0.3 && night.veil > 0.9, [night, noon]);
  await sw.press('Enter'); await p.waitForFunction(() => room.day < 0.6 && room.day > 0.2); const half = await day(p); await sw.press(' '); await p.waitForTimeout(150); const after = await day(p); ok('it can turn round half way without a jump', Math.abs(after - half) < 0.25, [half, after]); ok('and reaches day again', await reach(p, 1));
  for (let i = 1; i < 8; i++) { await p.evaluate((i) => room.go(i, true), i); await p.waitForTimeout(500); ok(`day stays on at stop ${i + 1}, switch in reach`, await day(p) === 1 && await p.evaluate(() => { const r = document.querySelector('#daynight').getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!e?.closest('#daynight'); })); }
  await sw.click(); ok('back to night', await reach(p, 0)); await p.evaluate(() => room.go(0, true)); await p.waitForTimeout(400); const end = await look(); ok('night looks as it did before', Math.abs(end.back - night.back) < 0.001 && Math.abs(end.sun - night.sun) < 0.001, [night, end]);
};
const phone = async () => {
  const p = await page({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }); await p.tap('#daynight'); ok('phone: a tap brings the day', await reach(p, 1));
  for (let i = 0; i < 8; i++) { await p.evaluate((i) => room.go(i, true), i); await p.waitForTimeout(700); const hit = await p.evaluate(() => { const box = (e) => e.getBoundingClientRect(), d = box(document.querySelector('#daynight')); return [...document.querySelectorAll('#caption, #hi, #dots, #more, #keys, #desk, #hots .main, .intro')].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).filter((e) => { const r = box(e); return r.width && r.left < d.right - 1 && r.right > d.left + 1 && r.top < d.bottom - 1 && r.bottom > d.top + 1; }).map((e) => e.id || e.className); }); ok(`phone: nothing under the switch at stop ${i + 1}`, !hit.length, hit); }
};
const rest = async () => {
  const p = await page({ viewport: { width: 600, height: 400 }, reducedMotion: 'reduce' }); await p.click('#daynight'); ok('reduced motion still fades, briefly', await reach(p, 1));
  const c = await b.newContext({ viewport: { width: 600, height: 400 } }), q = await c.newPage(); await q.route(/day.*\.txt/, (r) => r.abort()); await q.goto(`${url}?dpr=.2&nointro`); await q.waitForFunction(() => window.room); await q.click('#daynight'); ok('day works without its light file', await reach(q, 1));
};
await desktop(); await Promise.all([phone(), rest()]);
ok('no page errors', !errs.length, errs); console.log(bad ? `${bad} failed` : 'all good'); await b.close(); process.exit(bad ? 1 : 0);
