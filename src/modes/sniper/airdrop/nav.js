// 狙击对局 Sniper Duel — 空投 Airdrop: walk grid + A* for the bots' way to a drop or to an overwatch spot. The base
// bots walk straight lines between patrol points and pick another point when stuck; a drop is one exact place, so
// they need a way round trees, benches, cover and the cover boards.
//   grid    cells of airdropConfig bots.nav.cell metres over the arena bounds. A cell is open when a body-size probe
//           at its centre is not pushed by the movement resolver (campus colliders, cover, cover boards, the bounds).
//           Probed lazily (and ahead of time in idle() slices); cells near cover boards are re-probed when they come
//           or go; a cell a bot got stuck in front of is closed.
//   path    8-neighbour A* (no corner cutting), then string-pulled: a waypoint is skipped while a body-wide straight
//           walk past it is clear (rays at 0.32 m and 1.0 m above the feet, 0.3 m either side).
// Host only (bots run there); nothing is built until a bot asks or the host idles with bots in the match.
import * as THREE from 'three';

const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];

export function createNav(world, arena, C) {
  const N = C.bots.nav;
  const xs = arena.bounds.map((p) => p[0]), zs = arena.bounds.map((p) => p[1]);
  const minX = Math.min(...xs), minZ = Math.min(...zs), CELL = N.cell;
  const GX = Math.ceil((Math.max(...xs) - minX) / CELL), GZ = Math.ceil((Math.max(...zs) - minZ) / CELL), NC = GX * GZ;
  const g0 = world.groundAt(arena.center.x, arena.center.z, 5);
  const open = new Int8Array(NC).fill(-1); // -1 not probed, 0 blocked, 1 open
  const gScore = new Float32Array(NC), from = new Int32Array(NC), seen = new Uint32Array(NC), done = new Uint32Array(NC);
  let stamp = 0, idleK = 0;
  const probe = new THREE.Vector3(), rA = new THREE.Vector3(), rB = new THREE.Vector3();
  const stats = { cells: NC, probes: 0, searches: 0, fails: 0, nodes: 0, ms: 0, version: 0 };
  const cxOf = (i) => minX + (i + 0.5) * CELL, czOf = (j) => minZ + (j + 0.5) * CELL;
  const iOf = (x) => Math.floor((x - minX) / CELL), jOf = (z) => Math.floor((z - minZ) / CELL);

  function isOpen(i, j) {
    if (i < 0 || j < 0 || i >= GX || j >= GZ) return false;
    const k = j * GX + i;
    if (open[k] >= 0) return open[k] === 1;
    stats.probes++;
    const x = cxOf(i), z = czOf(j);
    let ok = world.inside(x, z);
    if (ok) {
      probe.set(x, world.groundAt(x, z, g0 + 0.6), z);
      world.resolve(probe, N.probeRadius, 1.8);
      ok = Math.abs(probe.x - x) + Math.abs(probe.z - z) < 1e-3;
    }
    open[k] = ok ? 1 : 0;
    return ok;
  }
  const openAt = (x, z) => isOpen(iOf(x), jOf(z));
  /** re-probe the cells within r of (x, z) (cover boards came or went); running paths re-plan */
  function invalidate(x, z, r) {
    const i0 = Math.max(0, iOf(x - r)), i1 = Math.min(GX - 1, iOf(x + r)), j0 = Math.max(0, jOf(z - r)), j1 = Math.min(GZ - 1, jOf(z + r));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) open[j * GX + i] = -1;
    stats.version++;
  }
  /** close the cell at (x, z): a bot could not get through there */
  function block(x, z) {
    const i = iOf(x), j = jOf(z);
    if (i >= 0 && j >= 0 && i < GX && j < GZ) { open[j * GX + i] = 0; stats.version++; }
  }
  /** a body-wide straight walk from a to b (feet at y) is clear of walls and stays inside the bounds */
  function clear(ax, az, bx, bz, y = g0) {
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    if (L < 1e-3) return true;
    for (let s = 1; s < L; s += 1) if (!world.inside(ax + (dx * s) / L, az + (dz * s) / L)) return false;
    const px = (-dz / L) * 0.3, pz = (dx / L) * 0.3;
    for (const hgt of [0.32, 1.0]) for (let s = -1; s <= 1; s++) {
      rA.set(ax + px * s, y + hgt, az + pz * s); rB.set(bx + px * s, y + hgt, bz + pz * s);
      if (!world.los(rA, rB)) return false;
    }
    return true;
  }
  function nearestOpen(i, j) {
    if (isOpen(i, j)) return j * GX + i;
    for (let r = 1; r <= 3; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) === r && isOpen(i + di, j + dj)) return (j + dj) * GX + i + di;
    }
    return -1;
  }
  // binary min-heap of cell indices keyed by f
  const hk = [], hf = [];
  function hPush(k, f) {
    let n = hk.length; hk.push(k); hf.push(f);
    while (n > 0) { const p = (n - 1) >> 1; if (hf[p] <= f) break; hk[n] = hk[p]; hf[n] = hf[p]; n = p; }
    hk[n] = k; hf[n] = f;
  }
  function hPop() {
    const top = hk[0], k = hk.pop(), f = hf.pop(), L = hk.length;
    if (L) {
      let n = 0;
      for (;;) { let c = 2 * n + 1; if (c >= L) break; if (c + 1 < L && hf[c + 1] < hf[c]) c++; if (hf[c] >= f) break; hk[n] = hk[c]; hf[n] = hf[c]; n = c; }
      hk[n] = k; hf[n] = f;
    }
    return top;
  }
  /** waypoints [{ x, z }] from (fx, fz) to (tx, tz), the last one the target itself; null when there is no way */
  function path(fx, fz, tx, tz) {
    const t0 = performance.now(); stats.searches++;
    const S = nearestOpen(iOf(fx), jOf(fz)), G = nearestOpen(iOf(tx), jOf(tz));
    if (S < 0 || G < 0) { stats.fails++; return null; }
    if (++stamp === 0xffffffff) { seen.fill(0); done.fill(0); stamp = 1; }
    const gi = G % GX, gj = (G / GX) | 0;
    const heur = (k) => { const di = Math.abs((k % GX) - gi), dj = Math.abs(((k / GX) | 0) - gj); return Math.max(di, dj) + (Math.SQRT2 - 1) * Math.min(di, dj); };
    hk.length = 0; hf.length = 0;
    seen[S] = stamp; gScore[S] = 0; from[S] = -1; hPush(S, heur(S));
    let nodes = 0, found = false;
    while (hk.length) {
      const k = hPop();
      if (done[k] === stamp) continue;
      done[k] = stamp;
      if (k === G) { found = true; break; }
      if (++nodes > N.maxNodes) break;
      const i = k % GX, j = (k / GX) | 0;
      for (const [di, dj, c] of NB) {
        const ni = i + di, nj = j + dj;
        if (!isOpen(ni, nj) || (di && dj && (!isOpen(i + di, j) || !isOpen(i, j + dj)))) continue;
        const nk = nj * GX + ni, ng = gScore[k] + c;
        if (done[nk] === stamp || (seen[nk] === stamp && ng >= gScore[nk])) continue;
        seen[nk] = stamp; gScore[nk] = ng; from[nk] = k; hPush(nk, ng + heur(nk));
      }
    }
    stats.nodes = nodes;
    if (!found) { stats.fails++; stats.ms = +(performance.now() - t0).toFixed(2); return null; }
    const cells = [];
    for (let k = G; k >= 0; k = from[k]) cells.push({ x: cxOf(k % GX), z: czOf((k / GX) | 0) });
    cells.reverse();
    cells.push({ x: tx, z: tz });
    // string pulling: from each kept point, jump to the furthest of the next few that is straight-walkable
    const out = []; let c = { x: fx, z: fz }, ci = 0;
    while (ci < cells.length - 1) {
      let nx = ci + 1;
      for (let j = Math.min(cells.length - 1, ci + N.lookahead); j > ci + 1; j--) if (clear(c.x, c.z, cells[j].x, cells[j].z)) { nx = j; break; }
      out.push(cells[nx]); c = cells[nx]; ci = nx;
    }
    if (!out.length) out.push({ x: tx, z: tz });
    stats.ms = +(performance.now() - t0).toFixed(2);
    return out;
  }
  /** probe cells ahead of time for budgetMs (the host calls it every frame while bots play) */
  function idle(budgetMs = N.idleMs) {
    if (idleK >= NC) return;
    const t0 = performance.now();
    while (idleK < NC && performance.now() - t0 < budgetMs) {
      for (let n = 0; n < 32 && idleK < NC; n++, idleK++) isOpen(idleK % GX, (idleK / GX) | 0);
    }
  }
  return { path, clear, openAt, invalidate, block, idle, stats, grid: { GX, GZ, CELL, minX, minZ }, built: () => idleK >= NC };
}
