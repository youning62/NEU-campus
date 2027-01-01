// Campus Kart: swappable placeholder models. See README.md in this folder.
//
// Every visual the owner will replace later goes through ONE loader function here:
//   createKartModel(color, opts)  -> THREE.Object3D   the kart chassis (no driver)
//   createDriverModel(color, opts) -> THREE.Object3D  the driver, parented onto the kart's seat
//   createItemBoxModel(opts)       -> { geometry, material } for ONE item box (drawn instanced, so it must be a
//                                     single geometry + single material; see README for a GLB that has several parts)
//   createRocketShellModel(color)  -> THREE.Object3D   the autopilot_missile look wrapped around a kart (v2)
//   createDroneModel()             -> THREE.Object3D   the leader_bomb drone; userData.rotors / userData.led (v2)
//   createOutlineHull(kartRoot)    -> THREE.Group      the invincible_star glow outline (v2)
// Conventions (keep them when swapping in GLBs): metres, +y up, the kart faces -z (forward) with its origin on the
// ground between the wheels; the item box is centred on its origin, about 1.4 m across.
// The placeholders are merged primitives with vertex colours: one draw call per kart, one per driver.
// Since v18i the karts are the owner's four campus vehicles (vehicles.js, assets/glb/kart/*.glb): createKartModel()
// with opts.vehicle returns one of them (root.userData.anim drives its rig, userData.seat = null: no driver). The
// placeholder chassis below is the fallback when the vehicle GLBs fail to load.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createVehicle } from './vehicles.js';

const _c = new THREE.Color();
function part(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z);
  _c.set(color);
  const n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  return g;
}

/**
 * The kart. With opts.vehicle (an id of vehicles.js VEHICLES, loaded by loadVehicles()) it is that campus vehicle:
 * root.userData.anim = its rig driver (index.js calls anim.update every frame), userData.hullSource = the one-draw far
 * model (the Halo outline is built from it). Without, the placeholder chassis: low tub, side pods, bumpers, four
 * wheels, seat, steering column, rear exhaust.
 */
export function createKartModel(color = '#c8102e', { name = 'kart', vehicle = null, alwaysNear = false } = {}) {
  if (vehicle) {
    const { root, anim } = createVehicle(vehicle, { name, color, alwaysNear });
    root.userData.anim = anim;
    root.userData.hullSource = root.getObjectByName(name + '-far');
    return root;
  }
  const dark = '#1d1f22', tyre = '#141414', metal = '#9aa0a6', trim = '#f2f2f2';
  const P = [
    part(new THREE.BoxGeometry(1.25, 0.22, 2.1), color, 0, 0.32, 0),            // floor tub
    part(new THREE.BoxGeometry(0.28, 0.26, 1.3), color, -0.68, 0.36, 0.05),     // side pods
    part(new THREE.BoxGeometry(0.28, 0.26, 1.3), color, 0.68, 0.36, 0.05),
    part(new THREE.BoxGeometry(1.1, 0.2, 0.45), color, 0, 0.42, -1.05, -0.35),  // nose
    part(new THREE.BoxGeometry(1.5, 0.14, 0.22), trim, 0, 0.28, -1.32),         // front bumper
    part(new THREE.BoxGeometry(1.5, 0.18, 0.26), dark, 0, 0.34, 1.18),          // rear bumper
    part(new THREE.BoxGeometry(0.62, 0.12, 0.62), dark, 0, 0.5, 0.25),          // seat base
    part(new THREE.BoxGeometry(0.62, 0.55, 0.12), dark, 0, 0.75, 0.55, -0.2),   // seat back
    part(new THREE.CylinderGeometry(0.035, 0.035, 0.55, 6), metal, 0, 0.62, -0.42, 0.9), // steering column
    part(new THREE.TorusGeometry(0.17, 0.03, 6, 14), dark, 0, 0.82, -0.28, -0.6), // wheel rim
    part(new THREE.CylinderGeometry(0.07, 0.09, 0.32, 8), metal, 0.32, 0.42, 1.28, Math.PI / 2), // exhaust
    part(new THREE.BoxGeometry(1.1, 0.06, 0.3), trim, 0, 0.98, 1.05),           // rear wing
    part(new THREE.BoxGeometry(0.06, 0.45, 0.06), dark, -0.4, 0.75, 1.05),
    part(new THREE.BoxGeometry(0.06, 0.45, 0.06), dark, 0.4, 0.75, 1.05),
  ];
  for (const [x, z, r, w] of [[-0.72, -0.78, 0.26, 0.26], [0.72, -0.78, 0.26, 0.26], [-0.74, 0.82, 0.31, 0.36], [0.74, 0.82, 0.31, 0.36]]) {
    P.push(part(new THREE.CylinderGeometry(r, r, w, 14), tyre, x, r, z, 0, 0, Math.PI / 2));
    P.push(part(new THREE.CylinderGeometry(r * 0.55, r * 0.55, w + 0.02, 10), metal, x, r, z, 0, 0, Math.PI / 2));
  }
  const geo = mergeGeometries(P);
  P.forEach((g) => g.dispose());
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1 }));
  mesh.name = name; mesh.castShadow = true; mesh.receiveShadow = false;
  const root = new THREE.Group(); root.name = name; root.add(mesh);
  root.userData.seat = new THREE.Vector3(0, 0.52, 0.2);     // where the driver's hips go
  root.userData.exhaust = new THREE.Vector3(0.32, 0.42, 1.45); // boost flame emitter (kart local)
  root.userData.rearWheels = [new THREE.Vector3(-0.74, 0.05, 0.82), new THREE.Vector3(0.74, 0.05, 0.82)]; // sparks/smoke
  return root;
}

/** Driver placeholder: torso, head with helmet and visor, arms reaching to the wheel. */
export function createDriverModel(color = '#ffffff', { name = 'driver' } = {}) {
  const suit = color, skin = '#e0b48f', visor = '#1b2a3a', helmet = '#f4f4f4';
  const P = [
    part(new THREE.CylinderGeometry(0.2, 0.24, 0.55, 10), suit, 0, 0.3, 0.05, -0.15),  // torso
    part(new THREE.SphereGeometry(0.2, 14, 10), helmet, 0, 0.72, 0.02),                // helmet
    part(new THREE.BoxGeometry(0.3, 0.1, 0.06), visor, 0, 0.72, -0.17),                // visor
    part(new THREE.BoxGeometry(0.42, 0.06, 0.08), suit, 0, 0.8, 0.02),                 // helmet stripe
    part(new THREE.CylinderGeometry(0.06, 0.06, 0.48, 6), suit, -0.2, 0.38, -0.25, 1.15, 0, 0.25),
    part(new THREE.CylinderGeometry(0.06, 0.06, 0.48, 6), suit, 0.2, 0.38, -0.25, 1.15, 0, -0.25),
    part(new THREE.SphereGeometry(0.06, 6, 5), skin, -0.13, 0.3, -0.46),
    part(new THREE.SphereGeometry(0.06, 6, 5), skin, 0.13, 0.3, -0.46),
  ];
  const geo = mergeGeometries(P);
  P.forEach((g) => g.dispose());
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
  mesh.name = name; mesh.castShadow = true;
  const root = new THREE.Group(); root.name = name; root.add(mesh);
  return root;
}

/** Item box placeholder: a faceted crystal (octahedron) with a campus-red/white gradient. Drawn as an InstancedMesh. */
export function createItemBoxModel() {
  const g0 = new THREE.OctahedronGeometry(0.75, 0), g = g0.index ? g0.toNonIndexed() : g0;
  const n = g.attributes.position.count, col = new Float32Array(n * 3);
  const a = new THREE.Color('#ff5a6e'), b = new THREE.Color('#ffffff');
  for (let i = 0; i < n; i++) {
    const y = g.attributes.position.getY(i); _c.copy(a).lerp(b, (y + 0.75) / 1.5);
    col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.82, emissive: '#5a1020', emissiveIntensity: 0.6, flatShading: true });
  return { geometry: g, material };
}

/**
 * 自动巡航 Cruise Rocket look (autopilot_missile): an original rocket shell that wraps the kart: a capsule fuselage
 * with a pointed nose (facing -z), four swept fins, a nozzle ring and a band of windows. No face, no eyes.
 */
export function createRocketShellModel(color = '#dfe6ee', { name = 'rocket-shell' } = {}) {
  const trim = '#c8102e', dark = '#2a2d33', glass = '#7fd0ff';
  const P = [
    part(new THREE.CylinderGeometry(0.95, 0.95, 2.4, 20, 1, true), color, 0, 0.9, 0.15, Math.PI / 2),
    part(new THREE.ConeGeometry(0.95, 1.5, 20), color, 0, 0.9, -1.8, -Math.PI / 2),
    part(new THREE.CylinderGeometry(0.97, 0.97, 0.22, 20), trim, 0, 0.9, -0.95, Math.PI / 2),
    part(new THREE.CylinderGeometry(0.7, 0.95, 0.45, 20, 1, true), dark, 0, 0.9, 1.55, Math.PI / 2),
    part(new THREE.TorusGeometry(0.62, 0.08, 6, 20), trim, 0, 0.9, 1.78),
  ];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const fin = new THREE.BoxGeometry(0.08, 0.9, 1.0); fin.translate(0, 1.25, 0); fin.rotateZ(a);
    P.push(part(fin, trim, 0, 0.9, 1.0));
  }
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) P.push(part(new THREE.SphereGeometry(0.14, 8, 6), glass, sx * 0.66, 1.58, -0.55 + i * 0.5)); // window band
  const geo = mergeGeometries(P);
  P.forEach((g) => g.dispose());
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.45, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat); mesh.name = name; mesh.castShadow = true;
  const root = new THREE.Group(); root.name = name; root.add(mesh);
  root.userData.nozzle = new THREE.Vector3(0, 0.9, 1.85);
  return root;
}

/** 头名无人机 Leader Drone look (leader_bomb): an original quad-rotor orb with a blinking red light. */
export function createDroneModel({ name = 'leader-drone' } = {}) {
  const P = [
    part(new THREE.SphereGeometry(0.55, 18, 12), '#2b2e36', 0, 0, 0),
    part(new THREE.TorusGeometry(0.6, 0.07, 6, 24), '#ffd23f', 0, 0, 0, Math.PI / 2),
    part(new THREE.CylinderGeometry(0.12, 0.2, 0.35, 10), '#55595f', 0, -0.6, 0),
  ];
  const arms = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4, x = Math.cos(a) * 0.95, z = Math.sin(a) * 0.95;
    const arm = new THREE.BoxGeometry(0.9, 0.08, 0.12); arm.rotateY(-a); P.push(part(arm, '#55595f', x / 2, 0.1, z / 2));
    P.push(part(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 8), '#1d1f22', x, 0.16, z));
    arms.push([x, z]);
  }
  const geo = mergeGeometries(P);
  P.forEach((g) => g.dispose());
  const root = new THREE.Group(); root.name = name;
  const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 }));
  body.castShadow = true; root.add(body);
  const rotorGeo = new THREE.BoxGeometry(0.7, 0.02, 0.08), rotorMat = new THREE.MeshBasicMaterial({ color: '#d9dde2' });
  root.userData.rotors = arms.map(([x, z]) => { const r = new THREE.Mesh(rotorGeo, rotorMat); r.position.set(x, 0.26, z); root.add(r); return r; });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff2a2a' }));
  led.position.set(0, 0.5, 0); root.add(led); root.userData.led = led;
  return root;
}

/**
 * Glow outline for invincible_star (冠军奖杯 Trophy): back-face hulls of the kart's meshes, slightly inflated, with one
 * shared unlit material whose colour index.js cycles. Shares the kart's geometry (disposed with the kart).
 */
export function createOutlineHull(kartRoot, scale = 1.09) {
  const mat = new THREE.MeshBasicMaterial({ color: '#ffd23f', side: THREE.BackSide, transparent: true, opacity: 0.85, depthWrite: false });
  const hull = new THREE.Group(); hull.name = 'halo-outline';
  const src = kartRoot.userData.hullSource;
  if (src) { // a campus vehicle: one hull from its one-draw far model, placed in the kart's space (the holder turns + scales it)
    kartRoot.updateMatrixWorld(true);
    const m = new THREE.Mesh(src.geometry, mat);
    new THREE.Matrix4().copy(kartRoot.matrixWorld).invert().multiply(src.matrixWorld).decompose(m.position, m.quaternion, m.scale);
    m.scale.multiplyScalar(scale); m.renderOrder = 2; hull.add(m);
  } else kartRoot.traverse((o) => { if (o.isMesh) { const m = new THREE.Mesh(o.geometry, mat); m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale).multiplyScalar(scale); m.renderOrder = 2; hull.add(m); } });
  hull.userData.material = mat;
  return hull;
}

/** Dispose every geometry / material / texture below root (used by exit()). */
export function disposeTree(root) {
  root.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose(); // the bone texture (campus vehicles: one per kart)
    if (o.geometry) o.geometry.dispose();
    if (o.material) for (const m of [].concat(o.material)) {
      for (const k of Object.keys(m)) { const v = m[k]; if (v && v.isTexture) v.dispose(); }
      if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u && u.value && u.value.isTexture) u.value.dispose();
      m.dispose();
    }
  });
}
