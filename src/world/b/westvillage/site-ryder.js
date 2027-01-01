// Ryder Hall surroundings (owner 2026-12-31, "Ryder Hall 周围区域，不要动 ruggles 那边"): the lawn bank south of Ryder
// Lot climbing to Ruggles St, Ruggles St itself (raised as a road surface only, ramping back to the existing ground
// ~35 m east of the scope line), the stairs from Ruggles St down to the walkway along the busway wall, the busway wall
// face from the existing ruggles-station wing wall to the stairs, the south apron with its van row, Ryder Lot paint,
// the planted island and the NW shrub bed. Owner, later ("抬高 Ruggles 平台"): Ruggles station's busway deck between the
// busway wall and the Orange Line trench is raised to the stair-top level (+2.85..3.55 m, DEM), with Ruggles St's north
// sidewalk and the apron SW of the trench coming down with the road (field.js deck layer; the station module itself is
// unchanged and not draped: nothing of it stands on the deck).
// Research: research/buildings/site-ryder/ (spec.md, terrain.py). Height field: _site-ryder/field.js.
// Geometry authored at true heights lives in assets/glb/westvillage/site-ryder.glb (Blender, research/buildings/
// site-ryder/build_blend.py); this module owns logic: the terrain drape of other modules' ground / props
// (src/world/lib/terrainDrape.js), walkables, colliders.
import { H, HD, REGION, STAIR, ZONE } from './_site-ryder/field.js';
import { installTerrainDrape } from '../../lib/terrainDrape.js';
import { buildSite } from './_site-ryder/site.js';

export const meta = {
  name: 'Ryder Hall surroundings', zh: 'Ryder Hall 周边', region: 'westvillage',
  sources: ['DEM 2021 (bare earth, 1 m)', 'BPDA 2023 ortho (public domain)', 'BPDA groundplan (Parking, Sidewalk, markings)',
    'osm:highway=steps (Ruggles St stairs)', 'Commons: Stairs from Ruggles Street to Ryder Hall walkway (reference only)'],
};
export const replaces = [];

export async function build(ctx) {
  // the drape: walkable pit (H + paving height), ctx.groundOffset (+H, cars), other modules' ground layers / props in ZONE
  // follow H (visual: HD, which steps down just outside the creases, inside the SITE walls / stair solid).
  // Excluded (never moved): this module, the Ruggles side, and the buildings at the zone's edge (H = 0 under them;
  // West Village E's model reaches ~1.5 m past its OSM footprint into the 0.01 m blend at Leon St)
  installTerrainDrape(ctx, { name: 'ryder', zone: ZONE, field: H, drapeField: HD, region: REGION,
    exclude: /^(b\/)?(site-ryder|ruggles-station|ryder-hall|west-village-e)$/,
    layerSkip: [STAIR.poly] });   // walkable floor field + paving height (sidewalk tops), not over the stair solid
  buildSite(ctx, H);
}
