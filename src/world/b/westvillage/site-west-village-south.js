// West Village south SITE: the ground between the West Village buildings south of the WV H / G / Willis block and
// north of Ruggles St, from Parker St to Leon St. The A quad (the granite-curbed lawn block on its DEM mound with the
// brick diagonal and cross walks, the brick band round it, the asphalt ring walk, its trees), the planted strip along
// Parker St, the B / F / C quad (brick plaza, lawn panels, tree pits, the planting bed along Behrakis), the WV B and
// WV C planting, the Field St walks, the Ruggles St lawn strip with its oak row, the brick margins of Tavern Way (the
// drive itself, like the streets and their sidewalks, is the ground module's), and the roof garden on the garage deck
// (two curved brick walks, lawns, beds, granite bands, planter boxes, honey locusts) sitting 5 cm over the garage's
// own deck (west-village-garage.js and its GLB unchanged).
// Round 2: the lawns, brick paving, mulch beds and the asphalt ring walk render with the ground module's own shared
// materials (same textures and world-metre tiling, same season tint and winter cover as the ground next door; site.js
// groundLook, ?wvslook=0 shows the GLB's own); lamps, benches, bins, bollards and racks are not modelled here: they are
// listed with their evidence in research/buildings/site-west-village-south/furniture.json for streetscape/lamps-furniture.
// Plan polygon and seams (0.5 m rule), evidence and open items: research/buildings/site-west-village-south/spec.md.
// Data: _site-west-village-south/plan.json (research/buildings/site-west-village-south/plan.py); surfaces: the Blender
// GLB assets/glb/westvillage/site-west-village-south.glb (research/buildings/site-west-village-south/build_blend.py).
// This module owns logic only and does nothing at all until that GLB is in the build (no stencil cut, walkable, claim
// or label), so a checkout without it shows the generic ground unchanged; it never throws.
import PLAN from './_site-west-village-south/plan.json';
import { GLB } from '../_glb.js';
import { buildSite } from './_site-west-village-south/site.js';

export const meta = {
  name: 'West Village quads', zh: '西村庭院', region: 'westvillage',
  sources: ['BPDA groundplan (Sidewalk / road_poly ids in plan.py)', 'BPDA 2023 ortho (reference only)',
    'DEM 2021 (bare earth, 1 m)', 'LiDAR 2024 tree crowns (ids in plan.json)', 'osm:highway=footway (quad walks, Field Street, roof garden)',
    'osm:landuse=grass (quad lawns, Ruggles St strip)', 'Commons: West Village photos (reference only)', 'Mapillary: Ruggles St (reference only)'],
};
export const replaces = [];

const NAME = 'b/site-west-village-south';

export async function build(ctx) {
  try {
    if (!GLB || !GLB[NAME]) return;                       // surfaces not built yet: leave the generic ground alone
    if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('noglb')) return;
    const r = buildSite(ctx, PLAN);
    console.log(`[${NAME}] masks ${r.masks} (${r.maskDraws} draw), raised ${r.raised}, deck pieces ${r.deck}, trees claimed ${r.trees}, ground look ${r.look ? 'on' : 'off'}`);
  } catch (e) {
    console.error(`[${NAME}]`, e);
  }
}
