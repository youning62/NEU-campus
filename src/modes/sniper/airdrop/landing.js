// 狙击对局 Sniper Duel — 空投 Airdrop: landing-spot selection.
//
// At mode entry a ~2 m grid inside the arena bounds is filtered once (static collider data only):
//   - at least `wallClearance` m from every campus collider wall and cover-prop wall that reaches body height,
//   - at least `boundsClearance` m from the arena bounds polygon,
//   - flat: the walkable ground at the centre and on a ring of `flatRadius` stays within `flatTol`.
// The drawn ground is checked too (vet): the walkable ground ignores thin surfacing (the quad's brick paving is drawn
// 0.15 m above it) and walk-through plantings (hedges). Vertical rays (a 2D grid of the ground-level campus triangles
// over the arena, see drawnAt) at the centre and on rings out to the boards: nothing drawn more than
// `surfaceMaxRaise` above the walkable ground anywhere in the footprint, and an even drawn ground inside the pickup
// ring. The spot then sits on the drawn ground (spot.y), so the crate, the rings and the boards are neither buried
// nor crossed by a kerb or a hedge. The grid is built in time slices and the candidates are vetted one per idle()
// call (every frame) in the background; anything still missing is done on demand at spawn.
// At spawn time the static candidates are scored against the alive players: candidates closer than
// `minPlayerDist` to anyone are dropped when any other candidate exists, then the lowest
// (std dev of the distances to the alive players + rand() * randomness) that passes the vet wins: a neutral,
// balanced spot. arena.airdropSpots (hand-picked, arena-test.js) are the fallback when the grid yields nothing.
import * as THREE from 'three';

function distSeg(px, pz, s) {
  const ex = s.x2 - s.x1, ez = s.z2 - s.z1, L2 = ex * ex + ez * ez;
  let t = L2 > 1e-12 ? ((px - s.x1) * ex + (pz - s.z1) * ez) / L2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(px - (s.x1 + ex * t), pz - (s.z1 + ez * t));
}
function pointInPoly(x, z, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** world: hitreg world; scene: the campus scene (drawn ground); skip: a subtree to leave out (the mode's own group) */
export function createLanding(world, arena, C, scene = null, skip = null) {
  const L = C.landing;
  const B = arena.bounds;
  const bx = B.map((p) => p[0]), bz = B.map((p) => p[1]);
  const box = { minX: Math.min(...bx), maxX: Math.max(...bx), minZ: Math.min(...bz), maxZ: Math.max(...bz) };
  const reach = L.wallClearance + 0.5;
  // walls that matter: near the arena and reaching body height above the paving
  const g0 = world.groundAt(arena.center.x, arena.center.z, 5);
  const walls = world.segs.filter((s) => Math.max(s.x1, s.x2) > box.minX - reach && Math.min(s.x1, s.x2) < box.maxX + reach && Math.max(s.z1, s.z2) > box.minZ - reach && Math.min(s.z1, s.z2) < box.maxZ + reach && s.y1 > g0 + 0.05 && s.y0 < g0 + 2.6);
  const edges = B.map((a, i) => { const b = B[(i + 1) % B.length]; return { x1: a[0], z1: a[1], x2: b[0], z2: b[1] }; });
  const stats = { grid: 0, inside: 0, bounds: 0, walls: 0, flat: 0, walls_considered: walls.length, groundMeshes: 0, vetted: 0, vetFail: 0, vetMs: 0 };
  const cands = [];
  const step = L.gridStep;
  for (let x = box.minX + step / 2; x < box.maxX; x += step) {
    for (let z = box.minZ + step / 2; z < box.maxZ; z += step) {
      stats.grid++;
      if (!pointInPoly(x, z, B)) continue;
      stats.inside++;
      let ok = true;
      for (const e of edges) if (distSeg(x, z, e) < L.boundsClearance) { ok = false; break; }
      if (!ok) continue;
      stats.bounds++;
      let dmin = Infinity;
      for (const s of walls) { const d = distSeg(x, z, s); if (d < dmin) dmin = d; if (d < L.wallClearance) { ok = false; break; } }
      if (!ok) continue;
      stats.walls++;
      const y = world.groundAt(x, z, g0 + 3);
      let lo = y, hi = y;
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2, gy = world.groundAt(x + Math.cos(a) * L.flatRadius, z + Math.sin(a) * L.flatRadius, y + 1.5);
        lo = Math.min(lo, gy); hi = Math.max(hi, gy);
      }
      if (hi - lo > L.flatTol) continue;
      stats.flat++;
      cands.push({ x, z, y, clear: dmin });
    }
  }
  const fallback = (arena.airdropSpots || []).map(([x, z]) => ({ x, z, y: world.groundAt(x, z, g0 + 3), clear: 0, fallback: true }));

  // ---- drawn ground: ground-level meshes whose bounds reach the arena (paving, lawns, kerbs, hedges, benches). Their
  // non-vertical triangles over the arena go into a 2D grid (built in time slices by idle(), or at once on demand), so
  // a vertical ray is a handful of point-in-triangle tests instead of a scene raycast (which costs ~25 ms here).
  const ground = [];
  const M = L.surfaceRings[L.surfaceRings.length - 1] + 2;
  if (scene) {
    const sph = new THREE.Sphere();
    const walk = (o) => {
      if (!o.visible || o === skip) return;
      if (o.isMesh && !o.isSkinnedMesh && o.geometry?.attributes?.position) {
        const src = o.isInstancedMesh ? (o.boundingSphere || (o.computeBoundingSphere(), o.boundingSphere)) : (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere));
        if (src) {
          sph.copy(src).applyMatrix4(o.matrixWorld);
          const c = sph.center, r = sph.radius;
          if (c.x + r > box.minX - M && c.x - r < box.maxX + M && c.z + r > box.minZ - M && c.z - r < box.maxZ + M && c.y - r < g0 + 1.5) ground.push(o);
        }
      }
      for (const ch of o.children) walk(ch);
    };
    walk(scene);
  }
  stats.groundMeshes = ground.length; stats.surfTris = 0; stats.surfMs = 0; stats.surfBuilt = !ground.length;
  const SC = 2, sx0 = box.minX - M, sz0 = box.minZ - M, snx = Math.ceil((box.maxX + M - sx0) / SC), snz = Math.ceil((box.maxZ + M - sz0) / SC);
  const sx1 = sx0 + snx * SC, sz1 = sz0 + snz * SC, yLo = g0 - 1, yHi = g0 + 4;
  const scells = new Array(snx * snz);
  let tri = new Float32Array(9 * 8192), ntri = 0;
  function addTri(ax, ay, az, bx, by, bz, cx, cy, cz) {
    const minX = Math.min(ax, bx, cx), maxX = Math.max(ax, bx, cx), minZ = Math.min(az, bz, cz), maxZ = Math.max(az, bz, cz);
    if (maxX < sx0 || minX > sx1 || maxZ < sz0 || minZ > sz1 || Math.max(ay, by, cy) < yLo || Math.min(ay, by, cy) > yHi) return;
    // only faces a vertical ray can hit: skip (near-)vertical ones (|normal y| < 0.2), either winding
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    const ny = uz * vx - ux * vz, nx = uy * vz - uz * vy, nz = ux * vy - uy * vx;
    if (Math.abs(ny) < 0.2 * Math.hypot(nx, ny, nz) || Math.abs(ny) < 1e-9) return;
    if ((ntri + 1) * 9 > tri.length) { const t2 = new Float32Array(tri.length * 2); t2.set(tri); tri = t2; }
    const o = ntri * 9;
    tri[o] = ax; tri[o + 1] = ay; tri[o + 2] = az; tri[o + 3] = bx; tri[o + 4] = by; tri[o + 5] = bz; tri[o + 6] = cx; tri[o + 7] = cy; tri[o + 8] = cz;
    const i0 = Math.max(0, Math.floor((minX - sx0) / SC)), i1 = Math.min(snx - 1, Math.floor((maxX - sx0) / SC));
    const k0 = Math.max(0, Math.floor((minZ - sz0) / SC)), k1 = Math.min(snz - 1, Math.floor((maxZ - sz0) / SC));
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) (scells[k * snx + i] ||= []).push(ntri);
    ntri++;
  }
  function* builder() {
    const m = new THREE.Matrix4(), e = m.elements;
    let n = 0;
    for (const o of ground) {
      const g = o.geometry, pos = g.attributes.position, idx = g.index;
      const flat = !pos.isInterleavedBufferAttribute && pos.itemSize === 3 && !pos.normalized ? pos.array : null;
      const count = idx ? idx.count : pos.count;
      const start = Math.max(0, g.drawRange.start), end = Math.min(count, g.drawRange.start + g.drawRange.count);
      const mats = [];
      if (o.isInstancedMesh) {
        const r = (g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere)).radius;
        for (let i = 0; i < o.count; i++) {
          const mi = new THREE.Matrix4(); o.getMatrixAt(i, mi); mi.premultiply(o.matrixWorld);
          const tx = mi.elements[12], tz = mi.elements[14], s = Math.hypot(mi.elements[0], mi.elements[1], mi.elements[2]) * r + 0.5;
          if (tx + s > sx0 && tx - s < sx1 && tz + s > sz0 && tz - s < sz1) mats.push(mi);
        }
      } else mats.push(o.matrixWorld);
      const v = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (const mw of mats) {
        m.copy(mw);
        for (let i = start; i + 2 < end; i += 3) {
          for (let j = 0; j < 3; j++) {
            const k = idx ? idx.getX(i + j) : i + j;
            const x = flat ? flat[k * 3] : pos.getX(k), y = flat ? flat[k * 3 + 1] : pos.getY(k), z = flat ? flat[k * 3 + 2] : pos.getZ(k);
            v[j * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; v[j * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; v[j * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
          }
          addTri(v[0], v[1], v[2], v[3], v[4], v[5], v[6], v[7], v[8]);
          if ((++n & 2047) === 0) yield;
        }
      }
    }
  }
  let gen = null;
  /** advance the drawn-ground grid build for up to `budgetMs` (Infinity: finish it) */
  function buildSurface(budgetMs) {
    if (stats.surfBuilt) return true;
    gen ||= builder();
    const t0 = performance.now();
    while (performance.now() - t0 < budgetMs) { if (gen.next().done) { stats.surfBuilt = true; gen = null; ground.length = 0; break; } }
    stats.surfMs += performance.now() - t0; stats.surfTris = ntri;
    return stats.surfBuilt;
  }
  /** drawn ground at (x, z) around the walkable height `walk`: the highest surface between walk + 2.5 m and walk - 0.4 m,
   *  i.e. what a ray straight down meets first (null: nothing drawn there) */
  function drawnAt(x, z, walk) {
    buildSurface(Infinity);
    const i = Math.floor((x - sx0) / SC), k = Math.floor((z - sz0) / SC);
    if (i < 0 || k < 0 || i >= snx || k >= snz) return null;
    const list = scells[k * snx + i]; if (!list) return null;
    let best = null;
    const top = walk + 2.5, bot = walk - 0.4;
    for (const t of list) {
      const o = t * 9, ax = tri[o], az = tri[o + 2], bx = tri[o + 3], bz = tri[o + 5], cx = tri[o + 6], cz = tri[o + 8];
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-12) continue;
      const w0 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, w1 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, w2 = 1 - w0 - w1;
      if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
      const y = w0 * tri[o + 1] + w1 * tri[o + 4] + w2 * tri[o + 7];
      if (y <= top && y >= bot && (best === null || y > best)) best = y;
    }
    return best;
  }
  /** where to stand something at (x, z): the drawn ground if it is surfacing (<= surfaceMaxRaise above the walkable
   *  ground), else the walkable ground */
  function surfaceY(x, z, walk = world.groundAt(x, z, g0 + 3)) {
    const y = drawnAt(x, z, walk);
    return y !== null && y <= walk + L.surfaceMaxRaise && y >= walk - 0.4 ? y : walk;
  }
  const vetted = new Map(); // candidate -> { ok, y, why, lo, hi }
  function vetPoint(x0, z0, y0) {
    let lo = Infinity, hi = -Infinity, why = '', ring = -Infinity;
    const pts = [[0, 0, 0]];
    for (const r of L.surfaceRings) for (let k = 0; k < L.surfaceRays; k++) { const a = (k / L.surfaceRays) * Math.PI * 2 + r; pts.push([Math.cos(a) * r, Math.sin(a) * r, r]); }
    for (const [dx, dz, r] of pts) {
      const x = x0 + dx, z = z0 + dz, walk = world.groundAt(x, z, y0 + 1.5);
      let y = drawnAt(x, z, walk);
      if (y === null) y = walk; // nothing drawn here: the walkable ground itself
      if (y > walk + L.surfaceMaxRaise) { why = 'obstacle'; hi = y; break; } // hedge, bench, planter, ...
      if (r <= C.ring.radius + 1e-6) { lo = Math.min(lo, y); hi = Math.max(hi, y); } else ring = Math.max(ring, y);
    }
    if (!why && hi - lo > L.surfaceTol) why = 'uneven';
    return { ok: !why, y: why ? y0 : hi, why, lo: +lo.toFixed(3), hi: +hi.toFixed(3), boards: ring };
  }
  function vet(c) {
    let v = vetted.get(c);
    if (v) return v;
    const t0 = performance.now();
    v = vetPoint(c.x, c.z, c.y);
    vetted.set(c, v);
    stats.vetted++; if (!v.ok) stats.vetFail++; stats.vetMs += performance.now() - t0;
    return v;
  }
  let idleI = 0;
  /** background (call every frame; free once done): build the drawn-ground grid in ~3 ms slices, then vet one
   *  candidate per call */
  function idle() {
    if (!buildSurface(3)) return;
    while (idleI < cands.length && vetted.has(cands[idleI])) idleI++;
    if (idleI < cands.length) vet(cands[idleI]);
  }

  /**
   * players: [{x, z}] (alive). opts: { near: {x, z} } -> the valid spot nearest to `near` (debug), else the balanced one.
   * returns { x, y, z, score, spread, dmin, fallback, n, vet } (y: the drawn ground the crate stands on)
   */
  function choose(players, rand, opts = {}) {
    const pool = cands.length ? cands : fallback;
    if (!pool.length) return null;
    const take = (c, extra) => { const v = vet(c); return { ...c, y: v.ok ? v.y : surfaceY(c.x, c.z, c.y), vet: v.ok ? 'ok' : v.why, ...extra }; };
    if (opts.near) {
      const byD = pool.map((c) => ({ c, d: Math.hypot(c.x - opts.near.x, c.z - opts.near.z) })).sort((a, b) => a.d - b.d);
      const best = byD.slice(0, L.vetTries).find((s) => vet(s.c).ok) || byD[0];
      return take(best.c, { offset: best.d, n: pool.length });
    }
    const scored = pool.map((c) => {
      const ds = players.map((p) => Math.hypot(p.x - c.x, p.z - c.z));
      const dmin = ds.length ? Math.min(...ds) : Infinity;
      const mean = ds.length ? ds.reduce((a, b) => a + b, 0) / ds.length : 0;
      const spread = ds.length > 1 ? Math.sqrt(ds.reduce((a, b) => a + (b - mean) * (b - mean), 0) / ds.length) : 0;
      return { c, dmin, spread };
    });
    let use = scored.filter((s) => s.dmin >= L.minPlayerDist);
    if (!use.length) { const far = Math.max(...scored.map((s) => s.dmin)); use = scored.filter((s) => s.dmin >= far - 2); } // when impossible: the most distant ones
    for (const s of use) s.score = s.spread + rand() * L.randomness;
    use.sort((a, b) => a.score - b.score);
    // the best-scored spot whose drawn ground passes; already-vetted bad ones are skipped for free
    let best = null, tries = 0;
    for (const s of use) {
      const known = vetted.get(s.c);
      if (known) { if (known.ok) { best = s; break; } continue; }
      if (tries++ >= L.vetTries) continue;
      if (vet(s.c).ok) { best = s; break; }
    }
    best ||= use[0];
    return take(best.c, { score: best.score, spread: best.spread, dmin: best.dmin, n: use.length });
  }
  /** is (x, z) a valid landing spot by the static rules + the drawn ground (tests / debug) */
  function check(x, z) {
    let wall = Infinity, bnd = Infinity;
    for (const s of walls) wall = Math.min(wall, distSeg(x, z, s));
    for (const e of edges) bnd = Math.min(bnd, distSeg(x, z, e));
    const y = world.groundAt(x, z, g0 + 3);
    let lo = y, hi = y;
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, gy = world.groundAt(x + Math.cos(a) * L.flatRadius, z + Math.sin(a) * L.flatRadius, y + 1.5); lo = Math.min(lo, gy); hi = Math.max(hi, gy); }
    const drawn = vetPoint(x, z, y);
    return { wall, bounds: bnd, flat: hi - lo, inside: pointInPoly(x, z, B), drawn, ok: wall >= L.wallClearance && bnd >= L.boundsClearance && hi - lo <= L.flatTol + 1e-6 };
  }
  return { candidates: cands, fallback, stats, choose, check, walls, vet, vetted, idle, surfaceY, drawnAt, buildSurface };
}
