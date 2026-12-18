// Back Bay Fens gatehouses (Fenway edge, east of the MFA): two Olmsted-era Stony Brook conduit gatehouses.
//   STONY BROOK GATEHOUSE (w29619230, 125 The Fenway; now the Emerald Necklace Conservancy's Shattuck Visitor
//     Center): 15.0 x 11.4 m, random rough-faced ashlar of golden/orange/brown stone in red mortar over a grey
//     rock-faced granite water table, granite quoins, granite-framed low strip windows with red multi-light sash,
//     hipped roof (BPDA ridge 7.3 m) on a deep bell-cast eave with RED-painted scroll rafter tails, ball finials.
//     Door with granite block jambs near the east end of the SE face; Conservancy plaque; interpretive lecterns,
//     green drinking fountain and the maroon Emerald Necklace board in front.
//   FENS GATEHOUSE #1 ("newer Stony Brook gatehouse", w29650820): 18.8 x 10.9 m, same vocabulary, taller granite
//     base, two paired-window groups on each long side, door + 3 granite steps on the ENE end, hipped roof
//     (BPDA ridge 6.8 m), weathered brown scroll rafter tails, wood-shingle roof.
// Spec, measurements and sources: research/buildings/fens-gatehouses/spec.md
import { fenwayKit, edgeFrame, P3, cw, offsetPoly, yawTo } from './_kit/index.js';
import { gatehouseMaterials, ATLAS } from './_fens-gatehouses/mats.js';

export const meta = {
  name: 'Back Bay Fens gatehouses',
  zh: '后湾沼泽公园闸门房',
  region: 'fenway',
  sources: [
    'osm:w29650820', 'osm:w29619230', 'bpda:BOS-QRMXO-Z65VC-H7QF0', 'bpda:BOS-55FYL-SMSZ7-073N9',
    'commons:File:Stony Brook Gatehouse, Boston MA.jpg', 'commons:File:Stony Brook Gatehouse, July 2021.jpg',
    'commons:File:Newer Stony Brook Gatehouse, July 2021.jpg',
    'mapillary:1128649273271349', 'mapillary:997003229622667', 'mapillary:1738568586314961',
    'mapillary:1153762340697276', 'mapillary:180209133953678', 'mapillary:3020626021606773',
    'mapillary:885889021969908', 'mapillary:1484104412527949', 'mapillary:1461175509464288',
    'mapillary:1683540739123680', 'esri:world-imagery (reference only)', 'bpda:ortho-2023',
  ],
};
export const replaces = ['w29650820', 'w29619230'];

// ------------------------------------------------------------------ measured data (see spec.md)
// Edges a->b listed clockwise on the map (a = left end seen from outside), from the OSM outlines.
const SB = {
  slug: 'sb', poly: [[-269.0, -179.1], [-260.4, -191.4], [-269.7, -198.0], [-278.3, -185.7]],
  baseH: 0.6, wallTop: 3.9, ridgeY: 7.0, ov: 1.0, wood: 'fgRedWood', glass: 'fgGlassLit', roof: 'fgRoof', door: 'fgRedWood',
  // per edge (0 = SE face to the Fenway path, 1 = NE end, 2 = NW face to the river, 3 = SW end)
  open: [
    [{ t: 'door', u: 12.3, w: 1.1, h: 2.3, sill: 0.45, steps: 3, glassDoor: true }],
    [{ t: 'win', u: 6.6, n: 1, gw: 1.5, gh: 0.6, s: 2.3 }],
    [{ t: 'win', u: 3.8, n: 2, gw: 1.0, gh: 0.6, s: 2.3 }, { t: 'win', u: 10.4, n: 2, gw: 1.0, gh: 0.6, s: 2.3 }],
    [{ t: 'win', u: 5.5, n: 1, gw: 1.5, gh: 0.6, s: 2.3 }],
  ],
};
const GH1 = {
  slug: 'gh1', poly: [[-298.5, -162.8], [-281.6, -171.0], [-286.4, -180.8], [-303.2, -172.6]],
  baseH: 0.9, wallTop: 4.1, ridgeY: 7.2, ov: 0.85, wood: 'fgBrownWood', glass: 'fgGlass', roof: 'fgRoofWood', door: 'fgRedWood',
  // 0 = SSE face (path side), 1 = ENE end (door), 2 = NNW face (river), 3 = WSW end
  open: [
    [{ t: 'win', u: 5.9, n: 1, gw: 1.1, gh: 0.6, s: 2.75, grille: 1 }, { t: 'win', u: 11.8, n: 1, gw: 1.1, gh: 0.6, s: 2.75, grille: 1 }, { t: 'win', u: 14.5, n: 1, gw: 1.2, gh: 0.6, s: 2.75, grille: 1 }],
    [{ t: 'door', u: 5.7, w: 1.0, h: 2.3, sill: 0.55, steps: 3 }],
    [{ t: 'win', u: 4.2, n: 1, gw: 1.2, gh: 0.6, s: 2.75, grille: 1 }, { t: 'win', u: 6.9, n: 1, gw: 1.1, gh: 0.6, s: 2.75, grille: 1 }, { t: 'win', u: 12.8, n: 1, gw: 1.1, gh: 0.6, s: 2.75, grille: 1 }],
    [{ t: 'win', u: 5.4, n: 1, gw: 1.5, gh: 0.6, s: 2.75, grille: 1 }],
  ],
};

const J = 0.36;     // granite jamb width of window surrounds
const PIER = 0.5;   // granite pier between paired windows
const REV = 0.34;   // reveal depth (stone wall thickness to the sash)

export async function build(ctx) {
  const THREE = ctx.THREE;
  const K = fenwayKit(ctx);
  gatehouseMaterials(K);
  const B = K.builder();

  // -------------------------------------------------------------- helpers
  const quadE = (m, E, pts, n, uOff = 0) => {  // pts: 4 x [u, y, d] CCW seen from n side; uv = metres
    const P = pts.map(([u, y, d]) => P3(E, u, y, d));
    const uv = pts.map(([u, y]) => [uOff + u, y]);
    B.quad(m, P[0], P[1], P[2], P[3], uv[0], uv[1], uv[2], uv[3], n);
  };
  const nOut = (E) => [E.nx, 0, E.nz];
  const box = (m, E, u0, u1, y0, y1, d0, d1, o) => B.boxE(m, E, u0, u1, y0, y1, d0, d1, o);

  /** ashlar wall plane with rectangular holes [u0,u1,y0,y1] */
  function holedWall(m, E, L, y0, y1, holes, uOff) {
    const hs = holes.slice().sort((a, b) => a[0] - b[0]);
    const xs = [0, L];
    for (const h of hs) xs.push(Math.max(0, h[0]), Math.min(L, h[1]));
    const us = [...new Set(xs.map((v) => +v.toFixed(4)))].sort((a, b) => a - b);
    for (let i = 0; i < us.length - 1; i++) {
      const a = us[i], b = us[i + 1]; if (b - a < 1e-3) continue;
      const mid = (a + b) / 2, h = hs.find((q) => q[0] <= mid && q[1] >= mid);
      const spans = h ? [[y0, Math.max(y0, h[2])], [Math.min(y1, h[3]), y1]] : [[y0, y1]];
      for (const [ya, yb] of spans) if (yb - ya > 1e-3) quadE(m, E, [[a, ya, 0], [b, ya, 0], [b, yb, 0], [a, yb, 0]], nOut(E), uOff);
    }
  }

  /** window group: n lights of gw x gh, sill at s, in a granite surround with deep reveal and red sash */
  function windowGroup(G, E, o, holes) {
    const W = o.n * o.gw + (o.n - 1) * PIER + 2 * J, u0 = o.u - W / 2, u1 = o.u + W / 2;
    const yB = o.s - 0.3, yT = o.s + o.gh + 0.4;
    holes.push([u0, u1, yB, yT]);
    const g = 'fgGranite';
    // heavy granite sill (projecting, sloped weathering) and lintel, both running 0.2 m past the jambs
    box(g, E, u0 - 0.2, u1 + 0.2, yB, o.s - 0.08, -REV, 0.2);
    quadE(g, E, [[u0 - 0.2, o.s - 0.08, 0.2], [u1 + 0.2, o.s - 0.08, 0.2], [u1 + 0.2, o.s, -REV + 0.05], [u0 - 0.2, o.s, -REV + 0.05]], [E.nx, 1, E.nz]);
    box(g, E, u0 - 0.2, u1 + 0.2, o.s + o.gh, yT + 0.08, -REV, 0.12);
    let u = u0;
    for (let k = 0; k < o.n; k++) {
      const jw = k === 0 ? J : PIER;
      box(g, E, u, u + jw, o.s, o.s + o.gh, -REV, 0.08, { top: false, bottom: false }); // jamb / pier (reveal = end)
      u += jw;
      const a = u, b = u + o.gw;
      quadE(G.glass, E, [[a, o.s, -REV + 0.06], [b, o.s, -REV + 0.06], [b, o.s + o.gh, -REV + 0.06], [a, o.s + o.gh, -REV + 0.06]], nOut(E));
      // sash: frame + muntins (lights ~0.3 m square, 2 rows); GH#1: iron grille of vertical bars in front
      if (o.grille) {
        const nv = Math.round(o.gw / 0.11);
        for (let i = 1; i < nv; i++) { const x = a + (o.gw * i) / nv; box('fgGreen', E, x - 0.012, x + 0.012, o.s, o.s + o.gh, -0.2, -0.17, { top: false, bottom: false, back: false }); }
        for (const y of [o.s + 0.08, o.s + o.gh - 0.08]) box('fgGreen', E, a, b, y - 0.02, y + 0.02, -0.21, -0.16, { back: false });
      }
      const dF = -REV + 0.06, dB = -REV + 0.11, fw = 0.05, nb = Math.max(2, Math.round(o.gw / 0.3));
      const bar = (ua, ub, ya, yb) => box(G.wood, E, ua, ub, ya, yb, dF, dB, { bottom: false, back: false });
      bar(a, b, o.s, o.s + fw); bar(a, b, o.s + o.gh - fw, o.s + o.gh); bar(a, a + fw, o.s, o.s + o.gh); bar(b - fw, b, o.s, o.s + o.gh);
      bar(a, b, o.s + o.gh / 2 - 0.015, o.s + o.gh / 2 + 0.015);
      for (let i = 1; i < nb; i++) { const x = a + (o.gw * i) / nb; bar(x - 0.015, x + 0.015, o.s, o.s + o.gh); }
      u = b;
    }
    box(g, E, u, u1, o.s, o.s + o.gh, -REV, 0.08, { top: false, bottom: false });
  }

  /** door with alternating granite block jambs, lintel, threshold stone and granite steps */
  function door(G, E, o, holes, baseCuts, walk) {
    const a = o.u - o.w / 2, b = o.u + o.w / 2, yH = o.sill + o.h, g = 'fgGranite';
    holes.push([a - 0.75, b + 0.75, 0, yH + 0.42]);
    baseCuts.push([a - 0.75, b + 0.75]);
    // jamb blocks (alternating 0.75 / 0.45 m wide, 0.42 m courses), from the ground to the lintel
    let k = 0;
    for (let y = 0; y < yH - 0.01; y += 0.42, k++) {
      const y1 = Math.min(yH, y + 0.42) - 0.015, wL = k % 2 ? 0.45 : 0.75, wR = k % 2 ? 0.75 : 0.45;
      box(g, E, a - wL, a, y, y1, -REV, 0.05, { bottom: y === 0 ? false : true });
      box(g, E, b, b + wR, y, y1, -REV, 0.05, { bottom: y === 0 ? false : true });
      if (wL < 0.75) holedWallBits.push([E, a - 0.75, a - wL, y, y1 + 0.015]);
      if (wR < 0.75) holedWallBits.push([E, b + wR, b + 0.75, y, y1 + 0.015]);
    }
    box(g, E, a - 0.75, b + 0.75, yH, yH + 0.42, -REV, 0.08);                         // lintel
    box(g, E, a, b, 0, o.sill, -REV, 0.05, { bottom: false });                         // threshold stone
    // door leaf
    if (o.glassDoor) {
      quadE(G.glass, E, [[a + 0.12, o.sill + 0.12, -REV + 0.05], [b - 0.12, o.sill + 0.12, -REV + 0.05], [b - 0.12, yH - 0.12, -REV + 0.05], [a + 0.12, yH - 0.12, -REV + 0.05]], nOut(E));
      const f = (ua, ub, ya, yb) => box('fgGreen', E, ua, ub, ya, yb, -REV, -REV + 0.08, { back: false });
      f(a, b, o.sill, o.sill + 0.12); f(a, b, yH - 0.12, yH); f(a, a + 0.12, o.sill, yH); f(b - 0.12, b, o.sill, yH);
      f(a, b, o.sill + 0.95, o.sill + 1.05);
      // vertical "VISITOR CENTER" sign on the left jamb (Commons 2021 photo)
      const [u0, v0, u1, v1] = ATLAS.vert;
      const P = [[a - 0.5, 1.0, 0.06], [a - 0.3, 1.0, 0.06], [a - 0.3, 2.6, 0.06], [a - 0.5, 2.6, 0.06]].map(([u, y, d]) => P3(E, u, y, d));
      B.quad('fgSign', P[0], P[1], P[2], P[3], [u0, v0], [u1, v0], [u1, v1], [u0, v1], nOut(E));
    } else {
      quadE(G.door, E, [[a, o.sill, -REV + 0.04], [b, o.sill, -REV + 0.04], [b, yH, -REV + 0.04], [a, yH, -REV + 0.04]], nOut(E));
      for (const [ya, yb] of [[o.sill + 0.2, o.sill + 1.0], [o.sill + 1.2, yH - 0.2]]) {         // raised panels
        box(G.door, E, a + 0.12, o.u - 0.06, ya, yb, -REV + 0.04, -REV + 0.08, { back: false });
        box(G.door, E, o.u + 0.06, b - 0.12, ya, yb, -REV + 0.04, -REV + 0.08, { back: false });
      }
    }
    // granite steps (risers = sill / steps, treads 0.32 m)
    const n = o.steps, r = o.sill / n, tr = 0.32, sw0 = a - 0.45, sw1 = b + 0.45;
    for (let i = 0; i < n; i++) {
      const d1 = (n - i) * tr, y1 = (i + 1) * r;
      box(g, E, sw0, sw1, 0, y1, 0.05, 0.05 + d1, { bottom: false });
      const ring = [[sw0, 0.05], [sw1, 0.05], [sw1, 0.05 + d1], [sw0, 0.05 + d1]].map(([u, d]) => { const p = P3(E, u, 0, d); return [p[0], p[2]]; });
      walk.push([ring, y1]);
    }
  }
  let holedWallBits = [];

  /** quoins at both ends of an edge: alternating long/short rock-faced blocks */
  function quoins(E, L, y0, y1, parity) {
    let k = 0;
    for (let y = y0; y < y1 - 0.05; y += 0.42, k++) {
      const yt = Math.min(y1, y + 0.42) - 0.02;
      const lA = (k + parity) % 2 ? 0.5 : 0.9, lB = (k + parity + 1) % 2 ? 0.5 : 0.9;
      box('fgGranite', E, -0.02, lA, y, yt, 0, 0.02);
      box('fgGranite', E, L - lB, L + 0.02, y, yt, 0, 0.02);
      // rock-faced pillow on each quoin (irregular projection)
      const pr = 0.035 + ((k * 7 + parity * 3) % 5) * 0.008;
      box('fgGranite', E, 0.04, lA - 0.05, y + 0.05, yt - 0.05, 0.02, pr, { bottom: false });
      box('fgGranite', E, L - lB + 0.05, L - 0.04, y + 0.05, yt - 0.05, 0.02, 0.07 - pr + 0.02, { bottom: false });
    }
  }

  /** hipped roof on a bell-cast eave with soffit, fascia and scroll rafter tails */
  function roof(G, ring0) {
    const pts = cw(ring0);
    const Ls = pts.map((p, i) => Math.hypot(pts[(i + 1) % 4][0] - p[0], pts[(i + 1) % 4][1] - p[1]));
    const hz = Math.min((Ls[0] + Ls[2]) / 2, (Ls[1] + Ls[3]) / 2) / 2;
    const ov = G.ov, tanP = (G.ridgeY - 0.3 - G.wallTop) / hz, tanK = tanP * 0.5;
    const yT = (s) => G.wallTop + 0.3 + (s >= 0 ? s * tanP : s * tanK);
    const yS = (s) => yT(s) - 0.14;
    const R = (s) => offsetPoly(pts, -s);
    const levels = [-ov, -ov * 0.45, 0, hz * 0.5, hz];
    const rings = levels.map(R);
    const slope = (i) => { const E = edgeFrame(pts[i], pts[(i + 1) % 4]); return E; };
    for (let j = 0; j < levels.length - 1; j++) {
      const A = rings[j], C = rings[j + 1], ya = yT(levels[j]), yc = yT(levels[j + 1]);
      for (let i = 0; i < 4; i++) {
        const E = slope(i), i1 = (i + 1) % 4;
        const p0 = [A[i][0], ya, A[i][1]], p1 = [A[i1][0], ya, A[i1][1]], p2 = [C[i1][0], yc, C[i1][1]], p3 = [C[i][0], yc, C[i][1]];
        const uv = (p, s) => [(p[0] - E.ax) * E.tx + (p[2] - E.az) * E.tz, s];
        const sl0 = levels[j] * 1.1, sl1 = levels[j + 1] * 1.1;
        const up = [E.nx * 0.5, 1, E.nz * 0.5];
        if (Math.hypot(p2[0] - p3[0], p2[2] - p3[2]) < 0.02) B.tri(G.roof, p0, p1, p2, uv(p0, sl0), uv(p1, sl0), uv(p2, sl1), up);
        else B.quad(G.roof, p0, p1, p2, p3, uv(p0, sl0), uv(p1, sl0), uv(p2, sl1), uv(p3, sl1), up);
        if (levels[j] < 0) { // soffit (underside of the overhang)
          const ys0 = yS(levels[j]), ys1 = yS(levels[j + 1]);
          B.quad(G.wood, [A[i][0], ys0, A[i][1]], [A[i1][0], ys0, A[i1][1]], [C[i1][0], ys1, C[i1][1]], [C[i][0], ys1, C[i][1]], uv(p0, sl0), uv(p1, sl0), uv(p2, sl1), uv(p3, sl1), [0, -1, 0]);
        }
      }
    }
    // fascia board around the eave edge
    const A = rings[0];
    for (let i = 0; i < 4; i++) {
      const i1 = (i + 1) % 4, E = edgeFrame(A[i], A[i1]), y0 = yS(-ov) + 0.04, y1 = yT(-ov) + 0.02;
      B.quad(G.wood, [A[i][0], y0, A[i][1]], [A[i1][0], y0, A[i1][1]], [A[i1][0], y1, A[i1][1]], [A[i][0], y1, A[i][1]], [0, y0], [E.L, y0], [E.L, y1], [0, y1], [E.nx, 0, E.nz]);
    }
    // hip ridges: a thin raised board from each corner to the ridge
    const top = rings[rings.length - 1];
    for (let i = 0; i < 4; i++) {
      const p = [A[i][0], yT(-ov) + 0.04, A[i][1]], q = [top[i][0], yT(hz) + 0.04, top[i][1]];
      const dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz), sx = -dz / l * 0.07, sz = dx / l * 0.07;
      B.quad(G.roof, [p[0] - sx, p[1] - 0.04, p[2] - sz], [p[0] + sx, p[1] - 0.04, p[2] + sz], [q[0] + sx, q[1] - 0.04, q[2] + sz], [q[0] - sx, q[1] - 0.04, q[2] - sz], [0, 0], [0.14, 0], [0.14, l], [0, l], [0, 1, 0]);
      B.quad(G.roof, [p[0] - sx, p[1] - 0.04, p[2] - sz], [q[0] - sx, q[1] - 0.04, q[2] - sz], [q[0], q[1] + 0.03, q[2]], [p[0], p[1] + 0.03, p[2]], [0, 0], [l, 0], [l, 0.1], [0, 0.1], [-sx, 0.5, -sz]);
      B.quad(G.roof, [p[0] + sx, p[1] - 0.04, p[2] + sz], [p[0], p[1] + 0.03, p[2]], [q[0], q[1] + 0.03, q[2]], [q[0] + sx, q[1] - 0.04, q[2] + sz], [0, 0], [0, 0.1], [l, 0.1], [l, 0], [sx, 0.5, sz]);
    }
    // ridge board + ball finials at both ridge ends
    const r0 = top[0], r1 = top.reduce((m, p) => (Math.hypot(p[0] - r0[0], p[1] - r0[1]) > Math.hypot(m[0] - r0[0], m[1] - r0[1]) ? p : m), r0);
    {
      const yr = yT(hz), dx = r1[0] - r0[0], dz = r1[1] - r0[1], l = Math.hypot(dx, dz) || 1, cx = (r0[0] + r1[0]) / 2, cz = (r0[1] + r1[1]) / 2;
      B.box(G.roof, cx, cz, 0.18, l + 0.1, yr - 0.03, yr + 0.07, Math.atan2(dx, dz));
      for (const p of [r0, r1]) {
        B.cyl(G.wood, p[0], p[1], yr + 0.05, yr + 0.22, 0.05, 0.05, 8, false);
        B.lathe(G.wood, p[0], p[1], [[0.001, yr + 0.2], [0.09, yr + 0.24], [0.13, yr + 0.33], [0.09, yr + 0.43], [0.001, yr + 0.47]], 10);
      }
    }
    // scroll rafter tails under the overhang (spacing ~0.4 m)
    const prof = [[0, 0], [ov - 0.02, 0], [ov - 0.02, -0.12], [ov - 0.06, -0.25], [ov - 0.15, -0.31], [ov - 0.27, -0.27], [ov - 0.38, -0.19], [0, -0.17]];
    const tri2 = THREE.ShapeUtils.triangulateShape(prof.map(([x, y]) => new THREE.Vector2(x, y)), []);
    for (let i = 0; i < 4; i++) {
      const E = edgeFrame(pts[i], pts[(i + 1) % 4]);
      const n = Math.floor((E.L - 0.3) / 0.32), st = (E.L - n * 0.32) / 2;
      for (let k = 0; k <= n; k++) {
        const u = st + k * 0.32, hw = 0.045;
        const W = (d, y, s) => P3(E, u + s * hw, yS(-d) + y, d);
        for (const s of [-1, 1]) for (const t of tri2) {
          const [a, b, c] = t.map((ix) => prof[ix]);
          B.tri(G.wood, W(a[0], a[1], s), W(b[0], b[1], s), W(c[0], c[1], s), [a[0], a[1]], [b[0], b[1]], [c[0], c[1]], [E.tx * s, 0, E.tz * s]);
        }
        for (let j = 0; j < prof.length; j++) {
          const a = prof[j], b = prof[(j + 1) % prof.length];
          if (j === 0) continue; // top edge hidden by soffit
          const nx = -(b[1] - a[1]), ny = b[0] - a[0]; // outward normal of the (clockwise) profile edge
          const hint = [E.nx * nx, ny, E.nz * nx];
          B.quad(G.wood, W(a[0], a[1], -1), W(b[0], b[1], -1), W(b[0], b[1], 1), W(a[0], a[1], 1), [0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1], hint);
        }
      }
    }
    return { yEave: yS(-ov) };
  }

  // -------------------------------------------------------------- one gatehouse
  const walk = [];
  function gatehouse(G) {
    const pts = G.poly;
    let uOff = 0;
    for (let i = 0; i < 4; i++) {
      const E = edgeFrame(pts[i], pts[(i + 1) % 4]), L = E.L;
      const holes = [], baseCuts = [];
      holedWallBits = [];
      for (const o of G.open[i]) (o.t === 'door' ? door(G, E, o, holes, baseCuts, walk) : windowGroup(G, E, o, holes));
      // granite water table (projects 6 cm, chamfered top), interrupted at doors
      const segs = []; let u = -0.06;
      for (const [c0, c1] of baseCuts.sort((a, b) => a[0] - b[0])) { segs.push([u, c0]); u = c1; }
      segs.push([u, L + 0.06]);
      for (const [s0, s1] of segs) {
        if (s1 - s0 < 0.01) continue;
        box('fgGranite', E, s0, s1, 0, G.baseH, 0, 0.06, { top: false, bottom: false, ends: s0 > 0 || s1 < L });
        const a0 = Math.max(0, s0), a1 = Math.min(L, s1);
        quadE('fgGranite', E, [[s0, G.baseH, 0.06], [s1, G.baseH, 0.06], [a1, G.baseH + 0.07, 0], [a0, G.baseH + 0.07, 0]], [E.nx, 1, E.nz]);
      }
      // ashlar wall (up into the soffit), with openings; door jamb bits that the short blocks leave uncovered
      const wallTopHidden = G.wallTop + 0.22;
      const wallHoles = holes.map((h) => [h[0], h[1], Math.max(h[2], G.baseH), h[3]]);
      holedWall('fgAshlar', E, L, G.baseH, wallTopHidden, wallHoles, uOff);
      for (const [EE, ua, ub, ya, yb] of holedWallBits) {
        if (ya < G.baseH) box('fgGranite', EE, ua, ub, ya, Math.min(yb, G.baseH), 0, 0.06, { bottom: false, ends: false });
        const y0 = Math.max(ya, G.baseH); if (yb <= y0) continue;
        quadE('fgAshlar', EE, [[ua, y0, 0], [ub, y0, 0], [ub, yb, 0], [ua, yb, 0]], nOut(EE), uOff);
      }
      quoins(E, L, G.baseH + 0.07, G.wallTop + 0.1, i % 2);
      uOff += L;
    }
    const rf = roof(G, pts);
    // gravel drip strip around the base (Commons 2012 / 2021 photos)
    B.flat('fgGravel', offsetPoly(cw(pts), 0.7), 0.025, [offsetPoly(cw(pts), 0.02)]);
    K.collide(pts, 0, G.ridgeY);
    return rf;
  }

  gatehouse(SB);
  gatehouse(GH1);

  // -------------------------------------------------------------- site furniture in front of the visitor center
  {
    const E = edgeFrame(SB.poly[0], SB.poly[1]);   // SE face of the Stony Brook Gatehouse
    // Conservancy plaque on the wall (2026 Mapillary 1128649273271349), centred u = 6.3
    const [u0, v0, u1, v1] = ATLAS.plaque;
    {
      const a = 5.75, b = 6.85, y0 = 2.05, y1 = 2.6;
      box('fgGreen', E, a - 0.04, b + 0.04, y0 - 0.04, y1 + 0.04, 0, 0.04);
      const P = [[a, y0, 0.045], [b, y0, 0.045], [b, y1, 0.045], [a, y1, 0.045]].map(([u, y, d]) => P3(E, u, y, d));
      B.quad('fgSign', P[0], P[1], P[2], P[3], [u0, v0], [u1, v0], [u1, v1], [u0, v1], nOut(E));
    }
    // two green interpretive lecterns + drinking fountain, ~4 m out from the wall beside the path
    const lectern = (u, d) => {
      for (const s of [-0.45, 0.45]) box('fgGreen', E, u + s - 0.04, u + s + 0.04, 0, 0.85, d - 0.04, d + 0.04);
      // tilted panel 1.1 x 0.7, facing outward/up (tilt 35 deg)
      const c = Math.cos(0.61), sn = Math.sin(0.61), yb = 0.8, hd = 0.7;
      const pA = [u - 0.55, yb, d + hd / 2 * c], pB = [u + 0.55, yb, d + hd / 2 * c], pC = [u + 0.55, yb + hd * sn, d - hd / 2 * c], pD = [u - 0.55, yb + hd * sn, d - hd / 2 * c];
      const [a0, b0, a1, b1] = ATLAS.panel;
      const P = [pA, pB, pC, pD].map(([uu, y, dd]) => P3(E, uu, y + 0.03, dd));
      B.quad('fgSign', P[0], P[1], P[2], P[3], [a0, b0], [a1, b0], [a1, b1], [a0, b1], [E.nx * c, sn, E.nz * c]);
      const Q = [pA, pB, pC, pD].map(([uu, y, dd]) => P3(E, uu, y, dd));
      B.quad('fgGreen', Q[1], Q[0], Q[3], Q[2], [0, 0], [1, 0], [1, 1], [0, 1], [-E.nx * c, -sn, -E.nz * c]);
      box('fgGreen', E, u - 0.58, u + 0.58, yb - 0.04, yb + 0.02, d - 0.3, d + 0.32);
    };
    lectern(2.6, 4.4); lectern(4.0, 4.4);
    { const p = P3(E, 5.1, 0, 4.4); B.cyl('fgGreen', p[0], p[2], 0, 0.95, 0.15, 0.13, 10); B.cyl('fgGreen', p[0], p[2], 0.95, 1.05, 0.2, 0.2, 10); B.cyl('fgGranite', p[0], p[2], 0, 0.06, 0.32, 0.32, 10); }
    // maroon Emerald Necklace info board (OSM tourism=information at (-254.8,-185.5)), facing the path
    {
      const x = -254.8, z = -185.5, rot = Math.atan2(1, 0.35); // local +z towards ESE
      const F = { ax: x, az: z, tx: Math.cos(rot), tz: -Math.sin(rot), nx: Math.sin(rot), nz: Math.cos(rot) };
      for (const s of [-0.62, 0.62]) box('fgGreen', F, s - 0.05, s + 0.05, 0, 2.05, -0.05, 0.05);
      box('fgGreen', F, -0.62, 0.62, 0.6, 2.0, -0.04, 0.02);
      const [a0, b0, a1, b1] = ATLAS.board;
      const P = [[-0.57, 0.65, 0.03], [0.57, 0.65, 0.03], [0.57, 1.95, 0.03], [-0.57, 1.95, 0.03]].map(([u, y, d]) => P3(F, u, y, d));
      B.quad('fgSign', P[0], P[1], P[2], P[3], [a0, b0], [a1, b0], [a1, b1], [a0, b1], [F.nx, 0, F.nz]);
    }
  }

  K.flush(B, 'fens-gatehouses', { maxDraws: 12, maxTris: 40000 });
  for (const [ring, y] of walk) ctx.walkable.addFlat(ring, y);

  // -------------------------------------------------------------- labels
  const cSB = [-269.35, -188.55], cGH = [-292.4, -171.8];
  {
    const E = edgeFrame(SB.poly[0], SB.poly[1]);
    const d = P3(E, 12.3, 0, 0), tp = P3(E, 9.0, 0, 13.0);
    K.label({
      name: meta.name, zh: meta.zh, x: (cSB[0] + cGH[0]) / 2, z: (cSB[1] + cGH[1]) / 2, radius: 22,
      teleport: { x: tp[0], z: tp[2], yaw: yawTo(tp[0], tp[2], d[0], d[2]) },
    });
  }
  ctx.labels.add({ name: 'Stony Brook Gatehouse (Shattuck Visitor Center)', zh: '石溪闸门房（沙特克游客中心）', poly: SB.poly, kind: 'building', priority: 3 });
  ctx.labels.add({ name: 'Fens Gatehouse #1', zh: '芬威闸门房一号', poly: GH1.poly, kind: 'building', priority: 3 });
}
