// Churchill Hall, 380 Huntington Ave (NEU, 1950s) — round-2 1:1 module (core region).
// Spec & measurements: research/buildings/churchill-hall/spec.md. South facade (Churchill Plaza) measured on Commons
// "Churchill Plaza, Northeastern University.jpg" (pinhole fit: 12 strips at 3.84 m, 4 storeys of ~3.85 m over a
// ground/basement storey); massing from BPDA BOS-3A2TU-EC3NT-401HH (roof 19.4–19.5 m, penthouses 22.2 m).
// Light grey brick slab with full-height 2-column steel-sash strips (thin light metal transoms, louvre rows),
// punched basement windows, light concrete plinth and sill course, plain parapet with metal coping.
// North / end facades and both doors have no references (no Mapillary coverage inside the campus): see spec "Assumed".
import * as THREE from 'three';
import { Kit, nightLit, frameBox, offsetPoly } from './_kit/index.js';

export const meta = {
  name: 'Churchill Hall', zh: '丘吉尔楼', region: 'core',
  sources: [
    'commons:File:Churchill Plaza, Northeastern University.jpg',
    'commons:File:Northwest Corner of Snell Library, Northeastern University August 2025.jpg',
    'bpda:BOS-3A2TU-EC3NT-401HH', 'bpda:ortho-2023 (PDDL)', 'esri:world-imagery (reference only)',
  ],
};
export const replaces = ['w29618540'];

const TOP = 19.45, PAR = 0.55;                    // coping top (BPDA 19.4–19.5) / parapet height
const FL = [3.4, 7.25, 11.1, 14.95, 18.75];       // strip storeys (photo: 4 x ~3.85 m over the ground storey)
const PITCH = 3.84, SW = 2.3;                     // strip pitch / strip opening width (photo fit)
const SILL_Y = 3.25;                              // stone sill course under the strips

// OSM w29618540 (a..b of each edge = left..right seen from outside)
const POLY = [[8.4, 135.0], [50.1, 111.2], [40.5, 94.3], [-1.2, 118.1]];
// BPDA penthouses (22.0–22.2 m)
const PH_A = [[25.29, 106.92], [31.49, 103.81], [33.8, 108.18], [27.65, 111.44]];
const PH_B = [[22.4, 113.94], [25.45, 112.41], [26.6, 114.59], [23.5, 116.14]];

let seed = 380;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export async function build(ctx) {
  const K = new Kit(ctx, 'churchill-hall');
  const brick = K.brick('#d3d0cb', { mortar: '#dcd9d4', vary: 0.08 });       // sunlit median #d8d5d2
  const conc = K.stone('#c9c5bd', { bw: 1.8, bh: 0.6, vary: 0.03 });          // plinth, sill course, door surround
  const frameM = K.metal('#b4b6b5', { rough: 0.5, metalness: 0.35 });        // light steel transoms / spandrels / mullions
  const dark = K.metal('#3a3d40', { rough: 0.6, metalness: 0.4 });            // door frame, rails, lantern bodies
  const roofM = K.roofMat('#66686a');                                          // dark membrane (BPDA ortho / Esri)
  const unitM = K.metal('#c9cbcb', { rough: 0.6, metalness: 0.3 });           // rooftop units (Esri: light grey)
  const lampMat = new THREE.MeshStandardMaterial({ name: 'churchill-hall-lamp', color: '#dcd3bb', emissive: '#ffd08a', emissiveIntensity: 0, roughness: 0.3 });
  nightLit(lampMat, 2.2, 0.05);
  const lamp = K.reg(lampMat, { shadow: false });

  const m = K.mass(POLY, { y0: 0, y1: TOP, wall: brick });
  m.zone(0, 0.6, conc);                                     // light concrete plinth
  const E = {
    s: m.edgeNear(29.25, 123.1),   // facade 0, az 150 — Churchill Plaza (photo)
    e: m.edgeNear(45.3, 102.75),   // facade 1, az 60  — east end, compass-rose plaza / Snell Library
    n: m.edgeNear(19.65, 106.2),   // facade 2, az 330 — walk to Barletta / Hayden
    w: m.edgeNear(3.6, 126.55),    // facade 3, az 240 — service road
  };

  // glass rows of one strip: 5 pane rows per storey; bright sky glass upstairs, neutral lower down (photo);
  // `louv` storeys get a grey louvre in their bottom pane row
  let slats = [];
  const rowsFor = (louv, yA = FL[0]) => {
    const rows = [];
    for (let f = 0; f < FL.length - 1; f++) {
      const a = Math.max(FL[f], yA) + 0.07, b = FL[f + 1] - 0.07;
      if (b - a < 0.5) continue;
      const bright = f >= 2 ? rnd() < 0.8 : rnd() < 0.35;
      if (louv.includes(f)) { rows.push([a + 0.74, b, bright ? 'whiteB2x3' : 'steelL2x4']); slats.push([a, a + 0.74]); }   // gap -> light metal panel
      else rows.push([a, b, bright ? 'steelB2x5' : 'steelL2x5']);
    }
    return rows;
  };
  const stripAt = (i, c, { basement = true, yA = FL[0] } = {}) => {
    const F = m.F[i];
    const louv = [];
    if (rnd() < 0.45) louv.push(Math.floor(rnd() * 4));
    if (rnd() < 0.15) louv.push(Math.floor(rnd() * 4));
    const D = 0.3;
    slats = [];
    m.strip(i, c - SW / 2, c + SW / 2, yA, FL[4], rowsFor(louv, yA), { spandrel: frameM, depth: D });
    // louvre blades (photo: light grey, sunlit) on the light metal panel
    for (const [a, b] of slats) for (let k = 0; k < 4; k++) { const y = a + 0.1 + k * 0.16; frameBox(K.bk(frameM), F, c - SW / 2 + 0.05, c + SW / 2 - 0.05, y, y + 0.05, -D, -D + 0.07, { bottom: true }); }
    // real centre mullion + jamb frames with depth (light steel)
    frameBox(K.bk(frameM), F, c - 0.035, c + 0.035, yA, FL[4], -D, -D + 0.07, { bottom: false, top: false });
    for (const s of [c - SW / 2, c + SW / 2 - 0.06]) frameBox(K.bk(frameM), F, s, s + 0.06, yA, FL[4], -D, -D + 0.05, { bottom: false, top: false });
    if (basement) m.opening(i, c - 1.0, c + 1.0, 0.65, 2.05, { type: 'white2x2', depth: 0.22, sill: { mat: conc, h: 0.08, d: 0.05, ext: 0.04 } });
  };
  const run = (i, n, o = {}) => {
    const F = m.F[i], first = F.L / 2 - (n - 1) * PITCH / 2, cs = [];
    for (let k = 0; k < n; k++) { const c = first + k * PITCH; cs.push(c); if (!(o.skipBase || []).includes(k)) stripAt(i, c); else stripAt(i, c, { basement: false }); }
    return cs;
  };

  // ---- long facades: 12 strips (first centre 2.9 m from each corner)
  run(E.s, 12);
  // ---- north facade (az 330, the Churchill lawn walk): owner 360° photo 2026-12 (ref photo6): MAIN ENTRANCE in the
  // middle — 11 strip slots at 3.84 m, the centre slot is the entrance bay (strip starts over the door surround), no
  // basement windows; wide 6-riser granite stair between two stone cheek walls with black rails, lanterns, plaque.
  {
    const F = m.F[E.n], N = 11, first = F.L / 2 - (N - 1) * PITCH / 2, mid = (N - 1) / 2;
    for (let k = 0; k < N; k++) if (k !== mid) stripAt(E.n, first + k * PITCH, { basement: false });
    const c = first + mid * PITCH, y = 0.9;
    stripAt(E.n, c, { basement: false, yA: 4.45 });
    m.door(E.n, c, 1.85, 2.75, { y, type: 'doorBronze2', depth: 0.4, transom: [0.7, 'bronze2x1'],
      surround: { mat: conc, w: 0.42, d: 0.14, top: 0.62 },
      sign: { text: 'CHURCHILL HALL', h: 0.17, color: '#3a3a3a', font: 'Georgia, serif', weight: 'normal', spacing: 0.18, y: y + 2.75 + 0.33 } });
    frameBox(K.bk(conc), F, c - 1.45, c + 1.45, y + 3.37, y + 3.5, -0.02, 0.26);   // cornice over the surround
    frameBox(K.bk(dark), F, c + 2.05, c + 2.85, 2.05, 2.55, 0, 0.03);               // bronze plaque right of the door
    lantern(K, F, c - 2.25, 4.05, dark, lamp);
    lantern(K, F, c + 2.25, 4.05, dark, lamp);
    entryStair(ctx, K, F, c - 5.6, c + 5.6, y, { D: 2.0, run: 0.32, cheek: 0.5, cheekH: 0.4, stone: conc, rail: dark });
    // the lawn north of the entrance walk (granite setts, blue Adirondack chairs, benches on its north edge) and the mulch
    // bed with the black banner sign toward the Hayden walk are modelled in the .blend (fix_churchill_*). Keep streetscape
    // scatter off them and off the stair; greenery may still plant its LiDAR trees on the lawn / bed.
    const q = (pts) => pts.map(([t, o]) => { const p = F.P(t, 0, o); return [p[0], p[2]]; });
    ctx.siteKeepOut = ctx.siteKeepOut || [];
    ctx.siteKeepOut.push(q([[c - 7.2, 0], [c + 7.2, 0], [c + 7.2, 5.6], [c - 7.2, 5.6]]));
    for (const g of [
      [[18, 7.7], [30, 8.3], [36.2, 9.7], [41.3, 15], [38.2, 22], [31, 24.1], [24, 24.1], [17.4, 22.9], [12.9, 19.9], [14.3, 12.5], [15.4, 9]],  // lawn + north bed
      [[0.8, 10.7], [7, 9.7], [12.8, 10.2], [14.1, 12.5], [13.9, 16.7], [10, 18.3], [3.8, 16.8], [0.2, 14]],                              // east bed
    ]) { const k = q(g); k.trees = 'greenery'; ctx.siteKeepOut.push(k); }
    const sg = F.P(12.2, 0, 13.4);                                     // banner sign posts
    ctx.colliders.addPolygon([[sg[0] - 0.6, sg[2] - 0.6], [sg[0] + 0.6, sg[2] - 0.6], [sg[0] + 0.6, sg[2] + 0.6], [sg[0] - 0.6, sg[2] + 0.6]].map((p) => p), 0, 2.5);
  }
  // ---- ends: 4 strips; doors under strip 1 (unverified, see spec)
  const ce = run(E.e, 4, { skipBase: [1] });
  const cw = run(E.w, 4, { skipBase: [2] });
  {
    const F = m.F[E.e], c = ce[1];
    m.door(E.e, c, 1.9, 2.55, { y: 0.15, type: 'door2', depth: 0.4, transom: [0.55, 'steelL2x2'],
      surround: { mat: conc, w: 0.28, d: 0.1, top: 0.45 },
      sign: { text: 'CHURCHILL HALL', h: 0.17, color: '#3a3a3a', font: 'Georgia, serif', weight: 'normal', spacing: 0.18, y: 2.95 } });
    frameBox(K.bk(conc), F, c - 1.35, c + 1.35, 3.0, 3.12, -0.02, 0.9);      // slab hood
    lantern(K, F, c - 1.55, 2.2, dark, lamp);
    lantern(K, F, c + 1.55, 2.2, dark, lamp);
  }
  {
    const F = m.F[E.w], c = cw[2];
    m.door(E.w, c, 1.8, 2.4, { y: 0.15, type: 'door2', depth: 0.3, surround: { mat: conc, w: 0.2, d: 0.08, top: 0.3 } });
    lantern(K, F, c + 1.4, 2.3, dark, lamp);
  }

  // ---- sill course (projecting, all round) and coping
  m.band(SILL_Y, SILL_Y + 0.15, 0.07, conc);
  const yR = m.roof({ parapet: PAR, mat: roofM, coping: { mat: frameM, h: 0.1, d: 0.05 } });

  // opaque inner core (0.45 m behind the deepest reveal) so the hollow shell casts a solid shadow
  K.prism(brick, offsetPoly(m.poly, -0.45), 0.1, yR, { top: false });

  // ---- rooftop: BPDA penthouses (brick), Esri units / dunnage frame
  K.prism(brick, PH_A, yR, 22.2, { topMat: unitM });
  K.prism(brick, PH_B, yR, 22.1, { topMat: unitM });
  for (const [p, y] of [[PH_A, 22.2], [PH_B, 22.1]]) K.prism(frameM, ring(p, 0.05), y - 0.02, y + 0.08, { top: false });
  const FS = m.F[E.s];
  const roofBox = (s0, s1, d0, d1, h, mat = unitM) => K.box(mat, FS, s0, s1, yR, yR + h, -d1, -d0);
  roofBox(6.0, 8.2, 8.0, 10.0, 1.3);        // V-shaped fan unit (west)
  roofBox(13.5, 15.0, 12.5, 14.0, 0.9);
  roofBox(25.0, 27.5, 5.0, 6.6, 1.4);
  roofBox(36.5, 38.0, 9.0, 10.5, 0.8);
  // dunnage frame + pipe rack (L-shaped light railing seen on Esri, NE part of the roof)
  const FE = m.F[E.e];
  for (const [s0, s1, d0, d1] of [[4.0, 4.3, 3.0, 13.0], [4.0, 13.0, 3.0, 3.3]]) K.box(frameM, FE, s0, s1, yR + 0.9, yR + 1.05, -d1, -d0);
  for (const [s, d] of [[4.15, 3.15], [4.15, 8.0], [4.15, 13.0], [8.5, 3.15], [13.0, 3.15]]) K.box(frameM, FE, s - 0.06, s + 0.06, yR, yR + 0.9, -d - 0.06, -d + 0.06);
  K.cyl(unitM, 36.0, 106.0, 0.55, yR, 0.9, 10);   // exhaust fan

  // ---- colliders, label, finish
  K.collide();
  K.label({ name: 'Churchill Hall', zh: '丘吉尔楼', teleport: { x: 62.0, z: 120.0, yaw: 94 } });
  K.finish();
}

/** wide entrance stair on facade F between s0..s1: landing at y (depth D) and a straight flight of y/0.15 risers out from
 *  it, stone cheek walls (cheek m thick, top cheekH over the landing) both sides with a black rail; walkable + colliders */
function entryStair(ctx, K, F, s0, s1, y, { D = 2.2, run = 0.35, cheek = 0.5, cheekH = 0.4, stone, rail }) {
  const RISE = 0.15, N = Math.round(y / RISE), dEnd = D + (N - 1) * run;
  frameBox(K.bk(stone), F, s0, s1, 0, y, 0, D, { bottom: false });
  for (let j = 1; j < N; j++) frameBox(K.bk(stone), F, s0, s1, 0, y - j * RISE, D + (j - 1) * run, D + j * run, { bottom: false });
  const quad = (a, b, d0, d1) => [F.P(a, 0, d0), F.P(b, 0, d0), F.P(b, 0, d1), F.P(a, 0, d1)].map((p) => [p[0], p[2]]);
  const ch = y + cheekH;
  for (const [a, b] of [[s0 - cheek, s0], [s1, s1 + cheek]]) {
    frameBox(K.bk(stone), F, a, b, 0, ch, 0, dEnd + 0.15, { bottom: false });
    frameBox(K.bk(stone), F, a - 0.03, b + 0.03, ch, ch + 0.06, 0, dEnd + 0.18, { bottom: false });   // coping
    ctx.colliders.addPolygon(quad(a, b, 0, dEnd + 0.15), 0, ch + 0.06);
    // black handrail along the inner edge of the cheek top, two posts
    const s = (a + b) / 2, bk = K.bk(rail);
    frameBox(bk, F, s - 0.025, s + 0.025, ch + 0.06 + 0.42, ch + 0.06 + 0.47, 0.4, dEnd + 0.05);
    for (const d of [0.4, dEnd]) frameBox(bk, F, s - 0.022, s + 0.022, ch + 0.06, ch + 0.06 + 0.47, d - 0.022, d + 0.022, { bottom: false });
  }
  ctx.walkable.addFn(quad(s0, s1, 0, dEnd + 0.05), (x, z) => {
    const d = (x - F.a[0]) * F.n[0] + (z - F.a[1]) * F.n[1];
    if (d <= D) return y;
    return Math.max(0.05, y - Math.ceil((d - D) / run) * RISE);
  });
}

/** black wall lantern (same family as Hayden / Dodge) */
function lantern(K, F, s, y, frameMat, glassMat) {
  K.box(frameMat, F, s - 0.04, s + 0.04, y + 0.25, y + 0.31, 0, 0.36);
  K.box(frameMat, F, s - 0.07, s + 0.07, y - 0.05, y + 0.32, 0, 0.04);
  K.box(glassMat, F, s - 0.12, s + 0.12, y - 0.2, y + 0.22, 0.24, 0.48);
  K.box(frameMat, F, s - 0.15, s + 0.15, y + 0.22, y + 0.3, 0.21, 0.51);
  K.box(frameMat, F, s - 0.09, s + 0.09, y + 0.3, y + 0.42, 0.27, 0.45);
  K.box(frameMat, F, s - 0.14, s + 0.14, y - 0.26, y - 0.2, 0.22, 0.5);
}

/** outward ring for penthouse copings */
function ring(poly, d) {
  const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length, cz = poly.reduce((a, p) => a + p[1], 0) / poly.length;
  return poly.map(([x, z]) => { const L = Math.hypot(x - cx, z - cz); return [x + (x - cx) / L * d * 1.4, z + (z - cz) / L * d * 1.4]; });
}
