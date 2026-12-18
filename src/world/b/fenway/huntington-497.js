// 491–497 Huntington Avenue (north side of Huntington Ave at Museum Road, opposite the Museum of Fine Arts stop).
// Two attached early-20th-century 6-level apartment houses on one OSM outline (r63753, "apartments", addr 491):
//   EAST (491, corner of Museum Rd): red brick over a limestone ground storey, canted bays, iron balconies in the
//        recesses, limestone belt course + lintels, ROUND CORNER TOWER on the acute Huntington/Museum Rd corner,
//        glazed entrance vestibule with a barrel canopy on Museum Rd, arched entrance on Huntington, fire escape.
//   WEST (497): buff brick over a rusticated light-stone basement + raised ground storey, four projecting bays
//        crowned by slate mini-mansard hoods with chimneys, gabled centre entrance, iron balconies, flat-fronted
//        east half with cornice, fire escapes on the SW end wall; common red brick on the side / rear walls.
// Massing: BPDA BOS-I1AUS-N517C-ZISGV (= BOS-OIE9Z-4QBTH-4EED6, duplicate release): roofs 18.2 m (west) /
// 18.9 m (east), front parapet / hoods 19.4-19.7 m, elevator penthouse with pyramid roof to 24.7 m.
// Spec + measurements + sources: research/buildings/huntington-497/spec.md, facade-spec.json.
import { fenwayKit, yawTo } from './_kit/index.js';
import { Kit, footprintEdges } from '../../lib/facadeKit.js';
import * as S from './_huntington-497/specs.js';

export const meta = {
  name: '491–497 Huntington Avenue',
  zh: '亨廷顿大道491–497号',
  region: 'fenway',
  sources: [
    'bpda:BOS-I1AUS-N517C-ZISGV', 'bpda:BOS-OIE9Z-4QBTH-4EED6', 'osm:r63753',
    'mapillary:1314644193792414', 'mapillary:128667722554503', 'mapillary:1136895105719983',
    'mapillary:4698510720473296', 'mapillary:424960108590492', 'mapillary:4583258581921302',
    'mapillary:2595224630982170', 'mapillary:1132006042636854', 'mapillary:2195346661055780',
    'mapillary:1828910095023154', 'mapillary:1373841446327465', 'mapillary:1528888591692043',
    'mapillary:2230642850759604', 'mapillary:1472698473798015', 'esri:world-imagery (reference only)',
  ],
};
export const replaces = ['r63753'];

const { C, EAST, WEST } = S;

export async function build(ctx) {
  const THREE = ctx.THREE;
  const K = fenwayKit(ctx);
  const kit = new Kit(ctx, { seed: 'huntington-497' });
  const bk = {
    trim: kit.bucket('trim', C.LIME, 'limestone'),
    dark: kit.bucket('frame', C.DARK),
    roof: kit.bucket('roof', C.SLATE),
    buff: kit.bucket('wall', C.BUFF, 'brick'),
    red: kit.bucket('wall', C.RED, 'brick'),
    glass: kit.bucket('glassLit', C.GLASS),
    globe: kit.bucket('glassLit', C.GLOBE),
  };

  // ---------------------------------------------------------------- small geometry helpers
  const P2 = (F, u, w) => { const p = F.L(u, 0, w); return [p[0], p[2]]; };
  const fac = (F, u0, u1, w, spec, y0, y1) => kit.facade(P2(F, u0, w), P2(F, u1, w), spec, { y0, y1 });
  const facAB = (a, b, spec, y0, y1) => kit.facade(a, b, spec, { y0, y1 });
  const nW = (F, nt, ny, nn) => { const x = F.t[0] * nt + F.n[0] * nn, z = F.t[1] * nt + F.n[1] * nn, l = Math.hypot(x, ny, z) || 1; return [x / l, ny / l, z / l]; };
  /** quad in facade frame: pts = 4 x [u, y, w]; nLocal = [along t, up, along n] */
  const quadL = (b, F, pts, nl) => {
    const P = pts.map(([u, y, w]) => F.L(u, y, w)), n = nW(F, ...nl);
    const uv = pts.map(([u, y, w]) => [u + w, y]);
    b.tri(P[0], P[1], P[2], n, uv[0], uv[1], uv[2]); b.tri(P[0], P[2], P[3], n, uv[0], uv[2], uv[3]);
  };
  const triL = (b, F, pts, nl) => {
    const P = pts.map(([u, y, w]) => F.L(u, y, w)), n = nW(F, ...nl);
    b.tri(P[0], P[1], P[2], n, [0, 0], [1, 0], [0, 1]);
  };
  /** horizontal polygon (optionally with holes), facing up (or down) */
  const flat = (b, ring, y, holes = [], up = true) => {
    const V = (r) => r.map(([x, z]) => new THREE.Vector2(x, z));
    const tris = THREE.ShapeUtils.triangulateShape(V(ring), holes.map(V));
    const all = [...ring, ...holes.flat()];
    for (const [i, j, k] of tris) {
      const a = all[i], c = all[j], d = all[k];
      b.tri([a[0], y, a[1]], [c[0], y, c[1]], [d[0], y, d[1]], [0, up ? 1 : -1, 0], [a[0], a[1]], [c[0], c[1]], [d[0], d[1]]);
    }
  };
  /** vertical walls of a closed ring (outward) + top */
  const prism = (b, ring, y0, y1, { top = b, bottom = null } = {}) => {
    for (const e of footprintEdges(ring)) { const F = kit.frame(e.a, e.b); kit.quad(F, b, 'n', 0, F.len, y0, y1, 0, 0); }
    if (top) flat(top, ring, y1);
    if (bottom) flat(bottom, ring, y0, [], false);
  };
  const boxRing = (x, z, w, d, rot) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]);
  };
  const ringL = (F, uw) => uw.map(([u, w]) => P2(F, u, w));

  // iron balcony / fire-escape platform: slab + railing (front & sides), in facade frame
  const balcony = (F, u0, u1, y, d, { rail = 0.95 } = {}) => {
    kit.fbox(F, bk.dark, u0, u1, y - 0.07, y, 0, d, 'nlrud');
    kit.fbox(F, bk.dark, u0, u1, y + rail - 0.05, y + rail, d - 0.05, d, 'nlrud');
    kit.fbox(F, bk.dark, u0, u0 + 0.05, y + rail - 0.05, y + rail, 0, d, 'nlud');
    kit.fbox(F, bk.dark, u1 - 0.05, u1, y + rail - 0.05, y + rail, 0, d, 'nrud');
    const n = Math.max(2, Math.round((u1 - u0) / 0.22));
    for (let k = 0; k <= n; k++) { const u = u0 + ((u1 - u0) * k) / n; kit.fbox(F, bk.dark, u - 0.012, u + 0.012, y, y + rail, d - 0.03, d - 0.01, 'ns'); }
    const m = Math.max(1, Math.round(d / 0.22));
    for (let k = 1; k < m; k++) { const w = (d * k) / m; kit.fbox(F, bk.dark, u0, u0 + 0.02, y, y + rail, w - 0.012, w + 0.012, 'lr'); kit.fbox(F, bk.dark, u1 - 0.02, u1, y, y + rail, w - 0.012, w + 0.012, 'lr'); }
  };
  // fire escape: platforms at the given floor levels + alternating stairs + drop ladder
  const fireEscape = (F, u0, u1, levels, d) => {
    levels.forEach((y, k) => {
      balcony(F, u0, u1, y, d);
      if (k > 0) {
        const y0 = levels[k - 1], L = (u1 - u0) * 0.62, ua = k % 2 ? u0 + 0.1 : u1 - 0.1, ub = k % 2 ? ua + L : ua - L;
        quadL(bk.dark, F, [[ua, y0, d - 0.65], [ua, y0, d - 0.1], [ub, y, d - 0.1], [ub, y, d - 0.65]], [0, 1, 0]);
        quadL(bk.dark, F, [[ua, y0, d - 0.65], [ub, y, d - 0.65], [ub, y, d - 0.1], [ua, y0, d - 0.1]], [0, -1, 0]);
      }
    });
    const ul = u1 - 0.55; // drop ladder below the lowest platform
    kit.fbox(F, bk.dark, ul, ul + 0.04, levels[0] - 2.6, levels[0], d - 0.2, d - 0.16, 'nlr');
    kit.fbox(F, bk.dark, ul + 0.4, ul + 0.44, levels[0] - 2.6, levels[0], d - 0.2, d - 0.16, 'nlr');
    for (let y = levels[0] - 2.4; y < levels[0]; y += 0.3) kit.fbox(F, bk.dark, ul, ul + 0.44, y, y + 0.03, d - 0.2, d - 0.16, 'nu');
  };

  let fence = null;   // set below (iron fence helper)
  // ---------------------------------------------------------------- frames
  const F0 = kit.frame(S.A0, S.B0);      // Huntington front
  const F1 = kit.frame(S.B0, S.B1);      // Museum Rd front
  const F7 = kit.frame(S.A7, S.A0);      // SW end wall (Huntington / MFA garage drive)

  // ---------------------------------------------------------------- round corner tower (east corner)
  const T = S.TOWER;
  const half = Math.acos(-(F0.t[0] * F1.t[0] + F0.t[1] * F1.t[1])) / 2;           // half of the ~60 deg corner angle
  const bis = [-F0.t[0] + F1.t[0], -F0.t[1] + F1.t[1]]; { const l = Math.hypot(...bis); bis[0] /= l; bis[1] /= l; }
  const dIn = T.R - T.bulge, dist = dIn / Math.sin(half);
  const TC = [S.B0[0] + bis[0] * dist, S.B0[1] + bis[1] * dist];
  const foot = dist * Math.cos(half), hc = Math.sqrt(T.R * T.R - dIn * dIn), cut = foot + hc;  // tangent cut from corner
  const U0END = F0.len - cut, U1START = cut;
  {
    const pA = P2(F0, U0END, 0), pB = P2(F1, U1START, 0);
    const th0 = Math.atan2(pA[1] - TC[1], pA[0] - TC[0]), th1 = Math.atan2(pB[1] - TC[1], pB[0] - TC[0]);
    const thTip = Math.atan2(-bis[1], -bis[0]);
    let dth = th1 - th0; while (dth <= -Math.PI) dth += 2 * Math.PI; while (dth > Math.PI) dth -= 2 * Math.PI;
    const angDiff = (a, b) => { let x = a - b; while (x <= -Math.PI) x += 2 * Math.PI; while (x > Math.PI) x -= 2 * Math.PI; return Math.abs(x); };
    if (angDiff(th0 + dth / 2, thTip) > Math.PI / 2) dth = dth > 0 ? dth - 2 * Math.PI : dth + 2 * Math.PI;
    const pts = [];
    for (let i = 0; i <= T.facets; i++) { const a = th0 + (dth * i) / T.facets; pts.push([TC[0] + Math.cos(a) * T.R, TC[1] + Math.sin(a) * T.R]); }
    for (let i = 0; i < T.facets; i++) {
      let a = pts[i], b = pts[i + 1];
      const tx = b[0] - a[0], tz = b[1] - a[1], mx = (a[0] + b[0]) / 2 - TC[0], mz = (a[1] + b[1]) / 2 - TC[1];
      if (-tz * mx + tx * mz < 0) [a, b] = [b, a];
      const W = Math.hypot(tx, tz), win = i % 2 === 1;
      facAB(a, b, S.eastGround(W, win ? 1 : 0, { ...S.WIN_E_G, w: 0.85 }), 0, EAST.G);
      facAB(a, b, S.eastUpper(W, win ? 1 : 0, { ...S.WIN_E, w: 0.85 }), EAST.G, EAST.TOP);
    }
    flat(bk.roof, [...pts, TC], EAST.TOP + 0.02);
    ctx.colliders.addCircle(TC[0], TC[1], T.R, 0, EAST.TOP + EAST.PAR);
  }

  // ---------------------------------------------------------------- east house (red brick) street fronts
  const redBay = (F, u0, u1, extra = {}) => {
    const d = S.BAY_D, W = u1 - u0, fw = W - 2 * d;
    fac(F, u0, u1, 0, S.eastGround(W, 2), 0, EAST.G);                                    // limestone ground storey
    const sides = Math.hypot(d, d);                                                         // 45-degree canted sides
    kit.facade(P2(F, u0, 0), P2(F, u0 + d, d), S.eastUpper(sides, 1, S.WIN_E_SIDE), { y0: EAST.G, y1: EAST.TOP });
    kit.facade(P2(F, u0 + d, d), P2(F, u1 - d, d), S.eastUpper(fw, 1, S.WIN_E_PAIR), { y0: EAST.G, y1: EAST.TOP });
    kit.facade(P2(F, u1 - d, d), P2(F, u1, 0), S.eastUpper(sides, 1, S.WIN_E_SIDE), { y0: EAST.G, y1: EAST.TOP });
    const ring = ringL(F, [[u0, 0], [u0 + d, d], [u1 - d, d], [u1, 0]]);
    prism(bk.trim, ringL(F, [[u0 - 0.1, 0], [u0 + d, d + 0.1], [u1 - d, d + 0.1], [u1 + 0.1, 0]]), EAST.G - 0.32, EAST.G, { top: null, bottom: bk.trim });
    flat(bk.roof, ring, EAST.TOP + 0.02);
    return extra;
  };
  const redRec = (F, s) => {
    const W = s.u1 - s.u0, n = s.n ?? 1;
    if (s.door != null) {
      const x = s.door - s.u0;
      fac(F, s.u0, s.u1, 0, S.eastGround(W, 0, undefined, { entrances: [{ x, w: 1.9, h: 2.75, type: 'double', recess: 0.55, door: C.DARK, step_color: C.LIME }] }), 0, EAST.G);
      // arched limestone surround: piers, arch head (rises into the 2nd floor) with keystone
      kit.fbox(F, bk.trim, x + s.u0 - 1.35, x + s.u0 - 0.95, 0, 2.75, 0, 0.18, 'nlru');
      kit.fbox(F, bk.trim, x + s.u0 + 0.95, x + s.u0 + 1.35, 0, 2.75, 0, 0.18, 'nlru');
      kit.fbox(F, bk.trim, x + s.u0 - 1.45, x + s.u0 + 1.45, 2.75, 3.75, 0, 0.22, 'nlrud');
      kit.fbox(F, bk.trim, x + s.u0 - 0.2, x + s.u0 + 0.2, 2.95, 3.85, 0.22, 0.3, 'nlrud');
    } else fac(F, s.u0, s.u1, 0, S.eastGround(W, n), 0, EAST.G);
    fac(F, s.u0, s.u1, 0, S.eastUpper(W, n, n === 2 ? { ...S.WIN_E, w: 0.85 } : S.WIN_E), EAST.G, EAST.TOP);
    if (s.balc) for (let k = 1; k < EAST.NF; k++) balcony(F, s.u0 + 0.12, s.u1 - 0.12, EAST.G + k * EAST.FH, 0.7);
    if (s.fire) fireEscape(F, s.u0 - 0.15, s.u1 + 0.15, [1, 2, 3, 4].map((k) => EAST.G + k * EAST.FH), 1.1);
  };
  const redFlat = (F, s) => {
    const W = s.u1 - s.u0, n = s.n ?? 0;
    fac(F, s.u0, s.u1, 0, S.eastGround(W, n), 0, EAST.G);
    fac(F, s.u0, s.u1, 0, S.eastUpper(W, n), EAST.G, EAST.TOP);
  };
  const runEast = (F, list) => {
    for (const s0 of list) {
      const s = { ...s0, u0: s0.u0 ?? U1START, u1: s0.u1 ?? U0END };
      if (s.t === 'bay') redBay(F, s.u0, s.u1); else if (s.t === 'rec') redRec(F, s); else redFlat(F, s);
    }
  };
  runEast(F0, S.F0_EAST);
  runEast(F1, S.F1);

  // Museum Rd entrance: glazed vestibule (3.9 x 1.6 m) with a dark barrel-vault canopy, globe lamps, iron fence
  {
    const F = F1, uc = S.F1.find((s) => s.vestibule).vestibule, w0 = uc - 1.95, w1 = uc + 1.95, D = 1.6, H = 2.95;
    quadL(bk.glass, F, [[w0, 0.15, D], [w1, 0.15, D], [w1, H, D], [w0, H, D]], [0, 0, 1]);
    quadL(bk.glass, F, [[w0, 0.15, 0], [w0, 0.15, D], [w0, H, D], [w0, H, 0]], [-1, 0, 0]);
    quadL(bk.glass, F, [[w1, 0.15, D], [w1, 0.15, 0], [w1, H, 0], [w1, H, D]], [1, 0, 0]);
    for (const u of [w0, w0 + 0.98, uc - 0.5, uc + 0.5, w1 - 0.98, w1]) kit.fbox(F, bk.dark, u - 0.05, u + 0.05, 0.15, H, D - 0.04, D + 0.04, 'nlr');
    for (const w of [0.05, D / 2]) { kit.fbox(F, bk.dark, w0 - 0.04, w0 + 0.04, 0.15, H, w - 0.05, w + 0.05, 'lr'); kit.fbox(F, bk.dark, w1 - 0.04, w1 + 0.04, 0.15, H, w - 0.05, w + 0.05, 'lr'); }
    kit.fbox(F, bk.dark, w0, w1, 2.2, 2.28, D - 0.03, D + 0.03, 'nud');
    kit.fbox(F, bk.dark, w0 - 0.05, w1 + 0.05, H, H + 0.18, -0.05, D + 0.12, 'nlrud');
    const r = 1.98, seg = 10, yb = H + 0.18, Dc = D + 0.12;
    for (let k = 0; k < seg; k++) {
      const a0 = (Math.PI * k) / seg, a1 = (Math.PI * (k + 1)) / seg;
      const p = (a) => [uc - Math.cos(a) * r, yb + Math.sin(a) * r * 0.62];
      const [ua, ya] = p(a0), [ub, yb2] = p(a1), am = (a0 + a1) / 2;
      quadL(bk.dark, F, [[ua, ya, 0], [ub, yb2, 0], [ub, yb2, Dc], [ua, ya, Dc]], [-Math.cos(am) * 0.62, Math.sin(am), 0]);
      triL(bk.dark, F, [[uc, yb, Dc], [ua, ya, Dc], [ub, yb2, Dc]], [0, 0, 1]);
    }
    for (const u of [9.8, 15.4, 22.4, 26.9]) {                  // acorn-globe lamp posts along the fence
      kit.fbox(F, bk.dark, u - 0.05, u + 0.05, 0.15, 3.2, 1.55, 1.65, 'nlrs');
      kit.fbox(F, bk.globe, u - 0.17, u + 0.17, 3.2, 3.55, 1.43, 1.77, 'nlrsu');
    }
    // low iron fence in front of the ground-floor windows (Museum Rd + tower), gap at the vestibule
    fence = (FF, ua, ub, w) => {
      kit.fbox(FF, bk.dark, ua, ub, 1.12, 1.17, w - 0.02, w + 0.02, 'nsu');
      kit.fbox(FF, bk.dark, ua, ub, 0.25, 0.3, w - 0.02, w + 0.02, 'nsu');
      for (let u = ua; u <= ub; u += 0.16) kit.fbox(FF, bk.dark, u - 0.01, u + 0.01, 0.15, 1.2, w - 0.01, w + 0.01, 'ns');
      for (let u = ua; u <= ub + 0.01; u += 2.4) kit.fbox(FF, bk.dark, u - 0.04, u + 0.04, 0.15, 1.3, w - 0.04, w + 0.04, 'nlrsu');
    };
    fence(F, U1START + 0.2, w0 - 0.3, 1.25);
    fence(F, w1 + 0.3, 28.6, 1.25);
    // Huntington frontage: black iron fence + small front gardens (gaps at the two doors)
    const FW = 2.0, green = kit.bucket('wall', '#55703f');
    for (const [ua, ub] of [[0.3, 10.2], [12.2, 49.0], [51.0, U0END - 0.2]]) {
      fence(F0, ua, ub, FW);
      quadL(green, F0, [[ua, 0.17, 0.05], [ub, 0.17, 0.05], [ub, 0.17, FW - 0.05], [ua, 0.17, FW - 0.05]], [0, 1, 0]);
      for (let u = ua + 0.6; u < ub - 0.5; u += 2.9) kit.fbox(F0, green, u - 0.45, u + 0.45, 0.15, 0.75, FW - 0.75, FW - 0.15, 'nlrsu');  // clipped shrubs
    }
    ctx.colliders.addPolygon(ringL(F, [[w0, 0], [w1, 0], [w1, D], [w0, D]]), 0, H);
  }

  // ---------------------------------------------------------------- west house (buff brick) Huntington front
  const hood = (F, u0, u1, d) => {
    const y = WEST.TOP;
    kit.fbox(F, bk.trim, u0 - 0.08, u1 + 0.08, y - 0.05, y + 0.26, -0.05, d + 0.12, 'nlrud');   // bracketed frieze
    kit.fbox(F, bk.dark, u0 - 0.16, u1 + 0.16, y + 0.26, y + 0.44, -0.05, d + 0.2, 'nlrud');    // painted fascia
    const ya = y + 0.44, yt = y + 1.42, wf = d + 0.14, wt = d - 0.4, wb = -0.45, ul = u0 - 0.1, ur = u1 + 0.1;
    quadL(bk.roof, F, [[ul, ya, wf], [ur, ya, wf], [ur, yt, wt], [ul, yt, wt]], [0, 0.55, 1]);    // slate mansard face
    quadL(bk.roof, F, [[ul, yt, wb], [ul, yt, wt], [ur, yt, wt], [ur, yt, wb]], [0, 1, 0]);
    quadL(bk.roof, F, [[ul, ya, wb], [ul, ya, wf], [ul, yt, wt], [ul, yt, wb]], [-1, 0, 0]);
    quadL(bk.roof, F, [[ur, ya, wf], [ur, ya, wb], [ur, yt, wb], [ur, yt, wt]], [1, 0, 0]);
    quadL(bk.roof, F, [[ur, ya, wb], [ul, ya, wb], [ul, yt, wb], [ur, yt, wb]], [0, 0, -1]);
    for (const uc of [u0 - 0.05, u1 + 0.05]) {                                                 // chimneys at the hood flanks
      kit.fbox(F, bk.buff, uc - 0.3, uc + 0.3, y - 0.2, y + 2.05, -1.1, -0.45, 'nlrsu');
      kit.fbox(F, bk.trim, uc - 0.36, uc + 0.36, y + 2.05, y + 2.18, -1.16, -0.39, 'nlrsu');
    }
  };
  const buffFace = (a, b, nBase, nUp, winUp = S.WIN_W, extraUp = {}, extraBase = {}) => {
    const W = Math.hypot(b[0] - a[0], b[1] - a[1]);
    facAB(a, b, S.westBase(W, nBase, extraBase), 0, WEST.G);
    facAB(a, b, S.westUpper(W, nUp, winUp, extraUp), WEST.G, WEST.TOP);
  };
  const PAR_W = { parapet: { h: WEST.PAR, coping: true } };
  for (const s of S.F0_WEST) {
    const F = F0, W = s.u1 - s.u0;
    if (s.t === 'hbay') {
      const d = S.HBAY_D, c = S.HBAY_C, side = { ...S.WIN_W, w: 0.55, lintel: false };
      buffFace(P2(F, s.u0, 0), P2(F, s.u0 + c, d), 1, 1, side, {}, { window: side });
      buffFace(P2(F, s.u0 + c, d), P2(F, s.u1 - c, d), 1, 1, { ...S.WIN_W, w: 1.25 });
      buffFace(P2(F, s.u1 - c, d), P2(F, s.u1, 0), 1, 1, side, {}, { window: side });
      hood(F, s.u0, s.u1, d);
    } else if (s.t === 'rec') {
      buffFace(P2(F, s.u0, 0), P2(F, s.u1, 0), 1, 1, S.WIN_W_DOOR, { ...PAR_W, cornice: { h: 0.45, depth: 0.4 } });
      fireEscape(F, s.u0 + 0.03, s.u1 - 0.03, [0, 1, 2, 3].map((k) => WEST.G + k * WEST.FH), S.HBAY_D + 0.05);
    } else if (s.t === 'centre') {
      const x = W / 2, uc = s.u0 + x;
      facAB(P2(F, s.u0, 0), P2(F, s.u1, 0), S.westBase(W, 0, { floor_heights: [WEST.G], entrances: [{ x, w: 1.7, h: 3.3, type: 'double', recess: 0.7, door: C.DARK, step_color: C.LIME, steps: 1 }] }), 0, WEST.G);
      facAB(P2(F, s.u0, 0), P2(F, s.u1, 0), S.westUpper(W, 2), WEST.G, WEST.TOP);
      // arched stone doorway: piers + arch head with keystone, stone hood over the 2nd-floor windows
      kit.fbox(F, bk.trim, uc - 1.3, uc - 0.85, 0, 3.3, 0, 0.25, 'nlru');
      kit.fbox(F, bk.trim, uc + 0.85, uc + 1.3, 0, 3.3, 0, 0.25, 'nlru');
      kit.fbox(F, bk.trim, uc - 1.45, uc + 1.45, 3.3, 4.2, 0, 0.3, 'nlrud');
      kit.fbox(F, bk.trim, uc - 0.22, uc + 0.22, 3.5, 4.35, 0.3, 0.38, 'nlrud');
      kit.fbox(F, bk.trim, uc - 1.6, uc + 1.6, WEST.G + WEST.FH - 0.55, WEST.G + WEST.FH - 0.3, 0, 0.35, 'nlrud');
      // curved gable parapet (stepped), stone coping and cornice
      kit.fbox(F, bk.trim, s.u0, s.u1, WEST.TOP - 0.05, WEST.TOP + 0.25, 0, 0.3, 'nlrud');
      kit.fbox(F, bk.buff, s.u0 + 0.1, s.u1 - 0.1, WEST.TOP + 0.25, WEST.TOP + 1.3, -0.3, 0, 'nlrus');
      kit.fbox(F, bk.buff, uc - 1.0, uc + 1.0, WEST.TOP + 1.3, WEST.TOP + 1.85, -0.3, 0, 'nlrs');
      kit.fbox(F, bk.trim, s.u0 + 0.05, uc - 0.95, WEST.TOP + 1.3, WEST.TOP + 1.42, -0.35, 0.05, 'nlrud');
      kit.fbox(F, bk.trim, uc + 0.95, s.u1 - 0.05, WEST.TOP + 1.3, WEST.TOP + 1.42, -0.35, 0.05, 'nlrud');
      kit.fbox(F, bk.trim, uc - 1.05, uc + 1.05, WEST.TOP + 1.85, WEST.TOP + 1.98, -0.35, 0.05, 'nlrud');
    } else {
      buffFace(P2(F, s.u0, 0), P2(F, s.u1, 0), s.n, s.n, S.WIN_W, { cornice: { h: 0.45, depth: 0.35 }, parapet: { h: WEST.FLAT_PAR, coping: true } });
    }
  }
  // SW end wall (facade 7): stone basement only, buff brick above (5 storeys), 9 bays, cornice,
  // fire escape over bays 2-5 (Mapillary 1132006042636854 / 2595224630982170)
  facAB(S.A7, S.A0, S.westEndBase(F7.len, 9), 0, WEST.B);
  facAB(S.A7, S.A0, S.westUpper(F7.len, 9, S.WIN_W, { floor_heights: [WEST.G - WEST.B, ...Array(WEST.NF).fill(WEST.FH)], cornice: { h: 0.45, depth: 0.35 }, parapet: { h: 0.45, coping: true } }), WEST.B, WEST.TOP);
  fireEscape(F7, 2.0, 11.0, [1, 2, 3, 4].map((k) => WEST.B + k * WEST.FH - 0.05), 1.1);

  // ---------------------------------------------------------------- side / rear walls, party wall, courtyard
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.4;
  const isEdge = (e, a, b) => near(e.a, a) && near(e.b, b);
  for (const e of footprintEdges(S.WEST_RING)) {
    if (isEdge(e, S.A0, S.P_PARTY) || isEdge(e, S.A7, S.A0)) continue;            // street fronts (custom above)
    if (near(e.a, S.P_PARTY) || near(e.b, S.P_PARTY)) continue;                   // party wall (interior)
    facAB(e.a, e.b, S.rear(e.len, 2.7, S.REAR_W, PAR_W), 0, WEST.TOP);
  }
  for (const e of footprintEdges(S.EAST_RING)) {
    if (isEdge(e, S.P_PARTY, S.B0) || isEdge(e, S.B0, S.B1)) continue;
    if (near(e.a, S.Q_PARTY) && near(e.b, S.P_PARTY) || near(e.a, S.P_PARTY) && near(e.b, S.Q_PARTY)) {
      facAB(e.a, e.b, S.rear(e.len, 99, [EAST.TOP - WEST.TOP], { parapet: { h: EAST.PAR, coping: true } }), WEST.TOP, EAST.TOP);
      continue;
    }
    facAB(e.a, e.b, S.rear(e.len, 2.7, S.REAR_E, { parapet: { h: EAST.PAR, coping: true } }), 0, EAST.TOP);
  }
  for (const e of footprintEdges(S.WEST_HOLE)) facAB(e.b, e.a, S.rear(e.len, 3.4, S.REAR_W, PAR_W), 0, WEST.TOP);   // light court (faces inward)

  // ---------------------------------------------------------------- roofs + rooftop structures
  flat(bk.roof, S.WEST_RING, WEST.TOP + 0.02, [S.WEST_HOLE]);
  flat(bk.roof, S.EAST_RING, EAST.TOP + 0.02);
  flat(bk.roof, S.WEST_HOLE, 0.16);                                               // courtyard floor (paved)
  for (const r of S.ROOF_BOXES) {
    const y0 = r.x > -506 ? EAST.TOP : WEST.TOP, ring = boxRing(r.x, r.z, r.w, r.d, r.rot);
    prism(r.pyr ? bk.red : bk.roof, ring, y0, r.y1);
    if (r.pyr) {
      const top = [r.x, r.pyr, r.z];
      for (let i = 0; i < 4; i++) {
        const a = ring[i], b = ring[(i + 1) % 4], m = [(a[0] + b[0]) / 2 - r.x, (a[1] + b[1]) / 2 - r.z], l = Math.hypot(...m);
        bk.roof.tri([a[0], r.y1, a[1]], [b[0], r.y1, b[1]], top, [m[0] / l * 0.7, 0.7, m[1] / l * 0.7], [0, 0], [1, 0], [0.5, 1]);
      }
    }
  }

  // ---------------------------------------------------------------- flush, colliders, label
  const meshes = kit.flush();
  let tris = 0; const byMat = [];
  for (const m of meshes) { const t = m.geometry.attributes.position.count / 3; tris += t; m.name = 'fenway:huntington-497:' + m.material.name; byMat.push(m.material.name.split('|').slice(0, 2).join(':') + ':' + (t / 1000).toFixed(1)); }
  const draws = meshes.length + kit.signs.length;
  const msg = `[fenway:huntington-497] draws ${draws} tris ${(tris / 1000).toFixed(1)}k ` + byMat.join(' ');
  if (draws > 12 || tris > 60000) console.warn(msg + '  OVER BUDGET (12 draws / 60k tris)'); else console.log(msg);

  ctx.colliders.addPolygon(S.WEST_RING, 0, WEST.TOP + 1.4);
  ctx.colliders.addPolygon(S.EAST_RING, 0, EAST.TOP + EAST.PAR);
  for (const s of S.F0_WEST.filter((s) => s.t === 'hbay')) ctx.colliders.addPolygon(ringL(F0, [[s.u0, 0], [s.u1, 0], [s.u1, S.HBAY_D], [s.u0, S.HBAY_D]]), 0, WEST.TOP);

  const osm = K.osm('r63753');
  K.label({
    name: meta.name, zh: meta.zh, poly: osm ? osm.p : S.WEST_RING.concat(S.EAST_RING),
    teleport: { x: -452.0, z: 181.0, yaw: yawTo(-452.0, 181.0, -488.0, 192.0) },   // Huntington / Museum Rd corner, facing the tower
  });
}
