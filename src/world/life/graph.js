// Graph helpers for the life module: split OSM ways at shared vertices into edges, offset polylines,
// incremental polyline sampling, and a coarse spatial grid.

const key = (p) => Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10);

/**
 * Split ways (objects with .p) at vertices shared between ways (or way ends) into edges.
 * Returns { nodes: [{id,x,z,edges:[]}], edges: [{id,a,b,pts,len,way}] }.
 */
export function splitWays(ways) {
  const cnt = new Map();
  const clean = [];
  for (const w of ways) {
    const pts = [];
    for (const p of w.p) {
      const last = pts[pts.length - 1];
      if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.05) continue;
      pts.push(p);
    }
    if (pts.length < 2) continue;
    clean.push({ w, pts });
    pts.forEach((p, i) => {
      const k = key(p);
      cnt.set(k, (cnt.get(k) || 0) + (i === 0 || i === pts.length - 1 ? 2 : 1));
    });
  }
  const nodeMap = new Map();
  const nodes = [];
  const nodeOf = (p) => {
    const k = key(p);
    let n = nodeMap.get(k);
    if (n === undefined) { n = nodes.length; nodeMap.set(k, n); nodes.push({ id: n, x: p[0], z: p[1], edges: [] }); }
    return n;
  };
  const edges = [];
  for (const { w, pts } of clean) {
    let start = 0;
    for (let i = 1; i < pts.length; i++) {
      if (i === pts.length - 1 || cnt.get(key(pts[i])) >= 2) {
        const seg = pts.slice(start, i + 1);
        const len = polyLen(seg);
        if (len > 0.3) {
          const e = { id: edges.length, a: nodeOf(seg[0]), b: nodeOf(seg[seg.length - 1]), pts: seg, len, way: w };
          if (e.a !== e.b || len > 5) {
            edges.push(e);
            nodes[e.a].edges.push(e);
            if (e.b !== e.a) nodes[e.b].edges.push(e);
          }
        }
        start = i;
      }
    }
  }
  return { nodes, edges };
}

export function polyLen(pts) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return L;
}

/** Offset polyline to the right (relative to its direction) by d meters (miter joins). Right normal of (dx,dz) is (-dz,dx). */
export function offsetPolyline(pts, d) {
  if (!d) return pts.map((p) => [p[0], p[1]]);
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    let nx = 0, nz = 0;
    let n1x = 0, n1z = 0, n2x = 0, n2z = 0, has1 = false, has2 = false;
    if (i > 0) {
      const dx = pts[i][0] - pts[i - 1][0], dz = pts[i][1] - pts[i - 1][1], L = Math.hypot(dx, dz) || 1;
      n1x = -dz / L; n1z = dx / L; has1 = true;
    }
    if (i < n - 1) {
      const dx = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][1] - pts[i][1], L = Math.hypot(dx, dz) || 1;
      n2x = -dz / L; n2z = dx / L; has2 = true;
    }
    if (has1 && has2) {
      nx = n1x + n2x; nz = n1z + n2z;
      const L = Math.hypot(nx, nz);
      if (L < 1e-3) { nx = n2x; nz = n2z; } else {
        nx /= L; nz /= L;
        const cos = nx * n1x + nz * n1z;
        const sc = 1 / Math.max(0.5, cos);
        nx *= sc; nz *= sc;
      }
    } else if (has1) { nx = n1x; nz = n1z; } else { nx = n2x; nz = n2z; }
    out.push([pts[i][0] + nx * d, pts[i][1] + nz * d]);
  }
  return out;
}

/** Polyline with cumulative lengths for fast incremental sampling. */
export function makePath(pts) {
  const cum = new Float32Array(pts.length);
  for (let i = 1; i < pts.length; i++) cum[i] = cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return { pts, cum, len: cum[pts.length - 1] };
}

/** Sample path at distance s, using/returning a segment hint. Writes into out {x,z,dx,dz,seg}. */
export function samplePath(path, s, hint, out) {
  const { pts, cum } = path;
  const n = pts.length;
  let i = Math.min(Math.max(hint | 0, 0), n - 2);
  while (i < n - 2 && cum[i + 1] < s) i++;
  while (i > 0 && cum[i] > s) i--;
  const L = cum[i + 1] - cum[i];
  const t = L > 0 ? Math.min(1, Math.max(0, (s - cum[i]) / L)) : 0;
  const a = pts[i], b = pts[i + 1];
  out.x = a[0] + (b[0] - a[0]) * t;
  out.z = a[1] + (b[1] - a[1]) * t;
  out.dx = L > 0 ? (b[0] - a[0]) / L : 1;
  out.dz = L > 0 ? (b[1] - a[1]) / L : 0;
  out.seg = i;
  return out;
}

/** Simple uniform grid of items with (x,z). */
export function makeGrid(cell = 50) {
  const m = new Map();
  const k = (ix, iz) => ix * 100003 + iz;
  return {
    add(x, z, item) {
      const kk = k(Math.floor(x / cell), Math.floor(z / cell));
      let a = m.get(kk); if (!a) m.set(kk, (a = [])); a.push(item);
    },
    query(x, z, r, fn) {
      const x0 = Math.floor((x - r) / cell), x1 = Math.floor((x + r) / cell);
      const z0 = Math.floor((z - r) / cell), z1 = Math.floor((z + r) / cell);
      for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
        const a = m.get(k(ix, iz)); if (a) for (const it of a) fn(it);
      }
    },
  };
}

export function distToSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  let t = L ? ((px - ax) * dx + (pz - az) * dz) / L : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(ax + dx * t - px, az + dz * t - pz);
}

// Fast matrix writers (column-major, as three.js expects). R = Ry(yaw) [* Rx(pitch)] * S, then translate.
export function writeYaw(arr, i, x, y, z, c, s, sx = 1, sy = 1, sz = 1) {
  const o = i * 16;
  arr[o] = c * sx; arr[o + 1] = 0; arr[o + 2] = -s * sx; arr[o + 3] = 0;
  arr[o + 4] = 0; arr[o + 5] = sy; arr[o + 6] = 0; arr[o + 7] = 0;
  arr[o + 8] = s * sz; arr[o + 9] = 0; arr[o + 10] = c * sz; arr[o + 11] = 0;
  arr[o + 12] = x; arr[o + 13] = y; arr[o + 14] = z; arr[o + 15] = 1;
}
export function writeYawPitch(arr, i, x, y, z, c, s, cp, sp, sx = 1, sy = 1, sz = 1) {
  const o = i * 16;
  arr[o] = c * sx; arr[o + 1] = 0; arr[o + 2] = -s * sx; arr[o + 3] = 0;
  arr[o + 4] = s * sp * sy; arr[o + 5] = cp * sy; arr[o + 6] = c * sp * sy; arr[o + 7] = 0;
  arr[o + 8] = s * cp * sz; arr[o + 9] = -sp * sz; arr[o + 10] = c * cp * sz; arr[o + 11] = 0;
  arr[o + 12] = x; arr[o + 13] = y; arr[o + 14] = z; arr[o + 15] = 1;
}
export function writeHidden(arr, i) {
  const o = i * 16;
  for (let k = 0; k < 16; k++) arr[o + k] = 0;
  arr[o + 13] = -1000; arr[o + 15] = 1;
}

// Perf pass (leak fix): the life updaters allocated ~200 KB of short-lived garbage per frame (~13 MB/s at 60 fps), the
// memory "climb" and GC stutter the owner saw. The fixes in traffic.js / people.js / compact.js keep every result
// bit-identical (same positions, matrices and random sequence); ?leakfix=0 or ?perfpass=0 runs the previous code.
import { LEAKFIX, hyp2, hypot2 } from '../../core/util.js'; // the switch and the exact Math.hypot replica live in util.js
export { LEAKFIX, hyp2, hypot2 };
