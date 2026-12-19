// NEC Student Life & Performance Center (Ann Beha Architects, 2017; 255 St Botolph St) + the attached 1894/1926
// NEC St. Botolph Building (241 St Botolph St). Research: research/buildings/nec-slpc/ (spec.md, compare-*.png).
//
// GEOMETRY LIVES IN BLENDER: assets/blender/east/nec-slpc.blend -> assets/glb/east/nec-slpc.glb (see BLENDER_SWITCH.md).
// This module only owns meta / replaces / colliders / walkable entrance steps / label, plus a plain massing
// fallback (OSM footprints extruded to BPDA heights) that is shown with ?noglb.
//
// Local frame used for colliders (same as the .blend build script .agent/nec-slpc/build_blend.py):
//   origin = west corner of OSM w818553218, u along the Public Alley 821 (NW) wall toward NE, v toward St Botolph St.
//   Tower (terra cotta, 7 residence floors) u 0..38.6, v 0..21.5, roof 41.0 / screen 44.2, glass NE bay u 38.6..44.4;
//   podium 17.0; silver-screen block (black box) u 44.4..61.1 at 20.5; old building u 60.6..116.7 cornice 16.6.
import { eastKit, cw, yawTo } from './_kit/index.js';

export const meta = {
  name: 'NEC Student Life & Performance Center (St. Botolph Building)', zh: '新英格兰音乐学院学生生活与表演中心', region: 'east',
  sources: [
    'commons:File:NEC\'s Student Life and Performance Center (SLPC), 2017.jpg',
    'mapillary:1606756846189663', 'mapillary:2838600459787483', 'mapillary:2582791538687969', 'mapillary:1678303785703025',
    'mapillary:471067624003495', 'mapillary:1185982775251238', 'mapillary:414808296525727', 'mapillary:106330534876527',
    'bpda:BOS-GIZC8-X4G7X-Q151C', 'bpda:BOS-8UAMS-10E6L-50H7T', 'bpda:ortho-2023',
  ],
};
export const replaces = ['w818553218', 'w29870891'];

const FALLBACK_A = [[282.7, -169.3], [324.3, -213.4], [342.8, -196.6], [344.7, -194.8], [323.2, -175.3], [303.4, -151.0]];
const FALLBACK_B = [[342.8, -196.6], [324.3, -213.4], [361.4, -254.7], [380.0, -237.9]];
const G = 0.15;          // sidewalk top
const FLOOR = 0.66;      // SLPC lobby floor (3 granite steps up from the sidewalk)

export async function build(ctx) {
  const K = eastKit(ctx);
  const a = K.osm('w818553218'), b = K.osm('w29870891');
  const PA = (a ? a.p : FALLBACK_A).map((p) => [p[0], p[1]]);
  const PB = (b ? b.p : FALLBACK_B).map((p) => [p[0], p[1]]);
  const near = (ring, q) => ring.reduce((m, p) => (Math.hypot(p[0] - q[0], p[1] - q[1]) < Math.hypot(m[0] - q[0], m[1] - q[1]) ? p : m), ring[0]);
  const O = near(PA, [282.7, -169.3]), N4 = near(PA, [324.3, -213.4]);
  const L = Math.hypot(N4[0] - O[0], N4[1] - O[1]);
  const t = [(N4[0] - O[0]) / L, (N4[1] - O[1]) / L], n = [-t[1], t[0]];   // n points SE (toward St Botolph St)
  const P = (u, v) => [O[0] + u * t[0] + v * n[0], O[1] + u * t[1] + v * n[1]];
  const rect = (u0, u1, v0, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];

  // ---------------- ?noglb fallback: plain massing (the GLB replaces these meshes)
  const B = K.builder();
  const TC = K.mat('brick', '#a65a3a'), POD = K.mat('brick', '#8e4b35'), SIL = K.mat('metal', '#c9ccce'), OLD = K.mat('brick', '#c49a6c');
  B.prism(POD, PA, 0, 17.0);
  B.prism(TC, rect(0, 38.6, 0, 21.5), 17.0, 41.0);
  B.prism('towerGlass', rect(38.6, 44.4, 3.0, 18.0), 17.0, 44.2);
  B.prism(SIL, rect(44.4, 61.1, 0, 27.6), 0, 20.5);
  B.prism(OLD, PB, 0, 16.6);
  K.flush(B, 'nec-slpc', { maxDraws: 12, maxTris: 80000 });

  // ---------------- colliders (kept in step with the Blender walls)
  K.collide(cw(PA), 0, 17.0);                               // podium (whole SLPC footprint)
  K.collide(cw(rect(0, 44.4, 0, 21.5)), 17.0, 44.6);        // tower + glass NE bay
  K.collide(cw(rect(44.4, 61.1, 0, 27.6)), 17.0, 20.8);     // silver-screen block above the podium line
  K.collide(cw(PB), 0, 16.9);                               // 1894/1926 St. Botolph Building
  // entrance steps + landing in the recessed lobby bay (u 22.6..37.2): 3 risers of 0.17 m
  ctx.walkable.addFn(cw(rect(22.6, 37.2, 22.6, 26.6)), (x, z) => {
    const v = (x - O[0]) * n[0] + (z - O[1]) * n[1];
    if (v <= 24.8) return FLOOR;
    const k = Math.min(3, Math.ceil((v - 24.8) / 0.35));
    return Math.max(G, FLOOR - 0.17 * k);
  });

  // ---------------- label: teleport on the St Botolph sidewalk facing the main entrance (u ~30)
  const [cx, cz] = P(30, 14);
  const [tx, tz] = P(30.0, 34.0), [fx, fz] = P(30.0, 24.0);
  K.label({ name: meta.name, zh: meta.zh, poly: cw(PA), x: cx, z: cz, teleport: { x: tx, z: tz, yaw: yawTo(tx, tz, fx, fz) } });
  const [ox, oz] = P(88, 12);
  ctx.labels.add({ name: 'NEC St. Botolph Building (1894)', zh: '新英格兰音乐学院圣博托尔夫楼', kind: 'building', x: ox, z: oz });
}
