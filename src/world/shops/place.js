// Storefront placement: pick a street-facing wall for each POI and split shared walls into slots.
// Pure logic (no THREE) so it can be tested in node.
import { pointInPoly, signedArea } from '../../core/util.js';

const VEHICLE = /^(primary|secondary|tertiary|residential|unclassified|trunk|living_street|service|pedestrian|primary_link|secondary_link|tertiary_link)$/;

function roadIndex(roads) {
  const CELL = 30, grid = new Map(), key = (a, b) => a * 100003 + b;
  for (const r of roads) {
    if (!VEHICLE.test(r.t) || r.tunnel) continue;
    for (let i = 1; i < r.p.length; i++) {
      const a = r.p[i - 1], c = r.p[i];
      const seg = { a, c, name: r.name || '', t: r.t, w: r.w || 8 };
      const x0 = Math.floor(Math.min(a[0], c[0]) / CELL), x1 = Math.floor(Math.max(a[0], c[0]) / CELL);
      const z0 = Math.floor(Math.min(a[1], c[1]) / CELL), z1 = Math.floor(Math.max(a[1], c[1]) / CELL);
      if ((x1 - x0) * (z1 - z0) > 400) continue;
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        const k = key(x, z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(seg);
      }
    }
  }
  return {
    /** nearest road segment to point within r: {d, name, t} */
    nearest(x, z, r = 25) {
      let best = null;
      for (let cx = Math.floor((x - r) / CELL); cx <= Math.floor((x + r) / CELL); cx++)
        for (let cz = Math.floor((z - r) / CELL); cz <= Math.floor((z + r) / CELL); cz++)
          for (const s of grid.get(key(cx, cz)) || []) {
            const ex = s.c[0] - s.a[0], ez = s.c[1] - s.a[1], L2 = ex * ex + ez * ez || 1e-9;
            let t = ((x - s.a[0]) * ex + (z - s.a[1]) * ez) / L2; t = Math.max(0, Math.min(1, t));
            const d = Math.hypot(x - s.a[0] - ex * t, z - s.a[1] - ez * t);
            if (d < r && (!best || d < best.d)) best = { d, name: s.name, t: s.t, w: s.w, edge: d - s.w / 2 };
          }
      return best;
    },
  };
}

const streetKey = (s) => (s || '').toLowerCase().replace(/\b(avenue|ave|street|st|road|rd|boulevard|blvd)\b\.?/g, '').replace(/[^a-z]/g, '');

export function createPlacer(ctx) {
  const fp = ctx.footprints;
  const roads = roadIndex(ctx.data.roads);
  const solid = (b) => !b.part && b.type !== 'roof' && (b.minh || 0) < 2.5 && b.h > 2.5;
  const insideOther = (x, z, self) => fp.near(x, z, 0).some((o) => o !== self && solid(o) && pointInPoly(x, z, o.p));
  const usable = (b) => solid(b) && (b.minh || 0) < 0.5 && !b.far && !ctx.isReplaced(b) && b.h >= 3.6;
  const wallCache = new Map();

  /** all usable street-facing walls near (x,z), scored for POI p */
  function candidates(p, maxDist = 25) {
    const out = [];
    const sk = streetKey(p.street);
    for (const b of fp.near(p.x, p.z, maxDist)) {
      if (!usable(b)) continue;
      const P = b.p, ccw = signedArea(P) > 0;
      for (let i = 0; i < P.length; i++) {
        const a = P[i], c = P[(i + 1) % P.length];
        const ex = c[0] - a[0], ez = c[1] - a[1], L = Math.hypot(ex, ez);
        if (L < 3.2) continue;
        let t = ((p.x - a[0]) * ex + (p.z - a[1]) * ez) / (L * L); t = Math.max(0, Math.min(1, t));
        const px = a[0] + ex * t, pz = a[1] + ez * t;
        const d = Math.hypot(p.x - px, p.z - pz);
        if (d > maxDist) continue;
        const wk = b.id + ':' + i;
        let w = wallCache.get(wk);
        if (!w) {
          let nx = ez / L, nz = -ex / L;
          if (ccw) { nx = -nx; nz = -nz; }
          const mx = a[0] + ex * 0.5, mz = a[1] + ez * 0.5;
          if (pointInPoly(mx + nx * 0.2, mz + nz * 0.2, P)) { nx = -nx; nz = -nz; }
          // blocked if the space in front (at several points along the wall) is inside another building
          let blocked = 0;
          for (const f of [0.2, 0.5, 0.8]) {
            const qx = a[0] + ex * f, qz = a[1] + ez * f;
            if (insideOther(qx + nx * 1.2, qz + nz * 1.2, b) || insideOther(qx + nx * 3.5, qz + nz * 3.5, b) || pointInPoly(qx + nx * 3, qz + nz * 3, P)) blocked++;
          }
          const road = roads.nearest(mx + nx * 6, mz + nz * 6, 30);
          w = { key: wk, b, i, a, c, len: L, nx, nz, angle: Math.atan2(nx, nz), ux: nz, uz: -nx, blocked: blocked >= 2, road };
          wallCache.set(wk, w);
        }
        if (w.blocked) continue;
        // facing away from the POI (POI outside the building, behind the wall) -> penalty
        const side = (p.x - px) * w.nx + (p.z - pz) * w.nz;
        let score = d;
        if (!w.road) score += 12; else if (w.road.d > 14) score += 6;
        if (w.road && /service/.test(w.road.t)) score += 3;
        if (sk && w.road && streetKey(w.road.name) === sk) score -= 5;
        if (side < -1 && !pointInPoly(p.x, p.z, P)) score += 6;
        out.push({ w, d, score, px, pz });
      }
    }
    out.sort((a, b) => a.score - b.score);
    return out;
  }

  /**
   * Place all storefront requests: items = [{p, st, width}], returns placed list
   * [{p, st, w (wall), s0, s1 (meters along wall U axis from wall.a), ...}] and `dropped`.
   */
  function place(items) {
    const groups = new Map();
    const pending = [];
    for (const it of items) {
      it.cands = candidates(it.p);
      // deep inside a big building (food court, mall) -> label only
      const host = fp.at(it.p.x, it.p.z);
      if (host && host.area == null) host.area = Math.abs(signedArea(host.p));
      if (!it.cands.length) { it.drop = 'nowall'; continue; }
      const best = it.cands[0];
      if (host && best.d > (host.area > 6000 ? 8 : 12.5)) { it.drop = 'indoor'; continue; }
      if (host && /northeastern/i.test(host.op || '') && best.d > 5) { it.drop = 'indoor-neu'; continue; }
      it.ci = 0;
      pending.push(it);
    }
    const dropped = items.filter((i) => i.drop);
    let queue = pending;
    for (let round = 0; round < 4 && queue.length; round++) {
      for (const it of queue) {
        const c = it.cands[it.ci];
        const g = groups.get(c.w.key) || { w: c.w, items: [] };
        groups.set(c.w.key, g);
        it.cur = c;
        g.items.push(it);
      }
      queue = [];
      for (const g of groups.values()) {
        const rejected = allocate(g);
        for (const it of rejected) {
          g.items.splice(g.items.indexOf(it), 1);
          it.ci++;
          while (it.ci < it.cands.length && it.cands[it.ci].score > it.cands[0].score + 14) it.ci = it.cands.length;
          if (it.ci < it.cands.length) queue.push(it); else { it.drop = 'nospace'; dropped.push(it); }
        }
      }
    }
    for (const it of queue) { it.drop = 'nospace'; dropped.push(it); }
    const placed = [];
    for (const g of groups.values()) for (const it of g.items) placed.push(it);
    return { placed, dropped };
  }

  // split one wall among its shops; returns items that did not fit
  function allocate(g) {
    const w = g.w;
    const sA = 0, sC = (w.c[0] - w.a[0]) * w.ux + (w.c[1] - w.a[1]) * w.uz;
    const wl = Math.abs(sC - sA);
    const margin = Math.min(0.45, wl * 0.05), gap = 0.35, minW = wl < 4 ? 2.3 : 2.6;
    const lo = Math.min(sA, sC) + margin, hi = Math.max(sA, sC) - margin;
    const avail = hi - lo;
    const its = g.items;
    for (const it of its) it.sc = (it.cur.px - w.a[0]) * w.ux + (it.cur.pz - w.a[1]) * w.uz;
    its.sort((a, b) => a.sc - b.sc);
    const rejected = [];
    let list = its.slice();
    while (list.length) {
      const tot = list.reduce((s, it) => s + it.width, 0) + gap * (list.length - 1);
      const k = Math.min(1, avail / tot);
      if (list.every((it) => it.width * k >= minW)) {
        for (const it of list) it.ww = it.width * k;
        break;
      }
      // drop the one farthest from its wall (worst fit)
      let worst = list[0];
      for (const it of list) if (it.cur.score > worst.cur.score) worst = it;
      list.splice(list.indexOf(worst), 1);
      rejected.push(worst);
    }
    if (!list.length) return rejected;
    // positions: clamp, sweep right, sweep left
    for (const it of list) it.c = Math.max(lo + it.ww / 2, Math.min(hi - it.ww / 2, it.sc));
    for (let i = 1; i < list.length; i++) list[i].c = Math.max(list[i].c, list[i - 1].c + (list[i - 1].ww + list[i].ww) / 2 + gap);
    const last = list[list.length - 1];
    last.c = Math.min(last.c, hi - last.ww / 2);
    for (let i = list.length - 2; i >= 0; i--) list[i].c = Math.min(list[i].c, list[i + 1].c - (list[i + 1].ww + list[i].ww) / 2 - gap);
    for (const it of list) { it.s0 = it.c - it.ww / 2; it.s1 = it.c + it.ww / 2; it.w = w; }
    return rejected;
  }

  return { candidates, place, roads };
}
