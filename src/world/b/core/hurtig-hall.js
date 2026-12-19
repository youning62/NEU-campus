// Hurtig Hall (NEU Science Quad, between Cullinane, Robinson, the Gainsborough lot and the Orange Line cut) — core region.
// GEOMETRY LIVES IN BLENDER: assets/blender/core/hurtig-hall.blend -> assets/glb/core/hurtig-hall.glb
// (generator .agent/hurtig-hall/model.py; measurements and sources: research/buildings/hurtig-hall/spec.md).
// Buff-brick 4-storey lab block, 1.2 m window strips at 3.0 m pitch on all faces, coping 19.8 m (BPDA),
// mechanical penthouse to 24.7/25.0 m, entrance canopy on the SW (quad) face.
// This module only provides colliders, the label and `replaces` (no JS geometry: none was ever shipped).
export const meta = {
  name: 'Hurtig Hall', zh: '赫蒂格楼', region: 'core',
  sources: [
    'mapillary:557754945193773', 'mapillary:260735202409074', 'mapillary:2986458124812531',
    'mapillary:742586306424112', 'mapillary:990645070749960',
    'bpda:BOS-0CCW5-K3Z8C-LU1JV', 'bpda:ortho-2023 (PDDL)', 'esri:world-imagery (reference only)', 'osm:w29650835',
  ],
};
export const replaces = ['w29650835'];

// OSM w29650835 footprint (game x,z): S, E, N, W corners
const POLY = [[235.6, 27.0], [277.8, 4.4], [263.8, -21.9], [221.6, 0.7]];
const TOP = 19.8;   // coping top

/** point on edge a->b at s metres, d metres outward (outward n = (-tz, tx)) */
function P(a, b, s, d) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
  return [a[0] + tx * s - tz * d, a[1] + tz * s + tx * d];
}

export async function build(ctx) {
  ctx.colliders.addPolygon(POLY, 0, TOP);
  // SW entrance canopy columns (s 8.85 / 18.15 from the W corner, 3.15 m out); r 0.11 -> 0.3 m square colliders
  const W = POLY[3], S = POLY[0];
  for (const s of [8.85, 18.15]) {
    const c = P(W, S, s, 3.15), h = 0.18;
    ctx.colliders.addPolygon([[c[0] - h, c[1] - h], [c[0] + h, c[1] - h], [c[0] + h, c[1] + h], [c[0] - h, c[1] + h]], 0, 3.6);
  }
  const L = ctx.labels;
  // teleport: Science Quad plaza in front of the SW entrance, looking at the doors (yaw 298 deg = toward ENE)
  const info = { zh: '赫蒂格楼', kind: 'landmark', priority: 2, neu: true, teleport: { x: 212.1, z: 21.1, yaw: 298 * Math.PI / 180 } };
  const ex = L.list ? L.list.find((l) => l.name === 'Hurtig Hall' && !l.part) : null;
  if (ex) Object.assign(ex, info);
  else L.add({ name: 'Hurtig Hall', poly: POLY, ...info });
}
