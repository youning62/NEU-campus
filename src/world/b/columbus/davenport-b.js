// Davenport Commons B (Northeastern University residence hall, 696 Columbus Ave at Davenport St; 2001, with
// Davenport Commons A across Davenport St). 1:1 rebuild, round 2 — region `columbus`.
//
// Massing: L-shaped 6-storey block (BPDA BOS-0MYHM-DMLNL-LNSSB: main roof 20.2–20.3 m, light-grey penthouse 24.0 m on
// the SW wing, rooftop units 21.4–22.9 m). North wing along Columbus Ave, south wing along Davenport St, courtyard
// garden on the east side toward Douglass Park. Facades from Mapillary refs (research/buildings/davenport-b/spec.md):
//   - charcoal purple-grey brick ground floor (4.0 m) with white-framed windows, under a cream precast belt,
//   - tan/peach brick floors 2–6 (3.05 m) with white double-hung pairs on precast sills,
//   - red-brick corner bays (project 0.3 m) on both Columbus Ave corners: triple windows, cream precast band per floor,
//   - centre tower on Columbus Ave: light-grey panels, 2×3 narrow lights per floor, 6 red tiles under a cap cornice,
//     cream precast base with the recessed glazed main entrance + flat canopy (walk-in lobby recess),
//   - single-window columns and an oculus on the Davenport St / Douglass Park ends, precast cornice all round.
// Draw calls: buff + red + charcoal brick, precast, panel, frame, dark metal, glass, roof, hedge = 10.
import { Kit, kitMaterial } from '../../lib/facadeKit.js';
import { label } from './_kit/index.js';
import { RING, LEVEL as LV, COLOR as C, FACADES, ROOFTOP } from './_davenport-b/spec.js';

export const meta = {
  name: 'Davenport Commons B',
  zh: '达文波特公寓 B 座',
  region: 'columbus',
  sources: [
    'bpda:BOS-0MYHM-DMLNL-LNSSB',
    'mapillary:1659212769318920', 'mapillary:1107187828773111', 'mapillary:2193467421271589', 'mapillary:1667236331998536',
    'mapillary:1126026043358822', 'mapillary:1867856847574630', 'mapillary:462473884839403', 'mapillary:3117600785095131',
    'mapillary:4555177641429196', 'mapillary:1444258223925286', 'mapillary:2363047344519284', 'mapillary:1146830619119130',
    'mapillary:471268674197379', 'mapillary:195857712376062', 'mapillary:201469438316858',
    'aerial:BPDA 2023 ortho', 'aerial:Esri World Imagery (reference only)', 'osm:w29714352',
  ],
};
export const replaces = ['w29714352'];

// ------------------------------------------------------------------------------------------------------------
class Bucket { // same contract as facadeKit's bucket (tri with auto winding)
  constructor() { this.p = []; this.n = []; this.uv = []; }
  tri(a, b, c, n, ua, ub, uc) {
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2], e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
    const cx = e1y * e2z - e1z * e2y, cy = e1z * e2x - e1x * e2z, cz = e1x * e2y - e1y * e2x;
    if (cx * n[0] + cy * n[1] + cz * n[2] < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    this.p.push(...a, ...b, ...c); this.n.push(...n, ...n, ...n); this.uv.push(...ua, ...ub, ...uc);
  }
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s];
const len = (v) => Math.hypot(v[0], v[1]);
const unit = (v) => { const l = len(v); return [v[0] / l, v[1] / l]; };
const nrm = (t) => [-t[1], t[0]]; // outward normal for the kit orientation
function lineX(p, t, q, s) { // intersection of p + a t and q + b s
  const d = t[0] * s[1] - t[1] * s[0];
  const a = ((q[0] - p[0]) * s[1] - (q[1] - p[1]) * s[0]) / d;
  return [p[0] + t[0] * a, p[1] + t[1] * a];
}

export async function build(ctx) {
  const THREE = ctx.THREE;
  const kit = new Kit(ctx, { seed: 'davenport-b' }); // used for frame / quad / fbox math only
  const R = (() => { let s = 1234567; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

  // ---- materials (one mesh each) --------------------------------------------------------------------------
  // private glass: one material for lit + unlit panes via a 2-texel emissive map (u < .5 unlit, u > .5 lit);
  // day: both texels a faint sky tint (no env map in the game), night: unlit dark, lit warm.
  const emData = new Uint8Array([60, 72, 86, 255, 60, 72, 86, 255]);
  const emTex = new THREE.DataTexture(emData, 2, 1, THREE.RGBAFormat);
  emTex.magFilter = THREE.NearestFilter; emTex.minFilter = THREE.NearestFilter; emTex.colorSpace = THREE.SRGBColorSpace; emTex.needsUpdate = true;
  const glassMat = new THREE.MeshStandardMaterial({ color: C.glass, roughness: 0.22, metalness: 0.15, emissive: 0xffffff, emissiveMap: emTex, emissiveIntensity: 1 });
  glassMat.name = 'davenport-b:glass';
  const hedgeMat = new THREE.MeshStandardMaterial({ color: C.hedge, roughness: 1 });
  const M = {
    buff: { mat: kitMaterial(THREE, 'wall', C.buff, 'brick'), cast: true },
    red: { mat: kitMaterial(THREE, 'wall', C.red, 'brick'), cast: true },
    char: { mat: kitMaterial(THREE, 'wall', C.charcoal, 'brick'), cast: true },
    pre: { mat: kitMaterial(THREE, 'trim', C.precast, 'limestone'), cast: true },
    panel: { mat: kitMaterial(THREE, 'wall', C.panel, 'precast'), cast: true },
    frame: { mat: kitMaterial(THREE, 'frame', C.frame), cast: false },
    dark: { mat: kitMaterial(THREE, 'frame', C.dark), cast: true },
    glass: { mat: glassMat, cast: false },
    roof: { mat: kitMaterial(THREE, 'roof', C.roof), cast: false },
    hedge: { mat: hedgeMat, cast: true },
  };
  for (const k in M) M[k].b = new Bucket();
  const B = (k) => M[k].b;

  const q = (F, k, face, u0, u1, y0, y1, w0, w1) => kit.quad(F, B(k), face, u0, u1, y0, y1, w0, w1);
  const box = (F, k, u0, u1, y0, y1, w0, w1, faces = 'nlrud') => kit.fbox(F, B(k), u0, u1, y0, y1, w0, w1, faces);
  const setUV = (k, nVerts, u, v) => { const uv = B(k).uv; for (let i = uv.length - nVerts * 2; i < uv.length; i += 2) { uv[i] = u; uv[i + 1] = v; } };
  const glassQuad = (F, u0, u1, y0, y1, w, lit) => { q(F, 'glass', 'n', u0, u1, y0, y1, w, w); setUV('glass', 6, lit ? 0.75 : 0.25, 0.5); };

  // wall run with rectangular holes [u0, u1, y0, y1] at offset w (projection)
  function wallRun(F, k, u0, u1, y0, y1, holes = [], w = 0) {
    const hs = holes.filter((h) => h[1] > u0 && h[0] < u1 && h[3] > y0 && h[2] < y1);
    const ys = [...new Set([y0, y1, ...hs.flatMap((h) => [Math.max(y0, h[2]), Math.min(y1, h[3])])])].sort((a, b) => a - b);
    for (let i = 0; i < ys.length - 1; i++) {
      const ya = ys[i], yb = ys[i + 1];
      const cut = hs.filter((h) => h[2] <= ya + 1e-6 && h[3] >= yb - 1e-6).map((h) => [h[0], h[1]]).sort((a, b) => a[0] - b[0]);
      let u = u0;
      for (const [ha, hb] of cut) { if (ha > u) q(F, k, 'n', u, ha, ya, yb, w, w); u = Math.max(u, hb); }
      if (u < u1) q(F, k, 'n', u, u1, ya, yb, w, w);
    }
  }

  // window in an opening [ua, ub, ya, yb]; sashes = number of side-by-side sashes (double-hung meeting rail each),
  // transom = height of a fixed transom bar from the bottom (ground-floor windows)
  function windowAt(F, wk, ua, ub, ya, yb, { sashes = 2, w = 0, recess = 0.12, sill = true, lit = null, rail = true, transom = 0 } = {}) {
    const r = recess, wb = w - r;
    q(F, wk, 'r', ua - 0.001, ua, ya, yb, wb, w);
    q(F, wk, 'l', ub, ub + 0.001, ya, yb, wb, w);
    q(F, wk, 'u', ua, ub, ya - 0.001, ya, wb, w);
    q(F, wk, 'd', ua, ub, yb, yb + 0.001, wb, w);
    glassQuad(F, ua, ub, ya, yb, wb, lit ?? R() < 0.35);
    const fw = 0.06, mw = 0.045, fd = 0.05;
    box(F, 'frame', ua, ub, ya, ya + fw, wb, wb + fd, 'nu');
    box(F, 'frame', ua, ub, yb - fw, yb, wb, wb + fd, 'nd');
    box(F, 'frame', ua, ua + fw, ya, yb, wb, wb + fd, 'nr');
    box(F, 'frame', ub - fw, ub, ya, yb, wb, wb + fd, 'nl');
    for (let k = 1; k < sashes; k++) { const u = ua + ((ub - ua) * k) / sashes; box(F, 'frame', u - fw / 2, u + fw / 2, ya, yb, wb, wb + fd, 'nlr'); }
    if (rail) { const y = ya + (yb - ya) * 0.52; box(F, 'frame', ua, ub, y - mw / 2, y + mw / 2, wb, wb + fd + 0.02, 'nud'); }
    if (transom) box(F, 'frame', ua, ub, ya + transom - mw / 2, ya + transom + mw / 2, wb, wb + fd, 'nud');
    if (sill) box(F, 'pre', ua - 0.06, ub + 0.06, ya - 0.09, ya, wb, w + 0.06, 'nlrud');
  }

  const SPEC = { double: [1.7, 2], triple: [2.7, 3], single: [0.85, 1], narrow: [0.75, 1], wide: [2.4, 3] };
  const upperHoles = (list, levels = LV.levels) => {
    const out = [];
    for (const y of levels) for (const [t, x, wv] of list) {
      const [ww, s] = SPEC[t]; const W = wv || ww;
      out.push({ h: [x - W / 2, x + W / 2, y + LV.sill, y + LV.sill + LV.winH], s });
    }
    return out;
  };

  // ---- footprint edges ------------------------------------------------------------------------------------
  const E = RING.map((a, i) => {
    const b = RING[(i + 1) % RING.length], t = unit(sub(b, a));
    return { a, b, t, n: nrm(t), L: len(sub(b, a)), F: kit.frame(a, b) };
  });
  const pt = (e, u, w = 0) => add(add(e.a, e.t, u), e.n, w);

  // ---- generic facade: ground floor (charcoal) + belt + upper buff wall + cornice --------------------------
  // skipUpper: [u0,u1] ranges of the upper wall replaced by bays/tower; skipGround: ranges replaced at ground level
  function facade(e, spec, { skipUpper = [], skipGround = [], extendA = 0, extendB = 0 } = {}) {
    const F = e.F, L = e.L;
    const clip = (u0, u1, skips) => { // returns sub-ranges of [u0,u1] not covered by skips
      let segs = [[u0, u1]];
      for (const [s0, s1] of skips) segs = segs.flatMap(([a, b]) => (s1 <= a || s0 >= b ? [[a, b]] : [[a, Math.max(a, s0)], [Math.min(b, s1), b]].filter(([p, q2]) => q2 - p > 0.01)));
      return segs;
    };
    // ground floor openings
    const gH = [], gWin = [];
    for (const [t, x, wv] of spec.ground || []) {
      if (t === 'door' || t === 'garage') {
        const W = wv || 1.0, H = t === 'garage' ? 3.0 : 2.4;
        gH.push([x - W / 2, x + W / 2, 0, H]);
        gWin.push({ t, h: [x - W / 2, x + W / 2, 0, H] });
      } else {
        const [ww, s] = SPEC[t]; const W = wv || ww;
        const h = [x - W / 2, x + W / 2, LV.gSill + (t === 'wide' ? -0.15 : 0), LV.gHead];
        gH.push(h); gWin.push({ t, h, s });
      }
    }
    for (const [u0, u1] of clip(0, L, skipGround)) wallRun(F, 'char', u0, u1, 0, LV.beltY0, gH);
    for (const g of gWin) {
      const [ua, ub, ya, yb] = g.h;
      if (skipGround.some(([s0, s1]) => ua < s1 && ub > s0)) continue;
      if (g.t === 'door' || g.t === 'garage') {
        const r = 0.2;
        q(F, 'char', 'r', ua - 0.001, ua, ya, yb, -r, 0); q(F, 'char', 'l', ub, ub + 0.001, ya, yb, -r, 0); q(F, 'char', 'd', ua, ub, yb, yb + 0.001, -r, 0);
        if (g.t === 'garage') { // light-grey roll-up door with slat lines
          q(F, 'panel', 'n', ua, ub, ya, yb, -r, -r);
          for (let y = 0.3; y < yb - 0.1; y += 0.3) box(F, 'frame', ua, ub, y - 0.012, y + 0.012, -r, -r + 0.015, 'nu');
        } else { // white steel service door
          q(F, 'frame', 'n', ua, ub, ya, yb, -r, -r);
          box(F, 'dark', ua + (ub - ua) * 0.75, ua + (ub - ua) * 0.75 + 0.15, 1.0, 1.05, -r, -r + 0.05);
        }
        box(F, 'pre', ua - 0.15, ub + 0.15, yb, yb + 0.2, 0, 0.04, 'nlrd'); // precast lintel
      } else windowAt(F, 'char', ua, ub, ya, yb, { sashes: g.s, rail: g.t !== 'wide', transom: g.t === 'wide' ? 0 : 0, recess: 0.14 });
    }
    // belt (cream precast) with drip ledge — wraps the whole perimeter (corners closed by the overhang)
    box(F, 'pre', -0.08 - extendA, L + 0.08 + extendB, LV.beltY0, LV.beltY1 - 0.12, 0, 0.08, 'nud');
    box(F, 'pre', -0.16 - extendA, L + 0.16 + extendB, LV.beltY1 - 0.12, LV.beltY1, 0, 0.16, 'nud');
    box(F, 'pre', -0.1 - extendA, L + 0.1 + extendB, LV.beltY0 - 0.08, LV.beltY0, 0, 0.1, 'nud');
    // upper wall
    const ups = upperHoles(spec.upper || []);
    const holes = ups.map((o) => o.h);
    if (spec.oculus) { // drop the top-floor window at the oculus column
      const y = LV.levels[spec.oculus.floor];
      for (let i = holes.length - 1; i >= 0; i--) if (Math.abs((holes[i][0] + holes[i][1]) / 2 - spec.oculus.x) < 0.1 && Math.abs(holes[i][2] - (y + LV.sill)) < 0.01) { holes.splice(i, 1); ups.splice(i, 1); }
    }
    for (const [u0, u1] of clip(0, L, skipUpper)) wallRun(F, 'buff', u0, u1, LV.beltY1, LV.wallTop, holes);
    for (const o of ups) {
      const [ua, ub] = o.h;
      if (skipUpper.some(([s0, s1]) => ua < s1 && ub > s0)) continue;
      windowAt(F, 'buff', ...o.h, { sashes: o.s });
    }
    if (spec.oculus) oculus(F, spec.oculus.x, LV.levels[spec.oculus.floor] + LV.sill + LV.winH / 2 + 0.1, 0.48, 0);
    cornice(F, -extendA, L + extendB, 0);
    parapetInside(F, 0, L);
  }

  function cornice(F, u0, u1, w) {
    box(F, 'pre', u0 - 0.12, u1 + 0.12, LV.wallTop, LV.wallTop + 0.16, w, w + 0.12, 'nud');
    box(F, 'pre', u0 - 0.28, u1 + 0.28, LV.wallTop + 0.16, LV.cornTop, w - 0.32, w + 0.28, 'nud');
    // frieze course just under the cornice
    box(F, 'pre', u0 - 0.04, u1 + 0.04, LV.wallTop - 0.45, LV.wallTop - 0.3, w, w + 0.04, 'nud');
  }
  function parapetInside(F, u0, u1) { q(F, 'buff', 's', u0, u1, LV.roof, LV.wallTop + 0.16, -0.32, -0.32); }

  function oculus(F, u, y, r, w) {
    const seg = 20, N = [F.n[0], 0, F.n[1]];
    const P = (a, rr, ww) => F.L(u + Math.cos(a) * rr, y + Math.sin(a) * rr, ww);
    for (let k = 0; k < seg; k++) {
      const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2;
      B('glass').tri(F.L(u, y, w + 0.01), P(a0, r, w + 0.01), P(a1, r, w + 0.01), N, [0.25, 0.5], [0.25, 0.5], [0.25, 0.5]);
      // frame ring and precast surround
      const fr = (rin, rout, ww, k2) => { B(k2).tri(P(a0, rin, ww), P(a0, rout, ww), P(a1, rout, ww), N, [0, 0], [0, 0], [0, 0]); B(k2).tri(P(a0, rin, ww), P(a1, rout, ww), P(a1, rin, ww), N, [0, 0], [0, 0], [0, 0]); };
      fr(r - 0.07, r, w + 0.03, 'frame');
      fr(r, r + 0.18, w + 0.04, 'pre');
    }
    // cross mullion
    kit.fbox(F, B('frame'), u - 0.025, u + 0.025, y - r, y + r, w + 0.01, w + 0.035, 'n');
    kit.fbox(F, B('frame'), u - r, u + r, y - 0.025, y + 0.025, w + 0.01, w + 0.035, 'n');
  }

  // flat polygon (fan for convex, ShapeGeometry otherwise) at height y, facing up (or down)
  function flat(poly, y, k, down = false) {
    const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ShapeGeometry(shape); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position, idx = g.index.array, N = down ? [0, -1, 0] : [0, 1, 0];
    for (let i = 0; i < idx.length; i += 3) {
      const v = [idx[i], idx[i + 1], idx[i + 2]].map((j) => [pos.getX(j), y, pos.getZ(j)]);
      B(k).tri(v[0], v[1], v[2], N, [v[0][0], v[0][2]], [v[1][0], v[1][2]], [v[2][0], v[2][2]]);
    }
    g.dispose();
  }
  // vertical walls around a polygon (kit orientation) from y0 to y1
  function prismWalls(poly, y0, y1, k) {
    for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; if (len(sub(b, a)) < 0.01) continue; q(kit.frame(a, b), k, 'n', 0, len(sub(b, a)), y0, y1, 0, 0); }
  }
  const ccw = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s > 0 ? p.slice().reverse() : p.slice(); };

  // ---- corner bays (red brick, project 0.3 m, floors 2-6) -------------------------------------------------
  const BAY_D = 0.3;
  function cornerBay(eA, uA, eB, uB, winsA, winsB) {
    // eA ends at the corner (bay covers [uA, eA.L]); eB starts at the corner (bay covers [0, uB])
    const A1 = pt(eA, uA), A2 = pt(eA, uA, BAY_D), B1 = pt(eB, uB), B2 = pt(eB, uB, BAY_D);
    const Cc = lineX(A2, eA.t, B2, eB.t);
    const poly = [A1, A2, Cc, B2, B1];
    const y0 = LV.beltY1, y1 = LV.wallTop;
    const sides = [[A1, A2, null], [A2, Cc, winsA], [Cc, B2, winsB], [B2, B1, null]];
    for (const [a, b, wins] of sides) {
      const F = kit.frame(a, b), L = F.len;
      if (!wins) { q(F, 'red', 'n', 0, L, y0, y1, 0, 0); continue; }
      // window centre: middle of the front measured without the corner overlap
      const holes = [];
      LV.levels.forEach((y, fi) => {
        const t = wins[fi] || wins[wins.length - 1]; const [ww, s] = SPEC[t];
        const cx = wins === winsA ? (L - BAY_D * 0.4) / 2 : BAY_D * 0.4 + (L - BAY_D * 0.4) / 2;
        holes.push({ h: [cx - ww / 2, cx + ww / 2, y + LV.sill, y + LV.sill + LV.winH], s });
      });
      wallRun(F, 'red', 0, L, y0, y1, holes.map((o) => o.h));
      for (const o of holes) windowAt(F, 'red', ...o.h, { sashes: o.s, sill: false });
      // cream precast band at every floor (sill zone) + head band, slightly proud of the red brick
      for (const y of LV.levels) box(F, 'pre', -0.06, L + 0.06, y + 0.02, y + LV.sill, 0, 0.07, 'nud');
      box(F, 'pre', -0.06, L + 0.06, y0, y0 + 0.02 + 0.001, 0, 0.07, 'n');
      cornice(F, 0, L, 0);
      q(F, 'buff', 's', 0, L, LV.roof, LV.wallTop + 0.16, -0.32, -0.32);
    }
    flat(poly, y0, 'pre', true);
    return poly;
  }
  const eCol = E[6], eDav = E[7], eDoug = E[5];
  const fc = FACADES.columbus, fd = FACADES.davenport, fdo = FACADES.douglass;
  cornerBay(eDoug, fdo.bay[0], eCol, fc.bayNE[1], ['triple', 'single'], ['triple']);
  cornerBay(eCol, fc.bayW[0], eDav, fd.bay[1], ['triple'], ['triple']);

  // ---- facades --------------------------------------------------------------------------------------------
  const [t0, t1, tD] = fc.tower;
  facade(eCol, fc, { skipUpper: [[0, fc.bayNE[1]], [fc.bayW[0], eCol.L], [t0, t1]], skipGround: [[t0, t1]] });
  facade(eDav, fd, { skipUpper: [[0, fd.bay[1]]] });
  facade(eDoug, fdo, { skipUpper: [[fdo.bay[0], eDoug.L]] });
  facade(E[4], FACADES.courtN);
  facade(E[1], FACADES.courtS);
  facade(E[0], FACADES.southEnd);
  facade(E[2], FACADES.jogA);
  facade(E[3], FACADES.jogB);

  // ---- centre tower on Columbus Ave --------------------------------------------------------------------------
  const TW = t1 - t0, Ft = kit.frame(pt(eCol, t0, tD), pt(eCol, t1, tD)); // front frame, w = 0 at the tower face
  const BASE = 6.4, PANEL_TOP = 21.2, ent = fc.entrance, sf = fc.storefront;
  const u = (x) => x - t0; // Columbus u -> tower u
  {
    // returns (0.5 m deep sides) and back above the main roof
    const FL = kit.frame(pt(eCol, t0), pt(eCol, t0, tD)), FR = kit.frame(pt(eCol, t1, tD), pt(eCol, t1));
    q(FL, 'pre', 'n', 0, tD, 0, BASE, 0, 0); q(FR, 'pre', 'n', 0, tD, 0, BASE, 0, 0);
    q(FL, 'panel', 'n', 0, tD, BASE, PANEL_TOP, 0, 0); q(FR, 'panel', 'n', 0, tD, BASE, PANEL_TOP, 0, 0);
    const back = 2.6; // tower head extends back over the roof
    const FL2 = kit.frame(pt(eCol, t0, -back), pt(eCol, t0)), FR2 = kit.frame(pt(eCol, t1), pt(eCol, t1, -back));
    q(FL2, 'panel', 'n', 0, back, LV.roof, PANEL_TOP, 0, 0); q(FR2, 'panel', 'n', 0, back, LV.roof, PANEL_TOP, 0, 0);
    q(Ft, 'panel', 's', 0, TW, LV.roof, PANEL_TOP, -back - tD, -back - tD);
    q(Ft, 'roof', 'u', 0, TW, PANEL_TOP, PANEL_TOP + 0.6 - 0.05, -back - tD, 0);
    // cap cornice: 2 tiers + coping
    box(Ft, 'pre', -0.12, TW + 0.12, PANEL_TOP, PANEL_TOP + 0.22, -back - tD - 0.12, 0.12, 'nlrud');
    box(Ft, 'pre', -0.3, TW + 0.3, PANEL_TOP + 0.22, LV.towerTop, -back - tD - 0.3, 0.3, 'nlrud');
    box(Ft, 'pre', -0.05, TW + 0.05, 19.0, 19.15, 0, 0.05, 'nud'); // thin line under the tile frieze
  }
  // base (cream precast): storefront + entrance recess at ground, two double windows on floor 2
  const cx = TW / 2;
  const f2Holes = [[cx - 2.4 - 0.95, cx - 2.4 + 0.95], [cx + 2.4 - 0.95, cx + 2.4 + 0.95]].map(([a, b]) => [a, b, LV.levels[0] + LV.sill, LV.levels[0] + LV.sill + LV.winH]);
  const sfH = [u(sf[0]), u(sf[1]), 0, 3.0];
  wallRun(Ft, 'pre', 0, TW, 0, BASE, [sfH, ...f2Holes]);
  for (const h of f2Holes) windowAt(Ft, 'pre', ...h, { sashes: 2 });
  // storefront: flanking glazing (shallow) + walk-in lobby recess with glass doors
  const rx0 = u(ent.x0), rx1 = u(ent.x1), RD = ent.recess;
  for (const [a, b] of [[sfH[0], rx0], [rx1, sfH[1]]]) {
    q(Ft, 'pre', a === sfH[0] ? 'r' : 'l', a === sfH[0] ? a - 0.001 : b, a === sfH[0] ? a : b + 0.001, 0.15, 3.0, -0.15, 0);
    glassQuad(Ft, a, b, 0.45, 2.95, -0.15, true);
    box(Ft, 'dark', a, b, 0.15, 0.45, -0.15, -0.05, 'nu');
    for (let k = 0; k <= 2; k++) { const x = a + ((b - a) * k) / 2; box(Ft, 'dark', x - 0.04, x + 0.04, 0.45, 2.95, -0.15, -0.1, 'nlr'); }
    box(Ft, 'dark', a, b, 2.2, 2.26, -0.15, -0.1, 'nud');
  }
  q(Ft, 'pre', 'd', sfH[0], sfH[1], 3.0, 3.001, -0.15, 0);
  // recess: side walls, soffit, floor, back glass wall with 2 double doors
  q(Ft, 'pre', 'r', rx0 - 0.001, rx0, 0, 3.0, -RD, -0.15); q(Ft, 'pre', 'l', rx1, rx1 + 0.001, 0, 3.0, -RD, -0.15);
  q(Ft, 'pre', 'd', rx0, rx1, 3.0, 3.001, -RD, -0.15);
  q(Ft, 'pre', 'u', rx0, rx1, 0.149, 0.15, -RD, 0.6);
  glassQuad(Ft, rx0, rx1, 0.15, 3.0, -RD, true);
  for (const x of [rx0, rx0 + 1.0, (rx0 + rx1) / 2 - 0.9, (rx0 + rx1) / 2, (rx0 + rx1) / 2 + 0.9, rx1 - 1.0, rx1]) box(Ft, 'dark', x - 0.05, x + 0.05, 0.15, 3.0, -RD, -RD + 0.08, 'nlr');
  box(Ft, 'dark', rx0, rx1, 2.35, 2.45, -RD, -RD + 0.08, 'nud');
  box(Ft, 'dark', rx0, rx1, 0.15, 0.25, -RD, -RD + 0.08, 'nu');
  for (const x of [(rx0 + rx1) / 2 - 0.45, (rx0 + rx1) / 2 + 0.45]) box(Ft, 'frame', x - 0.15, x + 0.15, 1.0, 1.04, -RD + 0.08, -RD + 0.16); // push bars
  // canopy: thin flat metal canopy with fascia, on two slim rods to the wall
  const [c0, c1, cy, cd] = ent.canopy;
  box(Ft, 'dark', u(c0), u(c1), cy, cy + 0.18, 0, cd, 'nlrud');
  for (const x of [u(c0) + 0.3, u(c1) - 0.3]) box(Ft, 'dark', x - 0.025, x + 0.025, cy + 0.18, cy + 1.3, 0, 0.05, 'nlr');
  box(Ft, 'pre', -0.05, TW + 0.05, BASE - 0.25, BASE, 0, 0.08, 'nud'); // precast band at the top of the base
  // grey-panel shaft: 2 groups of 3 narrow lights on floors 3-6, red tile frieze
  const tHoles = [];
  for (const y of LV.levels.slice(1)) for (const g of [cx - 2.0, cx + 2.0]) for (const d of [-0.97, 0, 0.97]) tHoles.push([g + d - 0.375, g + d + 0.375, y + LV.sill, y + LV.sill + LV.winH]);
  wallRun(Ft, 'panel', 0, TW, BASE, PANEL_TOP, tHoles);
  for (const h of tHoles) windowAt(Ft, 'panel', ...h, { sashes: 1, recess: 0.1, sill: false });
  for (const y of LV.levels.slice(1)) box(Ft, 'panel', 0.6, TW - 0.6, y + LV.sill - 0.12, y + LV.sill, 0, 0.05, 'nud'); // panel sill ledge
  for (const g of [cx - 2.0, cx + 2.0]) for (const d of [-0.97, 0, 0.97]) {
    box(Ft, 'red', g + d - 0.31, g + d + 0.31, 19.45, 20.07, 0, 0.04, 'nlrud');
    setUV('red', 30, 0.01, 0.37); // uniform tile colour (sample one brick, no mortar pattern)
  }
  q(Ft, 'panel', 'd', 0, TW, BASE - 0.001, BASE, 0, 0); // never visible, keeps the box closed above the base band
  flat([pt(eCol, t0), pt(eCol, t0, tD), pt(eCol, t1, tD), pt(eCol, t1)], 0.151, 'pre');

  // ---- roofs, penthouse, rooftop units ---------------------------------------------------------------------
  flat(RING, LV.roof, 'roof');
  {
    const P = ccw(ROOFTOP.penthouse);
    prismWalls(P, LV.roof, LV.penthouse - 0.3, 'panel');
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; const F = kit.frame(a, b); box(F, 'pre', -0.1, F.len + 0.1, LV.penthouse - 0.3, LV.penthouse, -0.2, 0.1, 'nud'); }
    flat(P, LV.penthouse, 'roof');
    // louvre bands on the penthouse
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; const F = kit.frame(a, b); if (F.len < 6) continue; for (let y = 20.6; y < 22.6; y += 0.18) box(F, 'dark', 1.0, F.len - 1.0, y, y + 0.06, 0, 0.06, 'nu'); }
    for (const m of ROOFTOP.mech) { const p = ccw(m.p); prismWalls(p, LV.roof, m.h, 'panel'); flat(p, m.h, 'panel'); }
  }

  // ---- hedges along Columbus Ave, Davenport St and Douglass Park ------------------------------------------
  const hedgeColl = [];
  function hedge(e, u0, u1, d = 0.9, h = 1.05) {
    box(e.F, 'hedge', u0, u1, 0.15, h, 0.05, d, 'nlru');
    hedgeColl.push([pt(e, u0, 0.05), pt(e, u0, d), pt(e, u1, d), pt(e, u1, 0.05)]);
  }
  hedge(eCol, 0.4, 10.9); hedge(eCol, 15.1, t0 - 0.1); hedge(eCol, t1 + 0.1, 42.3);
  hedge(eDav, 0.4, 8.7); hedge(eDav, 12.1, 37.9);
  hedge(eDoug, 0.6, 18.8);

  // ---- flush: one mesh per material -----------------------------------------------------------------------
  const meshes = [];
  for (const [k, { mat, b, cast }] of Object.entries(M)) {
    if (!b.p.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat);
    m.name = 'davenport-b:' + k; m.castShadow = cast; m.receiveShadow = true;
    m.matrixAutoUpdate = false; m.updateMatrix();
    ctx.scene.add(m); meshes.push(m);
  }
  // night: lit panes warm, unlit dark; day: sky tint on every pane
  ctx.time.onChange((t) => {
    const n = t.night, day = [60, 72, 86], unlitN = [8, 9, 11], litN = [255, 205, 140];
    for (let c = 0; c < 3; c++) {
      emData[c] = Math.round(day[c] * (1 - n) + unlitN[c] * n);
      emData[4 + c] = Math.round(day[c] * (1 - n) + litN[c] * n);
    }
    emTex.needsUpdate = true;
  });

  // ---- colliders, label -----------------------------------------------------------------------------------
  // ground floor: footprint with the tower base and the walk-in entrance recess
  const groundRing = [];
  for (let i = 0; i < RING.length; i++) {
    groundRing.push(RING[i]);
    if (i === 6) {
      const pA = pt(eCol, t0), pB = pt(eCol, t1);
      groundRing.push(pA, pt(eCol, t0, tD), pt(eCol, ent.x0, tD), pt(eCol, ent.x0, tD - RD), pt(eCol, ent.x1, tD - RD), pt(eCol, ent.x1, tD), pt(eCol, t1, tD), pB);
    }
  }
  ctx.colliders.addPolygon(groundRing, 0, 3.0);
  ctx.colliders.addPolygon(RING, 3.0, LV.cornTop);
  ctx.colliders.addPolygon([pt(eCol, t0), pt(eCol, t0, tD), pt(eCol, t1, tD), pt(eCol, t1)], 3.0, LV.towerTop);
  ctx.colliders.addPolygon(ROOFTOP.penthouse, LV.roof, LV.penthouse);
  for (const p of hedgeColl) ctx.colliders.addPolygon(p, 0, 1.05);

  label(ctx, {
    name: 'Davenport Commons B', osmName: 'Davenport Commons B', zh: meta.zh, poly: RING,
    teleport: { x: 389.5, z: 137.5, yaw: (219 * Math.PI) / 180 },
  });
  return meshes;
}
