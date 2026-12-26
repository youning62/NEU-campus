// Hayden Hall (1952), 370 Huntington Ave — E-open C-plan block south of Richards Hall, between the Forsyth/Churchill
// walkway (W), the Centennial round plaza (S) and the Curry service court (E). Round-2 1:1 module (core region).
// Spec & sources: research/buildings/hayden-hall/spec.md. Massing: BPDA BOS-VOSCJ-FPURC-JC4OG (shared with Richards;
// clipped here to OSM w29865738): roof 18.5–19.0 m, long mechanical penthouse 22.5 m over the west wing.
// No street-level photo of Hayden exists on Mapillary/Commons (0 Mapillary images within ~80 m, no Commons file);
// facades follow the OSM footprint + BPDA heights/roof and the sibling Churchill Hall (Commons "Churchill Plaza")
// for the pier/strip system — bay counts are UNVERIFIED, see spec.md.
// The one-storey link to Richards (w694291733) is the richards-hall module's; it covers facade 6 up to 5.1 m.
import * as THREE from 'three';
import { Kit, nightLit, frameBox } from './_kit/index.js';

export const meta = {
  name: 'Hayden Hall', zh: '海登楼', region: 'core',
  sources: [
    'commons:File:Churchill Plaza, Northeastern University.jpg',
    'mapillary:1134099129538228', 'mapillary:2207245476854248',
    'bpda:BOS-VOSCJ-FPURC-JC4OG', 'bpda:ortho-2023', 'osm:w29865738',
  ],
};
export const replaces = ['w29865738'];

const TOP = 19.0;            // parapet coping top (BPDA eaves 18.5–19.0)
const PAR = 0.6;
const PENT_TOP = 22.5;       // BPDA penthouse
const STRIP_Y0 = 2.3, STRIP_Y1 = 17.5;
const FL = [2.3, 6.1, 9.9, 13.7, 17.5];   // floor bands of the strips (4 storeys over a half-sunk basement)
const PITCH = 3.75, SW = 2.15;            // pier-strip rhythm (Churchill/Ell family)

// OSM w29865738 (game coords)
const POLY = [[61.3, 92.1], [91.7, 74.7], [82.0, 57.6], [68.7, 65.1], [59.0, 47.9], [72.3, 40.4], [62.3, 22.7], [32.2, 39.0]];
// BPDA penthouse (22.5 m) and roof unit
const PENT = [[40.9, 46.3], [50.2, 41.3], [67.8, 74.8], [58.6, 79.7]];

// deterministic pseudo-random (louvre rows, lit windows)
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export async function build(ctx) {
  const K = new Kit(ctx, 'hayden-hall');
  const brick = K.brick('#c8c7c2', { mortar: '#d6d5d0', vary: 0.1 });     // same light grey brick as Ell / Richards
  const stone = K.stone('#bdbab2', { bw: 1.2, bh: 0.4 });                    // limestone base course, sills, coping
  const frameM = K.metal('#a3a8ad', { rough: 0.55, metalness: 0.3 });      // light painted steel transoms, roof units
  const dark = K.metal('#3a3d40', { rough: 0.6, metalness: 0.4 });          // door frames, rails, lantern bodies
  const roofM = K.roofMat('#d4d3cf');                                        // white membrane (BPDA / Esri ortho)
  const lampMat = new THREE.MeshStandardMaterial({ name: 'hayden-hall-lantern', color: '#d9cfb4', emissive: '#ffd08a', emissiveIntensity: 0, roughness: 0.3 });
  nightLit(lampMat, 2.2, 0.05);
  const lamp = K.reg(lampMat, { shadow: false });

  const m = K.mass(POLY, { y0: 0, y1: TOP, wall: brick });
  m.zone(0, 0.55, stone);                                   // granite/limestone plinth
  const E = {
    s: m.edgeNear(76.5, 83.4),   // facade 0, SSE — Centennial round plaza
    e1: m.edgeNear(86.8, 66.1),  // facade 1, ENE — south wing end
    c2: m.edgeNear(75.3, 61.3),  // facade 2, court (NNW face of south wing)
    c3: m.edgeNear(63.8, 56.5),  // facade 3, court (ENE face of west wing)
    c4: m.edgeNear(65.6, 44.1),  // facade 4, court (SSE face of north wing)
    e5: m.edgeNear(67.3, 31.5),  // facade 5, ENE — north wing end (toward Krentzman Quad / link canopy)
    n: m.edgeNear(47.2, 30.8),   // facade 6, NNW — over the Richards link
    w: m.edgeNear(46.7, 65.5),   // facade 7, WSW — the walkway front
  };
  // s along edge i of world point (x,z)
  const sAt = (i, x, z) => m.sOf(i, x, z);

  // glass rows of a strip between yA..yB: 5 atlas rows per storey (steelL2x5 ≈ 0.72 m panes), thin metal transom
  // at each floor line; `louv` = storey index whose bottom row is a ventilation louvre (as on Churchill)
  const rowsFor = (yA, louv = -1) => {
    const rows = [];
    for (let f = 0; f < FL.length - 1; f++) {
      const a = Math.max(FL[f], yA) + (f ? 0.07 : 0), b = FL[f + 1] - 0.07;
      if (b - a < 0.5) continue;
      if (f === louv) { rows.push([a, a + 0.72, 'louver'], [a + 0.72, b, 'steelL2x4']); }
      else rows.push([a, b, 'steelL2x5']);
    }
    return rows;
  };
  const stripAt = (i, c, { yA = STRIP_Y0, w = SW, basement = true } = {}) => {
    const louv = rnd() < 0.3 ? Math.floor(rnd() * 4) : -1;
    m.strip(i, c - w / 2, c + w / 2, yA, STRIP_Y1, rowsFor(yA, louv), { spandrel: frameM, depth: 0.28,
      sill: yA < 3 ? { mat: stone, h: 0.12, d: 0.07, ext: 0.05 } : null });
    if (basement) m.opening(i, c - w / 2 + 0.15, c + w / 2 - 0.15, 0.7, 1.65, { type: 'steelL3x2', depth: 0.2, sill: { mat: stone, h: 0.07, d: 0.05, ext: 0.04 } });
  };
  // n strips centred on the edge (or from margin m0), returns centres
  const run = (i, n, { m0 = null, skip = [], ...o } = {}) => {
    const F = m.F[i], first = m0 ?? (F.L - n * PITCH) / 2;
    const cs = [];
    for (let k = 0; k < n; k++) { const c = first + PITCH * (k + 0.5); cs.push(c); if (!skip.includes(k)) stripAt(i, c, o); }
    return cs;
  };

  // continuous limestone water table under the strips (basement / main-floor line)
  // (per-edge boxes; gaps at the two doors are cut below once the door bays are known)
  const water = (i, gaps = []) => {
    const F = m.F[i], cuts = [-0.06, ...gaps.flat(), F.L + 0.06];
    for (let k = 0; k < cuts.length; k += 2) frameBox(K.bk(stone), F, cuts[k], cuts[k + 1], 2.05, 2.25, -0.01, 0.06, { uo: m.uo[i] });
  };
  for (const i of [E.e1, E.c2, E.c3, E.c4, E.e5]) water(i);

  // ---- facade 7 (WSW walkway front, 60.6 m): 15 bays. Owner 360° photo 2026-12 (ref photo7): THREE entrances side by
  // side in bays 6-8 (bronze double doors + transom in tall stone surrounds, strips start right over the cornices),
  // one wide 8-riser stair across all three between stone cheek walls, two handrails, lanterns on the piers between doors.
  const DOORS = [6, 7, 8];
  const cw = run(E.w, 15, { skip: DOORS });
  {
    const F = m.F[E.w], y = 1.2;
    for (const k of DOORS) {
      const c = cw[k];
      stripAt(E.w, c, { yA: 4.75, basement: false });
      m.door(E.w, c, 1.75, 2.65, { y, type: 'doorBronze2', depth: 0.4, transom: [0.65, 'bronze2x1'],
        surround: { mat: stone, w: 0.32, d: 0.12, top: 0.55 },
        sign: k === 7 ? { text: 'HAYDEN HALL', h: 0.16, color: '#3a3a3a', font: 'Georgia, serif', weight: 'normal', spacing: 0.2, y: y + 2.65 + 0.28 } : null });
      frameBox(K.bk(stone), F, c - 1.3, c + 1.3, y + 3.2, y + 3.35, -0.02, 0.24);   // cornice over each surround
    }
    const s0 = cw[6] - 1.45, s1 = cw[8] + 1.45;
    stoop(ctx, K, F, s0, s1, y, stone, dark, [cw[6] + PITCH / 2, cw[7] + PITCH / 2]);
    water(E.w, [[s0 - 0.6, s1 + 0.6]]);
    // no streetscape scatter (bike racks, benches) on the stair or its foot
    const q = (pts) => pts.map(([a, d]) => { const p = F.P(a, 0, d); return [p[0], p[2]]; });
    ctx.siteKeepOut = ctx.siteKeepOut || [];
    ctx.siteKeepOut.push(q([[s0 - 0.8, 0], [s1 + 0.8, 0], [s1 + 0.8, 5.6], [s0 - 0.8, 5.6]]));
    lantern(K, F, cw[6] + PITCH / 2, 4.0, dark, lamp);
    lantern(K, F, cw[7] + PITCH / 2, 4.0, dark, lamp);
  }

  // ---- facade 0 (SSE, round plaza, 35.0 m): 8 bays + service/side door in the centre pier zone
  const cs = run(E.s, 8, { skip: [3] });
  {
    const F = m.F[E.s], c = cs[3];
    stripAt(E.s, c, { yA: 6.1 + 0.07, basement: false });
    m.door(E.s, c, 1.7, 2.4, { y: 0.15, type: 'door2', depth: 0.35, transom: [0.5, 'alu2x1'], surround: { mat: stone, w: 0.25, d: 0.08, top: 0.4 } });
    m.opening(E.s, c - SW / 2, c + SW / 2, 3.6, 6.1 - 0.07, { type: 'steelL2x3', depth: 0.28 });
    frameBox(K.bk(stone), F, c - 1.3, c + 1.3, 3.15, 3.3, -0.02, 0.6);       // slab hood over the door
    lantern(K, F, c - 1.55, 2.9, dark, lamp);
    water(E.s, [[c - 1.15, c + 1.15]]);
  }

  // ---- end and court facades
  run(E.e1, 4);
  run(E.e5, 4);
  run(E.c2, 3);
  run(E.c3, 4);
  run(E.c4, 3);
  // ---- facade 6 (NNW, over the link roof at 5.1 m): strips from the 2nd storey up
  run(E.n, 8, { yA: 6.1 + 0.07, basement: false });

  // ---- parapet, coping
  m.band(STRIP_Y1 + 0.35, STRIP_Y1 + 0.5, 0.04, stone);            // thin stone string course under the parapet
  const yR = m.roof({ parapet: PAR, mat: roofM, coping: { mat: stone, h: 0.12, d: 0.05 } });

  // ------------------------------------------------------------------ rooftop
  // mechanical penthouse over the west wing (BPDA 22.5 m), brick with louvre bands on the long sides
  const pm = K.mass(PENT, { y0: yR - 0.05, y1: PENT_TOP, wall: brick, collide: false });
  for (let i = 0; i < pm.F.length; i++) {
    const F = pm.F[i];
    if (F.L > 20) for (let s = 3; s + 3.2 < F.L - 2; s += 6.5) pm.opening(i, s, s + 3.2, yR + 0.9, PENT_TOP - 0.9, { type: 'louver', depth: 0.1 });
    else pm.opening(i, F.L / 2 - 1.6, F.L / 2 + 1.6, yR + 0.9, PENT_TOP - 0.9, { type: 'louver', depth: 0.1 });
  }
  pm.roof({ parapet: 0.3, mat: roofM, coping: { mat: stone, h: 0.08, d: 0.04 } });
  // roof units on the north wing (BPDA box 22.7 m + two condenser banks seen on the Esri ortho)
  K.prism(frameM, [[62.0, 40.8], [65.0, 39.3], [66.0, 41.3], [63.0, 42.8]], yR, 22.0);
  K.prism(frameM, [[58.6, 33.4], [62.6, 31.2], [64.2, 34.0], [60.2, 36.2]], yR, yR + 1.4);
  K.prism(frameM, [[53.6, 36.2], [57.2, 34.2], [58.6, 36.8], [55.0, 38.8]], yR, yR + 1.4);
  K.prism(frameM, [[75.0, 76.0], [77.6, 74.6], [78.6, 76.4], [76.0, 77.8]], yR, yR + 1.1);   // small unit, south wing

  // ------------------------------------------------------------------ colliders, label, finish
  K.collide();
  // BPDA check 2026-12-21: low block filling the west half of the east court (BPDA roof 6.7-6.8 m over
  // (59.3,47.1)(66.1,43.5)(75.1,60.4)(68.3,64.0); geometry in hayden-hall.blend, faces tagged fix_bpda_infill,
  // .agent/bpda-core/scripts/hayden_infill.py). Floor = the sunken ring floor (-1.44).
  ctx.colliders.addPolygon([[59.0, 47.9], [65.7, 44.1], [75.4, 61.3], [68.7, 65.1]], -1.6, 6.75);
  const Fw = m.F[E.w], tv = Fw.P(Fw.L * 0.55, 0, 26);
  K.label({ name: 'Hayden Hall', zh: '海登楼', teleport: { x: tv[0], z: tv[2], yaw: 299 } });
  K.finish();
}

/** wide entrance stair on facade F between s0..s1: landing at y (depth D), straight flight out from it, stone cheek walls
 *  both sides, black handrails down the flight at s = rails[]; walkable + colliders */
function stoop(ctx, K, F, s0, s1, y, stone, rail, rails = []) {
  const D = 2.0, RISE = 0.15, RUN = 0.33, N = Math.round(y / RISE), CW = 0.5, CH = y + 0.4;
  frameBox(K.bk(stone), F, s0, s1, 0, y, 0, D, { bottom: false });               // landing
  for (let j = 1; j < N; j++) frameBox(K.bk(stone), F, s0, s1, 0, y - j * RISE, D + (j - 1) * RUN, D + j * RUN, { bottom: false });
  const dEnd = D + (N - 1) * RUN;
  const quad = (a, b, d0, d1) => [F.P(a, 0, d0), F.P(b, 0, d0), F.P(b, 0, d1), F.P(a, 0, d1)].map((p) => [p[0], p[2]]);
  for (const [a, b] of [[s0 - CW, s0], [s1, s1 + CW]]) {
    frameBox(K.bk(stone), F, a, b, 0, CH, 0, dEnd + 0.1, { bottom: false });
    frameBox(K.bk(stone), F, a - 0.03, b + 0.03, CH, CH + 0.06, 0, dEnd + 0.13, { bottom: false });
    ctx.colliders.addPolygon(quad(a, b, 0, dEnd + 0.1), 0, CH + 0.06);
  }
  ctx.walkable.addFn(quad(s0, s1, 0, dEnd + 0.05), (x, z) => {
    const d = (x - F.a[0]) * F.n[0] + (z - F.a[1]) * F.n[1];
    if (d <= D) return y;
    return Math.max(0.05, y - Math.ceil((d - D) / RUN) * RISE);
  });
  // handrails down the flight (posts at the landing edge and the bottom)
  const bk = K.bk(rail);
  for (const c of rails) {
    const p0 = F.P(c, y + 0.9, D - 0.2), p1 = F.P(c, 0.05 + 0.9 + RISE, dEnd);
    const dir = new THREE.Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
    const L = dir.length();
    const g = new THREE.CylinderGeometry(0.025, 0.025, L, 6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
    g.translate((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2);
    bk.add(g);
    for (const [d, yb] of [[D - 0.2, y], [dEnd, 0.05 + RISE]]) {
      const p = F.P(c, 0, d), h = 0.9;
      const pg = new THREE.CylinderGeometry(0.025, 0.025, h, 6); pg.translate(p[0], yb + h / 2, p[2]); bk.add(pg);
    }
  }
}

/** black wall lantern on a pier: bracket, frame, lit glass, cap */
function lantern(K, F, s, y, frameMat, glassMat) {
  K.box(frameMat, F, s - 0.04, s + 0.04, y + 0.25, y + 0.31, 0, 0.36);
  K.box(frameMat, F, s - 0.07, s + 0.07, y - 0.05, y + 0.32, 0, 0.04);
  K.box(glassMat, F, s - 0.12, s + 0.12, y - 0.2, y + 0.22, 0.24, 0.48);
  K.box(frameMat, F, s - 0.15, s + 0.15, y + 0.22, y + 0.3, 0.21, 0.51);
  K.box(frameMat, F, s - 0.09, s + 0.09, y + 0.3, y + 0.42, 0.27, 0.45);
  K.box(frameMat, F, s - 0.14, s + 0.14, y - 0.26, y - 0.2, 0.22, 0.5);
}
