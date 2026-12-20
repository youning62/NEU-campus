// 309A–311 Huntington Ave (亨廷顿大道309-311号) — round-2 1:1 module.
// Spec: research/buildings/309-311-huntington/spec.md (+ facade-front.json). Two narrow 5-storey brick houses on one lot:
// "311" (west; orange-buff brick = EAST HALF of the twin it forms with 313 — its round bow is the twin's east bow) and
// "309A" (east; red-brown brick, round bow + flat bay). A 3.4 m light slot between them is open to the street above a
// one-storey shop extension projecting 2.0 m in front of the house fronts (BPDA strip; same EXT as 313-315): tile piers with
// grey inlays, dark fascia (shop signs belong to sb-huntington-303-315), terracotta cornice with a cartouche over the
// 311-309 residential entrance. Corbelled brick crowns matching 313-315 heights (NOT the 327–337 bracketed cornice — photos).
// Massing: BPDA BOS-0E3V2-DPLAX-2TIH0 (front block coping 18.2 per row match, rear block 19.5, shop strip/slot floor 4.8,
// bulkheads 20.8/21.1, rounded rear bows).
import { M, Frame, Batch, edgesOf, wallWithOpenings, windowAt, doorAt, glass, flatRoof, roofBox, cylinder,
  collide, label, finish, osm, seed, Signs } from './_kit/index.js';

export const meta = {
  name: '309A–311 Huntington Ave', zh: '亨廷顿大道309-311号', region: 'north',
  sources: ['mapillary:2331175467682988', 'mapillary:1457287845862671', 'mapillary:1918362399582444', 'mapillary:1872161410635178',
    'mapillary:2646988972431086', 'mapillary:1671881564731355', 'mapillary:1496008085735245', 'bpda:BOS-0E3V2-DPLAX-2TIH0'],
};
export const replaces = ['w181033006'];

const C = {
  west: '#c68660', westCorbel: '#d6a37c', westPanel: '#b9785a', soldierW: '#a86a4c',          // = 313's twin half
  east: '#8a4c3c', eastCorbel: '#9a5846', soldierE: '#74402f',
  rear: '#8a5040', stone: '#d8c3a4', frame: '#e2ded4',
  terra: '#9a7562', terraDk: '#8a6552', cart: '#a8785c', tile: '#d9ccb0', inlay: '#9c978c', fascia: '#4a3a32', mull: '#2b2724',
  door: '#2a211c', roof: '#d6d5cf', gravel: '#3d3b38', galv: '#a9aaa6', ac: '#c9c6bd', bulk: '#9a958c', sign: '#5b2b25',
};
const A = [138.9, -141.7], Bp = [152.7, -150.2];          // street line of the house fronts (OSM), west -> east
const WA = [143.6, -144.4], EA = [146.2, -146.6];          // slot corners (west house front end / east house front start)
const EXT = 2.0;                                           // shop extension in front of the house fronts
const EXT_GLB = 1.4;                                       // shop strip depth as modelled in the .blend/GLB (north lead 2026-12-19); EXT = ?noglb fallback
const SHOP = 4.8, H1 = 18.2, DECK = 17.95, H2 = 19.5, CUT = 18.0;
const COR = 16.6, TOP = 18.0;                              // 311 (twin half): corbel bottom, parapet top -> coping 18.2 (= 313-315)
const COR_E = 16.75, TOP_E = 18.3;                         // 309A: corbel at 303-307's frieze 16.75, coping 18.5 (= 303-307 parapet)
const SILLS = [5.5, 8.6, 11.7, 14.75], WH = 1.65;
const SLOT = [[143.6, -144.4], [135.0, -159.7], [137.9, -161.4], [146.2, -146.6]];
const NEIGH = ['w181033007', 'w88160452'];
// rear bows on the alley wall: [centre u along the rear edge Frame (from its east end), chord, projection] (BPDA)
const REAR_BOWS = [[4.8, 3.9, 1.6], [14.2, 3.4, 1.4]];

// ------------------------------------------------------------------------------------------ geometry helpers
// clip polygon to the half-plane dot(p - o, k) <= c (Sutherland–Hodgman, one plane; keeps concave notches open)
function clip(poly, o, k, c) {
  const f = (p) => (p[0] - o[0]) * k[0] + (p[1] - o[1]) * k[1] - c;
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], fp = f(p), fq = f(q);
    if (fp <= 0) out.push(p);
    if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) { const t = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return out.filter((p, i) => Math.hypot(p[0] - out[(i + 1) % out.length][0], p[1] - out[(i + 1) % out.length][1]) > 0.05);
}
const segDist = (p, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2));
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t);
};
const nearRing = (p, ring, r) => ring.some((a, i) => segDist(p, a, ring[(i + 1) % ring.length]) < r);
const nearChain = (p, ch, r) => ch.slice(0, -1).some((a, i) => segDist(p, a, ch[i + 1]) < r);

// mitred strip offset outward from a polyline (outward = Frame normal); front/top/bottom faces + end caps
function strip(B, mat, col, pts, y0, y1, d, w0 = 0) {
  const nrm = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); return [-dz / L, dx / L]; };
  const off = (dd) => pts.map((p, i) => {
    const n1 = i > 0 ? nrm(pts[i - 1], p) : null, n2 = i < pts.length - 1 ? nrm(p, pts[i + 1]) : null;
    const n = n1 && n2 ? [n1[0] + n2[0], n1[1] + n2[1]] : (n1 || n2);
    const L = Math.hypot(n[0], n[1]), m = [n[0] / L, n[1] / L], r = n1 || n2;
    const k = dd / Math.max(0.5, m[0] * r[0] + m[1] * r[1]);
    return [p[0] + m[0] * k, p[1] + m[1] * k];
  });
  const I = off(w0), O = off(d), P = (q, y) => [q[0], y, q[1]];
  for (let i = 0; i < pts.length - 1; i++) {
    B.wquad(mat, col, P(O[i], y0), P(O[i + 1], y0), P(O[i + 1], y1), P(O[i], y1));
    B.wquad(mat, col, P(O[i], y1), P(O[i + 1], y1), P(I[i + 1], y1), P(I[i], y1));
    B.wquad(mat, col, P(I[i], y0), P(I[i + 1], y0), P(O[i + 1], y0), P(O[i], y0));
  }
  const n = pts.length - 1;
  B.wquad(mat, col, P(I[0], y0), P(O[0], y0), P(O[0], y1), P(I[0], y1));
  B.wquad(mat, col, P(O[n], y0), P(I[n], y0), P(I[n], y1), P(O[n], y1));
}
// polyline of a segmental bow (nf facets) on frame F between u0..u1 at plane w, projecting p
function bowPts(F, u0, u1, w, p, nf = 5) {
  const c = (u1 - u0) / 2, R = (c * c + p * p) / (2 * p), half = Math.asin(c / R), um = (u0 + u1) / 2, wc = w + p - R;
  const pts = [];
  for (let i = 0; i <= nf; i++) { const a = -half + (2 * half * i) / nf; pts.push(F.xz(um + R * Math.sin(a), wc + R * Math.cos(a))); }
  return pts;
}

// one window (white 1/1 sash, stone sill, brick soldier head)
const win = (B, F, u, y, w, soldier, o = {}) => windowAt(B, F, u, y, { w, h: WH, style: 'dh', frame: C.frame, lintel: 'soldier',
  lintelColor: soldier, trimColor: C.stone, depth: 0.2, ...o });

// --------------------------------------------------------------------------------------- upper front of one house
// segs: [u0, u1, 'flat'|'bow', flat: window u list | bow: facet indices]; acs: [segU0, facet|u, sill]
function house(B, F, segs, col, acs) {
  const line = [];
  for (const [u0, u1, kind, wins] of segs) {
    const pts = kind === 'bow' ? bowPts(F, u0, u1, 0, 1.0) : [F.xz(u0), F.xz(u1)];
    for (let i = 0; i < pts.length - 1; i++) {
      const Fs = new Frame(pts[i], pts[i + 1]);
      const ops = [];
      const us = kind === 'bow' ? (wins.includes(i) ? [Fs.len / 2] : []) : wins.map((u) => u - u0);
      for (const u of us) for (const y of SILLS) {
        const key = kind === 'bow' ? i : +(u + u0).toFixed(2);
        const ac = acs.some(([k, ii, yy]) => k === u0 && ii === key && yy === y);
        ops.push(win(B, Fs, u, y, kind === 'bow' ? 0.8 : 0.85, col.soldier, { ac }));
      }
      wallWithOpenings(B, Fs, 0, Fs.len, SHOP, col.top, ops, { mat: M.brick, color: col.brick });
      B.quad(M.brick, col.brick, Fs, [[Fs.len, DECK, -0.3], [0, DECK, -0.3], [0, col.top, -0.3], [Fs.len, col.top, -0.3]]);   // parapet back
      if (col.panel) for (let u = 0.2; u < Fs.len - 0.55; u += 0.95) B.box(M.brick, col.panel, Fs, u, u + 0.55, 17.45, 17.85, 0, 0.035, 'ftdlr');
      if (!line.length) line.push(pts[i]);
      line.push(pts[i + 1]);
    }
    if (kind === 'bow') flatRoof(B, pts, DECK, { color: C.roof });
  }
  // corbelled crown following the bow (3 courses + cap) and parapet coping — same profile/heights as 313-315
  const cor = col.cor;
  strip(B, M.brick, col.corbel, line, cor, cor + 0.18, 0.06);
  strip(B, M.brick, col.corbel, line, cor + 0.18, cor + 0.36, 0.12);
  strip(B, M.brick, col.corbel, line, cor + 0.36, cor + 0.54, 0.18);
  strip(B, M.stone, C.stone, line, cor + 0.54, cor + 0.7, 0.24);
  strip(B, M.stone, C.stone, line, col.top, col.top + 0.2, 0.08, -0.32);
  return line;
}

// -------------------------------------------------------------------------------------------- storefront shells
function shopfront(B, F, S) {
  const ops = [];
  const shopGlass = (u0, u1, y0, y1) => {
    ops.push({ u0, u1, y0, y1, depth: 0.16 });
    glass(B, F, u0, u1, y0, y1, -0.14, 'store');
    B.box(M.smooth, C.mull, F, u0, u1, y0, y0 + 0.07, -0.16, -0.1, 'ft');
    B.box(M.smooth, C.mull, F, u0, u1, y1 - 0.07, y1, -0.16, -0.1, 'fd');
    const n = Math.max(1, Math.round((u1 - u0) / 1.6));
    for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; B.box(M.smooth, C.mull, F, Math.max(u0, u - 0.04), Math.min(u1, u + 0.04), y0, y1, -0.16, -0.1, 'flr'); }
    B.box(M.smooth, C.mull, F, u0, u1, y1 - 0.62, y1 - 0.56, -0.16, -0.1, 'ftd');   // transom bar
  };
  const glassDoor = (u0, u1, rec) => {
    ops.push({ u0, u1, y0: 0.15, y1: 2.75, depth: rec, noSill: true });
    glass(B, F, u0 + 0.08, u1 - 0.08, 0.25, 2.1, -rec + 0.03, 'store');
    glass(B, F, u0, u1, 2.18, 2.75, -rec + 0.03, 'store');
    B.box(M.smooth, C.mull, F, u0, u1, 0.15, 2.18, -rec, -rec + 0.02, 'f');
    B.box(M.smooth, C.tile, F, u0, u1, 0.0, 0.15, -rec, 0, 't');                          // recess floor
  };
  glassDoor(0.45, 1.45, 0.3);                    // Boston Vape & Smoke
  shopGlass(1.6, 4.55, 0.6, 3.0);
  ops.push(doorAt(B, F, 6.55, 0.15, { w: 1.3, h: 2.6, transom: 0.45, color: C.door, depth: 1.0 }));   // 311-309 residential
  B.box(M.smooth, C.tile, F, 5.9, 7.2, 0.0, 0.15, -1.0, 0, 't');
  shopGlass(8.2, 9.8, 0.7, 3.0);                 // Amelia's (309)
  glassDoor(10.3, 11.5, 0.6);
  shopGlass(12.2, 15.65, 0.75, 3.0);
  wallWithOpenings(B, F, 0, F.len, 0, 3.1, ops, { mat: M.smooth, color: C.tile });
  // grey square inlays on the piers / bulkheads (staggered, as in f1_1 / f2_1)
  const solid = [[0, 0.45], [1.45, 1.6], [4.55, 5.9], [7.2, 8.2], [9.8, 10.3], [11.5, 12.2], [15.65, F.len]];
  const sq = (Fr, u, y) => B.box(M.smooth, C.inlay, Fr, u, u + 0.26, y, y + 0.26, 0, 0.012, 'f');
  for (const [a, b] of solid) for (let y = 0.45, r = 0; y < 2.9; y += 0.62, r++) for (let u = a + 0.12 + (r % 2) * 0.3; u + 0.26 < b - 0.05; u += 0.6) sq(F, u, y);
  for (const [a, b, y1] of [[1.6, 4.55, 0.6], [8.2, 9.8, 0.7], [12.2, 15.65, 0.75]]) for (let u = a + 0.2; u + 0.26 < b - 0.1; u += 0.6) sq(F, u, y1 / 2 - 0.08);
  B.box(M.smooth, C.tile, F, 0, F.len, 3.0, 3.1, 0, 0.05, 'ftd');                         // tile cap
  B.quad(M.smooth, C.fascia, F, [[0, 3.1, 0.02], [F.len, 3.1, 0.02], [F.len, 4.05, 0.02], [0, 4.05, 0.02]]);   // fascia (signs: shop block)
  // terracotta cornice: bed, enriched frieze (blocks), cap
  B.box(M.smooth, C.terra, F, 0, F.len, 4.05, 4.2, 0, 0.1, 'ftd');
  B.box(M.smooth, C.terra, F, 0, F.len, 4.2, 4.6, 0, 0.12, 'f');
  for (let u = 0.15; u < F.len - 0.2; u += 0.4) B.box(M.smooth, C.terraDk, F, u, u + 0.16, 4.3, 4.5, 0.12, 0.2, 'ftdlr');   // modillions
  B.box(M.smooth, C.terraDk, F, 0, F.len, 4.6, 4.85, 0, 0.32, 'ftdlr');
  // cartouche over the residential entrance (shield in a scrolled frame, f0_2)
  const cu = 6.75;
  B.box(M.smooth, C.terra, F, cu - 0.75, cu + 0.75, 4.85, 5.2, 0.02, 0.26, 'ftlr');
  B.box(M.smooth, C.cart, F, cu - 0.45, cu + 0.45, 4.95, 5.6, 0.1, 0.3, 'ftlr');
  B.box(M.smooth, C.terraDk, F, cu - 0.22, cu + 0.22, 5.05, 5.45, 0.3, 0.36, 'ftlr');
  for (const s of [-1, 1]) B.box(M.smooth, C.cart, F, cu + s * 0.62 - 0.12, cu + s * 0.62 + 0.12, 4.85, 5.4, 0.05, 0.24, 'ftlr');
  B.quad(M.smooth, C.terra, F, [[F.len, SHOP, -0.05], [0, SHOP, -0.05], [0, 4.85, -0.05], [F.len, 4.85, -0.05]]);   // cornice back
  // building address sign "311-309" (residential entrance; not a shop sign)
  const r = S.text('311-309', { font: '500 64px Georgia, serif', fg: '#efe8da', bg: C.sign, h: 96, pad: 40 });
  S.quad(B, F, 6.85, 3.15, 0.85, r, { w: 0.05 });
}

export async function build(ctx) {
  const b = osm(ctx, 'w181033006');
  if (!b) return;
  seed(309);
  const poly = b.p;
  const B = new Batch();
  const S = new Signs(512, 128);
  const F = new Frame(A, Bp);                                 // street line: u 0..16.21, w outward (SSE)
  const FS = new Frame(F.xz(0, EXT), F.xz(F.len, EXT));       // shop front plane
  const FW = new Frame(A, WA), FE = new Frame(EA, Bp);        // house fronts (exact OSM edges)
  const kOut = [F.nx, F.nz];
  const neigh = NEIGH.map((id) => osm(ctx, id)).filter(Boolean);
  const depth = (p) => -((p[0] - A[0]) * kOut[0] + (p[1] - A[1]) * kOut[1]);
  const rot = Math.atan2(-F.tz, F.tx);

  // ------------------------------------------------------------------ front: storefront shells + the two houses
  shopfront(B, FS, S);
  {   // east return of the shop extension (visible against 307's front), tile with inlays; west end abuts 313-315's extension
    const Fr = new Frame(F.xz(F.len, EXT), F.xz(F.len, 0));
    B.quad(M.smooth, C.tile, Fr, [[0, 0, 0], [Fr.len, 0, 0], [Fr.len, 4.05, 0], [0, 4.05, 0]]);
    for (let y = 0.45, k = 0; y < 2.9; y += 0.62, k++) for (let u = 0.15 + (k % 2) * 0.3; u + 0.26 < Fr.len - 0.1; u += 0.6) B.box(M.smooth, C.inlay, Fr, u, u + 0.26, y, y + 0.26, 0, 0.012, 'f');
    B.box(M.smooth, C.terra, Fr, 0, Fr.len, 4.05, 4.6, 0, 0.12, 'f');
    B.box(M.smooth, C.terraDk, Fr, -0.32, Fr.len, 4.6, 4.85, 0, 0.32, 'ftdlr');
  }
  house(B, FW, [[0, 0.45, 'flat', []], [0.45, 4.95, 'bow', [1, 2, 3]], [4.95, FW.len, 'flat', []]],
    { brick: C.west, corbel: C.westCorbel, soldier: C.soldierW, panel: C.westPanel, cor: COR, top: TOP }, [[0.45, 1, 14.75]]);
  house(B, FE, [[0, 0.15, 'flat', []], [0.15, 4.35, 'bow', [1, 2, 3]], [4.35, FE.len, 'flat', [5.85]]],
    { brick: C.east, corbel: C.eastCorbel, soldier: C.soldierE, cor: COR_E, top: TOP_E }, [[4.35, 5.85, 5.5]]);
  // shop extension roof (gravel) + slot floor (dark gravel), condensers, kitchen exhaust, downpipe + slot duct
  B.quad(M.roof, C.gravel, F, [[0, SHOP, 0], [0, SHOP, EXT], [F.len, SHOP, EXT], [F.len, SHOP, 0]]);
  flatRoof(B, SLOT, SHOP, { color: C.gravel });
  for (const u of [13.4, 15.0]) { const [x, z] = F.xz(u, 0.8); roofBox(B, x, z, SHOP, 0.9, 0.6, 0.7, { rot, color: C.ac }); }
  { const [x, z] = F.xz(9.9, 1.0); roofBox(B, x, z, SHOP, 0.6, 0.6, 0.6, { rot, mat: M.metal, color: C.galv }); cylinder(B, x, z, SHOP + 0.6, 0.22, 1.0, { color: C.galv }); }
  { const [x, z] = FW.xz(FW.len - 0.15, 0.14); cylinder(B, x, z, SHOP, 0.08, H1 - SHOP, { color: C.galv, seg: 6 }); }
  { const [x, z] = new Frame(EA, SLOT[2]).xz(1.0, -0.25); roofBox(B, x, z, SHOP, 0.34, 0.34, H1 + 0.3 - SHOP, { rot: rot + 1.05, mat: M.metal, color: C.galv }); }

  // ------------------------------------------------------------------ other walls (slot, party, court, rear, block step)
  const P1 = clip(poly, A, [-kOut[0], -kOut[1]], CUT);       // front block: depth <= CUT
  const P2 = clip(poly, A, kOut, -CUT);                      // rear block: depth >= CUT
  for (const [P, top, deck] of [[P1, H1, DECK], [P2, H2, H2 - 0.35]]) {
    for (const Fe of edgesOf(P)) {
      const m = Fe.xz(Fe.len / 2);
      if (Math.abs(depth(Fe.a)) < 0.4 && Math.abs(depth(Fe.b)) < 0.4) continue;                   // house fronts (done)
      if (Math.abs(depth(Fe.a) - CUT) < 0.05 && Math.abs(depth(Fe.b) - CUT) < 0.05) {             // block step (faces front)
        if (top === H1) B.quad(M.brick, C.rear, Fe, [[Fe.len, DECK, 0], [0, DECK, 0], [0, H2, 0], [Fe.len, H2, 0]]);
        continue;
      }
      if (neigh.some((n) => nearRing(m, n.p, 0.4))) {                                             // party wall
        const pt = top === H1 ? TOP_E + 0.2 : top;
        B.quad(M.brick, C.rear, Fe, [[0, 0, -0.08], [Fe.len, 0, -0.08], [Fe.len, pt, -0.08], [0, pt, -0.08]]);
        continue;
      }
      const inSlot = nearChain(m, SLOT, 0.4);
      const westSide = segDist(m, SLOT[0], SLOT[1]) < 0.4;
      const col = inSlot ? (westSide ? C.west : C.east) : C.rear;
      const sold = westSide ? C.soldierW : C.soldierE;
      const y0 = inSlot ? SHOP : 0, rows = inSlot ? SILLS : [1.9, ...SILLS];
      const rearBows = top === H2 && depth(m) > 25 ? REAR_BOWS : [];
      const ops = [];
      const n = Math.max(1, Math.round((Fe.len - 0.4) / 2.6));
      for (let i = 0; i < n && Fe.len > 1.6; i++) {
        const u = (Fe.len * (i + 0.5)) / n;
        if (rearBows.some(([c, w]) => Math.abs(u - c) < w / 2 + 0.5)) continue;
        for (const y of rows) ops.push(win(B, Fe, u, y, 0.85, sold, { style: 'dhDark', ac: ((Math.round(u * 7) + Math.round(y)) % 5) === 0 }));
      }
      const sTop = westSide ? TOP : TOP_E;
      wallWithOpenings(B, Fe, 0, Fe.len, y0, inSlot ? sTop : top, ops, { mat: M.brick, color: col });
      if (inSlot) strip(B, M.stone, C.stone, [Fe.a, Fe.b], sTop, sTop + 0.2, 0.05, -0.3);
      else B.box(M.stone, C.stone, Fe, 0, Fe.len, top - 0.1, top + 0.04, -0.3, 0.05, 'ftb');
      B.quad(M.brick, col, Fe, [[Fe.len, deck, -0.3], [0, deck, -0.3], [0, inSlot ? sTop : top, -0.3], [Fe.len, inSlot ? sTop : top, -0.3]]);
      for (const [c, w, p] of rearBows) {                                                         // rounded rear bows (BPDA)
        const pts = bowPts(Fe, c - w / 2, c + w / 2, 0, p, 5);
        for (let i = 0; i < pts.length - 1; i++) {
          const Fs = new Frame(pts[i], pts[i + 1]);
          const o2 = [1, 2, 3].includes(i) ? [1.9, ...SILLS].map((y) => win(B, Fs, Fs.len / 2, y, 0.75, C.soldierE, { style: 'dhDark' })) : [];
          wallWithOpenings(B, Fs, 0, Fs.len, 0, top, o2, { mat: M.brick, color: C.rear });
        }
        flatRoof(B, pts, top - 0.35, { color: C.roof });
        strip(B, M.stone, C.stone, pts, top - 0.1, top + 0.04, 0.05);
        collide(ctx, pts, top);
      }
    }
  }

  // ------------------------------------------------------------------ roofs, bulkheads (BPDA)
  flatRoof(B, P1, DECK, { color: C.roof });
  flatRoof(B, P2, H2 - 0.35, { color: C.roof });
  const at = (u, d) => F.xz(u, -d);
  { const [x, z] = at(15.75, 8.85); roofBox(B, x, z, DECK, 1.9, 2.4, 20.8 - DECK, { rot, color: C.bulk }); }
  { const [x, z] = at(14.8, 25.2); roofBox(B, x, z, H2 - 0.35, 2.4, 3.4, 21.1 - H2 + 0.35, { rot, color: C.bulk }); }
  { const [x, z] = at(2.6, 12.0); roofBox(B, x, z, DECK, 0.9, 0.9, 0.7, { rot, color: '#8f8b84' }); }
  { const [x, z] = at(11.0, 21.0); roofBox(B, x, z, H2 - 0.35, 1.0, 1.0, 0.8, { rot, color: '#8f8b84' }); }

  collide(ctx, poly, H1);
  collide(ctx, SLOT, SHOP);
  collide(ctx, [F.xz(0, 0), F.xz(F.len, 0), F.xz(F.len, EXT_GLB), F.xz(0, EXT_GLB)], SHOP);   // collider = GLB strip front (1.4 m)
  // keep streetscape trees/props out of the shop extension + footprint (they poked through the shop roof)
  ctx.siteKeepOut = ctx.siteKeepOut || [];
  ctx.siteKeepOut.push(poly, [F.xz(-0.2, -0.5), F.xz(F.len + 0.2, -0.5), F.xz(F.len + 0.2, EXT_GLB), F.xz(-0.2, EXT_GLB)]);   // to the 1.4 m strip front: sidewalk free for streetscape
  label(ctx, { name: meta.name, zh: meta.zh, poly, view: F.xz(6.8, EXT + 5), look: F.xz(6.8, 0) });
  finish(ctx, B, '309-311-huntington');
}
