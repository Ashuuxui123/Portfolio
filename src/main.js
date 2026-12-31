import './fonts.css';
import './style.css';
import * as THREE from 'three';
import gsap from 'gsap';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as content from './content.js';
import { buildRoom } from './room.js';
import { addLights, daylight, shutters } from './lights.js';
import { makeDay } from './day.js';
import { light, wave, wire, flatLight, patch } from './kit.js';
import * as art from './art.js';
import { makeGame, GAME } from './game.js';
import { openStudy, openPaper, openReader } from './overlays.js';
import { esc, rich, tag, hit as external } from './text.js';
import { chirp, clip, level } from './audio.js';
import { makeCat } from './cat.js';
import { choose, music } from './sound.js';
const PACE = 0.9; // how fast the camera moves between sections: 1 is 2.4 seconds a move, 0.9 is 2.7

const { site, folders, stops, letters, notes, links, book } = content;
gsap.ticker.lagSmoothing(0); // keep real time on slow machines
const $ = (s, el = document) => el.querySelector(s);
const query = new URLSearchParams(location.search), root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const setHash = (h) => { try { history.replaceState(null, '', h || location.pathname + location.search); } catch { /* some embeds refuse this */ } };

// ---------- words that do not need 3D ----------
$('.hello').textContent = site.hello; $('h1 span').textContent = site.name; $('.role span').textContent = site.role; $('.intro').innerHTML = rich(site.intro);
const pick = (el, label, color, delay) => { for (const k of ['sel', 'cur']) { const s = document.createElement('span'); s.className = k; s.setAttribute('aria-hidden', 'true'); s.style.cssText = `--c:${color};--d:${delay}s`; s.innerHTML = k === 'sel' ? '<svg><rect width="100%" height="100%" pathLength="100"/></svg><i></i><i></i><i></i><i></i>' : `<svg viewBox="0 0 18 18"><path d="M2 2l5.4 13.5 2.2-5.7 5.9-2.1z" fill="${color}" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/></svg><b>${esc(label)}</b>`; el.append(s); } };
pick($('h1 span'), site.tag, '#5b93ff', 1.2); pick($('.role span'), site.role, '#ee7c4a', 5.7);
if (site.resume) { $('#resume').href = site.resume; if (/^http/.test(site.resume)) { $('#resume').target = '_blank'; $('#resume').rel = 'noopener'; } else $('#resume').setAttribute('download', ''); }
$('#home').textContent = site.name.split(' ')[0]; $('#home').setAttribute('aria-label', `${site.name.split(' ')[0]}, back to the first screen`);
$('#dots').innerHTML = stops.map((s) => `<a href="#${s.id}" aria-label="${esc(s.nav)}"><span>${esc(s.nav)}</span></a>`).join('');
const dots = [...document.querySelectorAll('#dots a')];

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('#scene'), antialias: true, powerPreference: 'high-performance' }); } catch { plainPage(); }
const { boot } = window; boot.beat();
if (renderer) start().catch((e) => { console.error(e); boot.fail(e); }); else boot.ready();

// No WebGL: the same words as a normal page.
function plainPage() {
  root.classList.add('plain'); const el = document.createElement('div'); el.id = 'plain';
  const list = (a) => `<ul>${a.join('')}</ul>`;
  el.innerHTML = `<h1>${esc(site.name)}, ${esc(site.role.toLowerCase())}</h1><p>${rich(site.intro)}</p>${folders.map((f) => `<h2>${esc(f.name)}</h2>${list(f.projects.map((p) => `<li><b>${esc(p.title)}</b>: ${esc(p.sub)} ${tag(p.sample)}</li>`))}`).join('')}<h2>${esc(content.journey.title)}</h2>${list(content.journey.stops.map((s) => `<li>${esc(s.year)}: ${esc(s.role)}, ${esc(s.place)}</li>`))}<h2>${esc(book.title)}</h2>${book.chapters.map((c) => `<h3>${esc(c.title)}</h3>${c.text.map((t) => `<p>${esc(t)}</p>`).join('')}`).join('')}<h2>Say hi</h2>${list(links.map((l) => `<li>${l.href ? `<a href="${esc(l.href)}">${esc(l.title)}</a>` : esc(l.title)}</li>`))}`;
  document.body.append(el);
}

async function start() {
  const bar = $('#loading b'); let want = 0, shown = 0; const step = (v) => { want = Math.max(want, v); boot.beat(); };
  // The loader runs alone, to the end of its bar. The room behind it stays hidden until the visitor has chosen the sound.
  const song = music();
  const fill = () => { shown += (want - shown) * 0.2; bar.style.scale = `${shown} 1`; if (shown < 0.997) requestAnimationFrame(fill); }; fill();
  const fonts = ['600 40px "Geist Variable"', '500 40px "Caveat Variable"', '500 40px "Newsreader Variable"', 'italic 400 40px "Newsreader Variable"', '20px "Press Start 2P"'];
  await Promise.race([Promise.all(fonts.map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
  await Promise.race([art.preload(folders.flatMap((f) => f.projects.slice(0, 3).map((p) => p.image)).concat(content.photos.map((f) => f.src)).filter(Boolean)), new Promise((r) => setTimeout(r, 6000))]);
  step(0.35); await new Promise((r) => setTimeout(r, 30));

  // ---------- scene ----------
  const small = Math.min(innerWidth, innerHeight) < 700, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.04, 40);
  scene.background = new THREE.Color('#060512'); scene.add(camera);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.05).texture; scene.environmentIntensity = 0;
  const R = buildRoom(content), { O } = R; scene.add(R.room);
  O.shade.side = THREE.DoubleSide;
  const lamps = addLights(scene, small);
  if (import.meta.env.DEV && query.has('bake')) return (await import('./bake.js')).bake(R, lamps, scene, +query.get('bake'), +query.get('of'));
  shutters(scene); step(0.45); await loadLight(); step(0.65);

  async function loadLight() {
    const n = R.meshes.reduce((s, m) => s + m.geometry.attributes.position.count, 0), raw = query.has('nobake') ? null : await baked('./light.txt', n * 9);
    if (raw) return spread(raw, 'ABC', n); if (!query.has('nobake') && boot.again()) return new Promise(() => {}); // the file may belong to a build that was just replaced
    flatLight.value = 0.16; for (const m of R.meshes) for (const k of 'ABC') m.geometry.setAttribute(`bake${k}`, new THREE.BufferAttribute(new Uint8Array(m.geometry.attributes.position.count * 3), 3, true));
  }
  // A request that goes silent is dropped after 8 seconds and tried once more. A slow one that keeps arriving is left alone.
  async function text(url) {
    const stop = new AbortController(); let t = 0; const wait = () => { clearTimeout(t); t = setTimeout(() => stop.abort(), 8000); }; wait();
    try { const r = await fetch(url, { signal: stop.signal }); if (!r.ok) throw r.status; const read = r.body.getReader(), dec = new TextDecoder(); let s = ''; for (;;) { const { done, value } = await read.read(); if (done) return s + dec.decode(); s += dec.decode(value, { stream: true }); wait(); boot.beat(); } } finally { clearTimeout(t); }
  }
  async function baked(file, size) {
    const url = import.meta.glob(['./light.txt', './day.txt'], { query: '?url', import: 'default', eager: true })[file]; let raw = null;
    try { raw = new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(await text(url).catch(() => text(url))), (c) => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); } catch { return null; }
    if (raw.length !== size) { console.warn(`${file} is out of date. Run: npm run bake`); return null; } return raw;
  }
  function spread(raw, layers, total) { // hand every mesh its own share of the stored light
    for (let c = 0; c < layers.length * 3; c++) for (let i = 1, o = c * total; i < total; i++) raw[o + i] = (raw[o + i] + raw[o + i - 1]) & 255;
    let at = 0; for (const m of R.meshes) { const n = m.geometry.attributes.position.count; for (let l = 0; l < layers.length; l++) { const a = new Uint8Array(n * 3); for (let c = 0; c < 3; c++) { const o = (l * 3 + c) * total + at; for (let i = 0; i < n; i++) a[i * 3 + c] = raw[o + i]; } m.geometry.setAttribute(`bake${layers[l]}`, new THREE.BufferAttribute(a, 3, true)); } at += n; }
    // The poster's many small corners each stored their own bounced light, which showed as patches. One average keeps the paper even.
    for (const k of layers) { const a = O.sheet.geometry.attributes[`bake${k}`]; for (let c = 0; c < 3; c++) { let t = 0; for (let i = 0; i < a.count; i++) t += a.array[i * 3 + c]; t /= a.count; if (k === 'D') t *= 0.62; /* full daylight washed out the small print */ for (let i = 0; i < a.count; i++) a.array[i * 3 + c] = t; } }
  }

  // Three switches: the night itself, the desk lamp and the floor lamp. Everything that glows follows one of them.
  { // Phones: the photo strip does not fit beside the poster, so the same photos hang in a row below it.
    const g = new THREE.Group(), pic = art.tex(art.row(content.photos)), m = patch(new THREE.MeshStandardMaterial({ map: pic, emissiveMap: pic, emissive: '#ffffff', emissiveIntensity: 0.42, roughness: 0.85 }));
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.184), m)); for (const [x, a] of [[-0.33, 0.75], [0.33, -0.7]]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.026), patch(new THREE.MeshStandardMaterial({ color: '#e9d9b8', emissive: '#e9d9b8', emissiveIntensity: 0.2 }))); t.position.set(x, 0.086, 0.003); t.rotation.z = a; g.add(t); }
    g.position.set(-0.655, 1.3, 0.014); g.rotation.z = 0.012; g.visible = false; O.sheet.parent.parent.add(g); O.row = g;
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.19, 0.02), new THREE.MeshBasicMaterial()); h.visible = false; h.userData = { helper: true, id: 'strip', n: null }; g.add(h); R.hits.push(h);
  }
  const sw = { x: 1, y: 1, z: 0, screen: 1, string: 1 }, screenOn = O.screenMat.color, dusk = [];
  O.outside.traverse((o) => o.isMesh && dusk.push(o.material.color));
  const day = makeDay(O), sunUp = { v: 0 }; daylight(lamps, 0); // 0 is night, 1 is day, and the button at the bottom moves it slowly from one to the other
  // sw is how bright each light is. z, the floor lamp, stays off until a visitor pulls its cord.
  function lit() {
    const calm = 1 - 0.72 * day.v; light.value.set(sw.x, sw.y * calm, sw.z); lamps.forEach((l) => { l.intensity = l.userData.now * [sw.x, sw.y, sw.z][l.userData.layer]; });
    R.glows.forEach((g) => { g.material.opacity = calm * g.userData.op * (g.userData.n >= 0 ? Math.min(1, Math.max(0, sw.string * 24 - g.userData.n)) : sw[g.userData.layer] ?? 1); }); dusk.forEach((c) => c.setScalar(sw.x)); O.pageMats.forEach((m) => { m.emissiveIntensity = (0.5 - 0.42 * Math.min(1, sw.z)) * sw.x * calm; }); /* the open book stays readable with the lamp off */ screenOn.setScalar(sw.screen); O.game.mat.color.setScalar(sw.screen); scene.environmentIntensity = (0.1 + 0.12 * day.v) * sw.x; busy(100);
  }

  // ---------- day and night ----------
  const sunButton = $('#daynight'), DAWN = 7; let dayLight = null, turning = null; // DAWN: seconds from full night to full day
  function sunTo(v) { sunUp.v = v; day.set(v); daylight(lamps, v); root.style.setProperty('--day', (Math.round(v * 50) / 50).toString()); lit(); }
  // The daylight file is only fetched once the room is up, so it never slows the loader.
  const fetchDay = () => (dayLight ??= (async () => { const n = R.meshes.reduce((s, m) => s + m.geometry.attributes.position.count, 0), raw = await baked('./day.txt', n * 3); if (raw) spread(raw, 'D', n); else for (const m of R.meshes) m.geometry.setAttribute('bakeD', new THREE.BufferAttribute(new Uint8Array(m.geometry.attributes.position.count * 3).fill(112), 3, true)); })());
  async function turn(toDay) {
    sunButton.setAttribute('aria-checked', toDay); await fetchDay(); if ((sunButton.getAttribute('aria-checked') === 'true') !== toDay) return; // pressed again while loading
    wantDay = toDay;
    turning?.kill(); const to = +toDay, time = (still ? 1.2 : DAWN) * Math.max(0.25, Math.abs(to - sunUp.v)); [6, 7].forEach((i) => { lamps[i].shadow.autoUpdate = false; }); // only the sun's shadow moves all the way; the lamps catch up at the end
    turning = gsap.to(sunUp, { v: to, duration: time, ease: 'sine.inOut', onUpdate() { sunTo(sunUp.v); reshadow(120); }, onComplete() { turning = null; [6, 7].forEach((i) => { lamps[i].shadow.autoUpdate = true; }); sunTo(to); reshadow(300); } });
  }
  sunButton.addEventListener('click', () => { chirp(); turn(sunButton.getAttribute('aria-checked') !== 'true'); });

  // ---------- camera stops ----------
  // t: what to look at. d: direction from there to the camera. w, h: how much must fit. x: where it sits across the screen.
  const shots = {
    welcome: { t: [-0.248, 0.869, 0.3], d: [3.01, 1.27, 8.13], w: 7.95, h: 5.15, m: { t: [0.3, 1.15, 0.5], w: 3.3, h: 4.6 }, drift: 1 },
    work: { t: O.screen.getWorldPosition(new THREE.Vector3()).toArray(), d: [0, 0, 1], w: 0.764, h: 0.573, drift: 0, m: { w: 0.33, h: 0.42 } },
    experience: { t: [-0.695, 1.67, 0], d: [0.03, 0, 1], w: 1.56, h: 0.88, drift: 0.5, m: { t: [-0.655, 1.585, 0], d: [0, 0, 1], w: 0.87, h: 1.35, x: 0.45, y: 0.48 } },
    beyond: { t: [-3.38, 1.615, 2.35], d: [1, 0, 0], w: 1.24, h: 0.88, drift: 0.5, m: { w: 0.68, h: 1.1 } },
    shelf: { t: [-2.36, 1.33, 0.35], d: [0.24, 0.08, 1], w: 2.45, h: 1.42, drift: 0.8, m: { t: [-2.53, 1.33, 0.35], w: 1.08, h: 1.85 } },
    about: { t: [-2.18, 1.5, 0.95], d: [0.05, 0.04, 1], w: 0.8, h: 0.63, drift: 0, m: { w: 0.55, h: 0.7 } },
    letters: { t: [1.36, 0.78, 0.6], d: [-0.02, 0.62, 1], w: 1.0, h: 0.74, drift: 0.6, m: { t: [1.38, 0.8, 0.62], w: 0.72, h: 0.9 } },
    letter: { t: [1.54, 0.86, 0.6], d: [-0.02, 0.5, 1], w: 0.95, h: 0.72, drift: 0.3, m: { t: [1.42, 0.7, 0.62], w: 0.42, h: 0.66 } },
    'say-hi': { t: [1.185, 0.945, 0.41], d: [-0.1, 0.15, 1], w: 0.6, h: 0.445, x: 0.705, drift: 0, m: { w: 0.24, h: 0.62, y: 0.33, x: 0.44 } },
  };
  const rig = { p: new THREE.Vector3(), t: new THREE.Vector3(), ox: 0, oy: 0, drift: 1 };
  let W = 1, H = 1; const narrow = () => W <= 700;
  function pose(id) {
    const s = narrow() ? { ...shots[id], ...shots[id].m } : shots[id], tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(s.h / (2 * tan), s.w / (2 * tan * camera.aspect)), t = new THREE.Vector3(...s.t);
    return { p: new THREE.Vector3(...s.d).normalize().multiplyScalar(dist).add(t), t, ox: 0.5 - (s.x ?? 0.5), oy: 0.5 - (s.y ?? 0.5), drift: s.drift };
  }
  const mouse = { x: 0, y: 0, sx: 0, sy: 0, at: 0 }, headAt = new THREE.Vector3(O.me.position.x, 1.15, 1.35);
  function placeCamera() {
    const k = still ? 0 : rig.p.distanceTo(rig.t) * 0.022 * rig.drift; camera.position.copy(rig.p); camera.lookAt(rig.t); camera.translateX(mouse.sx * k); camera.translateY(-mouse.sy * k * 0.7); camera.lookAt(rig.t);
    camera.setViewOffset(W, H, rig.ox * W, rig.oy * H, W, H); camera.updateMatrixWorld();
    // Never fly through the person: they step out of the picture when the camera leans in to the desk.
    const c = camera.position, near = c.distanceTo(headAt) < 0.62 || (c.z < 1.75 && Math.abs(c.x - headAt.x) < 0.8 && c.y > 0.9); O.me.visible = O.chair.visible = !near;
  }

  // ---------- the cat on the first screen ----------
  const cat = makeCat(scene), petBox = $('#pet'), [petButton, petSays, petHint] = petBox.children, cp = new THREE.Vector3(), cq = new THREE.Vector3(), ptr = { x: 0, y: 0, at: -1e9 }; let catWait = 0, catHome = '', catDay = false, catSeen = 0, wantDay = false; petHint.textContent = matchMedia('(hover: hover)').matches ? 'Click me' : 'Tap me';
  // The floor under a point of the first screen, given as a share of its width and height.
  function floorAt(fx, fy) { const c = camera.clone(), s = pose('welcome'); c.clearViewOffset(); c.position.copy(s.p); c.lookAt(s.t); c.updateMatrixWorld(); const d = cq.set(fx * 2 - 1, 1 - fy * 2, 0.5).unproject(c).sub(s.p), o = s.p.clone().addScaledVector(d, -s.p.y / d.y); return o.set(THREE.MathUtils.clamp(o.x, -3.0, 3), 0, Math.max(o.z, 1.6)); }
  // By day it sleeps in front of the big plants. Where a narrow screen leaves those out of view, the plant beside the bookshelf has to do.
  function nook() {
    const c = camera.clone(), s = pose('welcome'); c.clearViewOffset(); c.position.copy(s.p); c.lookAt(s.t); c.updateMatrixWorld(); const big = new THREE.Vector3(2.08, 0, 1.42), to = big.clone().project(c).x < 0.82 ? big : H < 740 || W < 380 ? floorAt(0.2, 0.92) : new THREE.Vector3(-0.46, 0, 1.42); // on the smallest phones the words reach the plant, so it sleeps below them
    return [to, Math.atan2(s.p.x - to.x, s.p.z - to.z) + (to === big ? -0.95 : 0.95)];
  }
  function liveCat(now, dt) {
    const here = id() === 'welcome' && !root.classList.contains('intro-on'); if (!here || open) { petBox.hidden = true; return; }
    const home = `${W}x${H}`, n = narrow(), spot = () => { if (wantDay) return nook(); const to = floorAt(n ? 0.17 : 0.125, n ? 0.93 : 0.85), e = pose('welcome').p; return [to, Math.atan2(e.x - to.x, e.z - to.z) + (n ? 0.3 : 0.38)]; };
    const back = now - catSeen > 400; catSeen = now;
    if (!cat.root.visible) { catWait ||= now + 1400; if (now < catWait && !still) return; const [to, face] = spot(); if (still) cat.settle(to, face, wantDay); else cat.enter(floorAt(n ? 0.02 : 0.3, n ? 1.2 : 1.16), to, face, wantDay); catHome = home; catDay = wantDay; } else if (home !== catHome) { catHome = home; catDay = wantDay; cat.settle(...spot(), wantDay); } else if (wantDay !== catDay) { catDay = wantDay; if (still || back) cat.settle(...spot(), wantDay); else cat.move(...spot(), wantDay); } // day sends it to the plants, night brings it back
    cp.copy(cat.head.position).applyMatrix4(cat.root.matrixWorld).project(camera); cq.copy(cat.root.position).project(camera); const hx = (cp.x + 1) / 2 * W, hy = (1 - cp.y) / 2 * H, fy = (1 - cq.y) / 2 * H, fx = (cq.x + 1) / 2 * W, tall = Math.max(40, cat.root.scale.x * 0.5 * H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.distanceTo(cat.root.position)));
    const seen = now - ptr.at < 5000; if (!still) { cat.tick(dt, Math.atan2(camera.position.x - cat.root.position.x, camera.position.z - cat.root.position.z), seen ? { x: (ptr.x - hx) / tall, y: (ptr.y - hy) / tall } : null); if (cat.state.walking || cat.state.near > 0) busy(80); }
    if (flying) { petBox.hidden = true; return; } petBox.hidden = false; const top = Math.min(hy, fy) - tall * 0.34, w = Math.max(48, tall * 1.05), h = Math.max(48, fy - top + tall * 0.1), mid = (hx + fx) / 2;
    petButton.style.cssText = `width:${w.toFixed()}px;height:${h.toFixed()}px;transform:translate(${(mid - w / 2).toFixed(1)}px,${top.toFixed(1)}px)`; petSays.style.translate = `${Math.max(8, hx - petSays.offsetWidth / 2).toFixed(1)}px ${(top - 40).toFixed(1)}px`;
    petHint.classList.toggle('on', !cat.state.walking && !petSays.classList.contains('on')); petHint.style.translate = `${THREE.MathUtils.clamp(n && wantDay && fx < 90 && H >= 740 ? 8 : (n ? hx : (hx + fx) / 2) - petHint.offsetWidth / 2, 8, W - petHint.offsetWidth - 8).toFixed(1)}px ${(top + h + 2 > H - 26 ? top - 24 : top + h + 2).toFixed(1)}px`;
  }
  petButton.addEventListener('click', () => { const says = cat.pet(); petSays.textContent = says === 'purr' ? 'Purrrr ♥' : says === 'hiss' ? 'Hssss! Go away!' : says === 'grumble' ? ['Mrrrow! I was asleep.', 'Meeeow! Let me sleep.'][cat.state.cross - 1] : ['Meow!', 'Mew?', 'Meow meow!'][Math.floor(Math.random() * 3)]; clip(says, says === 'purr' || says === 'hiss' ? 1 : says === 'grumble' ? 1.04 - 0.08 * cat.state.cross : 0.92 + Math.random() * 0.2); petSays.classList.add('on'); clearTimeout(petButton.off); petButton.off = setTimeout(() => petSays.classList.remove('on'), /purr|grumble|hiss/.test(says) ? 1900 : 1200); busy(2000); });
  addEventListener('pointerdown', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.at = performance.now(); }); addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; ptr.x = e.clientX; ptr.y = e.clientY; ptr.at = performance.now(); }); document.documentElement.addEventListener('pointerleave', () => { ptr.at = -1e9; });

  // ---------- real pages laid exactly over the screen and the open book ----------
  const mA = new THREE.Matrix4(), mB = new THREE.Matrix4();
  function pin(el, obj, pw, ph, ew, eh, off = [0, 0, 0]) {
    mB.set(W / 2, 0, 0, W / 2, 0, -H / 2, 0, H / 2, 0, 0, 1, 0, 0, 0, 0, 1).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse).multiply(obj.matrixWorld);
    mA.set(pw / ew, 0, 0, off[0] - pw / 2, 0, -ph / eh, 0, off[1] + ph / 2, 0, 0, 1, off[2], 0, 0, 0, 1); const e = mB.multiply(mA).elements, k = 1 / e[15];
    el.style.transform = `matrix3d(${[e[0], e[1], 0, e[3], e[4], e[5], 0, e[7], 0, 0, 1 / k, 0, e[12], e[13], 0, e[15]].map((v) => +(v * k).toFixed(7)).join()})`;
  }
  const desk = $('#desk'), pages = $('#pages'), sharp = O.game.ctx.canvas; // up close, the game's own canvas lies over its 3D screen, so its words stay sharp on slow phones too
  sharp.id = 'game'; sharp.className = 'pinned'; sharp.hidden = true; sharp.setAttribute('aria-hidden', 'true'); desk.before(sharp);
  const show = (el, on) => { gsap.killTweensOf(el); if (on) { el.hidden = false; el.offsetWidth; el.classList.add('on'); } else { el.classList.remove('on'); gsap.delayedCall(0.2, () => { if (!el.classList.contains('on')) el.hidden = true; }); } };

  // ---------- drawing frames: full speed while something moves, about 30 a second otherwise ----------
  let activeUntil = 0, shadowUntil = 0, last = 0, slow = 0, count = 0, blocked = false; const maxRatio = query.has('dpr') ? +query.get('dpr') : Math.min(devicePixelRatio, 2); let ratio = maxRatio;
  const busy = (ms) => { activeUntil = Math.max(activeUntil, performance.now() + ms); }, reshadow = (ms) => { shadowUntil = Math.max(shadowUntil, performance.now() + ms); busy(ms); };
  const game = makeGame(links, site.name, external, chirp);
  function frame(now) {
    requestAnimationFrame(frame); if (blocked) return;
    const dt = Math.min(now - last, 100), active = now < activeUntil || game.on; if (!active && now - last < 30) return;
    if (active && !query.has('dpr')) { slow += dt; if (++count === 40) { if (slow / 40 > 24 && ratio > 0.9) { ratio = Math.max(0.9, ratio * 0.8); renderer.setPixelRatio(ratio); } slow = count = 0; } }
    last = now; const ease = 1 - Math.exp(-dt / 180);
    if (now - mouse.at > 1500) mouse.x = mouse.y = 0; // drift back to the middle when the mouse rests
    mouse.sx += (mouse.x - mouse.sx) * ease; mouse.sy += (mouse.y - mouse.sy) * ease; if (Math.abs(mouse.x - mouse.sx) + Math.abs(mouse.y - mouse.sy) > 0.002) busy(60);
    placeCamera();
    day.tick(now / 1000, dt / 1000, still); if (!still) O.cord.rotation.z = Math.sin(now / 1000 * 1.1) * 0.03;
    if (id() === 'shelf' && !flying || id() === 'about') liven(now / 1000, dt / 1000);
    if (now < shadowUntil) renderer.shadowMap.needsUpdate = true;
    if (id() === 'say-hi' || !still && now - drawn > 480 || !drawn) { drawn = now; game.tick(dt); const c = O.game.ctx; c.setTransform(3, 0, 0, 3, 0, 0); game.draw(c, now); if (!sharp.classList.contains('on')) O.game.tex.needsUpdate = true; }
    if (!sharp.hidden) pin(sharp, O.gameScreen, 0.133, 0.23, GAME.w, GAME.h);
    if (!desk.hidden && !desk.classList.contains('flat')) pin(desk, O.screen, 0.612, 0.361, art.DESK.w, art.DESK.h);
    if (!pages.hidden) pin(pages, O.book, 0.502, 0.314, 747, 467, [0, 0, 0.008]);
    liveCat(now, dt / 1000); placeHots(); renderer.render(scene, camera);
  }
  let drawn = 0;
  // The bookshelf stop: the robot looks around, blinks and wags its antenna, and the storybook glows in and out.
  const bot = { at: 0, look: 0, tilt: 0, want: 0, wantTilt: 0, blink: 1.2, sway: 0, speed: 0 };
  function liven(t, dt) {
    const beat = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.6); O.cover.emissiveIntensity = (0.55 + 0.35 * beat) * (1 - bk.v) + 0.32 * bk.v; if (bk.v < 0.02) O.bookGlow.material.opacity = Math.min(1, O.bookGlow.userData.op * (1.1 + 0.45 * beat)) * sw.x; if (still) return;
    const { head, eyes, antenna, tip } = O.robot;
    if (t > bot.at) { bot.at = t + 1.6 + Math.random() * 2.2; bot.want = [0.55, -0.35, 0.15, 0.75][Math.floor(Math.random() * 4)]; bot.wantTilt = (Math.random() - 0.5) * 0.28; bot.speed += (Math.random() > 0.5 ? 1 : -1) * 5; }
    const e = 1 - Math.exp(-dt * 5); bot.look += (bot.want - bot.look) * e; bot.tilt += (bot.wantTilt - bot.tilt) * e; head.rotation.set(0, bot.look, bot.tilt);
    eyes.position.x += ((bot.want - bot.look) * 0.012 - eyes.position.x) * Math.min(1, dt * 14); if (t > bot.blink) bot.blink = t + (Math.random() > 0.75 ? 0.32 : 2 + Math.random() * 2.4); const left = bot.blink - t; eyes.scale.y = left < 0.16 ? Math.max(0.08, Math.abs(left - 0.08) / 0.08) : 1;
    bot.speed += (-150 * bot.sway - 4 * bot.speed) * Math.min(dt, 0.033); bot.sway += bot.speed * Math.min(dt, 0.033); antenna.rotation.z = Math.max(-0.7, Math.min(0.7, bot.sway + 0.08 * Math.sin(t * 5))); tip.emissiveIntensity = 0.4 + 1.5 * Math.max(0, Math.sin(t * 3.2)) ** 3;
  }
  // Phones: the game buttons sit between the console and the card, so the console takes whatever height is left above them.
  function fitConsole() {
    game.ok = narrow() ? 'OK' : 'A'; O.strip.visible = !narrow(); O.row.visible = narrow(); if (!narrow()) return;
    const was = hi.hidden; hi.hidden = false; const card = hi.offsetHeight + 12; hi.hidden = was; const top = 68, foot = H - card - $('#keys').dataset.h - 22, tall = Math.max(150, foot - top);
    { const a = 66, b = H - 135; Object.assign(shots.experience.m, { h: 0.95 * H / (b - a), y: (a + b) / 2 / H }); } // poster and photos fill the space above the caption
    root.style.setProperty('--card', `${card}px`); Object.assign(shots['say-hi'].m, { h: 0.312 * H / tall, w: 0.2, y: (top + tall / 2) / H });
  }
  function resize() {
    W = innerWidth; H = innerHeight; camera.aspect = W / H; camera.updateProjectionMatrix(); renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); fitConsole(); desk.classList.toggle('flat', narrow()); if (narrow()) desk.style.transform = '';
    if (at >= 0) { flight?.progress(1); Object.assign(rig, pose(open === 'letter' ? 'letter' : id())); if (open === 'note') holdNote(true); } busy(300);
  }

  // ---------- flying between stops ----------
  let at = -1, flying = false, flight = null, open = null, waiting = null; const id = () => stops[at]?.id;
  const caption = $('#caption'), hi = $('#hi');
  function fly(to, time, via, done) {
    gsap.ticker.tick(); // after a stall gsap's clock is behind, and the move would skip ahead by that much
    flight?.kill(); const b = pose(to), a = { p: rig.p.clone(), t: rig.t.clone(), ox: rig.ox, oy: rig.oy, drift: rig.drift };
    if (still) { Object.assign(rig, b); flying = false; busy(300); return done?.(); }
    const path = via ? new THREE.CatmullRomCurve3([a.p, new THREE.Vector3(...via), b.p], false, 'centripetal') : null, k = { v: 0 }; flying = true; busy(time * 1000 + 500);
    flight = gsap.to(k, { v: 1, duration: time, ease: 'power2.inOut', onUpdate() { const u = k.v; path ? path.getPoint(u, rig.p) : rig.p.lerpVectors(a.p, b.p, u); rig.t.lerpVectors(a.t, b.t, u); for (const q of ['ox', 'oy', 'drift']) rig[q] = a[q] + (b[q] - a[q]) * u; }, onComplete() { flying = false; done?.(); } });
  }
  function go(i, instant = false) {
    i = THREE.MathUtils.clamp(i, 0, stops.length - 1); if (i === at) return; leave();
    const from = at, hop = from < 0 ? 0 : Math.abs(i - from); at = i; const s = stops[i];
    dots.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    setHash(i ? `#${s.id}` : ''); $('#hero').classList.toggle('off', i !== 0); $('#dim').classList.toggle('on', i === 0); $('#home').classList.toggle('on', i !== 0);
    if (i !== 0) clearTimeout(waiting);
    if (i > 0 && s.id === 'about') bookOut(true, instant);
    if (instant) { flight?.kill(); flying = false; Object.assign(rig, pose(s.id)); busy(300); return arrive(); }
    const pair = [stops[from]?.id, s.id].sort().join(), far = rig.p.distanceTo(pose(s.id).p);
    // Between the doorway and the computer, travel over the person's shoulder.
    const via = pair === 'welcome,work' ? [1.1, 1.72, 2.5] : pair === 'beyond,experience' ? [-1.1, 1.62, 2.2] : far > 2.2 && !pair.includes('welcome') ? [(rig.p.x + pose(s.id).p.x) / 2, 1.6, 3.1] : null;
    fly(s.id, (hop > 1 ? Math.min(6, 2.4 + far * 0.5) : 2.4) / PACE, via, arrive);
  }
  function arrive() {
    const s = stops[at]; if (s.title) { caption.innerHTML = `<small>${esc(s.top)}</small><h2>${esc(s.title)}</h2><p>${esc(s.text)}</p>`; reveal(caption, 14); }
    if (s.id === 'work') { row = 0; drawDesk(); show(desk, true); } if (s.id === 'about') { show(pages, true); gsap.delayedCall(0.2, () => pageText(false)); } if (s.id === 'say-hi') { show(sharp, true); reveal(hi, 14, 'x'); if (narrow()) reveal(keysBox, 0); } hots();
  }
  const keysBox = $('#keys');
  const reveal = (el, by, axis = 'y') => { el.hidden = false; gsap.killTweensOf(el); gsap.fromTo(el, { opacity: 0, [axis]: still ? 0 : -by }, { opacity: 1, [axis]: 0, duration: 0.45, ease: 'power3.out' }); };
  const hide = (el) => { if (el.hidden) return; gsap.killTweensOf(el); gsap.to(el, { opacity: 0, duration: 0.18, onComplete: () => { el.hidden = true; } }); };
  function leave() { // tidy up whatever this stop had open
    raise(null); if (open) shut(true); [caption, hi, keysBox].forEach(hide); show($('#more'), false); show(desk, false); show(pages, false); show(sharp, false); O.game.tex.needsUpdate = true; $('#hots').replaceChildren(); spots = []; game.stop(); keys.clear(); if (id() === 'about') { pageText(true); bookOut(false); }
  }
  function shut(fast) {
    const was = open; open = null; if (was === 'window') { win = null; if (!fast) drawDesk(true); } if (was === 'note') dropNote(); if (was === 'letter') { dropLetter(); hide($('#letter')); if (!fast) { fly('letters', 0.9, null, () => { reveal(caption, 14); hots(); }); } } if (was === 'note' && !fast) { reveal(caption, 14); hots(); }
  }

  // ---------- small pills that point at things ----------
  let spots = []; const v3 = new THREE.Vector3(), boxes = $('#hots');
  function hots() {
    boxes.replaceChildren(); spots = []; const add = (text, pos, act, main, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.className = `hot glass ${main ? 'main' : ''} ${cls}`; b.innerHTML = `<i></i><span>${text}</span>`; b.setAttribute('aria-label', text); b.onclick = act; boxes.append(b); spots.push({ el: b, pos: new THREE.Vector3(...pos) }); gsap.from(b, { opacity: 0, duration: 0.4, delay: 0.1 }); return b; };
    const s = id();
    if (s === 'experience') { add('Click to read', [-0.42, 2.015, 0.02], () => paper('journey'), true, 'at-journey'); narrow() ? add('See the photos', [-0.655, 1.165, 0.02], () => paper('strip'), true) : add('Photos', [-1.07, 1.915, 0.02], () => paper('strip'), false, 'at-strip'); add('View poster', [-1.35, 1.468, 0.02], () => paper('poster'), false, 'at-poster'); }
    if (s === 'beyond') add('Click a note to read', [-3.35, 1.945, 2.35], () => openNote(0), true);
    if (s === 'about' && narrow()) add('Open my story', [-2.18, 1.24, 0.95], () => pages.querySelector('.go').click(), true);
    if (s === 'letters') add('Click to read', [1.43, 0.87, 0.6], () => openLetter(0), true);
    if (s === 'shelf') { add('Open my story', [O.slot.x - 0.02, O.slot.y + 0.215, 0.42], () => go(at + 1), true, 'book'); const l = add(sw.z > 0.5 ? 'Turn off' : lampOn(), narrow() ? [-2.84, 0.98, 1.21] : [-2.845, 1.175, 1.21], toggleLamp, true, sw.z > 0.5 ? 'lit' : ''); l.id = 'lampswitch'; if (!narrow()) { spots.at(-1).corner = true; /* beside the cord's knob, never over it */ const t = document.createElement('div'); t.id = 'tip'; t.className = 'glass'; t.innerHTML = '<b>This one is about me.</b>Open it here, or keep going.'; boxes.append(t); spots.push({ el: t, pos: new THREE.Vector3(O.slot.x + 0.2, O.slot.y + 0.3, 0.42), corner: true }); gsap.from(t, { opacity: 0, duration: 0.4, delay: 0.3 }); } }
    placeHots();
  }
  function placeHots() { for (const s of spots) { v3.copy(s.pos).project(camera); const w = s.el.offsetWidth, h = s.el.offsetHeight, x = (v3.x + 1) / 2 * W - (s.corner ? 0 : s.el.classList.contains('main') ? w / 2 : 19), y = (1 - v3.y) / 2 * H - (s.corner ? 0 : h / 2); s.el.style.transform = `translate(${THREE.MathUtils.clamp(x, 8, W - w - 8).toFixed(1)}px, ${THREE.MathUtils.clamp(y, 8, H - h - 8).toFixed(1)}px)`; } }
  const lampOn = () => (narrow() ? 'Turn on' : 'Pull to turn on'); // the cord is out of view on phones
  function toggleLamp() { const on = sw.z < 0.5; chirp(); gsap.killTweensOf(O.cord.position); gsap.timeline().to(O.cord.position, { y: Math.min(1.34, O.cord.position.y), duration: 0.1 }).to(O.cord.position, { y: 1.38, duration: 0.5, ease: 'elastic.out(1,.4)' }); gsap.to(sw, { z: on ? 1 : 0, duration: still ? 0 : on ? 0.5 : 0.25, ease: on ? 'back.out(2)' : 'power2.out', onUpdate: lit, onComplete: lit }); busy(900); const b = $('#lampswitch'); if (b) { b.querySelector('span').textContent = on ? 'Turn off' : lampOn(); b.setAttribute('aria-label', on ? 'Turn off' : lampOn()); b.classList.toggle('lit', on); } }

  // ---------- the computer ----------
  let win = null; const clock = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  let row = 0; // which folder the row on the desktop starts at
  const picture = (p, w, h) => { if (p.image) { const m = new Image(); m.alt = ''; m.width = 760; m.height = 570; m.draggable = false; m.src = p.image; return m; } const c = art.canvas(w, h, (x) => art.project(x, p, 0, 0, w, h)); c.setAttribute('aria-hidden', 'true'); return c; };
  const flap = '<svg viewBox="0 0 262 141"><path d="M1 38c0-12 8-20 20-20h57c14 0 15-4 22-10 6-5 12-7 21-7h120c12 0 20 8 20 20v98c0 14-8 21-20 21H21c-13 0-20-8-20-21z" fill="url(#g)" stroke="#fff"/><path d="M33 113h196M33 122h196" stroke="#dcdce6" stroke-width="1.5"/><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#eeeef4"/></linearGradient></defs></svg>';
  function drawDesk(back) { show($('#more'), !win);
    desk.innerHTML = `<div class="menubar"><span>${esc(site.name)}</span><time>${clock()}</time></div>`;
    if (!win) { const box = document.createElement('div'); box.className = 'folders'; folders.forEach((f, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'folder'; b.innerHTML = `<span class="art">${flap}<em class="n">${f.projects.length}</em><em class="k">${esc(f.badge)}<u style="--d:${f.dot}"></u></em></span><strong>${esc(f.name)}</strong><small>${f.projects.length} projects · ${esc(f.kind)}</small>`; const a = b.querySelector('.art'); a.prepend(...f.projects.slice(0, 3).map((p) => picture(p, 200, 224))); b.onclick = () => openFolder(i, 0, a); box.append(b); }); const nav = document.createElement('div'); nav.className = 'slide'; nav.innerHTML = '<button class="round" type="button" aria-label="Previous folders">‹</button><button class="round" type="button" aria-label="More folders">›</button>'; const [l, r] = nav.children; l.onclick = () => shift(-1); r.onclick = () => shift(1); desk.append(box, nav); box.style.transition = 'none'; shift(0); box.offsetWidth; box.style.transition = ''; if (back === true && !still) gsap.from(box, { opacity: 0, scale: 0.96, duration: 0.35, ease: 'power3.out' }); return; }
    const f = folders[win.f], w = document.createElement('div'); w.className = 'window'; w.innerHTML = `<div class="tabs" role="tablist">${folders.map((g, i) => `<button type="button" role="tab" aria-selected="${i === win.f}" data-f="${i}">${esc(g.name)}</button>`).join('')}</div><button class="x" type="button" aria-label="Close"></button><div class="deck"></div><div class="foot"><div><h3></h3><p></p></div><button class="round" type="button" aria-label="Previous">‹</button><output></output><button class="round" type="button" aria-label="Next">›</button><button class="dark" type="button">${esc(f.cta)}</button></div>`;
    f.projects.forEach((p, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<b>${esc(p.title)}</b>`; b.prepend(picture(p, 524, 532)); b.onclick = () => (i === win.i ? study() : deal(i)); w.querySelector('.deck').append(b); });
    w.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => { win = { f: +b.dataset.f, i: 0 }; drawDesk(); desk.querySelector('[aria-selected=true]').focus({ preventScroll: true }); }; });
    w.querySelector('.x').onclick = () => shut(); const [p, n] = w.querySelectorAll('.round'); p.onclick = () => deal(win.i - 1); n.onclick = () => deal(win.i + 1); w.querySelector('.dark').onclick = study; desk.append(w); deal(win.i); const tabs = w.querySelector('.tabs'), cur = tabs.querySelector('[aria-selected=true]'); tabs.scrollLeft = cur.offsetLeft - (tabs.clientWidth - cur.offsetWidth) / 2;
  }
  // Slide the row of folders sideways. Returns false when there is nothing left on that side.
  function shift(d) {
    const box = desk.querySelector('.folders'); if (!box) return false; const one = narrow(), last = one ? folders.length - 1 : Math.max(0, folders.length - 3), to = Math.min(last, Math.max(0, row + d)), moved = to !== row; row = to;
    const step = box.children[1].offsetLeft - box.children[0].offsetLeft, x = one ? row * step : row * step * ((folders.length * step - 30 + 120 - desk.offsetWidth) / (last * step)); box.style.translate = `${-x}px 0`;
    const [l, r] = desk.querySelectorAll('.slide button'); l.disabled = row === 0; r.disabled = row === last; [...box.children].forEach((b, i) => { b.classList.toggle('out', i < row || i > row + (one ? 0 : 2)); }); return moved;
  }
  function deal(i) {
    const f = folders[win.f], n = f.projects.length; win.i = (i + n) % n; const p = f.projects[win.i], k = narrow() ? 0.8 : 1;
    [...desk.querySelectorAll('.deck button')].forEach((b, j) => { let o = ((j - win.i) % n + n) % n; if (o > n / 2) o -= n; const a = Math.abs(o); b.style.transform = `translate3d(${o * 268 * k}px, ${a ? 6 : 0}px, ${-a * 60}px) rotate(${o * 2}deg) scale(${a ? 0.72 : 1})`; b.style.zIndex = 9 - a; b.style.opacity = a > 1 ? 0 : 1; b.tabIndex = a ? -1 : 0; b.style.pointerEvents = a > 1 ? 'none' : ''; });
    desk.querySelector('.foot h3').innerHTML = `${esc(p.title)} ${tag(p.sample)}`; desk.querySelector('.foot p').textContent = p.sub; desk.querySelector('output').textContent = `${win.i + 1} / ${n}`;
  }
  function openFolder(f, i, from) {
    win = { f, i }; open = 'window'; const r = from && !still && !narrow() ? { x: from.closest('.folder').offsetLeft + 130, y: 34 + 230 } : null; drawDesk(); if (still) return; const w = desk.querySelector('.window');
    gsap.from(w, { opacity: 0, scale: 0.5, transformOrigin: r ? `${r.x - 16}px ${r.y - 46}px` : '50% 50%', duration: 0.45, ease: 'power3.out' }); if (!instantOpen) gsap.from(w.querySelector('.deck'), { opacity: 0, y: 40, duration: 0.5, delay: 0.08, ease: 'power3.out' });
  }
  let instantOpen = false; const slug = (p) => p.slug || p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  function study() {
    const f = folders[win.f], p = f.projects[win.i]; setHash(`#work/${slug(p)}`); blocked = true; root.classList.add('sheeted');
    openStudy({ project: p, next: f.projects[(win.i + 1) % f.projects.length], still, onNext: () => { deal(win.i + 1); study(); }, onClose: () => { blocked = false; root.classList.remove('sheeted'); setHash('#work'); busy(400); } });
  }

  // ---------- things on the wall ----------
  function paper(kind) { root.classList.add('sheeted'); open = 'paper'; openPaper(kind, content, still, () => { open = null; root.classList.remove('sheeted'); }); }
  let held = null; const pager = $('#pager');
  function openNote(i) {
    const n = notes.length; i = (i + n) % n; if (held) dropNote(); $('#hots').replaceChildren(); spots = []; hide(caption); open = 'note'; const o = O.notes[i]; held = { o, i, home: { p: o.position.clone(), q: o.quaternion.clone(), parent: o.parent } }; if (o.userData.home) held.home = o.userData.home; o.userData.home = held.home; holdNote();
    pager.innerHTML = `<button type="button" data-d="-1">Previous</button><output>${i + 1} / ${n}</output><button type="button" data-d="1">Next</button><button class="x" type="button" aria-label="Close"></button>`; if (pager.hidden) { pager.hidden = false; gsap.fromTo(pager, { opacity: 0 }, { opacity: 1, duration: 0.3 }); } else { gsap.killTweensOf(pager); gsap.set(pager, { opacity: 1 }); }
  }
  pager.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) b.dataset.d ? openNote(held.i + +b.dataset.d) : shut(); });
  function holdNote(now) { // peel from the top corner, then come up to the reader
    const { o } = held; gsap.killTweensOf([o.position, o.rotation]); camera.updateMatrixWorld(); o.userData.tl?.kill(); camera.attach(o); const z = 0.42, vh = 2 * z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), s = Math.min(vh * 0.56, vh * camera.aspect * 0.78) / 0.25, d = still || now ? 0 : 0.62; const q0 = o.quaternion.clone(), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -0.03)), k = { v: 0 }, p0 = o.position.clone(), s0 = o.scale.x;
    o.userData.tl = gsap.to(k, { v: 1, duration: d, ease: 'power3.inOut', onUpdate() { const u = k.v; o.position.lerpVectors(p0, v3.set(0, vh * 0.045, -z), u); o.position.y += Math.sin(u * Math.PI) * 0.03; o.scale.setScalar(s0 + (s - s0) * u); o.quaternion.slerpQuaternions(q0, q1, u); o.rotateX(-Math.sin(u * Math.PI) * 0.7); } }); reshadow(800); glowPaper(o, 0.42);
  }
  const glowPaper = (o, v) => o.traverse((m) => { if (m.material?.map && m.material.isMeshStandardMaterial) { m.material.emissiveMap = m.material.map; m.material.emissive.set('#ffffff'); if (!m.material.userData.ready) { m.material.userData.ready = true; m.material.emissiveIntensity = 0; m.material.needsUpdate = true; } gsap.to(m.material, { emissiveIntensity: v, duration: 0.5 }); } });
  function dropNote() { const { o, home } = held; held = null; hide(pager); o.userData.tl?.kill(); home.parent.attach(o); glowPaper(o, 0.3); const p0 = o.position.clone(), q0 = o.quaternion.clone(), s0 = o.scale.x, k = { v: 0 }; o.userData.tl = gsap.to(k, { v: 1, duration: still ? 0 : 0.5, ease: 'power3.inOut', onUpdate() { o.position.lerpVectors(p0, home.p, k.v); o.quaternion.slerpQuaternions(q0, home.q, k.v); o.scale.setScalar(s0 + (1 - s0) * k.v); } }); reshadow(700); }

  // ---------- the book ----------
  const bk = { v: 0 }, slot = new THREE.Vector3(O.slot.x, O.slot.y, O.slot.z + 0.105), out = new THREE.Vector3(-2.18, 1.5, 0.95), mid = new THREE.Vector3(O.slot.x, O.slot.y + 0.02, 0.8);
  function setBook() {
    const u = bk.v, a = THREE.MathUtils.smoothstep(u, 0, 0.42), b = THREE.MathUtils.smoothstep(u, 0.3, 0.8), c = THREE.MathUtils.smoothstep(u, 0.5, 1), B = O.book;
    B.position.lerpVectors(slot, mid, a).lerp(out, b); B.rotation.set(0, Math.PI * (1 - b), 0); const f = (Math.PI / 2) * (1 - c); O.bookL.rotation.y = f; O.bookR.rotation.y = -f; O.bookL.position.x = -0.012 * (1 - c); O.bookR.position.x = 0.012 * (1 - c); O.bookGlow.material.opacity = O.bookGlow.userData.op * (1 - a) * sw.x; O.bookLabel.visible = O.bookSpine.visible = c < 0.98 || true; busy(80);
  }
  function bookOut(on, instant) { gsap.killTweensOf(bk); gsap.to(bk, { v: on ? 1 : 0, duration: still || instant ? 0 : on ? 2.4 / PACE : 0.9, ease: 'power2.inOut', onUpdate: setBook, onComplete: setBook }); reshadow(on ? 2400 / PACE + 250 : 1600); }
  pages.innerHTML = `<div class="l"><small>${esc(site.name)}</small><h2>${esc(book.title)}</h2><p>${esc(book.sub)} ${tag(book.sample)}</p></div><button class="go" type="button">Open my story →</button><ol>${book.chapters.map((c, i) => `<li><button type="button" data-c="${i}"><i>0${i + 1}</i>${esc(c.title)}</button></li>`).join('')}</ol>`;
  pages.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; root.classList.add('sheeted'); open = 'reader'; openReader(book, +(b.dataset.c || 0), site.name, still, () => { open = null; root.classList.remove('sheeted'); }); });

  function pageText(on) { if (!on && id() !== 'about') return; art.drawPages(O.pageTex.image.getContext('2d'), on ? book : null, site.name); O.pageTex.needsUpdate = true; busy(200); } // the words on the pages are either painted or real, never both

  // ---------- letters ----------
  let nth = -1; const card = $('#letter');
  function openLetter(i) {
    const first = open !== 'letter'; open = 'letter'; if (first) { hide(caption); $('#hots').replaceChildren(); spots = []; fly('letter', 1.1); } dropLetter(); nth = i; const o = O.letters[i % O.letters.length], l = letters[i]; o.userData.home ??= { p: o.position.clone(), r: o.rotation.clone() };
    if (!still) gsap.killTweensOf([o.position, o.rotation]); const d = still ? 0 : 0.8; gsap.to(o.position, { x: -0.01, y: 0.1, z: -0.03, duration: d, ease: 'power3.out' }); gsap.to(o.rotation, { x: 1.12, y: 0, z: -0.1, duration: d, ease: 'power3.out' }); reshadow(1000);
    card.innerHTML = `<button class="exit" type="button">Exit&nbsp; ✕</button><small>LETTER ${i + 1} OF ${letters.length}</small><blockquote>“${esc(l.text)}”</blockquote><b>${esc(l.name)} ${tag(l.sample)}</b><span class="who">${esc(l.role)}</span><nav><button type="button" data-to="${i - 1}" ${i ? '' : 'disabled'}>‹&nbsp; Previous</button><i>${letters.map((_, k) => `<u class="${k === i ? 'on' : ''}"></u>`).join('')}</i><button type="button" data-to="${i + 1}" ${i < letters.length - 1 ? '' : 'disabled'}>Next&nbsp; ›</button></nav>`;
    if (first) { card.hidden = false; gsap.killTweensOf(card); gsap.fromTo(card, { opacity: 0, x: still ? 0 : 60 }, { opacity: 1, x: 0, duration: 0.6, delay: still ? 0 : 0.45, ease: 'power3.out' }); } else if (!still) gsap.from(card.querySelectorAll('blockquote, b, .who'), { opacity: 0, y: 10, duration: 0.35, stagger: 0.05 });
  }
  function dropLetter() { if (nth < 0) return; const o = O.letters[nth % O.letters.length], h = o.userData.home; nth = -1; gsap.killTweensOf([o.position, o.rotation]); gsap.to(o.position, { x: h.p.x, y: h.p.y, z: h.p.z, duration: still ? 0 : 0.5, ease: 'power3.inOut' }); gsap.to(o.rotation, { x: h.r.x, y: h.r.y, z: h.r.z, duration: still ? 0 : 0.5, ease: 'power3.inOut' }); reshadow(800); }
  card.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) b.dataset.to ? openLetter(+b.dataset.to) : shut(); });

  // ---------- say hi ----------
  const icons = { in: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M1.5 5.5h3v9h-3zM3 1.2a1.7 1.7 0 110 3.4 1.7 1.7 0 010-3.4zM6.4 5.5h2.8v1.3c.5-.9 1.5-1.5 2.7-1.5 2.300 0 2.900 1.500 2.900 3.700v5.500h-3V9.600c0-1-.2-1.800-1.200-1.800s-1.300.8-1.300 1.800v4.900h-2.900z"/></svg>', x: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 2l12 12M13.500 2L2.500 14"/></svg>', mail: '<svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="1.800" y="3.500" width="14.400" height="11" rx="2"/><path d="M2 5l7 5 7-5"/></svg>', web: '<svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="9" cy="9" r="7"/><path d="M2 9h14M9 2c5 5 5 9 0 14M9 2c-5 5-5 9 0 14"/></svg>' };
  hi.innerHTML = `<small>Say hi</small><h2>Find me online</h2><p>My links live inside this little console.</p><div class="play"><h3>How to play</h3><ol><li>Press A, or Enter, to start</li><li>Walk with the arrow keys or the pad</li><li>Stop at a house, then press A to open its link</li></ol></div><h3>Or reach me directly</h3><div class="chips">${links.map((l) => (l.href ? `<a class="chip" href="${esc(l.href)}" ${/^http/.test(l.href) ? 'target="_blank" rel="noopener"' : ''}>${icons[l.icon] || ''}${esc(l.title)}<small>${esc(l.text)}</small></a>` : `<span>${icons[l.icon] || ''}${esc(l.title)}<small>${esc(l.text)}</small></span>`)).join('')}</div>`;
  const keys = new Set(), aim = () => { game.dir.x = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0); game.dir.y = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0); };
  function pad(n, down) { if (['a', 'b'].includes(n)) { if (down) n === 'a' ? game.act() : game.stop(); } else { if (down && !game.on) game.start(); down ? keys.add(n) : keys.delete(n); aim(); } busy(300); }
  for (const b of keysBox.querySelectorAll('[data-n]')) { // phone buttons: hold an arrow to walk
    b.innerHTML = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.500 12.500 10 7l5.500 5.500"/></svg>';
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('down'); pad(b.dataset.n, true); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { b.classList.remove('down'); pad(b.dataset.n, false); });
  }
  keysBox.querySelector('.ok').addEventListener('click', () => { game.act(); busy(300); }); keysBox.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------- pointer ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), el = renderer.domElement;
  function pickAt(x, y) { ndc.set((x / W) * 2 - 1, 1 - (y / H) * 2); ray.setFromCamera(ndc, camera); return ray.intersectObjects(R.hits, false).map((h) => h.object.userData); }
  const jump = { poster: 'experience', strip: 'experience', journey: 'experience', note: 'beyond', shelf: 'shelf', book: 'shelf', lamp: 'shelf', screen: 'work', console: 'say-hi', pad: 'say-hi', letters: 'letters', chair: 'work' };
  function target(x, y) { const s = id(); return pickAt(x, y).find((q) => jump[q.id] === s && q.id !== 'shelf' && q.id !== 'chair'); }
  // Papers on the wall: the one under the pointer lifts, its pill opens, and the journey sheet curls at the corner.
  let up1 = null; const curl = { v: 0 }, flat = O.sheet.geometry.attributes.position.array.slice();
  function bend() { const p = O.sheet.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = flat[i * 3], y = flat[i * 3 + 1], t = Math.max(0, x / 0.35 + y / 0.2595 - 1.15) / 0.85; p.setXYZ(i, x - 0.045 * t * t * curl.v, y - 0.04 * t * t * curl.v, 0.05 * t * t * curl.v); } p.needsUpdate = true; O.sheet.geometry.computeVertexNormals(); O.pins[1].position.set(0.335 - 0.034 * curl.v, 0.245 - 0.03 * curl.v, 0.006 + 0.038 * curl.v); }
  for (const k of ['journey', 'strip', 'poster']) { const o = O[k]; o.userData.rest = { z: o.position.z, r: o.rotation.z }; o.traverse((m) => { if (m.material?.map) { const q = m.material; q.emissiveMap = q.map; q.emissive.set('#ffffff'); q.emissiveIntensity = k === 'poster' ? 0.12 : 0.3; o.userData.ink = q; q.userData.dim = q.emissiveIntensity; } }); }
  for (const o of O.notes) o.traverse((m) => { if (m.material?.map) { const q = m.material; q.emissiveMap = q.map; q.emissive.set('#ffffff'); q.emissiveIntensity = 0.3; } });
  function raise(k) {
    if (k === up1) return; const was = up1; up1 = k; for (const b of boxes.children) b.classList.toggle('show', !!k && b.classList.contains(`at-${k}`));
    const d = still ? 0 : 0.45, move = (q, on) => { const o = O[q], { rest, ink } = o.userData; gsap.to(o.position, { z: rest.z + (on ? 0.03 : 0), duration: d, ease: 'power3.out', overwrite: true }); gsap.to(o.rotation, { x: on ? -0.02 : 0, z: rest.r * (on ? (q === 'strip' ? -1.2 : 0.3) : 1), duration: d, ease: 'power3.out', overwrite: true }); gsap.to(ink, { emissiveIntensity: ink.userData.dim + (on ? 0.1 : 0), duration: d, overwrite: true }); if (q === 'journey') gsap.to(curl, { v: on ? 1 : 0, duration: d, ease: 'power3.out', overwrite: true, onUpdate: bend }); };
    if (was) move(was, false); if (k) move(k, true); reshadow(550);
  }
  boxes.addEventListener('focusin', (e) => raise(/at-(\w+)/.exec(e.target.className)?.[1] ?? null)); boxes.addEventListener('focusout', () => raise(null));
  function action(x, y) {
    const list = pickAt(x, y), s = id(), h = list.find((q) => jump[q.id] === s && q.id !== 'shelf' && q.id !== 'chair') || list[0]; if (!h || open) return null;
    if (jump[h.id] !== s) return s === 'say-hi' || s === 'work' ? null : () => go(stops.findIndex((q) => q.id === jump[h.id]));
    return { poster: () => paper('poster'), strip: () => paper('strip'), journey: () => paper('journey'), note: () => openNote(h.n), book: () => go(at + 1), lamp: toggleLamp, letters: () => openLetter(0), pad: () => pad(h.n, true) }[h.id] || null;
  }
  let lift = -1;
  function hover(x, y) { if (flying) return; const a = action(x, y); el.style.cursor = a ? 'pointer' : ''; const q = open ? null : target(x, y)?.id; raise(id() === 'experience' && O[q]?.userData.rest ? q : null); const n = id() === 'beyond' && !open ? pickAt(x, y).find((h) => h.id === 'note')?.n ?? -1 : -1; if (n !== lift) { for (const [k, z] of [[lift, 0], [n, 1]]) if (k >= 0 && O.notes[k] !== held?.o) { O.notes[k].userData.home ??= { p: O.notes[k].position.clone(), q: O.notes[k].quaternion.clone(), parent: O.notes[k].parent }; gsap.to(O.notes[k].rotation, { x: z ? -0.16 : 0, duration: 0.25, overwrite: true }); gsap.to(O.notes[k].position, { z: O.notes[k].userData.home.p.z + z * 0.024, duration: 0.25, overwrite: true }); } lift = n; reshadow(300); } }
  let down = null;
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; mouse.x = (e.clientX / W) * 2 - 1; mouse.y = (e.clientY / H) * 2 - 1; mouse.at = performance.now(); busy(400); if (e.target === el) hover(e.clientX, e.clientY); else raise(open ? null : /at-(\w+)/.exec(e.target.closest?.('.hot')?.className)?.[1] ?? null); });
  el.addEventListener('pointerdown', (e) => { const p = id() === 'say-hi' && !flying && pickAt(e.clientX, e.clientY).find((h) => h.id === 'pad'); down = { x: e.clientX, y: e.clientY, pad: p?.n, cord: id() === 'shelf' && !flying && !open && pickAt(e.clientX, e.clientY)[0]?.id === 'lamp' }; el.setPointerCapture(e.pointerId); if (p && p.n !== 'a') pad(p.n, true); }); // A waits for the finger to lift, because browsers only open links after a full tap
  // The lamp's cord follows a downward drag, and letting go after a real pull switches the lamp.
  el.addEventListener('pointermove', (e) => { if (!down?.cord) return; gsap.killTweensOf(O.cord.position); O.cord.position.y = 1.38 - Math.min(0.11, Math.max(0, e.clientY - down.y) * 0.0016); el.style.cursor = 'grabbing'; busy(400); });
  const up = (e) => {
    if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y, p = down.pad, cord = down.cord; down = null; if (cord) { el.style.cursor = ''; if (e.type === 'pointerup' && dy > 20 && dy > Math.abs(dx)) return toggleLamp(); gsap.to(O.cord.position, { y: 1.38, duration: 0.4, ease: 'elastic.out(1,.4)' }); busy(500); } if (p) return p !== 'a' ? pad(p, false) : e.type === 'pointerup' && pad('a', true); if (e.type === 'pointercancel') return;
    if (Math.hypot(dx, dy) < 9) { if (flying) return; if (open === 'note' || open === 'letter') return shut(); return action(e.clientX, e.clientY)?.(); }
    if (e.pointerType !== 'mouse' && !open && !flying && Math.max(Math.abs(dx), Math.abs(dy)) > 36) go(at + ((Math.abs(dy) > Math.abs(dx) ? dy : dx) < 0 ? 1 : -1));
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  // Swipes also work when they start on top of the words or the computer screen.
  let sx = null; desk.addEventListener('touchstart', (e) => { sx = e.target.closest('.tabs') ? null : e.touches[0].clientX; }, { passive: true });
  desk.addEventListener('touchend', (e) => { if (sx === null || flying) return; const d = e.changedTouches[0].clientX - sx, v = Math.abs(e.changedTouches[0].clientY - (sy ?? 0)); if (Math.abs(d) > 36 && Math.abs(d) > v) { if (open === 'window') deal(win.i + (d < 0 ? 1 : -1)); else if (!open) shift(d < 0 ? 1 : -1); } }, { passive: true });
  let sy = null; for (const t of [$('#hero'), $('#desk'), $('#pages'), $('#hots'), petBox, caption]) { t.addEventListener('touchstart', (e) => { sy = e.touches[0].clientY; }, { passive: true }); t.addEventListener('touchend', (e) => { const d = e.changedTouches[0].clientY - sy; if (!open && !flying && Math.abs(d) > 36 && !(t === desk && sx !== null && Math.abs(e.changedTouches[0].clientX - sx) > Math.abs(d))) go(at + (d < 0 ? 1 : -1)); }, { passive: true }); }

  // ---------- scroll: one gesture, one stop ----------
  let sum = 0, lastWheel = 0, lastSize = 0, lastWas = 0, wait = 0; const locked = () => open || document.querySelector('dialog[open]');
  addEventListener('wheel', (e) => {
    if (locked() || e.ctrlKey) return; if (hi.contains(e.target) && hi.scrollHeight > hi.clientHeight + 2) return;
    const now = e.timeStamp, d = e.deltaY * (e.deltaMode ? 30 : 1), size = Math.abs(d), gap = now - lastWheel, push = size > lastSize * 1.6 + 8 || (size >= 50 && size >= lastSize); // a fresh push grows, leftover momentum only fades
    lastWas = lastSize; lastWheel = now; lastSize = size; if (gap > 200) sum = 0; if (flying && at >= 0 && !intro) { sum = 0; wait = Math.max(wait, now + 60); return; } if (now < wait || (wait && gap < (size < lastWas ? 500 : 200) && !push)) return;
    wait = 0; sum += d; if (Math.abs(sum) < 20) return; const dir = Math.sign(sum); sum = 0; wait = now + 500; if (gate) return; if (intro) return skip(); go(at + dir);
  }, { passive: true });
  const walk = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, onButton = e.target.closest?.('button, a'); if (gate) { const b = [...document.querySelectorAll('.enter button')]; if (/^Arrow/.test(k) || (/^( |Enter)$/.test(k) && !onButton)) { e.preventDefault(); b[(b.indexOf(document.activeElement) + 1) % 2].focus(); } return; } if (intro) { if (/^(Arrow|Page| |Enter|Escape)/.test(k)) skip(); return; }
    if (k === 'Escape' && game.on) { game.stop(); keys.clear(); } else if (k === 'Escape' && open) shut(); else if (open === 'window' && /^Arrow(Left|Right)$/.test(k)) deal(win.i + (k === 'ArrowRight' ? 1 : -1)); else if (open === 'note' && /^Arrow(Left|Right)$/.test(k)) openNote(held.i + (k === 'ArrowRight' ? 1 : -1)); else if (open === 'letter' && /^Arrow(Left|Right)$/.test(k)) { const n = nth + (k === 'ArrowRight' ? 1 : -1); if (letters[n]) openLetter(n); } else if (open) return;
    else if (id() === 'say-hi' && k === 'Enter' && !onButton) game.act(); else if (id() === 'say-hi' && game.on && walk[k]) pad(walk[k], true);
    else if (flying) return; else if (id() === 'work' && /^Arrow(Left|Right)$/.test(k) && shift(k === 'ArrowRight' ? 1 : -1)) { /* the folders moved */ } else if (k === 'ArrowDown' || k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !onButton)) go(at + 1); else if (k === 'ArrowUp' || k === 'ArrowLeft' || k === 'PageUp') go(at - 1); else if (k === 'Home') go(0); else if (k === 'End') go(stops.length - 1); else return; e.preventDefault();
  });
  addEventListener('keyup', (e) => { if (walk[e.key]) { keys.delete(walk[e.key]); aim(); } });
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); if (intro) skip(); go(stops.findIndex((s) => s.id === a.hash.slice(1))); }); $('#explore').addEventListener('click', () => go(1)); $('#more').addEventListener('click', () => go(at + 1));

  // ---------- opening ----------
  let intro = null, gate = !query.has('nointro'); // closed until the visitor picks with or without music
  function route() { const [h, sub] = location.hash.slice(1).split('/'), i = Math.max(0, stops.findIndex((s) => s.id === h)); go(i, true); if (h === 'work' && sub) folders.forEach((f, a) => f.projects.forEach((p, b) => { if (slug(p) === sub) { instantOpen = true; openFolder(a, b); instantOpen = false; study(); } })); return i; }
  addEventListener('hashchange', () => { if (gate) return; document.querySelectorAll('dialog[open]').forEach((d) => d.dispatchEvent(new Event('leave'))); route(); }); addEventListener('resize', resize);
  function skip() { intro?.progress(1); }
  setBook(); resize(); const first = location.hash.length > 1; placeCamera(); renderer.shadowMap.needsUpdate = true; await Promise.race([renderer.compileAsync(scene, camera), new Promise((r) => setTimeout(r, 10000))]); step(0.85);
  last = performance.now();
  const hello = () => { $('#loading').classList.add('done'); root.classList.remove('intro-on'); $('#hero').classList.add('in'); setTimeout(fetchDay, 1500); if (query.has('day')) turn(true); };
  const behind = document.querySelectorAll('main, #top, #dots, #hots, #pet, #daynight'); if (gate) behind.forEach((x) => { x.inert = true; });
  function enter(withMusic) { if (!gate) return; gate = false; behind.forEach((x) => { x.inert = false; }); choose(withMusic); $('#loading').classList.add('done'); if (intro) intro.play(); else { route(); hello(); } }
  document.querySelectorAll('.enter button').forEach((x) => x.addEventListener('click', () => enter(x.value === 'on')));
  if (first || still || query.has('nointro')) { lit(); requestAnimationFrame(frame); if (!gate) { route(); hello(); } }
  else {
    // The opening, 8.6 seconds: the room is drawn in lines from the desk outward, the screen and lamps come on one by one, then night fills in.
    Object.assign(sw, { x: 0, y: 0, z: 0, screen: 0, string: 0 }); lit(); R.lines.visible = true; wave.value = 0; at = 0; dots[0].setAttribute('aria-current', 'true');
    const dim = $('#dim'), near = pose('welcome'), a = new THREE.Vector3(...(narrow() ? [1.05, 1.62, 4.4] : [0.95, 1.62, 4.15])), ta = new THREE.Vector3(0.42, 1.02, 0), k = { cam: 0, scan: 0 }; dim.classList.add('on'); dim.style.opacity = 0; Object.assign(rig, { p: a.clone(), t: ta.clone(), drift: 1 }); requestAnimationFrame(frame);
    // The person and the chair move, so they are not part of the room's drawing. They get their own lines, only for the opening.
    const own = []; for (const g of [O.chair, O.me, O.journey, O.strip, O.poster]) { const list = []; g.traverse((o) => o.isMesh && list.push(o)); for (const o of list) { if (['3a1a16', '54271d'].includes(o.material.color?.getHexString()) && o.geometry.attributes.position.count < 100) continue; /* the curls would be a white blob, so the hair is one simple ball */ const e = new THREE.EdgesGeometry(o.geometry, 16); const l = new THREE.LineSegments(e, R.lines.material); l.renderOrder = 9; o.add(l); own.push(l); } }
    const flick = (key, t) => intro.to(sw, { [key]: 0.7, duration: 0.06, onUpdate: lit }, t).to(sw, { [key]: 0.15, duration: 0.08, onUpdate: lit }, t + 0.08).to(sw, { [key]: 1, duration: 0.45, ease: 'power2.out', onUpdate: lit }, t + 0.18);
    intro = gsap.timeline({ paused: true, onUpdate: () => busy(200), onComplete() { intro = null; Object.assign(sw, { x: 1, y: 1, screen: 1, string: 1 }); lit(); R.lines.visible = false; own.forEach((l) => { l.removeFromParent(); l.geometry.dispose(); }); wave.value = 99; Object.assign(rig, pose('welcome')); dim.style.opacity = ''; hello(); } });
    intro.to(k, { scan: 1, duration: 3.6, ease: 'power1.out', onUpdate: () => { wave.value = k.scan * 8.4; wire.value = Math.min(1, k.scan / 0.06) * (1 - THREE.MathUtils.smoothstep(k.scan, 0.7, 1)); sw.x = 0.09 * k.scan ** 2; lit(); } }, 0)
      .to(sw, { screen: 1, duration: 0.9, ease: 'power2.out', onUpdate: lit }, 3.7).to(sw, { string: 1, duration: 0.9, ease: 'none', onUpdate: lit }, 6).to(sw, { x: 1, duration: 1.6, ease: 'sine.inOut', onUpdate: lit }, 6.7); flick('y', 4.6);
    intro.to(k, { cam: 1, duration: 8, ease: 'power2.inOut', onUpdate: () => { rig.p.lerpVectors(a, near.p, k.cam); rig.t.lerpVectors(ta, near.t, k.cam); dim.style.opacity = THREE.MathUtils.smoothstep(k.cam, 0.45, 1); } }, 0.3).to({}, { duration: 0.3 }, 8.3);
  }
  window.room = { dayTo: async (v) => { await fetchDay(); sunTo(v); wantDay = v > 0.5; reshadow(300); }, turn, get day() { return sunUp.v; }, seek: (t) => { gate = false; behind.forEach((x) => { x.inert = false; }); $('#loading').classList.add('done'); intro?.pause(); t < 8.6 ? intro.time(t, false) : intro.progress(1, false); }, folders, shift, cat, sound: level, go, rig, shots, camera, O, sw, lit, lamps, renderer, openFolder, study, paper, openNote, openLetter, toggleLamp, game, shut, get state() { return { at, id: id(), flying, open, intro: !!intro, gate, ratio, on: game.on }; } };
  if (gate) { await song; step(1); await new Promise((r) => { const t = setInterval(() => shown > 0.99 && (clearInterval(t), r()), 50); }); await new Promise((r) => setTimeout(r, 250)); $('#loading').classList.add('ready'); }
  boot.ready();
}
