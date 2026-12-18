// Huntington Ave / Gainsborough St corner block (亨廷顿大道与盖恩斯伯勒街转角楼): 301 Huntington Ave + 38–48 Gainsborough St.
// Round-2 1:1 module. Spec: research/buildings/huntington-gainsborough-corner/spec.md.
// Victorian Gothic red-brick commercial block: ground-floor storefront shells between brick piers, 2 storeys of large 3x2
// windows with moulded brick hoods, corbelled brick eaves cornice, steep slate roof with gabled dormers, three Gothic
// gable pavilions (Huntington centre, the corner, Gainsborough) with pinnacles and finials, a round turret corbelled out at the
// W end beside 303–307, and a tall exterior chimney on Gainsborough. One-storey infill (Sal's) and an open court towards 303.
// Storefronts are SHELLS only (signs, awnings and POIs: sb-huntington-303-315 / sb-gainsborough-corner).
import { M, Frame, Batch, edgesOf, wallWithOpenings, windowAt, doorAt, archRing, archSpandrels, glass, beltCourse,
  fireEscape, flatRoof, roofBox, cylinder, collide, label, finish, seed, THREE } from './_kit/index.js';

export const meta = {
  name: 'Huntington Ave / Gainsborough St corner block', zh: '亨廷顿大道与盖恩斯伯勒街转角楼', region: 'north',
  sources: ['mapillary:984148434769728', 'mapillary:2975889342794079', 'mapillary:2882022345514495', 'mapillary:2669494853479187',
    'mapillary:1676524920529986', 'mapillary:29153178864351092', 'mapillary:1868124007515304', 'mapillary:1419854493673500',
    'mapillary:1110117195342532', 'mapillary:1736575904707384', 'mapillary:1464430795016136',
    'bpda:BOS-0E3V2-DPLAX-2TIH0', 'bpda:BOS-AJWK7-9H35Q-PV3CY'],
};
export const replaces = ['w244539337', 'w88160866', 'w244539327', 'w244539311', 'w244539333', 'w244539302', 'w244539334'];

const C = {
  brick: '#9a543f', pier: '#8f4a37', rear: '#8e4c3a', slate: '#5b6470', frame: '#4b3330', shop: '#232120',
  metal: '#3c3b3a', gravel: '#3d3b38', roof: '#45433f', door: '#3a2620', sill: '#7d4a3a', bulk: '#8f8a82',
};
// frontage polyline (outward = street side)
const P = [[169.7, -159.1], [187.7, -173.8], [191.7, -177.5], [202.6, -188.5], [202.6, -193.8], [179.8, -214.6]];
// full ring (OSM w88160866 with the pavilion chord instead of the mid vertex)
const RING = [[150.7, -184.3], [174.1, -207.9], [179.8, -214.6], [202.6, -193.8], [202.6, -188.5], [191.7, -177.5], [187.7, -173.8],
  [169.7, -159.1], [166.3, -166.1], [163.0, -172.9], [158.4, -171.0], [156.4, -174.6], [153.8, -178.8]];
const PARTY = [[[158.4, -171.0], [156.4, -174.6]], [[153.8, -178.8], [150.7, -184.3]]];
// one-storey infill (Sal's Barber Shop) in the court mouth + the open court behind it
const INFILL = [[166.7, -156.3], [169.7, -159.1], [167.5, -163.6], [164.15, -160.8]];
const COURT = [[164.15, -160.8], [167.5, -163.6], [166.3, -166.1], [163.0, -172.9], [158.4, -171.0]];

const BELT = 4.4, BELT_T = 4.75, SHOP_T = 3.9, S2 = 5.3, H2 = 2.2, S3 = 8.7, H3 = 2.8;
const CORN = 12.9, EAVE = 13.5, RIDGE = 17.3, PAR = 14.0;
const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.25;

// ------------------------------------------------------------------------------------------------ parts
/** big 3x2 window with a dark frame, brick sill and a moulded brick hood */
function bigWin(B, F, ops, u, y, w, h, { lights = [3, 2], hood = true } = {}) {
  ops.push(windowAt(B, F, u, y, { w, h, style: 'fixed', lights: [1, 1], frame: C.frame, depth: 0.25, lintel: 'none',
    sill: { mat: M.smooth, color: C.sill, h: 0.12, proj: 0.08, ext: 0.06 } }));
  const gw = -0.25 + 0.035, [nc, nr] = lights;                                      // muntins (one glass cell per window)
  for (let i = 1; i < nc; i++) { const m = u - w / 2 + (w * i) / nc; B.box(M.smooth, C.frame, F, m - 0.035, m + 0.035, y, y + h, gw, gw + 0.03, 'flr'); }
  for (let j = 1; j < nr; j++) { const m = y + (h * j) / nr + (nr === 2 ? h * 0.08 : 0); B.box(M.smooth, C.frame, F, u - w / 2, u + w / 2, m - 0.04, m + 0.04, gw, gw + 0.03, 'ftd'); }
  if (hood) {
    B.box(M.brick, C.pier, F, u - w / 2 - 0.18, u + w / 2 + 0.18, y + h, y + h + 0.32, -0.01, 0.07, 'ftdlr');
    B.box(M.brick, C.pier, F, u - w / 2 - 0.26, u + w / 2 + 0.26, y + h + 0.32, y + h + 0.42, -0.01, 0.13, 'ftdlr');
  }
}
/** storefront shell: opening, recessed glazing, dark mullions/transom, stall riser; blank sign band above */
function storefront(B, F, ops, s0, s1, { door = 0.5 } = {}) {
  const y0 = 0.15, y1 = SHOP_T, d = 0.35;
  ops.push({ u0: s0, u1: s1, y0, y1, depth: d });
  const n = Math.max(1, Math.round((s1 - s0) / 1.3)), dI = Math.min(n - 1, Math.floor(n * door));
  for (let i = 0; i < n; i++) {
    const a = s0 + ((s1 - s0) * i) / n, b = s0 + ((s1 - s0) * (i + 1)) / n;
    if (i === dI) glass(B, F, a + 0.06, b - 0.06, y0 + 0.02, y1 - 0.75, -d + 0.03, 'door');
    else glass(B, F, a, b, y0 + 0.45, y1 - 0.75, -d + 0.03, 'store');
    glass(B, F, a, b, y1 - 0.7, y1, -d + 0.03, 'store');
  }
  for (let i = 0; i <= n; i++) { const m = s0 + ((s1 - s0) * i) / n; B.box(M.smooth, C.shop, F, m - 0.05, m + 0.05, y0, y1, -d + 0.01, -d + 0.09, 'flr'); }
  B.box(M.smooth, C.shop, F, s0, s1, y0, y0 + 0.45, -d + 0.01, -d + 0.07, 'ft');
  B.box(M.smooth, C.shop, F, s0, s1, y1 - 0.75, y1 - 0.7, -d + 0.01, -d + 0.09, 'ftd');
  B.box(M.smooth, C.shop, F, s0, s1, y0, y0 + 0.03, -d, 0, 't');
}
/** mitred strip along a polyline, offset outward by d (inner face at w0); ext0/ext1 virtual neighbours for end mitres */
function strip(B, mat, col, pts, y0, y1, d, w0 = 0, caps = true) {
  const nrm = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); return [-dz / L, dx / L]; };
  const off = (dd) => pts.map((p, i) => {
    const n1 = i > 0 ? nrm(pts[i - 1], p) : null, n2 = i < pts.length - 1 ? nrm(p, pts[i + 1]) : null;
    const n = n1 && n2 ? [n1[0] + n2[0], n1[1] + n2[1]] : (n1 || n2);
    const L = Math.hypot(n[0], n[1]), m = [n[0] / L, n[1] / L], r = n1 || n2;
    const k = dd / Math.max(0.5, m[0] * r[0] + m[1] * r[1]);
    return [p[0] + m[0] * k, p[1] + m[1] * k];
  });
  const I = off(w0), O = off(d), P3 = (q, y) => [q[0], y, q[1]];
  for (let i = 0; i < pts.length - 1; i++) {
    B.wquad(mat, col, P3(O[i], y0), P3(O[i + 1], y0), P3(O[i + 1], y1), P3(O[i], y1));
    B.wquad(mat, col, P3(O[i], y1), P3(O[i + 1], y1), P3(I[i + 1], y1), P3(I[i], y1));
    B.wquad(mat, col, P3(I[i], y0), P3(I[i + 1], y0), P3(O[i + 1], y0), P3(O[i], y0));
  }
  if (!caps) return;
  const n = pts.length - 1;
  B.wquad(mat, col, P3(I[0], y0), P3(O[0], y0), P3(O[0], y1), P3(I[0], y1));
  B.wquad(mat, col, P3(O[n], y0), P3(I[n], y0), P3(I[n], y1), P3(O[n], y1));
}
/** pitched slate roof over a street range: eave at front (w=0) and back (w=-D), ridge at mid depth; gable walls optional */
function rangeRoof(B, F, u0, u1, D, { g0 = false, g1 = false, ov = 0.25, k0 = 0, k1 = 0 } = {}) {
  const r = -D / 2, U0 = (w) => u0 - k0 * w, U1 = (w) => u1 - k1 * w;   // k = u shift per metre of depth (skewed ends)
  B.quad(M.roof, C.slate, F, [[U0(ov), EAVE, ov], [U1(ov), EAVE, ov], [U1(r), RIDGE, r], [U0(r), RIDGE, r]]);
  B.quad(M.roof, C.slate, F, [[U1(-D), EAVE, -D], [U0(-D), EAVE, -D], [U0(r), RIDGE, r], [U1(r), RIDGE, r]]);
  const gable = (U, s) => {
    const a = F.p(U(0), EAVE, 0), b = F.p(U(-D), EAVE, -D), c = F.p(U(r), RIDGE, r);
    if (s > 0) B.tri(M.brick, C.brick, a, b, c); else B.tri(M.brick, C.brick, a, c, b);
  };
  if (g0) gable(U0, -1);
  if (g1) gable(U1, 1);
  B.quad(M.metal, C.metal, F, [[U0(r + 0.12), RIDGE + 0.06, r + 0.12], [U1(r + 0.12), RIDGE + 0.06, r + 0.12], [U1(r - 0.12), RIDGE + 0.06, r - 0.12], [U0(r - 0.12), RIDGE + 0.06, r - 0.12]]);
}
/** gabled dormer on the front slope of a range (slope 1:1 from EAVE at w=0) */
function dormer(B, F, u, { w = 2.1 } = {}) {
  const s = -0.55, base = EAVE - s, de = 15.7, ap = 17.0, hw = w / 2;
  const Fd = new Frame(F.xz(u - hw, s), F.xz(u + hw, s));
  const ops = [];
  for (const k of [-1, 1]) ops.push(windowAt(B, Fd, hw + k * 0.36, 14.35, { w: 0.62, h: 1.05, style: 'fixed', lights: [1, 2], frame: C.frame, depth: 0.15, lintel: 'none', sill: false }));
  wallWithOpenings(B, Fd, 0, w, base - 0.3, de, ops, { mat: M.brick, color: C.brick });
  B.tri(M.brick, C.brick, Fd.p(0, de, 0), Fd.p(w, de, 0), Fd.p(hw, ap, 0));
  // stone-coloured coping on the gable + finial knob
  B.box(M.smooth, C.pier, Fd, -0.05, w + 0.05, de - 0.12, de, 0, 0.1, 'ftdlr');
  // cheeks (side walls) back to the slope
  const dE = -(de - EAVE);   // depth where slope reaches dormer eave
  for (const [uu, sg] of [[u - hw, -1], [u + hw, 1]]) {
    const a = F.p(uu, base, s), b = F.p(uu, de, s), c = F.p(uu, de, dE);
    if (sg < 0) B.tri(M.brick, C.brick, a, b, c); else B.tri(M.brick, C.brick, a, c, b);
  }
  // roof planes (eave line -> ridge line), slightly over-sailing
  const dR = -(ap - EAVE), o = 0.15;
  B.quad(M.roof, C.slate, F, [[u - hw - o, de - 0.1, s + o], [u, ap + 0.05, s + o], [u, ap + 0.05, dR], [u - hw - o, de - 0.1, dE]]);
  B.quad(M.roof, C.slate, F, [[u + hw + o, de - 0.1, dE], [u, ap + 0.05, dR], [u, ap + 0.05, s + o], [u + hw + o, de - 0.1, s + o]]);
  cylinder(B, ...F.xz(u, s + 0.05), ap, 0.04, 0.5, { color: C.metal, seg: 5 });
}
/** square brick pier projecting from the wall, rising above the eave, with a pyramid cap (pinnacle) */
function pinnacle(B, F, u, y0, y1, { w = 0.55, p = 0.3, cap = 1.1 } = {}) {
  B.box(M.brick, C.pier, F, u - w / 2, u + w / 2, y0, y1, -0.3, p, 'ftlr');
  B.box(M.brick, C.pier, F, u - w / 2 - 0.06, u + w / 2 + 0.06, y1 - 0.25, y1, -0.36, p + 0.06, 'ftdlr');
  const [x, z] = F.xz(u, (p - 0.3) / 2);
  const g = new THREE.ConeGeometry((w + 0.1) * 0.72, cap, 4, 1); g.deleteAttribute('uv');
  const m = new THREE.Matrix4().makeRotationY(-F.angle + Math.PI / 4); m.setPosition(x, y1 + cap / 2, z);
  B.geom(M.roof, C.slate, g, m);
  cylinder(B, x, z, y1 + cap, 0.03, 0.35, { color: C.metal, seg: 5 });
}
/** gable wall (triangle above EAVE) for a pavilion of width u0..u1 in frame F, apex y; returns nothing */
function gableWall(B, F, u0, u1, apex, D) {
  const um = (u0 + u1) / 2;
  B.tri(M.brick, C.brick, F.p(u0, EAVE, 0), F.p(u1, EAVE, 0), F.p(um, apex, 0));
  // raking copings
  const rk = (ua, ya, ub, yb) => {
    const L = Math.hypot(ub - ua, yb - ya), nx = -(yb - ya) / L, ny = (ub - ua) / L;
    B.quad(M.brick, C.pier, F, [[ua, ya, 0.12], [ub, yb, 0.12], [ub + nx * 0.25, yb + ny * 0.25, 0.12], [ua + nx * 0.25, ya + ny * 0.25, 0.12]]);
  };
  rk(u0 - 0.15, EAVE, um, apex); rk(um, apex, u1 + 0.15, EAVE);
  // pitched roof behind the gable (ridge perpendicular to the facade)
  B.wquad(M.roof, C.slate, F.p(u0 - 0.2, EAVE - 0.15, 0.1), F.p(um, apex, 0.1), F.p(um, apex, -D), F.p(u0 - 0.2, EAVE - 0.15, -D));
  B.wquad(M.roof, C.slate, F.p(um, apex, 0.1), F.p(u1 + 0.2, EAVE - 0.15, 0.1), F.p(u1 + 0.2, EAVE - 0.15, -D), F.p(um, apex, -D));
  const [x, z] = F.xz(um, 0.05);
  cylinder(B, x, z, apex, 0.06, 0.9, { color: C.metal, seg: 6 });
  cylinder(B, x, z, apex + 0.35, 0.15, 0.25, { color: C.metal, seg: 6, r2: 0.02 });
}
/** small surface-mounted arched light (gable windows): glass + frame + brick label arch */
function gableLight(B, F, u, y, w, h) {
  glass(B, F, u - w / 2, u + w / 2, y, y + h, 0.02, 'fixed');
  archRing(B, F, u, y + h, w / 2, { mat: M.brick, color: C.pier, t: 0.12, key: false, fill: 'glass', w: 0.05 });
  B.box(M.smooth, C.sill, F, u - w / 2 - 0.06, u + w / 2 + 0.06, y - 0.08, y, 0, 0.08);
}
function oculus(B, F, u, y, r) {
  const seg = 12;
  for (let k = 0; k < seg; k++) {
    const a0 = (2 * Math.PI * k) / seg, a1 = (2 * Math.PI * (k + 1)) / seg;
    B.tri(M.glass, '#fff', F.p(u, y, 0.02), F.p(u + Math.cos(a0) * r, y + Math.sin(a0) * r, 0.02), F.p(u + Math.cos(a1) * r, y + Math.sin(a1) * r, 0.02), [[0.6, 0.55], [0.62, 0.6], [0.58, 0.6]]);
    B.quad(M.brick, C.pier, F, [[u + Math.cos(a0) * r, y + Math.sin(a0) * r, 0.04], [u + Math.cos(a0) * (r + 0.14), y + Math.sin(a0) * (r + 0.14), 0.04],
      [u + Math.cos(a1) * (r + 0.14), y + Math.sin(a1) * (r + 0.14), 0.04], [u + Math.cos(a1) * r, y + Math.sin(a1) * r, 0.04]]);
  }
}
/** wall run: ground storey + 2 upper storeys to the cornice line, belt over the shops */
function frontWall(B, F, ops, u0 = 0, u1 = F.len) {
  wallWithOpenings(B, F, u0, u1, 0, CORN, ops, { mat: M.brick, color: C.brick, depth: 0.25 });
  beltCourse(B, F, u0, u1, BELT, { h: BELT_T - BELT, proj: 0.14, mat: M.brick, color: C.pier });
  B.box(M.brick, C.pier, F, u0, u1, SHOP_T, SHOP_T + 0.08, -0.01, 0.06, 'ftd');
}
/** brick pier strips on the ground storey (between storefronts) */
function shopPiers(B, F, spans) {
  const xs = [0, ...spans.flat(), F.len];
  for (let i = 0; i < xs.length; i += 2) if (xs[i + 1] - xs[i] > 0.05) B.box(M.brick, C.pier, F, xs[i], xs[i + 1], 0, BELT, -0.01, 0.08, 'flr');
}

export async function build(ctx) {
  seed(301);
  const B = new Batch();
  const FA = new Frame(P[0], P[1]), FP = new Frame(P[1], P[2]), FB = new Frame(P[2], P[3]), FC = new Frame(P[3], P[4]), FG = new Frame(P[4], P[5]);
  const bays = (F, ops, us, ws) => us.forEach((u, i) => {
    const w = Array.isArray(ws) ? ws[i] : ws;
    bigWin(B, F, ops, u, S2, w, H2); bigWin(B, F, ops, u, S3, w, H3);
  });

  // ---------------------------------------------------------------- A: Huntington W range (turret, 4 bays)
  {
    const ops = [], spans = [[0.6, 6.5], [7.3, 11.7], [12.6, 16.9], [17.9, 22.4]];
    bays(FA, ops, [4.5, 9.67, 14.8, 19.9], 2.5);
    spans.forEach(([a, b]) => storefront(B, FA, ops, a, b));
    frontWall(B, FA, ops);
    shopPiers(B, FA, spans);
    [7.1, 12.2, 17.3, 20.6].forEach((u) => dormer(B, FA, u));
    rangeRoof(B, FA, 0, FA.len + 0.2, 7.6, { g0: true, k0: 0.237 });
  }
  // ---------------------------------------------------------------- central gable pavilion (Huntington)
  {
    const F = FP, ops = [], um = F.len / 2, R = 1.1, SP = 2.5;
    ops.push({ u0: um - R, u1: um + R, y0: 0.15, y1: SP + R, depth: 0.6, noSill: true });
    archSpandrels(B, F, um, SP, R, R, { mat: M.brick, color: C.brick, w: 0 });
    archRing(B, F, um, SP, R, { mat: M.brick, color: C.pier, t: 0.35, w: 0.08, key: false, fill: 'glass' });
    doorAt(B, F, um, 0.15, { w: 2.0, h: SP - 0.15, leaves: 2, color: C.door, depth: 0.6 });
    for (const sd of [-1, 1]) B.box(M.brick, C.pier, F, um + sd * R - 0.2, um + sd * R + 0.2, 0, SP, -0.01, 0.1);
    bigWin(B, F, ops, um, S2, 2.4, H2); bigWin(B, F, ops, um, S3, 2.4, H3);
    wallWithOpenings(B, F, 0, F.len, 0, EAVE, ops, { mat: M.brick, color: C.brick, depth: 0.25 });
    beltCourse(B, F, 0, F.len, BELT, { h: BELT_T - BELT, proj: 0.14, mat: M.brick, color: C.pier });
    B.box(M.brick, C.pier, F, 0.4, F.len - 0.4, EAVE - 0.35, EAVE, -0.01, 0.12, 'ftdlr');        // gable base band
    gableWall(B, F, 0, F.len, 18.3, 7.6);
    for (const u of [um - 0.75, um, um + 0.75]) gableLight(B, F, u, 14.0, 0.45, 0.9);
    oculus(B, F, um, 16.3, 0.32);
    pinnacle(B, F, 0.27, 0, 15.6); pinnacle(B, F, F.len - 0.27, 0, 15.6);
  }
  // ---------------------------------------------------------------- B: Huntington E range (3 bays)
  {
    const ops = [], spans = [[0.9, 6.0], [7.3, 13.6]];
    bays(FB, ops, [2.0, 6.9, 11.8], 2.5);
    spans.forEach(([a, b]) => storefront(B, FB, ops, a, b));
    frontWall(B, FB, ops);
    shopPiers(B, FB, spans);
    [4.5, 9.2].forEach((u) => dormer(B, FB, u));
    rangeRoof(B, FB, -0.2, FB.len, 7.7);
  }
  // ---------------------------------------------------------------- C: corner gable pavilion (faces the intersection)
  {
    const F = FC, ops = [], um = F.len / 2;
    storefront(B, F, ops, 0.55, F.len - 0.55, { door: 0.5 });
    bigWin(B, F, ops, um, S2, 2.6, H2); bigWin(B, F, ops, um, S3, 2.6, H3);
    wallWithOpenings(B, F, 0, F.len, 0, EAVE, ops, { mat: M.brick, color: C.brick, depth: 0.25 });
    beltCourse(B, F, 0, F.len, BELT, { h: BELT_T - BELT, proj: 0.14, mat: M.brick, color: C.pier });
    shopPiers(B, F, [[0.55, F.len - 0.55]]);
    B.box(M.brick, C.pier, F, 0.4, F.len - 0.4, EAVE - 0.35, EAVE, -0.01, 0.12, 'ftdlr');
    gableWall(B, F, 0, F.len, 19.0, 6.4);
    for (const u of [um - 0.55, um + 0.55]) gableLight(B, F, u, 14.2, 0.75, 1.55);
    oculus(B, F, um, 17.25, 0.25);
    pinnacle(B, F, 0.25, BELT_T, 16.0, { w: 0.6, cap: 1.4 }); pinnacle(B, F, F.len - 0.25, BELT_T, 16.0, { w: 0.6, cap: 1.4 });
  }
  // ---------------------------------------------------------------- G: Gainsborough range (chimney, pavilion)
  {
    const F = FG, ops = [], spans = [[0.6, 4.4], [6.6, 9.6], [10.6, 13.6], [14.6, 17.9], [23.6, 30.2]];
    bays(F, ops, [3.2, 8.0, 12.3, 16.3, 25.3, 29.0], [1.8, 2.0, 2.6, 2.6, 2.6, 2.6]);
    spans.forEach(([a, b]) => storefront(B, F, ops, a, b));
    // pavilion u 18.6–23.0: narrow round-arched windows, door below
    const pu = 20.8;
    for (const [y, h] of [[S2, H2], [S3, H3]]) {
      ops.push(windowAt(B, F, pu, y, { w: 0.9, h: h - 0.45, style: 'fixed', lights: [1, 2], frame: C.frame, depth: 0.25, lintel: 'arch', lintelMat: M.brick, lintelColor: C.pier, archT: 0.16, key: false, sill: { mat: M.smooth, color: C.sill } }));
    }
    ops.push(doorAt(B, F, pu, 0.15, { w: 1.2, h: 2.8, transom: 0.5, color: C.door, depth: 0.4 }));
    frontWall(B, F, ops);
    shopPiers(B, F, [...spans.slice(0, 4), [pu - 0.85, pu + 0.85], spans[4]]);
    // pavilion wall up to the eave + gable
    B.box(M.brick, C.brick, F, 18.6, 23.0, CORN, EAVE, -0.3, 0.12, 'f');
    gableWall(B, F, 18.6, 23.0, 18.3, 8.8);
    gableLight(B, F, pu, 14.1, 0.55, 1.1);
    oculus(B, F, pu, 16.2, 0.26);
    pinnacle(B, F, 18.85, BELT_T, 15.6); pinnacle(B, F, 22.75, BELT_T, 15.6);
    // exterior chimney stack near the corner
    B.box(M.brick, C.pier, F, 4.7, 6.3, BELT_T, 18.6, -0.3, 0.4, 'ftlr');
    B.box(M.brick, C.pier, F, 4.6, 6.4, 18.3, 18.6, -0.4, 0.5, 'ftdlr');
    B.box(M.brick, C.pier, F, 4.75, 6.25, 12.4, 12.7, 0.4, 0.5, 'ftdlr');
    [10.0, 14.3, 28.0].forEach((u) => dormer(B, F, u));
    rangeRoof(B, F, -0.3, F.len, 8.8, { g1: true });
  }
  // corbelled eaves cornice: continuous mitred bands along the whole frontage (P0..P5)
  {
    strip(B, M.brick, C.pier, P, CORN, CORN + 0.12, 0.1, 0, true);
    strip(B, M.brick, C.brick, P, CORN + 0.12, EAVE - 0.2, 0.03, 0, false);
    strip(B, M.brick, C.pier, P, EAVE - 0.2, EAVE - 0.08, 0.2, 0, true);
    strip(B, M.brick, C.pier, P, EAVE - 0.08, EAVE + 0.02, 0.3, 0, true);
    for (const F of [FA, FB, FC, FG]) {                                                      // corbel table
      const n = Math.floor(F.len / 0.45);
      for (let j = 0; j < n; j++) { const u = (F.len * (j + 0.5)) / n; B.box(M.brick, C.pier, F, u - 0.08, u + 0.08, CORN + 0.12, EAVE - 0.2, 0.03, 0.15, 'fdlr'); }
    }
    for (const F of [FA, FB, FG]) B.box(M.metal, C.metal, F, 0, F.len, EAVE + 0.02, EAVE + 0.12, -0.05, 0.32, 'ft');   // gutter
  }
  // ---------------------------------------------------------------- turret (W end of Huntington, corbelled above the shops)
  {
    const [cx, cz] = FA.xz(1.3, 0.5), r = 1.35;
    const g = (geo, y, mat = M.brick, col = C.brick) => { geo.deleteAttribute('uv'); B.geom(mat, col, geo, new THREE.Matrix4().makeTranslation(cx, y, cz)); };
    g(new THREE.CylinderGeometry(r, 0.35, 1.5, 18, 1, false), 4.2, M.brick, C.pier);         // corbel
    g(new THREE.CylinderGeometry(r, r, EAVE - 4.95, 18, 1, true), (EAVE + 4.95) / 2);         // drum
    for (const [y, h, dr] of [[BELT, 0.4, 0.12], [CORN, 0.6, 0.18], [7.85, 0.25, 0.06], [11.3, 0.25, 0.06]]) g(new THREE.CylinderGeometry(r + dr, r + dr, h, 18, 1, false), y + h / 2, M.brick, C.pier);
    g(new THREE.ConeGeometry(r + 0.2, 4.1, 18, 1, true), EAVE + 2.05, M.roof, C.slate);       // conical roof
    cylinder(B, cx, cz, EAVE + 4.0, 0.05, 0.7, { color: C.metal, seg: 6 });
    // windows around the drum (facing the street and the two diagonals)
    const tang = (a) => { const nx = Math.cos(a), nz = Math.sin(a); return new Frame([cx + nx * (r + 0.02) - nz * 0.5, cz + nz * (r + 0.02) + nx * 0.5], [cx + nx * (r + 0.02) + nz * 0.5, cz + nz * (r + 0.02) - nx * 0.5]); };
    const a0 = Math.atan2(FA.nz, FA.nx);
    for (const da of [-0.95, 0, 0.95]) {
      const F = tang(a0 + da);
      for (const [y, h] of [[S2 + 0.2, 1.9], [S3, 2.3]]) {
        glass(B, F, 0.2, 0.8, y, y + h, 0, 'dhDark');
        B.box(M.smooth, C.frame, F, 0.15, 0.85, y - 0.1, y, 0, 0.06);
        B.box(M.brick, C.pier, F, 0.12, 0.88, y + h, y + h + 0.18, 0, 0.06);
      }
    }
  }
  // ---------------------------------------------------------------- Sal's one-storey infill + court
  {
    const Fi = new Frame(INFILL[0], INFILL[1]), ops = [];
    storefront(B, Fi, ops, 0.3, Fi.len - 0.25, { door: 0.8 });
    wallWithOpenings(B, Fi, 0, Fi.len, 0, 5.6, ops, { mat: M.brick, color: C.rear, depth: 0.3 });
    B.box(M.brick, C.pier, Fi, 0.3, Fi.len - 0.3, 4.3, 5.2, -0.01, 0.05);                       // panel
    B.box(M.smooth, C.pier, Fi, 0, Fi.len, 5.6, 5.7, -0.3, 0.06, 'ftlr');
    flatRoof(B, INFILL, 5.3, { color: C.roof });
    const Fb = new Frame(INFILL[3], INFILL[2]);                                                  // back wall to the court
    B.quad(M.brick, C.rear, Fb, [[0, 0, 0], [Fb.len, 0, 0], [Fb.len, 5.6, 0], [0, 5.6, 0]]);
    B.quad(M.brick, C.rear, Fb, [[Fb.len, 5.3, -0.25], [0, 5.3, -0.25], [0, 5.6, -0.25], [Fb.len, 5.6, -0.25]]);
    flatRoof(B, COURT, 0.3, { color: C.gravel });
  }
  // ---------------------------------------------------------------- rear / court / light-well walls (simplified)
  {
    const fronts = [[P[0], P[1]], [P[1], P[2]], [P[2], P[3]], [P[3], P[4]], [P[4], P[5]]];
    const isFront = (F) => fronts.some(([a, b]) => (near(F.a, a) && near(F.b, b)) || (near(F.a, b) && near(F.b, a)));
    const isParty = (F) => PARTY.some(([a, b]) => (near(F.a, a) && near(F.b, b)) || (near(F.a, b) && near(F.b, a)));
    for (const F of edgesOf(RING)) {
      if (isFront(F) || isParty(F)) continue;
      const ops = [], n = Math.floor(F.len / 3.0), court = F.facing === 'SW' || F.facing === 'W' || F.facing === 'S' || F.facing === 'SE';
      for (let i = 0; i < n; i++) {
        const u = (F.len * (i + 0.5)) / n;
        for (const y of [S2, S3 + 0.3]) ops.push(windowAt(B, F, u, y, { w: 1.1, h: 1.7, style: 'dhDark', frame: C.frame, lintel: 'soldier', brickColor: C.pier, sill: { mat: M.smooth, color: C.sill } }));
        if (F.len > 20) ops.push(windowAt(B, F, u, 1.6, { w: 1.0, h: 1.5, style: 'dhDark', frame: C.frame, lintel: 'soldier', brickColor: C.pier, sill: false }));
      }
      wallWithOpenings(B, F, 0, F.len, court ? 0.3 : 0, PAR, ops, { mat: M.brick, color: C.rear });
      B.box(M.smooth, C.pier, F, 0, F.len, PAR, PAR + 0.1, -0.3, 0.04, 'ftb');
      B.quad(M.brick, C.rear, F, [[F.len, EAVE, -0.3], [0, EAVE, -0.3], [0, PAR, -0.3], [F.len, PAR, -0.3]]);
      if (near(F.a, [169.7, -159.1]) || near(F.b, [169.7, -159.1])) {                              // fire escape on the court wall
        const ua = near(F.a, [169.7, -159.1]) ? 1.2 : F.len - 4.2;
        fireEscape(B, F, ua, ua + 3.0, [S2 - 0.2, S3 - 0.2, 12.1], { d: 1.0, color: '#1f1e1c' });
      }
    }
  }
  // ---------------------------------------------------------------- roofs: rear flat deck + bulkheads / skylights / vents
  flatRoof(B, RING, EAVE, { color: C.roof });
  const rot = Math.atan2(-FA.tz, FA.tx);
  roofBox(B, 178.0, -187.0, EAVE, 3.0, 3.0, 2.8, { rot, color: C.bulk });
  roofBox(B, 178.0, -187.0, EAVE + 2.8, 3.2, 3.2, 0.12, { rot, mat: M.metal, color: C.metal });
  roofBox(B, 165.5, -185.5, EAVE, 4.5, 3.5, 1.4, { rot, color: C.bulk });
  for (const [x, z] of [[160, -180], [168, -192], [184, -197], [172, -177], [188, -190], [158, -187]]) roofBox(B, x, z, EAVE, 1.4, 1.0, 0.45, { rot, color: '#a9aba7' });
  for (const [x, z] of [[174.5, -182.5], [181, -184], [186.5, -186.5], [176, -199], [190, -195]]) cylinder(B, x, z, EAVE, 0.18, 0.8, { color: '#9a9a96', seg: 8 });

  collide(ctx, RING, RIDGE);
  collide(ctx, INFILL, 5.7);
  ctx.colliders.addCircle(...FA.xz(1.3, 0.5), 1.35, 4.2, RIDGE);
  label(ctx, { name: meta.name, zh: meta.zh, poly: RING, view: FP.xz(FP.len / 2, 9), look: FP.xz(FP.len / 2, 0) });
  finish(ctx, B, 'huntington-gainsborough-corner');
}
