// The sunken ring round Ell Hall + Curry Student Center, WEST and SOUTH part (integration QA "ring", 2026-12-20).
// Terrain r1 (2026-12-24, USGS 3DEP 1 m DEM: Krentzman platform 3.6 m NAVD88 = game 0, corridor 2.1 m = -1.48, canopy
// landing 1.2 m = -2.40): the ring is cut back to the Hayden / Blackman CORRIDOR (floor -1.44, 9-riser mural stair down
// from the Richards-Ell passage). South of (86-94.8, 48) the owner-approved Snell-Curry court continues at the same
// level: it is lowered onto the terrain (research/buildings/site-terrain/court_warp.py), not clipped. The roundabout
// stairs, Curry stoops and the south strip of the 2026-12-20 ring are gone (the courts are the ground there).
// Owner grade map: the green loop round Ell + Curry is LOWER than its surroundings, red arrows = stairs going down.
// The east side (Curry east lane) is site-curry-east. This module sinks the rest by D = 1.44 m (= the 9 risers of the
// mural stair at Ell's west end, owner photo 9, which is the NW red arrow): the Hayden / Blackman corridor with Hayden's
// court, the Curry west entrance court, the strip along the Curry addition to the Snell roundabout (two 9-riser stairs
// down from the compass-rose plaza = the two red arrows there), the walk between the Curry addition and Snell Library's
// NW wing and the strip along Curry's SE face, whose floor climbs back to grade (4.5 %) before the rail-side road.
// The accepted stairwells / forecourt inside it (blackman-path.json, curry-forecourt.json) keep their depth below the
// corridor (their generators add -D). Plan: research/buildings/site-ell-ring/plan.py -> _site-ell-ring/plan.json.
// GEOMETRY LIVES IN BLENDER: assets/blender/core/site-ell-ring.blend (research/buildings/site-ell-ring/build_blend.py):
// floor, retaining walls + coping + railings, building plinths, stairs, stoops, lanterns. Logic only here: stencil
// opening, walkable floor, colliders, keep-out + site trees at the floor, label.
import PLAN from './_site-ell-ring/plan.json';
import RAILS from './_site-ell-ring/rails.json';

export const meta = {
  name: 'Ell / Curry sunken ring (west + south)', zh: '埃尔楼-柯里下沉环道(西/南段)', region: 'core',
  sources: ['owner grade map + photos 1, 2, 9, 10, 11 (reference only)', 'osm:footway around Hayden / Blackman / Curry',
    'building modules ell-hall / hayden-hall / blackman-auditorium / curry-student-center / snell-library (face lines)'],
};
export const replaces = [];

const inPoly = (x, z, p) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i], [bx, bz] = p[j];
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c;
  }
  return c;
};

export async function build(ctx) {
  const P = PLAN, D = P.D, C = ctx.colliders, W = ctx.walkable;
  // ---- ring floor: -D, climbing back to 0 along Curry's SE face (u = distance along it from its SW corner)
  const field = (x, z) => {
    const u = (x - P.co[0]) * P.ctu[0] + (z - P.co[1]) * P.ctu[1];
    return u <= P.uFlat ? -D : -D * Math.max(0, 1 - (u - P.uFlat) / (P.uZero - P.uFlat));
  };
  ctx.ringFloor = field;          // shared: people / props can follow the sunken floor (also via walkable.heightAt)
  if (ctx.pits) ctx.pits.add(P.mask);
  W.addPit(P.mask, field);
  // ---- roundabout stairs (red arrows): treads every run from the foot line, each one rise higher, up to grade
  for (const s of P.stairs) {
    const [ox, oz] = s.o, [ax, az] = s.a;
    W.addPit(s.poly, (x, z) => Math.min(0, -D + Math.ceil(Math.max(0, (x - ox) * ax + (z - oz) * az) / s.run - 1e-6) * s.rise));
  }
  // ---- stoops at the doors that sit at grade: landing at the threshold, steps down to the floor
  for (const s of P.stoops) {
    const [ox, oz] = s.o, [nx, nz] = s.n;
    W.addPit(s.poly, (x, z) => {
      const d = (x - ox) * nx + (z - oz) * nz;
      if (d <= s.land) return s.top;
      return Math.max(s.floor, s.top - Math.ceil((d - s.land) / s.run - 1e-6) * s.rise);
    });
    const [ux, uz] = s.u, w2 = s.w / 2;
    for (const a of [-w2, w2]) C.addPolyline([[ox + ux * a, oz + uz * a], [ox + ux * a + nx * s.L, oz + uz * a + nz * s.L]], s.floor, s.top + 0.9);
  }
  // fill block under the Curry court entrance landing: top at grade (the landing itself is curry-student-center's)
  if (P.block.length) W.addPit(P.block, 0.15);

  // ---- colliders: retaining edges + plinths (inside the pit only: y1 0.25), railings at grade
  const m = P.mask, n = m.length;
  for (let i = 0; i < n; i++) {
    const k = P.kind[i];
    if (k === 'open') continue;
    const a = m[i], b = m[(i + 1) % n];
    const y0 = Math.min(field(...a), field(...b)) - 0.2;
    if (y0 > -0.25) continue;
    C.addPolyline([a, b], y0, 0.25);
  }
  for (const r of RAILS.rails) C.addPolyline(r, 0, 1.05);
  // stair side walls stay climbable only through the stair: the notch sides are 'stair' edges above (y1 0.25)
  // mural stair sides (gen_path.py's stair sits in the ring now; block side entry onto the treads)
  {
    const M = P.mural, p = (s, t) => [M.o[0] + M.a[0] * s + M.c[0] * t, M.o[1] + M.a[1] * s + M.c[1] * t];
    for (const t of [-M.hw, M.hw]) C.addPolyline([p(0.3, t), p(M.top, t)], -D - 0.2, 0.25);
  }
  // lantern posts
  for (const [x, z] of P.lamps) C.addCircle(x, z, 0.2, field(x, z), field(x, z) + 4.2, 8);

  // ---- trees: keep greenery's LiDAR / fill trees (planted at grade) out of the ring; replant the crowns on the floor
  ctx.siteKeepOut = ctx.siteKeepOut || [];
  ctx.siteKeepOut.push(P.mask);
  ctx.siteTrees = ctx.siteTrees || [];
  for (const t of P.trees) ctx.siteTrees.push(t);
  for (const t of P.trees) C.addCircle(t.x, t.z, 0.3, t.y, t.y + 3, 8);

  // ---- label
  ctx.labels.add({ name: 'Ell-Curry sunken walk', zh: '埃尔-柯里下沉步道', poly: P.mask, kind: 'area', priority: 1,
    teleport: { x: 78.0, z: 36.0, yaw: (330 * Math.PI) / 180 } });
  void inPoly;
}
