// Southwest Corridor: Orange Line + Northeast Corridor in an open cut between Ruggles and Mass Ave,
// Ruggles Station (concourse hall over the tracks + arched glass busway canopy), Mass Ave station headhouse.
import * as THREE from 'three';
import { Path, resample, simplify, offsetPts, sweep, worldUVs, box, cyl, beam, yawOf } from './common.js';
import { chain, trackbed } from './track.js';
import { signGeom2, tDisc, totem } from './stations.js';
import { flatGeometry, prism, centroid } from '../../core/util.js';

const FLOOR = -6.0, RAILY = -5.6;

function trackGeom(B, pts, y, third) {
  pts = simplify(resample(pts, 2));
  for (const side of [-0.7175, 0.7175]) B.add('rail', sweep(pts, [[side + 0.04, y - 0.15], [side + 0.04, y], [side - 0.04, y], [side - 0.04, y - 0.15]]));
  if (third) B.add('ties', sweep(pts, [[-1.45, y - 0.2], [-1.45, y - 0.02], [-1.75, y - 0.02], [-1.75, y - 0.2]]));
  B.add('ballast', worldUVs(sweep(pts, [[1.7, FLOOR], [1.4, y - 0.18], [-1.4, y - 0.18], [-1.7, FLOOR]])));
  B.add('trackbed', trackbed(pts, y - 0.12));   // painted sleepers (were ~60k tris of boxes)
}

function pca(points) {
  const [cx, cz] = centroid(points);
  let sxx = 0, szz = 0, sxz = 0;
  for (const [x, z] of points) { sxx += (x - cx) ** 2; szz += (z - cz) ** 2; sxz += (x - cx) * (z - cz); }
  const ang = 0.5 * Math.atan2(2 * sxz, sxx - szz);
  const ux = Math.cos(ang), uz = Math.sin(ang);
  let a0 = Infinity, a1 = -Infinity, w = 0;
  for (const [x, z] of points) {
    const a = (x - cx) * ux + (z - cz) * uz, b = -(x - cx) * uz + (z - cz) * ux;
    a0 = Math.min(a0, a); a1 = Math.max(a1, a); w = Math.max(w, Math.abs(b));
  }
  return { cx, cz, ux, uz, a0, a1, w };
}

export function buildCorridor(G) {
  const { ctx, B } = G;
  const rails = ctx.data.rails;
  const subway = rails.filter((r) => r.t === 'subway');
  const sb = chain(subway, [1345.8, -872.1], 4000);
  const nb = chain(subway, [-321.4, 703.3], 4000);
  const R = new Path(sb.pts), N = new Path(nb.pts);
  const sMass = R.project(398, -108).s;
  const sHallA = R.project(6, 314).s, sHallB = R.project(-66, 393).s;
  const sPortal = R.project(-95, 434).s;
  const box2 = (p) => p.every((q) => q[0] > -130 && q[0] < 480 && q[1] > -200 && q[1] < 470);
  const tracks = rails.filter((r) => (r.t === 'subway' || r.t === 'rail') && r.tunnel !== 'yes' && box2(r.p));
  const tPaths = tracks.map((r) => new Path(r.p));

  // lateral extent of the cut along the reference (southbound Orange Line) track
  const S = [], dl = [], dr = [];
  for (let s = sMass - 2; s <= sPortal + 6; s += 4) {
    const a = R.at(s);
    let mn = 0, mx = 0;
    for (const P of tPaths) {
      const q = P.project(a.x, a.z);
      if (q.dist > 32) continue;
      const along = Math.abs(q.d) - q.dist; // ~0 when perpendicular foot is interior
      if (Math.abs(along) > 0.5) continue;
      // side relative to the reference track R (q.d's sign depends on each OSM way's direction: NEC ways that run
      // opposite to R were counted on the wrong side -> cut ~18 m too wide on the Snell side near the ISEC bridge)
      const f = P.at(q.s);
      const o = (f.x - a.x) * a.nx + (f.z - a.z) * a.nz;
      mn = Math.min(mn, o); mx = Math.max(mx, o);
    }
    S.push(s); dl.push(mx + 3.0); dr.push(mn - 3.0);
  }
  const sm = (arr) => arr.map((_, i) => { let m = -Infinity; for (let k = -3; k <= 3; k++) { const v = arr[Math.max(0, Math.min(arr.length - 1, i + k))]; m = Math.max(m, Math.abs(v)); } return Math.sign(arr[i] || 1) * m; });
  const DL = sm(dl), DR = sm(dr);
  const wallAt = (i, left) => R.off(S[i], left ? DL[i] : DR[i]);
  const range = (s0, s1) => { const idx = []; S.forEach((s, i) => { if (s >= s0 - 0.01 && s <= s1 + 0.01) idx.push(i); }); return idx; };

  const openRanges = [[sMass, sHallA], [sHallB, sPortal]];
  for (const [s0, s1] of openRanges) {
    const idx = range(s0, s1);
    if (idx.length < 2) continue;
    const L = idx.map((i) => wallAt(i, true)), Rr = idx.map((i) => wallAt(i, false));
    const poly = L.concat(Rr.slice().reverse());
    B.add('ballast', flatGeometry(poly, FLOOR - 0.01));
    // walls with parapet + fence
    B.add('wall', sweep(L, [[0.45, 0], [0.45, 1.0], [0, 1.0], [0, FLOOR - 0.05]]));
    B.add('wall', sweep(Rr, [[0, FLOOR - 0.05], [0, 1.0], [-0.45, 1.0], [-0.45, 0]]));
    B.add('picket', sweep(offsetPts(L, 0.22), [[0, 1.0], [0, 2.15]]));
    // NW picket skipped along x-z 135.5..430: site-robinson-lane (core) draws its own chain-link + ivy wall there; it starts
    // at the NE end face of the footbridge ramp (columbus-garage-footbridge, x-z = 135.55), so the picket runs behind the ramp up to it
    { const pk = offsetPts(Rr, -0.22), runs = [[]];
      const T0 = 135.5, T1 = 430, tOf = (p) => (p[0] ?? p.x) - (p[1] ?? p.z);
      const cut = (p, q, tc) => { const f = (tc - tOf(p)) / (tOf(q) - tOf(p)); return [(p[0] ?? p.x) + ((q[0] ?? q.x) - (p[0] ?? p.x)) * f, (p[1] ?? p.z) + ((q[1] ?? q.z) - (p[1] ?? p.z)) * f]; };
      let prev = null;
      for (const p of pk) {
        const t = tOf(p), skip = t > T0 && t < T1;
        // clip exactly at the skip bounds (samples are ~4 m apart), so the picket meets the ramp end face / fence ends
        if (prev) { const ps = tOf(prev) > T0 && tOf(prev) < T1;
          if (!ps && skip) for (const tc of [T0, T1]) if ((tOf(prev) - tc) * (t - tc) < 0) runs[runs.length - 1].push(cut(prev, p, tc));
          if (ps && !skip) { for (const tc of [T0, T1]) if ((tOf(prev) - tc) * (t - tc) < 0) { if (runs[runs.length - 1].length) runs.push([]); runs[runs.length - 1].push(cut(prev, p, tc)); } } }
        if (skip) { if (runs[runs.length - 1].length) runs.push([]); } else runs[runs.length - 1].push(p);
        prev = p;
      }
      for (const r of runs) if (r.length > 1) B.add('picket', sweep(r, [[0, 1.0], [0, 2.15]])); }
    ctx.colliders.addPolyline(L, -7, 3); ctx.colliders.addPolyline(Rr, -7, 3);
    // drainage/utility ledge texture band along walls: pilasters every 12 m
    const LP = new Path(L), RP = new Path(Rr);
    for (const [P, o] of [[LP, -0.15], [RP, 0.15]]) for (let s = 6; s < P.length; s += 12) {
      const a = P.at(s);
      B.add('wall', box(0.6, 7, 0.3, a.x + a.nx * o, FLOOR + 3.5, a.z + a.nz * o, yawOf(a.dx, a.dz)));
    }
    G.caps.push(L.map((p, i) => p).concat(Rr.slice().reverse()));
    // transverse portal/headwalls at the ends that enter covered sections
    for (const [s, sgn] of [[s0, -1], [s1, 1]]) {
      const i = sgn < 0 ? idx[0] : idx[idx.length - 1];
      const a = R.at(S[i]);
      const w = DL[i] - DR[i] + 0.9, mid = (DL[i] + DR[i]) / 2;
      const cx = a.x + a.nx * mid, cz = a.z + a.nz * mid, yaw = yawOf(a.dx, a.dz);
      const covered = s === sHallA || s === sHallB;
      // lintel (deck edge / headwall) from -0.9 to 1.0
      B.add('wall', box(0.8, 1.9, w, cx + a.dx * sgn * 0.4, 0.05, cz + a.dz * sgn * 0.4, yaw));
      if (!covered) {
        // tunnel mouth beyond: dark box
        const g = box(30, -0.9 - FLOOR, w - 1.0, cx + a.dx * sgn * 15.8, (FLOOR - 0.9) / 2, cz + a.dz * sgn * 15.8, yaw);
        B.add('tunnel', g);
        B.add('black', box(0.1, -0.9 - FLOOR, w - 1.0, cx + a.dx * sgn * 30, (FLOOR - 0.9) / 2, cz + a.dz * sgn * 30, yaw));
      }
    }
  }
  // covered section under Ruggles: ceiling (deck soffit), floor, side walls
  {
    const idx = range(sHallA, sHallB);
    const L = idx.map((i) => wallAt(i, true)), Rr = idx.map((i) => wallAt(i, false));
    const poly = L.concat(Rr.slice().reverse());
    B.add('ballast', flatGeometry(poly, FLOOR - 0.01));
    B.add('tunnel', flatGeometry(poly, -0.9, [], true));
    B.add('tunnel', sweep(L, [[0, FLOOR], [0, -0.9]]));
    B.add('tunnel', sweep(Rr, [[0, FLOOR], [0, -0.9]]));
    for (let k = 0; k < idx.length; k += 3) {
      const a = R.at(S[idx[k]]);
      for (const o of [DL[idx[k]] - 0.4, DR[idx[k]] + 0.4]) B.add('lamp', box(1.2, 0.06, 0.2, a.x + a.nx * o, -1.0, a.z + a.nz * o, yawOf(a.dx, a.dz)));
    }
  }
  // tracks (incl. under the station)
  for (const r of tracks) {
    if (r.t === 'platform') continue;
    trackGeom(B, r.p, RAILY, r.t === 'subway');
  }
  // NEC catenary portals (Amtrak electrification) every ~60 m over the commuter-rail tracks
  const nec = tracks.filter((r) => r.t === 'rail').map((r) => new Path(r.p));
  for (const [s0, s1] of openRanges) for (let s = s0 + 20; s < s1 - 10; s += 60) {
    const a = R.at(s);
    let mn = Infinity, mx = -Infinity;
    for (const P of nec) { const q = P.project(a.x, a.z); if (q.dist < 32 && Math.abs(Math.abs(q.d) - q.dist) < 0.5) { const f = P.at(q.s), o = (f.x - a.x) * a.nx + (f.z - a.z) * a.nz; mn = Math.min(mn, o); mx = Math.max(mx, o); } }
    if (mn === Infinity) continue;
    const yaw = yawOf(a.dx, a.dz), top = RAILY + 7.6;
    const p1 = [a.x + a.nx * (mn - 2.4), a.z + a.nz * (mn - 2.4)], p2 = [a.x + a.nx * (mx + 2.4), a.z + a.nz * (mx + 2.4)];
    for (const p of [p1, p2]) B.add('pole', box(0.3, top - FLOOR, 0.3, p[0], (top + FLOOR) / 2, p[1], yaw));
    B.add('pole', beam([p1[0], top, p1[1]], [p2[0], top, p2[1]], 0.25, 0.35));
    for (const P of nec) {
      const q = P.project(a.x, a.z); if (q.dist > 32) continue;
      const pp = P.at(q.s);
      B.add('insul', box(0.08, 1.4, 0.08, pp.x, top - 0.75, pp.z));
    }
  }
  // NEC catenary wires
  for (const P of nec) {
    let prev = null;
    for (let s = 0; s <= P.length; s += 10) {
      const a = P.at(s);
      if (a.x > 400) break;
      const cur = [a.x, RAILY + 5.3, a.z];
      if (prev) G.wires.push(...prev, ...cur, prev[0], prev[1] + 1.2, prev[2], cur[0], cur[1] + 1.2, cur[2]);
      prev = cur;
    }
  }

  // platforms in the cut (commuter rail high-level + Orange Line island under the station)
  const plats = rails.filter((r) => r.t === 'platform' && /^Ruggles - (Commuter Rail|Orange)/.test(r.name || '') && r.tunnel !== 'yes');
  for (const pl of plats) {
    const top = RAILY + 1.15;
    const { walls, roof } = prism(pl.p, FLOOR, top);
    B.add('concrete', walls); B.add('concrete', roof);
    // yellow edge
    const ax = pca(pl.p);
    // canopy only at Ruggles itself: the platform ends towards ISEC are open (Commons "Northeastern University MBTA Railway")
    if (pl.name.includes('Commuter') && !pl.tunnel && Math.hypot(ax.cx - 15, ax.cz - 375) < 110) {
      // canopy: columns along the axis, roof slab
      const n = Math.max(2, Math.floor((ax.a1 - ax.a0) / 9));
      for (let i = 0; i <= n; i++) {
        const t = ax.a0 + 3 + (i / n) * (ax.a1 - ax.a0 - 6);
        const x = ax.cx + ax.ux * t, z = ax.cz + ax.uz * t;
        B.add('steelDark', cyl(0.12, 3.1, x, top, z, 8));
      }
      const L = ax.a1 - ax.a0 - 2;
      const g = box(L, 0.15, Math.max(3, ax.w * 2 + 0.6), ax.cx + ax.ux * (ax.a0 + ax.a1) / 2, top + 3.15, ax.cz + ax.uz * (ax.a0 + ax.a1) / 2, -Math.atan2(ax.uz, ax.ux));
      B.add('roof', g);
      B.add('lamp', box(L - 1, 0.03, 0.3, ax.cx + ax.ux * (ax.a0 + ax.a1) / 2, top + 3.06, ax.cz + ax.uz * (ax.a0 + ax.a1) / 2, -Math.atan2(ax.uz, ax.ux)));
    }
  }

  // Round 2: the ruggles-station module (replaces w29803203) owns the hall + busway canopy.
  const rugglesOwned = G.ctx.isOverridden && G.ctx.isOverridden({ id: 'w29803203' });
  if (!rugglesOwned) {
    buildRugglesHall(G, R, S, DL, DR, range(sHallA, sHallB));
    buildBuswayCanopy(G);
  }
  buildMassAve(G);

  // Orange Line train routes
  const sRugN = N.project(-37, 375).s, sMassN = N.project(402, -105).s, sPortN = N.project(-95, 434).s;
  const sRugS = R.project(-37, 375).s;
  const orange = [
    { path: N, stops: [sRugN, sMassN - 10], sStart: Math.max(130, sPortN - 320), sEnd: sMassN + 400, yFn: () => RAILY, hideBefore: sPortN - 45, hideAfter: sMassN + 50 },
    { path: R, stops: [sMass + 15, sRugS], sStart: Math.max(130, sMass - 380), sEnd: sPortal + 400, yFn: () => RAILY, hideBefore: sMass - 40, hideAfter: sPortal + 45 },
  ];
  return { orange };
}

// Ruggles concourse hall: brick base, glazed upper walls, barrel-vaulted glass clerestory along the axis
function buildRugglesHall(G, R, S, DL, DR, idx) {
  const { B, ctx } = G;
  if (idx.length < 2) return;
  const sA = S[idx[0]] - 2, sB = S[idx[idx.length - 1]] + 2;
  const oL = Math.max(...idx.map((i) => DL[i])) + 0.6, oR = Math.min(...idx.map((i) => DR[i])) - 0.6;
  const ax0 = R.at(sA), ax1 = R.at(sB);
  // straight hall aligned with the chord
  const dx = ax1.x - ax0.x, dz = ax1.z - ax0.z, Lh = Math.hypot(dx, dz);
  const ux = dx / Lh, uz = dz / Lh, nx = uz, nz = -ux;
  const P = (a, o) => [ax0.x + ux * a + nx * o, ax0.z + uz * a + nz * o];
  const poly = [P(0, oL), P(Lh, oL), P(Lh, oR), P(0, oR)];
  const H1 = 3.4, H2 = 7.0;
  const base = prism(poly, 0, H1);
  B.add('redBrick', base.walls);
  const up = prism(poly, H1, H2);
  B.add('darkGlass', up.walls);
  B.add('roof', prism(poly, H2, H2 + 0.45).walls);
  B.add('roof', flatGeometry(poly, H2 + 0.45));
  // mullions
  const yaw = yawOf(ux, uz);
  for (let a = 0; a <= Lh; a += 3) for (const o of [oL, oR]) { const p = P(a, o + (o > 0 ? 0.02 : -0.02)); B.add('steel', box(0.12, H2 - H1, 0.12, p[0], (H1 + H2) / 2, p[1], yaw)); }
  for (const o of [oL, oR]) { const p = P(Lh / 2, o + (o > 0 ? 0.04 : -0.04)); B.add('steel', box(Lh, 0.18, 0.1, p[0], H1 + 0.1, p[1], yaw)); }
  // barrel vault clerestory
  const vw = Math.min(14, (oL - oR) * 0.55), rise = 3.6, mid = (oL + oR) / 2;
  const prof = [];
  for (let k = 0; k <= 12; k++) { const t = k / 12, o = mid + vw / 2 - t * vw; prof.push([o, H2 + 0.45 + Math.sin(Math.PI * t) * rise]); }
  const axis = [P(1, 0), P(Lh - 1, 0)];
  B.add('glassRoof', sweep(axis, prof));
  for (let a = 1; a <= Lh - 1; a += 3.2) {
    const pts = prof.map(([o, y]) => { const p = P(a, o); return [p[0], y, p[1]]; });
    for (let k = 1; k < pts.length; k++) B.add('steel', beam(pts[k - 1], pts[k], 0.12, 0.18));
  }
  for (const o of [mid + vw / 2, mid - vw / 2]) { const p = P(Lh / 2, o); B.add('steel', box(Lh - 2, 0.35, 0.35, p[0], H2 + 0.6, p[1], yaw)); }
  // end gables of the vault
  for (const a of [1, Lh - 1]) {
    const pts = prof.map(([o, y]) => P(a, o));
    // triangle fan as glass
    const pos = [];
    const c = P(a, mid);
    for (let k = 1; k < prof.length; k++) pos.push(c[0], H2 + 0.45, c[1], pts[k - 1][0], prof[k - 1][1], pts[k - 1][1], pts[k][0], prof[k][1], pts[k][1]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    B.add('glassRoof', g);
  }
  ctx.colliders.addPolygon(poly, 0, H2 + 4);
  // entrance canopies + doors on both long sides, signs
  for (const [o, sgn] of [[oL, 1], [oR, -1]]) {
    for (const a of [Lh * 0.3, Lh * 0.7]) {
      const p = P(a, o + sgn * 0.03);
      B.add('black', box(5, 2.6, 0.06, p[0], 1.3, p[1], yaw));
      const q = P(a, o + sgn * 1.6);
      B.add('roof', box(7, 0.25, 3.2, q[0], 3.3, q[1], yaw));
      B.add('lamp', box(6, 0.03, 2.4, q[0], 3.16, q[1], yaw));
    }
    // RUGGLES sign above the brick base
    const p = P(Lh / 2, o + sgn * 0.08);
    for (const g of signGeom2(6.4, 0.8, 5)) {
      if (sgn < 0) g.rotateY(Math.PI);
      g.rotateY(yaw); g.translate(p[0], H1 + 0.9, p[1]);
      B.add('signs', g);
    }
    // T roundels on the facade
    for (const a of [Lh * 0.3 - 4, Lh * 0.7 + 4]) {
      const q = P(a, o + sgn * 0.1);
      const d = tDisc(0.9); d.rotateY(yaw + (sgn > 0 ? Math.PI : 0)); d.translate(q[0], H1 + 1.3, q[1]);
      B.add('tlogo', d);
    }
  }
  // totems at the NU-side plaza
  const t1 = P(Lh * 0.5, oL + 6);
  totem(G, { x: t1[0], z: t1[1], yaw }, 0, 5, 0.15, 4.2);
  G.ruggles = { poly, P, Lh, oL, oR };
}

// The long arched glass canopy over the Ruggles busway (bus platforms A & B)
function buildBuswayCanopy(G) {
  const { B, ctx } = G;
  const plats = ctx.data.rails.filter((r) => r.t === 'platform' && /^Ruggles - Bus/.test(r.name || ''));
  if (!plats.length) return;
  const pts = [];
  for (const p of plats) { const c = centroid(p.p); if (Math.hypot(c[0] - 15, c[1] - 375) < 50) pts.push(...p.p); }
  // bus platforms (raised islands)
  for (const p of plats) {
    const c = centroid(p.p); if (Math.hypot(c[0] - 15, c[1] - 375) > 60) continue;
    const pr = prism(p.p, 0, 0.25);
    B.add('curb', pr.walls); B.add('pavers', pr.roof);
    ctx.walkable.addFlat(p.p, 0.25);
  }
  const ax = pca(pts);
  const hw = ax.w + 1.5, a0 = ax.a0 + 2, a1 = ax.a1 - 2;
  const nx = -ax.uz, nz = ax.ux;
  const P = (a, o) => [ax.cx + ax.ux * a + nx * o, ax.cz + ax.uz * a + nz * o];
  B.add('busway', flatGeometry([P(a0 - 4, hw + 1.5), P(a1 + 4, hw + 1.5), P(a1 + 4, -hw - 1.5), P(a0 - 4, -hw - 1.5)], 0.05));
  const spring = 4.6, rise = 5.2;
  const prof = [];
  const NSEG = 16;
  for (let k = 0; k <= NSEG; k++) { const t = k / NSEG; prof.push([hw - 2 * hw * t, spring + Math.sin(Math.PI * t) * rise]); }
  // glass barrel in bays (glazing) with steel ribs every 4.5 m
  const axis = [P(a0, 0), P(a1, 0)];
  B.add('glassRoof', sweep(axis, prof));
  const yaw = yawOf(ax.ux, ax.uz);
  for (let a = a0; a <= a1 + 0.01; a += (a1 - a0) / Math.round((a1 - a0) / 4.5)) {
    const p3 = prof.map(([o, y]) => { const p = P(a, o); return [p[0], y, p[1]]; });
    for (let k = 1; k < p3.length; k++) B.add('steel', beam(p3[k - 1], p3[k], 0.16, 0.3));
    // columns (tree-like pairs)
    for (const o of [hw, -hw]) {
      const p = P(a, o);
      if (Math.round((a - a0) / 4.5) % 2 === 0) {
        B.add('steel', cyl(0.18, spring, p[0], 0, p[1], 10));
        ctx.colliders.addCircle(p[0], p[1], 0.25, 0, spring);
      }
    }
  }
  // longitudinal purlins
  for (let k = 0; k <= NSEG; k += 2) {
    const [o, y] = prof[k];
    const pa = P(a0, o), pb = P(a1, o);
    B.add('steel', beam([pa[0], y, pa[1]], [pb[0], y, pb[1]], k === 0 || k === NSEG ? 0.35 : 0.08, k === 0 || k === NSEG ? 0.45 : 0.08));
  }
  // lights hung under the ridge
  for (let a = a0 + 3; a < a1; a += 9) { const p = P(a, 0); B.add('lamp', box(1.2, 0.08, 0.4, p[0], spring + rise - 1.4, p[1], yaw)); B.add('steelDark', box(0.03, 1.2, 0.03, p[0], spring + rise - 0.8, p[1])); }
  // bus berth signs with T logo
  for (const a of [a0 + 6, (a0 + a1) / 2, a1 - 6]) {
    const p = P(a, 0);
    totem(G, { x: p[0], z: p[1], yaw }, 0, 5, 0.25, 3.0);
  }
}

// Massachusetts Avenue Orange Line station: low brick + glass headhouse over the platforms
function buildMassAve(G) {
  const { B, ctx } = G;
  const b = ctx.data.buildings.find((x) => x.id === 'w29600101');
  if (!b) return;
  const H1 = 3.2, H2 = 5.6;
  const lo = prism(b.p, 0, H1), hi = prism(b.p, H1, H2);
  B.add('redBrick', lo.walls); B.add('darkGlass', hi.walls);
  B.add('roof', prism(b.p, H2, H2 + 0.5).walls); B.add('roof', flatGeometry(b.p, H2 + 0.5));
  ctx.colliders.addPolygon(b.p, 0, H2 + 1);
  // entrance canopy + signs at the Mass Ave (south-east) end and the Columbus Ave end
  const ends = [[[473.4, -199], 'se'], [[399, -106], 'nw']];
  const ax = pca(b.p);
  const yaw = yawOf(ax.ux, ax.uz);
  for (const [p] of ends) {
    totem(G, { x: p[0] + 3 * Math.sign(p[0] - ax.cx) * ax.ux - 4 * ax.uz, z: p[1] + 3 * Math.sign(p[0] - ax.cx) * ax.uz + 4 * ax.ux, yaw }, 0, 6, 0.15, 4.0);
  }
  // long-side signs
  for (const sgn of [1, -1]) {
    const o = ax.w + 0.12;
    const x = ax.cx - ax.uz * o * sgn, z = ax.cz + ax.ux * o * sgn;
    for (const g of signGeom2(9, 1.1, 6)) { g.rotateY(yaw + (sgn > 0 ? 0 : Math.PI) + Math.PI); g.translate(x, H1 + 1.0, z); B.add('signs', g); }
  }
}
