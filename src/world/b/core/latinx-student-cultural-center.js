// Latinx Student Cultural Center, 104 Forsyth St (NEU; two-storey flat-roofed brick building covered by a large
// mural, with a one-storey entrance wing at the S end) — core region.
// GEOMETRY LIVES IN BLENDER: assets/blender/core/latinx-student-cultural-center.blend ->
// assets/glb/core/latinx-student-cultural-center.glb (notes: research/buildings/latinx-student-cultural-center/spec.md).
// This module only provides colliders, the walkable entrance landing / steps / ramp, the label and `replaces`
// (no JS geometry: never shipped one, so there is no ?noglb fallback).
export const meta = {
  name: 'Latinx Student Cultural Center', zh: '拉丁裔学生文化中心', region: 'core',
  sources: [
    'commons:File:Northeastern University Latinx Student Cultural Center.jpg',
    'mapillary:4277297075654235', 'mapillary:204825777944423', 'mapillary:1597982493737104',
    'mapillary:1125463970258660', 'mapillary:2280514889478001', 'mapillary:1136561702422793',
    'mapillary:151363993560541', 'mapillary:473952423863980', 'mapillary:176380401072459', 'mapillary:1616264810181043',
    'bpda:BOS-HW4UZ-AA8KP-H7000', 'bpda:ortho-2023 (PDDL)', 'osm:w29945725', 'esri:world-imagery (reference only)',
  ],
};
export const replaces = ['w29945725'];

// footprints (game x,z): OSM w29945725 split into the 2-storey block and the low S entrance wing (BPDA / ortho)
const TWO = [[-42.6, 170.1], [-51.7, 171.4], [-49.61, 188.27], [-42.35, 188.27]];
const LOW = [[-49.61, 188.27], [-49.04, 192.8], [-42.28, 192.8], [-42.35, 188.27]];
const ALL = [[-42.6, 170.1], [-51.7, 171.4], [-49.04, 192.8], [-42.28, 192.8]];

export async function build(ctx) {
  ctx.colliders.addPolygon(TWO, 0, 8.1);
  ctx.colliders.addPolygon(LOW, 0, 5.8);            // incl. the roof railing
  // S entrance: landing (top 0.6) in front of the door, 3 risers down to the west, 1:12 ramp to the east.
  // Along the S face: s = x - X0 (s 0 = SW corner), d = z - Z0 outward (south).
  const X0 = -49.04, Z0 = 192.8, D = 1.5;
  ctx.walkable.addFn([[X0 + 0.7, Z0], [X0 + 12.16, Z0], [X0 + 12.16, Z0 + D], [X0 + 0.7, Z0 + D]], (x) => {
    const s = x - X0;
    if (s < 1.6) return Math.max(0.15, 0.6 - Math.ceil((1.6 - s) / 0.3) * 0.15);
    if (s <= 6.76) return 0.6;
    return Math.max(0.15, 0.6 - (s - 6.76) * (0.45 / 5.4));
  });
  const rail = (s0, s1, d) => ctx.colliders.addPolyline([[X0 + s0, Z0 + d], [X0 + s1, Z0 + d]], 0, 1.6);
  rail(1.6, 12.16, D - 0.05);   // outer pipe railing of landing + ramp
  rail(6.76, 12.16, 0.08);      // ramp, wall side
  rail(0.7, 1.6, 0.08);         // step cheek rails
  rail(0.7, 1.6, D - 0.05);
  const L = ctx.labels;
  const info = { zh: '拉丁裔学生文化中心', kind: 'landmark', priority: 2, neu: true, teleport: { x: -66, z: 160, yaw: 235 * Math.PI / 180 } };
  const ex = L.list ? L.list.find((l) => l.name === 'Latinx Student Cultural Center' && !l.part) : null;
  if (ex) Object.assign(ex, info);
  else L.add({ name: 'Latinx Student Cultural Center', poly: ALL, ...info });
}
