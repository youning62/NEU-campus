// Wentworth Institute of Technology — historic core at 550 Huntington Ave (1911 plan, Densmore & LeClear):
// Wentworth Hall (main building, facing the Ruggles St lawn), Williston Hall (west wing), Dobbs Hall (east wing),
// Watson Hall (rear, buff brick, temple-front end on the quad), the connecting links, Rubenstein Hall, the old power
// plant (Ira Allen block, w/ 35 m smokestack) and the low SW annex, plus the front lawn furniture (hedge along Ruggles
// St, globe lamps along the axial walk, flagpole, shrubs, corner sign block).
// Massing: BPDA BOS-8X39X-XJ7MJ-KYA1P (one model for the whole complex) split by OSM footprints; facades from
// Mapillary + Commons. Spec, measurements, sources: research/buildings/wentworth-quad/spec.md
import { fenwayKit, P3, column, pediment, hcyl, yawTo } from './_kit/index.js';
import { wqMaterials, SIGN_ROWS } from './_wentworth-quad/mats.js';
import { L, W, EF, rectFaces, rectPoly, makeParts, ROT_S } from './_wentworth-quad/parts.js';

export const meta = {
  name: 'Wentworth Institute of Technology — Wentworth Hall & quad',
  zh: '温特沃斯理工学院主楼群',
  region: 'fenway',
  sources: [
    'bpda:BOS-8X39X-XJ7MJ-KYA1P', 'bpda:ortho-2023', 'osm:w1416997332', 'osm:w1416997333', 'osm:w1416997331',
    'osm:w1416997330', 'osm:w1416997336', 'osm:w1416997334', 'osm:w1416997335',
    'mapillary:1009563592162069', 'mapillary:1808197213666288', 'mapillary:1805718770704726', 'mapillary:1523151199869960',
    'mapillary:152342480223835', 'mapillary:2015966105759197', 'mapillary:1538849241405323', 'mapillary:1136254078800147',
    'mapillary:2777134059264324', 'mapillary:1604535405045548', 'mapillary:3560918277347768', 'mapillary:755322435181300',
    'mapillary:1705624238010935', 'mapillary:4412044405774227',
    'commons:File:WTB Wentworth Building.jpg', 'commons:File:Wentworth Institute of Technology.jpg', 'commons:File:Wentworth.jpg',
    'commons:File:Drone Photos Fall 2023-42.jpg', "commons:File:Wentworth Institute's Quad.jpg",
  ],
};
export const replaces = ['w1416997332', 'w1416997333', 'w1416997331', 'w1416997330', 'w1416997336', 'w1416997334', 'w1416997335'];

// ---- local rectangles [s0, s1, f0, f1] on the campus grid (s ~ ESE, f ~ NNE = towards Ruggles St) -----------------
const WH = [-25.85, 17.05, -13.55, 8.6];        // Wentworth Hall 42.9 x 22.15
const WI = [-46.7, -31.9, -10.5, 33.8];         // Williston main bar 14.8 x 44.3
const WI_ANNEX = [-61.2, -46.7, 20.2, 33.9];    // Williston NW annex (2 storeys, corner chimney)
const DO = [22.1, 38.7, -11.5, 34.1];           // Dobbs main bar 16.6 x 45.6
const DO_ANNEX = [38.7, 48.7, 17.2, 31.8];      // Dobbs east annex
const WA = [17.7, 66.85, -45.6, -25.6];         // Watson Hall 49.15 x 20
const RU = [-51.4, -29.8, -42.2, -26.0];        // Rubenstein Hall
const PL = [-76.5, -51.4, -47.6, -23.2];        // power plant (w1416997334)
const AN = [[-72.8, -55.8, -71.2, -47.6, 8.5], [-72.8, -57.3, -95.8, -71.2, 5.0], [-57.3, -29.6, -95.7, -80.6, 8.5]]; // w1416997335
const LINKS = [[-31.9, -25.85, -9.0, -1.0, 12.4], [17.05, 22.1, -9.0, -1.0, 12.4], [20.5, 24.5, -25.6, -11.5, 8.0]];
const STACK = [-51.8, -35.8];                   // smokestack (BPDA top 35.4 m)

export async function build(ctx) {
  const K = fenwayKit(ctx); const B = K.builder();
  wqMaterials(K);
  const P = makeParts(B);
  const { band, glaze, wall, bays, hallFace, hipRoof, ventilator, chimney, lowBlock, shrub, conifer } = P;

  // ================================================================ Wentworth Hall
  const GF = 7.3, COLT = 15.6, ARCH = 16.05, FRZ = 17.15, EAVE = 17.9, RIDGE = 23.4;
  const UP_ROWS = [[7.9, 10.8], [12.0, 15.0]];
  {
    const F = rectFaces(WH);
    // ---- front (Ruggles St lawn): 7 bays between end piers, 6 giant Ionic columns, limestone ground floor
    const E = F.front, Lf = E.L, c0 = Lf / 2;
    const colU = [-11.875, -7.125, -2.375, 2.375, 7.125, 11.875].map((d) => c0 + d);
    const pierU = [c0 - 16.9, c0 + 16.9];
    const bayC = [c0 - 14.39, c0 - 9.5, c0 - 4.75, c0, c0 + 4.75, c0 + 9.5, c0 + 14.39];
    const endC = [2.1, Lf - 2.1];
    const up = [];
    for (const [a, b] of UP_ROWS) {
      for (const c of bayC) up.push({ u0: c - 1.3, u1: c + 1.3, y0: a, y1: b });
      for (const c of endC) up.push({ u0: c - 0.6, u1: c + 0.6, y0: a, y1: b, tr: 0.5 });
    }
    wall(E, GF, COLT, up, 'wqBrick');
    glaze(E, up, { mull: 'cross' });
    const DOOR_Y = 1.6;                                                                   // 8 risers x 0.2 m
    const gr = [];
    for (const [i, c] of bayC.entries()) {
      if (i >= 2 && i <= 4) continue;
      gr.push({ u0: c - 1.43, u1: c + 1.43, y0: 3.25, y1: 6.35 }, { u0: c - 1.1, u1: c + 1.1, y0: 0.35, y1: 1.15, noSill: true });
    }
    for (const c of endC) gr.push({ u0: c - 0.6, u1: c + 0.6, y0: 3.4, y1: 6.2 }, { u0: c - 0.5, u1: c + 0.5, y0: 0.35, y1: 1.15, noSill: true });
    // entrance: three bays - central double doors + transom, glazed side bays (door-height, transomed)
    gr.push({ u0: c0 - 0.95, u1: c0 + 0.95, y0: DOOR_Y, y1: 4.9, door: true });
    gr.push({ u0: c0 - 0.95, u1: c0 + 0.95, y0: 4.9, y1: 6.0, noSill: true, tr: 0.5 });
    for (const k of [-1, 1]) gr.push({ u0: c0 + k * 4.75 - 1.05, u1: c0 + k * 4.75 + 1.05, y0: DOOR_Y + 0.15, y1: 6.0, tr: 0.74, noSill: true });
    wall(E, 0, GF, gr, 'wqStone', { reveal: 0.3 });
    glaze(E, gr, { mull: 'cross', recess: 0.3 });
    band(E, -0.1, Lf + 0.1, 0, 1.45, 0.12, gr, 'wqStone');                                // plinth / water table
    B.boxE('wqStone', E, -0.12, Lf + 0.12, 1.35, 1.6, 0, 0.18);                          // plinth cap
    // rusticated ground storey: projecting ashlar courses with recessed (shadowed) joints
    for (let y = 1.6; y < 6.9; y += 0.62) band(E, -0.05, Lf + 0.05, y + 0.07, Math.min(6.95, y + 0.62), 0.07, gr, 'wqStone', { ends: true });
    B.boxE('wqStone', E, -0.18, Lf + 0.18, 6.95, 7.2, 0, 0.36);                          // belt course (2 tiers)
    B.boxE('wqStone', E, -0.25, Lf + 0.25, 7.2, 7.5, 0, 0.46);
    // entrance surround: architrave frame around each of the three bays, pilasters, entablature with cornice
    for (const k of [-1, 0, 1]) {
      const u = c0 + k * 4.75, hw = k ? 1.05 : 0.95;
      B.boxE('wqStone', E, u - hw - 0.35, u - hw, DOOR_Y, 6.0, 0, 0.32);
      B.boxE('wqStone', E, u + hw, u + hw + 0.35, DOOR_Y, 6.0, 0, 0.32);
      B.boxE('wqStone', E, u - hw - 0.35, u + hw + 0.35, 6.0, 6.35, 0, 0.36);
    }
    // projecting stone frontispiece: heavy outer frame + piers between the bays + deep entablature
    B.boxE('wqStone', E, c0 - 8.1, c0 + 8.1, DOOR_Y - 0.2, DOOR_Y, 0, 0.7);
    for (const u of [c0 - 7.3, c0 + 7.3]) B.boxE('wqStone', E, u - 0.8, u + 0.8, DOOR_Y, 6.4, 0, 0.7);
    for (const u of [c0 - 2.4, c0 + 2.4]) {
      B.boxE('wqStone', E, u - 0.55, u + 0.55, DOOR_Y, 6.4, 0, 0.55);
      B.boxE('wqStone', E, u - 0.65, u + 0.65, DOOR_Y, DOOR_Y + 0.4, 0, 0.62);           // pier base
      B.boxE('wqStone', E, u - 0.65, u + 0.65, 6.15, 6.4, 0, 0.62);                      // pier capital
    }
    B.boxE('wqStone', E, c0 - 8.1, c0 + 8.1, 6.4, 6.75, 0, 0.8);
    B.boxE('wqStone', E, c0 - 8.35, c0 + 8.35, 6.75, 7.05, 0, 1.0);
    // "WENTWORTH HALL" plaque in the transom zone + seal over it
    {
      const [v0, v1] = SIGN_ROWS.hall, w = 1.6, h = 0.4, y = 4.95, d = -0.24;
      B.quad('wqSign', P3(E, c0 - w / 2, y, d), P3(E, c0 + w / 2, y, d), P3(E, c0 + w / 2, y + h, d), P3(E, c0 - w / 2, y + h, d), [0.25, v0], [0.75, v0], [0.75, v1], [0.25, v1], [E.nx, 0, E.nz]);
      const [s0, s1] = SIGN_ROWS.plate, sw = 0.75, sy = 5.4;
      B.quad('wqSign', P3(E, c0 - sw / 2, sy, d), P3(E, c0 + sw / 2, sy, d), P3(E, c0 + sw / 2, sy + 0.55, d), P3(E, c0 - sw / 2, sy + 0.55, d), [0.39, s0], [0.61, s0], [0.61, s1], [0.39, s1], [E.nx, 0, E.nz]);
    }
    // wide granite stair: 8 risers of 0.2 m (treads 0.38 m), 11 m wide, landing 1.6 m deep, cheek walls with urns
    const stepU = [c0 - 5.5, c0 + 5.5], LAND = 1.6, TREAD = 0.38;
    for (let i = 1; i <= 8; i++) {
      const dd = LAND + (8 - i) * TREAD;
      B.boxE('wqStone', E, stepU[0], stepU[1], (i - 1) * 0.2, i * 0.2, 0, dd, { bottom: false });
      B.boxE('dark', E, stepU[0], stepU[1], i * 0.2 - 0.02, i * 0.2, dd - 0.02, dd + 0.025, { bottom: false, ends: false }); // nosing shadow line
      const p0 = P3(E, stepU[0], 0, 0), p1 = P3(E, stepU[1], 0, 0), p2 = P3(E, stepU[1], 0, dd), p3 = P3(E, stepU[0], 0, dd);
      ctx.walkable.addFlat([[p0[0], p0[2]], [p1[0], p1[2]], [p2[0], p2[2]], [p3[0], p3[2]]], i * 0.2);
    }
    const cheekD = LAND + 8 * TREAD + 0.2;
    for (const u of [stepU[0] - 0.7, stepU[1]]) {
      B.boxE('wqStone', E, u, u + 0.7, 0, 2.0, 0, cheekD);
      B.boxE('wqStone', E, u - 0.06, u + 0.76, 2.0, 2.15, -0.06, cheekD + 0.08);           // coping
      const [x, , z] = P3(E, u + 0.35, 0, cheekD - 0.5);                                   // urn planter + clipped conifer
      B.lathe('wqStone', x, z, [[0.3, 2.15], [0.2, 2.3], [0.22, 2.45], [0.42, 2.75], [0.45, 2.95], [0.38, 3.0]], 12);
      B.lathe('hedge', x, z, [[0.36, 2.95], [0.42, 3.3], [0.3, 3.9], [0.001, 4.2]], 12);
    }
    // upper zone: projecting limestone end piers (base + capital), pedestals + engaged giant Ionic columns
    for (const u of pierU) {
      B.boxE('wqStone', E, u - 1.0, u + 1.0, 7.5, COLT - 0.5, 0, 0.55);
      B.boxE('wqStone', E, u - 1.15, u + 1.15, 7.5, 8.1, 0, 0.68);                         // base
      B.boxE('wqStone', E, u - 1.15, u + 1.15, COLT - 0.5, COLT, 0, 0.72);                 // capital
    }
    const CR = 0.55;                                                                     // shaft radius; centre 0.5 r in front of wall
    for (const u of colU) {
      B.boxE('wqStone', E, u - 0.8, u + 0.8, 7.5, 8.35, 0, 1.05);                         // pedestal
      B.boxE('wqColumn', E, u - 0.88, u + 0.88, 8.2, 8.35, 0, 1.13);
      const [x, , z] = P3(E, u, 0, CR * 0.5);
      column(B, 'wqColumn', x, z, 8.35, COLT - 8.35, CR, { order: 'ionic', face: [E.nx, E.nz], seg: 20, plinth: true });
      for (const sg of [-1, 1]) B.boxE('dark', E, u + sg * CR * 0.9 - 0.06, u + sg * CR * 0.9 + 0.06, 8.35, COLT - 0.6, 0.005, 0.02, { top: false, bottom: false }); // contact shadow
      // oversized volutes + echinus so the Ionic capital reads at 40 m
      const yv = COLT - 0.55;
      for (const sg of [-1, 1]) {
        hcyl(B, 'wqColumn', P3(E, u + sg * 0.62, yv, CR * 0.5 + 0.15), [E.nx, 0, E.nz], 0.3, 1.2, 14);
        hcyl(B, 'wqColumn', P3(E, u + sg * 0.62, yv, CR * 0.5 + 0.78), [E.nx, 0, E.nz], 0.17, 0.06, 10);   // volute eye
      }
      B.boxE('wqColumn', E, u - 0.5, u + 0.5, yv - 0.25, yv + 0.1, 0, CR * 0.5 + 0.7);       // echinus band
      B.boxE('wqColumn', E, u - 0.85, u + 0.85, COLT - 0.18, COLT, 0, CR * 0.5 + 0.82);      // abacus
    }
    // large carved scroll cartouches (~2.3 m wide) over each entrance bay, standing on the belt course
    for (const k of [-1, 0, 1]) {
      const u = c0 + k * 4.75, n = [E.nx, 0, E.nz], t = [E.tx, 0, E.tz];
      B.boxE('wqColumn', E, u - 1.15, u + 1.15, 7.5, 7.8, 0, 0.62);                          // base block
      hcyl(B, 'wqColumn', P3(E, u, 8.45, 0.05), n, 0.72, 0.5, 18);                          // frame ring
      hcyl(B, 'wqColumn', P3(E, u, 8.45, 0.25), n, 0.58, 0.5, 18);                          // raised oval field
      hcyl(B, 'wqColumn', P3(E, u, 8.75, 0.25), n, 0.46, 0.46, 16);                         // (oval: stacked discs)
      hcyl(B, 'wqColumn', P3(E, u, 8.45, 0.52), n, 0.36, 0.06, 14);                         // shield
      for (const sg of [-1, 1]) {
        hcyl(B, 'wqColumn', P3(E, u + sg * 0.9, 7.98, 0.3), t, 0.2, 0.55, 12);              // lower scrolls
        hcyl(B, 'wqColumn', P3(E, u + sg * 0.98, 7.98, 0.3), n, 0.2, 0.5, 12);
        hcyl(B, 'wqColumn', P3(E, u + sg * 0.7, 9.2, 0.2), n, 0.17, 0.4, 12);               // upper volutes
      }
      B.boxE('wqColumn', E, u - 0.32, u + 0.32, 9.2, 9.5, 0, 0.42);                          // crest
      hcyl(B, 'wqColumn', P3(E, u, 9.6, 0.2), n, 0.2, 0.42, 12);
    }
    // stone spandrel panels between the two upper floors + brick panel frames
    for (const c of bayC) {
      for (const u of [c - 1.62, c + 1.37]) B.boxE('wqBrick', E, u, u + 0.25, 7.6, 15.35, 0, 0.06, { bottom: false });
      B.boxE('wqBrick', E, c - 1.62, c + 1.62, 15.1, 15.35, 0, 0.06);
      B.boxE('wqStone', E, c - 1.36, c + 1.36, 10.8, 12.0, -0.02, 0.06);
      B.boxE('wqStone', E, c - 1.1, c + 1.1, 11.05, 11.75, 0.06, 0.1);
      B.boxE('wqStone', E, c - 0.3, c + 0.3, 11.2, 11.6, 0.1, 0.16);
    }
    for (const u of [3.35, Lf - 3.35]) B.boxE('copper', E, u - 0.08, u + 0.08, 0.3, 17.2, 0.6, 0.76);      // downspouts
    // entablature: 2-fascia architrave, inscribed frieze, bed moulding, projecting cornice, copper gutter
    B.boxE('wqStone', E, -0.4, Lf + 0.4, COLT, COLT + 0.22, 0, 1.06);
    B.boxE('wqStone', E, -0.42, Lf + 0.42, COLT + 0.22, ARCH, 0, 1.14);
    B.boxE('wqStone', E, -0.4, Lf + 0.4, ARCH, FRZ, 0, 1.08);
    B.boxE('wqStone', E, -0.6, Lf + 0.6, FRZ, FRZ + 0.14, 0, 1.25);
    for (let u = 0.2; u < Lf; u += 0.6) B.boxE('wqStone', E, u, u + 0.3, FRZ + 0.14, FRZ + 0.34, 1.2, 1.5, { bottom: true, ends: true }); // modillions
    B.boxE('wqStone', E, -1.0, Lf + 1.0, FRZ + 0.14, FRZ + 0.34, 0, 1.2);
    B.boxE('wqStone', E, -1.6, Lf + 1.6, FRZ + 0.34, EAVE - 0.12, 0, 1.9);
    B.boxE('copper', E, -1.7, Lf + 1.7, EAVE - 0.12, EAVE + 0.2, 1.75, 2.02);            // green copper gutter line
    {
      const [v0, v1] = SIGN_ROWS.frieze, w = 13.4, y = ARCH + 0.12, h = 0.86, d = 1.09;
      B.quad('wqSign', P3(E, c0 - w / 2, y, d), P3(E, c0 + w / 2, y, d), P3(E, c0 + w / 2, y + h, d), P3(E, c0 - w / 2, y + h, d),
        [0, v0], [1, v0], [1, v1], [0, v1], [E.nx, 0, E.nz]);
      for (const u of [c0 - 7.6, c0 + 7.6]) hcyl(B, 'wqStone', P3(E, u, (ARCH + FRZ) / 2, 1.12), [E.nx, 0, E.nz], 0.32, 0.1, 12);   // rosettes
    }

    // ---- sides (mostly hidden by the links) and rear (garden / quad side): same zones, pilasters instead of columns
    const sideFace = (E, cols, { door = false, pil = [] } = {}) => {
      const up2 = [], g2 = [];
      for (const [a, b] of UP_ROWS) for (const [u, w] of cols) up2.push({ u0: u - w / 2, u1: u + w / 2, y0: a, y1: b });
      for (const [u, w] of cols) {
        if (door && Math.abs(u - E.L / 2) < 1) { g2.push({ u0: u - 0.9, u1: u + 0.9, y0: 0.0, y1: 3.0, door: true }, { u0: u - 1.1, u1: u + 1.1, y0: 3.6, y1: 6.2 }); continue; }
        g2.push({ u0: u - w / 2, u1: u + w / 2, y0: 3.4, y1: 6.2 }, { u0: u - w / 2 + 0.2, u1: u + w / 2 - 0.2, y0: 0.35, y1: 1.15, noSill: true });
      }
      wall(E, GF, COLT, up2, 'wqBrick'); glaze(E, up2);
      wall(E, 0, GF, g2, 'wqStone'); glaze(E, g2);
      band(E, -0.1, E.L + 0.1, 0, 1.45, 0.1, g2, 'wqStone');
      B.boxE('wqStone', E, -0.15, E.L + 0.15, 6.95, 7.5, 0, 0.32);
      for (const u of [0.6, E.L - 0.6, ...pil]) { B.boxE('wqStone', E, u - 0.6, u + 0.6, 7.5, COLT, 0, 0.4); B.boxE('wqStone', E, u - 0.7, u + 0.7, COLT - 0.4, COLT, 0, 0.5); }
      for (let y = 1.6; y < 6.9; y += 0.62) band(E, -0.05, E.L + 0.05, y + 0.07, Math.min(6.95, y + 0.62), 0.07, g2, 'wqStone');
      B.boxE('wqStone', E, -0.4, E.L + 0.4, COLT, FRZ, 0, 0.52);
      B.boxE('wqStone', E, -1.0, E.L + 1.0, FRZ, FRZ + 0.3, 0, 0.8);
      B.boxE('wqStone', E, -1.3, E.L + 1.3, FRZ + 0.3, EAVE - 0.12, 0, 1.2);
      B.boxE('copper', E, -1.4, E.L + 1.4, EAVE - 0.12, EAVE + 0.2, 1.08, 1.32);
    };
    const side4 = bays(1.6, F.west.L - 1.6, 4).map((u) => [u, 2.2]);
    sideFace(F.west, side4);
    sideFace(F.east, side4);
    sideFace(F.back, [...endC.map((u) => [u, 1.2]), ...bayC.map((u) => [u, 2.4])], { door: true, pil: [...colU, ...pierU] });
    // hipped slate roof with copper-framed flat skylight deck and two copper ventilators (BPDA ridge 23.4, vents 25.2)
    const roof = hipRoof([WH[0] - 1.2, WH[1] + 1.2, WH[2] - 1.2, WH[3] + 1.8], EAVE, RIDGE, { deck: 1.5, fascia: null });
    const [ds0, ds1, df0, df1] = roof.deck, fm = (df0 + df1) / 2;
    // long ridge monitor: copper curb + low glazed double-pitch skylight with copper ribs, ventilators at both ends
    {
      const m0 = ds0 + 2.4, m1 = ds1 - 2.4, hw = 1.25, yC = RIDGE + 0.45, yT = RIDGE + 1.05;
      const p = (s, f, y) => { const [x, z] = L(s, f); return [x, y, z]; };
      const [cx, cz] = L((m0 + m1) / 2, fm);
      B.box('copper', cx, cz, m1 - m0, 2 * hw, RIDGE, yC, ROT_S);
      for (const sg of [-1, 1]) {
        const a = p(m0, fm + sg * hw, yC), b = p(m1, fm + sg * hw, yC), c = p(m1, fm, yT), e = p(m0, fm, yT);
        const [ox, oz] = L((m0 + m1) / 2, fm + sg * 3);
        B.quad('glassD', a, b, c, e, [0, 0], [0.25 * (m1 - m0), 0], [0.25 * (m1 - m0), 1], [0, 1], [ox - cx, 2, oz - cz]);
      }
      for (let s = m0; s <= m1 + 0.01; s += (m1 - m0) / 12) for (const sg of [-1, 1]) {
        const a = p(s, fm + sg * hw, yC + 0.02), c = p(s, fm, yT + 0.02), [ox, oz] = L(s, fm + sg * 3);
        const [x0, z0] = L(s, fm + sg * hw / 2);
        B.box('copper', x0, z0, 0.1, hw * 1.08, (yC + yT) / 2 - 0.05, (yC + yT) / 2 + 0.07, ROT_S);
      }
      const [rx, rz] = L((m0 + m1) / 2, fm); B.box('copper', rx, rz, m1 - m0 + 0.2, 0.25, yT - 0.05, yT + 0.12, ROT_S);
    }
    for (const s of [ds0 + 1.1, ds1 - 1.1]) ventilator(s, fm, RIDGE, 2.2, 2.3, 'copper');
  }

  // ================================================================ Williston + Dobbs (hall wings)
  const HALL_ROWS = [[0.4, 1.25], [2.2, 4.9], [6.1, 8.9], [9.9, 12.6], [13.4, 15.6]];
  const HALL_BANDS = [[1.6, 1.9], [5.7, 6.0], [9.55, 9.8], [13.05, 13.3]];
  const hallWW = [2.2, 3.0, 3.0, 3.0, 2.8];
  const HALL_TOP = 16.0, HALL_EAVE = 16.6;
  const hall = (rect, nLong, nEnd, ridge, vents) => {
    const F = rectFaces(rect);
    for (const k of ['front', 'west', 'back', 'east']) {
      const E = F[k], long = k === 'west' || k === 'east';
      const n = long ? nLong : nEnd;
      hallFace(E, { yTop: HALL_TOP, rows: HALL_ROWS, cols: bays(0.8, E.L - 0.8, n), ww: hallWW, base: 0, bands: HALL_BANDS.slice(1), cornice: { h: 0.6, proj: 0.6 }, mull: 'grid' });
    }
    const roof = hipRoof([rect[0] - 0.9, rect[1] + 0.9, rect[2] - 0.9, rect[3] + 0.9], HALL_EAVE, ridge, { deck: 1.0, wallRect: rect });
    const [ds0, ds1, df0, df1] = roof.deck, sc = (ds0 + ds1) / 2;
    // tall square brick stacks with copper caps rising well above the ridge (Mapillary 152342480223835)
    for (const t of vents) { const f = df0 + (df1 - df0) * t; chimney(sc, f, ridge - 1.5, ridge + 3.6, 1.7, 2.3, 'wqBrick', 'copper'); }
    return F;
  };
  hall(WI, 10, 3, 21.0, [0.08, 0.36, 0.64, 0.92]);
  hall(DO, 10, 3, 21.2, [0.08, 0.36, 0.64, 0.92]);
  // Williston NW annex: 2 storeys, stone-trimmed, flat roof + parapet, tall corner chimney (BPDA ~20 m)
  lowBlock(WI_ANNEX, 10.2, { rows: [[1.4, 4.2], [5.6, 8.6]], spacing: 3.6, ww: 1.9 });
  chimney(WI_ANNEX[0] + 1.3, WI_ANNEX[3] - 1.4, 9.5, 20.0, 2.0, 2.0);
  // Dobbs east annex: 3 storeys with raised centre parapet on its east end
  {
    const F = lowBlock(DO_ANNEX, 11.6, { rows: [[1.4, 3.6], [4.8, 7.2], [8.2, 10.4]], spacing: 3.2, ww: 1.6 });
    const E = F.east;
    B.boxE('wqBrick', E, E.L / 2 - 3.0, E.L / 2 + 3.0, 11.6, 13.0, -0.3, 0.0);
    B.boxE('wqStone', E, E.L / 2 - 3.15, E.L / 2 + 3.15, 13.0, 13.3, -0.35, 0.12);
  }

  // ================================================================ Watson Hall (buff brick; temple front on the quad)
  {
    const WTOP = 13.4, WEAVE = 14.0, WRIDGE = 19.0;
    const rows = [[0.4, 1.2], [1.9, 4.6], [5.6, 8.3], [9.3, 12.4]];
    const bandsW = [[1.4, 1.65], [5.25, 5.5], [8.95, 9.2]];
    const F = rectFaces(WA);
    // north (garden behind Wentworth) and east (Parker St) faces: full window grid
    hallFace(F.front, { mat: 'wqBuff', yTop: WTOP, rows, cols: bays(0.8, F.front.L - 0.8, 11), ww: [2.0, 2.4, 2.4, 2.4], base: 1.4, bands: bandsW, cornice: { h: 0.6, proj: 0.6 }, mull: 'cross' });
    hallFace(F.east, { mat: 'wqBuff', yTop: WTOP, rows, cols: bays(0.8, F.east.L - 0.8, 4), ww: [2.0, 2.4, 2.4, 2.4], base: 1.4, bands: bandsW, cornice: { h: 0.6, proj: 0.6 }, mull: 'cross' });
    // south face (lane to CEIS): auditorium wall, rusticated base, small top-floor windows, basement louvres
    {
      const E = F.back, c = bays(0.8, E.L - 0.8, 11), holes = [];
      for (const u of c) holes.push({ u0: u - 0.7, u1: u + 0.7, y0: 0.3, y1: 1.5, noSill: true, glass: 'glassW' }, { u0: u - 0.9, u1: u + 0.9, y0: 10.2, y1: 12.3, glass: 'glassW' });
      wall(E, 0, WTOP, holes, 'wqBuff'); glaze(E, holes, { mull: 'single' });
      band(E, -0.06, E.L + 0.06, 0, 1.7, 0.08, holes, 'wqStone');
      for (let y = 2.2; y < 5.0; y += 0.45) band(E, 0, E.L, y, y + 0.08, 0.04, holes, 'wqBuff', { ends: false });
      for (const [a, b] of [[5.25, 5.5], [9.6, 9.85]]) band(E, -0.06, E.L + 0.06, a, b, 0.07, holes, 'wqStone');
      B.boxE('wqStone', E, -0.25, E.L + 0.25, WTOP - 0.27, WTOP, 0, 0.21);
      B.boxE('wqStone', E, -0.6, E.L + 0.6, WTOP, WTOP + 0.33, 0, 0.6);
    }
    // west end (quad): limestone portico in antis (2 columns), pediment rising in front of the hip roof
    {
      const E = F.west, c = E.L / 2;
      const ex = [{ u0: c - 1.0, u1: c + 1.0, y0: 1.2, y1: 4.4, door: true }, { u0: c - 1.0, u1: c + 1.0, y0: 5.6, y1: 9.6, tr: 0.45 }];
      hallFace(E, { mat: 'wqBuff', yTop: WTOP, rows, cols: [2.6, E.L - 2.6], ww: [1.8, 2.0, 2.0, 2.0], base: 1.4, bands: bandsW, cornice: { h: 0.6, proj: 0.6 }, extraHoles: ex, mull: 'cross' });
      B.boxE('wqStone', E, c - 4.8, c + 4.8, 0, 1.2, 0, 1.7);                                             // stylobate
      for (let i = 0; i < 3; i++) B.boxE('wqStone', E, c - 1.6, c + 1.6, 0, 1.2 - i * 0.4, 0, 1.7 + (i + 1) * 0.36, { bottom: false });
      for (const u of [c - 4.0, c + 4.0]) B.boxE('wqStone', E, u - 0.8, u + 0.8, 1.2, 10.9, 0, 1.25);      // antae
      for (const u of [c - 1.6, c + 1.6]) { const [x, , z] = P3(E, u, 0, 0.8); column(B, 'wqStone', x, z, 1.2, 9.7, 0.42, { order: 'ionic', face: [E.nx, E.nz], seg: 12 }); }
      B.boxE('wqStone', E, c - 4.9, c + 4.9, 10.9, 12.3, 0, 1.35);                                      // entablature
      pediment(B, 'wqStone', E, c - 5.0, c + 5.0, 12.3, 0, 1.35, { pitch: 0.42, roofMat: 'wqSlate' });
      B.boxE('wqBuff', E, c - 4.6, c + 4.6, 12.3, 14.4, -2.0, 0.0, { top: false, bottom: false });       // gable fill behind
    }
    const roof = hipRoof([WA[0] - 0.7, WA[1] + 0.7, WA[2] - 0.7, WA[3] + 0.7], WEAVE, WRIDGE, { deck: 0.9, wallRect: WA });
    const [ds0, ds1, df0, df1] = roof.deck;
    for (const s of [28.0, 59.3]) ventilator(s, (df0 + df1) / 2, WRIDGE - 0.1, 1.7, 1.6, 'copper');
    chimney(64.3, -41.3, 13.0, 18.6, 1.3, 1.0, 'wqBuff');
  }

  // ================================================================ links, low wings, power plant + smokestack
  for (const [s0, s1, f0, f1, h] of LINKS) lowBlock([s0, s1, f0, f1], h, { rows: h > 10 ? [[1.6, 4.2], [5.6, 8.0], [9.0, 11.2]] : [[1.4, 3.8], [4.6, 6.8]], spacing: 3.0, ww: 1.6, faces: ['front', 'back', 'west', 'east'] });
  lowBlock(RU, 10.5, { rows: [[1.3, 4.0], [5.4, 8.6]], spacing: 3.3, ww: 2.0 });
  lowBlock(PL, 9.0, { arched: { west: 5, front: 4, back: 4 }, faces: ['front', 'west', 'back'] });
  for (const [s, f, w, d, h] of [[-66, -30, 4, 3, 1.6], [-58, -40, 5, 4, 2.4], [-70, -42, 3, 3, 1.2]]) { const [x, z] = L(s, f); B.box('dark', x, z, w, d, 8.4, 8.4 + h, ROT_S); }
  for (const [s0, s1, f0, f1, h] of AN) lowBlock([s0, s1, f0, f1], h, { rows: h > 6 ? [[1.3, 3.6], [4.8, 7.2]] : [[1.3, 3.4]], spacing: 3.4, ww: 1.6 });
  {
    const [x, z] = L(STACK[0], STACK[1]);
    B.lathe('wqBrick', x, z, [[2.05, 8.0], [1.95, 12], [1.45, 34.2]], 12);
    B.lathe('wqStone', x, z, [[1.6, 34.2], [1.62, 35.0], [1.45, 35.4]], 12);
    const ring = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ring.push([x + Math.cos(a) * 1.45, z + Math.sin(a) * 1.45]); }
    B.flat('dark', ring, 35.38);
  }

  // ================================================================ front lawn: hedge, globe lamps, flagpole, shrubs, sign
  {
    const AX = -4.4;                                                  // axial walk centre (s)
    const hedge = (s0, s1, f, w = 1.6, h = 1.6) => { const [x, z] = L((s0 + s1) / 2, f); B.box('hedge', x, z, s1 - s0, w, 0, h, ROT_S); };
    hedge(-60, AX - 2.4, 71.2); hedge(AX + 2.4, 52, 71.2);
    for (const s of [AX - 2.4, AX + 2.4]) shrub(s, 71.2, 0.85, 1.7);
    // globe lamps along the axial walk (Commons photos): pairs at ~14 m spacing
    for (const f of [17, 31, 45, 59]) for (const k of [-1, 1]) {
      const [x, z] = L(AX + k * 3.3, f);
      B.cyl('dark', x, z, 0, 3.6, 0.09, 0.06, 6, false);
      { const prof = []; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (Math.PI * i) / 12; prof.push([Math.max(0.001, Math.cos(a) * 0.38), 3.97 + Math.sin(a) * 0.38]); } B.lathe('glow', x, z, prof, 20); }
    }
    // flagpole (BPDA ortho / Mapillary): west of the walk, ~21 m
    { const [x, z] = L(-14.9, 49.1); B.cyl('wqStone', x, z, 0, 21.0, 0.16, 0.06, 8); B.cyl('wqStone', x, z, 0, 0.5, 0.6, 0.6, 8); }
    // clipped yews flanking the steps (2-3 merged ellipsoids each), conifers at the front corners (Commons 'Wentworth.jpg')
    for (const k of [-1, 1]) for (const ds of [7.4, 10.6]) {
      const s = AX + k * ds, f = 11.3 + (ds > 8 ? 0.5 : 0);
      shrub(s, f, 1.5, 2.6); shrub(s + 0.7, f + 0.4, 1.1, 2.0); shrub(s - 0.6, f + 0.3, 1.0, 1.8);
    }
    conifer(-21.5, 12.5, 13, 2.8); conifer(13.5, 12.2, 9, 2.2);
    // corner sign block at the Huntington / Ruggles end of the lawn
    {
      const E = EF([-52.0, 66.5], [-58.5, 66.5]), [v0, v1] = SIGN_ROWS.gate;
      // E runs towards -s with outward normal +f (facing Ruggles St)
      B.boxE('wqStone', E, -0.2, E.L + 0.2, 0, 0.35, -0.7, 0.1);
      B.boxE('wqStone', E, 0, E.L, 0.35, 1.45, -0.6, 0.0);
      B.quad('wqSign', P3(E, 0.1, 0.45, 0.01), P3(E, E.L - 0.1, 0.45, 0.01), P3(E, E.L - 0.1, 1.35, 0.01), P3(E, 0.1, 1.35, 0.01), [0, v0], [1, v0], [1, v1], [0, v1], [E.nx, 0, E.nz]);
    }
  }

  B.groups.delete('fenway|_skip');
  K.flush(B, 'wentworth-quad', { maxDraws: 12, maxTris: 100000 });

  // ================================================================ colliders, label
  const osm = (id) => K.osm(id);
  const H = { w1416997332: EAVE, w1416997333: HALL_EAVE, w1416997331: HALL_EAVE, w1416997330: 14.0, w1416997336: 10.5, w1416997334: 9.0, w1416997335: 8.5 };
  for (const id of replaces) { const b = osm(id); if (b) K.collide(b.p, 0, H[id]); }
  for (const [s0, s1, f0, f1, h] of LINKS) K.collide(rectPoly([s0, s1, f0, f1]), 0, h);
  { const [x, z] = L(STACK[0], STACK[1]); ctx.colliders.addCircle(x, z, 2.1, 0, 35.4); }
  { const [x, z] = L(-14.9, 49.1); ctx.colliders.addCircle(x, z, 0.6, 0, 21); }
  const ent = L(-4.4, 8.6), tp = L(-4.4, 44);
  const poly = osm('w1416997332')?.p || rectPoly(WH);
  const cc = L(-4.4, -2.5);
  K.label({ name: meta.name, zh: meta.zh, poly, x: cc[0], z: cc[1], teleport: { x: tp[0], z: tp[1], yaw: yawTo(tp[0], tp[1], ent[0], ent[1]) } });
}
