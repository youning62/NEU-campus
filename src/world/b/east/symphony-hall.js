// Symphony Hall (McKim, Mead & White, 1900), 301 Massachusetts Ave at Huntington Ave + the Cohen Wing (1990,
// 251 Huntington Ave). Round-2 1:1 module (east region).
// Research: research/buildings/symphony-hall/ (spec.md / spec.json, mapillary/, refs/, aerial*.jpg, compare-*.png).
//
// Verified on references (the round-1 brief had the two street fronts swapped):
//  * Huntington Ave front (OSM facade 0) = the original pedimented front: 8 Ionic columns (pairs at the ends) in antis
//    between two brick wings, 5 wooden doors in the loggia, attic with garlands, brick gable wall with a big blank
//    stone tablet, dentil entablature and a pediment with a wreathed oculus.
//  * Mass Ave front (facade 1, 63.5 m) = today's main entrance: 2-storey aisle with an arcade of 7 deep blind arches
//    (glazed lunettes), the central one with a limestone surround / cartouche / "SYMPHONY HALL" tablet; long dark
//    marquee, 6 BSO banners; the hall's clerestory (7 lunettes + small panels) and copper roof rise behind; red "BSO"
//    letters on the aisle roof near St Stephen St.
//  * St Stephen St rear (facade 2): the stage-end gable (3 tall blind arches with oculi, row of 9 small windows,
//    gable with oculus) + the aisle end with a red-awning stage door.
// Massing: BPDA BOS-383I7-LINV0-9U4AI (aisles 12.1-12.6 / 13.6-14.1 m, hall walls ~22.3-23 m, ridge 26.7-27.4 m,
// hall between d = -11.2 and -37.5 m from the Mass Ave wall, chimney 32.7 m) - the BPDA mesh itself is not used
// (it also covers the 271 Huntington shop row).
import {
  eastKit, edgeFrame, P3, cw, yawTo, holedWall, column,
} from './_kit/index.js';

export const meta = {
  name: 'Symphony Hall', zh: '波士顿交响乐大厅', region: 'east',
  sources: [
    'mapillary:1452101486398034', 'mapillary:4553139808268522', 'mapillary:1807425337180623',
    'mapillary:983969274762177', 'mapillary:1670203761325234', 'mapillary:28879524544990946',
    'mapillary:4558675917796613', 'mapillary:2203124937246785', 'mapillary:1633480821296462',
    'mapillary:1147725134424914',
    'commons:File:Symphony Hall front view.jpg', 'commons:File:Symphony Hall corner view.jpg',
    'commons:File:2017 Prudential Skywalk - Symphony Hall (SW).jpg', 'commons:File:2018 Symphony Hall Boston.jpg',
    'commons:File:Boston - Symphony Hall - 20231005171256.jpeg',
    'bpda:BOS-383I7-LINV0-9U4AI',
  ],
};
export const replaces = ['w29560864', 'w181035612'];

// ---------------------------------------------------------------- local frame
// origin = Huntington x Mass Ave corner of the hall; u along Mass Ave toward St Stephen St, d outward (toward Mass Ave).
const O = [328.3, -334.4];
const T = [-0.738656, -0.674083];
const N = [0.674083, -0.738656];
const W = (u, d) => [O[0] + T[0] * u + N[0] * d, O[1] + T[1] * u + N[1] * d];
const L = 63.4, D = 45.8;           // footprint (OSM 63.49 x 45.7-45.9)
const HD0 = -11.2, HD1 = -37.5;     // hall side walls (BPDA)
const G = 0.15;                     // sidewalk
const AIS = 12.15, PAR = 12.72;     // aisle cornice top / parapet top (BPDA 12.1-12.6)
const SWT = 13.7;                   // SW aisle roof (BPDA 13.6-14.1)
const EAV = 22.3, RIDGE = 27.3;     // hall wall top (cornice top) / ridge (BPDA 22.2-23.2 / 26.7-27.4)
const PC = 33.8, PITCH = 5.95;      // Mass Ave arcade centre bay / bay pitch (rectified Mapillary 1807425337180623)
const ARC = [-3, -2, -1, 0, 1, 2, 3].map((k) => PC + k * PITCH);

const sh = (E, d) => ({ ...E, ax: E.ax + E.nx * d, az: E.az + E.nz * d });
const SKIP = 'xSkip';               // hole "glass" placeholder, removed before flush

export async function build(ctx) {
  const K = eastKit(ctx);
  const B = K.builder();
  const BR = K.mat('brick', '#a5786a');          // Symphony red-brown brick (refs 03/04 sunlit, kit detail darkens ~0.75)
  const ST = 'castStone';                          // Indiana limestone trim, columns, base
  const CU = K.mat('plain', '#79aa91');           // patinated copper roof (BPDA ortho / Pru photo)
  const CR = K.mat('stucco', '#ece6d6');          // Cohen Wing cream
  const pRoof = K.paint('#8e8c87'), pDark = K.paint('#2a2e2b'), pSteel = K.paint('#3c3e40');
  const pBlue = K.paint('#2f8fd6'), pNavy = K.paint('#1c2a48'), pAwn = K.paint('#7e1b28'), pCase = K.paint('#e9e6df');
  const pRoof2 = K.paint('#cfcdc7'), pBlk = K.paint('#1c1d1f'), pHvac = K.paint('#a7a9a8');

  const EA = edgeFrame(W(0, 0), W(L, 0));         // Mass Ave wall, u = u
  const EH = edgeFrame(W(0, -D), W(0, 0));        // Huntington wall, u = d + D (0 = Cohen side)
  const ER = edgeFrame(W(L, 0), W(L, -D));        // St Stephen rear, u = -d
  const ES = edgeFrame(W(L, -D), W(0, -D));       // SW wall, u = L - u

  // ---------------------------------------------------------------- helpers
  const box = (m, E, u0, u1, y0, y1, d0, d1, o) => B.boxE(m, E, u0, u1, y0, y1, d0, d1, o);
  const pbox = (sw, E, u0, u1, y0, y1, d0, d1) => K.pbox(B, sw, E, u0, u1, y0, y1, d0, d1);
  const arcPts = (uc, yr, R, a0 = 0, a1 = Math.PI, n = 10) => { const p = []; for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; p.push([uc + R * Math.cos(a), yr + R * Math.sin(a)]); } return p; };
  /** semicircular arch ring (archivolt) on E: radii R..R+w, front at d */
  function archRing(m, E, uc, yr, R, w, d, n = 10) {
    const a = arcPts(uc, yr, R, 0, Math.PI, n), b = arcPts(uc, yr, R + w, 0, Math.PI, n);
    const nn = [E.nx, 0, E.nz];
    for (let k = 0; k < n; k++) {
      B.quad(m, P3(E, a[k][0], a[k][1], d), P3(E, b[k][0], b[k][1], d), P3(E, b[k + 1][0], b[k + 1][1], d), P3(E, a[k + 1][0], a[k + 1][1], d), [a[k][0], a[k][1]], [b[k][0], b[k][1]], [b[k + 1][0], b[k + 1][1]], [a[k + 1][0], a[k + 1][1]], nn);
      const mx = (b[k][0] + b[k + 1][0]) / 2 - uc, my = (b[k][1] + b[k + 1][1]) / 2 - yr, ml = Math.hypot(mx, my);
      B.quad(m, P3(E, b[k][0], b[k][1], 0), P3(E, b[k + 1][0], b[k + 1][1], 0), P3(E, b[k + 1][0], b[k + 1][1], d), P3(E, b[k][0], b[k][1], d), [0, 0], [0.3, 0], [0.3, d], [0, d], [(E.tx * mx) / ml, my / ml, (E.tz * mx) / ml]);
    }
  }
  /** flat disc (fan) on E at d */
  function disc(m, E, uc, yc, r, d, n = 16, cell = -1) {
    const nn = [E.nx, 0, E.nz];
    const uv = (s, t) => (cell < 0 ? [uc + s * r, yc + t * r] : [((cell % 4) + 0.5 + s * 0.45) / 4, 1 - (Math.floor(cell / 4) + 0.5 - t * 0.45) / 4]);
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2;
      B.tri(m, P3(E, uc, yc, d), P3(E, uc + r * Math.cos(a0), yc + r * Math.sin(a0), d), P3(E, uc + r * Math.cos(a1), yc + r * Math.sin(a1), d), uv(0, 0), uv(Math.cos(a0), Math.sin(a0)), uv(Math.cos(a1), Math.sin(a1)), nn);
    }
  }
  /** annulus (ring moulding) r0..r1 at d, with an outer edge face */
  function ring(m, E, uc, yc, r0, r1, d, n = 16) {
    const nn = [E.nx, 0, E.nz];
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      B.quad(m, P3(E, uc + r0 * c0, yc + r0 * s0, d), P3(E, uc + r1 * c0, yc + r1 * s0, d), P3(E, uc + r1 * c1, yc + r1 * s1, d), P3(E, uc + r0 * c1, yc + r0 * s1, d), [0, 0], [r1 - r0, 0], [r1 - r0, 0.3], [0, 0.3], nn);
      const cm = (c0 + c1) / 2, sm = (s0 + s1) / 2;
      B.quad(m, P3(E, uc + r1 * c0, yc + r1 * s0, 0), P3(E, uc + r1 * c1, yc + r1 * s1, 0), P3(E, uc + r1 * c1, yc + r1 * s1, d), P3(E, uc + r1 * c0, yc + r1 * s0, d), [0, 0], [0.3, 0], [0.3, d], [0, d], [E.tx * cm, sm, E.tz * cm]);
    }
  }
  /** raised frame of 4 strips around a panel */
  function frame(m, E, u0, u1, y0, y1, w = 0.14, d = 0.07) {
    box(m, E, u0 - w, u1 + w, y1, y1 + w, 0, d); box(m, E, u0 - w, u1 + w, y0 - w, y0, 0, d);
    box(m, E, u0 - w, u0, y0, y1, 0, d, { top: false, bottom: false }); box(m, E, u1, u1 + w, y0, y1, 0, d, { top: false, bottom: false });
  }
  /** sloped box along a gable rake from (ua,ya) to (ub,yb) on E, thickness t (vertical), depth d0..d1 */
  function rake(m, E, ua, ya, ub, yb, t, d0, d1) {
    const a = P3(E, ua, ya, 0), b = P3(E, ub, yb, 0);
    const dir = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...dir);
    const X = dir.map((v) => v / len), Z = [E.nx, 0, E.nz];
    let Y = [X[1] * Z[2] - X[2] * Z[1], X[2] * Z[0] - X[0] * Z[2], X[0] * Z[1] - X[1] * Z[0]];
    if (Y[1] < 0) Y = Y.map((v) => -v);
    const dm = (d0 + d1) / 2, c = [(a[0] + b[0]) / 2 + Z[0] * dm + Y[0] * t / 2, (a[1] + b[1]) / 2 + Y[1] * t / 2, (a[2] + b[2]) / 2 + Z[2] * dm + Y[2] * t / 2];
    B.boxAxes(m, c, X, Y, Z, len / 2, t / 2, (d1 - d0) / 2);
  }
  /** aisle top: architrave band, dentils, cornice, brick parapet + coping (wall itself ends at AIS) */
  function aisleTop(E, u0, u1, e0 = 0, e1 = 0) {
    box(ST, E, u0, u1, 10.9, 11.15, 0, 0.08);
    box(ST, E, u0 - e0 * 0.18, u1 + e1 * 0.18, 11.62, 11.76, 0, 0.18);
    box(ST, E, u0 - e0 * 0.5, u1 + e1 * 0.5, 11.76, AIS, 0, 0.5);
    box(BR, E, u0, u1, AIS, PAR - 0.1, -0.35, 0, { bottom: false });
    box(ST, E, u0 - e0 * 0.05, u1 + e1 * 0.05, PAR - 0.1, PAR, -0.4, 0.05);
  }
  /** hall wall top: band, brick dentils, cornice (wall ends at EAV) */
  function hallTop(E, u0, u1, e0 = 0, e1 = 0) {
    box(ST, E, u0, u1, 20.95, 21.2, 0, 0.07);
    box(BR, E, u0 - e0 * 0.12, u1 + e1 * 0.12, 21.45, 21.68, 0, 0.13);
    box(ST, E, u0 - e0 * 0.25, u1 + e1 * 0.25, 21.68, 21.82, 0, 0.25);
    box(ST, E, u0 - e0 * 0.65, u1 + e1 * 0.65, 21.82, EAV, 0, 0.65);
  }

  // ================================================================ 1. Mass Ave front (aisle, u 0..L)
  {
    // arcade geometry: normal bays 3.7 m wide (spring 7.45, crown 9.3); the centre entrance arch is wider and taller
    const HW = (i) => (i === 3 ? 2.2 : 1.85), SPR = (i) => (i === 3 ? 7.85 : 7.45), MQ0 = 4.3, MQ1 = 4.8, AR0 = 4.85;
    const MU0 = 12.6, MU1 = 55.4;                                       // marquee extent (almost the full front)
    const holes = [];
    ARC.forEach((c, i) => {
      holes.push({ u0: c - HW(i), u1: c + HW(i), y0: i === 3 ? -0.3 : AR0, y1: SPR(i) + HW(i), arch: true, glass: SKIP });
      if (i !== 3) holes.push({ u0: c - 1.25, u1: c - 0.05, y0: G, y1: 3.45, glass: 'door' }, { u0: c + 0.05, u1: c + 1.25, y0: G, y1: 3.45, glass: 'door' });
    });
    // Huntington-end pavilion: door + window; St Stephen pavilion: lower window + triple window
    holes.push({ u0: 4.7, u1: 6.3, y0: G, y1: 3.3, glass: 'door' });
    holes.push({ u0: 5.05, u1: 5.95, y0: 5.4, y1: 7.0, glass: 'glassW', cell: 3 });
    holes.push({ u0: 12.0, u1: 12.5, y0: 8.6, y1: 9.7, glass: 'glassW', cell: 9 });
    holes.push({ u0: 59.2, u1: 60.0, y0: 2.9, y1: 4.5, glass: 'glassW', cell: 6 });
    for (const c of [58.75, 59.6, 60.45]) holes.push({ u0: c - 0.31, u1: c + 0.31, y0: 6.9, y1: 8.5, glass: 'glassW', cell: 7 });
    holedWall(B, BR, EA, 0, -0.3, AIS, holes, { reveal: 0.5, u0: 0, u1: L });
    for (const h of holes.filter((x) => x.glass === 'glassW')) box(ST, EA, h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.12, h.y0, 0, 0.08);
    // shop-front doors under the marquee: dark frames + transom bar
    for (const h of holes.filter((x) => x.glass === 'door' && x.u0 > 12)) pbox(pBlk, EA, h.u0 - 0.06, h.u1 + 0.06, h.y1, h.y1 + 0.12, -0.05, 0.03);
    frame(ST, EA, 4.7, 6.3, G, 3.3, 0.16, 0.06);
    box(ST, EA, 4.4, 6.6, 3.46, 3.7, 0, 0.14);
    frame(BR, EA, 3.4, 7.6, 4.9, 10.2, 0.25, 0.06);
    box(ST, EA, 4.3, 6.7, 8.4, 9.1, 0, 0.05);
    box(ST, EA, 58.3, 60.9, 6.62, 6.86, 0, 0.1);
    frame(ST, EA, 56.0, 57.6, 0.8, 5.2, 0.14, 0.06);
    frame(BR, EA, 57.9, 61.3, 6.3, 10.2, 0.22, 0.05);
    box(ST, EA, 58.6, 60.6, 9.2, 9.6, 0, 0.05);
    for (const [a, b] of [[0, 1.0], [10.3, 11.5], [55.6, 56.6], [62.4, L]]) box(BR, EA, a, b, 0.8, 10.9, 0, 0.1);
    // solid piers between the bays: granite base, brick pilasters with limestone caps (impost level)
    const solid = [[0, ARC[0] - HW(0)]]; for (let i = 0; i < 6; i++) solid.push([ARC[i] + HW(i), ARC[i + 1] - HW(i + 1)]); solid.push([ARC[6] + HW(6), L]);
    solid.forEach(([a, b], k) => {
      box(ST, EA, a, b, -0.3, 0.8, 0, 0.1);
      if (k === 0 || k === solid.length - 1) { box(ST, EA, a, b, 7.28, 7.55, 0, 0.09); return; }
      box(BR, EA, a + 0.12, b - 0.12, AR0, 7.3, 0, 0.14);
      box(ST, EA, a + 0.02, b - 0.02, 7.3, 7.68, 0, 0.2);
      box(BR, EA, a + 0.12, b - 0.12, 7.68, 10.9, 0, 0.1);
    });
    aisleTop(EA, 0, L, 1, 1);
    // attic frieze (11.15-11.62): small rectangular stone panels over the crowns and piers (no oculi)
    for (const c of ARC) { box(ST, EA, c - 0.75, c + 0.75, 11.22, 11.55, 0, 0.05); pbox(pBlk, EA, c - 0.55, c + 0.55, 11.27, 11.5, 0.05, 0.055); }
    for (let k = 1; k < solid.length - 1; k++) { const m = (solid[k][0] + solid[k][1]) / 2; box(ST, EA, m - 0.3, m + 0.3, 11.24, 11.53, 0, 0.05); }
    // arcade bays: deep (0.5 m) brick arch, fanlight with radial muntins, recessed infill panel, voussoirs, keystone, imposts
    const Eb = sh(EA, -0.5), pMun = K.paint('#e4ddcd');
    const muntins = (E, c, yr, R, n) => {
      for (let k = 1; k < n; k++) {
        const a = Math.PI * k / n, ca = Math.cos(a), sa = Math.sin(a), px = -sa * 0.035, py = ca * 0.035;
        const P = (r, s) => P3(E, c + r * ca + s * px, yr + r * sa + s * py, 0.03);
        K.pq(B, pMun, P(0.25, -1), P(R, -1), P(R, 1), P(0.25, 1), [E.nx, 0, E.nz]);
      }
      const t = [pMun.u, pMun.v];
      for (let k = 0; k < 8; k++) { // hub ring + outer frame band
        const a0 = Math.PI * k / 8, a1 = Math.PI * (k + 1) / 8;
        for (const [r0, r1] of [[0.18, 0.3], [R - 0.07, R]]) B.quad('paint', P3(E, c + r0 * Math.cos(a0), yr + r0 * Math.sin(a0), 0.03), P3(E, c + r1 * Math.cos(a0), yr + r1 * Math.sin(a0), 0.03), P3(E, c + r1 * Math.cos(a1), yr + r1 * Math.sin(a1), 0.03), P3(E, c + r0 * Math.cos(a1), yr + r0 * Math.sin(a1), 0.03), t, t, t, t, [E.nx, 0, E.nz]);
      }
      K.pbox(B, pMun, E, c - R, c + R, yr - 0.04, yr + 0.03, 0, 0.04);
    };
    ARC.forEach((c, i) => {
      const centre = i === 3, hw = HW(i), spr = SPR(i), top = spr + hw;
      if (centre) {
        const R = 1.9;
        holedWall(B, BR, Eb, 0, -0.3, top, [
          { u0: c - R, u1: c + R, y0: 8.0, y1: 8.0 + R, arch: true, glass: 'glassW', cell: 15 },
          { u0: c - 1.6, u1: c + 1.6, y0: 4.4, y1: 6.0, arch: true, glass: 'glassW', cell: 15 },
          { u0: c - 1.6, u1: c - 0.04, y0: G, y1: 4.2, glass: 'door' }, { u0: c + 0.04, u1: c + 1.6, y0: G, y1: 4.2, glass: 'door' },
        ], { reveal: 0.12, u0: c - hw, u1: c + hw });
        muntins(Eb, c, 8.0, R, 9); muntins(Eb, c, 4.4, 1.6, 7);
        box(ST, Eb, c - hw, c + hw, 7.6, 8.0, 0, 0.1);
        box(ST, Eb, c - hw, c + hw, 6.0, 7.6, 0, 0.05);
        const r = K.sign('SYMPHONY HALL', { font: 'bold 64px Georgia, "Times New Roman", serif', fg: '#4a4036', h: 96, pad: 18 });
        K.signAt(B, r, Eb, c, 6.5, 0.62, 0.07);
        box(ST, Eb, c - hw, c + hw, 4.2, 4.4, 0, 0.08);
        // full limestone surround: rusticated jambs, archivolt, carved cartouche keystone
        for (let y = -0.3, k = 0; y < spr - 0.05; y += 0.5, k++) {
          const w = k % 2 ? 0.55 : 0.8, y1 = Math.min(spr, y + 0.46);
          box(ST, EA, c - hw - w, c - hw, y, y1, 0, 0.16); box(ST, EA, c + hw, c + hw + w, y, y1, 0, 0.16);
        }
        box(ST, EA, c - hw - 0.95, c - hw, spr - 0.05, spr + 0.35, 0, 0.22); box(ST, EA, c + hw, c + hw + 0.95, spr - 0.05, spr + 0.35, 0, 0.22);
        archRing(ST, EA, c, spr, hw, 0.7, 0.16, 12);
        box(ST, EA, c - 0.6, c + 0.6, top - 0.15, 10.9, 0, 0.34); box(ST, EA, c - 0.8, c + 0.8, 10.1, 10.85, 0, 0.44);
        box(ST, EA, c - 0.35, c + 0.35, top + 0.1, top + 0.55, 0, 0.5); box(ST, EA, c - 0.95, c + 0.95, 10.85, 11.1, 0, 0.3);
      } else {
        const R = 1.6;
        holedWall(B, BR, Eb, 0, AR0, top, [{ u0: c - R, u1: c + R, y0: 7.55, y1: 7.55 + R, arch: true, glass: 'glassW', cell: 15 }], { reveal: 0.12, u0: c - hw, u1: c + hw });
        muntins(Eb, c, 7.55, R, 7);
        box(ST, Eb, c - hw, c + hw, 7.2, 7.55, 0, 0.1);              // transom stone under the fanlight
        frame(BR, Eb, c - 1.25, c + 1.25, AR0 + 0.35, 6.85, 0.16, 0.06); // recessed infill panel
        archRing(BR, EA, c, spr, hw, 0.48, 0.07, 12);                   // brick voussoirs
        box(ST, EA, c - 0.24, c + 0.24, top - 0.12, top + 0.55, 0, 0.14); // limestone keystone
        box(ST, EA, c - hw - 0.45, c - hw + 0.02, spr - 0.3, spr + 0.08, 0, 0.16); box(ST, EA, c + hw - 0.02, c + hw + 0.45, spr - 0.3, spr + 0.08, 0, 0.16);
        box(ST, EA, c - 0.8, c + 0.8, 10.25, 10.62, 0, 0.05);           // stone tablet over the crown
      }
    });
    // marquee (~1.1 m deep): canopy slab, 0.5 m dark fascia, soffit lights, thin hanger rods; poster cases on the piers
    pbox(pDark, EA, MU0, MU1, MQ1 - 0.22, MQ1, 0.02, 1.1);
    pbox(pDark, EA, MU0, MU1, MQ0, MQ1, 1.02, 1.12);
    pbox(pDark, EA, MU0 - 0.08, MU0, MQ0, MQ1, 0.02, 1.12); pbox(pDark, EA, MU1, MU1 + 0.08, MQ0, MQ1, 0.02, 1.12);
    for (let u = MU0 + 1.0; u < MU1 - 0.5; u += 1.6) box('lampGlow', EA, u - 0.2, u + 0.2, MQ1 - 0.25, MQ1 - 0.22, 0.4, 0.75);
    for (let u = MU0 + 0.3, k = 0; u < MU1; u += (MU1 - MU0 - 0.6) / 8, k++) {
      const n0 = B.acc('paint').u.length;
      const a = P3(EA, u, MQ1, 1.05), b = P3(EA, u, 6.3, 0.02);
      const dir = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...dir), X = dir.map((v) => v / len);
      const Y = [EA.tx, 0, EA.tz], Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
      B.boxAxes('paint', [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], X, Y, Z, len / 2, 0.018, 0.018);
      K.repaint(B, pSteel, n0);
    }
    for (let k = 1; k < solid.length - 1; k++) {
      const m = (solid[k][0] + solid[k][1]) / 2;
      pbox(pBlk, EA, m - 0.5, m + 0.5, 0.5, 2.5, 0.02, 0.16);
      const pp = [pNavy, pAwn, pBlue, K.paint('#6b4a8c'), K.paint('#c98a2b'), pNavy][k % 6];   // coloured posters in dark frames
      pbox(pp, EA, m - 0.4, m + 0.4, 0.64, 2.36, 0.16, 0.17);
    }
    // BSO banners (Nov 2026: blue / navy) hung from brackets on the 6 piers
    for (let i = 0; i < 6; i++) {
      const up = (ARC[i] + ARC[i + 1]) / 2, sw = i % 2 ? pBlue : pNavy;
      pbox(pSteel, EA, up - 0.04, up + 0.04, 10.55, 10.65, 0, 0.75);
      pbox(sw, EA, up - 0.4, up + 0.4, 6.4, 10.55, 0.6, 0.64);
      const r = K.sign('BSO', { font: 'bold 72px Georgia, serif', fg: '#ffffff', h: 90, pad: 10 });
      K.signAt(B, r, EA, up, 6.8, 0.32, 0.655);
    }
    // centre attic panel over the main entrance
    box(ST, EA, 30.6, 37.0, PAR - 0.1, PAR + 0.55, -0.45, 0.1);
    box(ST, EA, 31.6, 36.0, 11.2, 11.62, 0, 0.12);
    for (const u of [31.9, 35.7]) box(ST, EA, u - 0.45, u + 0.45, PAR - 0.02, PAR + 0.4, 0.1, 0.2);   // carved scroll reliefs
    box(ST, EA, 33.2, 34.4, PAR, PAR + 0.45, 0.1, 0.24);
  }

  // ================================================================ 2. Huntington front (u = d + D)
  const HC0 = HD1 + D, HC1 = HD0 + D, HCc = (HC0 + HC1) / 2;    // hall span on this front: 8.3 .. 34.6
  const COLS = [-12.7, -10.95, -6.57, -2.19, 2.19, 6.57, 10.95, 12.7].map((v) => HCc + v);
  const DOORS = [-8.76, -4.38, 0, 4.38, 8.76].map((v) => HCc + v);
  const LOG = 3.4, FLOOR = 0.6;                                  // low granite platform, 2 risers, within 0.6 m of the line
  {
    // wings: inner real door + arched window, outer door with a big brick-framed panel and tablet (mirror images)
    const wing = (u0, u1, inner, outer) => {
      const holes = [
        { u0: inner - 0.95, u1: inner + 0.95, y0: FLOOR, y1: 4.5, glass: 'door' },
        { u0: inner - 0.55, u1: inner + 0.55, y0: 5.9, y1: 7.7, arch: true, glass: 'glassW', cell: 4 },
        { u0: outer - 0.8, u1: outer + 0.8, y0: FLOOR, y1: 4.6, glass: 'door' },
      ];
      holedWall(B, BR, EH, 0, -0.3, AIS, holes, { reveal: 0.3, u0, u1 });
      frame(ST, EH, inner - 0.95, inner + 0.95, FLOOR, 4.5, 0.18, 0.08);
      box(ST, EH, inner - 1.25, inner + 1.25, 4.68, 4.95, 0, 0.18);
      box(ST, EH, inner - 0.75, inner + 0.75, 9.3, 9.75, 0, 0.05);
      frame(BR, EH, outer - 1.3, outer + 1.3, 6.2, 10.2, 0.28, 0.07);
      box(ST, EH, outer - 0.8, outer + 0.8, 8.9, 9.35, 0, 0.05);
      frame(BR, EH, outer - 0.8, outer + 0.8, FLOOR, 4.6, 0.25, 0.06);
      box(ST, EH, u0, u1, 5.3, 5.55, 0, 0.08); box(ST, EH, u0, u1, 6.0, 6.15, 0, 0.05);
      box(ST, EH, u0, u1, -0.3, FLOOR, 0, 0.1);
      for (const [a, b] of [[u0, u0 + 0.9], [u1 - 0.9, u1]]) box(BR, EH, a, b, FLOOR, 10.9, 0, 0.1);
      aisleTop(EH, u0, u1, u0 < 1 ? 1 : 0, u1 > D - 1 ? 1 : 0);
    };
    wing(0, HC0, 6.6, 3.0);
    wing(HC1, D, 37.2, 42.2);
    // wing return walls into the loggia
    holedWall(B, BR, edgeFrame(W(0, HD1), W(LOG, HD1)), 0, -0.3, 11.2, [], {});
    holedWall(B, BR, edgeFrame(W(LOG, HD0), W(0, HD0)), 0, -0.3, 11.2, [], {});
    // portico floor + steps
    box('graniteE', EH, 4.6, 42.0, -0.3, FLOOR, -LOG, 0.2, { bottom: false });
    for (let k = 1; k <= 2; k++) box('graniteE', EH, 4.6, 42.0, -0.3, FLOOR - 0.2 * k, 0.2 + 0.2 * (k - 1), 0.2 + 0.2 * k, { bottom: false });
    // loggia door wall: 5 wooden doors, oculi over doors 1/3/5, tablets over 2/4, stone bands
    const Ed = sh(EH, -LOG);
    holedWall(B, BR, Ed, 0, FLOOR, 9.25, DOORS.map((u) => ({ u0: u - 1.05, u1: u + 1.05, y0: FLOOR, y1: 4.7, glass: 'door' })), { reveal: 0.25, u0: HC0, u1: HC1 });
    DOORS.forEach((u, i) => {
      frame(ST, Ed, u - 1.05, u + 1.05, FLOOR, 4.7, 0.16, 0.06);
      if (i % 2 === 0) { disc('glassW', Ed, u, 6.55, 0.62, 0.02, 16, 2); ring(ST, Ed, u, 6.55, 0.62, 0.86, 0.08); }
      else box(ST, Ed, u - 0.85, u + 0.85, 6.15, 6.95, 0, 0.06);
    });
    box(ST, Ed, HC0, HC1, 4.9, 5.12, 0, 0.08); box(ST, Ed, HC0, HC1, 7.75, 7.95, 0, 0.06);
    // 8 Ionic columns (pairs at the ends), antae, entablature, attic
    for (const u of COLS) {
      const [x, , z] = P3(EH, u, 0, -0.95);
      column(B, ST, x, z, FLOOR, 9.2 - FLOOR, 0.47, { order: 'ionic', face: [EH.nx, EH.nz], seg: 14 });
      ctx.colliders.addCircle(x, z, 0.5, 0, 10);
    }
    for (const u of [HC0 + 0.45, HC1 - 0.45]) box(ST, Ed, u - 0.45, u + 0.45, FLOOR, 9.2, 0, 0.15);
    box(ST, EH, HC0, HC1, 9.2, 9.8, -LOG, -0.05);
    box(ST, EH, HC0 - 0.03, HC1 + 0.03, 9.8, 10.2, -LOG, 0);
    box(ST, EH, HC0, HC1, 10.2, 10.8, -LOG, -0.02);
    box(ST, EH, HC0 - 0.15, HC1 + 0.15, 10.8, 11.0, -LOG, 0.22);
    box(ST, EH, HC0 - 0.35, HC1 + 0.35, 11.0, 11.4, -LOG, 0.5);
    box(ST, EH, HC0, HC1, 11.4, 13.2, -LOG, -0.3);
    box(ST, EH, HC0 - 0.05, HC1 + 0.05, 13.2, 13.45, -LOG, -0.2);
    box(ST, EH, HCc - 4.0, HCc + 4.0, 11.7, 12.95, -0.3, -0.18);
    for (const u of [HCc - 5.2, HCc + 5.2, HC0 + 1.6, HC1 - 1.6]) box(ST, EH, u - 0.6, u + 0.6, 11.95, 12.65, -0.3, -0.1);
    // upper gable wall: tablet, bands, corner panels, entablature, pediment with wreathed oculus, acroteria
    const Eu = sh(EH, -1.0);
    holedWall(B, BR, Eu, 0, 13.2, EAV, [], { u0: HC0, u1: HC1 });
    box(ST, Eu, HC0, HC1, 13.2, 13.75, 0, 0.12);
    box(ST, Eu, HC0, HC1, 16.2, 16.45, 0, 0.08); box(ST, Eu, HC0, HC1, 19.6, 19.85, 0, 0.08);
    box(ST, Eu, HCc - 8.25, HCc + 8.25, 17.0, 19.05, 0, 0.12); frame(ST, Eu, HCc - 8.25, HCc + 8.25, 17.0, 19.05, 0.12, 0.17);
    for (const u of [HC0 + 1.5, HC1 - 1.5]) { box(ST, Eu, u - 0.7, u + 0.7, 17.2, 18.85, 0, 0.1); box(ST, Eu, u - 0.45, u + 0.45, 17.45, 18.6, 0, 0.18); }
    for (const [a, b] of [[HC0, HC0 + 0.6], [HC1 - 0.6, HC1]]) box(BR, Eu, a, b, 13.75, 20.95, 0, 0.1);
    hallTop(Eu, HC0, HC1, 1, 1);
    const apex = RIDGE, pu0 = HC0 - 0.3, pu1 = HC1 + 0.3;
    B.tri(BR, P3(Eu, HC0, EAV, -0.02), P3(Eu, HC1, EAV, -0.02), P3(Eu, HCc, apex - 0.45, -0.02), [HC0, EAV], [HC1, EAV], [HCc, apex], [Eu.nx, 0, Eu.nz]);
    rake(ST, Eu, pu0 - 0.4, EAV - 0.05, HCc, apex, 0.55, -0.1, 0.7);
    rake(ST, Eu, HCc, apex, pu1 + 0.4, EAV - 0.05, 0.55, -0.1, 0.7);
    ring(ST, Eu, HCc, 24.15, 0.95, 1.35, 0.22, 20); disc('glassW', Eu, HCc, 24.15, 0.95, 0.04, 16, 8); ring(ST, Eu, HCc, 24.15, 0.25, 0.4, 0.12, 10);
    box(ST, Eu, HCc - 0.7, HCc + 0.7, apex + 0.2, apex + 1.2, -0.6, 0.5);
    for (const u of [pu0, pu1]) box(ST, Eu, u - 0.55, u + 0.55, EAV, EAV + 0.75, -0.4, 0.6);
    // walkable: portico floor + steps
    const fl = [P3(EH, 4.6, 0, -LOG), P3(EH, 42.0, 0, -LOG), P3(EH, 42.0, 0, 0.2), P3(EH, 4.6, 0, 0.2)].map((p) => [p[0], p[2]]);
    ctx.walkable.addFlat(fl, FLOOR);
    const stp = [P3(EH, 4.6, 0, 0.2), P3(EH, 42.0, 0, 0.2), P3(EH, 42.0, 0, 0.6), P3(EH, 4.6, 0, 0.6)].map((p) => [p[0], p[2]]);
    ctx.walkable.addFn(stp, (x, z) => { const d = (x - EH.ax) * EH.nx + (z - EH.az) * EH.nz; const k = Math.min(2, Math.max(1, Math.ceil((d - 0.2) / 0.2))); return Math.max(G, FLOOR - 0.2 * k); });
  }

  // ================================================================ 3. hall clerestory walls, end walls, roof
  {
    const EC = sh(EA, HD0);                           // Mass Ave side clerestory (u = u)
    const ECs = sh(ES, -(D + HD1));                      // SW side clerestory (u = L - u)
    for (const [E, side] of [[EC, 0], [ECs, 1]]) {
      const pos = ARC.map((c) => (side ? L - c : c));
      const y0 = AIS - 0.3, ua = side ? 0 : 1.0, ub = side ? L - 1.0 : L;
      holedWall(B, BR, E, 0, y0, EAV, pos.map((c, i) => ({ u0: c - 1.75, u1: c + 1.75, y0: 17.7, y1: 19.45, arch: true, glass: 'glassW', cell: [0, 3, 6, 9, 12, 15, 1][i] })), { reveal: 0.3, u0: ua, u1: ub });
      pos.forEach((c) => { archRing(BR, E, c, 17.7, 1.75, 0.5, 0.1); box(ST, E, c - 1.9, c + 1.9, 17.45, 17.7, 0, 0.1); box(BR, E, c - 2.25, c + 2.25, side ? SWT : 13.0, 17.45, 0, 0.06); });
      for (let i = 0; i < 6; i++) { const m = (pos[i] + pos[i + 1]) / 2; box(ST, E, m - 0.55, m + 0.55, 19.85, 20.4, 0, 0.06); box(BR, E, m - 0.4, m + 0.4, 19.95, 20.3, 0, 0.08); }
      hallTop(E, ua, ub, side ? 1 : 0, side ? 0 : 1);
      // ends (head block / stage tower) carved panel + slits
      const t0 = side ? 0 : 56.0;
      box(ST, E, t0 + 2.4, t0 + 4.6, 18.4, 20.4, 0, 0.1);
      for (const u of [t0 + 2.9, t0 + 4.1]) box('glassW', E, u - 0.15, u + 0.15, 14.6, 16.2, 0, 0.02);
    }
    // copper roof (gable from the Huntington pediment to the St Stephen gable)
    const r0 = 0.35, r1 = L + 0.55, e0 = HD0 + 0.65, e1 = HD1 - 0.65, rd = (HD0 + HD1) / 2;
    const R3 = (u, d, y) => { const p = W(u, d); return [p[0], y, p[1]]; };
    const yE = EAV - 0.05, yR = RIDGE + 0.05;
    B.quad(CU, R3(r0, e0, yE), R3(r1, e0, yE), R3(r1, rd, yR), R3(r0, rd, yR), [0, 0], [r1 - r0, 0], [r1 - r0, 14], [0, 14], [0, 1, 0]);
    B.quad(CU, R3(r1, e1, yE), R3(r0, e1, yE), R3(r0, rd, yR), R3(r1, rd, yR), [0, 0], [r1 - r0, 0], [r1 - r0, 14], [0, 14], [0, 1, 0]);
    // standing-seam ribs (one thin paint strip every 1.8 m on each slope, darker copper)
    const pSeam = K.paint('#5f8f78');
    for (let u = r0 + 0.9; u < r1; u += 1.8) for (const e of [e0, e1]) {
      const n0 = B.acc('paint').u.length;
      const a = R3(u, e, yE + 0.04), b = R3(u, rd, yR + 0.04), dd = [T[0] * 0.04, T[1] * 0.04];
      B.quad('paint', [a[0] - dd[0], a[1], a[2] - dd[1]], [a[0] + dd[0], a[1], a[2] + dd[1]], [b[0] + dd[0], b[1], b[2] + dd[1]], [b[0] - dd[0], b[1], b[2] - dd[1]], [0, 0], [0, 0], [0, 0], [0, 0], [0, 1, 0]);
      K.repaint(B, pSeam, n0);
    }
    // ridge cap
    { const n0 = B.acc('paint').u.length; const a = R3(r0, rd, yR), b = R3(r1, rd, yR); const dir = [b[0] - a[0], 0, b[2] - a[2]], len = Math.hypot(...dir);
      B.boxAxes('paint', [(a[0] + b[0]) / 2, yR + 0.08, (a[2] + b[2]) / 2], dir.map((v) => v / len), [0, 1, 0], [N[0], 0, N[1]], len / 2, 0.12, 0.25); K.repaint(B, pSeam, n0); }
  }

  // ================================================================ 4. St Stephen St rear (u = -d)
  {
    // aisle end (u 0..11.2)
    const ah = [
      { u0: 2.95, u1: 3.85, y0: 2.9, y1: 4.5, glass: 'glassW', cell: 5 },
      ...[2.55, 3.4, 4.25].map((c) => ({ u0: c - 0.33, u1: c + 0.33, y0: 6.9, y1: 8.6, glass: 'glassW', cell: 6 })),
      ...[6.55, 7.45].map((c) => ({ u0: c - 0.3, u1: c + 0.3, y0: 3.0, y1: 4.6, glass: 'glassW', cell: 10 })),
      ...[6.55, 7.45].map((c) => ({ u0: c - 0.3, u1: c + 0.3, y0: 6.3, y1: 7.9, glass: 'glassW', cell: 13 })),
      { u0: 8.85, u1: 9.95, y0: G, y1: 2.75, glass: 'door' },
    ];
    holedWall(B, BR, ER, 0, -0.3, AIS, ah, { reveal: 0.2, u0: 0, u1: -HD0 });
    for (const h of ah) if (h.u0 < 8) box(ST, ER, h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.12, h.y0, 0, 0.08);
    box(ST, ER, 0, -HD0, -0.3, 0.8, 0, 0.1); box(ST, ER, 0, -HD0, 6.55, 6.78, 0, 0.09);
    for (const [a, b] of [[0, 1.0], [10.4, -HD0]]) box(BR, ER, a, b, 0.8, 10.9, 0, 0.1);
    frame(BR, ER, 2.1, 4.7, 2.5, 4.9, 0.2, 0.05);
    aisleTop(ER, 0, -HD0, 1, 0);
    // red awning over the stage door (quarter-round, 8 segments)
    for (let k = 0; k < 8; k++) {
      const a0 = (k / 8) * Math.PI / 2, a1 = ((k + 1) / 8) * Math.PI / 2;
      const p = (a, u) => P3(ER, u, 2.85 + 0.75 * Math.sin(a), 1.1 * Math.cos(a));
      const t = [pAwn.u, pAwn.v];
      B.quad('paint', p(a0, 8.3), p(a0, 10.5), p(a1, 10.5), p(a1, 8.3), t, t, t, t, [ER.nx * Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2), ER.nz * Math.cos((a0 + a1) / 2)]);
    }
    pbox(pAwn, ER, 8.3, 8.33, 2.85, 3.6, 0, 1.1); pbox(pAwn, ER, 10.47, 10.5, 2.85, 3.6, 0, 1.1);
    // stage-end gable wall (u 11.2..37.5): 3 tall blind arches with oculi, slit windows, row of 9 small windows
    const g0 = -HD0, g1 = -HD1, gc = (g0 + g1) / 2;
    const AR = [gc - 7.0, gc, gc + 7.0];
    const gh = [];
    for (const c of AR) gh.push({ u0: c - 2.1, u1: c + 2.1, y0: 0.6, y1: 10.0, arch: true, glass: SKIP });
    for (const c of AR) gh.push({ u0: c - 0.17, u1: c + 0.17, y0: 14.0, y1: 15.6, glass: 'glassW', cell: 11 });
    for (let i = 0; i < 9; i++) { const u = g0 + 3.3 + i * ((g1 - g0 - 6.6) / 8); gh.push({ u0: u - 0.45, u1: u + 0.45, y0: 19.0, y1: 20.2, glass: 'glassW', cell: (i * 5) % 16 }); }
    holedWall(B, BR, ER, 0, -0.3, EAV, gh, { reveal: 0.3, u0: g0, u1: g1 });
    const Er = sh(ER, -0.3);
    for (const c of AR) {
      holedWall(B, BR, Er, 0, 0.6, 10.0, [
        { u0: c - 0.65, u1: c - 0.2, y0: 3.2, y1: 4.5, glass: 'glassW', cell: 5 }, { u0: c + 0.2, u1: c + 0.65, y0: 3.2, y1: 4.5, glass: 'glassW', cell: 6 },
      ], { reveal: 0.1, u0: c - 2.1, u1: c + 2.1 });
      disc('glassW', Er, c, 8.55, 0.5, 0.02, 14, 1); ring(BR, Er, c, 8.55, 0.5, 0.75, 0.08, 14);
      archRing(BR, ER, c, 7.9, 2.1, 0.4, 0.06);
      box(ST, ER, c - 2.1, c + 2.1, 0.45, 0.62, -0.3, 0.06);
    }
    box(ST, ER, g0, g1, -0.3, 0.45, 0, 0.1);
    box(ST, ER, g0, g1, 10.9, 11.15, 0, 0.08); box(ST, ER, g0, g1, 11.8, 12.05, 0, 0.12);
    box(ST, ER, g0 + 3.0, g1 - 3.0, 18.7, 18.95, 0, 0.07);
    for (const [a, b] of [[g0, g0 + 0.8], [g1 - 0.8, g1]]) box(BR, ER, a, b, 0.45, 20.95, 0, 0.12);
    box(ST, ER, g0, g1, 20.95, 21.15, 0, 0.07); box(BR, ER, g0, g1, 21.45, 21.68, 0, 0.12);
    box(ST, ER, g0, g1, 21.9, 22.15, 0, 0.18);
    // gable: brick triangle, raking copings, eave pedestals, apex block, oculus
    B.tri(BR, P3(ER, g0, EAV - 0.15, 0), P3(ER, g1, EAV - 0.15, 0), P3(ER, gc, RIDGE - 0.3, 0), [g0, EAV], [g1, EAV], [gc, RIDGE], [ER.nx, 0, ER.nz]);
    rake(ST, ER, g0 - 0.6, EAV - 0.15, gc, RIDGE - 0.05, 0.4, -0.1, 0.45);
    rake(ST, ER, gc, RIDGE - 0.05, g1 + 0.6, EAV - 0.15, 0.4, -0.1, 0.45);
    for (const u of [g0 + 0.1, g1 - 0.1]) { box(ST, ER, u - 0.7, u + 0.7, 21.6, 22.1, -0.6, 0.55); box(BR, ER, u - 0.55, u + 0.55, 22.1, 23.4, -0.5, 0.4); box(ST, ER, u - 0.65, u + 0.65, 23.4, 23.65, -0.6, 0.5); }
    box(BR, ER, gc - 0.6, gc + 0.6, RIDGE - 0.3, RIDGE + 0.9, -0.6, 0.35); box(ST, ER, gc - 0.7, gc + 0.7, RIDGE + 0.9, RIDGE + 1.1, -0.7, 0.45);
    ring(ST, ER, gc, 24.35, 0.75, 1.0, 0.12, 16); disc('glassW', ER, gc, 24.35, 0.75, 0.03, 14, 4);
    // SW aisle end (u 37.5..45.8)
    const swh = [];
    for (const c of [40.3, 43.3]) for (const [y0, y1] of [[1.2, 2.9], [5.0, 6.8], [8.8, 10.5]]) swh.push({ u0: c - 0.55, u1: c + 0.55, y0, y1, glass: 'glassW', cell: Math.round(c + y0) % 16 });
    holedWall(B, BR, ER, 0, -0.3, SWT - 0.55, swh, { reveal: 0.2, u0: g1, u1: D });
    for (const h of swh) box(ST, ER, h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.12, h.y0, 0, 0.08);
    box(ST, ER, g1, D, SWT - 0.95, SWT - 0.55, 0, 0.35); box(BR, ER, g1, D, SWT - 0.55, SWT - 0.1, -0.3, 0); box(ST, ER, g1, D + 0.05, SWT - 0.1, SWT, -0.35, 0.05);
  }

  // ================================================================ 5. SW wall (u = L - u), parking-lot side; Cohen Wing abuts u 39.6..63.4
  {
    const ESh = [];
    for (let c = 2.4; c < L - 8; c += 3.6) for (const [y0, y1] of [[1.5, 3.3], [5.0, 6.8], [8.8, 10.6]]) if (c < 38.5 || y0 > 8) ESh.push({ u0: c - 0.55, u1: c + 0.55, y0, y1, glass: 'glassW', cell: Math.round(c * 7 + y0) % 16 });
    holedWall(B, BR, ES, 0, -0.3, SWT - 0.55, ESh, { reveal: 0.2, u0: 0, u1: L - 7.0 });
    holedWall(B, BR, ES, 0, -0.3, AIS, [], { u0: L - 7.0, u1: L });
    for (const h of ESh) box(ST, ES, h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.12, h.y0, 0, 0.08);
    box(ST, ES, 0, L - 7.0, SWT - 0.95, SWT - 0.55, 0, 0.35); box(BR, ES, 0, L - 7.0, SWT - 0.55, SWT - 0.1, -0.3, 0); box(ST, ES, -0.05, L - 7.0, SWT - 0.1, SWT, -0.35, 0.05);
    box(ST, ES, 0, 39.5, -0.3, 0.6, 0, 0.08);
    aisleTop(ES, L - 7.0, L, 0, 1);
    // step between the low wing (12.7) and the SW aisle (13.7) at u = 7
    holedWall(B, BR, edgeFrame(W(7.0, -D), W(7.0, HD1)), 0, PAR - 0.2, SWT, [], {});
  }

  // ================================================================ 6. roofs, chimney, rooftop plant, BSO letters
  {
    const flat = (sw, pts, y) => { const P = pts.map(([u, d]) => { const p = W(u, d); return [p[0], y, p[1]]; }); K.pq(B, sw, P[0], P[1], P[2], P[3], [0, 1, 0]); };
    flat(pRoof, [[0.2, -0.3], [L - 0.2, -0.3], [L - 0.2, HD0], [0.2, HD0]], AIS + 0.12);
    flat(pRoof, [[7.0, HD1], [L - 0.2, HD1], [L - 0.2, -D + 0.3], [7.0, -D + 0.3]], SWT - 0.25);
    flat(pRoof, [[0.2, HD1], [7.0, HD1], [7.0, -D + 0.3], [0.2, -D + 0.3]], AIS + 0.12);
    // chimney (BPDA 32.7 m) on the SW aisle
    const ch = [[33.5, -40.6], [36.6, -40.6], [36.6, -43.6], [33.5, -43.6]].map(([u, d]) => W(u, d));
    B.prism(BR, ch, SWT - 0.3, 32.2, { top: false });
    const chE = edgeFrame(W(33.5, -40.6), W(36.6, -40.6));
    box(ST, chE, -0.15, 3.25, 32.2, 32.7, -3.15, 0.15, { back: true });
    // rooftop units on the aisles (Esri / Pru photo) - paint boxes
    const unit = (u, d, w, dp, h, y) => { const p = W(u, d); K.pboxW(B, pHvac, p[0], p[1], w, dp, y, y + h, Math.atan2(-T[1], T[0])); };
    for (const [u, d, w, dp, h] of [[20, -42, 3.2, 2.0, 1.6], [27, -41.5, 2.4, 2.4, 1.3], [44, -42.5, 4.0, 2.2, 1.8], [52, -41.5, 2.0, 1.6, 1.1], [12, -42, 2.6, 2.0, 1.4]]) unit(u, d, w, dp, h, SWT - 0.25);
    for (const [u, d, w, dp, h] of [[14, -7.5, 2.0, 1.6, 1.1], [26, -8.0, 2.6, 1.8, 1.0], [40, -7.0, 1.8, 1.4, 0.9]]) unit(u, d, w, dp, h, AIS + 0.12);
    // "BSO" letters on a steel frame over the aisle near St Stephen St (seasonal "POPS" in summer)
    // set back against the clerestory (d = -9.6), so it reads over the roof from St Stephen St / Mass Ave corner but hides behind the parapet from the Mass Ave sidewalk
    const Eb = sh(EA, -9.6);
    for (const u of [48.6, 50.6, 52.6]) pbox(pSteel, Eb, u - 0.06, u + 0.06, AIS + 0.12, 13.4, -0.1, 0.05);
    pbox(pSteel, Eb, 48.1, 53.1, 13.15, 13.3, -0.1, 0.05);
    const r = K.sign('BSO', { font: 'bold 150px Georgia, "Times New Roman", serif', fg: '#cf2340', h: 170, pad: 8, letterSpacing: 26 });
    K.signAt(B, r, Eb, 50.6, 13.35, 1.9, 0.08, true);
  }

  // ================================================================ 7. Cohen Wing (1990): 2-storey cream, black-framed glazing
  {
    const cp = cw([[267.1, -317.5], [271.7, -313.4], [274.0, -315.6], [276.8, -313.2], [279.8, -316.5], [297.7, -300.5], [267.9, -268.3], [243.2, -291.0]]);
    if (cp) {
      const TOPC = 9.4;
      for (let i = 0; i < cp.length; i++) {
        const a = cp[i], b = cp[(i + 1) % cp.length], E = edgeFrame(a, b);
        if (E.L < 0.5) continue;
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        const lu = (mx - O[0]) * T[0] + (mz - O[1]) * T[1], ld = (mx - O[0]) * N[0] + (mz - O[1]) * N[1];
        if (Math.abs(ld + D) < 0.6 && lu < 25) continue;               // shared with the hall SW wall
        const front = Math.abs(lu) < 1.0 && ld < -46;                     // Huntington front
        if (front) {
          const P = [0, 5.4, 10.5, 15.7, 23.6, 28.4, 33.4, 38.3, E.L];
          const holes = [];
          for (let k = 0; k < P.length - 1; k++) {
            const a0 = P[k] + 0.45, a1 = P[k + 1] - 0.45, narrow = k === P.length - 2 ? 0.5 : 0;
            if (k === 3) { holes.push({ u0: a0, u1: 18.6, y0: 0.45, y1: 4.0, glass: 'glassD', cell: 1 }, { u0: 18.6, u1: 20.6, y0: G, y1: 3.2, glass: 'door' }, { u0: 20.6, u1: a1, y0: 0.45, y1: 4.0, glass: 'glassD', cell: 4 }); }
            else holes.push({ u0: a0 + narrow, u1: a1 - narrow, y0: 0.45, y1: 4.0, glass: 'glassD', cell: (k * 3) % 16 });
            holes.push({ u0: a0 + narrow, u1: a1 - narrow, y0: 4.35, y1: 7.75, glass: 'glassD', cell: (k * 5 + 2) % 16 });
          }
          holedWall(B, CR, E, 0, -0.3, TOPC, holes, { reveal: 0.25, u0: 0, u1: E.L });
          for (const h of holes) if (h.glass === 'glassD' && h.y0 < 1) pbox(pBlk, E, h.u0, h.u1, 4.0, 4.35, -0.22, -0.18);
          for (const u of P) box(CR, E, Math.max(0, u - 0.45), Math.min(E.L, u + 0.45), -0.3, TOPC, 0, 0.12);
          box(CR, E, 0, E.L, 7.75, TOPC, 0, 0.06);
        } else {
          const holes = [];
          const n = Math.floor((E.L - 1.5) / 4.6);
          for (let k = 0; k < n; k++) { const c = (E.L - (n - 1) * 4.6) / 2 + k * 4.6; for (const [y0, y1] of [[1.0, 3.6], [5.0, 7.4]]) holes.push({ u0: c - 1.5, u1: c + 1.5, y0, y1, glass: 'glassD', cell: (k * 7 + y0 * 3) % 16 | 0 }); }
          holedWall(B, CR, E, 0, -0.3, TOPC, holes, { reveal: 0.15, u0: 0, u1: E.L });
        }
        box(CR, E, -0.05, E.L + 0.05, TOPC, TOPC + 0.15, -0.3, 0.08);
      }
      B.flat(CR, cp, TOPC - 0.02);
      K.collide(cp, 0, TOPC);
    }
  }

  // ---------------------------------------------------------------- flush, colliders, label
  for (const k of [...B.groups.keys()]) if (k.endsWith('|' + SKIP)) B.groups.delete(k);
  K.flush(B, 'symphony-hall', { maxDraws: 12, maxTris: 150000 });

  const coll = [[0, 0], [L, 0], [L, -D], [0, -D], [0, HD1], [LOG, HD1], [LOG, HD0], [0, HD0]].map(([u, d]) => W(u, d));
  K.collide(coll, 0, 30);
  const poly = cw([W(0, 0), W(L, 0), W(L, -D), W(0, -D)]);
  const [cx, cz] = W(L / 2, -D / 2);
  const [tx, tz] = W(PC, 4.2), [fx, fz] = W(PC, 0);
  K.label({ name: meta.name, zh: meta.zh, poly, x: cx, z: cz, teleport: { x: tx, z: tz, yaw: yawTo(tx, tz, fx, fz) } });
}
