// Centennial Common SITE (west campus sub-area F): the ground between Shillman Hall, Forsyth St, the roundabout, the
// Ryder Hall site (seam z 332.5) and Leon St. The oval lawn on its real mound (0.9 m over the ring walk, DEM 2021) with
// its concrete curb, the outer lawns and the Shillman Hall forecourt lawn; the brick bands along the oval and the outer
// lawns, the round brick plaza with its arm to Shillman's door, the brick walks along Shillman Hall and the Leon St
// entrance bar; the asphalt ring, west bulb and walks to Forsyth St, the roundabout and Ryder Hall; the concrete walk and
// plaza to the south east; mulch beds and tree rings; the curved seat wall on the oval's bank, the plaza's seat walls,
// the C wall of the south-west nook; the flagpole; the bar's bollards and bins; the Adirondack chairs. The streets, their
// sidewalks and kerbs stay the ground module's (S2); lamps, benches and the rule-placed furniture stay lamps-furniture's.
// Plan polygon, seams, evidence and open items: research/buildings/site-centennial-common/spec.md.
// Data: _site-centennial-common/plan.json (research/buildings/site-centennial-common/plan.py); surfaces: the Blender
// GLB assets/glb/core/site-centennial-common.glb (research/buildings/site-centennial-common/build_blend.py); trees: the
// greenery claim; core-paths' triangles inside the plan polygon: ctx.corePathsKeepOut (filtered in site-core-paths.js).
// Without that GLB in the build (or with ?noglb) the module runs the round-1 build unchanged
// (_site-centennial-common/round1.js), so the game is exactly the round-1 game. With it, the round-1 build still runs
// for its oval keep-out and label, its colliders muted, and only what it drew outside the rebuild region stays
// (_site-centennial-common/remnant.js: the walk and curbs south of the region edge, unchanged). It never throws.
import PLAN from './_site-centennial-common/plan.json';
import { GLB } from '../_glb.js';
import { buildSite } from './_site-centennial-common/site.js';
import { buildRound1 } from './_site-centennial-common/round1.js';
import { keepRound1Outside } from './_site-centennial-common/remnant.js';

export const meta = {
  name: 'Centennial Common', zh: '百年草坪', region: 'core',
  sources: ['BPDA groundplan (Sidewalk 3542 / 3543 / 3544 / 3710 / 3442)', 'BPDA 2023 ortho (reference only)',
    'DEM 2021 (bare earth, 1 m)', 'LiDAR 2024 tree crowns (ids in plan.json)', 'osm:leisure=common Centennial Common',
    'osm:building (Shillman Hall, Meserve Hall, Ryder Hall)', 'Mapillary: Leon St, Forsyth St, roundabout (reference only)'],
};
export const replaces = [];

const NAME = 'b/site-centennial-common';

export async function build(ctx) {
  const glb = !!(GLB && GLB[NAME]) && !(typeof location !== 'undefined' && new URLSearchParams(location.search).has('noglb'));
  if (!glb) { buildRound1(ctx); return; }   // the round-1 game, unchanged
  try {
    const r = buildSite(ctx, PLAN);
    console.log(`[${NAME}] masks ${r.masks} (${r.maskDraws} draw), walkable pits ${r.pits} + raised ${r.raised}, tops ${r.tops}, colliders ${r.colliders}, trees claimed ${r.trees} (${r.claim} claim rings)`);
  } catch (e) {
    console.error(`[${NAME}]`, e);
  }
  // round 1 outside the region (and its oval keep-out + label, as they were)
  try {
    const o = keepRound1Outside(ctx, NAME);
    console.log(`[${NAME}] round 1 outside the region: ${o.kept} of ${o.meshes} meshes, ${o.tris} of ${o.tris0} triangles (${o.whole} whole, ${o.cut} cut${o.unsure ? `, ${o.unsure} past the edge polyline` : ''})`);
  } catch (e) {
    console.error(`[${NAME}] round 1 outside the region`, e);
  }
}
