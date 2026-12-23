// Forsyth Building, 70 Forsyth St (NEU; converted early-20th-c. parking garage, two storeys) — core region.
// GEOMETRY LIVES IN BLENDER: assets/blender/core/forsyth-building.blend -> assets/glb/core/forsyth-building.glb
// (generator research/buildings/forsyth-building/facades.py; notes: spec.md there). This module only provides
// colliders, walkable entrance steps, the label and `replaces` (no JS geometry: never shipped one).
export const meta = {
  name: 'Forsyth Building', zh: '福赛斯楼', region: 'core',
  sources: [
    'commons:File:Forsyth Building, Northeastern University.jpg',
    'commons:File:Churchill Plaza, Northeastern University.jpg',
    'mapillary:1938768017091305', 'mapillary:638988683632380', 'mapillary:807208443526847',
    'mapillary:4277297075654235', 'mapillary:2101352040515715', 'mapillary:1688078486312962',
    'bpda:BOS-DD3U8-7LK2A-0AJJO', 'bpda:ortho-2023 (PDDL)', 'esri:world-imagery (reference only)',
  ],
};
export const replaces = ['w29803810'];

// OSM w29803810 footprint (game x,z)
const POLY = [[-52.6, 162.9], [-65.1, 128.8], [-16.6, 101.1], [3.0, 154.7]];

/** point on edge a->b at s metres, d metres outward (outward n = (-tz, tx)) */
function P(a, b, s, d) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
  return [a[0] + tx * s - tz * d, a[1] + tz * s + tx * d];
}
/** raised entrance stoop: 4 risers of 0.16 m up to y 0.8, landing against the wall, run 0.32 */
function stoop(ctx, a, b, s0, s1, n = 4, top = 0.8, rise = 0.16, run = 0.32) {
  const pts = [P(a, b, s0, -0.3), P(a, b, s1, -0.3), P(a, b, s1, n * run), P(a, b, s0, n * run)];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
  ctx.walkable.addFn(pts, (x, z) => {
    const d = (x - a[0]) * nx + (z - a[1]) * nz;
    return Math.max(0.15, top - Math.floor(Math.max(0, d) / run) * rise);
  });
  ctx.colliders.addPolyline([pts[0], pts[3]], 0, 1.75);   // pipe rails along both stoop sides
  ctx.colliders.addPolyline([pts[1], pts[2]], 0, 1.75);
}

export async function build(ctx) {
  ctx.colliders.addPolygon(POLY, 0, 11.0);
  // N facade (World Series Way) entrance under the red awning; E facade (service road) door
  stoop(ctx, POLY[2], POLY[1], 24.6, 27.4);
  stoop(ctx, POLY[3], POLY[2], 29.9, 32.2);
  const L = ctx.labels;
  const info = { zh: '福赛斯楼', kind: 'landmark', priority: 2, neu: true, teleport: { x: -84, z: 150, yaw: 290 * Math.PI / 180 } };
  const ex = L.list ? L.list.find((l) => l.name === 'Forsyth Building' && !l.part) : null;
  if (ex) Object.assign(ex, info);
  else L.add({ name: 'Forsyth Building', poly: POLY, ...info });
}
