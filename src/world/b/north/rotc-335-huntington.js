// 335 Huntington Avenue — NEU Army/Navy ROTC (rowhouse apartment building, twin of 331) — round-2 1:1 module.
// GEOMETRY IS AUTHORED IN BLENDER (facade campaign 2026-12-23): research/buildings/rotc-335-huntington/facades.py ->
// assets/blender/north/rotc-335-huntington.blend -> assets/glb/north/rotc-335-huntington.glb. The GLB replaces the meshes
// built below, which stay as the ?noglb fallback; this module still owns colliders, stoop walkables and the label.
// Spec: research/buildings/rotc-335-huntington/spec.md (+ facade-huntington.json). Massing: BPDA BOS-0E3V2-DPLAX-2TIH0
// (roof 18.0 m, bay crowns 18.4, central skylight bulkhead to 22.1). Front: cream brick over a rusticated limestone
// base, two 3-sided swell bays with raised cornice crowns, centre columned porch with balustrade, stone balconies
// (F3, F5), iron Juliet balconies, basement awnings "ARMY ROTC" (red) and "TBL" salon (black).
import { M, PAL, THREE, Batch, Frame, edgesOf, wallWithOpenings as kitWall, windowAt, doorAt, archRing, archSpandrels,
  beltCourse, cornice, stoop, railing, lamp, column, flatRoof, roofBox, collide, label, finish, osm, seed, Signs } from './_kit/index.js';

export const meta = {
  name: 'ROTC Office', zh: '后备军官训练团办公室', region: 'north',
  sources: ['mapillary:4663651653858052', 'mapillary:908704395586147', 'mapillary:1196533119483075', 'mapillary:974258593311147',
    'bpda:BOS-0E3V2-DPLAX-2TIH0'],
};
export const replaces = ['w88160448'];

const C = {
  brick: '#cebda4', rear: '#b49a7e', stone: '#d6cbb0', groove: '#b3a68c', plinth: '#cbbfa4', cornice: '#dcd2b8',   // sampled: sunlit rect f5_3 / f5_0
  frame: PAL.winFrameWhite, roof: '#4a4844', door: '#4a2e20', iron: PAL.black, red: '#a8262b', black: '#1d1c1c', bulk: '#9e9a92',
};
const H = 18.0;                                   // roof deck / parapet coping
const PL = 0.9, BASE = 5.3;                       // smooth plinth top, rusticated base top
const SILLS = [5.7, 8.6, 11.5, 14.4];             // F2..F5
const COR = 16.75, LIP = 17.75, BAY_LIP = 18.1, CROWN = 18.35;   // = 331: frieze bottom, centre lip 17.75-18.0, bay lip 18.1-18.35
const BAYS = [[0.6, 4.4], [11.48, 15.28]], P = 0.85;
const DOOR_U = 7.94;
const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3;
const FRONT_A = [53.5, -96.9];
const COURTS = [
  [[60.6, -111.4], [54.2, -123.3], [56.6, -124.6], [58.9, -125.7], [65.3, -113.9], [63.0, -112.7]],              // east, vs 331
  [[42.5, -117.0], [45.2, -118.5], [51.3, -106.4], [49.2, -105.3], [48.1, -107.4], [44.3, -105.3], [43.8, -106.4], [42.5, -111.9]], // west, vs 337
];
const PARTY = [[49.2, -105.3], [67.5, -104.4], [56.6, -124.6]];   // edge start points shared with 337 / 331

const wallW = kitWall;                            // kit reveals are outward-facing now (kit fix)

// --- sheet-metal cornice, same profile as 331 (src/world/b/north/331-huntington.js) so the row reads continuous:
// bed band at the frieze bottom, paired scroll brackets ~1.05 m, moulding under the lip, lip projecting 0.82 m + cap.
// mitred strip offset outward from a wall polyline; ext0/ext1 = virtual neighbours used only for the end mitres.
function strip(B, mat, col, pts, y0, y1, d, ext0, ext1, w0 = 0) {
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
  const n = pts.length - 1;
  B.wquad(mat, col, P3(I[0], y0), P3(O[0], y0), P3(O[0], y1), P3(I[0], y1));
  B.wquad(mat, col, P3(O[n], y0), P3(I[n], y0), P3(I[n], y1), P3(O[n], y1));
}
function sheetCornice(B, pts, yb, yl, ext0, ext1, pairs) {
  const col = C.cornice;
  strip(B, M.smooth, col, pts, yb, yb + 0.16, 0.12, ext0, ext1);
  strip(B, M.smooth, col, pts, yb + 0.16, yl - 0.2, 0.05, ext0, ext1);                    // frieze panel
  strip(B, M.smooth, col, pts, yl - 0.2, yl, 0.32, ext0, ext1);
  strip(B, M.smooth, col, pts, yl, yl + 0.25, 0.82, ext0, ext1);
  strip(B, M.smooth, '#e6dfcc', pts, yl + 0.25, yl + 0.29, 0.86, ext0, ext1);
  for (let i = 0; i < pts.length - 1; i++) {
    const Fs = new Frame(pts[i], pts[i + 1]);
    const n = pairs ? pairs[i] : Math.max(1, Math.round(Fs.len / 1.05));
    for (let j = 0; j < n; j++) {
      const uc = (Fs.len * (j + 0.5)) / n;
      for (const s of [-0.12, 0.12]) {
        const a = uc + s - 0.05, b = uc + s + 0.05;
        B.box(M.smooth, col, Fs, a, b, yb + 0.25, yl - 0.2, 0.0, 0.2, 'flr');             // scroll stem
        B.box(M.smooth, col, Fs, a, b, yl - 0.55, yl - 0.2, 0.2, 0.62, 'fdlr');           // upper scroll
        B.box(M.smooth, col, Fs, a, b, yb + 0.1, yb + 0.4, 0.0, 0.28, 'fdlr');            // lower scroll / drop
      }
    }
  }
}

// front wall run: smooth plinth, banded rustication to BASE, cream brick above, frieze band at BASE
function frontRun(B, F, u0, u1, ops, top) {
  wallW(B, F, u0, u1, 0, PL, ops, { mat: M.smooth, color: C.plinth, depth: 0.2 });
  wallW(B, F, u0, u1, PL, BASE, ops, { mat: M.smooth, color: C.groove, depth: 0.22 });
  for (let y = PL; y < BASE - 0.1; y += 0.48) wallW(B, F, u0, u1, y + 0.05, Math.min(BASE, y + 0.48), ops, { mat: M.stone, color: C.stone, w: 0.04, reveal: false });
  wallW(B, F, u0, u1, BASE, top, ops, { mat: M.brick, color: C.brick });
  beltCourse(B, F, u0, u1, BASE, { h: 0.32, proj: 0.1, mat: M.smooth, color: C.stone });
  B.box(M.smooth, C.plinth, F, u0, u1, PL - 0.1, PL, -0.01, 0.07, 'ft');
}
const win = (B, F, u, y, w, h, o = {}) => windowAt(B, F, u, y, { w, h, style: 'dh', frame: C.frame, lintel: 'flat', lintelH: 0.24, trimColor: C.stone, depth: 0.2, ...o });
// floor rows of a front facet: basement, F1, F2..F5
function frontWindows(B, F, u, w, ops, { basement = true, f1 = true } = {}) {
  if (basement) ops.push(win(B, F, u, 0.15, w, 0.8, { lintel: 'none', sill: false, style: 'dhDark' }));
  if (f1) ops.push(win(B, F, u, 2.6, w, 1.9, { lintel: 'none' }));
  for (const y of SILLS) ops.push(win(B, F, u, y, w, 1.65, { ac: ((Math.round(u * 13) + Math.round(y)) % 7) === 0 }));
}

function awning(B, F, u, wd, y, col) {
  const a = u - wd / 2, b = u + wd / 2, d = 1.0, yl = y - 0.45;
  B.quad(M.smooth, col, F, [[a, yl, d], [b, yl, d], [b, y, 0], [a, y, 0]]);          // sloped top
  B.quad(M.smooth, col, F, [[b, yl, d], [a, yl, d], [a, y, 0], [b, y, 0]]);          // underside
  B.box(M.smooth, col, F, a, b, yl - 0.28, yl, d - 0.02, d, 'fdlr');                 // valance
  for (const [s, k] of [[a, 1], [b, -1]]) {
    const p = [F.p(s, y, 0), F.p(s, yl, d), F.p(s, yl - 0.28, d)];
    if (k > 0) { B.tri(M.smooth, col, p[0], p[2], p[1]); } else { B.tri(M.smooth, col, p[0], p[1], p[2]); }
  }
  for (const s of [a + 0.03, b - 0.03]) B.box(M.metal, C.iron, F, s - 0.02, s + 0.02, 0, yl - 0.28, d - 0.05, d - 0.01);   // posts
}

export async function build(ctx) {
  const b = osm(ctx, 'w88160448');
  if (!b) return;
  seed(335);
  const poly = b.p;
  const B = new Batch();
  const S = new Signs(512, 256);
  const E = edgesOf(poly);
  const F = E.find((e) => near(e.a, FRONT_A));

  // ------------------------------------------------------------------ front: flat runs (margins + centre)
  {
    const ops = [];
    for (const u of [5.1, 10.8]) {
      ops.push(win(B, F, u, 2.6, 0.8, 1.9, { lintel: 'none' }));
      for (const y of SILLS) ops.push(win(B, F, u, y, 0.8, 1.65));
    }
    for (const u of [7.3, 8.6]) for (const y of SILLS) ops.push(win(B, F, u, y, 0.95, 1.65));
    // basement doors under the awnings, porch arch
    ops.push(doorAt(B, F, 5.4, 0, { w: 1.0, h: 2.0, color: C.door }));
    ops.push(doorAt(B, F, 10.6, 0, { w: 1.0, h: 2.0, color: '#2a2622', glassDoor: true }));
    ops.push({ u0: DOOR_U - 0.95, u1: DOOR_U + 0.95, y0: PL, y1: 3.0 + 0.95, depth: 0.5, noSill: true });
    for (const [u0, u1] of [[0, BAYS[0][0]], [BAYS[0][1], BAYS[1][0]], [BAYS[1][1], F.len]]) frontRun(B, F, u0, u1, ops, H);
    // porch: arch + door, columns, entablature, balustrade
    const u = DOOR_U;
    archSpandrels(B, F, u, 3.0, 0.95, 0.95, { mat: M.stone, color: C.stone, w: 0.04 });
    archRing(B, F, u, 3.0, 0.95, { mat: M.smooth, color: C.stone, t: 0.3, w: 0.06, key: true });
    doorAt(B, F, u, PL, { w: 1.6, h: 2.1, leaves: 2, color: C.door, depth: 0.5 });
    B.box(M.dark, '#15120f', F, u - 0.95, u + 0.95, PL + 2.1, 3.95, -0.5, -0.48, 'f');
    B.box(M.smooth, C.plinth, F, u - 1.75, u + 1.75, 0, PL, 0, 1.7, 'ftlr');                       // porch floor
    for (const s of [-1.25, 1.25]) {
      B.box(M.smooth, C.stone, F, u + s - 0.3, u + s + 0.3, PL, PL + 0.7, 1.05, 1.65);              // pedestal
      column(B, F, u + s, 1.35, PL + 0.7, 4.2, { r: 0.2, mat: M.smooth, color: C.stone });
      B.box(M.smooth, C.stone, F, u + s - 0.25, u + s + 0.25, 3.2, 4.2, 0, 0.4);                    // console
    }
    B.box(M.smooth, C.stone, F, u - 1.75, u + 1.75, 4.2, 4.7, 0, 1.75);                              // entablature / slab
    B.box(M.smooth, C.cornice, F, u - 1.85, u + 1.85, 4.62, 4.75, 0, 1.85);
    for (let k = u - 1.6; k <= u + 1.61; k += 0.26) B.box(M.smooth, C.stone, F, k - 0.06, k + 0.06, 4.75, 5.45, 1.6, 1.72, 'flr');
    for (const k of [u - 1.65, u + 1.65]) B.box(M.smooth, C.stone, F, k - 0.12, k + 0.12, 4.75, 5.55, 0.2, 1.78, 'flrt');
    for (let k = 0.3; k < 1.5; k += 0.26) for (const s of [-1, 1]) B.box(M.smooth, C.stone, F, u + s * 1.65 - 0.05, u + s * 1.65 + 0.05, 4.75, 5.45, k - 0.05, k + 0.05, 'lrf');
    B.box(M.smooth, C.cornice, F, u - 1.75, u + 1.75, 5.45, 5.55, 1.55, 1.78, 'ftd');
    for (const s of [-1, 1]) B.box(M.smooth, C.cornice, F, u + s * 1.7 - 0.08, u + s * 1.7 + 0.08, 5.45, 5.55, 0.1, 1.78, 'ftlr');
    stoop(B, F, u, { y0: 0.0, top: PL, n: 5, wb: 2.4, land: 1.7, tread: 0.3, mat: M.smooth, color: C.plinth, rail: C.iron, ctx });
    B.box(M.metal, C.iron, F, u - 0.02, u + 0.02, 3.75, 4.2, 0.98, 1.02);                          // hanging porch lantern
    B.box(M.glow, '#ffcf8a', F, u - 0.13, u + 0.13, 3.4, 3.75, 0.87, 1.13);
    B.box(M.metal, C.iron, F, u - 0.16, u + 0.16, 3.75, 3.8, 0.84, 1.16);
    // stone balconies on consoles (F3, F5)
    for (const y0 of [SILLS[1], SILLS[3]]) {
      const y = y0 - 0.08;
      B.box(M.smooth, C.stone, F, 6.45, 9.45, y - 0.2, y, 0, 0.75);
      for (const k of [6.75, 9.15]) B.box(M.smooth, C.stone, F, k - 0.12, k + 0.12, y - 0.75, y - 0.2, 0, 0.6);
      B.box(M.smooth, C.stone, F, 6.5, 9.4, y, y + 0.85, 0.6, 0.72);
      for (const k of [6.5, 9.4]) B.box(M.smooth, C.stone, F, k - 0.07, k + 0.07, y, y + 0.85, 0, 0.72, 'lrt');
      B.box(M.smooth, C.cornice, F, 6.45, 9.45, y + 0.85, y + 0.93, 0.55, 0.76);
    }
    // iron Juliet balconies on the narrow centre windows (F3..F5)
    for (const u2 of [5.1, 10.8]) for (const y of SILLS.slice(1)) {
      B.box(M.smooth, C.stone, F, u2 - 0.55, u2 + 0.55, y - 0.15, y - 0.03, 0, 0.42);
      railing(B, F, u2 - 0.5, u2 + 0.5, y - 0.03, { w: 0.38, h: 0.85, color: C.iron, step: 0.12, returns: true });
    }
    // basement awnings + signs
    awning(B, F, 5.4, 1.7, 2.55, C.red);
    awning(B, F, 10.6, 1.7, 2.55, C.black);
    const rRotc = S.text('★ ARMY ROTC', { font: '700 52px Arial, sans-serif', fg: '#f2c94c', h: 70 });
    const rTbl = S.text('TBL  SALON & BARBER', { font: '700 46px Arial, sans-serif', fg: '#f3f0ea', h: 70 });
    const rHang = S.text('TBL Huntington', { font: '600 40px Georgia, serif', fg: '#f3f0ea', bg: '#141414', h: 64, border: '#d9d4c6' });
    const r335 = S.text('335', { font: '700 56px Georgia, serif', fg: '#e9dfc0', h: 64 });
    S.quad(B, F, 5.4, 1.84, 0.2, rRotc, { w: 1.02, wm: 1.55 });
    S.quad(B, F, 10.6, 1.84, 0.2, rTbl, { w: 1.02, wm: 1.6 });
    S.quad(B, F, DOOR_U, 3.55, 0.22, r335, { w: 0.08 });
    // hanging blade sign on a bracket by the salon entrance (perpendicular to the wall)
    {
      const Fb = new Frame(F.xz(9.95, 1.6), F.xz(9.95, 0.3));
      B.box(M.metal, C.iron, F, 9.93, 9.97, 2.95, 3.0, 0.2, 1.65);
      for (const fr of [Fb, new Frame(Fb.b, Fb.a)]) S.quad(B, fr, fr.len / 2, 2.25, 0.62, rHang, { w: 0.03, wm: 1.2 });
    }
    // centre sheet-metal cornice (runs 0.3 m into the bay crowns) + areaway railings beside the stoop
    for (const [u0, u1] of [[0, BAYS[0][0] + 0.3], [BAYS[0][1] - 0.3, BAYS[1][0] + 0.3], [BAYS[1][1] - 0.3, F.len]]) {
      sheetCornice(B, [F.xz(u0), F.xz(u1)], COR, LIP, null, null, [Math.max(0, Math.round((u1 - u0 - 0.6) / 1.05))]);
    }
    for (const [u0, u1] of [[0.15, 4.85], [5.95, DOOR_U - 1.45], [DOOR_U + 1.45, 10.05], [11.15, F.len - 0.15]]) {   // gaps at basement doors 5.4 / 10.6
      railing(B, F, u0, u1, 0, { w: 1.45, h: 1.05, color: C.iron, step: 0.12 });
      for (const uu of [u0, u1]) B.box(M.metal, C.iron, F, uu - 0.02, uu + 0.02, 1.01, 1.05, 0, 1.45);
      for (const uu of [u0, u1]) B.box(M.metal, C.iron, F, uu - 0.03, uu + 0.03, 0, 1.1, 1.42, 1.48);
    }
  }

  // ------------------------------------------------------------------ front swell bays (3 facets each)
  for (const [u0, u1] of BAYS) {
    const pts = [F.xz(u0, 0), F.xz(u0 + P, P), F.xz(u1 - P, P), F.xz(u1, 0)];
    for (let k = 0; k < 3; k++) {
      const Fk = new Frame(pts[k], pts[k + 1]);
      const ops = [];
      const w = k === 1 ? 1.15 : 0.55;
      frontWindows(B, Fk, Fk.len / 2, w, ops);
      frontRun(B, Fk, 0, Fk.len, ops, CROWN);
    }
    sheetCornice(B, pts, COR, BAY_LIP, F.xz(u0 - 1), F.xz(u1 + 1), [1, 2, 1]);   // raised crown, lip +0.35 m
    B.quad(M.brick, C.brick, F, [[u1, H - 0.3, 0], [u0, H - 0.3, 0], [u0, CROWN, 0], [u1, CROWN, 0]]);   // crown back face
    flatRoof(B, [pts[0], pts[1], pts[2], pts[3]], CROWN, { color: C.cornice });
    collide(ctx, pts, CROWN);
  }

  // ------------------------------------------------------------------ rear, light courts, party walls
  for (const Fe of E) {
    if (Fe === F) continue;
    if (PARTY.some((p) => near(Fe.a, p))) {
      B.quad(M.brick, C.rear, Fe, [[0, 0, -0.08], [Fe.len, 0, -0.08], [Fe.len, H, -0.08], [0, H, -0.08]]);
      continue;
    }
    const ops = [];
    if (Fe.len >= 1.3) {
      const n = Math.max(1, Math.round((Fe.len - 0.6) / 2.6));
      for (let i = 0; i < n; i++) {
        const u = (Fe.len * (i + 0.5)) / n;
        for (const y of [2.6, ...SILLS]) ops.push(windowAt(B, Fe, u, y, { w: Math.min(0.95, Fe.len - 0.4), h: 1.6, style: 'dhDark', frame: C.frame, lintel: 'flat', lintelH: 0.2, trimColor: C.stone }));
      }
    }
    wallW(B, Fe, 0, Fe.len, 0, H, ops, { mat: M.brick, color: C.rear });
    B.box(M.smooth, C.stone, Fe, 0, Fe.len, H - 0.05, H + 0.25, -0.25, 0.03, 'ftb');
  }

  // ------------------------------------------------------------------ roof
  flatRoof(B, poly, H - 0.05, { color: C.roof });
  // light-court floors (open shafts between 335 and its neighbours): dark gravel instead of the ground lawn
  for (const ct of COURTS) flatRoof(B, ct, 0.06, { color: '#3d3b38' });
  const rot = Math.atan2(-F.tz, F.tx);
  roofBox(B, 55.0, -116.0, H, 2.8, 2.8, 3.0, { rot, color: C.bulk });                 // skylight bulkhead -> 21 m
  {
    const g = new THREE.ConeGeometry(2.1, 1.1, 4, 1); g.deleteAttribute('uv');
    const m = new THREE.Matrix4().makeRotationY(rot + Math.PI / 4); m.setPosition(55.0, H + 3.0 + 0.55, -116.0);
    B.geom(M.metal, '#6f7a80', g, m);
  }
  roofBox(B, 50.5, -125.0, H, 1.2, 1.2, 0.9, { rot, color: '#8f8b84' });
  roofBox(B, 58.5, -106.0, H, 1.0, 1.4, 1.1, { rot, color: '#8f8b84' });

  collide(ctx, poly, H + 0.25);
  label(ctx, { name: meta.name, zh: meta.zh, poly, view: F.xz(DOOR_U, 9) });
  finish(ctx, B, 'rotc-335-huntington');
}
