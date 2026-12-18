// Renaissance Park (Northeastern University offices, 1125-1135 Tremont St, 1990s) — 1:1 rebuild, round 2, region `columbus`.
// Spec: research/buildings/renaissance-park/spec.md (+ facades/*.json).
//
// Massing: BPDA BOS-AXDQP-WRO9T-9JIXD — main roof 36 m (9 storeys), mechanical penthouse ring 40 m (+ units to 41 m),
// 2-storey low wing (9 m) along the NW face, 4.5 m storefront canopy, re-entrant notch at the south corner.
// Facades (Mapillary):
//   SE (Tremont St) / NE (lot) / NW: muted red-brown brick; precast ground floor with granite base and storefronts
//     under blue quarter-round awnings; brick floor 2 + cream belt course at 9 m; floors 3-8 = narrow end windows +
//     wide 3-pane windows with white spandrel panels (floors 4-8) and small cream accent squares; top floor with a
//     cream band; low brick parapet with coping.
//   SW (Ruggles side): cream precast strip (4.7 m deep, returns onto the NW face with a blue-glass column and forms
//     the south notch), 4 + 4 punched bays around a full-height recessed glazed slot; dark ground-floor glazing,
//     black canopies at two entrances.
//   Roof: cream penthouse ring + mechanical units straight from the BPDA mesh, two masts.
// Draw calls: kit materials brick, precast, trim, dark, frame, glass, glassLit, awning, roof/mech = 9.
import { Kit } from '../../lib/facadeKit.js';
import { getBpdaRaw } from '../../lib/bpda.js';
import { label } from './_kit/index.js';
import { pointInPoly } from '../../../core/util.js';
import { P, MAIN, WING, PENT, G, F3, FH, yF, ROOF, PARAPET, WING_TOP, WING_ROOF, PENT_TOP, C, COLS, F2, SW, GROUND } from './_renaissance-park/layout.js';

export const meta = {
  name: 'Renaissance Park',
  zh: '文艺复兴公园大楼',
  region: 'columbus',
  sources: [
    'bpda:BOS-AXDQP-WRO9T-9JIXD', 'bpda:ortho-2023',
    'mapillary:1871005187657754', 'mapillary:1144132815235693', 'mapillary:2971002426554337', 'mapillary:248260537048602',
    'mapillary:229645358960917', 'mapillary:1180670831063080', 'mapillary:1651676373273191', 'mapillary:1025408410535073',
    'mapillary:3534227426750064', 'mapillary:1162468239679191', 'mapillary:28784088634529706',
    'mapillary:1848481948635048', 'mapillary:491007748993600', 'mapillary:956402051852638',
  ],
};
export const replaces = ['w29554005', 'Rennaissance Park'];

const WIN = { type: 'punched', recess: 0.14, frame: C.frame, glass: C.glass, sill_depth: 0, lintel: false };

export async function build(ctx) {
  const kit = new Kit(ctx, { seed: 'renaissance-park' });
  const B = {
    brick: kit.bucket('wall', C.brick, 'brick'),
    pre: kit.bucket('wall', C.precast, 'precast'),
    trim: kit.bucket('trim', C.trim, 'limestone'),
    dark: kit.bucket('trim', C.dark, 'concrete'),
    frame: kit.bucket('frame', C.frame),
    awn: kit.bucket('frame', C.awning),
    roof: kit.bucket('roof', C.roof),
  };
  const lit = () => kit.R() < 0.4;
  const win = (F, wallB, u, w, ya, yb, o = {}) => kit.window(F, [u - w / 2, u + w / 2, ya, yb, { ...WIN, ...o }], B.trim, wallB, lit());
  const hole = (u, w, ya, yb) => [u - w / 2, u + w / 2, ya, yb];
  const box = (F, bk, u0, u1, y0, y1, w0, w1, faces = 'nlrud') => kit.fbox(F, bk, u0, u1, y0, y1, w0, w1, faces);

  // quarter-round awning (blue metal), top at the wall, curving out and down to the front edge
  function awning(F, u0, u1, yb, depth = 1.2) {
    const r = depth, N = 6, bk = B.awn;
    for (let i = 0; i < N; i++) {
      const t0 = (i / N) * Math.PI / 2, t1 = ((i + 1) / N) * Math.PI / 2;
      const p = (t, u) => F.L(u, yb + r * Math.cos(t), r * Math.sin(t) + 0.02);
      const tm = (t0 + t1) / 2, n = [F.n[0] * Math.sin(tm), Math.cos(tm), F.n[1] * Math.sin(tm)];
      const a = p(t0, u0), b = p(t0, u1), c = p(t1, u1), d = p(t1, u0);
      bk.tri(a, b, c, n, [u0, 0], [u1, 0], [u1, 1]); bk.tri(a, c, d, n, [u0, 0], [u1, 1], [u0, 1]);
      const m = [-n[0], -n[1], -n[2]];
      bk.tri(a, c, b, m, [u0, 0], [u1, 1], [u1, 0]); bk.tri(a, d, c, m, [u0, 0], [u0, 1], [u1, 1]);
    }
    box(F, B.dark, u0, u1, yb - 0.12, yb, r - 0.05, r + 0.03, 'nlrud'); // front valance/gutter
  }
  // dark recessed opening (loading dock, service door, louvre)
  function darkOpening(F, wallB, u0, u1, y0, y1, recess = 0.35, slats = 0) {
    kit.quad(F, wallB, 'r', u0 - 0.001, u0, y0, y1, -recess, 0);
    kit.quad(F, wallB, 'l', u1, u1 + 0.001, y0, y1, -recess, 0);
    kit.quad(F, wallB, 'd', u0, u1, y1, y1 + 0.001, -recess, 0);
    kit.quad(F, B.dark, 'n', u0, u1, y0, y1, -recess, -recess);
    for (let k = 0; k < slats; k++) { const y = y0 + ((k + 0.5) * (y1 - y0)) / slats; box(F, B.dark, u0, u1, y - 0.05, y + 0.05, -recess, -recess + 0.12, 'nu'); }
  }
  // storefront glazing (ribbon window with transom)
  const shopWin = (u0, u1, y0, y1) => [u0, u1, y0, y1, { ...WIN, type: 'ribbon', recess: 0.22, mullions: { v: Math.max(1, Math.round((u1 - u0) / 1.6) - 1), h: 1 } }];
  // precast ground storey with granite base, storefronts, small windows, docks, doors
  function groundStorey(F, L, { shops = [], door = null, small = [], docks = [], singleDoor = null, y1 = G, awnings = true }) {
    const holes = [], wins = [];
    for (const [u0, u1] of shops) {
      if (door && door[0] > u0 && door[1] < u1) { wins.push(shopWin(u0, door[0], 0.8, 4.0), shopWin(door[1], u1, 0.8, 4.0)); }
      else wins.push(shopWin(u0, u1, 0.8, 4.0));
      if (awnings) awning(F, u0 - 0.3, u1 + 0.3, 4.0);
    }
    for (const u of small) wins.push([u - 0.65, u + 0.65, 1.4, 3.0, { ...WIN, sill_depth: 0.05 }]);
    for (const w of wins) holes.push(w.slice(0, 4));
    const ents = [];
    if (door) ents.push({ x: (door[0] + door[1]) / 2, w: door[1] - door[0], h: 3.2, type: 'double', recess: 0.3, door: C.frame });
    if (singleDoor != null) ents.push({ x: singleDoor, w: 1.2, h: 2.6, type: 'door', recess: 0.25, door: C.frame });
    for (const e of ents) holes.push([e.x - e.w / 2, e.x + e.w / 2, 0, e.h]);
    for (const [u0, u1] of docks) holes.push([u0, u1, 0, 4.0]);
    kit.wallWithHoles(F, B.pre, 0, L, 0, y1, holes);
    for (const w of wins) kit.window(F, w, B.trim, B.pre, kit.R() < 0.7);
    for (const e of ents) kit.entrance(F, e, 0, B.pre, B.trim);
    for (const [u0, u1] of docks) darkOpening(F, B.pre, u0, u1, 0, 4.0, 0.4, 9);
    // granite base split around openings that reach the ground
    const cuts = [...ents.map((e) => [e.x - e.w / 2, e.x + e.w / 2]), ...docks].sort((p, q) => p[0] - q[0]);
    let u = 0;
    for (const [a, b] of cuts) { if (a > u + 0.05) box(F, B.dark, u, a, 0, 0.8, 0, 0.05, 'nlru'); u = Math.max(u, b); }
    if (u < L - 0.05) box(F, B.dark, u, L, 0, 0.8, 0, 0.05, 'nlru');
    box(F, B.trim, -0.02, L + 0.02, y1 - 0.15, y1 + 0.1, 0, 0.08, 'nud'); // ledge over the precast storey
  }

  // ---- brick faces: floors 2-9 + parapet ------------------------------------------------------------------
  function brickUpper(F, L, cols, f2, yStart = G) {
    const wide = cols.filter((c) => c[1] === 'w');
    const wl = wide[0][0] - 1.55, wr = wide[wide.length - 1][0] + 1.55;
    // floor 2 (G .. F3): windows, belt course 8.5-9.5
    if (yStart < F3) {
      const hs = [], ws = [];
      if (f2) for (const [u, w] of f2) { if (6.0 >= yStart) { hs.push(hole(u, w, 6.0, 7.7)); ws.push([u, w]); } }
      kit.wallWithHoles(F, B.brick, 0, L, yStart, F3, hs);
      for (const [u, w] of ws) win(F, B.brick, u, w, 6.0, 7.7, { mullions: { v: w > 2 ? 1 : 0, h: 0 } });
    }
    box(F, B.trim, -0.06, L + 0.06, 8.5, 9.5, 0, 0.06, 'nud');
    for (let k = 3; k <= 9; k++) {
      const yb = yF(k), yt = k === 9 ? ROOF : yF(k + 1);
      const hs = [], ws = [];
      for (const [u, kind] of cols) {
        if (k === 9) {
          if (kind === 'n') ws.push([u, 2.7, yb + 0.35, yb + 2.4, 2]);
          else ws.push([u, 2.8, yb + 1.0, yb + 2.4, 2]);
        } else ws.push([u, kind === 'n' ? 1.6 : 3.1, yb + 0.35, yb + 2.05, kind === 'n' ? 0 : 2]);
      }
      for (const w of ws) hs.push(hole(w[0], w[1], w[2], w[3]));
      kit.wallWithHoles(F, B.brick, 0, L, yb, yt, hs);
      for (const [u, w, ya, yb2, mv] of ws) win(F, B.brick, u, w, ya, yb2, { mullions: { v: mv, h: 0 } });
      if (k >= 4 && k <= 8) {
        for (const [u, kind] of cols) if (kind === 'w') box(F, B.trim, u - 1.55, u + 1.55, yb - 0.55, yb + 0.35, 0, 0.03, 'nlrud');
        for (let i = 0; i < wide.length - 1; i++) {
          const um = (wide[i][0] + wide[i + 1][0]) / 2;
          if (wide[i + 1][0] - wide[i][0] < 6) box(F, B.trim, um - 0.22, um + 0.22, yb - 1.0, yb - 0.56, 0, 0.03, 'nlrud');
        }
      }
      if (k === 9) box(F, B.trim, wl, wr, yb, yb + 1.0, 0, 0.04, 'nlrud');
    }
    parapet(F, B.brick, L);
  }
  function parapet(F, wallB, L) {
    box(F, wallB, 0, L, ROOF, PARAPET, -0.3, 0, 'nus');
    box(F, B.trim, -0.04, L + 0.04, PARAPET, PARAPET + 0.1, -0.36, 0.04, 'nud');
  }

  // ---- SE (Tremont St) ------------------------------------------------------------------------------------
  {
    const F = kit.frame(P.S1, P.E), L = F.len;
    groundStorey(F, L, { shops: GROUND.se.shops, door: GROUND.se.door });
    brickUpper(F, L, COLS.se, F2.se);
    // two small brick stacks on the parapet at the SW end (seen in f3_0)
    for (const u of [0.6, 3.4]) box(F, B.brick, u - 0.4, u + 0.4, PARAPET, PARAPET + 0.9, -0.9, 0.0, 'nlrus');
  }
  // ---- NE (lot side, now a construction site) -------------------------------------------------------------
  {
    const F = kit.frame(P.E, P.N), L = F.len;
    groundStorey(F, L, { shops: GROUND.ne.shops, small: GROUND.ne.small, singleDoor: GROUND.ne.door, docks: GROUND.ne.docks });
    brickUpper(F, L, COLS.ne, F2.ne);
  }
  // ---- NW face of the tower (above the low wing) ----------------------------------------------------------
  {
    const F = kit.frame(P.N, P.PC), L = F.len;
    brickUpper(F, L, COLS.nw, null, WING_ROOF);
  }
  // ---- cream SW strip: NW return (blue-glass column), SW face with glazed slot, notch faces ---------------------
  function creamFloors(F, L, cols, w, { from = 2, slot = null } = {}) {
    for (let k = from; k <= 9; k++) {
      const yb = yF(k), yt = k === 9 ? ROOF : yF(k + 1);
      const ya = k === 2 ? 6.2 : yb + 0.6, yh = k === 2 ? 7.7 : yb + 2.05;
      const hs = cols.map((u) => hole(u, w, ya, yh));
      if (slot) hs.push([slot[0], slot[1], yb, yt]);
      kit.wallWithHoles(F, B.pre, 0, L, yb, yt, hs);
      for (const u of cols) {
        win(F, B.pre, u, w, ya, yh, { sill_depth: 0, mullions: { v: w > 2.5 ? 2 : 1, h: 0 } });
        box(F, B.trim, u - w / 2, u + w / 2, ya - 0.45, ya, 0, 0.03, 'nlrud');   // white sill panel
      }
    }
  }
  function slotGlazing(F, u0, u1, y0, y1) {
    const r = 0.45;
    kit.quad(F, B.pre, 'r', u0 - 0.001, u0, y0, y1, -r, 0);
    kit.quad(F, B.pre, 'l', u1, u1 + 0.001, y0, y1, -r, 0);
    const n = 3, du = (u1 - u0) / n;
    for (let k = 2; k <= 9; k++) {
      const yb = yF(k), yt = k === 9 ? ROOF : yF(k + 1);
      for (let i = 0; i < n; i++) kit.quad(F, kit.bucket(kit.R() < 0.45 ? 'glassLit' : 'glass', C.glass), 'n', u0 + i * du, u0 + (i + 1) * du, yb, yt, -r, -r);
      box(F, B.trim, u0, u1, yb - 0.45, yb + 0.45, -r, -r + 0.06, 'nud');   // white spandrel band
    }
    for (let i = 0; i <= n; i++) box(F, B.frame, u0 + i * du - 0.05, u0 + i * du + 0.05, G, y1, -r, -r + 0.08, 'nlr');
  }
  {
    const F = kit.frame(P.PC, P.W), L = F.len;   // NW return, 4.73 m
    kit.wallWithHoles(F, B.pre, 0, L, 0, G, []);
    box(F, B.dark, 0, L, 0, 0.8, 0, 0.05, 'nlru');
    box(F, B.trim, -0.02, L + 0.02, G - 0.15, G + 0.1, 0, 0.08, 'nud');
    creamFloors(F, L, [L / 2], 3.0);
    parapet(F, B.pre, L);
  }
  {
    const F = kit.frame(P.W, P.S2), L = F.len;   // SW face, 47.14 m
    const [s0, s1] = SW.slot;
    // ground: dark glazing per bay, two entrances with black canopies, lobby glazing under the slot
    const wins = [], ents = [];
    for (const u of SW.cols) {
      if (SW.entrances.includes(u)) ents.push({ x: u, w: 2.4, h: 3.0, type: 'double', recess: 0.4, door: C.frame });
      else wins.push(shopWin(u - 1.6, u + 1.6, 0.8, 4.3));
    }
    const holes = [...wins.map((w) => w.slice(0, 4)), ...ents.map((e) => [e.x - e.w / 2, e.x + e.w / 2, 0, e.h]), [s0, s1, 0, G]];
    kit.wallWithHoles(F, B.pre, 0, L, 0, G, holes);
    for (const w of wins) kit.window(F, w, B.trim, B.pre, kit.R() < 0.6);
    for (const e of ents) {
      kit.entrance(F, e, 0, B.pre, B.trim);
      box(F, B.dark, e.x - 2.0, e.x + 2.0, 3.4, 3.7, 0, 2.0, 'nlrud');     // flat black canopy
    }
    // lobby under the slot
    kit.window(F, shopWin(s0, s1, 0.0, G - 0.3), B.trim, B.pre, true);
    const cuts = [...ents.map((e) => [e.x - e.w / 2, e.x + e.w / 2]), [s0, s1]].sort((p, q) => p[0] - q[0]);
    let u = 0;
    for (const [a, b] of cuts) { if (a > u) box(F, B.dark, u, a, 0, 0.8, 0, 0.05, 'nlru'); u = b; }
    box(F, B.dark, u, L, 0, 0.8, 0, 0.05, 'nlru');
    box(F, B.trim, -0.02, L + 0.02, G - 0.15, G + 0.1, 0, 0.08, 'nud');
    creamFloors(F, L, SW.cols, SW.winW, { slot: SW.slot });
    slotGlazing(F, s0, s1, G, ROOF);
    box(F, B.pre, 0, s0, ROOF, PARAPET, -0.3, 0, 'nus'); box(F, B.pre, s1, L, ROOF, PARAPET, -0.3, 0, 'nus');
    box(F, B.trim, -0.04, s0, PARAPET, PARAPET + 0.1, -0.36, 0.04, 'nudr'); box(F, B.trim, s1, L + 0.04, PARAPET, PARAPET + 0.1, -0.36, 0.04, 'nudl');
  }
  for (const [a, b, shop] of [[P.S2, P.NT, true], [P.NT, P.S1, false]]) {   // south notch faces (plain cream)
    const F = kit.frame(a, b), L = F.len;
    groundStorey(F, L, { shops: shop ? [[0.3, L - 0.3]] : [[0.6, L - 0.6]], awnings: shop });
    kit.wallWithHoles(F, B.pre, 0, L, G, ROOF, []);
    box(F, B.pre, L / 2 - 0.06, L / 2 + 0.06, G, ROOF, -0.04, 0, 'n'); // vertical reveal joint (reads as a line)
    parapet(F, B.pre, L);
  }

  // ---- low wing (2 storeys, 9 m) on the NW side -----------------------------------------------------------
  {
    const [w0, w1, w2, w3] = WING;
    // NW outer face
    const F = kit.frame(w1, w2), L = F.len, g = GROUND.wingNW;
    const shop = shopWin(g.shop[0], g.shop[1], 0.8, 4.0);
    kit.wallWithHoles(F, B.pre, 0, L, 0, G, [[g.louver[0], g.louver[1], 0.4, g.louverTop], [g.door[0], g.door[1], 0, 3.0], shop.slice(0, 4)]);
    darkOpening(F, B.pre, g.louver[0], g.louver[1], 0.4, g.louverTop, 0.15, 14);
    darkOpening(F, B.pre, g.door[0], g.door[1], 0, 3.0, 0.2, 0);
    kit.window(F, shop, B.trim, B.pre, true);
    awning(F, g.awning[0], g.awning[1], 4.0, 1.9);
    box(F, B.dark, 0, g.louver[0], 0, 0.8, 0, 0.05, 'nlru'); box(F, B.dark, g.door[1], L, 0, 0.8, 0, 0.05, 'nlru');
    box(F, B.trim, -0.02, L + 0.02, G - 0.15, G + 0.1, 0, 0.08, 'nud');
    kit.wallWithHoles(F, B.brick, 0, L, G, 8.2, g.f2.map((u) => hole(u, 2.6, 6.0, 7.8)));
    for (const u of g.f2) win(F, B.brick, u, 2.6, 6.0, 7.8, { mullions: { v: 1, h: 0 } });
    box(F, B.trim, -0.05, L + 0.05, 8.2, WING_TOP, -0.3, 0.05, 'nudls');
    // NE end
    const F2e = kit.frame(w0, w1), L2 = F2e.len;
    kit.wallWithHoles(F2e, B.pre, 0, L2, 0, G, [[1.4, 4.6, 0, 3.8]]);
    darkOpening(F2e, B.pre, 1.4, 4.6, 0, 3.8, 0.3, 8);
    box(F2e, B.trim, -0.02, L2, G - 0.15, G + 0.1, 0, 0.08, 'nud');
    kit.wallWithHoles(F2e, B.brick, 0, L2, G, 8.2, [hole(3.1, 2.0, 6.0, 7.8)]);
    win(F2e, B.brick, 3.1, 2.0, 6.0, 7.8, { mullions: { v: 1, h: 0 } });
    box(F2e, B.trim, 0, L2 + 0.05, 8.2, WING_TOP, -0.3, 0.05, 'nudr');
    // SW end (1.1 m)
    const F3e = kit.frame(w2, w3);
    kit.wallWithHoles(F3e, B.pre, 0, F3e.len, 0, G, []);
    kit.wallWithHoles(F3e, B.brick, 0, F3e.len, G, 8.2, []);
    box(F3e, B.trim, -0.05, F3e.len, 8.2, WING_TOP, -0.3, 0.05, 'nudl');
    flat(B.roof, WING, WING_ROOF);
    ctx.colliders.addPolygon(WING, 0, WING_TOP);
  }

  // ---- roofs, penthouse ring & mechanical units (BPDA mesh) -----------------------------------------------
  flat(B.roof, MAIN, ROOF);
  try {
    const { positions: pos, indices: idx } = await getBpdaRaw('BOS-AXDQP-WRO9T-9JIXD');
    const pc = PENT.reduce((a, q) => [a[0] + q[0] / 4, a[1] + q[1] / 4], [0, 0]);
    const pent = PENT.map(([x, z]) => [pc[0] + (x - pc[0]) * 1.15, pc[1] + (z - pc[1]) * 1.15]);
    const mech = kit.bucket('roof', C.roof);
    const v = (i) => { const y = pos[i * 3 + 1]; return [pos[i * 3], y < 36.4 ? ROOF : y, pos[i * 3 + 2]]; };
    for (let k = 0; k < idx.length; k += 3) {
      const a = v(idx[k]), b = v(idx[k + 1]), c = v(idx[k + 2]);
      const ys = [pos[idx[k] * 3 + 1], pos[idx[k + 1] * 3 + 1], pos[idx[k + 2] * 3 + 1]];
      if (Math.max(...ys) < 36.6 || Math.min(...ys) < 34) continue;   // only superstructures above the main roof
      const cx = (a[0] + b[0] + c[0]) / 3, cz = (a[2] + b[2] + c[2]) / 3;
      if (!pointInPoly(cx, cz, MAIN) && !pointInPoly(cx, cz, pent)) continue;
      const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const nl = Math.hypot(...n); if (nl < 1e-6) continue; n = n.map((q) => q / nl);
      const ring = pointInPoly(cx, cz, pent) && Math.max(...ys) < 40.7 && Math.max(...ys) > 39.5;
      if (ring) continue;   // ring rebuilt below as clean boxes
      const bk = mech;
      const uv = (q) => (Math.abs(n[1]) > 0.7 ? [q[0], q[2]] : [q[0] * -n[2] + q[2] * n[0], q[1]]);
      bk.tri(a, b, c, n, uv(a), uv(b), uv(c));   // BPDA winding is outward (checked)
    }
  } catch (e) { console.warn('[renaissance-park] bpda roof', e); }
  // penthouse ring (BPDA 40 m, ~3.5 m deep, open well with units); SW wall split at the glazed slot (f2 refs)
  for (let i = 0; i < 4; i++) {
    const a = PENT[(i + 1) % 4], b = PENT[i], F = kit.frame(a, b), L = F.len;
    const segs = i === 3 ? [[0, 11.3], [16.8, L]] : [[0, L]];
    for (const [u0, u1] of segs) {
      box(F, B.pre, u0, u1, ROOF, PENT_TOP, -3.5, 0, 'nsu' + (u0 > 0 ? 'l' : '') + (u1 < L ? 'r' : ''));
      box(F, B.trim, u0 - 0.03, u1 + 0.03, PENT_TOP, PENT_TOP + 0.1, -3.55, 0.05, 'nud');
    }
  }
  // two masts on the penthouse (SW side, f2 refs)
  {
    const F = kit.frame(PENT[3], PENT[0]);
    for (const u of [11.5, 16.0]) box(F, B.dark, u - 0.06, u + 0.06, 40.0, 46.5, -1.2, -1.08, 'nlrs');
  }

  function flat(bk, poly, y) {
    const THREE = ctx.THREE;
    const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ShapeGeometry(shape); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    const p = g.attributes.position, id = g.index.array;
    for (let k = 0; k < id.length; k += 3) {
      const t = [id[k], id[k + 1], id[k + 2]].map((i) => [p.getX(i), p.getY(i), p.getZ(i)]);
      bk.tri(t[0], t[1], t[2], [0, 1, 0], [t[0][0], t[0][2]], [t[1][0], t[1][2]], [t[2][0], t[2][2]]);
    }
  }

  kit.flush();
  ctx.colliders.addPolygon(MAIN, 0, PARAPET);
  label(ctx, { name: 'Renaissance Park', osmName: 'Rennaissance Park', zh: meta.zh, poly: MAIN, teleport: { x: 112, z: 514, yaw: (33 * Math.PI) / 180 } });
}
