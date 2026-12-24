// Badger & Rosen SquashBusters Center (Northeastern / SquashBusters, 2003), 795 Columbus Ave. Region `columbus`.
// GEOMETRY LIVES IN BLENDER: assets/blender/columbus/squashbusters.blend -> assets/glb/columbus/squashbusters.glb, built by
// the re-runnable headless script research/buildings/squashbusters/facades.py (measurements + sources: spec.md there).
// This module only provides colliders (ground floor follows the recessed lobby line, entrance columns), the label and
// `replaces`. The NW wall is the Columbus Garage party wall (owned by the garage).
import { label } from './_kit/index.js';
import { signedArea } from '../../../core/util.js';

export const meta = {
  name: 'Badger & Rosen SquashBusters Center',
  zh: '巴杰与罗森壁球中心',
  region: 'columbus',
  sources: [
    'mapillary:2593308901093698', 'mapillary:1843198730169160', 'mapillary:1476440641008911',
    'mapillary:2219305359013298', 'mapillary:1765931001300311', 'mapillary:1790712009736504', 'mapillary:2355062351947813',
    'mapillary:1388456596694661',
    'bpda:BOS-V1V6W-B4ZCE-O387S', 'bpda:2023 orthophoto (PDDL)', 'esri:World Imagery (reference only)',
  ],
};
export const replaces = ['w181014014'];

// measured outline: OSM for N / NW / SW, BPDA for the curved east side and the entrance front
const FULL = [
  [263.3, 149.4], [272.7, 150.6], [271.8, 162.5], [271.9, 166.9], [272.3, 172.6], [272.9, 178.3], [273.8, 184.7],
  [275.1, 191.4], [276.6, 197.4], [278.6, 204.0], [268.5, 208.2], [259.3, 199.8], [261.5, 197.3], [237.4, 176.4],
];
const H_HALL = 19.3, SOFFIT = 4.0, REC_F = 2.5, REC_E = 1.8;
const ORIENT = Math.sign(signedArea(FULL)) || 1;

function frame(a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-t[1], t[0]];
  return { t, n, P: (u, w) => [a[0] + t[0] * u + n[0] * w, a[1] + t[1] * u + n[1] * w] };
}
/** per-edge inward offset of a ring (nearly collinear joints with different offsets get a small step) */
function offsetRing(P, offs) {
  const n = P.length, lines = [];
  for (let i = 0; i < n; i++) {
    const F = frame(P[i], P[(i + 1) % n]), d = (offs[i] || 0) * ORIENT;
    lines.push({ p: [P[i][0] + F.n[0] * d, P[i][1] + F.n[1] * d], q: [P[(i + 1) % n][0] + F.n[0] * d, P[(i + 1) % n][1] + F.n[1] * d], t: F.t });
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const A = lines[(i - 1 + n) % n], B = lines[i];
    const cr = A.t[0] * B.t[1] - A.t[1] * B.t[0];
    if (Math.abs(cr) < 0.2 && (offs[(i - 1 + n) % n] || 0) !== (offs[i] || 0)) { out.push(A.q, B.p); continue; }
    if (Math.abs(cr) < 1e-6) { out.push(B.p); continue; }
    const w = [B.p[0] - A.p[0], B.p[1] - A.p[1]], s = (w[0] * B.t[1] - w[1] * B.t[0]) / cr;
    out.push([A.p[0] + A.t[0] * s, A.p[1] + A.t[1] * s]);
  }
  return out;
}

export async function build(ctx) {
  const G = offsetRing(FULL, [0, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, REC_E, REC_E, REC_F, 0, 0, 0, 0]);
  ctx.colliders.addPolygon(G, 0, H_HALL);
  const FR = frame([268.5, 208.2], [278.6, 204.0]);
  for (const u of [2.1, 8.6]) { const p = FR.P(u, -0.45); ctx.colliders.addCircle(p[0], p[1], 0.25, 0, SOFFIT); }
  label(ctx, {
    name: meta.name, osmName: 'Badger & Rosen SquashBusters Center', zh: meta.zh, poly: FULL,
    teleport: { x: 282.5, z: 228.5, yaw: 0.3 },
  });
}
