// Raytheon Amphitheater — the SW rotunda head of the Egan Research Center (white speckled precast, 1990s).
// Podium: curved colonnaded glass lobby (round columns, recessed curtain wall) under a plain fascia lettered
// "EGAN RESEARCH CENTER" with a rounded grey coping (8 m). Drum: the amphitheater, set back, with a curved glass band
// and coping (17.5 m). Tall block: the 23 m Egan head the drum is attached to (inside this OSM footprint per BPDA).
// Spec + references: research/buildings/raytheon-amphitheater/spec.md
import * as THREE from 'three';
import { Kit, nightLit, frame, offsetPoly } from './_kit/index.js';

export const meta = {
  name: 'Raytheon Amphitheater', zh: '雷神阶梯教室', region: 'core',
  sources: [
    'bpda:BOS-VGVSI-F9V8E-FM5VY', 'osm:w29806482',
    'mapillary:1813332816642633', 'mapillary:771674846875401', 'mapillary:140248378083335',
    'mapillary:29113849734975849', 'mapillary:1110479628700072',
    'commons:File:Egan Research Center, Northeastern University.jpg',
  ],
};
export const replaces = ['w29806482'];

const OSM = [[10.9, 266.5], [12.1, 268.0], [5.6, 274.2], [4.0, 272.5], [3.6, 272.8], [3.3, 273.0], [2.9, 273.3], [2.5, 273.5], [2.1, 273.8], [1.8, 274.0], [1.3, 274.2], [0.9, 274.3], [0.5, 274.5], [0.1, 274.7], [-0.3, 274.8], [-0.7, 274.9], [-1.2, 275.0], [-1.6, 275.1], [-2.0, 275.2], [-2.5, 275.3], [-2.9, 275.3], [-3.4, 275.3], [-3.8, 275.3], [-4.2, 275.3], [-4.7, 275.3], [-5.1, 275.3], [-5.6, 275.2], [-6.0, 275.2], [-6.5, 275.1], [-6.9, 275.0], [-7.3, 274.9], [-7.8, 274.8], [-8.2, 274.6], [-8.6, 274.5], [-9.0, 274.3], [-9.4, 274.1], [-9.8, 273.9], [-10.2, 273.7], [-10.6, 273.5], [-11.0, 273.3], [-11.3, 273.0], [-11.7, 272.8], [-12.0, 272.5], [-12.4, 272.2], [-12.7, 271.9], [-13.0, 271.6], [-13.3, 271.3], [-13.6, 271.0], [-13.9, 270.6], [-14.2, 270.3], [-14.4, 269.9], [-14.7, 269.5], [-14.9, 269.2], [-15.1, 268.8], [-15.4, 268.4], [-15.6, 268.0], [-15.7, 267.6], [-15.9, 267.1], [-16.0, 266.7], [-16.2, 266.3], [-16.3, 265.9], [-16.4, 265.5], [-16.5, 265.0], [-16.6, 264.6], [-16.6, 264.1], [-16.7, 263.7], [-16.7, 263.2], [-16.7, 262.8], [-16.7, 262.3], [-16.7, 261.9], [-16.7, 261.5], [-16.6, 261.0], [-16.6, 260.6], [-16.5, 259.9], [-15.7, 258.2], [-14.5, 256.3], [-13.2, 254.8], [-14.9, 253.3], [-8.3, 246.7], [-7.1, 247.9]];

// local frame on the shared Egan party edge: t along it (NW -> SE), n metres SW into the footprint
const O = [-7.1, 247.9];
const UL = Math.hypot(18.0, 18.6), U = [18.0 / UL, 18.6 / UL], W = [-U[1], U[0]];
const TN = (t, n) => [O[0] + t * U[0] + n * W[0], O[1] + t * U[1] + n * W[1]];

// vertical structure (spec.md)
const GF = 5.0;          // colonnade / ground glass top = soffit
const ARCH = 5.55;       // architrave band top
const COP = 8.25;        // podium coping bottom
const POD = 8.8;         // podium top (coping)
const ROOF = 8.0;        // podium roof membrane (BPDA roof level)
const DG0 = 9.1, DG1 = 14.2, DRUM = 17.5, TALL = 23.0;
const REC = 0.85;        // ground glass recess behind the fascia line
const COLR = 0.38, COLIN = 0.42;   // column radius, centre inset from the fascia line

export async function build(ctx) {
  const K = new Kit(ctx, 'raytheon-amphitheater');
  const pre = K.stone('#cdcec8', { bw: 3.0, bh: 1.5, speck: 2.5, vary: 0.025, joint: '#b3b4ae', rough: 0.9 });
  const cop = K.stone('#a9aaa5', { bw: 2.4, bh: 0.6, vary: 0.05, joint: '#9a9b96', rough: 0.85 });
  const dark = K.metal('#2a2d2f', { rough: 0.5, metalness: 0.55 });
  const roofM = K.roofMat('#bdbcb6');
  const lampMat = new THREE.MeshStandardMaterial({ name: 'raytheon-amphitheater-lamp', color: '#e9e6dc', emissive: new THREE.Color('#fff0cf'), emissiveIntensity: 0, roughness: 0.6 });
  nightLit(lampMat, 1.5, 0);
  const lamp = K.reg(lampMat, { shadow: false });

  // ------------------------------------------------------------------ podium
  const pod = K.mass(OSM, { y0: GF, y1: POD, wall: pre, collide: false });
  const P = pod.poly, N = P.length;
  const onShared = (p) => { const r = [p[0] - O[0], p[1] - O[1]]; const t = r[0] * U[0] + r[1] * U[1], n = r[0] * W[0] + r[1] * W[1]; return Math.abs(n) < 0.35 && t > -0.5 && t < 26.5; };
  const kind = pod.F.map((F) => {
    if (onShared(F.a) && onShared(F.b)) return 'shared';
    if (F.a[1] <= 255.0 && F.b[1] <= 255.0) return 'nw';
    if (F.a[0] > 10.5 && F.b[0] > 10.5 && F.L < 2.5) return 'stub';
    return 'rec';
  });
  kind.forEach((k, i) => { if (k === 'shared') pod.hideEdges(i); });
  // solid ground storey on the NW end + Egan stub
  const podLow = K.mass(OSM, { y0: 0, y1: GF, wall: pre, collide: false });
  podLow.F.forEach((F, i) => { if (kind[i] !== 'nw' && kind[i] !== 'stub') podLow.hideEdges(i); });

  // recessed run (contiguous edges, in edge order = left -> right seen from outside)
  let i0 = kind.findIndex((k, i) => k === 'rec' && kind[(i - 1 + N) % N] !== 'rec');
  const run = [];
  for (let i = i0; kind[i % N] === 'rec' && run.length < N; i++) run.push(i % N);
  const inset = offsetPoly(P, -REC), colLine = offsetPoly(P, -COLIN);
  const vIn = (i) => inset[i], vCol = (i) => colLine[i];
  const first = pod.F[run[0]], last = pod.F[run[run.length - 1]];
  const startIn = [first.a[0] - first.n[0] * REC, first.a[1] - first.n[1] * REC];
  const endIn = [last.b[0] - last.n[0] * REC, last.b[1] - last.n[1] * REC];
  const inChain = [startIn], outChain = [first.a];
  for (let k = 1; k < run.length; k++) { inChain.push(vIn(run[k])); outChain.push(P[run[k]]); }
  inChain.push(endIn); outChain.push(last.b);
  // soffit (down-facing) between fascia line and glass line + downlights
  const sb = K.bk(pre);
  for (let k = 0; k < run.length; k++) {
    const a = outChain[k], b = outChain[k + 1], c = inChain[k + 1], d = inChain[k];
    sb.quad([a[0], GF, a[1]], [b[0], GF, b[1]], [c[0], GF, c[1]], [d[0], GF, d[1]], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  // end returns of the recess
  K.box(pre, frame(first.a, startIn), 0, REC, 0, GF, -0.3, 0);
  K.box(pre, frame(endIn, last.b), 0, REC, 0, GF, -0.3, 0);

  // polyline helpers
  const cum = (pts) => { const c = [0]; for (let k = 1; k < pts.length; k++) c.push(c[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); return c; };
  const at = (pts, c, s) => { let k = 1; while (k < pts.length - 1 && c[k] < s) k++; const f = (s - c[k - 1]) / ((c[k] - c[k - 1]) || 1); return [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f]; };
  const inC = cum(inChain), nR = run.length;
  // run = arc edges (NW -> SE), then the short jog, then the SE end face (edge 2, 9 m)
  const arcS0 = 0, arcS1 = inC[nR - 2], seS0 = inC[nR - 1], seS1 = inC[nR];
  const glassRun = (s0, s1, n, y0, y1, type) => {
    for (let k = 0; k < n; k++) {
      const a = at(inChain, inC, s0 + (s1 - s0) * k / n), b = at(inChain, inC, s0 + (s1 - s0) * (k + 1) / n);
      const F = frame(a, b);
      K.glass(F, 0, F.L, y0, y1, 0, type);
      K.box(dark, F, -0.04, 0.04, 0.25, GF - 0.18, -0.02, 0.06, { top: false, bottom: false });
    }
  };
  const sill = (s0, s1, n) => { for (let k = 0; k < n; k++) { const F = frame(at(inChain, inC, s0 + (s1 - s0) * k / n), at(inChain, inC, s0 + (s1 - s0) * (k + 1) / n)); K.box(dark, F, 0, F.L, 0.0, 0.25, -0.05, 0.08, { bottom: false }); K.box(dark, F, 0, F.L, GF - 0.18, GF, -0.05, 0.06, { top: false }); } };
  // SE face: glass, double door in the middle, square pier at the Egan (right) end
  {
    const seF = pod.F[run[nR - 1]];
    const F = frame(inChain[nR - 1], inChain[nR]), L = F.L;
    const pier = 0.9, dc = L * 0.48, dw = 2.4;
    K.box(pre, seF, seF.L - pier, seF.L, 0, GF, -REC, 0.0);
    glassRun(seS0, seS0 + dc - dw / 2, 2, 0.15, GF, 'black1x2');
    glassRun(seS0 + dc + dw / 2, seS1 - pier, 2, 0.15, GF, 'black1x2');
    K.glass(F, dc - dw / 2, dc + dw / 2, 0.15, 2.9, 0.02, 'door2', true);
    K.glass(F, dc - dw / 2, dc + dw / 2, 2.9, GF, 0.02, 'black1x2', true);
    K.box(dark, F, dc - dw / 2 - 0.06, dc + dw / 2 + 0.06, 2.85, 2.95, -0.02, 0.08);
    for (const s of [dc - dw / 2, dc + dw / 2]) K.box(dark, F, s - 0.06, s + 0.06, 0.15, GF, -0.02, 0.08, { top: false, bottom: false });
    sill(seS0, seS1 - pier, 3);
  }
  // arc + jog: 6 bays between 7 columns, 4 panes per bay
  const NB = 6, PPB = 4;
  glassRun(arcS0, arcS1, NB * PPB, 0.15, GF, 'black1x2');
  glassRun(arcS1, seS0, 1, 0.15, GF, 'black1x2');
  sill(arcS0, seS0, NB * PPB + 1);
  // columns on the fascia line (sampled on the column-line chain at the same fractions)
  const colChain = [[first.a[0] - first.n[0] * COLIN, first.a[1] - first.n[1] * COLIN]];
  for (let k = 1; k < nR; k++) colChain.push(vCol(run[k]));
  colChain.push([last.b[0] - last.n[0] * COLIN, last.b[1] - last.n[1] * COLIN]);
  const cC = cum(colChain), cA0 = 0, cA1 = cC[nR - 2];
  const cols = [at(colChain, cC, cC[nR - 1] + 0.2)];   // SE corner column (left end of the SE face)
  for (let k = 0; k <= NB; k++) cols.push(at(colChain, cC, cA0 + 0.45 + (cA1 - cA0 - 0.9) * k / NB));
  for (const [x, z] of cols) {
    K.cyl(pre, x, z, COLR, 0.55, GF - 0.85, 18);
    K.cyl(pre, x, z, COLR + 0.07, GF - 0.3, 0.12, 18);           // capital rings
    K.cyl(pre, x, z, COLR + 0.04, GF - 0.62, 0.08, 18);
    K.cyl(pre, x, z, COLR, GF - 0.3, 0.3, 18);
    K.cyl(pre, x, z, COLR + 0.06, 0.15, 0.4, 18);                  // base drum
    ctx.colliders.addCircle(x, z, COLR + 0.05, 0, GF);
  }
  // soffit downlights, one per bay
  for (let k = 0; k < NB; k++) {
    const p = at(colChain, cC, cA0 + (cA1 - cA0) * (k + 0.5) / NB);
    const q = at(inChain, inC, arcS0 + (arcS1 - arcS0) * (k + 0.5) / NB);
    const x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2;
    K.wbox(lamp, x, z, 0.28, 0.28, GF - 0.03, 0.02, 0);
  }

  // architrave band + coping on all public podium edges (fascia line = OSM outline)
  for (let i = 0; i < N; i++) {
    if (kind[i] === 'shared') continue;
    const F = pod.F[i];
    K.box(pre, F, -0.02, F.L + 0.02, GF, ARCH, -0.01, 0.05, { ends: false });
    K.sweep(cop, F, -0.03, F.L + 0.03, [[0, 0], [0.12, 0.03], [0.21, 0.14], [0.25, 0.3], [0.22, 0.45], [0.12, 0.53], [0, 0.55], [-0.32, 0.55]], COP);
  }
  pod.roof({ parapet: POD - ROOF, mat: roofM, coping: { mat: cop, h: 0.06, d: -0.05 } });

  // lettering EGAN RESEARCH CENTER on the arc fascia (individual serif metal letters)
  {
    const outer = [first.a]; for (let k = 1; k < run.length; k++) outer.push(P[run[k]]); outer.push(last.b);
    const oc = cum(outer), s0 = 0, s1 = oc[nR - 2];
    const text = 'EGAN RESEARCH CENTER', pitch = 0.92, mid = (s0 + s1) / 2;
    [...text].forEach((ch, k) => {
      if (ch === ' ') return;
      const s = mid + (k - (text.length - 1) / 2) * pitch;
      let j = 1; while (j < outer.length - 1 && oc[j] < s) j++;
      const ri = run[j - 1], F = pod.F[ri];
      K.sign(F, s - oc[j - 1], 7.0, ch, { h: 0.55, color: '#3b3934', font: 'Georgia, "Times New Roman", serif', weight: 'normal', d: 0.04 });
    });
  }

  // NW end: recessed dark glass door pair (right half of edge 1)
  {
    const i = podLow.F.findIndex((F, k) => kind[k] === 'nw' && F.L > 8);
    if (i >= 0) {
      const F = podLow.F[i];
      podLow.door(i, F.L * 0.66, 2.6, 3.0, { type: 'door2', transom: [0.8, 'black1x2'], depth: 0.6, reveal: dark });
      K.box(pre, F, F.L * 0.66 - 1.6, F.L * 0.66 + 1.6, 3.15, 3.45, -0.01, 0.08);   // head band
      K.box(dark, F, F.L * 0.2 - 0.45, F.L * 0.2 + 0.45, 1.3, 2.3, 0, 0.04);     // directory plaque
    }
  }
  // ground collider: fascia outline with the recessed run pulled in to the glass line
  {
    const poly = [];
    for (let k = 0; k <= N - nR; k++) poly.push(P[(run[nR - 1] + 1 + k) % N]);   // last.b ... first.a
    poly.push(...inChain);
    ctx.colliders.addPolygon(poly, 0, POD);
  }

  // ------------------------------------------------------------------ tall block (Egan head)
  const TB = [[7.6, 5.5], [21.4, 5.5], [21.4, 3.6], [23.6, 3.6], [23.6, 1.6], [25.9, 1.6], [25.9, 0], [11.5, 0], [11.5, 2.2], [7.6, 2.2]].map(([t, n]) => TN(t, n));
  const tall = K.mass(TB, { y0: ROOF, y1: TALL, wall: pre });
  tall.roof({ parapet: 0.9, mat: roofM, coping: { mat: cop, h: 0.12, d: 0.05 } });
  // top cornice line + rooftop units (aerial)
  tall.band(TALL - 1.25, TALL - 1.1, 0.04, pre);
  K.wbox(dark, ...TN(15.5, 2.6), 2.2, 1.6, TALL - 0.9, 1.4, Math.atan2(U[0], U[1]));
  K.wbox(dark, ...TN(19.0, 2.4), 1.4, 1.4, TALL - 0.9, 1.1, Math.atan2(U[0], U[1]));

  // ------------------------------------------------------------------ drum (amphitheater)
  const DC = [13.9, 9.5], RD = 6.85, NS = 20;
  const D = [TN(DC[0] - RD, 5.3)];
  for (let k = NS; k >= 0; k--) { const th = Math.PI * k / NS; D.push(TN(DC[0] + RD * Math.cos(th), DC[1] + RD * Math.sin(th))); }
  D.push(TN(DC[0] + RD, 5.3));
  const drum = K.mass(D, { y0: ROOF, y1: DRUM, wall: pre, clean: false });
  const segEdge = (k) => { const th = Math.PI * (k + 0.5) / NS; const p = TN(DC[0] + RD * 0.99 * Math.cos(th), DC[1] + RD * 0.99 * Math.sin(th)); return drum.edgeNear(p[0], p[1]); };
  const G0 = 2, G1 = 19;   // glazed segments (θ 18°..180°), mullion every 2nd joint
  for (let k = G0; k <= G1; k++) {
    const i = segEdge(k), F = drum.F[i];
    drum.opening(i, 0, F.L, DG0, DG1, { type: 'black1x1', depth: 0.18, reveal: dark });
    if ((k - G0) % 2 === 0) K.box(dark, F, -0.06, 0.06, DG0, DG1, -0.18, 0.03, { top: false, bottom: false });
    if (k === G1) K.box(dark, F, F.L - 0.05, F.L + 0.05, DG0, DG1, -0.22, 0.03, { top: false, bottom: false });
    K.box(dark, F, 0, F.L, DG1 - 1.6, DG1 - 1.5, -0.18, -0.08);   // transom
    K.box(dark, F, 0, F.L, DG0 + 1.1, DG0 + 1.2, -0.18, -0.08);
  }
  // reveal joint + coping
  for (let k = 0; k < NS; k++) {
    const F = drum.F[segEdge(k)];
    K.box(cop, F, -0.02, F.L + 0.02, DG0 - 0.08, DG0, -0.01, 0.06, { ends: false });   // sill
    K.box(pre, F, -0.02, F.L + 0.02, 15.55, 15.65, -0.03, 0.0, { ends: false });
    K.sweep(cop, F, -0.04, F.L + 0.04, [[0, 0], [0.12, 0.03], [0.2, 0.13], [0.23, 0.27], [0.2, 0.42], [0.1, 0.5], [0, 0.52], [-0.3, 0.52]], DRUM - 0.5);
  }
  drum.roof({ parapet: 0.5, mat: roofM, coping: { mat: cop, h: 0.04, d: -0.05 } });
  K.wbox(dark, ...TN(13.5, 9.0), 1.8, 1.2, DRUM - 0.5, 1.0, Math.atan2(U[0], U[1]));

  K.collide();
  K.label({ name: 'Raytheon Amphitheater', zh: '雷神阶梯教室', teleport: { x: -20, z: 298, yaw: 335 } });
  K.finish();
}
