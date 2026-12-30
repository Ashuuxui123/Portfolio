// A small modelling kit: every object in the room is built from these.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';

// How bright each lamp is right now, 0 to 1. x: room at night, y: desk lamp, z: floor lamp.
export const light = { value: new THREE.Vector3(1, 1, 1) };
// How the room itself is lit. x: bounced night light, y: bounced daylight, z: how strongly paper, neon and bulbs glow by themselves.
export const sky = { value: new THREE.Vector3(1, 0, 1) };
export const wire = { value: 0 }; // how bright that drawing is
export const wave = { value: 99 }; // radius of the line drawing that spreads from the monitor while loading
export const flatLight = { value: 0 }; // only used before the light bake exists

// The floor lamp stands almost flat against the left wall, where a live shadow breaks up into blocks on some graphics cards.
// So its shadow fades out before it reaches that wall and the notice board on it. x is metres from the lamp.
{ const S = THREE.ShaderChunk, end = 'return mix( 1.0, shadow, shadowIntensity );', at = S.shadowmap_pars_fragment.indexOf(end, S.shadowmap_pars_fragment.indexOf('float getPointShadow('));
  if (at < 0) console.warn('floor lamp shadow patch no longer fits this three.js'); else S.shadowmap_pars_fragment = `${S.shadowmap_pars_fragment.slice(0, at)}shadow = mix( 1.0, shadow, smoothstep( -0.36, -0.28, lightToPosition.x ) );\n\t\t${S.shadowmap_pars_fragment.slice(at)}`; }

// Bounced light is worked out in advance and stored on the corners of every surface (src/light.txt).
export function patch(m, layer = 0) { // layer: which lamp makes this material glow, 0 the room, 1 desk lamp, 2 floor lamp
  const own = { value: new THREE.Vector3(+(layer === 0), +(layer === 1), +(layer === 2)) };
  m.onBeforeCompile = (s) => {
    s.uniforms.uLight = light; s.uniforms.uSky = sky; s.uniforms.uFlat = flatLight; s.uniforms.uOwn = own;
    s.vertexShader = `attribute vec3 bakeA; attribute vec3 bakeB; attribute vec3 bakeC; attribute vec3 bakeD; uniform vec3 uLight; uniform vec3 uSky; uniform float uFlat; varying vec3 vBake;\n${s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvBake = 4. * ((bakeA * bakeA * uSky.x + bakeD * bakeD * uSky.y) * uLight.x + bakeB * bakeB * uLight.y + bakeC * bakeC * uLight.z) + uFlat;')}`;
    s.fragmentShader = `varying vec3 vBake; uniform vec3 uLight; uniform vec3 uSky; uniform vec3 uOwn;\n${s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= dot(uLight * vec3(uSky.z, 1., 1.), uOwn);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse += vBake * diffuseColor.rgb;')}`;
  };
  m.customProgramCacheKey = () => 'baked';
  return m;
}
const cache = new Map();
export function mat(color, { rough = 0.75, metal = 0, map = null, glow = 0, glowColor = null, double = false, proj = null } = {}) {
  const key = [color, rough, metal, map?.uuid, glow, glowColor, double, proj].join();
  if (cache.has(key)) return cache.get(key);
  const m = patch(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, map, side: double ? THREE.DoubleSide : THREE.FrontSide }));
  if (glow) { m.emissive.set(glowColor || color); m.emissiveIntensity = glow; }
  if (proj) m.userData.proj = proj; // size in metres of one repeat of the texture
  cache.set(key, m); return m;
}

export function mesh(geo, material, pos = [0, 0, 0], parent, { rot, cast = true, receive = true, scale, line = true } = {}) {
  const m = new THREE.Mesh(geo, material); m.position.set(...pos); if (rot) m.rotation.set(...rot); if (scale) m.scale.set(...scale);
  m.castShadow = cast; m.receiveShadow = receive; m.userData.line = line; parent?.add(m); return m;
}
const M = (c, o) => (c.isMaterial ? c : mat(c, o));
export const box = (w, h, d, r, c, pos, parent, o = {}) => { const m = mesh(r ? new RoundedBoxGeometry(w, h, d, o.seg || (r > 0.012 ? 2 : 1), Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), M(c, o), pos, parent, o); m.userData.box = [w, h, d]; return m; };
export const cyl = (a, b, h, c, pos, parent, o = {}) => mesh(new THREE.CylinderGeometry(a, b, h, o.seg || (Math.max(a, b) < 0.03 ? 14 : 26), 1, !!o.open), M(c, o), pos, parent, o);
export const ball = (r, c, pos, parent, o = {}) => mesh(new THREE.SphereGeometry(r, o.seg ||= r < 0.02 ? 8 : r < 0.05 ? 16 : 24, Math.ceil(o.seg * 0.7)), M(c, o), pos, parent, { line: false, ...o });
export const ring = (R, r, c, pos, parent, o = {}) => mesh(new THREE.TorusGeometry(R, r, r < 0.01 ? 6 : 9, o.seg || (R < 0.03 ? 14 : 36), o.arc || Math.PI * 2), M(c, o), pos, parent, { line: false, ...o });
export const tube = (pts, r, c, parent, o = {}) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), !!o.closed), o.seg || 24, r, o.sides || (r < 0.012 ? 6 : 10), !!o.closed), M(c, o), o.pos, parent, { line: false, ...o });
export const lathe = (pts, c, pos, parent, o = {}) => mesh(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), o.seg || 36), M(c, o), pos, parent, { line: false, ...o });
export const capsule = (r, h, c, pos, parent, o = {}) => mesh(new THREE.CapsuleGeometry(r, h, 4, 12), M(c, o), pos, parent, { line: false, ...o });
export const plane = (w, h, m, pos, parent, o = {}) => mesh(new THREE.PlaneGeometry(w, h), m, pos, parent, { cast: false, ...o });
export const solid = (shape, d, c, pos, parent, o = {}) => mesh(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: o.bevel !== 0, bevelSize: o.bevel ?? 0.004, bevelThickness: o.bevel ?? 0.004, bevelSegments: 2, curveSegments: o.curve || (o.bevel < 0.004 || !o.bevel ? 5 : 12) }), M(c, o), pos, parent, o);
export function group(pos, parent, { move = false, rot, scale } = {}) { const g = new THREE.Group(); g.position.set(...pos); if (rot) g.rotation.set(...rot); if (scale) g.scale.setScalar(scale); g.userData.move = move; parent?.add(g); return g; }
export function roundRect(w, h, r, T = THREE.Shape) { const s = new T(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; }
export function star(n, R, r) { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = Math.PI / 2 + (i * Math.PI) / n, k = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k); } s.closePath(); return s; }

let seed = 7;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export const pick = (a) => a[Math.floor(rnd() * a.length)];

// Lay a repeating texture along the longest side of a part, from whichever direction each face points.
function project(geo, size, off) {
  geo.computeBoundingBox(); const s = geo.boundingBox.getSize(new THREE.Vector3()).toArray(), L = s.indexOf(Math.max(...s));
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2), v = [0, 0, 0], m = [0, 0, 0];
  for (let i = 0; i < p.count; i++) { v[0] = p.getX(i); v[1] = p.getY(i); v[2] = p.getZ(i); m[0] = Math.abs(n.getX(i)); m[1] = Math.abs(n.getY(i)); m[2] = Math.abs(n.getZ(i)); const N = m.indexOf(Math.max(...m)); let a = L, b = 3 - L - N; if (N === L) { a = (L + 1) % 3; b = (L + 2) % 3; } uv[i * 2] = v[a] / size + off; uv[i * 2 + 1] = v[b] / size * 2 + off * 3.7; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

// Join everything that stays put, one mesh per material, and split big faces so they can hold soft light.
export function finish(room) {
  room.updateMatrixWorld(true);
  const moving = (o) => { for (let p = o; p; p = p.parent) if (p.userData.move) return true; return false; };
  const bins = new Map(), gone = [], out = [], lines = [];
  const clean = (g, big) => { let q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); if (big) q = new TessellateModifier(big, 9).modify(q); return q; };
  const all = []; room.traverse((o) => { if (o.isMesh && !o.userData.helper) all.push(o); });
  for (const o of all) {
    const baked = o.material.isMeshStandardMaterial, still = !moving(o);
    let g = o.geometry.clone();
    if (o.material.userData.proj) project(g, o.material.userData.proj, rnd() * 9);
    if (still && o.userData.line) { const e = new THREE.EdgesGeometry(o.userData.box ? new THREE.BoxGeometry(...o.userData.box) : o.geometry, 38).applyMatrix4(o.matrixWorld); lines.push(e); }
    if (!baked) continue;
    if (!still) { o.geometry = mergeVertices(clean(g, 0)); out.push(o); continue; }
    g = clean(g.applyMatrix4(o.matrixWorld), o.userData.fine || 0.16);
    if (o.matrixWorld.determinant() < 0) for (const k of ['position', 'normal', 'uv']) { const a = g.attributes[k], n = a.itemSize; for (let i = 0; i < a.count; i += 3) for (let c = 0; c < n; c++) { const t = a.array[(i + 1) * n + c]; a.array[(i + 1) * n + c] = a.array[(i + 2) * n + c]; a.array[(i + 2) * n + c] = t; } }
    const key = o.material.uuid + o.castShadow + o.receiveShadow; if (!bins.has(key)) bins.set(key, { o, geos: [] }); bins.get(key).geos.push(g); gone.push(o);
  }
  gone.forEach((o) => o.removeFromParent());
  for (const { o, geos } of bins.values()) { const m = new THREE.Mesh(mergeVertices(mergeGeometries(geos)), o.material); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; room.add(m); out.push(m); }
  const l = mergeGeometries(lines);
  const lm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uWave: wave, uWire: wire, uAt: { value: new THREE.Vector3(0.75, 1.2, 0.4) } }, vertexShader: 'varying vec3 v; void main(){ v = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 v; uniform float uWave, uWire; uniform vec3 uAt; void main(){ float d = uWave - distance(v, uAt); if (d < 0.) discard; float edge = exp(-d * 5.); gl_FragColor = vec4(mix(vec3(.98,.86,.68), vec3(.8,.9,1.), edge), smoothstep(0., .06, d) * uWire * (.42 + .58 * edge)); }' });
  const L = new THREE.LineSegments(l, lm); L.visible = false; L.renderOrder = 9; L.userData.helper = true; room.add(L);
  return { meshes: out, lines: L };
}
