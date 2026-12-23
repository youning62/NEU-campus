// Lane B shared helper: floor-height lookup for sunken interiors (r6.8-brief §4 C0). Curry Student Center L1, the NU tunnel
// and Ell Hall Ground sit on the lower-ground datum LG = -2.14 (r6.8-brief §2: lane A's PIT 2.29 below the 0.15 threshold).
//
// Why: the engine's walkable.heightAt() starts from `let best = 0` (src/core/engine.js), so inside an interior whose floor is
// below 0 the player would stand on the invisible terrain 2.14 m above our floor. Lane A pits (walkable.addPit) are not used:
// they ignore maxY (the highest pit wins), so stair landings above the floor pop the player up and rims lose their step check
// (r6.8-trial-notes §1).
//
// What (same pattern as ruggles-station.js / snell-library.js belowGrade()): while the interior's GLB loads, sunkenFloors()
// wraps W.addFlat / W.addFn and records ALL of this interior's walkable surfaces (not only those below 0), each with its
// bounding box; the surfaces still go to the engine as before. stop() restores addFlat / addFn and wraps W.heightAt:
//   - (x, z) inside none of our own surfaces          -> the engine value, unchanged (nothing changes outside the interior);
//   - own = the highest own surface at (x, z) <= maxY;
//     own === null                                    -> the engine value;
//     otherwise                                       -> own, unless the engine value is > 0, <= maxY and higher than own
//                                                        (a lane A surface above ours, e.g. a slab we walk under/onto).
//   The engine's implicit 0 (and any lane A pit / ground-layer value <= 0) never wins inside our surfaces.
//   Seam guard (r6.8 review): the engine returns a value above maxY only from its implicit 0 (or a lane A pit, which ignores
//   maxY), i.e. a pop-up the step rule would never allow. If that happens where we have no own answer (a sliver between two of
//   our helpers, the edge of a helper, a spot covered only by a landing above maxY), the highest own surface <= maxY within
//   NEAR m (sampled on rings) is returned instead; if there is none, the engine value as before. So a gap narrower than
//   2 x NEAR in our floors can no longer throw the player up 2.14 m; away from our floors nothing changes.
// Chaining: Curry and Ell each call it; every wrapper answers only inside its own surfaces and passes everything else to the
// heightAt it wrapped. `key` guards against wrapping twice for the same module.
//
// Remove when the engine's heightAt starts from -Infinity (or lane A takes over the below-grade floors).
//
// Usage:
//   const sunk = sunkenFloors(ctx.walkable, 'curry-student-center');
//   try { stats = await loadInteriorGLB(ctx, group, b64); } finally { sunk.stop(); }
//   sunk.count -> number of recorded surfaces; sunk.ownAt(x, z, maxY) -> own height or null (probes / tests).

const inPoly = (x, z, p) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  }
  return c;
};
const bbox = (poly) => {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, z] of poly) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
  return { minX, maxX, minZ, maxZ };
};

/**
 * @param {{addFlat:Function, addFn:Function, heightAt:Function}} W  ctx.walkable
 * @param {string} key  module id (one wrapper per key)
 */
export function sunkenFloors(W, key) {
  const list = [], addFlat = W.addFlat, addFn = W.addFn;
  const NEAR = 0.4, RINGS = [0.1, 0.2, 0.3, 0.4], DIRS = 12;
  const all = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  const rec = (s) => {
    list.push(s);
    all.minX = Math.min(all.minX, s.bb.minX); all.maxX = Math.max(all.maxX, s.bb.maxX);
    all.minZ = Math.min(all.minZ, s.bb.minZ); all.maxZ = Math.max(all.maxZ, s.bb.maxZ);
  };
  W.addFlat = function (poly, y) { rec({ poly, y, bb: bbox(poly) }); return addFlat.call(this, poly, y); };
  W.addFn = function (poly, fn) { rec({ poly, fn, bb: bbox(poly) }); return addFn.call(this, poly, fn); };
  // inside: does (x, z) lie in any own surface; own: highest own surface <= maxY (null if none)
  const query = (x, z, maxY) => {
    let inside = false, own = null;
    for (const s of list) {
      const b = s.bb;
      if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ || !inPoly(x, z, s.poly)) continue;
      inside = true;
      const y = s.fn ? s.fn(x, z) : s.y;
      if (y <= maxY && (own === null || y > own)) own = y;
    }
    return { inside, own };
  };
  // seam guard: highest own surface <= maxY within NEAR of (x, z), or null
  const nearOwn = (x, z, maxY) => {
    if (x < all.minX - NEAR || x > all.maxX + NEAR || z < all.minZ - NEAR || z > all.maxZ + NEAR) return null;
    let best = null;
    for (const r of RINGS) {
      for (let i = 0; i < DIRS; i++) {
        const a = (i / DIRS) * 2 * Math.PI, y = query(x + r * Math.cos(a), z + r * Math.sin(a), maxY).own;
        if (y !== null && (best === null || y > best)) best = y;
      }
      if (best !== null) return best;   // the nearest ring that has an own floor decides
    }
    return null;
  };
  return {
    get count() { return list.length; },
    ownAt(x, z, maxY = Infinity) { return query(x, z, maxY).own; },
    nearOwn(x, z, maxY = Infinity) { return nearOwn(x, z, maxY); },
    stop() {
      W.addFlat = addFlat; W.addFn = addFn;
      W.__sunkenKeys = W.__sunkenKeys || new Set();
      if (!list.length || W.__sunkenKeys.has(key)) return;
      W.__sunkenKeys.add(key);
      const heightAt = W.heightAt;
      W.heightAt = function (x, z, maxY = Infinity) {
        const h = heightAt.call(this, x, z, maxY);
        const { inside, own } = query(x, z, maxY);
        if (!inside || own === null) {
          if (h > maxY) { const n = nearOwn(x, z, maxY); if (n !== null) return n; }
          return h;
        }
        return (h > 0 && h <= maxY && h > own) ? h : own;
      };
    },
  };
}
