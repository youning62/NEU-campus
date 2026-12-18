// NEU rowhouse residences: Columbus Ave 764–778, Cunard St 31–41 and 10 Coventry St (region columbus).
// Measurements: research/buildings/columbus-cunard-rowhouses/spec.md (Mapillary 2017 + 2026 frames,
// BPDA BOS-N2E3F-DUSNG-T12G6 / BOS-ZWTUI-579IF-ZNYLJ roof prints per house).
//   764/768 Columbus  red brick, white quoins / lintels / ground-floor entablature, dark bracketed cornice, 14.1 m
//   772–778 Columbus  one grey-brown stone block (3 storeys over a raised basement), cornice 12.1 m,
//                     slate mansard to 14.4 m with 3 segmental-pediment dormers, corner shopfront wrapping onto Cunard St
//   41/39/37 Cunard   grey painted brick, 4 storeys, stone architraves with cornice hoods, dark bracketed cornice, 11.6–11.8 m
//   35/33/31 Cunard   cream brick, 5 storeys, round-arched doors, canted oriel bays (35, 33 maroon, 31 green), 16.7 m
//   10 Coventry St    6-storey 2000s infill: red-brick base with tan bands, tan upper walls with red piers, grey metal bays, 20.5 m
// Geometry: two vertex-coloured materials (textured masonry + smooth paint/trim) + kit glass (lit/unlit) + 1 sign.
import { Kit, footprintEdges } from '../../lib/facadeKit.js';
import { label } from './_kit/index.js';
import { canvasTexture, rng } from '../../../core/util.js';
import { VC, shiftFrame } from './_columbus-cunard-rowhouses/vc.js';

export const meta = {
  name: 'Columbus Ave 764–778 / Cunard St 31–41 / 10 Coventry St (NEU residences)',
  zh: '哥伦布大道—库纳德街联排宿舍',
  region: 'columbus',
  sources: [
    'mapillary:984333454742613', 'mapillary:1038977469208250', 'mapillary:2332759527263524', 'mapillary:1023105944139606',
    'mapillary:1751361309280163', 'mapillary:272912031160196', 'mapillary:205559584535370', 'mapillary:1067951323614627',
    'mapillary:890045218511266', 'mapillary:796116287702419', 'mapillary:180697177317082', 'mapillary:310312094007487',
    'bpda:BOS-N2E3F-DUSNG-T12G6', 'bpda:BOS-ZWTUI-579IF-ZNYLJ', 'bpda:ortho-2023',
  ],
};
export const replaces = ['w405512608', 'w405512616', 'w29650876', 'w405512613', 'w405512615', 'w405512611', 'w405512610',
  'w405512609', 'w405512614', 'w405512612', 'w181011202'];

// ---------------------------------------------------------------- footprints (game x/z)
// Columbus 772–778 fronts moved ≈1 m forward onto the 764 building line (BPDA roof print + no visible return in photos).
const POLY = {
  c764: [[235.9, 296.7], [253.2, 283.4], [259.5, 291.5], [241.8, 304.7]],
  c772: [[230.06, 301.17], [235.9, 296.69], [241.8, 304.7], [246.6, 311.2], [240.8, 315.6], [234.7, 307.3]],
  c774: [[224.75, 305.28], [230.06, 301.17], [234.7, 307.3], [232.9, 308.7], [238.1, 315.8], [234.6, 318.4]],
  c776: [[234.6, 318.4], [236.5, 321.1], [230.0, 326.0], [218.32, 310.18], [224.75, 305.28]],
  n41: [[243.8, 315.7], [247.3, 320.3], [233.4, 330.6], [230.0, 326.0], [236.5, 321.1]],
  n39: [[247.3, 320.3], [250.1, 324.1], [243.0, 329.3], [244.0, 330.6], [237.1, 335.7], [233.4, 330.6]],
  n37: [[244.0, 330.6], [245.0, 332.0], [252.0, 326.8], [255.1, 330.9], [241.3, 341.2], [237.1, 335.7]],
  n35: [[255.1, 330.9], [257.9, 334.7], [252.0, 339.1], [252.7, 340.2], [244.9, 346.0], [241.3, 341.2]],
  n33: [[252.7, 340.2], [253.5, 341.2], [260.0, 336.5], [260.6, 337.3], [262.5, 339.8], [248.1, 350.5], [244.9, 346.0]],
  n31: [[262.5, 339.8], [264.9, 338.1], [268.6, 343.2], [251.9, 355.6], [248.1, 350.5]],
  cov: [[247.6, 303.8], [260.2, 294.6], [288.2, 333.0], [275.7, 342.2]],
};
// outline of the 772–778 block (party walls inside it are not drawn: they would pierce the mansard)
const GREY = [[218.32, 310.18], [224.75, 305.28], [230.06, 301.17], [235.9, 296.69], [241.8, 304.7], [246.6, 311.2], [240.8, 315.6],
  [234.7, 307.3], [232.9, 308.7], [238.1, 315.8], [234.6, 318.4], [236.5, 321.1], [230.0, 326.0]];

// BPDA roof prints (m above grade)
const H = { c764: 14.1, greyCornice: 12.1, grey: 14.4, n41: 11.8, n39: 11.8, n37: 11.6, n35: 16.7, n33: 16.7, n31: 16.7, cov: 20.5 };
const MANS_D = 1.0; // mansard set-back at 14.4

// colours (sunlit-equivalent; Columbus-side frames are in shade, Cunard 2017 frames sunlit)
const C = {
  red: '#9a5446', white: '#e6e2d7', corn764: '#5e3d35',
  grey: '#8b8276', greyTrim: '#aba393', slate: '#4f575e', greyCorn: '#958d80',
  paint: '#b9bcb0', hood: '#d6d3c8', cornCun: '#3c3f3e', greenFr: '#3d524d',
  cream: '#d8cfaa', brown: '#9c6a55', maroon: '#7c302b', green: '#7aa892',
  covRed: '#93503f', covTan: '#c3ae8f', covBand: '#cdb48c', metal: '#7d848a',
  dark: '#2a2c2d', frameW: '#e7e4dc', door: '#3a2c24', doorGreen: '#2e3f37', granite: '#9d988e',
  roof: '#5e6061', roofWhite: '#d9d9d4', roofCov: '#55585a', roofStrip: '#aeb0ac', mech: '#a3a5a3', glass: '#33404b',
};

export async function build(ctx) {
  const THREE = ctx.THREE;
  const kit = new Kit(ctx, { seed: 'columbus-cunard-rowhouses' });
  const R = rng('cunard-rows');
  const M = new VC(THREE); // masonry (brick-textured)
  const S = new VC(THREE); // smooth: trims, cornices, bays, frames, doors, roofs, slate, metal
  const G0 = kit.bucket('glass', C.glass), G1 = kit.bucket('glassLit', C.glass);
  const glassQ = (F, ua, ub, ya, yb, w, lit = 0.4) => kit.quad(F, R() < lit ? G1 : G0, 'n', ua, ub, ya, yb, w, w);
  const frame = (a, b) => kit.frame(a, b);

  // -------------------------------------------------------------- generic pieces
  function win(B, F, ua, ub, ya, yb, o = {}) {
    const r = o.recess ?? 0.12, wc = o.wall;
    B.quad(F, 'r', ua - 0.001, ua, ya, yb, -r, 0, wc); B.quad(F, 'l', ub, ub + 0.001, ya, yb, -r, 0, wc);
    B.quad(F, 'u', ua, ub, ya - 0.001, ya, -r, 0, wc); B.quad(F, 'd', ua, ub, yb, yb + 0.001, -r, 0, wc);
    glassQ(F, ua, ub, ya, yb, -r, o.lit ?? 0.4);
    const fc = o.frame || C.dark, fw = 0.06, fd = -r + 0.05;
    S.box(F, ua, ub, ya, ya + fw, -r, fd, fc, 'nu'); S.box(F, ua, ub, yb - fw, yb, -r, fd, fc, 'nd');
    S.box(F, ua, ua + fw, ya, yb, -r, fd, fc, 'nr'); S.box(F, ub - fw, ub, ya, yb, -r, fd, fc, 'nl');
    if (o.rail !== false && yb - ya > 1.0) { const ym = ya + (yb - ya) * 0.52; S.box(F, ua, ub, ym - 0.035, ym + 0.035, -r, fd + 0.02, fc, 'nud'); }
    for (let k = 1; k <= (o.mv || 0); k++) { const u = ua + ((ub - ua) * k) / (o.mv + 1); S.box(F, u - 0.035, u + 0.035, ya, yb, -r, fd, fc, 'nlr'); }
    if (o.sill) S.box(F, ua - 0.07, ub + 0.07, ya - 0.08, ya, -r, 0.06, o.sill, 'nlrud');
    if (o.lintel) S.box(F, ua - (o.lext ?? 0.1), ub + (o.lext ?? 0.1), yb, yb + (o.lh ?? 0.22), 0, o.ld ?? 0.035, o.lintel, 'nlrud');
    if (o.hood) { // stone architrave + cornice hood (Cunard 41–37)
      const h = o.hood, aw = 0.11;
      S.box(F, ua - aw, ua, ya, yb, 0, 0.04, h, 'nlr'); S.box(F, ub, ub + aw, ya, yb, 0, 0.04, h, 'nlr');
      S.box(F, ua - aw, ub + aw, yb, yb + 0.2, 0, 0.04, h, 'nlr');
      S.box(F, ua - aw - 0.08, ub + aw + 0.08, yb + 0.2, yb + 0.32, 0, 0.13, h, 'nlrud');
    }
  }
  // round-arched opening (door / window): hole is [ua,ub,ya,yb]; arch springs at yb - rad
  function archOpen(B, F, ua, ub, ya, yb, wallC, ringC, { door = null, recess = 0.25, lit = 0.6 } = {}) {
    const rad = (ub - ua) / 2, yc = yb - rad, cu = (ua + ub) / 2, N = [F.n[0], 0, F.n[1]], seg = 8;
    B.quad(F, 'r', ua - 0.001, ua, ya, yc, -recess, 0, wallC); B.quad(F, 'l', ub, ub + 0.001, ya, yc, -recess, 0, wallC);
    const P = (a, rr, w) => F.L(cu - Math.cos(a) * rr, yc + Math.sin(a) * rr, w);
    for (let k = 0; k < seg; k++) {
      const a0 = Math.PI * (k / seg), a1 = Math.PI * ((k + 1) / seg);
      const corner = k < seg / 2 ? F.L(ua, yb, 0) : F.L(ub, yb, 0);
      B.tri(corner, P(a1, rad, 0), P(a0, rad, 0), N, [0, 0], [0, 0], [0, 0], wallC);          // wall in the spandrels
      kit.bucket('glassLit', C.glass).tri(F.L(cu, yc, -recess), P(a0, rad, -recess), P(a1, rad, -recess), N, [0, 0], [0, 0], [0, 0]); // fanlight
      // soffit of the arch
      const m = (a0 + a1) / 2, sn = [Math.cos(m) * F.t[0], -Math.sin(m), Math.cos(m) * F.t[1]];
      B.tri(P(a0, rad, 0), P(a1, rad, 0), P(a1, rad, -recess), sn, [0, 0], [1, 0], [1, 1], wallC);
      B.tri(P(a0, rad, 0), P(a1, rad, -recess), P(a0, rad, -recess), sn, [0, 0], [1, 1], [0, 1], wallC);
      // stone / brick arch ring
      S.tri(P(a0, rad, 0.04), P(a0, rad + 0.2, 0.04), P(a1, rad + 0.2, 0.04), N, [0, 0], [0, 1], [1, 1], ringC);
      S.tri(P(a0, rad, 0.04), P(a1, rad + 0.2, 0.04), P(a1, rad, 0.04), N, [0, 0], [1, 1], [1, 0], ringC);
    }
    S.box(F, cu - 0.11, cu + 0.11, yb - 0.02, yb + 0.26, 0, 0.07, ringC, 'nlrud'); // keystone
    S.box(F, ua, ub, yc - 0.05, yc, -recess, -recess + 0.06, C.dark, 'nud');         // transom bar
    if (door) S.quad(F, 'n', ua, ub, ya, yc - 0.05, -recess, -recess, door);
    else glassQ(F, ua, ub, ya, yc - 0.05, -recess, lit);
  }
  function steps(F, ua, ub, n, top, depth = 0.3) {
    const y0 = 0.15, h = (top - y0) / n;
    for (let s = 0; s < n; s++) S.box(F, ua, ub, y0 + s * h - 0.15, y0 + (s + 1) * h, 0, (n - s) * depth, C.granite, 'nlru');
  }
  function quoins(F, u, side, y0, y1, col) { // side +1: blocks extend toward +u from u, -1: toward -u
    let k = 0;
    for (let y = y0; y < y1 - 0.1; y += 0.34, k++) {
      const w = k % 2 ? 0.32 : 0.52, ya = y + 0.02, yb = Math.min(y + 0.32, y1);
      const a = side > 0 ? u : u - w, b = side > 0 ? u + w : u;
      S.box(F, a, b, ya, yb, 0, 0.035, col, side > 0 ? 'nrud' : 'nlud');
    }
  }
  // outward-oriented triangle (normal flipped toward ref direction)
  function triOut(B, a, b, c, ref, col) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const l = Math.hypot(...n) || 1; n = n.map((v) => v / l);
    if (n[0] * ref[0] + n[1] * ref[1] + n[2] * ref[2] < 0) n = n.map((v) => -v);
    B.tri(a, b, c, n, [a[0] + a[2], a[1]], [b[0] + b[2], b[1]], [c[0] + c[2], c[1]], col);
  }
  function flat(B, ring, y, col, holes = []) {
    const toV = (r) => r.map(([x, z]) => new THREE.Vector2(x, -z));
    const shape = new THREE.Shape(toV(ring));
    for (const h of holes) shape.holes.push(new THREE.Path(toV(h)));
    const g = new THREE.ShapeGeometry(shape), pos = g.attributes.position, idx = g.index.array;
    for (let k = 0; k < idx.length; k += 3) {
      const v = [idx[k], idx[k + 1], idx[k + 2]].map((i) => [pos.getX(i), y, -pos.getY(i)]);
      B.tri(v[0], v[1], v[2], [0, 1, 0], [v[0][0], v[0][2]], [v[1][0], v[1][2]], [v[2][0], v[2][2]], col);
    }
    g.dispose();
  }
  function block(B, q, y0, y1, col, top = true) { // prism over a convex ring
    const cx = q.reduce((s, p) => s + p[0], 0) / q.length, cz = q.reduce((s, p) => s + p[1], 0) / q.length;
    for (let i = 0; i < q.length; i++) {
      const a = q[i], b = q[(i + 1) % q.length], ref = [(a[0] + b[0]) / 2 - cx, 0, (a[1] + b[1]) / 2 - cz];
      triOut(B, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], ref, col);
      triOut(B, [a[0], y0, a[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], ref, col);
    }
    if (top) flat(B, q, y1, col);
  }
  // plain walls on all footprint edges except street facades; optional rear windows (flush, cheap)
  const FACADE_SEGS = [];
  const onSeg = (p, [a, b]) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), s = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L;
    const d = Math.abs((p[0] - a[0]) * dz - (p[1] - a[1]) * dx) / L;
    return d < 0.25 && s > -0.3 && s < L + 0.3;
  };
  function walls(B, poly, y1, col, { rear = null, rows = [], y0 = 0 } = {}) {
    for (const e of footprintEdges(poly)) {
      if (FACADE_SEGS.some((sg) => onSeg(e.a, sg) && onSeg(e.b, sg))) continue;
      const F = frame(e.a, e.b);
      B.quad(F, 'n', 0, F.len, y0, y1, 0, 0, col);
      const isRear = rear && rear.some((az) => Math.abs(((e.az - az + 540) % 360) - 180) < 20);
      if (isRear && F.len > 2.5) {
        const n = Math.max(1, Math.floor((F.len - 1.2) / 2.4)), sp = F.len / n;
        for (const [s, h] of rows) for (let k = 0; k < n; k++) {
          const u = sp * (k + 0.5);
          glassQ(F, u - 0.45, u + 0.45, s, h, 0.02, 0.35);
          S.box(F, u - 0.52, u + 0.52, s - 0.07, s, 0, 0.06, C.granite, 'nud');
          S.box(F, u - 0.52, u + 0.52, h, h + 0.12, 0, 0.04, C.granite, 'nd');
        }
      }
    }
  }

  // ================================================================ 764/768 Columbus (red brick)
  const F764 = frame([253.2, 283.4], [235.9, 296.7]);       // Columbus Ave front, a = Coventry corner
  const F764c = frame([259.5, 291.5], [253.2, 283.4]);      // Coventry St flank, b = Columbus corner
  FACADE_SEGS.push([[253.2, 283.4], [235.9, 296.7]], [[259.5, 291.5], [253.2, 283.4]]);
  function facade764(F, cov) {
    const L = F.len, top = H.c764, holes = [], ws = [], bas = [];
    const rows = [[5.0, 7.0], [8.3, 10.3], [11.5, 13.2]];
    const U = cov ? [1.6, 3.3, 5.0, 6.7, 8.8] : [2.14, 4.16, 5.91, 7.67, 9.81, 11.79, 13.27, 16.26, 17.9, 19.34, 20.74];
    for (const [s, h] of rows) for (const u of U) ws.push([u - 0.5, u + 0.5, s, h]);
    if (!cov) for (const [s, h] of [[7.0, 8.8], [10.3, 12.1]]) ws.push([14.35, 15.15, s, h]); // stair landings
    const G = cov ? [1.6, 3.3, 6.7, 8.8] : [1.3, 3.55, 7.12, 9.42, 16.5, 18.06, 19.6, 21.1];
    for (const u of G) { ws.push([u - 0.5, u + 0.5, 1.25, 3.3]); bas.push([u - 0.45, u + 0.45, 0.32, 0.92]); }
    const doors = cov ? [[4.5, 5.5, 0.15, 2.7]] : [[11.55, 13.35, 0.15, 3.5], [14.25, 15.05, 0.15, 2.6]];
    holes.push(...ws, ...bas, ...doors);
    M.wall(F, 0, L, 0, top, holes, C.red);
    for (const h of ws) win(M, F, ...h, { wall: C.red, sill: C.white, lintel: C.white, lh: 0.24, lext: 0.12 });
    for (const [ua, ub, ya, yb] of bas) { // basement lights with grilles
      win(M, F, ua, ub, ya, yb, { wall: C.red, lit: 0, rail: false, mv: 3, frame: C.dark });
      S.box(F, ua - 0.08, ub + 0.08, yb, yb + 0.12, 0, 0.03, C.white, 'nud');
    }
    for (const [ua, ub, ya, yb] of doors) {
      const r = 0.3;
      M.quad(F, 'r', ua - 0.001, ua, ya, yb, -r, 0, C.red); M.quad(F, 'l', ub, ub + 0.001, ya, yb, -r, 0, C.red); M.quad(F, 'd', ua, ub, yb, yb + 0.001, -r, 0, C.red);
      if (ub - ua > 1.2) { // main entrance: glazed double door + transom in a white pilaster surround
        glassQ(F, ua, ub, ya, 2.75, -r, 1); glassQ(F, ua, ub, 2.85, yb, -r, 1);
        S.box(F, ua, ub, 2.75, 2.85, -r, -r + 0.08, C.frameW, 'nud');
        for (const u of [ua, (ua + ub) / 2 - 0.04, ub - 0.08]) S.box(F, u, u + 0.08, ya, yb, -r, -r + 0.08, C.frameW, 'nlr');
        S.box(F, ua - 0.45, ua, 0.15, yb, 0, 0.1, C.white, 'nlr'); S.box(F, ub, ub + 0.45, 0.15, yb, 0, 0.1, C.white, 'nlr');
        S.box(F, ua - 0.5, ub + 0.5, yb, 3.95, 0, 0.12, C.white, 'nlrd');
        steps(F, ua - 0.2, ub + 0.2, 1, 0.3, 0.35);
      } else {
        S.quad(F, 'n', ua, ub, ya, yb, -r, -r, C.door);
        S.box(F, ua - 0.08, ub + 0.08, yb, yb + 0.24, 0, 0.035, C.white, 'nlrud');
      }
    }
    // ground-floor entablature (band + dentil fillet), quoins, frieze + bracketed cornice
    const e0 = cov ? -0.02 : -0.14, e1 = cov ? L + 0.14 : L;
    S.box(F, e0, e1, 3.95, 4.3, 0, 0.12, C.white, 'nud');
    S.box(F, e0, e1, 3.86, 3.95, 0, 0.06, C.white, 'nd');
    if (cov) quoins(F, L, -1, 4.3, 13.2, C.white); else quoins(F, 0, 1, 4.3, 13.2, C.white);
    if (cov) quoins(F, L, -1, 0.15, 3.86, C.white); else quoins(F, 0, 1, 0.15, 3.86, C.white);
    const c0 = cov ? 0 : -0.42, c1 = cov ? L + 0.42 : L;
    S.box(F, c0, c1, 13.2, 13.55, 0, 0.06, C.corn764, 'nd');
    S.box(F, c0, c1, 13.55, 13.8, 0, 0.25, C.corn764, 'nd');
    S.box(F, c0, c1, 13.8, top + 0.05, 0, 0.42, C.corn764, 'nud');
    for (let u = 0.35; u < L - 0.2; u += 0.9) S.box(F, u - 0.07, u + 0.07, 13.35, 13.8, 0, 0.3, C.corn764, 'nlrd');
  }
  facade764(F764, false); facade764(F764c, true);
  // rear (faces the 2.8 m slot to 10 Coventry) and party walls
  walls(M, POLY.c764, H.c764, C.red, { rear: [143], rows: [[1.25, 3.3], [5.0, 7.0], [8.3, 10.3], [11.5, 13.2]] });
  flat(S, POLY.c764, H.c764 - 0.02, C.roofWhite);
  block(S, [[245.7, 294.7], [248.3, 293.0], [250.0, 295.7], [247.5, 297.4]], H.c764, 15.7, C.mech); // roof bulkhead (BPDA 15.7)

  // ================================================================ 772–778 Columbus (grey-brown stone block + mansard)
  const FG = frame([235.9, 296.69], [218.32, 310.18]);  // Columbus front of 772 | 774 | 776/778 (u 0–7.36–14.07–22.15)
  const FC = frame([218.32, 310.18], [230.0, 326.0]);   // Cunard flank of 776/778
  FACADE_SEGS.push([[235.9, 296.69], [218.32, 310.18]], [[218.32, 310.18], [230.0, 326.0]]);
  const GY = { bas: [0.32, 1.12], g: [1.9, 3.9], f2: [5.3, 7.3], f3: [8.6, 10.5] };
  const greyWin = (F, u, w, [s, h]) => win(M, F, u - w / 2, u + w / 2, s, h, { wall: C.grey, sill: C.greyTrim, lintel: C.greyTrim, lh: 0.26, lext: 0.08 });
  function shopfront(F, ua, ub, ya, yb) {
    const r = 0.15;
    if (ua > 0.01) M.quad(F, 'r', ua - 0.001, ua, ya, yb, -r, 0, C.grey);
    if (ub < F.len - 0.01) M.quad(F, 'l', ub, ub + 0.001, ya, yb, -r, 0, C.grey);
    M.quad(F, 'd', ua, ub, yb, yb + 0.001, -r, 0, C.grey);
    S.quad(F, 'n', ua, ub, ya, 0.8, -r, -r, C.greyTrim);
    const n = Math.max(1, Math.round((ub - ua) / 1.15)), du = (ub - ua) / n;
    for (let k = 0; k < n; k++) { glassQ(F, ua + k * du, ua + (k + 1) * du, 0.8, 3.25, -r, 0.9); glassQ(F, ua + k * du, ua + (k + 1) * du, 3.35, yb, -r, 0.9); }
    for (let k = 0; k <= n; k++) { const u = ua + k * du; S.box(F, Math.max(ua, u - 0.05), Math.min(ub, u + 0.05), 0.8, yb, -r, -r + 0.07, C.frameW, 'nlr'); }
    S.box(F, ua, ub, 3.25, 3.35, -r, -r + 0.07, C.frameW, 'nud'); S.box(F, ua, ub, 0.75, 0.85, -r, -r + 0.07, C.frameW, 'nu');
  }
  function greyFacade(F, o) {
    const L = F.len, ws = [], bas = [], doors = o.doors.map((u) => [u - 0.53, u + 0.53, 0.35, 3.9]);
    for (const row of [GY.f2, GY.f3]) for (const u of o.upper) ws.push([u, row]);
    for (const u of o.ground) { ws.push([u, GY.g]); bas.push([u - 0.45, u + 0.45, ...GY.bas]); }
    const holes = [...ws.map(([u, [s, h]]) => [u - 0.5, u + 0.5, s, h]), ...bas, ...doors, o.shop];
    M.wall(F, 0, L, 0, H.greyCornice, holes, C.grey);
    for (const [u, row] of ws) greyWin(F, u, 1.0, row);
    for (const [ua, ub, ya, yb] of bas) win(M, F, ua, ub, ya, yb, { wall: C.grey, lit: 0.1, rail: false, mv: 2 });
    for (const [ua, ub, ya, yb] of doors) {
      const r = 0.28;
      M.quad(F, 'r', ua - 0.001, ua, ya, yb, -r, 0, C.grey); M.quad(F, 'l', ub, ub + 0.001, ya, yb, -r, 0, C.grey); M.quad(F, 'd', ua, ub, yb, yb + 0.001, -r, 0, C.grey);
      S.quad(F, 'n', ua, ub, ya, 3.05, -r, -r, C.door); glassQ(F, ua, ub, 3.15, yb, -r, 0.8);
      S.box(F, ua, ub, 3.05, 3.15, -r, -r + 0.06, C.dark, 'nud');
      S.box(F, ua - 0.12, ub + 0.12, yb, yb + 0.3, 0, 0.06, C.greyTrim, 'nlrud');
      steps(F, ua - 0.1, ub + 0.1, 1, 0.35, 0.35);
    }
    shopfront(F, ...o.shop);
    // water table, belt courses, frieze, cornice
    const skip = [...doors.map((d) => [d[0], d[1]]), [o.shop[0], o.shop[1]]].sort((p, q) => p[0] - q[0]);
    let u = 0;
    for (const [a, b] of skip) { if (a > u) S.box(F, u, a, 1.22, 1.42, 0, 0.07, C.greyTrim, 'nudlr'); u = Math.max(u, b); }
    if (u < L) S.box(F, u, L, 1.22, 1.42, 0, 0.07, C.greyTrim, 'nudlr');
    const ext0 = o.corner === 'a' ? -0.5 : 0, ext1 = o.corner === 'b' ? L + 0.5 : L;
    S.box(F, ext0 * 0.2, ext1 === L ? L : L + 0.1, 4.45, 4.65, 0, 0.06, C.greyTrim, 'nud');
    S.box(F, ext0 * 0.2, ext1 === L ? L : L + 0.1, 7.85, 8.0, 0, 0.05, C.greyTrim, 'nud');
    S.box(F, ext0 * 0.1, ext1 === L ? L : L + 0.05, 10.95, 11.4, 0, 0.05, C.greyCorn, 'nd');
    S.box(F, ext0 * 0.5, ext1 === L ? L : L + 0.25, 11.4, 11.75, 0, 0.25, C.greyCorn, 'nd');
    S.box(F, ext0, ext1, 11.75, H.greyCornice + 0.05, 0, 0.5, C.greyCorn, 'nud');
    for (let k = 0.4; k < L - 0.2; k += 0.8) S.box(F, k - 0.06, k + 0.06, 11.4, 11.75, 0, 0.4, C.greyCorn, 'nlrd');
    if (o.corner === 'b') { S.box(F, L - 0.12, L, 0.35, 4.1, -0.15, 0.0, C.frameW, 'nlr'); quoins(F, L, -1, 4.65, 10.95, C.greyTrim); }
    if (o.corner === 'a') quoins(F, 0, 1, 4.65, 10.95, C.greyTrim);
  }
  greyFacade(FG, {
    upper: [1.08, 2.77, 4.58, 6.3, 8.1, 9.8, 11.5, 13.2, 15.75, 17.35, 18.95, 20.56],
    ground: [2.5, 4.4, 6.2, 8.1, 9.8, 11.7], doors: [0.85, 13.6, 16.2], shop: [17.3, FG.len, 0.35, 4.1], corner: 'b',
  });
  greyFacade(FC, {
    upper: [1.45, 3.05, 6.3, 7.95, 11.4, 13.05, 16.5, 18.15],
    ground: [6.3, 7.95, 11.4, 13.05, 16.5, 18.15], doors: [9.7], shop: [0, 4.7, 0.35, 4.1], corner: 'a',
  });
  // mansard (12.1 -> 14.4, set back MANS_D), hipped at the Columbus/Cunard corner
  {
    const y0 = H.greyCornice, y1 = H.grey, d = MANS_D;
    const slope = (F, u0top, u1top) => {
      const L = F.len, ref = [F.n[0], 0.6, F.n[1]];
      const A = F.L(0, y0, 0), B = F.L(L, y0, 0), Ct = F.L(u1top, y1, -d), Dt = F.L(u0top, y1, -d);
      triOut(S, A, B, Ct, ref, C.slate); triOut(S, A, Ct, Dt, ref, C.slate);
    };
    slope(FG, 0, FG.len - d); slope(FC, d, FC.len);
    // flat top: block outline with both street fronts pulled back by d
    const nF = FG.n, nC = FC.n;
    const top = GREY.map((p, i) => {
      let [x, z] = p;
      if (i <= 3) { x -= nF[0] * d; z -= nF[1] * d; }
      if (i === 0 || i === 12) { x -= nC[0] * d; z -= nC[1] * d; }
      return [x, z];
    });
    flat(S, top, y1, C.roof);
    // dormers: Columbus = 3 wide segmental-pediment dormers (triple sash), Cunard = 3 smaller pedimented dormers
    const dormer = (F, cu, w, lights) => {
      const u0 = cu - w / 2, u1 = cu + w / 2, yb = 12.15, yt = 13.95, wf = -0.12, wb = -0.9;
      const Fd = shiftFrame(kit, F, F.L(0, 0, 0).filter((_, i) => i !== 1), F.L(F.len, 0, 0).filter((_, i) => i !== 1), wf);
      const lw = (w - 0.5 - (lights - 1) * 0.16) / lights, hs = [];
      for (let k = 0; k < lights; k++) { const a = u0 + 0.25 + k * (lw + 0.16); hs.push([a, a + lw, 12.45, 13.7]); }
      S.wall(Fd, u0, u1, yb, yt, hs, C.greyTrim);
      for (const h of hs) win(S, Fd, ...h, { wall: C.greyTrim, recess: 0.08, frame: C.dark });
      S.box(F, u0, u1, yb, yt, wb, wf, C.slate, 'lr');
      S.box(F, u0 - 0.08, u1 + 0.08, yt, yt + 0.1, wb, wf + 0.1, C.greyTrim, 'nlrud');
      // segmental pediment
      const seg = 8, rise = H.grey - (yt + 0.1) - 0.02, half = w / 2 + 0.1, R0 = (half * half + rise * rise) / (2 * rise), yc = yt + 0.1 + rise - R0;
      const N = [Fd.n[0], 0, Fd.n[1]], ang = Math.asin(half / R0);
      for (let k = 0; k < seg; k++) {
        const a0 = -ang + (2 * ang * k) / seg, a1 = -ang + (2 * ang * (k + 1)) / seg;
        const p = (a, w2) => F.L(cu + Math.sin(a) * R0, yc + Math.cos(a) * R0, w2);
        S.tri(F.L(cu + Math.sin(a0) * R0, yt + 0.1, wf + 0.1), F.L(cu + Math.sin(a1) * R0, yt + 0.1, wf + 0.1), p(a1, wf + 0.1), N, [0, 0], [0, 0], [0, 0], C.greyTrim);
        S.tri(F.L(cu + Math.sin(a0) * R0, yt + 0.1, wf + 0.1), p(a1, wf + 0.1), p(a0, wf + 0.1), N, [0, 0], [0, 0], [0, 0], C.greyTrim);
        triOut(S, p(a0, wf + 0.1), p(a1, wf + 0.1), p(a1, wb), [0, 1, 0], C.slate);
        triOut(S, p(a0, wf + 0.1), p(a1, wb), p(a0, wb), [0, 1, 0], C.slate);
      }
    };
    for (const cu of [3.9, 10.6, 17.8]) dormer(FG, cu, 3.3, 3);
    for (const cu of [7.12, 12.22, 17.32]) dormer(FC, cu, 1.9, 2);
  }
  walls(M, GREY, H.grey, C.grey, { rear: [143, 144], rows: [[1.9, 3.9], [5.3, 7.3], [8.6, 10.5], [12.0, 13.6]] });

  // ================================================================ Cunard St 41 / 39 / 37 (grey painted brick, 4 storeys)
  const CUN = {
    n41: [[230.0, 326.0], [233.4, 330.6]], n39: [[233.4, 330.6], [237.1, 335.7]], n37: [[237.1, 335.7], [241.3, 341.2]],
    n35: [[241.3, 341.2], [244.9, 346.0]], n33: [[244.9, 346.0], [248.1, 350.5]], n31: [[248.1, 350.5], [251.9, 355.6]],
  };
  for (const k of Object.keys(CUN)) FACADE_SEGS.push(CUN[k]);
  function greyHouse(key) {
    const F = frame(...CUN[key]), L = F.len, top = H[key];
    const up = [L * 0.2, L * 0.5, L - 1.0], gr = [L * 0.2, L * 0.5], du = L - 1.0;
    const rows = [[4.0, 5.8], [6.7, 8.4], [9.3, 10.6]];
    const ws = [];
    for (const r of rows) for (const u of up) ws.push([u - 0.5, u + 0.5, ...r]);
    for (const u of gr) ws.push([u - 0.58, u + 0.58, 0.95, 2.95]);
    const door = [du - 0.55, du + 0.55, 0.5, 3.0];
    M.wall(F, 0, L, 0, top, [...ws, door], C.paint);
    for (const h of ws) win(M, F, ...h, { wall: C.paint, sill: C.hood, hood: C.hood, frame: h[2] < 1 ? C.greenFr : C.dark });
    { // door with stone surround, transom and stoop
      const [ua, ub, ya, yb] = door, r = 0.3;
      M.quad(F, 'r', ua - 0.001, ua, ya, yb, -r, 0, C.paint); M.quad(F, 'l', ub, ub + 0.001, ya, yb, -r, 0, C.paint); M.quad(F, 'd', ua, ub, yb, yb + 0.001, -r, 0, C.paint);
      S.quad(F, 'n', ua, ub, ya, 2.5, -r, -r, C.doorGreen); glassQ(F, ua, ub, 2.6, yb, -r, 0.8);
      S.box(F, ua, ub, 2.5, 2.6, -r, -r + 0.06, C.dark, 'nud');
      S.box(F, ua - 0.22, ua, 0.5, yb, 0, 0.08, C.hood, 'nlr'); S.box(F, ub, ub + 0.22, 0.5, yb, 0, 0.08, C.hood, 'nlr');
      S.box(F, ua - 0.32, ub + 0.32, yb, yb + 0.3, 0, 0.1, C.hood, 'nlrd'); S.box(F, ua - 0.4, ub + 0.4, yb + 0.3, yb + 0.42, 0, 0.18, C.hood, 'nlrud');
      steps(F, ua - 0.15, ub + 0.15, 2, 0.5, 0.3);
    }
    S.box(F, 0, L, 0, 0.5, 0, 0.04, C.granite, 'nu');              // granite base
    S.box(F, 0, L, 3.35, 3.55, 0, 0.06, C.hood, 'nud');            // belt course
    S.box(F, 0, L, top - 0.9, top - 0.3, 0, 0.05, C.cornCun, 'nd'); // frieze
    S.box(F, -0.02, L + 0.02, top - 0.3, top + 0.05, 0, 0.5, C.cornCun, 'nud');
    for (let u = 0.3; u < L - 0.1; u += 0.62) S.box(F, u - 0.07, u + 0.07, top - 0.8, top - 0.3, 0, 0.38, C.cornCun, 'nlrd');
    walls(M, POLY[key], top, C.paint, { rear: [53, 54], rows: [[0.95, 2.95], [4.0, 5.8], [6.7, 8.4], [9.3, 10.6]] });
    flat(S, POLY[key], top - 0.02, C.roof);
  }
  greyHouse('n41'); greyHouse('n39'); greyHouse('n37');
  // chimneys / hatches on 39 & 37 (BPDA 13.2)
  block(M, [[249.4, 323.4], [250.3, 324.7], [247.9, 326.5], [246.9, 325.1]], H.n39, 13.2, C.paint);
  block(M, [[252.2, 327.4], [253.2, 328.8], [250.7, 330.5], [249.8, 329.2]], H.n37, 13.2, C.paint);

  // ================================================================ Cunard St 35 / 33 / 31 (cream brick, 5 storeys, oriel bays)
  function bayHouse(key, bayC) {
    const F = frame(...CUN[key]), L = F.len, top = H[key];
    const fl = [3.6, 6.7, 9.8, 12.9];             // floor levels of storeys 2–5
    const du = 1.0, door = [du - 0.5, du + 0.5, 0.5, 3.45];
    const b0 = L - 3.55, b1 = L - 0.35, p = 0.75, bY0 = 3.9, bY1 = 15.85;
    const ws = [];
    for (const f of fl) ws.push([du - 0.43, du + 0.43, f + 0.75, f + 2.45]);
    for (const u of [b0 + 0.85, b1 - 0.85]) ws.push([u - 0.48, u + 0.48, 0.9, 2.95]);
    M.wall(F, 0, L, 0, top, [...ws, door], C.cream);
    for (const h of ws) win(M, F, ...h, { wall: C.cream, sill: C.brown, lintel: C.brown, lh: 0.25, frame: C.frameW });
    archOpen(M, F, ...door, C.cream, C.brown, { door: C.door });
    steps(F, door[0] - 0.15, door[1] + 0.15, 2, 0.5, 0.32);
    S.box(F, 0, L, 0, 0.5, 0, 0.04, C.brown, 'nu');
    // brick corbel cornice
    M.box(F, 0, L, top - 0.7, top - 0.45, 0, 0.08, C.cream, 'nd');
    M.box(F, 0, L, top - 0.45, top - 0.2, 0, 0.16, C.cream, 'nd');
    M.box(F, -0.02, L + 0.02, top - 0.2, top + 0.04, 0, 0.26, C.cream, 'nud');
    for (let u = 0.15; u < L - 0.1; u += 0.3) M.box(F, u - 0.06, u + 0.06, top - 0.95, top - 0.7, 0, 0.06, C.cream, 'nlrd');
    // canted oriel bay, storeys 2–5
    const plan = [[b0, 0], [b0 + p, p], [b1 - p, p], [b1, 0]];
    const W = (u, w) => { const q = F.L(u, 0, w); return [q[0], q[2]]; };
    const ctr = F.L((b0 + b1) / 2, 0, p * 0.4);
    for (let i = 0; i < 3; i++) {
      const [ua, wa] = plan[i], [ub, wb] = plan[i + 1];
      const Fs = frame(W(ua, wa), W(ub, wb)), Ls = Fs.len, front = i === 1;
      const holes = [];
      for (const f of fl) { const ww = front ? 1.1 : 0.58; holes.push([Ls / 2 - ww / 2, Ls / 2 + ww / 2, f + 0.75, f + 2.45]); }
      S.wall(Fs, 0, Ls, bY0, bY1, holes, bayC);
      for (const h of holes) win(S, Fs, ...h, { wall: bayC, recess: 0.08, frame: C.frameW, sill: bayC });
      for (const f of fl) { // raised spandrel panels
        S.box(Fs, 0.1, Ls - 0.1, f + 0.12, f + 0.6, 0, 0.035, bayC, 'nud');
        if (f + 2.75 < bY1 - 0.1) S.box(Fs, 0.1, Ls - 0.1, f + 2.65, f + 2.95, 0, 0.03, bayC, 'nud');
      }
      S.box(Fs, -0.06, Ls + 0.06, bY1, bY1 + 0.28, 0, 0.12, bayC, 'nud'); // cap cornice
      S.box(Fs, -0.03, Ls + 0.03, bY0 - 0.12, bY0 + 0.12, 0, 0.06, bayC, 'nud');
      // corbel under the bay: from the bay outline at bY0 down to the wall at 3.25
      const A = F.L(ua, bY0, wa), B = F.L(ub, bY0, wb), A2 = F.L(ua, 3.25, 0), B2 = F.L(ub, 3.25, 0);
      const ref = [((A[0] + B[0]) / 2 - ctr[0]), -1, ((A[2] + B[2]) / 2 - ctr[2])];
      triOut(S, A, B, B2, ref, bayC); if (wa > 0 || wb > 0) triOut(S, A, B2, A2, ref, bayC);
    }
    const topPts = plan.map(([u, w]) => F.L(u, bY1 + 0.28, w));
    S.poly(topPts, [0, 1, 0], topPts.map((q) => [q[0], q[2]]), bayC);
    walls(M, POLY[key], top, C.cream, { rear: key === 'n31' ? [53, 54, 143] : [53, 54], rows: [[0.95, 2.95], [4.35, 6.05], [7.45, 9.15], [10.55, 12.25], [13.65, 15.35]] });
    flat(S, POLY[key], top - 0.02, C.roof);
  }
  bayHouse('n35', C.maroon); bayHouse('n33', C.maroon); bayHouse('n31', C.green);
  block(S, [[258.1, 343.5], [261.0, 341.5], [262.4, 343.4], [259.5, 345.5]], H.n31, 18.2, C.mech); // roof bulkhead on 31

  // ================================================================ 10 Coventry St (2000s infill, 6 storeys)
  {
    const top = H.cov, fl = [3.8, 6.9, 10.0, 13.1, 16.2]; // floors 2–6
    const NE = frame([288.2, 333.0], [260.2, 294.6]), SW = frame([247.6, 303.8], [275.7, 342.2]);
    const NW = frame([260.2, 294.6], [247.6, 303.8]), SE = frame([275.7, 342.2], [288.2, 333.0]);
    const tanWin = (F, u, w, y0) => win(S, F, u - w / 2, u + w / 2, y0 + 0.85, y0 + 2.45, { wall: C.covTan, frame: C.frameW, sill: C.covBand, recess: 0.1 });
    // --- NE facade on Coventry St
    {
      const F = NE, L = F.len, bays = [5.5, 15.0, 24.5, 34.0, 43.0], pairs = [10.25, 19.75, 29.25, 38.5];
      const upper = [];
      for (const y0 of fl) { for (const c of pairs) upper.push([c - 1.15, c - 0.25, y0 + 0.85, y0 + 2.45], [c + 0.25, c + 1.15, y0 + 0.85, y0 + 2.45]); upper.push([1.1, 2.1, y0 + 0.85, y0 + 2.45], [45.6, 46.6, y0 + 0.85, y0 + 2.45]); }
      S.wall(F, 0, L, 3.8, top, upper, C.covTan);
      for (const h of upper) win(S, F, ...h, { wall: C.covTan, frame: C.frameW, sill: C.covBand, recess: 0.1 });
      for (const c of bays) for (const s of [-1, 1]) M.box(F, c + s * 1.5 - (s > 0 ? 0 : 0.6), c + s * 1.5 + (s > 0 ? 0.6 : 0), 3.8, top - 0.2, 0, 0.05, C.covRed, 'nlr');
      // base: red brick with tan bands; entrance (lit), garage, service door, windows
      const gw = [5.5, 20.5, 24.5, 28.5, 34.0, 38.5, 43.0, 46.2].map((u) => [u - 0.65, u + 0.65, 1.0, 2.8]);
      const ent = [7.7, 10.3, 0.15, 3.0], gar = [12.7, 16.3, 0, 3.0], sdoor = [1.1, 2.1, 0.15, 2.4];
      M.wall(F, 0, L, 0, 3.8, [...gw, ent, gar, sdoor], C.covRed);
      for (const h of gw) win(M, F, ...h, { wall: C.covRed, frame: C.dark, sill: C.covBand });
      for (const [ua, ub, ya, yb] of [ent, gar, sdoor]) {
        const r = ua === gar[0] ? 1.2 : 0.3;
        M.quad(F, 'r', ua - 0.001, ua, ya, yb, -r, 0, C.covRed); M.quad(F, 'l', ub, ub + 0.001, ya, yb, -r, 0, C.covRed); M.quad(F, 'd', ua, ub, yb, yb + 0.001, -r, 0, C.covRed);
      }
      glassQ(F, ent[0], ent[1], ent[2], ent[3], -0.3, 1);
      for (const u of [ent[0], (ent[0] + ent[1]) / 2 - 0.04, ent[1] - 0.08]) S.box(F, u, u + 0.08, ent[2], ent[3], -0.3, -0.22, C.dark, 'nlr');
      S.box(F, ent[0], ent[1], 2.3, 2.38, -0.3, -0.22, C.dark, 'nud');
      S.box(F, ent[0] - 0.5, ent[1] + 0.5, 3.1, 3.3, 0, 1.0, C.metal, 'nlrud'); // canopy
      S.quad(F, 'n', gar[0], gar[1], gar[2], gar[3], -1.2, -1.2, C.dark);
      S.quad(F, 'n', sdoor[0], sdoor[1], sdoor[2], sdoor[3], -0.3, -0.3, C.door);
      for (const y of [0.85, 1.85]) S.box(F, 0, L, y, y + 0.26, 0, 0.02, C.covBand, 'nud');
      S.box(F, 0, L, 3.5, 3.85, 0, 0.07, C.covBand, 'nud');
      // projecting grey metal + glass bays, floors 2–6
      for (const c of bays) {
        const u0 = c - 1.5, u1 = c + 1.5, Fb = shiftFrame(kit, F, F.L(0, 0, 0).filter((_, i) => i !== 1), F.L(L, 0, 0).filter((_, i) => i !== 1), 0.6);
        const hs = fl.map((y0) => [u0 + 0.25, u1 - 0.25, y0 + 0.55, y0 + 2.65]);
        S.wall(Fb, u0, u1, 3.9, top - 0.6, hs, C.metal);
        for (const h of hs) win(S, Fb, ...h, { wall: C.metal, recess: 0.05, frame: C.metal, mv: 1, rail: false, lit: 0.45 });
        S.box(F, u0, u1, 3.9, top - 0.6, 0, 0.6, C.metal, 'lrud');
        for (const y0 of fl) { glassQ(F, u0 - 0.001, u0, y0 + 0.55, y0 + 2.65, 0, 0.3); }
      }
      S.box(F, -0.06, L + 0.06, top - 0.2, top + 0.05, -0.3, 0.08, C.covBand, 'nud');
    }
    // --- SW (yard side, seen over the 4-storey Cunard houses), NW (over 764), SE ends
    const sideFacade = (F, cols, base = true) => {
      const L = F.len, hs = [];
      for (const y0 of fl) for (const u of cols) hs.push([u - 0.45, u + 0.45, y0 + 0.85, y0 + 2.45]);
      S.wall(F, 0, L, 3.8, top, hs, C.covTan);
      for (const h of hs) win(S, F, ...h, { wall: C.covTan, frame: C.frameW, sill: C.covBand, recess: 0.1, lit: 0.35 });
      if (base) {
        const gs = cols.filter((_, i) => i % 2 === 0).map((u) => [u - 0.5, u + 0.5, 1.0, 2.7]);
        M.wall(F, 0, L, 0, 3.8, gs, C.covRed);
        for (const h of gs) win(M, F, ...h, { wall: C.covRed, sill: C.covBand, lit: 0.3 });
      } else M.quad(F, 'n', 0, L, 0, 3.8, 0, 0, C.covRed);
      S.box(F, 0, L, 3.5, 3.85, 0, 0.07, C.covBand, 'nud');
      S.box(F, -0.06, L + 0.06, top - 0.2, top + 0.05, -0.3, 0.08, C.covBand, 'nud');
    };
    const swCols = []; for (let u = 2.2; u < 46.5; u += 3.0) swCols.push(u);
    sideFacade(SW, swCols); sideFacade(NW, [3.0, 6.3, 9.3, 12.6], false); sideFacade(SE, [2.5, 5.5, 10.0, 13.0]);
    void tanWin;
    // roof: membrane, pale strip along the SW parapet (ortho), penthouses + elevator overrun, cooling unit
    flat(S, POLY.cov, top - 0.15, C.roofCov);
    const sw = SW.n, strip = [[247.6, 303.8], [275.7, 342.2], [275.7 - sw[0] * 2.2, 342.2 - sw[1] * 2.2], [247.6 - sw[0] * 2.2, 303.8 - sw[1] * 2.2]];
    flat(S, strip, top - 0.12, C.roofStrip);
    for (const [q, h] of [
      [[[253.1, 300.2], [255.8, 298.2], [259.4, 303.0], [256.7, 305.0]], 22.6],
      [[[263.5, 310.7], [265.4, 309.3], [268.1, 313.0], [266.2, 314.4]], 22.8],
      [[[266.8, 316.2], [269.6, 314.1], [272.8, 318.5], [270.0, 320.6]], 22.4],
      [[[277.2, 333.5], [279.9, 331.6], [283.2, 336.3], [280.5, 338.3]], 22.7],
      [[[269.6, 322.9], [273.5, 320.1], [275.7, 323.2], [271.8, 326.0]], 24.9],
    ]) block(S, q, top - 0.15, h, h > 24 || h === 22.6 ? C.covTan : C.mech);
  }

  // ---------------------------------------------------------------- sign on 774 (white plaque, blue lettering)
  {
    const tex = canvasTexture(512, 160, (g, w, h) => {
      g.fillStyle = '#f2f1ec'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#7a8aa0'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#c8102e'; g.fillRect(28, 34, 70, 92); g.fillStyle = '#fff'; g.font = 'bold 76px Georgia, serif'; g.fillText('N', 36, 110);
      g.fillStyle = '#25427a'; g.font = 'bold 40px Helvetica, Arial, sans-serif'; g.fillText('Northeastern', 120, 72);
      g.font = '32px Helvetica, Arial, sans-serif'; g.fillText('University Housing', 120, 118);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.78), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
    const p = FG.L(9.8, 4.98 + 0.0, 0.04);
    m.position.set(p[0], p[1] - 0.0, p[2]); m.position.y = 5.0 - 0.25 + 0.0; m.rotation.y = Math.atan2(FG.n[0], FG.n[1]);
    m.position.y = 4.95; ctx.scene.add(m);
  }

  // ---------------------------------------------------------------- emit
  const brick = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#d6d6d6'; g.fillRect(0, 0, w, h);
    const RR = rng(41), cr = 26.25, ch = h / cr, bw = 0.2032 / 2 * w;
    for (let r = 0; r < Math.ceil(cr); r++) for (let x = -bw + (r % 2) * bw * 0.5; x < w; x += bw) {
      const v = 165 + RR() * 60; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + 1.5, r * ch + 1.5, bw - 3, ch - 3);
    }
  }, { srgb: false, repeat: [0.5, 0.5] });
  const matM = new THREE.MeshStandardMaterial({ vertexColors: true, map: brick, roughness: 0.9, name: 'cunard-rows:masonry' });
  const matS = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.05, name: 'cunard-rows:paint' });
  for (const [B, m] of [[M, matM], [S, matS]]) { const mesh = B.mesh(m); if (mesh) { mesh.name = m.name; ctx.scene.add(mesh); } }
  kit.flush();

  // colliders
  for (const k of ['c764', 'n41', 'n39', 'n37', 'n35', 'n33', 'n31', 'cov']) ctx.colliders.addPolygon(POLY[k], 0, H[k]);
  ctx.colliders.addPolygon(GREY, 0, H.grey);

  // labels
  const yawTo = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
  label(ctx, {
    name: 'Columbus Ave & Cunard St rowhouses (NEU)', zh: meta.zh, poly: GREY, kind: 'landmark',
    teleport: { x: 209.5, z: 299.0, yaw: yawTo(209.5, 299.0, 228, 316) },
  });
  label(ctx, {
    name: '10 Coventry Street (NEU residence)', zh: '考文垂街10号宿舍', poly: POLY.cov, kind: 'landmark',
    teleport: { x: 293.0, z: 322.0, yaw: yawTo(293.0, 322.0, 272, 312) },
  });
}
