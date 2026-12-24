// Cullinane Hall, 288 St. Botolph St (NEU; free-standing two-storey red-brick block, 3-bay limestone-trimmed
// St. Botolph front with segmental-arched upper windows, plain brick sides, S wing with a raised side door) — core region.
// GEOMETRY LIVES IN BLENDER: assets/blender/core/cullinane-hall.blend -> assets/glb/core/cullinane-hall.glb
// (generator research/buildings/cullinane-hall/facades.py; notes: research/buildings/cullinane-hall/spec.md).
// This module only provides colliders, the walkable wing landing / stair, the label and `replaces`
// (no JS geometry: none was ever shipped, so there is no ?noglb fallback).
export const meta = {
  name: 'Cullinane Hall', zh: '卡利南楼', region: 'core',
  sources: [
    'mapillary:144231977684341', 'mapillary:520159972730081', 'mapillary:770402320513456', 'mapillary:281275587037076', 'mapillary:742586306424112',
    'bpda:BOS-QY8FY-OEYG7-6Z5PB', 'bpda:ortho-2023 (PDDL)', 'osm:w29741410', 'esri:world-imagery (reference only)',
  ],
};
export const replaces = ['w29741410'];

// footprints (game x,z): OSM w29741410 split into the main block and the S wing band (spec.md)
const A0 = [211.6, -7.6], A1 = [236.6, -22.5], A2 = [216.2, -59.5], A3 = [201.6, -51.6], A4 = [217.0, -21.6], A5 = [208.2, -16.4];
const E4 = [232.158, -30.557];
const MAIN = [A2, A3, A4, E4];
const SOUTH = [A5, A0, A1, E4];
const ALL = [A0, A1, A2, A3, A4, A5];

export async function build(ctx) {
  ctx.colliders.addPolygon(MAIN, 0, 11.1);
  ctx.colliders.addPolygon(SOUTH, 0, 8.6);   // S block parapet 8.5 (r3, wing photo)
  // N face of the S wing (A4 -> A5): door landing (top 1.3) and 8 risers down to the west along the wall.
  // Facade frame: P(u, d) = A4 + t*u + n*d, n = outward normal.
  const L = Math.hypot(A5[0] - A4[0], A5[1] - A4[1]);
  const t = [(A5[0] - A4[0]) / L, (A5[1] - A4[1]) / L], n = [-t[1], t[0]];
  const P = (u, d) => [A4[0] + t[0] * u + n[0] * d, A4[1] + t[1] * u + n[1] * d];
  const LD = 1.25, L0 = 4.3, L1 = 6.1, DY = 1.3, NR = 8, RUN = 0.28;
  const L2 = L1 + NR * RUN;
  ctx.walkable.addFn([P(L0, 0), P(L2, 0), P(L2, LD), P(L0, LD)], (x, z) => {
    const u = (x - A4[0]) * t[0] + (z - A4[1]) * t[1];
    if (u <= L1) return DY;
    return Math.max(0.15, DY - Math.ceil((u - L1) / RUN) * (DY / NR));
  });
  const rail = (a, b) => ctx.colliders.addPolyline([a, b], 0, DY + 1.0);
  rail(P(L0, LD - 0.05), P(L2, LD - 0.05));     // outer railing of landing + stair
  rail(P(L0 + 0.03, 0.05), P(L0 + 0.03, LD - 0.05));   // landing end railing (E side)
  const Lb = ctx.labels;
  const info = { zh: '卡利南楼', kind: 'landmark', priority: 2, neu: true, teleport: { x: 231, z: -73, yaw: 140 * Math.PI / 180 } };
  const ex = Lb.list ? Lb.list.find((l) => l.name === 'Cullinane Hall' && !l.part) : null;
  if (ex) Object.assign(ex, info);
  else Lb.add({ name: 'Cullinane Hall', poly: ALL, ...info });
}
