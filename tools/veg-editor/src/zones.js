// 地形/区域画笔: editable ground zones (asphalt road, red brick, green zone, building) in the game world frame.
// Zones are polygons [[x, z], ...] in metres, rounded to 0.01 and wound counter-clockwise seen from above
// (signed shoelace sum over (x, z) < 0, i.e. the right-hand normal points +Y). Shapes keep their construction data:
// rect -> rect {x0,z0,x1,z1}; circle -> center + radius (48-gon); road -> centerline + width (+ join, cap).
import { CAMPUS } from './campus.js';

export const ZONE_TYPES = {
  asphalt_road: { label: '沥青道路', fill: 'rgba(58,60,64,0.72)', stroke: 'rgba(25,25,28,0.95)', fill3d: '#4a4c4f', layer: 'roads', width: 7 },
  red_brick: { label: '红砖铺装', fill: 'rgba(158,60,44,0.62)', stroke: 'rgba(110,32,22,0.95)', fill3d: '#8b4a3a', layer: 'roads', width: 3 },
  green_zone: { label: '绿化带（草坪/花坛）', fill: 'rgba(76,160,64,0.45)', stroke: 'rgba(36,108,32,0.95)', fill3d: '#56683b', layer: 'green', width: 2 },
  building: { label: '建筑（避让）', fill: 'rgba(104,120,142,0.5)', stroke: 'rgba(55,68,88,0.95)', fill3d: '#706d68', layer: 'roads', width: 4 },
};
export const ZONE_ORDER = ['asphalt_road', 'red_brick', 'green_zone', 'building'];
export const SHAPE_LABEL = { polygon: '多边形', rect: '矩形', circle: '圆形', road: '道路（中心线+宽度）' };
export const CIRCLE_SEGS = 48;

// ------------------------------------------------------------------ geometry
export const r2 = (v) => Math.round(v * 100) / 100;
export function signedArea(p) { let s = 0; for (let i = 0, n = p.length; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
export const polyArea = (p) => Math.abs(signedArea(p));
/** counter-clockwise seen from above (+Y normal) == negative signed area in (x, z) */
export const ccw = (p) => (signedArea(p) > 0 ? p.slice().reverse() : p);
export function bboxOf(p) { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, z] of p) { if (x < a) a = x; if (z < b) b = z; if (x > c) c = x; if (z > d) d = z; } return { minX: a, minZ: b, maxX: c, maxZ: d, w: c - a, h: d - b }; }
export function pip(p, x, z) {
  let ins = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const xi = p[i][0], zi = p[i][1], xj = p[j][0], zj = p[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}
export function segProj(p, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1e-12;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2));
  const q = [a[0] + dx * t, a[1] + dz * t];
  return { t, q, d: Math.hypot(p[0] - q[0], p[1] - q[1]) };
}
export const polyLength = (pts) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
export function circlePoly(c, r, n = CIRCLE_SEGS) { const p = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; p.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]); } return p; }
export function dpSimplify(pts, tol, closed) {
  if (pts.length <= (closed ? 4 : 2)) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let md = -1, mi = -1;
    for (let i = a + 1; i < b; i++) { const d = segProj(pts[i], pts[a], pts[b]).d; if (d > md) { md = d; mi = i; } }
    if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  const out = pts.filter((_, i) => keep[i]);
  return closed && out.length < 3 ? pts : out;
}

/** offset polygon of a centreline: join 'miter' (bevel past 4x half width) | 'round'; cap 'butt' | 'square' */
export function roadPolygon(cl, width, join = 'miter', cap = 'butt') {
  const pts = cl.filter((p, i) => i === 0 || Math.hypot(p[0] - cl[i - 1][0], p[1] - cl[i - 1][1]) > 1e-6);
  if (pts.length < 2) return [];
  const hw = width / 2, n = pts.length;
  const dir = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return [dx / L, dz / L]; };
  const nrm = (d) => [-d[1], d[0]];
  const P = pts.map((p) => p.slice());
  if (cap === 'square') {
    const d0 = dir(P[0], P[1]), d1 = dir(P[n - 2], P[n - 1]);
    P[0] = [P[0][0] - d0[0] * hw, P[0][1] - d0[1] * hw]; P[n - 1] = [P[n - 1][0] + d1[0] * hw, P[n - 1][1] + d1[1] * hw];
  }
  const sides = { 1: [], [-1]: [] };
  for (let i = 0; i < n; i++) {
    const p = P[i];
    if (i === 0 || i === n - 1) {
      const nn = nrm(i === 0 ? dir(P[0], P[1]) : dir(P[n - 2], P[n - 1]));
      for (const s of [1, -1]) sides[s].push([p[0] + nn[0] * hw * s, p[1] + nn[1] * hw * s]);
      continue;
    }
    const d0 = dir(P[i - 1], p), d1 = dir(p, P[i + 1]), n0 = nrm(d0), n1 = nrm(d1);
    const turn = d0[0] * d1[1] - d0[1] * d1[0]; // > 0: turning towards +n (that side is inner)
    let m = [n0[0] + n1[0], n0[1] + n1[1]]; const ml = Math.hypot(m[0], m[1]);
    m = ml < 1e-6 ? n0 : [m[0] / ml, m[1] / ml];
    const cosHalf = Math.max(0.05, m[0] * n0[0] + m[1] * n0[1]);
    const mlen = hw / cosHalf;
    for (const s of [1, -1]) {
      const inner = Math.abs(turn) > 1e-9 && (turn > 0) === (s > 0);
      if (Math.abs(turn) < 1e-9 || inner) { const L = Math.min(mlen, hw * 4); sides[s].push([p[0] + m[0] * L * s, p[1] + m[1] * L * s]); continue; }
      if (join === 'round') {
        const a0 = Math.atan2(n0[1] * s, n0[0] * s); let a1 = Math.atan2(n1[1] * s, n1[0] * s);
        let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        const steps = Math.max(1, Math.ceil(Math.abs(da) / (Math.PI / 12)));
        for (let k = 0; k <= steps; k++) { const a = a0 + (da * k) / steps; sides[s].push([p[0] + Math.cos(a) * hw, p[1] + Math.sin(a) * hw]); }
      } else if (mlen <= hw * 4) sides[s].push([p[0] + m[0] * mlen * s, p[1] + m[1] * mlen * s]);
      else { sides[s].push([p[0] + n0[0] * hw * s, p[1] + n0[1] * hw * s], [p[0] + n1[0] * hw * s, p[1] + n1[1] * hw * s]); }
    }
  }
  return sides[1].concat(sides[-1].reverse());
}

// ------------------------------------------------------------------ zone objects
let zoneSeq = 1;
export const setZoneSeq = (n) => { zoneSeq = Math.max(zoneSeq, n); };
export const newZoneId = () => 'zone_' + String(zoneSeq++).padStart(3, '0');
const rp = (p) => [r2(p[0]), r2(p[1])];

/** recompute polygon from construction data, round to 0.01, wind CCW; drop caches */
export function rebuildZone(z) {
  if (z.shape === 'road') { z.centerline = z.centerline.map(rp); z.width = r2(z.width); z.polygon = roadPolygon(z.centerline, z.width, z.join, z.cap); }
  else if (z.shape === 'circle') { z.center = rp(z.center); z.radius = r2(z.radius); z.polygon = circlePoly(z.center, z.radius); }
  else if (z.shape === 'rect') { const R = z.rect; z.polygon = [[R.x0, R.z0], [R.x1, R.z0], [R.x1, R.z1], [R.x0, R.z1]]; }
  z.polygon = ccw(z.polygon.map(rp));
  return touchZone(z);
}
export function touchZone(z) { z._path = null; z._bb = bboxOf(z.polygon); z.areaSqMeters = r2(polyArea(z.polygon)); return z; }
export function makeZone(type, shape, data, extra = {}) {
  const z = { id: extra.id || newZoneId(), type, label: extra.label || '', layerOrder: extra.layerOrder ?? 0, shape, ...data, source: extra.source || 'user' };
  if (extra.surface) z.surface = extra.surface;
  return rebuildZone(z);
}
/** plain JSON clone (without caches) */
export function cloneZone(z) { const o = {}; for (const k in z) if (k[0] !== '_') o[k] = typeof z[k] === 'object' && z[k] !== null ? JSON.parse(JSON.stringify(z[k])) : z[k]; return o; }
export function toPolygonShape(z) { if (z.shape === 'polygon') return; delete z.rect; delete z.center; delete z.radius; delete z.centerline; delete z.width; delete z.join; delete z.cap; z.shape = 'polygon'; }

export function zoneInfo(z) {
  const bb = z._bb || bboxOf(z.polygon);
  const info = { area: z.areaSqMeters, w: bb.w, h: bb.h, n: z.polygon.length };
  if (z.shape === 'road') { info.length = polyLength(z.centerline); info.width = z.width; }
  if (z.shape === 'circle') info.radius = z.radius;
  return info;
}

/** topmost zone (highest layerOrder) containing (x, z) */
export function zoneAt(sorted, x, z, filter = null) {
  for (let i = sorted.length - 1; i >= 0; i--) {
    const q = sorted[i], b = q._bb || (q._bb = bboxOf(q.polygon));
    if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) continue;
    if (filter && !filter(q)) continue;
    if (pip(q.polygon, x, z)) return q;
  }
  return null;
}

// ------------------------------------------------------------------ prefill from the baked game extract
// surface classes follow the game's ground-surface pass (src/world/lib/surfMap.js: brick, asphalt, concrete, lawn, mulch,
// granite, flagstone, gravel ...); OSM surface tags are mapped onto them and kept in zone.surface.
const SURF_CLASS = { asphalt: 'asphalt', concrete: 'concrete', 'concrete:plates': 'concrete', paving_stones: 'brick', brick: 'brick', bricks: 'brick', sett: 'granite', unhewn_cobblestone: 'granite', paved: 'concrete', gravel: 'gravel', fine_gravel: 'gravel', grass: 'lawn', turf: 'lawn' };
export function prefillZones(bounds = null) {
  const inB = (pts) => !bounds || pts.some(([x, z]) => x >= bounds.x0 && x <= bounds.x1 && z >= bounds.z0 && z <= bounds.z1);
  const out = []; const o = { green: 100, plaza: 1000, parking: 1500, path: 2000, road: 3000, bld: 5000 };
  const add = (type, shape, data, order, surface, label) => { const z = makeZone(type, shape, data, { layerOrder: order, source: 'game', surface, label }); if (z.polygon.length >= 3 && z.areaSqMeters > 0.5) out.push(z); };
  const simp = (p) => dpSimplify(p, 0.2, true);
  for (const k of ['lawn', 'bed', 'wood']) for (const a of CAMPUS.areas[k]) if (inB(a.p)) add('green_zone', 'polygon', { polygon: simp(a.p) }, o.green++, k === 'bed' ? 'mulch' : 'lawn');
  for (const a of CAMPUS.areas.plaza) if (inB(a.p)) { const sc = SURF_CLASS[a.surf] || 'brick'; add(sc === 'asphalt' ? 'asphalt_road' : 'red_brick', 'polygon', { polygon: simp(a.p) }, o.plaza++, sc); }
  for (const a of CAMPUS.areas.parking) if (inB(a.p)) add('asphalt_road', 'polygon', { polygon: simp(a.p) }, o.parking++, 'asphalt');
  for (const r of CAMPUS.paths) if (inB(r.p)) {
    const sc = SURF_CLASS[r.surf] || 'concrete';
    add(sc === 'asphalt' ? 'asphalt_road' : 'red_brick', 'road', { centerline: dpSimplify(r.p, 0.2, false), width: Math.max(1.2, r.w), join: 'round', cap: 'butt' }, o.path++, sc);
  }
  for (const r of CAMPUS.roads) if (inB(r.p)) add('asphalt_road', 'road', { centerline: dpSimplify(r.p, 0.2, false), width: r.w, join: 'round', cap: 'square' }, o.road++, 'asphalt');
  for (const b of CAMPUS.buildings) if (inB(b.p)) add('building', 'polygon', { polygon: simp(b.p) }, o.bld++, undefined, b.name || '');
  return out;
}

// ------------------------------------------------------------------ rendering helpers
let hatch = null;
function hatchPattern(ctx) {
  if (hatch) return hatch;
  const c = document.createElement('canvas'); c.width = c.height = 10;
  const g = c.getContext('2d'); g.strokeStyle = 'rgba(40,52,70,0.55)'; g.lineWidth = 1.3;
  g.beginPath(); g.moveTo(-2, 12); g.lineTo(12, -2); g.moveTo(-2, 2); g.lineTo(2, -2); g.moveTo(8, 12); g.lineTo(12, 8); g.stroke();
  hatch = ctx.createPattern(c, 'repeat');
  return hatch;
}
export function zonePath(z) {
  if (z._path) return z._path;
  const P = new Path2D(), p = z.polygon;
  P.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) P.lineTo(p[i][0], p[i][1]); P.closePath();
  return (z._path = P);
}
/** draw zones (ascending layerOrder) into a ctx with world transform; s = px per metre (CSS) */
export function drawZones(ctx, sorted, s, layers, view = null, flat3d = false) {
  for (const z of sorted) {
    const T = ZONE_TYPES[z.type]; if (!T) continue;
    if (layers && !layers[T.layer === 'green' ? 'zoneGreen' : 'zoneRoads']) continue;
    if (view) { const b = z._bb; if (b.maxX < view.x0 || b.minX > view.x1 || b.maxZ < view.z0 || b.minZ > view.z1) continue; }
    const P = zonePath(z);
    if (flat3d) { ctx.fillStyle = T.fill3d; ctx.fill(P); continue; }
    ctx.fillStyle = T.fill; ctx.fill(P);
    if (z.type === 'building') { const h = hatchPattern(ctx); h.setTransform(new DOMMatrix().scale(1 / s)); ctx.fillStyle = h; ctx.fill(P); }
    if (s > 0.45) { ctx.strokeStyle = T.stroke; ctx.lineWidth = 1 / s; ctx.stroke(P); }
  }
}

// ------------------------------------------------------------------ interactive editor
export class ZoneEditor {
  constructor(app) {
    this.app = app; this.tool = 'select'; this.type = 'red_brick';
    this.draft = null; this.drag = null; this.selId = null; this.selVertex = null; this.cursor = null;
    this.snapVertex = true; this.snapGrid = false; this.width = 3; this.join = 'miter';
    this.lastClick = { t: 0, x: 0, y: 0 };
  }
  get state() { return this.app.state; }
  get sel() { return this.selId ? this.state.zones.find((z) => z.id === this.selId) || null : null; }
  scale() { return this.app.map.view.scale; }
  setTool(t) { this.finishDraft(false); this.tool = t; this.app.map.dirty = true; }
  select(id, vtx = null) { this.selId = id; this.selVertex = vtx; this.app.onZoneSelect(this.sel); this.app.map.dirty = true; }

  /** snap a world point: to existing vertices (10 px), else to the 0.5 m grid */
  snap(w, exclude = null) {
    let p = [w.x, w.z];
    if (this.snapVertex) {
      const tol = 10 / this.scale(); let best = null, bd = tol;
      for (const z of this.state.zones) {
        const b = z._bb; if (p[0] < b.minX - tol || p[0] > b.maxX + tol || p[1] < b.minZ - tol || p[1] > b.maxZ + tol) continue;
        const pts = z.shape === 'road' ? z.centerline.concat(z.polygon) : z.polygon;
        pts.forEach((q, i) => { if (exclude && exclude.id === z.id && (exclude.idx === i || exclude.all)) return; const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; best = q; } });
      }
      if (this.draft?.pts) for (const q of this.draft.pts) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; best = q; } }
      if (best) { this.snapped = best; return [best[0], best[1]]; }
    }
    this.snapped = null;
    if (this.snapGrid) p = [Math.round(p[0] * 2) / 2, Math.round(p[1] * 2) / 2];
    return p;
  }
  handles(z) {
    if (z.shape === 'road') return z.centerline;
    if (z.shape === 'circle') return [z.center, [z.center[0] + z.radius, z.center[1]]];
    return z.polygon;
  }
  hitHandle(z, sx, sy) {
    const hs = this.handles(z); let best = -1, bd = 8;
    hs.forEach((q, i) => { const s = this.app.map.toScreen(q[0], q[1]); const d = Math.hypot(s.x - sx, s.y - sy); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  hitEdge(z, w) {
    if (z.shape === 'circle') return null;
    const pts = z.shape === 'road' ? z.centerline : z.polygon, n = pts.length, closed = z.shape !== 'road';
    let best = null; const tol = 7 / this.scale();
    for (let i = 0; i < (closed ? n : n - 1); i++) { const pr = segProj([w.x, w.z], pts[i], pts[(i + 1) % n]); if (pr.d < tol && pr.t > 0.02 && pr.t < 0.98 && (!best || pr.d < best.d)) best = { i, q: pr.q, d: pr.d }; }
    return best;
  }
  zoneFilter() { const L = this.state.layers; return (q) => L[ZONE_TYPES[q.type].layer === 'green' ? 'zoneGreen' : 'zoneRoads']; }

  begin(z) { return cloneZone(z); }
  commit(before, z) { this.app.zoneOp(before, z ? cloneZone(z) : null); }

  down(e, w, sx, sy) {
    const btn = e.button; this.cursor = w;
    if (this.tool === 'select') {
      const z = this.sel;
      if (z) {
        const h = this.hitHandle(z, sx, sy);
        if (h >= 0) {
          if (btn === 2) { this.deleteVertex(z, h); return true; }
          this.selVertex = h; this.drag = { kind: 'vertex', idx: h, before: this.begin(z), moved: false }; this.app.onZoneSelect(z); return true;
        }
        if (btn === 0) {
          const ed = this.hitEdge(z, w);
          if (ed) {
            const before = this.begin(z), q = this.snap({ x: ed.q[0], z: ed.q[1] }, { id: z.id, all: true });
            if (z.shape === 'road') z.centerline.splice(ed.i + 1, 0, q);
            else { if (z.shape !== 'polygon') toPolygonShape(z); z.polygon.splice(ed.i + 1, 0, q); }
            rebuildZone(z); this.selVertex = ed.i + 1;
            this.drag = { kind: 'vertex', idx: ed.i + 1, before, moved: true }; this.app.onZoneSelect(z); this.app.map.dirty = true; return true;
          }
          if (pip(z.polygon, w.x, w.z)) { this.drag = { kind: 'move', start: [w.x, w.z], before: this.begin(z), moved: false }; return true; }
        }
      }
      if (btn !== 0) return false;
      const hit = zoneAt(this.app.sortedZones(), w.x, w.z, this.zoneFilter());
      if (hit) { this.select(hit.id); this.drag = { kind: 'move', start: [w.x, w.z], before: this.begin(hit), moved: false }; return true; }
      this.select(null); return false;
    }
    if (this.tool === 'polygon' || this.tool === 'road') {
      if (btn === 2) { this.finishDraft(true); return true; }
      if (btn !== 0) return false;
      const now = performance.now();
      const dbl = now - this.lastClick.t < 350 && Math.hypot(sx - this.lastClick.x, sy - this.lastClick.y) < 6;
      this.lastClick = { t: now, x: sx, y: sy };
      if (dbl && this.draft) { this.finishDraft(true); return true; }
      const p = this.snap(w);
      if (!this.draft) this.draft = { pts: [] };
      // clicking the first vertex closes a polygon
      if (this.tool === 'polygon' && this.draft.pts.length >= 3) { const f = this.app.map.toScreen(...this.draft.pts[0]); if (Math.hypot(f.x - sx, f.y - sy) < 8) { this.finishDraft(true); return true; } }
      this.draft.pts.push(p); this.app.map.dirty = true; return true;
    }
    if (this.tool === 'rect' || this.tool === 'circle') {
      if (btn !== 0) return false;
      const p = this.snap(w); this.draft = { a: p, b: p }; this.drag = { kind: 'draft' }; return true;
    }
    return false;
  }
  move(w, dragging) {
    this.cursor = w;
    const d = this.drag;
    if (!dragging || !d) { if (this.tool !== 'select') this.snap(w); return; }
    const z = this.sel;
    if (d.kind === 'draft') { this.draft.b = this.snap(w); }
    else if (d.kind === 'vertex' && z) {
      const p = this.snap(w, { id: z.id, idx: z.shape === 'road' ? -1 : d.idx, all: z.shape === 'circle' });
      if (z.shape === 'road') z.centerline[d.idx] = p;
      else if (z.shape === 'circle') { if (d.idx === 0) z.center = p; else z.radius = Math.max(0.1, Math.hypot(p[0] - z.center[0], p[1] - z.center[1])); }
      else if (z.shape === 'rect') {
        const opp = d.opp || (d.opp = d.before.polygon[(d.idx + 2) % 4]);
        z.rect = { x0: Math.min(p[0], opp[0]), z0: Math.min(p[1], opp[1]), x1: Math.max(p[0], opp[0]), z1: Math.max(p[1], opp[1]) };
      } else z.polygon[d.idx] = p;
      rebuildZone(z); d.moved = true;
      if (z.shape === 'rect') { // highlight whichever corner is under the cursor now
        let bi = 0, bd = Infinity; z.polygon.forEach((q, i) => { const dd = Math.hypot(q[0] - p[0], q[1] - p[1]); if (dd < bd) { bd = dd; bi = i; } }); this.selVertex = bi;
      }
    } else if (d.kind === 'move' && z) {
      let dx = w.x - d.start[0], dz = w.z - d.start[1];
      if (this.snapGrid) { dx = Math.round(dx * 2) / 2; dz = Math.round(dz * 2) / 2; }
      if (Math.hypot(dx, dz) * this.scale() < 3 && !d.moved) return;
      const b = d.before, sh = (q) => [q[0] + dx, q[1] + dz];
      if (z.shape === 'road') z.centerline = b.centerline.map(sh);
      else if (z.shape === 'circle') z.center = sh(b.center);
      else if (z.shape === 'rect') z.rect = { x0: b.rect.x0 + dx, z0: b.rect.z0 + dz, x1: b.rect.x1 + dx, z1: b.rect.z1 + dz };
      else z.polygon = b.polygon.map(sh);
      rebuildZone(z); d.moved = true;
    }
    this.app.onZoneSelect(z, true);
  }
  up() {
    const d = this.drag; this.drag = null;
    if (!d) return;
    if (d.kind === 'draft') { this.finishDraft(true); return; }
    const z = this.sel;
    if (z && d.moved) this.commit(d.before, z);
  }
  finishDraft(create) {
    const d = this.draft; this.draft = null; this.app.map.dirty = true;
    if (!d || !create) return null;
    let z = null;
    const t = this.type, o = this.app.nextLayerOrder();
    if (this.tool === 'polygon' && d.pts.length >= 3) z = makeZone(t, 'polygon', { polygon: d.pts }, { layerOrder: o });
    else if (this.tool === 'road' && d.pts.length >= 2) z = makeZone(t, 'road', { centerline: d.pts, width: this.width, join: this.join, cap: 'butt' }, { layerOrder: o });
    else if (this.tool === 'rect' && d.a && Math.abs(d.b[0] - d.a[0]) > 0.2 && Math.abs(d.b[1] - d.a[1]) > 0.2) z = makeZone(t, 'rect', { rect: { x0: Math.min(d.a[0], d.b[0]), z0: Math.min(d.a[1], d.b[1]), x1: Math.max(d.a[0], d.b[0]), z1: Math.max(d.a[1], d.b[1]) } }, { layerOrder: o });
    else if (this.tool === 'circle' && d.a && Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]) > 0.2) z = makeZone(t, 'circle', { center: d.a, radius: Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]) }, { layerOrder: o });
    if (!z) return null;
    this.state.zones.push(z); this.app.zoneOp(null, cloneZone(z), true);
    this.select(z.id);
    return z;
  }
  deleteVertex(z, idx) {
    const before = this.begin(z);
    if (z.shape === 'road') { if (z.centerline.length <= 2) return this.app.toast('道路中心线至少需要 2 个点'); z.centerline.splice(idx, 1); }
    else {
      if (z.shape === 'circle') { this.app.toast('圆形：拖动圆心或半径点；删除顶点请先在边上插入顶点（转为多边形）'); return; }
      if (z.polygon.length <= 3) return this.app.toast('多边形至少需要 3 个顶点');
      toPolygonShape(z); z.polygon.splice(idx, 1);
    }
    rebuildZone(z); this.selVertex = null; this.commit(before, z); this.app.onZoneSelect(z);
  }
  key(e) {
    if (e.key === 'Escape') { if (this.draft) this.finishDraft(false); else this.select(null); return true; }
    if (e.key === 'Enter' && this.draft) { this.finishDraft(true); return true; }
    if (e.key === 'Backspace' && this.draft?.pts?.length) { this.draft.pts.pop(); this.app.map.dirty = true; return true; }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      const z = this.sel; if (!z) return false;
      if (this.selVertex != null && z.shape !== 'circle') this.deleteVertex(z, this.selVertex); else this.app.deleteZone(z);
      return true;
    }
    return false;
  }

  draw(ctx, s) {
    const px = 1 / s;
    const z = this.sel;
    if (z) {
      ctx.save();
      ctx.lineWidth = 2.5 * px; ctx.strokeStyle = '#ffd23a'; ctx.setLineDash([]); ctx.stroke(zonePath(z));
      ctx.lineWidth = 1.2 * px; ctx.strokeStyle = '#1a1a1a'; ctx.setLineDash([4 * px, 3 * px]); ctx.stroke(zonePath(z)); ctx.setLineDash([]);
      if (z.shape === 'road') { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5 * px; ctx.setLineDash([6 * px, 4 * px]); ctx.beginPath(); z.centerline.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); ctx.setLineDash([]); }
      if (z.shape === 'circle') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2 * px; ctx.beginPath(); ctx.moveTo(z.center[0], z.center[1]); ctx.lineTo(z.center[0] + z.radius, z.center[1]); ctx.stroke(); }
      this.handles(z).forEach((q, i) => {
        const r = (i === this.selVertex ? 5.5 : 4) * px;
        ctx.fillStyle = i === this.selVertex ? '#ff5a2a' : '#ffffff'; ctx.strokeStyle = '#222'; ctx.lineWidth = 1.2 * px;
        ctx.fillRect(q[0] - r, q[1] - r, 2 * r, 2 * r); ctx.strokeRect(q[0] - r, q[1] - r, 2 * r, 2 * r);
      });
      ctx.restore();
    }
    const d = this.draft, c = this.cursor, T = ZONE_TYPES[this.type];
    if (d) {
      ctx.save(); ctx.fillStyle = T.fill; ctx.strokeStyle = T.stroke; ctx.lineWidth = 2 * px;
      let poly = null;
      if (d.pts) {
        const pts = c ? d.pts.concat([this.snapped || this.snap(c)]) : d.pts;
        if (this.tool === 'road') poly = pts.length >= 2 ? roadPolygon(pts, this.width, this.join) : null;
        else poly = pts.length >= 3 ? pts : null;
        ctx.setLineDash([5 * px, 4 * px]); ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); ctx.setLineDash([]);
        for (const q of d.pts) { ctx.fillStyle = '#fff'; ctx.fillRect(q[0] - 3 * px, q[1] - 3 * px, 6 * px, 6 * px); ctx.strokeRect(q[0] - 3 * px, q[1] - 3 * px, 6 * px, 6 * px); }
        ctx.fillStyle = T.fill;
      } else if (this.tool === 'rect') poly = [d.a, [d.b[0], d.a[1]], d.b, [d.a[0], d.b[1]]];
      else if (this.tool === 'circle') poly = circlePoly(d.a, Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]));
      if (poly && poly.length >= 3) { ctx.beginPath(); poly.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    }
    if (c && this.tool !== 'select' && this.snapped) { ctx.strokeStyle = '#ff5a2a'; ctx.lineWidth = 2 * px; ctx.beginPath(); ctx.arc(this.snapped[0], this.snapped[1], 6 * px, 0, 7); ctx.stroke(); }
  }
  /** live measurement text for the draft (screen overlay) */
  draftLabel() {
    const d = this.draft, c = this.cursor; if (!d || !c) return '';
    if (this.tool === 'rect') { const w = Math.abs(d.b[0] - d.a[0]), h = Math.abs(d.b[1] - d.a[1]); return `${w.toFixed(2)} m × ${h.toFixed(2)} m = ${(w * h).toFixed(2)} m²`; }
    if (this.tool === 'circle') { const r = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]); return `r = ${r.toFixed(2)} m ≈ ${polyArea(circlePoly(d.a, r)).toFixed(2)} m²`; }
    const pts = d.pts.concat([this.snapped || [c.x, c.z]]);
    if (this.tool === 'road') return `长 ${polyLength(pts).toFixed(2)} m · 宽 ${this.width} m（双击/右键结束）`;
    return `${d.pts.length} 个顶点${pts.length >= 3 ? ' · ' + polyArea(pts).toFixed(2) + ' m²' : ''}（双击/右键闭合）`;
  }
}
