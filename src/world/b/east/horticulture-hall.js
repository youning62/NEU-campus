// Horticultural Hall (Massachusetts Horticultural Society), 300 Massachusetts Ave at Huntington Ave.
// Wheelwright & Haven, 1901. English-Baroque red brick + limestone: granite plinth, limestone base course, giant brick
// pilasters with limestone capitals, banded (rusticated) brick corner piers, arched ground-floor windows, upper windows
// with limestone surrounds + iron balconies on consoles, frieze with swags / roundels and the inscription
// "MASSACHUSETTS HORTICULTURAL SOCIETY", modillion cornice with antefix cresting, pediment on the NW (Falmouth) end,
// hipped green-grey roofs + skylit exhibition-hall monitor (BPDA roof geometry).
// Research: research/buildings/horticulture-hall/ (spec.json, spec.md, compare-*.png).
import { eastKit, edgeFrame, P3, yawTo, getBpdaRaw, hcyl, windowTrim, holedWall, cellUV } from './_kit/index.js';
import { pointInPoly } from '../../../core/util.js';

export const meta = {
  name: 'Horticulture Hall', zh: '园艺大厅', region: 'east',
  sources: [
    'mapillary:1122806657173915', 'mapillary:1017950712802355', 'mapillary:1838095474058149', 'mapillary:320458120699403',
    'mapillary:1618932186095868', 'mapillary:306842248776432', 'mapillary:824507882806651', 'mapillary:1626030961818646',
    'commons:File:Horticultural Hall Boston.jpg', 'commons:File:Horticultural Hall, Boston, Massachusetts.JPG',
    'commons:File:Horticultural Hall (Boston) (54954489139).jpg', 'commons:File:Horticultural Hall, Boston MA.jpg',
    'bpda:BOS-WIQUB-J1Y16-WB7W2',
  ],
};
export const replaces = ['w29741813'];

// ---- measured layout (metres; see research/buildings/horticulture-hall/spec.md) ----
const Y = {
  plinth: 0.6, base: 3.05, wallTop: 16.85,
  archSill: 4.35, archTop: 9.0, archR: 1.1,
  balc: 10.45, upSill: 10.75, upHead: 13.75,
  pilTop: 13.65, capTop: 14.55, archiTop: 15.2, cornTop: 18.08, crestTop: 18.95,
};
const PIL_W = 1.3, PIER_W = 3.8;
const MULTI = [0, 3, 6, 9, 12, 15]; // multi-pane cells of the glassW atlas

export async function build(ctx) {
  const K = eastKit(ctx);
  const B = K.builder();
  const THREE = ctx.THREE;
  const BRICK = K.mat('brick', '#aa6448');
  const LIME = K.mat('limestone', '#d9cfbc');
  const GRAN = 'graniteE';
  const ROOF = K.mat('metal', '#8f978c');
  const GLASS = 'glassW';
  const IRON = K.paint('#1d1e1f'), GREEN = K.paint('#26231f'), BRONZE = K.paint('#3b3328');

  const osm = K.osm('w29741813');
  const poly = osm ? osm.p : [[345.9, -354.9], [298.8, -398.1], [318.2, -420.1], [363.5, -376.3]];
  const C = { S: [345.9, -354.9], W: [298.8, -398.1], N: [318.2, -420.1], E: [363.5, -376.3] };
  const F = {
    mass: edgeFrame(C.W, C.S), // Massachusetts Ave (faces SW), 63.9 m
    hunt: edgeFrame(C.S, C.E), // Huntington Ave (faces SE), 27.7 m
    ne: edgeFrame(C.E, C.N),   // Christian Science plaza side (faces NE), 63.0 m
    nw: edgeFrame(C.N, C.W),   // Falmouth St / plaza end with pediment (faces NW), 29.3 m
  };
  let cellN = 0;
  const cell = () => MULTI[(cellN++ * 5) % MULTI.length];

  // ------------------------------------------------------------------ parts
  const ring = (m, E, u, y, r0, r1, d0, d1, seg = 16, sy = 1) => {
    const n = [E.nx, 0, E.nz];
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      const p = (a, r, d) => P3(E, u + Math.cos(a) * r, y + Math.sin(a) * r * sy, d);
      B.quad(m, p(a0, r0, d1), p(a0, r1, d1), p(a1, r1, d1), p(a1, r0, d1), [0, 0], [1, 0], [1, 1], [0, 1], n);
      const am = (a0 + a1) / 2, on = [E.tx * Math.cos(am), Math.sin(am), E.tz * Math.cos(am)];
      B.quad(m, p(a0, r1, d0), p(a1, r1, d0), p(a1, r1, d1), p(a0, r1, d1), [0, 0], [1, 0], [1, 1], [0, 1], on);
      if (r0 > 0.01) B.quad(m, p(a1, r0, d0), p(a0, r0, d0), p(a0, r0, d1), p(a1, r0, d1), [0, 0], [1, 0], [1, 1], [0, 1], [-on[0], -on[1], -on[2]]);
    }
  };
  const disc = (m, E, u, y, r, d, c, seg = 14) => {
    const n = [E.nx, 0, E.nz], uv = (s, t) => cellUV(c, 0.5 + s * 0.5, 0.5 + t * 0.5);
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      B.tri(m, P3(E, u, y, d), P3(E, u + Math.cos(a0) * r, y + Math.sin(a0) * r, d), P3(E, u + Math.cos(a1) * r, y + Math.sin(a1) * r, d),
        uv(0, 0), uv(Math.cos(a0), Math.sin(a0)), uv(Math.cos(a1), Math.sin(a1)), n);
    }
  };
  /** box along a sloped line in the facade plane (u,y)->(u,y), thickness t perpendicular, depth d0..d1 */
  const slopeBox = (m, E, ua, ya, ub, yb, t, d0, d1) => {
    const du = ub - ua, dy = yb - ya, L = Math.hypot(du, dy);
    const X = [E.tx * du / L, dy / L, E.tz * du / L];
    const Yp = [-E.tx * dy / L, du / L, -E.tz * dy / L];
    const Z = [E.nx, 0, E.nz];
    const c = P3(E, (ua + ub) / 2, (ya + yb) / 2, (d0 + d1) / 2);
    B.boxAxes(m, [c[0] + Yp[0] * t / 2, c[1] + Yp[1] * t / 2, c[2] + Yp[2] * t / 2], X, Yp, Z, L / 2, t / 2, (d1 - d0) / 2);
  };
  const swag = (E, u, y, w, sag) => { // fruit garland: chain of boxes along a parabola
    const n = 5;
    for (let i = 0; i < n; i++) {
      const s0 = -1 + (2 * i) / n, s1 = -1 + (2 * (i + 1)) / n;
      slopeBox(LIME, E, u + s0 * w / 2, y - sag * (1 - s0 * s0), u + s1 * w / 2, y - sag * (1 - s1 * s1), 0.2 - Math.abs(s0 + s1) * 0.03, 0, 0.13);
    }
    for (const s of [-1, 1]) B.boxE(LIME, E, u + s * w / 2 - 0.06, u + s * w / 2 + 0.06, y - 0.55, y + 0.05, 0, 0.1); // hanging ribbons
  };
  const pilaster = (E, u) => {
    B.boxE(GRAN, E, u - 0.88, u + 0.88, 0, Y.plinth, 0, 0.6, { bottom: false });
    B.boxE(LIME, E, u - 0.82, u + 0.82, Y.plinth, Y.base + 0.1, 0, 0.54, { bottom: false });
    B.boxE(LIME, E, u - 0.78, u + 0.78, Y.base + 0.1, Y.base + 0.3, 0, 0.5, { bottom: false }); // torus base
    B.boxE(LIME, E, u - 0.72, u + 0.72, Y.base + 0.3, Y.base + 0.45, 0, 0.45, { bottom: false });
    B.boxE(BRICK, E, u - PIL_W / 2, u + PIL_W / 2, Y.base + 0.45, Y.pilTop, 0, 0.4, { bottom: false, top: false });
    B.boxE(LIME, E, u - 0.72, u + 0.72, Y.pilTop, Y.pilTop + 0.55, 0, 0.46); // capital bell
    B.boxE(LIME, E, u - 0.9, u + 0.9, Y.pilTop + 0.55, Y.capTop, 0, 0.56); // abacus
    for (const s of [-1, 1]) { // scroll volutes
      const c = P3(E, u + s * 0.66, Y.pilTop + 0.42, 0.36);
      hcyl(B, LIME, c, [E.nx, 0, E.nz], 0.2, 0.36, 8);
    }
  };
  const cornerPier = (E, u0, u1, quoin = null) => { // banded (rusticated) brick pier; quoin: 'a' | 'b' corner side
    B.boxE(GRAN, E, u0 - 0.15, u1 + 0.15, 0, Y.plinth, 0, 0.45, { bottom: false });
    B.boxE(LIME, E, u0 - 0.1, u1 + 0.1, Y.plinth, Y.base + 0.12, 0, 0.4, { bottom: false });
    B.boxE(LIME, E, u0 - 0.12, u1 + 0.12, Y.base - 0.05, Y.base + 0.12, 0, 0.44); // base moulding returns round the pier
    const rows = 25, h = (Y.capTop - 0.15 - (Y.base + 0.12)) / rows;
    for (let i = 0; i < rows; i++) {
      const y0 = Y.base + 0.12 + i * h;
      B.boxE(BRICK, E, u0, u1, y0 + 0.07, y0 + h, 0, 0.3, { bottom: true });
      if (quoin && i % 2 === 0) { // limestone quoins, alternating long / short, two courses each
        const w = (i / 2) % 2 ? 0.75 : 1.2, y1 = Math.min(y0 + 2 * h, Y.capTop - 0.15);
        if (quoin === 'a') B.boxE(LIME, E, u0, u0 + 0.3 + w, y0 + 0.07, y1, 0, 0.36);
        else B.boxE(LIME, E, u1 - 0.3 - w, u1, y0 + 0.07, y1, 0, 0.36);
      }
    }
    B.boxE(LIME, E, u0 - 0.04, u1 + 0.04, Y.capTop - 0.15, Y.capTop, 0, 0.45); // capital band under architrave
  };
  const balcony = (E, u) => {
    B.boxE(LIME, E, u - 1.15, u + 1.15, Y.balc, Y.upSill - 0.05, 0, 0.75);
    for (const s of [-1, 1]) {
      B.boxE(LIME, E, u + s * 0.88 - 0.14, u + s * 0.88 + 0.14, Y.balc - 0.45, Y.balc, 0, 0.66, { top: false });
      B.boxE(LIME, E, u + s * 0.88 - 0.11, u + s * 0.88 + 0.11, Y.balc - 0.85, Y.balc - 0.45, 0, 0.36, { top: false });
    }
    const y0 = Y.upSill - 0.05, y1 = y0 + 0.9, d = 0.7;
    K.pbox(B, IRON, E, u - 1.1, u + 1.1, y1 - 0.06, y1, d - 0.03, d + 0.03);
    K.pbox(B, IRON, E, u - 1.1, u + 1.1, y0 + 0.08, y0 + 0.13, d - 0.02, d + 0.02);
    for (const s of [-1, 1]) K.pbox(B, IRON, E, u + s * 1.1 - 0.03, u + s * 1.1 + 0.03, y1 - 0.06, y1, 0, d);
    for (let i = 0; i <= 16; i++) { const uu = u - 1.08 + (2.16 * i) / 16; K.pbox(B, IRON, E, uu - 0.012, uu + 0.012, y0, y1 - 0.06, d - 0.012, d + 0.012, { top: false, bottom: false }); }
    for (const s of [-1, 1]) for (let i = 1; i < 5; i++) { const dd = (d * i) / 5; K.pbox(B, IRON, E, u + s * 1.1 - 0.012, u + s * 1.1 + 0.012, y0, y1 - 0.06, dd - 0.012, dd + 0.012, { top: false, bottom: false }); }
  };
  const upperWindow = (E, u, holes, withBalcony = true) => {
    holes.push({ u0: u - 0.8, u1: u + 0.8, y0: Y.upSill, y1: Y.upHead, glass: GLASS, cell: cell() });
    B.boxE(LIME, E, u - 1.02, u - 0.8, Y.upSill, Y.upHead + 0.22, 0, 0.08, { bottom: false }); // surround
    B.boxE(LIME, E, u + 0.8, u + 1.02, Y.upSill, Y.upHead + 0.22, 0, 0.08, { bottom: false });
    B.boxE(LIME, E, u - 1.02, u + 1.02, Y.upHead, Y.upHead + 0.22, 0, 0.08, { bottom: false });
    B.boxE(LIME, E, u - 1.12, u + 1.12, Y.upHead + 0.22, Y.upHead + 0.42, 0, 0.16);
    if (withBalcony) balcony(E, u);
    else B.boxE(LIME, E, u - 1.1, u + 1.1, Y.upSill - 0.15, Y.upSill, 0, 0.12);
  };
  const archWindow = (E, u, holes) => {
    const h = { u0: u - Y.archR, u1: u + Y.archR, y0: Y.archSill, y1: Y.archTop, arch: true, glass: GLASS, cell: cell() };
    holes.push(h);
    windowTrim(B, LIME, E, h, 'arch');
    const yr = Y.archTop - Y.archR;
    for (const s of [-1, 1]) {
      const ua = s < 0 ? u - Y.archR - 0.26 : u + Y.archR, ub = s < 0 ? u - Y.archR : u + Y.archR + 0.26;
      B.boxE(LIME, E, ua, ub, Y.archSill, yr, 0, 0.05, { bottom: false, top: false });
      B.boxE(LIME, E, ua - 0.05, ub + 0.05, yr - 0.22, yr, 0, 0.1); // impost
    }
    B.boxE(LIME, E, u - 1.3, u + 1.3, Y.base, Y.archSill - 0.1, 0, 0.05, { bottom: false }); // apron panel
  };
  const entryBay = (E, u, holes, baseHoles, roundWindow, label) => {
    baseHoles.push({ u0: u - 0.95, u1: u + 0.95, y0: 0, y1: Y.base, glass: GLASS, cell: 1 });
    // green glazed doors in the reveal
    const dd = -0.17;
    K.pbox(B, GREEN, E, u - 0.95, u + 0.95, 0, 0.9, dd, dd + 0.04);
    for (const uu of [u - 0.95, u - 0.04, u + 0.04 - 0.08, u + 0.87]) K.pbox(B, GREEN, E, uu, uu + 0.08, 0.9, Y.base, dd, dd + 0.04);
    K.pbox(B, GREEN, E, u - 0.95, u + 0.95, 2.35, 2.45, dd, dd + 0.04);
    K.pbox(B, GREEN, E, u - 0.95, u + 0.95, Y.base - 0.08, Y.base, dd, dd + 0.04);
    // carved limestone door surround with pediment
    B.boxE(LIME, E, u - 1.4, u - 0.95, 0, Y.base, 0, 0.2, { bottom: false });
    B.boxE(LIME, E, u + 0.95, u + 1.4, 0, Y.base, 0, 0.2, { bottom: false });
    B.boxE(LIME, E, u - 1.45, u + 1.45, Y.base, Y.base + 0.65, 0, 0.24);
    B.boxE(LIME, E, u - 1.7, u + 1.7, Y.base + 0.65, Y.base + 0.9, 0, 0.42);
    for (const s of [-1, 1]) B.boxE(LIME, E, u + s * 1.55 - 0.16, u + s * 1.55 + 0.16, Y.base - 0.5, Y.base + 0.65, 0, 0.36); // consoles
    const yb = Y.base + 0.9, ya = yb + 1.05;
    B.tri(LIME, P3(E, u - 1.55, yb, 0.12), P3(E, u + 1.55, yb, 0.12), P3(E, u, ya - 0.1, 0.12), [0, 0], [1, 0], [0.5, 1], [E.nx, 0, E.nz]);
    slopeBox(LIME, E, u - 1.75, yb - 0.02, u + 0.02, ya, 0.2, 0, 0.4);
    slopeBox(LIME, E, u - 0.02, ya, u + 1.75, yb - 0.02, 0.2, 0, 0.4);
    B.boxE(LIME, E, u - 0.28, u + 0.28, yb + 0.1, yb + 0.6, 0.12, 0.3); // cartouche in tympanum
    if (label) K.signAt(B, label, E, u, Y.base + 0.22, 0.2, 0.245);
    // wreathed oval window (or carved medallion in the middle bay) above
    const yc = 7.55;
    ring(LIME, E, u, yc, roundWindow ? 0.55 : 0.0, 1.05, 0, roundWindow ? 0.3 : 0.18, 16);
    ring(LIME, E, u, yc, 1.05, 1.25, 0, 0.14, 16);
    if (roundWindow) { disc(GLASS, E, u, yc, 0.56, 0.02, 4); ring(LIME, E, u, yc, 0.5, 0.58, 0, 0.06, 12); }
    else ring(LIME, E, u, yc, 0.55, 0.62, 0.18, 0.24, 14);
    B.boxE(LIME, E, u - 0.5, u + 0.5, yc + 1.15, yc + 1.75, 0, 0.2); // drapery / mask over the wreath
    for (const s of [-1, 1]) B.boxE(LIME, E, u + s * 1.15 - 0.12, u + s * 1.15 + 0.12, yc - 1.3, yc + 0.6, 0, 0.12);
    // carved fruit garland: clusters round the wreath, scroll ears, pendant drops
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, r = 1.12 + (i % 2) * 0.08;
      const cu = u + Math.cos(a) * r, cy = yc + Math.sin(a) * r;
      B.boxE(LIME, E, cu - 0.14, cu + 0.14, cy - 0.14, cy + 0.14, 0.1, 0.3 + (i % 3) * 0.04);
    }
    for (const s of [-1, 1]) {
      hcyl(B, LIME, P3(E, u + s * 1.35, yc + 0.95, 0.14), [E.nx, 0, E.nz], 0.2, 0.26, 8);
      for (let j = 0; j < 3; j++) B.boxE(LIME, E, u + s * 1.32 - 0.1 + j * 0.0, u + s * 1.32 + 0.1, yc - 1.55 - j * 0.3, yc - 1.3 - j * 0.3, 0, 0.18 - j * 0.03);
    }
  };
  const entablature = (E, u0, u1, { crest = true, c0 = false, c1 = false } = {}) => {
    const k = (d) => [u0 - (c0 ? d : 0), u1 + (c1 ? d : 0)];
    const [a, b] = k(0.95);
    let [p, q] = k(0.22); B.boxE(LIME, E, p, q, Y.capTop, Y.capTop + 0.3, 0, 0.22);
    [p, q] = k(0.3); B.boxE(LIME, E, p, q, Y.capTop + 0.3, Y.archiTop, 0, 0.3);
    [p, q] = k(0.35); B.boxE(LIME, E, p, q, Y.wallTop, Y.wallTop + 0.25, 0, 0.35);
    [p, q] = k(0.5); B.boxE(LIME, E, p, q, Y.wallTop + 0.25, Y.wallTop + 0.45, 0, 0.5);
    for (let u = u0 + 0.3; u < u1 - 0.1; u += 0.62) B.boxE(LIME, E, u - 0.09, u + 0.09, Y.wallTop + 0.45, Y.wallTop + 0.78, 0.5, 0.95, { top: false });
    [p, q] = k(1.0); B.boxE(LIME, E, p, q, Y.wallTop + 0.78, Y.cornTop - 0.13, 0, 1.0);
    [p, q] = k(1.08); B.boxE(LIME, E, p, q, Y.cornTop - 0.13, Y.cornTop, 0, 1.08);
    if (crest) {
      B.boxE(LIME, E, a, b, Y.cornTop, Y.cornTop + 0.17, 0.5, 0.95, { bottom: false });
      for (let u = a + 0.45; u < b - 0.2; u += 0.9) {
        B.boxE(LIME, E, u - 0.17, u + 0.17, Y.cornTop + 0.17, Y.cornTop + 0.5, 0.66, 0.84, { bottom: false });
        B.boxE(LIME, E, u - 0.1, u + 0.1, Y.cornTop + 0.5, Y.crestTop, 0.69, 0.81, { bottom: false });
      }
    }
  };
  const frieze = (E, pils, bays, panels, skip = [], style = 'swag') => {
    const yS = Y.archiTop + 0.85, ym = (Y.archiTop + Y.wallTop) / 2;
    const inSkip = (u) => skip.some(([a, b]) => u > a && u < b);
    if (style === 'oval') { // Huntington: oval medallions on the pilaster axes alternating with sunk rectangular panels
      for (const u of pils) if (!inSkip(u)) { ring(LIME, E, u, ym, 0.0, 0.42, 0, 0.1, 14, 1.45); ring(LIME, E, u, ym, 0.42, 0.52, 0, 0.16, 14, 1.4); }
      for (const u of bays) if (!inSkip(u)) { B.boxE(LIME, E, u - 1.25, u + 1.25, Y.archiTop + 0.3, Y.wallTop - 0.3, 0, 0.05); B.boxE(LIME, E, u - 1.05, u + 1.05, Y.archiTop + 0.48, Y.wallTop - 0.48, 0.05, 0.09); }
    } else {
      for (const u of pils) if (!inSkip(u)) hcyl(B, LIME, P3(E, u, Y.archiTop + 0.8, 0.06), [E.nx, 0, E.nz], 0.32, 0.12, 12);
      for (const u of bays) if (!inSkip(u)) swag(E, u, yS + 0.2, 2.6, 0.55);
    }
    for (const [a, b] of panels) {
      B.boxE(LIME, E, a, b, Y.archiTop + 0.25, Y.wallTop - 0.25, 0, 0.06);
      B.boxE(LIME, E, a + 0.2, b - 0.2, Y.archiTop + 0.45, Y.wallTop - 0.45, 0.06, 0.1);
    }
  };
  const plinthRun = (E, u0, u1, gaps = [], c0 = false, c1 = false) => {
    const cuts = [u0, ...gaps.flat(), u1];
    for (let i = 0; i < cuts.length; i += 2) {
      if (cuts[i + 1] - cuts[i] < 0.01) continue;
      const a = cuts[i] - (i === 0 && c0 ? 0.14 : 0), b = cuts[i + 1] + (i + 2 >= cuts.length && c1 ? 0.14 : 0);
      B.boxE(GRAN, E, a, b, 0, Y.plinth, 0, 0.12, { bottom: false, ends: false });
      B.boxE(LIME, E, a, b, Y.base - 0.12, Y.base + 0.08, 0, 0.14, { bottom: false, ends: false });
    }
  };

  // ------------------------------------------------------------------ bay facade (Mass Ave, Huntington, wing ends)
  /** cfg: { u0, u1, piers:[[a,b]], pils:[u], bays:[{u, type:'arch'|'entry'|'blank', round?, label?}], entab:{...}, panels, skip } */
  const bayFacade = (E, cfg) => {
    const holes = [], baseHoles = [];
    for (const [a, b] of cfg.piers) cornerPier(E, a, b);
    for (const u of cfg.pils) pilaster(E, u);
    for (const b of cfg.bays) {
      if (b.type === 'arch') { archWindow(E, b.u, holes); upperWindow(E, b.u, holes); }
      else if (b.type === 'entry') { entryBay(E, b.u, holes, baseHoles, b.round, b.label); upperWindow(E, b.u, holes); }
    }
    holedWall(B, LIME, E, 0, 0, Y.base, baseHoles, { reveal: 0.22, revealMat: LIME, u0: cfg.u0, u1: cfg.u1 });
    holedWall(B, BRICK, E, 0, Y.base, Y.wallTop, holes, { reveal: 0.2, revealMat: LIME, u0: cfg.u0, u1: cfg.u1 });
    plinthRun(E, cfg.u0, cfg.u1, baseHoles.map((h) => [h.u0 - 0.45, h.u1 + 0.45]), cfg.entab.c0, cfg.entab.c1);
    entablature(E, cfg.u0, cfg.u1, cfg.entab);
    frieze(E, cfg.pils, cfg.bays.map((b) => b.u), cfg.panels || [], cfg.skip || [], cfg.frieze);
  };
  const regular = (L, nb) => {
    const us = [], pils = [], PITCH = (L - 2 * PIER_W + PIL_W) / nb;
    for (let k = 0; k < nb; k++) us.push(L / 2 + (k - (nb - 1) / 2) * PITCH);
    for (let k = 0; k < nb - 1; k++) pils.push(L / 2 + (k + 0.5 - (nb - 1) / 2) * PITCH);
    return { us, pils };
  };

  // Massachusetts Ave: corner pier | 5 arched bays | 3 entrance bays | 5 arched bays | corner pier
  {
    const E = F.mass, L = E.L, { us, pils } = regular(L, 13);
    const lab = K.sign('HORTICULTURAL HALL', { font: '600 52px "Times New Roman", Georgia, serif', fg: '#6b6455', h: 64, letterSpacing: 4 });
    const bays = us.map((u, k) => (k >= 5 && k <= 7 ? { u, type: 'entry', round: k !== 6, label: k === 6 ? lab : null } : { u, type: 'arch' }));
    const ins = [L / 2 - 7.4, L / 2 + 7.4];
    bayFacade(E, {
      u0: 0, u1: L, piers: [[-0.3, PIER_W], [L - PIER_W, L + 0.3]], pils, bays,
      entab: { c0: true, c1: true, crest: true }, panels: [[0.2, PIER_W - 0.2], [L - PIER_W + 0.2, L - 0.2], ins], skip: [ins],
    });
    const t = K.sign('MASSACHUSETTS HORTICULTURAL SOCIETY', { font: 'bold 66px "Times New Roman", Georgia, serif', fg: '#3f3a32', h: 74, pad: 12, letterSpacing: 3 });
    const sh = Math.min(0.7, 14.2 / t.aspect);
    K.signAt(B, t, E, L / 2, (Y.archiTop + Y.wallTop) / 2 - sh / 2, sh, 0.105);
    { // flagpole slanting out from the centre upper window, flag hanging from it
      const u = us[6], y0 = Y.upSill + 1.0, len = 3.4, ang = 1.0;
      const dir = [E.nx * Math.sin(ang), Math.cos(ang), E.nz * Math.sin(ang)];
      const base = P3(E, u + 0.3, y0, 0.15), mid = [base[0] + dir[0] * len / 2, base[1] + dir[1] * len / 2, base[2] + dir[2] * len / 2];
      const side = [E.tx, 0, E.tz], up = [dir[1] * side[2] - dir[2] * side[1], dir[2] * side[0] - dir[0] * side[2], dir[0] * side[1] - dir[1] * side[0]];
      const n0 = B.acc('paint').u.length; B.boxAxes('paint', mid, dir, up, side, len / 2, 0.025, 0.025); K.repaint(B, BRONZE, n0);
      const at = (t, dy) => [base[0] + dir[0] * len * t + E.tx * dy * 0.6, base[1] + dir[1] * len * t + dy, base[2] + dir[2] * len * t + E.tz * dy * 0.6]; // flag swung toward the facade plane
      const fl = K.paint('#4a1c22');
      K.pq(B, fl, at(0.45, 0), at(0.98, 0), at(0.98, -1.25), at(0.45, -1.15), [E.nx, 0, E.nz]);
      K.pq(B, fl, at(0.45, 0), at(0.45, -1.15), at(0.98, -1.25), at(0.98, 0), [-E.nx, 0, -E.nz]);
    }
    // bronze lanterns on brackets either side of the main door
    for (const u of [pils[5], pils[6]]) {
      const [x, , z] = P3(E, u, 0, 0.75);
      K.pbox(B, BRONZE, E, u - 0.04, u + 0.04, 4.55, 4.65, 0.25, 0.75);
      B.cyl('lampGlow', x, z, 4.65, 5.05, 0.17, 0.17, 8, true);
      K.pbox(B, BRONZE, E, u - 0.12, u + 0.12, 5.05, 5.15, 0.63, 0.87);
    }
  }
  // Huntington Ave: corner pier | 5 arched bays | corner pier
  {
    const E = F.hunt, L = E.L, { us, pils } = regular(L, 5);
    bayFacade(E, {
      u0: 0, u1: L, piers: [[-0.3, PIER_W], [L - PIER_W, L + 0.3]], pils, bays: us.map((u) => ({ u, type: 'arch' })),
      entab: { crest: true, c0: true, c1: true }, panels: [[0.2, PIER_W - 0.2], [L - PIER_W + 0.2, L - 0.2]], frieze: 'oval',
    });
  }
  // NE (plaza) side: SE-wing end [0,17] and NW-wing end [50.7,63] full height, exhibition-hall wall between (10.6 m)
  {
    const E = F.ne, L = E.L, w1 = 17.0, w2 = 50.7;
    bayFacade(E, {
      u0: 0, u1: w1, piers: [[-0.3, PIER_W]], pils: [7.55, 11.95, 16.35],
      bays: [{ u: 5.35, type: 'arch' }, { u: 9.75, type: 'arch' }, { u: 14.15, type: 'arch' }],
      entab: { crest: true, c0: true }, panels: [[0.2, PIER_W - 0.2]],
    });
    bayFacade(E, {
      u0: w2, u1: L, piers: [[L - PIER_W, L + 0.3]], pils: [L - 11.95, L - 7.55],
      bays: [{ u: L - 9.75, type: 'arch' }, { u: L - 5.35, type: 'arch' }],
      entab: { crest: false, c1: true }, panels: [[L - PIER_W + 0.2, L - 0.2]],
    });
    const holes = [];
    for (let u = w1 + 2.2; u < w2 - 1.5; u += 3.4) {
      holes.push({ u0: u - 0.7, u1: u + 0.7, y0: 2.2, y1: 4.4, glass: GLASS, cell: cell() });
      holes.push({ u0: u - 0.7, u1: u + 0.7, y0: 5.8, y1: 8.4, glass: GLASS, cell: cell() });
      B.boxE(LIME, E, u - 0.8, u + 0.8, 2.08, 2.2, 0, 0.08); B.boxE(LIME, E, u - 0.8, u + 0.8, 5.68, 5.8, 0, 0.08);
      B.boxE(LIME, E, u - 0.85, u + 0.85, 8.4, 8.62, 0, 0.06); B.boxE(LIME, E, u - 0.85, u + 0.85, 4.4, 4.62, 0, 0.06);
    }
    holedWall(B, BRICK, E, 0, 1.0, 10.3, holes, { reveal: 0.18, revealMat: LIME, u0: w1, u1: w2 });
    B.boxE(LIME, E, w1, w2, 0, 1.0, 0, 0.06, { bottom: false, ends: false });
    B.boxE(GRAN, E, w1, w2, 0, 0.45, 0, 0.12, { bottom: false, ends: false });
    B.boxE(LIME, E, w1, w2, 9.6, 9.85, 0, 0.12, { ends: false });
    B.boxE(LIME, E, w1, w2, 10.3, 10.65, -0.3, 0.2, { ends: false });
  }
  // NW end: pedimented hall gable [0,21.6] (arched portal + window above), flat-corniced Mass Ave wing end beyond
  {
    const E = F.nw, L = E.L, pc = 10.8, pw = 21.6;
    const holes = [], baseHoles = [];
    cornerPier(E, -0.3, PIER_W, 'a'); cornerPier(E, L - PIER_W, L + 0.3, 'b');
    for (const u of [4.6, 17.0, L - 7.55]) pilaster(E, u);
    // arched portal with fanlight
    const portal = { u0: pc - 1.6, u1: pc + 1.6, y0: 0, y1: 6.1, arch: true, glass: GLASS, cell: 0 };
    holes.push(portal); baseHoles.push(portal);
    windowTrim(B, LIME, E, portal, 'arch', { sill: false });
    { // broad rusticated limestone surround: jamb blocks, imposts, voussoir ring + big keystone
      const yr = portal.y1 - 1.6;
      for (const s of [-1, 1]) {
        const ua = s < 0 ? pc - 2.3 : pc + 1.6, ub = ua + 0.7;
        for (let y = 0; y < yr - 0.05; y += 0.6) B.boxE(LIME, E, ua - (Math.round(y / 0.6) % 2 ? 0 : s * 0.0) - (s < 0 && Math.round(y / 0.6) % 2 ? 0.2 : 0), ub + (s > 0 && Math.round(y / 0.6) % 2 ? 0.2 : 0), y, Math.min(y + 0.55, yr), 0, 0.22, { bottom: false });
        B.boxE(LIME, E, ua - 0.1, ub + 0.1, yr - 0.3, yr, 0, 0.32); // impost
      }
      ring(LIME, E, pc, yr, 1.62, 2.3, 0, 0.22, 14, 1);
      B.boxE(LIME, E, pc - 0.32, pc + 0.32, portal.y1 - 0.15, portal.y1 + 0.9, 0, 0.4); // keystone
      B.boxE(LIME, E, pc - 2.6, pc + 2.6, portal.y1 + 0.9, portal.y1 + 1.15, 0, 0.3); // string course over the portal
    }
    K.pbox(B, GREEN, E, pc - 1.6, pc + 1.6, 3.0, 3.1, -0.2, -0.16);
    K.pbox(B, GREEN, E, pc - 0.05, pc + 0.05, 0, 3.0, -0.2, -0.16);
    { // arched window over the portal with limestone architrave + keystone
      const h = { u0: pc - 1.0, u1: pc + 1.0, y0: Y.upSill - 0.6, y1: Y.upHead + 0.5, arch: true, glass: GLASS, cell: 3 };
      holes.push(h);
      windowTrim(B, LIME, E, h, 'arch');
      for (const s of [-1, 1]) B.boxE(LIME, E, s < 0 ? pc - 1.3 : pc + 1.0, s < 0 ? pc - 1.0 : pc + 1.3, h.y0, h.y1 - 1.0, 0, 0.1, { bottom: false });
      B.boxE(LIME, E, pc - 0.24, pc + 0.24, h.y1 - 0.1, h.y1 + 0.55, 0, 0.22);
      B.boxE(LIME, E, pc - 1.4, pc + 1.4, h.y0 - 0.18, h.y0, 0, 0.2);
      for (const s of [-1, 1]) B.boxE(LIME, E, pc + s * 0.9 - 0.15, pc + s * 0.9 + 0.15, h.y0 - 0.6, h.y0 - 0.18, 0, 0.16);
    }
    archWindow(E, L - 5.35, holes); upperWindow(E, L - 5.35, holes);
    holedWall(B, LIME, E, 0, 0, Y.base, baseHoles, { reveal: 0.25, revealMat: LIME, u0: 0, u1: L });
    holedWall(B, BRICK, E, 0, Y.base, Y.wallTop, holes, { reveal: 0.25, revealMat: LIME, u0: 0, u1: L });
    plinthRun(E, 0, L, [[pc - 2.1, pc + 2.1]], true, true);
    entablature(E, 0, pw, { crest: false, c0: true });
    entablature(E, pw, L, { crest: true, c1: true });
    frieze(E, [4.6, 17.0, L - 7.55], [L - 5.35], [[0.2, PIER_W - 0.2], [L - PIER_W + 0.2, L - 0.2], [pc - 2.6, pc + 2.6]]);
    // pediment: brick tympanum + raking cornices + roundel
    const yb = Y.cornTop, ya = 21.1;
    B.tri(BRICK, P3(E, 0.6, yb, 0), P3(E, pw - 0.6, yb, 0), P3(E, pc, ya, 0), [0.6, yb], [pw - 0.6, yb], [pc, ya], [E.nx, 0, E.nz]);
    slopeBox(LIME, E, -1.0, yb - 0.2, pc, ya + 0.05, 0.6, -0.2, 1.08);
    slopeBox(LIME, E, pc, ya + 0.05, pw + 1.0, yb - 0.2, 0.6, -0.2, 1.08);
    slopeBox(LIME, E, -0.6, yb + 0.25, pc, ya - 0.35 + 0.25, 0.22, 0, 0.35);
    slopeBox(LIME, E, pc, ya - 0.35 + 0.25, pw + 0.6, yb + 0.25, 0.22, 0, 0.35);
    ring(LIME, E, pc, 19.35, 0.45, 0.75, 0, 0.2, 16, 1.15);
    ring(LIME, E, pc, 19.35, 0.75, 1.05, 0, 0.12, 16, 1.1); // cartouche frame
    disc(GLASS, E, pc, 19.35, 0.46, 0.03, 8, 12);
    for (const s of [-1, 1]) slopeBox(LIME, E, pc + s * 0.9, 19.9, pc + s * 1.9, 19.0, 0.32, 0, 0.14); // scroll / drapery wings
    B.boxE(LIME, E, pc - 0.35, pc + 0.35, 20.15, 20.55, 0, 0.22); // crest of cartouche
    B.boxE(LIME, E, pc - 0.6, pc + 0.6, ya + 0.3, ya + 0.95, 0.3, 0.8); // apex acroterion
  }
  // corner cartouches (acroteria) on the cornice at the W, S and E corners
  for (const [c, ea, eb] of [[C.W, F.nw, F.mass], [C.S, F.mass, F.hunt], [C.E, F.hunt, F.ne]]) {
    const ox = ea.nx + eb.nx, oz = ea.nz + eb.nz, ol = Math.hypot(ox, oz);
    const x = c[0] + (ox / ol) * 0.75, z = c[1] + (oz / ol) * 0.75, rot = Math.atan2(ox, oz);
    B.box(LIME, x, z, 1.3, 0.55, Y.cornTop, Y.cornTop + 0.9, rot);
    B.box(LIME, x, z, 0.9, 0.45, Y.cornTop + 0.9, Y.cornTop + 1.45, rot);
    hcyl(B, LIME, [x, Y.cornTop + 1.6, z], [ox / ol, 0, oz / ol], 0.3, 0.4, 10);
  }

  // ------------------------------------------------------------------ roofs + court walls from BPDA massing
  try {
    const raw = await getBpdaRaw('w29741813');
    if (raw && raw.indices.length) addBpdaRoofs(B, raw, poly, { ROOF, BRICK, LIME });
  } catch (e) { console.warn('[east:horticulture-hall] bpda roof failed', e); }

  K.flush(B, 'horticulture-hall', { maxDraws: 12, maxTris: 60000 });

  // ------------------------------------------------------------------ colliders, label
  K.collide(poly, 0, 19);
  const E = F.mass, uc = E.L / 2;
  const [tx, , tz] = P3(E, uc, 0, 9);
  const [ex, , ez] = P3(E, uc, 0, 0);
  const [lx, , lz] = P3(E, uc, 0, -12);
  K.label({ name: 'Horticulture Hall', zh: '园艺大厅', poly, x: lx, z: lz, teleport: { x: tx, z: tz, yaw: yawTo(tx, tz, ex, ez) } });
  void THREE;
}

// BPDA roof faces (hipped wings, gable over the NW end, skylit hall monitor, low court roof, chimney) and the court-facing
// walls; vertices outside the OSM footprint are pulled onto it so nothing pokes out from behind the cornice.
function addBpdaRoofs(B, raw, poly, { ROOF, BRICK, LIME }) {
  const P = raw.positions, I = raw.indices;
  const n = poly.length;
  const clamp = (x, z) => {
    if (pointInPoly(x, z, poly)) return [x, z];
    let best = null, bd = Infinity;
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
      const px = a[0] + dx * t, pz = a[1] + dz * t, d = (px - x) ** 2 + (pz - z) ** 2;
      if (d < bd) { bd = d; best = [px, pz]; }
    }
    return best;
  };
  const distEdge = (x, z) => {
    let bd = Infinity;
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
      bd = Math.min(bd, Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z));
    }
    return bd;
  };
  for (let t = 0; t < I.length; t += 3) {
    const v = [0, 1, 2].map((k) => [P[I[t + k] * 3], P[I[t + k] * 3 + 1], P[I[t + k] * 3 + 2]]);
    const cx = (v[0][0] + v[1][0] + v[2][0]) / 3, cz = (v[0][2] + v[1][2] + v[2][2]) / 3;
    const e1 = [v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]], e2 = [v[2][0] - v[0][0], v[2][1] - v[0][1], v[2][2] - v[0][2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
    const L = Math.hypot(nx, ny, nz); if (L < 1e-6) continue;
    nx /= L; ny /= L; nz /= L;
    const ymax = Math.max(v[0][1], v[1][1], v[2][1]), ymin = Math.min(v[0][1], v[1][1], v[2][1]);
    if (ny >= 0.5) {
      if (ymax < 9) continue;
      const q = v.map(([x, y, z]) => { const [a, b] = clamp(x, z); return [a, y + 0.02, b]; });
      let m = ROOF;
      if (ymax < 10.8 && ymin > 10) m = 'roofTar';                  // low court roof around the hall
      else if (ny < 0.86 && ymin > 10 && ymax < 15.5) m = 'darkGlass'; // skylight slopes of the hall monitor
      const uv = q.map(([x, , z]) => [x, -z]);
      B.tri(m, q[0], q[1], q[2], uv[0], uv[1], uv[2], [nx, ny, nz]);
    } else if (Math.abs(ny) < 0.5) {
      if (!pointInPoly(cx, cz, poly) || distEdge(cx, cz) < 1.0 || ymax < 10.6) continue;
      const tx = -nz, tz = nx;
      const q = v.map(([x, y, z]) => [x, Math.max(y, 10.2), z]);
      const uv = q.map(([x, y, z]) => [x * tx + z * tz, y]);
      B.tri(ymin > 17.5 ? LIME : BRICK, q[0], q[1], q[2], uv[0], uv[1], uv[2], [nx, 0, nz]);
    }
  }
}
