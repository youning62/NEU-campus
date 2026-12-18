// 270–280 Huntington Ave — 7-storey buff-brick apartment house (c. 1900s) on the south side of Huntington Ave between
// the public alley (opposite NEC 33 Gainsborough) and the Huntington Avenue Theatre. Front faces NNW (Huntington).
// Ground storey: cream stone piers + cornice; arched residential entry, two black-awning shops, a vacant unit and
// five Chase bays with blue awnings (CHASE lettering on two, main bank entrance "270-280"), the corner unit
// wrapping into the alley side. Upper storeys (6 x 3.1 m): four shallow canted bays (single window per face) rising
// to stepped gables with urn finials, flat sections with triple windows and stone balconettes on alternate floors,
// string course under the top floor, cornice + parapet. "264" bay at the NE end (theatre entrance passage): stone
// front with a dark lit passage, blue glazed box above, 14.4 m. Roof (Esri/BPDA): light membrane, rows of small
// rooftop units, tan penthouse, dark mechanical cluster + stair penthouse at the NE end.
// Research: research/buildings/huntington-270-280/ (spec.md, spec.json, compare-*.png).
import * as THREE from 'three';
import { eastKit, edgeFrame, P3, yawTo, holedWall, balustrade } from './_kit/index.js';
import { awning } from './_kit/storefront.js';

export const meta = {
  name: '270–280 Huntington Ave', zh: '亨廷顿大道270–280号', region: 'east',
  sources: [
    'mapillary:1492022836192396', 'mapillary:1173477528696155', 'mapillary:28421551614184960', 'mapillary:1648784290268751',
    'mapillary:1788733404663902', 'mapillary:1479465895726217', 'mapillary:2215995539293851', 'mapillary:1843625086975744',
    'mapillary:1169215265639478', 'bpda:BOS-IDM03-DZM1P-74XMW', 'bpda:BOS-V8FPV-7UK12-DFA55', 'esri:aerial (reference only)',
  ],
};
export const replaces = ['w29650810'];

// ---- measured layout (front frame: u from the NE end a=(280.5,-223.3) toward the alley, d outward; OSM line = bay fronts)
const M0 = 1.9;           // NE wall of the main block (the 264 bay fills u -1.42..M0)
const GF = 6.6;           // top of ground-storey cornice = base of floor 1
const FH = 3.15;           // upper floor pitch
const SILL = 0.65, WIN_H = 1.8;
const ROOF = 25.3, CORN0 = 25.2, CORN1 = 25.9, PAR = 26.5;
const WALL_D = -0.8;      // main upper wall plane (bays project to d = 0)
const GS_D = -0.3;        // ground-storey storefront plane
const BAYS = [[6.4, 10.8], [16.0, 20.4], [25.6, 30.0], [35.2, 39.6]];
const FLATS = [[M0, 6.4, [3, 5]], [10.8, 16.0, [2, 4]], [20.4, 25.6, [2, 4]], [30.0, 35.2, [3, 5]], [39.6, 41.04, null]];
const PIERS = [[M0, 2.9], [4.9, 5.4], [6.8, 7.3], [11.5, 12.0], [16.3, 16.9], [20.8, 21.4], [25.5, 26.1], [30.3, 30.9], [35.1, 35.7], [40.1, 41.04]];
const yb = (k) => GF + (k - 1) * FH; // base of floor k (1..6)

export async function build(ctx) {
  const K = eastKit(ctx);
  const B = K.builder();
  const BRICK = K.mat('brick', '#d6c6a4');      // buff brick (shaded refs #848071–#8b8777, sunlit 2020 ref lighter)
  const TRIM = K.mat('limestone', '#ddd6c4');   // cream stone / cast stone trim, ground-storey piers
  const ROOFM = K.mat('plain', '#d6d4cc');      // light membrane roof
  if (!K.M.glass264) {
    const g = K.tex.glazing(2641, { tint: [104, 146, 200], mull: '#d8dcdf', mw: 1.3, mh: 1.85, lit: 0.6, warm: true });
    K.addMaterial('glass264', new THREE.MeshStandardMaterial({ map: g.map, emissive: 0xffffff, emissiveMap: g.emissive, emissiveIntensity: 0, roughness: 0.08, metalness: 0.45 }), { night: 0.7, shadow: false });
  }
  const P = {
    black: K.paint('#1b1c1e'), white: K.paint('#ecebe6'), navy: K.paint('#2c3c50'), gold: K.paint('#b9ab7c'),
    blue: K.paint('#0d50b4'), awnBlack: K.paint('#202224'), dark: K.paint('#141618'), soffit: K.paint('#ffe2b0'),
    rtu: K.paint('#a6a8a6'), rtuD: K.paint('#6b6e70'), tan: K.paint('#c9b48e'), tanTop: K.paint('#ddd0b4'), mech: K.paint('#55585a'),
    sconce: K.paint('#fff1d0'), chaseBlue: K.paint('#1d6ee6'), plaque: K.paint('#2a2a2a'),
  };

  const osm = K.osm('w29650810');
  const poly = osm ? osm.p : [[266.8, -180.0], [252.6, -193.2], [280.5, -223.3], [294.6, -210.2]];
  const E = edgeFrame([280.5, -223.3], [252.6, -193.2]);          // Huntington front
  const W = (u, d) => { const q = P3(E, u, 0, d); return [q[0], q[2]]; };
  const FR = (u0, d0, u1, d1) => edgeFrame(W(u0, d0), W(u1, d1));  // sub-frame along the front (normal = outward NW)
  const FL = 41.04, DEPTH = 19.3;
  let cellN = 0;
  const cell = () => [0, 5, 10, 15, 3, 6, 9, 12][(cellN++ * 3) % 8];

  // ------------------------------------------------------------------ upper front: flat sections + canted bays
  const faces = []; // {Fr, kind, ...}
  for (const [u0, u1, balc] of FLATS) faces.push({ Fr: FR(u0, WALL_D, u1, WALL_D), kind: 'flat', balc });
  for (const [s0, s1] of BAYS) {
    const k = -WALL_D;
    faces.push({ Fr: FR(s0, WALL_D, s0 + k, 0), kind: 'side' });
    faces.push({ Fr: FR(s0 + k, 0, s1 - k, 0), kind: 'front' });
    faces.push({ Fr: FR(s1 - k, 0, s1, WALL_D), kind: 'side' });
  }
  let uOff = 0;
  for (const f of faces) {
    const Fr = f.Fr, L = Fr.L, holes = [];
    const wins = f.kind === 'flat' ? (L > 3 ? [[L / 2 - 1.7, L / 2 - 0.6], [L / 2 - 0.5, L / 2 + 0.5], [L / 2 + 0.6, L / 2 + 1.7]] : [])
      : f.kind === 'front' ? [[L / 2 - 0.52, L / 2 + 0.52]] : [[L / 2 - 0.28, L / 2 + 0.28]];
    for (let k = 1; k <= 6; k++) for (const [a, b] of wins) holes.push({ u0: a, u1: b, y0: yb(k) + SILL, y1: yb(k) + SILL + WIN_H, glass: 'sash', cell: cell() });
    holedWall(B, BRICK, Fr, uOff, GF, PAR, holes, { reveal: 0.14, revealMat: TRIM });
    uOff += L;
    // sills + lintels (continuous over a triple window)
    if (wins.length) {
      const a = wins[0][0], b = wins[wins.length - 1][1];
      for (let k = 1; k <= 6; k++) {
        const ys = yb(k) + SILL, yh = ys + WIN_H;
        B.boxE(TRIM, Fr, a - 0.1, b + 0.1, ys - 0.1, ys, 0, 0.07, { bottom: false });
        B.boxE(TRIM, Fr, a - 0.14, b + 0.14, yh, yh + 0.3, 0, 0.06, { bottom: false });
        if (wins.length === 3) for (const [, bb] of wins.slice(0, 2)) B.boxE(TRIM, Fr, bb, bb + 0.1, ys, yh, -0.05, 0.03, { top: false, bottom: false }); // stone mullions
      }
    }
    // balconettes under the triple windows (alternate floors), on scroll consoles
    if (f.balc && wins.length === 3) {
      const a = wins[0][0] - 0.25, b = wins[2][1] + 0.25;
      for (const k of f.balc) {
        const y = yb(k) + 0.42;
        B.boxE(TRIM, Fr, a, b, y - 0.16, y, 0, 0.62);
        for (const u of [a + 0.3, (a + b) / 2, b - 0.3]) B.boxE(TRIM, Fr, u - 0.12, u + 0.12, y - 0.55, y - 0.16, 0, 0.45, { top: false });
        balustrade(B, TRIM, Fr, a + 0.05, b - 0.05, y, 0.42, { h: 0.85, sp: 0.34, pier: 1.8 });
      }
    }
    // string courses (base of floor 1 is the ground cornice; under top floor), main cornice, parapet coping
    B.boxE(TRIM, Fr, -0.06, L + 0.06, yb(6) - 0.2, yb(6) + 0.12, 0, 0.12);
    B.boxE(TRIM, Fr, -0.1, L + 0.1, CORN0, CORN0 + 0.22, 0, 0.18);
    B.boxE(TRIM, Fr, -0.25, L + 0.25, CORN0 + 0.22, CORN1 - 0.12, 0, 0.42);
    B.boxE(TRIM, Fr, -0.3, L + 0.3, CORN1 - 0.12, CORN1, 0, 0.52);
    B.boxE(TRIM, Fr, -0.05, L + 0.05, PAR, PAR + 0.14, -0.3, 0.06);
    if (f.kind === 'front') {
      // stepped gable with scrolls + urn finial over each bay
      const c = L / 2;
      B.boxE(BRICK, Fr, c - 1.0, c + 1.0, PAR, 27.0, -0.25, 0, { bottom: false, top: false });
      B.boxE(TRIM, Fr, c - 0.55, c + 0.55, 26.4, 26.95, 0, 0.08, { bottom: false });            // cartouche
      B.boxE(TRIM, Fr, c - 1.1, c + 1.1, 27.0, 27.16, -0.3, 0.08);
      for (const s of [-1, 1]) B.boxE(TRIM, Fr, c + s * 1.25 - 0.22, c + s * 1.25 + 0.22, PAR + 0.14, PAR + 0.6, -0.25, 0.04); // scroll ends
      const [ux, , uz] = P3(Fr, c, 0, -0.12);
      B.lathe(TRIM, ux, uz, [[0.28, 27.16], [0.22, 27.3], [0.12, 27.38], [0.27, 27.6], [0.24, 27.82], [0.08, 27.92], [0.01, 28.0]], 8);
    }
  }
  // canted-bay soffits / corbels and bay roofs (trapezoids)
  for (const [s0, s1] of BAYS) {
    const k = -WALL_D;
    const tr = [W(s0, WALL_D), W(s0 + k, 0), W(s1 - k, 0), W(s1, WALL_D)];
    B.boxE(TRIM, E, s0 - 0.15, s1 + 0.15, 4.95, GF, WALL_D, 0.22);                       // cornice break-out under the bay
    for (const u of [s0 + 0.55, s1 - 0.55]) B.boxE(TRIM, E, u - 0.2, u + 0.2, 4.35, 4.95, GS_D, 0.12, { top: false }); // scroll consoles
    B.flat(ROOFM, tr, PAR - 0.6);
  }

  // ------------------------------------------------------------------ ground storey (storefront plane d = GS_D)
  const G = FR(M0, GS_D, FL, GS_D); // u here = front u - M0
  const g = (u) => u - M0;
  // ground cornice (continuous, front + return on the alley side)
  B.boxE(TRIM, E, M0, FL, 5.2, 5.6, WALL_D, -0.15, { ends: true });
  B.boxE(TRIM, E, M0, FL, 5.6, 5.95, WALL_D, 0.05, { ends: true });
  B.boxE(TRIM, E, 1.15, FL + 0.05, 5.95, GF, WALL_D, 0.12, { ends: true });
  // piers with plinth + console capital
  for (const [a, b] of PIERS) {
    B.boxE(TRIM, G, g(a), g(b), 0, 5.2, 0, 0.25, {});
    B.boxE(TRIM, G, g(a) - 0.04, g(b) + 0.04, 0, 0.45, 0, 0.3, {});
    B.boxE(TRIM, G, g(a) + 0.08, g(b) - 0.08, 4.55, 5.2, 0.25, 0.4, { bottom: true });
  }
  // sign band + head (between piers), shop units
  const band = (a, b, sw, y0 = 4.25, y1 = 5.2) => K.pbox(B, sw, G, g(a), g(b), y0, y1, -0.02, 0.04, { ends: false });
  const glassRun = (a, b, y0, y1, d = -0.18) => {
    const u0 = g(a), u1 = g(b);
    B.quad('shopGlass', P3(G, u0, y0, d), P3(G, u1, y0, d), P3(G, u1, y1, d), P3(G, u0, y1, d), [a / 3, y0 / 3], [b / 3, y0 / 3], [b / 3, y1 / 3], [a / 3, y1 / 3], [G.nx, 0, G.nz]);
  };
  const mull = (u, y0, y1, sw = P.black, w = 0.07) => K.pbox(B, sw, G, g(u) - w / 2, g(u) + w / 2, y0, y1, -0.2, -0.1, { top: false, bottom: false });
  const rail = (a, b, y, sw = P.black, h = 0.08) => K.pbox(B, sw, G, g(a), g(b), y - h / 2, y + h / 2, -0.2, -0.1, { ends: false });
  const door = (a, b, y1, sw = P.black) => { K.pbox(B, sw, G, g(a), g(b), 0.15, y1, -0.2, -0.12, { ends: false }); };

  // U1 (2.9–4.9): arched residential entry (black iron grille gate) in a stone panel
  {
    const hole = { u0: g(3.05), u1: g(4.75), y0: 0, y1: 4.4, arch: true, glass: 'shopGlass', cell: -1 };
    holedWall(B, TRIM, G, 0, 0, 5.2, [hole], { reveal: 0.35, revealMat: TRIM, u0: g(2.9), u1: g(4.9) });
    const yr = 4.4 - 0.85;
    K.pbox(B, P.black, G, g(3.05), g(4.75), 0.15, 0.3, -0.33, -0.28, { ends: false });
    K.pbox(B, P.black, G, g(3.05), g(4.75), yr - 0.05, yr + 0.05, -0.33, -0.28, { ends: false });
    for (let u = 3.15; u < 4.7; u += 0.14) K.pbox(B, P.black, G, g(u) - 0.015, g(u) + 0.015, 0.15, yr + Math.sqrt(Math.max(0, 0.85 ** 2 - (u - 3.9) ** 2)) - 0.02, -0.32, -0.29, { top: false, bottom: false });
  }
  // U2 (5.1–6.6) property office and U3 (7.2–11.5) Fenway Realty: black steep awnings (x264/x_u3 re-projections)
  for (const [a, b, dr] of [[5.4, 6.8, 0.5], [7.3, 11.5, 1.2]]) {
    glassRun(a, b, 0.55, 4.25); rail(a, b, 0.55); rail(a, b, 3.35); mull(a + 0.04, 0.15, 4.25); mull(b - 0.04, 0.15, 4.25);
    door(b - 0.12 - dr, b - 0.12, 2.5, P.dark);
    K.pbox(B, P.black, G, g(a), g(b), 0.15, 0.55, -0.12, -0.04, { ends: false });
    band(a, b, P.awnBlack);
    awning(K, B, G, g(a) + 0.03, g(b) - 0.03, { y: 3.3, h: 1.85, depth: 0.85, color: '#1d1e20', valance: 0.28 });
  }
  {
    const prop = K.sign('Sales Rentals Property Management 617-267-0860', { h: 300, w: 260, draw: (c, x, y, w, h) => {
      c.fillStyle = '#f4f2ec'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '30px Georgia, serif'; ['Sales', 'Rentals', 'Property', 'Management'].forEach((t, i) => c.fillText(t, x + w / 2, y + 40 + i * 46));
      c.font = 'bold 34px Helvetica, Arial, sans-serif'; c.fillText('617-267-0860', x + w / 2, y + h - 36);
    } });
    slantQuad(B, 'sign', G, prop, g(6.1), 1.3, 1.5, 3.3 + 0.28, 5.15, 0.85);
    const fen = K.sign('FENWAY REALTY', { h: 200, w: 520, draw: (c, x, y, w, h) => {
      c.fillStyle = '#c8c86a'; c.beginPath(); c.arc(x + w / 2, y + 52, 40, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1d1e20'; c.font = 'bold 34px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FR', x + w / 2, y + 54);
      c.fillStyle = '#f4f2ec'; c.font = 'bold 50px Georgia, serif'; c.fillText('FENWAY REALTY', x + w / 2, y + 140);
    } });
    slantQuad(B, 'sign', G, fen, g(9.35), 3.2, 1.25, 3.3 + 0.28, 5.15, 0.85);
    const web = K.sign('fenwayrealty.com', { font: '44px Helvetica, Arial, sans-serif', fg: '#f4f2ec', h: 64, pad: 8 });
    K.signAt(B, web, G, g(9.35), 3.34, 0.2, 0.87, false);
    // low black iron fence in front of the two shops
    const fd = 1.25, f0 = 5.3, f1 = 11.6;
    K.pbox(B, P.black, G, g(f0), g(f1), 0.95, 1.0, fd - 0.02, fd + 0.02, {});
    K.pbox(B, P.black, G, g(f0), g(f1), 0.3, 0.34, fd - 0.015, fd + 0.015, {});
    for (let u = f0; u <= f1 + 1e-6; u += 0.16) K.pbox(B, P.black, G, g(u) - 0.012, g(u) + 0.012, 0.15, 0.95, fd - 0.012, fd + 0.012, { top: false, bottom: false });
    for (const u of [f0, 6.9, f1]) K.pbox(B, P.black, G, g(u) - 0.035, g(u) + 0.035, 0.15, 1.08, fd - 0.035, fd + 0.035, {});
  }
  // U4 (12.0–16.3): vacant unit, dark sign band, display window + door at the right
  glassRun(12.0, 16.3, 0.6, 4.25); rail(12.0, 16.3, 0.6); rail(12.0, 16.3, 3.45); mull(12.04, 0.15, 4.25); mull(14.9, 0.6, 4.25); mull(16.26, 0.15, 4.25);
  door(15.0, 16.2, 3.45, P.dark); K.pbox(B, P.black, G, g(12.0), g(15.0), 0.15, 0.6, -0.12, -0.04, { ends: false });
  band(12.0, 16.3, P.dark, 4.0, 5.2);
  // U5–U9 Chase (navy panelled bulkheads with gold trim, black frames, blue awnings)
  const chase = K.sign('CHASE', { h: 96, w: 360, draw: drawChase });
  const chaseUnits = [[16.9, 20.8, true, false], [21.4, 25.5, false, false], [26.1, 30.3, false, false], [30.9, 35.1, true, true], [35.7, 40.1, false, false]];
  for (const [a, b, txt, ent] of chaseUnits) {
    const c = (a + b) / 2;
    glassRun(a, b, 0.85, 4.25);
    K.pbox(B, P.navy, G, g(a), g(b), 0.15, 0.85, -0.12, -0.04, { ends: false });
    for (const [p0, p1] of splitPanels(a, b, ent ? [c - 0.95, c + 0.95] : null)) {
      K.pbox(B, P.gold, G, g(p0) + 0.1, g(p1) - 0.1, 0.27, 0.73, -0.04, -0.035, { ends: false, top: false, bottom: false });
      K.pbox(B, P.navy, G, g(p0) + 0.13, g(p1) - 0.13, 0.3, 0.7, -0.035, -0.03, { ends: false, top: false, bottom: false });
    }
    rail(a, b, 0.85); rail(a, b, 3.4, P.black, 0.1); mull(a + 0.04, 0.15, 4.25); mull(b - 0.04, 0.15, 4.25);
    if (ent) {
      for (const u of [c - 0.95, c, c + 0.95]) mull(u, 0.15, 3.4, P.black, 0.09);
      K.pbox(B, P.dark, G, g(c - 0.9), g(c + 0.9), 0.15, 0.9, -0.2, -0.13, { ends: false });
      const num = K.sign('270-280', { font: 'bold 64px Helvetica, Arial, sans-serif', fg: '#e8dcae', h: 80, pad: 8 });
      K.signAt(B, num, G, g(c), 3.55, 0.22, -0.08, true);
      const lbl = K.sign('CHASE', { font: 'bold 64px Helvetica, Arial, sans-serif', fg: '#f4f4f4', h: 80, pad: 8, letterSpacing: 2 });
      for (const s of [-0.48, 0.48]) K.signAt(B, lbl, G, g(c + s), 1.95, 0.08, -0.08, false);
    } else {
      mull(c, 0.85, 3.4, P.black, 0.07);
    }
    band(a, b, P.dark, 4.25, 5.2);
    awning(K, B, G, g(a) + 0.04, g(b) - 0.04, { y: 3.75, h: 1.4, depth: 0.95, color: '#1456c4', valance: 0.28 });
    if (txt) slantQuad(B, 'signGlow', G, chase, g(c), 2.9, 0.75, 3.75 + 0.28, 5.15, 0.95);
    // wall sconces on the piers either side
    for (const u of [a - 0.3, b + 0.3]) { K.pbox(B, P.sconce, G, g(u) - 0.08, g(u) + 0.08, 2.6, 3.05, 0.25, 0.37, {}, 'paintGlow'); }
  }
  // lit "CHASE" sign inside the corner window (blue, glows at night)
  {
    const r = K.sign('CHASE', { font: 'bold 64px Helvetica, Arial, sans-serif', fg: '#ffffff', bg: '#1d4fb8', h: 96, pad: 18, letterSpacing: 3 });
    K.signAt(B, r, G, g(38.9), 2.4, 0.34, -0.22, true);
  }

  // ------------------------------------------------------------------ alley (SW) side wall
  const SW = edgeFrame(W(FL, 0), W(FL, -DEPTH - 0.05));
  {
    // upper storeys: from the front wall plane back to the rear; window columns read off mapillary 1479465895726217
    const cols = [[1.3, 2.25], [7.2, 8.1], [9.6, 10.5], [12.0, 12.9], [13.05, 13.95], [16.4, 17.3]];
    const holes = [];
    for (let k = 1; k <= 6; k++) for (const [a, b] of cols) holes.push({ u0: a, u1: b, y0: yb(k) + SILL, y1: yb(k) + SILL + WIN_H, glass: 'sash', cell: cell() });
    holedWall(B, BRICK, SW, 0, GF, PAR, holes, { reveal: 0.14, revealMat: TRIM, u0: -WALL_D, u1: SW.L });
    for (const h of holes) { B.boxE(TRIM, SW, h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.1, h.y0, 0, 0.06, { bottom: false }); B.boxE(TRIM, SW, h.u0 - 0.1, h.u1 + 0.1, h.y1, h.y1 + 0.26, 0, 0.05, { bottom: false }); }
    // cornice + top string course return ~4.5 m, then plain coping
    B.boxE(TRIM, SW, -WALL_D, 4.6, yb(6) - 0.2, yb(6) + 0.12, 0, 0.12);
    B.boxE(TRIM, SW, -WALL_D, 4.6, CORN0, CORN0 + 0.22, 0, 0.18);
    B.boxE(TRIM, SW, -WALL_D, 4.6, CORN0 + 0.22, CORN1 - 0.12, 0, 0.42);
    B.boxE(TRIM, SW, -WALL_D, 4.6, CORN1 - 0.12, CORN1, 0, 0.52);
    B.boxE(TRIM, SW, 4.6, SW.L, PAR - 0.1, PAR + 0.14, -0.3, 0.06);
    B.boxE(TRIM, SW, -WALL_D, 4.6, PAR, PAR + 0.14, -0.3, 0.06);
    // ground: corner Chase unit wraps 0.3–4.6, then brick with a service door; ground cornice returns
    holedWall(B, BRICK, SW, 0, 0, GF, [], { u0: 4.6, u1: SW.L });
    K.pbox(B, P.rtuD, SW, 9.0, 10.1, 0.15, 2.4, 0, 0.04, {});                                   // steel service door
    B.boxE(TRIM, SW, 4.6, SW.L, 0, 0.45, 0, 0.05, { top: true });
    const Gs = edgeFrame(W(FL, 0), W(FL, -DEPTH)); // same line
    const gr = (a, b, y0, y1) => B.quad('shopGlass', P3(Gs, a, y0, -0.18), P3(Gs, b, y0, -0.18), P3(Gs, b, y1, -0.18), P3(Gs, a, y1, -0.18), [a / 3, y0 / 3], [b / 3, y0 / 3], [b / 3, y1 / 3], [a / 3, y1 / 3], [Gs.nx, 0, Gs.nz]);
    gr(1.2, 4.1, 0.85, 4.25);
    K.pbox(B, P.navy, Gs, 1.2, 4.1, 0.15, 0.85, -0.12, -0.04, { ends: false });
    K.pbox(B, P.gold, Gs, 1.3, 4.0, 0.27, 0.73, -0.04, -0.03, { ends: false, top: false, bottom: false });
    K.pbox(B, P.black, Gs, 1.2, 4.1, 3.35, 3.45, -0.2, -0.1, { ends: false });
    K.pbox(B, P.dark, Gs, 1.2, 4.1, 4.25, 5.2, -0.02, 0.04, { ends: false });
    B.boxE(TRIM, Gs, 4.1, 4.6, 0, 5.2, 0, 0.25, {});
    B.boxE(TRIM, Gs, 0.0, 1.2, 0, 5.2, -0.3, 0.0, { ends: false });
    awning(K, B, Gs, 1.25, 4.05, { y: 3.75, h: 1.4, depth: 0.95, color: '#1456c4', valance: 0.28 });
    slantQuad(B, 'signGlow', Gs, chase, 2.65, 2.4, 0.7, 3.75 + 0.28, 5.15, 0.95);
    B.boxE(TRIM, Gs, 0.0, 4.6, 5.2, 5.6, -0.3, -0.15 + 0.15);
    B.boxE(TRIM, Gs, 0.0, 4.65, 5.6, 5.95, -0.3, 0.05);
    B.boxE(TRIM, Gs, 0.0, 4.7, 5.95, GF, -0.3, 0.12);
  }

  // ------------------------------------------------------------------ rear (SE) wall, NE walls (mostly hidden by the theatre)
  const RR = edgeFrame(W(FL, -DEPTH - 0.05), W(0, -DEPTH)); // rear, normal SE
  {
    const holes = [];
    for (let k = 1; k <= 6; k++) for (let u = 2.2; u < RR.L - 2; u += 3.4) holes.push({ u0: u, u1: u + 0.9, y0: yb(k) + SILL, y1: yb(k) + SILL + WIN_H, glass: 'sash', cell: cell() });
    holedWall(B, BRICK, RR, 0, 0, PAR, holes, { reveal: 0.12, revealMat: BRICK });
    B.boxE(TRIM, RR, 0, RR.L, PAR - 0.1, PAR + 0.14, -0.3, 0.06);
  }
  const NE1 = edgeFrame(W(0, -DEPTH), W(0, -6.0));          // NE wall behind the 264 bay
  {
    const holes = [];
    for (let k = 4; k <= 6; k++) for (const u of [3.5, 8.5]) holes.push({ u0: u, u1: u + 0.9, y0: yb(k) + SILL, y1: yb(k) + SILL + WIN_H, glass: 'sash', cell: cell() });
    holedWall(B, BRICK, NE1, 0, 0, PAR, holes, { reveal: 0.12, revealMat: BRICK });
    B.boxE(TRIM, NE1, 0, NE1.L, PAR - 0.1, PAR + 0.14, -0.3, 0.06);
  }
  const STEP = edgeFrame(W(0, -6.0), W(M0, -6.0));        // short return above the bay roof (faces NW)
  B.quad(BRICK, P3(STEP, 0, 11.7), P3(STEP, STEP.L, 11.7), P3(STEP, STEP.L, PAR), P3(STEP, 0, PAR), [0, 11.7], [M0, 11.7], [M0, PAR], [0, PAR], [STEP.nx, 0, STEP.nz]);
  const NE2 = edgeFrame(W(M0, -6.0), W(M0, WALL_D));       // NE wall of the main block above the bay (faces NE)
  B.quad(BRICK, P3(NE2, 0, 11.7), P3(NE2, NE2.L, 11.7), P3(NE2, NE2.L, PAR), P3(NE2, 0, PAR), [0, 11.7], [NE2.L, 11.7], [NE2.L, PAR], [0, PAR], [NE2.nx, 0, NE2.nz]);
  B.boxE(TRIM, NE2, 0, NE2.L, PAR - 0.1, PAR + 0.14, -0.3, 0.06);
  B.boxE(TRIM, NE2, NE2.L - 0.6, NE2.L, CORN0, CORN1, 0, 0.3);

  // ------------------------------------------------------------------ "264" entrance bay (theatre passage), butts the theatre west wall
  {
    const UA = -1.42, UB = M0, DF = -0.5, H264 = 11.8;   // u -1.42 = theatre west wall line (front at 1.2 m behind our line)
    const F = FR(UA, DF, UB, DF);
    const L = F.L;
    // stone front with the passage opening
    const pass = { u0: 0.82, u1: 2.92, y0: 0, y1: 4.5, glass: 'shopGlass', cell: -1 };
    holedWall(B, TRIM, F, 0, 0, 5.0, [pass], { reveal: 1.8, revealMat: TRIM });
    K.pbox(B, P.dark, F, pass.u0, pass.u1, 0.15, pass.y1, -1.85, -1.79, { ends: false });           // dark passage back
    K.pbox(B, P.soffit, F, pass.u0, pass.u1, pass.y1 - 0.02, pass.y1, -1.8, 0, { ends: false }, 'paintGlow'); // lit ceiling
    B.boxE(TRIM, F, 0, L, 0, 0.5, 0, 0.06, { ends: true });
    K.pbox(B, P.plaque, F, 0.25, 0.57, 2.6, 2.95, 0, 0.03, {});
    const n264 = K.sign('264', { font: 'bold 64px Helvetica, Arial, sans-serif', fg: '#f4f2ea', h: 80, pad: 6 });
    K.signAt(B, n264, F, 0.41, 2.65, 0.24, 0.035, true);
    // stone surround + projecting blue glazed box
    K.pbox(B, K.paint('#c8342c'), F, 0.29, 0.53, 3.15, 3.45, 0, 0.03, {});                    // red no-parking plate
    B.boxE(TRIM, F, 0, L, 5.0, 5.35, 0, 0.14);
    K.pbox(B, P.white, F, 0, L, 5.35, H264, -0.02, 0.0, { bottom: false });                    // white metal panel surround
    const gq = (Fr, u0, u1, y0, y1, d) => B.quad('glass264', P3(Fr, u0, y0, d), P3(Fr, u1, y0, d), P3(Fr, u1, y1, d), P3(Fr, u0, y1, d), [u0 / 5.2, y0 / 7.4], [u1 / 5.2, y0 / 7.4], [u1 / 5.2, y1 / 7.4], [u0 / 5.2, y1 / 7.4], [Fr.nx, 0, Fr.nz]);
    const gd = 0.25, g0 = 0.22, g1 = L - 0.32, y0 = 6.2, y1 = 11.2;
    gq(F, g0, g1, y0, y1, gd);
    const side = edgeFrame(W(UB - 0.32, DF + gd), W(UB - 0.32, DF)); // SW cheek of the glass box
    gq(side, 0, gd, y0, y1, 0);
    for (const [a, b] of [[g0 - 0.08, g0], [g1, g1 + 0.06]]) K.pbox(B, P.white, F, a, b, y0, y1, 0, gd + 0.03, {});
    K.pbox(B, P.white, F, g0 - 0.08, g1 + 0.06, y1, y1 + 0.1, 0, gd + 0.03, {});
    K.pbox(B, P.white, F, g0 - 0.08, g1 + 0.06, y0 - 0.06, y0 + 0.04, 0, gd + 0.03, {});
    // side wall toward our main block (hidden mostly) and roof
    B.flat(ROOFM, [W(UA, DF), W(UB, DF), W(UB, -6.0), W(UA, -6.0)], H264 - 0.05);
  }

  // ------------------------------------------------------------------ roof: membrane, RTUs, tan penthouse, NE mechanical cluster
  const roofPoly = [W(M0, WALL_D - 0.05), W(FL, WALL_D - 0.05), W(FL, -DEPTH), W(0, -DEPTH), W(0, -6.0), W(M0, -6.0)];
  B.flat(ROOFM, roofPoly, ROOF);
  // parapet inner faces (cheap: front only, others read as coping)
  {
    const rot = Math.atan2(E.tx, E.tz);
    const at = (u, d) => W(u, d);
    // tan penthouse / skylight block (Esri tan rectangle; BPDA 29.5 m) and NE stair penthouse
    const box = (sw, u, d, w, dd, y0, y1) => { const [x, z] = at(u, d); K.pboxW(B, sw, x, z, w, dd, y0, y1, rot); };
    box(P.tan, 17.4, -13.6, 8.0, 4.4, ROOF, 28.6);
    box(P.tanTop, 17.4, -13.6, 8.3, 4.7, 28.6, 28.85);
    box(P.tan, 3.4, -13.0, 3.8, 4.2, ROOF, 29.0);
    box(P.tanTop, 3.4, -13.0, 4.0, 4.4, 29.0, 29.2);
    // darker mechanical cluster at the NE / rear end (on a low platform)
    box(P.mech, 4.2, -7.6, 5.2, 3.2, ROOF, ROOF + 0.6);
    for (const [u, d, w, dd, h] of [[2.6, -7.4, 1.6, 1.4, 1.5], [4.4, -7.2, 1.4, 1.8, 1.2], [6.2, -7.8, 1.5, 1.5, 1.7], [3.0, -17.0, 2.2, 1.6, 1.4], [6.4, -16.8, 1.8, 1.8, 1.1]]) box(P.rtuD, u, d, w, dd, ROOF + (h > 1.3 ? 0.6 : 0), ROOF + 0.6 + h);
    // rows of small rooftop units (1-2 m), scattered as in the aerial
    const units = [[9.5, -5.0], [13.8, -5.6], [19.2, -5.2], [24.0, -5.8], [28.6, -5.1], [33.5, -5.6], [37.6, -5.3],
      [10.5, -10.6], [25.0, -11.0], [29.8, -10.2], [34.6, -11.4], [24.2, -16.0], [30.5, -16.6], [36.8, -15.6]];
    units.forEach(([u, d], i) => box(i % 3 === 2 ? P.rtuD : P.rtu, u, d, 1.1 + (i % 3) * 0.35, 1.0 + ((i + 1) % 3) * 0.3, ROOF, ROOF + 0.8 + (i % 2) * 0.4));
    // flue / vent stacks near the alley end (dark shadows in the ortho)
    for (const [u, d] of [[38.2, -9.0], [27.5, -8.0], [12.0, -15.5]]) box(P.rtuD, u, d, 0.5, 0.5, ROOF, ROOF + 2.2);
  }

  K.flush(B, 'huntington-270-280', { maxDraws: 12, maxTris: 60000 });

  // ------------------------------------------------------------------ colliders, label
  K.collide([W(M0, GS_D), W(FL, GS_D), W(FL, -DEPTH), W(0, -DEPTH), W(0, -6), W(M0, -6)], 0, PAR);
  K.collide([W(-1.42, -0.5), W(M0, -0.5), W(M0, -6), W(-1.42, -6)], 0, 11.8);
  for (const [a, b] of PIERS) K.collide([W(a, GS_D), W(b, GS_D), W(b, 0), W(a, 0)], 0, 5.2);
  const [tx, tz] = W(33.0, 9.0), [ex, ez] = W(33.0, 0);
  const [lx, lz] = W(20.5, -9.5);
  K.label({ name: '270–280 Huntington Ave', zh: '亨廷顿大道270–280号', poly, x: lx, z: lz, teleport: { x: tx, z: tz, yaw: yawTo(tx, tz, ex, ez) } });
}

function splitPanels(a, b, gap) {
  const runs = gap ? [[a, gap[0]], [gap[1], b]] : [[a, b]], out = [];
  for (const [p, q] of runs) { const n = Math.max(1, Math.round((q - p) / 1.3)); for (let i = 0; i < n; i++) out.push([p + (q - p) * i / n, p + (q - p) * (i + 1) / n]); }
  return out;
}
/** lettering on a sloped awning face: from (d=depth, y=y0) up to (d=0.02, y=y1); centred at u, width w, slope-height h */
function slantQuad(B, mat, E, rect, u, w, h, y0, y1, depth) {
  const ww = Math.min(w, h * rect.aspect), hh = ww / rect.aspect;
  const L = Math.hypot(y1 - y0, depth), t0 = 0.5 - hh / L / 2, t1 = 0.5 + hh / L / 2;
  const pt = (uu, t) => P3(E, uu, y0 + (y1 - y0) * t, depth + (0.02 - depth) * t + 0.015);
  const ny = depth / L, nd = (y1 - y0) / L;
  B.quad(mat, pt(u - ww / 2, t0), pt(u + ww / 2, t0), pt(u + ww / 2, t1), pt(u - ww / 2, t1),
    [rect.u0, rect.v0], [rect.u1, rect.v0], [rect.u1, rect.v1], [rect.u0, rect.v1], [E.nx * nd, ny, E.nz * nd]);
}
/** "CHASE" + octagon logo (white on transparent) */
function drawChase(g, x, y, w, h) {
  g.save();
  g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.font = 'bold 78px Helvetica, Arial, sans-serif';
  g.fillText('CHASE', x + 6, y + h / 2 + 3);
  const tw = g.measureText('CHASE').width, cx = x + 6 + tw + 44, cy = y + h / 2, R = 33;
  g.beginPath();
  for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a)); }
  g.closePath(); g.fill();
  g.fillStyle = '#0d50b4'; g.fillRect(cx - 11, cy - 11, 22, 22);
  g.restore();
}
