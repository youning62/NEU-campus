// Generic parts for the Wentworth historic core: local campus grid frame, hall facades (brick + stone bands +
// paired windows), hipped slate roofs with flat copper decks, ridge ventilators, chimneys, low flat-roof wings.
// All geometry goes into the region kit Builder (materials by name, merged per material on flush).
import { edgeFrame, P3, holedWall } from '../_kit/index.js';
import { rng } from '../../../../core/util.js';

// Campus grid of the 1911 Wentworth plan: A = "front" axis (towards Ruggles St, compass 27 deg), S = across (117 deg).
export const GRID = { O: [-468.6, 353.1], A: [0.4528, -0.8916], S: [0.8916, 0.4528] };
/** local (s, f) -> world [x, z] */
export const L = (s, f) => [GRID.O[0] + GRID.S[0] * s + GRID.A[0] * f, GRID.O[1] + GRID.S[1] * s + GRID.A[1] * f];
/** edge frame between two local points; outward normal is on the right when walking p -> q seen from above
 *  (for a rectangle use the helpers in rectFaces so that a = left end seen from outside) */
export const EF = (p, q) => edgeFrame(L(p[0], p[1]), L(q[0], q[1]));
export const W = (poly) => poly.map(([s, f]) => L(s, f));
/** world rotation (rotation.y) so that a box's local x runs along +S */
export const ROT_S = -Math.atan2(GRID.S[1], GRID.S[0]);

/** faces of a local rectangle, each with a = left end seen from outside: front(+f), west(-s), back(-f), east(+s) */
export function rectFaces([s0, s1, f0, f1]) {
  return {
    front: EF([s1, f1], [s0, f1]), west: EF([s0, f1], [s0, f0]),
    back: EF([s0, f0], [s1, f0]), east: EF([s1, f0], [s1, f1]),
  };
}
export const rectPoly = ([s0, s1, f0, f1]) => W([[s0, f0], [s1, f0], [s1, f1], [s0, f1]]);

export function makeParts(B) {
  const R = rng('wentworth-quad');

  /** horizontal band on frame E, u range, split around holes it would cut */
  function band(E, uA, uB, y0, y1, d, holes, mat = 'wqStone', opt = {}) {
    const cuts = holes.filter((h) => h.y0 < y1 - 1e-3 && h.y1 > y0 + 1e-3).map((h) => [h.u0 - 0.02, h.u1 + 0.02]).sort((a, b) => a[0] - b[0]);
    let u = uA;
    const emit = (a, b) => { if (b - a > 0.05) B.boxE(mat, E, a, b, y0, y1, 0, d, opt); };
    for (const [a, b] of cuts) { if (a > u) emit(u, Math.min(a, uB)); u = Math.max(u, b); }
    if (u < uB) emit(u, uB);
  }

  /** windows: holes get glass, mullion cross (dark) and stone sill */
  function glaze(E, holes, { mull = 'cross', sill = true, sillMat = 'wqStone', recess = 0.2 } = {}) {
    for (const h of holes) {
      if (h.door) {                         // glazed double door: dark bronze frame, centre stile, kick rail, push bars
        const d = -recess + 0.03, c = (h.u0 + h.u1) / 2;
        for (const [a, b] of [[h.u0, h.u0 + 0.12], [c - 0.06, c + 0.06], [h.u1 - 0.12, h.u1]]) B.boxE('dark', E, a, b, h.y0, h.y1, d, d + 0.08, { bottom: false });
        B.boxE('dark', E, h.u0, h.u1, h.y0, h.y0 + 0.45, d, d + 0.07, { ends: false });
        B.boxE('dark', E, h.u0, h.u1, h.y1 - 0.1, h.y1, d, d + 0.08, { ends: false });
        for (const sg of [-1, 1]) B.boxE('dark', E, c + sg * 0.25 - 0.02, c + sg * 0.25 + 0.02, h.y0 + 0.9, h.y0 + 1.5, d + 0.08, d + 0.14);
        continue;
      }
      const d = -recess + 0.03, W2 = h.u1 - h.u0, H2 = h.y1 - h.y0;
      if (mull && W2 > 1.0) {
        const c = (h.u0 + h.u1) / 2;
        B.boxE('dark', E, c - 0.05, c + 0.05, h.y0, h.arch ? h.y1 - W2 / 2 : h.y1, d, d + 0.06, { bottom: false, top: false });
        if (mull === 'cross' || mull === 'triple' || mull === 'grid') {
          const yt = h.y0 + H2 * (h.tr ?? 0.55);
          B.boxE('dark', E, h.u0, h.u1, yt - 0.05, yt + 0.05, d, d + 0.06, { ends: false });
        }
        if (mull === 'grid') {               // industrial multi-light sash: 3 x 4 lights, heavier meeting rail
          for (const k of [-1, 1]) B.boxE('dark', E, c + k * W2 / 6 - 0.03, c + k * W2 / 6 + 0.03, h.y0, h.y1, d, d + 0.04, { bottom: false, top: false });
          for (const t of [0.25, 0.75]) { const y = h.y0 + H2 * t; B.boxE('dark', E, h.u0, h.u1, y - 0.03, y + 0.03, d, d + 0.04, { ends: false }); }
        }
        if (mull === 'triple' && W2 > 2.2) for (const k of [-1, 1]) B.boxE('dark', E, c + k * W2 / 6 - 0.04, c + k * W2 / 6 + 0.04, h.y0, h.y1, d, d + 0.05, { bottom: false, top: false });
      }
      if (sill && !h.noSill) B.boxE(sillMat, E, h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.1, h.y0, -0.05, 0.08, { ends: true });
    }
  }

  /** wall with window holes (glassD with random atlas cells) */
  function wall(E, y0, y1, holes, mat = 'wqBrick', { reveal = 0.2, revealMat = null, u0 = 0, u1 = E.L } = {}) {
    const H = holes.map((h) => ({ ...h, glass: h.door ? 'glassD' : (h.glass || 'glassD'), cell: (R() * 16) | 0 }));
    holedWall(B, mat, E, 0, y0, y1, H, { reveal, revealMat: revealMat || mat, u0, u1 });
  }

  /** evenly spaced window columns: n bays over [uA,uB], window width w; returns centres */
  function bays(uA, uB, n) { const bw = (uB - uA) / n; return Array.from({ length: n }, (_, i) => uA + bw * (i + 0.5)); }

  /** hall facade: brick wall 0..yTop with stone base, sill bands, window rows, cornice */
  function hallFace(E, S) {
    const { mat = 'wqBrick', yTop, rows, cols, ww = 2.6, base = 1.6, bands = [], cornice = null, mull = 'cross', extraHoles = [], skipRows = {}, glass = 'glassW' } = S;
    const holes = [];
    rows.forEach(([a, b], ri) => {
      for (const [ci, c] of cols.entries()) {
        if ((skipRows[ri] || []).includes(ci)) continue;
        const w = Array.isArray(ww) ? ww[ri] : ww;
        holes.push({ u0: c - w / 2, u1: c + w / 2, y0: a, y1: b, glass });
      }
    });
    holes.push(...extraHoles);
    wall(E, 0, yTop, holes, mat);
    glaze(E, holes, { mull });
    if (base) band(E, -0.06, E.L + 0.06, 0, base, 0.07, holes, 'wqStone');
    for (const [a, b] of bands) band(E, -0.06, E.L + 0.06, a, b, 0.07, holes, 'wqStone');
    if (cornice) {
      const { h = 0.6, proj = 0.8, mat: cm = 'wqStone' } = cornice;
      B.boxE(cm, E, -proj * 0.4, E.L + proj * 0.4, yTop - h * 0.45, yTop, 0, proj * 0.35);
      B.boxE(cm, E, -proj, E.L + proj, yTop, yTop + h * 0.55, 0, proj);
    }
    return holes;
  }

  /** hipped roof: ext = eave outline [s0,s1,f0,f1] (already including the overhang), eave yE, flat deck yR with
   *  half-width `deck` on the short axis. wallRect (optional) -> soffit ring between wall and eave. */
  function hipRoof(ext, yE, yR, { deck = 1.0, mat = 'wqSlate', deckMat = 'copper', fascia = 'copper', soffit = 'wqStone', wallRect = null } = {}) {
    const [s0, s1, f0, f1] = ext;
    const half = Math.min(s1 - s0, f1 - f0) / 2, d = Math.max(0.2, half - deck);
    const p = (s, f, y) => { const [x, z] = L(s, f); return [x, y, z]; };
    const E = [[s1, f1], [s0, f1], [s0, f0], [s1, f0]];                        // eave ring
    const T = [[s1 - d, f1 - d], [s0 + d, f1 - d], [s0 + d, f0 + d], [s1 - d, f0 + d]]; // deck ring
    const slope = Math.hypot(d, yR - yE);
    const cc = L((s0 + s1) / 2, (f0 + f1) / 2);
    for (let i = 0; i < 4; i++) {
      const a = E[i], b = E[(i + 1) % 4], c = T[(i + 1) % 4], e = T[i];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const out = L((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      const hint = [out[0] - cc[0], 4, out[1] - cc[1]];
      B.quad(mat, p(a[0], a[1], yE), p(b[0], b[1], yE), p(c[0], c[1], yR), p(e[0], e[1], yR), [0, 0], [len, 0], [len - d, slope], [d, slope], hint);
    }
    B.flat(deckMat, W(T), yR);
    if (fascia) B.prism(fascia, W(E), yE - 0.28, yE + 0.06, { top: false });
    if (wallRect && soffit) B.flat(soffit, W(E), yE - 0.28, [rectPoly(wallRect)], true);
    return { deck: [s0 + d, s1 - d, f0 + d, f1 - d] };
  }

  /** square copper ridge ventilator (louvred box + pyramidal cap) */
  function ventilator(s, f, y, w = 1.8, h = 2.2, mat = 'copper') {
    const [x, z] = L(s, f);
    B.box(mat, x, z, w, w, y, y + h * 0.62, ROT_S);
    B.box('dark', x, z, w * 0.7, w * 1.02, y + h * 0.3, y + h * 0.55, ROT_S, { top: false, bottom: false });
    B.box('dark', x, z, w * 1.02, w * 0.7, y + h * 0.3, y + h * 0.55, ROT_S, { top: false, bottom: false });
    B.box('copper', x, z, w + 0.2, w + 0.2, y + h * 0.58, y + h * 0.66, ROT_S);
    const c = [x, y + h, z], k = w * 0.62;
    const corner = (a, b) => { const [cx, cz] = L(s + a * k, f + b * k); return [cx, y + h * 0.66, cz]; };
    const q = [corner(1, 1), corner(-1, 1), corner(-1, -1), corner(1, -1)];
    for (let i = 0; i < 4; i++) B.tri('copper', q[i], q[(i + 1) % 4], c, [0, 0], [1, 0], [0.5, 1], [q[i][0] + q[(i + 1) % 4][0] - 2 * x, 1, q[i][2] + q[(i + 1) % 4][2] - 2 * z]);
  }

  /** brick chimney with stone cap */
  function chimney(s, f, y0, y1, w = 1.4, dpt = 1.0, mat = 'wqBrick', cap = 'wqStone') {
    const [x, z] = L(s, f);
    B.box(mat, x, z, w, dpt, y0, y1 - 0.35, ROT_S);
    B.box(mat, x, z, w + 0.16, dpt + 0.16, y1 - 0.75, y1 - 0.55, ROT_S);              // corbel course
    B.box(cap, x, z, w + 0.24, dpt + 0.24, y1 - 0.35, y1 - 0.15, ROT_S);
    if (cap === 'copper') {                                                          // hipped copper cap
      const c = [x, y1 + 0.35, z], q = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => { const [cx, cz] = L(s + a * (w / 2 + 0.12), f + b * (dpt / 2 + 0.12)); return [cx, y1 - 0.15, cz]; });
      for (let i = 0; i < 4; i++) B.tri('copper', q[i], q[(i + 1) % 4], c, [0, 0], [1, 0], [0.5, 1], [q[i][0] + q[(i + 1) % 4][0] - 2 * x, 1, q[i][2] + q[(i + 1) % 4][2] - 2 * z]);
    }
  }

  /** low flat-roofed brick block with parapet + coping and punched windows on all faces */
  function lowBlock(rect, h, { mat = 'wqBrick', rows = [[1.2, 3.6]], spacing = 3.4, ww = 1.5, faces = ['front', 'west', 'back', 'east'], arched = null, skip = {}, glass = 'glassW' } = {}) {
    const F = rectFaces(rect);
    for (const k of ['front', 'west', 'back', 'east']) {
      const E = F[k];
      const holes = [];
      if (faces.includes(k)) {
        if (arched && arched[k]) {
          for (const c of bays(1.5, E.L - 1.5, arched[k])) holes.push({ u0: c - 1.3, u1: c + 1.3, y0: 1.6, y1: h - 2.0, arch: true, tr: 0.5, glass });
        } else {
          const n = Math.max(1, Math.round((E.L - 2) / spacing));
          for (const [ci, c] of bays(1.0, E.L - 1.0, n).entries()) {
            if ((skip[k] || []).includes(ci)) continue;
            for (const [a, b] of rows) holes.push({ u0: c - ww / 2, u1: c + ww / 2, y0: a, y1: b, glass });
          }
        }
      }
      wall(E, 0, h, holes, mat);
      glaze(E, holes, { mull: arched && arched[k] ? 'cross' : 'single' });
      band(E, -0.05, E.L + 0.05, 0, 0.9, 0.05, holes, 'wqStone');
      B.boxE('wqStone', E, -0.15, E.L + 0.15, h - 0.25, h + 0.05, -0.05, 0.12); // coping
      B.boxE(mat, E, 0, E.L, h - 0.6, h - 0.25, -0.32, -0.02, { top: false, bottom: false, ends: false, back: true }); // parapet inner face
    }
    B.flat('wqStone', rectPoly(rect), h - 0.6);
    return F;
  }

  /** smooth clipped shrub / yew: merged ellipsoids (lathe, 14 segments) */
  function shrub(s, f, r, h, mat = 'hedge') {
    const [x, z] = L(s, f), N = 7, prof = [];
    for (let i = 0; i <= N; i++) { const a = -Math.PI / 2 + (Math.PI * i) / N; prof.push([Math.max(0.001, Math.cos(a) * r), h / 2 + Math.sin(a) * h / 2]); }
    prof[0][0] = r * 0.55;
    B.lathe(mat, x, z, prof, 14);
  }
  /** conifer: three stacked smooth tiers + trunk */
  function conifer(s, f, h, r) {
    const [x, z] = L(s, f);
    B.cyl('dark', x, z, 0, h * 0.2, 0.22, 0.18, 6, false);
    const tiers = [[0.12, 0.55, 1.0], [0.4, 0.8, 0.72], [0.65, 1.0, 0.45]];
    for (const [a, b, k] of tiers) B.lathe('hedge', x, z, [[r * k * 0.6, h * a], [r * k, h * (a + 0.06)], [r * k * 0.75, h * (a + b) / 2], [r * k * 0.25, h * b * 0.97], [0.001, h * b]], 14);
  }
  return { shrub, conifer, band, glaze, wall, bays, hallFace, hipRoof, ventilator, chimney, lowBlock, R };
}
