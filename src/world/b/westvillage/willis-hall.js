// Willis Hall (50 Leon St, 1960s residence hall) — westvillage region.
// GEOMETRY LIVES IN BLENDER: assets/blender/westvillage/willis-hall.blend -> assets/glb/westvillage/willis-hall.glb,
// generated headless by research/buildings/willis-hall/facades.py. This module owns logic only: colliders, label,
// and a plain massing as the ?noglb fallback.
// Spec & measurements: research/buildings/willis-hall/spec.md + facade-*.json.
// Massing from BPDA BOS-OOVXJ-8K946-MZR9P (+ OSM w29860318): L-shaped plan.
//   - 10-storey slab ("tower") along Leon St oval, 44.85 x 16.2 m, roof 31.3 m + parapet to 32.5 m (BPDA 32.5)
//   - 4-storey wing to the SW (facing West Village F), roof 14.8 m + parapet to 15.5 m (BPDA 15.0-16.0)
//   - stair / elevator core at the junction, 8.6 x 7.4 m, to 36.5 m (BPDA 36.5-37.0)
// Facades (Mapillary 2026-11 panoramas, 2017 photos, Esri oblique): smooth white painted masonry, punched windows with
// BLACK frames in an alternating rhythm of narrow 2x2 windows (1.8 m) and wide 3-light windows (4.3 m), pitch 10.47 m;
// a full-height dark glazed strip on the short south return of the slab (next to the wing); single column of 2x2
// windows on the wing's east end; recessed main entrance on the east (Leon St oval) face.
import { getKit } from './_kit/index.js';

export const meta = {
  name: 'Willis Hall', zh: '威利斯楼', region: 'westvillage',
  sources: [
    'mapillary:1503691071673509', 'mapillary:2402814076789881', 'mapillary:4682041575364111',
    'mapillary:508321317020342', 'mapillary:822759475259725',
    'bpda:BOS-OOVXJ-8K946-MZR9P', 'bpda-ortho-2023', 'esri-world-imagery (reference only)',
  ],
};
export const replaces = ['w29860318'];

// ---------------------------------------------------------------- massing constants (must match facades.py)
const ROOF_Y = 31.27, PAR_TOP = 32.5, WING_PAR = 15.5, CORE_TOP = 36.5;
const O = [-184.4, 158.5], TU = [0.4683, 0.8836], NV = [0.8836, -0.4683];
const P = (u, v) => [O[0] + TU[0] * u + NV[0] * v, O[1] + TU[1] * u + NV[1] * v];
const SL = 44.85, SD = 16.2, SLOT_W = 2.5, SLOT_D = 1.5;
const CORE = { u0: 41.5, u1: 50.0, v0: -12.6, v1: -5.2 };
const W_SW = [-201.0, 230.8], W_SE = [-162.0, 209.8], W_NE = [-167.3, 200.2], W_NW = [-208.9, 216.9], W_N = [-179.9, 201.5];

export async function build(ctx) {
  const K = getKit(ctx), B = K.builder('willis-hall');
  const slab = [P(0, 0), P(0, -SD), P(SL, -SD), P(SL, -SLOT_D), P(SL - SLOT_W, -SLOT_D), P(SL - SLOT_W, 0)];
  const wing = [W_SW, W_SE, W_NE, P(SL, -4.3), P(SL, -SD), W_N, W_NW];
  const core = [P(CORE.u1, CORE.v1), P(CORE.u0, CORE.v1), P(CORE.u0, CORE.v0), P(CORE.u1, CORE.v0)];

  // ?noglb fallback only (the GLB replaces these meshes): plain massing
  K.mat('willisWallJS', { color: '#e4e2dc', rough: 0.9 });
  B.prism(slab, 0, PAR_TOP, 'willisWallJS', 'roofMembrane');
  B.prism(wing, 0, WING_PAR, 'willisWallJS', 'roofMembrane');
  B.prism(core, 0, CORE_TOP, 'willisWallJS', 'roofMembrane');
  const r = B.flush();

  ctx.colliders.addPolygon(core, 0, CORE_TOP);
  ctx.colliders.addPolygon(wing, 0, WING_PAR);
  ctx.colliders.addPolygon(slab, 0, PAR_TOP);

  const outline = [P(0, 0), P(SL - SLOT_W, 0), P(SL - SLOT_W, -SLOT_D), P(SL, -SLOT_D), P(SL, -4.3), W_NE, W_SE, W_SW, W_NW, W_N, P(SL - 4.75, -SD), P(0, -SD)];
  K.label({ name: 'Willis Hall', zh: '威利斯楼', poly: outline, teleport: { x: -143.0, z: 162.0, yaw: 118 } });
  console.log('[b/westvillage/willis-hall]', 'noglb draw calls', r.drawCalls, 'tris', Math.round(r.tris), '(GLB replaces them)', ROOF_Y);
}
