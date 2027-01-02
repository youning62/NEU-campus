// Leon St halls SITE: the ground between Lake, Nightingale, Holmes, Meserve, the heating plant and Shillman Hall.
// The sunken service alley along the Holmes / Meserve east faces (retaining wall with its fence, the stair down from
// the south drive beside the Meserve areaway parapet, the raised birch bed), the sunken plant yard north of the plant
// with the vehicle ramp between the plant and Nightingale and the narrow ramp west of the plant, the asphalt service
// yard south of the plant (dumpster enclosure, bollards, equipment box, shed, tank pad, accessible stalls, hatch), the
// beds along the alley and along Shillman's west face and the walk at the stair head. The streets, their sidewalks and
// drive mouths are the ground module's; the Meserve areaway inside its parapet is the Meserve module's.
// Plan polygon, seams, evidence and open items: research/buildings/site-leon-halls/spec.md.
// Data: _site-leon-halls/plan.json (research/buildings/site-leon-halls/plan.py); surfaces: the Blender GLB
// assets/glb/westvillage/site-leon-halls.glb (research/buildings/site-leon-halls/build_blend.py).
// This module owns logic only and does nothing at all until that GLB is in the build (no stencil cut, walkable,
// collider, claim or label), so a checkout without it shows the generic ground unchanged; it never throws.
import PLAN from './_site-leon-halls/plan.json';
import { GLB } from '../_glb.js';
import { buildSite } from './_site-leon-halls/site.js';

export const meta = {
  name: 'Leon St halls yard', zh: '利昂街宿舍后院', region: 'westvillage',
  sources: ['BPDA groundplan (Parking / Sidewalk polygons)', 'BPDA 2023 ortho (reference only)', 'DEM 2021 (bare earth, 1 m)',
    'LiDAR 2024 tree crowns (ids in plan.json)', 'OSM building footprints (hall, plant and Shillman modules)',
    'Mapillary: 1294989616135745, 2449767532097054, 2056222921599488, 1150916877872832, 1111958331660328 (reference only)',
    'Commons: Meserve Hall photo (reference only)'],
};
export const replaces = [];

const NAME = 'b/site-leon-halls';

export async function build(ctx) {
  try {
    if (!GLB || !GLB[NAME]) return;                       // surfaces not built yet: leave the generic ground alone
    if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('noglb')) return;
    const r = buildSite(ctx, PLAN);
    console.log(`[${NAME}] masks ${r.masks} (${r.maskDraws} draw), pits ${r.pits}, colliders ${r.colliders} (on the first frame), trees claimed ${r.trees}, ground look ${r.look ? 'on' : 'off'}`);
  } catch (e) {
    console.error(`[${NAME}]`, e);
  }
}
