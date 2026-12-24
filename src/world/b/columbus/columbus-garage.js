// Columbus Parking Garage (Northeastern University, 795 Columbus Ave, next to ISEC). Round-2 1:1 rebuild.
// Spec: research/buildings/columbus-garage/spec.md (+ facades/*.json).
//
// L-shaped open-deck precast garage. Each wing is a split-level structure: the OUTER half (along the SW face on
// Columbus/ISEC side and the NW face on the rail corridor) has decks at 0, 3.1 … 15.5 m (roof), the INNER half (along the
// NE face and the SquashBusters party wall) is offset half a level: 1.55 … 17.05 m. Crossover ramps connect the halves
// at the SE end of the Columbus wing and the NE end of the rail wing; vehicles enter at grade on the inner corner
// (service drive from Burke St) and ramp up onto the 1.55 m inner ground deck.
// Facades: buff precast spandrels (groove + chamfered cap) between projecting piers on ~7.1 m bays; red-painted steel
// grilles in the ground-floor openings; dark picket fence on the roof parapet; glass stair tower with red mullions
// and a gabled glass roof at the Columbus Ave / NE corner; precast stair/elevator tower on the rail side (22.4 m).
// BPDA BOS-V1V6W-B4ZCE-O387S: outer roof 16–17 m, inner 18–19.5 m, NW tower 22.5 m, SE tower ~20.5 m.
// Walk route (owner, 2026-12): door at 795 Columbus Ave (SE face of the glass tower) -> lobby -> ramp up into the 1.55 inner
// deck along the blue walkway -> rail wing -> crossover ramp B up to the 3.1 outer deck -> vestibule ramp -> rail tower
// passage at 3.6 -> footbridge (columbus-garage-bridge.js). The vehicle entrance is sealed (gate + collider).
import { makeKit, signs, label, nightGlow, THREE } from './_kit/index.js';
import { pointInPoly } from '../../../core/util.js';
import { makeAcc, precastTexture, deckTexture, ceilingTextures, grilleTexture, towerGlassTextures } from './_columbus-garage/geom.js';
import { C as WALK, helpers as walkHelpers, yawAlong } from './_columbus-garage/walk.js';
import { addGLB } from '../../lib/glb.js';
// Walk-route dressing (Blender: assets/blender/columbus/columbus-garage-walk.blend, generated from _columbus-garage/walk.json):
// 795 door facade + lobby + red stairs, blue paw-print walkway, signs, double-tee stems, LED pendants, parked cars,
// rail-tower glazing / vestibule, and the gate that seals the vehicle entrance. Loaded here (not auto-swapped), so the
// accepted JS deck structure stays and only these parts come from Blender.
import WALK_GLB from '../../../../assets/glb/columbus/columbus-garage-walk.glb';

/** Teleport pose in front of the pedestrian door at 795 Columbus Ave (looking in, NW). */
export const DOOR_795 = (() => { const [x, z] = [183.3 + 0.73837 * 91.5 + 0.67442 * 28.05, 184.5 + 0.67442 * 91.5 - 0.73837 * 28.05]; return { x: +x.toFixed(2), y: 0, z: +z.toFixed(2), yaw: +yawAlong(-1, 0).toFixed(3) }; })();

export const meta = {
  name: 'Columbus Parking Garage',
  zh: '哥伦布停车楼',
  region: 'columbus',
  sources: [
    'mapillary:1850508149316314', 'mapillary:3252032634990382', 'mapillary:1156050336997028', 'mapillary:885571637978452',
    'mapillary:1023802734085525', 'mapillary:1979507825547703', 'mapillary:346264650169573', 'mapillary:1679517630452245',
    'mapillary:2287988748432528', 'mapillary:265176005293670',
    'bpda:BOS-V1V6W-B4ZCE-O387S', 'bpda:ortho-2023', 'esri:world-imagery (roof reference only)',
  ],
};
export const replaces = ['w29554852'];
const KEEP = 'b/columbus-garage:keep';   // scene objects that survive the GLB swap (see build())
export const hidesAreas = ['Columbus Parking Garage'];

// ------------------------------------------------------------------ measured data
const POLY = [[246.8, 242.5], [183.3, 184.5], [218.9, 145.2], [216.0, 142.7], [221.4, 136.7], [225.4, 132.4], [227.7, 134.7], [242.2, 118.7], [263.9, 138.5], [260.4, 142.5], [265.3, 147.3], [263.3, 149.4], [237.4, 176.4], [234.7, 179.2], [230.8, 183.3], [268.9, 218.1], [271.6, 220.6], [268.9, 223.6], [267.4, 225.2], [264.7, 222.8]];
const SQUASH = [[263.3, 149.4], [275.6, 150.5], [274.9, 158.3], [275.1, 166.9], [275.8, 176.8], [277.1, 184.1], [279.3, 195.3], [281.5, 202.8], [268.0, 207.8], [259.3, 199.8], [261.5, 197.3], [237.4, 176.4]];
// local frame: origin = west corner, s along the SW face (towards Columbus Ave), d inward (towards NE)
const O = [183.3, 184.5], U = [0.73837, 0.67442], N = [0.67442, -0.73837];
const W = (s, d) => [O[0] + U[0] * s + N[0] * d, O[1] + U[1] * s + N[1] * d];
const L = (x, z) => { const rx = x - O[0], rz = z - O[1]; return [rx * U[0] + rz * U[1], rx * N[0] + rz * N[1]]; };

const F = 3.1, OFF = 1.55, SLAB = 0.3;
const SPLIT_D = 16.45, SPLIT_S = 17.5;                    // split line between outer and inner half-decks
const YO = [0, 1, 2, 3, 4, 5].map((k) => k * F);          // outer decks (5 = roof 15.5)
const YI = YO.map((y) => y + OFF);                        // inner decks (roof 17.05)
const PARA_O = YO[5] + 1.1, PARA_I = YI[5] + 1.1;         // 16.6 / 18.15 (BPDA 16–17 / 18–19.5)
const isInner = (s, d) => s >= SPLIT_S && d >= SPLIT_D;

// deck rectangles [s0, s1, d0, d1, axis] (axis = direction of the drive aisles)
const OUTER = [[0.3, 85.6, 0.3, SPLIT_D, 's'], [0.3, SPLIT_S, SPLIT_D, 88.0, 'd'], [-0.6, 0.3, 66.8, 88.0, 'd']];
const INNER = [[SPLIT_S, 82.6, SPLIT_D, 32.6, 's'], [82.6, 85.6, SPLIT_D, 26.3, 's'], [SPLIT_S, 34.5, 32.6, 82.5, 'd'], [SPLIT_S, 28.2, 82.5, 88.0, 'd']];
const RAMP_A = { s0: 74.4, s1: 81.4, d0: 10.45, d1: 22.45 };   // outer k -> inner k (rises towards +d)
const RAMP_B = { d0: 72.5, d1: 79.5, s0: 11.5, s1: 23.5 };     // inner k -> outer k+1 (rises towards -s)
const RAMP_E = { d0: 34.6, d1: 41.6, s0: 23.5, s1: 34.5 };     // entrance: grade at s1 -> inner ground deck at s0
const HOLE_A = [RAMP_A.s0, RAMP_A.s1, SPLIT_D, RAMP_A.d1];
const HOLE_B = [RAMP_B.s0, SPLIT_S, RAMP_B.d0, RAMP_B.d1];
const HOLE_E = [RAMP_E.s0, 34.6, RAMP_E.d0, RAMP_E.d1];
const HOLE_T2 = [0.3, 2.0, 53.0, 66.8];
const HOLE_P = [WALK.trench.s0, WALK.trench.s1, WALK.trench.d0, WALK.trench.d1];   // pedestrian ramp lobby -> 1.55 deck
const TOWER_E = { s0: 82.6, s1: 89.5, d0: 26.6, d1: 32.9, wall: 18.8, apex: 20.6 };   // glass stair tower, SE/NE corner
const TOWER_N = { s0: -4.1, s1: 2.0, d0: 53.0, d1: 66.8, h: 22.4 };                    // precast stair/elevator tower, rail side
const ENTR = { a: [230.8, 183.3], b: [237.4, 176.4] };        // vehicle entrance run (inner corner, from Burke St drive)

// rectangle minus holes -> list of rectangles
function subtract(rects, hole) {
  const out = [];
  for (const r of rects) {
    const [s0, s1, d0, d1, ax] = r, [h0, h1, k0, k1] = hole;
    if (h1 <= s0 || h0 >= s1 || k1 <= d0 || k0 >= d1) { out.push(r); continue; }
    if (h0 > s0) out.push([s0, h0, d0, d1, ax]);
    if (h1 < s1) out.push([h1, s1, d0, d1, ax]);
    const a = Math.max(s0, h0), b = Math.min(s1, h1);
    if (k0 > d0) out.push([a, b, d0, k0, ax]);
    if (k1 < d1) out.push([a, b, k1, d1, ax]);
  }
  return out;
}
const ring = (s0, s1, d0, d1) => [W(s0, d0), W(s1, d0), W(s1, d1), W(s0, d1)];

// ------------------------------------------------------------------ build
export async function build(ctx) {
  const K = makeKit(ctx, 'columbus-garage');
  const A = makeAcc(K);
  const S = signs(ctx);

  // ---- materials (8 keys + 1 sign page = 9 draw calls)
  K.defMat('cgPrecast', new THREE.MeshStandardMaterial({ map: precastTexture(), roughness: 0.92, metalness: 0 }));
  const deckMap = deckTexture();
  K.defMat('cgDeck', new THREE.MeshStandardMaterial({ map: deckMap, roughness: 0.95, metalness: 0 }));
  // covered deck tops: lower albedo + little sky reflection (garage-10: dim grey interior lit by the fixtures)
  // + a dim emissive from the same map standing in for the fixtures' light (the slabs above now shadow the sun)
  const deckIn = new THREE.MeshStandardMaterial({ map: deckMap, color: 0xb4afa6, emissiveMap: deckMap, emissive: new THREE.Color(1, 0.97, 0.9), emissiveIntensity: 0.3, roughness: 0.97, metalness: 0, envMapIntensity: 0.6 });
  ctx.time.onChange((t) => { deckIn.emissiveIntensity = 0.3 - 0.18 * t.night; });
  K.defMat('cgDeckIn', deckIn);
  const ct = ceilingTextures();
  const ceil = new THREE.MeshStandardMaterial({ map: ct.map, emissiveMap: ct.emissiveMap, emissive: new THREE.Color(1, 0.95, 0.85), emissiveIntensity: 0.25, roughness: 0.95, envMapIntensity: 0.4 });
  ctx.time.onChange((t) => { ceil.emissiveIntensity = 0.25 + t.night * 1.15; });
  // the slab undersides must cast: the deck tops face the sun and are back-face culled in the shadow pass
  K.defMat('cgCeil', ceil);
  K.defMat('cgRed', new THREE.MeshStandardMaterial({ map: grilleTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.3 }), { cast: false });
  const gt = towerGlassTextures();
  const glass = new THREE.MeshStandardMaterial({ map: gt.map, emissiveMap: gt.emissiveMap, emissive: new THREE.Color(1, 0.92, 0.78), emissiveIntensity: 0, roughness: 0.06, metalness: 0.3, envMapIntensity: 1.4, transparent: true, opacity: 0.4, depthWrite: false });
  nightGlow(ctx, glass, 0.35);
  K.defMat('cgGlass', glass, { cast: false });
  // shared: metalDark (fence, poles, frames), emissiveWarm (pole heads), finWhite (tower graphic panel)

  const P3 = (p, y) => [p[0], y, p[1]];
  const TILE = 4;                                                          // precast texture tile width (m)
  const vBand = (y, y0, y1) => 0.5 + 0.5 * (y - y0) / (y1 - y0);           // spandrel region
  const vPlain = (y, y0, y1) => 0.01 + 0.23 * (y - y0) / (y1 - y0);
  const vBase = (y, y0, y1) => 0.26 + 0.23 * (y - y0) / (y1 - y0);
  // box along an edge segment: from t0..t1 along e, offsets o0 (inside, negative) .. o1 (outside), y0..y1
  const edgeBox = (e, t0, t1, o0, o1, y0, y1, key, vf = vPlain, uOff = 0) => {
    const p = (t, o) => [e.a[0] + e.tx * t + e.nx * o, e.a[1] + e.tz * t + e.nz * o];
    const r = [p(t0, o1), p(t1, o1), p(t1, o0), p(t0, o0)];               // ring: outer face first
    A.prism(key, r, y0, y1, {
      uvSide: (i, _a, al, y) => [(uOff + (i === 0 ? t0 + al : i === 2 ? t1 - al : al)) / TILE, vf(y, y0, y1)],
      uvCap: (x, z) => [(x + z) / TILE, 0.12],
    });
  };

  // ---------------------------------------------------------------- perimeter facades
  const poly = POLY.filter((p) => !(p[0] === 234.7 && p[1] === 179.2));
  const edges = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 1.5) continue;
    const tx = (b[0] - a[0]) / len, tz = (b[1] - a[1]) / len;
    let nx = -tz, nz = tx;
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (pointInPoly(mx + nx * 0.4, mz + nz * 0.4, POLY)) { nx = -nx; nz = -nz; }
    const [ms, md] = L(mx, mz);
    const e = { a, b, len, tx, tz, nx, nz, ms, md };
    if (ms > TOWER_E.s0 - 0.5 && md > TOWER_E.d0 - 0.2) continue;                    // east tower outline
    if (ms < 0.5 && md > TOWER_N.d0 - 0.5 && md < TOWER_N.d1 + 0.5 && ms < -0.5) continue; // NW tower outline
    if (Math.abs(ms) < 2.5 && Math.abs(md - 53.0) < 0.5 && len < 5) continue;
    if (Math.abs(ms + 2.4) < 2 && Math.abs(md - 66.8) < 0.5 && len < 5) continue;
    e.party = SQUASH.some((q, j) => { const r = SQUASH[(j + 1) % SQUASH.length]; return Math.hypot(q[0] - b[0], q[1] - b[1]) < 0.3 && Math.hypot(r[0] - a[0], r[1] - a[1]) < 0.3 || Math.hypot(q[0] - a[0], q[1] - a[1]) < 0.3 && Math.hypot(r[0] - b[0], r[1] - b[1]) < 0.3; });
    e.entrance = Math.hypot(a[0] - ENTR.a[0], a[1] - ENTR.a[1]) + Math.hypot(b[0] - ENTR.b[0], b[1] - ENTR.b[1]) < 0.5 || Math.hypot(a[0] - ENTR.b[0], a[1] - ENTR.b[1]) + Math.hypot(b[0] - ENTR.a[0], b[1] - ENTR.a[1]) < 0.5;
    edges.push(e);
  }

  const fence = [];   // [p0, p1, yTop]
  for (const e of edges) {
    if (e.party) {
      edgeBox(e, 0, e.len, -0.35, 0, 0, PARA_I, 'cgPrecast');
      ctx.colliders.addPolyline([e.a, e.b], 0, PARA_I);
      fence.push([e.a, e.b, PARA_I]);
      continue;
    }
    // bay edges along the facade (t from a)
    let cuts;
    const isSE = Math.abs(e.ms - 85.95) < 1 && e.len > 20;          // Columbus Ave end: 5.6 + 3 x 7.0 m from the SW corner
    if (isSE) {
      const fromA = Math.hypot(e.a[0] - 246.8, e.a[1] - 242.5) < 1;
      const w = [0, 5.6, 12.6, 19.6, e.len];
      cuts = fromA ? w : w.map((t) => e.len - t).reverse();
    } else {
      const n = Math.max(1, Math.round(e.len / 7.15));
      cuts = Array.from({ length: n + 1 }, (_, k) => (e.len * k) / n);
    }
    const typeAt = (t) => { const p = [e.a[0] + e.tx * t - e.nx * 1.0, e.a[1] + e.tz * t - e.nz * 1.0]; return isInner(...L(...p)) ? 'i' : 'o'; };
    const bays = [];
    for (let k = 0; k < cuts.length - 1; k++) {
      const t0 = cuts[k], t1 = cuts[k + 1];
      const ta = typeAt(t0 + 0.8), tb = typeAt(t1 - 0.8);
      bays.push({ t0, t1, type: ta === tb ? ta : 'm' });
    }
    const top = (type) => (type === 'o' ? PARA_O : PARA_I);
    // piers
    for (let k = 0; k < cuts.length; k++) {
      const end = k === 0 || k === cuts.length - 1;
      const w = end ? 1.0 : 0.6;
      const t = Math.min(e.len - w / 2, Math.max(w / 2, cuts[k]));
      const h = Math.max(...[bays[k - 1], bays[k]].filter(Boolean).map((b) => top(b.type)));
      edgeBox(e, t - w / 2, t + w / 2, -0.4, 0.12, 0, h + 0.05, 'cgPrecast');
    }
    // spandrels, grilles, entrance
    for (const bay of bays) {
      const t0 = bay.t0 + 0.3, t1 = bay.t1 - 0.3;
      const Y = bay.type === 'i' ? YI : YO;
      const sp = (y0, y1, vf = vBand) => edgeBox(e, t0, t1, -0.3, 0, y0, y1, 'cgPrecast', vf);
      const grille = (y0, y1) => {
        const p = (t) => [e.a[0] + e.tx * t - e.nx * 0.12, e.a[1] + e.tz * t - e.nz * 0.12];
        A.quad('cgRed', P3(p(t0), y0), P3(p(t1), y0), P3(p(t1), y1), P3(p(t0), y1), [0, 0], [t1 - t0, 0], [t1 - t0, 1], [0, 1]);
      };
      if (bay.type === 'm') {   // split bay: ramp behind, tall spandrels with a slit at the top of each level
        sp(0, 1.0, vBase); grille(1.0, 2.75);
        for (let k = 1; k <= 4; k++) sp(YO[k] - 0.45, YO[k] + 2.3);
        sp(YO[5] - 0.35, PARA_I);
        continue;
      }
      if (e.entrance) {
        // vehicle entrance: open at grade up to the first inner deck; height bar + signs
        sp(Y[1] - 0.45, Y[1] + 1.45);
        const pm = (t, o = 0) => [e.a[0] + e.tx * t + e.nx * o, e.a[1] + e.tz * t + e.nz * o];
        K.segBox(pm(t0 + 0.2, -0.6), pm(t1 - 0.2, -0.6), 2.55, 2.85, 0.12, 'metalDark');
        for (const t of [t0 + 0.25, t1 - 0.25]) K.segBox(pm(t - 0.05, -0.6), pm(t + 0.05, -0.6), 2.85, Y[1] - 0.35, 0.1, 'metalDark');
        const mid = pm((t0 + t1) / 2, 0.06), rotY = Math.atan2(e.nx, e.nz);
        S.add('COLUMBUS PARKING GARAGE', { x: mid[0], y: Y[1] + 0.5, z: mid[1], rotY, h: 0.55, style: 'red' });
        { const q = pm((t0 + t1) / 2, -0.53); S.add("CLEARANCE 7'-0\"", { x: q[0], y: 2.7, z: q[1], rotY, h: 0.24, style: 'white' }); }
        { const q = pm(t1 + 0.31, 0.25); S.add('P', { x: q[0], y: 4.2, z: q[1], rotY, h: 0.9, style: 'parking' }); }
        { const q = pm(t0 + 1.2, -0.62); S.add('ENTER', { x: q[0], y: 2.15, z: q[1], rotY, h: 0.22, style: 'black' }); }
        for (let k = 2; k <= 4; k++) sp(Y[k] - 0.45, Y[k] + 1.45);
        sp(Y[5] - 0.45, top(bay.type));
        continue;
      }
      sp(0, Y[0] + 1.0, vBase);
      grille(Y[0] + 1.0, Y[1] - 0.45);
      for (let k = 1; k <= 4; k++) sp(Y[k] - 0.45, Y[k] + 1.45);
      sp(Y[5] - 0.45, top(bay.type));
    }
    // colliders: per spandrel band along the whole edge (ground band leaves the vehicle entrance open)
    const Ys = bays.some((b) => b.type !== 'o') ? YI : YO;
    ctx.colliders.addPolyline([e.a, e.b], 0, Ys[1] - 0.45);   // vehicle entrance sealed too (gate in the walk GLB)
    for (let k = 1; k <= 4; k++) {
      ctx.colliders.addPolyline([e.a, e.b], YO[k] - 0.45, YI[k] + 1.45);
    }
    ctx.colliders.addPolyline([e.a, e.b], YO[5] - 0.35, PARA_I);
    // parapet fence runs
    for (const bay of bays) fence.push([[e.a[0] + e.tx * bay.t0, e.a[1] + e.tz * bay.t0], [e.a[0] + e.tx * bay.t1, e.a[1] + e.tz * bay.t1], top(bay.type)]);
  }

  // ---------------------------------------------------------------- decks, ramps, split barriers, columns
  const deckUV = (ax) => (x, z) => { const [s, d] = L(x, z); return ax === 's' ? [s / 2.7, d / 16.45] : [d / 2.7, s / 16.45]; };
  const ceilUV = (ax) => (x, z) => { const [s, d] = L(x, z); return ax === 's' ? [s / 7.15, d / 8] : [d / 7.15, s / 8]; };
  const slab = (r, y, { bottom = true, depth = SLAB } = {}) => {
    const [s0, s1, d0, d1, ax] = r;
    const rg = ring(s0, s1, d0, d1);
    const du = deckUV(ax), cu = ceilUV(ax);
    A.prism('cgDeck', rg, y - depth, y, {
      bottom, keyBottom: 'cgCeil', keyTop: y < YO[5] - 0.01 ? 'cgDeckIn' : 'cgDeck',
      uvSide: () => [0.5, 0.5],
      uvCap: (x, z, isTop) => (isTop ? du(x, z) : cu(x, z)),
    });
    if (bottom || depth > 1) ctx.walkable.addFlat(rg, y);
  };
  // outer ground floor (on grade)
  for (const r of subtract(OUTER, HOLE_T2)) {
    const [s0, s1, d0, d1, ax] = r;
    const rg = ring(s0, s1, d0, d1), du = deckUV(ax);
    A.quadN('cgDeckIn', [0, 1, 0], P3(rg[0], 0.04), P3(rg[1], 0.04), P3(rg[2], 0.04), P3(rg[3], 0.04), du(...rg[0]), du(...rg[1]), du(...rg[2]), du(...rg[3]));
  }
  for (let k = 1; k <= 5; k++) for (const r of subtract(subtract(OUTER, HOLE_T2), HOLE_B)) slab(r, YO[k]);
  // inner ground deck = solid plinth at 1.55 (walls to grade), cut by the entrance ramp and the first crossover ramp
  for (const r of subtract(subtract(INNER, HOLE_A), HOLE_P)) slab(r, YI[0], { bottom: false, depth: YI[0] });
  for (let k = 1; k <= 5; k++) for (const r of subtract(INNER, HOLE_A)) slab(r, YI[k]);

  // sloped ramp slab between (s,d) rectangle corners; h(s,d) -> y
  const ramp = (s0, s1, d0, d1, hfn, { thick = SLAB, solid = false } = {}) => {
    const c = [[s0, d0], [s1, d0], [s1, d1], [s0, d1]];
    const top = c.map(([s, d]) => { const p = W(s, d); return [p[0], hfn(s, d), p[1]]; });
    const bot = top.map((p) => [p[0], solid ? 0.02 : p[1] - thick, p[2]]);
    const uvT = c.map(([s, d]) => [0.35 + (s - s0) / 40, d / 16.45]);
    A.quadN('cgDeck', [0, 1, 0], ...top, ...uvT);
    A.quadN(solid ? 'cgDeck' : 'cgCeil', [0, -1, 0], ...bot, ...uvT);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, mid = [(top[i][0] + top[j][0]) / 2 - (top[0][0] + top[2][0]) / 2, 0, (top[i][2] + top[j][2]) / 2 - (top[0][2] + top[2][2]) / 2];
      A.quadN('cgDeck', mid, bot[i], bot[j], top[j], top[i], [0.5, 0.5], [0.5, 0.5], [0.5, 0.5], [0.5, 0.5]);
    }
    ctx.walkable.addFn(ring(s0, s1, d0, d1), (x, z) => { const [s, d] = L(x, z); return hfn(s, d); });
  };
  for (let k = 0; k <= 5; k++) {
    const y0 = YO[k];
    ramp(RAMP_A.s0, RAMP_A.s1, RAMP_A.d0, RAMP_A.d1, (s, d) => y0 + OFF * Math.min(1, Math.max(0, (d - RAMP_A.d0) / (RAMP_A.d1 - RAMP_A.d0))));
  }
  for (let k = 0; k <= 4; k++) {
    const y0 = YI[k];
    ramp(RAMP_B.s0, RAMP_B.s1, RAMP_B.d0, RAMP_B.d1, (s) => y0 + OFF * Math.min(1, Math.max(0, (RAMP_B.s1 - s) / (RAMP_B.s1 - RAMP_B.s0))));
  }
  // vehicle entrance ramp RAMP_E removed (owner 2026-12: the vehicle entrance is sealed; the inner ground deck is continuous
  // so the pedestrian walkway crosses where the ramp was). HOLE_E kept for reference.
  void HOLE_E;
  // pedestrian ramp from the 795 lobby (grade) up to the 1.55 inner deck, in a trench along the blue walkway
  {
    const t = WALK.trench;
    ramp(t.s0, t.s1, t.d0, t.d1, (s) => OFF * Math.min(1, Math.max(0, (t.s1 - s) / (t.s1 - t.s0))), { solid: true });
    for (const d of [t.d0, t.d1]) {
      ctx.colliders.addPolyline([W(t.s0, d), W(t.s1, d)], 0, OFF);
      ctx.colliders.addPolyline([W(t.s0 + 0.6, d), W(t.s1, d)], OFF, OFF + 1.05);   // pipe railings on the deck edge
    }
  }

  // split line: barrier walls on both half-decks (gaps at the crossover ramps) + columns
  const splitRuns = [
    { a: [85.6, SPLIT_D], b: [RAMP_A.s1, SPLIT_D] }, { a: [RAMP_A.s0, SPLIT_D], b: [SPLIT_S, SPLIT_D] },
    { a: [SPLIT_S, SPLIT_D], b: [SPLIT_S, RAMP_B.d0] }, { a: [SPLIT_S, RAMP_B.d1], b: [SPLIT_S, 88.0] },
  ];
  for (const run of splitRuns) {
    const alongS = run.a[1] === run.b[1];
    for (const [side, Y, ks] of [[-1, YO, [1, 2, 3, 4, 5]], [1, YI, [0, 1, 2, 3, 4, 5]]]) {
      // offset into the half: outer = -d / -s side, inner = +d / +s side
      const o0 = side * 0.02, o1 = side * 0.22;
      const rr = alongS
        ? ring(Math.min(run.a[0], run.b[0]), Math.max(run.a[0], run.b[0]), SPLIT_D + Math.min(o0, o1), SPLIT_D + Math.max(o0, o1))
        : ring(SPLIT_S + Math.min(o0, o1), SPLIT_S + Math.max(o0, o1), Math.min(run.a[1], run.b[1]), Math.max(run.a[1], run.b[1]));
      for (const k of ks) {
        const y = Y[k];
        A.prism('cgDeck', rr, y, y + 1.0, { bottom: false, uvSide: () => [0.5, 0.5], uvCap: () => [0.5, 0.5] });
        ctx.colliders.addPolyline([W(...run.a), W(...run.b)], y - 0.3, y + 1.0);
      }
    }
  }
  // plinth wall collider (outer ground floor vs. inner 1.55 deck)
  ctx.colliders.addPolyline([W(85.6, SPLIT_D), W(RAMP_A.s1, SPLIT_D)], 0, OFF);
  ctx.colliders.addPolyline([W(RAMP_A.s0, SPLIT_D), W(SPLIT_S, SPLIT_D), W(SPLIT_S, 88)], 0, OFF);
  const cols = [];
  for (let s = SPLIT_S; s <= 85; s += 7.15) cols.push([s, SPLIT_D]);
  for (let d = SPLIT_D + 7.15; d <= 87; d += 7.15) cols.push([SPLIT_S, d]);
  for (const [s, d] of cols) {
    if (d > RAMP_B.d0 - 0.4 && d < RAMP_B.d1 + 0.4 && s === SPLIT_S) continue;
    A.prism('cgPrecast', ring(s - 0.3, s + 0.3, d - 0.3, d + 0.3), 0, YI[5], { top: true, bottom: false, uvSide: (i, _a, al, y) => [al / TILE, vPlain(y, 0, YI[5])], uvCap: () => [0.1, 0.1] });
    const p = W(s, d); ctx.colliders.addCircle(p[0], p[1], 0.42, 0, YI[5]);
  }

  // ---------------------------------------------------------------- roof: picket fence on the parapet, light poles
  for (const [p0, p1, y] of fence) {
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); if (len < 0.5) continue;
    K.segBox(p0, p1, y + 1.05, y + 1.12, 0.06, 'metalDark', -0.1);
    K.segBox(p0, p1, y + 0.55, y + 0.6, 0.04, 'metalDark', -0.1);
    const n = Math.max(1, Math.round(len / 2.4));
    for (let k = 0; k <= n; k++) {
      const t = k / n, x = p0[0] + (p1[0] - p0[0]) * t, z = p0[1] + (p1[1] - p0[1]) * t;
      const ang = Math.atan2(-(p1[1] - p0[1]), p1[0] - p0[0]);
      const nx = -(p1[1] - p0[1]) / len, nz = (p1[0] - p0[0]) / len;
      K.box(0.06, 1.15, 0.06, x - nx * 0.1, y, z - nz * 0.1, ang, 'metalDark');
    }
  }
  const poles = [[12, 8, YO[5]], [37, 8, YO[5]], [62, 8, YO[5]], [30, 24.5, YI[5]], [55, 24.5, YI[5]], [8, 35, YO[5]], [8, 60, YO[5]], [8, 82, YO[5]], [26, 50, YI[5]], [26, 74, YI[5]]];
  for (const [s, d, y] of poles) {
    const p = W(s, d);
    K.box(0.6, 0.5, 0.6, p[0], y, p[1], 0, 'cgPrecast');
    K.box(0.16, 7.0, 0.16, p[0], y + 0.5, p[1], 0, 'metalDark');
    for (const sg of [-1, 1]) {
      const q = [p[0] + U[0] * sg * 0.5, p[1] + U[1] * sg * 0.5];
      K.box(0.7, 0.16, 0.36, q[0], y + 7.3, q[1], Math.atan2(-U[1], U[0]), 'metalDark');
      K.box(0.6, 0.04, 0.3, q[0], y + 7.26, q[1], Math.atan2(-U[1], U[0]), 'emissiveWarm');
    }
  }

  // ---------------------------------------------------------------- east stair tower (glass, red mullions, gabled glass roof)
  {
    const T = TOWER_E, H = T.wall;
    const red = [0.5, 0.03];
    const face = (sa, da, sb, db, nrm, { panel = null, door = null } = {}) => {
      // glazing between corner piers, mullion grid, optional white graphic panel / door
      const pa = W(sa, da), pb = W(sb, db), Lf = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
      const tx = (pb[0] - pa[0]) / Lf, tz = (pb[1] - pa[1]) / Lf;
      const at = (t, o = 0) => [pa[0] + tx * t + nrm[0] * o, pa[1] + tz * t + nrm[1] * o];
      const g0 = 0.55, g1 = Lf - 0.55;
      A.quadN('cgGlass', [nrm[0], 0, nrm[1]], P3(at(g0, -0.15), 0.4), P3(at(g1, -0.15), 0.4), P3(at(g1, -0.15), H - 0.5), P3(at(g0, -0.15), H - 0.5),
        [0, 0], [(g1 - g0) / 1.4, 0], [(g1 - g0) / 1.4, (H - 0.9) / 1.55], [0, (H - 0.9) / 1.55]);
      if (panel) A.quadN('finWhite', [nrm[0], 0, nrm[1]], P3(at(panel[0], -0.05), panel[2]), P3(at(panel[1], -0.05), panel[2]), P3(at(panel[1], -0.05), panel[3]), P3(at(panel[0], -0.05), panel[3]));
      const nv = Math.max(2, Math.round((g1 - g0) / 1.4));
      for (let k = 0; k <= nv; k++) {
        const t = g0 + ((g1 - g0) * k) / nv;
        const r = [at(t - 0.04, 0), at(t + 0.04, 0), at(t + 0.04, -0.2), at(t - 0.04, -0.2)];
        A.prism('aluminum', r, 0.4, H - 0.5, { top: false, bottom: false });
      }
      for (let y = 0.4; y <= H - 0.4; y += F / 2) {
        const r = [at(g0, 0), at(g1, 0), at(g1, -0.2), at(g0, -0.2)];
        A.prism('aluminum', r, y - 0.04, y + 0.04);
      }
      // thin red diagonal braces (one per stair run, alternating) + red edge trims
      for (let k = 0, y = 0.4; y + F <= H - 0.4; k++, y += F) {
        const ta = k % 2 ? g1 - 0.1 : g0 + 0.1, tb = k % 2 ? g0 + 0.1 : g1 - 0.1;
        const pa2 = at(ta, -0.08), pb2 = at(tb, -0.08), w2 = 0.05;
        const up3 = (p, yy, sgn) => [p[0] + nrm[0] * 0.03 * sgn, yy, p[1] + nrm[1] * 0.03 * sgn];
        A.quadN('cgRed', [nrm[0], 0, nrm[1]], up3(pa2, y - w2, 1), up3(pb2, y + F - w2, 1), up3(pb2, y + F + w2, 1), up3(pa2, y + w2, 1), red, red, red, red);
      }
      for (const t of [g0, g1]) { const r2 = [at(t - 0.03, 0.02), at(t + 0.03, 0.02), at(t + 0.03, -0.03), at(t - 0.03, -0.03)]; A.prism('cgRed', r2, 0.4, H - 0.5, { top: false, bottom: false, uvSide: () => red }); }
      if (door) {
        const r = [at(door - 0.9, 0.02), at(door + 0.9, 0.02), at(door + 0.9, -0.1), at(door - 0.9, -0.1)];
        A.prism('aluminum', r, 2.3, 2.5);
        for (const t of [door - 0.9, door, door + 0.9]) K.segBox(at(t - 0.04, -0.05), at(t + 0.04, -0.05), 0.4, 2.3, 0.1, 'metalDark');
      }
    };
    // corner piers + base and top bands (precast)
    for (const [s, d] of [[T.s0, T.d0], [T.s1, T.d0], [T.s1, T.d1], [T.s0, T.d1]]) {
      const ss = Math.min(T.s1 - 0.6, Math.max(T.s0, s - 0.3)), dd = Math.min(T.d1 - 0.6, Math.max(T.d0, d - 0.3));
      A.prism('cgPrecast', ring(ss, ss + 0.6, dd, dd + 0.6), 0, H + 0.1, { bottom: false, uvSide: (i, _a, al, y) => [al / TILE, vPlain(y, 0, H)], uvCap: () => [0.1, 0.1] });
    }
    const outerRing = ring(T.s0, T.s1, T.d0, T.d1);
    // base band on the SW / NE faces only (SE = 795 door facade and NW = passage are in the walk GLB)
    A.prism('cgPrecast', outerRing, 0, 0.4, { bottom: false, top: false, sides: [1, 0, 1, 0], uvSide: (i, _a, al, y) => [al / TILE, vBase(y, 0, 0.4)], uvCap: () => [0.1, 0.3] });
    A.prism('cgPrecast', ring(T.s0 - 0.05, T.s1 + 0.05, T.d0 - 0.05, T.d1 + 0.05), H - 0.5, H, { uvSide: (i, _a, al, y) => [al / TILE, 0.6 + (y - H + 0.5)], uvCap: () => [0.1, 0.1] });
    // SE face (Columbus Ave, door of 795): glazing, red band, graphics, door -> walk GLB (owner photo garage-7)
    face(T.s1, T.d1, T.s0, T.d1, N, { panel: [1.6, 5.4, 4.4, 17.6] });                 // NE face: white graphic panel
    face(T.s0, T.d0, T.s1, T.d0, [-N[0], -N[1]]);                                      // SW face (mostly hidden behind deck)
    // gabled glass roof, ridge along s
    {
      const dm = (T.d0 + T.d1) / 2;
      const c = (s, d, y) => { const p = W(s, d); return [p[0], y, p[1]]; };
      const e0 = T.s0 - 0.1, e1 = T.s1 + 0.1;
      for (const [da, sgn] of [[T.d0 - 0.1, -1], [T.d1 + 0.1, 1]]) {
        const nr = [N[0] * sgn, 0.9, N[1] * sgn];
        A.quadN('cgGlass', nr, c(e0, da, H), c(e1, da, H), c(e1, dm, T.apex), c(e0, dm, T.apex), [0, 0], [5, 0], [5, 2.3], [0, 2.3]);
      }
      for (const [s, sgn] of [[T.s1 + 0.05, 1], [T.s0 - 0.05, -1]]) {
        A.tri('cgGlass', c(s, T.d0, H), c(s, T.d1, H), c(s, dm, T.apex), [0, 0], [4.5, 0], [2.25, 1.2]);
        A.tri('cgGlass', c(s, T.d1, H), c(s, T.d0, H), c(s, dm, T.apex), [0, 0], [4.5, 0], [2.25, 1.2]);
        // red rake frames
        
        void sgn;
        for (const [d0, d1] of [[T.d0, dm], [T.d1, dm]]) {
          const p0 = W(s, d0), p1 = W(s, d1), y0 = H, y1 = T.apex;
          const steps = 4;
          for (let k = 0; k < steps; k++) {
            const qa = [p0[0] + (p1[0] - p0[0]) * k / steps, p0[1] + (p1[1] - p0[1]) * k / steps];
            const ya = y0 + (y1 - y0) * k / steps;
            A.prism('aluminum', [[qa[0] - 0.08, qa[1] - 0.08], [qa[0] + 0.08, qa[1] - 0.08], [qa[0] + 0.08, qa[1] + 0.08], [qa[0] - 0.08, qa[1] + 0.08]], ya, ya + (y1 - y0) / steps + 0.05);
          }
        }
      }
      // ridge
      A.prism('cgRed', ring(e0, e1, dm - 0.06, dm + 0.06), T.apex - 0.03, T.apex + 0.08, { uvSide: () => red, uvCap: () => red });
    }
    // red switchback stair, lobby floor and NW board wall -> walk GLB (owner photo garage-8)
    // colliders: walls with the door gap (SE) and the passage gap (NW), stairwell box
    {
      const dE = WALK.doorE, pE = WALK.passE, sE = WALK.stairE, top = T.apex;
      const wl = (a2, b2, y0, y1) => ctx.colliders.addPolyline([W(...a2), W(...b2)], y0, y1);
      wl([T.s1, T.d0], [T.s1, dE.d0], 0, top); wl([T.s1, dE.d1], [T.s1, T.d1], 0, top); wl([T.s1, dE.d0], [T.s1, dE.d1], dE.h, top);
      wl([T.s1, T.d1], [T.s0, T.d1], 0, top); wl([T.s0, T.d0], [T.s1, T.d0], 0, top);
      wl([T.s0, T.d0], [T.s0, pE.d0], 0, top); wl([T.s0, pE.d1], [T.s0, T.d1], 0, top); wl([T.s0, pE.d0], [T.s0, pE.d1], pE.h, top);
      ctx.colliders.addPolygon(ring(sE.s0, sE.s1, sE.d0, sE.d1), 0, top);
      for (const d of WALK.bollardsE) { const p = W(T.s1 + 0.75, d); ctx.colliders.addCircle(p[0], p[1], 0.16, 0, 1.05, 6); }
    }

  }

  // ---------------------------------------------------------------- NW stair/elevator tower (precast, rail side)
  {
    const T = TOWER_N;
    const rg = ring(T.s0, T.s1, T.d0, T.d1);
    // SW + NE precast faces and the roof; the glazed NW face (garage-13) and the SE wall with the vestibule door are in the walk GLB
    A.prism('cgPrecast', rg, 0, T.h, { sides: [1, 0, 1, 0], uvSide: (i, _a, al, y) => [al / TILE, vPlain(y, 0, T.h)], uvCap: () => [0.15, 0.12], bottom: false });
    A.prism('cgPrecast', ring(T.s0 - 0.12, T.s1, T.d0 - 0.12, T.d1 + 0.12), T.h - 0.6, T.h, { bottom: true, top: false, uvSide: (i, _a, al, y) => [al / TILE, 0.55 + (y - T.h + 0.6) * 0.6] });
    // colliders: solid below and above the bridge-level passage; passage (vestibule) through the tower at BY
    {
      const pN = WALK.passN, BY = WALK.BY, y1 = pN.y1;
      ctx.colliders.addPolygon(rg, 0, BY - 0.3);
      ctx.colliders.addPolygon(rg, y1, T.h);
      const wl = (a2, b2) => ctx.colliders.addPolyline([W(...a2), W(...b2)], BY - 0.3, y1);
      wl([T.s0, T.d0], [T.s1, T.d0]); wl([T.s1, T.d1], [T.s0, T.d1]);
      wl([T.s1, T.d0], [T.s1, pN.d0]); wl([T.s1, pN.d1], [T.s1, T.d1]);
      wl([T.s0, T.d0], [T.s0, pN.d0]); wl([T.s0, pN.d1], [T.s0, T.d1]);
      wl([T.s0, pN.d0], [T.s1, pN.d0]); wl([T.s0, pN.d1], [T.s1, pN.d1]);
      ctx.walkable.addFlat(ring(T.s0 - 0.05, T.s1 + 0.05, pN.d0, pN.d1), BY);
    }

  }

  // ---------------------------------------------------------------- walk route: vestibule ramp, office, barrier, cars
  {
    const { slopeS } = walkHelpers(ctx);
    const vr = WALK.vramp, of = WALK.office;
    slopeS(vr.s1, vr.s0, vr.d0, vr.d1, YO[1], WALK.BY);
    ctx.colliders.addPolyline([W(vr.s1 + 0.5, vr.d0 - 0.12), W(vr.s0, vr.d0 - 0.12)], YO[1], WALK.BY + 1.0);   // handrail side
    ctx.colliders.addPolygon(ring(of.s0, of.s1, of.d0, of.d1), YO[1], YO[1] + 2.7);
    ctx.colliders.addPolygon(ring(6.2, 6.8, 66.6, 69.6), YO[1], YO[1] + 0.81);
    for (const [s, d, y, ax] of WALK.cars) {
      const r = ax === 's' ? ring(s - 2.25, s + 2.25, d - 0.9, d + 0.9) : ring(s - 0.9, s + 0.9, d - 2.25, d + 2.25);
      ctx.colliders.addPolygon(r, y, y + 1.45);
    }
  }

  // ---------------------------------------------------------------- flush, label
  A.flush();
  const meshes = K.flush(ctx.scene);
  // signs, night light pools and the walk GLB are tagged KEEP so the Blender swap (assets/glb/columbus/columbus-garage.glb,
  // made by research/buildings/columbus-garage/facades.py) replaces only the structure and facades, not these
  const before = new Set(ctx.scene.children);
  S.build(ctx.scene);
  lightPools(ctx);
  for (const o of ctx.scene.children) if (!before.has(o)) o.userData.module = KEEP;
  try { const root = await addGLB(ctx, WALK_GLB); root.userData.module = KEEP; root.name = 'columbus-garage-walk'; }
  catch (e) { console.error('[columbus-garage walk glb]', e); }
  label(ctx, { name: meta.name, osmName: 'Columbus Parking Garage', zh: meta.zh, poly: POLY, teleport: { x: 268.5, z: 246.5, yaw: (50 * Math.PI) / 180 } });
  return meshes;
}

// Night: fake pools of light on the floor under the LED pendants (no real lights). One additive mesh, one draw call;
// soft radial quads at floor level whose opacity follows t.night. Positions shared with the Blender pendants (walk.json).
function lightPools(ctx) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d'), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,244,225,1)'); grd.addColorStop(0.35, 'rgba(255,240,215,0.55)'); grd.addColorStop(1, 'rgba(255,236,205,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const R = 3.4, pos = [], uv = [], idx = [];
  for (const [s, d, k] of WALK.lights) {
    const y = (k === 1 ? OFF : F) + 0.045, n = pos.length / 3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = W(s + a * R, d + b * R); pos.push(p[0], y, p[1]); uv.push((a + 1) / 2, (b + 1) / 2); }
    idx.push(n, n + 2, n + 1, n, n + 3, n + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  geo.computeBoundingSphere();
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide, toneMapped: false });
  const m = new THREE.Mesh(geo, mat); m.name = 'columbus-garage-lightpools'; m.userData.module = 'b/columbus-garage';
  m.castShadow = false; m.receiveShadow = false; m.renderOrder = 2; m.visible = false;
  m.matrixAutoUpdate = false; m.updateMatrix();
  ctx.scene.add(m);
  ctx.time.onChange((t) => { mat.opacity = 0.42 * t.night; m.visible = t.night > 0.02; });
}
