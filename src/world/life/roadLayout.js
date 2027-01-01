// Per-road lane layout that mirrors the ground module's road planner (src/world/ground/plan.js), so vehicles drive
// inside the painted lanes and parked cars sit in the parking strip at the curb:
//  - dual carriageway detection (same-named oneway partner within W),
//  - curb calibration from OSM sidewalk centerlines (curb = sidewalk distance - 1.5),
//  - lane count / width rules used for the lane markings.
// All offsets are "right positive" relative to the OSM way's own point order (right normal of (dx,dz) is (-dz,dx)).

const VEH = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service',
  'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link', 'busway', 'road']);
const MAJOR = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link']);
const SIDEWALKED = new Set(['trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link']);
const DEFAULT_W = { motorway: 11, trunk: 14, primary: 14, secondary: 12, tertiary: 11, unclassified: 9, residential: 9, living_street: 6, service: 5, busway: 7, road: 8 };
const isOneway = (r) => r.oneway === 'yes' || r.oneway === '-1' || r.oneway === 'reversible' || r.t === 'motorway' || r.t === 'motorway_link';
const median = (a) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
// kerbs with no parking: side 'L'/'R' of the way's own direction. Leon St along Ryder Hall: the two-way way through the
// Ryder Lot entrance node; its left (east, Ryder) kerb has no parking (Mapillary 1879821776505056, 4693180977567359,
// 2930600660606347: ENTER/ONLY stencils, DO NOT ENTER sign, double yellow, empty kerb by the SW door and the island)
const NO_PARK = [{ name: 'Leon Street', near: [-163.7, 382.4], side: 'L' }];

class SegGrid {
  constructor(cell = 25) { this.cell = cell; this.map = new Map(); }
  add(a, b, item) {
    const c = this.cell, seg = { a, b, item };
    for (let x = Math.floor(Math.min(a[0], b[0]) / c); x <= Math.floor(Math.max(a[0], b[0]) / c); x++)
      for (let z = Math.floor(Math.min(a[1], b[1]) / c); z <= Math.floor(Math.max(a[1], b[1]) / c); z++) {
        const k = x * 100003 + z; let arr = this.map.get(k); if (!arr) this.map.set(k, (arr = [])); arr.push(seg);
      }
  }
  query(x, z, r, fn) {
    const c = this.cell, seen = new Set();
    for (let cx = Math.floor((x - r) / c); cx <= Math.floor((x + r) / c); cx++)
      for (let cz = Math.floor((z - r) / c); cz <= Math.floor((z + r) / c); cz++) {
        const arr = this.map.get(cx * 100003 + cz); if (!arr) continue;
        for (const s of arr) { if (seen.has(s)) continue; seen.add(s); fn(s); }
      }
  }
}
function segDist(p, a, b) {
  const ex = b[0] - a[0], ez = b[1] - a[1], L2 = ex * ex + ez * ez || 1e-9;
  let t = ((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / L2; t = Math.max(0, Math.min(1, t));
  const qx = a[0] + ex * t, qz = a[1] + ez * t;
  return { d: Math.hypot(p[0] - qx, p[1] - qz), qx, qz };
}
function sampleLine(pts, step) {
  const out = [];
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) continue;
    const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, n = Math.max(1, Math.round(L / step));
    for (let s = 0; s < n; s++) { const t = (s + 0.5) / n; out.push({ p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], dir: [dx, dz], rn: [-dz, dx] }); }
  }
  return out;
}
function cleanPts(pts) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) if (Math.hypot(pts[i][0] - out[out.length - 1][0], pts[i][1] - out[out.length - 1][1]) > 0.05) out.push(pts[i]);
  return out;
}

/** Returns Map(osmRoad -> layout {dual, left, right, cw, fwd:[offsets], bwd:[offsets] (physical, right-positive in way frame), park:[offsets]}) */
export function computeRoadLayouts(data) {
  const roads = [];
  for (const r of data.roads) {
    if (r.tunnel || !VEH.has(r.t) || r.p.length < 2) continue;
    const pts = cleanPts(r.p); if (pts.length < 2) continue;
    let W = r.w || DEFAULT_W[r.t] || 8;
    if (r.t === 'service') W = Math.min(Math.max(W, 3.5), 8);
    if (r.t === 'residential' || r.t === 'unclassified') W = Math.min(W, 16);
    roads.push({ src: r, pts, t: r.t, name: r.name || null, W, oneway: isOneway(r), major: MAJOR.has(r.t), dual: null, calL: null, calR: null });
  }
  const owGrid = new SegGrid(30), swGrid = new SegGrid(25);
  roads.forEach((rd, i) => { if (rd.oneway && rd.name) for (let k = 1; k < rd.pts.length; k++) owGrid.add(rd.pts[k - 1], rd.pts[k], i); });
  for (const s of data.roads) if (s.t === 'footway' && s.fw === 'sidewalk' && !s.tunnel) for (let k = 1; k < s.p.length; k++) swGrid.add(s.p[k - 1], s.p[k], s);

  roads.forEach((rd, i) => {
    if (!rd.oneway || !rd.name) return;
    const smp = sampleLine(rd.pts, 6), ds = [], sides = [];
    for (const s of smp) {
      let best = null;
      owGrid.query(s.p[0], s.p[1], rd.W, (seg) => {
        if (seg.item === i) return;
        const o = roads[seg.item]; if (o.name !== rd.name) return;
        const ex = seg.b[0] - seg.a[0], ez = seg.b[1] - seg.a[1], L = Math.hypot(ex, ez) || 1;
        if ((ex * s.dir[0] + ez * s.dir[1]) / L > -0.8) return;
        const q = segDist(s.p, seg.a, seg.b);
        if (q.d < 3 || q.d > rd.W * 0.95) return;
        if (!best || q.d < best.d) best = q;
      });
      if (best) { ds.push(best.d); sides.push(Math.sign((best.qx - s.p[0]) * s.rn[0] + (best.qz - s.p[1]) * s.rn[1])); }
    }
    if (smp.length && ds.length >= Math.max(1, smp.length * 0.4)) rd.dual = { sep: median(ds), side: sides.reduce((a, b) => a + b, 0) >= 0 ? 1 : -1 };
  });
  roads.forEach((rd) => {
    if (!SIDEWALKED.has(rd.t)) return;
    const smp = sampleLine(rd.pts, 5), dl = [], dr = [];
    const maxD = (rd.dual ? (rd.W - rd.dual.sep) / 2 : rd.W / 2) + 6;
    for (const s of smp) {
      let bl = null, br = null;
      swGrid.query(s.p[0], s.p[1], maxD, (seg) => {
        const ex = seg.b[0] - seg.a[0], ez = seg.b[1] - seg.a[1], L = Math.hypot(ex, ez) || 1;
        if (Math.abs((ex * s.dir[0] + ez * s.dir[1]) / L) < 0.92) return;
        const q = segDist(s.p, seg.a, seg.b);
        if (q.d < 2.6 || q.d > maxD) return;
        const side = (q.qx - s.p[0]) * s.rn[0] + (q.qz - s.p[1]) * s.rn[1];
        if (Math.abs(side) < q.d * 0.9) return;
        if (side > 0) { if (!br || q.d < br) br = q.d; } else if (!bl || q.d < bl) bl = q.d;
      });
      if (bl) dl.push(bl); if (br) dr.push(br);
    }
    if (smp.length) {
      if (dl.length >= smp.length * 0.35) rd.calL = median(dl);
      if (dr.length >= smp.length * 0.35) rd.calR = median(dr);
    }
  });

  const out = new Map();
  for (const rd of roads) {
    const W = rd.W, residential = rd.t === 'residential' || rd.t === 'unclassified';
    const L = { dual: !!rd.dual, left: W / 2, right: W / 2, cw: W, fwd: [], bwd: [], park: [] };
    const span = (a, b, n) => { const lw = (b - a) / n, r = []; for (let k = 0; k < n; k++) r.push(a + (k + 0.5) * lw); return r; };
    if (rd.dual) {
      const cw = Math.min(14, Math.max(6.5, W - rd.dual.sep));
      const inner = rd.dual.sep / 2 + 0.4;
      let outer = cw / 2;
      const cal = rd.dual.side > 0 ? rd.calL : rd.calR;
      if (cal) outer = Math.min(Math.max(cal - 1.5, cw / 2 - 2), cw / 2 + 3);
      if (rd.dual.side > 0) { L.right = inner; L.left = outer; } else { L.left = inner; L.right = outer; }
      L.cw = cw;
      const s = rd.dual.side, toward = s > 0 ? 1 : -1;
      const innerEdge = s > 0 ? -outer + cw : outer - cw, outerEdge = s > 0 ? -outer : outer;
      const park = cw >= 9.5 ? 2.4 : 0;
      const usable = cw - park - 0.5;
      const n = Math.max(1, Math.floor(usable / 3.1));
      const start = innerEdge - toward * 0.5, end = start - toward * usable;
      const lanes = span(Math.min(start, end), Math.max(start, end), n);
      if (park) L.park.push(outerEdge + toward * 1.2);
      if (rd.src.oneway === '-1') L.bwd = lanes; else L.fwd = lanes;
    } else {
      const fit = (cal) => (cal ? Math.min(Math.max(cal - 1.5, 2.6), W / 2 + 3) : W / 2);
      L.left = fit(rd.calL); L.right = fit(rd.calR);
      if (rd.t === 'service') { L.left = L.right = W / 2; }
      const cw = L.cw = L.left + L.right;
      if (!rd.oneway) {
        const c0 = (L.right - L.left) / 2;
        if (residential && cw < 10.5) {
          const parkBoth = cw >= 7.5;
          if (parkBoth) { L.park.push(L.right - 1.15, -L.left + 1.15); }
          const free = parkBoth ? cw / 2 - 2.3 : cw / 2;
          const o = Math.max(1.2, Math.min(1.9, free * 0.55));
          L.fwd = [c0 + o]; L.bwd = [c0 - o];
        } else {
          const park = cw >= 13 ? 2.4 : 0;
          const half = cw / 2 - park;
          const n = Math.max(1, Math.floor(half / 3.1));
          L.fwd = span(c0, c0 + half, n);
          L.bwd = span(c0 - half, c0, n);
          if (park) L.park.push(L.right - 1.2, -L.left + 1.2);
        }
      } else {
        const park = cw >= 11 ? 4.8 : cw >= 8.5 ? 2.4 : 0;
        const usable = cw - park;
        const n = Math.max(1, Math.floor(usable / 3.1));
        const start = -L.left + (park >= 4.8 ? 2.4 : 0);
        const lanes = span(start, start + usable, n);
        if (park >= 4.8) L.park.push(-L.left + 1.2);
        if (park) L.park.push(L.right - 1.2);
        if (rd.src.oneway === '-1') L.bwd = lanes; else L.fwd = lanes;
      }
    }
    for (const f of NO_PARK) {
      if (rd.name !== f.name || rd.oneway || !rd.pts.some((p) => Math.hypot(p[0] - f.near[0], p[1] - f.near[1]) < 1)) continue;
      L.park = L.park.filter((o) => (f.side === 'L' ? o > 0 : o < 0));
    }
    out.set(rd.src, L);
  }
  return out;
}
