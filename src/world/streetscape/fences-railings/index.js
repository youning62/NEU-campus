// streetscape sub-module 'fences-railings' (owner: fences-railings agent; brief research/dispatch/streetscape/fences-railings.md).
// Every verified fence, railing and low wall on the public street surface (runs.js), placed on the back-of-sidewalk line
// of the game's own road model (S.sideSamples) or on OSM barrier lines, sampled every 1 m and broken wherever a sample
// falls in a site keep-out, a building, a road/driveway, a crossing/path or the Green Line.
// Draw calls: 2 (alpha-tested atlas quads for all fence infill + one vertex-coloured solid mesh for posts/walls/barriers).
import * as THREE from 'three';
import { RUNS, OSM_SKIP } from './runs.js';
import { atlasTexture, rowV, ROW, TILE } from './tex.js';
import { loadProp, placeProp } from '../propGLB.js';
import gPicket from '../../../../assets/glb/props/fence-picket.glb';
import gPicketPost from '../../../../assets/glb/props/fence-picket-post.glb';
import gIron from '../../../../assets/glb/props/fence-iron.glb';
import gIronPost from '../../../../assets/glb/props/fence-iron-post.glb';
import gChain from '../../../../assets/glb/props/fence-chainlink.glb';
import gChainPost from '../../../../assets/glb/props/fence-chainlink-post.glb';
import gScreen from '../../../../assets/glb/props/fence-screen.glb';
import gMural from '../../../../assets/glb/props/fence-mural.glb';
import gParapet from '../../../../assets/glb/props/railing-parapet.glb';
import gPier from '../../../../assets/glb/props/railing-parapet-pier.glb';
import gJerseyScreen from '../../../../assets/glb/props/wall-jersey-screen.glb';
import gPostChain from '../../../../assets/glb/props/wall-granite-postchain.glb';
import gPipe from '../../../../assets/glb/props/railing-pipe.glb';
import gPipePost from '../../../../assets/glb/props/railing-pipe-post.glb';
import gWall from '../../../../assets/glb/props/wall-low.glb';
import gBox from '../../../../assets/glb/props/railing-parapet-box.glb';

// Blender segment types (assets/blender/props/*.blend): bay length L / nominal height H as modelled; JS stretches each
// bay to fit the polyline (X) and the run height (Y). rMax = near-model range; LOD1 (alpha card) out to FAR.
const FAR = 700;
const KIT = {
  picket: { bay: gPicket, post: gPicketPost, L: 2.4, H: 1.2, rMax: 70 },
  iron: { bay: gIron, post: gIronPost, L: 1.8, H: 0.95, rMax: 55 },
  chain: { bay: gChain, post: gChainPost, L: 3.0, H: 1.8, rMax: 90 },
  screen: { bay: gScreen, post: gChainPost, L: 3.0, H: 1.8, rMax: 120, tint: true },
  mural: { bay: gMural, L: 14.4, H: 2.45, rMax: 450 },
  parapet: { bay: gParapet, pier: gPier, pierEvery: 10, box: gBox, boxEvery: 4, L: 2.5, H: 1.35, rMax: 90 },
  jersey: { bay: gJerseyScreen, L: 3.0, H: 2.3, rMax: 300, fixedH: true, tint: true },
  postchain: { bay: gPostChain, post: gPostChain, L: 2.5, H: 0.7, rMax: 150 },
  rail: { bay: gPipe, post: gPipePost, L: 1.5, H: 1.07, rMax: 120, tint: true },
  wall: { bay: gWall, L: 2.0, H: 1.0, rMax: 400 },
};

/** coverage-preserving mip chain for alpha-tested cards (box-filtered mips fade 2-px bars below the alpha test) */
function coverageMips(tex) {
  const im = tex.image; if (!im || tex.userData.covMips) return;
  try {
    let w = im.width, h = im.height; const mips = [];
    let prev = document.createElement('canvas'); prev.width = w; prev.height = h; prev.getContext('2d').drawImage(im, 0, 0); mips.push(prev);
    while (w > 1 || h > 1) {
      w = Math.max(1, w >> 1); h = Math.max(1, h >> 1);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      g.drawImage(prev, 0, 0, w, h);
      if (w >= 4 && h >= 2) { const id = g.getImageData(0, 0, w, h), d = id.data; for (let i = 3; i < d.length; i += 4) if (d[i] > 18) d[i] = Math.min(255, d[i] * 1.9); g.putImageData(id, 0, 0); }
      mips.push(c); prev = c;
    }
    tex.image = mips[0]; tex.mipmaps = mips; tex.generateMipmaps = false; tex.userData.covMips = true; tex.needsUpdate = true;
  } catch (e) { /* keep default mips */ }
}

export const name = 'fences-railings';
export const disables = [];

const COMPASS = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0], NE: [0.707, -0.707], NW: [-0.707, -0.707], SE: [0.707, 0.707], SW: [-0.707, 0.707] };
const STYLE = {
  picket: { row: 'spear', col: '#1b1c1e', post: 0.06, endPost: 0.09, y0: 0.0 },
  iron: { row: 'loop', col: '#17181a', post: 0.045, endPost: 0.07, y0: 0.0 },
  chain: { row: 'chain', col: '#a2a5a7', post: 0.06, endPost: 0.08, y0: 0.0, postCol: '#8f9294' },
  screen: { row: 'screen', col: '#202322', post: 0.06, endPost: 0.08, y0: 0.0, postCol: '#8f9294' },
  mesh: { row: 'mesh', col: '#b5b8ba', post: 0, endPost: 0, y0: 0.0 },
  mural: { row: 'mural', col: '#ffffff', post: 0, endPost: 0.1, y0: 0.0, postCol: '#d9d4c8' },
  parapet: {}, wall: {}, jersey: {}, postchain: {}, rail: {},
};

/** raw geometry accumulator (position/normal/color[/uv]) */
class Buf {
  constructor(uv) { this.p = []; this.n = []; this.c = []; this.uv = uv ? [] : null; }
  quad(a, b, c, d, col, uvs) { // a,b,c,d CCW seen from the normal side; each [x,y,z]
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
    for (const [q, k] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]]) {
      this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz); this.c.push(col.r, col.g, col.b);
      if (this.uv) this.uv.push(uvs[k][0], uvs[k][1]);
    }
  }
  /** oriented box: centre (x,z), base y0..y1, length l along (ux,uz), depth d across */
  box(x, z, y0, y1, ux, uz, l, d, col, bottom = false) {
    const ax = ux * l / 2, az = uz * l / 2, bx = -uz * d / 2, bz = ux * d / 2;
    const P = (sa, sb, y) => [x + ax * sa + bx * sb, y, z + az * sa + bz * sb];
    const c00 = P(-1, -1, y0), c10 = P(1, -1, y0), c11 = P(1, 1, y0), c01 = P(-1, 1, y0);
    const t00 = P(-1, -1, y1), t10 = P(1, -1, y1), t11 = P(1, 1, y1), t01 = P(-1, 1, y1);
    this.quad(t00, t01, t11, t10, col); // top
    this.quad(c10, c00, t00, t10, col); // side -b
    this.quad(c01, c11, t11, t01, col); // side +b
    this.quad(c00, c01, t01, t00, col); // end -a
    this.quad(c11, c10, t10, t11, col); // end +a
    if (bottom) this.quad(c00, c01, c11, c10, col);
  }
  /** sweep a closed-bottom profile [[across, y], ...] (left to right) along segment p->q */
  sweepSeg(p, q, prof, col) {
    const dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
    for (let i = 0; i < prof.length - 1; i++) {
      const [o0, y0] = prof[i], [o1, y1] = prof[i + 1];
      this.quad([p[0] + nx * o0, y0, p[1] + nz * o0], [p[0] + nx * o1, y1, p[1] + nz * o1], [q[0] + nx * o1, y1, q[1] + nz * o1], [q[0] + nx * o0, y0, q[1] + nz * o0], col);
    }
    // end caps (fan)
    for (const [e, s] of [[p, -1], [q, 1]]) for (let i = 1; i < prof.length - 1; i++) {
      const A = prof[0], B = prof[i], C = prof[i + 1];
      const V = (o) => [e[0] + nx * o[0], o[1], e[1] + nz * o[0]];
      if (s > 0) this.quad(V(A), V(B), V(C), V(C), col); else this.quad(V(A), V(C), V(B), V(B), col);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeBoundingSphere();
    return g;
  }
}

const plen = (pts) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
/** resample polyline every `step` m -> [{x,z,ux,uz,s}] (keeps corners) */
function resample(pts, step) {
  const out = [];
  let s = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 1e-3) continue;
    const ux = dx / L, uz = dz / L, n = Math.max(1, Math.round(L / step));
    for (let k = 0; k < n; k++) out.push({ x: a[0] + dx * k / n, z: a[1] + dz * k / n, ux, uz, s: s + L * k / n });
    s += L;
  }
  const last = pts[pts.length - 1], pl = out[out.length - 1];
  if (pl) out.push({ x: last[0], z: last[1], ux: pl.ux, uz: pl.uz, s });
  return out;
}
/** Douglas-Peucker-lite: drop vertices deviating < tol from the chord of their neighbours */
function simplify(pts, tol = 0.08) {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = out[out.length - 1], b = pts[i], c = pts[i + 1];
    const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz) || 1;
    const dev = Math.abs((b[0] - a[0]) * dz - (b[1] - a[1]) * dx) / L;
    if (dev > tol) out.push(b);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export async function build(ctx, S) {
  if (typeof location !== 'undefined' && /[?&]nofences\b/.test(location.search)) return; // A/B perf baseline
  const { geo } = S;
  const data = ctx.data;
  const tex = atlasTexture();
  const fenceMat = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.35 });
  fenceMat.name = 'fences-atlas';
  const F = new Buf(true), B = new Buf(false);
  const C = (h) => new THREE.Color(h);
  const stats = { runs: 0, pieces: 0, m: 0, dropped: 0 };
  const pieceLog = [];
  const useGLB = !(typeof location !== 'undefined' && /[?&]noglb\b/.test(location.search));
  const kitItems = new Map(); // glb bytes -> items
  const put = (bytes, it) => { if (!kitItems.has(bytes)) kitItems.set(bytes, []); kitItems.get(bytes).push(it); };
  const TINT = (h) => new THREE.Color(h);
  /** Blender segments along one piece: bays stretched to fit every polyline segment, posts at the free end */
  function emitGLB(pts, run, base) {
    const K = KIT[run.type];
    const sy = K.fixedH ? 1 : run.h / K.H;
    const col = K.tint ? TINT(run.col || (run.type === 'jersey' ? '#4d6b3c' : run.type === 'rail' ? '#ffffff' : '#202322')) : null;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) continue;
      const ux = dx / L, uz = dz / L, ry = Math.atan2(-uz, ux);
      const n = Math.max(1, Math.round(L / K.L)), l = L / n;
      for (let k = 0; k < n; k++) {
        const it = { x: a[0] + ux * l * k, y: base, z: a[1] + uz * l * k, ry, s: [l / K.L, sy, 1] };
        if (col) it.col = col;
        put(K.bay, it);
      }
    }
    const end = (p, q) => { const dx = p[0] - q[0], dz = p[1] - q[1]; return { x: p[0], y: base, z: p[1], ry: Math.atan2(-dz, dx), s: [1, sy, 1] }; };
    if (K.post) put(K.post, end(pts[pts.length - 1], pts[pts.length - 2]));
    if (K.pier) {
      const L = plen(pts), n = Math.max(1, Math.round(L / K.pierEvery));
      let k = 0;
      for (const p of resample(pts, L / n)) {
        const it = { x: p.x, y: base, z: p.z, ry: Math.atan2(-p.uz, p.ux), s: [1, sy, 1] };
        put(K.pier, it);
        if (K.box && k++ % K.boxEvery === 2) put(K.box, { ...it, s: [1, 1, 1] });
      }
    }
  }

  // --------------------------------------------------------------------- run -> centre polyline
  function osmLine(pt, t) {
    let best = null;
    for (const b of data.barriers || []) {
      if (b.t !== t) continue;
      for (let i = 1; i < b.p.length; i++) {
        const a = b.p[i - 1], c = b.p[i], dx = c[0] - a[0], dz = c[1] - a[1], L2 = dx * dx + dz * dz || 1e-9;
        const u = Math.max(0, Math.min(1, ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dz) / L2));
        const d = Math.hypot(pt[0] - a[0] - dx * u, pt[1] - a[1] - dz * u);
        if (d < 6 && (!best || d < best.d)) best = { d, b };
      }
    }
    return best ? best.b.p.map((q) => [q[0], q[1]]) : null;
  }
  /** distance along ray (x,z)+(dx,dz)*t to the first building wall, or null */
  function facadeHit(x, z, dx, dz, maxT) {
    let best = null;
    for (const b of ctx.footprints.near(x + dx * maxT / 2, z + dz * maxT / 2, maxT / 2 + 2)) {
      const p = b.p;
      for (let i = 0; i < p.length; i++) {
        const a = p[i], c = p[(i + 1) % p.length], ex = c[0] - a[0], ez = c[1] - a[1];
        const den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue;
        const t = ((a[0] - x) * ez - (a[1] - z) * ex) / den, u = ((a[0] - x) * dz - (a[1] - z) * dx) / den;
        if (t > 0 && t < maxT && u >= 0 && u <= 1 && (best == null || t < best)) best = t;
      }
    }
    return best;
  }
  function alongLine(o) {
    const sv = COMPASS[o.side];
    const [ax, az] = o.a, [bx, bz] = o.b, abx = bx - ax, abz = bz - az, L2 = abx * abx + abz * abz;
    const pts = [];
    for (const s of S.sideSamples) {
      if (s.r.name !== o.road) continue;
      const ox = -s.nx, oz = -s.nz; // outward (away from road)
      if (ox * sv[0] + oz * sv[1] < 0.25) continue;
      const t = ((s.ex - ax) * abx + (s.ez - az) * abz) / L2;
      if (t < -0.01 || t > 1.01) continue;
      const perp = Math.abs((s.ex - ax) * abz - (s.ez - az) * abx) / Math.sqrt(L2);
      if (perp > 30) continue;
      const back = s.sw + (o.off ?? 0.25);
      let x = s.ex + ox * back, z = s.ez + oz * back;
      if (o.yard) { // front-yard line: first facade hit outward from the curb, minus the yard depth
        const t = facadeHit(s.ex, s.ez, ox, oz, 18);
        if (t == null) continue;
        const d = Math.max(0.6, t - o.yard);
        x = s.ex + ox * d; z = s.ez + oz * d;
        pts.push({ t: ((s.ex - ax) * abx + (s.ez - az) * abz) / L2, x, z, ox, oz });
        continue;
      }
      // keep >= 0.6 m off a building face that the game's sidewalk runs into (pull toward the road, max 2.5 m)
      const w = ctx.footprints.nearestWall(x, z, 3);
      if (w) {
        const sd = ctx.footprints.at(x, z) ? -w.dist : w.dist;
        const shift = 0.6 - sd;
        if (shift > 0) { if (shift > 2.5) continue; x -= ox * shift; z -= oz * shift; }
      }
      pts.push({ t, x, z, ox, oz });
    }
    pts.sort((p, q) => p.t - q.t);
    const out = [];
    for (const p of pts) { const l = out[out.length - 1]; if (l && Math.hypot(p.x - l[0], p.z - l[1]) < 1.5) continue; out.push([p.x, p.z]); }
    if (out.length >= 2) {
      const dx = out[out.length - 1][0] - out[0][0], dz = out[out.length - 1][1] - out[0][1];
      const ox = pts.reduce((a, p) => a + p.ox, 0), oz = pts.reduce((a, p) => a + p.oz, 0);
      if (-dz * -ox + dx * -oz < 0) out.reverse();   // right-hand normal (-dz, dx) must point to the road (-o)
    }
    return simplify(out, 0.12);
  }

  // --------------------------------------------------------------------- sample tests -> pieces
  function okAt(x, z, run) {
    if (S.inKeepOut(x, z)) return false;
    if (run.excl && run.excl.some((poly) => geo.pip(x, z, poly))) return false;
    if (geo.inBuilding(x, z, run.type === 'parapet' ? 0 : 0.25)) return false;
    if (run.type !== 'parapet' && geo.roadClear(x, z) < 0.25) return false;
    if (geo.footClear(x, z, ['crossing', 'steps'], 6) < 0.2) return false;
    if (run.along && geo.footClear(x, z, ['path'], 6) < 0.1) return false;
    if (geo.railClear(x, z) < 2.5) return false;
    return true;
  }
  function stoopGaps(line) {
    // one 1.6 m opening at the projected middle of every building frontage (>= 5 m) facing the run
    const gaps = []; const seen = new Set();
    for (const p of resample(line, 2)) {
      const w = ctx.footprints.nearestWall(p.x, p.z, 9);
      if (!w || w.len < 5) continue;
      const key = (w.b.id || '') + ':' + w.a[0].toFixed(1) + ',' + w.a[1].toFixed(1);
      if (seen.has(key)) continue; seen.add(key);
      const mx = (w.a[0] + w.c[0]) / 2, mz = (w.a[1] + w.c[1]) / 2;
      // only frontages roughly parallel to the run
      const ex = (w.c[0] - w.a[0]) / w.len, ez = (w.c[1] - w.a[1]) / w.len;
      if (Math.abs(ex * p.ux + ez * p.uz) < 0.8) continue;
      gaps.push([mx, mz]);
    }
    return gaps;
  }
  function pieces(line, run) {
    const smp = resample(line, 1.0);
    const gaps = run.gaps === 'stoops' ? stoopGaps(line) : (run.gapsAt || []);
    const good = smp.map((p) => okAt(p.x, p.z, run) && !gaps.some((g) => {
      const dx = p.x - g[0], dz = p.z - g[1], along = dx * p.ux + dz * p.uz, across = Math.abs(dx * -p.uz + dz * p.ux);
      return Math.abs(along) < (run.gapW || 1.6) / 2 && across < 9;
    }));
    const out = []; let cur = [];
    const flush = () => { if (cur.length >= 2 && plen(cur) >= 1.4) out.push(simplify(cur, 0.05)); cur = []; };
    for (let i = 0; i < smp.length; i++) {
      if (good[i]) cur.push([smp[i].x, smp[i].z]); else { if (cur.length) stats.dropped++; flush(); }
    }
    flush();
    return out;
  }

  // --------------------------------------------------------------------- emitters
  function infill(pts, row, tile, y0, y1, col) {
    const [v0, v1] = rowV(ROW[row]); let s = 0; const c = C(col);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const u0 = s / tile, u1 = (s + L) / tile;
      F.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], c, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
      s += L;
    }
  }
  function posts(pts, every, w, endW, y0, y1, col, endExtra = 0.06) {
    const c = C(col), smp = resample(pts, 0.25), L = plen(pts);
    let next = 0;
    for (const p of smp) {
      if (p.s + 1e-6 < next) continue;
      const end = p.s < 0.01 || p.s > L - 0.3;
      if (end ? endW > 0 : w > 0) B.box(p.x, p.z, y0, y1 + (end ? endExtra : 0.01), p.ux, p.uz, end ? endW : w, end ? endW : w, c);
      next = p.s + every;
    }
    const l = pts[pts.length - 1], q = pts[pts.length - 2];
    if (endW > 0 && L - (next - every) > 0.3) { const dx = l[0] - q[0], dz = l[1] - q[1], d = Math.hypot(dx, dz) || 1; B.box(l[0], l[1], y0, y1 + endExtra, dx / d, dz / d, endW, endW, c); }
  }
  function segs(pts, fn) { for (let i = 1; i < pts.length; i++) fn(pts[i - 1], pts[i]); }

  function emit(pts, run) {
    const base = run.along ? S.SW_Y - 0.02 : -0.02; // stand on the sidewalk for street runs, on grade otherwise
    const h = run.h, st = STYLE[run.type];
    if (useGLB && KIT[run.type]) { emitGLB(pts, run, base); ctx.colliders.addPolyline(pts, 0, base + Math.max(h, 0.6)); for (const p of resample(pts, 1.5)) geo.occupy(p.x, p.z, 0.35); return; }
    switch (run.type) {
      case 'picket': case 'iron': case 'chain': case 'screen': case 'mesh': case 'mural': {
        const col = run.col || st.col;
        infill(pts, st.row, TILE[st.row], base, base + h, col);
        posts(pts, TILE[st.row], st.post, st.endPost, base, base + h, st.postCol || col);
        break;
      }
      case 'parapet': { // concrete curb wall + bar railing + piers every ~10 m
        const wallH = 0.62, cc = C('#a9a59c'), cap = C('#bdb9b0');
        segs(pts, (a, b) => {
          const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) return;
          B.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, base, base + wallH, dx / L, dz / L, L + 0.2, 0.4, cc);
          B.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, base + wallH, base + wallH + 0.06, dx / L, dz / L, L + 0.2, 0.46, cap);
        });
        infill(pts, 'bars', TILE.bars, base + wallH + 0.06, base + h, run.col || '#1f2224');
        posts(pts, 10, 0.46, 0.5, base, base + h + 0.08, '#a9a59c', 0.02);
        break;
      }
      case 'wall': {
        const cc = C(run.col || '#8e8a83');
        segs(pts, (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L > 0.05) B.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, base, base + h, dx / L, dz / L, L + 0.3, 0.35, cc); });
        break;
      }
      case 'jersey': { // F-shape concrete barriers (3.0 m units, small gaps) + screened fence panels on top
        const cc = C('#cfcbc2'), prof = [[-0.3, 0], [-0.3, 0.08], [-0.23, 0.26], [-0.1, 0.81], [0.1, 0.81], [0.23, 0.26], [0.3, 0.08], [0.3, 0]];
        for (const p0 of resample(pts, 3.05)) {
          const q = [p0.x + p0.ux * 3.0, p0.z + p0.uz * 3.0];
          if (p0.s + 3.0 > plen(pts) + 0.4) break;
          B.sweepSeg([p0.x, p0.z], q, prof.map(([o, y]) => [o, base + y]), cc);
        }
        infill(pts, 'screen', TILE.screen, base + 0.81, base + h, run.col || '#4d6b3c');
        posts(pts, TILE.screen, 0.05, 0.06, base + 0.6, base + h, '#8f9294');
        break;
      }
      case 'postchain': { // granite posts every 2.5 m with a hanging black chain between them
        const gc = C('#9c9890');
        for (const p of resample(pts, 2.5)) B.box(p.x, p.z, base, base + h, p.ux, p.uz, 0.24, 0.24, gc);
        infill(pts, 'catenary', TILE.catenary, base + h * 0.35, base + h - 0.08, '#1a1a1a');
        break;
      }
      case 'rail': { // pipe railing: posts every 1.5 m, top + mid rail (square tube approximation)
        const rc = C(run.col || '#8a8d90');
        posts(pts, 1.5, 0.045, 0.05, base, base + h, run.col || '#8a8d90', 0.0);
        segs(pts, (a, b) => {
          const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) return;
          for (const y of [h - 0.045, h * 0.5]) B.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, base + y, base + y + 0.045, dx / L, dz / L, L + 0.04, 0.045, rc);
        });
        break;
      }
    }
    ctx.colliders.addPolyline(pts, 0, base + Math.max(h, 0.6));
    // claim the line so legacy lamps/bins/racks keep off the fence
    for (const p of resample(pts, 1.5)) geo.occupy(p.x, p.z, 0.35);
  }

  // --------------------------------------------------------------------- go
  for (const run of RUNS) {
    let line = null;
    try {
      if (run.p) line = run.p;
      else if (run.osm) {
        if (OSM_SKIP.some(([x, z, t]) => t === run.t && Math.hypot(x - run.osm[0], z - run.osm[1]) < 4)) continue;
        line = osmLine(run.osm, run.t);
      } else if (run.along) line = alongLine(run.along);
      if (!line || line.length < 2) { console.warn(`[streetscape/fences-railings] run ${run.id}: no line`); continue; }
      stats.runs++;
      for (const pc of pieces(line, run)) { emit(pc, run); stats.pieces++; const L = plen(pc); stats.m += L; pieceLog.push(`${run.id}:${L.toFixed(0)}`); }
      if (run.stoopRails && run.gapsAt) { // black stoop handrails from the yard gate to the facade (verified stoops only)
        const smp = resample(line, 0.5);
        for (const g of run.gapsAt) {
          let best = null; for (const p of smp) { const d = Math.hypot(p.x - g[0], p.z - g[1]); if (!best || d < best.d) best = { d, p }; }
          if (!best || best.d > 9) continue;
          const { p } = best, along = (g[0] - p.x) * p.ux + (g[1] - p.z) * p.uz;
          const cx = p.x + p.ux * along, cz = p.z + p.uz * along, fx = p.uz, fz = -p.ux;   // toward the facade
          const t = facadeHit(cx, cz, fx, fz, 6); if (t == null || t < 0.8) continue;
          for (const sgn of [-1, 1]) {
            const o = sgn * ((run.gapW || 1.6) / 2 - 0.05), x0 = cx + p.ux * o, z0 = cz + p.uz * o;
            emit([[x0, z0], [x0 + fx * (t - 0.25), z0 + fz * (t - 0.25)]], { type: 'rail', h: 0.95, col: '#3a3a3a', along: true });
          }
          stats.rails = (stats.rails || 0) + 2;
        }
      }
    } catch (e) { console.error(`[streetscape/fences-railings] run ${run.id}`, e); }
  }

  if (useGLB) {
    let nb = 0;
    for (const [bytes, items] of kitItems) {
      const K = Object.values(KIT).find((k) => k.bay === bytes || k.post === bytes || k.pier === bytes || k.box === bytes);
      try {
        const P = await loadProp(ctx, bytes);
        for (const e of [...P.near, ...P.far]) if (e.mat.map && (e.mat.alphaTest > 0 || e.mat.transparent)) {
          e.mat.transparent = false; e.mat.alphaTest = 0.4; e.mat.side = THREE.DoubleSide; coverageMips(e.mat.map);
        }
        const isBay = K && K.bay === bytes;
        placeProp(ctx, S, P, items, { name: 'fence', rMax: isBay ? K.rMax : Math.min(K ? K.rMax : 80, 90), farMax: isBay ? FAR : 0 });
        nb += items.length;
      } catch (e) { console.error('[streetscape/fences-railings] prop', e); }
    }
    pieceLog.unshift(`glb items ${nb}`);
  }
  if (F.p.length) {
    const m = new THREE.Mesh(F.geometry(), fenceMat);
    m.name = 'fences-infill'; m.castShadow = true; m.receiveShadow = true;
    ctx.scene.add(m);
  }
  if (B.p.length) {
    const m = new THREE.Mesh(B.geometry(), S.furnMat);
    m.name = 'fences-solid'; m.castShadow = true; m.receiveShadow = true;
    ctx.scene.add(m);
  }
  console.log(`[streetscape/fences-railings-stats] runs ${stats.runs}, stoop rails ${stats.rails || 0}, pieces ${stats.pieces}, ${stats.m.toFixed(0)} m, breaks ${stats.dropped}, tris infill ${F.p.length / 9} solid ${B.p.length / 9} | ${pieceLog.join(' ')}`);
}
