// Restored Lane A site (sunken ring, curry-east lane + rear quad; owner-approved test/merge-a-b) vs main's courts.
// Region = ring outline + Curry forecourt pit + Blackman corridor stairwell pits + curry-east mask + rear quad (same polygons as
// research/buildings/site-ell-ring/reconcile_courts.py, which removed the courts' geometry inside it). Court modules use
// this to drop colliders / raised walks / below-grade heightAt wrappers inside the region; outside it they are unchanged.
import RING from '../_site-ell-ring/plan.json';
import PATH from './blackman-path.json';
import CE from '../_site-curry-east/plan.json';

// + site-curry-east's lane mask: Lane A's lane wins as-is where it overlaps site-hurtig-robinson / site-st-botolph-way
// (owner 2026-12-24). Terrain r1: the ring is the corridor only and the rear quad is gone; the Snell-Curry court and the
// sculpture court are never clipped (they do not use this file).
const REG = [RING.mask, ...PATH.pits.map((p) => p.mask), CE.mask].map((p) => {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (const [x, z] of p) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  return { p, bb: [x0, z0, x1, z1] };
});
const pip = (x, z, p) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i], [bx, bz] = p[j];
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c;
  }
  return c;
};
export const inRing = (x, z) => REG.some(({ p, bb }) => x >= bb[0] && x <= bb[2] && z >= bb[1] && z <= bb[3] && pip(x, z, p));
const centroid = (pts) => [pts.reduce((s, q) => s + q[0], 0) / pts.length, pts.reduce((s, q) => s + q[1], 0) / pts.length];
export const polyInRing = (pts) => inRing(...centroid(pts));

/** colliders facade that skips everything inside the ring region (polylines per segment) */
export function ringFiltered(C) {
  return {
    addCircle: (x, z, ...r) => (inRing(x, z) ? undefined : C.addCircle(x, z, ...r)),
    addBox: (x, z, ...r) => (inRing(x, z) ? undefined : C.addBox(x, z, ...r)),
    addPolygon: (pts, ...r) => (polyInRing(pts) ? undefined : C.addPolygon(pts, ...r)),
    addPolyline: (pts, ...r) => {
      let run = [];
      const flush = () => { if (run.length > 1) C.addPolyline(run, ...r); run = []; };
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        if (inRing((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) { flush(); continue; }
        if (!run.length) run.push(a);
        run.push(b);
      }
      flush();
    },
  };
}
