// Asa S. Knowles Center (Northeastern University School of Law, 416 Huntington Ave) — round-2 1:1 module.
// Spec & measurements: research/buildings/knowles-center/spec.md (+ facade-*.json).
// Massing: OSM w29738909 (38.9 x 28.5 m box) + BPDA BOS-S1RE7-6TTWU-OKXMW: main roof 19.2 m, parapet 19.8 m,
//   set-back rooftop penthouse 22.4-23.0 m (BPDA quad), exhaust stack to ~23.9 m (visible above the parapet in photos).
// Facades (Commons "Northeastern University School of Law" 2025 frontal photo of the Huntington face, Mapillary 2026-11
// panoramas of Huntington + Forsyth faces, Esri oblique for the south face): re-clad light grey mottled glazed brick;
// full-height brick piers (~1.0 m) between narrow recessed window strips (0.91 m) at a 1.95 m pitch, corner piers 1.11 m,
// a continuous 3 m brick band on top. Each strip alternates dark vision glass / light (shaded) panels ~2.1 m tall, with a
// clear transom at the top. 4 storeys inside (slabs ~4.0 / 7.6 / 11.8 / 15.8 m).
//   N (Huntington): 8 strips | 6.0 m central curtain-wall entrance bay ("ASA S. KNOWLES CENTER", seal, "SCHOOL OF LAW") | 8 strips
//   E (Forsyth):    14 strips, projecting limestone portal "ETHEL & REUBEN GRYZMISH HALL" on strip 7, granite steps
//   S (courtyard):  8 | dark glazed central bay + low vestibule (Esri / BPDA 4.4 m) | 8   (UNVERIFIED detail)
//   W (towards Stearns): 14 strips (Mapillary f3_0 shows the north end only)
// Geometry is Blender-only: research/buildings/knowles-center/facades.py -> assets/blender/westvillage/knowles-center.blend
//   -> assets/glb/westvillage/knowles-center.glb. This module keeps meta, replaces, colliders, walkable steps/ramps and labels.
import { getKit } from './_kit/index.js';

export const meta = {
  name: 'Knowles Center (School of Law)', zh: '诺尔斯中心（法学院）', region: 'westvillage',
  sources: [
    'commons:File:Northeastern University School of Law (54954548995).jpg',
    'mapillary:1174601941657862', 'mapillary:1638006488059310', 'mapillary:3232968613701946', 'mapillary:3012325099087497',
    'mapillary:4666575280285022', 'mapillary:1620918306717514', 'mapillary:1628392738610720', 'mapillary:1693015855803269',
    'bpda:BOS-S1RE7-6TTWU-OKXMW', 'bpda-ortho-2023', 'esri-world-imagery (reference only)',
  ],
};
export const replaces = ['w29738909'];

// footprint corners (OSM w29738909) and the measured strip system (same numbers as facades.py)
const SW = [-148.4, 87.6], SE = [-113.9, 69.2], NE = [-126.8, 43.8], NW = [-161.0, 62.3];
const FP = [SW, SE, NE, NW];
const TOP = 19.8, CORNER = 1.11, WIN = 0.91, GW = 5.97;

/** facade frame: a = left end seen from outside; L(u, w) = point u along the wall, w outward */
function frame(a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), t = [dx / len, dz / len], n = [-t[1], t[0]];
  return { len, t, n, L: (u, w) => [a[0] + t[0] * u + n[0] * w, a[1] + t[1] * u + n[1] * w] };
}

export async function build(ctx) {
  const K = getKit(ctx);
  const quad = (F, u0, u1, w0, w1) => [F.L(u0, w0), F.L(u1, w0), F.L(u1, w1), F.L(u0, w1)];
  const ang = (F) => Math.atan2(F.n[0], F.n[1]);
  ctx.colliders.addPolygon(FP, 0, TOP);

  // N - Huntington: entrance landing 0.6 m + 3 steps, ADA ramp along the wall to the east
  {
    const F = frame(NE, NW), gu0 = (F.len - GW) / 2, gu1 = gu0 + GW, cu0 = gu0 + 1.1, cu1 = gu1 - 1.1;
    const lw0 = gu0 - 0.6, lw1 = gu1 + 0.6, LD = 2.6, H = 0.6;
    ctx.walkable.addFlat(quad(F, lw0, lw1, 0, LD), H);
    for (let s = 0; s < 3; s++) ctx.walkable.addFlat(quad(F, cu0 - 0.5, cu1 + 0.5, LD + s * 0.35, LD + (s + 1) * 0.35), H - (s + 1) * 0.15);
    const r0 = lw0 - 7.4, a = F.L(0, 0);
    ctx.walkable.addFn(quad(F, r0, lw0, 0.6, 2.0), (x, z) => H * Math.min(1, Math.max(0, (((x - a[0]) * F.t[0] + (z - a[1]) * F.t[1]) - r0) / (lw0 - r0))));
  }
  // E - Forsyth: Gryzmish Hall portal (collider) + landing and 3 steps, 11 m wide
  {
    const F = frame(SE, NE), pier = (F.len - 2 * CORNER - 14 * WIN) / 13, c = CORNER + WIN / 2 + 6 * (WIN + pier);
    const q = F.L(c, 0.25); ctx.colliders.addBox(q[0], q[1], 4.7, 0.5, ang(F), 0, 5.6);
    ctx.walkable.addFlat(quad(F, c - 5.5, c + 5.5, 0, 2.0), 0.6);
    for (let s = 0; s < 3; s++) ctx.walkable.addFlat(quad(F, c - 5.5, c + 5.5, 2.0 + s * 0.36, 2.0 + (s + 1) * 0.36), 0.6 - (s + 1) * 0.15);
  }
  // S - courtyard vestibule (4.4 m)
  {
    const F = frame(SW, SE), gu0 = (F.len - GW) / 2, gu1 = gu0 + GW;
    ctx.colliders.addPolygon(quad(F, gu0 + 0.2, gu1 - 0.2, 0, 4.2), 0, 4.4);
  }
  K.label({ name: 'Knowles Center (School of Law)', zh: '诺尔斯中心（法学院）', poly: FP, teleport: { x: -160.5, z: 22.5, yaw: 208 } });
  ctx.labels.add({ name: 'School of Law Library', zh: '法学院图书馆', x: -135, z: 61, kind: 'shop', radius: 14 });
  console.log('[b/westvillage/knowles-center]', 'geometry from GLB (11 materials); colliders 4, walkable steps + ramp');
}
