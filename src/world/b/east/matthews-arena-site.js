// Former Matthews Arena site (238–262 St Botolph St): the arena was taken down Feb–Mar 2026 (Suffolk Construction);
// by late 2026 the lot is a fenced excavation / early-foundation site (Boston Globe 2026-08-25: asbestos found during
// excavation paused work; new athletic complex now expected 2029). Research: research/buildings/matthews-arena-site/.
//
// GEOMETRY LIVES IN BLENDER: assets/blender/east/matthews-arena-site.blend -> assets/glb/east/matthews-arena-site.glb
// (built headless by .agent/matthews-arena-site/build_blend.py). This module only owns meta / colliders / label.
//
// Local frame (same as the bpy script): origin = St Botolph St centreline at (308.3, -141.0), u along the street
// toward Mass Ave (NE), v perpendicular toward the site (SE). Game (x, z) = O + u*T + v*N.
// The fence is closed all round (gates shut), so the player cannot enter the excavation: fence colliders suffice.
import { eastKit } from './_kit/index.js';

export const meta = {
  name: 'Matthews Arena site (construction)', zh: '马修斯体育馆旧址（施工中）', region: 'east',
  sources: [
    'mapillary:2113800439237233', 'mapillary:1453094183635617',
    'news:https://news.northeastern.edu/2026/02/25/bye-bye-matthews-arena/',
    'news:https://news.northeastern.edu/2026/03/02/matthews-arena-deconstruction-timeline/',
    'news:https://www.bostonglobe.com/2026/08/25/metro/northeastern-athletic-facility-construction-delayed/',
    'osm:landuse=construction', 'bpda:ortho-2023', 'bpda:BOS-SWG2Q-RPJ5B-7KBE2',
  ],
};
export const replaces = [];

const O = [308.3, -141.0];
const T = [0.6676543639167459, -0.7444713898753434];
const N = [0.7444713898753434, 0.6676543639167459];
const P = (u, v) => [O[0] + u * T[0] + v * N[0], O[1] + u * T[1] + v * N[1]];

// Fence line in (u, v) — keep in step with FENCE in build_blend.py. Open at the NE end where the
// 351–367 Mass Ave rear walls (own module / OSM collider) close the site.
const FENCE_UV = [[126.0, 75.6], [126.0, 80.6], [-7.0, 80.6], [-17.2, 74.0], [-17.2, 8.6], [129.6, 9.6], [129.6, 19.0]];

export async function build(ctx) {
  const K = eastKit(ctx);
  ctx.colliders.addPolyline(FENCE_UV.map(([u, v]) => P(u, v)), 0, 2.6);
  // water-filled barrier row on the sidewalk in front of the NE fence (u 100..128, v 8.82..9.27)
  ctx.colliders.addPolygon([[100, 8.82], [128, 8.82], [128, 9.27], [100, 9.27]].map(([u, v]) => P(u, v)), 0, 0.9);

  const poly = [[-17.2, 8.6], [129.6, 9.6], [129.6, 80.6], [-7.0, 80.6], [-17.2, 74.0]].map(([u, v]) => P(u, v));
  const [cx, cz] = P(55, 45);
  const [tx, tz] = P(87, -7.5);          // NW sidewalk of St Botolph St, opposite gate B / the haul road into the pit
  const [fx, fz] = P(84, 35);
  const yaw = Math.atan2(-(fx - tx), -(fz - tz));   // game yaw: 0 = look north (-z), +90 = west
  K.label({ name: meta.name, zh: meta.zh, poly, x: cx, z: cz, teleport: { x: tx, z: tz, yaw } });
  console.log('[east:matthews-arena-site] GLB only: draws 7 tris 22.1k (soil, soil_pit, gravel, chainlink, paint, glassLit_trailer, lamp_floods)');
}
