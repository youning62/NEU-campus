// 303–307 Huntington Ave (亨廷顿大道303-307号) — Huntington row apartment house with ground-floor shops — round-2 1:1 module.
// Spec: research/buildings/303-307-huntington/spec.md (+ facade-f2.json). Massing: BPDA BOS-0E3V2-DPLAX-2TIH0 (front half
// 18.5 m, rear half 19.5 m, bulkhead 21.0). Front (refit frame on the OSM vertices): recessed W section (single + paired
// windows; stone hooded doorway and round-arched main entrance with garland swag), a square central bay projecting 1.56 m
// (two paired windows, storefront shell), an E canted bay (single windows, hooded doorway) against the corner turret.
// Dark purple-red brick with buff stone long-and-short piers, block-and-start window surrounds, stone frieze with small
// modillions + corona, brick parapet (central bay raised). Storefront SHELLS only — signs/awnings: sb-huntington-303-315.
import { M, PAL, Frame, Batch, edgesOf, wallWithOpenings as wallW, windowAt, doorAt, archRing, archSpandrels, glass,
  beltCourse, railing, lamp, flatRoof, roofBox, cylinder, collide, label, finish, osm, seed } from './_kit/index.js';

export const meta = {
  name: '303–307 Huntington Ave', zh: '亨廷顿大道303-307号', region: 'north',
  sources: ['mapillary:2052587165306494', 'mapillary:1018165931336109', 'mapillary:1671881564731355', 'mapillary:1583391730258030',
    'mapillary:1903801964365767', 'mapillary:27618994494465673', 'bpda:BOS-0E3V2-DPLAX-2TIH0'],
};
export const replaces = ['w88160452'];

const C = {
  brick: '#7e473b', stone: '#c6b7a0', stoneDk: '#b9aa94', rear: '#7c4a3c', roof: PAL.roofTar, gravel: '#3d3b38',
  frame: '#ece9e0', door: '#3e2a1e', iron: PAL.black, shop: '#2b2724', bulk: '#8f8a82', panel: '#c4b59f',
};
// ---------------------------------------------------------------- front frame (refit, see spec.md)
const A0 = [152.7, -150.2], T = [0.872, -0.490], N = [0.490, 0.872];
const UV = (u, v) => [A0[0] + T[0] * u + N[0] * v, A0[1] + T[1] * u + N[1] * v];
const depth = ([x, z]) => (x - A0[0]) * N[0] + (z - A0[1]) * N[1];
const W1 = 5.43, VC = 1.56, E0 = 12.0, E1 = 15.15, EP = 0.85, EC = 0.6;     // W section end, centre bay proj, E bay
const PL = 0.4, GF = 4.9, BELT = 5.3;                                    // plinth top, ground storey top, belt top
const SILLS = [5.75, 8.75, 11.75, 14.75], WH = 1.75;
const FRZ = 16.75, LIP = 17.4, PAR = 18.5, PARC = 19.0;                  // frieze bottom, corona bottom, parapet tops
const DECK = 18.2, CUT = -16, DECK_R = 19.3, PAR_R = 19.6;               // front deck; rear half beyond depth -16 m
// AC units seen in the photos: key `${part}:${floorIndex}`
const AC = new Set(['w1:1', 'w1:2', 'w2:0', 'w2:1', 'c2:0', 'c1:2', 'ef:1']);
const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.25;

// rest of the OSM ring (east end of the front, around the back, to the W party point); tag per edge
const REST = [[166.6, -156.4], [158.4, -171.0], [156.4, -174.6], [154.6, -173.6], [152.2, -177.9], [153.8, -178.8], [150.7, -184.3],
  [137.7, -176.9], [139.3, -174.0], [144.0, -165.7], [149.4, -168.7], [151.4, -165.1], [146.0, -162.0]];
const PARTY = [[[158.4, -171.0], [156.4, -174.6]], [[153.8, -178.8], [150.7, -184.3]], [[139.3, -174.0], [144.0, -165.7]], [[146.0, -162.0], [152.7, -150.2]]];
const NOTCH_W = [[146.0, -162.0], [151.4, -165.1], [149.4, -168.7], [144.0, -165.7]];
const NOTCH_NE = [[156.4, -174.6], [154.6, -173.6], [152.2, -177.9], [153.8, -178.8]];
const isParty = (F) => PARTY.some(([p, q]) => (near(F.a, p) && near(F.b, q)) || (near(F.a, q) && near(F.b, p)));

// ---------------------------------------------------------------- parts
const win = (B, F, u, y, w, o = {}) => windowAt(B, F, u, y, { w, h: WH, style: 'dh', frame: C.frame, lintel: 'none', sill: false, depth: 0.2, ...o });
// block-and-start stone surround of a window opening (flat lintel, sill, alternating jamb blocks)
function surround(B, F, u, y, w, h = WH) {
  const a = u - w / 2, b = u + w / 2, s = C.stone;
  B.box(M.smooth, s, F, a - 0.16, b + 0.16, y + h, y + h + 0.3, -0.01, 0.06);              // lintel
  B.box(M.smooth, s, F, a - 0.12, b + 0.12, y - 0.12, y, -0.01, 0.09);                      // sill
  const n = 4;
  for (let i = 0; i < n; i++) {
    const y0 = y + (h * i) / n + 0.02, y1 = y + (h * (i + 1)) / n - 0.02, ext = i % 2 ? 0.14 : 0.26;
    B.box(M.smooth, s, F, a - ext, a, y0, y1, -0.01, 0.035, 'ftdl');
    B.box(M.smooth, s, F, b, b + ext, y0, y1, -0.01, 0.035, 'ftdr');
  }
}
// cream stone pier with red brick long-and-short blocks (alternating left / right)
function pier(B, F, u0, u1, y0, y1, { brickCol = C.brick } = {}) {
  B.box(M.stone, C.stone, F, u0, u1, y0, y1, -0.01, 0.05, 'flr');
  const wd = u1 - u0;
  for (let y = y0 + 0.12, k = 0; y < y1 - 0.4; y += 0.5, k++) {
    const left = k % 2 === 0, a = left ? u0 + 0.08 : u0 + wd * 0.35, b = left ? u0 + wd * 0.65 : u1 - 0.08;
    B.quad(M.brick, brickCol, F, [[a, y, 0.052], [b, y, 0.052], [b, y + 0.3, 0.052], [a, y + 0.3, 0.052]]);
  }
}
// mitred strip offset outward from a polyline (outward = Frame normal). ext0/ext1 = virtual neighbours for end mitres.
function strip(B, mat, col, pts, y0, y1, d, ext0, ext1, w0 = 0, caps = true) {
  const all = [ext0, ...pts, ext1];
  const nrm = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); return [-dz / L, dx / L]; };
  const off = (dd) => pts.map((p, i) => {
    const a = all[i], c = all[i + 2];
    const n1 = a ? nrm(a, p) : null, n2 = c ? nrm(p, c) : null;
    const n = n1 && n2 ? [n1[0] + n2[0], n1[1] + n2[1]] : (n1 || n2);
    const L = Math.hypot(n[0], n[1]); const m = [n[0] / L, n[1] / L];
    const k = dd / Math.max(0.5, m[0] * (n1 || n2)[0] + m[1] * (n1 || n2)[1]);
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
// stone frieze with small modillions under a corona (continuous, mitred along the whole front polyline)
function frontCornice(B, pts) {
  const s = C.stone;
  strip(B, M.smooth, s, pts, FRZ, FRZ + 0.14, 0.1, null, null);                  // bed band
  strip(B, M.smooth, s, pts, FRZ + 0.14, LIP - 0.12, 0.04, null, null);          // frieze face
  strip(B, M.smooth, s, pts, LIP - 0.12, LIP, 0.22, null, null);                 // bed mould
  strip(B, M.smooth, s, pts, LIP, LIP + 0.2, 0.5, null, null);                   // corona
  strip(B, M.smooth, '#d6c9b4', pts, LIP + 0.2, LIP + 0.25, 0.54, null, null);   // cymatium cap
  for (let i = 0; i < pts.length - 1; i++) {
    const Fs = new Frame(pts[i], pts[i + 1]);
    const n = Math.max(1, Math.round(Fs.len / 0.55));
    for (let j = 0; j < n; j++) {
      const uc = (Fs.len * (j + 0.5)) / n;
      B.box(M.smooth, s, Fs, uc - 0.07, uc + 0.07, LIP - 0.42, LIP - 0.12, 0.04, 0.4, 'fdlr');    // modillion
    }
  }
}
// storefront shell: real opening, recessed glazing, dark mullions + transom, stall riser; blank stone sign band above
function storefront(B, F, ops, s0, s1) {
  const y0 = PL, y1 = 4.0, d = 0.3;
  ops.push({ u0: s0, u1: s1, y0, y1, depth: d });
  const n = Math.max(1, Math.round((s1 - s0) / 1.2)), dU = (s0 + s1) / 2;
  for (let i = 0; i < n; i++) {
    const a = s0 + ((s1 - s0) * i) / n, b = s0 + ((s1 - s0) * (i + 1)) / n;
    if (dU > a && dU < b) glass(B, F, a + 0.08, b - 0.08, y0 + 0.05, y1 - 0.9, -d + 0.03, 'door');
    else glass(B, F, a, b, y0 + 0.45, y1 - 0.9, -d + 0.03, 'store');
    glass(B, F, a, b, y1 - 0.85, y1, -d + 0.03, 'store');
  }
  for (let i = 0; i <= n; i++) { const m = s0 + ((s1 - s0) * i) / n; B.box(M.smooth, C.shop, F, m - 0.045, m + 0.045, y0, y1, -d + 0.01, -d + 0.08, 'flr'); }
  B.box(M.smooth, C.shop, F, s0, s1, y0, y0 + 0.45, -d + 0.01, -d + 0.07, 'ft');
  B.box(M.smooth, C.shop, F, s0, s1, y1 - 0.9, y1 - 0.85, -d + 0.01, -d + 0.08, 'ftd');
  B.box(M.smooth, C.shop, F, s0, s1, y1 - 0.06, y1, -d + 0.01, -d + 0.08, 'fd');
}
// stone doorway with an elliptical arched hood on consoles and a carved panel above (shop / stair doors)
function hoodedDoor(B, F, ops, u, { w = 1.0, h = 2.5 } = {}) {
  const s = C.stone;
  ops.push(doorAt(B, F, u, PL - 0.25, { w, h: h + 0.25, leaves: 1, color: C.door, depth: 0.35, transom: 0.45, transomStyle: 'door' }));
  B.box(M.smooth, s, F, u - w / 2 - 0.28, u - w / 2, 0, PL + h, -0.01, 0.12);
  B.box(M.smooth, s, F, u + w / 2, u + w / 2 + 0.28, 0, PL + h, -0.01, 0.12);
  const y = PL + h, r = w / 2 + 0.5, seg = 8;
  for (let k = 0; k < seg; k++) {                                     // segmental hood (thick arched band)
    const a0 = Math.PI * (0.15 + 0.7 * k / seg), a1 = Math.PI * (0.15 + 0.7 * (k + 1) / seg);
    const ua = u - Math.cos(a0) * r, ub = u - Math.cos(a1) * r;
    const ya = y + Math.sin(a0) * 0.45, yb = y + Math.sin(a1) * 0.45;
    B.box(M.smooth, s, F, Math.min(ua, ub), Math.max(ua, ub), Math.min(ya, yb), Math.max(ya, yb) + 0.22, -0.01, 0.32, 'ftdlr');
  }
  for (const sd of [-1, 1]) B.box(M.smooth, s, F, u + sd * r - 0.14, u + sd * r + 0.14, y - 0.55, y + 0.25, -0.01, 0.3, 'fdlr');   // consoles
  B.box(M.smooth, s, F, u - 0.75, u + 0.75, y + 0.75, y + 1.45, -0.01, 0.06);                   // carved panel
  B.box(M.smooth, C.panel, F, u - 0.25, u + 0.25, y + 0.85, y + 1.35, 0.06, 0.1, 'ftdlr');      // cartouche
}

export async function build(ctx) {
  const b = osm(ctx, 'w88160452');
  if (!b) return;
  seed(303);
  const B = new Batch();

  // front polyline (west -> east): W section, central bay side face + front, E canted bay
  const FP = [[0, 0], [W1, 0], [W1, VC], [E0, VC], [E0 + EC, VC + EP], [E1 - EC, VC + EP], [E1, VC]].map(([u, v]) => UV(u, v));
  const poly = [...FP, ...REST];
  // (ring: front W->E, then REST from the E court corner around the back to the W party point)

  // ---------------------------------------------------------------- front walls
  const Fw = new Frame(FP[0], FP[1]), Fs = new Frame(FP[1], FP[2]), Fc = new Frame(FP[2], FP[3]);
  const Fe = [new Frame(FP[3], FP[4]), new Frame(FP[4], FP[5]), new Frame(FP[5], FP[6])];
  const all = [Fw, Fs, Fc, ...Fe];
  const run = (F, ops, top) => {                       // plinth, brick body (shop storey + upper), belt
    wallW(B, F, 0, F.len, 0, PL, ops, { mat: M.smooth, color: C.stoneDk, depth: 0.3 });
    wallW(B, F, 0, F.len, PL, top, ops, { mat: M.brick, color: C.brick, depth: 0.2, revealMat: M.smooth, revealColor: C.stone });
    beltCourse(B, F, 0, F.len, GF, { h: BELT - GF, proj: 0.16, mat: M.smooth, color: C.stone });
    B.box(M.smooth, C.stone, F, 0, F.len, PL - 0.06, PL, -0.01, 0.1, 'ft');
  };
  const upper = (F, ops, u, w, key) => SILLS.forEach((y, j) => {
    ops.push(win(B, F, u, y, w, { lights: w > 1.2 ? [2, 1] : [1, 1], ac: AC.has(`${key}:${j}`) }));
    surround(B, F, u, y, w);
  });
  // W section: piers at both ends + between the single and the pair
  {
    const ops = [];
    upper(Fw, ops, 1.4, 0.95, 'w1');
    upper(Fw, ops, 3.9, 1.75, 'w2');
    hoodedDoor(B, Fw, ops, 1.4);
    // round-arched main entrance (305) with garland swag
    const u = 3.9, R = 0.78, SP = 3.0;
    ops.push({ u0: u - R, u1: u + R, y0: 0.15, y1: SP + R, depth: 0.7, noSill: true });
    archSpandrels(B, Fw, u, SP, R, R, { mat: M.brick, color: C.brick, w: 0 });
    archRing(B, Fw, u, SP, R, { mat: M.smooth, color: C.stone, t: 0.3, w: 0.06, key: true, fill: 'glass' });
    doorAt(B, Fw, u, 0.15, { w: 1.4, h: SP - 0.15, leaves: 2, color: C.door, depth: 0.7 });
    for (const sd of [-1, 1]) B.box(M.smooth, C.stone, Fw, u + sd * R - 0.15, u + sd * R + 0.15, 0, SP, -0.01, 0.08);
    for (let k = 0; k <= 10; k++) {                    // swag: sagging garland between two rosettes + drops
      const t0 = k / 10, uu = u - 1.05 + 2.1 * t0, yy = SP + R + 0.75 - 0.35 * Math.sin(Math.PI * t0);
      B.box(M.smooth, C.stone, Fw, uu - 0.12, uu + 0.12, yy - 0.09, yy + 0.09, 0.02, 0.15, 'ftdlr');
    }
    for (const sd of [-1, 1]) {
      B.box(M.smooth, C.stone, Fw, u + sd * 1.1 - 0.12, u + sd * 1.1 + 0.12, SP + R + 0.55, SP + R + 0.95, 0.02, 0.17, 'ftdlr');
      B.box(M.smooth, C.stone, Fw, u + sd * 1.1 - 0.06, u + sd * 1.1 + 0.06, SP + R + 0.1, SP + R + 0.55, 0.02, 0.12, 'fdlr');
    }
    lamp(B, Fw, u + 1.05, 2.4, { s: 0.75 });
    run(Fw, ops, PAR);
    for (const [a, c] of [[0, 0.5], [2.3, 2.8], [W1 - 0.42, W1]]) pier(B, Fw, a, c, BELT, FRZ);
    for (const [a, c] of [[0, 0.5], [W1 - 0.42, W1]]) pier(B, Fw, a, c, PL, GF);
    // iron areaway railing along the W section (photos 1671881564731355), gap at the main entrance
    railing(B, Fw, 0.25, u - 0.95, 0.15, { w: 1.2, h: 1.0, color: C.iron, step: 0.12, returns: true });
    railing(B, Fw, u + 0.95, W1 - 0.05, 0.15, { w: 1.2, h: 1.0, color: C.iron, step: 0.12, returns: true });
    B.quad(M.smooth, '#2c2a27', Fw, [[0.25, 0.156, 1.18], [u - 0.95, 0.156, 1.18], [u - 0.95, 0.156, 0], [0.25, 0.156, 0]]);
    B.quad(M.smooth, '#2c2a27', Fw, [[u + 0.95, 0.156, 1.18], [W1 - 0.05, 0.156, 1.18], [W1 - 0.05, 0.156, 0], [u + 0.95, 0.156, 0]]);
    B.box(M.smooth, C.stoneDk, Fw, u - 0.95, u + 0.95, 0.15, 0.3, 0, 0.45, 'ftlr');          // entrance step
  }
  // central bay W side face (faces W): narrow windows, blind panels at the shop storey
  {
    const ops = [], m = Fs.len / 2;
    SILLS.forEach((y) => { ops.push(win(B, Fs, m, y, 0.5)); surround(B, Fs, m, y, 0.5); });
    run(Fs, ops, PAR);
    B.box(M.smooth, C.stone, Fs, m - 0.4, m + 0.4, 1.0, 2.3, -0.01, 0.06);
    B.box(M.smooth, C.stone, Fs, m - 0.4, m + 0.4, 2.8, 4.2, -0.01, 0.06);
    pier(B, Fs, Fs.len - 0.25, Fs.len, PL, FRZ);
  }
  // central bay front: piers at both ends + middle, two pairs, storefront shell
  {
    const ops = [];
    upper(Fc, ops, 1.78, 1.75, 'c1');
    upper(Fc, ops, 4.79, 1.75, 'c2');
    storefront(B, Fc, ops, 0.55, Fc.len - 0.55);
    run(Fc, ops, PARC);
    B.box(M.smooth, C.stone, Fc, 0.55, Fc.len - 0.55, 4.0, GF, -0.01, 0.05);                // blank sign band
    for (const [a, c] of [[0, 0.55], [3.0, 3.55], [Fc.len - 0.55, Fc.len]]) pier(B, Fc, a, c, BELT, FRZ);
    for (const [a, c] of [[0, 0.55], [Fc.len - 0.55, Fc.len]]) pier(B, Fc, a, c, PL, GF);
  }
  // E canted bay: single windows on all facets, hooded doorway on the front facet
  Fe.forEach((F, k) => {
    const ops = [], m = F.len / 2, front = k === 1;
    const w = front ? 0.95 : 0.5;
    SILLS.forEach((y, j) => { ops.push(win(B, F, m, y, w, { ac: front && AC.has(`ef:${j}`) })); surround(B, F, m, y, w); });
    if (front) hoodedDoor(B, F, ops, m, { w: 0.95 });
    run(F, ops, PAR);
    pier(B, F, 0, 0.2, PL, FRZ); pier(B, F, F.len - 0.2, F.len, PL, FRZ);
  });
  // cornice along the whole front + parapet copings (central bay raised to 19.0)
  frontCornice(B, FP);
  strip(B, M.smooth, C.stone, FP.slice(0, 3), PAR, PAR + 0.12, 0.06, null, FP[3], -0.3);
  strip(B, M.smooth, C.stone, FP.slice(3), PAR, PAR + 0.12, 0.06, FP[2], null, -0.3);
  strip(B, M.smooth, C.stone, FP.slice(2, 4), PARC, PARC + 0.12, 0.06, FP[1], FP[4], -0.3);
  B.box(M.smooth, C.stone, Fc, 2.2, 4.35, PAR + 0.05, PARC - 0.1, -0.01, 0.05);          // raised panel in the crown
  B.box(M.brick, C.brick, Fc, 0, 0.3, PAR + 0.12, PARC, -0.3, 0, 'l');                         // crown end returns
  B.box(M.brick, C.brick, Fc, Fc.len - 0.3, Fc.len, PAR + 0.12, PARC, -0.3, 0, 'r');
  for (const F of all) { const t = F === Fc ? PARC : PAR; B.quad(M.brick, C.brick, F, [[F.len, DECK, -0.3], [0, DECK, -0.3], [0, t, -0.3], [F.len, t, -0.3]]); }

  // ---------------------------------------------------------------- other walls (court, notches, rear, party)
  const E = edgesOf(poly);
  const hTop = (p) => (depth(p) > CUT ? PAR : PAR_R);
  const inFront = (F) => all.some((G) => (near(F.a, G.a) && near(F.b, G.b)) || (near(F.a, G.b) && near(F.b, G.a)));
  const acAt = (u, y) => ((Math.round(u * 7) + Math.round(y * 3)) % 5) === 0;
  for (const F0 of E) {
    if (inFront(F0) || F0.len < 0.3) continue;
    // split at the roof step line so each piece gets its own height
    const da = depth(F0.a), db = depth(F0.b);
    const pieces = [];
    if ((da - CUT) * (db - CUT) < 0) { const t = (CUT - da) / (db - da); pieces.push([0, F0.len * t], [F0.len * t, F0.len]); } else pieces.push([0, F0.len]);
    const party = isParty(F0);
    for (const [u0, u1] of pieces) {
      const top = hTop(F0.xz((u0 + u1) / 2)), w = party ? -0.08 : 0;
      if (party) { B.quad(M.brick, C.rear, F0, [[u0, 0, w], [u1, 0, w], [u1, top, w], [u0, top, w]]); continue; }
      const ops = [], n = Math.floor((u1 - u0) / 2.6);
      for (let i = 0; i < n; i++) {
        const u = u0 + ((u1 - u0) * (i + 0.5)) / n;
        for (const y of [2.4, ...SILLS]) ops.push(windowAt(B, F0, u, y, { w: 0.9, h: 1.6, style: 'dhDark', frame: C.frame, lintel: 'flat', lintelH: 0.18, trimColor: C.stoneDk, ac: acAt(u + F0.i, y) }));
      }
      wallW(B, F0, u0, u1, 0, top, ops, { mat: M.brick, color: C.rear });
      B.box(M.smooth, C.stoneDk, F0, u0, u1, top, top + 0.1, -0.3, 0.04, 'ftb');
    }
  }
  // light-well floors (dark gravel, never lawn) — W well (shared with 309-311's wall) and NE well (corner building)
  flatRoof(B, NOTCH_W, 0.3, { color: C.gravel });
  flatRoof(B, NOTCH_NE, 0.3, { color: C.gravel });

  // ---------------------------------------------------------------- roofs (front 18.2, rear 19.3) + step wall
  const clip = (P, keepFront) => {
    const out = [], inside = (p) => (keepFront ? depth(p) >= CUT : depth(p) <= CUT);
    for (let i = 0; i < P.length; i++) {
      const a = P[i], c = P[(i + 1) % P.length], ia = inside(a), ic = inside(c);
      if (ia) out.push(a);
      if (ia !== ic) { const t = (CUT - depth(a)) / (depth(c) - depth(a)); out.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]); }
    }
    return out;
  };
  const front = clip(poly, true), rear = clip(poly, false);
  flatRoof(B, front, DECK, { color: C.roof });
  flatRoof(B, rear, DECK_R, { color: C.roof });
  {
    const xs = front.filter((p) => Math.abs(depth(p) - CUT) < 1e-6);
    if (xs.length >= 2) {
      xs.sort((p, q) => (p[0] - A0[0]) * T[0] + (p[1] - A0[1]) * T[1] - ((q[0] - A0[0]) * T[0] + (q[1] - A0[1]) * T[1]));
      const Fk = new Frame(xs[0], xs[xs.length - 1]);
      B.quad(M.brick, C.rear, Fk, [[0, DECK, 0], [Fk.len, DECK, 0], [Fk.len, PAR_R, 0], [0, PAR_R, 0]]);
      B.box(M.smooth, C.stoneDk, Fk, 0, Fk.len, PAR_R, PAR_R + 0.1, -0.3, 0.04, 'ft');
    }
  }
  // rooftop: stair bulkhead (BPDA 21.0), hatch box near the front-west corner, vents (Esri)
  const rot = Math.atan2(-T[1], T[0]);
  roofBox(B, 149.0, -173.5, DECK_R, 2.4, 2.6, 1.7, { rot, mat: M.brick, color: C.rear });
  roofBox(B, 149.0, -173.5, DECK_R + 1.7, 2.6, 2.8, 0.12, { rot, mat: M.metal, color: '#4f5152' });
  roofBox(B, 148.6, -156.8, DECK, 1.3, 1.3, 1.0, { rot, color: C.bulk });
  for (const [x, z] of [[156.5, -160.5], [153.0, -166.0], [145.5, -176.0], [157.5, -166.0]]) cylinder(B, x, z, x < 150 ? DECK_R : DECK, 0.18, 0.7, { color: '#9a9a96', seg: 8 });

  collide(ctx, poly, PAR_R);
  label(ctx, { name: meta.name, zh: meta.zh, poly, view: UV(8.7, 8.5), look: UV(8.7, 0) });
  finish(ctx, B, '303-307-huntington');
}
