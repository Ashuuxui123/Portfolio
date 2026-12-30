// Real-time lights, and the same lights described for the bake. Layers: 0 the night, 1 desk lamp, 2 floor lamp.
import * as THREE from 'three';
export function addLights(scene, small) {
  const L = [];
  const add = (l, layer, pos, target, shadow, size = 1024) => { l.position.set(...pos); if (target) { l.target.position.set(...target); scene.add(l.target); } if (shadow) { l.castShadow = true; l.shadow.mapSize.setScalar(small ? size / 2 : size); l.shadow.bias = l.isSpotLight ? -0.003 : -0.001; l.shadow.normalBias = 0.032; l.shadow.radius = 4; Object.assign(l.shadow.camera, shadow); l.shadow.camera.updateProjectionMatrix(); } l.userData = { layer, full: l.intensity }; scene.add(l); L.push(l); return l; };
  add(new THREE.DirectionalLight('#8fb0ff', 1.5), 0, [2.6, 3.9, -3.2], [0.3, 0.0, 2.6], { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 0.5, far: 16 }, 2048);
  add(new THREE.PointLight('#c4bcf6', 10, 9, 1.6), 0, [1.6, 2.5, 3.6], null, null);
  add(new THREE.PointLight('#6f92ff', 5, 6, 1.6), 0, [3.3, 2.2, 4.4], null, null);
  add(new THREE.PointLight('#dcd2ff', 0.55, 2.4, 1.8), 0, [0.66, 1.25, 0.72], null, null);
  add(new THREE.PointLight('#ff6fa8', 0.16, 1.8, 1.8), 0, [-0.76, 2.33, 0.22], null, null);
  add(new THREE.PointLight('#ffb457', 0.5, 2.6, 1.6), 0, [1.2, 2.85, 0.35], null, null);
  add(new THREE.SpotLight('#ffc684', 8, 3.2, 0.92, 0.8, 1.7), 1, [0.01, 1.17, 0.44], [0.18, 0.75, 0.66], { near: 0.05, far: 4 });
  add(new THREE.PointLight('#ffbd84', 5, 6.5, 1.7), 2, [-2.92, 1.48, 1.12], null, { near: 0.05, far: 7 }, 1024);
  return L;
}
