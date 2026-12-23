// Barletta Natatorium (NEU, 1969; Forsyth St behind Cabot) — round-2 module (westvillage region).
// Geometry is Blender-only: research/buildings/barletta-natatorium/facades.py -> assets/blender/westvillage/barletta-natatorium.blend -> assets/glb/westvillage/barletta-natatorium.glb
// (this module owns meta, replaces, colliders and the label; there is no JS fallback geometry, so ?noglb shows nothing here).
// Spec & measurements: research/buildings/barletta-natatorium/spec.md + facade-*.json.
// Massing (BPDA BOS-3IVZN-TXRQJ-7G2NV, shared with Cabot, split by OSM w181029628 + BPDA ortho):
//   - 4.9 m white-painted front block on Forsyth between Cabot's glass hall and the west wing
//   - 10.2 m west wing (original natatorium block): cream brick panels between slender concrete piers (9 bays on Forsyth),
//     flat roof slab (to 10.6 m) overhanging 1.3 m on tapered beam ends, athletics mural over the 3 north bays, Husky emblem
//   - 7.9 m link + strip along Cabot's annex (twin ducts), 15.3 m light grey block pool hall, 4 m low band on the east
import { getKit } from './_kit/index.js';

export const meta = {
  name: 'Barletta Natatorium', zh: '巴莱塔游泳馆', region: 'westvillage',
  sources: [
    'mapillary:2101352040515715', 'mapillary:1688078486312962', 'mapillary:1970260621046716', 'mapillary:1125412896950164',
    'mapillary:2861921584136307', 'mapillary:1157011504741219', 'mapillary:149230310410382', 'mapillary:1054338254337490',
    'commons:File:Cabot Center, Northeastern University.jpg',
    'bpda:BOS-3IVZN-TXRQJ-7G2NV', 'bpda-ortho-2023', 'esri-world-imagery (reference only)',
  ],
};
export const replaces = ['w181029628'];

// west wing local frame (same numbers as the Blender build script): A = Forsyth/north corner, e1 east, e2 south
const A = [-80.5, 73.7], E1 = [0.8795, -0.476], E2 = [0.476, 0.8795];
const L = (s, r) => [A[0] + E1[0] * s + E2[0] * r, A[1] + E1[1] * s + E2[1] * r];
const WW = [L(0, 0), L(0, 41.39), L(31.1, 41.39), L(31.1, 1.65), L(19.9, 1.9), L(19.86, 0)];
const FB = [[-88.4, 49.9], [-76.94, 71.77], [-63.03, 64.25], [-75.2, 42.8]];
const HN = [-46.0, 63.2], HE = [10.5, 32.8], HS = [26.9, 63.5], HW = [-29.6, 93.9];
const HALL = [HN, HE, HS, HW];
const LINK = [L(31.1, 1.65), L(31.1, 41.39), HW, HN, HE, [13.5, 31.8], [4.1, 28.1]];
const EB = [HE, [13.5, 31.8], [29.6, 62.7], HS];

export async function build(ctx) {
  const K = getKit(ctx);
  ctx.colliders.addPolygon(FB, 0, 5.1);
  ctx.colliders.addPolygon(WW, 0, 10.6);
  ctx.colliders.addPolygon(LINK, 0, 8.8);
  ctx.colliders.addPolygon(HALL, 0, 15.4);
  ctx.colliders.addPolygon(EB, 0, 4.1);
  // red entrance canopy at the SW corner (geometry in the GLB): ATM kiosk + two canopy columns
  const rK = Math.atan2(-0.8795, 0.476);
  ctx.colliders.addBox(-68.30, 107.58, 2.8, 2.4, rK, 0, 3.4);
  ctx.colliders.addBox(-68.15, 109.54, 0.3, 0.3, rK, 0, 3.6);
  ctx.colliders.addBox(-66.34, 112.89, 0.3, 0.3, rK, 0, 3.6);
  K.label({
    name: 'Barletta Natatorium', zh: '巴莱塔游泳馆',
    poly: [[-88.4, 49.9], [-77.2, 71.3], [-80.5, 73.7], [-60.8, 110.1], [29.6, 62.7], [13.5, 31.8], [4.1, 28.1], [-62.1, 65.9], [-75.2, 42.8]],
    teleport: { x: -99.0, z: 104.0, yaw: 300 },   // across Forsyth St, framing the west wing (mural, piers, beam ends)
  });
  console.log('[b/westvillage/barletta-natatorium]', 'geometry from GLB (11 materials -> <= 11 draw calls); colliders 8');
}
