// Day and night. Everything here follows one number, v: 0 is night, 1 is day. Nothing switches, so the change can turn round at any moment.
//   night: moon, stars, city lights, the person typing.   day: sun, drifting clouds, birds far off, the person asleep in the chair.
import * as THREE from 'three';
import * as A from './art.js';
import { mat, ball, ring, sky } from './kit.js';
const { smoothstep: S, lerp } = THREE.MathUtils;

export function makeDay(O) {
  // ---------- behind the window ----------
  const out = O.outside, layer = (c, w, h, x, y, z, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: A.tex(c), toneMapped: false, transparent: true, depthWrite: false, ...o })); m.position.set(x, y, z); out.add(m); return m; };
  const blue = layer(A.fade([[0, '#2f82dc'], [0.3, '#5fa9ec'], [0.55, '#a5d3f6'], [0.75, '#e2f2fb'], [1, '#f4f8f6']]), 7.4, 4.9, -0.6, 0.1, -3.395);
  const dawn = layer(A.fade([[0, 'rgba(58,52,140,.5)'], [0.25, 'rgba(150,92,160,.8)'], [0.45, 'rgba(244,140,120,.95)'], [0.62, 'rgba(255,190,120,1)'], [1, 'rgba(255,222,160,1)']]), 7.4, 4.9, -0.6, 0.1, -3.39);
  const moon = layer(A.moon(), 2.53, 2.53, -0.94, 0.32, -3.385), sun = layer(A.sun(), 1.9, 1.9, 0, 0, -3.38);
  const shapes = [11, 29, 53].map((s) => A.tex(A.cumulus(s))), clouds = [[0, -2.9, 0.74, 1.35, 0.02, -3.3], [1, -1.5, 0.28, 1.0, 0.026, -3.32], [2, -0.5, 0.86, 0.85, 0.018, -3.34], [0, 0.7, 0.42, 1.2, 0.03, -3.28], [1, 1.9, 0.78, 1.5, 0.022, -3.3], [2, 2.7, 0.2, 0.9, 0.034, -3.26], [1, -2.2, 0.1, 0.8, 0.036, -2.75]].map(([k, x, y, w, speed, z]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), new THREE.MeshBasicMaterial({ map: shapes[k], toneMapped: false, transparent: true, depthWrite: false })); m.position.set(x, y, z); m.userData.speed = speed; out.add(m); return m; });
  // Birds: two loose flocks, each bird two small wings. One mesh draws them all.
  const birds = []; for (const [n, y, span, speed, z] of [[7, 0.62, 0.19, 0.17, -3.2], [5, 0.4, 0.13, -0.11, -3.22]]) for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, row = Math.ceil(i / 2); birds.push({ y: y + side * row * 0.075 + (i % 3) * 0.016, back: row * 0.19 + (i % 3) * 0.05, span: span * (0.86 + (i % 4) * 0.08), speed, z, beat: 7.5 + (i % 3) * 0.8, off: i * 1.7 }); }
  const wings = new THREE.BufferGeometry(), wp = new Float32Array(birds.length * 18); wings.setAttribute('position', new THREE.BufferAttribute(wp, 3)); wings.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9);
  const flock = new THREE.Mesh(wings, new THREE.MeshBasicMaterial({ color: '#33475f', toneMapped: false, transparent: true, depthWrite: false, side: THREE.DoubleSide })); out.add(flock);
  function fly(t) {
    birds.forEach((b, i) => {
      const L = 5.6, d = Math.sign(b.speed), x = -0.6 + d * ((((t * Math.abs(b.speed) + (d > 0 ? 3.4 : 5.2) - b.back) % L) + L) % L - L / 2), y = b.y + Math.sin(t * 0.5 + b.off) * 0.025, glide = Math.sin(t * 0.8 + b.off) > 0.55 ? 0.15 : 1, f = 0.12 + Math.sin(t * b.beat + b.off) * 0.6 * glide, h = b.span / 2;
      // seen a little from the side: body along the flight, wing tips up and down
      wp.set([x + d * h * 0.36, y, b.z, x - d * h * 0.42, y, b.z, x - h * 0.95 - d * h * 0.2, y + f * h, b.z, x + d * h * 0.36, y, b.z, x - d * h * 0.42, y, b.z, x + h * 0.95 - d * h * 0.2, y + f * h, b.z], i * 18);
    }); wings.attributes.position.needsUpdate = true;
  }

  // Seen at an angle, distance alone would sort these wrongly, so they are always painted from the back to the front, before the room's own see-through things.
  [...out.children].sort((a, b) => (a === flock ? -3.2 : a.position.z) - (b === flock ? -3.2 : b.position.z)).forEach((m, i) => { m.renderOrder = i - 40; });

  // ---------- the person: typing at night, asleep by day ----------
  const me = O.me, kids = [...me.children], upper = new THREE.Group(), hip = 0.56; upper.position.y = hip; me.add(upper);
  for (const k of [0, 1, 2, 3, 4, 10, 16]) { kids[k].position.y -= hip; upper.add(kids[k]); } // body, collar, hood, neck, both shoulders, head
  const V = (a) => a.map((p) => new THREE.Vector3(...p)), arms = [-1, 1].map((x, i) => {
    const wake = new THREE.CatmullRomCurve3(V([[x * 0.2, 0.93, -0.01], [x * 0.285, 0.8, -0.1], [x * 0.27, 0.835, -0.3], [x * 0.16, 0.86, -0.52]])), rest = new THREE.CatmullRomCurve3(V(i ? [[0.2, 0.89, 0.24], [0.325, 0.74, 0.25], [0.375, 0.56, 0.2], [0.365, 0.39, 0.15]] : [[-0.2, 0.89, 0.24], [-0.3, 0.7, 0.16], [-0.23, 0.655, -0.03], [-0.07, 0.69, -0.1]]));
    const arm = kids[5 + i * 6], cuff = kids[6 + i * 6], N = 48, frames = [wake, rest].map((c) => c.computeFrenetFrames(N)), pts = [wake, rest].map((c) => c.getSpacedPoints(N)), P = arm.geometry.attributes.position, Q = arm.geometry.attributes.normal, p0 = P.array.slice(), q0 = Q.array.slice(), p1 = new Float32Array(p0.length), q1 = new Float32Array(p0.length), v = new THREE.Vector3(), w = new THREE.Vector3();
    // Carry every corner of the sleeve from one curve to the other.
    for (let k = 0; k < P.count; k++) { v.fromArray(p0, k * 3); let best = 0, d = 9; pts[0].forEach((q, j) => { const e = q.distanceToSquared(v); if (e < d) { d = e; best = j; } }); const [a, b] = frames, move = (s) => w.set(0, 0, 0).addScaledVector(b.tangents[best], s.dot(a.tangents[best])).addScaledVector(b.normals[best], s.dot(a.normals[best])).addScaledVector(b.binormals[best], s.dot(a.binormals[best])); move(v.sub(pts[0][best])).add(pts[1][best]).toArray(p1, k * 3); move(v.fromArray(q0, k * 3)).toArray(q1, k * 3); }
    arm.geometry.computeBoundingSphere(); arm.geometry.boundingSphere.radius += 0.5;
    const hand = O.hands[i], h0 = hand.position.clone(), h1 = i ? new THREE.Vector3(0.36, 0.31, 0.135) : new THREE.Vector3(-0.0, 0.7, -0.12);
    return { P, Q, p0, p1, q0, q1, cuff, c0: cuff.position.clone(), c1: pts[1][N].clone(), hand, h0, h1, r1: i ? [-1.5, 0, 0] : [0.15, -1.25, 0.1] };
  });
  // A sleeping face. At night it looks at the screen, so nobody sees it.
  const lid = mat('#5a2c20', { rough: 0.8 }), skin = mat('#d99a78', { rough: 0.65 }), face = [];
  for (const x of [-1, 1]) { face.push(ring(0.019, 0.0032, lid, [x * 0.04, 0.012, -0.112], O.head, { arc: Math.PI, rot: [0.05, x * 0.34, Math.PI], seg: 14 })); face.push(ball(0.013, '#e58f7c', [x * 0.056, -0.028, -0.096], O.head, { scale: [1, 0.65, 0.4], seg: 10 })); }
  face.push(ball(0.014, skin, [0, -0.018, -0.12], O.head, { scale: [0.8, 0.9, 1], seg: 12 }), ball(0.011, '#8a3d35', [0, -0.056, -0.106], O.head, { scale: [1, 0.8, 0.5], seg: 12 }));
  face.forEach((m) => { m.castShadow = false; const n = m.geometry.attributes.position.count; for (const [k, c] of [['A', 70], ['B', 8], ['C', 60], ['D', 128]]) m.geometry.setAttribute(`bake${k}`, new THREE.BufferAttribute(new Uint8Array(n * 3).fill(c), 3, true)); });
  // Small letters float up from the sleeper.
  const zed = A.tex(A.canvas(128, 128, (x) => { x.font = '600 104px "Caveat Variable"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 9; x.lineJoin = 'round'; x.strokeStyle = 'rgba(40,34,92,.85)'; x.strokeText('z', 64, 58); x.fillStyle = '#fff'; x.fillText('z', 64, 58); }));
  const zeds = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zed, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 })); me.add(s); return s; });

  let posed = -1, v = 0; const back = O.chairBack.rotation.x;
  function pose(s) { // s: 0 typing, 1 asleep
    if (s === posed) return; posed = s;
    for (const a of arms) { for (let i = 0; i < a.p0.length; i++) { a.P.array[i] = a.p0[i] + (a.p1[i] - a.p0[i]) * s; a.Q.array[i] = a.q0[i] + (a.q1[i] - a.q0[i]) * s; } a.P.needsUpdate = a.Q.needsUpdate = true; a.cuff.position.lerpVectors(a.c0, a.c1, s); a.hand.position.lerpVectors(a.h0, a.h1, s); a.hand.rotation.set(a.r1[0] * s, a.r1[1] * s, a.r1[2] * s); }
    O.chairBack.rotation.x = back + 0.24 * s; O.chairBack.position.z = 0.2 + 0.03 * s;
  }
  const tints = O.dayTint.map(([m, ...k]) => [m.color, m.color.clone(), k]);
  return {
    set(to) {
      v = to; const day = S(v, 0.22, 0.82); sky.value.set(1 - S(v, 0.05, 0.75), 2.7 * S(v, 0.18, 1), 1 - 0.62 * S(v, 0.15, 0.9));
      const lift = S(v, 0.25, 0.95); for (const [c, c0, k] of tints) c.setRGB(c0.r * lerp(1, k[0], lift), c0.g * lerp(1, k[1], lift), c0.b * lerp(1, k[2], lift), THREE.LinearSRGBColorSpace);
      blue.material.opacity = day; dawn.material.opacity = Math.sin(Math.PI * S(v, 0.12, 0.92)) ** 1.3 * 0.95; dawn.visible = dawn.material.opacity > 0.002; blue.visible = v > 0;
      moon.position.y = 0.32 - 1.75 * S(v, 0, 0.52); moon.visible = v < 0.55; moon.material.opacity = 1 - S(v, 0.3, 0.52);
      sun.position.set(0.02 + 0.22 * S(v, 0.3, 1), lerp(-1.35, 0.5, S(v, 0.34, 1)), -3.38); sun.visible = v > 0.3; sun.material.color.set('#ffb070').lerp(new THREE.Color('#ffffff'), S(v, 0.55, 0.95));
      O.nightClouds.material.opacity = 1 - S(v, 0.1, 0.6); O.nightClouds.visible = v < 0.6; for (const c of clouds) { c.material.opacity = S(v, 0.35, 0.95); c.visible = v > 0.35; c.material.color.set('#ffc6a6').lerp(new THREE.Color('#ffffff'), S(v, 0.6, 1)); }
      flock.visible = v > 0.55; flock.material.opacity = S(v, 0.6, 1) * 0.8; for (const [n, d] of O.cities) { d.material.opacity = S(v, 0.15, 0.7); d.visible = v > 0.15; n.visible = v < 0.7; }
    },
    get v() { return v; },
    tick(t, dt, still) { // t in seconds
      const s = S(v, 0.3, 0.9), nod = S(v, 0.42, 0.97), awake = 1 - s, move = still ? 0 : 1; pose(s);
      const breath = Math.sin(t * 1.5) * s * move; upper.rotation.x = 0.5 * s + 0.011 * breath; upper.position.set(0, hip, 0.07 * s);
      O.head.position.set(0.035 * nod, 1.17 - hip + 0.03 * nod, -0.01 + 0.03 * nod); O.head.rotation.set(0.5 * nod + 0.012 * breath + Math.sin(t * 3.8) * 0.02 * awake * move, 0.35 * nod, -0.34 * nod + Math.sin(t * 1.9) * 0.035 * awake * move);
      arms.forEach((a, i) => { a.hand.position.y = lerp(a.h0.y, a.h1.y, s) + move * (awake * Math.max(0, Math.sin(t * 9 + i * 2.1)) * 0.009 * (Math.sin(t * 0.7) > -0.3) + (i ? 0 : 0.004 * breath)); });
      zeds.forEach((z, i) => { const u = still ? 0.25 + i * 0.25 : (t * 0.22 + i / 3) % 1; z.visible = nod > 0.9; z.position.set(0.17 + u * 0.16 + Math.sin(u * 7) * 0.02, 1.2 + u * 0.36, 0.34); z.scale.setScalar(0.05 + 0.075 * u); z.material.opacity = S(nod, 0.9, 1) * S(u, 0, 0.2) * (1 - S(u, 0.7, 1)); });
      if (v > 0.35) { if (!still) for (const c of clouds) { c.position.x += c.userData.speed * dt; if (c.position.x > 3.6) c.position.x = -4.6; } fly(still ? 12 : t); }
    },
  };
}
