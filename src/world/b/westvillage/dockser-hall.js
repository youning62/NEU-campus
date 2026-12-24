// Dockser Hall (NEU School of Law), 65 Forsyth St — westvillage region. Spec: research/buildings/dockser-hall/spec.md.
// GEOMETRY LIVES IN BLENDER: assets/blender/westvillage/dockser-hall.blend -> assets/glb/westvillage/dockser-hall.glb
// (generated headless by research/buildings/dockser-hall/facades.py from the measurements in spec.md / facade-*.json).
// Light grey-white brick box (coping 19.1 m, BPDA) wrapped on all four faces by full-height vertical strip windows
// (1.1 m wide on a 2.5 m module: Forsyth 13, north 10, south 10, west 13), low glass entrance pavilion with a dark
// fascia roof at the SE corner, raised terrace + stair along the north face, screened mechanical yard and a fan
// enclosure on the roof. This module owns logic only: colliders, walkable terrace/stair, label, ?noglb massing.
import { getKit } from './_kit/index.js';

export const meta = {
  name: 'Dockser Hall (School of Law)', zh: '多克瑟楼（法学院）', region: 'westvillage',
  sources: [
    'mapillary:1537915191576517', 'mapillary:1707219574322275', 'mapillary:1148047130948716', 'mapillary:518747485968263',
    'mapillary:235984851620687', 'mapillary:988056355265859', 'mapillary:1488477383257932',
    'bpda:BOS-VQO95-XD3TG-HYTLC', 'bpda:ortho2023', 'esri:world-imagery (reference only)',
    'osm:w181027879 (addr 65 Forsyth St)',
  ],
};
export const replaces = ['w181027879'];

// Forsyth-aligned frame (must match research/buildings/dockser-hall/facades.py): origin = N corner, u along Forsyth (south), v westward
const E0 = [-99.0, 98.9], E1 = [0.4774, 0.8787], E2 = [-0.8787, 0.4774];
const G = (u, v) => [E0[0] + u * E1[0] + v * E2[0], E0[1] + u * E1[1] + v * E2[1]];
const UL = 38.6, VL = 31.5, TOP = 19.1;
const PAV = { u0: UL, u1: UL + 5.0, v0: 0, v1: 5.0, top: 5.35 };   // v1 6.8 -> 5.0 from the solved south pose (round 2)
const TER = { u0: -3.0, u1: 0, v0: 4.5, v1: 31.5, y: 1.05, stairV0: 1.7, risers: 7 };

export async function build(ctx) {
  const K = getKit(ctx);
  const B = K.builder('dockser-hall');
  const body = [G(0, 0), G(UL, 0), G(UL, VL), G(0, VL)];
  const pav = [G(PAV.u0, PAV.v0), G(PAV.u1, PAV.v0), G(PAV.u1, PAV.v1), G(PAV.u0, PAV.v1)];
  const ter = [G(TER.u0, TER.v0), G(TER.u1, TER.v0), G(TER.u1, TER.v1), G(TER.u0, TER.v1)];

  // ?noglb fallback only (the GLB replaces these meshes): plain massing
  K.mat('dockserBrickJS', { color: '#d3d1cb', tex: 'brick', T: 2 });
  K.mat('dockserGlassJS', { color: '#5d7486' });
  B.prism(body, 0, TOP, 'dockserBrickJS', 'roofMembrane');
  B.prism(pav, 0, PAV.top, 'dockserGlassJS', 'roofMembrane');
  B.prism(ter, 0, TER.y, 'concrete', 'concrete');
  const r = B.flush();

  // colliders: body, pavilion, terrace retaining wall + railing (outer edge, terrace and stair)
  ctx.colliders.addPolygon(body, 0, TOP);
  ctx.colliders.addPolygon(pav, 0, PAV.top);
  ctx.colliders.addPolygon([G(TER.u0, TER.stairV0), G(TER.u0 + 0.3, TER.stairV0), G(TER.u0 + 0.3, TER.v1), G(TER.u0, TER.v1)], 0, TER.y + 1.2);
  // terrace top is walkable; the stair rises westward from the Forsyth sidewalk (v = stairV0) to the terrace (v = v0)
  ctx.walkable.addFlat(ter, TER.y);
  const trd = (TER.v0 - TER.stairV0) / TER.risers, ris = TER.y / TER.risers;
  const stair = [G(TER.u0 + 0.3, TER.stairV0), G(TER.u1, TER.stairV0), G(TER.u1, TER.v0), G(TER.u0 + 0.3, TER.v0)];
  ctx.walkable.addFn(stair, (x, z) => {
    const v = (x - E0[0]) * E2[0] + (z - E0[1]) * E2[1];
    return ris * Math.min(TER.risers, Math.max(0, Math.floor((v - TER.stairV0) / trd) + 1));
  });

  K.label({ name: 'Dockser Hall (School of Law)', zh: '多克瑟楼（法学院）', poly: body, teleport: { x: -62.8, z: 136.2, yaw: 72 } });
  console.log('[b/westvillage/dockser-hall]', 'noglb draw calls', r.drawCalls, 'tris', Math.round(r.tris), '(GLB replaces them)');
}
