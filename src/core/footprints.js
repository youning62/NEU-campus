// Spatial index over OSM building footprints, for placing storefronts, signs, props against walls.
import { pointInPoly, bbox, signedArea } from './util.js';

export function createFootprints(data) {
  const list = data.buildings.filter((b) => !b.far);
  const CELL = 25, grid = new Map();
  const key = (a, b) => a * 100003 + b;
  for (const b of list) {
    b.bb = bbox(b.p);
    for (let cx = Math.floor(b.bb.minX / CELL); cx <= Math.floor(b.bb.maxX / CELL); cx++)
      for (let cz = Math.floor(b.bb.minZ / CELL); cz <= Math.floor(b.bb.maxZ / CELL); cz++) {
        const k = key(cx, cz); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b);
      }
  }
  function near(x, z, r) {
    const out = new Set();
    for (let cx = Math.floor((x - r) / CELL); cx <= Math.floor((x + r) / CELL); cx++)
      for (let cz = Math.floor((z - r) / CELL); cz <= Math.floor((z + r) / CELL); cz++)
        for (const b of grid.get(key(cx, cz)) || []) out.add(b);
    return [...out];
  }
  return {
    list,
    near,
    /** building containing point */
    at(x, z) { return near(x, z, 0).find((b) => pointInPoly(x, z, b.p)) || null; },
    /**
     * Nearest wall segment to (x,z) within maxDist.
     * Returns {b, a:[x,z], c:[x,z], len, px, pz (closest point), nx, nz (outward unit normal), angle (rotation.y so local +z faces outward), dist}
     */
    nearestWall(x, z, maxDist = 30, filter = null) {
      let best = null;
      for (const b of near(x, z, maxDist)) {
        if (filter && !filter(b)) continue;
        const p = b.p, ccw = signedArea(p) > 0; // in x/z with z south, ccw-in-math means clockwise on map
        for (let i = 0; i < p.length; i++) {
          const a = p[i], c = p[(i + 1) % p.length];
          const ex = c[0] - a[0], ez = c[1] - a[1], L = Math.hypot(ex, ez);
          if (L < 0.5) continue;
          let t = ((x - a[0]) * ex + (z - a[1]) * ez) / (L * L); t = Math.max(0, Math.min(1, t));
          const px = a[0] + ex * t, pz = a[1] + ez * t;
          const d = Math.hypot(x - px, z - pz);
          if (d <= maxDist && (!best || d < best.dist)) {
            let nx = ez / L, nz = -ex / L;
            if (ccw) { nx = -nx; nz = -nz; }
            // ensure outward: step along normal should leave the polygon
            if (pointInPoly(px + nx * 0.2, pz + nz * 0.2, p)) { nx = -nx; nz = -nz; }
            best = { b, a, c, len: L, t, px, pz, nx, nz, angle: Math.atan2(nx, nz), dist: d };
          }
        }
      }
      return best;
    },
  };
}
