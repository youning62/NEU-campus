// 狙击对局 Sniper Duel — tiny custom verlet ragdoll with a comedic launch-and-tumble.
//
// 15 particles at the character's joints, stick constraints along the bones plus cross braces that keep the torso
// a box and the head on the shoulders. Fixed 120 Hz sub-steps, ground + wall collision through callbacks.
// The character's own segment meshes are re-parented to world space and placed from the particles every frame, so
// the corpse looks exactly like the living character (no extra geometry).
// Deterministic from (pose, impulse, seed): the host sends the seed so every peer sees the same tumble.
import * as THREE from 'three';
import { rng } from './anim.js';
import { DIM } from './characters.js';

const NAMES = ['headC', 'neck', 'hips', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'handL', 'handR', 'hipL', 'hipR', 'kneeL', 'kneeR', 'footL', 'footR'];
const STICKS = [
  ['headC', 'neck'], ['neck', 'hips'], ['neck', 'shoulderL'], ['neck', 'shoulderR'], ['shoulderL', 'shoulderR'],
  ['shoulderL', 'elbowL'], ['elbowL', 'handL'], ['shoulderR', 'elbowR'], ['elbowR', 'handR'],
  ['hips', 'hipL'], ['hips', 'hipR'], ['hipL', 'hipR'], ['hipL', 'kneeL'], ['kneeL', 'footL'], ['hipR', 'kneeR'], ['kneeR', 'footR'],
  // braces (rigid torso, head stays upright-ish on the shoulders)
  ['shoulderL', 'hipR', 0.9], ['shoulderR', 'hipL', 0.9], ['shoulderL', 'hipL', 0.9], ['shoulderR', 'hipR', 0.9],
  ['headC', 'shoulderL', 0.6], ['headC', 'shoulderR', 0.6], ['headC', 'hips', 0.5],
  // soft limits: hands / feet cannot fold fully onto the body
  ['handL', 'shoulderL', 0.15, 0.45], ['handR', 'shoulderR', 0.15, 0.45], ['footL', 'hipL', 0.15, 0.5], ['footR', 'hipR', 0.15, 0.5],
];
const H = 1 / 120, G = -13.5;

/**
 * @param char       characters.js instance (alive pose = start pose)
 * @param parent     Object3D (world-space group) the meshes move into
 * @param opts       { vel: Vector3 (actor velocity), impulse: Vector3 (m/s, shot direction * strength), seed,
 *                     ground(x, z) -> y, collide(vec3, radius) mutating vec3 }
 */
export function createRagdoll(char, parent, opts) {
  const R = rng(opts.seed || 1);
  char.root.updateMatrixWorld(true);
  const idx = {}; const P = [];
  // particle radii: the head ball (DIM.headR; 0.25 for the old 0.27 m head), the hips, the limbs
  NAMES.forEach((n, i) => { idx[n] = i; const p = char.joints[n].getWorldPosition(new THREE.Vector3()); P.push({ p, o: p.clone(), r: n === 'headC' ? DIM.headR * 0.93 : n === 'hips' ? 0.18 : 0.08 }); });
  const sticks = STICKS.map(([a, b, stiff = 1, minF = 0]) => { const ia = idx[a], ib = idx[b]; const L = P[ia].p.distanceTo(P[ib].p); return { a: ia, b: ib, L, stiff, min: minF ? L * minF : 0, soft: !!minF }; });
  // launch: actor velocity + impulse (bigger at the hit end of the body) + an upward pop + random spin
  const imp = opts.impulse || new THREE.Vector3(), up = 2.5 + R() * 2.5 + imp.length() * 0.18;
  const spinAxis = new THREE.Vector3(R() - 0.5, 0, R() - 0.5).normalize();
  const hitY = opts.hitY ?? P[idx.hips].p.y + 0.4;
  const center = P[idx.hips].p.clone();
  for (const q of P) {
    const w = 0.55 + 0.9 * THREE.MathUtils.clamp(1 - Math.abs(q.p.y - hitY) / 1.2, 0, 1);
    const v = new THREE.Vector3().copy(opts.vel || new THREE.Vector3()).addScaledVector(imp, w);
    v.y += up * (0.8 + 0.4 * (q.p.y - center.y));
    // tumble: tangential velocity around a random horizontal axis
    const rel = q.p.clone().sub(center);
    v.addScaledVector(new THREE.Vector3().crossVectors(spinAxis, rel), (5 + R() * 4) * (opts.spin || 1)); // [airdrop] opts.spin: heavy_sniper extra tumble
    q.o.copy(q.p).addScaledVector(v, -H);
  }
  // meshes go to world space
  const segMap = {
    torso: ['hips', 'neck', 'up'], head: ['neck', 'headC', 'up'],
    upperArmL: ['shoulderL', 'elbowL', 'down'], foreArmL: ['elbowL', 'handL', 'down'],
    upperArmR: ['shoulderR', 'elbowR', 'down'], foreArmR: ['elbowR', 'handR', 'down'],
    thighL: ['hipL', 'kneeL', 'down'], shinL: ['kneeL', 'footL', 'down'],
    thighR: ['hipR', 'kneeR', 'down'], shinR: ['kneeR', 'footR', 'down'],
  };
  const items = [];
  for (const [k, [a, b, dir]] of Object.entries(segMap)) { const s = char.segs[k]; parent.attach(s.mesh); s.mesh.scale.set(1, 1, 1); items.push({ mesh: s.mesh, a: idx[a], b: idx[b], dir }); }
  const wpn = char.weaponMeshes.sniper.visible ? char.weaponMeshes.sniper : char.weaponMeshes.knife;
  parent.attach(wpn);
  char.root.visible = false; // pivots stay hidden; the meshes now live in `parent`
  const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4(), _t = new THREE.Vector3();
  let acc = 0, age = 0, settled = 0;
  const ground = opts.ground || (() => 0), collide = opts.collide || null;

  function sub() {
    for (const q of P) {
      const vx = (q.p.x - q.o.x) * 0.995, vy = (q.p.y - q.o.y) * 0.995, vz = (q.p.z - q.o.z) * 0.995;
      q.o.copy(q.p);
      q.p.x += vx; q.p.y += vy + G * H * H; q.p.z += vz;
    }
    for (let it = 0; it < 6; it++) {
      for (const s of sticks) {
        const A = P[s.a].p, B = P[s.b].p;
        _t.subVectors(B, A); const d = _t.length() || 1e-6;
        if (s.soft) { if (d >= s.min) continue; }
        const diff = ((d - (s.soft ? s.min : s.L)) / d) * 0.5 * s.stiff;
        A.addScaledVector(_t, diff); B.addScaledVector(_t, -diff);
      }
      for (const q of P) {
        const gy = ground(q.p.x, q.p.z) + q.r * 0.6;
        if (q.p.y < gy) { q.p.y = gy; const f = 0.55; q.o.x = q.p.x - (q.p.x - q.o.x) * f; q.o.z = q.p.z - (q.p.z - q.o.z) * f; if (q.o.y < q.p.y) q.o.y = q.p.y + (q.o.y - q.p.y) * -0.25; }
      }
    }
    if (collide) for (const q of P) collide(q.p, q.r);
  }
  function place() {
    for (const it of items) {
      const A = P[it.a].p, B = P[it.b].p;
      if (it.dir === 'up') _y.subVectors(B, A); else _y.subVectors(A, B);
      _y.normalize();
      _x.subVectors(P[idx.shoulderR].p, P[idx.shoulderL].p); // body right
      _x.addScaledVector(_y, -_x.dot(_y)); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0); _x.normalize();
      _z.crossVectors(_x, _y);
      _m.makeBasis(_x, _y, _z);
      it.mesh.quaternion.setFromRotationMatrix(_m);
      it.mesh.position.copy(A);
    }
    // weapon: rides the right mitten along the forearm
    const h = P[idx.handR].p, e = P[idx.elbowR].p;
    _z.subVectors(e, h).normalize(); _x.set(1, 0, 0).addScaledVector(_z, -_z.x).normalize(); _y.crossVectors(_z, _x);
    _m.makeBasis(_x, _y, _z); wpn.quaternion.setFromRotationMatrix(_m); wpn.position.copy(h);
  }
  place();
  return {
    particles: P, items,
    get age() { return age; },
    get settled() { return settled > 1; },
    update(dt) {
      age += dt;
      if (settled > 1) return;
      acc += Math.min(dt, 0.1);
      let n = 0;
      while (acc >= H && n < 24) { sub(); acc -= H; n++; }
      // asleep once nearly still for a second (keeps the cost at zero)
      let ke = 0; for (const q of P) ke += q.p.distanceToSquared(q.o);
      settled = ke < 1e-6 * P.length ? settled + dt : 0;
      place();
    },
    headPos: () => P[idx.headC].p,
    center: () => P[idx.hips].p,
    /** give the meshes back to the living rig */
    dispose() { char.reassemble(); },
  };
}
