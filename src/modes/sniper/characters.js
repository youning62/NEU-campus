// 狙击对局 Sniper Duel — cartoon characters (original design: chunky low-poly "campus goofballs").
//
// One character = a small rig of pivots (hips, spine, neck, shoulders, elbows, hip joints, knees) with ONE merged,
// vertex-coloured, flat-shaded mesh per body segment (11 draw calls). Proportions are deliberately silly: a round head
// (smaller than the torso: DIM.headR 0.165, 0.33 m across vs. a 0.5 m wide body) with googly eyes and a team beanie,
// a bean-shaped torso, short noodle limbs and mitten hands.
// Procedural animation (animate()): idle breathing + head bob, an exaggerated run (big arm pumps, bouncy torso,
// wobbly head on a spring), a tuck-and-flail jump, a squat crouch, rifle / knife holds, knife swings and a
// squash-and-stretch landing. On death the same segment meshes are handed to ragdoll.js (verlet), which drives them
// from particles.
//
// Replacing the model: createCharacter() must return the same shape of object (see README.md). Joint names and
// segment names are used by ragdoll.js and hitreg.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { damp, clamp } from './anim.js';

/** body dimensions (m). headR: head ball radius (owner 2026-12-31: was 0.27, bigger than the 0.25 torso: now clearly
 *  smaller); every head part (eyes, pupils, nose, mouth, beanie, brim, pompom) scales with it (HEAD_DESIGN_R below).
 *  headY: head centre above the neck pivot, so the ball sits on the shoulder dome (the torso capsule reaches 0.17 above
 *  the neck pivot). The hitbox (hitreg.js) and the ragdoll head (ragdoll.js) read headR. */
export const DIM = {
  hipY: 0.84, torso: 0.54, headR: 0.165, headY: 0.30, shoulderX: 0.31, shoulderY: 0.46,
  upperArm: 0.3, foreArm: 0.27, hipX: 0.13, thigh: 0.41, shin: 0.39,
};
/** the head parts are laid out for a 0.27 m ball and scaled by DIM.headR / HEAD_DESIGN_R about the head centre */
const HEAD_DESIGN_R = 0.27;
/** palettes: shirt, pants, hat, skin (bright, flat colour blocks) */
export const PALETTES = [
  { shirt: '#ff5a4e', pants: '#2b3a67', hat: '#ffd23f', skin: '#f2c49b', name: '番茄 Tomato' },
  { shirt: '#3aa0ff', pants: '#3b3b48', hat: '#ff7ab6', skin: '#e0a878', name: '晴空 Sky' },
  { shirt: '#34c47c', pants: '#5a3c2e', hat: '#ff8a1e', skin: '#c98d62', name: '薄荷 Mint' },
  { shirt: '#b06cff', pants: '#24303a', hat: '#5ef2d6', skin: '#f5d0b0', name: '葡萄 Grape' },
  { shirt: '#ffb21e', pants: '#30455c', hat: '#e8413c', skin: '#8d5a3b', name: '芒果 Mango' },
  { shirt: '#ff7ab6', pants: '#2e2e2e', hat: '#3aa0ff', skin: '#efc09a', name: '桃子 Peach' },
  { shirt: '#1fc6d6', pants: '#4a2f5e', hat: '#b6f03a', skin: '#d79e74', name: '青柠 Lime' },
  { shirt: '#f0f0f0', pants: '#c8102e', hat: '#222222', skin: '#f0c8a0', name: '雪球 Snowball' },
];
/** 训练场 training-range target dummies (training.js): burlap body, red beanie and a red-and-white bullseye on the
 *  chest and the back. Kept out of PALETTES, so the network palette indices (0..7) never pick it. */
export const DUMMY_PALETTE = { shirt: '#e6cf9a', pants: '#9a7448', hat: '#e8413c', skin: '#f3e2bf', name: '靶子 Dummy', target: true };

const _c = new THREE.Color();
function part(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.scale(sx, sy, sz); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z);
  _c.set(color);
  const n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  return g;
}
const merge = (parts) => { const g = mergeGeometries(parts); for (const p of parts) p.dispose(); g.computeBoundingSphere(); return g; };

/** Shared per-session resources (one material; geometries per palette are cached). dispose() frees all. */
export function createCharacterKit() {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  mat.name = 'sniper-char';
  const geos = new Map();
  const all = [];
  const keep = (g) => { all.push(g); return g; };
  function segGeos(pal) {
    const k = JSON.stringify(pal);
    if (geos.has(k)) return geos.get(k);
    const D = DIM;
    const ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
    const cap = (r, l, rs = 6) => new THREE.CapsuleGeometry(r, l, 2, rs);
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const S = {};
    // torso (origin = hips pivot, extends +y): bean body + belt + a chest stripe (dummies: a bullseye on the chest)
    const torsoParts = [
      part(cap(0.25, D.torso - 0.2, 7), pal.shirt, 0, D.torso / 2 + 0.02, 0, 0, 0, 0, 1, 1, 0.74),
      part(cap(0.235, 0.05, 7), pal.pants, 0, 0.03, 0, 0, 0, 0, 1.06, 1, 0.8),
      part(box(0.09, 0.06, 0.04), '#ffd23f', 0, 0.04, -0.19),
    ];
    if (pal.target) { // stacked discs on the flat front face of the 7-sided bean (z = -0.167)
      const disc = (r) => new THREE.CylinderGeometry(r, r, 0.012, 14);
      for (const [r, col, dz] of [[0.125, '#e8413c', 0], [0.088, '#ffffff', 0.006], [0.052, '#e8413c', 0.012], [0.02, '#ffffff', 0.018]]) {
        torsoParts.push(part(disc(r), col, 0, D.torso * 0.5, -(0.168 + dz), Math.PI / 2));
      }
    } else torsoParts.push(part(box(0.3, 0.07, 0.05), '#ffffff', 0, D.torso * 0.62, -0.18));
    S.torso = keep(merge(torsoParts));
    // head (origin = neck pivot, extends +y): a neck stub (hidden in the shoulder dome, it bridges the gap when the head
    // nods), the ball with googly eyes, nose, mouth and a beanie with a pompom. The face parts are laid out for a
    // HEAD_DESIGN_R ball round the head centre, then scaled to DIM.headR and lifted to headY.
    const hy = D.headY, hk = D.headR / HEAD_DESIGN_R;
    const face = merge([
      part(ico(HEAD_DESIGN_R, 1), pal.skin, 0, 0, 0),
      part(ico(0.085, 0), '#ffffff', -0.1, 0.05, -0.215, 0, 0, 0, 1, 1.15, 0.6),
      part(ico(0.085, 0), '#ffffff', 0.1, 0.05, -0.215, 0, 0, 0, 1, 1.15, 0.6),
      part(ico(0.038, 0), '#151515', -0.09, 0.045, -0.27),
      part(ico(0.038, 0), '#151515', 0.11, 0.06, -0.27),
      part(ico(0.06, 0), '#e8907a', 0, -0.04, -0.27, 0, 0, 0, 1, 0.8, 1),
      part(box(0.12, 0.022, 0.02), '#7a2e2e', 0, -0.13, -0.235),
      part(new THREE.CylinderGeometry(0.24, 0.285, 0.2, 9, 1, true), pal.hat, 0, 0.17, 0),
      part(new THREE.SphereGeometry(0.245, 9, 3, 0, Math.PI * 2, 0, Math.PI / 2), pal.hat, 0, 0.26, 0),
      part(new THREE.TorusGeometry(0.27, 0.045, 4, 9), '#ffffff', 0, 0.1, 0, Math.PI / 2),
      part(ico(0.075, 0), '#ffffff', 0, 0.53, 0),
    ]);
    face.scale(hk, hk, hk); face.translate(0, hy, 0);
    S.head = keep(merge([
      part(cap(0.055, 0.08, 6), pal.skin, 0, hy - D.headR - 0.04, 0), // neck: from inside the torso into the ball
      face,
    ]));
    // limbs (origin = proximal joint, hanging along -y)
    S.upperArm = keep(merge([part(cap(0.075, D.upperArm - 0.1), pal.shirt, 0, -D.upperArm / 2, 0)]));
    S.foreArm = keep(merge([
      part(cap(0.065, D.foreArm - 0.1), pal.skin, 0, -D.foreArm / 2, 0),
      part(ico(0.085, 1), '#ffffff', 0, -D.foreArm - 0.03, 0, 0, 0, 0, 1, 1.1, 0.9), // mitten glove
      part(cap(0.03, 0.04, 5), '#ffffff', 0.06, -D.foreArm, -0.04, 0.6, 0, -0.6),
    ]));
    S.thigh = keep(merge([part(cap(0.095, D.thigh - 0.15), pal.pants, 0, -D.thigh / 2, 0)]));
    S.shin = keep(merge([
      part(cap(0.085, D.shin - 0.14), pal.pants, 0, -D.shin / 2 + 0.03, 0),
      part(box(0.16, 0.1, 0.27), '#2a2a2a', 0, -D.shin + 0.02, -0.06),
      part(box(0.165, 0.035, 0.28), '#ffffff', 0, -D.shin - 0.025, -0.06),
    ]));
    geos.set(k, S);
    return S;
  }
  // third-person weapons (blocky; same palette idea as the viewmodel). [skins] sp(): skin part per piece (0 primary,
  // 1 secondary, 2 accent; skins/material.js 'tp' variant). The default material ignores the attribute.
  const sp = (g, k) => { g.setAttribute('skinPart', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1)); return g; };
  const tpSniper = keep(merge([
    sp(part(new THREE.BoxGeometry(0.07, 0.11, 0.34), '#b0703c', 0, -0.01, 0.17), 0),          // wood stock
    sp(part(new THREE.BoxGeometry(0.06, 0.07, 0.3), '#3b4048', 0, 0.03, -0.08), 0),           // receiver
    sp(part(new THREE.BoxGeometry(0.075, 0.075, 0.34), '#2fc27a', 0, 0.02, -0.38), 0),        // handguard
    sp(part(new THREE.CylinderGeometry(0.017, 0.02, 0.62, 6), '#22252b', 0, 0.035, -0.85, Math.PI / 2), 1),
    sp(part(new THREE.BoxGeometry(0.045, 0.045, 0.08), '#3b4048', 0, 0.035, -1.18), 1),
    sp(part(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 8), '#1aa7b8', 0, 0.12, -0.12, Math.PI / 2), 0), // big scope
    sp(part(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 8), '#ff8a1e', 0, 0.12, -0.29, Math.PI / 2), 2),
    sp(part(new THREE.BoxGeometry(0.05, 0.07, 0.08), '#ffd23f', 0, -0.03, -0.1), 2),          // magazine
    sp(part(new THREE.BoxGeometry(0.045, 0.1, 0.05), '#b0703c', 0, -0.06, 0.02, -0.3), 0),    // grip
  ]));
  const tpKnife = keep(merge([
    sp(part(new THREE.BoxGeometry(0.035, 0.03, 0.12), '#222222', 0, 0, 0.0), 1),
    sp(part(new THREE.BoxGeometry(0.008, 0.04, 0.2), '#d8dde3', 0, 0.005, -0.16), 0),
  ]));
  return {
    mat, segGeos, tpSniper, tpKnife,
    dispose() { for (const g of all) g.dispose(); mat.dispose(); geos.clear(); },
  };
}

/**
 * Create one character. Returns { root, rig, segs, joints, palette, animate(dt, st), jointWorld(name, out),
 *   setWeapon(kind), attachTo(parent) }.
 * st (animation state): { speed, fwdSpeed, sideSpeed, onGround, crouch (0..1), aimPitch, weapon: 'sniper'|'knife',
 *   ads (0..1), swing (0..1 knife swing phase or -1), justLanded, vy }
 * setWeapon('none') (training dummies): no weapon, arms held out to the sides like a scarecrow.
 * palOverride: a palette object instead of PALETTES[palIndex] (DUMMY_PALETTE).
 */
export function createCharacter(kit, palIndex = 0, name = 'char', palOverride = null) {
  const pal = palOverride || PALETTES[palIndex % PALETTES.length];
  const G = kit.segGeos(pal), D = DIM;
  const root = new THREE.Group(); root.name = name;
  const mk = (geo, segName) => { const m = new THREE.Mesh(geo, kit.mat); m.castShadow = true; m.receiveShadow = false; m.name = segName; return m; };
  const P = (n, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Object3D(); o.name = n; o.position.set(x, y, z); parent.add(o); return o; };
  const body = P('body', root);           // squash & stretch + crouch offset
  const hips = P('hips', body, 0, D.hipY, 0);
  const spine = P('spine', hips);
  const neck = P('neck', spine, 0, D.torso, 0);
  const shL = P('shoulderL', spine, -D.shoulderX, D.shoulderY, 0), shR = P('shoulderR', spine, D.shoulderX, D.shoulderY, 0);
  const elL = P('elbowL', shL, 0, -D.upperArm, 0), elR = P('elbowR', shR, 0, -D.upperArm, 0);
  const haL = P('handL', elL, 0, -D.foreArm - 0.03, 0), haR = P('handR', elR, 0, -D.foreArm - 0.03, 0);
  const hpL = P('hipL', hips, -D.hipX, -0.02, 0), hpR = P('hipR', hips, D.hipX, -0.02, 0);
  const knL = P('kneeL', hpL, 0, -D.thigh, 0), knR = P('kneeR', hpR, 0, -D.thigh, 0);
  const ftL = P('footL', knL, 0, -D.shin, 0), ftR = P('footR', knR, 0, -D.shin, 0);
  const headC = P('headC', neck, 0, D.headY, 0);
  const segs = {
    torso: { mesh: mk(G.torso, 'torso'), pivot: spine },
    head: { mesh: mk(G.head, 'head'), pivot: neck },
    upperArmL: { mesh: mk(G.upperArm, 'upperArmL'), pivot: shL }, upperArmR: { mesh: mk(G.upperArm, 'upperArmR'), pivot: shR },
    foreArmL: { mesh: mk(G.foreArm, 'foreArmL'), pivot: elL }, foreArmR: { mesh: mk(G.foreArm, 'foreArmR'), pivot: elR },
    thighL: { mesh: mk(G.thigh, 'thighL'), pivot: hpL }, thighR: { mesh: mk(G.thigh, 'thighR'), pivot: hpR },
    shinL: { mesh: mk(G.shin, 'shinL'), pivot: knL }, shinR: { mesh: mk(G.shin, 'shinR'), pivot: knR },
  };
  for (const s of Object.values(segs)) s.pivot.add(s.mesh);
  // weapons: the rifle rides a chest pivot (aimed with the pitch; both arms reach it by IK), the knife sits in the
  // right mitten (hand -z = blade direction)
  const wSniper = new THREE.Mesh(kit.tpSniper, kit.mat); wSniper.castShadow = true; wSniper.name = 'tpSniper';
  const wKnife = new THREE.Mesh(kit.tpKnife, kit.mat); wKnife.castShadow = true; wKnife.name = 'tpKnife';
  const gunPivot = P('gunPivot', spine, 0.1, D.shoulderY - 0.06, -0.12);
  const grip = P('grip', haR);
  gunPivot.add(wSniper); grip.add(wKnife);
  wSniper.position.set(0, 0, -0.08); wKnife.position.set(0, 0, -0.02);
  const GRIP_PT = new THREE.Vector3(0, -0.06, -0.06), GUARD_PT = new THREE.Vector3(0, -0.01, -0.44);
  const joints = { root, hips, spine, neck, headC, shoulderL: shL, shoulderR: shR, elbowL: elL, elbowR: elR, handL: haL, handR: haR, hipL: hpL, hipR: hpR, kneeL: knL, kneeR: knR, footL: ftL, footR: ftR, grip, gunPivot };

  // animation state (springs for the wobbly bits)
  const A = { phase: 0, headLagX: 0, headLagZ: 0, squash: 0, squashV: 0, t: Math.random() * 10, swingSide: 1, lastSwing: -1, weapon: 'sniper', run: 0, air: 0 };
  function setWeapon(kind) { A.weapon = kind; wSniper.visible = kind === 'sniper'; wKnife.visible = kind === 'knife'; }
  setWeapon('sniper');

  // analytic 2-bone IK in spine space: aims the upper arm so the mitten reaches T, elbow down-and-out
  const _t = new THREE.Vector3(), _d = new THREE.Vector3(), _u = new THREE.Vector3(), _p = new THREE.Vector3(), _f = new THREE.Vector3(), _z = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
  const DOWN = new THREE.Vector3(0, -1, 0), BACK = new THREE.Vector3(0, 0, -1);
  const LA = D.upperArm, LB = D.foreArm + 0.03;
  function ik(sh, el, T, side) {
    _d.subVectors(T, sh.position);
    const L = clamp(_d.length(), Math.abs(LA - LB) + 0.02, (LA + LB) * 0.999); _d.normalize();
    const A0 = Math.acos(clamp((LA * LA + L * L - LB * LB) / (2 * LA * L), -1, 1));
    _p.set(side * 0.7, -1, 0.35).normalize(); _p.addScaledVector(_d, -_p.dot(_d)).normalize(); // pole, perpendicular to d
    _u.copy(_d).multiplyScalar(Math.cos(A0)).addScaledVector(_p, Math.sin(A0)).normalize();    // upper-arm direction
    _q.setFromUnitVectors(DOWN, _u);
    const elbow = _t.copy(sh.position).addScaledVector(_u, LA);
    _f.subVectors(T, elbow).normalize();
    // twist about the upper arm so the elbow's bend plane (local -z) contains the forearm
    const fp = _f.clone().addScaledVector(_u, -_f.dot(_u)).normalize();
    _z.copy(BACK).applyQuaternion(_q);
    const tw = Math.atan2(_u.dot(_z.clone().cross(fp)), _z.dot(fp));
    _q2.setFromAxisAngle(_u, tw); sh.quaternion.copy(_q2.multiply(_q));
    el.rotation.set(Math.acos(clamp(_u.dot(_f), -1, 1)), 0, 0);
  }

  function animate(dt, st) {
    A.t += dt;
    const speed = st.speed || 0, crouch = st.crouch || 0;
    A.run = damp(A.run, clamp(speed / 4.5, 0, 1.25), 10, dt);
    A.air = damp(A.air, st.onGround ? 0 : 1, 12, dt);
    A.phase += dt * (3.2 + speed * 1.55) * (st.onGround ? 1 : 0.3);
    const ph = A.phase, r = A.run, air = A.air, bk = st.fwdSpeed < -0.3 ? -1 : 1;
    // squash & stretch on landing (under-damped spring)
    if (st.justLanded) A.squashV -= 3.2 * clamp(-(st.vy || 6) / 6, 0.5, 1.6);
    const acc = -170 * A.squash - 13 * A.squashV; A.squashV += acc * dt; A.squash += A.squashV * dt;
    const sq = clamp(A.squash, -0.35, 0.3);
    body.scale.set(1 - sq * 0.6, 1 + sq, 1 - sq * 0.6);
    // hips: bob, crouch drop, lean into the run
    const bob = Math.abs(Math.sin(ph)) * 0.09 * r * (1 - air) + Math.sin(A.t * 2.1) * 0.008;
    hips.position.y = D.hipY - crouch * 0.4 + bob;
    hips.rotation.set(-0.12 * r * bk * (1 - crouch) + crouch * 0.12, Math.sin(ph) * 0.25 * r, 0);
    spine.rotation.set(-0.08 * r - crouch * 0.38 - air * 0.15, -Math.sin(ph) * 0.35 * r, Math.sin(ph) * 0.06 * r);
    // sign convention: rotation.x > 0 swings a hanging limb's far end forward (-z); knees bend with x < 0
    const leg = (hp, kn, s) => {
      const o = s > 0 ? Math.PI : 0, sw = Math.sin(ph + o);
      hp.rotation.x = sw * 0.95 * r * (1 - air) + crouch * 1.3 + air * (s > 0 ? 1.25 : 0.45);
      hp.rotation.z = s * (0.04 + crouch * 0.16 + air * 0.22);
      kn.rotation.x = -((Math.max(0, -Math.cos(ph + o)) * 1.35 * r) * (1 - air) + crouch * 2.2 + air * (s > 0 ? 1.9 : 0.9));
    };
    leg(hpL, knL, -1); leg(hpR, knR, 1);
    const aim = clamp(st.aimPitch || 0, -1.2, 1.2);
    if (A.weapon === 'sniper') {
      // rifle on the chest pivot, aimed; scoped: up to the cheek. Hands reach grip + handguard (2-bone IK).
      const ads = st.ads || 0, jig = Math.sin(ph * 2) * 0.03 * r;
      gunPivot.position.set(0.1 - 0.04 * ads, D.shoulderY - 0.08 + 0.1 * ads + jig, -0.14 - 0.04 * ads);
      gunPivot.rotation.set(aim - spine.rotation.x - hips.rotation.x + (1 - ads) * (0.25 * r + air * 0.5), -spine.rotation.y * 0.8 + (1 - ads) * 0.1, (1 - ads) * -0.15 * r);
      gunPivot.updateMatrix();
      ik(shR, elR, _t.copy(GRIP_PT).applyMatrix4(gunPivot.matrix), 1);
      ik(shL, elL, _t.copy(GUARD_PT).applyMatrix4(gunPivot.matrix), -1);
      // flail the free... no: goofy wobble while airborne
      if (air > 0.05) shL.rotateZ(-air * 0.5 * Math.sin(A.t * 22));
    } else if (A.weapon === 'none') {
      // training dummy: arms out to the sides (a scarecrow), a slow wobble; they flap a little when it moves
      const wob = Math.sin(A.t * 1.7) * 0.05, flap = Math.sin(ph * 2) * 0.18 * r;
      shL.rotation.set(0.12, 0, -1.22 - wob - flap); elL.rotation.set(0.3, 0, 0);
      shR.rotation.set(0.12, 0, 1.22 + wob + flap); elR.rotation.set(0.3, 0, 0);
    } else {
      // knife: big pumping arms; the right arm swings through on an attack
      const sw = Math.sin(ph) * 1.25 * r;
      shL.rotation.set(-sw + 0.25 + air * 2.4, 0, -0.18 - air * 0.9);
      elL.rotation.set(0.6 + 0.6 * r, 0, 0);
      let rx = sw + 0.45 + air * 1.8, ry = 0, rz = 0.18 + air * 0.6, ex = 1.0 + 0.5 * r;
      if (st.swing >= 0) {
        const k = st.swing;
        if (st.heavy) { rx = 0.9 + Math.sin(Math.min(1, k * 2) * Math.PI * 0.5) * 0.9; ex = 1.8 - Math.min(1, k * 2.4) * 1.6; ry = 0.1; rz = 0.1; }
        else { const side = st.swingSide || 1; rx = 1.45; ry = side * (0.9 - k * 1.8); ex = 0.5; rz = 0.5; }
      }
      shR.rotation.set(rx, ry, rz); elR.rotation.set(ex, 0, 0);
      grip.rotation.set(-0.9, 0, 0);
    }
    // head: wobbles on a lag spring, looks along the aim pitch
    A.headLagX = damp(A.headLagX, -spine.rotation.x * 0.6 + Math.cos(ph * 2) * 0.12 * r, 9, dt);
    A.headLagZ = damp(A.headLagZ, Math.sin(ph) * 0.2 * r + Math.sin(A.t * 1.3) * 0.04, 7, dt);
    neck.rotation.set(A.headLagX + aim * 0.55 + crouch * 0.25 + (st.ads || 0) * 0.15, -spine.rotation.y * 0.5, A.headLagZ);
  }

  const _v = new THREE.Vector3();
  return {
    root, body, segs, joints, palette: pal, palIndex, anim: A, setWeapon,
    animate,
    jointWorld(n, out = _v) { return joints[n].getWorldPosition(out); },
    weaponMeshes: { sniper: wSniper, knife: wKnife },
    /** re-attach every segment to its pivot (after a ragdoll) */
    reassemble() {
      for (const s of Object.values(segs)) { s.pivot.add(s.mesh); s.mesh.position.set(0, 0, 0); s.mesh.quaternion.identity(); s.mesh.scale.set(1, 1, 1); s.mesh.visible = true; }
      gunPivot.add(wSniper); grip.add(wKnife); wSniper.position.set(0, 0, -0.08); wKnife.position.set(0, 0, -0.02); wSniper.quaternion.identity(); wKnife.quaternion.identity();
      setWeapon(A.weapon);
      root.visible = true;
    },
  };
}
