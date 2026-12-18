// 716 Columbus Avenue (Northeastern University offices + ResMail), Columbus Ave / Burke St / Benton St.
// 1:1 rebuild, round 2, region `columbus`. Spec: research/buildings/columbus-716/spec.md (+ facades/*.json).
//
// A 1920s six-storey reinforced-concrete loft on a U plan, with the light court open to the SE.
// - Buff brick upper floors: windows in groups of three with red brick spandrels.
// - Corner pavilions: two windows between projecting piers that rise above the crenellated parapet, with a diamond ornament.
// - Rusticated pink-brown cast-stone ground storey with a base cornice.
// - Arched main entrance on Columbus Ave with lanterns and roundels.
// - "NORTHEASTERN UNIVERSITY" carved in the Columbus Ave frieze.
// - Blank cream EIFS walls at the SE wing ends.
// - BPDA rooftop penthouses, condensers and the sloped roof-light/PV rows, plus the 1-storey court infill and the notch tower.
//
// Geometry uses the shared facadeKit primitives (frame/quad/fbox/wallWithHoles/window) through a custom runner,
// because the bays are not uniform (pavilion | groups of 3 | pavilion).
// Draw calls: brick, spandrel, stone, glass, glassLit, frame, roof, eifs (kit materials) + lobby glass + 1 sign atlas = 10.
import { Kit } from '../../lib/facadeKit.js';
import { label, canvasTexture, THREE } from './_kit/index.js';

export const meta = {
  name: '716 Columbus Avenue (Northeastern University)',
  zh: '东北大学哥伦布大道716号楼',
  region: 'columbus',
  sources: [
    'bpda:BOS-HM1OW-OWA0P-0O05O', 'bpda:ortho-2023', 'esri:aerial (reference only)',
    'mapillary:2137180666881827', 'mapillary:2366454187523994', 'mapillary:525190791824574', 'mapillary:1695589658651212',
    'mapillary:4166936023596508', 'mapillary:199193631894467', 'mapillary:195862305694537', 'mapillary:3236881766590768',
    'mapillary:1119452257128745', 'mapillary:2405929030236158',
  ],
};
export const replaces = ['w29650867'];
export const claimsPois = ['Northeastern University ResMail'];

// OSM w29650867, reversed so that every edge a->b has the outward normal on its right (facadeKit convention).
const R = [[302.1, 241.6], [326.3, 274.5], [338.8, 265.3], [325.7, 247.5], [334.8, 240.9], [344.1, 253.5], [340.3, 256.3],
  [342.8, 259.6], [346.6, 256.8], [349.3, 260.5], [361.8, 251.2], [334.5, 214.1]];
const NOTCH = [[344.1, 253.5], [340.3, 256.3], [342.8, 259.6], [346.6, 256.8]];           // tower to 28.8 (BPDA)
const INFILL = [[334.8, 240.9], [339.0, 246.5], [329.7, 253.2], [325.7, 247.5]];          // 1-storey court infill, 5 m

const C = { brick: '#cbb193', red: '#94604f', stone: '#ad9785', frame: '#2c3a33', glass: '#4a7272', eifs: '#d3c9b4', roof: '#d6d6d0' };
const Y = { base: 5.0, corn: 5.6, course: 5.85, frieze: 23.15, top: 25.1, roof: 24.2, pier: 26.1, pav: 25.6 };
const SILLS = [5.85, 9.52, 13.19, 16.86, 20.53];
const WH = 2.65;                                        // heads ~0.17 m under the next spandrel
const wh = (s) => Math.min(WH, Y.frieze - 0.12 - s);   // top floor stops under the frieze moulding

// building frame (Columbus Ave direction) for BPDA superstructures: world = O + u*E1 + v*E2
const O = [302.1, 241.6], E1 = [0.7624, -0.6471], E2 = [0.6471, 0.7624];
const W = (u, v) => [O[0] + u * E1[0] + v * E2[0], O[1] + u * E1[1] + v * E2[1]];

export async function build(ctx) {
  const kit = new Kit(ctx, { seed: 'columbus-716' });
  const B = {
    brick: kit.bucket('wall', C.brick, 'brick'),
    red: kit.bucket('wall', C.red, 'brick'),
    stone: kit.bucket('trim', C.stone, 'limestone'),
    frame: kit.bucket('frame', C.frame),
    glass: kit.bucket('glass', C.glass),
    lit: kit.bucket('glassLit', C.glass),
    lobby: kit.bucket('glassLit', '#7c6246'),   // warm lit vestibule / lanterns
    roof: kit.bucket('roof', C.roof),
    eifs: kit.bucket('wall', C.eifs, 'stucco'),
  };
  const winUp = { type: 'punched', recess: 0.12, glass: C.glass, frame: C.frame, mullions: { v: 1, h: 2 }, sill_depth: 0 };
  const winG = { type: 'punched', recess: 0.18, glass: C.glass, frame: C.frame, mullions: { v: 2, h: 2 }, sill_depth: 0.08 };
  const winCourt = { ...winUp, recess: 0.12 };
  const signs = [];   // atlas planes: {F, u, y, w, h, d, rect:[u0,v0,u1,v1]}

  // ---------------------------------------------------------------- helpers
  const rand = (() => { let s = 716; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  // horizontal strips (rustication, bands) that skip the holes they would cover
  function strips(F, bk, u0, u1, ya, yb, d, holes, faces = 'nud') {
    const cut = holes.filter((h) => h[2] < yb - 1e-3 && h[3] > ya + 1e-3).map((h) => [h[0], h[1]]).sort((p, q) => p[0] - q[0]);
    let u = u0;
    for (const [ha, hb] of cut) { if (ha > u + 0.01) kit.fbox(F, bk, u, ha, ya, yb, 0, d, faces + 'lr'); u = Math.max(u, hb); }
    if (u1 > u + 0.01) kit.fbox(F, bk, u, u1, ya, yb, 0, d, faces + (u > u0 ? 'l' : ''));
  }
  // recessed panel (opening with reveals in `revB`, back face in `backB`)
  function panel(F, revB, backB, ua, ub, ya, yb, r) {
    kit.quad(F, revB, 'r', ua - 0.001, ua, ya, yb, -r, 0);
    kit.quad(F, revB, 'l', ub, ub + 0.001, ya, yb, -r, 0);
    kit.quad(F, revB, 'u', ua, ub, ya - 0.001, ya, -r, 0);
    kit.quad(F, revB, 'd', ua, ub, yb, yb + 0.001, -r, 0);
    kit.quad(F, backB, 'n', ua, ub, ya, yb, -r, -r);
  }
  function triF(F, bk, pts, w) { // planar polygon fan in the facade plane at depth w (pts: [u,y])
    const N = [F.n[0], 0, F.n[1]];
    for (let k = 1; k < pts.length - 1; k++) bk.tri(F.L(pts[0][0], pts[0][1], w), F.L(pts[k][0], pts[k][1], w), F.L(pts[k + 1][0], pts[k + 1][1], w), N, pts[0], pts[k], pts[k + 1]);
  }
  function prismWalls(poly, y0, y1, bk) { // poly in the R orientation (outward = right of a->b)
    for (let i = 0; i < poly.length; i++) { const F = kit.frame(poly[i], poly[(i + 1) % poly.length]); kit.quad(F, bk, 'n', 0, F.len, y0, y1, 0, 0); }
  }
  function flat(poly, y, bk) {
    const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ShapeGeometry(shape); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    const p = g.attributes.position, idx = g.index.array;
    for (let k = 0; k < idx.length; k += 3) {
      const v = [idx[k], idx[k + 1], idx[k + 2]].map((i) => [p.getX(i), p.getY(i), p.getZ(i)]);
      bk.tri(v[0], v[1], v[2], [0, 1, 0], [v[0][0], v[0][2]], [v[1][0], v[1][2]], [v[2][0], v[2][2]]);
    }
  }
  function boxUV(u0, u1, v0, v1, y0, y1, bk, topBk = B.roof) { // box in the building frame
    const q = [W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)];
    const ring = [q[0], q[3], q[2], q[1]]; // outward-right orientation
    prismWalls(ring, y0, y1, bk); flat(q, y1, topBk);
  }

  // ---------------------------------------------------------------- street facades (Columbus / Burke / Benton)
  function layout(segs, len) {
    const tot = segs.reduce((s, g) => s + g.w * (g.n || 1), 0), k = len / tot;
    const cols = [], piers = [], parts = [];
    let u = 0;
    for (const s of segs) for (let i = 0; i < (s.n || 1); i++) {
      const u0 = u, u1 = u + s.w * k, m = (u0 + u1) / 2;
      if (s.type === 'pav') { for (const d of [-0.8, 0.8]) cols.push({ u: m + d, w: 1.5, kind: 'pav' }); piers.push([u0, u0 + 1.4], [u1 - 1.4, u1]); }
      else if (s.type === 'grp') for (const d of [-1.62, 0, 1.62]) cols.push({ u: m + d, w: 1.45, kind: 'grp' });
      else if (s.type === 'end') cols.push({ u: m, w: 1.2, kind: 'end' });
      parts.push({ type: s.type, u0, u1, m });
      u = u1;
    }
    return { cols, piers, parts };
  }

  function streetFacade(a, b, segs, o = {}) {
    const F = kit.frame(a, b), len = F.len;
    const { cols, piers, parts } = layout(segs, len);
    const ent = o.entrance ? { ...o.entrance, u: parts[o.entrance.part].m } : null;
    const svc = o.service ? { u: parts[0].m, w: 1.6, h: 2.7 } : null;
    // ---- ground storey (stone)
    const holes0 = [];
    for (const c of cols) {
      if (ent && Math.abs(c.u - ent.u) < 3.2) continue;
      if (svc && Math.abs(c.u - svc.u) < 1.5) continue;
      holes0.push([c.u - c.w / 2, c.u + c.w / 2, o.gSill ?? 2.0, 4.7, winG]);
      if (o.glassBlock) holes0.push([c.u - c.w / 2, c.u + c.w / 2, 0.35, 1.45, { block: true }]);
      else holes0.push([c.u - c.w / 2 + 0.08, c.u + c.w / 2 - 0.08, 0.3, 1.05, { grille: true }]);
    }
    if (ent) holes0.push([ent.u - 1.75, ent.u + 1.75, 0, 4.3, { ent: true }]);
    if (svc) holes0.push([svc.u - svc.w / 2, svc.u + svc.w / 2, 0, svc.h, { svc: true }]);
    kit.wallWithHoles(F, B.stone, 0, len, 0, Y.base, holes0);
    for (const h of holes0) {
      const t = h[4];
      if (t.ent || t.svc) continue;
      if (t.grille) {
        panel(F, B.stone, B.glass, h[0], h[1], h[2], h[3], 0.14);
        for (let u = h[0] + 0.1; u < h[1] - 0.05; u += 0.14) kit.fbox(F, B.frame, u - 0.02, u + 0.02, h[2], h[3], -0.08, -0.04, 'nlr');
        kit.fbox(F, B.frame, h[0], h[1], (h[2] + h[3]) / 2 - 0.03, (h[2] + h[3]) / 2 + 0.03, -0.08, -0.03, 'nud');
      } else if (t.block) {
        panel(F, B.stone, B.glass, h[0], h[1], h[2], h[3], 0.12);
        for (let k = 1; k < 6; k++) { const u = h[0] + ((h[1] - h[0]) * k) / 6; kit.fbox(F, B.stone, u - 0.015, u + 0.015, h[2], h[3], -0.12, -0.1, 'n'); }
        for (let k = 1; k < 5; k++) { const y = h[2] + ((h[3] - h[2]) * k) / 5; kit.fbox(F, B.stone, h[0], h[1], y - 0.015, y + 0.015, -0.12, -0.1, 'n'); }
      } else kit.window(F, h, B.stone, B.stone, rand() < 0.4);
    }
    // rustication courses + water table, base cornice, sill course
    for (let y = 0.35; y < Y.base - 0.3; y += 0.6) strips(F, B.stone, -0.04, len + 0.04, y + 0.06, y + 0.6, 0.04, holes0);
    strips(F, B.stone, -0.1, len + 0.1, 0, 0.35, 0.1, holes0.filter((h) => h[2] < 0.3));
    kit.fbox(F, B.stone, -0.22, len + 0.22, Y.base, Y.base + 0.25, 0, 0.12, 'nud');
    kit.fbox(F, B.stone, -0.22, len + 0.22, Y.base + 0.25, Y.corn, 0, 0.22, 'nud');
    kit.fbox(F, B.stone, -0.1, len + 0.1, Y.corn, Y.course, 0, 0.08, 'nud');
    if (ent) entrance(F, ent.u);
    if (svc) service(F, svc);

    // ---- upper floors (buff brick)
    const holes = [];
    for (const c of cols) for (let f = 0; f < SILLS.length; f++) {
      const s = SILLS[f];
      holes.push([c.u - c.w / 2, c.u + c.w / 2, s, s + wh(s), winUp]);
      if (c.kind === 'grp' && f > 0) holes.push([c.u - c.w / 2, c.u + c.w / 2, s - 0.85, s - 0.15, { red: true }]);
    }
    kit.wallWithHoles(F, B.brick, 0, len, Y.base, Y.top, holes);
    for (const h of holes) {
      if (h[4].red) panel(F, B.brick, B.red, h[0], h[1], h[2], h[3], 0.03);
      else kit.window(F, h, B.stone, B.brick, rand() < 0.35);
    }
    // frieze moulding, coping, parapet back
    kit.fbox(F, B.stone, -0.06, len + 0.06, Y.frieze, Y.frieze + 0.2, 0, 0.06, 'nud');
    kit.fbox(F, B.brick, 0, len, Y.roof, Y.top, -0.3, 0, 's');
    kit.fbox(F, B.stone, -0.05, len + 0.05, Y.top - 0.1, Y.top + 0.06, -0.35, 0.06, 'nud');
    // pavilion piers (rise above the parapet) + crenellated pavilion parapet + diamond
    for (const [p0, p1] of piers) {
      kit.fbox(F, B.brick, p0, p1, Y.corn, Y.pier, 0, 0.22, 'nlr');
      kit.fbox(F, B.brick, p0, p1, Y.top, Y.pier, -0.3, 0, 's');
      kit.fbox(F, B.stone, p0 - 0.05, p1 + 0.05, Y.pier, Y.pier + 0.14, -0.35, 0.28, 'nlrud');
      kit.fbox(F, B.stone, p0 - 0.04, p1 + 0.04, Y.frieze, Y.frieze + 0.2, 0.22, 0.28, 'nlrud');
    }
    for (const p of parts.filter((q) => q.type === 'pav')) {
      const i0 = p.u0 + 1.4, i1 = p.u1 - 1.4, m = p.m;
      kit.fbox(F, B.brick, i0, i1, Y.top, Y.pav, -0.3, 0, 'nsu');
      kit.fbox(F, B.stone, i0, i1, Y.pav, Y.pav + 0.08, -0.32, 0.04, 'nud');
      for (const d of [-0.9, 0, 0.9]) kit.fbox(F, B.brick, m + d - 0.22, m + d + 0.22, Y.pav + 0.08, Y.pav + 0.42, -0.3, 0, 'nlrsu');
      const dy = 24.25, r = 0.3;
      triF(F, B.stone, [[m, dy - r], [m + r, dy], [m, dy + r], [m - r, dy]], 0.04);
    }
    return { F, cols, parts };
  }

  // arched main entrance (Columbus Ave): segmental arch, vestibule with lit glass doors, soffit, steps, lanterns, roundels
  function entrance(F, u) {
    const c = 1.75, crown = 4.3, rise = 0.7, Rr = (c * c + rise * rise) / (2 * rise), yc = crown - Rr, D = 1.5;
    const a0 = Math.asin(c / Rr), seg = 10;
    const arc = (t, rad) => { const a = -a0 + (2 * a0 * t) / seg; return [u + Math.sin(a) * rad, yc + Math.cos(a) * rad]; };
    // spandrel fill above the arch (stone, facade plane) + voussoir ring + keystone
    for (let k = 0; k < seg; k++) {
      const p0 = arc(k, Rr), p1 = arc(k + 1, Rr), q0 = arc(k, Rr + 0.6), q1 = arc(k + 1, Rr + 0.6);
      const corner = k < seg / 2 ? [u - c, crown] : [u + c, crown];
      if ((k < seg / 2 ? p0[1] : p1[1]) < crown) triF(F, B.stone, [corner, p0, p1], 0);
      triF(F, B.stone, [p0, q0, q1, p1], 0.06);
      // intrados (soffit following the arch)
      const N = [-(Math.sin(-a0 + (2 * a0 * (k + 0.5)) / seg)) * F.t[0], -Math.cos(-a0 + (2 * a0 * (k + 0.5)) / seg), -(Math.sin(-a0 + (2 * a0 * (k + 0.5)) / seg)) * F.t[1]];
      B.stone.tri(F.L(p0[0], p0[1], 0.06), F.L(p1[0], p1[1], 0.06), F.L(p1[0], p1[1], -D), N, [0, 0], [1, 0], [1, 1]);
      B.stone.tri(F.L(p0[0], p0[1], 0.06), F.L(p1[0], p1[1], -D), F.L(p0[0], p0[1], -D), N, [0, 0], [1, 1], [0, 1]);
    }
    kit.fbox(F, B.stone, u - 0.28, u + 0.28, crown - 0.15, crown + 0.85, 0, 0.12, 'nlrud');
    // jambs + vestibule floor + back (lit glass doors) + frames
    const sp = yc + Math.cos(a0) * Rr;
    kit.quad(F, B.stone, 'r', u - c - 0.001, u - c, 0, sp, -D, 0.06);
    kit.quad(F, B.stone, 'l', u + c, u + c + 0.001, 0, sp, -D, 0.06);
    kit.fbox(F, B.stone, u - c - 0.12, u - c, 0, sp, 0, 0.06, 'n');
    kit.fbox(F, B.stone, u + c, u + c + 0.12, 0, sp, 0, 0.06, 'n');
    kit.quad(F, B.stone, 'u', u - c, u + c, 0.159, 0.16, -D, 0);
    for (let s = 0; s < 3; s++) kit.fbox(F, B.stone, u - c, u + c, 0.16 + s * 0.15, 0.31 + s * 0.15, -D, -0.55 - s * 0.32, 'nu');
    const yb = 0.61;
    kit.quad(F, B.lobby, 'n', u - c, u + c, yb, crown, -D, -D);
    kit.quad(F, B.frame, 'n', u - c, u + c, 0.16, yb, -D - 0.01, -D - 0.01);
    for (let k = 0; k <= 4; k++) { const x = u - c + (2 * c * k) / 4; kit.fbox(F, B.frame, x - 0.05, x + 0.05, yb, sp, -D, -D + 0.07, 'nlr'); }
    for (const y of [yb + 2.3, sp - 0.05]) kit.fbox(F, B.frame, u - c, u + c, y - 0.05, y + 0.05, -D, -D + 0.07, 'nud');
    for (let k = 1; k < 4; k++) { const x = u - c + (2 * c * k) / 4; kit.fbox(F, B.frame, x - 0.03, x + 0.03, sp, crown, -D, -D + 0.05, 'nlr'); }
    // lanterns + roundels each side
    for (const s of [-1, 1]) {
      const x = u + s * 2.45;
      kit.fbox(F, B.lobby, x - 0.13, x + 0.13, 3.15, 3.6, 0.1, 0.36, 'nlrd');
      kit.fbox(F, B.frame, x - 0.17, x + 0.17, 3.6, 3.72, 0.06, 0.4, 'nlrud');
      kit.fbox(F, B.frame, x - 0.03, x + 0.03, 3.4, 3.5, 0, 0.1, 'nud');
      const pts = []; for (let k = 0; k < 12; k++) { const t = (k / 12) * Math.PI * 2; pts.push([x + Math.cos(t) * 0.34, 2.05 + Math.sin(t) * 0.34]); }
      triF(F, B.stone, pts, 0.05);
      triF(F, B.frame, pts.map(([px, py]) => [x + (px - x) * 0.7, 2.05 + (py - 2.05) * 0.7]), 0.051);
    }
    // ResMail / address plaque right of the entrance (atlas)
    signs.push({ F, u: u + 2.45, y: 1.0, w: 0.95, h: 0.62, d: 0.03, rect: [0.5, 0.5, 1.0, 1.0] });
  }

  function service(F, s) { // Benton St end bay: steel service door + exhaust hood and duct
    const ua = s.u - s.w / 2, ub = s.u + s.w / 2;
    panel(F, B.stone, B.frame, ua, ub, 0.15, s.h, 0.5);
    kit.quad(F, B.stone, 'u', ua, ub, 0.149, 0.15, -0.5, 0);
    kit.fbox(F, B.frame, s.u - 0.02, s.u + 0.02, 0.15, s.h - 0.1, -0.5, -0.46, 'nlr');
    kit.fbox(F, B.roof, ub + 0.6, ub + 1.9, 3.7, 4.5, 0, 0.75, 'nlrud');
    kit.fbox(F, B.roof, ub + 1.1, ub + 1.4, 0.4, 3.7, 0, 0.3, 'nlr');
  }

  // ---------------------------------------------------------------- the building
  const edges = R.map((a, i) => [a, R[(i + 1) % R.length]]);
  // f1 Burke St (a = W corner)
  streetFacade(edges[0][0], edges[0][1], [{ type: 'pav', w: 6.0 }, { type: 'grp', w: 5.768, n: 5 }, { type: 'pav', w: 6.0 }]);
  // f7 Benton St (a = S end)
  streetFacade(edges[10][0], edges[10][1], [{ type: 'end', w: 5.5 }, { type: 'grp', w: 5.618, n: 6 }, { type: 'pav', w: 6.85 }], { glassBlock: true, gSill: 1.9, service: true });
  // f0 Columbus Ave (a = N corner): main arched entrance in group 2 (part index 3)
  const f0 = streetFacade(edges[11][0], edges[11][1], [{ type: 'pav', w: 6.85 }, { type: 'grp', w: 5.76, n: 5 }, { type: 'pav', w: 6.85 }], { entrance: { part: 3 } });
  // frieze lettering + 716 oval
  signs.push({ F: f0.F, u: 12.0, y: 24.0, w: 7.6, h: 0.62, d: 0.02, rect: [0, 0, 0.5, 0.5] });
  signs.push({ F: f0.F, u: 30.5, y: 24.0, w: 6.4, h: 0.62, d: 0.02, rect: [0.5, 0, 1.0, 0.5] });
  signs.push({ F: f0.F, u: f0.F.len - 0.7, y: 1.55, w: 0.5, h: 0.32, d: 0.06, rect: [0, 0.5, 0.25, 1.0] });

  // court faces f3 / f4 / f5 (unverified: buff brick, groups of 3 windows on floors 2-6) + SE ends / notch (cream EIFS)
  for (const i of [2, 3, 4]) {
    const [a, b] = edges[i], F = kit.frame(a, b), n = Math.max(1, Math.round(F.len / 5.6)), gw = F.len / n;
    const holes = [];
    for (let g = 0; g < n; g++) for (const d of [-1.62, 0, 1.62]) {
      const u = (g + 0.5) * gw + d;
      for (const s of SILLS) holes.push([u - 0.72, u + 0.72, s, s + wh(s), winCourt]);
    }
    kit.wallWithHoles(F, B.brick, 0, F.len, 0, Y.top, holes);
    for (const h of holes) kit.window(F, h, B.stone, B.brick, rand() < 0.3);
    kit.fbox(F, B.brick, 0, F.len, Y.roof, Y.top, -0.3, 0, 's');
    kit.fbox(F, B.stone, -0.05, F.len + 0.05, Y.top - 0.1, Y.top + 0.06, -0.35, 0.06, 'nud');
  }
  for (const i of [1, 5, 6, 7, 8, 9]) {
    const [a, b] = edges[i], F = kit.frame(a, b), len = F.len;
    kit.quad(F, B.eifs, 'n', 0, len, 0, Y.top, 0, 0);
    for (let y = 3.67; y < Y.top - 1; y += 3.67) kit.fbox(F, B.eifs, 0, len, y - 0.03, y + 0.03, 0, 0.03, 'nud');
    for (let u = 4.0; u < len - 1; u += 4.0) kit.fbox(F, B.eifs, u - 0.03, u + 0.03, 0, Y.top, 0, 0.03, 'nlr');
    kit.fbox(F, B.eifs, 0, len, Y.roof, Y.top, -0.3, 0, 's');
    kit.fbox(F, B.stone, -0.05, len + 0.05, Y.top - 0.1, Y.top + 0.06, -0.35, 0.06, 'nud');
    if (i === 1 || i === 9) { // wing ends: louvres on the court-side third (f2_4), stone plinth
      const u0 = i === 1 ? len - 3.4 : 0.5, u1 = u0 + 2.8;
      for (const y of [9.6, 13.3, 17.0]) {
        kit.fbox(F, B.frame, u0, u1, y, y + 1.1, 0, 0.02, 'n');
        for (let k = 0; k < 6; k++) kit.fbox(F, B.roof, u0 + 0.05, u1 - 0.05, y + 0.1 + k * 0.17, y + 0.16 + k * 0.17, 0, 0.07, 'nu');
      }
      kit.fbox(F, B.stone, -0.05, len + 0.05, 0, 0.6, 0, 0.05, 'nu');
    }
  }

  // ---------------------------------------------------------------- roof, notch tower, infill, superstructures (BPDA)
  flat(R, Y.roof, B.roof);
  prismWalls(NOTCH, Y.roof, 28.8, B.eifs); flat(NOTCH, 28.8, B.roof);
  { const F = kit.frame(INFILL[2], INFILL[1]); kit.quad(F, B.eifs, 'n', 0, F.len, 0, 5.0, 0, 0);
    panel(F, B.eifs, B.frame, F.len / 2 - 0.5, F.len / 2 + 0.5, 0.15, 2.3, 0.1);
    kit.fbox(F, B.stone, -0.05, F.len + 0.05, 4.9, 5.08, -0.3, 0.06, 'nud'); flat(INFILL, 4.95, B.roof); }
  // BPDA superstructures (building-frame uv, shifted onto the OSM footprint)
  boxUV(2.75, 8.45, 25.7, 28.4, Y.roof, 28.2, B.eifs);     // condensers (W wing)
  boxUV(2.45, 8.15, 29.9, 32.3, Y.roof, 28.2, B.eifs);
  boxUV(22.75, 24.65, 5.7, 10.1, Y.roof, 27.68, B.eifs);   // elevator overrun near Columbus Ave
  boxUV(-2.6, 3.45, 37.9, 41.3, Y.roof, 27.77, B.eifs);    // stair penthouse, SW wing end
  boxUV(17.35, 26.15, 14.4, 20.0, Y.roof, 27.4, B.eifs);   // mechanical block
  boxUV(32.55, 38.6, 42.7, 46.0, Y.roof, 27.72, B.eifs);   // stair penthouse, E corner
  for (const [v0, v1] of [[15.3, 18.7], [20.0, 23.4], [24.8, 28.2], [29.4, 32.7], [34.3, 37.6]]) {
    const u0 = 26.0, u1 = 39.0 - (v0 - 15) * 0.07;   // Benton face leans
    const p = [[u0, v0, 26.9], [u1, v0, 26.9], [u1, v1, 25.0], [u0, v1, 25.0]].map(([u, v, y]) => { const [x, z] = W(u, v); return [x, y, z]; });
    const e1 = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], e2 = [p[3][0] - p[0][0], p[3][1] - p[0][1], p[3][2] - p[0][2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const l = Math.hypot(...n); n = n.map((c) => c / l); if (n[1] < 0) n = n.map((c) => -c);
    B.glass.tri(p[0], p[1], p[2], n, [0, 0], [1, 0], [1, 1]); B.glass.tri(p[0], p[2], p[3], n, [0, 0], [1, 1], [0, 1]);
    const nd = n.map((c) => -c);
    B.frame.tri(p[0], p[2], p[1], nd, [0, 0], [1, 1], [1, 0]); B.frame.tri(p[0], p[3], p[2], nd, [0, 0], [0, 1], [1, 1]);
    for (const u of [u0 + 0.3, (u0 + u1) / 2, u1 - 0.3]) boxUV(u - 0.06, u + 0.06, v0 + 0.1, v0 + 0.22, Y.roof, 26.85, B.frame, B.frame);
  }

  kit.flush();

  // ---------------------------------------------------------------- sign atlas (carved frieze lettering, 716 oval, plaque)
  const tex = canvasTexture(1024, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const carve = (txt, x0, x1) => {
      g.font = 'bold 92px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const cx = (x0 + x1) / 2, sx = Math.min(1, (x1 - x0 - 20) / g.measureText(txt).width);
      g.save(); g.translate(cx, 64); g.scale(sx, 1);
      g.fillStyle = 'rgba(236,226,206,0.9)'; g.fillText(txt, 2, 3);
      g.fillStyle = 'rgba(92,80,64,0.95)'; g.fillText(txt, 0, 0);
      g.restore();
    };
    carve('NORTHEASTERN', 0, 512); carve('UNIVERSITY', 512, 1024);
    // 716 oval (address plaque)
    g.fillStyle = '#f2efe6'; g.strokeStyle = '#3a3a3a'; g.lineWidth = 6;
    g.beginPath(); g.ellipse(128, 192, 118, 58, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#222'; g.font = 'bold 72px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('716', 128, 196);
    // NEU plaque (black, white text) — entrance right
    g.fillStyle = '#1d1d1f'; g.fillRect(516, 132, 504, 120);
    g.fillStyle = '#c8102e'; g.fillRect(516, 132, 504, 12);
    g.fillStyle = '#ffffff'; g.font = 'bold 34px Helvetica, Arial, sans-serif'; g.fillText('NORTHEASTERN UNIVERSITY', 768, 172);
    g.font = '30px Helvetica, Arial, sans-serif'; g.fillText('716 Columbus Ave  ·  ResMail', 768, 222);
  });
  const sp = [], sn = [], su = [];
  for (const s of signs) {
    const { F } = s, N = [F.n[0], 0, F.n[1]];
    const [r0, q0, r1, q1] = s.rect; // atlas uv (v from top)
    const P = [F.L(s.u - s.w / 2, s.y - s.h / 2, s.d), F.L(s.u + s.w / 2, s.y - s.h / 2, s.d), F.L(s.u + s.w / 2, s.y + s.h / 2, s.d), F.L(s.u - s.w / 2, s.y + s.h / 2, s.d)];
    const U = [[r0, 1 - q1], [r1, 1 - q1], [r1, 1 - q0], [r0, 1 - q0]];
    for (const k of [0, 1, 2, 0, 2, 3]) { sp.push(...P[k]); sn.push(...N); su.push(...U[k]); }
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  sg.setAttribute('normal', new THREE.Float32BufferAttribute(sn, 3));
  sg.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2));
  const sm = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.25, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0 });
  const mesh = new THREE.Mesh(sg, sm); mesh.name = 'columbus-716:signs'; mesh.matrixAutoUpdate = false; mesh.updateMatrix();
  ctx.scene.add(mesh);
  ctx.time.onChange((t) => { sm.emissiveIntensity = 0.12 * t.night; });

  // ---------------------------------------------------------------- colliders, label
  ctx.colliders.addPolygon(R, 0, Y.top);
  ctx.colliders.addPolygon(INFILL, 0, 5.0);
  label(ctx, {
    name: '716 Columbus Avenue (Northeastern University)', zh: '东北大学哥伦布大道716号楼（含 ResMail 邮件中心）', poly: R,
    teleport: { x: 305.5, z: 213.2, yaw: (220 * Math.PI) / 180 },
  });
}
