// International Village (Northeastern University residence hall + dining, 1155 Tremont St; 2009,
// Kallmann McKinnell & Wood / ADD Inc.). 1:1 rebuild, round 2 — region `columbus`.
//
// Massing: BPDA 3D Smart Model BOS-DRAGL-54J4G-US4FV (roof levels 5.5 podium, 21.5 Tremont wing, 29.5/30 NW wing,
// 34 penthouse, 44.5 west block, 59/63 SW tower, 67 NE tower + 71.5 head). Footprints follow BPDA (which matches the
// 2023 true ortho; the OSM outline sits ~2 m SE of it). Facades from Mapillary street-level refs (see spec.md):
//   NE tower (Columbus Ave): light precast with a punched-window grid, glazed bay + green fin, charcoal north face,
//   SW tower: ochre/tan precast with staggered windows, grey metal end slab on Tremont, charcoal north block,
//   NW wing (8 st.): rust terracotta panels, jittered punched windows over a glazed dining ground floor,
//   Tremont wing (6 st.): white metal panels, tall slot windows + yellow panels, glass box on the Columbus-side end (Cafe Crossing below).
// Draw calls: 2 facade atlases + roof + mech + metalDark + finWhite + neuRed + hedge + mbtaGreen + sign = 10.
import { makeKit, label, signedArea, THREE } from './_kit/index.js';
import { nightGlow } from './_kit/index.js';
import { STYLES, blankV, winRects, atlasMaterial } from './_international-village/atlas.js';
import { textTexture } from '../../../core/util.js';
import { handTrees } from '../../lib/handTrees.js';

export const meta = {
  name: 'International Village',
  zh: '国际村',
  region: 'columbus',
  sources: [
    'bpda:BOS-DRAGL-54J4G-US4FV',
    'mapillary:3765225890275517', 'mapillary:1145654844626847', 'mapillary:29239042109082684', 'mapillary:475113343745293',
    'mapillary:2327880937988846', 'mapillary:1895103674823412', 'mapillary:1122941420484226', 'mapillary:208933917734926',
    'mapillary:1608614206984608', 'mapillary:2110422302905543', 'mapillary:2195274501116423', 'mapillary:2120031358634325',
    'mapillary:1137572305419409', 'mapillary:1154485007105531', 'mapillary:2227964774599203', 'mapillary:2543092892880811',
    'mapillary:1678006500696970',
    'bpda:ortho-2023',
  ],
};
export const replaces = ['w181005838', 'w485216232', 'w485216234', 'w694277702', 'w694277703', 'w694277894'];
export const claimsPois = ['Cafe Crossing'];

const G0 = 5.5; // ground floor (dining / retail) height = podium roof

// ---- massing (BPDA, game coords) ---------------------------------------------------------------------------
const POLY = {
  A: [[-50.3, 523.6], [-7.2, 486.8], [3.8, 499.8], [-27.0, 523.1], [-30.4, 526.0], [-29.8, 527.4], [-41.5, 534.3], [-43.6, 530.7], [-45.3, 531.8]], // NW wing 29.5
  J: [[-3.1, 491.6], [5.0, 489.2], [7.5, 497.3], [3.1, 498.6]],                                   // connector 30.0
  N8: [[-6.2, 487.9], [5.6, 484.1], [5.0, 489.2], [-3.1, 491.6]],                                  // glass link 8.0
  PH: [[-29.4, 510.1], [-9.2, 493.0], [-2.6, 500.8], [-23.2, 517.5]],                              // penthouse 34
  C: [[-43.1, 535.3], [-29.8, 527.4], [-27.1, 532.1], [-35.3, 536.9], [-32.3, 542.0], [-35.8, 544.0], [-38.1, 540.0], [-39.8, 541.0]], // west block 44.5
  D: [[-35.3, 536.9], [-25.8, 531.4], [-19.6, 541.9], [-29.1, 547.4]],                              // SW tower N block 63
  E: [[-37.3, 544.9], [-32.3, 542.0], [-29.1, 547.4], [-20.5, 542.4], [-9.6, 561.6], [-22.4, 569.8]], // SW tower 59
  F: [[-9.7, 543.7], [31.7, 516.0], [39.7, 528.1], [5.8, 548.4], [-3.5, 553.1]],                    // Tremont wing 21.5
  F2: [[-3.5, 553.1], [5.8, 548.4], [6.9, 550.0], [-1.7, 555.7]],                                   // low step 16.5
  T: [[5.6, 484.1], [18.9, 475.0], [30.3, 510.8], [30.3, 516.9], [18.8, 524.7], [10.6, 499.5], [8.3, 500.2], [4.9, 488.8]], // NE tower 67
  H: [[4.9, 488.8], [19.4, 484.8], [23.1, 495.9], [8.3, 500.2]],                                    // tower head 71.5
  P: [[-27.0, 523.1], [3.8, 499.8], [8.3, 500.2], [10.6, 499.5], [18.8, 524.7], [-9.7, 543.7], [-2.8, 554.1], [-10.9, 559.4], [-19.6, 541.9], [-25.8, 531.4], [-30.4, 526.0]], // podium 5.5
};

const ccw = (p) => (signedArea(p) > 0 ? p.slice().reverse() : p.slice());
function edges(poly) {
  const P = ccw(poly), out = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 0.5) continue;
    const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, nx = -tz, nz = tx;
    out.push({ a, b, L, tx, tz, nx, nz, az: ((Math.atan2(nx, -nz) * 180) / Math.PI + 360) % 360, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] });
  }
  return out;
}
const dir = (az) => (az >= 285 || az < 15 ? 'N' : az < 110 ? 'E' : az < 195 ? 'S' : 'W'); // NW→N, NE/E→E, SE→S, SW→W

export async function build(ctx) {
  const K = makeKit(ctx, 'international-village');
  K.defMat('ivA', nightGlow(ctx, atlasMaterial('A'), 0.9), { cast: true });
  K.defMat('ivB', nightGlow(ctx, atlasMaterial('B'), 1.0), { cast: true });
  const buf = { ivA: { p: [], n: [], uv: [] }, ivB: { p: [], n: [], uv: [] } };

  // ---- atlas wall runner: wall a->b (outward normal on the right-hand side seen from above, CCW ring) ------
  function wall(style, a, b, y0, y1, { top = y1, vBase = null, out = 0, u0 = 0, u1 = null } = {}) {
    const S = STYLES[style], B = buf['iv' + S.atlas];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L < 0.05 || y1 - y0 < 0.02) return;
    const tx = dx / L, tz = dz / L, nx = -tz, nz = tx;
    const uA = u0, uB = u1 ?? L, W = uB - uA;
    const TW = S.bays * S.bay, TH = S.rows * S.floor, vb = vBase ?? (S.store ? 0 : G0);
    const nb = Math.max(1, Math.round(W / S.bay)), sc = (nb * S.bay) / W; // integer bays per run
    const ins = 1.5 / 512;
    const U = (f) => (S.tx * 512) / 1024 + (ins + f * (1 - 2 * ins)) * 0.5;
    const V = (f) => 1 - (S.ty * 512) / 1024 - (ins + (1 - f) * (1 - 2 * ins)) * 0.5;
    const P = (u, y) => [a[0] + tx * u + nx * out, y, a[1] + tz * u + nz * out];
    // u cuts
    const us = [uA];
    for (let k = Math.floor(0) + 1; ; k++) { const u = uA + (k * TW) / sc; if (u >= uB - 1e-3) break; us.push(u); }
    us.push(uB);
    // v cuts (window zone y0..top, blank zone top..y1)
    const cells = [];
    const yTop = Math.min(top, y1);
    if (yTop > y0 + 0.01) {
      const ys = [y0];
      for (let k = Math.ceil((y0 - vb) / TH + 1e-6); ; k++) { const y = vb + k * TH; if (y >= yTop - 1e-3) break; if (y > y0 + 1e-3) ys.push(y); }
      ys.push(yTop);
      for (let j = 0; j < ys.length - 1; j++) {
        const f0 = (ys[j] - vb) / TH, k = Math.floor(f0 + 1e-6);
        cells.push([ys[j], ys[j + 1], f0 - k, (ys[j + 1] - vb) / TH - k]);
      }
    }
    if (y1 > yTop + 0.01) { const [b0, b1] = blankV(S); cells.push([Math.max(y0, yTop), y1, b0, b1]); }
    for (let i = 0; i < us.length - 1; i++) {
      const p0 = ((us[i] - uA) * sc) / TW, k = Math.floor(p0 + 1e-6), fu0 = p0 - k, fu1 = ((us[i + 1] - uA) * sc) / TW - k;
      for (const [ya, yb, fv0, fv1] of cells) {
        const q = [P(us[i], ya), P(us[i + 1], ya), P(us[i + 1], yb), P(us[i], yb)];
        const t = [[U(fu0), V(fv0)], [U(fu1), V(fv0)], [U(fu1), V(fv1)], [U(fu0), V(fv1)]];
        for (const idx of [0, 1, 2, 0, 2, 3]) { B.p.push(...q[idx]); B.n.push(nx, 0, nz); B.uv.push(...t[idx]); }
      }
    }
  }
  /** walls of a block: rule(e) -> [[style, y0, y1, top?], ...] | null */
  function block(poly, rule) {
    for (const e of edges(poly)) {
      const segs = rule(e, dir(e.az));
      if (!segs) continue;
      for (const [style, y0, y1, top, o] of segs) wall(style, e.a, e.b, y0, y1, { top: top ?? y1, ...(o || {}) });
    }
  }
  const coping = (poly, y, key = 'mech') => K.band(poly, y, y + 0.18, key, 0.06, 0.35);

  // ---- relief helpers ---------------------------------------------------------------------------------------
  const ins = 1.5 / 512;
  const UVf = (S, fu, fv) => [(S.tx * 512) / 1024 + (ins + fu * (1 - 2 * ins)) * 0.5, 1 - (S.ty * 512) / 1024 - (ins + (1 - fv) * (1 - 2 * ins)) * 0.5];
  const frameOf = (a, b, out = 0) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), tx = dx / L, tz = dz / L, nx = -tz, nz = tx;
    return { L, tx, tz, nx, nz, P: (u, y, w = 0) => [a[0] + tx * u + nx * (w + out), y, a[1] + tz * u + nz * (w + out)], at: (u, w = 0) => [a[0] + tx * u + nx * w, a[1] + tz * u + nz * w] };
  };
  /** push a quad (4 corners CCW seen from the front) with normal n and per-corner uvs into an atlas buffer */
  function pq(B, q, n, t) { for (const i of [0, 1, 2, 0, 2, 3]) { B.p.push(...q[i]); B.n.push(...n); B.uv.push(...t[i]); } }
  /** box in a facade frame (u along, w outward, y up) with blank-wall UVs of `style`; faces: n(front) l r u d */
  function rbox(style, F, u0, u1, y0, y1, w0, w1, faces = 'nlrud') {
    const S = STYLES[style], B = buf['iv' + S.atlas], [b0, b1] = blankV(S);
    const t = [UVf(S, 0.1, b0), UVf(S, 0.3, b0), UVf(S, 0.3, b1), UVf(S, 0.1, b1)];
    const N = [F.nx, 0, F.nz], T = [F.tx, 0, F.tz];
    for (const f of faces) {
      if (f === 'n') pq(B, [F.P(u0, y0, w1), F.P(u1, y0, w1), F.P(u1, y1, w1), F.P(u0, y1, w1)], N, t);
      if (f === 'l') pq(B, [F.P(u0, y0, w0), F.P(u0, y0, w1), F.P(u0, y1, w1), F.P(u0, y1, w0)], [-T[0], 0, -T[2]], t);
      if (f === 'r') pq(B, [F.P(u1, y0, w1), F.P(u1, y0, w0), F.P(u1, y1, w0), F.P(u1, y1, w1)], T, t);
      if (f === 'u') pq(B, [F.P(u0, y1, w1), F.P(u1, y1, w1), F.P(u1, y1, w0), F.P(u0, y1, w0)], [0, 1, 0], t);
      if (f === 'd') pq(B, [F.P(u0, y0, w0), F.P(u1, y0, w0), F.P(u1, y0, w1), F.P(u0, y0, w1)], [0, -1, 0], t);
    }
  }
  /** textured wall WITH real window openings: wall plane with holes, glass recessed by `d`, 4 reveals per window.
   *  Same arguments / texture mapping as wall(). */
  function relief(style, a, b, y0, y1, { top = y1, vBase = null, u0 = 0, u1 = null, d = 0.18 } = {}) {
    const S = STYLES[style], B = buf['iv' + S.atlas], F = frameOf(a, b);
    const uA = u0, uB = u1 ?? F.L, W = uB - uA;
    if (W < 0.05) return;
    const TW = S.bays * S.bay, TH = S.rows * S.floor, vb = vBase ?? G0;
    const nb = Math.max(1, Math.round(W / S.bay)), sc = (nb * S.bay) / W;
    const yTop = Math.min(top, y1);
    const toU = (x) => uA + x / sc; // pattern metres -> run u
    // windows in run coords
    const holes = [], rects = winRects(S);
    for (let i = 0; i * TW < W * sc - 1e-3; i++) for (let j = Math.floor((y0 - vb) / TH); vb + j * TH < yTop - 1e-3; j++) {
      for (const r of rects) {
        const h = [toU(i * TW + r[0]), toU(i * TW + r[1]), vb + j * TH + r[2], vb + j * TH + r[3]];
        if (h[0] < uA + 0.1 || h[1] > uB - 0.1 || h[2] < y0 + 0.02 || h[3] > yTop - 0.02) continue;
        holes.push(h);
      }
    }
    const map = (u, y, um, ym) => { // UV of point (u,y) inside the tile containing (um,ym)
      const pu = (um - uA) * sc / TW, i = Math.floor(pu), pv = (ym - vb) / TH, j = Math.floor(pv);
      return UVf(S, (u - uA) * sc / TW - i, (y - vb) / TH - j);
    };
    const N = [F.nx, 0, F.nz];
    // horizontal slices
    const ys = new Set([y0, yTop]);
    for (let j = Math.ceil((y0 - vb) / TH); vb + j * TH < yTop; j++) { const y = vb + j * TH; if (y > y0) ys.add(y); }
    for (const h of holes) { ys.add(h[2]); ys.add(h[3]); }
    const Y = [...ys].sort((p, q) => p - q);
    const tileU = []; for (let k = 1; uA + (k * TW) / sc < uB - 1e-3; k++) tileU.push(uA + (k * TW) / sc);
    for (let k = 0; k < Y.length - 1; k++) {
      const ya = Y[k], yb = Y[k + 1], ym = (ya + yb) / 2;
      if (yb - ya < 1e-3) continue;
      const cut = holes.filter((h) => h[2] <= ya + 1e-4 && h[3] >= yb - 1e-4).sort((p, q) => p[0] - q[0]);
      const spans = []; let u = uA;
      for (const h of cut) { if (h[0] > u) spans.push([u, h[0]]); u = Math.max(u, h[1]); }
      if (u < uB) spans.push([u, uB]);
      for (const [sa, sb] of spans) {
        const cuts = [sa, ...tileU.filter((x) => x > sa + 1e-4 && x < sb - 1e-4), sb];
        for (let m = 0; m < cuts.length - 1; m++) {
          const p0 = cuts[m], p1 = cuts[m + 1], um = (p0 + p1) / 2;
          pq(B, [F.P(p0, ya), F.P(p1, ya), F.P(p1, yb), F.P(p0, yb)], N, [map(p0, ya, um, ym), map(p1, ya, um, ym), map(p1, yb, um, ym), map(p0, yb, um, ym)]);
        }
      }
    }
    for (const [ha, hb, hy0, hy1] of holes) {
      const um = (ha + hb) / 2, ym = (hy0 + hy1) / 2;
      pq(B, [F.P(ha, hy0, -d), F.P(hb, hy0, -d), F.P(hb, hy1, -d), F.P(ha, hy1, -d)], N, [map(ha, hy0, um, ym), map(hb, hy0, um, ym), map(hb, hy1, um, ym), map(ha, hy1, um, ym)]);
      // reveals (jambs face into the opening)
      const Fr = { ...F, P: F.P };
      rbox(style, Fr, ha - 0.001, ha, hy0, hy1, -d, 0, 'r');
      rbox(style, Fr, hb, hb + 0.001, hy0, hy1, -d, 0, 'l');
      rbox(style, Fr, ha, hb, hy0 - 0.001, hy0, -d, 0, 'u');
      rbox(style, Fr, ha, hb, hy1, hy1 + 0.001, -d, 0, 'd');
    }
    if (y1 > yTop + 0.01) wall(style, a, b, Math.max(y0, yTop), y1, { top: Math.max(y0, yTop), vBase: vb, u0: uA, u1: uB });
  }
  /** block() variant that uses relief() for the given styles */
  function rblock(poly, rule, reliefStyles) {
    for (const e of edges(poly)) {
      const segs = rule(e, dir(e.az));
      if (!segs) continue;
      for (const [style, y0, y1, top, o] of segs) (reliefStyles.includes(style) ? relief : wall)(style, e.a, e.b, y0, y1, { top: top ?? y1, ...(o || {}) });
    }
  }
  /** vertical panel-joint relief strips (every 2 bays, matching the texture joints) on a tower face */
  function joints(style, a, b, y0, y1, { u0 = 0, u1 = null } = {}) {
    const S = STYLES[style], F = frameOf(a, b), uA = u0, uB = u1 ?? F.L, W = uB - uA;
    const nb = Math.max(1, Math.round(W / S.bay)), sc = (nb * S.bay) / W;
    for (let k = 0; ; k++) {
      const u = uA + ((2 * k + 0.5) * S.bay) / sc;
      if (u > uB - 0.3) break;
      if (u < uA + 0.3) continue;
      rbox(style, F, u - 0.07, u + 0.07, y0, y1, 0, 0.06, 'nlr');
    }
  }
  /** ground-floor storefront: glass recessed by `depth` under a white soffit, aluminium mullion boxes per module */
  function store(e, { u0 = 0, u1 = null, depth = 0, piers = true } = {}) {
    const F = frameOf(e.a, e.b), uB = u1 ?? F.L, S = STYLES.store, W = uB - u0;
    wall('store', e.a, e.b, 0, G0, { u0, u1: uB, out: -depth });
    const nb = Math.max(1, Math.round(W / S.bay)), m = W / nb;
    for (let k = 0; k <= nb; k++) { const u = u0 + k * m; K.segBox(F.at(u - 0.035), F.at(u + 0.035), 0.15, G0 - 0.45, 0.14, 'finAlu', -depth + 0.07); }
    K.segBox(F.at(u0), F.at(uB), 3.37, 3.45, 0.12, 'finAlu', -depth + 0.06);
    if (depth > 0.3) {
      const q = [F.at(u0), F.at(uB), F.at(uB, -depth), F.at(u0, -depth)];
      K.flat(q, G0, 'finWhite', [], true);                       // soffit
      K.flat(q, 0.16, 'mech');                                   // recess floor
      if (piers) { K.segBox(F.at(u0), F.at(u0 + 0.35), 0, G0, depth, 'finWhite', -depth / 2); K.segBox(F.at(uB - 0.35), F.at(uB), 0, G0, depth, 'finWhite', -depth / 2); }
    }
    return F;
  }
  /** entrance: door frames (+ optional canopy) at u on facade frame F, glass line at w = -depth */
  function door(F, u, { w = 2.4, depth = 0, canopy = 0 } = {}) {
    const o = -depth;
    K.segBox(F.at(u - w / 2 - 0.08), F.at(u + w / 2 + 0.08), 2.7, 2.95, 0.22, 'metalDark', o + 0.11);
    for (const du of [-w / 2, 0, w / 2]) K.segBox(F.at(u + du - 0.06), F.at(u + du + 0.06), 0.15, 2.8, 0.16, 'metalDark', o + 0.09);
    K.segBox(F.at(u - w / 2), F.at(u + w / 2), 1.0, 1.06, 0.1, 'finAlu', o + 0.12); // push bars
    if (canopy) K.segBox(F.at(u - w / 2 - 0.6), F.at(u + w / 2 + 0.6), 3.25, 3.5, canopy, 'metalDark', o + canopy / 2);
  }
  /** roof-edge guard rail (posts + top & mid rails) along a polyline */
  function railing(pts, y, h = 1.07) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      K.segBox(a, b, y + h - 0.05, y + h, 0.06, 'finAlu', 0); K.segBox(a, b, y + 0.45, y + 0.49, 0.03, 'finAlu', 0);
      const n = Math.max(1, Math.round(L / 1.8));
      for (let k = 0; k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; K.box(0.05, h, 0.05, x, y, z, 0, 'finAlu'); }
    }
  }

  // ---- NW wing (A): rust terracotta, 7 residential floors (3.1 m) over the glazed dining hall ---------------
  const yA = 29.5, topA = G0 + 7 * 3.1;
  rblock(POLY.A, () => [['rust', G0, yA, topA]], ['rust']);
  for (const e of edges(POLY.A)) {
    const d = dir(e.az);
    if (d === 'N' && e.L > 40) { const F = store(e, { depth: 1.5 }); door(F, 12.0, { depth: 1.5 }); door(F, 44.0, { depth: 1.5 }); }
    else if (d === 'W' || d === 'N') store(e);
  }
  K.flat(POLY.A, yA, 'roof'); coping(POLY.A, yA);
  // 3-storey glazed lounge in the middle of the north face (floors 3-5)
  {
    const e = edges(POLY.A).find((x) => dir(x.az) === 'N' && x.L > 40);
    wall('curtain', e.a, e.b, G0 + 3.1, G0 + 4 * 3.1, { u0: 26.5, u1: 34.0, out: 0.06, vBase: G0 + 3.1 });
  }
  // connector (J) + glass link (N8) between the wing and the NE tower
  block(POLY.J, (e, d) => (d === 'N' ? [['store', 0, G0], ['charcoal', G0, 30, 30]] : [['charcoal', G0, 30, 30]]));
  {
    const e = edges(POLY.J).find((x) => dir(x.az) === 'N');
    wall('curtain', e.a, e.b, 8, 29.3, { u0: e.L / 2 - 1.6, u1: e.L / 2 + 1.6, out: 0.06, vBase: G0 });
  }
  K.flat(POLY.J, 30, 'roof'); coping(POLY.J, 30);
  block(POLY.N8, (e, d) => (d === 'N' || d === 'E' ? [['store', 0, G0], ['charcoal', G0, 8, G0]] : null));
  K.flat(POLY.N8, 8, 'roof');
  // rooftop penthouse (34 m) + stair/elevator box (35.5)
  block(POLY.PH, () => [['charcoal', yA, 34, yA]]);
  K.flat(POLY.PH, 34, 'roof');
  K.box(5.6, 1.5, 5.6, -10.0, 34, 500.2, -0.71, 'mech');

  // ---- west block (C, 44.5): rust to Ruggles St, charcoal to the north -----------------------------------
  const topC = G0 + 12 * 3.1;
  rblock(POLY.C, (e, d) => {
    if (d === 'W') return [['rust', G0, 44.5, topC]];
    return [['charcoal', G0, 44.5, G0 + 12 * 3.05]];
  }, ['rust']);
  for (const e of edges(POLY.C)) { const d = dir(e.az); if (d === 'W' || d === 'N') store(e); if (d === 'N') joints('charcoal', e.a, e.b, G0, 44.5); }
  K.flat(POLY.C, 44.5, 'roof'); coping(POLY.C, 44.5);
  K.box(6, 2.6, 4, -37.0, 44.5, 537.6, -1.04, 'mech');

  // ---- SW tower: charcoal north block (D, 63) + ochre tower (E, 59) with grey metal end slab on Tremont --------
  block(POLY.D, () => [['charcoal', G0, 63, G0 + 18 * 3.05]]);
  for (const e of edges(POLY.D)) if (dir(e.az) !== 'W') joints('charcoal', e.a, e.b, 44.5, 63);
  K.flat(POLY.D, 63, 'roof'); coping(POLY.D, 63);
  const topE = G0 + 17 * 3.05;
  block(POLY.E, (e, d) => {
    if (d === 'S') return [['greyslab', G0, 59, topE]];
    if (d === 'W') {
      // Ruggles face: ochre with the grey slab wrapping the south corner (last 9 m)
      return [['tan', G0, 59, topE, { u1: e.L - 9 }], ['greyslab', G0, 59, topE, { u0: e.L - 9 }]];
    }
    return [['tan', G0, 59, topE]];
  });
  for (const e of edges(POLY.E)) {
    const d = dir(e.az);
    if (d === 'W' && e.L > 20) { store(e); joints('tan', e.a, e.b, G0, 59, { u1: e.L - 9 }); joints('greyslab', e.a, e.b, G0, 59, { u0: e.L - 9 }); }
    if (d === 'E' && e.L > 20) joints('tan', e.a, e.b, G0, 59);
    if (d === 'S') { const F = store(e, { depth: 1.8 }); door(F, 7.6, { depth: 1.8 }); joints('greyslab', e.a, e.b, G0, 59); }
  }
  K.flat(POLY.E, 59, 'roof'); coping(POLY.E, 59);
  {
    // red reveal at the top of the grey end slab, white columns in front of the glazed corner ground floor
    const e = edges(POLY.E).find((x) => dir(x.az) === 'S');
    const at = (u, w = 0) => [e.a[0] + e.tx * u + e.nx * w, e.a[1] + e.tz * u + e.nz * w];
    K.segBox(at(1.2), at(4.2), 50.4, 59.0, 0.5, 'neuRed', 0.1);
    // white round columns in front of the recessed glass line (f1_0), white fascia band over them
    for (let u = 1.2; u < e.L - 0.5; u += 4.3) { const [x, z] = at(u, -0.45); K.cyl(0.3, 0.3, G0, x, 0, z, 12, 'finWhite'); }
    K.segBox(at(0), at(e.L), G0 - 0.55, G0, 0.25, 'finWhite', 0.0);
  }
  {
    // Ruggles St face (f0_0 ref): glazed vertical strip (floors 2-7) and a projecting glass box near the top of
    // the grey corner slab (floors 14-17)
    const e = edges(POLY.E).find((x) => dir(x.az) === 'W' && x.L > 20);
    const at = (u, w = 0) => [e.a[0] + e.tx * u + e.nx * w, e.a[1] + e.tz * u + e.nz * w];
    wall('curtain', e.a, e.b, G0 + 3.05, G0 + 7 * 3.05, { u0: 11.5, u1: 14.0, out: 0.05, vBase: G0 });
    const u0 = e.L - 7.5, u1 = e.L - 2.0, d = 0.8, y0 = G0 + 13 * 3.05, y1 = G0 + 17 * 3.05;
    wall('curtain', e.a, e.b, y0, y1, { u0, u1, out: d, vBase: y0 });
    wall('curtain', at(u0, d), at(u0, 0), y0, y1, { vBase: y0 });
    wall('curtain', at(u1, 0), at(u1, d), y0, y1, { vBase: y0 });
    const q = [at(u0 - 0.2), at(u1 + 0.2), at(u1 + 0.2, d + 0.2), at(u0 - 0.2, d + 0.2)];
    K.extrude(q, y1, y1 + 0.4, 'finWhite'); K.extrude(q, y0 - 0.4, y0, 'finWhite'); K.flat(q, y0 - 0.4, 'finWhite', [], true);
  }
  // mechanical box + antennas on the tower roof (62.5) — antennas read from Tremont (f2 refs)
  K.box(7.0, 3.4, 3.6, -19.5, 59, 556.8, -1.04, 'mech');
  for (const [x, z, h] of [[-27.5, 548.5, 7], [-24.0, 551.0, 5.5], [-14.5, 557.0, 6.5]]) K.cyl(0.1, 0.14, h, x, 59, z, 6, 'mech');

  // ---- Tremont wing (F, 21.5) + low step (F2, 16.5): white metal panels with slot windows -------------------
  const topF = G0 + 5 * 3.0;
  const eFS = edges(POLY.F).find((x) => dir(x.az) === 'S' && x.L > 30), eFE = edges(POLY.F).find((x) => dir(x.az) === 'E');
  // upper floors with real window openings; NE end face is split around the red recessed slot (u 4.6-5.6)
  rblock(POLY.F, (e, d) => {
    if (d === 'E') return [['tremont', G0, 21.5, topF, { u1: 4.6 }], ['tremont', G0, 21.5, topF, { u0: 5.6 }], ['tremont', G0, G0 + 3.0, G0 + 3.0, { u0: 4.6, u1: 5.6 }]];
    return [['tremont', G0, 21.5, topF]];
  }, ['tremont']);
  K.flat(POLY.F, 21.5, 'roof'); coping(POLY.F, 21.5, 'finWhite');
  rblock(POLY.F2, (e, d) => (d === 'N' ? null : [['tremont', G0, 16.5, G0 + 3 * 3.0]]), ['tremont']);
  K.flat(POLY.F2, 16.5, 'roof'); coping(POLY.F2, 16.5, 'finWhite');
  // double-height glazed base recessed 1.8 m under the upper floors along Tremont St (white soffit), doors in the recess
  {
    const F = store(eFS, { depth: 1.8 });
    door(F, 19.5, { depth: 1.8 }); door(F, eFS.L - 9.0, { depth: 1.8 });
    const e2 = edges(POLY.F).find((x) => dir(x.az) === 'S' && x.L < 30);
    store(e2, { depth: 1.8 });
    for (const e of edges(POLY.F2)) if (dir(e.az) === 'S') store(e, { depth: 1.8 }); else if (dir(e.az) !== 'N') store(e);
  }
  // pavilion (glass lobby between SW tower and Tremont wing, part of the podium) with its entrance + canopy
  {
    const pe = { a: [-10.9, 559.4], b: [-2.8, 554.1] };
    const F = store(pe); door(F, 4.6, { canopy: 2.2 });
    K.segBox(pe.a, pe.b, G0 - 0.4, 6.0, 0.4, 'finWhite', 0.1);
  }
  // roofline (f1/f2): set-back top storey (BPDA 24.5) with its own slot windows, terrace edge with guard rail
  {
    const ph = [[-2.7, 541.2], [28.0, 520.6], [31.3, 531.2], [3.2, 550.0]];
    block(ph, () => [['tremont', 21.5, 24.5, 24.0, { vBase: 21.5 - 0.6 }]]);
    K.flat(ph, 24.5, 'roof'); coping(ph, 24.5, 'finWhite');
    const R = edges(POLY.F).filter((x) => dir(x.az) === 'S' || dir(x.az) === 'E' || dir(x.az) === 'W');
    for (const e of R) { const F = frameOf(e.a, e.b); railing([F.at(0.3, -0.45), F.at(e.L - 0.3, -0.45)], 21.68); }
    K.box(6.0, 2.0, 2.6, 16.0, 24.5, 532.5, 0.6, 'mech');
    K.box(4.0, 1.6, 2.4, 6.0, 24.5, 540.0, 0.58, 'mech');
  }
  // NE (Columbus/Tremont) end face (f3_0 / f3_1): floor 2 glazed at the corner and under the box, red recessed
  // slot 0.6 m deep with red returns, white box cantilevering 1.0 m over the glazed storey (white soffit), glass box
  // floors 4-5 projecting 1.2 m with side returns + soffit; Cafe Crossing double door with canopy below
  {
    const F = frameOf(eFE.a, eFE.b), at = F.at;
    const Fs = store(eFE);
    wall('curtain', eFE.a, eFE.b, G0, G0 + 3.0, { u0: 0, u1: 4.6, out: 0.03, vBase: G0 });
    // red slot u 4.6-5.6, y G0+3 .. 21.5, 0.6 deep
    const s0 = 4.6, s1 = 5.6, sd = 0.6, ys0 = G0 + 3.0, ys1 = 21.5;
    const red = (q, n) => { const g = new THREE.BufferGeometry(); const p = [], nn = [], uv = []; for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...q[i]); nn.push(...n); uv.push(0, 0); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); K.add('neuRed', g); };
    const P = (u, y, w) => F.P(u, y, w);
    red([P(s0, ys0, -sd), P(s1, ys0, -sd), P(s1, ys1, -sd), P(s0, ys1, -sd)], [F.nx, 0, F.nz]);
    red([P(s0, ys0, 0), P(s0, ys0, -sd), P(s0, ys1, -sd), P(s0, ys1, 0)], [F.tx, 0, F.tz]);
    red([P(s1, ys0, -sd), P(s1, ys0, 0), P(s1, ys1, 0), P(s1, ys1, -sd)], [-F.tx, 0, -F.tz]);
    red([P(s0, ys0, 0), P(s1, ys0, 0), P(s1, ys0, -sd), P(s0, ys0, -sd)], [0, 1, 0]);
    // white box (floor 3) over glazed floor 2, glass box (floors 4-5)
    const u0 = 5.6, u1 = 10.6, yb = G0 + 2 * 3.0, yg = G0 + 3 * 3.0, y1 = topF;
    wall('curtain', eFE.a, eFE.b, G0, yb, { u0, u1, out: 0.03, vBase: G0 });
    const dW = 1.0, q = [at(u0), at(u1), at(u1, dW), at(u0, dW)];
    K.extrude(q, yb, yg, 'finWhite'); K.flat(q, yb, 'finWhite', [], true);
    wall('curtain', eFE.a, eFE.b, yb + 0.9, yg - 0.5, { u0: u0 + 0.6, u1: u1 - 0.6, out: dW + 0.02, vBase: yb }); // window band in the white box
    const dG = 1.2, qg = [at(u0), at(u1), at(u1, dG), at(u0, dG)];
    wall('curtain', eFE.a, eFE.b, yg, y1, { u0, u1, out: dG, vBase: yg });
    wall('curtain', at(u0, dG), at(u0, 0), yg, y1, { vBase: yg });
    wall('curtain', at(u1, 0), at(u1, dG), yg, y1, { vBase: yg });
    K.segBox(at(u0 - 0.1), at(u1 + 0.1), yg - 0.25, yg, dG + 0.15, 'finWhite', (dG + 0.15) / 2);   // soffit / floor slab
    K.segBox(at(u0 - 0.1), at(u1 + 0.1), y1, y1 + 0.35, dG + 0.15, 'finWhite', (dG + 0.15) / 2);   // roof slab
    void qg;
    door(Fs, 8.1, { w: 2.5, canopy: 0 });
  }
  // ---- NE tower (T, 67) + head (H, 71.5): light precast grid to Columbus Ave, charcoal north face --------------
  const topT = G0 + 20 * 3.05;
  const eTS = edges(POLY.T).find((x) => dir(x.az) === 'S' && x.L > 10);
  block(POLY.T, (e, d) => {
    if (d === 'E') return [['precast', G0, 67, topT]];
    if (d === 'N') return [['charcoal', G0, 67, topT]];
    if (d === 'S') return e === eTS || (e.L > 10) ? [['precast', 21.5, 67, topT, { u0: 3.6 }], ['precast', 21.5, 67, topT, { u1: 0.6 }], ['precast', 21.5, 24.5, 24.5, { u0: 0.6, u1: 3.6 }]] : null;
    return [['precast', G0, 67, topT]];
  });
  for (const e of edges(POLY.T)) {
    const d = dir(e.az);
    if (d === 'E') { store(e); if (e.L > 30) joints('precast', e.a, e.b, G0, 67); }
    if (d === 'N') { store(e); joints('charcoal', e.a, e.b, G0, 67); }
    if (d === 'S' && e.L > 10) joints('precast', e.a, e.b, 21.5, 67, { u0: 3.6 });
  }
  K.flat(POLY.T, 67, 'roof'); coping(POLY.T, 67);
  block(POLY.H, (e, d) => (d === 'E' ? [['precast', 67, 71.5, 69.6]] : [['charcoal', 67, 71.5, 69.6]]));
  K.flat(POLY.H, 71.5, 'roof'); coping(POLY.H, 71.5);
  K.box(3.2, 1.6, 7.6, 18.1, 71.5, 491.0, -0.32, 'mech');
  {
    // orange-red crown frame at the north end of the Columbus Ave face, wrapping onto the north face (f3_0 / f4_1)
    const e = edges(POLY.T).find((x) => dir(x.az) === 'E' && x.L > 30), n = edges(POLY.T).find((x) => dir(x.az) === 'N');
    const F = frameOf(e.a, e.b), Fn = frameOf(n.a, n.b);
    K.segBox(F.at(e.L - 7.0), F.at(e.L + 0.35), 60.4, 67.9, 0.35, 'neuRed', 0.175);
    K.segBox(Fn.at(0), Fn.at(3.5), 60.4, 67.9, 0.35, 'neuRed', 0.175);
    const h = edges(POLY.H).find((x) => dir(x.az) === 'E');
    K.segBox([h.b[0] - h.tx * 6, h.b[1] - h.tz * 6], h.b, 67, 71.5, 0.3, 'neuRed', 0.15);
  }
  {
    // dark recessed balcony stack near the west corner of the south face (reads in f1_0): 2.6 m wide, 0.9 m deep
    const F = frameOf(eTS.a, eTS.b), s0 = 0.6, s1 = 3.6, sd = 0.9;
    wall('curtain', eTS.a, eTS.b, 21.5 + 3.0, 66.5, { u0: s0, u1: s1, out: -sd, vBase: G0 });
    rbox('precast', F, s0 - 0.001, s0, 24.5, 67, -sd, 0, 'r');
    rbox('precast', F, s1, s1 + 0.001, 24.5, 67, -sd, 0, 'l');
    for (let y = G0 + 7 * 3.05; y < 66; y += 3.05) K.segBox(F.at(s0), F.at(s1), y - 0.2, y, sd + 0.1, 'finWhite', -sd / 2 + 0.05);
    K.segBox(F.at(s0), F.at(s1), 66.5, 67, sd, 'finWhite', -sd / 2);
  }
  // rooftop units on the 67 m roof
  K.box(6.0, 2.4, 3.2, 22.6, 67, 508.0, -0.31, 'mech');
  K.box(4.0, 2.0, 2.6, 24.3, 67, 516.0, -0.31, 'mech');
  {
    // glazed bay floors 8-12 cantilevering 1.4 m from the Columbus Ave face, centred 14.5 m from the N corner:
    // glass front + side returns, white soffit and roof slab; green blade (0.3 m) on its south side
    const e = edges(POLY.T).find((x) => dir(x.az) === 'E' && x.L > 30);
    const c = e.L - 14.5, w = 6.0, d = 1.4, y0 = G0 + 7 * 3.05, y1 = G0 + 12 * 3.05;
    const F = frameOf(e.a, e.b), at = F.at;
    wall('curtain', e.a, e.b, y0, y1, { u0: c - w / 2, u1: c + w / 2, out: d, vBase: y0 });
    wall('curtain', at(c - w / 2, d), at(c - w / 2, 0), y0, y1, { vBase: y0 });
    wall('curtain', at(c + w / 2, 0), at(c + w / 2, d), y0, y1, { vBase: y0 });
    for (let y = y0 + 3.05; y < y1 - 0.1; y += 3.05) K.segBox(at(c - w / 2), at(c + w / 2), y - 0.12, y, 0.08, 'finWhite', d + 0.04); // floor lines
    K.segBox(at(c - w / 2 - 0.15), at(c + w / 2 + 0.15), y0 - 0.45, y0, d + 0.25, 'finWhite', (d + 0.25) / 2);   // soffit slab
    K.segBox(at(c - w / 2 - 0.15), at(c + w / 2 + 0.15), y1, y1 + 0.4, d + 0.25, 'finWhite', (d + 0.25) / 2);    // roof slab
    const ub = c - w / 2 - 0.45;
    K.segBox(at(ub - 0.15), at(ub + 0.15), y0 - 1.2, y1 + 3.05, 1.7, 'mbtaGreen', 0.85);                       // green blade
    // main residence entrance at the north end of the Columbus Ave face (f4_1): doors + canopy
    door(F, e.L - 5.0, { w: 3.0, canopy: 3.0 });
  }

  const podiumTrees = [];   // seasonal trees (handTrees after K.flush)
  // ---- podium (P, 5.5): dining-hall roof = landscaped courtyard ------------------------------------------
  K.flat(POLY.P, G0, 'roof');
  {
    const R = (() => { let s = 1155; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
    const planters = [[-12, 520], [-3, 512], [6, 506], [-18, 530], [-8, 532], [2, 524], [10, 516], [-14, 540]];
    for (const [x, z] of planters) {
      K.box(4.2, 0.6, 2.2, x, G0, z, -0.71, 'mech');
      for (let k = 0; k < 2; k++) {
        const r = 1.5 + R() * 0.6, yc = G0 + 2.6 + R() * 0.6, tx = x + (k - 0.5) * 2.0 * 0.76, tz = z - (k - 0.5) * 2.0 * 0.65;
        const g = new THREE.IcosahedronGeometry(r, 0);
        g.scale(1, 1.2, 1); g.translate(tx, yc, tz);
        podiumTrees.push({ x: tx, y: G0 + 0.6, z: tz, h: yc + r * 1.1 - G0 - 0.6, w: r * 1.7, crowns: [g] });
      }
      K.box(0.8, 0.4, 0.8, x, G0 + 0.6, z, -0.71, 'hedge');
    }
  }

  // ---- signage: CAFE CROSSING (red vinyl letters on the Tremont glass + over the corner door) ---------------
  {
    // red letters with a thin white edge so they read on glass by day and over the lit dining room at night
    const { texture, aspect } = textTexture('CAFE CROSSING', { font: '900 104px Helvetica, Arial, sans-serif', color: '#e8232f', height: 136, padding: 10, stroke: '#ffffff', strokeWidth: 5 });
    texture.anisotropy = 8;
    const sm = new THREE.MeshStandardMaterial({ map: texture, transparent: true, alphaTest: 0.25, roughness: 0.5, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -2 });
    K.defMat('ivSign', sm, { cast: false });
    ctx.time.onChange((t) => { sm.emissiveIntensity = 0.08 + t.night * 1.8; });
    const place = (e, u, y, h, w) => {
      const g = new THREE.PlaneGeometry(h * aspect, h);
      g.rotateY(Math.atan2(e.nx, e.nz));
      g.translate(e.a[0] + e.tx * u + e.nx * w, y, e.a[1] + e.tz * u + e.nz * w);
      K.add('ivSign', g);
    };
    const eS = edges(POLY.F).find((x) => dir(x.az) === 'S' && x.L > 30), eE = edges(POLY.F).find((x) => dir(x.az) === 'E');
    place(eS, eS.L - 15.5, 3.1, 0.95, -1.8 + 0.1);   // on the recessed Tremont glass, as in f2_1 (~5.6 m long)
    place(eE, 8.1, 3.75, 0.45, 0.12);                  // over the corner door (f3_1)
  }

  // ---- emit atlas buffers ------------------------------------------------------------------------------------
  for (const [key, B] of Object.entries(buf)) {
    if (!B.p.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
    K.add(key, g);
  }
  K.flush(ctx.scene);
  // podium courtyard trees: seasonal (lib/handTrees.js: own mesh, bare in winter), not in the evergreen 'hedge' mesh
  await handTrees(ctx, podiumTrees, { name: 'columbus:international-village:trees', module: 'international-village', sp: 'zelkova' });

  // ---- colliders ---------------------------------------------------------------------------------------------
  const hs = { A: 29.5, J: 30, N8: 8, C: 44.5, D: 63, E: 59, F: 21.5, F2: 16.5, T: 67, P: G0 };
  for (const [k, h] of Object.entries(hs)) ctx.colliders.addPolygon(POLY[k], 0, h);

  const osm = ctx.data.buildings.find((b) => b.id === 'w181005838');
  label(ctx, {
    name: 'International Village', osmName: 'International Village', zh: '国际村', poly: osm ? osm.p : POLY.P,
    teleport: { x: 66, z: 552, yaw: (49 * Math.PI) / 180 },
  });
}
