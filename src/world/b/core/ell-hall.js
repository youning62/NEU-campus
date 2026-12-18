// Ell Hall (1947), 346 Huntington Ave — north front on Krentzman Quad. Round-2 1:1 module (core region).
// Spec & measurements: research/buildings/ell-hall/spec.md (bay widths/heights measured on Commons photo 00,
// scale 46.44 m / 850 px; heights from BPDA BOS-O6UAA-N726P-QWOHX).  Only OSM w88150272 is modelled here:
// Blackman Auditorium (attached, south) and Curry Student Center are other agents' buildings.
import * as THREE from 'three';
import { Kit, nightLit, offsetPoly, frameBox } from './_kit/index.js';

export const meta = {
  name: 'Ell Hall', zh: '埃尔楼', region: 'core',
  sources: [
    'commons:File:Ell Hall - Northeastern University (54953357542).jpg',
    'commons:File:Ell Hall, Northeastern University, aerial view from the northwest, Boston, 2026-12-01.jpg',
    'commons:File:Ell Hall, Northeastern University.jpg',
    'commons:File:NEU Ell Hall.jpg',
    'mapillary:2401652343704737', 'mapillary:1458952498926278', 'mapillary:1217269238691616',
    'bpda:BOS-O6UAA-N726P-QWOHX',
  ],
};
export const replaces = ['w88150272'];

const G = 0.15;            // plaza / sidewalk top
const TER = G + 1.6;       // entrance terrace / main floor level
const TOP = 19.5;          // cornice top = main roof (BPDA 19.5-20.0)
const ATTIC = 22.3;        // attic parapet top (BPDA 22.1-22.5)
const POLY = [[67.4, 2.3], [108.3, -19.7], [117.8, -1.2], [76.6, 21.1]];

// strip glazing rows: floor lines ~4.4 / 8.3 / 12.3 m (photo 00); the 0.2 m gaps become light-grey metal transom bands.
// Panes: 2 lights wide, ~0.75-0.8 m high (18 rows over the 14.3 m strip on refs/00) -> steelL2x5 per upper floor.
const ROWS_UP = [[8.4, 12.2, 'steelB2x5'], [12.4, 16.6, 'steelB2x5']];
const ROWS = [[2.5, 4.3, 'steelB2x2'], [4.5, 8.2, 'steelB2x5'], ...ROWS_UP];
const STRIP_Y0 = 2.5, STRIP_Y1 = 16.8;
const GAPS = (rows, y0, y1, mat) => { const out = []; let y = y0; for (const [a, b] of rows) { if (a - y > 0.01) out.push([y, a, mat]); y = b; } if (y1 - y > 0.01) out.push([y, y1, mat]); return out; };

export async function build(ctx) {
  const K = new Kit(ctx, 'ell-hall');
  const brick = K.brick('#c8c7c2', { mortar: '#d6d5d0', vary: 0.1 });
  const stone = K.stone('#bdbab2', { bw: 1.2, bh: 0.4 });
  const light = K.metal('#9ea3a6', { rough: 0.55, metalness: 0.35 });   // strip transoms/spandrels + rooftop AHU casings
  const dark = K.metal('#2f3843', { rough: 0.55, metalness: 0.45 });
  const roofM = K.roofMat('#cfcfca');
  const rust = K.metal('#8c4a2c', { rough: 0.6, metalness: 0.25 });     // bronze door frames, lobby mahogany panelling, copper rooftop units
  const lampMat = new THREE.MeshStandardMaterial({ name: 'ell-hall-lantern', color: '#d9cfb4', emissive: '#ffd08a', emissiveIntensity: 0, roughness: 0.3 });
  nightLit(lampMat, 2.2, 0.05);
  const lamp = K.reg(lampMat, { shadow: false });
  const doorGlass = K.reg(new THREE.MeshStandardMaterial({ name: 'ell-hall-door-glass', color: '#1c2226', transparent: true, opacity: 0.42, roughness: 0.04, metalness: 0.6, depthWrite: false }), { shadow: false });
  // lobby finish (light plaster/limestone): slightly self-lit so the vestibule reads through the glass by day, brighter at night
  const lobbyMat = new THREE.MeshStandardMaterial({ name: 'ell-hall-lobby', color: '#e6e0d2', emissive: '#fff1d8', emissiveIntensity: 0.3, roughness: 0.8 });
  nightLit(lobbyMat, 0.45, 0.3);
  const lobby = K.reg(lobbyMat, { shadow: false });

  // ------------------------------------------------------------------ main block
  const m = K.mass(POLY, { y0: 0, y1: TOP, wall: brick, collide: false });   // collider with the lobby notch: vestibule()
  const iN = m.edgeNear(87.85, -8.7), iW = m.edgeNear(72.0, 11.7), iE = m.edgeNear(113.05, -10.45), iS = m.edgeNear(97, 10);
  const FN = m.F[iN];
  const MID = FN.L / 2;                       // 23.22
  const PITCH = 3.85, SW = 2.7;               // strip 2.70 + pier 1.15; corner piers 2.62
  const cK = (k) => MID + (k - 5) * PITCH;    // strip centres k = 0..10 (k 4..6 = entrance bays)
  const SILL = { mat: stone, h: 0.14, d: 0.08, ext: 0.05 };

  // ---- north front: 11 pier-and-strip bays
  for (let k = 0; k < 11; k++) {
    const c = cK(k), s0 = c - SW / 2, s1 = c + SW / 2;
    if (k >= 4 && k <= 6) {
      // entrance bay: dark slate panel (TER..6.6 m) around a real glass bronze double door + transom; glazing above
      const panes = [[6.8, 8.2, 'steelB2x2'], ...ROWS_UP];
      m.opening(iN, s0, s1, TER, STRIP_Y1, { depth: 0.3, panes, spandrels: GAPS(panes, 6.6, STRIP_Y1, light), litPer: true });
      const dw = 1.7, dh = 3.2, d0 = -0.32, d1 = -0.29, l = c - dw / 2 - 0.06, r = c + dw / 2 + 0.06;
      const pb = K.bk(dark);
      frameBox(pb, FN, s0, l, TER, 6.6, d0, d1); frameBox(pb, FN, r, s1, TER, 6.6, d0, d1); frameBox(pb, FN, l, r, TER + dh + 0.06, 6.6, d0, d1);
      // transparent glass leaves + transom, thin bronze frames (jambs, head, meeting stile, transom bar, rails, push bars)
      const gb = K.bk(doorGlass);
      gb.quad(FN.P(c - dw / 2, TER, -0.3), FN.P(c + dw / 2, TER, -0.3), FN.P(c + dw / 2, TER + 2.45, -0.3), FN.P(c - dw / 2, TER + 2.45, -0.3), FN.N);
      K.glass(FN, c - dw / 2, c + dw / 2, TER + 2.55, TER + dh, -0.3, 'bronze2x1', false);   // dark reflective transom band
      const fb = K.bk(rust), fd0 = -0.34, fd1 = -0.25;
      frameBox(fb, FN, l, c - dw / 2, TER, TER + dh + 0.06, fd0, fd1); frameBox(fb, FN, c + dw / 2, r, TER, TER + dh + 0.06, fd0, fd1);
      frameBox(fb, FN, c - dw / 2, c + dw / 2, TER + dh, TER + dh + 0.06, fd0, fd1);
      frameBox(fb, FN, c - 0.035, c + 0.035, TER, TER + 2.5, fd0, fd1);
      frameBox(fb, FN, c - dw / 2, c + dw / 2, TER + 2.45, TER + 2.55, fd0, fd1);
      frameBox(fb, FN, c - dw / 2, c + dw / 2, TER, TER + 0.2, fd0, fd1);
      frameBox(fb, FN, c - dw / 2 + 0.12, c + dw / 2 - 0.12, TER + 1.0, TER + 1.04, -0.25, -0.2);
      frameBox(fb, FN, c - 0.02, c + 0.02, TER + 2.55, TER + dh, fd0, fd1);
      if (k === 5) {
        // small bronze plaque "ELL HALL" on the centre entrance panel (refs/00, 02)
        K.box(rust, FN, c - 0.6, c + 0.6, 5.38, 5.72, -0.3, -0.26);
        K.sign(FN, c, 5.55, 'ELL HALL', { h: 0.2, color: '#e6d49a', font: 'Georgia, serif', weight: 'normal', spacing: 0.25, d: -0.255 });
        K.sign(FN, c, TER + 2.9, '346', { h: 0.16, color: '#d9c48a', font: 'Georgia, serif', weight: 'normal', d: -0.29 });
      }
    } else {
      m.strip(iN, s0, s1, STRIP_Y0, STRIP_Y1, ROWS, { spandrel: light, depth: 0.3, sill: SILL });
      // basement window under the strip
      m.opening(iN, c - 0.7, c + 0.7, 0.6, 1.6, { type: 'steelB2x2', depth: 0.2, sill: { mat: stone, h: 0.08, d: 0.05 } });
    }
  }
  // frieze lettering (incised capitals), one sign with the wide word gap of the original
  K.sign(FN, MID + 0.15, 18.0, 'NORTHEASTERN   UNIVERSITY', { h: 0.95, color: '#2c2f33', font: 'Georgia, "Times New Roman", serif', weight: 'normal', spacing: 0.25, d: 0.012 });

  // wall lanterns on the 4 piers flanking the entrance bays
  for (let k = 3; k <= 6; k++) lantern(K, FN, cK(k) + PITCH / 2, 5.0, dark, lamp);

  // ---- entrance terrace, steps, cheek blocks, rails
  entranceSteps(ctx, K, FN, MID, stone, dark);

  // ---- end facades: plain 5.2 m brick at the north (front) corner, then 4 strips 2.4 m at 3.8 m pitch.
  // East confirmed by Mapillary 1217269238691616 (2019, from the Forsyth St lane); west by Commons aerial 01.
  for (const i of [iW, iE]) {
    const F = m.F[i];
    const fromNorth = i === iW ? (s) => s : (s) => F.L - s;   // west: a = N end; east: a = S end
    for (const sn of [6.4, 10.2, 14.0, 17.8]) {
      const c = fromNorth(sn);
      m.strip(i, c - 1.2, c + 1.2, STRIP_Y0, STRIP_Y1, ROWS, { spandrel: light, depth: 0.35, sill: SILL });
    }
  }
  // ---- south (above Blackman Auditorium's roof): top-floor strips on the front bay rhythm (unverified)
  {
    const F = m.F[iS];
    for (let k = 0; k < 11; k++) {
      const c = F.L / 2 + (k - 5) * PITCH;
      m.strip(iS, c - SW / 2, c + SW / 2, 12.4, STRIP_Y1, [ROWS_UP[1]], { spandrel: light, depth: 0.25 });
    }
  }

  // ---- cornice, main roof
  m.cornice(18.9, [[0.15, 0.15]], stone);
  m.cornice(19.05, [[0.33, 0.45]], dark);          // dark fascia line (photos)
  m.cornice(19.38, [[0.12, 0.47]], stone);         // light stone cap
  m.roof({ parapet: 0, mat: roofM });

  // ------------------------------------------------------------------ attic: brick ring set back 4.0 m (BPDA ring 4.1 m,
  // Esri 3.4 m, aerial 01), top 22.3 m (BPDA) with a light stone top band + coping; roof inside at ~20.1 m
  const SB = 4.0;
  const inner = offsetPoly(m.poly, -SB);
  const at = K.mass(inner, { y0: TOP, y1: ATTIC, wall: brick, collide: false });
  at.zone(ATTIC - 0.4, ATTIC, stone);
  at.roof({ parapet: 2.2, inset: 0.3, mat: roofM, coping: { mat: stone, h: 0.1, d: 0.06 } });
  const yIn = ATTIC - 2.2;

  // rooftop (aerial 01 / Esri): bulkhead penthouse in the attic's east-rear corner, long grey AHU at the rear centre-east,
  // copper/orange units & ducts in front of it, small dark units to the west, flagpole mid-depth at the centre.
  const dR = -(20.8 - SB);                     // attic rear wall (outer face) in front-frame depth
  K.prism(brick, [P(FN, SB + 0.3, dR + 0.3), P(FN, SB + 7.0, dR + 0.3), P(FN, SB + 7.0, dR + 5.0), P(FN, SB + 0.3, dR + 5.0)], yIn, 24.6, { topMat: roofM });
  K.box(stone, FN, SB + 0.25, SB + 7.05, 24.6, 24.72, dR + 0.25, dR + 5.05);
  K.box(dark, FN, SB + 4.5, SB + 6.0, 24.72, 25.4, dR + 1.0, dR + 2.0);                 // small unit on the bulkhead
  K.box(light, FN, 13.0, 23.5, yIn, yIn + 2.3, dR + 1.2, dR + 3.7);                      // long AHU
  K.box(light, FN, 11.2, 13.0, yIn, yIn + 2.6, dR + 1.2, dR + 3.7);                      // fan section
  for (let q = 0; q < 6; q++) K.box(dark, FN, 13.6 + q * 1.65, 13.68 + q * 1.65, yIn + 0.1, yIn + 2.25, dR + 3.7, dR + 3.74);   // casing ribs
  for (const [s0, s1, d0, d1, h] of [[14.0, 16.4, -11.5, -9.6, 0.9], [16.8, 18.6, -12.2, -10.4, 1.1], [19.2, 22.8, -10.6, -9.2, 0.8],
    [23.4, 25.6, -12.0, -10.2, 1.0], [26.2, 28.4, -11.4, -9.8, 0.9], [15.0, 26.5, -12.9, -12.3, 0.45]]) K.box(rust, FN, s0, s1, yIn, yIn + h, d0, d1);
  K.box(dark, FN, 29.0, 31.4, yIn, yIn + 1.4, -11.8, -9.6);
  K.box(dark, FN, 31.8, 33.0, yIn, yIn + 0.9, -9.6, -8.4);
  const fp = FN.P(MID + 0.4, 0, -9.0);
  K.cyl(light, fp[0], fp[2], 0.08, yIn, 30.5 - yIn, 8, 0.045);
  K.cyl(light, fp[0], fp[2], 0.1, 30.5, 0.12, 8);
  flag(K, FN, MID + 0.4, -9.0, 30.35);

  // ------------------------------------------------------------------ colliders, label, finish
  vestibule(ctx, K, m, FN, MID, cK, { stone, dark, lobby, lamp, rust });
  K.collide();
  const tv = FN.P(MID, 0, 36);
  K.label({ name: 'Ell Hall', zh: '埃尔楼', teleport: { x: tv[0], z: tv[2], yaw: 208.3 } });
  K.finish();
}

const P = (F, s, d) => { const p = F.P(s, 0, d); return [p[0], p[2]]; };

/** black wall lantern on a pier: bracket, frame, lit glass, cap */
function lantern(K, F, s, y, frameMat, glassMat) {
  K.box(frameMat, F, s - 0.04, s + 0.04, y + 0.25, y + 0.31, 0, 0.36);          // bracket arm
  K.box(frameMat, F, s - 0.07, s + 0.07, y - 0.05, y + 0.32, 0, 0.04);           // wall plate
  K.box(glassMat, F, s - 0.12, s + 0.12, y - 0.2, y + 0.22, 0.24, 0.48);         // glass body
  K.box(frameMat, F, s - 0.15, s + 0.15, y + 0.22, y + 0.3, 0.21, 0.51);         // cap
  K.box(frameMat, F, s - 0.09, s + 0.09, y + 0.3, y + 0.42, 0.27, 0.45);         // roof
  K.box(frameMat, F, s - 0.14, s + 0.14, y - 0.26, y - 0.2, 0.22, 0.5);          // base
  K.box(frameMat, F, s - 0.04, s + 0.04, y - 0.38, y - 0.26, 0.32, 0.4);         // finial
}

/** granite terrace + 9 steps + two-tier cheek blocks + 3 handrails, walkable */
function entranceSteps(ctx, K, F, mid, stone, rail) {
  const half = 5.5, LAND = 2.6, RISE = 0.16, RUN = 0.35, N = 9;
  const s0 = mid - half, s1 = mid + half;
  frameBox(K.bk(stone), F, s0, s1, 0, TER, 0, LAND, { bottom: false });
  for (let j = 1; j <= N; j++) frameBox(K.bk(stone), F, s0, s1, 0, TER - j * RISE, LAND + (j - 1) * RUN, LAND + j * RUN, { bottom: false });
  const dEnd = LAND + N * RUN;
  const quad = (a, b, d0, d1) => [F.P(a, 0, d0), F.P(b, 0, d0), F.P(b, 0, d1), F.P(a, 0, d1)].map((p) => [p[0], p[2]]);
  ctx.walkable.addFn(quad(s0, s1, 0, dEnd + 0.05), (x, z) => {
    const d = (x - F.a[0]) * F.n[0] + (z - F.a[1]) * F.n[1];
    if (d <= LAND) return TER;
    return Math.max(G, TER - Math.ceil((d - LAND) / RUN) * RISE);
  });
  // cheek blocks (rear tall block along the landing + lower front block), 1.1 m wide
  for (const [a, b] of [[s0 - 1.1, s0], [s1, s1 + 1.1]]) {
    frameBox(K.bk(stone), F, a, b, 0, TER + 0.85, 0, 3.4, { bottom: false });
    frameBox(K.bk(stone), F, a + 0.05, b - 0.05, TER + 0.85, TER + 0.95, -0.02, 3.45, { bottom: false });
    frameBox(K.bk(stone), F, a, b, 0, G + 0.95, 3.4, dEnd + 0.4, { bottom: false });
    ctx.colliders.addPolygon(quad(a, b, 0, 3.4), 0, TER + 0.95);
    ctx.colliders.addPolygon(quad(a, b, 3.4, dEnd + 0.4), 0, G + 0.95);
  }
  // handrails: pipe rails down the stair (posts at both ends)
  const bk = K.bk(rail);
  for (const off of [-3.7, 0, 3.7]) {
    const s = mid + off, dA = LAND - 0.3, dB = dEnd - 0.1;
    const yA = TER + 0.9, yB = G + 0.9 + RISE;
    bk.add(bar(F, s, dA, yA, dB, yB, 0.05));
    bk.add(bar(F, s, dA - 0.9, yA, dA, yA, 0.05));
    for (const [d, y0, y1] of [[dA - 0.9, TER, yA], [dA + 0.15, TER, yA], [dB, G + RISE * 0.0, yB]]) {
      const p = F.P(s, 0, d);
      const g = new THREE.CylinderGeometry(0.025, 0.025, y1 - y0, 6); g.translate(p[0], (y0 + y1) / 2, p[2]); bk.add(g);
    }
  }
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

/** US flag hanging from the pole, parallel to the front (canvas texture, both sides) */
function flag(K, F, s, d, yTop) {
  const tex = (() => {
    const c = document.createElement('canvas'); c.width = 190; c.height = 100;
    const g = c.getContext('2d');
    for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f2f2f2' : '#b22234'; g.fillRect(0, i * 100 / 13, 190, 100 / 13 + 0.5); }
    g.fillStyle = '#3c3b6e'; g.fillRect(0, 0, 76, 54);
    g.fillStyle = '#fff';
    for (let r = 0; r < 9; r++) for (let k = 0; k < (r % 2 ? 5 : 6); k++) g.fillRect(4 + k * 12.5 + (r % 2 ? 6 : 0), 3 + r * 5.6, 2, 2);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const mat = new THREE.MeshStandardMaterial({ name: 'ell-hall-flag', map: tex, side: THREE.DoubleSide, roughness: 0.8 });
  const key = K.reg(mat, { shadow: false });
  const W = 2.6, H = 1.37, y0 = yTop - H;
  // flies toward -s (left as seen from the quad, as in the photos), slight wave
  const segs = 6, bk = K.bk(key);
  for (let i = 0; i < segs; i++) {
    const a = s - W * i / segs, b = s - W * (i + 1) / segs;
    const wa = Math.sin(i * 1.3) * 0.12, wb = Math.sin((i + 1) * 1.3) * 0.12;
    const u0 = i / segs, u1 = (i + 1) / segs;
    bk.quad(F.P(a, y0, d + wa), F.P(b, y0, d + wb), F.P(b, yTop, d + wb), F.P(a, yTop, d + wa), F.N, [[u0, 0], [u1, 0], [u1, 1], [u0, 1]]);
  }
}

/**
 * Entrance vestibule behind the three centre doors (King Husky statue stands here at ~(91.4,-2.1), d = -7.5 in the
 * front frame): 12 m wide (s = MID +- 6), 10 m deep, floor at TER, ceiling 6.4 m with downlights, back wall with steps
 * and doors up toward Blackman Auditorium. Building collider = footprint with a notch for the vestibule; the front
 * wall between the doors stays solid.
 */
function vestibule(ctx, K, m, F, MID, cK, { stone, dark, lobby, lamp, rust }) {
  const S0 = MID - 6, S1 = MID + 6, DB = -10, DF = -0.32, YC = 6.4, W = 1.7, DH = 3.2;
  const lb = K.bk(lobby), IN = [-F.N[0], 0, -F.N[2]], TT = F.T, TN = [-F.T[0], 0, -F.T[2]];
  const q = (bk, a, b, c, d, n) => bk.quad(a, b, c, d, n);
  // floor, ceiling
  K.slab(lobby, [P(F, S0, DF), P(F, S1, DF), P(F, S1, DB), P(F, S0, DB)], TER);   // warm wood-tone/terrazzo floor
  K.slab(lobby, [P(F, S0, DF), P(F, S1, DF), P(F, S1, DB), P(F, S0, DB)], YC, { down: true });
  // side walls (facing inward) and back wall (facing the doors)
  q(lb, F.P(S0, TER, DF), F.P(S0, TER, DB), F.P(S0, YC, DB), F.P(S0, YC, DF), TT);
  q(lb, F.P(S1, TER, DF), F.P(S1, TER, DB), F.P(S1, YC, DB), F.P(S1, YC, DF), TN);
  q(lb, F.P(S0, TER, DB), F.P(S1, TER, DB), F.P(S1, YC, DB), F.P(S0, YC, DB), F.N);
  // inner face of the front wall with the three door holes
  const xs = [S0]; for (const k of [4, 5, 6]) xs.push(cK(k) - W / 2 - 0.06, cK(k) + W / 2 + 0.06); xs.push(S1);
  for (let i = 0; i < xs.length; i += 2) q(lb, F.P(xs[i], TER, DF), F.P(xs[i + 1], TER, DF), F.P(xs[i + 1], YC, DF), F.P(xs[i], YC, DF), IN);
  for (let i = 1; i < xs.length - 1; i += 2) q(lb, F.P(xs[i], TER + DH + 0.06, DF), F.P(xs[i + 1], TER + DH + 0.06, DF), F.P(xs[i + 1], YC, DF), F.P(xs[i], YC, DF), IN);
  // back: 5 steps up to a landing, three dark double doors (toward Blackman), with a lit transom band
  const RISE = 0.16, RUN = 0.3;
  for (let j = 1; j <= 5; j++) frameBox(K.bk(stone), F, MID - 3.5, MID + 3.5, TER, TER + j * RISE, DB, DB + 1.8 - (j - 1) * RUN, { bottom: false, back: false });
  const yL = TER + 5 * RISE;
  // mahogany panelling on the back wall (full width, to 4.9 m) and wainscot on the side walls; dark marble base band
  K.box(rust, F, S0, S1, yL, TER + 4.9, DB, DB + 0.06);
  K.box(rust, F, S0, MID - 3.5, TER, yL, DB, DB + 0.06); K.box(rust, F, MID + 3.5, S1, TER, yL, DB, DB + 0.06);
  for (const [sa, sb] of [[S0, S0 + 0.05], [S1 - 0.05, S1]]) K.box(rust, F, sa, sb, TER, TER + 3.0, DB, DF);
  K.box(dark, F, MID - 3.6, MID + 3.6, TER, TER + 0.12, DB + 1.8, DB + 1.84);
  for (const sx of [MID - 6, MID + 3.5]) K.box(dark, F, sx, sx + 2.5, TER, TER + 0.2, DB, DB + 0.08);
  for (const o of [-2.2, 0, 2.2]) {
    K.glass(F, MID + o - 0.8, MID + o + 0.8, yL, yL + 2.6, DB + 0.07, 'doorBronze2', false);
    K.box(lamp, F, MID + o - 0.8, MID + o + 0.8, yL + 0.05, yL + 0.4, DB + 0.07, DB + 0.09);          // brass kick plates
    K.box(lamp, F, MID + o - 0.75, MID + o + 0.75, yL + 1.0, yL + 1.04, DB + 0.09, DB + 0.13);         // brass push rails
  }
  for (const o of [-1.1, 1.1]) {
    const sx = MID + o, pa = F.P(sx, 0, DB + 0.3), pb = F.P(sx, 0, DB + 2.0);
    const bk = K.bk(lamp), g = new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6), g2 = g.clone();
    g.translate(pa[0], yL + 0.5, pa[2]); g2.translate(pb[0], TER + 0.5, pb[2]); bk.add(g); bk.add(g2);
    bk.add(bar(F, sx, DB + 0.3, yL + 1.0, DB + 2.0, TER + 1.0, 0.05));
  }
  ctx.walkable.addFn([P(F, MID - 3.5, DB), P(F, MID + 3.5, DB), P(F, MID + 3.5, DB + 1.8), P(F, MID - 3.5, DB + 1.8)], (x, z) => {
    const d = (x - F.a[0]) * F.n[0] + (z - F.a[1]) * F.n[1];
    return TER + Math.min(5, Math.max(1, Math.ceil((DB + 1.8 - d) / RUN))) * RISE;
  });
  // downlights: 3 x 3 grid
  for (const s of [MID - 4, MID, MID + 4]) for (const d of [-2.5, -5.5, -8.0]) K.box(lamp, F, s - 0.18, s + 0.18, YC - 0.03, YC, d - 0.18, d + 0.18);
  ctx.walkable.addFlat([P(F, S0, 0.05), P(F, S1, 0.05), P(F, S1, DB), P(F, S0, DB)], TER);
  // colliders: footprint with the vestibule notch (edges only), plus the front-wall piers between the doors
  const poly = m.poly, iN = m.F.indexOf(F), a = poly[iN], b = poly[(iN + 1) % poly.length];
  const ring = [];
  for (let i = 0; i < poly.length; i++) {
    const pt = poly[(iN + 1 + i) % poly.length]; ring.push(pt);
  }
  // ring starts at b (end of front edge) and ends at a (start of front edge); insert the notch between a and b
  ring.push(P(F, S0, 0), P(F, S0, DB), P(F, S1, DB), P(F, S1, 0));
  void a; void b;
  ctx.colliders.addPolygon(ring, 0, TOP);
  for (let i = 0; i < xs.length; i += 2) ctx.colliders.addPolygon([P(F, xs[i], 0.02), P(F, xs[i + 1], 0.02), P(F, xs[i + 1], DF), P(F, xs[i], DF)], 0, TOP);
}
