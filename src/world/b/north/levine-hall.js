// Levine Hall and Saint Stephen Street Complex (莱文楼及圣斯蒂芬街宿舍) — 106–122 St. Stephen St (NEU residence).
// GEOMETRY IS AUTHORED IN BLENDER: assets/blender/north/levine-hall.blend -> assets/glb/north/levine-hall.glb
// (built 2026-12-18 by a scratch generator; re-export / material pass: research/buildings/levine-hall/facades.py; the GLB replaces the meshes built here; ?noglb shows the plain
// OSM-footprint massing below as a fallback). This module owns: replaces, colliders, stoop walkables, keep-outs, label.
// Research: research/buildings/levine-hall/spec.md. Massing: BPDA BOS-958PW-9E0B1-ED5Y7 (roof 14.5, rear wings 15.0-15.5,
// four stair/elevator bulkheads 17.0-17.5). Buff-brick 4-storey + raised-basement apartment row (c. 1905) with canted
// bays, four arched limestone entries with stoops on St. Stephen St, modillion cornice + shaped parapets over the bays.
import { M, Batch, edgesOf, shell, stoop, osm, label, finish } from './_kit/index.js';

export const meta = {
  name: 'Levine Hall and Saint Stephen Street Complex', zh: '莱文楼及圣斯蒂芬街宿舍', region: 'north',
  sources: [
    'mapillary:1765509124536320', 'mapillary:1161343329732517', 'mapillary:2369724743802338', 'mapillary:1607216994046625',
    'mapillary:1812945029953776', 'mapillary:1802323771020199', 'mapillary:1420733454928728', 'mapillary:3600503940111563',
    'bpda:BOS-958PW-9E0B1-ED5Y7', 'bpda:ortho-2023', 'osm:w29575663', 'esri:aerial (reference only)',
  ],
};
export const replaces = ['w29575663'];

// Shared with the Blender build script (.agent/levine-hall/build_blend.py) — keep in step.
export const LEVINE = {
  roof: 14.5, parapet: 15.3,               // roof membrane / coping of the street parapet (m above grade)
  floor1: 1.35, sidewalk: 0.15,            // first-floor level (top of stoop), game sidewalk level
  // entrances: original OSM ring indices [i, i+1] of the flat wall run that holds each arched entry (door at its middle)
  entries: [[13, 14], [21, 22], [29, 30], [37, 38]],
  stoop: { land: 0.3, tread: 0.27, n: 6, wb: 2.0 },  // landing depth (porch recess), treads, stoop width; 5 treads + flush 6th riser
  porch: { w: 3.4, d: 0.5 },               // limestone entry surround: width, projection from the wall
  bulkheads: [[8.98, -134.9], [21.13, -141.4], [39.93, -151.47], [52.03, -158.0]], // centres (BPDA), 4.4 (along street) x 3.9 m, top 17.2
  bulkT: [0.895, -0.445], bulkSize: [4.4, 3.9], bulkTop: 17.2,
};

function entryFrames(poly) {
  const Fs = edgesOf(poly);
  return LEVINE.entries.map(([i, j]) => Fs.find((F) => (F.src === i || F.src === j) && Math.abs(F.len - Math.hypot(poly[j][0] - poly[i][0], poly[j][1] - poly[i][1])) < 1e-3));
}

export async function build(ctx) {
  const b = osm(ctx, 'w29575663');
  if (!b) return;
  const poly = b.p, L = LEVINE, S = L.stoop;
  // colliders: footprint up to the street coping; bulkheads; porches (limestone surrounds) and stoop cheek walls
  ctx.colliders.addPolygon(poly, 0, L.parapet);
  const [tx, tz] = L.bulkT, [hl, hd] = [L.bulkSize[0] / 2, L.bulkSize[1] / 2];
  for (const [x, z] of L.bulkheads) {
    const c = (a, d) => [x + tx * a - tz * d, z + tz * a + tx * d];
    ctx.colliders.addPolygon([c(-hl, -hd), c(hl, -hd), c(hl, hd), c(-hl, hd)], L.roof, L.bulkTop);
  }
  ctx.siteKeepOut = ctx.siteKeepOut || [];
  const B = new Batch();
  const Fs = entryFrames(poly);
  ctx.levineEntrances = [];
  for (const F of Fs) {
    if (!F) continue;
    const u = F.len / 2, hw = L.porch.w / 2, run = S.land + S.tread * (S.n - 1);
    // porch piers (either side of the stoop) are solid up to the entablature
    ctx.colliders.addPolygon([F.xz(u - hw, 0), F.xz(u - S.wb / 2 - 0.05, 0), F.xz(u - S.wb / 2 - 0.05, L.porch.d), F.xz(u - hw, L.porch.d)], 0, 4.9);
    ctx.colliders.addPolygon([F.xz(u + S.wb / 2 + 0.05, 0), F.xz(u + hw, 0), F.xz(u + hw, L.porch.d), F.xz(u + S.wb / 2 + 0.05, L.porch.d)], 0, 4.9);
    // walkable stoop (and its ?noglb geometry): 6 risers from the sidewalk to the first floor
    stoop(B, F, u, { y0: L.sidewalk, top: L.floor1, n: S.n, wb: S.wb, tread: S.tread, land: S.land, ctx, color: '#cdc4b2' });
    ctx.siteKeepOut.push([F.xz(u - hw - 0.3, 0), F.xz(u + hw + 0.3, 0), F.xz(u + hw + 0.3, run + 0.6), F.xz(u - hw - 0.3, run + 0.6)]);
    ctx.levineEntrances.push({ door: F.xz(u, 0), stoopFoot: F.xz(u, run), facing: [F.nx, F.nz] });
  }
  // ?noglb fallback: plain buff-brick massing from the OSM footprint (no hand-placed facade geometry)
  shell(B, ctx, poly, { h: L.parapet, parapetH: 0.8, mat: M.brick, color: '#b49a7c', roofColor: '#d9d8d2', collide: false });
  const F2 = Fs[1];
  label(ctx, { name: 'Levine Hall and Saint Stephen Street Complex', zh: '莱文楼及圣斯蒂芬街宿舍', poly,
    view: F2 ? F2.xz(F2.len / 2, 7.5) : undefined, look: F2 ? F2.xz(F2.len / 2, 0) : undefined, kind: 'NEU', priority: 2 });
  finish(ctx, B, 'levine-hall');
}
