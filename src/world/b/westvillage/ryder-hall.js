// Ryder Hall (11 Leon St) — round-2 1:1 module (westvillage region).
// Spec & measurements: research/buildings/ryder-hall/spec.md (+ facade-*.json).
// Massing: BPDA BOS-DOSNT-53AJ0-5F1NK (CyberCity LOD 1.5) split by its roof levels:
//   - north block (along Centennial Common) 3 storeys, roof 12.95 / parapet 13.3
//   - south block (Ryder Lot side) 4 storeys, roof 17.05 / parapet 17.5; the step runs (-154.7,354.2)->(-104.4,360.9)
//     then jogs north to (-103.5,353.4) -> east wall at z ~356
//   - SW stair tower to 20.4, central entry bay on the north face to 14.3 with a glass pyramid skylight,
//     round skylight drum (r 3.9) on the north roof, penthouse + mech units from BPDA/Esri.
// Facades (Mapillary 2017-2026 + Commons 2008): converted-industrial red-brown brick with brick piers, large white-framed
// steel-look windows (wide: 4 lights + heavy centre mullion, 3 rows), deep cast-stone lintel blocks over every window,
// cast-stone plinth with pier bases. North entrance = white gabled portico with a dark-red pediment ("Northeastern").
// West (Leon St) SW tower bay = wooden door in a cast-stone surround with hood + blank plaque.
// GEOMETRY LIVES IN BLENDER (round 3): research/buildings/ryder-hall/facades.py -> assets/blender/westvillage/ryder-hall.blend
// -> assets/glb/westvillage/ryder-hall.glb. The kit geometry below is the ?noglb fallback; colliders and label are live.
import { getKit, Kit } from './_kit/index.js';

export const meta = {
  name: 'Ryder Hall', zh: '莱德楼', region: 'westvillage',
  sources: [
    'mapillary:4693180977567359', 'mapillary:240080797877600', 'mapillary:1879821776505056', 'mapillary:1154890030266851',
    'mapillary:2822982841429296', 'mapillary:1132042029571016', 'mapillary:1011271491404004', 'mapillary:963453779952842',
    'mapillary:666961689571267', 'mapillary:1673100149745223', 'mapillary:467379301030545', 'mapillary:579845202982106',
    'mapillary:1109976958540977',
    'commons:File:Ryder Hall, Northeastern University.jpg (Piotrus, CC BY-SA 2.5)',
    'bpda:BOS-DOSNT-53AJ0-5F1NK', 'bpda-ortho-2023', 'esri-world-imagery (reference only)',
  ],
};
export const replaces = ['w240326474'];

// ---------------------------------------------------------------- measured constants (spec.md)
const BRICK = '#94573f';   // red-brown brick (shade #5f4138, low sun #cb9370)
const STONE = '#cbc2b0';   // cast-stone lintels / plinth / coping (shade #978f84)
const FRAME = '#e6e6e0';   // white window frames
const GLASS = '#2e3a43';   // dark glazing
const ROOF = '#d5d5d0';    // white membrane roof (aerials)
const RED = '#7a1f25';     // portico pediment
// floor lines: ground 0-4.6 (plinth 0.85), then 4.1 m storeys
const FL = [[0, 4.6], [4.6, 4.1], [8.7, 4.1], [12.8, 4.1]];
const TOP3 = 12.8, TOP4 = 16.9, PAR3 = 13.3, PAR4 = 17.5, ROOF3 = 12.95, ROOF4 = 17.05, TOWER = 20.4;

// OSM footprint w240326474 (ring) and the BPDA step split
const P = {
  NE: [-78.4, 341.0], SE: [-82.8, 381.1], SW: [-156.8, 372.9], NW: [-152.3, 332.8],
  stepW: [-154.7, 354.2], stepM: [-104.4, 360.9], stepN: [-103.5, 353.4], stepE: [-80.0, 356.0],
};
const NORTH_POLY = [P.NW, [-120.7, 336.3], [-114.1, 337.1], [-110.3, 337.5], [-85.6, 340.2], [-83.3, 340.5], P.NE, [-78.7, 344.4], P.stepE, P.stepN, P.stepM, P.stepW];
const SOUTH_POLY = [P.stepW, P.stepM, P.stepN, P.stepE, P.SE, P.SW];
const OSM_POLY = [P.SE, P.SW, P.NW, [-120.7, 336.3], [-114.1, 337.1], [-110.3, 337.5], [-85.6, 340.2], [-83.3, 340.5], P.NE, [-78.7, 344.4]];

export async function build(ctx) {
  const K = getKit(ctx), B = K.builder('ryder-hall');
  const kit = new Kit(ctx, { seed: 'ryder-hall' });
  const THREE = ctx.THREE;
  const wallB = kit.bucket('wall', BRICK, 'brick');
  const trimB = kit.bucket('trim', STONE, 'limestone');
  const frameB = kit.bucket('frame', FRAME);
  const roofB = kit.bucket('roof', ROOF);
  const redB = kit.bucket('wall', RED, '');
  const glassB = kit.bucket('glass', GLASS);
  const litB = kit.bucket('glassLit', GLASS);
  const woodB = kit.bucket('frame', '#6e4f33');
  let litSeed = 0;

  const WIN_G = { sill: 1.0, head: 3.6 }, WIN_U = { sill: 0.55, head: 3.2 };
  const TYPES = {
    W: { w: 3.3, v: 3, h: 2, bay: 4.3, centre: true },
    N: { w: 1.5, v: 1, h: 2, bay: 2.3 },
    M: { w: 1.6, v: 2, h: 2, bay: 1.6 },
  };
  /** lay out a bay sequence from u0: tokens 'W','N' (one window per bay) or numbers (solid pier width) or
   *  'D' (8.15 m double bay: two wide windows). Returns openings [{c, t}] and end u. */
  function lay(u0, seq) {
    const out = []; let u = u0;
    for (const s of seq) {
      if (typeof s === 'number') { u += s; continue; }
      if (s === 'D') { out.push({ c: u + 2.05, t: 'W' }, { c: u + 6.1, t: 'W' }); u += 8.15; continue; }
      const T = TYPES[s]; out.push({ c: u + T.bay / 2, t: s }); u += T.bay;
    }
    return { open: out, end: u };
  }
  /** one window opening (facadeKit window + heavy centre mullion + cast-stone lintel block) */
  function win(F, c, t, y0, ground) {
    const T = TYPES[t], g = ground ? WIN_G : WIN_U;
    const ua = c - T.w / 2, ub = c + T.w / 2, ya = y0 + g.sill, yb = y0 + g.head;
    const w = { type: 'punched', recess: 0.16, frame: FRAME, glass: GLASS, mullions: { v: T.v, h: T.h }, sill_depth: 0.05 };
    kit.window(F, [ua, ub, ya, yb, w], trimB, wallB, ((litSeed++ * 7919) % 100) < 33);
    if (T.centre) kit.fbox(F, frameB, c - 0.09, c + 0.09, ya, yb, -0.16, -0.08, 'nlr');
    kit.fbox(F, trimB, ua - 0.2, ub + 0.2, yb + 0.02, yb + 0.5, 0, 0.1, 'nlrud');
    return [ua, ub, ya, yb];
  }
  /** brick wall run on frame F from u0..u1 with the given openings on floors fl[] (FL indices), plain wall up to top,
   *  parapet to par (with coping), plinth (cast stone) unless noBase. doors: [{c, w, h, door}] ground-floor holes. */
  function run(F, u0, u1, open, floors, top, par, o = {}) {
    for (const fi of floors) {
      const [y0, fh] = FL[fi], g = fi === 0, holes = [];
      for (const op of open) {
        if (o.skip && o.skip(op, fi)) continue;
        const T = TYPES[op.t], s = g ? WIN_G : WIN_U;
        holes.push([op.c - T.w / 2, op.c + T.w / 2, y0 + s.sill, y0 + s.head, op]);
      }
      if (g) for (const d of o.doors || []) holes.push([d.c - d.w / 2, d.c + d.w / 2, 0, d.h, { door: d }]);
      kit.wallWithHoles(F, wallB, u0, u1, y0, Math.min(y0 + fh, top), holes);
      for (const h of holes) {
        if (h[4].door) door(F, h[4].door);
        else win(F, h[4].c, h[4].t, y0, g);
      }
    }
    const yTop = FL[floors[floors.length - 1]][0] + FL[floors[floors.length - 1]][1];
    if (top > yTop + 0.01) kit.quad(F, wallB, 'n', u0, u1, yTop, top, 0, 0);
    if (par > top) {
      kit.fbox(F, wallB, u0, u1, top, par, -0.3, 0, 'ns');
      kit.fbox(F, trimB, u0 - 0.03, u1 + 0.03, par, par + 0.1, -0.35, 0.05, 'nud');
    }
    if (!o.noBase && floors[0] === 0) {
      const cuts = (o.doors || []).map((d) => [d.c - d.w / 2, d.c + d.w / 2]).sort((p, q) => p[0] - q[0]);
      let u = u0;
      for (const [a, b] of cuts) { if (a > u) kit.fbox(F, trimB, u, a, -0.3, 0.85, 0, 0.06, 'nudlr'); u = Math.max(u, b); }
      if (u < u1) kit.fbox(F, trimB, u, u1, -0.3, 0.85, 0, 0.06, 'nudlr');
      // pier bases: slightly deeper blocks at every pier between openings (f2_0 / xN1)
      const ops = open.filter((op) => !(o.skip && o.skip(op, 0))).map((op) => [op.c - TYPES[op.t].w / 2, op.c + TYPES[op.t].w / 2]).sort((p, q) => p[0] - q[0]);
      for (let k = 0; k < ops.length - 1; k++) {
        const a = ops[k][1], b = ops[k + 1][0];
        if (b - a > 0.5) kit.fbox(F, trimB, a + 0.05, b - 0.05, -0.3, 1.0, 0, 0.12, 'nudlr');
      }
    }
  }
  /** recessed door: reveals, glazed (white-framed) or wooden leaves */
  function door(F, d) {
    const r = 0.3, ua = d.c - d.w / 2, ub = d.c + d.w / 2, yb = d.h;
    kit.quad(F, wallB, 'r', ua - 0.001, ua, 0, yb, -r, 0);
    kit.quad(F, wallB, 'l', ub, ub + 0.001, 0, yb, -r, 0);
    kit.quad(F, wallB, 'd', ua, ub, yb, yb + 0.001, -r, 0);
    if (d.glass === false) {
      kit.quad(F, woodB, 'n', ua, ub, 0, yb, -r, -r);
      kit.fbox(F, woodB, ua + 0.12, ub - 0.12, 0.9, 1.0, -r, -r + 0.04, 'nud');
      kit.quad(F, glassB, 'n', ua + 0.25, ub - 0.25, 1.2, yb - 0.3, -r + 0.01, -r + 0.01);
      return;
    }
    kit.quad(F, litB, 'n', ua, ub, 0, yb, -r, -r);
    const leaves = d.type === 'double' ? 2 : 1;
    for (let k = 0; k <= leaves; k++) { const u = ua + (d.w * k) / leaves; kit.fbox(F, frameB, u - 0.06, u + 0.06, 0, yb, -r, -r + 0.06, 'nlr'); }
    kit.fbox(F, frameB, ua, ub, yb - 0.08, yb, -r, -r + 0.06, 'nd');
    kit.fbox(F, frameB, ua, ub, 0.0, 0.25, -r, -r + 0.06, 'nu');
  }
  const shift = (p, F, d) => [p[0] + F.n[0] * d, p[1] + F.n[1] * d];
  /** projecting bay on frame F (u0..u1, out d): front frame + side returns from y0..y1 (+coping), returns front frame */
  function bayFrame(F, a, u0, u1, d, y0, y1, cope = true) {
    const pa = [a[0] + F.t[0] * u0, a[1] + F.t[1] * u0], pb = [a[0] + F.t[0] * u1, a[1] + F.t[1] * u1];
    const G = kit.frame(shift(pa, F, d), shift(pb, F, d));
    kit.quad(F, wallB, 'l', u0, u0 + 0.001, y0, y1, 0, d);
    kit.quad(F, wallB, 'r', u1 - 0.001, u1, y0, y1, 0, d);
    if (cope) kit.fbox(G, trimB, -0.05, G.len + 0.05, y1, y1 + 0.12, -d - 0.05, 0.06, 'nudlr');
    return G;
  }
  // building axis (along the long facades) for rooftop boxes
  const AX = [(P.SE[0] - P.SW[0]) / 74.45, (P.SE[1] - P.SW[1]) / 74.45];
  function rbox(bk, cx, cz, w, d, y0, y1) {
    const F = kit.frame([cx - AX[0] * w / 2, cz - AX[1] * w / 2], [cx + AX[0] * w / 2, cz + AX[1] * w / 2]);
    kit.fbox(F, bk, 0, w, y0, y1, -d / 2, d / 2, 'nsudlr');
  }
  function roofPoly(poly, y) {
    const ring = poly.slice();
    const shape = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
    const rg = new THREE.ShapeGeometry(shape); rg.rotateX(-Math.PI / 2); rg.translate(0, y, 0);
    const pos = rg.attributes.position, idx = rg.index.array;
    for (let k = 0; k < idx.length; k += 3) {
      const v = [idx[k], idx[k + 1], idx[k + 2]].map((i) => [pos.getX(i), pos.getY(i), pos.getZ(i)]);
      roofB.tri(v[0], v[1], v[2], [0, 1, 0], [v[0][0], v[0][2]], [v[1][0], v[1][2]], [v[2][0], v[2][2]]);
    }
  }

  // ============================================================== NORTH facade (Centennial Common), a = NE, b = NW
  const fN = kit.frame(P.NE, P.NW);           // 74.35 m
  {
    // round 3 (Commons 2008 frontal, 53 px/m on the W windows): 7 W + N, a 3.2 m entry bay, then 9 W
    const A = lay(0.9, ['W', 'W', 'W', 'W', 'W', 'W', 'W', 'N']);           // -> 33.3 (wall run stops at the bay, 32.0)
    const C = lay(34.8, ['W', 'W', 'W', 'W', 'W', 'W', 'W', 'W', 'W']);      // -> 73.5 (corner pier 1.35)
    run(fN, 0, 32.0, A.open, [0, 1, 2], TOP3, PAR3);
    run(fN, 35.2, fN.len, C.open, [0, 1, 2], TOP3, PAR3);
    // entry bay (u 32.0-35.2, projects 0.35, up to 14.3); the portico stands on the main wall at u 31.95
    const G = bayFrame(fN, P.NE, 32.0, 35.2, 0.35, 0, 14.3);
    const Eo = [{ c: 1.6, t: 'M' }];
    run(G, 0, G.len, Eo, [0, 1, 2], 14.3, 14.3, { skip: (op, fi) => fi === 0, doors: [{ c: 1.0, w: 1.3, h: 2.8, type: 'double' }] });
    // raised bay box over the roof (BPDA 14.5 level, 5 m deep) + glass pyramid skylight (Commons 2008)
    const ins = (u, w) => fN.L(u, 0, w);
    { const F2 = kit.frame([ins(32.0, -5)[0], ins(32.0, -5)[2]], [ins(32.0, 0)[0], ins(32.0, 0)[2]]); kit.quad(F2, wallB, 'n', 0, F2.len, ROOF3, 14.3, 0, 0); }
    { const F3 = kit.frame([ins(35.2, 0)[0], ins(35.2, 0)[2]], [ins(35.2, -5)[0], ins(35.2, -5)[2]]); kit.quad(F3, wallB, 'n', 0, F3.len, ROOF3, 14.3, 0, 0); }
    { const F4 = kit.frame([ins(35.2, -5)[0], ins(35.2, -5)[2]], [ins(32.0, -5)[0], ins(32.0, -5)[2]]); kit.quad(F4, wallB, 'n', 0, F4.len, ROOF3, 14.3, 0, 0); }
    kit.fbox(fN, roofB, 32.0, 35.2, 14.28, 14.3, -5, 0.35, 'u');
    pyramid(fN.L(33.6, 14.3, -2.3), 1.25, 3.6);
    portico(fN, 31.95);
    // wall lanterns (orange lights in the Commons photo, u 27.75 / 42.75)
    for (const u of [27.75, 42.75]) { const p = fN.L(u, 0, 0.08); B.box(0.25, 0.35, 0.16, p[0], 3.0, p[2], Math.atan2(fN.n[0], fN.n[1]), 'lamp'); }
  }
  // glass pyramid: apex above centre c (world [x,y,z]), half-base hb, height h — axis-aligned to the building
  function pyramid(c, hb, h) {
    const t = AX, n = [-AX[1], AX[0]];
    const cor = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [c[0] + (t[0] * a + n[0] * b) * hb, c[1], c[2] + (t[1] * a + n[1] * b) * hb]);
    const ap = [c[0], c[1] + h, c[2]];
    for (let k = 0; k < 4; k++) {
      const p = cor[k], q = cor[(k + 1) % 4];
      const e1 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], e2 = [ap[0] - p[0], ap[1] - p[1], ap[2] - p[2]];
      let nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const mx = (p[0] + q[0]) / 2 - c[0], mz = (p[2] + q[2]) / 2 - c[2];
      if (nn[0] * mx + nn[2] * mz < 0) nn = nn.map((v) => -v);
      const L = Math.hypot(...nn); nn = nn.map((v) => v / L);
      litB.tri(p, q, ap, nn, [0, 0], [1, 0], [0.5, 1]);
      // white frame ribs (edges) + mid rib
      for (const [s, e] of [[p, ap], [[(p[0] + q[0]) / 2, p[1], (p[2] + q[2]) / 2], ap]]) rib(s, e, nn);
    }
    rbox(frameB, c[0], c[2], hb * 2 + 0.2, hb * 2 + 0.2, c[1] - 0.02, c[1] + 0.25);
  }
  function rib(s, e, nn) {
    const d = [e[0] - s[0], e[1] - s[1], e[2] - s[2]], L = Math.hypot(...d);
    const side = [d[1] * nn[2] - d[2] * nn[1], d[2] * nn[0] - d[0] * nn[2], d[0] * nn[1] - d[1] * nn[0]], sl = Math.hypot(...side) || 1;
    const w = 0.05 / sl, o = 0.02;
    const off = (p, k) => [p[0] + side[0] * w * k + nn[0] * o, p[1] + side[1] * w * k + nn[1] * o, p[2] + side[2] * w * k + nn[2] * o];
    const a = off(s, -1), b = off(s, 1), c2 = off(e, 1), d2 = off(e, -1);
    frameB.tri(a, b, c2, nn, [0, 0], [0, 0], [0, 0]); frameB.tri(a, c2, d2, nn, [0, 0], [0, 0], [0, 0]);
    void L;
  }
  // white gabled portico with dark-red pediment, 2 square columns + 2 wall pilasters (Commons 2008 / Mapillary 2021)
  function portico(G, c) {
    const w = 3.6, dep = 2.2, colH = 3.0, ped = 1.05, u0 = c - w / 2, u1 = c + w / 2;
    for (const u of [u0 + 0.15, u1 - 0.15]) {
      kit.fbox(G, frameB, u - 0.16, u + 0.16, 0.15, colH, dep - 0.42, dep - 0.1, 'nlrs');
      kit.fbox(G, frameB, u - 0.14, u + 0.14, 0.15, colH, 0, 0.12, 'nlr');
    }
    kit.fbox(G, frameB, u0 - 0.1, u1 + 0.1, colH, colH + 0.32, 0, dep, 'nlrsd');           // entablature
    // pediment (tympanum both faces red, raking cornices white, roof slopes white)
    const yb = colH + 0.32, apx = c;
    const L = (u, y, ww) => G.L(u, y, ww);
    const nF = [G.n[0], 0, G.n[1]];
    redB.tri(L(u0, yb, dep), L(u1, yb, dep), L(apx, yb + ped, dep), nF, [0, 0], [1, 0], [0.5, 1]);
    for (const s of [-1, 1]) {
      const ue = s < 0 ? u0 - 0.12 : u1 + 0.12;
      const p0 = L(ue, yb - 0.02, dep + 0.06), p1 = L(apx, yb + ped + 0.08, dep + 0.06), p2 = L(apx, yb + ped + 0.08, 0), p3 = L(ue, yb - 0.02, 0);
      const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], e2 = [p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]];
      let nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      if (nn[1] < 0) nn = nn.map((v) => -v);
      const ln = Math.hypot(...nn); nn = nn.map((v) => v / ln);
      frameB.tri(p0, p1, p2, nn, [0, 0], [0, 0], [0, 0]); frameB.tri(p0, p2, p3, nn, [0, 0], [0, 0], [0, 0]);
      // raking cornice front strip
      const q0 = L(ue, yb - 0.02, dep + 0.07), q1 = L(apx, yb + ped + 0.08, dep + 0.07), q2 = L(apx, yb + ped - 0.12, dep + 0.07), q3 = L(ue, yb - 0.2, dep + 0.07);
      frameB.tri(q0, q1, q2, nF, [0, 0], [0, 0], [0, 0]); frameB.tri(q0, q2, q3, nF, [0, 0], [0, 0], [0, 0]);
    }
    kit.fbox(G, frameB, u0 - 0.1, u1 + 0.1, yb - 0.02, yb + 0.12, dep, dep + 0.07, 'n');   // horizontal cornice
    // white square plaque + "Northeastern / UNIVERSITY" (white on red)
    kit.fbox(G, frameB, apx - 0.16, apx + 0.16, yb + 0.42, yb + 0.74, dep, dep + 0.03, 'n');
    const sp = G.L(apx, 0, dep + 0.05), rot = Math.atan2(G.n[0], G.n[1]);
    B.sign('Northeastern', { x: sp[0], z: sp[2], y: yb + 0.2, h: 0.17, rotY: rot, style: 'white' });
    B.sign('UNIVERSITY', { x: sp[0], z: sp[2], y: yb + 0.08, h: 0.08, rotY: rot, style: 'white' });
    // grey metal shed canopy to the west of the portico (Commons)
    const cs = G.L(u1 + 1.6, 0, 1.0);
    B.box(3.0, 0.12, 2.0, cs[0], 3.05, cs[2], rot, 'mech');
    const lp = G.L(c, 0, 1.0); B.box(0.5, 0.06, 0.5, lp[0], colH - 0.06, lp[2], rot, 'lamp');
    ctx.colliders.addBox(G.L(u0 + 0.15, 0, dep - 0.26)[0], G.L(u0 + 0.15, 0, dep - 0.26)[2], 0.4, 0.4, rot, 0, colH);
    ctx.colliders.addBox(G.L(u1 - 0.15, 0, dep - 0.26)[0], G.L(u1 - 0.15, 0, dep - 0.26)[2], 0.4, 0.4, rot, 0, colH);
  }

  // ============================================================== WEST facade (Leon St), a = NW, b = SW
  const fW = kit.frame(P.NW, P.SW);           // 40.35 m; step at u 21.5; tower bay u 35.1-40.35 projects 0.5
  {
    const A = lay(0.9, ['N', 'N', 'W', 'W', 'W', 'N']);                       // -> 20.7 (+0.8 pier to the step)
    run(fW, 0, 21.5, A.open, [0, 1, 2], TOP3, PAR3);
    const S = lay(21.5 + 0.35, ['W', 'W', 'W']);                              // -> 34.75
    run(fW, 21.5, 35.1, S.open, [0, 1, 2, 3], TOP4, PAR4);
    // SW stair tower bay: one narrow window per upper floor, wooden door in a cast-stone surround (xSW / xW2)
    const G = bayFrame(fW, P.NW, 35.1, 40.35 + 0.5, 0.5, 0, TOWER, false);
    const dc = 2.3;
    run(G, 0, G.len, [{ c: dc + 0.35, t: 'N' }], [0, 1, 2, 3], TOWER, TOWER + 0.4, { skip: (op, fi) => fi === 0, doors: [{ c: dc, w: 1.7, h: 2.9, type: 'door', glass: false, door: '#6e4f33' }] });
    // door surround, hood and name plaque (cast stone)
    kit.fbox(G, trimB, dc - 1.2, dc - 0.85, 0, 3.05, 0, 0.12, 'nlru');
    kit.fbox(G, trimB, dc + 0.85, dc + 1.2, 0, 3.05, 0, 0.12, 'nlru');
    kit.fbox(G, trimB, dc - 1.35, dc + 1.35, 3.05, 3.4, 0, 0.3, 'nlrud');
    kit.fbox(G, trimB, dc - 1.25, dc + 1.25, 3.4, 3.48, 0, 0.22, 'nlru');
    kit.fbox(G, trimB, dc - 1.0, dc + 1.0, 4.05, 4.55, 0, 0.04, 'nlrud');
    const pp = G.L(dc, 0, 0.06), rot = Math.atan2(G.n[0], G.n[1]);
    void pp; // the plaque text is not legible in any reference: blank plaque (spec.md)
    const lp = G.L(dc + 1.6, 0, 0.08); B.box(0.22, 0.32, 0.15, lp[0], 2.6, lp[2], rot, 'lamp');
    ctx.colliders.addBox(G.L(dc, 0, 0.15)[0], G.L(dc, 0, 0.15)[2], 2.7, 0.3, rot, 0, 3.5);
  }

  // ============================================================== SOUTH facade (Ryder Lot), a = SW, b = SE
  const fS = kit.frame(P.SW, P.SE);           // 74.45 m; tower u -0.5..7.7 rises to 20.4
  {
    run(fS, -0.5, 7.7, [{ c: 3.6, t: 'N' }], [0, 1, 2, 3], TOWER, TOWER + 0.4);
    const D = lay(7.7 + 0.8, ['D', 'D', 'D', 'D', 'D', 'D', 'D', 'D']);       // -> 73.7 (+0.75 corner pier)
    run(fS, 7.7, fS.len, D.open, [0, 1, 2, 3], TOP4, PAR4);
  }
  // tower: east + north faces above the main roof, roof + coping
  {
    const tNW = shift([P.NW[0] + fW.t[0] * 35.1, P.NW[1] + fW.t[1] * 35.1], fW, 0.5);
    const tSW = [P.SW[0] - AX[0] * 0.5, P.SW[1] - AX[1] * 0.5];
    const tSE = [P.SW[0] + AX[0] * 7.7, P.SW[1] + AX[1] * 7.7];
    const tNE = [tNW[0] + AX[0] * 8.2, tNW[1] + AX[1] * 8.2];
    const fE = kit.frame(tSE, tNE), fNn = kit.frame(tNE, tNW);
    kit.quad(fE, wallB, 'n', 0, fE.len, ROOF4, TOWER, 0, 0);
    kit.quad(fNn, wallB, 'n', 0, fNn.len, ROOF4, TOWER, 0, 0);
    for (const F of [fE, fNn]) {
      kit.fbox(F, wallB, 0, F.len, TOWER, TOWER + 0.4, -0.3, 0, 'ns');
      kit.fbox(F, trimB, -0.03, F.len + 0.03, TOWER + 0.4, TOWER + 0.5, -0.35, 0.05, 'nud');
    }
    roofPoly([tSW, tSE, tNE, tNW].slice().reverse(), TOWER + 0.1);
    ctx.colliders.addPolygon([tSW, tSE, tNE, tNW], 0, TOWER);
  }

  // ============================================================== EAST facade (faces the Southwest Corridor), a = SE, b = NE
  // No close photos (only oblique distant views from the Common): narrow-window rhythm + door inferred.
  const fE = kit.frame(P.SE, P.NE);           // 40.34 m; step at u 25.25
  {
    const S = lay(0.5, ['N', 'N', 'N', 'N', 'N', 'N', 'N', 'N', 'N', 'N']);   // -> 23.5
    run(fE, 0, 25.25, S.open, [0, 1, 2, 3], TOP4, PAR4);
    const Nn = lay(25.25 + 0.6, ['N', 'N', 'N', 'N', 3.0, 'N']);              // door bay 35.05-38.05
    run(fE, 25.25, fE.len, [...Nn.open, { c: 36.55, t: 'N', up: true }], [0, 1, 2], TOP3, PAR3,
      { skip: (op, fi) => op.up && fi === 0, doors: [{ c: 36.55, w: 1.8, h: 2.8, type: 'double' }] });
    const cp = fE.L(36.55, 0, 0.75), rot = Math.atan2(fE.n[0], fE.n[1]);
    B.box(2.6, 0.18, 1.5, cp[0], 3.1, cp[2], rot, 'mech');
  }

  // ============================================================== step walls of the 4th storey above the north roof
  {
    const runs = [[P.stepM, P.stepW, ['W', 'W', 'W', 'W', 'W', 'W', 'W', 'W', 'W', 'W', 'W'], 1.0],
      [P.stepN, P.stepM, ['W'], 1.6], [P.stepE, P.stepN, ['W', 'W', 'W', 'W', 'W'], 1.0]];
    for (const [a, b, seq, u0] of runs) {
      const F = kit.frame(a, b);
      run(F, 0, F.len, lay(u0, seq).open, [3], TOP4, PAR4, { noBase: true });
      kit.quad(F, wallB, 'n', 0, F.len, ROOF3, TOP3, 0, 0);
    }
  }

  // ============================================================== roofs + rooftop items (BPDA levels, Esri aerial)
  roofPoly(NORTH_POLY.slice().reverse(), ROOF3);
  roofPoly(SOUTH_POLY.slice().reverse(), ROOF4);
  // round skylight drum (BPDA 15.5 ring r 3.9 at (-108.1,354.8)) with a low cone
  {
    const cx = -108.1, cz = 354.8, r = 3.9, seg = 20, y0 = ROOF3, y1 = 15.3, ya = 15.9;
    for (let k = 0; k < seg; k++) {
      const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2;
      const p0 = [cx + Math.cos(a0) * r, cz + Math.sin(a0) * r], p1 = [cx + Math.cos(a1) * r, cz + Math.sin(a1) * r];
      const am = (a0 + a1) / 2, nn = [Math.cos(am), 0, Math.sin(am)];
      roofB.tri([p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y1, p1[1]], nn, [0, 0], [0, 0], [0, 0]);
      roofB.tri([p0[0], y0, p0[1]], [p1[0], y1, p1[1]], [p0[0], y1, p0[1]], nn, [0, 0], [0, 0], [0, 0]);
      const cn = [Math.cos(am) * 0.15, 0.99, Math.sin(am) * 0.15];
      litB.tri([p0[0], y1, p0[1]], [p1[0], y1, p1[1]], [cx, ya, cz], cn, [0, 0], [1, 0], [0.5, 1]);
    }
  }
  rbox(roofB, -140.5, 352.7, 6.6, 6.7, ROOF3, 17.0);              // penthouse on the north roof (BPDA 17.0)
  kit.fbox(kit.frame([-143.8, 349.3], [-137.2, 350.0]), trimB, -0.05, 6.7, 17.0, 17.1, -0.05, 0.05, 'nud');
  B.roofUnits([
    [-144.0, 367.6, 2.8, 5.4, 3.4, -0.11],    // BPDA 21.5 unit (Esri: AHU with fans)
    [-97.6, 364.9, 5.9, 2.9, 3.0, -0.11],     // BPDA 20.5 (mech cluster, Esri)
    [-94.5, 358.8, 4.0, 3.5, 2.0, -0.11],
    [-119.4, 375.7, 4.3, 4.6, 3.0, -0.11],    // BPDA 20.5
    [-98.4, 356.0, 2.4, 3.1, 2.4, -0.11],     // BPDA 19.5
    [-99.0, 371.2, 5.5, 2.2, 1.2, -0.11],
    [-120.0, 369.0, 2.5, 2.0, 1.0, -0.11],
  ], ROOF4 - 0.05, 'mech');
  B.roofUnits([[-139.0, 341.5, 2.2, 1.6, 1.0, -0.11], [-96.5, 345.5, 1.8, 1.8, 1.0, -0.11], [-128.0, 345.0, 1.4, 1.4, 0.8, -0.11]], ROOF3 - 0.05, 'mech');

  ctx.colliders.addPolygon(SOUTH_POLY, 0, PAR4);
  ctx.colliders.addPolygon(NORTH_POLY, 0, PAR3);

  const km = kit.flush();
  const r = B.flush();
  let tris = r.tris;
  for (const m of km) tris += m.geometry.attributes.position.count / 3;
  K.label({ name: 'Ryder Hall', zh: '莱德楼', poly: OSM_POLY, teleport: { x: -110, z: 296, yaw: 186 } });
  console.log('[b/westvillage/ryder-hall]', 'draw calls', km.length + r.drawCalls, '(kit', km.length, '+ B', r.drawCalls, ')', 'tris', Math.round(tris));
}
