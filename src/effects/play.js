// Runs one interaction inside its project page, with the same controls visitors get on the Framer site.
import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { SPECS } from './specs.js';
const face = (n) => ({ src: `./effects/face-${n}.webp` }), faces = Array.from({ length: 12 }, (_, i) => face(i + 1));
const load = { // each effect is its own download
  'particle-scatter': ['particle', () => import('./ParticleScatter.js')], 'blueprint-reveal': ['blueprint', () => import('./BlueprintReveal.js'), { image: { src: './effects/house.webp' } }], 'fluid-cursor': ['fluid', () => import('./FluidCursor.js')],
  'text-pressure': ['pressure', () => import('./TextPressure.js')], 'carousel-ring': ['ring', () => import('./CarouselRing.js'), { images: faces }], 'image-trail': ['trail', () => import('./ImageTrail.js'), { images: faces }],
  'cloth-flag': ['flag', () => import('./ClothFlag.js')], 'metaball-lava': ['lava', () => import('./MetaballLava.js')], 'dot-wordmark': ['wordmark', () => import('./DotWordmark.js')],
};
const el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };

export function mount(hero, slug, title) {
  const [kind, get, extra] = load[slug], spec = SPECS[kind], small = innerWidth <= 700, touch = matchMedia('(pointer: coarse)').matches;
  // Phones start from the lighter settings the Framer cards use.
  const start = { ...spec.base, ...(small ? spec.card || (kind === 'particle' ? { count: 60000, pointSize: 1.1 } : { brush: 110 }) : null), ...(small && kind === 'pressure' ? { maxWidth: 85, radius: 120 } : null) }; // so pressed letters stay on a narrow screen
  let vals = { ...start }, touched = false, root, Effect, timer, gone = false;
  const live = el('div', 'live'), stage = el('div', 'stage'), box = el('div', 'stage-box'), hint = el('p', 'hint', kind === 'ring' ? 'Drag to spin' : touch ? 'Drag your finger over it' : 'Move your cursor over it');
  stage.dataset.kind = kind; stage.setAttribute('role', 'img'); stage.setAttribute('aria-label', `${title}, running live`); stage.append(box); stage.addEventListener('pointerdown', () => hint.classList.add('off')); stage.addEventListener('pointermove', () => { clearTimeout(hint.t); hint.t = setTimeout(() => hint.classList.add('off'), 1800); }, { once: true });
  const draw = () => {
    if (gone) return; const s = { position: 'absolute', inset: 0, width: '100%', height: '100%' }, p = { ...vals, ...extra, ...(touched ? { assemble: false, drawIn: 0 } : null) }, scale = vals.scale || 1, ground = vals.paper || vals.background;
    stage.style.background = kind === 'blueprint' ? '#101318' : ground; box.style.cssText = `width:${scale * 100}%;height:${scale * 100}%;background:${ground};border-radius:${scale < 1 ? 14 : 0}px`;
    root.render(kind === 'wordmark' ? h('div', { style: { ...s, display: 'grid', placeItems: 'center' } }, h(Effect, { ...p, style: { position: 'relative', width: '88%', aspectRatio: '5.2 / 1' } })) : h(Effect, { ...p, style: kind === 'pressure' ? { ...s, left: '5%', width: '90%' } : s }));
  };

  const panel = el('details', 'adjust', '<summary>Adjust the effect</summary><div class="knobs"></div><button type="button" class="reset">Reset</button>'), knobs = panel.querySelector('.knobs'), paint = []; panel.open = !small;
  const set = (k, v, now) => { vals = { ...vals, [k]: v }; touched = true; paint.forEach((f) => f()); clearTimeout(timer); now || k === 'scale' ? draw() : (timer = setTimeout(draw, 180)); };
  for (const s of spec.sliders) { const l = el('label', 'knob', `<span>${s.label}</span><output></output><input type="range" min="${s.min}" max="${s.max}" step="${s.step}">`), i = l.querySelector('input'); i.oninput = () => set(s.k, +i.value); paint.push(() => { i.value = vals[s.k]; l.querySelector('output').textContent = (s.fmt || String)(vals[s.k]); }); knobs.append(l); }
  const choice = (label, k, options, look) => { const g = el('div', 'knob', `<span>${label}</span><div class="picks" role="group" aria-label="${label}"></div>`); options.forEach((o, i) => { const b = el('button', ''); b.type = 'button'; look(b, o, i); b.onclick = () => set(k, o, true); paint.push(() => b.setAttribute('aria-pressed', vals[k] === o)); g.lastChild.append(b); }); knobs.append(g); return g; };
  spec.segs.forEach((g) => choice(g.label, g.k, g.options, (b, o, i) => { b.textContent = g.titles[i]; }));
  choice(spec.colors.label, spec.colors.k, spec.colors.options, (b, o, i) => { b.style.background = o; b.setAttribute('aria-label', `${spec.colors.label} ${i + 1}`); }).classList.add('dots');
  panel.querySelector('.reset').onclick = () => { clearTimeout(timer); vals = { ...start }; touched = false; paint.forEach((f) => f()); draw(); }; paint.forEach((f) => f());

  get().then((m) => { if (gone) return; Effect = m.default; root = createRoot(box); live.append(stage, hint, panel); hero.replaceChildren(live); draw(); }).catch((e) => console.warn('The effect did not load.', e));
  return () => { gone = true; clearTimeout(timer); clearTimeout(hint.t); root?.unmount(); };
}
