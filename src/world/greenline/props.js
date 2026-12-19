// Blender-modelled Green Line props (assets/blender/props/gl-*.blend -> assets/glb/props/gl-*.glb), loaded with the
// streetscape lead's shared loader and instanced at data-driven positions collected by track/edges/stations.
// ?noglb falls back to the legacy JS geometry (G.glb = false).
import poleGlb from '../../../assets/glb/props/gl-catenary-pole.glb';
import shelterGlb from '../../../assets/glb/props/gl-shelter.glb';
import guardGlb from '../../../assets/glb/props/gl-guardrail-bay.glb';
import picketGlb from '../../../assets/glb/props/gl-picket-bay.glb';
import lrvGlb from '../../../assets/glb/props/gl-lrv-type8.glb';
import postGlb from '../../../assets/glb/props/gl-post-end.glb';
import { loadProp, placeProp } from '../streetscape/propGLB.js';
import { Path, resample } from './common.js';

export const BAY = 2.4;          // modelled bay length of gl-guardrail-bay / gl-picket-bay
export const GUARD_H = 0.42;     // modelled guard rail height above the wall top
export const PICKET_H = 1.32;    // modelled picket panel height

export function useGLB() {
  try { return !new URLSearchParams(location.search).has('noglb'); } catch { return true; }
}

export async function loadGreenlineProps(ctx) {
  const [pole, shelter, guard, picket, lrv, post] = await Promise.all([poleGlb, shelterGlb, guardGlb, picketGlb, lrvGlb, postGlb].map((b) => loadProp(ctx, b)));
  // picket panel: alpha-masked texture (glTF BLEND from Blender -> use a cutout so it sorts and shadows correctly)
  for (const { mat } of picket.near) if (/^picketPanel/i.test(mat.name)) { mat.transparent = false; mat.alphaTest = 0.5; mat.depthWrite = true; mat.side = 2; }
  return { pole, shelter, guard, picket, lrv, post };
}

/** items for straight bays (X scaled to the bay length) along a world polyline; yBase(s) = foot height */
export function bayItems(line, yBase, sy = 1) {
  const P = new Path(resample(line, 1));
  const n = Math.max(1, Math.round(P.length / BAY));
  const step = P.length / n, out = [];
  for (let i = 0; i < n; i++) {
    const s = i * step, a = P.at(s), b = P.at(s + step);
    const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || step;
    out.push({ x: a.x, y: yBase(s), z: a.z, ry: Math.atan2(-dz, dx), s: [L / BAY, sy, 1] });
  }
  return out;
}

/** gl-post-end items (1.0 m nominal, Y-scaled to h) at both ends of a run */
export function runEnds(line, yBase, h) {
  const P = new Path(line);
  return [0, P.length].map((s) => { const a = P.at(s); return { x: a.x, y: yBase(s), z: a.z, ry: 0, s: [1, h, 1] }; });
}

/** instance everything collected in G.items; LOD bands updated from the player position */
export function placeGreenlineProps(G) {
  const { ctx, props, items } = G;
  const S = { updaters: [] };
  placeProp(ctx, S, props.pole, items.pole, { name: 'gl-catenary-pole', rMax: Infinity });   // one band: 1 draw (LOD1 kept in the .blend for later)
  placeProp(ctx, S, props.shelter, items.shelter, { name: 'gl-shelter', rMax: Infinity });
  placeProp(ctx, S, props.guard, items.guard, { name: 'gl-guardrail-bay', rMax: Infinity, castShadow: false });
  placeProp(ctx, S, props.picket, items.picket, { name: 'gl-picket-bay', rMax: Infinity, castShadow: false });
  placeProp(ctx, S, props.post, items.post, { name: 'gl-post-end', rMax: Infinity, castShadow: false });
  for (const it of items.pole) ctx.colliders.addCircle(it.x, it.z, 0.2, 0, 7);
  if (S.updaters.length) {
    let acc = 1;
    const tick = () => { const p = ctx.player?.pos; if (p) for (const u of S.updaters) u.update(p.x, p.z); };
    tick();
    ctx.onUpdate((dt) => { acc += dt; if (acc > 0.5) { acc = 0; tick(); } });
  }
  const tri = (P, n) => Math.round(P.near.reduce((a, { geo }) => a + (geo.index ? geo.index.count : geo.attributes.position.count) / 3, 0) * n / 1000);
  console.log(`[greenline-props] ktris pole ${tri(props.pole, items.pole.length)} shelter ${tri(props.shelter, items.shelter.length)} guard ${tri(props.guard, items.guard.length)} picket ${tri(props.picket, items.picket.length)} lrv/car ${tri(props.lrv, 1)}`);
  console.log(`[greenline-props] poles ${items.pole.length}, shelters ${items.shelter.length}, guard bays ${items.guard.length}, picket bays ${items.picket.length}, run-end posts ${items.post.length}`);
}
