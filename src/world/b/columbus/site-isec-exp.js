// ISEC / EXP landscape: the upper plaza where the ISEC pedestrian bridge lands, EXP's level-2 terrace, the granite
// stair and the long ramp down to Columbus Ave, the lower passage to EXP's ground floor, and the Columbus Ave plaza in
// front of ISEC (curved paving bands, Y-bench sett circles, Caffé Strega tables, corten beds, rain garden, raised
// planter by the bike path, the "805" pylon, hare sculpture, poles, bins).
//
// Geometry is Blender-authored: assets/blender/columbus/site-isec-exp.blend, generated headless by
// research/buildings/isec-exp-landscape/make_site.py (plan + meshes) and make_blend.py (Blender scene), exported to
// assets/glb/columbus/site-isec-exp.glb. This module only adds colliders, walkable surfaces, greenery keep-outs and
// labels from _site-isec-exp/layout.json, which the same generator writes so the two never drift apart.
//
// Levels from the MassGIS / USGS 3DEP 2021 LiDAR: upper plaza 7.9-8.0 m NAVD = y 4.55 (Columbus Ave grade 3.45 m =
// y 0), the same height as the bridge deck end (isec-bridge.js BRIDGE_DECK_END). Plan from the BPDA 2023 ortho and
// OSM (steps, ramp footway, gardens, pedestrian area, bike path, trees); what stands where from the owner's photos
// (2026-12, private). Walk route: Columbus Ave sidewalk -> ramp (1:12.5) or stair (2 x 13 risers) -> upper plaza ->
// bridge. Trees come from greenery: ground-level beds are keep-outs flagged trees:'greenery'; the rest of the site
// (paving, upper plaza, banks) blocks trees.
import { label } from './_kit/index.js';
import LAYOUT from './_site-isec-exp/layout.json';

export const meta = {
  name: 'ISEC and EXP plaza',
  zh: '跨学科科学与工程大楼与 EXP 广场',
  region: 'columbus',
  sources: [
    'owner photos isec-exp-01..24 (2026-12, private, not committed)',
    'bpda:ortho-2023 (PDDL)', 'massgis:lidar-dem-2013-2021', 'usgs:3dep MA_CentralEastern_1_2021 (EPT point cloud)',
    'osm:highway=steps / footway / leisure=garden / highway=pedestrian / Pierre Lallement Bike Path / natural=tree',
    'esri:world-imagery (reference only)',
  ],
};
export const replaces = [];
// OSM areas drawn by the ground module under the rebuilt plaza / beds
export const hidesAreas = [
  { k: 'highway=pedestrian', near: [187.6, 272.6], r: 3 },
  { k: 'leisure=garden', near: [188.8, 267.7], r: 3 },
  { k: 'leisure=garden', near: [173.8, 299.8], r: 3 },
  { k: 'leisure=garden', near: [202.1, 283.2], r: 3 },
];
// footways rebuilt here (stair, ramp, upper loop, passage, walks to the bridge and the EXP door)
export const hidesRoads = [
  { name: undefined, near: [158.1, 260.1], r: 1.0 },                              // steps
  { name: undefined, near: [130.8, 255.3], near2: [175.3, 317.5], r: 1.0 },       // ramp to Columbus Ave
  { name: undefined, near: [130.8, 255.3], near2: [143.1, 230.5], r: 1.0 },       // upper loop
  { name: undefined, near: [130.8, 255.3], near2: [138.7, 268.8], r: 1.0 },       // to the EXP terrace door
  { name: undefined, near: [143.1, 230.5], r: 1.0 },                              // upper loop stub
  { name: undefined, near: [122.0, 250.1], near2: [130.8, 255.3], r: 1.0 },       // deck end -> plaza
  { name: undefined, near: [151.3, 280.6], r: 1.0 },                              // lower passage (tunnel)
];

/** height on a ramp chunk: projection on its centreline samples [[x,z,y]...] */
function pathFn(pts) {
  return (x, z) => {
    let best = Infinity, y = pts[0][2];
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], b = pts[k + 1], ex = b[0] - a[0], ez = b[1] - a[1], L2 = ex * ex + ez * ez || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L2));
      const d = (a[0] + ex * t - x) ** 2 + (a[1] + ez * t - z) ** 2;
      if (d < best) { best = d; y = a[2] + (b[2] - a[2]) * t; }
    }
    return y;
  };
}
/** granite stair: top landing, flight 1, mid landing, flight 2 (same formula as make_site.py stair_y) */
function stepsFn(S) {
  return (x, z) => {
    const s = (x - S.o[0]) * S.u[0] + (z - S.o[1]) * S.u[1];
    if (s <= S.top) return S.y0;
    if (s < S.f1e) return S.y0 - S.rise * Math.min(S.n, Math.floor((s - S.top) / S.tread) + 1);
    if (s <= S.f2) return S.y0 - S.rise * S.n;
    if (s < S.end) return S.y0 - S.rise * (S.n + Math.min(S.n, Math.floor((s - S.f2) / S.tread) + 1));
    return S.y1;
  };
}

export async function build(ctx) {
  const Lt = LAYOUT, C = Lt.colliders;
  for (const l of C.lines) ctx.colliders.addPolyline(l.p, l.y0, l.y1);
  for (const [x, z, r, y0, y1] of C.circles) ctx.colliders.addCircle(x, z, r, y0, y1);
  for (const p of C.polys) ctx.colliders.addPolygon(p.p, p.y0, p.y1);

  for (const f of Lt.walk.flat) if (f.poly.length > 2) ctx.walkable.addFlat(f.poly, f.y);
  for (const f of Lt.walk.path) ctx.walkable.addFn(f.poly, pathFn(f.pts));
  for (const f of Lt.walk.steps) ctx.walkable.addFn(f.poly, stepsFn(f));

  ctx.siteKeepOut = ctx.siteKeepOut || [];
  for (const p of Lt.keepout.flag) { const q = p.slice(); q.trees = 'greenery'; ctx.siteKeepOut.push(q); }
  for (const p of Lt.keepout.hard) ctx.siteKeepOut.push(p.slice());

  label(ctx, { name: meta.name, zh: meta.zh, poly: Lt.outline, kind: 'area', priority: 1, teleport: Lt.teleport });
  label(ctx, { name: 'ISEC upper plaza', zh: '跨学科科学与工程大楼上层广场', poly: Lt.upper, kind: 'area', priority: 2, teleport: Lt.teleportUpper });
}
