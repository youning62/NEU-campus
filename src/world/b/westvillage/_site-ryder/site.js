// Ryder Hall surroundings, SITE part (research/buildings/site-ryder/spec.md): the stair from Ruggles St down to the
// busway walkway, the busway retaining wall with its glass-block screen, the retaining walls on the height field's
// creases, the Ryder Lot paint, the island kerb, the NW shrub bed and the vans at the south apron.
// The geometry is assets/glb/westvillage/site-ryder.glb (research/buildings/site-ryder/build_blend.py). This file adds
// only what the GLB cannot: the stepped walkable stair, the colliders and the parked vans. Every number comes from
// plan.json (research/buildings/site-ryder/plan.py, run against terrain.json), at true heights: this module is
// excluded from the terrain drape.
import P from './plan.json';

/** @param ctx engine context; @param H the height field (field.js), kept for the call signature: plan.py samples it */
export function buildSite(ctx, H) { // eslint-disable-line no-unused-vars
  // stair: y_top on the top landing, one riser lower past each riser line, y_foot past the last (walkway path layer)
  const S = P.stair, R = S.risers, [ox, oz] = S.o, [ax, az] = S.A;
  const tread = (x, z) => {
    const a = (x - ox) * ax + (z - oz) * az;
    let k = 0;
    while (k < R.length && a >= R[k] - 1e-6) k++;
    return S.y_top - S.rho * k;
  };
  // the stair lies inside TERRAIN's pit zone, where surfaces under 0.3 m are ignored (engine.js GROUND_Y) and the pit
  // floor is 0.03 in stair.poly: register the treads as a pit too (overlapping pits: the highest floor wins), so the
  // lowest treads count; the plain surface stays for ?noterrain-style builds without the pit
  ctx.walkable.addPit(S.poly, tread);
  ctx.walkable.addFn(S.poly, tread);
  // cheek wall, centre rail, top fence, busway wall, pier, retaining walls (+ railings): segment colliders
  for (const c of P.colliders) ctx.colliders.addPolyline(c.pts, c.y0, c.y1);
  // the Ryder Lot vans: five backed in at the apron kerb, stalls and colours as on the BPDA 2023 ortho (third stall empty).
  // They share the traffic pool's 8 parked van slots with the street vans.
  (ctx.siteParked = ctx.siteParked || []).push(...P.parked.map((v) => ({ ...v })));
}
