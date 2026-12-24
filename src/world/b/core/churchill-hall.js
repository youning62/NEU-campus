// Churchill Hall, 380 Huntington Ave (NEU, 1950s) — round-2 1:1 module (core region).
// Facade campaign 2026-12-23: the shipped geometry is the Blender model assets/blender/core/churchill-hall.blend -> assets/glb/core/churchill-hall.glb,
// rebuilt by research/buildings/churchill-hall/facades.py (real recessed strips, steel sash, louvres, sills, bands, coping).
// The meshes built below are only the ?noglb fallback; colliders, walkables, label and teleport here stay live.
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
  const stripAt = (i, c, { basement = true } = {}) => {
    const F = m.F[i];
    const louv = [];
    if (rnd() < 0.45) louv.push(Math.floor(rnd() * 4));
    if (rnd() < 0.15) louv.push(Math.floor(rnd() * 4));
    const D = 0.3;
    slats = [];
    m.strip(i, c - SW / 2, c + SW / 2, FL[0], FL[4], rowsFor(louv), { spandrel: frameM, depth: D });
    // louvre blades (photo: light grey, sunlit) on the light metal panel
    for (const [a, b] of slats) for (let k = 0; k < 4; k++) { const y = a + 0.1 + k * 0.16; frameBox(K.bk(frameM), F, c - SW / 2 + 0.05, c + SW / 2 - 0.05, y, y + 0.05, -D, -D + 0.07, { bottom: true }); }
    // real centre mullion + jamb frames with depth (light steel)
    frameBox(K.bk(frameM), F, c - 0.035, c + 0.035, FL[0], FL[4], -D, -D + 0.07, { bottom: false, top: false });
    for (const s of [c - SW / 2, c + SW / 2 - 0.06]) frameBox(K.bk(frameM), F, s, s + 0.06, FL[0], FL[4], -D, -D + 0.05, { bottom: false, top: false });
    if (basement) m.opening(i, c - 1.0, c + 1.0, 0.65, 2.05, { type: 'white2x2', depth: 0.22, sill: { mat: conc, h: 0.08, d: 0.05, ext: 0.04 } });
  };
  const run = (i, n, o = {}) => {
    const F = m.F[i], first = F.L / 2 - (n - 1) * PITCH / 2, cs = [];
    for (let k = 0; k < n; k++) { const c = first + k * PITCH; cs.push(c); if (!(o.skipBase || []).includes(k)) stripAt(i, c); else stripAt(i, c, { basement: false }); }
    return cs;
  };

  // ---- long facades: 12 strips (first centre 2.9 m from each corner)
  run(E.s, 12);
  run(E.n, 12);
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
