// Shared building recipes for campusSouth.
import { cleanPoly, offsetPoly, orient, nearestEdge } from './kit.js';
import { centroid } from '../../core/util.js';

/**
 * Standard tripartite building: base / body / top, belt courses, cornice, parapet, rooftop.
 * o: {h, facade, base:{h, facade, belt}, top:{h, facade}, belts:[y], beltKey, cornice:{key,out,h}, parapet:{h,key,cap},
 *     roof, mech:{seed,count,...}|false, collider, y0, holes}
 */
export function std(K, ctx, polyIn, o) {
  const poly = cleanPoly(polyIn, 0.25);
  const y0 = o.y0 || 0;
  const h = o.h;
  let y = y0;
  const vb = o.vBase ?? y0;
  if (o.base) {
    K.mass(poly, y, y0 + o.base.h, o.base.facade, null, { vBase: y, holes: o.holes, bay: o.base.bay, floor: o.base.floor });
    y = y0 + o.base.h;
    if (o.base.belt !== false) K.band(poly, y - 0.05, y + 0.45, o.base.belt || 'limestone', o.base.beltOut ?? 0.15);
  }
  const topH = o.top ? o.top.h : 0;
  K.mass(poly, y, h - topH, o.facade, o.top ? null : (o.roof ?? 'roof'), { vBase: o.base ? y : vb, holes: o.holes, bay: o.bay, floor: o.floor });
  if (o.top) {
    K.band(poly, h - topH - 0.1, h - topH + 0.35, o.top.belt || 'limestone', 0.12);
    K.mass(poly, h - topH, h, o.top.facade, o.roof ?? 'roof', { vBase: h - topH, holes: o.holes, bay: o.top.bay, floor: o.top.floor });
  }
  for (const by of o.belts || []) K.band(poly, by, by + 0.35, o.beltKey || 'limestone', 0.1);
  if (o.cornice) K.band(poly, h - (o.cornice.h ?? 0.7), h, o.cornice.key || 'limestone', o.cornice.out ?? 0.4);
  let top = h;
  if (o.parapet !== false) {
    const p = o.parapet || {};
    K.parapet(poly, h, p.h ?? 1.0, p.key || 'brickPlain', 0.3, p.cap === undefined ? 'limestone' : p.cap);
    top = h + (p.h ?? 1.0);
  }
  if (o.mech !== false) K.rooftop(poly, h, (o.mech && o.mech.seed) || Math.round(poly[0][0] * 7 + poly[0][1] * 13), o.mech || {});
  if (o.collider !== false) {
    ctx.colliders.addPolygon(polyIn, y0, top);
    for (const hole of o.holes || []) ctx.colliders.addPolygon(hole, y0, top);
  }
  return { poly, top };
}

/** entrance: canopy slab + 2 posts + glass doors panel, at wall nearest (x,z). */
export function entrance(K, poly, x, z, { w = 6, d = 3, y = 3.6, key = 'trimDark', posts = true, glass = true, sign = null, signs = null, signStyle = 'letters', signH = 0.5 } = {}) {
  const e = nearestEdge(cleanPoly(poly), x, z);
  const ang = Math.atan2(-e.tz, e.tx);
  const cx = e.px + e.nx * (d / 2), cz = e.pz + e.nz * (d / 2);
  K.box(w, 0.3, d, cx, y, cz, ang, key);
  if (posts) for (const s of [-1, 1]) K.box(0.18, y, 0.18, cx + e.tx * s * (w / 2 - 0.3) + e.nx * (d / 2 - 0.3), 0, cz + e.tz * s * (w / 2 - 0.3) + e.nz * (d / 2 - 0.3), ang, key);
  if (glass) K.box(w * 0.7, Math.min(3, y - 0.2), 0.08, e.px + e.nx * 0.06, 0, e.pz + e.nz * 0.06, ang, 'doorGlass');
  if (sign && signs) signs.onWall(sign, { ...e, px: e.px + e.nx * d, pz: e.pz + e.nz * d }, y + 0.15 + signH / 2 + 0.05, signH, signStyle, { off: 0.02 });
  return e;
}

/** label helper: update existing OSM label (same name) or add one */
export function label(ctx, { name, osmName, zh, poly, x, z, teleport, kind = 'landmark', priority = 2 }) {
  const existing = ctx.labels.list.find((l) => l.name === (osmName || name));
  if (existing) {
    existing.name = name; existing.zh = zh; existing.priority = priority; existing.kind = existing.kind === 'NEU' ? 'NEU' : kind;
    if (teleport) existing.teleport = teleport;
    if (poly) { existing.poly = poly; }
    existing.neu = true;
    return existing;
  }
  const c = poly ? centroid(poly) : [x, z];
  return ctx.labels.add({ name, zh, poly, x: x ?? c[0], z: z ?? c[1], kind, teleport, priority, neu: true });
}

export { cleanPoly, offsetPoly, orient, nearestEdge };
