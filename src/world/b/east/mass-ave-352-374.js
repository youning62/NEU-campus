// Susan S. Bailis Assisted Living, 352-374 Massachusetts Ave (St Botolph St corner) + the attached-row
// 196-200 St Botolph St (corner of Albemarle St). Research: research/buildings/mass-ave-352-374/ (spec.md, compare-*.png).
//
// GEOMETRY LIVES IN BLENDER: assets/blender/east/mass-ave-352-374.blend -> assets/glb/east/mass-ave-352-374.glb
// (built headless by .agent/mass-ave-352-374/build_blend.py; see research/dispatch/BLENDER_SWITCH.md).
// This module owns meta / replaces / colliders / walkable stoops / label, plus a plain massing fallback (?noglb).
//
// Local frame (same as the .blend "frame" empty): origin O on the Mass Ave wall line, u along the front (NW -> SE),
// d inward (NE). Bailis: 4 storeys of red brick on a banded brick/limestone ground storey, eave cornice 14.2 m,
// mansard to 18.2 m with dormers, two 5-storey pavilions (u 24.7-30.75, 33.0-39.1; cornice 20.1 m, copper hip roofs),
// main entrance in the recess between them (u 31.9), round corner towers (St Botolph cone to 21.3 m, SE cap 19.9 m).
// 196-200 St Botolph: red-brick bow-front row, raised basement + 4 storeys, corbelled cornice 16.6 m, stoops.
import { eastKit, cw, yawTo } from './_kit/index.js';

export const meta = {
  name: 'Susan S. Bailis Assisted Living (352 Mass Ave)', zh: '麻省大道352号苏珊·贝利斯养老公寓', region: 'east',
  sources: [
    'mapillary:2190743664837674', 'mapillary:2363873447691771', 'mapillary:1770429638418608', 'mapillary:2113800439237233',
    'mapillary:869388364778790', 'mapillary:3413956142200034', 'mapillary:228871533545463', 'mapillary:3562803813961097',
    'mapillary:1823849474752235', 'mapillary:2549523341863698',
    'bpda:BOS-1M27T-N7S6M-O9031', 'bpda:BOS-JLYTM-D5FA1-TGB3U', 'bpda:ortho-2023',
  ],
};
export const replaces = ['w212126722', 'r15662655', 'r15662656', 'r15662657'];

const O = [446.0, -266.3];
const T = (() => { const l = Math.hypot(18, 16.8); return [18 / l, 16.8 / l]; })();
const NI = [T[1], -T[0]];                     // inward (NE) unit
const P = (u, d) => [O[0] + T[0] * u + NI[0] * d, O[1] + T[1] * u + NI[1] * d];
const rect = (u0, u1, d0, d1) => [P(u0, d0), P(u1, d0), P(u1, d1), P(u0, d1)];
const G = 0.15;
const uf = (d) => -8.79 + (48.84 - d) / 21.1 * 0.55;   // St Botolph wall line of the row

export async function build(ctx) {
  const K = eastKit(ctx);
  const poly = (id, fb) => { const b = K.osm(id); return b ? b.p.map((p) => [p[0], p[1]]) : fb; };
  const BA = poly('w212126722', rect(-10.3, 54.3, -1.7, 18.8));
  const R200 = poly('r15662655', [P(-8.4, 35.4), P(12.3, 35.9), P(12.5, 28.2), P(-8.2, 27.7)]);
  const R198 = poly('r15662656', [P(-8.6, 42.3), P(12.1, 42.9), P(12.3, 35.9), P(-8.4, 35.4)]);
  const R196 = poly('r15662657', [P(-8.6, 42.3), P(12.1, 42.9), P(12.0, 49.3), P(-8.8, 48.8)]);

  // ---------------- ?noglb fallback: plain massing (the GLB replaces these meshes)
  const B = K.builder();
  const BR = K.mat('brick', '#a85c44'), RB = K.mat('brick', '#9b4a35');
  B.prism(BR, BA, 0, 14.2);
  B.prism('roofTar', rect(-7.6, 51.8, 1.0, 12.0), 14.2, 18.2);
  B.prism(BR, rect(24.7, 30.75, -1.7, 3.0), 14.2, 20.1);
  B.prism(BR, rect(33.0, 39.1, -1.6, 3.0), 14.2, 20.1);
  for (const r of [R200, R198, R196]) B.prism(RB, r, 0, 16.6);
  K.flush(B, 'mass-ave-352-374', { maxDraws: 12, maxTris: 60000 });

  // ---------------- colliders (kept in step with the Blender walls)
  K.collide(cw(BA), 0, 18.2);
  K.collide(cw(rect(24.7, 30.75, -1.7, 3.0)), 0, 20.5);          // pavilion 1
  K.collide(cw(rect(33.0, 39.1, -1.6, 3.0)), 0, 20.5);           // pavilion 2
  K.collide(cw(rect(-9.7, -5.4, -2.95, 1.6)), 0, 21.3);          // St Botolph corner tower
  for (const r of [R200, R198, R196]) K.collide(cw(r), 0, 16.6);
  K.collide(cw(rect(uf(48.8) - 1.0, -6.0, 45.9, 49.8)), 0, 16.6); // corner bow of 196 (Albemarle St)
  for (const [dc, w] of [[39.1, 4.2], [33.0, 4.0]]) K.collide(cw(rect(uf(dc) - 1.0, uf(dc), dc - w / 2, dc + w / 2)), 0, 16.6);
  // stoops (brownstone, 8 risers to the parlour floor at 2.05 m): walkable ramps in front of 196/198 and 200
  for (const [dc, w] of [[44.075, 3.9], [36.0, 1.7]]) {
    const u0 = uf(dc);
    const q = [P(u0, dc - w / 2), P(u0 - 2.4, dc - w / 2), P(u0 - 2.4, dc + w / 2), P(u0, dc + w / 2)];
    ctx.walkable.addFn(cw(q), (x, z) => {
      const u = (x - O[0]) * T[0] + (z - O[1]) * T[1];
      const out = u0 - u;                                       // metres in front of the wall
      if (out <= 0.7) return 2.05;
      const k = Math.min(8, Math.ceil((out - 0.7) / 0.24));
      return Math.max(G, 2.05 - 0.25 * k);
    });
  }
  // main entrance landing (one step)
  ctx.walkable.addFlat(cw(rect(30.2, 33.55, -2.4, -0.35)), 0.15);

  // ---------------- labels: teleport on the Mass Ave sidewalk facing the main entrance (recess between the pavilions)
  const [cx, cz] = P(22, 8);
  const [tx, tz] = P(31.9, -8.0), [fx, fz] = P(31.9, -0.35);
  K.label({ name: 'Susan S. Bailis Assisted Living', zh: '苏珊·贝利斯养老公寓', poly: cw(BA), x: cx, z: cz, teleport: { x: tx, z: tz, yaw: yawTo(tx, tz, fx, fz) } });
  const [rx, rz] = P(2, 38);
  ctx.labels.add({ name: '196–200 St Botolph St', zh: '圣博托尔夫街196–200号', kind: 'building', x: rx, z: rz });
}
