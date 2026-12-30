// Everything that opens on top of the room: case studies, the papers on the wall, and the book.
import gsap from 'gsap';
import * as art from './art.js';
import { esc, rich, tag } from './text.js';
const $ = (s, el = document) => el.querySelector(s);
const pic = (p, w, h) => { const c = art.canvas(w, h, (x) => art.project(x, p, 0, 0, w, h)); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Picture for ${p.title}`); return c; };
const photo = (f, i) => { if (f.src) { const m = new Image(); m.src = f.src; m.alt = f.title; return m; } const c = art.canvas(720, 540, (x) => art.photo(x, i, 0, 0, 720, 540)); c.setAttribute('role', 'img'); c.setAttribute('aria-label', f.title); return c; };

// On phones the tap that opens a sheet ends as a click on the sheet itself, so only a click whose press also began on the sheet can close it, however slow the phone is.
function wire(d, close) { let pressed = false; d.onpointerdown = () => { pressed = true; }; d.onclick = (e) => { if (e.detail && !pressed) return; if (e.target === d || e.target.closest('.x')) close(); }; d.oncancel = (e) => { e.preventDefault(); close(); }; d.addEventListener('leave', close, { once: true }); }

const scenes = ['<circle cx="150" cy="90" r="34" fill="none" stroke="#5fd0b8" stroke-width="4"/><path d="M150 68v22l15 10" fill="none" stroke="#f0a45e" stroke-width="4" stroke-linecap="round"/><path d="M60 150h180" stroke="#3a3a42" stroke-width="4"/>', '<path d="M50 130c30-70 50 20 80-30s40 40 60-10 40 0 60-40" fill="none" stroke="#5fd0b8" stroke-width="4" stroke-linecap="round"/><circle cx="130" cy="100" r="8" fill="#f0a45e"/><path d="M50 150h200" stroke="#3a3a42" stroke-width="4"/>', '<rect x="70" y="52" width="70" height="86" rx="8" fill="none" stroke="#3a3a42" stroke-width="4"/><rect x="160" y="52" width="70" height="86" rx="8" fill="none" stroke="#5fd0b8" stroke-width="4"/><path d="M118 95h64m-12-10 12 10-12 10" fill="none" stroke="#f0a45e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'];
const img = (s, alt) => `<img src="${esc(s.src)}" width="${s.w}" height="${s.h}" alt="${esc(alt)}" decoding="async">`;
// Interactions run live in place of the big picture. The code for them is only downloaded when one is opened; the picture stays if that fails.
let stop = null;
function play(hero, p) { let gone = false, end; stop = () => { gone = true; end?.(); }; import('./effects/play.js').then((m) => { if (!gone) end = m.mount(hero, p.play, p.title); }).catch((e) => console.warn('The effect did not load.', e)); }
export function openStudy({ project: p, next, still, onNext, onClose }) {
  const d = $('#study'); let going = false; stop?.(); stop = null;
  d.innerHTML = `<button class="x" type="button" aria-label="Close"></button><article>
    <div class="col hero"></div><div class="col cta"${p.link || p.linkNote ? '' : ' hidden'}>${p.link ? `<a class="pill" href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.linkText || 'Open the live version')}&nbsp; ↗</a><span>${esc(p.linkNote)}</span>` : p.linkNote ? `<span class="tag">Sample</span><span>${esc(p.linkNote)}</span>` : ''}</div>
    <div class="col"><h1 id="study-title">${esc(p.title)}</h1><p class="lead">${rich(p.lead)}</p><dl>${p.facts.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></div>
    ${p.sections.map((s) => `<section class="col"><h2>${esc(s.h)}</h2><p>${esc(s.p)}</p>${s.steps ? `<div class="three">${s.steps.map(([a, b], i) => `<div class="step"><svg viewBox="0 0 300 190" aria-hidden="true">${scenes[i % 3]}</svg><b>0${i + 1} / ${esc(a)}</b><p>${esc(b)}</p></div>`).join('')}</div>` : ''}${s.dials ? `<div class="three">${s.dials.map(([n, u, t], i) => `<div class="dial"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" fill="none" stroke="#2d2d33" stroke-width="7"/><circle cx="60" cy="60" r="50" fill="none" stroke="#f0a45e" stroke-width="7" stroke-linecap="round" pathLength="100" stroke-dasharray="${[70, 45, 22][i % 3]} 100" transform="rotate(-90 60 60)"/><text x="60" y="66">${esc(n)}</text><text x="60" y="83">${esc(u)}</text></svg><p>${esc(t)}</p></div>`).join('')}</div>` : ''}${s.pic ? `<figure>${img(s.pic, '')}</figure>` : s.wide ? '<figure></figure>' : ''}</section>`).join('')}
    <div class="col"><button class="next" type="button"><span><small>Next project</small>${esc(next.title)}</span><span aria-hidden="true">→</span></button></div></article>`;
  if (p.hero) { $('.hero', d).innerHTML = img(p.hero, `${p.title}, ${p.sub}`); if (p.play) play($('.hero', d), p); } else $('.hero', d).append(pic(p, 1388, 1388)); d.querySelectorAll('figure:empty').forEach((f) => f.append(pic(p, 1920, 1080)));
  if (!d.open) { d.showModal(); if (!still) gsap.fromTo(d, { opacity: 0, y: 40, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: 'power3.out', clearProps: 'transform' }); }
  d.scrollTop = 0; $('.x', d).focus({ preventScroll: true });
  // Blocks rise a little as they come into view, one after another.
  if (!still) { const els = d.querySelectorAll('.hero, .cta, h1, .lead, dl, section > *, .next'); gsap.set(els, { opacity: 0, y: 22 }); const io = new IntersectionObserver((list) => { const seen = list.filter((e) => e.isIntersecting).map((e) => e.target); seen.forEach((e) => io.unobserve(e)); if (seen.length) gsap.to(seen, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.09 }); }, { root: d, rootMargin: '0px 0px -6% 0px' }); els.forEach((e) => io.observe(e)); }
  const close = () => { if (going) return; going = true; const end = () => { stop?.(); stop = null; d.close(); gsap.set(d, { clearProps: 'all' }); onClose(); }; still ? end() : gsap.to(d, { opacity: 0, y: 30, duration: 0.25, ease: 'power2.in', onComplete: end }); };
  wire(d, close); $('.next', d).onclick = onNext;
}

export function openPaper(kind, { journey: j, photos }, still, onClose) {
  const d = $('#sheet'), x = '<button class="x" type="button" aria-label="Close"></button>', pins = [['#d9573f', 'left:14px;top:14px'], ['#e0a93c', 'right:14px;top:14px'], ['#3a69c9', 'left:14px;bottom:14px'], ['#d9573f', 'right:14px;bottom:14px']].map(([c, s]) => `<i class="pin" style="--p:${c};${s}"></i>`).join(''); let going = false;
  if (kind === 'journey') d.innerHTML = `<div class="paper journey">${pins}${x}<h2>${esc(j.title)}</h2><p class="line">${esc(j.line)} ${tag(j.sample)}</p><ol>${j.stops.map((s) => `<li class="${s.now ? 'now' : ''}">${s.now ? '<span class="stamp">NOW</span>' : ''}<small>${esc(s.field)}</small><strong>${esc(s.year)}</strong><hr><b>${esc(s.place)}</b><p>${esc(s.role)}</p><span>${esc(s.when)}</span><i>${esc(s.where)}</i></li>`).join('')}</ol><p class="path">${j.path.map(esc).join(' &nbsp;→&nbsp; ')}</p></div>`;
  if (kind === 'poster') { d.innerHTML = `<div class="paper poster">${x}</div>`; const c = art.poster(); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Poster that reads: one more draft'); $('.paper', d).append(c); }
  if (kind === 'strip') { d.innerHTML = `<div class="paper strip">${x}${photos.map((f) => `<figure><figcaption>${esc(f.title)} ${tag(!f.src)}</figcaption></figure>`).join('')}</div>`; d.querySelectorAll('figure').forEach((f, i) => f.prepend(photo(photos[i], i))); }
  const p = $('.paper', d), tilt = kind === 'poster' ? 1.2 : -1; d.showModal(); d.scrollTop = 0; still ? gsap.set(p, { rotation: tilt }) : gsap.fromTo(p, { y: innerHeight * 0.6, rotation: tilt * 5, opacity: 0 }, { y: 0, rotation: tilt, opacity: 1, duration: 0.55, ease: 'power3.out' });
  const close = () => { if (going) return; going = true; const end = () => { d.close(); onClose(); }; still ? end() : gsap.to(p, { y: innerHeight * 0.5, rotation: tilt * 4, opacity: 0, duration: 0.28, ease: 'power2.in', onComplete: end }); }; wire(d, close);
}

// One spread a chapter, or one page at a time on phones. Pages curl over the spine, by button, arrow key, tap or by dragging a page across.
export function openReader(book, from, name, still, onClose) {
  const d = $('#reader'), last = book.chapters.length * 2 - 2; let going = false, busy = null, drag = null, at = from * 2; const one = () => innerWidth <= 700; // at: the left page of the open spread, or on phones the page itself
  const page = (p) => { const k = p >> 1, c = book.chapters[k], no = `${p === from * 2 + (one() ? 0 : 1) ? '<p class="drag"><span aria-hidden="true">←</span> Drag to flip the page</p>' : ''}<p class="no">${p + 1}</p>`; if (p % 2) return `<div class="body">${(c.text || []).map((t) => `<p>${esc(t)}</p>`).join('')}${c.list ? `<dl>${c.list.map(([t, x]) => `<dt>${esc(t)}</dt><dd>${esc(x)}</dd>`).join('')}</dl>` : ''}</div>${no}`; return `<small>Chapter ${k + 1}</small><h2>${esc(c.title)}</h2><p class="lead">${esc(c.lead)}</p>${c.pic ? `<img src="${esc(c.pic)}" alt="${esc(c.alt)}" draggable="false" style="object-position:${c.focus}">` : `<div class="big" aria-hidden="true">${k + 1}</div>`}${no}`; };
  d.innerHTML = '<button class="x" type="button" aria-label="Close"></button><div class="open"><div class="page l"></div><div class="page r"></div><div class="leaf" aria-hidden="true" hidden></div></div><nav class="glass"><button type="button" data-d="-1">Back</button><output></output><button type="button" data-d="1">Turn page</button></nav>';
  d.classList.add('fresh'); // the hint goes once a page has been turned
  const o = $('.open', d), l = $('.open > .l', d), r = $('.open > .r', d), leaf = $('.leaf', d), [b1, b2] = d.querySelectorAll('nav button'); let strips = [];
  const step = () => (one() ? 1 : 2), end = () => (one() ? last + 1 : last), can = (dir) => at + dir * step() >= 0 && at + dir * step() <= end();
  const left = (p) => { l.innerHTML = one() ? '' : page(p); }, right = (p) => { r.innerHTML = page(one() ? p : p + 1); };
  const rest = () => { if (!one()) at -= at % 2; left(at); right(at); leaf.hidden = true; leaf.replaceChildren(); strips = []; o.style.setProperty('--cast', 0); busy = null; $('output', d).textContent = one() ? `${at + 1} / ${last + 2}` : `${at / 2 + 1} / ${last / 2 + 1}`; b1.disabled = !can(-1); b2.disabled = !can(1); };
  // The turning page is cut into upright strips, each hinged on the one before, so the paper can curl.
  const lift = (dir) => {
    const a = dir > 0 ? at : at - step(), n = one() ? 8 : 10, W = o.clientWidth, H = o.clientHeight, pw = one() ? W : W / 2, w = pw / n, front = page(one() ? a : a + 1), back = one() ? '' : page(a + 2);
    left(a); right(a + step()); strips = []; let into = leaf; leaf.replaceChildren();
    for (let k = 0; k < n; k++) {
      const s = document.createElement('div'); s.className = 'strip3'; s.style.cssText = `width:${w}px;left:${k ? w : 0}px`;
      s.innerHTML = `<div class="cut"><div style="width:${W}px;height:${H}px;left:${-(W - pw) - k * w}px"><div class="page r">${front}</div></div></div><div class="cut under"><div style="width:${W}px;height:${H}px;left:${-(n - 1 - k) * w}px"><div class="page l">${back}</div></div></div>`;
      into.append(s); strips.push(s); into = s;
    }
    leaf.hidden = false; busy = { dir, t: dir > 0 ? 0 : 1 }; bend(busy.t);
  };
  const bend = (t) => { const arc = Math.sin(t * Math.PI), base = -180 * t + arc * 34, more = (-arc * 68) / (strips.length - 1); strips.forEach((s, k) => { s.style.transform = `rotateY(${(k ? more : base).toFixed(2)}deg)`; const lean = Math.abs(Math.sin(((base + more * k) * Math.PI) / 180)); s.style.setProperty('--sh', (lean * 0.3).toFixed(3)); }); o.style.setProperty('--cast', (arc * 0.2).toFixed(3)); };
  const settle = (done) => { const k = busy, to = (k.dir > 0) === done ? 1 : 0; k.tw = gsap.to(k, { t: to, duration: (one() ? 1.15 : 0.95) * Math.max(0.3, Math.abs(to - k.t)), ease: k.t > 0.02 && k.t < 0.98 ? 'power2.out' : 'power2.inOut', onUpdate: () => bend(k.t), onComplete: () => { if (done) { at += k.dir * step(); d.classList.remove('fresh'); } rest(); } }); };
  const turn = (dir) => { if (busy?.tw) busy.tw.progress(1); if (busy || !can(dir)) return; if (still) { at += dir * step(); return rest(); } lift(dir); settle(true); };
  rest(); d.showModal(); b2.focus({ preventScroll: true }); if (!still) gsap.fromTo(o, { opacity: 0, scale: 0.72, rotationX: 14 }, { opacity: 1, scale: 1, rotationX: 0, duration: 0.6, ease: 'power3.out' });
  const close = () => { if (going) return; going = true; busy?.tw?.kill(); const end = () => { d.close(); d.onkeydown = d.onwheel = null; onClose(); }; still ? end() : gsap.to(o, { opacity: 0, scale: 0.8, duration: 0.25, ease: 'power2.in', onComplete: end }); }; wire(d, close);
  $('nav', d).onclick = (e) => { const b = e.target.closest('[data-d]'); if (b) turn(+b.dataset.d); }; d.onkeydown = (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowDown') turn(1); else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') turn(-1); else return; e.preventDefault(); };
  // On phones a swipe to the left turns forward and a swipe to the right turns back; on the open spread it depends on which page is held.
  o.onpointerdown = (e) => { if (busy?.tw) busy.tw.progress(1); if (busy) return; const w = o.getBoundingClientRect(), side = e.clientX > w.left + w.width * (one() ? 0.35 : 0.5) ? 1 : -1; drag = { x: e.clientX, w: w.width, side, dir: one() ? 0 : side, v: 0, lx: e.clientX, lt: e.timeStamp }; o.setPointerCapture(e.pointerId); };
  o.onpointermove = (e) => { if (!drag || still) return; const dx = e.clientX - drag.x; if (!busy) { if (Math.abs(dx) < 6) return; const dir = dx < 0 ? 1 : -1; if ((drag.dir && dir !== drag.dir) || !can(dir)) return; drag.dir = dir; lift(dir); } drag.v = (e.clientX - drag.lx) / Math.max(1, e.timeStamp - drag.lt); drag.lx = e.clientX; drag.lt = e.timeStamp; busy.t = Math.min(1, Math.max(0, (drag.dir > 0 ? 0 : 1) - dx / (drag.w * (one() ? 1.4 : 1)))); // on phones the page passes the screen edge half way through
    bend(busy.t); };
  o.onpointerup = o.onpointercancel = (e) => { if (!drag) return; const dx = e.clientX - drag.x, g = drag; drag = null; if (busy && !busy.tw) { const p = g.dir > 0 ? busy.t : 1 - busy.t; settle(e.type !== 'pointercancel' && (p > 0.24 || (e.timeStamp - g.lt < 80 && -g.v * g.dir > 0.35))); } else if (!busy && e.type === 'pointerup') { if (Math.abs(dx) < 6) turn(g.side); else if (still && Math.abs(dx) > 36) turn(dx < 0 ? 1 : -1); } };
}
