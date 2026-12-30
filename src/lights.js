// Real-time lights, and the same lights described for the bake. Layers: 0 the night, 1 desk lamp, 2 floor lamp.
import * as THREE from 'three';
import { roundRect } from './kit.js';
export function addLights(scene, small) {
  const L = [];
  const add = (l, layer, pos, target, shadow, size = 1024) => { l.position.set(...pos); if (target) { l.target.position.set(...target); scene.add(l.target); } if (shadow) { l.castShadow = true; l.shadow.mapSize.setScalar(small ? size / 2 : size); l.shadow.bias = l.isSpotLight ? -0.003 : -0.001; l.shadow.normalBias = 0.032; l.shadow.radius = 4; Object.assign(l.shadow.camera, shadow); l.shadow.camera.updateProjectionMatrix(); } l.userData = { layer, full: l.intensity, night: l.color.clone(), day: l.color.clone(), noon: l.intensity }; scene.add(l); L.push(l); return l; };
  add(new THREE.DirectionalLight('#8fb0ff', 1.5), 0, [2.6, 3.9, -3.2], [0.3, 0.0, 2.6], { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 0.5, far: 16 }, 2048);
  add(new THREE.PointLight('#c4bcf6', 10, 9, 1.6), 0, [1.6, 2.5, 3.6], null, null);
  add(new THREE.PointLight('#6f92ff', 5, 6, 1.6), 0, [3.3, 2.2, 4.4], null, null);
  add(new THREE.PointLight('#dcd2ff', 0.55, 2.4, 1.8), 0, [0.66, 1.25, 0.72], null, null);
  add(new THREE.PointLight('#ff6fa8', 0.16, 1.8, 1.8), 0, [-0.76, 2.33, 0.22], null, null);
  add(new THREE.PointLight('#ffb457', 0.5, 2.6, 1.6), 0, [1.2, 2.85, 0.35], null, null);
  add(new THREE.SpotLight('#ffc684', 8, 3.2, 0.92, 0.8, 1.7), 1, [0.01, 1.17, 0.44], [0.18, 0.75, 0.66], { near: 0.05, far: 4 });
  add(new THREE.PointLight('#ffbd84', 5, 6.5, 1.7), 2, [-2.92, 1.48, 1.12], null, { near: 0.05, far: 7 }, 1024);
  // The same lamps by day. Changing them, rather than adding more, keeps the room just as fast to draw.
  [['#ffe9c0', 12], ['#fff0d8', 12], ['#dcebff', 5], ['#fff6ea', 0.3], ['#ff6fa8', 0.04], ['#ffd9a0', 0.12], ['#ffc684', 0.9], ['#ffbd84', 3]].forEach(([c, i], k) => { L[k].userData.day.set(c); L[k].userData.noon = i; });
  return L;
}
// The moon and the sun are one lamp. It fades out in the moon's place and fades in low in the sun's place, then climbs.
const moonAt = new THREE.Vector3(2.6, 3.9, -3.2), dawnAt = new THREE.Vector3(4.4, 2.6, -4.2), noonAt = new THREE.Vector3(3.3, 4.1, -3.4);
export function daylight(L, v) {
  const s = THREE.MathUtils.smoothstep, up = s(v, 0.44, 1), k = s(v, 0.1, 0.95), sun = L[0];
  L.forEach((l, i) => { const u = l.userData; if (!i) return; l.color.lerpColors(u.night, u.day, k); u.now = u.full + (u.noon - u.full) * k; });
  sun.shadow.radius = v < 0.44 ? 4 : 1.6; // strong light shows the grain of a soft shadow edge
  if (v < 0.44) { sun.position.copy(moonAt); sun.color.copy(sun.userData.night); sun.userData.now = sun.userData.full * (1 - s(v, 0.04, 0.42)); } else { sun.position.lerpVectors(dawnAt, noonAt, up); sun.color.set('#ff9a52').lerp(sun.userData.day, s(v, 0.5, 0.95)); sun.userData.now = sun.userData.noon * up; }
}
// The walls are thin, so moonlight and sunlight crept in along their edges as bright specks. These shutters stand just behind the walls and only cast shadows.
export function shutters(scene) {
  const m = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), add = (g, p, r) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); o.castShadow = true; scene.add(o); };
  const back = new THREE.Shape([[-3.6, -0.3], [4.6, -0.3], [4.6, 3.45], [-3.6, 3.45]].map((q) => new THREE.Vector2(...q))), gap = roundRect(2.62, 1.52, 0.37, THREE.Path); back.holes.push(new THREE.Path(gap.getPoints(8).map((q) => new THREE.Vector2(q.x + 1.2, q.y + 2.05))));
  add(new THREE.ShapeGeometry(back), [0, 0, -0.09], [0, 0, 0]); add(new THREE.PlaneGeometry(8.2, 7), [0.5, 3.29, 3.41], [Math.PI / 2, 0, 0]); add(new THREE.PlaneGeometry(7, 3.9), [4.39, 1.6, 3.41], [0, Math.PI / 2, 0]);
}
