// Dockser Hall (NEU School of Law), 65 Forsyth St — westvillage region. Spec: research/buildings/dockser-hall/spec.md.
// GEOMETRY LIVES IN BLENDER: assets/blender/westvillage/dockser-hall.blend -> assets/glb/westvillage/dockser-hall.glb
// (generated headless by research/buildings/dockser-hall/facades.py from the measurements in spec.md / facade-*.json).
// Light grey-white brick box (coping 19.1 m, BPDA) wrapped on all four faces by full-height vertical strip windows
// (1.1 m wide on a 2.5 m module: Forsyth 13, north 10, south 10, west 13), low glass entrance pavilion with a dark
// fascia roof at the SE corner, screened mechanical yard and a fan enclosure on the roof (the north terrace became the
// law plaza's ramp + hosta bed: site-law-plaza). This module owns logic only: colliders, label, ?noglb massing.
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
const PAV = { u0: UL, u1: UL + 5.0, v0: 0, v1: 6.8, top: 5.35 };

export async function build(ctx) {
  const K = getKit(ctx);
  const B = K.builder('dockser-hall');
  const body = [G(0, 0), G(UL, 0), G(UL, VL), G(0, VL)];
  const pav = [G(PAV.u0, PAV.v0), G(PAV.u1, PAV.v0), G(PAV.u1, PAV.v1), G(PAV.u0, PAV.v1)];

  // ?noglb fallback only (the GLB replaces these meshes): plain massing
  K.mat('dockserBrickJS', { color: '#d3d1cb', tex: 'brick', T: 2 });
  K.mat('dockserGlassJS', { color: '#5d7486' });
  B.prism(body, 0, TOP, 'dockserBrickJS', 'roofMembrane');
  B.prism(pav, 0, PAV.top, 'dockserGlassJS', 'roofMembrane');
  const r = B.flush();

  // colliders: body, pavilion. The north terrace + stair were replaced (2026-12-20, owner photos law1/law2) by the
  // School of Law plaza's ADA ramp and hosta bed along the north face: b/westvillage/site-law-plaza.
  ctx.colliders.addPolygon(body, 0, TOP);
  ctx.colliders.addPolygon(pav, 0, PAV.top);

  K.label({ name: 'Dockser Hall (School of Law)', zh: '多克瑟楼（法学院）', poly: body, teleport: { x: -62.8, z: 136.2, yaw: 72 } });
  console.log('[b/westvillage/dockser-hall]', 'noglb draw calls', r.drawCalls, 'tris', Math.round(r.tris), '(GLB replaces them)');
}
