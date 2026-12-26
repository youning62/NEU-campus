// Sunken stairwells / forecourts below grade (research/buildings/blackman-auditorium/pitlib.py writes the plans):
// cut the ground (ctx.pits.add, stencil) and register the floor / stairs below grade (ctx.walkable.addPit).
// The interior meshes come from Blender (objects pit_*), colliders are in the plan's coll list.
//   {mask: [[x,z]...], walk: [{kind:'pit', poly, y, base?} | {kind:'pitstair', poly, o, a, rise, run, depth}
//                               | {kind:'pitfan', poly, c, r0, tread, rise, depth}]}
export function sunkenPits(ctx, list = []) {
  for (const p of list) {
    if (ctx.pits) ctx.pits.add(p.mask);
    if (!ctx.walkable.addPit) continue;
    for (const w of p.walk) {
      const b = w.base || 0;         // ring QA: stairwells inside the sunken ring are relative to its floor
      if (w.kind === 'pit') { ctx.walkable.addPit(w.poly, b + w.y); continue; }
      // treads every run (or radial tread) metres from the top edge, each one rise lower, down to -depth
      const step = (d) => b - Math.min(w.depth, Math.ceil(Math.max(0, d) / (w.run || w.tread)) * w.rise);
      if (w.kind === 'pitstair') {
        const [ox, oz] = w.o, [ax, az] = w.a;
        ctx.walkable.addPit(w.poly, (x, z) => step((x - ox) * ax + (z - oz) * az));
      } else if (w.kind === 'pitfan') {
        const [cx, cz] = w.c;
        ctx.walkable.addPit(w.poly, (x, z) => step(Math.hypot(x - cx, z - cz) - w.r0));
      }
    }
  }
}
