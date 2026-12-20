// School of Law plaza: the raised concrete deck between Knowles Center (Volpe Hall), Stearns Center, Dockser Hall and
// Kariotis Hall, with the walk from Huntington Ave between Stearns and Volpe, the sunken courtyard (weeping birches,
// copper sloped glazing), the black steel clock tower on its stepped seating, skylight drums, the striped heart, the
// ivy "N" column, the pink-granite SCHOOL OF LAW pavilion with its columns and flagpoles, the tensile canopy, the ADA
// ramp + hosta bed along Dockser, stairs down to Forsyth St, Leon St level and the Dockser / Kariotis passage, the
// colourful walk sculptures and the Huntington Ave mouth (steps, beds, iron fences).
// Layout: research/buildings/site-law-plaza/lawplan.py -> _site-law-plaza/plan.json (shared with the Blender builder
// research/buildings/site-law-plaza/build_blend.py -> assets/blender/westvillage/site-law-plaza.blend -> GLB).
// This module owns logic only: walkable deck / stairs / ramp / pit, colliders, keep-outs, the site's trees (greenery
// ctx.siteTrees), labels. Reference: owner's 360 photos law1-law7 (not committed), OSM footways, BPDA deck massing.
import PLAN from './_site-law-plaza/plan.json';

export const meta = {
  name: 'School of Law plaza', zh: '法学院广场', region: 'westvillage',
  sources: ['owner 360 photos law1-law7 (reference only)', 'osm:highway=footway (Knowles / Dockser / Stearns walks)',
    'bpda:BOS-BW9SC-V8AFC-OE4NC (deck)', 'bpda:BOS-BZIQN-P56RB-YAEXL (clock base)'],
};
export const replaces = [];

export async function build(ctx) {
  const W = ctx.walkable, C = ctx.colliders, Lv = PLAN.levels;
  // ---- deck (minus the courtyard), walk, landings
  for (const p of PLAN.deck) W.addFlat(p, Lv.deck);
  W.addFlat(PLAN.walk, Lv.walk);
  for (const f of PLAN.flats) W.addFlat(f.poly, f.y);
  // ---- stairs: y = y0 - rise * clamp(ceil(d / run), 0, n), d = distance from the top edge along a (downhill)
  for (const s of PLAN.stairs) {
    const [ox, oz] = s.o, [ax, az] = s.a;
    W.addFn(s.poly, (x, z) => s.y0 - s.rise * Math.min(s.n, Math.max(0, Math.ceil(((x - ox) * ax + (z - oz) * az) / s.run - 1e-6))));
  }
  // ---- ramp along Dockser's north face (deck at the west end down to the Forsyth sidewalk)
  {
    const r = PLAN.ramp, F = PLAN.frame, u0 = rampU0(r);
    const fn = (x, z) => {
      const u = (x - F.O[0]) * F.U[0] + (z - F.O[1]) * F.U[1];
      const t = Math.min(1, Math.max(0, (u - u0) / r.len));
      return r.y0 + (r.y1 - r.y0) * t;
    };
    W.addFn(r.poly, fn);
  }
  // ---- stepped seating pyramid under the clock tower (Chebyshev distance in the plaza frame)
  {
    const p = PLAN.pyramid, [cx, cz] = p.c;
    W.addFn(PLAN.pyramidPoly, (x, z) => {
      const du = Math.abs((x - cx) * p.u[0] + (z - cz) * p.u[1]), dv = Math.abs((x - cx) * p.v[0] + (z - cz) * p.v[1]);
      const d = Math.max(du, dv);
      if (d <= p.top) return Lv.plat;
      const k = Math.ceil((d - p.top) / p.tread - 1e-6);
      return k >= p.tiers ? p.base : Lv.plat - k * p.rise;
    });
  }
  // ---- sunken courtyard: ground cut (stencil) + floor below grade
  if (ctx.pits) ctx.pits.add(PLAN.pit.mask);
  if (W.addPit) W.addPit(PLAN.courtInner, PLAN.pit.y);
  // ---- colliders
  for (const c of PLAN.colliders) {
    if (c.circle) C.addCircle(c.circle[0], c.circle[1], c.circle[2], c.y0, c.y1);
    else C.addPolyline(c.pts, c.y0, c.y1);
  }
  // ---- keep legacy scatter / greenery LiDAR crowns off the deck; plant the site's own trees (planters, beds, courtyard)
  ctx.siteKeepOut = ctx.siteKeepOut || [];
  for (const p of PLAN.keepOut) ctx.siteKeepOut.push(p);
  // the hosta bed along Dockser's north face (between the deck edge and the bench strip): the NEU campus-map blue-light
  // phone at (-119, 105.1) fell in this gap and stood in the bed; photos law1/law2 show no phone on the Dockser walk
  ctx.siteKeepOut.push([[-100.6, 94.2], [-128.5, 110.5], [-127.3, 112.9], [-97.2, 95.5]]);
  ctx.siteTrees = ctx.siteTrees || [];
  for (const t of PLAN.trees) ctx.siteTrees.push(t);
  // ---- labels
  const L = PLAN.labels;
  ctx.labels.add({ name: 'School of Law Plaza', zh: '法学院广场', x: L.plaza[0], z: L.plaza[1], kind: 'area', radius: 30,
    teleport: { x: L.plaza[0] - 8, z: L.plaza[1] + 8, y: Lv.deck, yaw: (20 * Math.PI) / 180 } });
  ctx.labels.add({ name: 'Law School clock tower', zh: '法学院钟塔', x: L.clock[0], z: L.clock[1], kind: 'landmark', radius: 10 });
  ctx.labels.add({ name: 'Stearns-Volpe walk', zh: '斯特恩斯-沃尔普步道', x: L.walk[0], z: L.walk[1], kind: 'area', radius: 10 });
  console.log('[b/westvillage/site-law-plaza]', 'deck pieces', PLAN.deck.length, 'stairs', PLAN.stairs.length, 'colliders', PLAN.colliders.length, 'trees', PLAN.trees.length);
}

function rampU0(r) {
  // r.o = P(u0, 0): recover u0 from the frame
  const F = PLAN.frame;
  return (r.o[0] - F.O[0]) * F.U[0] + (r.o[1] - F.O[1]) * F.U[1];
}
