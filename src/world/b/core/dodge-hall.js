// Dodge Hall, 324 Huntington Ave (D'Amore-McKim School of Business) — round-2 1:1 module (core region).
// Spec & measurements: research/buildings/dodge-hall/spec.md (west facade measured on Commons "Dodge Hall Boston MA
// 2023-06-26", north facade rectified from Mapillary 2599198473882147; heights from BPDA BOS-5QQUX-O80ZQ-QG14I).
// Meshes come from assets/glb/core/dodge-hall.glb (research/buildings/dodge-hall/facades.py); this module keeps
// colliders, the entrance stair walkable, label and the ?noglb fallback.
// Light-grey brick slab with continuous aluminium window strips. Main entrance = centre of the WEST facade on
// Krentzman Quadrangle (granite stair, limestone surrounds, "DODGE HALL"); Huntington (north) end has no entrance.
// Parts: w694291731 (5-level main block with an east notch), w694291732 (2-level infill in the notch), w29944923 outline.
import * as THREE from 'three';
import { Kit, nightLit, frameBox } from './_kit/index.js';

export const meta = {
  name: 'Dodge Hall', zh: '道奇楼', region: 'core',
  sources: [
    'commons:File:Dodge Hall Boston MA 2023-06-26 15-19-22.jpg',
    'commons:File:Dodge Hall Northeastern University.jpg',
    'commons:File:Dodge Hall, Northeastern University.jpg',
    'commons:File:Dodge Hall at Northeastern University.jpg',
    'mapillary:2599198473882147', 'mapillary:4447662478818441', 'mapillary:2295375257689546',
    'mapillary:1552045130314511', 'mapillary:1160922479806911', 'mapillary:1027260797062210',
    'mapillary:182800223707867', 'mapillary:1230603680724137',
    'bpda:BOS-5QQUX-O80ZQ-QG14I',
  ],
};
export const replaces = ['w29944923', 'w694291731', 'w694291732'];

const G = 0.15;                 // plaza / sidewalk top
const TOP = 18.45, ROOF = 17.6; // parapet top (BPDA 17.8-18.4, Commons 2023 at the solved pose 18.5) / roof membrane
const LOW_TOP = 7.5;            // notch infill parapet (BPDA 5.7-7.8)
const S0 = 2.68, S1 = 16.9;     // regular window strips (22 pane rows of ~0.646 m; facade campaign 2026-12-23)
const SW = 2.36;                // strip width (2 panes)
const L1 = G + 11 * 0.159;      // entrance landing / first floor (11 risers, Commons 2023) = 1.90

// OSM w694291731 (collinear vertices dropped) and w694291732
const MAIN = [[117.8, -20.8], [143.1, -35.4], [133.1, -52.7], [124.7, -48.4], [114.4, -68.5], [121.7, -72.5], [112.1, -89.3], [86.8, -74.7]];
const LOW = [[121.7, -72.5], [114.4, -68.5], [124.7, -48.4], [133.1, -52.7]];
// BPDA penthouses
const PH_A = [[115.36, -35.57], [121.1, -38.56], [116.38, -47.68], [110.64, -44.69]];
const PH_B = [[112.25, -49.42], [114.71, -50.61], [112.32, -55.55], [109.87, -54.35]];

export async function build(ctx) {
  const K = new Kit(ctx, 'dodge-hall');
  const brick = K.brick('#c6c4bf', { mortar: '#d4d2cd', vary: 0.1 });
  const lime = K.stone('#cfc5b3', { bw: 1.2, bh: 0.45 });
  const granite = K.stone('#a29c95', { bw: 1.6, bh: 0.33, speck: 0.6 });
  const dark = K.metal('#2f3133', { rough: 0.55, metalness: 0.45 });
  const alu = K.metal('#b4b8bb', { rough: 0.5, metalness: 0.5 });
  const roofM = K.roofMat('#d6d5d0');
  const coping = K.metal('#4a4c4e', { rough: 0.6, metalness: 0.4 });   // thin dark-grey parapet line (photos)
  const lampMat = new THREE.MeshStandardMaterial({ name: 'dodge-hall-lamp', color: '#ddd3b8', emissive: '#ffd08a', emissiveIntensity: 0, roughness: 0.3 });
  nightLit(lampMat, 2.2, 0.05);
  const lamp = K.reg(lampMat, { shadow: false });

  // ---------------------------------------------------------------- masses
  const m = K.mass(MAIN, { y0: 0, y1: TOP, wall: brick });
  const low = K.mass(LOW, { y0: 0, y1: LOW_TOP, wall: brick });
  const iN = m.edgeNear(99.45, -82.0);      // Huntington (az 330)
  const iW = m.edgeNear(102.3, -47.75);     // Krentzman Quad (az 240)
  const iS = m.edgeNear(130.45, -28.1);     // toward Ell Hall (az 150)
  const iE1 = m.edgeNear(138.1, -44.05), iE3 = m.edgeNear(116.9, -80.9), iE2 = m.edgeNear(119.55, -58.45);
  const iNa = m.edgeNear(128.9, -50.55), iNb = m.edgeNear(118.05, -70.5);   // notch side walls
  const iLow = low.edgeNear(127.4, -62.6);
  low.hideEdges([0, 1, 2, 3].filter((k) => k !== iLow));
  m.zone(0, 0.35, granite);                 // granite base course

  const sill = { mat: lime, h: 0.09, d: 0.06, ext: 0.04 };
  /** window strip: recessed opening with stacked silver 2x2-pane atlas cells */
  const strip = (M, i, c, w, y0, y1, cells, type = 'whiteB2x2', depth = 0.22, cols = 1) => {
    const F = M.F[i];
    M.opening(i, c - w / 2, c + w / 2, y0, y1, { depth, sill });
    const h = (y1 - y0) / cells, cw = w / cols;
    for (let q = 0; q < cols; q++) for (let k = 0; k < cells; k++) K.glass(F, c - w / 2 + q * cw, c - w / 2 + (q + 1) * cw, y0 + k * h, y0 + (k + 1) * h, -depth, type);
  };
  /** pair of basement windows under a strip */
  const basement = (M, i, c) => {
    for (const o of [-0.62, 0.62]) M.opening(i, c + o - 0.47, c + o + 0.47, 0.35, 1.65, { type: 'whiteB2x2', depth: 0.15, sill: { mat: lime, h: 0.06, d: 0.04, ext: 0.03 } });
  };
  const regular = (M, i, c) => { strip(M, i, c, SW, S0, S1, 11); basement(M, i, c); };
  /** west-face strip: per floor a pale blue-green spandrel-glass band (panelPale) under the vision glass (Commons 01) */
  const FH = (S1 - S0) / 4, PANEL = 0.62;
  const stripW = (i, c, w, y0, cols = 2) => {
    const F = m.F[i], depth = 0.22;
    m.opening(i, c - w / 2, c + w / 2, y0, S1, { depth, sill });
    const cw = w / (cols === 3 ? 3 : 1), n = cols === 3 ? 3 : 1, type = cols === 3 ? 'whiteB1x2' : 'whiteB2x2';
    const cells = (a, b, k) => { for (let q = 0; q < n; q++) for (let j = 0; j < k; j++) K.glass(F, c - w / 2 + q * cw, c - w / 2 + (q + 1) * cw, a + (b - a) * j / k, a + (b - a) * (j + 1) / k, -depth, type); };
    for (let f = 0; f < 4; f++) {
      const fa = S0 + f * FH, fb = fa + FH;
      if (fb <= y0 + 0.05) continue;
      if (fa < y0 - 0.05) { cells(y0, fb, Math.max(1, Math.round((fb - y0) / 1.3))); continue; }
      for (let q = 0; q < n; q++) K.glass(F, c - w / 2 + q * cw, c - w / 2 + (q + 1) * cw, fa, fa + PANEL, -depth, 'panelPale');
      cells(fa + PANEL, fb, 2);
    }
  };

  // ---------------------------------------------------------------- north (Huntington) & south ends: 7 strips
  for (const i of [iN, iS]) {
    const F = m.F[i], mid = F.L / 2;
    for (let k = -3; k <= 3; k++) regular(m, i, mid + k * 3.72);
  }
  // Huntington base: down-light on every pier (~2.25 m) + areaway picket fence 1 m out
  {
    const F = m.F[iN], mid = F.L / 2;
    for (let k = -4; k <= 3; k++) {
      const s = k === -4 ? 1.1 : (k === 3 ? F.L - 1.1 : mid + (k + 0.5) * 3.72);
      K.box(dark, F, s - 0.13, s + 0.13, 2.12, 2.3, 0, 0.1);
      K.box(lamp, F, s - 0.11, s + 0.11, 2.08, 2.12, 0.01, 0.09);
    }
    fence(ctx, K, F, 0.4, F.L - 0.4, 1.0, dark);
  }

  // ---------------------------------------------------------------- west (Krentzman Quad) — main facade
  const FW = m.F[iW], C = FW.L / 2;         // 31.09
  const P = 3.76, GAP = 5.19;
  const cW = (k) => (k < 7 ? C - GAP - (6 - k) * P : C + GAP + (k - 7) * P);   // k 0..13 (6 / 7 = strips over side doors)
  for (let k = 0; k < 14; k++) {
    const c = cW(k);
    if (k === 6 || k === 7) stripW(iW, c, SW, L1 + 3.93);
    else { stripW(iW, c, SW, S0); basement(m, iW, c); }
  }
  stripW(iW, C, 3.45, L1 + 5.13, 3);   // wide 3-pane centre strip over the main door
  entrance(ctx, K, m, iW, C, GAP, { lime, granite, dark, lamp });

  // ---------------------------------------------------------------- east (service alley; no references — same strip system)
  for (const i of [iE1, iE3]) { const F = m.F[i]; for (let k = -2; k <= 2; k++) regular(m, i, F.L / 2 + k * P); }
  { const F = m.F[iE2]; for (let k = 0; k < 6; k++) strip(m, iE2, F.L / 2 + (k - 2.5) * P, SW, 8.2, S1, 7); }
  for (const i of [iNa, iNb]) { const F = m.F[i]; strip(m, i, F.L / 2, SW, 8.2, S1, 7); }
  // notch infill (2 storeys): punched windows + service door
  {
    const F = low.F[iLow];
    for (let k = 0; k < 6; k++) {
      const c = 3.2 + k * 3.3;
      if (k > 0) low.opening(iLow, c - 0.8, c + 0.8, 1.0, 2.7, { type: 'alu2x2', depth: 0.15, sill });
      low.opening(iLow, c - 0.8, c + 0.8, 4.2, 6.0, { type: 'alu2x2', depth: 0.15, sill });
    }
    low.door(iLow, 3.2, 1.8, 2.4, { type: 'door2', depth: 0.2, y: G });
    K.box(dark, F, 2.0, 4.4, 2.75, 2.85, 0, 1.0);   // small canopy
  }

  // ---------------------------------------------------------------- string course, parapets, roofs, penthouses
  m.band(17.15, 17.35, 0.06, lime);
  m.roof({ parapet: TOP - ROOF, mat: roofM, coping: { mat: coping, h: 0.08, d: 0.04 } });
  low.roof({ parapet: 0.5, mat: roofM, coping: { mat: coping, h: 0.08, d: 0.04 } });
  const phRoof = K.roofMat('#a7a6a1');
  K.prism(brick, PH_A, ROOF, 21.5, { topMat: phRoof });
  K.prism(brick, PH_B, ROOF, 23.1, { topMat: phRoof });
  { const c = PH_A.reduce((a, q) => [a[0] + q[0] / 4, a[1] + q[1] / 4], [0, 0]); K.cyl(alu, c[0], c[1], 0.9, 21.5, 0.7, 16); }   // exhaust fan (Esri)
  for (const [p, y] of [[PH_A, 21.5], [PH_B, 23.1]]) K.prism(coping, offsetRing(p, 0.04), y, y + 0.08, { top: false });
  // rooftop units (Esri aerial)
  for (const [s0, s1, d0, d1, h] of [[12, 14.6, -10, -7.6, 1.5], [24, 26, -21, -19, 1.2], [44, 47, -9, -6.8, 1.4], [52, 54, -20, -18.2, 1.1]]) K.box(alu, FW, s0, s1, ROOF, ROOF + h, d0, d1);

  // ---------------------------------------------------------------- colliders, label, finish
  K.collide();
  const tv = FW.P(C, 0, 25);
  K.label({ name: 'Dodge Hall', zh: '道奇楼', teleport: { x: tv[0], z: tv[2], yaw: 300 } });
  K.finish();
}

/** outward ring (for penthouse coping) */
function offsetRing(poly, d) {
  const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length, cz = poly.reduce((a, p) => a + p[1], 0) / poly.length;
  return poly.map(([x, z]) => { const L = Math.hypot(x - cx, z - cz); return [x + (x - cx) / L * d * 1.4, z + (z - cz) / L * d * 1.4]; });
}

/** west entrance: granite stair + landing, cheek blocks, rails, limestone door surrounds, glazing, sign, lanterns */
function entrance(ctx, K, m, i, C, GAP, { lime, granite, dark, lamp }) {
  const F = m.F[i];
  // --- main door (opening 2.6 x 4.1, surround 3.6 wide, head + cap to L1+5.0)
  const dw = 2.6, dh = 4.1, depth = 0.35;
  m.opening(i, C - dw / 2, C + dw / 2, L1, L1 + dh, { depth, reveal: lime });
  const cw = dw / 4;
  for (let q = 0; q < 4; q++) {
    const a = C - dw / 2 + q * cw;
    for (const [y0, y1] of [[L1, L1 + 1.25], [L1 + 1.25, L1 + 2.5], [L1 + 2.5, L1 + dh]]) K.glass(F, a, a + cw, y0, y1, -depth, 'whiteB1x2', true);
  }
  const lb = K.bk(lime);
  frameBox(lb, F, C - dw / 2 - 0.5, C - dw / 2, L1, L1 + dh, -0.01, 0.12);
  frameBox(lb, F, C + dw / 2, C + dw / 2 + 0.5, L1, L1 + dh, -0.01, 0.12);
  frameBox(lb, F, C - dw / 2 - 0.5, C + dw / 2 + 0.5, L1 + dh, L1 + 4.85, -0.01, 0.12);
  frameBox(lb, F, C - dw / 2 - 0.6, C + dw / 2 + 0.6, L1 + 4.85, L1 + 5.0, -0.01, 0.2);
  // door push bars (dark) on the two centre leaves
  for (const q of [1, 2]) { const a = C - dw / 2 + q * cw; K.box(dark, F, a + 0.08, a + cw - 0.08, L1 + 1.0, L1 + 1.05, -depth, -depth + 0.05); }
  K.sign(F, C, L1 + 4.47, 'DODGE HALL', { h: 0.3, color: '#2e2820', font: 'Georgia, "Times New Roman", serif', weight: 'normal', spacing: 0.16, d: 0.13 });
  K.sign(F, C, L1 + 3.25, '324', { h: 0.14, color: '#ece6d4', font: 'Helvetica, Arial, sans-serif', weight: 'bold', d: -depth + 0.02 });

  // --- side doors (opening 1.75 x 3.15, surround 2.45 wide, cap to L1+3.8)
  for (const c of [C - GAP, C + GAP]) {
    const w = 1.75, h = 3.15;
    m.opening(i, c - w / 2, c + w / 2, L1, L1 + h, { depth: 0.3, reveal: lime });
    for (const [a, b] of [[c - w / 2, c - 0.45], [c - 0.45, c + 0.45], [c + 0.45, c + w / 2]]) for (const [y0, y1] of [[L1, L1 + 1.15], [L1 + 1.15, L1 + 2.3], [L1 + 2.3, L1 + h]]) K.glass(F, a, b, y0, y1, -0.3, 'whiteB1x2', true);
    K.box(dark, F, c - 0.37, c + 0.37, L1 + 1.0, L1 + 1.05, -0.3, -0.25);
    frameBox(lb, F, c - w / 2 - 0.35, c - w / 2, L1, L1 + h, -0.01, 0.1);
    frameBox(lb, F, c + w / 2, c + w / 2 + 0.35, L1, L1 + h, -0.01, 0.1);
    frameBox(lb, F, c - w / 2 - 0.35, c + w / 2 + 0.35, L1 + h, L1 + 3.65, -0.01, 0.1);
    frameBox(lb, F, c - w / 2 - 0.42, c + w / 2 + 0.42, L1 + 3.65, L1 + 3.8, -0.01, 0.16);
  }

  // --- double-arm wall lanterns between the doors
  for (const s of [C - 2.88, C + 2.88]) lantern2(K, F, s, L1 + 2.6, dark, lamp);

  // --- landing + 7 granite steps (8 risers), 16.2 m wide
  const half = 7.3, LAND = 1.6, RISE = 0.159, RUN = 0.33, N = 10;
  const s0 = C - half, s1 = C + half, gb = K.bk(granite);
  frameBox(gb, F, s0, s1, 0, L1, 0, LAND, { bottom: false });
  for (let j = 1; j <= N; j++) frameBox(gb, F, s0, s1, 0, L1 - j * RISE, LAND + (j - 1) * RUN, LAND + j * RUN, { bottom: false });
  const dEnd = LAND + N * RUN;
  const quad = (a, b, d0, d1) => [F.P(a, 0, d0), F.P(b, 0, d0), F.P(b, 0, d1), F.P(a, 0, d1)].map((p) => [p[0], p[2]]);
  ctx.walkable.addFn(quad(s0, s1, 0, dEnd + 0.05), (x, z) => {
    const d = (x - F.a[0]) * F.n[0] + (z - F.a[1]) * F.n[1];
    if (d <= LAND) return L1;
    return Math.max(G, L1 - Math.ceil((d - LAND) / RUN) * RISE);
  });
  // cheek blocks (limestone): tall along the landing, lower toward the plaza
  for (const [a, b] of [[s0 - 1.3, s0], [s1, s1 + 1.3]]) {
    frameBox(lb, F, a, b, 0, L1 + 0.6, 0, 2.4, { bottom: false });
    frameBox(lb, F, a - 0.04, b + 0.04, L1 + 0.6, L1 + 0.7, -0.01, 2.44, { bottom: false });
    frameBox(lb, F, a, b, 0, G + 0.85, 2.4, dEnd + 0.2, { bottom: false });
    ctx.colliders.addPolygon(quad(a, b, 0, 2.4), 0, L1 + 0.7);
    ctx.colliders.addPolygon(quad(a, b, 2.4, dEnd + 0.2), 0, G + 0.85);
  }
  // handrails at the third points: posts + sloped pipe
  const bk = K.bk(dark);
  for (const off of [-3.4, 3.4]) {
    const s = C + off, dA = LAND - 0.2, dB = dEnd - 0.1, yA = L1 + 0.9, yB = G + RISE + 0.9;
    bk.add(bar(F, s, dA, yA, dB, yB, 0.05));
    for (const [d, y0, y1] of [[dA, L1, yA], [dB, G + RISE, yB]]) {
      const p = F.P(s, 0, d);
      const g = new THREE.CylinderGeometry(0.025, 0.025, y1 - y0, 6); g.translate(p[0], (y0 + y1) / 2, p[2]); bk.add(g);
    }
  }
}

/** black double-arm wall lantern (Commons "Dodge Hall at NEU"): wall plate, scroll arm, two lantern heads.
 *  Parts are listed at unit size and scaled by k about (s, y, wall). */
function lantern2(K, F, s, y, frameMat, glassMat, k = 1.3) {
  const B = (m, a, b, y0, y1, d0, d1) => K.box(m, F, s + a * k, s + b * k, y + y0 * k, y + y1 * k, d0 * k, d1 * k);
  B(frameMat, -0.07, 0.07, -0.1, 0.55, 0, 0.05);            // wall plate
  B(frameMat, -0.04, 0.04, 0.12, 0.2, 0, 0.42);             // arm out
  B(frameMat, -0.42, 0.42, 0.12, 0.2, 0.34, 0.42);          // cross arm
  for (const o of [-0.38, 0.38]) {
    B(frameMat, o - 0.03, o + 0.03, 0.2, 0.4, 0.35, 0.41);  // riser
    B(frameMat, o - 0.12, o + 0.12, 0.4, 0.46, 0.26, 0.5);  // base
    B(glassMat, o - 0.1, o + 0.1, 0.46, 0.86, 0.28, 0.48);  // glass
    B(frameMat, o - 0.14, o + 0.14, 0.86, 0.93, 0.24, 0.52); // cap
    B(frameMat, o - 0.08, o + 0.08, 0.93, 1.03, 0.3, 0.46); // roof
    B(frameMat, o - 0.02, o + 0.02, 1.03, 1.16, 0.36, 0.4); // finial
  }
}

/** black picket fence along frame F (areaway), d out from the wall */
function fence(ctx, K, F, s0, s1, d, mat) {
  const bk = K.bk(mat), H = G + 1.1;
  frameBox(bk, F, s0, s1, H - 0.05, H, d - 0.02, d + 0.02);
  frameBox(bk, F, s0, s1, G + 0.1, G + 0.14, d - 0.02, d + 0.02);
  for (let s = s0; s <= s1 + 1e-6; s += 0.14) frameBox(bk, F, s - 0.01, s + 0.01, G, H, d - 0.01, d + 0.01, { top: false, bottom: false });
  for (let s = s0; s <= s1 + 1e-6; s += 2.4) frameBox(bk, F, s - 0.03, s + 0.03, G, H + 0.06, d - 0.03, d + 0.03, { bottom: false });
  const a = F.P(s0, 0, d), b = F.P(s1, 0, d);
  ctx.colliders.addPolyline([[a[0], a[2]], [b[0], b[2]]], 0, H);
}

/** thin square bar in edge frame F from (d0,y0) to (d1,y1) at s */
function bar(F, s, d0, y0, d1, y1, r) {
  const dd = d1 - d0, dy = y1 - y0, L = Math.hypot(dd, dy);
  const g = new THREE.BoxGeometry(r, r, L);
  g.rotateX(-Math.atan2(dy, dd));
  g.rotateY(F.angle);
  const p = F.P(s, (y0 + y1) / 2, (d0 + d1) / 2);
  g.translate(p[0], p[1], p[2]);
  return g;
}
