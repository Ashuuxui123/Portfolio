// The loader has to end by itself whatever goes missing. Needs `npm run preview` in another terminal.
import { chromium } from 'playwright-core';
const url = process.argv[2] || 'http://localhost:4173/', b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0; const ok = (n, v, info = '') => { console.log(v ? 'ok  ' : 'FAIL', n, info); if (!v) bad++; }, gone = (r) => r.fulfill({ status: 404, body: 'gone' }), hang = () => {};
const js = /assets\/index-.*\.js/, css = /assets\/index-.*\.css/, light = /assets\/light-.*\.txt/;
// times: how many requests go wrong before the file behaves again
async function visit(name, what, how, times, want = 'ready', max = 75000, init) {
  const c = await b.newContext({ viewport: { width: 500, height: 360 } }), p = await c.newPage(); if (init) await p.addInitScript(init); let n = 0, loads = 0; p.on('framenavigated', () => loads++); if (what) await p.route(what, (r) => (n++ < times ? how(r) : r.continue()));
  const t = Date.now(); await p.goto(`${url}?dpr=.2`, { waitUntil: 'commit' }); const got = await p.waitForSelector(want === 'ready' ? '#loading.ready' : '#stuck button', { timeout: max }).then(() => true, () => false); ok(name, got, `${((Date.now() - t) / 1000).toFixed(1)} s, ${loads} load(s)`); return { c, p, got, loads: () => loads };
}
const jobs = [
  async () => { const { c, p } = await visit('a normal visit', null, null, 0); ok('a normal visit loads once and leaves no trace', await p.evaluate(() => sessionStorage.getItem('boot-tries') === null)); await c.close(); },
  async () => (await visit('the script of a replaced build is gone', js, gone, 1)).c.close(),
  async () => (await visit('the script is gone twice', js, gone, 2)).c.close(),
  async () => (await visit('the styles are gone', css, gone, 1)).c.close(),
  async () => { const { c, p } = await visit('the light file is gone', light, gone, 2); await c.close(); void p; },
  async () => (await visit('the light file stays gone: plain light', light, gone, 99)).c.close(),
  async () => (await visit('the light file goes silent once', light, hang, 1)).c.close(),
  async () => (await visit('the music goes silent', /track\.mp3/, hang, 99)).c.close(),
  async () => (await visit('fonts and pictures go silent', /\.(woff2|webp|jpg|png)/, hang, 99)).c.close(),
  async () => (await visit('the script goes silent once', js, hang, 1)).c.close(),
  async () => { const { c, p } = await visit('the script stays gone: a message and a button', js, gone, 3, 'stuck'); await p.click('#stuck button'); ok('Try again opens the room', await p.waitForSelector('#loading.ready', { timeout: 40000 }).then(() => true, () => false)); await c.close(); },
  async () => { const v = await visit('no storage: no endless reloading', js, gone, 99, 'stuck', 30000, () => { Object.defineProperty(window, 'sessionStorage', { get() { throw new Error('blocked'); } }); }); await v.p.waitForTimeout(3000); ok('it stayed on one load', v.loads() === 1, v.loads()); await v.c.close(); },
];
const next = async () => { while (jobs.length) await jobs.shift()(); }; await Promise.all([next(), next(), next(), next()]);
console.log(bad ? `${bad} failed` : 'all good'); await b.close(); process.exit(bad ? 1 : 0);
