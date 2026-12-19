// 2D polygon toolkit for the ground module: thin wrappers around Clipper (integer, centimeters)
// plus ribbon / buffer builders. Coordinates in & out are meters [x, z].
import ClipperLib from './clipper.cjs';

export const C = ClipperLib;
export const SC = 100; // meters -> clipper int units (cm)

export const toPath = (pts) => pts.map(([x, z]) => ({ X: Math.round(x * SC), Y: Math.round(z * SC) }));
export const fromPath = (path) => path.map((p) => [p.X / SC, p.Y / SC]);

/** Force orientation: outer = true (positive area), holes = false */
export function orient(path, positive = true) {
  if (C.Clipper.Orientation(path) !== positive) path.reverse();
  return path;
}

export function areaPaths(poly, holes) {
  const out = [orient(toPath(poly), true)];
  for (const h of holes || []) if (h.length >= 3) out.push(orient(toPath(h), false));
  return out;
}

function run(type, subj, clip, fill = C.PolyFillType.pftNonZero) {
  const c = new C.Clipper();
  if (subj.length) c.AddPaths(subj, C.PolyType.ptSubject, true);
  if (clip && clip.length) c.AddPaths(clip, C.PolyType.ptClip, true);
  const sol = new C.Paths();
  c.Execute(type, sol, fill, fill);
  return sol;
}
export const union = (a, b = null) => (a.length || (b && b.length) ? run(C.ClipType.ctUnion, a, b) : []);
export const diff = (a, b) => (!a.length ? [] : !b || !b.length ? a : run(C.ClipType.ctDifference, a, b));
export const inter = (a, b) => (!a.length || !b || !b.length ? [] : run(C.ClipType.ctIntersection, a, b));

export function offset(paths, delta, round = true) {
  if (!paths.length) return [];
  const co = new C.ClipperOffset(2, 0.12 * SC);
  co.AddPaths(paths, round ? C.JoinType.jtRound : C.JoinType.jtMiter, C.EndType.etClosedPolygon);
  const sol = new C.Paths();
  co.Execute(sol, delta * SC);
  return sol;
}
/** Buffer an open polyline (meters) with round ends -> clipper paths */
export function bufferLine(pts, halfW, round = true) {
  const co = new C.ClipperOffset(2, 0.2 * SC);
  co.AddPath(toPath(pts), round ? C.JoinType.jtRound : C.JoinType.jtMiter, round ? C.EndType.etOpenRound : C.EndType.etOpenButt);
  const sol = new C.Paths();
  co.Execute(sol, halfW * SC);
  return sol;
}

/** Final op returning ExPolygons [{outer:[[x,z]], holes:[[[x,z]]]}] in meters */
export function toEx(paths) {
  if (!paths.length) return [];
  const c = new C.Clipper();
  c.AddPaths(paths, C.PolyType.ptSubject, true);
  const tree = new C.PolyTree();
  c.Execute(C.ClipType.ctUnion, tree, C.PolyFillType.pftNonZero, C.PolyFillType.pftNonZero);
  const ex = C.JS.PolyTreeToExPolygons(tree);
  return ex.map((e) => ({ outer: fromPath(e.outer), holes: e.holes.map(fromPath) }));
}

export function rectPath(x0, z0, x1, z1) {
  return orient(toPath([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]), true);
}

export function pathsBBox(paths) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const p of paths) for (const q of p) {
    if (q.X < minX) minX = q.X; if (q.X > maxX) maxX = q.X;
    if (q.Y < minZ) minZ = q.Y; if (q.Y > maxZ) maxZ = q.Y;
  }
  return { minX: minX / SC, minZ: minZ / SC, maxX: maxX / SC, maxZ: maxZ / SC };
}

// ---------- polylines ----------
/** per-vertex unit right-normals (right of travel direction; x east, z south) with miter scale */
export function vertexNormals(pts) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let ax = p[0] - a[0], az = p[1] - a[1], bx = b[0] - p[0], bz = b[1] - p[1];
    let la = Math.hypot(ax, az), lb = Math.hypot(bx, bz);
    if (la < 1e-6) { ax = bx; az = bz; la = lb; }
    if (lb < 1e-6) { bx = ax; bz = az; lb = la; }
    ax /= la || 1; az /= la || 1; bx /= lb || 1; bz /= lb || 1;
    let dx = ax + bx, dz = az + bz;
    let L = Math.hypot(dx, dz);
    if (L < 1e-6) { dx = bx; dz = bz; L = 1; }
    dx /= L; dz /= L;
    const rx = -dz, rz = dx;
    const cos = rx * -az + rz * ax; // dot with segment-a right normal
    const scale = Math.min(2.5, 1 / Math.max(0.4, Math.abs(cos)));
    out.push([rx, rz, scale, (ax * bx + az * bz)]);
  }
  return out;
}

/** offset polyline: positive = right */
export function offsetLine(pts, off) {
  const ns = vertexNormals(pts);
  return pts.map((p, i) => [p[0] + ns[i][0] * off * ns[i][2], p[1] + ns[i][1] * off * ns[i][2]]);
}

/** Asymmetric ribbon polygon covering [-left, +right] around a polyline. caps: 'round' | 'flat' per end. */
export function ribbonPoly(pts, left, right, capStart = 'flat', capEnd = 'flat') {
  const ns = vertexNormals(pts);
  const R = [], L = [];
  for (let i = 0; i < pts.length; i++) {
    const [rx, rz, s] = ns[i], p = pts[i];
    R.push([p[0] + rx * right * s, p[1] + rz * right * s]);
    L.push([p[0] - rx * left * s, p[1] - rz * left * s]);
  }
  const ring = [];
  const cap = (i, dirSign) => {
    // semicircle from R[i] side around the end
    const [rx, rz] = ns[i], p = pts[i];
    const cx = p[0] + rx * (right - left) / 2, cz = p[1] + rz * (right - left) / 2;
    const rad = (left + right) / 2;
    const fx = rz * dirSign, fz = -rx * dirSign; // outward direction along line
    const N = 8;
    const arc = [];
    for (let k = 1; k < N; k++) {
      const a = (k / N) * Math.PI; // 0 -> right side, PI -> left side
      const c = Math.cos(a), s = Math.sin(a);
      arc.push([cx + (rx * c + fx * s) * rad, cz + (rz * c + fz * s) * rad]);
    }
    return arc;
  };
  ring.push(...R);
  if (capEnd === 'round') ring.push(...cap(pts.length - 1, 1));
  for (let i = L.length - 1; i >= 0; i--) ring.push(L[i]);
  if (capStart === 'round') ring.push(...cap(0, -1).reverse().map((q) => q)); // from L[0] around to R[0]
  return ring;
}

export function disc(x, z, r, n = 16) {
  const out = [];
  for (let i = 0; i < n; i++) out.push([x + Math.cos((i / n) * Math.PI * 2) * r, z + Math.sin((i / n) * Math.PI * 2) * r]);
  return out;
}

/** dashed segments along a polyline -> array of [p0, p1] pieces */
export function dashes(pts, dash, gap, phase = 0) {
  const out = [];
  let acc = -phase;
  const period = dash + gap;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1e-6) continue;
    let t = 0;
    while (t < L) {
      const pos = acc + t;
      const m = ((pos % period) + period) % period;
      if (m < dash) {
        const e = Math.min(L, t + (dash - m));
        out.push([[a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L], [a[0] + (b[0] - a[0]) * e / L, a[1] + (b[1] - a[1]) * e / L]]);
        t = e + 1e-6;
      } else t += period - m;
    }
    acc += L;
  }
  return out;
}

/** thin quad (polygon) from segment, width w */
export function segQuad(a, b, w) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
  const rx = (-dz / L) * w / 2, rz = (dx / L) * w / 2;
  return [[a[0] + rx, a[1] + rz], [b[0] + rx, b[1] + rz], [b[0] - rx, b[1] - rz], [a[0] - rx, a[1] - rz]];
}

/** oriented rectangle centered at c, axis u (unit), half sizes hu (along u) and hv (perp) */
export function orientedRect(cx, cz, ux, uz, hu, hv) {
  const vx = -uz, vz = ux;
  return [
    [cx - ux * hu - vx * hv, cz - uz * hu - vz * hv], [cx + ux * hu - vx * hv, cz + uz * hu - vz * hv],
    [cx + ux * hu + vx * hv, cz + uz * hu + vz * hv], [cx - ux * hu + vx * hv, cz - uz * hu + vz * hv],
  ];
}

// ---------- segment spatial grid ----------
export class SegGrid {
  constructor(cell = 25) { this.cell = cell; this.map = new Map(); }
  key(cx, cz) { return cx * 100003 + cz; }
  add(a, b, item) {
    const c = this.cell;
    const x0 = Math.floor(Math.min(a[0], b[0]) / c), x1 = Math.floor(Math.max(a[0], b[0]) / c);
    const z0 = Math.floor(Math.min(a[1], b[1]) / c), z1 = Math.floor(Math.max(a[1], b[1]) / c);
    const seg = { a, b, item };
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const k = this.key(x, z);
      let arr = this.map.get(k); if (!arr) this.map.set(k, (arr = []));
      arr.push(seg);
    }
  }
  query(x, z, r, fn) {
    const c = this.cell;
    const seen = new Set();
    for (let cx = Math.floor((x - r) / c); cx <= Math.floor((x + r) / c); cx++)
      for (let cz = Math.floor((z - r) / c); cz <= Math.floor((z + r) / c); cz++) {
        const arr = this.map.get(this.key(cx, cz));
        if (!arr) continue;
        for (const s of arr) { if (seen.has(s)) continue; seen.add(s); fn(s); }
      }
  }
}

/** closest point on segment ab to p -> {d, t, qx, qz} */
export function segDist(p, a, b) {
  const ex = b[0] - a[0], ez = b[1] - a[1];
  const L2 = ex * ex + ez * ez || 1e-9;
  let t = ((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / L2;
  t = Math.max(0, Math.min(1, t));
  const qx = a[0] + ex * t, qz = a[1] + ez * t;
  return { d: Math.hypot(p[0] - qx, p[1] - qz), t, qx, qz };
}

/** bbox-indexed item grid for polygons / generic items */
export class BoxGrid {
  constructor(cell = 100) { this.cell = cell; this.map = new Map(); }
  add(bb, item) {
    const c = this.cell;
    for (let x = Math.floor(bb.minX / c); x <= Math.floor(bb.maxX / c); x++)
      for (let z = Math.floor(bb.minZ / c); z <= Math.floor(bb.maxZ / c); z++) {
        const k = x * 100003 + z;
        let arr = this.map.get(k); if (!arr) this.map.set(k, (arr = []));
        arr.push(item);
      }
  }
  query(minX, minZ, maxX, maxZ) {
    const c = this.cell, out = new Set();
    for (let x = Math.floor(minX / c); x <= Math.floor(maxX / c); x++)
      for (let z = Math.floor(minZ / c); z <= Math.floor(maxZ / c); z++) {
        const arr = this.map.get(x * 100003 + z);
        if (arr) for (const it of arr) out.add(it);
      }
    return [...out];
  }
}

/** boolean op returning both clipper paths (outer+holes, NonZero-safe) and ExPolygons in meters */
export function opEx(type, subj, clip) {
  if (!subj.length) return { paths: [], ex: [] };
  const c = new C.Clipper();
  c.AddPaths(subj, C.PolyType.ptSubject, true);
  if (clip && clip.length) c.AddPaths(clip, C.PolyType.ptClip, true);
  const tree = new C.PolyTree();
  const t = type === 'union' ? C.ClipType.ctUnion : type === 'diff' ? C.ClipType.ctDifference : C.ClipType.ctIntersection;
  if (type !== 'union' && (!clip || !clip.length)) {
    if (type === 'inter') return { paths: [], ex: [] };
  }
  c.Execute(t, tree, C.PolyFillType.pftNonZero, C.PolyFillType.pftNonZero);
  const ex = C.JS.PolyTreeToExPolygons(tree);
  const paths = [];
  for (const e of ex) { paths.push(e.outer); for (const h of e.holes) paths.push(h); }
  return { paths, ex: ex.map((e) => ({ outer: fromPath(e.outer), holes: e.holes.map(fromPath) })) };
}

// perf (research/perf/audit.md item C): curbs / decals are split into ~600 m tiles by triangle centroid so each
// tile is its own mesh and gets frustum-culled (whole-city meshes never are).
export const TILE_M = 600;
export const DECAL_TILE_M = 1e6; // decals untiled
/** split non-indexed triangle attribute arrays {name: [flat], ...} (sizes per vertex in `sz`) into tiles */
export function splitTris(arrs, sz, T = TILE_M) {
  const pos = arrs.position, out = new Map();
  for (let v = 0; v < pos.length / 3; v += 3) {
    const cx = (pos[v * 3] + pos[v * 3 + 3] + pos[v * 3 + 6]) / 3, cz = (pos[v * 3 + 2] + pos[v * 3 + 5] + pos[v * 3 + 8]) / 3;
    const k = Math.floor(cx / T) + ',' + Math.floor(cz / T);
    let t = out.get(k); if (!t) out.set(k, (t = Object.fromEntries(Object.keys(arrs).map((n) => [n, []]))));
    for (const n of Object.keys(arrs)) { const a = arrs[n], d = sz[n]; for (let i = v * d; i < (v + 3) * d; i++) t[n].push(a[i]); }
  }
  return [...out.values()];
}
