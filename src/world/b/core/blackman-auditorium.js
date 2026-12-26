// Blackman Auditorium — auditorium wing attached behind (south of) Ell Hall, between Ell and Curry Student Center.
// Round-2 1:1 module (core region). Spec: research/buildings/blackman-auditorium/spec.md.
// Massing = BPDA BOS-O6UAA-N726P-QWOHX (shared with Ell + Curry; only Blackman's part modelled): 7.8 m side wings over the
// whole footprint, 15 m auditorium block in the middle, 12 m link to Ell, penthouse + bulkhead, AHU (Commons aerial 01).
// North party wall = Ell Hall's south face (owned by ell-hall), south party wall = Curry (curry-student-center): both
// hidden. No street-level photo of the side walls exists (Mapillary/Commons, 2026-12) — the wing openings are inferred.
import * as THREE from 'three';
import { Kit, nightLit, frameBox, frame } from './_kit/index.js';
import PATH from './_site/blackman-path.json';
import { keepOut } from './_site/lib.js';
import { sunkenPits } from './_site/pits.js';

export const meta = {
  name: 'Blackman Auditorium', zh: '布莱克曼礼堂', region: 'core',
  sources: [
    'commons:File:Ell Hall, Northeastern University, aerial view from the northwest, Boston, 2026-12-01.jpg',
    'commons:File:Curry Student Center West Entrance.jpg',
    'commons:File:Blackman Auditorium, Northeastern University, Boston, MA..jpg',
    'bpda:BOS-O6UAA-N726P-QWOHX', 'bpda:ortho-2023', 'esri:world-imagery (reference only)',
  ],
};
export const replaces = ['w88153153'];

const G = 0.15;
// Ell Hall's south face line (ell-hall.js POLY[1] -> POLY[2] reversed): Blackman's north edge is snapped onto it
const ELL_E = [117.8, -1.2], ELL_W = [76.6, 21.1];
const snap = (p) => {
  const tx = ELL_W[0] - ELL_E[0], tz = ELL_W[1] - ELL_E[1], L2 = tx * tx + tz * tz;
  const t = ((p[0] - ELL_E[0]) * tx + (p[1] - ELL_E[1]) * tz) / L2;
  return [ELL_E[0] + tx * t, ELL_E[1] + tz * t];
};
const NW = snap([79.4, 19.6]), NE = snap([115.0, 0.5]), SE = [138.1, 41.9], SW = [102.3, 61.8];
const UW = 40.4, VD = 48.0;    // footprint frame: u along Ell (W -> E), v southwards
/** bilinear footprint frame -> world [x, z] */
const Q = (u, v) => {
  const s = u / UW, t = v / VD;
  return [
    (1 - s) * (1 - t) * NW[0] + s * (1 - t) * NE[0] + s * t * SE[0] + (1 - s) * t * SW[0],
    (1 - s) * (1 - t) * NW[1] + s * (1 - t) * NE[1] + s * t * SE[1] + (1 - s) * t * SW[1],
  ];
};
const rect = (u0, u1, v0, v1) => [Q(u0, v0), Q(u1, v0), Q(u1, v1), Q(u0, v1)];

const WING = 7.8, WING_ROOF = 7.2;     // BPDA 7.0-7.9
const MAIN = 15.0, MAIN_ROOF = 14.4;   // BPDA 14.2-15.6
const LINK = 12.0;
const MU0 = 7.5, MU1 = 32.8, MV0 = 5.5;

export async function build(ctx) {
  const K = new Kit(ctx, 'blackman-auditorium');
  const brick = K.brick('#c8c7c2', { mortar: '#d6d5d0', vary: 0.1 });        // = Ell Hall brick (aerial: same light grey)
  const stone = K.stone('#bdbab2', { bw: 1.2, bh: 0.4 });
  const roofM = K.roofMat('#cfcfca');                                         // white membrane (aerial)
  const dark = K.metal('#2f3843', { rough: 0.55, metalness: 0.45 });
  const beige = K.metal('#cbc4b2', { rough: 0.6, metalness: 0.3 });           // AHU casing (aerial 01)
  const rust = K.metal('#a86a3f', { rough: 0.7, metalness: 0.3 });            // fan tops / ducts
  const lampMat = new THREE.MeshStandardMaterial({ name: 'blackman-auditorium-lantern', color: '#d9cfb4', emissive: '#ffd08a', emissiveIntensity: 0, roughness: 0.3 });
  nightLit(lampMat, 2.2, 0.05);
  const lamp = K.reg(lampMat, { shadow: false });

  // ------------------------------------------------------------------ low base (side wings) over the whole footprint
  const base = K.mass([NW, NE, SE, SW], { y0: 0, y1: WING, wall: brick });
  const iW = base.edgeNear(...Q(0, 24)), iE = base.edgeNear(...Q(UW, 24));
  const iN = base.edgeNear(...Q(20, 0)), iS = base.edgeNear(...Q(20, VD));
  base.hideEdges(iN, iS);
  base.zone(0, 0.6, stone);
  base.zone(WING - 0.5, WING, stone, [iW, iE]);   // light top band under the coping
  base.roof({ parapet: WING - WING_ROOF, mat: roofM, coping: { mat: dark, h: 0.08, d: 0.05 } });
  const FW = base.F[iW], FE = base.F[iE];
  const sW = (v) => base.sOf(iW, ...Q(0, v));     // west facade s from v (a = north end)
  const sE = (v) => base.sOf(iE, ...Q(UW, v));    // east facade s from v (a = south end)
  const SILL = { mat: stone, h: 0.1, d: 0.06, ext: 0.05 };

  // ---- west facade (path between Hayden and Ell/Curry): entrance vestibule (BPDA box v 25.6-30.1, 3.0 m)
  const VV0 = 25.6, VV1 = 30.1, VDp = 2.3, VH = 3.0;
  {
    const a = FW.P(sW(VV0), 0, 0), b = FW.P(sW(VV1), 0, 0), c = FW.P(sW(VV1), 0, VDp), d = FW.P(sW(VV0), 0, VDp);
    const ves = K.mass([[a[0], a[2]], [b[0], b[2]], [c[0], c[2]], [d[0], d[2]]], { y0: 0, y1: VH, wall: brick });
    ves.zone(0, 0.6, stone);
    const iVf = ves.edgeNear((c[0] + d[0]) / 2, (c[2] + d[2]) / 2), iVb = ves.edgeNear((a[0] + b[0]) / 2, (a[2] + b[2]) / 2);
    ves.hideEdges(iVb);
    const FV = ves.F[iVf];
    // glazed front: aluminium storefront with a double door in the middle
    ves.opening(iVf, 0.35, FV.L - 0.35, G, 2.75, { depth: 0.12, panes: [[G, 2.35, 'storeAlu'], [2.35, 2.75, 'whiteB2x2']], lit: true });
    K.glass(FV, FV.L / 2 - 0.9, FV.L / 2 + 0.9, G, 2.35, -0.1, 'door2', true);
    ves.roof({ parapet: 0, mat: roofM });
    // dark metal canopy fascia wrapping the vestibule top
    frameBox(K.bk(dark), FV, -0.3, FV.L + 0.3, VH - 0.05, VH + 0.35, -VDp - 0.05, 0.6);
    for (const s of [-0.2, FV.L + 0.2]) lantern(K, FW, sW(s < 0 ? VV0 : VV1) + (s < 0 ? -0.7 : 0.7), 2.4, dark, lamp);
  }
  // wing windows (inferred, no photo of this part): a short group of 2-light steel windows on the upper floor next to Ell.
  // The south end of the wall (next to Curry's west entrance) is blank brick (Commons "Curry Student Center West Entrance").
  for (const v of [8.5, 12.5, 16.5, 20.5]) {
    const c = sW(v);
    base.opening(iW, c - 0.9, c + 0.9, 3.9, 6.3, { type: 'steelL2x3', depth: 0.22, sill: SILL });
  }

  // ---- east facade (service yard toward Mugar): service canopy (BPDA box v 21.8-25.6, 2.6 m), doors, louvers
  {
    const s0 = sE(25.6), s1 = sE(21.8);
    const [a, b] = s0 < s1 ? [s0, s1] : [s1, s0];
    // canopy slab on two posts
    K.box(dark, FE, a, b, 2.45, 2.7, 0, 3.1);
    for (const s of [a + 0.15, b - 0.15]) { const p = FE.P(s, 0, 2.95); K.cyl(dark, p[0], p[2], 0.07, 0, 2.45, 8); ctx.colliders.addCircle(p[0], p[2], 0.1, 0, 2.5); }
    // steel double door + roll-up door under it
    const mid = (a + b) / 2;
    base.opening(iE, mid - 1.6, mid - 0.1, G, 2.25, { depth: 0.12, panes: [[G, 2.25, 'doorWood2']], lit: false });
    base.opening(iE, mid + 0.2, mid + 1.6, G, 2.3, { depth: 0.15, panes: [[G, 2.3, 'louver']], lit: false });
  }
  for (const v of [9.0, 34.0]) base.opening(iE, sE(v) - 0.9, sE(v) + 0.9, 5.0, 6.4, { type: 'louver', depth: 0.12, sill: SILL });
  for (const v of [13.0, 17.0, 30.0, 38.0, 42.0]) base.opening(iE, sE(v) - 0.6, sE(v) + 0.6, 4.0, 6.3, { type: 'steelL2x3', depth: 0.2, sill: SILL });
  base.opening(iE, sE(44.5) - 0.9, sE(44.5) + 0.9, G, 2.3, { depth: 0.12, panes: [[G, 2.3, 'doorWood2']], lit: false });
  K.box(dark, FE, sE(44.5) - 1.1, sE(44.5) + 1.1, 2.4, 2.52, 0, 0.9);
  // east-wing roof structure (BPDA 8.7 m box u 35.8-38.3, v 19.7-27.8): metal enclosure for condensers
  K.prism(beige, rect(35.8, 38.3, 19.7, 27.8), WING_ROOF, 8.7, { topMat: roofM });
  for (let k = 0; k < 4; k++) { const p = Q(37.05, 21.0 + k * 1.9); K.cyl(dark, p[0], p[1], 0.55, 8.7, 0.25, 12); }
  // small units on the west-wing roof
  K.prism(beige, rect(2.0, 4.6, 10.0, 12.0), WING_ROOF, WING_ROOF + 1.2, { topMat: beige });
  K.prism(brick, rect(1.5, 5.5, 34.0, 38.5), WING_ROOF, WING_ROOF + 2.6, { topMat: roofM });   // stair/lift bulkhead (Esri)

  // ------------------------------------------------------------------ link to Ell (12 m) and auditorium block (15 m)
  const link = K.mass(rect(MU0, MU1, 0, MV0 + 0.05), { y0: WING_ROOF, y1: LINK, wall: brick });
  link.hideEdges(link.edgeNear(...Q(20, 0)));
  link.zone(LINK - 0.4, LINK, stone);
  link.roof({ parapet: 0.5, mat: roofM, coping: { mat: dark, h: 0.08, d: 0.05 } });

  const main = K.mass(rect(MU0, MU1, MV0, VD), { y0: WING_ROOF, y1: MAIN, wall: brick });
  main.hideEdges(main.edgeNear(...Q(20, VD)));
  main.zone(MAIN - 0.45, MAIN, stone);
  main.roof({ parapet: MAIN - MAIN_ROOF, mat: roofM, coping: { mat: dark, h: 0.08, d: 0.05 } });

  // penthouse (BPDA u 14-26.2, v 26.6-31, 16.6 m): grey brick, one window + door on the north face (aerial 01)
  const ph = K.mass(rect(14.0, 26.2, 26.6, 31.0), { y0: MAIN_ROOF, y1: 16.6, wall: brick, collide: false });
  ph.zone(16.35, 16.6, stone);
  const iPN = ph.edgeNear(...Q(20, 26.6));
  const FP = ph.F[iPN];
  ph.opening(iPN, FP.L * 0.62, FP.L * 0.62 + 1.4, MAIN_ROOF + 0.9, MAIN_ROOF + 1.9, { type: 'steelL2x2', depth: 0.1 });
  ph.opening(iPN, FP.L * 0.2, FP.L * 0.2 + 1.0, MAIN_ROOF + 0.05, MAIN_ROOF + 2.1, { panes: [[MAIN_ROOF + 0.05, MAIN_ROOF + 2.1, 'doorWood2']], depth: 0.08, lit: false });
  ph.roof({ parapet: 0, mat: roofM });
  // bulkhead (BPDA 17.1 m)
  K.prism(brick, rect(18.6, 21.2, 41.1, 47.4), MAIN_ROOF, 17.1, { topMat: roofM });

  // long beige AHU north of the penthouse (aerial 01 + Esri "Z"), fan section with rust tops at its east end
  K.prism(beige, rect(13.5, 25.0, 21.6, 25.0), MAIN_ROOF, MAIN_ROOF + 2.3, { topMat: beige });
  K.prism(beige, rect(25.0, 27.6, 21.2, 25.4), MAIN_ROOF, MAIN_ROOF + 2.6, { topMat: beige });
  for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) { const p = Q(25.7 + k * 1.2, 22.2 + j * 2.0); K.cyl(rust, p[0], p[1], 0.48, MAIN_ROOF + 2.6, 0.18, 12); }
  { // casing ribs on the AHU's north face
    const F = frame(Q(13.5, 21.6), Q(25.0, 21.6));
    const out = F.n[0] * (Q(0, 0)[0] - Q(0, 10)[0]) + F.n[1] * (Q(0, 0)[1] - Q(0, 10)[1]) > 0 ? 1 : -1;
    for (let q = 1; q < 8; q++) K.box(dark, F, q * F.L / 8 - 0.04, q * F.L / 8 + 0.04, MAIN_ROOF + 0.1, MAIN_ROOF + 2.2, 0, 0.04 * out);
  }
  K.prism(beige, rect(10.5, 13.5, 18.0, 20.0), MAIN_ROOF, MAIN_ROOF + 1.4, { topMat: beige });   // Z return (Esri)
  // roof hatches south of the penthouse and small white units on the south roof (Esri)
  for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) K.prism(stone, rect(20.5 + k * 1.6, 21.9 + k * 1.6, 32.0 + j * 1.6, 33.4 + j * 1.6), MAIN_ROOF, MAIN_ROOF + 0.35, { topMat: stone });
  for (const [u, v] of [[12, 39], [15, 41], [24, 39], [27, 41.5], [11, 44], [26, 45], [29, 37]]) K.prism(beige, rect(u, u + 1.4, v, v + 0.9), MAIN_ROOF, MAIN_ROOF + 0.8, { topMat: beige });

  // ------------------------------------------------------------------ colliders, label, finish
  K.collide();
  ctx.colliders.addPolygon(rect(35.8, 38.3, 19.7, 27.8), WING_ROOF, 8.7);
  corridor(ctx);
  const tv = Q(-9, 27.8);
  K.label({ name: 'Blackman Auditorium', zh: '布莱克曼礼堂', poly: [NW, NE, SE, SW], teleport: { x: tv[0], z: tv[1], yaw: 298.2 } });
  K.finish();
}

/** black wall lantern on a pier (same pattern as Ell Hall's) */
function lantern(K, F, s, y, frameMat, glassMat) {
  K.box(frameMat, F, s - 0.04, s + 0.04, y + 0.25, y + 0.31, 0, 0.36);
  K.box(frameMat, F, s - 0.07, s + 0.07, y - 0.05, y + 0.32, 0, 0.04);
  K.box(glassMat, F, s - 0.12, s + 0.12, y - 0.2, y + 0.22, 0.24, 0.48);
  K.box(frameMat, F, s - 0.15, s + 0.15, y + 0.22, y + 0.3, 0.21, 0.51);
  K.box(frameMat, F, s - 0.09, s + 0.09, y + 0.3, y + 0.42, 0.27, 0.45);
  K.box(frameMat, F, s - 0.14, s + 0.14, y - 0.26, y - 0.2, 0.22, 0.5);
}

/** Hayden / Blackman corridor (photo-fix 2026-12-20, owner photos 1, 2, 9, 10): the geometry is Blender-only
 *  (assets/blender/core/blackman-auditorium.blend, collection fix_path: mural stair + raised terrace at the Ell end,
 *  curbed planting beds, external steel stairs with rainbow treads on Hayden e1 and on Blackman's west face, bench,
 *  picnic tables, bollards). Plan generated by research/buildings/blackman-auditorium/gen_path.py. Logic only here. */
function corridor(ctx) {
  // ring QA (2026-12-20): the corridor is part of the sunken ring round Ell / Curry (site-ell-ring): every entry carries
  // y0 = the ring floor (-1.44); surfaces below grade are registered as pits (highest pit wins over the ring floor)
  const W = ctx.walkable;
  const flat = (poly, y) => (y < 0.3 && W.addPit ? W.addPit(poly, y) : W.addFlat(poly, y));
  const fn = (poly, f, low) => (low && W.addPit ? W.addPit(poly, f) : W.addFn(poly, f));
  for (const w of PATH.walk) {
    const b = w.y0 || 0, lo = b ? 0 : 0.02;
    if (w.kind === 'flat') { flat(w.poly, b + w.y); continue; }
    const [ox, oz] = w.o, [ax, az] = w.a;
    if (w.kind === 'stair') {
      fn(w.poly, (x, z) => {
        const d = (x - ox) * ax + (z - oz) * az;
        return b + Math.min(w.top, Math.max(lo, Math.ceil(d / w.run) * w.rise));
      }, b < 0);
    } else if (w.kind === 'ramp') {
      fn(w.poly, (x, z) => {
        const d = (x - ox) * ax + (z - oz) * az;
        return b + Math.max(lo, Math.min(w.top, w.top * (1 - d / w.len)));
      }, b < 0);
    }
  }
  sunkenPits(ctx, PATH.pits);
  for (const c of PATH.coll) {
    if (c.circle) ctx.colliders.addCircle(c.circle[0], c.circle[1], c.circle[2], c.y0, c.y1);
    else ctx.colliders.addPolyline(c.pts, c.y0, c.y1);
  }
  // beds: greenery plants its LiDAR crowns there (opt-in); stairs, terrace and the main walk keep trees out
  keepOut(ctx, [...PATH.koTrees.map((p) => { const k = p.slice(); k.trees = 'greenery'; return k; }), ...PATH.ko]);
}

