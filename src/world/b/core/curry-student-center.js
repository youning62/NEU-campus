// Curry Student Center (1965 + west glass addition), Northeastern University — round-2 1:1 module (core region).
// Spec & measurements: research/buildings/curry-student-center/spec.md. Massing: BPDA BOS-O6UAA-N726P-QWOHX (shared with
// Ell + Blackman; only Curry's OSM footprint is modelled) + OSM w88150271. Facades from Commons photos of the NW entrance
// corner (2008 + 2020) and the west glass addition; court (south) facade from the owner's site photos (round 7: cantilever,
// parapet band, pilotis, recessed glass; Blender script research/buildings/curry-student-center/court_facades.py).
// Local frame: u along the south facade from the SW corner toward ENE, v northward (see spec.md).
import * as THREE from 'three';
import { Kit, nightLit, frameBox, frame } from './_kit/index.js';

export const meta = {
  name: 'Curry Student Center', zh: '柯里学生活动中心', region: 'core',
  sources: [
    'commons:File:Curry Student Center West Entrance.jpg',
    'commons:File:Curry Student Center, Northeastern University.jpg',
    'commons:File:Curry Student West Addition.jpg',
    'bpda:BOS-O6UAA-N726P-QWOHX', 'bpda:ortho-2023', 'esri:world-imagery (reference only)',
    'owner site photos 2026-12, court-14..22 / court-29 (local reference only, never committed)',
  ],
};
export const replaces = ['w88150271'];

const G = 0.15;
const O = [127.4, 113.5], TU = [0.8813619, -0.47244174], NV = [-0.47244174, -0.8813619];
/** local (u, v) -> world [x, z] */
const W = (u, v) => [O[0] + TU[0] * u + NV[0] * v, O[1] + TU[1] * u + NV[1] * v];
/** world [x, z] -> local u */
const uOf = (p) => (p[0] - O[0]) * TU[0] + (p[1] - O[1]) * TU[1];
const R = (u0, u1, v0, v1) => [W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)];
// north party wall = OSM line (143.1,39.2) -> (102.3,61.8): v(u) slightly skewed
const vN = (u) => 57.4 + (u - 2.3) * 0.7 / 46.6;

// red-canopy door (E1 west face u = 2.3): centre v 54.57 (lane B requests #46(a), moved from 52.0 so it clears the
// stair room at v <= 51.9); the GLB door group was moved with it (headless edit of assets/blender/core/curry-student-center.blend)
const CANOPY_V = 54.57, CANOPY_W = 3.4, CANOPY_H = 3.35;
// lane B #46(b)/#47(b): the Curry/Blackman party wall (v = vN) is open below LOBBY_Y for u 2.3..LOBBY_U1 (entry lobby,
// render cut in the GLB too); colliders there start at LOBBY_Y so floors anywhere in y -2.3..+1.0 pass
const LOBBY_U1 = 11.7, LOBBY_Y = 3.0;
const TOP = 17.3, ROOF = 16.7;          // main parapet / roof
const HI = 21.0;                        // central high box
const PAV = 8.4, DECK = 7.4;            // west addition fascia top / terrace deck
const STRIP = [9.0, 15.6];              // 2-storey window strips (floors 3-4)

export async function build(ctx) {
  const K = new Kit(ctx, 'curry-student-center');
  const brick = K.brick('#cccbc6', { mortar: '#d8d7d2', vary: 0.1 });
  const conc = K.stone('#c3bfb7', { bw: 1.6, bh: 0.8, speck: 0.7, vary: 0.03 });   // granite fascia / exposed-aggregate concrete
  const alu = K.metal('#b5b9bc', { rough: 0.45, metalness: 0.5 });
  const dark = K.metal('#2d3033', { rough: 0.5, metalness: 0.5 });
  const roofM = K.roofMat('#d3d2cd');
  const red = K.flat('#cf3b2c', { rough: 0.7 });
  const deck = K.flat('#8a6c4f', { rough: 0.9 });
  const pv = K.metal('#2c3646', { rough: 0.3, metalness: 0.6 });
  const lampMat = new THREE.MeshStandardMaterial({ name: 'curry-student-center-lamp', color: '#e8e4d8', emissive: '#ffe2b0', emissiveIntensity: 0, roughness: 0.3 });
  nightLit(lampMat, 2.0, 0.05);
  const lamp = K.reg(lampMat, { shadow: false });

  const SILL = { mat: conc, h: 0.08, d: 0.05, ext: 0.03 };
  /** 2-storey window strip (white frames, bright glass) with a light metal spandrel at the floor line */
  const strip = (M, i, s, w = 1.0, y0 = STRIP[0], y1 = STRIP[1]) => {
    const mid = (y0 + y1) / 2;
    M.strip(i, s - w / 2, s + w / 2, y0, y1, [[y0, mid - 0.3, 'whiteB1x2'], [mid + 0.3, y1, 'whiteB1x2']], { spandrel: alu, depth: 0.2, sill: SILL });
  };
  const punched = (M, i, s, w, y0, y1, type = 'whiteB1x2') => M.opening(i, s - w / 2, s + w / 2, y0, y1, { type, depth: 0.18, sill: SILL });
  /** tall narrow window, continuous glazing in 3 cells (upper storeys above the addition) */
  const tall = (M, i, s, y0 = 9.0, y1 = 16.2, w = 1.1) => {
    const h = (y1 - y0) / 3;
    M.opening(i, s - w / 2, s + w / 2, y0, y1, { depth: 0.2, sill: SILL, panes: [[y0, y0 + h, 'whiteB1x2'], [y0 + h, y0 + 2 * h, 'whiteB1x2'], [y0 + 2 * h, y1, 'whiteB1x2']], litPer: true });
  };

  // ---------------------------------------------------------------- masses
  const MAIN = [W(0, 0), W(50.4, 0), W(50.4, 46.5), W(48.9, 46.5), [143.1, 39.2], W(4.8, vN(4.8)), W(4.8, 49), W(2.3, 49), W(2.3, 46), W(7.0, 46), W(7.0, 41), W(0, 41)];
  const m = K.mass(MAIN, { y0: 0, y1: TOP, wall: brick });
  const iS = m.edgeNear(...W(25, 0)), iE = m.edgeNear(...W(50.4, 20)), iSW = m.edgeNear(...W(0, 5)), iW0 = m.edgeNear(...W(0, 30));
  const iN = m.edgeNear(...W(25, vN(25))), iNE = m.edgeNear(...W(48.9, 52)), iWc = m.edgeNear(...W(2.3, 47.5)), iCt = m.edgeNear(...W(7.0, 43.5));

  const E1 = K.mass([W(2.3, 49), W(4.8, 49), W(4.8, vN(4.8)), [102.3, 61.8]], { y0: 0, y1: 10.0, wall: brick });
  const iE1 = E1.edgeNear(...W(2.3, 53)), iE1P = E1.edgeNear(...W(3.5, vN(3.5)));
  E1.hideEdges(E1.edgeNear(...W(4.8, 53)), E1.edgeNear(...W(3.5, 49)));


  const CANT = K.mass(R(-7.3, 7.0, 39.5, 46), { y0: 10.6, y1: TOP, wall: brick });
  const iCw = CANT.edgeNear(...W(-7.3, 43)), iCn = CANT.edgeNear(...W(-3, 46)), iCs = CANT.edgeNear(...W(-3, 39.5));
  CANT.hideEdges(CANT.edgeNear(...W(7.0, 43)));

  const PAVP = [W(-4.4, 10.6), W(0, 10.6), W(0, 41), W(-11.5, 41), W(-11.5, 16.6), W(-4.5, 16.6)];
  const pav = K.mass(PAVP, { y0: 0, y1: PAV, wall: conc });
  const iPw = pav.edgeNear(...W(-11.5, 30)), iPn = pav.edgeNear(...W(-8, 41)), iPs1 = pav.edgeNear(...W(-8, 16.6));
  const iPw2 = pav.edgeNear(...W(-4.4, 13.6)), iPs2 = pav.edgeNear(...W(-2, 10.6));
  pav.hideEdges(pav.edgeNear(...W(0, 25)));

  const annex = K.mass(R(50.4, 62.7, 34, 46.6), { y0: 0, y1: 5.0, wall: brick });
  annex.hideEdges(annex.edgeNear(...W(50.4, 40)));
  const iAe = annex.edgeNear(...W(62.7, 40)), iAs = annex.edgeNear(...W(56, 34)), iAn = annex.edgeNear(...W(56, 46.6));

  // ---------------------------------------------------------------- west glass addition
  const LO = [G, 3.6], UP = [4.3, 6.8];
  /** two storeys of dark curtain glass over s0..s1 of edge i (modules ~1.2 m) */
  const glassWall = (M, i, s0, s1, { door = null } = {}) => {
    const F = M.F[i], n = Math.max(1, Math.round((s1 - s0) / 1.2)), du = (s1 - s0) / n;
    for (const [y0, y1] of [LO, UP]) {
      M.opening(i, s0, s1, y0, y1, { depth: 0.12 });
      for (let k = 0; k < n; k++) {
        const a = s0 + k * du;
        const isDoor = door && y0 < 1 && a + du / 2 > door - 1.2 && a + du / 2 < door + 1.2;
        if (isDoor) { K.glass(F, a, a + du, y0, y0 + 2.4, -0.12, 'door1', true); K.glass(F, a, a + du, y0 + 2.4, y1, -0.12, 'silver1x1', true); }
        else K.glass(F, a, a + du, y0, y1, -0.12, y0 < 1 ? 'silver1x3' : 'silver2x2');
      }
    }
  };
  const FPw = pav.F[iPw];
  glassWall(pav, iPw, 0.1, FPw.L - 0.1, { door: 13.4 });
  glassWall(pav, iPs1, 0.1, pav.F[iPs1].L - 0.1);
  glassWall(pav, iPw2, 0.1, pav.F[iPw2].L - 0.1);
  glassWall(pav, iPs2, 0.1, pav.F[iPs2].L - 0.4);
  { const F = pav.F[iPn]; const sA = pav.sOf(iPn, ...W(0, 41)), sB = pav.sOf(iPn, ...W(-11.5, 41)); glassWall(pav, iPn, Math.min(sA, sB) + 0.1, Math.max(sA, sB) - 0.1); void F; }
  pav.band(LO[1], UP[0], 0.45, conc);                       // light slab-edge band
  pav.band(UP[1], PAV, 0.55, conc);                         // granite fascia
  pav.roof({ parapet: PAV - DECK, mat: deck, coping: { mat: conc, h: 0.03, d: 0.55 } });
  // round granite columns: west face on a 4.64 m pitch, plus the north face
  for (let k = 0; k < 6; k++) { const p = FPw.P(0.6 + k * 4.64, 0, 0.35); K.cyl(conc, p[0], p[2], 0.42, 0, UP[1], 16); }
  for (const u of [-6.3, -0.8]) { const p = W(u, 41.35); K.cyl(conc, p[0], p[1], 0.42, 0, UP[1], 16); }
  { const p = W(-4.75, 10.95); K.cyl(conc, p[0], p[1], 0.42, 0, UP[1], 16); }
  // fascia lettering (raised dark bronze serif capitals, photo "West Addition")
  K.sign(FPw, 7.6, 7.6, 'CURRY STUDENT CENTER', { h: 0.46, color: '#2c2a27', font: '"Albertus MT", Optima, Candara, Georgia, serif', weight: '600', spacing: 0, d: 0.58 });
  // terrace railing (aluminium posts + 3 rails) on the fascia, exposed edges only
  railing(K, alu, [W(-4.4, 10.6), W(-0.3, 10.6)], 0.25);
  railing(K, alu, [W(-11.5, 41), W(-11.5, 16.6), W(-4.5, 16.6), W(-4.4, 10.6)], 0.25);
  railing(K, alu, [W(-0.3, 41), W(-11.5, 41)], 0.25);

  // ---------------------------------------------------------------- NW entrance corner
  // canopy-wall block (edge 1, u = 2.3 face): sliding doors in a precast surround, red / silver canopy
  {
    const F = E1.F[iE1], s = E1.sOf(iE1, ...W(2.3, CANOPY_V)), dw = CANOPY_W, dh = 3.2;   // lane B #46(a): v 52.87-56.27
    E1.opening(iE1, s - dw / 2, s + dw / 2, G, G + dh, { depth: 0.35, reveal: conc });
    for (const [a, b] of [[s - dw / 2, s], [s, s + dw / 2]]) K.glass(F, a, b, G, G + 2.35, -0.35, 'door2', true);
    K.glass(F, s - dw / 2, s + dw / 2, G + 2.35, G + dh, -0.35, 'storeAlu', true);
    const cb = K.bk(conc);
    frameBox(cb, F, s - dw / 2 - 0.9, s - dw / 2, 0, G + dh + 0.1, -0.01, 0.18);
    frameBox(cb, F, s + dw / 2, s + dw / 2 + 1.0, 0, G + dh + 0.1, -0.01, 0.18);
    // canopy: left 2.7 m perforated silver ("Curry"), right 2.9 m red ("Student Center"), 1.1 m deep fascia, sloped top
    const c0 = s - dw / 2 - 0.9, c1 = c0 + 5.6, cm = c0 + 2.7, y0 = 3.35, y1 = 4.45, D = 1.4;
    frameBox(K.bk(alu), F, c0, cm, y0, y1, 0, D);
    frameBox(K.bk(red), F, cm, c1, y0, y1, 0, D);
    K.sign(F, (c0 + cm) / 2, (y0 + y1) / 2 + 0.03, 'Curry', { h: 0.42, color: '#ffffff', font: 'Helvetica, Arial, sans-serif', weight: 'bold', d: D + 0.02, glow: true });
    K.sign(F, (cm + c1) / 2, (y0 + y1) / 2, 'Student Center', { h: 0.3, color: '#ffffff', font: '"Segoe UI", Helvetica, Arial, sans-serif', weight: 'normal', d: D + 0.02, glow: true });
    // wall sconce right of the doors + down-lights in the canopy soffit
    K.box(dark, F, s + dw / 2 + 1.15, s + dw / 2 + 1.45, 2.3, 2.75, 0, 0.14);
    K.box(lamp, F, s + dw / 2 + 1.17, s + dw / 2 + 1.43, 2.32, 2.4, 0.01, 0.15);
    for (const o of [-1.2, 0, 1.2]) K.box(lamp, F, s + o - 0.12, s + o + 0.12, y0 - 0.01, y0, 0.6, 0.84);
    // coping on the low parapet
    frameBox(K.bk(dark), F, -0.05, F.L, 9.9, 10.05, -0.01, 0.06);
  }
  // steel service door + louver on the tall wall (main u = 2.3 face, v 46..49)
  {
    const F = m.F[iWc], s = m.sOf(iWc, ...W(2.3, 47.3));
    m.opening(iWc, s - 0.48, s + 0.48, G, G + 2.2, { type: 'spandrelGrey', depth: 0.08 });
    m.opening(iWc, s - 0.45, s + 0.45, 11.5, 16.4, { type: 'louver', depth: 0.15 });
    void F;
  }
  // entrance court under the cantilever (photo 2020): back wall (u = 7.0) with a full-height glazed slot + louver and a
  // projecting concrete entrance box on a 3-step landing; the sunlit return wall (v = 46) faces the court
  {
    const F = m.F[iCt], sOf = (v) => m.sOf(iCt, ...W(7.0, v));
    const a = Math.min(sOf(44.9), sOf(45.8)), b = Math.max(sOf(44.9), sOf(45.8));
    m.opening(iCt, a, b, G, 10.4, { depth: 0.2, panes: [[G, 3.0, 'whiteB1x2'], [3.0, 5.6, 'whiteB1x2']], spandrels: [[5.6, 10.4, alu]], litPer: true });
    K.glass(F, a, b, 6.0, 10.2, -0.19, 'louver');
    const b0 = Math.min(sOf(41.3), sOf(44.5)), b1 = Math.max(sOf(41.3), sOf(44.5)), D = 1.4, L1 = G + 0.45, H = 4.6;
    m.opening(iCt, b0 + 0.45, b1 - 0.45, G, H - 0.9, { depth: 0.05 });
    const cb = K.bk(conc);
    frameBox(cb, F, b0, b0 + 0.45, 0, H, 0, D); frameBox(cb, F, b1 - 0.45, b1, 0, H, 0, D);
    frameBox(cb, F, b0, b1, H - 0.9, H, 0, D);
    K.glass(F, b0 + 0.45, b1 - 0.45, L1, H - 0.9, D - 0.25, 'black1x1', true);
    K.glass(F, b0 + 0.75, b1 - 0.75, L1, L1 + 2.3, D - 0.24, 'door2', true);
    frameBox(cb, F, b0 + 0.45, b1 - 0.45, G, L1, 0, D - 0.25);
    // landing + steps (granite), walkable
    const st = K.bk(conc), RUN = 0.35;
    frameBox(st, F, b0 - 0.4, b1 + 0.4, 0, L1, D - 0.25, D + 0.3, { bottom: false });
    for (let k = 1; k <= 2; k++) frameBox(st, F, b0 - 0.4, b1 + 0.4, 0, L1 - k * 0.15, D + 0.3 + (k - 1) * RUN, D + 0.3 + k * RUN, { bottom: false });
    const dEnd = D + 0.3 + 2 * RUN;
    const q = [F.P(b0 - 0.4, 0, 0), F.P(b1 + 0.4, 0, 0), F.P(b1 + 0.4, 0, dEnd), F.P(b0 - 0.4, 0, dEnd)].map((p) => [p[0], p[2]]);
    ctx.walkable.addFn(q, (x, z) => { const d = (x - F.a[0]) * F.n[0] + (z - F.a[1]) * F.n[1]; return d <= D + 0.3 ? L1 : Math.max(G, L1 - Math.ceil((d - D - 0.3) / RUN) * 0.15); });
    for (const s of [b0 - 0.2, b1 + 0.2]) {
      K.box(alu, F, s - 0.03, s + 0.03, L1 + 0.88, L1 + 0.93, D, dEnd + 0.3);
      for (const d of [D + 0.1, dEnd + 0.25]) K.box(alu, F, s - 0.025, s + 0.025, 0, L1 + 0.9, d - 0.025, d + 0.025);
    }
  }
  // cantilevered upper block: exposed-aggregate fascia + soffit, window strips on the west face
  CANT.zone(10.6, 11.4, conc);
  K.slab(conc, R(-7.3, 7.0, 41, 46), 10.6, { down: true });
  K.slab(conc, R(-7.3, 0, 39.5, 41), 10.6, { down: true });
  for (const v of [41.5, 44.1]) tall(CANT, iCw, CANT.sOf(iCw, ...W(-7.3, v)), 11.6, 15.8);
  for (const u of [-4.5, -1.5]) tall(CANT, iCn, CANT.sOf(iCn, ...W(u, 46)), 11.6, 15.8);
  CANT.roof({ parapet: TOP - ROOF, mat: roofM, coping: { mat: alu, h: 0.08, d: 0.04 } });

  // ---------------------------------------------------------------- main block facades
  // west wall above the addition: 9 evenly spaced tall narrow windows (photo "West Addition", re-measured after review):
  // 1.1 m wide, continuous glazing 9.0-16.2 (head ~1 m below the parapet, photo) (white frames, bright glass) — from the plaza only the part above the terrace
  // railing shows, reading as ~1.0 x 2.2+ m windows with sills just above the rail
  for (let k = 0; k < 9; k++) tall(m, iW0, m.sOf(iW0, ...W(0, 17.0 + k * 2.75)));
  // same window type on the SW stub above the addition's south return
  tall(m, iSW, m.sOf(iSW, ...W(0, 9.4)));
  // SW stub (u = 0, v 0..10.6): strips + entrance at the OSM entrance node
  {
    for (const v of [2.0]) strip(m, iSW, m.sOf(iSW, ...W(0, v)));
    for (const v of [2.0]) punched(m, iSW, m.sOf(iSW, ...W(0, v)), 1.0, 5.0, 7.4);
    const F = m.F[iSW], s = m.sOf(iSW, ...W(0, 6.0));
    m.door(iSW, s, 2.0, 2.6, { type: 'door2', depth: 0.3, transom: [0.5, 'storeAlu'], surround: { mat: conc, w: 0.3, d: 0.1, top: 0.35 } });
    K.box(dark, F, s - 1.6, s + 1.6, 3.45, 3.6, 0, 1.2);
  }
  // south (toward Snell) — no reference: 18 strips on a 2.6 m pitch, 2nd-floor windows, sparse ground-floor windows
  {
    const F = m.F[iS];
    for (let k = 0; k < 18; k++) {
      const s = F.L / 2 + (k - 8.5) * 2.6;
      strip(m, iS, s);
      punched(m, iS, s, 1.0, 5.0, 7.4);
      if (k % 2 === 0 && k !== 8) punched(m, iS, s + 1.3, 1.8, 1.0, 3.3, 'whiteB2x2');
    }
    const sd = F.L / 2 + 0.2;
    m.door(iS, sd, 2.0, 2.6, { type: 'door2', depth: 0.3, transom: [0.5, 'storeAlu'], surround: { mat: conc, w: 0.3, d: 0.1, top: 0.35 } });
  }
  // east (service road) — no reference
  {
    const F = m.F[iE];
    for (let k = 0; k < 12; k++) { const s = 2.5 + k * 2.6; if (s > 32.5) break; strip(m, iE, s); punched(m, iE, s, 1.0, 5.0, 7.4); }
    for (const s of [6.4, 11.6, 16.8, 22.0]) punched(m, iE, s, 1.8, 1.0, 3.3, 'whiteB2x2');
    m.door(iE, 27.5, 1.0, 2.2, { type: 'spandrelGrey', depth: 0.1 });
    void F;
  }
  { const F = m.F[iNE]; m.door(iNE, F.L / 2, 1.0, 2.2, { type: 'spandrelGrey', depth: 0.1 }); }
  // north: party wall with Blackman (Blackman hides its side) — plain brick
  void iN;

  // loading annex (east): two overhead doors, steel door
  {
    const F = annex.F[iAe];
    for (const s of [3.0, 7.2]) annex.opening(iAe, s - 1.5, s + 1.5, G, 3.75, { type: 'spandrelGrey', depth: 0.15, lintel: { mat: dark, h: 0.2, d: 0.08 } });
    annex.door(iAe, 10.6, 1.0, 2.2, { type: 'spandrelGrey', depth: 0.1 });
    frameBox(K.bk(dark), F, 1.0, 9.2, 4.0, 4.2, 0, 1.5);
    frameBox(K.bk(dark), F, -0.05, F.L + 0.05, 4.9, 5.05, -0.01, 0.06);
    void iAs; void iAn;
  }
  annex.roof({ parapet: 0.4, mat: roofM, coping: { mat: dark, h: 0.06, d: 0.04 } });

  // ---------------------------------------------------------------- roofs
  m.band(TOP - 0.15, TOP, 0.04, alu, { edges: [iS, iE, iSW, iW0, iWc, iNE] });
  m.roof({ parapet: TOP - ROOF, mat: roofM, coping: { mat: alu, h: 0.08, d: 0.04 } });
  E1.roof({ parapet: 0.6, mat: roofM, coping: { mat: dark, h: 0.06, d: 0.04 } });
  // central high box (BPDA 19.8-21.3) with PV arrays (BPDA ortho 2023)
  const hi = K.mass(R(9.5, 37.8, 5.8, 54.7), { y0: ROOF, y1: HI, wall: brick, collide: false });
  hi.band(HI - 0.12, HI, 0.04, alu);
  hi.roof({ parapet: 0.5, mat: roofM, coping: { mat: alu, h: 0.06, d: 0.03 } });
  const ph = K.mass(R(12.5, 17.4, 15.3, 19.5), { y0: HI - 0.5, y1: 22.6, wall: brick, collide: false });
  ph.roof({ parapet: 0.3, mat: roofM, coping: { mat: alu, h: 0.06, d: 0.03 } });
  {
    const ROT = Math.atan2(-TU[1], TU[0]);   // local x -> u, local +z -> south
    for (let r = 0; r < 6; r++) {
      const v0 = 24 + r * 3.6;
      for (const [u0, u1] of [[13.5, 22.8], [24.0, 34.0]]) {
        const g = new THREE.BoxGeometry(u1 - u0, 0.06, 2.0);
        g.rotateX(0.35); g.rotateY(ROT);
        const c = W((u0 + u1) / 2, v0);
        g.translate(c[0], HI - 0.5 + 0.75, c[1]);
        K.geom(pv, g);
        const p = W((u0 + u1) / 2, v0 + 0.6);
        K.wbox(alu, p[0], p[1], u1 - u0, 0.08, HI - 0.5, 0.75, ROT);
      }
    }
  }
  // rooftop equipment on the lower ring (Esri): AHU along the east ring, small units west
  for (const [u0, u1, v0, v1, h] of [[40.5, 44.5, 22, 46, 2.0], [41, 45, 8, 14, 1.4], [3.0, 6.5, 30, 34, 1.2], [3.5, 6.0, 14, 18, 1.0]]) {
    const c = W((u0 + u1) / 2, (v0 + v1) / 2);
    K.wbox(alu, c[0], c[1], u1 - u0, v1 - v0, ROOF, h, -Math.atan2(TU[1], TU[0]));
  }

  // ---------------------------------------------------------------- colliders, label, finish
  // Colliders on outer edges only (lane B request, research/interiors/requests.md): the main block is open to the
  // West Addition along u = 0, v 10.6..41 (one hall with the Indoor Quad) and to the canopy entrance block E1
  // (u = 4.8 and its v = 49 seam), so those shared edges get no collider. Hidden edges are shared edges too.
  {
    const skip = new Set([m.edgeNear(...W(4.8, 53)), m.edgeNear(...W(3.5, 49))]), iWest = m.edgeNear(...W(0, 30));
    for (const ms of K.masses) {
      if (ms.collide === false) continue;
      ms.F.forEach((F, i) => {
        if (ms.hide.has(i) || (ms === m && skip.has(i))) return;
        if (ms === m && i === iWest) { ctx.colliders.addPolyline([W(0, VG0), W(0, 10.6)], ms.y0, ms.y1); return; }
        if (ms === m && i === iS) { courtColliders(ctx); return; }
        if (ms === m && i === iN) {         // party wall: open below LOBBY_Y for u 2.3..LOBBY_U1 (lane B #46(b))
          const uA = uOf(F.a), uB = uOf(F.b), t = (LOBBY_U1 - uA) / (uB - uA);
          const P = [F.a[0] + (F.b[0] - F.a[0]) * t, F.a[1] + (F.b[1] - F.a[1]) * t];
          ctx.colliders.addPolyline(uA > uB ? [F.a, P] : [P, F.b], ms.y0, ms.y1);
          ctx.colliders.addPolyline(uA > uB ? [P, F.b] : [F.a, P], LOBBY_Y, ms.y1);
          return;
        }
        if (ms === E1 && i === iE1P) { ctx.colliders.addPolyline([F.a, F.b], LOBBY_Y, ms.y1); return; }   // E1 party edge
        if (ms === E1 && i === iE1) {       // canopy door gap (lane B #46(a)), wall above the door head stays
          const v0 = CANOPY_V - CANOPY_W / 2, v1 = CANOPY_V + CANOPY_W / 2;
          ctx.colliders.addPolyline([W(2.3, 49), W(2.3, v0)], ms.y0, ms.y1);
          ctx.colliders.addPolyline([W(2.3, v1), W(2.3, 57.4)], ms.y0, ms.y1);
          ctx.colliders.addPolyline([W(2.3, v0), W(2.3, v1)], CANOPY_H, ms.y1);
          return;
        }
        ctx.colliders.addPolyline([F.a, F.b], ms.y0, ms.y1);
      });
    }
  }
  K.label({ name: 'Curry Student Center', zh: '柯里学生活动中心', teleport: { x: 90.5, z: 95.5, yaw: 298 } });
  K.finish();
}

// Court (south) facade, round 7 (geometry: research/buildings/curry-student-center/court_facades.py, numbers in spec.md):
// brick block cantilevered to v = -1.5 from 7.3 m, parapet band v -0.9..2.0 at 3.75-5.25, 9 square pilotis (0.75 m) at
// u = 3.7 + 4.93k on v = -0.1, ground glass set back to v = 2.0, SE brick volume (v 0.6) + corner pier. The walk under
// the overhang between the pilotis is open.
const VG0 = 2.0, VG1 = 0.8, VB = -1.5, COLS = Array.from({ length: 9 }, (_, k) => 3.7 + 4.93 * k);
function courtColliders(ctx) {
  const C = ctx.colliders;
  C.addPolyline([W(0, VG0), W(44.6, VG0), W(44.6, 0.6), W(48.9, 0.6), W(48.9, VB), W(50.4, VB), W(50.4, 0)], 0, TOP);
  C.addPolyline([W(0, VG1), W(44.6, VG1)], 4.3, 7.3);                                   // upper glass
  C.addPolyline([W(0, 0), W(0, VB), W(50.4, VB)], 7.3, TOP);                            // cantilevered block
  C.addPolyline([W(1.2, -0.9), W(44.6, -0.9), W(44.6, VG0), W(1.2, VG0), W(1.2, -0.9)], 3.75, 5.25);   // band
  for (const c of COLS) C.addPolyline([W(c - 0.375, -0.475), W(c + 0.375, -0.475), W(c + 0.375, 0.275), W(c - 0.375, 0.275), W(c - 0.375, -0.475)], 0, 7.3);
}

/** aluminium terrace railing along a world polyline, inset t m from the outer face, on top of the fascia */
function railing(K, mat, pts, t) {
  const bk = K.bk(mat), y0 = PAV, H = 1.05;
  for (let i = 0; i < pts.length - 1; i++) {
    const F = frame(pts[i], pts[i + 1]);
    // the polyline runs along the outline; the inward side is -n for an outline in kit orientation, so use both signs safely
    const d = -t;
    for (const yy of [y0 + 0.35, y0 + 0.7]) frameBox(bk, F, 0, F.L, yy, yy + 0.04, d - 0.02, d + 0.02, { ends: false });
    frameBox(bk, F, 0, F.L, y0 + H - 0.05, y0 + H, d - 0.04, d + 0.04, { ends: false });
    const n = Math.max(1, Math.round(F.L / 1.6));
    for (let k = 0; k <= n; k++) { const s = F.L * k / n; frameBox(bk, F, s - 0.03, s + 0.03, y0, y0 + H, d - 0.03, d + 0.03, { bottom: false }); }
  }
}
