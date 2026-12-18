// Dana Research Center (达纳研究中心), 110 Forsyth St — light grey brick lab block with recessed vertical window strips
// and a red metal-clad penthouse. Measurements & sources: research/buildings/dana-research-center/spec.md
import * as THREE from 'three';
import { Kit, nightLit } from './_kit/index.js';

export const meta = {
  name: 'Dana Research Center', zh: '达纳研究中心', region: 'core',
  sources: [
    'commons:File:Northeastern University Latinx Student Cultural Center.jpg',
    'mapillary:1469536591911035', 'mapillary:973963206756947', 'mapillary:1125463970258660',
    'bpda:BOS-SOXGL-OGXZ7-W8RWJ', 'bpda:ortho2023',
  ],
};
export const replaces = ['w29948394'];

const N = [2.4, 168.4], W = [-34.7, 189.6], S = [-20.3, 216.0], E = [17.7, 193.9];
const Y1 = 18.5;                 // parapet top (BPDA roof 18.5)
const ROOF = 17.4;               // roof membrane
// glass rows inside a full strip (G + 4 upper floors); upper-only strips start at 4.6
const ROWS = [[1.0, 3.4], [4.6, 6.6], [7.8, 9.8], [11.0, 13.0], [14.2, 16.3]];

export async function build(ctx) {
  const K = new Kit(ctx, 'dana-research-center');
  const brick = K.brick('#c4c0b8', { mortar: '#d2cfc8', vary: 0.07 });
  const panel = K.metal('#a8aaa7', { rough: 0.6, metalness: 0.2 });
  const alu = K.metal('#b9bcbd', { rough: 0.5, metalness: 0.4 });
  const red = K.metal('#b4503c', { rough: 0.55, metalness: 0.3 });
  const mech = K.metal('#9ea2a5', { rough: 0.6, metalness: 0.3 });
  const roofM = K.roofMat('#5d5e5f');
  const lamp = new THREE.MeshStandardMaterial({ name: 'dana-research-center-lamp', color: '#f2efe6', emissive: new THREE.Color('#ffe2a8'), emissiveIntensity: 0, roughness: 0.5 });
  nightLit(lamp, 2.2, 0);
  const lampK = K.reg(lamp, { shadow: false });

  // footprint (OSM w29948394 minus the collinear kink at (-29.2,199.8))
  const m = K.mass([N, E, S, W], { y1: Y1, wall: brick });
  const iNE = m.edgeNear((N[0] + E[0]) / 2, (N[1] + E[1]) / 2);
  const iNW = m.edgeNear((N[0] + W[0]) / 2, (N[1] + W[1]) / 2);
  const iSW = m.edgeNear((W[0] + S[0]) / 2, (W[1] + S[1]) / 2);
  const iSE = m.edgeNear((S[0] + E[0]) / 2, (S[1] + E[1]) / 2);
  m.hideEdges(iNE); // party wall with Snell Engineering Center (taller; modelled by its own module)

  // s along edge i of the point at distance t from world corner A toward corner B
  const sAt = (i, A, B, t) => {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    return m.sOf(i, A[0] + (B[0] - A[0]) * t / L, A[1] + (B[1] - A[1]) * t / L);
  };
  const strip = (i, s, w, rows) => m.strip(i, s - w / 2, s + w / 2, rows[0][0], rows[rows.length - 1][1],
    rows.map(([a, b]) => [a, b, 'black1x2']), { spandrel: panel, depth: 0.3 });

  // ---- NW face: 12 continuous strips, pitch 3.266, first centre 3.4 m from the N corner ----
  for (let k = 0; k < 12; k++) strip(iNW, sAt(iNW, N, W, 3.4 + k * 3.266), 1.0, ROWS);

  // ---- SE face (no photo; mirrored from NW): 12 strips, pitch 3.3, centred ----
  const LSE = m.F[iSE].L;
  for (let k = 0; k < 12; k++) strip(iSE, sAt(iSE, S, E, LSE / 2 + (k - 5.5) * 3.3), 1.0, ROWS);

  // ---- SW face (lawn toward Forsyth St): deep pier-and-slot relief, measured on the hand-rectified f1_0 pano ----
  // Wide blank brick piers are flush with the OSM line; narrow slots recessed 0.75 m hold single-pane windows
  // stacked one per floor with light brick between. Slot positions = metres from the W corner (left seen from outside).
  const FSW = m.F[iSW];
  const tS = (t) => sAt(iSW, W, S, t);
  const span = (t0, t1) => { const a = tS(t0), b = tS(t1); return [Math.min(a, b), Math.max(a, b)]; };
  const DR = 0.75, CH = 17.0;                              // slot recess depth, slot top (continuous parapet band above)
  const UP = [[4.8, 6.9], [8.0, 10.1], [11.2, 13.3], [14.4, 16.5]], G = [0.6, 3.4];
  const conc = K.precast('#c8c7c2', { pw: 2, ph: 0.3 });
  const rail = K.metal('#2c2d2e', { rough: 0.5, metalness: 0.6 });
  const slot = (tc, y0, rows) => {
    const [s0, s1] = span(tc - 0.55, tc + 0.55);
    m.opening(iSW, s0, s1, y0, CH, { depth: DR });
    K.box(brick, FSW, s0, s1, y0, CH, -DR - 0.05, -DR);                       // light brick back wall
    for (const [a, b2] of rows) K.glass(FSW, s0 + 0.04, s1 - 0.04, a, b2, -DR + 0.02, 'black1x1');
  };
  for (const tc of [2.9, 5.95, 9.05, 18.3, 21.25, 24.2, 27.1]) slot(tc, 0, [G, ...UP]);   // 24.2: behind the tree, inferred
  for (const tc of [12.15, 14.9]) slot(tc, 3.6, UP);                                        // above the entrance canopy
  // entrance recess t 11.6-16.0 under the canopy: slot-4 window, blank brick, dark glass door at t 14.4-16.0
  const YD = 0.45;                                                                          // door / landing level
  const [r0, r1] = span(11.6, 16.0);
  m.opening(iSW, r0, r1, 0, 3.3, { depth: DR });
  K.box(brick, FSW, r0, r1, 0, 3.3, -DR - 0.05, -DR);
  { const [a, b2] = span(11.65, 12.65); K.glass(FSW, a, b2, 0.9, 3.0, -DR + 0.02, 'black1x1'); }
  { const [a, b2] = span(14.45, 15.95); K.glass(FSW, a, b2, YD, 3.05, -DR + 0.02, 'doorBronze2', true); }
  // flat light-grey concrete canopy slab at 3.3 m spanning the recess, projecting 1.5 m
  { const [a, b2] = span(11.4, 16.2); K.box(conc, FSW, a, b2, 3.3, 3.6, -DR, 1.5); }
  { const [a, b2] = span(14.6, 15.8); K.box(lampK, FSW, a, b2, 3.28, 3.3, 0.2, 1.0); }      // downlight
  // landing (t 14.0-16.3, into the recess) + 2 steps in front, ramp 1:12 along the facade toward the W (t 10.4 -> 14.0)
  const wpoly = (t0, t1, d0, d1) => { const [a, b2] = span(t0, t1); return [FSW.P(a, 0, d0), FSW.P(b2, 0, d0), FSW.P(b2, 0, d1), FSW.P(a, 0, d1)].map((q) => [q[0], q[2]]); };
  { const [a, b2] = span(14.0, 16.3); K.box(conc, FSW, a, b2, 0, YD, -DR, 1.5); ctx.walkable.addFlat(wpoly(14.0, 16.3, -DR, 1.5), YD);
    K.box(conc, FSW, a, b2, 0, 0.30, 1.5, 1.85); K.box(conc, FSW, a, b2, 0, 0.15, 1.85, 2.2); }
  const RT0 = 10.4, RT1 = 14.0, RY0 = 0.15, rampY = (t) => RY0 + (YD - RY0) * Math.min(1, Math.max(0, (t - RT0) / (RT1 - RT0)));
  const NSL = 12;
  for (let k = 0; k < NSL; k++) { const t0 = RT0 + (RT1 - RT0) * k / NSL, t1 = RT0 + (RT1 - RT0) * (k + 1) / NSL; const [a, b2] = span(t0, t1); K.box(conc, FSW, a, b2, 0, rampY((t0 + t1) / 2), 0.02, 1.5); }
  { const tw = (x, z) => { const sv = (x - FSW.a[0]) * FSW.t[0] + (z - FSW.a[1]) * FSW.t[1]; const t0 = tS(0), t1 = tS(1); return (sv - t0) / (t1 - t0); };
    ctx.walkable.addFn(wpoly(RT0, RT1, 0, 1.5), (x, z) => rampY(tw(x, z))); }
  // dark pipe handrail on posts along the ramp's outer edge, returning along the landing
  for (let t = RT0 + 0.1; t <= RT1 + 0.01; t += 1.2) { const [a, b2] = span(t - 0.025, t + 0.025); K.box(rail, FSW, a, b2, rampY(t), rampY(t) + 0.95, 1.4, 1.45); }
  for (let k = 0; k < NSL; k++) { const t0 = RT0 + (RT1 - RT0) * k / NSL, t1 = RT0 + (RT1 - RT0) * (k + 1) / NSL; const [a, b2] = span(t0, t1); const y = rampY((t0 + t1) / 2) + 0.92; K.box(rail, FSW, a, b2, y, y + 0.05, 1.4, 1.45); }
  { const [a, b2] = span(RT1, 14.3); K.box(rail, FSW, a, b2, YD + 0.92, YD + 0.97, 1.4, 1.45); }
  ctx.colliders.addPolyline([wpoly(RT0, RT1, 1.45, 1.45)[0], wpoly(RT0, RT1, 1.45, 1.45)[1]], 0, 1.4);

  // ---- parapet & roof ----
  m.roof({ parapet: Y1 - ROOF, mat: roofM, coping: { mat: alu, h: 0.12, d: 0.06 } });

  // ---- penthouse (BPDA): local frame u along NW from N corner, v inward ----
  const Lnw = Math.hypot(W[0] - N[0], W[1] - N[1]);
  const u = [(W[0] - N[0]) / Lnw, (W[1] - N[1]) / Lnw];
  let v = [-u[1], u[0]];
  if ((-12.8 - N[0]) * v[0] + (193.5 - N[1]) * v[1] < 0) v = [-v[0], -v[1]];
  const P = (a, b) => [N[0] + u[0] * a + v[0] * b, N[1] + u[1] * a + v[1] * b];
  const rect = (a0, a1, b0, b1) => [P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1)];
  const ph = K.mass(rect(7, 33, 3, 24), { y0: ROOF, y1: 21.7, wall: red, collide: false });
  const phRoof = K.roofMat('#3c3d3e');
  ph.roof({ parapet: 0.3, mat: phRoof, coping: { mat: red, h: 0.08, d: 0.04 } });
  // row of louvers along the penthouse walls (seen on the NW side)
  const iph = ph.edgeNear(...P(20, 3));
  for (let k = 0; k < 7; k++) { const s = 2 + k * 3.6; ph.opening(iph, s, s + 1.3, ROOF + 0.6, ROOF + 1.2, { type: 'louver', depth: 0.06 }); }
  K.prism(red, rect(33, 35.5, 8, 16), ROOF, 21.7, { topMat: phRoof });
  K.prism(mech, rect(26, 31, 5, 16), 21.4, 24.2, { topMat: phRoof });                        // tall mechanical box
  for (const b of [7, 13, 21]) K.prism(mech, rect(2.4, 4.8, b - 1.2, b + 1.2), ROOF, ROOF + 1.8);   // rooftop units near N end
  for (const [a, b] of [[12, 8], [17, 8], [12, 19], [17, 19], [22, 19]]) { const p = P(a, b); K.cyl(mech, p[0], p[1], 0.55, 21.7, 0.9, 10); }

  K.collide();
  K.label({ name: 'Dana Research Center', zh: '达纳研究中心', teleport: { x: -44, z: 222, yaw: 319 } });
  K.finish();
}
