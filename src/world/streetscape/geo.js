// Spatial queries used to place street furniture: roads (with estimated carriageway half-widths),
// footways / sidewalks / crossings, rails, junctions, and an occupancy grid of placed props.
import { polyLength } from '../../core/util.js';

export const VEH = new Set(['primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'trunk', 'primary_link',
  'secondary_link', 'trunk_link', 'tertiary_link', 'motorway', 'motorway_link', 'service', 'living_street']);
export const MAJOR = new Set(['primary', 'secondary', 'trunk', 'tertiary']);

/** Estimated half width of the asphalt carriageway (OSM `w` here is usually the whole right-of-way incl. sidewalks). */
export function carriageHW(r) {
  const w = r.w || 8;
  if (r.t === 'service') return Math.min(w / 2, 3);
  if (r.t.startsWith('motorway')) return Math.min(w / 2, 9);
  if (r.oneway === 'yes' && w > 16) return 5.4;   // split carriageway (Huntington Ave etc.)
  if (w <= 10) return w / 2;
  return w * 0.33;
}

class SegGrid {
  constructor(cell = 20) { this.cell = cell; this.map = new Map(); }
  key(a, b) { return a * 100003 + b; }
  add(seg) {
    const c = this.cell, pad = seg.pad || 0;
    const x0 = Math.floor((Math.min(seg.ax, seg.bx) - pad) / c), x1 = Math.floor((Math.max(seg.ax, seg.bx) + pad) / c);
    const z0 = Math.floor((Math.min(seg.az, seg.bz) - pad) / c), z1 = Math.floor((Math.max(seg.az, seg.bz) + pad) / c);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
      const k = this.key(i, j); let a = this.map.get(k); if (!a) this.map.set(k, (a = [])); a.push(seg);
    }
  }
  query(x, z, r, fn) {
    const c = this.cell, seen = new Set();
    for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++)
      for (let j = Math.floor((z - r) / c); j <= Math.floor((z + r) / c); j++) {
        const a = this.map.get(this.key(i, j)); if (!a) continue;
        for (const s of a) { if (seen.has(s)) continue; seen.add(s); fn(s); }
      }
  }
}

export function segDist(x, z, s) {
  const ex = s.bx - s.ax, ez = s.bz - s.az, L2 = ex * ex + ez * ez || 1e-9;
  let t = ((x - s.ax) * ex + (z - s.az) * ez) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const px = s.ax + ex * t, pz = s.az + ez * t;
  return { d: Math.hypot(x - px, z - pz), px, pz, t };
}
/** half width of a road segment on the side of point (x,z) (right = direction (-dz, dx)) */
function sideHW(x, z, s) {
  if (s.left === undefined) return s.hw;
  const ex = s.bx - s.ax, ez = s.bz - s.az;
  const side = (x - s.ax) * -ez + (z - s.az) * ex;
  return side > 0 ? s.right : s.left;
}

const DEFAULT_W = { motorway: 11, trunk: 14, primary: 14, secondary: 12, tertiary: 11, unclassified: 9, residential: 9, living_street: 6, service: 5 };
const SIDEWALKED = new Set(['trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link']);
const GMAJOR = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link']);
const med = (a) => { const s = a.slice().sort((p, q) => p - q); return s[Math.floor(s.length / 2)]; };

/** Mirrors the ground module's road-width logic (ground/plan.js) so props line up with the drawn curbs:
 *  r._left / r._right = carriageway edge offsets, r._swL / r._swR = sidewalk widths. */
function calibrateRoads(vehRoads, sidewalks) {
  const isOneway = (r) => r.oneway === 'yes' || r.oneway === '-1' || r.oneway === 'reversible' || r.t === 'motorway' || r.t === 'motorway_link';
  const ow = new SegGrid(30), sw = new SegGrid(25);
  for (const r of vehRoads) {
    let W = r.w || DEFAULT_W[r.t] || 8;
    if (r.t === 'service') W = Math.min(Math.max(W, 3.5), 8);
    if (r.t === 'residential' || r.t === 'unclassified') W = Math.min(W, 16);
    r._W = W; r._ow = isOneway(r);
    if (r._ow && r.name) for (let i = 1; i < r.p.length; i++) ow.add({ ax: r.p[i - 1][0], az: r.p[i - 1][1], bx: r.p[i][0], bz: r.p[i][1], r });
  }
  for (const s of sidewalks) for (let i = 1; i < s.p.length; i++) sw.add({ ax: s.p[i - 1][0], az: s.p[i - 1][1], bx: s.p[i][0], bz: s.p[i][1] });
  const sample = (pts, step, fn) => {
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1], b = pts[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) continue;
      const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, n = Math.max(1, Math.round(L / step));
      for (let q = 0; q < n; q++) { const t = (q + 0.5) / n; fn(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, dx, dz); }
    }
  };
  for (const r of vehRoads) {
    r._dual = null;
    if (!r._ow || !r.name) continue;
    const ds = [], sides = []; let n = 0;
    sample(r.p, 6, (x, z, dx, dz) => {
      n++;
      let best = null;
      ow.query(x, z, r._W, (s) => {
        if (s.r === r || s.r.name !== r.name) return;
        const ex = s.bx - s.ax, ez = s.bz - s.az, L = Math.hypot(ex, ez) || 1;
        if ((ex * dx + ez * dz) / L > -0.8) return;
        const q = segDist(x, z, s);
        if (q.d < 3 || q.d > r._W * 0.95) return;
        if (!best || q.d < best.d) best = q;
      });
      if (best) { ds.push(best.d); sides.push(Math.sign((best.px - x) * -dz + (best.pz - z) * dx)); }
    });
    if (n && ds.length >= Math.max(1, n * 0.4)) r._dual = { sep: med(ds), side: sides.reduce((a, b) => a + b, 0) >= 0 ? 1 : -1 };
  }
  for (const r of vehRoads) {
    let calL = null, calR = null;
    if (SIDEWALKED.has(r.t)) {
      const dl = [], dr = []; let n = 0;
      const maxD = (r._dual ? (r._W - r._dual.sep) / 2 : r._W / 2) + 6;
      sample(r.p, 5, (x, z, dx, dz) => {
        n++;
        let bl = null, br = null;
        sw.query(x, z, maxD, (s) => {
          const ex = s.bx - s.ax, ez = s.bz - s.az, L = Math.hypot(ex, ez) || 1;
          if (Math.abs((ex * dx + ez * dz) / L) < 0.92) return;
          const q = segDist(x, z, s);
          if (q.d < 2.6 || q.d > maxD) return;
          const side = (q.px - x) * -dz + (q.pz - z) * dx;
          if (Math.abs(side) < q.d * 0.9) return;
          if (side > 0) { if (!br || q.d < br) br = q.d; } else if (!bl || q.d < bl) bl = q.d;
        });
        if (bl) dl.push(bl); if (br) dr.push(br);
      });
      if (n) { if (dl.length >= n * 0.35) calL = med(dl); if (dr.length >= n * 0.35) calR = med(dr); }
    }
    const W = r._W, swDefault = GMAJOR.has(r.t) ? 3.6 : 2.8;
    if (r._dual) {
      const cw = Math.min(14, Math.max(6.5, W - r._dual.sep));
      const inner = r._dual.sep / 2 + 0.4;
      const cal = r._dual.side > 0 ? calL : calR;
      let outer = cw / 2;
      if (cal) outer = Math.min(Math.max(cal - 1.5, cw / 2 - 2), cw / 2 + 3);
      const swo = cal ? Math.max(swDefault, cal + 1.6 - outer) : swDefault;
      if (r._dual.side > 0) { r._right = inner; r._left = outer; r._swL = swo; r._swR = 0; }
      else { r._left = inner; r._right = outer; r._swR = swo; r._swL = 0; }
    } else {
      const fit = (cal) => (cal ? Math.min(Math.max(cal - 1.5, 2.6), W / 2 + 3) : W / 2);
      r._left = fit(calL); r._right = fit(calR);
      if (r.t === 'service') r._left = r._right = W / 2;
      r._swL = calL ? Math.max(swDefault, calL + 1.6 - r._left) : swDefault;
      r._swR = calR ? Math.max(swDefault, calR + 1.6 - r._right) : swDefault;
    }
    if (!SIDEWALKED.has(r.t)) r._swL = r._swR = 0;
    r._swL = Math.min(r._swL, 7); r._swR = Math.min(r._swR, 7);
  }
}

/** Take the curb offsets the ground module actually drew (ctx.ground.roads, incl. WIDTH_FIX / CURB_FIX) so props follow the
 *  drawn curbs. Matched by source road (g.src) when exported, else by name + rounded endpoints. Sets r._g; r._var when
 *  g.leftAt / g.rightAt vary along the road. Returns the number of matched roads. */
function applyGroundCurbs(vehRoads, G) {
  if (!G || !Array.isArray(G.roads)) return 0;
  const ek = (p) => Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2);
  const key = (name, pts) => (name || null) + '|' + ek(pts[0]) + '|' + ek(pts[pts.length - 1]);
  const bySrc = new Map(), byKey = new Map();
  for (const g of G.roads) {
    if (!g.pts || g.pts.length < 2) continue;
    if (g.src) bySrc.set(g.src, g);
    byKey.set(key(g.name, g.pts), g);
  }
  const varies = (a, c) => Array.isArray(a) && a.length && a.some((v) => Math.abs(v - c) > 0.05);
  let n = 0;
  for (const r of vehRoads) {
    const g = bySrc.get(r) || byKey.get(key(r.name, r.p));
    if (!g || !(g.left > 0) || !(g.right > 0)) continue;
    n++;
    r._g = g; r._left = g.left; r._right = g.right;
    if (g.swL !== undefined) r._swL = g.swL;
    if (g.swR !== undefined) r._swR = g.swR;
    r._var = (varies(g.leftAt, g.left) || varies(g.rightAt, g.right)) && g.leftAt.length === g.pts.length && g.rightAt.length === g.pts.length;
  }
  return n;
}

/** Carriageway edge offset of road r on `side` (+1 right, -1 left) near (x,z): per-vertex when the ground curb varies. */
export function edgeAt(r, x, z, side) {
  if (!r._var) return side > 0 ? r._right : r._left;
  const g = r._g, arr = side > 0 ? g.rightAt : g.leftAt;
  let best = Infinity, off = side > 0 ? r._right : r._left;
  for (let i = 1; i < g.pts.length; i++) {
    const q = segDist(x, z, { ax: g.pts[i - 1][0], az: g.pts[i - 1][1], bx: g.pts[i][0], bz: g.pts[i][1] });
    if (q.d < best) { best = q.d; off = arr[i - 1] + (arr[i] - arr[i - 1]) * q.t; }
  }
  return off;
}

export function createGeo(ctx) {
  const data = ctx.data;
  const roads = new SegGrid(20), foot = new SegGrid(20), rails = new SegGrid(25), areasG = new SegGrid(50);
  const vehRoads = [], sidewalks = [], crossings = [], paths = [];
  for (const r of data.roads) {
    if (r.tunnel || (r.layer && r.layer < 0)) continue;
    if (r.p.length < 2) continue;
    if (VEH.has(r.t)) vehRoads.push(r);
    else if (['footway', 'pedestrian', 'path', 'cycleway', 'steps'].includes(r.t)) {
      const kind = r.fw === 'sidewalk' ? 'sidewalk' : r.fw === 'crossing' ? 'crossing' : r.t === 'steps' ? 'steps' : r.t === 'cycleway' ? 'cycle' : 'path';
      if (kind === 'sidewalk') sidewalks.push(r); else if (kind === 'crossing') crossings.push(r); else if (kind !== 'cycle') paths.push(r);
      r._kind = kind;
      for (let i = 1; i < r.p.length; i++) foot.add({ ax: r.p[i - 1][0], az: r.p[i - 1][1], bx: r.p[i][0], bz: r.p[i][1], r, kind, hw: Math.max(0.9, Math.min(r.w || 2.2, 6) / 2) });
    }
  }
  calibrateRoads(vehRoads, sidewalks);
  const nGround = applyGroundCurbs(vehRoads, ctx.ground);
  for (const r of vehRoads) {
    if (!r._var) {
      const hw = Math.max(r._left, r._right); r._hw = hw;
      for (let i = 1; i < r.p.length; i++) roads.add({ ax: r.p[i - 1][0], az: r.p[i - 1][1], bx: r.p[i][0], bz: r.p[i][1], hw, left: r._left, right: r._right, r, pad: hw + 1 });
      continue;
    }
    // per-vertex curb (ground CURB_FIX): segments follow the ground's densified centreline
    const g = r._g; let hwMax = 0;
    for (let i = 1; i < g.pts.length; i++) {
      const left = (g.leftAt[i - 1] + g.leftAt[i]) / 2, right = (g.rightAt[i - 1] + g.rightAt[i]) / 2, hw = Math.max(left, right);
      hwMax = Math.max(hwMax, hw);
      roads.add({ ax: g.pts[i - 1][0], az: g.pts[i - 1][1], bx: g.pts[i][0], bz: g.pts[i][1], hw, left, right, r, pad: hw + 1 });
    }
    r._hw = hwMax;
  }
  if (ctx.ground) console.log(`[streetscape/geo] curbs from ctx.ground: ${nGround}/${vehRoads.length} roads, ${vehRoads.filter((r) => r._var).length} with per-vertex offsets`);
  for (const r of data.rails) {
    if (r.tunnel || r.t === 'platform') continue;
    for (let i = 1; i < r.p.length; i++) rails.add({ ax: r.p[i - 1][0], az: r.p[i - 1][1], bx: r.p[i][0], bz: r.p[i][1], r });
  }

  // junctions: vertices shared by >= 2 vehicle roads (non-service), keyed by rounded coords
  const vmap = new Map();
  for (const r of vehRoads) {
    r.p.forEach((p, i) => {
      const k = Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10);
      let e = vmap.get(k); if (!e) vmap.set(k, (e = { x: p[0], z: p[1], roads: [] }));
      e.roads.push({ r, i, end: i === 0 || i === r.p.length - 1 });
    });
  }
  const junctions = [];
  const jGrid = new SegGrid(30);
  for (const e of vmap.values()) {
    const set = new Set(e.roads.map((o) => o.r));
    if (set.size < 2) continue;
    // a vertex where only two pieces of the same street continue is not a junction
    const names = new Set(e.roads.map((o) => (o.r.name || o.r.t + o.r.p[0][0])));
    const nonService = e.roads.filter((o) => o.r.t !== 'service');
    if (names.size < 2) continue;
    e.major = nonService.length >= 2;
    e.hw = Math.max(...e.roads.map((o) => o.r._hw));
    junctions.push(e);
    jGrid.add({ ax: e.x, az: e.z, bx: e.x, bz: e.z, j: e });
  }

  // areas index (parks, grass, parking, pitches, water, ...)
  const areas = data.areas.map((a) => {
    let minX = 1e9, minZ = 1e9, maxX = -1e9, maxZ = -1e9;
    for (const [x, z] of a.p) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
    return { a, k: a.k, bb: { minX, minZ, maxX, maxZ } };
  });
  for (const A of areas) areasG.add({ ax: A.bb.minX, az: A.bb.minZ, bx: A.bb.maxX, bz: A.bb.maxZ, A });

  function pip(x, z, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  }
  function areasAt(x, z) {
    const out = [];
    areasG.query(x, z, 0, (s) => {
      const b = s.A.bb; if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) return;
      if (pip(x, z, s.A.a.p) && !(s.A.a.holes || []).some((h) => pip(x, z, h))) out.push(s.A.a);
    });
    return out;
  }

  /** nearest vehicle road: {d, excess (= d - hw), s, r, px, pz} */
  function nearestRoad(x, z, maxR = 30, filter = null) {
    let best = null;
    roads.query(x, z, maxR, (s) => {
      if (filter && !filter(s.r)) return;
      const q = segDist(x, z, s);
      const ex = q.d - sideHW(x, z, s);
      if (q.d <= maxR + s.hw && (!best || ex < best.excess)) best = { d: q.d, excess: ex, s, r: s.r, px: q.px, pz: q.pz, hw: q.d - ex };
    });
    return best;
  }
  /** min clearance to any carriageway edge (negative = on the road). Service roads optional. */
  function roadClear(x, z, { service = true, onlyService = false } = {}) {
    let m = 1e9;
    roads.query(x, z, 12, (s) => {
      if (!service && s.r.t === 'service') return;
      if (onlyService && s.r.t !== 'service') return;
      const q = segDist(x, z, s); const e = q.d - sideHW(x, z, s); if (e < m) m = e;
    });
    return m;
  }
  function footClear(x, z, kinds, r = 10) {
    let m = 1e9;
    foot.query(x, z, r, (s) => {
      if (kinds && !kinds.includes(s.kind)) return;
      const q = segDist(x, z, s); const e = q.d - s.hw; if (e < m) m = e;
    });
    return m;
  }
  function nearestFoot(x, z, kinds, maxR = 10) {
    let best = null;
    foot.query(x, z, maxR, (s) => {
      if (kinds && !kinds.includes(s.kind)) return;
      const q = segDist(x, z, s);
      if (q.d <= maxR && (!best || q.d < best.d)) best = { d: q.d, s, px: q.px, pz: q.pz };
    });
    return best;
  }
  function railClear(x, z) {
    let m = 1e9;
    rails.query(x, z, 10, (s) => { const q = segDist(x, z, s); if (q.d < m) m = q.d; });
    return m;
  }
  function junctionDist(x, z, majorOnly = false) {
    let m = 1e9, jj = null;
    jGrid.query(x, z, 40, (s) => { if (majorOnly && !s.j.major) return; const d = Math.hypot(x - s.j.x, z - s.j.z) - s.j.hw; if (d < m) { m = d; jj = s.j; } });
    return { d: m, j: jj };
  }
  function inBuilding(x, z, pad = 0) {
    if (ctx.footprints.at(x, z)) return true;
    if (pad > 0) { const w = ctx.footprints.nearestWall(x, z, pad); if (w) return true; }
    return false;
  }

  // occupancy of placed props
  const occ = new SegGrid(10);
  function free(x, z, r) {
    let ok = true;
    occ.query(x, z, r + 3, (s) => { if (ok && Math.hypot(x - s.ax, z - s.az) < r + s.r) ok = false; });
    return ok;
  }
  function occupy(x, z, r) { occ.add({ ax: x, az: z, bx: x, bz: z, r }); }

  return { vehRoads, sidewalks, crossings, paths, junctions, areas, areasAt, nearestRoad, roadClear, footClear, nearestFoot, railClear, junctionDist, inBuilding, free, occupy, polyLength, pip, edgeAt };
}

/** Walk a polyline every `step` meters (with jitter); calls fn(x, z, ux, uz, along). */
export function walkLine(pts, step, rand, fn, { start = null, jitter = 0.25 } = {}) {
  let d = start == null ? rand() * step : start;
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const ax = pts[i - 1][0], az = pts[i - 1][1], dx = pts[i][0] - ax, dz = pts[i][1] - az;
    const L = Math.hypot(dx, dz); if (L < 1e-6) continue;
    const ux = dx / L, uz = dz / L;
    while (d <= acc + L) {
      const t = d - acc;
      fn(ax + ux * t, az + uz * t, ux, uz, d);
      d += step * (1 + (rand() * 2 - 1) * jitter);
    }
    acc += L;
  }
}
