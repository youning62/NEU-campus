// north region kit — facade parts. Everything is expressed in a wall Frame (u along wall from F.a, y up, w outward,
// metres). Openings are REAL holes: wallWithOpenings() cuts them and adds reveals, so windows read as recessed.
//
// Typical use (see README.md in this folder for a full worked example):
//   const F = edgesOf(poly)[2];
//   const ops = [];                                   // collect openings while placing windows/doors
//   for (const y of [4.3, 7.4, 10.5]) for (const u of bays(F, 6, 1.2)) ops.push(windowAt(B, F, u, y, { w: 1.1, h: 1.8, lintel: 'flat' }));
//   ops.push(doorAt(B, F, F.len / 2, 0.15, { w: 1.8, h: 2.9, transom: 0.6 }));
//   wallWithOpenings(B, F, 0, F.len, 0, 14, ops, { mat: M.brick, color: PAL.brickBrown });
//   cornice(B, F, 0, F.len, 14, { h: 0.9, proj: 0.6 }); beltCourse(B, F, 0, F.len, 3.9, { h: 0.3 });
import * as THREE from 'three';
import { M, PAL, glassCell } from './materials.js';

const ri = (seed) => { let s = seed | 0; return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); };
let _r = ri(7);
export function seed(n) { _r = ri(n); }

/** u positions of n equal bays centred in [u0,u1] (or with margins). */
export function bays(F, n, margin = 0, u0 = 0, u1 = F.len) {
  const a = u0 + margin, b = u1 - margin, w = (b - a) / n;
  return Array.from({ length: n }, (_, i) => a + w * (i + 0.5));
}
/** u positions from an explicit list of bay widths starting at u0 (centres returned). */
export function bayRun(widths, u0 = 0) {
  const out = []; let u = u0;
  for (const w of widths) { out.push(u + w / 2); u += w; }
  return out;
}

// ------------------------------------------------------------------------------------------- wall with holes
/** Fill rectangle [u0,u1]x[y0,y1] of the wall plane (w = 0) with `mat`, leaving rectangular holes `ops`
 *  ({u0,u1,y0,y1, depth?}) and adding 4 reveal faces per hole (depth default 0.18 m, same material).
 *  Set opts.reveal=false to skip reveals, opts.w to offset the plane, opts.back=true to also add a back face. */
export function wallWithOpenings(B, F, u0, u1, y0, y1, ops = [], { mat = M.brick, color = PAL.brickRed, w = 0, reveal = true, revealMat, revealColor, depth = 0.18 } = {}) {
  const hs = ops.filter((o) => o && o.u1 > u0 && o.u0 < u1 && o.y1 > y0 && o.y0 < y1)
    .map((o) => ({ ...o, u0: Math.max(o.u0, u0), u1: Math.min(o.u1, u1), y0: Math.max(o.y0, y0), y1: Math.min(o.y1, y1) }));
  const ys = [...new Set([y0, y1, ...hs.flatMap((o) => [o.y0, o.y1])])].sort((a, b) => a - b);
  for (let k = 0; k < ys.length - 1; k++) {
    const ya = ys[k], yb = ys[k + 1];
    if (yb - ya < 1e-4) continue;
    const ym = (ya + yb) / 2;
    const cut = hs.filter((o) => o.y0 <= ym && o.y1 >= ym).sort((a, b) => a.u0 - b.u0);
    let u = u0;
    for (const o of cut) {
      if (o.u0 > u + 1e-4) B.quad(mat, color, F, [[u, ya, w], [o.u0, ya, w], [o.u0, yb, w], [u, yb, w]]);
      u = Math.max(u, o.u1);
    }
    if (u1 > u + 1e-4) B.quad(mat, color, F, [[u, ya, w], [u1, ya, w], [u1, yb, w], [u, yb, w]]);
  }
  if (!reveal) return;
  const rm = revealMat || mat, rc = revealColor || color;
  for (const o of hs) {
    const d = o.depth ?? depth, wa = w, wb = w - d;
    // winding: all four faces point INTO the opening (toward its centre) so they are visible from outside
    B.quad(rm, rc, F, [[o.u0, o.y0, wa], [o.u0, o.y0, wb], [o.u0, o.y1, wb], [o.u0, o.y1, wa]]);   // left jamb (faces +u)
    B.quad(rm, rc, F, [[o.u1, o.y0, wb], [o.u1, o.y0, wa], [o.u1, o.y1, wa], [o.u1, o.y1, wb]]);   // right jamb (faces -u)
    B.quad(rm, rc, F, [[o.u0, o.y1, wb], [o.u1, o.y1, wb], [o.u1, o.y1, wa], [o.u0, o.y1, wa]]);   // head (faces down)
    if (!o.noSill) B.quad(rm, rc, F, [[o.u0, o.y0, wa], [o.u1, o.y0, wa], [o.u1, o.y0, wb], [o.u0, o.y0, wb]]); // sill (faces up)
  }
}

/** Plain solid wall segment (no openings), e.g. blank party/back walls. */
export function wall(B, F, u0, u1, y0, y1, mat = M.brick, color = PAL.brickRed, w = 0) {
  B.quad(mat, color, F, [[u0, y0, w], [u1, y0, w], [u1, y1, w], [u0, y1, w]]);
}

// ------------------------------------------------------------------------------------------------ windows
/** Glass pane with UVs into the glass atlas cell (style see materials.GLASS) */
export function glass(B, F, u0, u1, y0, y1, w, style = 'dh', variant) {
  const c = glassCell(style, variant ?? Math.floor(_r() * 8));
  B.quad(M.glass, '#fff', F, [[u0, y0, w], [u1, y0, w], [u1, y1, w], [u0, y1, w]], [[c[0], c[1]], [c[2], c[1]], [c[2], c[3]], [c[0], c[3]]]);
}

/** A window centred at u with sill height y (bottom of glass). Returns the opening for wallWithOpenings.
 * opts: w, h, depth (reveal 0.18), style ('dh','dhDark','colonial','twoTwo','fixed','steel','store','door'),
 *   lights: [cols, rows] to split into several panes (e.g. [2,1] for paired casements, [3,1] triple),
 *   frame: colour of a thin frame ring (default white) or null,
 *   sill: { h, proj, ext, mat, color } | false        (stone sill; default 0.1 x 0.08 x ext 0.08)
 *   lintel: 'flat' | 'key' (flat + keystone) | 'arch' (segmental/round head trim) | 'hood' (Back Bay brownstone hood
 *           w/ cornice) | 'soldier' (brick soldier course) | 'none';  lintelMat/lintelColor, lintelH
 *   arch: true -> round-headed opening approximated by rectangle + stone arch ring;
 *   ac: true -> through-window AC unit in lower sash (very common in region north!)
 */
export function windowAt(B, F, u, y, o = {}) {
  const w = o.w ?? 1.1, h = o.h ?? 1.7, d = o.depth ?? 0.18;
  const u0 = u - w / 2, u1 = u + w / 2, y1 = y + h;
  const style = o.style ?? 'dh';
  const [cols, rows] = o.lights || [1, 1];
  const mull = 0.07;
  const gw = -d + 0.03;
  const frameC = o.frame === undefined ? PAL.winFrameWhite : o.frame;
  // panes
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const a = u0 + (w * i) / cols + (i ? mull / 2 : 0), b = u0 + (w * (i + 1)) / cols - (i < cols - 1 ? mull / 2 : 0);
    const c = y + (h * j) / rows + (j ? mull / 2 : 0), e = y + (h * (j + 1)) / rows - (j < rows - 1 ? mull / 2 : 0);
    glass(B, F, a, b, c, e, gw, style);
  }
  if (frameC) {
    const t = 0.05, fw = gw + 0.015;
    B.box(M.smooth, frameC, F, u0, u1, y1 - t, y1, gw, fw, 'fd');
    B.box(M.smooth, frameC, F, u0, u1, y, y + t, gw, fw, 'ft');
    B.box(M.smooth, frameC, F, u0, u0 + t, y, y1, gw, fw, 'fr');
    B.box(M.smooth, frameC, F, u1 - t, u1, y, y1, gw, fw, 'fl');
    for (let i = 1; i < cols; i++) { const m = u0 + (w * i) / cols; B.box(M.smooth, frameC, F, m - mull / 2, m + mull / 2, y, y1, gw, fw, 'flr'); }
    for (let j = 1; j < rows; j++) { const m = y + (h * j) / rows; B.box(M.smooth, frameC, F, u0, u1, m - mull / 2, m + mull / 2, gw, fw, 'ftd'); }
  }
  if (o.ac) B.box(M.smooth, '#c9c6bd', F, u - Math.min(0.33, w / 2 - 0.05), u + Math.min(0.33, w / 2 - 0.05), y + 0.05, y + 0.45, gw - 0.1, 0.12);
  // sill
  if (o.sill !== false) {
    const s = o.sill || {};
    const ext = s.ext ?? 0.08, sh = s.h ?? 0.1, pr = s.proj ?? 0.07;
    B.box(s.mat || M.stone, s.color || o.trimColor || PAL.lime, F, u0 - ext, u1 + ext, y - sh, y, -0.02, pr);
  }
  // lintel / head
  const lt = o.lintel ?? 'flat', lm = o.lintelMat || M.stone, lc = o.lintelColor || o.trimColor || PAL.lime, lh = o.lintelH ?? 0.28;
  if (lt === 'flat' || lt === 'key') {
    B.box(lm, lc, F, u0 - 0.1, u1 + 0.1, y1, y1 + lh, -0.02, 0.05);
    if (lt === 'key') B.box(lm, lc, F, u - 0.13, u + 0.13, y1 - 0.04, y1 + lh + 0.06, 0.05, 0.1);
  } else if (lt === 'soldier') {
    B.box(M.brick, o.lintelColor || o.brickColor || PAL.brickRed, F, u0 - 0.05, u1 + 0.05, y1, y1 + 0.22, -0.01, 0.015);
  } else if (lt === 'hood') {
    B.box(lm, lc, F, u0 - 0.12, u1 + 0.12, y1, y1 + 0.32, -0.02, 0.06);
    B.box(lm, lc, F, u0 - 0.2, u1 + 0.2, y1 + 0.32, y1 + 0.42, -0.02, 0.14);
  } else if (lt === 'arch') {
    archRing(B, F, u, y1, w / 2, { mat: lm, color: lc, t: o.archT ?? 0.22, rise: o.rise ?? w / 2, key: o.key });
  }
  return { u0, u1, y0: y, y1: lt === 'arch' && o.arch ? y1 : y1, depth: d };
}

/** Stone (or brick) arch ring above a rectangular opening top yb, half-span r, rise (r = semicircle).
 *  The tympanum between the arc and the opening top is filled with `fill` (default glass fan light). */
export function archRing(B, F, u, yb, r, { mat = M.stone, color = PAL.lime, t = 0.22, rise = r, seg = 10, key = true, fill = 'glass', w = 0.04 } = {}) {
  const pt = (k, rr) => { const a = Math.PI * k / seg; return [u - Math.cos(a) * rr, yb + Math.sin(a) * rise * rr / r]; };
  for (let k = 0; k < seg; k++) {
    const [a0, b0] = pt(k, r), [a1, b1] = pt(k + 1, r), [c0, d0] = pt(k, r + t), [c1, d1] = pt(k + 1, r + t);
    B.quad(mat, color, F, [[a0, b0, w], [a1, b1, w], [c1, d1, w], [c0, d0, w]]);
    // soffit
    B.quad(mat, color, F, [[a1, b1, w], [a0, b0, w], [a0, b0, -0.02], [a1, b1, -0.02]]);
    if (fill && fill !== 'glass') B.tri(fill.mat || M.stone, fill.color || color, F.p(u, yb, -0.02), F.p(a1, b1, -0.02), F.p(a0, b0, -0.02));
  }
  if (fill === 'glass') { // fan light (centre-at-base triangles)
    for (let k = 0; k < seg; k++) { const [a0, b0] = pt(k, r), [a1, b1] = pt(k + 1, r); const c = glassCell('door', 5); B.tri(M.glass, '#fff', F.p(u, yb, -0.12), F.p(a1, b1, -0.12), F.p(a0, b0, -0.12), [[(c[0] + c[2]) / 2, c[1]], [c[2], c[3]], [c[0], c[3]]]); }
  }
  if (key) { const [a, b] = pt(seg / 2, r); B.box(mat, color, F, a - 0.14, a + 0.14, b - 0.05, b + t + 0.08, w, w + 0.08); }
  return { yTop: yb + rise + t };
}

/** Wall area under an arch must stay solid: helper returns the bounding opening incl. the arch so wallWithOpenings
 *  leaves room; use together with archFill() to put brick back in the corners. */
export function archOpening(u, y0, w, h, rise = w / 2) { return { u0: u - w / 2, u1: u + w / 2, y0, y1: y0 + h + rise }; }
/** Fill the two spandrels left/right of an arch (between rectangle top yb and yb+rise) with wall material. */
export function archSpandrels(B, F, u, yb, r, rise = r, { mat = M.brick, color = PAL.brickRed, seg = 10, w = 0 } = {}) {
  for (let k = 0; k < seg; k++) {
    const a0 = Math.PI * k / seg, a1 = Math.PI * (k + 1) / seg;
    const x0 = u - Math.cos(a0) * r, y0 = yb + Math.sin(a0) * rise, x1 = u - Math.cos(a1) * r, y1 = yb + Math.sin(a1) * rise;
    const edge = k < seg / 2 ? u - r : u + r;
    if (k < seg / 2) B.quad(mat, color, F, [[edge, y0, w], [x0, y0, w], [x1, y1, w], [edge, y1, w]]);
    else B.quad(mat, color, F, [[x0, y0, w], [edge, y0, w], [edge, y1, w], [x1, y1, w]]);
  }
  // cap from top of arc to rectangle top
  B.quad(mat, color, F, [[u - r, yb + rise, w], [u + r, yb + rise, w], [u + r, yb + rise + 0.001, w], [u - r, yb + rise + 0.001, w]]);
}

// --------------------------------------------------------------------------------------------------- doors
/** Entrance door(s) set back in a reveal. Returns the opening. opts: w, h, leaves (1|2), transom (m of glass above),
 *  color (door paint), glassDoor (true -> glazed modern doors), surround: {mat,color,t,proj} pilaster frame,
 *  canopy: {d, h, color} flat metal canopy, lamp: true (pair of wall sconces, glow at night). */
export function doorAt(B, F, u, y, o = {}) {
  const w = o.w ?? 1.1, h = o.h ?? 2.3, d = o.depth ?? 0.35, tr = o.transom ?? 0;
  const u0 = u - w / 2, u1 = u + w / 2, yd = y + h - tr, wd = -d + 0.02;
  const leaves = o.leaves ?? (w > 1.4 ? 2 : 1);
  for (let i = 0; i < leaves; i++) {
    const a = u0 + (w * i) / leaves, b = u0 + (w * (i + 1)) / leaves;
    if (o.glassDoor) {
      glass(B, F, a + 0.06, b - 0.06, y + 0.12, yd - 0.06, wd + 0.005, 'store');
      B.box(M.metal, o.color || PAL.zinc, F, a, b, y, yd, wd - 0.04, wd, 'f');
    } else {
      B.box(M.smooth, o.color || PAL.doorWood, F, a, b, y, yd, wd - 0.05, wd, 'f');
      // panels / glass lite
      B.box(M.smooth, o.color || PAL.doorWood, F, a + 0.1, b - 0.1, y + 0.15, y + (yd - y) * 0.45, wd, wd + 0.02, 'ftdlr');
      glass(B, F, a + 0.12, b - 0.12, y + (yd - y) * 0.52, yd - 0.15, wd + 0.01, 'door');
    }
  }
  if (tr > 0) glass(B, F, u0, u1, yd + 0.06, y + h, wd + 0.04, o.transomStyle || 'door');
  if (tr > 0) B.box(M.smooth, o.color || PAL.doorWood, F, u0, u1, yd, yd + 0.06, wd, wd + 0.06);
  if (o.surround) {
    const s = o.surround, t = s.t ?? 0.3, pr = s.proj ?? 0.12, sm = s.mat || M.stone, sc = s.color || PAL.lime;
    B.box(sm, sc, F, u0 - t, u0, y, y + h, -0.02, pr);
    B.box(sm, sc, F, u1, u1 + t, y, y + h, -0.02, pr);
    B.box(sm, sc, F, u0 - t - 0.08, u1 + t + 0.08, y + h, y + h + (s.head ?? 0.45), -0.02, pr + 0.06);
  }
  if (o.canopy) {
    const c = o.canopy, cd = c.d ?? 1.6, ch = c.h ?? (y + h + 0.3), cw = (c.w ?? w + 1.2) / 2;
    B.box(M.metal, c.color || PAL.black, F, u - cw, u + cw, ch, ch + (c.t ?? 0.25), 0, cd);
    if (c.posts) for (const s of [-1, 1]) B.box(M.metal, c.color || PAL.black, F, u + s * (cw - 0.1) - 0.05, u + s * (cw - 0.1) + 0.05, y, ch, cd - 0.15, cd - 0.05);
  }
  if (o.lamp) for (const s of [-1, 1]) lamp(B, F, u + s * (w / 2 + (o.surround ? (o.surround.t ?? 0.3) + 0.25 : 0.35)), y + 2.1);
  return { u0, u1, y0: y, y1: y + h, depth: d, noSill: true };
}

/** wall sconce / lantern (glows at night) */
export function lamp(B, F, u, y, { color = '#ffd9a0', body = PAL.black, s = 1 } = {}) {
  B.box(M.metal, body, F, u - 0.05 * s, u + 0.05 * s, y - 0.05 * s, y + 0.05 * s, 0, 0.18 * s);
  B.box(M.glow, color, F, u - 0.1 * s, u + 0.1 * s, y - 0.18 * s, y + 0.12 * s, 0.12 * s, 0.32 * s);
  B.box(M.metal, body, F, u - 0.12 * s, u + 0.12 * s, y + 0.12 * s, y + 0.18 * s, 0.1 * s, 0.34 * s);
}

// ----------------------------------------------------------------------------------- horizontal elements
/** Belt course / string course / water table: projecting band. */
export function beltCourse(B, F, u0, u1, y, { h = 0.3, proj = 0.06, mat = M.stone, color = PAL.lime, ext = 0 } = {}) {
  B.box(mat, color, F, u0 - ext, u1 + ext, y, y + h, -0.01, proj, 'ftdlr');
}
/** Base / plinth (granite water table) from y0 to y0+h, projecting proj. */
export function plinth(B, F, u0, u1, { y0 = 0, h = 0.9, proj = 0.05, mat = M.stone, color = PAL.granite } = {}) {
  B.box(mat, color, F, u0, u1, y0, y0 + h, -0.01, proj, 'ftlr');
}
/** Stepped classical cornice at y (bottom). type: 'box' (simple sheet-metal box), 'classical' (frieze+dentils+corona),
 *  'bracket' (Back Bay: brackets under a projecting cap), 'parapet' (flat coping only). */
export function cornice(B, F, u0, u1, y, { type = 'classical', h = 0.9, proj = 0.6, mat = M.stone, color = PAL.lime, ext = 0, bracketStep = 0.9 } = {}) {
  const a = u0 - ext, b = u1 + ext;
  if (type === 'parapet') { B.box(mat, color, F, a, b, y, y + h, -0.02, proj, 'ftdlr'); return; }
  if (type === 'box') { B.box(mat, color, F, a, b, y, y + h, -0.02, proj, 'ftdlr'); B.box(mat, color, F, a, b, y - 0.12, y, -0.02, proj * 0.3, 'fdlr'); return; }
  // classical / bracket
  B.box(mat, color, F, a, b, y, y + h * 0.35, -0.02, proj * 0.25, 'fdlr');                   // frieze / bed mould
  if (type === 'classical') {
    for (let u = a + 0.15; u < b - 0.1; u += 0.32) B.box(mat, color, F, u, u + 0.14, y + h * 0.35, y + h * 0.5, proj * 0.25, proj * 0.45, 'fdlr'); // dentils
  } else {
    for (let u = a + bracketStep / 2; u < b - 0.1; u += bracketStep) B.box(mat, color, F, u - 0.08, u + 0.08, y - h * 0.3, y + h * 0.62, proj * 0.2, proj * 0.92, 'fdlr');
  }
  B.box(mat, color, F, a, b, y + h * 0.5, y + h * 0.62, -0.02, proj * 0.6, 'fdlr');
  B.box(mat, color, F, a, b, y + h * 0.62, y + h, -0.02, proj, 'ftdlr');                       // corona
}
/** Parapet wall above roof level with coping (inner face too, so it reads from above). */
export function parapet(B, F, u0, u1, y, h, { mat = M.brick, color = PAL.brickRed, coping = PAL.lime, t = 0.3 } = {}) {
  B.quad(mat, color, F, [[u0, y, 0], [u1, y, 0], [u1, y + h, 0], [u0, y + h, 0]]);
  B.quad(mat, color, F, [[u1, y, -t], [u0, y, -t], [u0, y + h, -t], [u1, y + h, -t]]);
  if (coping) B.box(M.stone, coping, F, u0, u1, y + h, y + h + 0.1, -t - 0.03, 0.05, 'ftlr');
}

// ---------------------------------------------------------------------------------------- stoops & bays
/** Front stoop: n steps rising to height `top` (m above y0), landing depth `land`, width wb, plus iron rails.
 *  Steps project outward from the wall (w > 0). Registers walkable via ctx if given. */
export function stoop(B, F, u, { y0 = 0.15, top = 1.2, n, wb = 1.8, tread = 0.3, land = 1.2, mat = M.stone, color = PAL.brownstone, rail = PAL.black, ctx, cheeks = true } = {}) {
  n = n ?? Math.max(1, Math.round((top - y0) / 0.18));
  const rise = (top - y0) / n;
  const a = u - wb / 2, b = u + wb / 2;
  B.box(mat, color, F, a, b, y0, top, 0, land, 'ftlr');
  for (let i = 0; i < n; i++) B.box(mat, color, F, a, b, y0, top - rise * (i + 1) + rise, land + tread * i, land + tread * (i + 1), 'ftlr');
  if (cheeks) for (const s of [a - 0.18, b]) B.box(mat, color, F, s, s + 0.18, y0, top + 0.1, 0, land + tread * n, 'ftlr');
  if (rail) for (const s of [a - 0.09, b + 0.09]) {
    // sloped handrail as thin box chain
    B.box(M.metal, rail, F, s - 0.02, s + 0.02, top + 0.9, top + 0.95, 0, land);
    B.box(M.metal, rail, F, s - 0.02, s + 0.02, top + 0.1, top + 0.95, land - 0.03, land + 0.01);
    B.box(M.metal, rail, F, s - 0.02, s + 0.02, y0 + 0.1, y0 + 0.95, land + tread * n - 0.05, land + tread * n - 0.01);
  }
  if (ctx) {
    const fn = (x, z) => {
      const dx = x - F.a[0], dz = z - F.a[1];
      const w = dx * F.nx + dz * F.nz;
      if (w <= land) return top;
      const k = Math.ceil((w - land) / tread);
      return Math.max(y0, top - rise * k);
    };
    ctx.walkable.addFn([F.xz(a, 0), F.xz(b, 0), F.xz(b, land + tread * n), F.xz(a, land + tread * n)], fn);
  }
}

/** Iron railing (fence / balcony) along the frame between u0..u1 at offset w, height h from y. */
export function railing(B, F, u0, u1, y, { w = 0.6, h = 1.0, color = PAL.black, step = 0.13, returns = 0 } = {}) {
  B.box(M.metal, color, F, u0, u1, y + h - 0.04, y + h, w - 0.025, w + 0.025);
  B.box(M.metal, color, F, u0, u1, y + 0.06, y + 0.1, w - 0.02, w + 0.02);
  for (let u = u0; u <= u1 + 1e-3; u += step) B.box(M.metal, color, F, u - 0.012, u + 0.012, y, y + h, w - 0.012, w + 0.012, 'flr');
  if (returns) for (const uu of [u0, u1]) { B.box(M.metal, color, F, uu - 0.02, uu + 0.02, y + h - 0.04, y + h, 0, w); }
}
/** Shallow balcony slab with railing (e.g. Kerr Hall 2nd-floor iron balconies). */
export function balcony(B, F, u0, u1, y, { d = 0.6, slab = 0.15, mat = M.stone, color = PAL.lime, rail = PAL.black } = {}) {
  B.box(mat, color, F, u0, u1, y - slab, y, 0, d);
  railing(B, F, u0 + 0.03, u1 - 0.03, y, { w: d - 0.05, color: rail, returns: true });
}
/** Fire escape: stacked landings + diagonal ladders, floors = array of y. Very common on rear/side facades. */
export function fireEscape(B, F, u0, u1, floors, { d = 1.0, color = PAL.black } = {}) {
  for (const y of floors) {
    B.box(M.metal, color, F, u0, u1, y - 0.06, y, 0.05, d);
    railing(B, F, u0, u1, y, { w: d, h: 0.95, color, step: 0.35, returns: true });
  }
  for (let i = 0; i < floors.length - 1; i++) {
    const ya = floors[i], yb = floors[i + 1], uL = u0 + 0.25, uR = u0 + 0.25 + (yb - ya) * 0.75;
    B.wquad(M.metal, color, F.p(uL, ya, d - 0.45), F.p(uR, yb, d - 0.45), F.p(uR, yb + 0.05, d - 0.45), F.p(uL, ya + 0.05, d - 0.45));
    B.wquad(M.metal, color, F.p(uL, ya + 0.05, d - 0.45), F.p(uR, yb + 0.05, d - 0.45), F.p(uR, yb, d - 0.45), F.p(uL, ya, d - 0.45));
  }
}

// ------------------------------------------------------------------------------------------------- roofs
/** Flat roof slab from a footprint at height y (top) with membrane colour. */
export function flatRoof(B, poly, y, { color = PAL.roofMembrane, holes = [] } = {}) {
  let outer = poly.map(([x, z]) => new THREE.Vector2(x, z));
  if (THREE.ShapeUtils.isClockWise(outer)) outer.reverse();
  const hs = holes.map((h) => { const v = h.map(([x, z]) => new THREE.Vector2(x, z)); if (!THREE.ShapeUtils.isClockWise(v)) v.reverse(); return v; });
  const tris = THREE.ShapeUtils.triangulateShape(outer, hs);
  const all = outer.concat(...hs);
  for (const t of tris) {
    const p = [t[0], t[2], t[1]].map((i) => [all[i].x, y, all[i].y]);
    B.tri(M.roof, color, p[0], p[1], p[2]);
  }
}
/** Rooftop box (mech unit, bulkhead/stair penthouse, elevator overrun). x,z centre, rotY, size w x d x h. */
export function roofBox(B, x, z, y, w, d, h, { rot = 0, mat = M.smooth, color = '#9a9890' } = {}) {
  const g = new THREE.BoxGeometry(w, h, d); g.deleteAttribute('uv');
  const m = new THREE.Matrix4().makeRotationY(rot); m.setPosition(x, y + h / 2, z);
  B.geom(mat, color, g, m);
}
/** Cylinder (vent stacks, chimneys caps, water tank, columns). */
export function cylinder(B, x, z, y, r, h, { seg = 10, mat = M.metal, color = '#8a8a86', r2 } = {}) {
  const g = new THREE.CylinderGeometry(r2 ?? r, r, h, seg, 1, false);
  const m = new THREE.Matrix4().makeTranslation(x, y + h / 2, z);
  B.geom(mat, color, g, m);
}
/** Column/pilaster round in a frame (portico). */
export function column(B, F, u, w, y0, y1, { r = 0.22, mat = M.stone, color = PAL.lime, cap = true } = {}) {
  const [x, , z] = F.p(u, 0, w);
  cylinder(B, x, z, y0 + 0.25, r, y1 - y0 - 0.5, { mat, color, seg: 12, r2: r * 0.9 });
  roofBox(B, x, z, y0, r * 2.6, r * 2.6, 0.25, { rot: -F.angle, mat, color });
  if (cap) roofBox(B, x, z, y1 - 0.25, r * 2.7, r * 2.7, 0.25, { rot: -F.angle, mat, color });
}

/** Chimney: brick stack with cap at world x,z. */
export function chimney(B, x, z, y, h, { w = 0.8, d = 0.6, rot = 0, color = PAL.brickRed } = {}) {
  roofBox(B, x, z, y, w, d, h, { rot, mat: M.brick, color });
  roofBox(B, x, z, y + h, w + 0.12, d + 0.12, 0.12, { rot, mat: M.stone, color: PAL.lime });
}
