// Mugar Life Sciences Building, 360 Huntington Ave area (between Dodge / Cullinane / Robinson, east edge on the Forsyth St lane).
// Round-2 1:1 module (core region). Spec & sources: research/buildings/mugar-life-sciences/spec.md.
// Massing: OSM w29618478 (U plan open to the NNW courtyard) + BPDA BOS-3JEA2-ZMSRP-M6ZAF (roof 18.3–19.8 -> coping 19.3,
// rooftop blocks 20.9–23.2 m).
// Facade evidence: 2019-12-08 Mapillary photos along the Forsyth St lane (NE face f3 + N face f4): light buff-grey brick,
// tall recessed 2-light window strips with dark-brown steel frames (≈21 pane rows of 0.69 m, some rows brown louvres),
// cast-stone sill band at ≈2.9 m, ground storey with brown 2-light windows / panels, dark metal coping.
// S / W / courtyard faces have no public imagery: same strip system inferred (UNVERIFIED, see spec.md).
import * as THREE from 'three';
import { Kit, nightLit, frameBox } from './_kit/index.js';
import { rng } from '../../../core/util.js';

export const meta = {
  name: 'Mugar Life Sciences Building', zh: '穆加尔生命科学楼', region: 'core',
  sources: ['mapillary:770402320513456', 'mapillary:3930253160384717', 'mapillary:1217269238691616',
    'mapillary:470993570675797', 'mapillary:301354304901571', 'mapillary:742586306424112',
    'bpda:BOS-3JEA2-ZMSRP-M6ZAF', 'bpda:ortho-2023', 'esri:ortho (reference)', 'osm:w29618478'],
};
export const replaces = ['w29618478'];

const TOP = 19.3;                 // coping top (BPDA 18.3–19.8; photo 2.0 m brick above strip heads)
const BAND0 = 2.62, BAND1 = 2.9;  // cast-stone sill band
const S0 = 2.9, S1 = 17.3;        // strip glass from band to head
const NROW = 21, RH = (S1 - S0) / NROW;   // ≈0.686 m pane rows
const WIDE = 2.22, PITCH = 3.45, CORNER = 2.46;   // f3 measured
const NARROW = 1.2, NPITCH = 3.0;
const DEPTH = 0.18;

// OSM w29618478 fallback (game coords)
const POLY0 = [[162.9, 28.1], [198.0, 9.4], [193.4, 0.7], [204.5, -5.2], [183.3, -45.0], [164.4, -34.9], [175.1, -14.8],
  [158.3, -5.8], [148.1, -24.9], [144.0, -22.7], [135.9, -18.15], [129.0, -14.5], [148.7, 22.5], [157.5, 17.8]];
// The OSM north end has a bump (136.0,-18.2)-(133.5,-22.8)-(141.6,-27.2)-(144.0,-22.7) that is really the St Botolph entrance
// stair + landing (BPDA ortho, owner photos 87-91; modelled in site-st-botolph-way). The wall is the straight BPDA line
// A (135.9,-18.15) - B (144.0,-22.7); the OSM polygon is corrected here (and in the .blend, .agent/mugar-life-sciences/bpy/north_wall.py).
const BUMP = [[133.5, -22.8], [141.6, -27.2]];
const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3;
const fixNorth = (poly) => poly.filter((p) => !BUMP.some((q) => near(p, q))).map((p) => (near(p, [136.0, -18.2]) ? [135.9, -18.15] : p));

export async function build(ctx) {
  const K = new Kit(ctx, 'mugar-life-sciences');
  const brick = K.brick('#bdb09f', { mortar: '#d3ccc0', vary: 0.1 });
  const stone = K.stone('#b3a891', { bw: 1.2, bh: 0.28, vary: 0.04 });          // sill band, plinth, portal
  const brown = K.metal('#403d3a', { rough: 0.6, metalness: 0.35 });            // strip frames, louvres, doors, panels
  const dark = K.metal('#4a4e51', { rough: 0.7, metalness: 0.3 });              // coping / fascia, rails, stacks base
  const roofM = K.roofMat('#bdbcb6');
  const mech = K.metal('#b4b7b9', { rough: 0.5, metalness: 0.4 });              // roof blocks / units / stacks
  const lampMat = new THREE.MeshStandardMaterial({ name: 'mugar-life-sciences-lamp', color: '#e8e4d8', emissive: '#ffe2b0', emissiveIntensity: 0, roughness: 0.4 });
  nightLit(lampMat, 2.0, 0.03);
  const lamp = K.reg(lampMat, { shadow: false });

  const osm = (ctx.data.buildings || []).find((b) => b.id === 'w29618478');
  const poly = fixNorth(osm ? osm.p : POLY0);
  const m = K.mass(poly, { y0: 0, y1: TOP, wall: brick });
  m.zone(0, 0.35, stone);                                       // granite / concrete plinth
  m.band(BAND0, BAND1, 0.05, stone);                            // continuous sill band
  m.band(0, 0.35, 0.03, stone, { top: true, bottom: false });

  const R = rng(29618478);
  const E = (x, z) => m.edgeNear(x, z);

  // ---- one recessed strip: hole + reveals, brown frame, centre mullion, per-row glass with louvre rows
  const strip = (i, c, w, wide) => {
    const F = m.F[i], s0 = c - w / 2, s1 = c + w / 2;
    m.opening(i, s0, s1, S0, S1, { type: null, depth: DEPTH, reveal: brick });
    const d = -DEPTH;
    // louvre rows: recurring every 6 rows from the top (lab floors), top ones often 2 rows high
    const louv = new Set();
    const ph = Math.floor(R() * 3);
    for (let r = 1 + ph; r < NROW; r += 6) if (R() < 0.45) { louv.add(r); if (r < 4 && R() < 0.6) louv.add(r + 1); }
    // lit state per lab floor (6 rows) so night windows read as floors, not a checkerboard
    const litF = [0, 1, 2, 3].map(() => R() < 0.5);
    for (let r = 0; r < NROW; r++) {
      const yt = S1 - r * RH, yb = yt - RH;
      if (louv.has(r)) {
        frameBox(K.bk(brown), F, s0, s1, yb, yt, d - 0.02, d + 0.03, { ends: false, top: false, bottom: false });
        for (let k = 0; k < 4; k++) frameBox(K.bk(dark), F, s0, s1, yb + RH * (k + 0.35) / 4, yb + RH * (k + 0.55) / 4, d + 0.03, d + 0.06, { ends: false, bottom: false });
      } else {
        // each light = cream sash (bright sky-reflecting glass, light frame) inside the dark-brown strip grid
        const L = litF[Math.min(3, Math.floor(r / 6))];
        if (wide) { K.glass(F, s0, c, yb, yt, d, 'whiteB1x1', L); K.glass(F, c, s1, yb, yt, d, 'whiteB1x1', L); }
        else K.glass(F, s0, s1, yb, yt, d, 'whiteB1x1', L);
      }
      if (r > 0) frameBox(K.bk(brown), F, s0, s1, yt - 0.035, yt + 0.035, d, d + 0.04, { ends: false });   // brown transom bar
    }
    // frame: jambs, head and (wide) centre mullion, slightly proud of the glass
    const fb = K.bk(brown);
    frameBox(fb, F, s0, s0 + 0.07, S0, S1, d, d + 0.05, { bottom: false });
    frameBox(fb, F, s1 - 0.07, s1, S0, S1, d, d + 0.05, { bottom: false });
    if (wide) frameBox(fb, F, c - 0.06, c + 0.06, S0, S1, d, d + 0.07, { bottom: false });
    // ground-storey opening under the strip (brown 2-light window, a few flush brown panels)
    const gw = wide ? 1.6 : 0.95;
    const q = R();
    if (q < 0.08) frameBox(fb, F, c - gw / 2, c + gw / 2, 0.45, 2.05, -0.01, 0.015, {});
    else m.opening(i, c - gw / 2, c + gw / 2, 0.6, 2.05, { type: wide ? 'bronze2x1' : 'bronze1x1', depth: 0.14, reveal: brick });
    if (R() < 0.35) m.opening(i, c - 0.45, c + 0.45, 2.22, 2.48, { type: 'louver', depth: 0.05, reveal: brick });   // small grille
  };
  // centred run of strips on edge i (margin >= mg at both ends), or explicit start
  const run = (i, w, p, mg, wide, { first = null, n = null, skip = [] } = {}) => {
    const L = m.F[i].L;
    const cnt = n ?? Math.max(0, Math.floor((L - 2 * mg - w) / p) + 1);
    const c0 = first ?? (L - (cnt - 1) * p) / 2;
    for (let k = 0; k < cnt; k++) if (!skip.includes(k)) strip(i, c0 + k * p, w, wide);
    return { c0, cnt };
  };

  // ---------------- NE face f3 (Forsyth St lane, photos): 12 wide strips, corner piers 2.46 m
  const f3 = E(193.9, -25.1), F3 = m.F[f3];
  {
    const L = F3.L, p = (L - 2 * CORNER - WIDE) / 11;          // = 3.45 on the OSM length
    run(f3, WIDE, p, 0, true, { first: CORNER + WIDE / 2, n: 12 });
    // door + sidelight and plaque between strips 1–2 from the south end (photo 742586306424112)
    const sSouth = m.sOf(f3, 204.5, -5.2);                     // s of the south corner
    const dir = sSouth > L / 2 ? -1 : 1;                        // s direction going north
    const sd = sSouth + dir * (CORNER + WIDE + p / 2 - 0.05);
    m.door(f3, sd, 1.0, 2.3, { y: 0.15, type: 'door1', depth: 0.3 });
    m.opening(f3, sd + 0.55, sd + 0.95, 0.15, 2.45, { type: 'bronze1x3', depth: 0.3 });
    K.box(brown, F3, sd - 1.55, sd - 0.75, 2.05, 2.35, 0, 0.03);                         // dark plaque
    K.sign(F3, sd - 1.15, 2.2, 'MUGAR LIFE SCIENCES', { h: 0.05, color: '#e8e6e0', d: 0.04, font: 'Helvetica, Arial, sans-serif' });
    K.box(lamp, F3, sd - 0.15, sd + 0.15, 2.55, 2.6, 0, 0.25);
  }
  // ---------------- N face f4 (photo, oblique): 6 narrow strips, service door near the courtyard end
  const f4 = E(173.85, -39.95), F4 = m.F[f4];
  {
    const { c0, cnt } = run(f4, NARROW, NPITCH, 2.4, false);
    const sDoor = c0 + (cnt - 1) * NPITCH + NPITCH / 2 + 0.2;
    if (sDoor + 0.8 < F4.L - 0.3) m.door(f4, sDoor, 1.5, 2.4, { y: 0.15, type: 'doorWood2', depth: 0.25 });
  }
  // ---------------- inferred faces (no imagery): same system
  run(E(180.45, 18.75), WIDE, PITCH, 2.4, true);                // f0 S (Science Quad side), entrance portal below
  run(E(195.7, 5.05), NARROW, NPITCH, 2.0, false);              // f1 SE step
  run(E(198.95, -2.25), NARROW, NPITCH, 2.0, false);            // f2 S end of NE wing
  run(E(169.75, -24.85), WIDE, PITCH, 2.4, true);               // f5 courtyard (NE wing)
  run(E(166.7, -10.3), WIDE, PITCH, 2.4, true);                 // f6 courtyard (south bar)
  run(E(153.2, -15.35), WIDE, PITCH, 2.4, true);                // f7 courtyard (NW wing)
  { // f8 N end of NW wing (wall A-B): 2 narrow strips either side of the St Botolph entrance (way u -25.2 / -31.3; u -29.5..-26.5 clear)
    const i = E(140.0, -20.4);
    for (const [x, z] of [[142.73, -21.98], [137.41, -19.00]]) strip(i, m.sOf(i, x, z), NARROW, false);
  }
  run(E(138.85, 4.0), WIDE, PITCH, 2.4, true);                  // f9 W (Blackman service yard)
  run(E(153.1, 20.15), NARROW, NPITCH, 1.8, false);             // f10
  run(E(160.2, 22.95), NARROW, NPITCH, 1.8, false);             // f11

  // ---------------- S entrance portal at the BPDA 7.5 m sliver (x ≈ 179–185) — UNVERIFIED
  {
    const i = E(182, 18.5), F = m.F[i];
    const sc = m.sOf(i, 182.2, 18.6), D = 1.1, s0 = sc - 3.0, s1 = sc + 3.0;
    m.door(i, sc, 2.0, 2.6, { y: 0.15, type: 'door2', depth: 0.5, transom: [0.5, 'bronze2x1'] });
    m.opening(i, s0 + 0.35, sc - 1.0, 0.15, 2.75, { type: 'bronze1x3', depth: 0.5 });
    m.opening(i, sc + 1.0, s1 - 0.35, 0.15, 2.75, { type: 'bronze1x3', depth: 0.5 });
    frameBox(K.bk(stone), F, s0, s0 + 0.35, 0, 7.5, -0.01, D, { bottom: false });
    frameBox(K.bk(stone), F, s1 - 0.35, s1, 0, 7.5, -0.01, D, { bottom: false });
    frameBox(K.bk(stone), F, s0 - 0.1, s1 + 0.1, 6.95, 7.5, -0.01, D + 0.1);
    K.sign(F, sc, 7.22, 'MUGAR LIFE SCIENCES BUILDING', { h: 0.24, color: '#3b3a36', d: D + 0.13, font: 'Helvetica, Arial, sans-serif', weight: 'bold', spacing: 0.12 });
    for (const k of [-1.2, 0, 1.2]) K.box(lamp, F, sc + k - 0.2, sc + k + 0.2, 6.92, 6.95, 0.3, 0.7);
    const quad = (a, b, d0, d1) => [F.P(a, 0, d0), F.P(b, 0, d0), F.P(b, 0, d1), F.P(a, 0, d1)].map((p) => [p[0], p[2]]);
    ctx.colliders.addPolygon(quad(s0, s0 + 0.35, 0, D), 0, 7.5);
    ctx.colliders.addPolygon(quad(s1 - 0.35, s1, 0, D), 0, 7.5);
  }

  // ---------------- coping (dark metal fascia) + roof
  m.band(TOP - 0.3, TOP - 0.02, 0.04, dark, { bottom: true });
  const yR = m.roof({ parapet: 0.9, mat: roofM, coping: { mat: dark, h: 0.1, d: 0.07 } });

  // rooftop blocks from the BPDA top faces (> 20.4 m): [corner quad, top height]
  const blocks = [
    [[[132.4, -13.3], [146.4, 14.1], [151.2, 11.7], [137.2, -15.7]], 22.5, 0.8],   // long block on the NW wing (irregular -> shrink)
    [[[147.3, 1.4], [149.6, 6.0], [152.0, 4.8], [149.7, 0.2]], 21.9, 1],
    [[[151.4, -9.8], [156.4, -12.5], [154.8, -15.5], [149.8, -12.9]], 20.9, 1],
    [[[160.6, 12.1], [156.8, 4.7], [154.6, 5.9], [158.4, 13.2]], 23.2, 1],
    [[[171.6, 19.0], [190.5, 9.0], [186.9, 2.2], [168.0, 12.2]], 23.1, 0.72],      // south-bar penthouse (irregular)
    [[[155.2, 15.3], [151.5, 7.7], [149.3, 8.8], [153.1, 16.4]], 22.4, 1],
    [[[146.7, 16.0], [149.9, 22.2], [153.6, 20.3], [150.4, 14.1]], 23.2, 1],
    [[[179.2, -35.1], [180.3, -32.9], [182.4, -33.9], [181.3, -36.2]], 21.2, 1],    // dark mech box (photo)
    [[[181.7, -4.5], [193.6, -10.7], [190.6, -16.5], [178.7, -10.4]], 21.8, 0.9],
    [[[199.3, -8.2], [194.2, -5.5], [195.5, -3.0], [200.6, -5.7]], 23.2, 1],
    [[[195.8, 6.7], [192.0, -0.6], [189.7, 0.6], [193.6, 7.9]], 23.2, 1],
  ];
  for (const [q, h, sc] of blocks) {
    const cx = q.reduce((a, p) => a + p[0], 0) / 4, cz = q.reduce((a, p) => a + p[1], 0) / 4;
    const p = q.map(([x, z]) => [cx + (x - cx) * sc, cz + (z - cz) * sc]);
    K.prism(h === 21.2 ? dark : mech, p, yR - 0.02, h, { topMat: mech });
  }
  // two tall silver exhaust stacks behind the north end (photo 770402320513456) + a few small units
  for (const [x, z, h] of [[185.5, -24.5, 25.5], [189.0, -18.5, 24.8], [170.5, 6.5, 24.2]]) {
    K.cyl(mech, x, z, 0.42, yR, h - yR, 10);
    K.cyl(dark, x, z, 0.5, yR, 0.5, 10);
  }
  for (const [x, z] of [[176, -28], [190, -32], [168, -2], [143, -20], [160, 0]]) K.wbox(mech, x, z, 2.2, 1.6, yR, 1.3, 0.49);
  // pipe guard rail along the NE wing roof edge (photo)
  {
    const Fr = F3, h0 = TOP + 0.1, d = -0.35;
    frameBox(K.bk(dark), Fr, 0.3, Fr.L - 0.3, h0 + 1.0, h0 + 1.05, d - 0.03, d + 0.03, {});
    for (let s = 0.3; s < Fr.L; s += 2.5) frameBox(K.bk(dark), Fr, s, s + 0.05, h0, h0 + 1.0, d - 0.03, d + 0.03, { bottom: false });
  }

  // ---------------- colliders, label, finish
  K.collide();
  K.label({ name: 'Mugar Life Sciences Building', zh: '穆加尔生命科学楼', teleport: { x: 205, z: -50, yaw: 154 } });
  K.finish();
}
