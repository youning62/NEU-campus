// Road-side edge of the Huntington Ave Green Line reservation, by zone (Mapillary 2026-11 + BPDA 2023 ortho):
//  - 'wall'  x > -115 (portal ramp .. Opera Pl, incl. Northeastern station): ~0.6 m grey concrete curb wall with a
//            black steel guard rail (round posts ~2.4 m apart, top rail ~1.0 m + mid rail).  refs 1733165185487518,
//            1529475639240601, 2237406173819613
//  - 'curb'  -250 < x <= -115 (storage-track section): low concrete curb only, ballast up to it.  refs 960681646921516,
//            1148160517943398
//  - 'verge' -760 < x <= -250 (Parker St .. Longwood approach): low curb, weedy grass/dirt verge from the curb (EDGE)
//            to a ragged edge 1.45-1.8 m off the track centre (trimmed to the curb 2026-12-19), black picket fence near the
//            track. refs 1619607619391454, 1648044580144384, 1671954577999830
//  - 'parapet' x <= -760 (Longwood approach): ~1.05 m concrete parapet with a low black rail on top, continuous with
//            the Longwood platform backs. refs 1810521006736308, 1681086527379167
// Platforms carry their own back edge (stations.js) -> edge points inside a platform are skipped.
import * as THREE from 'three';
import { Path, resample, offsetPts, sweep, strip } from './common.js';
import { RT } from './track.js';
import { pointInPoly } from '../../core/util.js';
import { bayItems, runEnds, GUARD_H, PICKET_H } from './props.js';

export const WALL_TOP = 0.62;
const EDGE = 2.65;       // reservation edge offset from the track centre (matches the slab in track.js)
export const EDGE_V = EDGE;     // verge outer edge = the curb (lead 2026-12-19: no overlap onto the road asphalt)
export const PARAPET_H = 1.05;  // Longwood parapet height (matches the platform backs in stations.js)
const FENCE_V = 1.6;     // verge picket fence offset from the track centre (pano 1619607619391454: fence by the track)

export function zoneAt(x) {
  if (x <= -760) return 'parapet';
  // Krentzman Quad / Richards frontage (owner photo 5, 2026-12-20): granite curb, weedy verge on the ballast, low black
  // picket fence by the track, no concrete wall / guard rail, until the portal ramp starts by Dodge Hall
  if (x > 10 && x < 84) return 'verge';
  if (x > -115) return 'wall';
  if (x > -250) return 'curb';
  return 'verge';
}

const rect = (o, y, hw, hh) => [[o + hw, y - hh], [o + hw, y + hh], [o - hw, y + hh], [o - hw, y - hh]];
/** mirror a left-side profile (ordered outer->inner for outward faces) to the right side */
const prof = (L, side) => (side > 0 ? L : L.map(([o, y]) => [-o, y]).reverse());

function post(r, y0, h, x, z) {
  const g = new THREE.CylinderGeometry(r, r, h, 6, 1, true);
  g.translate(x, y0 + h / 2, z);
  return g;
}

/**
 * Black steel guard rail along world polyline `line` (post centres). yBase(s) = foot height along the line.
 * Round posts every 2.4 m, rectangular top rail and a lighter mid rail.
 */
export function guardRail(G, line, yBase, { h = 0.42 } = {}) {
  if (G.glb) { G.items.guard.push(...bayItems(line, yBase, h / GUARD_H)); G.items.post.push(...runEnds(line, yBase, h)); return; }
  const { B } = G;
  const pts = resample(line, 2);
  const P = new Path(pts);
  const yFn = (s) => yBase(s);
  B.add('guard', sweep(pts, rect(0, h - 0.06, 0.05, 0.07), { yFn, closed: true }));
  B.add('guard', sweep(pts, rect(0, h * 0.45, 0.03, 0.03), { yFn, closed: true }));
  const n = Math.max(1, Math.round(P.length / 2.4));
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * P.length, a = P.at(s);
    B.add('guard', post(0.045, yBase(s), h - 0.02, a.x, a.z));
  }
}

/** black picket fence along `line`, from yBase(s) to yBase(s)+h */
export function picketFence(G, line, yBase, h = 1.15) {
  if (G.glb) { G.items.picket.push(...bayItems(line, yBase, h / PICKET_H)); G.items.post.push(...runEnds(line, yBase, h + 0.05)); return; }
  const { B } = G;
  const pts = resample(line, 2);
  const P = new Path(pts);
  B.add('picket', sweep(pts, [[0, 0], [0, h]], { yFn: (s) => yBase(s) }));
  B.add('guard', sweep(pts, rect(0, h, 0.02, 0.025), { yFn: (s) => yBase(s), closed: true }));
  const n = Math.max(1, Math.round(P.length / 2.4));
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * P.length, a = P.at(s);
    B.add('guard', post(0.035, yBase(s), h + 0.05, a.x, a.z));
  }
}

export function buildEdges(G, net) {
  const { B, ctx } = G;
  const mains = net.surface.filter((r) => r.name === 'Green Line (E)' || r.service === 'siding').map((r) => new Path(r.p));
  const plats = G.stationPlatforms.map((p) => p.poly).filter(Boolean);
  const inPlat = (x, z) => plats.some((poly) => pointInPoly(x, z, poly));
  const stats = { wall: 0, curb: 0, verge: 0, parapet: 0 };
  for (const run of G.resRuns) {
    const RP = new Path(run);
    for (const side of [1, -1]) {
      // classify every metre: outer edge (no other track on that side) and not inside a platform
      const segs = [];
      let cur = null;
      for (let s = 0; s <= RP.length + 1e-6; s += 1) {
        const a = RP.at(Math.min(s, RP.length));
        const x = a.x + a.nx * side * EDGE, z = a.z + a.nz * side * EDGE;
        const inner = mains.some((P) => P.project(x, z).dist < 2.2);
        const type = inner || inPlat(x, z) || inPlat(a.x + a.nx * side * (EDGE - 0.6), a.z + a.nz * side * (EDGE - 0.6)) ? null : zoneAt(x);
        if (cur && cur.type === type) cur.s1 = Math.min(s, RP.length);
        else { if (cur) segs.push(cur); cur = { type, s0: Math.max(0, s - 0.5), s1: Math.min(s, RP.length) }; }
      }
      if (cur) segs.push(cur);
      for (const sg of segs) {
        if (!sg.type || sg.s1 - sg.s0 < 1.5) continue;
        const pts = resample(RP.sub(sg.s0, sg.s1), 2);
        stats[sg.type] += sg.s1 - sg.s0;
        if (sg.type === 'wall') {
          B.add('curb', sweep(pts, prof([[EDGE + 0.02, 0], [EDGE + 0.02, WALL_TOP], [EDGE - 0.33, WALL_TOP], [EDGE - 0.33, RT]], side)));
          const line = offsetPts(pts, side * (EDGE - 0.15));
          guardRail(G, line, () => WALL_TOP);
          ctx.colliders.addPolyline(offsetPts(pts, side * (EDGE - 0.1)), 0, 1.1);
        } else if (sg.type === 'parapet') {
          const H = PARAPET_H;
          B.add('curb', sweep(pts, prof([[EDGE + 0.02, 0], [EDGE + 0.02, H], [EDGE - 0.28, H], [EDGE - 0.28, RT]], side)));
          guardRail(G, offsetPts(pts, side * (EDGE - 0.13)), () => H, { h: 0.3 });
          ctx.colliders.addPolyline(offsetPts(pts, side * (EDGE - 0.1)), 0, 1.4);
        } else if (sg.type === 'verge') {
          vergeStrip(G, pts, side);
        }
      }
    }
  }
  console.log('[greenline-edges] wall ' + Math.round(stats.wall) + ' m, curb ' + Math.round(stats.curb) + ' m, verge ' + Math.round(stats.verge) + ' m, parapet ' + Math.round(stats.parapet) + ' m');
}

// deterministic value noise along a run (jagged, weedy inner edge and mounding of the verge)
function noise1(t, seed) {
  const h = (n) => { const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); };
  const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f);
  return h(i) * (1 - u) + h(i + 1) * u;
}

/** weedy grass/dirt verge between the widened curb (EDGE_V) and the ballast, low picket fence by the track */
function vergeStrip(G, pts, side) {
  const { B, ctx } = G;
  const n = pts.length, pos = [], uv = [];
  const seed = pts[0][0] * 0.37 + pts[0][1] * 0.11 + side;
  const P = new Path(pts);
  const prof = []; // per vertex: [[x,y,z] for offsets outer..inner]
  for (let i = 0; i < n; i++) {
    const a = P.at(Math.min(P.cum[i], P.length - 1e-6));
    const nx = a.nx * side, nz = a.nz * side;
    const s = P.cum[i];
    const inner = 1.45 + 0.35 * noise1(s / 3.1, seed);            // ragged edge into the ballast shoulder
    const hump = 0.03 + 0.05 * noise1(s / 5.3, seed + 7);
    const offs = [[EDGE_V, RT + 0.01], [EDGE_V - 0.25, RT + 0.03], [(EDGE_V + inner) / 2, RT + hump], [inner, RT + 0.02]];
    prof.push(offs.map(([o, y]) => [pts[i][0] + nx * o, y, pts[i][1] + nz * o]));
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 3; k++) {
    const A = prof[i][k], Bv = prof[i + 1][k], C = prof[i + 1][k + 1], D = prof[i][k + 1];
    if (side > 0) pos.push(...A, ...D, ...Bv, ...Bv, ...D, ...C); else pos.push(...A, ...Bv, ...D, ...Bv, ...C, ...D);
    for (const q of side > 0 ? [A, D, Bv, Bv, D, C] : [A, Bv, D, Bv, C, D]) uv.push(q[0] / 3, -q[2] / 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  B.add('verge', g);
  // outer curb face only when the verge is wider than the slab (otherwise the slab's own face at EDGE is the curb)
  if (EDGE_V > EDGE + 0.01) B.add('curb', sweep(pts, side > 0 ? [[EDGE_V, 0], [EDGE_V, RT + 0.01]] : [[-EDGE_V, RT + 0.01], [-EDGE_V, 0]]));
  const line = offsetPts(pts, side * FENCE_V);
  picketFence(G, line, () => RT + 0.02, 1.2);
  ctx.colliders.addPolyline(line, 0, 1.4);
  G.verge.push({ pts: offsetPts(pts, side * (EDGE_V + FENCE_V) / 2), inner: line, outer: offsetPts(pts, side * EDGE_V), width: EDGE_V - FENCE_V - 0.15, side });
}
