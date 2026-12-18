// Classical vocabulary of Guy Lowell's MFA (1907-09) and the Evans Wing (1915), measured from
// Commons / Mapillary references (see research/buildings/mfa/spec.md):
//   storey system  : plinth 0-0.75 | rusticated ground storey 0.75-6.3 | belt 6.3-6.85 | ashlar upper storey
//                    6.85-12.8 | entablature 12.8-14.8 (modillion cornice) | blocking course 14.8-15.4
//   ground window  : 1.95 x 3.3 m, sill 1.7 | upper window 1.95 x 4.4 m, sill 7.6, architrave + console hood
// All functions work on a kit edge frame E (u along the wall, y up, d out of the wall plane).
import { holedWall, cellUV, hcyl } from '../_kit/index.js';
import { P3 } from './frame.js';

export const G = 'mfaGranite', GR = 'mfaGraniteRustic', GS = 'mfaGraniteSmooth', BZ = 'bronze', GL = 'glassD';
export const Y = { plinth: 0.75, belt0: 6.3, belt1: 6.85, arch: 12.8, frieze: 13.3, bed: 13.95, top: 14.8, block: 15.4 };

let cellSeed = 0;
const nextCell = () => (cellSeed = (cellSeed * 7 + 5) % 16);

/** window hole spec */
export const hole = (u, w, y0, y1, extra = {}) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, glass: GL, cell: nextCell(), ...extra });

/** upper-storey (piano nobile) window: stepped projecting architrave, frieze, consoles, cornice hood, sill on
 *  blocks over a sunk apron panel; bronze sash frame with transom + glazing bars (Commons 2018 views) */
export function upperTrim(B, E, h, { hood = true, rev = 0.35 } = {}) {
  const { u0, u1, y0, y1 } = h, uc = (u0 + u1) / 2;
  const A = 0.32, o = { top: false, bottom: false };
  // architrave: outer fascia + inner bead, down both jambs and across the head
  for (const [ua, ub] of [[u0 - A, u0], [u1, u1 + A]]) B.boxE(GS, E, ua, ub, y0, y1 + A, -0.02, 0.16, o);
  B.boxE(GS, E, u0, u1, y1, y1 + A, -0.02, 0.16, o);
  for (const [ua, ub] of [[u0 - 0.09, u0], [u1, u1 + 0.09]]) B.boxE(GS, E, ua, ub, y0, y1 + 0.09, 0.1, 0.23, { bottom: false });
  B.boxE(GS, E, u0 - 0.09, u1 + 0.09, y1, y1 + 0.09, 0.1, 0.23, o);
  if (hood) {
    const yf = y1 + A, yh = Math.min(yf + 0.2, Y.arch - 0.3);
    B.boxE(G, E, u0 - A, u1 + A, yf, yh, -0.02, 0.1, o);                                         // frieze
    for (const u of [u0 - A - 0.2, u1 + A]) B.boxE(GS, E, u, u + 0.2, y1 - 0.45, yh, 0, 0.36, { back: false }); // consoles
    B.boxE(GS, E, u0 - A - 0.32, u1 + A + 0.32, yh, yh + 0.12, -0.02, 0.5);                       // bed moulding
    B.boxE(GS, E, u0 - A - 0.4, u1 + A + 0.4, yh + 0.12, yh + 0.3, -0.02, 0.58);                  // cornice hood
  }
  // sill on blocks, sunk apron panel between them
  B.boxE(GS, E, u0 - A - 0.15, u1 + A + 0.15, y0 - 0.2, y0, -0.02, 0.32, { back: false });
  for (const u of [u0 - A, u1]) B.boxE(GS, E, u, u + A, y0 - 0.85, y0 - 0.2, -0.02, 0.12, { back: false, top: false });
  B.boxE(G, E, u0, u1, y0 - 0.85, y0 - 0.2, -0.08, -0.04, { back: false, top: false, bottom: false });
  // bronze sash: frame, transom, mullion, glazing bars
  const ys = y0 + (y1 - y0) * 0.74, d0 = -rev, d1 = -rev + 0.07, f = { back: false, top: false, bottom: false };
  B.boxE(BZ, E, u0, u1, ys - 0.06, ys + 0.06, d0, d1, f);
  B.boxE(BZ, E, uc - 0.05, uc + 0.05, y0, y1, d0, d1, f);
  for (const t of [0.33, 0.67]) { const y = y0 + (ys - y0) * t; B.boxE(BZ, E, u0, u1, y - 0.025, y + 0.025, d0, d1, f); }
  for (const [ua, ub] of [[u0, u0 + 0.08], [u1 - 0.08, u1]]) B.boxE(BZ, E, ua, ub, y0, y1, d0, d1, f);
}

/** ground-storey window: deep reveal in the rustication, voussoir head + keystone, sill, dark bronze grille */
export function groundTrim(B, E, h, { rev = 0.55, plain = false } = {}) {
  const { u0, u1, y0, y1 } = h, uc = (u0 + u1) / 2;
  if (plain) {   // Evans wing: plain reveal, sill, bronze bars (accepted in review r2, unchanged)
    B.boxE(GS, E, u0 - 0.15, u1 + 0.15, y0 - 0.14, y0, -0.02, 0.16, { back: false });
    B.boxE(BZ, E, uc - 0.04, uc + 0.04, y0, y1, -rev, -rev + 0.07, { back: false, top: false, bottom: false });
    for (const f of [0.33, 0.66]) { const y = y0 + (y1 - y0) * f; B.boxE(BZ, E, u0, u1, y - 0.03, y + 0.03, -rev, -rev + 0.06, { back: false, top: false, bottom: false }); }
    return;
  }
  B.boxE(GS, E, u0 - 0.2, u1 + 0.2, y0 - 0.18, y0, -0.02, 0.2, { back: false });                  // sill
  B.boxE(GR, E, u0 - 0.25, u1 + 0.25, y1, y1 + 0.55, -0.02, 0.06, { bottom: false });              // flat-arch voussoirs
  B.boxE(GS, E, uc - 0.22, uc + 0.22, y1 - 0.08, y1 + 0.6, -0.02, 0.14, {});                       // keystone
  // grille: vertical bars every ~0.24 m, two rails, set just inside the face
  const f = { back: false, top: false, bottom: false }, dg = -0.12;
  const n = Math.max(3, Math.round((u1 - u0) / 0.24));
  for (let i = 1; i < n; i++) { const u = u0 + (u1 - u0) * i / n; B.boxE(BZ, E, u - 0.022, u + 0.022, y0, y1, dg, dg + 0.045, f); }
  for (const t of [0.08, 0.5, 0.92]) { const y = y0 + (y1 - y0) * t; B.boxE(BZ, E, u0, u1, y - 0.03, y + 0.03, dg - 0.01, dg + 0.05, f); }
  // sash frame at the back of the reveal
  B.boxE(BZ, E, uc - 0.05, uc + 0.05, y0, y1, -rev, -rev + 0.07, f);
  B.boxE(BZ, E, u0, u1, y0 + (y1 - y0) * 0.7 - 0.05, y0 + (y1 - y0) * 0.7 + 0.05, -rev, -rev + 0.07, f);
}

/**
 * Main entablature (architrave, frieze, modillion cornice) + blocking course along u0..u1.
 * e0/e1 extend the projecting parts at convex corners (positive) / trim at concave ones.
 */
export function entab(B, E, u0, u1, y = Y.arch, { e0 = 0, e1 = 0, k = 1, block = true, modillions = true } = {}) {
  const ya = y, yf = y + 0.5 * k, yb = y + 1.15 * k, yc = y + 1.4 * k, yd = y + 1.8 * k, yt = y + 2.0 * k;
  const X = (p) => [u0 - e0 * p, u1 + e1 * p];
  let [a, b] = X(0.1); B.boxE(GS, E, a, b, ya, yf, -0.1, 0.1, { back: false });
  [a, b] = X(0.3); B.boxE(GS, E, a, b, yb, yc, -0.1, 0.3, { back: false });
  [a, b] = X(1); B.boxE(GS, E, a, b, yc, yd, -0.1, 0.95 * k, { back: false });
  B.boxE(GS, E, a, b, yd, yt, -0.1, 0.85 * k, { back: false });
  if (modillions) {
    const n = Math.max(1, Math.round((u1 - u0) / 0.9));
    for (let i = 0; i < n; i++) {
      const u = u0 + (i + 0.5) * (u1 - u0) / n;
      B.boxE(GS, E, u - 0.09, u + 0.09, yc - 0.18 * k, yc, 0.3, 0.85 * k, { back: false, top: false });
    }
  }
  if (block) B.boxE(G, E, u0, u1, yt, yt + 0.6 * k, -0.6, -0.1, { back: false });
  return yt;
}

/**
 * A Lowell wall run: plinth, rusticated ground storey, belt, ashlar upper storey with windows, entablature.
 * bays: [{u, ground?: bool|'door', upper?: bool, gw?, uw?}], or numbers (both windows).
 */
/** shadowed rustication channels (horizontal joints every 0.6 m) between y0..y1, interrupted by holes */
export function channels(B, E, u0, u1, y0, y1, holes = [], step = 0.6) {
  for (let y = y0 + step; y < y1 - 0.1; y += step) {
    const cut = holes.filter((h) => y > h.y0 - 0.05 && y < h.y1 + 0.05).map((h) => [h.u0 - 0.02, h.u1 + 0.02]).sort((p, q) => p[0] - q[0]);
    let a = u0;
    const seg = (b) => { if (b - a > 0.05) B.boxE(BZ, E, a, b, y - 0.03, y + 0.03, -0.02, 0.006, { back: false, top: false, bottom: false, ends: false }); };
    for (const [c0, c1] of cut) { seg(Math.min(c0, u1)); a = Math.max(a, c1); }
    seg(u1);
  }
}

export function lowellRun(B, E, u0, u1, bays, { e0 = 0, e1 = 0, top = Y.top, upperH = [7.6, 12.0], groundH = [1.7, 5.0], entabl = true, rev = 0.35 } = {}) {
  const gh = [], uh = [];
  for (let b of bays) {
    if (typeof b === 'number') b = { u: b };
    if (b.ground !== false) {
      const h = b.ground === 'door' ? hole(b.u, b.gw || 2.2, Y.plinth, 4.6, { glass: GL }) : hole(b.u, b.gw || 1.95, groundH[0], groundH[1]);
      gh.push(h);
    }
    if (b.upper !== false) uh.push(hole(b.u, b.uw || 1.95, upperH[0], upperH[1]));
  }
  B.boxE(GS, E, u0 - e0 * 0.14, u1 + e1 * 0.14, 0, Y.plinth, -0.3, 0.14, { back: false });
  holedWall(B, GR, E, 0, Y.plinth, Y.belt0, gh, { reveal: rev + 0.2, u0, u1 });
  channels(B, E, u0, u1, Y.plinth, Y.belt0, gh);
  B.boxE(GS, E, u0 - e0 * 0.2, u1 + e1 * 0.2, Y.belt0, Y.belt1, -0.3, 0.2, { back: false });
  holedWall(B, G, E, 0, Y.belt1, entabl ? Y.arch : top, uh, { reveal: rev, u0, u1 });
  for (const h of gh) if (h.y0 > Y.plinth + 0.1) groundTrim(B, E, h, { rev: rev + 0.2 }); // doors keep their own trim
  for (const h of uh) upperTrim(B, E, h, { rev });
  if (entabl) entab(B, E, u0, u1, Y.arch, { e0, e1 });
}

/** evenly spaced bay centres: n bays of width w centred on uc */
export const baysAt = (uc, n, w) => Array.from({ length: n }, (_, i) => uc + (i - (n - 1) / 2) * w);

/**
 * Ionic column (fluted shaft with entasis, Attic base, volute capital, abacus) at world (x,z), from y0, total H, radius r.
 * face = world [nx, nz] of the front. fl = number of flutes (0 = smooth).
 */
export function ionic(B, m, x, z, y0, H, r, face, { fl = 20, plinth = true, seg = 20 } = {}) {
  const rot = Math.atan2(face[0], face[1]);
  const baseH = r * 1.0, capH = r * 1.15;
  const sy0 = y0 + baseH, sy1 = y0 + H - capH;
  if (plinth) B.box(m, x, z, r * 2.8, r * 2.8, y0, y0 + r * 0.32, rot, { bottom: false });
  B.lathe(m, x, z, [[r * 1.32, y0 + r * 0.32], [r * 1.34, y0 + r * 0.5], [r * 1.12, y0 + r * 0.62], [r * 1.08, y0 + r * 0.75], [r * 1.2, y0 + r * 0.85], [r * 1.02, sy0]], seg);
  // shaft: flutes faked with an alternating-radius ring and smooth normals
  const N = fl ? fl * 2 : seg, rings = [[1.0, sy0], [0.985, sy0 + (sy1 - sy0) * 0.33], [0.9, sy1 - r * 0.12], [0.93, sy1]];
  const rad = (i, k) => r * rings[k][0] * (fl && i % 2 ? 0.9 : 1);
  for (let k = 0; k < rings.length - 1; k++) {
    for (let i = 0; i < N; i++) {
      const t0 = (i / N) * Math.PI * 2, t1 = ((i + 1) / N) * Math.PI * 2;
      const pa = [x + Math.cos(t0) * rad(i, k), rings[k][1], z + Math.sin(t0) * rad(i, k)];
      const pb = [x + Math.cos(t1) * rad(i + 1, k), rings[k][1], z + Math.sin(t1) * rad(i + 1, k)];
      const pc = [x + Math.cos(t1) * rad(i + 1, k + 1), rings[k + 1][1], z + Math.sin(t1) * rad(i + 1, k + 1)];
      const pd = [x + Math.cos(t0) * rad(i, k + 1), rings[k + 1][1], z + Math.sin(t0) * rad(i, k + 1)];
      // flute normals: tilt alternately so the grooves catch light
      const tw = fl ? (i % 2 ? -0.45 : 0.45) : 0;
      const n0 = [Math.cos(t0 + tw), 0, Math.sin(t0 + tw)], n1 = [Math.cos(t1 - tw), 0, Math.sin(t1 - tw)];
      const u0 = t0 * r, u1 = t1 * r;
      B.triN(m, pa, pc, pb, n0, n1, n1, [u0, pa[1]], [u1, pc[1]], [u1, pb[1]]);
      B.triN(m, pa, pd, pc, n0, n0, n1, [u0, pa[1]], [u0, pd[1]], [u1, pc[1]]);
    }
  }
  // capital: astragal, echinus, volutes, abacus
  B.lathe(m, x, z, [[r * 0.98, sy1], [r * 1.02, sy1 + capH * 0.12], [r * 1.18, sy1 + capH * 0.4], [r * 1.18, sy1 + capH * 0.5]], seg);
  const tx = face[1], tz = -face[0], yv = sy1 + capH * 0.42;
  for (const s of [-1, 1]) hcyl(B, m, [x + tx * s * r * 1.12, yv, z + tz * s * r * 1.12], [face[0], 0, face[1]], r * 0.4, r * 2.3, 10);
  B.box(m, x, z, r * 2.75, r * 2.75, sy1 + capH * 0.5, sy1 + capH * 0.7, rot);
  B.box(m, x, z, r * 2.95, r * 2.95, sy1 + capH * 0.7, y0 + H, rot);
}

/** anthemion / palmette acroterion standing on (x,z,y), facing world [nx,nz], height h */
export function acroterion(B, m, x, z, y, h, face, { half = 0 } = {}) {
  const tx = face[1], tz = -face[0];
  const rot = Math.atan2(face[0], face[1]);
  B.box(m, x, z, h * 0.75, h * 0.35, y, y + h * 0.22, rot);
  const petals = 7;
  for (let i = 0; i < petals; i++) {
    const t = (i / (petals - 1) - 0.5) * 2; // -1..1
    if (half === 1 && t < -0.05) continue;
    if (half === -1 && t > 0.05) continue;
    const ang = t * 0.95, len = h * (0.78 - Math.abs(t) * 0.25);
    const dir = [tx * Math.sin(ang), Math.cos(ang), tz * Math.sin(ang)];
    const c = [x + dir[0] * len / 2, y + h * 0.2 + dir[1] * len / 2, z + dir[2] * len / 2];
    const side = [tx * Math.cos(ang), -Math.sin(ang), tz * Math.cos(ang)];
    B.boxAxes(m, c, dir, side, [face[0], 0, face[1]], len / 2, h * 0.07, h * 0.1);
  }
}

/** Greek-fret balustrade panel (solid parapet with incised meander) along u0..u1 at y..y+h, front at d */
export function fretParapet(B, E, u0, u1, y, h, d0, d1) {
  B.boxE(GS, E, u0, u1, y, y + 0.14, d0 - 0.04, d1 + 0.04);
  B.boxE(GS, E, u0, u1, y + h - 0.14, y + h, d0 - 0.06, d1 + 0.06);
  B.boxE(G, E, u0, u1, y + 0.14, y + h - 0.14, d0, d1 - 0.06, { top: false, bottom: false });
  // fret: raised blocks pattern
  const n = Math.max(2, Math.round((u1 - u0) / 0.5));
  const cw = (u1 - u0) / n, ym = y + h / 2;
  for (let i = 0; i < n; i++) {
    const a = u0 + i * cw;
    B.boxE(GS, E, a + cw * 0.1, a + cw * 0.9, ym + 0.1, ym + 0.16, d1 - 0.06, d1, { back: false, top: false, bottom: false });
    B.boxE(GS, E, a + cw * 0.1, a + cw * 0.9, ym - 0.16, ym - 0.1, d1 - 0.06, d1, { back: false, top: false, bottom: false });
    B.boxE(GS, E, a + (i % 2 ? cw * 0.1 : cw * 0.84), a + (i % 2 ? cw * 0.16 : cw * 0.9), ym - 0.16, ym + 0.16, d1 - 0.06, d1, { back: false, top: false, bottom: false });
  }
}

/** carved console bracket (scroll) under a balcony: at u, from y0 to y1, projecting to d */
export function console_(B, E, u, y0, y1, d, w = 0.45) {
  const steps = 4;
  for (let i = 0; i < steps; i++) {
    const f0 = i / steps, f1 = (i + 1) / steps;
    const dd = d * (0.35 + 0.65 * Math.sqrt(f1));
    B.boxE(GS, E, u - w / 2, u + w / 2, y0 + (y1 - y0) * f0, y0 + (y1 - y0) * f1, 0, dd, { back: false, bottom: i === 0 });
  }
}

export { cellUV, P3 };
