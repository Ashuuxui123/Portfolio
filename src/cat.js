// The cat on the first screen. It walks in, sits by the floor lamp, does small cat things, watches the pointer and meows when petted.
// By day it goes to the plants and sleeps there, and does not like being woken.
// Its body, legs and tail are soft tubes drawn again each frame along a few points, so it can go from walking to sitting to sleeping.
import * as THREE from 'three';
import { mat, patch, ball, ring, cyl, group, mesh } from './kit.js';

const FUR = '#e2883a', DARK = '#b4571f', CREAM = '#f8e3c4', SIZE = 1.32, SPEED = 0.62, V = THREE.Vector3;
// Where every part goes in each pose, in metres, nose towards +z. Paws: front left, front right, back left, back right.
const POSES = {
  walk: { hip: [0, 0.205, -0.15], chest: [0, 0.212, 0.12], head: [0, 0.325, 0.225], fat: 1, thigh: 0.72, paws: [[-0.043, 0, 0.12], [0.043, 0, 0.12], [-0.048, 0, -0.165], [0.048, 0, -0.165]], tail: [[0, 0.22, -0.21], [0, 0.27, -0.33], [0, 0.4, -0.38], [0.02, 0.5, -0.32]] },
  sit: { hip: [0, 0.098, -0.085], chest: [0, 0.24, 0.035], head: [0, 0.38, 0.07], fat: 1.16, thigh: 1.12, paws: [[-0.036, 0, 0.1], [0.036, 0, 0.1], [-0.088, 0, 0.06], [0.088, 0, 0.06]], tail: [[0, 0.045, -0.17], [0.13, 0.028, -0.2], [0.23, 0.026, -0.05], [0.19, 0.028, 0.12]] },
  lie: { hip: [0, 0.088, -0.13], chest: [0, 0.095, 0.075], head: [0, 0.215, 0.165], fat: 1.12, thigh: 1.05, paws: [[-0.05, 0, 0.21], [0.05, 0, 0.21], [-0.105, 0, -0.03], [0.105, 0, -0.03]], tail: [[0, 0.045, -0.21], [0.13, 0.028, -0.23], [0.23, 0.026, -0.08], [0.2, 0.028, 0.09]] },
  nap: { hip: [0, 0.085, -0.13], chest: [0, 0.088, 0.075], head: [0.02, 0.112, 0.19], fat: 1.14, thigh: 1.05, paws: [[-0.07, 0, 0.17], [0.075, 0, 0.17], [-0.105, 0, -0.03], [0.105, 0, -0.03]], tail: [[0, 0.045, -0.21], [0.14, 0.028, -0.21], [0.23, 0.026, -0.03], [0.17, 0.028, 0.17]] },
  stretch: { hip: [0, 0.225, -0.13], chest: [0, 0.105, 0.12], head: [0, 0.18, 0.25], fat: 0.95, thigh: 0.78, paws: [[-0.05, 0, 0.29], [0.05, 0, 0.29], [-0.05, 0, -0.15], [0.05, 0, -0.15]], tail: [[0, 0.25, -0.18], [0, 0.35, -0.26], [0, 0.46, -0.24], [0.03, 0.53, -0.15]] },
};
const RINGS = 26, SIDES = 14;

// A soft tube along some points. Its colours are worked out once from how far along (u) and how far round (s, 1 is the top) each corner is.
function loft(rings, sides, colour, material, parent) {
  const g = new THREE.BufferGeometry(), n = (rings + 1) * sides, pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3), col = new Float32Array(n * 3), idx = [], c = new THREE.Color();
  for (let i = 0; i <= rings; i++) for (let k = 0; k < sides; k++) { c.set(colour(i / rings, Math.sin((k / sides) * Math.PI * 2))); c.toArray(col, (i * sides + k) * 3); if (i < rings) { const a = i * sides + k, b = i * sides + (k + 1) % sides; idx.push(a, b, a + sides, b, b + sides, a + sides); } }
  g.setAttribute('position', pos); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); const m = mesh(g, material, [0, 0, 0], parent, { cast: false }); m.frustumCulled = false;
  const p = new V(), t = new V(), side = new V(), up = new V(), curve = new THREE.CatmullRomCurve3([], false, 'centripetal');
  return (points, radius) => {
    curve.points = points;
    for (let i = 0; i <= rings; i++) {
      const u = i / rings; curve.getPoint(u, p); curve.getTangent(u, t); side.set(1, 0, 0).addScaledVector(t, -t.x); if (side.lengthSq() < 0.02) side.set(0, 0, 1); side.normalize(); up.crossVectors(t, side).normalize(); const r = radius(u);
      for (let k = 0; k < sides; k++) { const a = (k / sides) * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r; pos.setXYZ(i * sides + k, p.x + side.x * x + up.x * y, p.y + side.y * x + up.y * y, p.z + side.z * x + up.z * y); }
    }
    pos.needsUpdate = true; g.computeVertexNormals();
  };
}
const round = (u, r) => r * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.8) / 0.2) ** 2)); // a tube with a rounded end
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export function makeCat(scene) {
  const root = group([0, 0, 0], scene, { scale: SIZE }), fur = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, emissive: FUR, emissiveIntensity: 0.07 })), M = (c, o) => mat(c, { rough: 0.9, glow: 0.07, ...o }), plain = M(FUR), dark = M(DARK), cream = M(CREAM);
  root.visible = false; const none = { cast: false };
  const body = loft(RINGS, SIDES, (u, s) => (s < -0.45 ? CREAM : u > 0.2 && u < 0.82 && s > -0.1 && Math.round(u * RINGS) % 4 === 0 ? DARK : FUR), fur, root);
  const legs = [0, 1, 2, 3].map(() => loft(10, 9, (u) => (u > 0.8 ? CREAM : FUR), fur, root)), tail = loft(22, 8, (u) => (u > 0.86 ? CREAM : Math.round(u * 22) % 5 === 0 ? DARK : FUR), fur, root);
  const paws = [0, 1, 2, 3].map(() => ball(0.027, cream, [0, 0, 0], root, { ...none, scale: [1, 0.72, 1.35] })), thighs = [-1, 1].map(() => ball(0.075, plain, [0, 0, 0], root, none)), bib = ball(0.062, cream, [0, 0, 0], root, none);
  const collar = group([0, 0, 0], root); ring(0.063, 0.0085, M('#3f6fe0', { rough: 0.5 }), [0, 0, 0], collar, { ...none, rot: [Math.PI / 2, 0, 0] }); ball(0.014, mat('#ffcf5a', { rough: 0.3, metal: 0.4, glow: 0.25 }), [0, -0.014, 0.069], collar, none);
  // head
  const head = group([0, 0, 0], root), face = group([0, 0, 0], head); head.rotation.order = 'YXZ';
  ball(0.09, plain, [0, 0, 0], face, { ...none, scale: [1.12, 0.94, 0.95], seg: 32 }); for (const x of [-1, 1]) ball(0.036, plain, [x * 0.058, -0.024, 0.036], face, none);
  for (const x of [-1, 1]) ball(0.03, cream, [x * 0.019, -0.03, 0.07], face, { ...none, scale: [1, 0.84, 0.8] }); ball(0.022, cream, [0, -0.054, 0.058], face, none); ball(0.0095, M('#e8788a', { rough: 0.5, glow: 0.15 }), [0, -0.012, 0.0935], face, { ...none, scale: [1.25, 0.8, 0.8], seg: 12 });
  for (const [x, h] of [[0, 0.03], [-0.02, 0.023], [0.02, 0.023]]) ball(0.006, dark, [x, 0.063, 0.058 - Math.abs(x) * 0.2], face, { ...none, scale: [0.75, h / 0.008, 0.9], rot: [-0.75, 0, -x * 6], seg: 10 });
  const ears = [-1, 1].map((x) => { const e = group([x * 0.056, 0.062, -0.004], face); mesh(new THREE.ConeGeometry(0.038, 0.078, 20), plain, [0, 0.026, 0], e, { ...none, scale: [1, 1, 0.5] }); mesh(new THREE.ConeGeometry(0.024, 0.056, 16), M('#f0a0a0'), [0, 0.021, 0.0105], e, { ...none, scale: [1, 1, 0.42] }); return e; });
  const eyes = [-1, 1].map((x) => { const e = group([x * 0.04, 0.012, 0.0705], face, { rot: [0, x * 0.32, 0] }), open = group([0, 0, 0], e), pupil = group([0, 0, 0.0125], open); ball(0.0215, mat('#d9ea74', { rough: 0.25, glow: 0.45 }), [0, 0, 0], open, { ...none, scale: [1, 1.08, 0.62], seg: 20 }); ball(0.0125, mat('#120c18', { rough: 0.15 }), [0, 0, 0], pupil, { ...none, scale: [0.82, 1.15, 0.3], seg: 16 }); ball(0.0042, mat('#ffffff', { glow: 0.9 }), [0.005, 0.0065, 0.0042], pupil, none); const shut = mesh(new THREE.TorusGeometry(0.0165, 0.0028, 6, 16, Math.PI), M('#4a2210'), [0, -0.004, 0.012], e, none); shut.rotation.z = Math.PI; return { open, pupil, shut }; });
  const mouth = ball(0.017, mat('#7a1f34', { rough: 0.6, glow: 0.12 }), [0, -0.047, 0.078], face, none); for (const x of [-1, 1]) for (const a of [-0.2, 0.02, 0.24]) { const w = cyl(0.0009, 0.0005, 0.075, M('#fff4e2', { glow: 0.3 }), [x * 0.076, -0.024 + a * 0.04, 0.066], face, { ...none, seg: 5 }); w.rotation.set(0, -x * 0.35, x * (Math.PI / 2 + a)); }
  // a soft shadow under it, so the room's real shadows need not be drawn again
  const sc = document.createElement('canvas'); sc.width = sc.height = 128; const sx = sc.getContext('2d'), sg = sx.createRadialGradient(64, 64, 4, 64, 64, 62); sg.addColorStop(0, 'rgba(4,2,14,.72)'); sg.addColorStop(0.5, 'rgba(4,2,14,.42)'); sg.addColorStop(1, 'rgba(4,2,14,0)'); sx.fillStyle = sg; sx.fillRect(0, 0, 128, 128);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })); shade.rotation.x = -Math.PI / 2; shade.position.y = 0.004; root.add(shade);
  // The stored soft light covers only what stands still, so the cat gets one even amount of it.
  root.traverse((o) => { if (!o.isMesh || o === shade) return; const n = o.geometry.attributes.position.count; for (const [k, c] of [['A', [74, 66, 104]], ['B', [16, 11, 6]], ['C', [104, 78, 48]], ['D', [148, 146, 144]]]) { const a = new Uint8Array(n * 3); for (let i = 0; i < a.length; i++) a[i] = c[i % 3]; o.geometry.setAttribute(`bake${k}`, new THREE.BufferAttribute(a, 3, true)); } });

  // ---------- how it moves ----------
  const v3 = (a) => new V(...a), copy = (p) => ({ hip: v3(p.hip), chest: v3(p.chest), head: v3(p.head), fat: p.fat, thigh: p.thigh, paws: p.paws.map(v3), tail: p.tail.map(v3) }), now = copy(POSES.walk);
  let pose = 'sit', yaw = 0, hy = 0, hp = 0, hr = 0, steps = 0, moving = 0, hop = 9, gape = 9, pets = 0, petAt = -9, happy = 0, act = 'look', until = 0, look = [0, 0], blink = 2, twitch = 3, flick = 0, wag = 0, time = 0, lick = 0, near = 0, den = false, cross = 0, rising = 0, next = null;
  const path = { from: new V(), mid: new V(), to: new V(), face: 0, u: 1, len: 1 }, q = new V(), b = (u, out) => out.set(0, 0, 0).addScaledVector(path.from, (1 - u) ** 2).addScaledVector(path.mid, 2 * u * (1 - u)).addScaledVector(path.to, u * u);
  function blend(k) { const p = POSES[pose]; for (const n of ['hip', 'chest', 'head']) now[n].lerp(q.set(...p[n]), k); for (const n of ['fat', 'thigh']) now[n] = lerp(now[n], p[n], k); p.paws.forEach((a, i) => now.paws[i].lerp(q.set(...a), k)); p.tail.forEach((a, i) => now.tail[i].lerp(q.set(...a), k)); }
  function route(from, to, face) { path.from.copy(from); path.to.copy(to); path.face = face; path.mid.lerpVectors(from, to, 0.55); q.subVectors(to, from); path.mid.x += q.z * -0.16; path.mid.z += q.x * 0.16; let l = 0, a = b(0, new V()); for (let i = 1; i <= 12; i++) { const c = b(i / 12, new V()); l += a.distanceTo(c); a = c; } path.len = Math.max(0.01, l); path.u = 0; pose = 'walk'; }
  function choose() { // the next small thing to do
    if (den) { act = pose = 'nap'; until = time + 60; cross = 0; return; }
    const r = Math.random(); [act, pose, until] = r < 0.36 ? ['look', 'sit', 3.5] : r < 0.6 ? ['groom', 'sit', 4.6] : r < 0.72 ? ['stretch', 'stretch', 1.9] : r < 0.86 ? ['lie', 'lie', 6] : ['nap', 'nap', 9]; until += time + Math.random() * 2; look = [(Math.random() - 0.5) * 1.7, (Math.random() - 0.4) * 0.35];
  }
  const P = [0, 1, 2, 3, 4].map(() => new V()), L = [0, 1, 2].map(() => new V());
  function draw() {
    const { hip, chest, head: hd } = now, breathe = 1 + Math.sin(time * (act === 'nap' ? 1.7 : 2.6)) * 0.018;
    P[0].copy(hip).addScaledVector(q.subVectors(hip, chest).normalize(), 0.085); P[1].copy(hip); P[2].lerpVectors(hip, chest, 0.5); P[2].y += 0.012; P[3].copy(chest); P[4].lerpVectors(chest, hd, 0.8);
    body(P, (u) => (u < 0.2 ? Math.sqrt(1 - (1 - u / 0.2) ** 2) : 1) * lerp(0.082 * now.fat, 0.054, THREE.MathUtils.smoothstep(u, 0.5, 0.95)) * breathe);
    bib.position.copy(chest).add(q.set(0, -0.012, 0.028)); collar.position.lerpVectors(chest, hd, 0.66); collar.rotation.x = Math.atan2(hd.z - chest.z, Math.max(0.02, hd.y - chest.y)) * 0.8;
    thighs.forEach((t, i) => { const s = i ? 1 : -1; t.position.set(s * 0.048 * now.fat, hip.y * 0.93, hip.z + 0.035); t.scale.set(0.72 * now.thigh, 1.02 * now.thigh, 1.15 * now.thigh); });
    now.paws.forEach((a, i) => {
      const front = i < 2, s = i % 2 ? 1 : -1, foot = L[2].copy(a); foot.y += 0.02;
      if (moving > 0.01) { const f = (steps + [0, 0.5, 0.75, 0.25][i]) % 1, swing = f > 0.62; const k = swing ? (f - 0.62) / 0.38 : f / 0.62; foot.z += (swing ? lerp(-0.075, 0.075, k) : lerp(0.075, -0.075, k)) * moving; if (swing) foot.y += Math.sin(k * Math.PI) * 0.045 * moving; }
      if (i === 1 && lick > 0.01) { foot.lerp(q.set(0.03, hd.y - 0.075 + Math.sin(time * 9) * 0.014, hd.z + 0.085), lick); }
      paws[i].position.copy(foot); L[0].copy(front ? chest : hip); L[0].x += s * (front ? 0.04 : 0.05); L[0].y -= 0.01; L[1].lerpVectors(L[0], foot, 0.52); L[1].z += front ? (i === 1 ? lick * 0.05 : 0) : 0.03; if (i === 1) L[1].x += lick * 0.03;
      legs[i](L, (u) => round(u, lerp(front ? 0.038 : 0.05, 0.021, Math.min(1, u * 1.5))));
    });
    const T = now.tail.map((p, i) => { const o = p.clone(), low = p.y < 0.1; if (low) { o.y += i === 3 ? Math.max(0, Math.sin(wag * 1.3)) * (0.012 + 0.07 * flick) : 0; o.x += Math.sin(wag) * 0.012 * i; } else o.x += Math.sin(wag - i * 0.6) * 0.022 * i; return o; }); T.unshift(P[0].clone().lerp(hip, 0.45)); tail(T, (u) => round(u, lerp(0.024, 0.018, u)));
    head.position.copy(hd); head.rotation.set(hp, hy, hr); shade.position.z = (hip.z + chest.z) / 2 + 0.02; shade.scale.set(0.42, 0.42 + Math.abs(chest.z - hip.z) * 1.1, 1);
  }
  const cat = {
    root, head, get state() { return { shown: root.visible, walking: path.u < 1 || !!next, den, cross, act, pose, pets, near, at: root.position.toArray().map((n) => +n.toFixed(2)) }; },
    // from, to: points on the floor. face: which way it looks once it sits down.
    enter(from, to, face, sleepy) { den = !!sleepy; route(from, to, face); root.position.copy(from); yaw = Math.atan2(path.mid.x - from.x, path.mid.z - from.z); moving = 1; blend(1); root.visible = true; },
    // Go somewhere else from wherever it is now, after a stretch if it was resting. sleepy: it naps once it is there.
    move(to, face, sleepy) { den = !!sleepy; cross = 0; next = { to: to.clone(), face }; rising = path.u < 1 ? 0 : 1.1; if (rising) { act = pose = 'stretch'; until = time + 9; } },
    settle(to, face, sleepy) { den = !!sleepy; next = null; cross = 0; path.to.copy(to); path.face = yaw = face; path.u = 1; moving = 0; root.position.copy(to); root.rotation.y = yaw; pose = 'sit'; act = 'look'; until = time + 3; look = [0, 0]; if (den) choose(); blend(1); root.visible = true; draw(); },
    does(name, secs = 5) { act = name; pose = { groom: 'sit', look: 'sit' }[name] || name; until = time + secs; look = [0, 0]; }, // used by the checks
    // Returns what it says.
    pet() {
      if (den && path.u >= 1 && !next) { cross = time - petAt < 7 ? Math.min(3, cross + 1) : 1; pets++; petAt = time; happy = 0; flick = 1.6; gape = 0; hop = cross > 1 ? 0 : 9; act = 'grump'; pose = cross > 1 ? 'sit' : 'lie'; until = time + 2.6 + cross * 0.5; return cross > 2 ? 'hiss' : 'grumble'; }
      pets = time - petAt < 5 ? pets + 1 : 1; petAt = time; flick = 1; if (pets % 3 === 0) { happy = 1.7; gape = 9; return 'purr'; } gape = 0; hop = path.u < 1 ? 9 : 0; happy = 0; if (path.u >= 1) { pose = 'sit'; act = 'look'; until = time + 3.5; look = [0, -0.05]; } return 'meow'; },
    // eye: direction to the camera. mouse: where the pointer is from the cat's head on screen, in cat heights, or null.
    tick(dt, eye, mouse) {
      time += dt; if (next && (rising -= dt) <= 0) { route(root.position, next.to, next.face); next = null; act = 'look'; } const walking = path.u < 1; let wantY = 0, wantP = 0, wantR = 0; near = mouse ? Math.max(0, 1 - Math.hypot(mouse.x, mouse.y) / 3.2) : 0;
      if (walking) {
        path.u = Math.min(1, path.u + (SPEED * dt) / path.len); b(path.u, q); const dx = q.x - root.position.x, dz = q.z - root.position.z, d = Math.hypot(dx, dz); if (d > 1e-5) yaw += turn(yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 7); root.position.x = q.x; root.position.z = q.z; steps += d / (0.24 * SIZE); hp = lerp(hp, 0.04 + Math.sin(steps * Math.PI * 4) * 0.02, dt * 8); if (path.u >= 1) { pose = 'sit'; act = 'look'; until = time + (den ? 1.2 : 3); look = [0, 0]; }
      } else yaw += turn(yaw, path.face) * Math.min(1, dt * 3.2);
      moving = lerp(moving, walking ? 1 : 0, Math.min(1, dt * 7)); root.rotation.y = yaw; blend(1 - Math.exp(-dt * (walking ? 9 : 5)));
      if (!walking && !den && near > 0 && (act === 'nap' || act === 'groom' || act === 'lie') && happy <= 0) { pose = act === 'groom' ? 'sit' : 'lie'; act = 'watch'; until = time + 2.5; } // it stops what it is doing to watch the pointer
      if (!walking && !den && near > 0 && act !== 'stretch') until = Math.max(until, time + 1.2); else if (!walking && time > until) choose();
      const base = turn(yaw, eye); // how far to turn the head to face the visitor
      if (act === 'grump') { const t = time - petAt; wantY = clamp(base + (t > 1.1 ? (base > 0 ? -1 : 1) * 0.75 : 0), -1.2, 1.2) + (t < 0.9 ? Math.sin(t * 24) * 0.2 * (1 - t / 0.9) : 0); wantP = t > 1.1 ? -0.12 : 0.08; wantR = 0.1; } // a shake of the head, then it looks away, offended
      else if (near > 0 && act !== 'nap' && !(walking && near < 0.3)) { wantY = clamp(base + Math.atan(mouse.x * 0.75), -1.25, 1.25); wantP = clamp(Math.atan(mouse.y * 0.6), -0.55, 0.5); wantR = clamp(mouse.x * -0.1, -0.22, 0.22); }
      else if (walking) wantY = 0; else if (act === 'look' || act === 'watch' || act === 'lie') { wantY = clamp(base + look[0], -1.2, 1.2); wantP = -look[1] * 0.8; } else if (act === 'groom') { wantY = 0.18; wantP = 0.42 + Math.sin(time * 9) * 0.09; wantR = 0.12; } else if (act === 'nap') { wantY = 0.25; wantP = 0.3; wantR = 0.22; } else if (act === 'stretch') wantP = -0.25;
      if (gape < 0.7) { wantP -= act === 'grump' ? 0.12 : 0.32; wantY = clamp(base, -1.2, 1.2); wantR = 0; } if (happy > 0) { happy -= dt; wantR += Math.sin(time * 5) * 0.16; wantP = -0.1; wantY = clamp(base, -1.2, 1.2); }
      const e = 1 - Math.exp(-dt * 7); hy += (wantY - hy) * e; hr += (wantR - hr) * e; if (!walking) hp += (wantP - hp) * e;
      lick = lerp(lick, act === 'groom' && !walking && happy <= 0 ? 1 : act === 'grump' && cross > 1 ? Math.max(0, Math.sin((time - petAt) * 7)) * (time - petAt < 1.4) : 0, Math.min(1, dt * (act === 'grump' ? 14 : 5))); flick = Math.max(0, flick - dt * 0.5); if (Math.random() < dt * 0.12) flick = 1; wag += dt * (1.6 + near * 3 + flick * 5 + (walking ? 1.5 : 0));
      // eyes, ears and mouth
      if (time > blink) blink = time + (Math.random() > 0.8 ? 0.34 : 2 + Math.random() * 3); const left = blink - time, asleep = act === 'nap' && (den || !near) || happy > 0 || (act === 'groom' && lick > 0.7), lid = asleep ? 0 : left < 0.18 ? Math.abs(left - 0.09) / 0.09 : act === 'grump' ? 0.42 : 1;
      for (const y of eyes) { y.open.rotation.z = act === 'grump' ? (y === eyes[0] ? -0.35 : 0.35) : 0; y.open.visible = lid > 0.12; y.shut.visible = !y.open.visible; y.open.scale.y = Math.max(0.12, lid); y.pupil.position.x = clamp((wantY - hy) * 0.012, -0.006, 0.006); y.pupil.scale.x = lerp(y.pupil.scale.x, near > 0.1 ? 1.35 : 1, e); }
      if (time > twitch) twitch = time + 1.5 + Math.random() * 4; const tw = Math.max(0, 0.25 - (twitch - time)) * Math.sin(time * 60); ears.forEach((r, i) => { const s = i ? 1 : -1; const back = act === 'grump' ? 1 : 0; r.rotation.set(back ? -0.5 : near > 0 && !den ? 0.12 : 0, 0, -s * (0.24 + (happy > 0 ? 0.3 : 0) + back * 0.62) + (i ? tw : 0)); });
      gape += dt; const m = gape < 0.55 ? Math.sin((gape / 0.55) * Math.PI) ** 0.7 : 0; mouth.scale.set(0.85, 0.12 + m * 1.05, 0.55); mouth.visible = m > 0.03; hop += dt; root.position.y = hop < 0.32 ? Math.sin((hop / 0.32) * Math.PI) * 0.05 : 0;
      draw();
    },
  };
  return cat;
}
