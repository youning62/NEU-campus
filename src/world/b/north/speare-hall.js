// Speare Hall (斯皮尔楼) — NEU residence hall, 341–345 Huntington Ave (east end of the Speare–Stetson complex).
// Spec: research/buildings/speare-hall/spec.md (+ specs/*.json). Massing: two 5-storey white-brick wings joined by a
// 7 m commons block with a 7-bay round-arched arcade on both faces (N face recessed 4 m, on a stepped terrace).
// Every facade = recessed dark vertical window strips (window over dark spandrel per floor), dark metal coping.
import { M, THREE, Batch, Frame, edgesOf, wallWithOpenings, doorAt, archSpandrels, archRing, railing, flatRoof, roofBox,
  label, collide, finish, bays, glassCell, Signs } from './_kit/index.js';

export const meta = {
  name: 'Speare Hall', zh: '斯皮尔楼', region: 'north',
  sources: ['mapillary:1463261602569611', 'mapillary:1798955031189333', 'mapillary:1433904271788245',
    'mapillary:1023919933312639', 'mapillary:1715580529935786', 'mapillary:1497837965524234',
    'mapillary:1187126350541681', 'mapillary:527064248318455', 'mapillary:202921778104231',
    'bpda:BOS-IFB09-OZVWE-4WEEK'],
};
export const replaces = ['w181033637'];
// the courtyard inside the U (lawn, paths, fence) is redrawn here
export const hidesAreas = ['Northeastern University Wiffle Ball Field'];

// ---------------------------------------------------------------------------------------------- palette (sampled)
const WALL = '#ddd8cd';      // white-painted / glazed white brick (sunlit #e3dbce)
const SPANDREL = '#2b2d2f';  // dark charcoal spandrels (strip reads as one dark band)
const MULL = '#212325';      // thin dark mullions
const STONE = '#d3cdbf';     // light cast-stone arch surrounds
const FRAME = '#2e2b28';     // dark bronze window frames
const COPING = '#3a3a39';    // thin dark metal coping
const ROOF = '#a9a7a1', ROOF_LOW = '#5a5a58', PENT = '#cfcac0', PAVE = '#b9b4aa';

// ---------------------------------------------------------------------------------------------- vertical rhythm
const SILLS = [0.5, 3.4, 6.3, 9.2, 12.1], WIN_H = 1.75, STRIP_TOP = 14.0, STRIP_D = 0.15;
// whole building moved from the OSM outline onto BPDA (x, z metres); speare-stetson-quad.js mirrors it (SPEARE_SHIFT)
const SHIFT = [-3.0, -0.1];
const LOW_H = 7.0;           // commons block
const RECESS = 4.0;          // N face of commons behind the edge-7 line

// ---------------------------------------------------------------------------------------------- geometry helpers
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
function intersect(p1, p2, p3, p4) {            // infinite lines p1p2 x p3p4
  const d1 = sub(p2, p1), d2 = sub(p4, p3), den = d1[0] * d2[1] - d1[1] * d2[0];
  const t = ((p3[0] - p1[0]) * d2[1] - (p3[1] - p1[1]) * d2[0]) / den;
  return [p1[0] + d1[0] * t, p1[1] + d1[1] * t];
}
const uOf = (F, p) => dot(sub(p, F.a), [F.tx, F.tz]);
const wOf = (F, p) => dot(sub(p, F.a), [F.nx, F.nz]);

/** Dark glass: samples the dark lower-middle part of a glass-atlas cell (no curtains/blinds; night state per cell). */
let _gv = 0;
function gpane(B, F, u0, u1, y0, y1, w, style = 'fixed') {
  const c = glassCell(style, (_gv++ * 5) % 8), du = c[2] - c[0], dv = c[3] - c[1];
  const a = c[0] + du * 0.3, b = c[0] + du * 0.7, v0 = c[1] + dv * 0.08, v1 = c[1] + dv * 0.3;
  B.quad(M.glass, '#fff', F, [[u0, y0, w], [u1, y0, w], [u1, y1, w], [u0, y1, w]], [[a, v0], [b, v0], [b, v1], [a, v1]]);
}

/** One recessed window strip centred at u (width sw): charcoal back panel + 5 dark windows with thin dark mullions.
 *  mull: fractions for vertical mullions; transom: horizontal bar; lowY: strip starts here (commons block below). */
function strip(B, F, ops, u, sw, { lowY = 0, mull = [], transom = false, skipGround = false } = {}) {
  const u0 = u - sw / 2, u1 = u + sw / 2, wb = -STRIP_D, wg = wb + 0.02, wm = wb + 0.045;
  ops.push({ u0, u1, y0: lowY, y1: STRIP_TOP, depth: STRIP_D, noSill: lowY <= 0 });
  B.quad(M.smooth, SPANDREL, F, [[u0, lowY, wb], [u1, lowY, wb], [u1, STRIP_TOP, wb], [u0, STRIP_TOP, wb]]);
  SILLS.forEach((y, i) => {
    if (y < lowY || (i === 0 && skipGround)) return;
    const a = u0 + 0.06, b = u1 - 0.06, y1 = y + WIN_H;
    gpane(B, F, a, b, y, y1, wg);
    B.box(M.smooth, MULL, F, a, b, y1 - 0.04, y1, wg, wm, 'f');
    B.box(M.smooth, MULL, F, a, b, y, y + 0.04, wg, wm, 'f');
    for (const f of mull) { const m = a + (b - a) * f; B.box(M.smooth, MULL, F, m - 0.025, m + 0.025, y, y1, wg, wm, 'f'); }
    if (transom) B.box(M.smooth, MULL, F, a, b, y1 - 0.5, y1 - 0.46, wg, wm, 'f');
  });
}

/** Thin steel bar between two world points [x,y,z] (handrails, posts). */
function bar(B, p, q, s = 0.045, color = '#4f5356') {
  const v = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), L = v.length();
  const g = new THREE.BoxGeometry(s, s, L); g.deleteAttribute('uv');
  const up = Math.abs(v.y) > 0.9 * L ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(0, 0, 0), v, up);
  m.setPosition((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
  B.geom(M.metal, color, g, m);
}
/** Flat polygon (world [x,z]) at height y, facing up. */
function flat(B, poly, y, mat, color) {
  const o = poly.map(([x, z]) => new THREE.Vector2(x, z));
  if (THREE.ShapeUtils.isClockWise(o)) o.reverse();
  for (const t of THREE.ShapeUtils.triangulateShape(o, [])) {
    const p = [t[0], t[2], t[1]].map((i) => [o[i].x, y, o[i].y]);
    B.tri(mat, color, p[0], p[1], p[2]);
  }
}

/** Wall + coping + parapet inner face for one wing edge. */
function wingWall(B, F, ops, H) {
  wallWithOpenings(B, F, 0, F.len, 0, H, ops, { mat: M.brick, color: WALL, depth: STRIP_D, revealMat: M.smooth, revealColor: '#cfcabf' });
  B.box(M.smooth, COPING, F, -0.05, F.len + 0.05, H - 0.4, H + 0.04, -0.3, 0.05, 'ftd');
  B.quad(M.brick, WALL, F, [[F.len, H - 0.35, -0.3], [0, H - 0.35, -0.3], [0, H, -0.3], [F.len, H, -0.3]]);
}

export async function build(ctx) {
  const b = ctx.data.buildings.find((x) => x.id === 'w181033637');
  const B = new Batch();

  // ---- footprint pieces from the OSM ring, moved onto the BPDA 3D Smart Model position (BOS-IFB09-OZVWE-4WEEK):
  //      the OSM outline sits 3.0 m E / 0.1 m S of BPDA (best-fit IoU 0.78 -> 0.94; BPDA 2023 ortho agrees).
  const sh = ([x, z]) => [+(x + SHIFT[0]).toFixed(2), +(z + SHIFT[1]).toFixed(2)];
  const P = (b ? b.p : [[-71.7, -96.6], [-58.5, -103.7], [-46.9, -110.0], [-19.0, -125.2], [1.5, -87.7], [-13.9, -79.3], [-24.1, -98.0], [-29.2, -95.2], [-45.5, -86.3], [-44.9, -85.2], [-35.3, -67.6], [-51.2, -59.0]]).map(sh);
  const NW = P[0], NE = P[3], S1 = sh([-45.5, -86.3]), S2 = sh([-24.1, -98.0]);
  const wSE = sh([-51.2, -59.0]), wSE2 = sh([-35.3, -67.6]), eSW = sh([-13.9, -79.3]), eSE = sh([1.5, -87.7]);
  const nDir = [(NE[0] - NW[0]), (NE[1] - NW[1])]; const nL = Math.hypot(...nDir); nDir[0] /= nL; nDir[1] /= nL;
  const nIn = [-nDir[1], nDir[0]];                                   // points into the building (south-ish)
  if (dot(nIn, sub(S1, NW)) < 0) { nIn[0] *= -1; nIn[1] *= -1; }
  const wN = intersect(wSE2, S1, NW, NE);                            // W wing inner side meets the N line
  const eN = intersect(eSW, S2, NW, NE);
  const NW2 = [NW[0] + nIn[0] * RECESS, NW[1] + nIn[1] * RECESS], NE2 = [NE[0] + nIn[0] * RECESS, NE[1] + nIn[1] * RECESS];
  const mN1 = intersect(wSE2, S1, NW2, NE2), mN2 = intersect(eSW, S2, NW2, NE2);
  const west = [NW, wSE, wSE2, wN], east = [eN, eSW, eSE, NE], mid = [S1, S2, mN2, mN1];

  // ---- black canopy / enclosure at the foot of the E wing N end (Speare Place; Mapillary 527064248318455)
  const canopy = (F) => {
    const u0 = F.len * 0.3, u1 = F.len - 0.2, d = 3.2, h = 3.1;
    B.box(M.metal, '#1c1d1e', F, u0, u1, h, h + 0.3, 0, d + 0.05);                    // roof + fascia
    for (const k of [1, -1]) {                                                         // screen walls (both sides visible)
      const ww = d * 1, q = [[u0, 0.15, ww], [u1, 0.15, ww], [u1, h, ww], [u0, h, ww]];
      B.quad(M.dark, '#18191a', F, k > 0 ? q : [q[1], q[0], q[3], q[2]]);
      const sl = [[u0, 0.15, 0], [u0, 0.15, d], [u0, h, d], [u0, h, 0]], sr = [[u1, 0.15, d], [u1, 0.15, 0], [u1, h, 0], [u1, h, d]];
      B.quad(M.dark, '#18191a', F, k > 0 ? sr : [sr[1], sr[0], sr[3], sr[2]]);
      B.quad(M.dark, '#18191a', F, k > 0 ? sl : [sl[1], sl[0], sl[3], sl[2]]);
    }
    for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / Math.round((u1 - u0) / 2.6)) B.box(M.metal, '#1c1d1e', F, u - 0.06, u + 0.06, 0.15, h, d - 0.06, d + 0.06);
    ctx.colliders.addPolygon([F.xz(u0, 0), F.xz(u1, 0), F.xz(u1, d + 0.06), F.xz(u0, d + 0.06)], 0, h + 0.3);
  };

  const wings = [{ poly: west, H: 16.0, inner: [wSE2, wN], south: wSE }, { poly: east, H: 15.6, inner: [eSW, eN], south: eSE }];
  for (const wg of wings) {
    for (const F of edgesOf(wg.poly)) {
      const ops = [];
      const isInner = Math.abs(wOf(F, wg.inner[0])) < 0.3 && Math.abs(wOf(F, wg.inner[1])) < 0.3;
      if (F.len < 25) {                                              // wing ends: 3 strips x 2.23 m, pitch 3.42, centred
        for (const u of [-3.42, 0, 3.42]) strip(B, F, ops, F.len / 2 + u, 2.23, { mull: [0.27, 0.73] });
        if (wg.poly === east && dot([F.nx, F.nz], nIn) < -0.9) canopy(F);
      } else {                                                       // long sides: 12 strips x 1.6 m
        let lo = 0, hi = 0, doorU = null;
        if (isInner) {                                               // commons block covers [uS, uN] up to LOW_H
          const uS = uOf(F, wg.poly === west ? S1 : S2), uN = uOf(F, wg.poly === west ? mN1 : mN2);
          lo = Math.min(uS, uN); hi = Math.max(uS, uN);
          const uSouth = uOf(F, wg.inner[0]);
          doorU = uS + Math.sign(uSouth - uS) * 1.8;
        }
        const us = bays(F, 12, 0);
        let doorStrip = null;
        if (doorU !== null) doorStrip = us.reduce((a, c) => (Math.abs(c - doorU) < Math.abs(a - doorU) ? c : a), us[0]);
        for (const u of us) {
          const hidden = isInner && u > lo - 0.8 && u < hi + 0.8;
          strip(B, F, ops, u, 1.6, { lowY: hidden ? LOW_H + 0.2 : 0, mull: [0.5], transom: true, skipGround: u === doorStrip });
          if (u === doorStrip) {                                     // courtyard door + flat canopy (ResMail side on W wing)
            doorAt(B, F, u, 0.2, { w: 1.45, h: 2.35, depth: STRIP_D - 0.02, glassDoor: true, color: FRAME });
            B.box(M.smooth, '#d8d4cb', F, u - 1.0, u + 1.0, 2.6, 2.78, 0, 1.25);
          }
          if (!isInner) for (let k = 1; k <= 3; k++) B.box(M.smooth, '#c4c1b8', F, u - 0.8 - 0.62, u - 0.8 - 0.08, SILLS[k] + 0.25, SILLS[k] + 0.7, -0.01, 0.03);
        }
      }
      wingWall(B, F, ops, wg.H);
    }
    flatRoof(B, wg.poly, wg.H - 0.35, { color: ROOF });
    collide(ctx, wg.poly, wg.H);
  }

  // ---- commons block: arcades S (courtyard, floor 0.2 = court level) and N (Speare Place, on 0.9 m terrace)
  // 7 semicircular arches on slender piers, light cast-stone surrounds, dark bays with doors/glazing set back 1 m.
  const S = new Signs(256, 256);
  const nBanner = S.draw(110, 220, (g, x, y) => {
    g.fillStyle = '#121212'; g.fillRect(x, y, 110, 220);
    g.font = 'bold 120px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 8; g.strokeStyle = '#f2f2f2'; g.strokeText('N', x + 55, y + 100);
    g.fillStyle = '#c8102e'; g.fillText('N', x + 55, y + 100);
  });
  const BAY_D = 1.0, PIER = 0.62, END = 0.9, SEG = 12;
  const midF = edgesOf(mid);
  for (const F of midF) {
    const isS = Math.abs(wOf(F, S1)) < 0.3 && Math.abs(wOf(F, S2)) < 0.3;
    const isN = Math.abs(wOf(F, mN1)) < 0.3 && Math.abs(wOf(F, mN2)) < 0.3;
    if (!isS && !isN) continue;                                      // sides are inside the wings
    const y0 = isN ? 0.9 : 0.2, spring = y0 + (isN ? 4.0 : 4.3), ops = [];
    const us = bays(F, 7, END), r = ((F.len - 2 * END) / 7 - PIER) / 2;
    us.forEach((u, i) => {
      const top = spring + r;
      ops.push({ u0: u - r, u1: u + r, y0, y1: top, depth: BAY_D, noSill: true });
      archSpandrels(B, F, u, spring, r, r, { mat: M.brick, color: WALL });
      for (let k = 0; k < SEG; k++) {                                // semicircular soffit (both windings)
        const a0 = Math.PI * k / SEG, a1 = Math.PI * (k + 1) / SEG;
        const p0 = [u - Math.cos(a0) * r, spring + Math.sin(a0) * r], p1 = [u - Math.cos(a1) * r, spring + Math.sin(a1) * r];
        const q = [[p1[0], p1[1], 0], [p0[0], p0[1], 0], [p0[0], p0[1], -BAY_D], [p1[0], p1[1], -BAY_D]];
        B.quad(M.smooth, '#c9c3b6', F, q); B.quad(M.smooth, '#c9c3b6', F, [q[1], q[0], q[3], q[2]]);
      }
      archRing(B, F, u, spring, r, { mat: M.stone, color: STONE, t: 0.18, rise: r, key: false, fill: null, w: 0.03, seg: SEG });
      for (const s of [-1, 1]) {                                     // jamb surrounds + imposts
        const e = u + s * r;
        B.box(M.stone, STONE, F, Math.min(e, e + s * 0.18), Math.max(e, e + s * 0.18), y0, spring, -0.02, 0.03);
        B.box(M.stone, STONE, F, Math.min(e - s * 0.02, e + s * 0.24), Math.max(e - s * 0.02, e + s * 0.24), spring - 0.2, spring, -0.02, 0.07);
      }
      // recessed bay: dark back wall, glazed double door + glazing above, set back BAY_D
      B.quad(M.dark, '#1b1c1d', F, [[u - r, y0, -BAY_D], [u + r, y0, -BAY_D], [u + r, top, -BAY_D], [u - r, top, -BAY_D]]);
      const wg = -BAY_D + 0.02, wf = -BAY_D + 0.06;
      gpane(B, F, u - 0.85, u + 0.85, y0, y0 + 2.35, wg, 'store');
      gpane(B, F, u - r + 0.12, u + r - 0.12, y0 + 2.5, spring + r * 0.75, wg, 'store');
      for (const m of [u - 0.85, u, u + 0.85]) B.box(M.metal, MULL, F, m - 0.04, m + 0.04, y0, y0 + 2.4, wg, wf, 'f');
      B.box(M.metal, MULL, F, u - r, u + r, y0 + 2.35, y0 + 2.5, wg, wf, 'f');
      B.quad(M.smooth, '#8d8a84', F, [[u - r, y0 + 0.002, -BAY_D], [u + r, y0 + 0.002, -BAY_D], [u + r, y0 + 0.002, 0], [u - r, y0 + 0.002, 0]]);
      if (isN && (i === 2 || i === 5)) S.quad(B, F, u, y0 + 1.1, 2.6, nBanner, { w: -0.35 });   // red "N" banners
    });
    wallWithOpenings(B, F, 0, F.len, 0, LOW_H, ops, { mat: M.brick, color: WALL, depth: BAY_D, revealMat: M.smooth, revealColor: '#c9c3b6' });
    B.box(M.smooth, COPING, F, 0, F.len, LOW_H - 0.3, LOW_H + 0.04, -0.3, 0.05, 'ftd');
    B.quad(M.brick, WALL, F, [[F.len, LOW_H - 0.3, -0.3], [0, LOW_H - 0.3, -0.3], [0, LOW_H, -0.3], [F.len, LOW_H, -0.3]]);

    if (isN) {   // terrace 0.9 m; 5-riser stair (3 steel handrails) left-centre; ramp rising east to a landing (f7n)
      const D = 2.6, sw = 9.0, uc = us[2] + 1.2, tread = 0.32, sR = uc + sw / 2;
      const ub = sR + 0.4, ut = F.len - 1.7, RW = 1.5, rail = '#5a5e61';
      B.box(M.stone, PAVE, F, 0, F.len, 0, 0.9, 0, D, 'ftlr');
      ctx.walkable.addFlat([F.xz(0, 0), F.xz(F.len, 0), F.xz(F.len, D), F.xz(0, D)], 0.9);
      for (let k = 1; k <= 4; k++) B.box(M.stone, PAVE, F, uc - sw / 2, sR, 0, 0.9 - 0.18 * k, D + tread * (k - 1), D + tread * k, 'ftlr');
      ctx.walkable.addFn([F.xz(uc - sw / 2, D), F.xz(sR, D), F.xz(sR, D + 4 * tread), F.xz(uc - sw / 2, D + 4 * tread)],
        (x, z) => { const w = wOf(F, [x, z]) - D; return Math.max(0.18, 0.9 - 0.18 * Math.ceil(Math.max(0.001, w) / tread)); });
      for (const uu of [uc - sw / 2 + 0.15, uc, sR - 0.15]) {          // sloped steel handrails + end posts
        const pa = F.p(uu, 1.8, D - 0.3), pb = F.p(uu, 1.08, D + 4 * tread + 0.25);
        bar(B, pa, pb, 0.05, rail); bar(B, F.p(uu, 0.9, D - 0.3), pa, 0.05, rail); bar(B, F.p(uu, 0, D + 4 * tread + 0.25), pb, 0.05, rail);
      }
      // ramp in front of the terrace (w D..D+RW), ground at ub -> 0.9 at ut, then a flat landing to the wing wall
      const ry = (u) => 0.9 * Math.min(1, Math.max(0, (u - ub) / (ut - ub)));
      B.quad(M.stone, PAVE, F, [[ub, 0.02, D + RW], [ut, 0.9, D + RW], [ut, 0.9, D], [ub, 0.02, D]]);
      B.quad(M.stone, PAVE, F, [[ub, 0, D + RW], [ut, 0, D + RW], [ut, 0.9, D + RW], [ub, 0.02, D + RW]]);
      B.box(M.stone, PAVE, F, ut, F.len, 0, 0.9, D, D + RW, 'ftl');
      ctx.walkable.addFn([F.xz(ub, D), F.xz(ut, D), F.xz(ut, D + RW), F.xz(ub, D + RW)], (x, z) => ry(uOf(F, [x, z])));
      ctx.walkable.addFlat([F.xz(ut, D), F.xz(F.len, D), F.xz(F.len, D + RW), F.xz(ut, D + RW)], 0.9);
      const pr = (u, w) => F.p(u, ry(u) + 0.95, w);
      bar(B, pr(ub, D + RW - 0.05), pr(ut, D + RW - 0.05), 0.05, rail);
      bar(B, pr(ut, D + RW - 0.05), F.p(F.len - 0.1, 1.85, D + RW - 0.05), 0.05, rail);
      for (let u = ub; u <= F.len - 0.1; u += 1.6) bar(B, F.p(u, ry(u), D + RW - 0.05), F.p(u, ry(u) + 0.95, D + RW - 0.05), 0.045, rail);
      railing(B, F, 0.1, uc - sw / 2, 0.9, { w: D - 0.08, h: 1.0, step: 0.14, color: rail });
      railing(B, F, sR, ut, 0.9, { w: D - 0.08, h: 1.0, step: 0.14, color: rail });
      ctx.colliders.addPolyline([F.xz(0.1, D), F.xz(uc - sw / 2, D)], 0, 1.9);
      ctx.colliders.addPolyline([F.xz(sR, D), F.xz(ut, D)], 0, 1.9);
      ctx.colliders.addPolyline([F.xz(ub + 1.0, D + RW), F.xz(F.len, D + RW)], 0, 1.9);
    }
  }
  flatRoof(B, mid, LOW_H - 0.3, { color: ROOF_LOW });
  collide(ctx, mid, LOW_H);

  // ---- rooftop penthouses / mech boxes (BPDA corners; kept where they sat relative to the walls before the BPDA move)
  const T = ([x, z]) => [x + 3.4 + SHIFT[0], z + 1.2 + SHIFT[1]];
  const pent = (pts, top, base) => {
    const q = pts.map(T);
    const [a, bb, c, d] = q;                                         // a-b = short side at one end, c-d far end
    const cx = (a[0] + bb[0] + c[0] + d[0]) / 4, cz = (a[1] + bb[1] + c[1] + d[1]) / 4;
    const m1 = [(a[0] + bb[0]) / 2, (a[1] + bb[1]) / 2], m2 = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2];
    const L = Math.hypot(m2[0] - m1[0], m2[1] - m1[1]), W = Math.hypot(bb[0] - a[0], bb[1] - a[1]);
    const rot = Math.atan2(-(m2[1] - m1[1]), m2[0] - m1[0]);
    roofBox(B, cx, cz, base, Math.max(L, 1.5), Math.max(W, 1.5), top - base, { rot, color: PENT });
  };
  pent([[-67, -97], [-63, -99], [-55, -84], [-59, -82]], 19.3, 15.7);
  pent([[-52, -70], [-48, -72], [-47, -69], [-51, -67]], 18.8, 15.7);
  pent([[-30, -117], [-26, -119], [-18, -103], [-22, -101]], 19.5, 15.3);
  pent([[-19, -100], [-17, -101], [-16, -98], [-18, -97]], 20.4, 15.3);
  pent([[-15, -90], [-11, -92], [-10, -89], [-14, -87]], 18.5, 15.3);

  // ---- Speare's own U-court (inside the wings only): concrete U path + arcade walk, lawn with rounded south end,
  //      planting beds with hedges along the wing walls, black iron perimeter fence on the Huntington side with two
  //      path openings (W one with an open gate). Surfaces 0.20-0.22 (above sidewalks 0.15), non-overlapping.
  {
    const ex = sub(S2, S1), Wc = Math.hypot(...ex); ex[0] /= Wc; ex[1] /= Wc;
    const ey = sub(wSE2, S1), Dc = Math.hypot(...ey); ey[0] /= Dc; ey[1] /= Dc;
    const C = (x, y) => [S1[0] + ex[0] * x + ey[0] * y, S1[1] + ex[1] * x + ey[1] * y];
    const FY = Dc + 1.5, LY = Dc + 0.6, RAD = 5, x0 = 3.2, x1 = Wc - 3.2;
    const rect = (a, b, c, d) => [C(a, b), C(c, b), C(c, d), C(a, d)];
    const CONC = '#c9c5bb', LAWN = '#5f7a40', BED = '#4a4034', HEDGE = '#3a4f30';
    flat(B, rect(0, 0, Wc, 2.2), 0.2, M.smooth, CONC);                        // walk in front of the arcade
    flat(B, rect(1.4, 2.2, x0, FY), 0.2, M.smooth, CONC);                     // W leg
    flat(B, rect(x1, 2.2, Wc - 1.4, FY), 0.2, M.smooth, CONC);                // E leg
    flat(B, rect(0, 2.2, 1.4, FY), 0.21, M.smooth, BED);
    flat(B, rect(Wc - 1.4, 2.2, Wc, FY), 0.21, M.smooth, BED);
    const arc = (cx, cy, a0, a1) => Array.from({ length: 9 }, (_, k) => { const a = a0 + (a1 - a0) * k / 8; return [cx + Math.cos(a) * RAD, cy + Math.sin(a) * RAD]; });
    const lawnXY = [[x0, 2.2], [x1, 2.2], ...arc(x1 - RAD, LY - RAD, 0, Math.PI / 2), ...arc(x0 + RAD, LY - RAD, Math.PI / 2, Math.PI)];
    flat(B, lawnXY.map(([x, y]) => C(x, y)), 0.22, M.smooth, LAWN);
    const bedXY = [...arc(x0 + RAD, LY - RAD, Math.PI, Math.PI / 2), ...arc(x1 - RAD, LY - RAD, Math.PI / 2, 0), [x1, FY], [x0, FY]];
    flat(B, bedXY.map(([x, y]) => C(x, y)), 0.21, M.smooth, BED);
    const Fc = new Frame(C(0, FY), C(Wc, FY));                                // court front edge (faces Huntington)
    B.quad(M.stone, '#b4afa5', Fc, [[0, 0, 0], [Wc, 0, 0], [Wc, 0.22, 0], [0, 0.22, 0]]);
    ctx.walkable.addFlat(rect(0, 0, Wc, FY), 0.2);
    for (const [a, b] of [[0.2, 1.2], [Wc - 1.2, Wc - 0.2]]) {                // hedges along the wing walls
      const Fh = new Frame(C(a, 3.0), C(a, Dc - 1.0)); B.box(M.smooth, HEDGE, Fh, 0, Dc - 4.0, 0.21, 1.05, -(b - a), 0);
    }
    // iron fence 1.5 m in front of the wing-end line, from the W wing W corner to the E wing E corner
    const xa = -Math.hypot(...sub(wSE, wSE2)), xb = Wc + Math.hypot(...sub(eSE, eSW));
    const Ff = new Frame(C(xa, FY), C(xb, FY)), off = -xa;
    const runs = [[xa, 1.4], [x0, x1], [Wc - 1.4, xb]];
    for (const [a, b] of runs) {
      railing(B, Ff, a + off, b + off, 0.15, { w: 0, h: 1.25, step: 0.13 });
      for (let u = a + off; u <= b + off + 0.01; u += 2.4) B.box(M.metal, '#24221f', Ff, u - 0.04, u + 0.04, 0.15, 1.35, -0.04, 0.04);
      for (const u of [a + off, b + off]) B.box(M.metal, '#24221f', Ff, u - 0.06, u + 0.06, 0.15, 1.45, -0.06, 0.06);
      ctx.colliders.addPolyline([Ff.xz(a + off), Ff.xz(b + off)], 0, 1.4);
    }
    const Fg = new Frame(C(x0 - 0.05, FY - 0.05), C(x0 - 0.05, FY - 1.75));   // W gate leaf, swung open into the court
    railing(B, Fg, 0, 1.7, 0.2, { w: 0, h: 1.2, step: 0.13 });
  }

  // ---- label + teleport (Speare Place, facing the N arcade / terrace steps)
  const mc = [(mN1[0] + mN2[0]) / 2, (mN1[1] + mN2[1]) / 2];
  label(ctx, { name: 'Speare Hall', zh: '斯皮尔楼', poly: P, view: [mc[0] - nIn[0] * 14, mc[1] - nIn[1] * 14], look: mc });
  finish(ctx, B, 'speare-hall');
}
