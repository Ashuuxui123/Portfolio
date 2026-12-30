// Dev helper: node scripts/shot.mjs out-dir 1440x900 "welcome,work,work:openFolder(0,0)" [extra query]
import { chromium } from 'playwright-core';
const [dir, size, list, extra = ''] = process.argv.slice(2), [width, height] = size.split('x').map(Number);
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const c = await b.newContext({ viewport: { width, height }, hasTouch: width < 700, isMobile: width < 700 }), jobs = list.split(';').map((j, i) => [j, i]), seen = new Set();
await Promise.all([0, 1, 2].map(async () => { while (jobs.length) { const [job, i] = jobs.shift(), [stop, act] = job.split(/:(.*)/s), p = await c.newPage();
  p.on('console', (m) => { const t = m.text(); if (!seen.has(t) && !/GPU stall/.test(t)) { seen.add(t); console.log(`[${m.type()}]`, t.slice(0, 900)); } }); p.on('pageerror', (e) => console.log('ERR', e.stack.slice(0, 700)));
  await p.goto(`http://localhost:4173/?dpr=1&nointro${extra}#${stop}`); await p.waitForFunction(() => window.room, null, { timeout: 90000 }); await p.waitForTimeout(5000); if (act) { await p.evaluate(`with (room) { ${act} }`); await p.waitForTimeout(7000); }
  const f = `${dir}/${stop}${act ? '-' + act.replace(/\W+/g, '') : ''}-${width}.png`; await p.screenshot({ path: f }); console.log(i, f); await p.close(); } })); await b.close();
