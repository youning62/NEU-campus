// Snell Library WEST plaza lowered onto the real ground (terrain r1, 2026-12-24): the paved plaza between Snell
// Engineering's NE terrace and Snell's west stairs, from the Snell-Curry court down to the Egan sett landing.
// USGS 3DEP 2021 1 m DEM (game y = NAVD88 - 3.60): the plaza dips to about -0.3 .. -0.45 in front of the west stairs.
// plazaY = smoothed DEM + a harmonic correction (research/buildings/site-terrain/snell_w_plaza.py) that holds
//   -0.38 at Snell's west-stair / ADA-ramp feet (snell-library r13), 0 at the e3 stair foot + Egan landing + ISEC stair
//   foot (owner photos snell-42, isec-exp-22: one continuous paved surface; ISEC stair 2 x 13 risers from it), 0 along
//   Snell Engineering's stoop / ramp foot (its terrace, stoop and ramp unchanged: the paving ramps back up to it) and
//   0 on the edges to unchanged ground (Snell-Curry court, north).
// Grid + mask: _site/snell-w-plaza.json. GEOMETRY LIVES IN BLENDER: assets/blender/core/site-snell-west-plaza.blend
// (research/buildings/site-terrain/snell_w_plaza_blend.py: site-core-paths' paving inside the mask, cut to 1 m cells and
// dropped by plazaY, objects pit_snellw_*, + a brick underlay). This module: stencil opening + walkable pit floor.
// Snell's own stairs / ramps on the plaza register as pits too (highest pit wins), so their treads stay walkable.
// r2: the mask reaches 0.3 m under the stairs' last treads (their pits stop there, short of the foot line) and nwWest's
// foot is -0.30 (Snell r14).
import PL from './_site/snell-w-plaza.json';

export const meta = {
  name: 'Snell Library west plaza (terrain)', zh: '斯内尔图书馆西广场(地形)', region: 'core',
  sources: ['usgs:3DEP 1 m DEM MA_CentralEastern_2021_B21 (public domain)', 'owner photos snell-42, isec-exp-22 (reference only)'],
};
export const replaces = [];

const Y = Int16Array.from(PL.y), ND = PL.nodata ?? -32768;
/** plaza floor height (game y) at (x, z): bilinear on the 0.5 m grid over VALID cells only (r2: cells with no value
 *  never blend in as 0 -- they made the plaza pit beat the Snell stairs' first tread); null (no surface) where no
 *  valid cell is near. The mask lies inside the valid area, so in the plaza this always returns a number. */
export function plazaY(x, z) {
  const i = (x - PL.x0) / PL.c, j = (z - PL.z0) / PL.c, i0 = Math.floor(i), j0 = Math.floor(j);
  if (i0 < 0 || j0 < 0 || i0 >= PL.nx - 1 || j0 >= PL.nz - 1) return null;
  const fi = i - i0, fj = j - j0, k = j0 * PL.nx + i0;
  const v = [Y[k], Y[k + 1], Y[k + PL.nx], Y[k + PL.nx + 1]], w = [(1 - fi) * (1 - fj), fi * (1 - fj), (1 - fi) * fj, fi * fj];
  let s = 0, ws = 0;
  for (let q = 0; q < 4; q++) if (v[q] !== ND) { s += v[q] * w[q]; ws += w[q]; }
  return ws > 1e-6 ? s / ws / 1000 : null;
}

export async function build(ctx) {
  for (const m of PL.mask) {
    if (m.length < 4) continue;
    if (ctx.pits) ctx.pits.add(m);
    ctx.walkable.addPit(m, plazaY);
  }
  ctx.plazaY = plazaY;                 // shared: props / people on the plaza can follow the lowered floor
}
