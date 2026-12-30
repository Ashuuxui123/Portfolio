// The little game on the handheld: walk to a house, press A to open its link.
import { PIXEL, SANS } from './art.js';
export const GAME = { w: 260, h: 450 };
export function makeGame(links, name, open, blip) {
  const g = { ok: 'A', on: false, x: 130, y: 236, dir: { x: 0, y: 0 }, face: 1, walk: 0, near: -1, msg: '' };
  const homes = links.map((l, i) => ({ x: 62 + (i % 2) * 136, y: 120 + (i >> 1) * 214, c: ['#e2574c', '#4a7fd6', '#e9a23b', '#8a5bc7'][i % 4], l }));
  const sky = '#eef6f3', px = (x, a, b, w, h, c) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), w, h); };
  const text = (x, s, a, b, size, c, al = 'center') => { x.fillStyle = c; x.font = `${size}px ${PIXEL}`; x.textAlign = al; x.fillText(s, a, b); };
  const say = (x, s, a, b, size, c, w = 700) => { x.fillStyle = c; x.font = `${w} ${size}px ${SANS}`; x.textAlign = 'center'; x.fillText(s, a, b); }; // pixel letters are only readable when large, so small text is plain
  const bush = (x, a, b) => { px(x, a, b, 44, 22, '#3f8f3c'); px(x, a + 6, b - 8, 30, 10, '#57ad4a'); px(x, a + 14, b - 14, 14, 8, '#6fc25a'); px(x, a + 12, b + 2, 5, 5, '#e2574c'); px(x, a + 28, b - 3, 5, 5, '#ffd76b'); };
  const cloud = (x, a, b) => { px(x, a, b, 56, 10, '#a9dbe8'); px(x, a + 10, b - 8, 32, 9, '#c4e8f0'); };
  g.start = () => { if (!g.on) { g.on = true; blip?.(520); } };
  g.stop = () => { g.on = false; g.dir.x = g.dir.y = 0; };
  g.act = () => { if (!g.on) return g.start(); if (g.near >= 0) { const l = links[g.near]; blip?.(780); if (l.href) open(l); else g.msg = 'No link added yet'; } };
  g.tick = (dt) => { if (!g.on) return; const s = dt * 0.085; if (g.dir.x || g.dir.y) { g.walk += dt; g.msg = ''; if (g.dir.x) g.face = Math.sign(g.dir.x); g.x = Math.max(16, Math.min(244, g.x + g.dir.x * s)); g.y = Math.max(70, Math.min(420, g.y + g.dir.y * s)); for (const h of homes) if (Math.abs(g.x - h.x) < 34 && g.y > h.y - 38 && g.y < h.y + 30) { g.x -= g.dir.x * s; g.y -= g.dir.y * s; } } const was = g.near; g.near = homes.findIndex((h) => Math.abs(g.x - h.x) < 36 && Math.abs(g.y - h.y - 38) < 26); if (g.near >= 0 && was !== g.near) blip?.(640); };
  g.draw = (x, t) => {
    if (!g.on) { px(x, 0, 0, 260, 450, sky); cloud(x, 40 + Math.sin(t / 4000) * 6, 46); cloud(x, 176, 28); say(x, `${name} presents`, 130, 112, 15, '#2f7f9c'); text(x, 'PIXEL', 130, 186, 34, '#58b2cf'); text(x, 'POST', 130, 230, 34, '#58b2cf'); say(x, 'Find me online', 130, 258, 15, '#2f7f9c'); if (Math.floor(t / 550) % 2) text(x, '▶', 44, 312, 11, '#d9402f'); text(x, 'START GAME', 138, 313, 14, '#d9402f'); say(x, `Press ${g.ok} to start`, 130, 342, 15, '#2c6480'); say(x, 'Arrows to walk', 130, 362, 15, '#2c6480'); for (let i = 0; i < 6; i++) bush(x, i * 46 - 6, 428); }
    else { px(x, 0, 0, 260, 450, '#8fd07a'); for (let i = 0; i < 40; i++) px(x, (i * 67) % 256, (i * 113) % 446, 4, 3, '#7dbf69'); px(x, 116, 0, 28, 450, '#ecd9a0'); for (const h of homes) px(x, Math.min(h.x, 130), h.y + 28, Math.abs(h.x - 130), 16, '#ecd9a0'); homes.forEach((h, i) => { px(x, h.x - 32, h.y - 10, 64, 38, '#fbf0d8'); px(x, h.x - 38, h.y - 24, 76, 16, h.c); px(x, h.x - 28, h.y - 34, 56, 10, h.c); px(x, h.x - 7, h.y + 8, 14, 20, '#7a4a2c'); px(x, h.x - 25, h.y, 10, 10, '#9fd4ee'); px(x, h.x + 15, h.y, 10, 10, '#9fd4ee'); const hot = g.near === i; px(x, h.x - 48, h.y - 66, 96, 26, hot ? '#d9402f' : '#1d2440'); px(x, h.x - 4, h.y - 40, 8, 6, hot ? '#d9402f' : '#1d2440'); say(x, h.l.title, h.x, h.y - 47, 18, '#fff'); });
      const b = Math.floor(g.walk / 140) % 2, a = g.x, c = g.y; px(x, a - 8, c + 13, 16, 3, 'rgba(0,40,0,.25)'); px(x, a - 6, c + 6 + b, 4, 8 - b, '#2a3f9e'); px(x, a + 2, c + 7 - b, 4, 7 + b, '#2a3f9e'); px(x, a - 8, c - 6, 16, 13, '#dc9037'); px(x, a - 7, c - 20, 14, 14, '#efbf98'); px(x, a - 8, c - 23, 16, 7, '#3a1f1a'); px(x, a - 8 + (g.face > 0 ? 0 : 13), c - 18, 3, 9, '#3a1f1a'); px(x, a + g.face * 3 - 1, c - 13, 2, 3, '#23150f');
      if (g.near >= 0) { px(x, 8, 198, 244, 56, '#1d2440'); px(x, 11, 201, 238, 50, '#fbf7ee'); say(x, g.msg || links[g.near].title, 130, 222, 20, '#1d2440'); if (!g.msg) say(x, `Press ${g.ok} to open`, 130, 242, 16, '#c02f20'); } else { px(x, 50, 10, 160, 26, '#fbf7ee'); say(x, 'Walk to a house', 130, 29, 17, '#1d2440'); } }
  };
  return g;
}
