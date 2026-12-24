// Robinson Hall, 336 Huntington Ave (Science Quad, on the north lip of the Orange Line / commuter-rail cut).
// GEOMETRY LIVES IN BLENDER (facade campaign 2026-12-23): research/buildings/robinson-hall/facades.py ->
// assets/blender/core/robinson-hall.blend -> assets/glb/core/robinson-hall.glb. The meshes below are only the ?noglb
// fallback; this module's job is colliders, the label and `replaces`.
// Round-2 1:1 module (core region). Spec & sources: research/buildings/robinson-hall/spec.md.
// Massing: BPDA BOS-CQO3G-J73IW-IA5Y7 — main roof 19.5 m; set-back penthouse whose heavy concrete fascia tops out at
// 22.9–23.0 m (dark top, white roof inside, interrupted mid-length on both long sides by 22.3 m boxes), central
// monitor 23.5 m; 7.0 m entrance canopy on the NW (quad) face.
// Facade evidence: ONE street-level photo (Mapillary 2752036715108572, across the rail cut) of the SW half of the SE face:
// buff brick, sparse narrow vertical window strips with white frames, penthouse glazing band under the projecting
// fascia. NW / NE / SW facades are not covered by any public imagery: strip rhythm from the Esri lean (SW face) and the
// SE photo, entrance position from the BPDA canopy — UNVERIFIED, see spec.md.
import * as THREE from 'three';
import { Kit, nightLit, frameBox } from './_kit/index.js';

export const meta = {
  name: 'Robinson Hall', zh: '罗宾逊楼', region: 'core',
  sources: ['commons:File:Interdisciplinary Science and Engineering Complex, Northeastern University, aerial view, Boston, 2026-12-01.jpg', 'mapillary:2752036715108572', 'bpda:BOS-CQO3G-J73IW-IA5Y7', 'bpda:ortho-2023', 'esri:ortho (reference)', 'osm:w29804783'],
};
export const replaces = ['w29804783'];

const TOP = 19.5;         // main parapet coping (BPDA)
const PAR = 1.1;          // parapet height -> roof membrane 18.4
const FAS0 = 21.1, FAS1 = 23.0;   // penthouse fascia (photo + BPDA ring 22.9)
const MON = 23.5;         // central monitor (BPDA)
const STRIP_W = 1.75, STRIP_Y0 = 1.0, STRIP_Y1 = 17.85;
// glass rows per storey inside a strip (5 storeys, 3.6 m pitch, 0.3 m spandrels)
const ROWS = [[1.0, 3.95], [4.25, 7.55], [7.85, 11.15], [11.45, 14.75], [15.05, 17.85]];

// OSM w29804783 fallback (game coords)
const POLY0 = [[187.2, 79.9], [230.4, 56.8], [220.8, 38.7], [177.6, 61.8]];
// building axes: u along the long side from the W corner, v from the NW face toward SE
const A = [177.6, 61.8], TU = [0.8818, -0.4715], TV = [0.4715, 0.8818];
const UV = (u, v) => [A[0] + TU[0] * u + TV[0] * v, A[1] + TU[1] * u + TV[1] * v];
const RECT = (u0, u1, v0, v1) => [UV(u0, v0), UV(u1, v0), UV(u1, v1), UV(u0, v1)];

export async function build(ctx) {
  const K = new Kit(ctx, 'robinson-hall');
  const brick = K.brick('#cfc4aa', { mortar: '#d9d1c0', vary: 0.12 });          // buff brick (photo, sunlit; Mugar family)
  const pc = K.precast('#cfc9b9', { pw: 3, ph: 1.9 });                         // fascia, coping, plinth, portal, spandrels
  const darkTop = K.metal('#3a3b39', { rough: 0.8, metalness: 0.2 });          // dark fascia top (Esri), door/rail metal
  const roofM = K.roofMat('#d6d5d0');                                          // white membrane (orthos)
  const mech = K.metal('#a9adb0', { rough: 0.55, metalness: 0.35 });           // roof units
  const lampMat = new THREE.MeshStandardMaterial({ name: 'robinson-hall-lamp', color: '#e8e4d8', emissive: '#ffe2b0', emissiveIntensity: 0, roughness: 0.4 });
  nightLit(lampMat, 2.0, 0.03);
  const lamp = K.reg(lampMat, { shadow: false });

  const osm = (ctx.data.buildings || []).find((b) => b.id === 'w29804783');
  const poly = osm ? osm.p : POLY0;
  const m = K.mass(poly, { y0: 0, y1: TOP, wall: brick });
  m.zone(0, 0.45, pc);                                       // precast plinth
  const E = {
    se: m.edgeNear(208.8, 68.4),   // f0, rail cut (photo)
    ne: m.edgeNear(225.6, 47.8),   // f1
    nw: m.edgeNear(199.2, 50.3),   // f2, Science Quad, main entrance
    sw: m.edgeNear(182.4, 70.9),   // f3
  };
  frameBox(K.bk(pc), m.F[E.se], -0.05, m.F[E.se].L + 0.05, 0, 0.45, -0.01, 0.05);   // plinth lip on all faces
  for (const i of [E.ne, E.nw, E.sw]) frameBox(K.bk(pc), m.F[i], -0.05, m.F[i].L + 0.05, 0, 0.45, -0.01, 0.05);

  // s on edge i of a building-axis point
  const sU = (i, u, v) => m.sOf(i, ...UV(u, v));
  const strip = (i, c, y0 = STRIP_Y0) => {
    const rows = ROWS.filter((r) => r[1] > y0 + 0.5).map((r) => [Math.max(r[0], y0), r[1], 'whiteB1x2']);
    m.strip(i, c - STRIP_W / 2, c + STRIP_W / 2, y0, STRIP_Y1, rows, { spandrel: pc, depth: 0.25,
      sill: { mat: pc, h: 0.1, d: 0.06, ext: 0.04 } });
  };

  // ---- f0 SE (photo: strip at s≈19, blank brick s≈20–27; right half mirrored)
  for (const u of [4.5, 12, 19, 30, 37, 44.5]) strip(E.se, sU(E.se, u, 20.5));
  // ---- f3 SW (Esri lean: 5 dark marks) and f1 NE (mirror)
  for (const v of [3, 7, 10.5, 14, 17.5]) { strip(E.sw, sU(E.sw, 0, v)); strip(E.ne, sU(E.ne, 49, v)); }
  // ---- f2 NW (quad): 3.6 m rhythm, entrance portal centred at u = 23.5
  const Fn = m.F[E.nw], sDoor = sU(E.nw, 24.5, 0);   // portal centre u 24.5 (Blender model, facades.py)
  for (let u = 3.0; u < 47; u += 3.6) if (Math.abs(u - 23.5) > 3.6) strip(E.nw, sU(E.nw, u, 0));
  {
    // two-storey glazed entrance inside a projecting precast portal, canopy slab at 7.0 m (BPDA)
    const s0 = sDoor - 2.7, s1 = sDoor + 2.7, D = 1.2;
    m.door(E.nw, sDoor, 2.0, 2.6, { y: 0.15, type: 'door2', depth: 0.6, transom: [0.5, 'alu2x1'] });
    m.opening(E.nw, s0 + 0.35, sDoor - 1.0, 0.15, 3.25, { type: 'storeAlu', depth: 0.6 });
    m.opening(E.nw, sDoor + 1.0, s1 - 0.35, 0.15, 3.25, { type: 'storeAlu', depth: 0.6 });
    m.opening(E.nw, s0 + 0.35, s1 - 0.35, 3.55, 6.45, { type: 'alu3x2', depth: 0.6 });
    frameBox(K.bk(pc), Fn, s0, s0 + 0.35, 0, 7.0, -0.01, D, { bottom: false });       // portal jambs
    frameBox(K.bk(pc), Fn, s1 - 0.35, s1, 0, 7.0, -0.01, D, { bottom: false });
    frameBox(K.bk(pc), Fn, s0 + 0.35, s1 - 0.35, 3.25, 3.55, -0.01, 0.25);            // floor-2 spandrel band
    frameBox(K.bk(pc), Fn, s0 - 0.1, s1 + 0.1, 6.45, 7.0, -0.01, D + 0.1);           // canopy slab / head
    K.sign(Fn, sDoor, 6.72, 'ROBINSON HALL', { h: 0.28, color: '#3b3a36', d: D + 0.13, font: 'Helvetica, Arial, sans-serif', weight: 'bold', spacing: 0.15 });
    // downlights under the canopy and in the soffit of the floor-2 band
    for (const k of [-1.4, 0, 1.4]) K.box(lamp, Fn, sDoor + k - 0.2, sDoor + k + 0.2, 6.42, 6.45, 0.4, 0.8);
    const quad = (a, b, d0, d1) => [Fn.P(a, 0, d0), Fn.P(b, 0, d0), Fn.P(b, 0, d1), Fn.P(a, 0, d1)].map((p) => [p[0], p[2]]);
    ctx.colliders.addPolygon(quad(s0, s0 + 0.35, 0, D), 0, 7.0);
    ctx.colliders.addPolygon(quad(s1 - 0.35, s1, 0, D), 0, 7.0);
  }

  // ---- main roof
  const yR = m.roof({ parapet: PAR, mat: roofM, coping: { mat: pc, h: 0.12, d: 0.06 } });

  // ------------------------------------------------------------------ penthouse
  const boxUV = (mat, u0, u1, v0, v1, y0, y1, topMat = null) => K.prism(mat, RECT(u0, u1, v0, v1), y0, y1, { topMat });
  // rounded corners (Esri: the dark fascia bands turn the corners in arcs, r ≈ 2 m outside); 7-segment arcs
  const arc = (cu, cv, r, a0, a1, n = 7) => {
    const out = [];
    for (let k = 0; k <= n; k++) { const a = (a0 + (a1 - a0) * k / n) * Math.PI / 180; out.push([cu + r * Math.cos(a), cv + r * Math.sin(a)]); }
    return out;
  };
  const rrect = (u0, u1, v0, v1, r) => [...arc(u1 - r, v0 + r, r, -90, 0), ...arc(u1 - r, v1 - r, r, 0, 90),
    ...arc(u0 + r, v1 - r, r, 90, 180), ...arc(u0 + r, v0 + r, r, 180, 270)];
  const W = (pts) => pts.map(([u, v]) => UV(u, v));
  // glazed storey (band of dark glazing, ≈1 m mullions) set 1 m inside the fascia, corners r 1.0
  const gm = K.mass(W(rrect(9.5, 36, 2.9, 17.5, 1.0)), { y0: yR - 0.02, y1: FAS0, wall: pc, collide: false, clean: false });
  for (let i = 0; i < gm.F.length; i++) {
    const F = gm.F[i];
    if (F.L < 3) continue;                                   // arc facets stay solid
    const long = F.L > 20;
    const n = Math.floor((F.L - 0.6) / 1.6);
    const off = (F.L - n * 1.6) / 2;
    for (let k = 0; k < n; k++) {
      const a = off + k * 1.6 + 0.08, b = a + 1.44;
      if (long) { const c = (a + b) / 2; if (c > F.L / 2 - 6.5 && c < F.L / 2 + 6.5) continue; }   // behind the mid boxes
      gm.opening(i, a, b, yR + 0.35, FAS0 - 0.1, { type: 'alu2x1', depth: 0.12 });
    }
  }
  // fascia: two C-shaped rings (light concrete faces + soffit, dark top), open at u 17–27 on the long sides
  const R = 2.0, r = 0.4;
  const cL = [[17, 1.9], ...arc(8.5 + R, 1.9 + R, R, 270, 180), ...arc(8.5 + R, 18.5 - R, R, 180, 90), [17, 18.5],
    [17, 16.9], ...arc(10.1 + r, 16.9 - r, r, 90, 180), ...arc(10.1 + r, 3.5 + r, r, 180, 270), [17, 3.5]];
  const cR = [[27, 18.5], ...arc(37 - R, 18.5 - R, R, 90, 0), ...arc(37 - R, 1.9 + R, R, 0, -90), [27, 1.9],
    [27, 3.5], ...arc(35.4 - r, 3.5 + r, r, -90, 0), ...arc(35.4 - r, 16.9 - r, r, 0, 90), [27, 16.9]];
  for (const c of [cL, cR]) {
    K.prism(pc, W(c), FAS0, FAS1, { topMat: darkTop });
    K.slab(pc, W(c), FAS0, { down: true });
  }
  // mid-length plain boxes (BPDA 22.3) on both long sides
  boxUV(pc, 17, 27, 1.9, 4.2, yR - 0.02, 22.3, darkTop);
  boxUV(pc, 17, 27, 16.2, 18.5, yR - 0.02, 22.3, darkTop);
  // penthouse roof inside the ring + central monitor + fan deck
  K.slab(roofM, W(rrect(10.1, 35.4, 3.5, 16.9, r)), FAS1 - 0.08);
  boxUV(pc, 14, 28, 6, 15.7, FAS1 - 0.1, MON, roofM);
  boxUV(mech, 31, 34.5, 6, 13, FAS1 - 0.1, FAS1 + 0.75);
  for (let a = 0; a < 2; a++) for (let b = 0; b < 4; b++) {
    const [x, z] = UV(31.9 + a * 1.7, 6.9 + b * 1.75);
    K.cyl(darkTop, x, z, 0.65, FAS1 + 0.75, 0.25, 10);
  }
  // low screened enclosures at both ends (Esri outlines)
  K.prism(pc, W(rrect(6, 9.5, 8.5, 17.5, 0.8)), yR - 0.02, yR + 2.2, { topMat: darkTop });
  K.prism(pc, W(rrect(37, 39.5, 2.5, 14.5, 0.8)), yR - 0.02, yR + 2.2, { topMat: darkTop });
  // small roof units on the main roof
  boxUV(mech, 3, 4.5, 14.5, 18.5, yR, yR + 1.2);
  boxUV(mech, 42, 44.5, 15, 17, yR, yR + 1.0);

  // ------------------------------------------------------------------ colliders, label, finish
  K.collide();
  const tv = Fn.P(Fn.L * 0.48, 0, 28);
  K.label({ name: 'Robinson Hall', zh: '罗宾逊楼', teleport: { x: tv[0], z: tv[2], yaw: 208 } });
  K.finish();
}
