// Lane B interior: Ruggles Station (MBTA Orange Line / Commuter Rail / bus hub), pre-2025 layout (before the Phase II works).
// Geometry: assets/glb/interiors/ruggles-station.glb (generator assets/blender/interiors/ruggles-station.py, zones Z1 shell /
// Z2 circulation / Z3 below deck / Z4 fit-out; briefs and reviews in research/interiors/ruggles-station/). First shared export
// 2026-12-21: 48.3k tris, 20 materials. Levels (structure.md, phase 2): upper level C (concourse + upper busway) y +4.6;
// Forsyth lobby and lower busway at 0 (bus platforms 0.25); track platforms follow greenline's walkable -4.45 (real -1.4, #34).
// Door anchors come from assets/blender/interiors/ruggles-station/georef.py (DOORS / door_world; plan (U, V) in the comments).
// KNOWN LIMIT until lane A lands requests #30/#31/#33: lane A's station outlines are still collider segments (concourse
// U 1.5 / V 13 / V 48 / U 68.1 faces 0..7.8, wing 0..8.5, SE extension end 0..9). Every door works and the concourse,
// S_OLN/ESC137, the OL island and the OL exit are connected, but walking ACROSS those outlines is blocked: S_FORSYTH/ESC138
// at V 13 (the Forsyth lobby is a dead end), the SW flights S_OLS/ESC136/S_CR at U 1.5, the concourse SE face toward the
// bus stairs and the bridge at V 48, and S_COLUMBUS at the SE end wall.
import { registerInterior } from './registry.js';
import { loadInteriorGLB } from './glb.js';
import b64 from './_glb/ruggles-station.glb.js';

const LIVE = true;
const C = 4.6;      // upper level (concourse)
const B = 0.25;     // lower busway berths (lane A bus platforms)
const P = -4.45;    // track platforms (greenline)

const DOORS = [
  // Forsyth St doors: lane A glazed bay U 68.3 (facade V 4.45) -> street-level lobby, open floor NE of the flights (U 68.3, V 8.0)
  { label: 'Forsyth St entrance (Northeastern)', zh: '福赛斯街入口（东北大学）', out: { x: -8.66, y: 0.0, z: 311.48, yaw: -2.31 }, in: { x: -4.67, y: 0.0, z: 315.12, yaw: 2.402 }, radius: 3 },
  // concourse doors to the upper busway: main-deck NW face V 13 at U 42.6 (GTFS door-rugg-upper)
  { label: 'Upper busway (drop-off)', zh: '上层公交道（接送区）', out: { x: -20.15, y: C, z: 335.79, yaw: -2.31 }, in: { x: -16.46, y: C, z: 339.16, yaw: -2.31 }, radius: 2.5 },
  // r2: S_BUSA leaves the busway landing's NE edge perpendicular to the vault: platform A (51.54, 54.99) -> deck (40.84, 49.07)
  { label: 'Lower busway, berths A1-A4', zh: '下层公交道 A 站台', out: { x: 18.74, y: B, z: 359.17, yaw: 1.897 }, in: { x: 7.15, y: C, z: 363.09, yaw: -2.816 }, radius: 2.5 },
  // r2: S_BUSB leaves the bridge's NE edge perpendicular to the vault: platform B (41.41, 73.29) -> bridge (30.72, 67.37)
  { label: 'Lower busway, berths B1-B5', zh: '下层公交道 B 站台', out: { x: 25.43, y: B, z: 378.99, yaw: 1.896 }, in: { x: 13.85, y: C, z: 382.9, yaw: 0.326 }, radius: 2.5 },
  // Columbus Ave / Melnea Cass (SE) entrance: plaza beyond the foot of S_COLUMBUS (1.72, 121.5) -> SE extension near its head (1.72, 108.5)
  { label: 'Columbus Ave entrance', zh: '哥伦布大道入口', out: { x: 34.29, y: 0.0, z: 440.81, yaw: 0.831 }, in: { x: 24.68, y: C, z: 432.04, yaw: 0.831 }, radius: 3 },
  // Orange Line exit-only stair at Ruggles St: street (-82.5, 22.0) -> OL platform SW end (-54.5, 22.1)
  { label: 'Ruggles St (Orange Line exit)', zh: '拉格尔斯街（橙线出口）', out: { x: -95.98, y: 0.0, z: 435.95, yaw: -0.74 }, in: { x: -77.03, y: P, z: 415.33, yaw: -0.74 }, radius: 2.5 },
];

registerInterior({
  id: 'ruggles-station',
  name: 'Ruggles Station',
  zh: '拉格尔斯站',
  center: [0.5, 371.7],   // W(30, 50): middle of the concourse
  cullRadius: 140,
  floorY: C,
  doors: LIVE ? DOORS : [],
  async build(ctx, group) {
    const below = belowGrade(ctx.walkable, FOOTPRINT);
    try { group.userData.stats = await loadInteriorGLB(ctx, group, b64); } finally { below.stop(); }
  },
});

// Below-grade support (same contained workaround as Snell's, lane-A request #14). The engine's walkable.heightAt() starts
// from 0 (`let best = 0`), so the track platforms (-4.45) and the lower halves of the C->P stairs could never be stood on.
// While the GLB loads, belowGrade() records THIS interior's own surfaces that reach below 0 (Z3's WALK_ over greenline's
// platforms, Z2's STAIR_ ramps), keeps only those inside the station footprint, and afterwards answers for them only where
// the engine finds nothing above 0: heightAt = engine result if > 0, else the highest recorded surface <= maxY, else the
// engine result. Nothing changes outside FOOTPRINT. Remove it once #14 lands. Tested offline by
// research/interiors/ruggles-station/walktest.py (same semantics).
// FOOTPRINT: the track cut + station in plan (U, V) U -90..100, V 5..60 -> world (georef.W), (georef.W of the 4 corners).
const FOOTPRINT = [[-113.59, 430.03], [14.48, 289.68], [55.1, 326.76], [-72.97, 467.1]];
function belowGrade(W, footprint) {
  const list = [], addFlat = W.addFlat, addFn = W.addFn;
  const inPoly = (x, z, p) => {
    let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
    }
    return c;
  };
  const bb = (poly) => {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const [x, z] of poly) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
    return { minX, maxX, minZ, maxZ };
  };
  const inside = (poly) => poly.every(([x, z]) => inPoly(x, z, footprint));
  W.addFlat = function (poly, y) { if (y < 0 && inside(poly)) list.push({ poly, y, bb: bb(poly) }); return addFlat.call(this, poly, y); };
  W.addFn = function (poly, fn) {
    if (inside(poly) && poly.some(([x, z]) => fn(x, z) < 0)) list.push({ poly, fn, bb: bb(poly) });
    return addFn.call(this, poly, fn);
  };
  return {
    get count() { return list.length; },
    stop() {
      W.addFlat = addFlat; W.addFn = addFn;
      if (!list.length || W.__rugglesBelowGrade) return;
      const heightAt = W.heightAt;
      W.__rugglesBelowGrade = true;
      W.heightAt = function (x, z, maxY = Infinity) {
        const h = heightAt.call(this, x, z, maxY);
        if (h > 0) return h;
        let best = null;
        for (const s of list) {
          const b = s.bb;
          if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ || !inPoly(x, z, s.poly)) continue;
          const y = s.fn ? s.fn(x, z) : s.y;
          if (y <= maxY && (best === null || y > best)) best = y;
        }
        return best === null ? h : best;
      };
    },
  };
}
