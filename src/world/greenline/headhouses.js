// Street-level entrances to underground stations: Symphony (open stairs w/ granite parapets, glass canopies),
// Prudential (glass headhouses). Stairwells are real holes (depth caps hide the sidewalk above them).
import * as THREE from 'three';
import { box, cyl, yawOf } from './common.js';
import { signGeom2, tDisc } from './stations.js';

function roadDir(ctx, x, z) {
  let best = null, bd = 40;
  for (const r of ctx.data.roads) {
    if (!/^(primary|secondary|tertiary|residential|unclassified)/.test(r.t)) continue;
    for (let i = 1; i < r.p.length; i++) {
      const a = r.p[i - 1], b = r.p[i];
      const ex = b[0] - a[0], ez = b[1] - a[1];
      const L2 = ex * ex + ez * ez || 1;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L2));
      const d = Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t);
      if (d < bd) { bd = d; const L = Math.sqrt(L2); best = { dx: ex / L, dz: ez / L, d, qx: a[0] + ex * t, qz: a[1] + ez * t }; }
    }
  }
  return best || { dx: 1, dz: 0, d: 0, qx: x, qz: z };
}

/** local->world helper (local x along stair descent, z across) */
function frame(x, z, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return {
    g(g) { g.rotateY(yaw); g.translate(x, 0, z); return g; },
    p(lx, lz) { return [x + lx * c + lz * s, z - lx * s + lz * c]; },
  };
}

export function stairEntrance(G, x, z, yaw, { row = 3, canopy = false, kiosk = false, len = 8, w = 2.4 } = {}) {
  const { B, ctx } = G;
  const F = frame(x, z, yaw);
  const top = 0.15, depth = -4.2;
  const nSteps = 22;
  const run = len - 1.2;
  // steps (descending toward +x)
  for (let i = 0; i < nSteps; i++) {
    const y = top - ((i + 1) / nSteps) * (top - depth);
    const x0 = -len / 2 + 0.6 + (i / nSteps) * run;
    B.add('concrete', F.g(box(run / nSteps + 0.02, 0.18, w, x0 + run / nSteps / 2, y - 0.09 + 0.09, 0)));
  }
  // landing + back wall at the bottom (dark tiled passage)
  B.add('concrete', F.g(box(1.4, 0.2, w, len / 2 + 0.1, depth - 0.1, 0)));
  B.add('black', F.g(box(0.1, 2.6, w, len / 2 + 0.8, depth + 1.3, 0)));
  B.add('lamp', F.g(box(0.8, 0.05, 0.3, len / 2, depth + 2.6, 0)));
  // side walls of the well (tile) from depth up to parapet
  for (const sgn of [-1, 1]) {
    B.add('wall', F.g(box(len + 1.2, 1.05 - depth, 0.3, 0.3, (1.05 + depth) / 2, sgn * (w / 2 + 0.15))));
    // granite coping
    B.add('curb', F.g(box(len + 1.3, 0.08, 0.4, 0.3, 1.09, sgn * (w / 2 + 0.15))));
    // handrail
    B.add('steel', F.g(box(len, 0.05, 0.05, 0.1, 2.0 - 0.0, sgn * (w / 2 - 0.05)).rotateZ(0)));
  }
  // far end wall (behind bottom)
  B.add('wall', F.g(box(0.3, 1.05 - depth, w + 0.6, len / 2 + 0.95, (1.05 + depth) / 2, 0)));
  B.add('curb', F.g(box(0.4, 0.08, w + 0.7, len / 2 + 0.95, 1.09, 0)));
  // colliders: three sides
  const c = [F.p(-len / 2 - 0.3, -w / 2 - 0.3), F.p(len / 2 + 1.1, -w / 2 - 0.3), F.p(len / 2 + 1.1, w / 2 + 0.3), F.p(-len / 2 - 0.3, w / 2 + 0.3)];
  ctx.colliders.addPolyline(c, -5, 3);
  // cap over the well opening
  G.caps.push([F.p(-len / 2 + 0.55, -w / 2), F.p(len / 2 + 0.8, -w / 2), F.p(len / 2 + 0.8, w / 2), F.p(-len / 2 + 0.55, w / 2)]);
  // canopy (glass + steel, gently sloped)
  if (canopy || kiosk) {
    const H = 3.2;
    for (const lx of [-len / 2 + 0.2, len / 2 + 0.9]) for (const sgn of [-1, 1]) B.add('steel', F.g(box(0.12, H, 0.12, lx, 1.1 + H / 2 - 1.1 + 1.1 - 0.0, sgn * (w / 2 + 0.3))));
    const roof = box(len + 1.8, 0.16, w + 1.4, 0.35, 1.1 + H - 1.1 + 0.15, 0);
    B.add('roof', F.g(roof));
    B.add('lamp', F.g(box(len, 0.03, 0.4, 0.35, H + 0.05, 0)));
    B.add('mbtaGreen', F.g(box(len + 1.8, 0.35, 0.05, 0.35, H + 0.3, -(w / 2 + 0.72))));
    B.add('mbtaGreen', F.g(box(len + 1.8, 0.35, 0.05, 0.35, H + 0.3, (w / 2 + 0.72))));
    for (const g of signGeom2(Math.min(len, 3.2), 0.4, row)) { g.translate(0.35, H + 0.3, (w / 2 + 0.76)); B.add('signs', F.g(g)); }
    for (const g of signGeom2(Math.min(len, 3.2), 0.4, row)) { g.rotateY(Math.PI); g.translate(0.35, H + 0.3, -(w / 2 + 0.76)); B.add('signs', F.g(g)); }
    if (kiosk) {
      // glazed enclosure on three sides (headhouse)
      for (const sgn of [-1, 1]) B.add('glass', F.g(box(len + 1.0, H - 1.15, 0.04, 0.35, 1.1 + (H - 1.15) / 2, sgn * (w / 2 + 0.3))));
      B.add('glass', F.g(box(0.04, H - 1.15, w + 0.6, len / 2 + 0.9, 1.1 + (H - 1.15) / 2, 0)));
      for (let lx = -len / 2 + 0.2; lx < len / 2 + 1; lx += 1.5) for (const sgn of [-1, 1]) B.add('steel', F.g(box(0.06, H - 1.1, 0.06, lx, 1.1 + (H - 1.1) / 2, sgn * (w / 2 + 0.32))));
    }
  }
  // T roundel totem near the top of the stair
  const tp = F.p(-len / 2 - 0.6, w / 2 + 0.9);
  B.add('steelDark', cyl(0.06, 3.6, tp[0], 0.15, tp[1], 8));
  const d = tDisc(0.42); d.rotateY(yaw + Math.PI / 2); d.translate(tp[0], 3.95, tp[1]);
  B.add('tlogo', d);
  for (const g of signGeom2(1.6, 0.22, row)) { g.rotateY(yaw + Math.PI / 2); g.translate(tp[0], 3.3, tp[1]); B.add('signs', g); }
}

export function buildHeadhouses(G) {
  const { ctx } = G;
  const place = (x, z, opts) => {
    const r = roadDir(ctx, x, z);
    // stair runs parallel to the street; descend toward the station direction given by opts.flip
    let yaw = yawOf(r.dx, r.dz);
    if (opts.flip) yaw += Math.PI;
    // keep entrance at least ~2.6 m from the road centre-line kerb side: shift away from the road a bit
    stairEntrance(G, x, z, yaw, opts);
  };
  // Symphony (Huntington Ave & Massachusetts Ave)
  place(360.7, -295.7, { row: 3, canopy: true });
  place(329.9, -337.5, { row: 3, canopy: true, flip: true });
  place(313.7, -352.4, { row: 3 });
  place(343.0, -352.4, { row: 3, flip: true });
  place(328.6, -365.6, { row: 3, canopy: true });
  // Prudential (Huntington Ave near Belvidere St)
  place(622.6, -667.8, { row: 4, kiosk: true, flip: true });
  place(657.6, -649.5, { row: 4, kiosk: true });
}
