// 狙击对局 Sniper Duel — three knives (original low-poly models of real-world knife types), their animation tracks
// and the knife state machine.
//
//   0  M9 型刺刀 "Bayonet"  : clip-point blade with a saw back, cross guard, ribbed grip. Inspect: show both faces,
//                              flip into a reverse grip, hold, flip back.
//   1  蝴蝶刀 "Butterfly"   : spear blade, two channel handles on pins at the tang. Draw flips it open; inspect is a
//                              string of handle rotations and aerial spins that ends open.
//   2  爪刀 "Karambit"      : claw blade, short grip with a finger ring. Draw spins it in; inspect twirls it around
//                              the index finger (on the ring), pauses, reverses, catches.
// Every knife has draw, inspect, light (two alternating slashes) and heavy (stab) tracks. The tracks are spline
// keyframes sampled by time (anim.js), so they are frame-rate independent; the state machine cross-fades from the
// current pose into a new track (0.07 s), which is what lets a draw cancel cleanly into an attack.
import * as THREE from 'three';

export const KNIFE = {
  light: { dmg: 38, back: 90, range: 1.95, cone: Math.cos(0.7), hitAt: 0.1, dur: 0.42, next: 0.36 },
  heavy: { dmg: 65, back: 180, range: 1.65, cone: Math.cos(0.5), hitAt: 0.34, dur: 0.95, next: 0.9 },
  blend: 0.07,
};
export const KNIFE_NAMES = ['M9 刺刀 Bayonet', '蝴蝶刀 Butterfly', '爪刀 Karambit'];

const R = Math.PI;
function blade2geo(pts, thick, bevel = 0.0015) {
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.9, bevelSegments: 1, curveSegments: 3 });
  g.rotateY(Math.PI / 2); // shape x -> -z (forward), extrude z -> x (thickness)
  g.translate(-thick / 2, 0, 0);
  return g;
}

const mats = (M) => ({
  steel: M('#e6edf3', { metal: 0.7, rough: 0.25 }), steelDark: M('#9aa5b1', { metal: 0.6, rough: 0.35 }),
  black: M('#1d1f24', { rough: 0.6 }), olive: M('#4f6b3a', { rough: 0.7 }), red: M('#e8413c', { rough: 0.5 }),
  gold: M('#e0b44a', { metal: 0.7, rough: 0.3 }), teal: M('#17b3c4', { rough: 0.45, metal: 0.3 }), purple: M('#8b5cf6', { rough: 0.45, metal: 0.25 }),
});

/** builds the 3 knife models. Each: { group (attach to the hand), parts {...}, name } */
export function buildKnifeModels(M) {
  const m = mats(M);
  const add = (parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); parent.add(o); return o; };
  const out = [];
  // ---- 0: M9-type bayonet ----
  {
    const g = new THREE.Group(); g.name = 'vm-knife-m9';
    const flip = new THREE.Group(); g.add(flip);           // reverse-grip flip about the grip
    const roll = new THREE.Group(); flip.add(roll);        // roll about the blade axis (show faces)
    const saw = [];
    for (let i = 0; i < 6; i++) { const x = 0.105 - i * 0.013; saw.push([x, 0.0165], [x - 0.0065, 0.021]); }
    const pts = [[0, -0.014], [0.115, -0.0165], [0.158, -0.006], [0.182, 0.006], [0.14, 0.0165], ...saw, [0.025, 0.0165], [0, 0.015]];
    add(roll, blade2geo(pts, 0.005), m.steel, 0, 0.004, -0.058);
    add(roll, new THREE.BoxGeometry(0.012, 0.006, 0.14), m.steelDark, 0, -0.004, -0.13); // fuller line
    add(roll, new THREE.BoxGeometry(0.02, 0.07, 0.014), m.black, 0, 0.004, -0.052);       // cross guard
    add(roll, new THREE.CylinderGeometry(0.0075, 0.0075, 0.022, 6), m.black, 0, 0.045, -0.052, 0, 0, R / 2); // guard ring
    const grip = add(roll, new THREE.CylinderGeometry(0.0155, 0.0145, 0.11, 6), m.olive, 0, 0, 0.0, R / 2, 0, 0);
    for (let i = 0; i < 5; i++) add(roll, new THREE.CylinderGeometry(0.0165, 0.0165, 0.006, 6), m.black, 0, 0, -0.035 + i * 0.018, R / 2);
    add(roll, new THREE.BoxGeometry(0.028, 0.034, 0.02), m.steelDark, 0, 0.002, 0.064);    // pommel
    out.push({ group: g, parts: { flip, roll, grip }, name: KNIFE_NAMES[0] });
  }
  // ---- 1: butterfly (balisong) ----
  {
    const g = new THREE.Group(); g.name = 'vm-knife-butterfly';
    const spin = new THREE.Group(); g.add(spin);           // whole-knife aerial spins (about the pivot pins)
    const body = new THREE.Group(); body.position.z = -0.05; spin.add(body); // pins sit 5 cm ahead of the fist centre
    add(body, blade2geo([[0, -0.0105], [0.075, -0.0105], [0.108, -0.001], [0.088, 0.0105], [0.012, 0.0105], [0, 0.008]], 0.004), m.steel, 0, 0, -0.004);
    add(body, new THREE.BoxGeometry(0.006, 0.024, 0.014), m.steelDark, 0, 0, 0.002);         // tang
    const mkHandle = (yPin, mat) => {
      const piv = new THREE.Group(); piv.position.set(0, yPin, 0); body.add(piv);
      // skeletonised channel handle: two rails + end caps (open: extends toward +z)
      add(piv, new THREE.BoxGeometry(0.012, 0.004, 0.13), mat, 0, yPin > 0 ? 0.006 : -0.006, 0.066);
      add(piv, new THREE.BoxGeometry(0.012, 0.012, 0.012), mat, 0, 0, 0.128);
      add(piv, new THREE.BoxGeometry(0.004, 0.012, 0.12), mat, 0.005, 0, 0.068);
      add(piv, new THREE.BoxGeometry(0.004, 0.012, 0.12), mat, -0.005, 0, 0.068);
      add(piv, new THREE.CylinderGeometry(0.004, 0.004, 0.016, 6), m.gold, 0, 0, 0, 0, 0, R / 2); // pin
      return piv;
    };
    const ha = mkHandle(-0.0075, m.teal), hb = mkHandle(0.0075, m.purple);
    const latch = add(hb, new THREE.BoxGeometry(0.008, 0.006, 0.03), m.gold, 0, 0.012, 0.125);
    out.push({ group: g, parts: { spin, body, ha, hb, latch }, name: KNIFE_NAMES[1] });
  }
  // ---- 2: karambit ----
  {
    const g = new THREE.Group(); g.name = 'vm-knife-karambit';
    const ring = new THREE.Group(); ring.position.set(0, 0.06, 0); g.add(ring); // twirl axis = ring centre (x axis)
    const body = new THREE.Group(); body.position.set(0, -0.06, 0); ring.add(body);
    // claw blade (x forward, y up in the shape)
    const pts = [[-0.012, -0.044], [-0.015, -0.072], [-0.006, -0.1], [0.018, -0.124], [0.055, -0.136], [0.094, -0.126], [0.062, -0.114], [0.036, -0.099], [0.02, -0.08], [0.013, -0.06], [0.013, -0.044]];
    add(body, blade2geo(pts, 0.0045), m.steel);
    add(body, new THREE.BoxGeometry(0.016, 0.082, 0.03), m.red, 0, -0.002, 0.0);
    add(body, new THREE.BoxGeometry(0.018, 0.012, 0.034), m.black, 0, -0.042, 0.0);
    add(body, new THREE.TorusGeometry(0.022, 0.0065, 5, 10), m.black, 0, 0.06, 0.0, 0, R / 2, 0);
    for (let i = 0; i < 3; i++) add(body, new THREE.BoxGeometry(0.017, 0.004, 0.031), m.black, 0, -0.025 + i * 0.022, 0);
    out.push({ group: g, parts: { ring, body }, name: KNIFE_NAMES[2] });
  }
  return { knives: out, mats: Object.values(m) };
}

/** apply a sampled pose's knife-specific channels to the knife parts */
export function applyKnifeExtras(i, k, p) {
  if (i === 0) { k.parts.flip.rotation.x = p.flip || 0; k.parts.roll.rotation.z = p.roll || 0; }
  else if (i === 1) {
    k.parts.ha.rotation.x = p.ha || 0; k.parts.hb.rotation.x = p.hb || 0;
    const s = p.spin || [0, 0, 0]; k.parts.spin.rotation.set(s[0], s[1], s[2]);
  } else if (i === 2) { k.parts.ring.rotation.x = p.ring || 0; }
}

// ---- tracks (camera-space hand pose + extras) ----
const IDLE = [
  { pos: [0.17, -0.2, -0.37], rot: [0.35, 0.3, -0.25], flip: 0, roll: 0 },
  { pos: [0.17, -0.19, -0.36], rot: [0.3, 0.25, -0.3], ha: 0, hb: 0, spin: [0, 0, 0] },
  { pos: [0.18, -0.15, -0.38], rot: [0.4, 0.3, 2.2], ring: 0 }, // claw-down so the curved blade reads
];
export const KNIFE_IDLE = IDLE;
const K = (t, o, ease) => ({ t, ...o, ...(ease ? { ease } : {}) });
const L = (i, a) => ({ ...IDLE[i], ...a }); // idle with overrides

function attackTracks(i) {
  const I = IDLE[i];
  return {
    light1: { dur: KNIFE.light.dur, ev: KNIFE.light.hitAt, keys: [
      K(0, L(i, {})),
      K(0.06, { pos: [0.28, -0.12, -0.34], rot: [0.2, 0.9, -1.2] }, 'out'),
      K(0.16, { pos: [-0.12, -0.2, -0.46], rot: [0.0, -0.9, 0.9] }, 'out'),
      K(0.42, L(i, {}), 'inout'),
    ] },
    light2: { dur: KNIFE.light.dur, ev: KNIFE.light.hitAt, keys: [
      K(0, L(i, {})),
      K(0.06, { pos: [-0.04, -0.1, -0.36], rot: [0.5, -0.7, 1.4] }, 'out'),
      K(0.16, { pos: [0.3, -0.24, -0.44], rot: [0.1, 0.8, -1.0] }, 'out'),
      K(0.42, L(i, {}), 'inout'),
    ] },
    heavy: { dur: KNIFE.heavy.dur, ev: KNIFE.heavy.hitAt, keys: [
      K(0, L(i, {})),
      K(0.22, { pos: [0.2, -0.1, -0.2], rot: [0.9, 0.1, -0.5] }, 'out'),
      K(0.34, { pos: [0.04, -0.12, -0.62], rot: [-0.1, -0.05, -0.2] }, 'in'),
      K(0.5, { pos: [0.06, -0.13, -0.58], rot: [-0.05, 0.0, -0.25] }),
      K(0.95, L(i, {}), 'inout'),
    ] },
    idle: { dur: 1, keys: [K(0, I), K(1, I)] },
  };
}

export const KNIFE_TRACKS = [
  // ---- M9 ----
  {
    draw: { dur: 0.75, keys: [
      K(0, L(0, { pos: [0.2, -0.55, -0.3], rot: [-1.2, 0.6, 0.6], flip: R * 2 })),
      K(0.32, L(0, { pos: [0.16, -0.17, -0.38], rot: [0.6, 0.2, -0.4], flip: R * 0.4 }), 'out'),
      K(0.55, L(0, { pos: [0.17, -0.21, -0.37], rot: [0.3, 0.3, -0.22], flip: -0.12 }), 'inout'),
      K(0.75, L(0, {}), 'inout'),
    ] },
    inspect: { dur: 2.9, keys: [
      K(0, L(0, {})),
      K(0.4, L(0, { pos: [0.08, -0.13, -0.42], rot: [0.15, 0.9, -0.2], roll: 0 }), 'inout'),
      K(0.95, L(0, { pos: [0.08, -0.13, -0.42], rot: [0.15, 0.95, -0.15], roll: R * 0.85 }), 'inout'),
      K(1.3, L(0, { pos: [0.1, -0.12, -0.42], rot: [0.2, 0.8, -0.2], roll: R }), 'inout'),
      K(1.55, L(0, { pos: [0.12, -0.1, -0.4], rot: [0.35, 0.5, -0.1], roll: R, flip: R * 0.6 }), 'in'),
      K(1.75, L(0, { pos: [0.13, -0.16, -0.4], rot: [0.2, 0.4, -0.25], roll: R, flip: R }), 'out'),   // reverse grip
      K(2.2, L(0, { pos: [0.13, -0.16, -0.41], rot: [0.25, 0.45, -0.3], roll: R, flip: R }), 'inout'),
      K(2.45, L(0, { pos: [0.15, -0.14, -0.38], rot: [0.4, 0.3, -0.2], roll: R * 1.5, flip: R * 1.6 }), 'in'),
      K(2.9, L(0, { roll: R * 2, flip: R * 2 }), 'out'),
    ] },
    ...attackTracks(0),
  },
  // ---- butterfly ----
  {
    draw: { dur: 0.85, keys: [
      K(0, L(1, { pos: [0.18, -0.5, -0.3], rot: [-0.8, 0.3, 0.4], ha: R, hb: -R, spin: [0, 0, 0] })),
      K(0.25, L(1, { pos: [0.17, -0.2, -0.37], rot: [0.4, 0.25, -0.3], ha: R, hb: -R }), 'out'),
      K(0.45, L(1, { ha: R * 0.1, hb: -R, spin: [-R * 0.6, 0, 0] }), 'inout'),
      K(0.62, L(1, { ha: 0, hb: -R * 0.2, spin: [-R * 1.6, 0, 0] }), 'inout'),
      K(0.85, L(1, { ha: 0, hb: 0, spin: [-R * 2, 0, 0] }), 'out'),
    ] },
    inspect: { dur: 3.2, keys: [
      K(0, L(1, { spin: [0, 0, 0] })),
      K(0.3, L(1, { pos: [0.1, -0.15, -0.4], rot: [0.5, 0.6, -0.1], ha: 0, hb: -R * 0.9 }), 'inout'),      // safe handle swings shut
      K(0.6, L(1, { pos: [0.1, -0.14, -0.4], rot: [0.5, 0.6, -0.1], ha: R * 0.95, hb: -R * 0.9, spin: [R * 0.5, 0, 0] }), 'inout'), // closed
      K(0.95, L(1, { pos: [0.08, -0.12, -0.42], rot: [0.6, 0.4, 0.1], ha: R * 0.2, hb: -R, spin: [R * 1.5, 0, 0] }), 'inout'),   // aerial flip
      K(1.3, L(1, { pos: [0.08, -0.12, -0.42], rot: [0.6, 0.4, 0.1], ha: R, hb: -R * 0.1, spin: [R * 2.5, 0, 0] }), 'inout'),
      K(1.6, L(1, { pos: [0.1, -0.14, -0.4], rot: [0.4, 0.8, -0.2], ha: R * 0.1, hb: -R * 0.1, spin: [R * 3, 0, R * 0.5] }), 'inout'),
      K(2.0, L(1, { pos: [0.11, -0.15, -0.41], rot: [0.3, 0.9, -0.2], ha: 0, hb: 0, spin: [R * 4, 0, R] }), 'inout'),           // spun open
      K(2.6, L(1, { pos: [0.11, -0.15, -0.41], rot: [0.3, 0.95, -0.15], ha: 0, hb: 0, spin: [R * 4, 0, R * 2] }), 'inout'),
      K(3.2, L(1, { spin: [R * 4, 0, R * 2] }), 'inout'),
    ] },
    ...attackTracks(1),
  },
  // ---- karambit ----
  {
    draw: { dur: 0.8, keys: [
      K(0, L(2, { pos: [0.2, -0.5, -0.32], rot: [-0.6, 0.4, 0.5], ring: -R * 2 })),
      K(0.35, L(2, { pos: [0.18, -0.16, -0.38], rot: [0.15, 0.25, -0.25], ring: -R * 0.5 }), 'out'),
      K(0.6, L(2, { ring: 0.15 }), 'inout'),
      K(0.8, L(2, { ring: 0 }), 'inout'),
    ] },
    inspect: { dur: 3.0, keys: [
      K(0, L(2, {})),
      K(0.3, L(2, { pos: [0.12, -0.12, -0.4], rot: [0.1, 0.6, -0.1], ring: 0 }), 'inout'),
      K(1.05, L(2, { pos: [0.12, -0.12, -0.4], rot: [0.1, 0.6, -0.1], ring: -R * 4 }), 'inout'),    // two twirls on the ring
      K(1.45, L(2, { pos: [0.11, -0.1, -0.41], rot: [0.25, 0.7, 0.0], ring: -R * 4 }), 'inout'),
      K(1.9, L(2, { pos: [0.1, -0.11, -0.42], rot: [0.2, 0.8, 0.1], ring: -R * 2 }), 'inout'),      // reverse twirl
      K(2.3, L(2, { pos: [0.13, -0.13, -0.4], rot: [0.1, 0.5, -0.15], ring: -R * 2.08 }), 'out'),   // catch (overshoot)
      K(3.0, L(2, { ring: -R * 2 }), 'inout'),
    ] },
    ...attackTracks(2),
  },
];
// karambit: hand poses above were authored claw-up; roll every non-idle key by the same offset as its idle
for (const tr of Object.values(KNIFE_TRACKS[2])) for (const k of tr.keys) if (k.rot && k.rot !== IDLE[2].rot) k.rot = [k.rot[0], k.rot[1], k.rot[2] + 2.4];


/** knife state machine: draw / idle / inspect / light / heavy, with cross-fade bookkeeping for the viewmodel */
export function createKnifeState() {
  const s = {
    idx: 0, anim: 'draw', t: 0, lightSide: 0, cool: 0, hitPending: null, swings: 0, hits: 0, blendFrom: null, blendT: 1,
    equip(i) { s.idx = i; s.play('draw', true); s.cool = 0; s.hitPending = null; },
    play(a, fresh = false) { s.anim = a; s.t = 0; s.blendT = fresh ? 1 : 0; s.wantBlend = !fresh; },
    attack(heavy) {
      if (s.cool > 0) return false;
      // a draw / inspect / recovering attack is cancelled straight into the new attack (cross-faded)
      const A = heavy ? KNIFE.heavy : KNIFE.light;
      const name = heavy ? 'heavy' : (s.lightSide++ % 2 ? 'light2' : 'light1');
      s.play(name); s.cool = A.next; s.hitPending = { at: A.hitAt, heavy }; s.swings++;
      return true;
    },
    inspect() { if (s.anim === 'idle') { s.play('inspect'); return true; } return false; },
    track() { return KNIFE_TRACKS[s.idx][s.anim] || KNIFE_TRACKS[s.idx].idle; },
    step(h, events) {
      s.t += h; if (s.cool > 0) s.cool = Math.max(0, s.cool - h);
      if (s.blendT < 1) s.blendT = Math.min(1, s.blendT + h / KNIFE.blend);
      if (s.hitPending && s.t >= s.hitPending.at) { events?.push(s.hitPending.heavy ? 'melee-heavy' : 'melee-light'); s.hitPending = null; }
      const tr = s.track();
      if (s.anim !== 'idle' && s.t >= tr.dur) s.play('idle');
    },
  };
  return s;
}
