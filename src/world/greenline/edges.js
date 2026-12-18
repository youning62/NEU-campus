// Road-side edge of the Huntington Ave Green Line reservation, by zone (Mapillary 2026-11 + BPDA 2023 ortho):
//  - 'wall'  x > -115 (portal ramp .. Opera Pl, incl. Northeastern station): ~0.6 m grey concrete curb wall with a
//            black steel guard rail (round posts ~2.4 m apart, top rail ~1.0 m + mid rail).  refs 1733165185487518,
//            1529475639240601, 2237406173819613
//  - 'curb'  -250 < x <= -115 (storage-track section): low concrete curb only, ballast up to it.  refs 960681646921516,
//            1148160517943398
//  - 'verge' x <= -250 (Parker St .. Longwood): low curb, ~0.9 m grass verge, black picket fence along the track.
//            refs 1619607619391454, 1648044580144384, 1671954577999830
// Platforms carry their own back edge (stations.js) -> edge points inside a platform are skipped.
import * as THREE from 'three';
import { Path, resample, offsetPts, sweep, strip } from './common.js';
import { RT } from './track.js';
import { pointInPoly } from '../../core/util.js';
import { bayItems, GUARD_H, PICKET_H } from './props.js';

export const WALL_TOP = 0.62;
const EDGE = 2.65;       // reservation edge offset from the track centre (matches the slab in track.js)

export function zoneAt(x) {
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
  if (G.glb) { G.items.guard.push(...bayItems(line, yBase, h / GUARD_H)); return; }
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
  if (G.glb) { G.items.picket.push(...bayItems(line, yBase, h / PICKET_H)); return; }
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
  const stats = { wall: 0, curb: 0, verge: 0 };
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
        } else if (sg.type === 'verge') {
          B.add('grass', strip(pts, side > 0 ? EDGE : -1.75, side > 0 ? 1.75 : -EDGE, RT + 0.012));
          const line = offsetPts(pts, side * 1.8);
          picketFence(G, line, () => RT);
          ctx.colliders.addPolyline(line, 0, 1.4);
        }
      }
    }
  }
  console.log('[greenline-edges] wall ' + Math.round(stats.wall) + ' m, curb ' + Math.round(stats.curb) + ' m, verge ' + Math.round(stats.verge) + ' m');
}
