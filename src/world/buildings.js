// Generic procedural buildings: every near OSM building not hand-modelled by a landmark module.
// Classifies each footprint into a Boston building type (rowhouse/brownstone, Fenway apartment block,
// triple-decker, Northeastern brick, concrete, glass tower, garage, church, commercial...) and builds merged
// geometry with a single atlas-tiled facade material (see buildings/atlas.js + material.js).
import * as THREE from 'three';
import { rng, pointInPoly, signedArea, bbox } from '../core/util.js';
import { createAtlas, T } from './buildings/atlas.js';
import { createFacadeMaterial } from './buildings/material.js';
import { Builder, orient, cleanRing, insetRing, insetOk } from './buildings/geom.js';
import { classify, stats } from './buildings/classify.js';

export const replaces = [];

const CHUNK = 420;
const ROAD_T = new Set(['primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'trunk', 'living_street', 'primary_link', 'secondary_link', 'pedestrian']);
const MAIN_T = new Set(['primary', 'secondary', 'trunk']);

// ---------- spatial grid for segments / points ----------
function segGrid(cell) {
  const g = new Map(), key = (a, b) => a * 100003 + b;
  return {
    addSeg(x1, z1, x2, z2, data) {
      const s = { x1, z1, x2, z2, data };
      for (let cx = Math.floor(Math.min(x1, x2) / cell); cx <= Math.floor(Math.max(x1, x2) / cell); cx++)
        for (let cz = Math.floor(Math.min(z1, z2) / cell); cz <= Math.floor(Math.max(z1, z2) / cell); cz++) {
          const k = key(cx, cz); let a = g.get(k); if (!a) g.set(k, (a = [])); a.push(s);
        }
    },
    addPt(x, z, data) { const k = key(Math.floor(x / cell), Math.floor(z / cell)); let a = g.get(k); if (!a) g.set(k, (a = [])); a.push({ x1: x, z1: z, x2: x, z2: z, data }); },
    nearest(x, z, r, filter) {
      let best = Infinity, bd = null;
      for (let cx = Math.floor((x - r) / cell); cx <= Math.floor((x + r) / cell); cx++)
        for (let cz = Math.floor((z - r) / cell); cz <= Math.floor((z + r) / cell); cz++)
          for (const s of g.get(key(cx, cz)) || []) {
            if (filter && !filter(s.data)) continue;
            const ex = s.x2 - s.x1, ez = s.z2 - s.z1, L2 = ex * ex + ez * ez;
            let t = L2 > 0 ? ((x - s.x1) * ex + (z - s.z1) * ez) / L2 : 0; t = Math.max(0, Math.min(1, t));
            const d = Math.hypot(x - s.x1 - ex * t, z - s.z1 - ez * t);
            if (d < best) { best = d; bd = s.data; }
          }
      return { d: best, data: bd };
    },
  };
}

export async function build(ctx) {
  const t0 = performance.now();
  const data = ctx.data;
  const atlas = createAtlas();
  const mat = createFacadeMaterial(atlas);
  ctx.time.onChange((t) => { mat.userData.uniforms.uNight.value = t.night; });
  const tAtlas = performance.now();

  // ---------- roads & shops ----------
  const roads = segGrid(20);
  for (const r of data.roads) {
    if (!ROAD_T.has(r.t) || r.tunnel) continue;
    for (let i = 1; i < r.p.length; i++) roads.addSeg(r.p[i - 1][0], r.p[i - 1][1], r.p[i][0], r.p[i][1], { main: MAIN_T.has(r.t), w: r.w || 8 });
  }
  const shops = segGrid(20);
  for (const p of data.pois || []) if (/^shop=|restaurant|cafe|fast_food|bank|bar|pub|ice_cream|pharmacy|post_office/.test(p.kind)) shops.addPt(p.x, p.z, p);
  const roadD = (x, z, r = 40, main = false) => roads.nearest(x, z, r, main ? (d) => d.main : null).d;

  // ---------- which buildings do we render ----------
  const near = data.buildings.filter((b) => !b.far);
  const outlineHasParts = new Set();
  const skip = new Set();
  for (const b of near) {
    if (!b.part) continue;
    let sx = 0, sz = 0; for (const p of b.p) { sx += p[0]; sz += p[1]; } sx /= b.p.length; sz /= b.p.length;
    for (const o of ctx.footprints.near(sx, sz, 0)) {
      if (o === b || o.part || !pointInPoly(sx, sz, o.p)) continue;
      outlineHasParts.add(o);
      if (ctx.isReplaced(o)) skip.add(b);
    }
  }
  const todo = near.filter((b) => !ctx.isReplaced(b) && !skip.has(b) && !outlineHasParts.has(b));

  // ---------- pass 1: classify & heights ----------
  const heightOf = (b) => (b._S ? b._S.h : b.h);
  for (const b of todo) {
    const ring = orient(cleanRing(b.p));
    if (ring.length < 3 || Math.abs(signedArea(ring)) < 2) { b._S = null; continue; }
    const st = stats(ring);
    const R = rng(b.id);
    const shopNear = shops.nearest(st.cx, st.cz, Math.max(12, st.short * 0.5 + 8)).d < Math.max(12, st.short * 0.5 + 8);
    const S = classify(b, st, ctx, R, { shopNear });
    b._ring = ring; b._st = st; b._S = S;
  }

  const tCls = performance.now();
  // ---------- pass 2: geometry ----------
  const chunks = new Map();
  const chunkFor = (x, z) => {
    const k = `${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`;
    let c = chunks.get(k); if (!c) chunks.set(k, (c = new Builder()));
    return c;
  };
  // top of the building directly outside a wall (x,z = probe outside, xi,zi = probe just inside)
  const neighborTop = (b, x, z, xi, zi) => {
    let h = 0;
    for (const o of ctx.footprints.near(x, z, 0)) {
      // replaced (hand-modelled) buildings may differ from OSM: never hide our walls behind them
      if (o === b || o.type === 'roof' || (o.minh || 0) > 2 || outlineHasParts.has(o) || ctx.isReplaced(o)) continue;
      if (!pointInPoly(x, z, o.p)) continue;
      if (pointInPoly(xi, zi, o.p)) continue; // overlapping footprint, not a party wall
      h = Math.max(h, heightOf(o));
    }
    return h;
  };
  let nBuilt = 0;
  for (const b of todo) {
    const S = b._S; if (!S) continue;
    const B = chunkFor(b._st.cx, b._st.cz);
    const R = rng(b.id + 'g');
    try { buildOne(ctx, B, b, S, R, { neighborTop, roadD, shops }); nBuilt++; }
    catch (e) { console.warn('[buildings] failed', b.id, e); }
  }
  let tris = 0;
  for (const B of chunks.values()) {
    const m = B.toMesh(mat);
    if (m) { m.name = 'buildings'; ctx.scene.add(m); tris += B.idx.length / 3; }
  }
  console.log(`[module buildings-dbg] atlas ${(tAtlas - t0).toFixed(0)} ms, classify ${(tCls - tAtlas).toFixed(0)} ms, ${nBuilt} buildings, ${chunks.size} chunks, ${(tris / 1000).toFixed(0)}k tris, ${(performance.now() - t0).toFixed(0)} ms`);
}

// =====================================================================================
function buildOne(ctx, B, b, S, R, env) {
  const ring = b._ring, st = b._st;
  const seed = R();
  B.s = seed;
  const H = S.h, y0 = S.minh;
  if (S.canopy) { canopy(B, b, ring, S, H); return; }
  const holes = (b.holes || []).map((h) => orient(cleanRing(h), true)).filter((h) => h.length >= 3);

  // ---- roof type & wall top ----
  let roof = S.roof || 'flat';
  if (S.gable && ring.length === 4) roof = 'gabled';
  if (S.mansard && !holes.length) roof = 'mansard';
  if ((roof === 'gabled' || roof === 'hipped') && ring.length !== 4) roof = (roof === 'hipped' ? 'hipped' : 'flat');
  let rh = 0;
  if (roof === 'gabled' || roof === 'hipped') rh = S.rh || Math.min(st.short * (S.key === 'church' ? 0.55 : 0.32), S.key === 'church' ? 9 : 4.5);
  else if (roof === 'mansard') rh = S.rh || 3.2;
  else if (roof === 'pyramidal') rh = S.rh || Math.min(st.short * 0.4, 6);
  else if (roof === 'dome' || roof === 'round' || roof === 'onion') rh = S.rh || st.short * 0.45;
  else roof = 'flat';
  rh = Math.min(rh, (H - y0) * 0.6);
  const wallTop = H - rh;

  // ---- edges ----
  const n = ring.length;
  const edges = [];
  for (let i = 0; i < n; i++) {
    const a = ring[i], c = ring[(i + 1) % n];
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const nx = (c[1] - a[1]) / L, nz = -(c[0] - a[0]) / L;
    const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
    let hn = 0;
    if (L > 0.4) {
      const probe = (t) => { const px = a[0] + (c[0] - a[0]) * t, pz = a[1] + (c[1] - a[1]) * t; return env.neighborTop(b, px + nx * 0.45, pz + nz * 0.45, px - nx * 0.3, pz - nz * 0.3); };
      hn = probe(0.5);
      if (L > 6) hn = Math.min(hn, Math.max(probe(0.2), probe(0.8)));
    }
    edges.push({ i, a, c, L, nx, nz, mx, mz, hn, party: hn > y0 + 2.0, shop: false, front: false });
  }
  // road facing
  for (const e of edges) {
    if (e.party || e.L < 2.5) continue;
    const d0 = env.roadD(e.mx, e.mz, 40), d1 = env.roadD(e.mx + e.nx * 7, e.mz + e.nz * 7, 40);
    e.roadDist = d0; e.facing = d0 < 35 && d1 < d0 - 3.5;
    if (e.facing) e.mainFacing = env.roadD(e.mx, e.mz, 30, true) < 26;
  }
  // storefronts
  let anyShop = false;
  if (S.shop && y0 < 0.5) {
    for (const e of edges) {
      if (e.party || e.L < 2.8) continue;
      const poi = env.shops.nearest(e.mx, e.mz, 12).d < 9;
      if ((poi && (e.facing || e.roadDist < 18)) || (e.facing && (S.key === 'commercial' || (e.mainFacing && S.key !== 'house')))) { e.shop = true; anyShop = true; }
    }
  }
  // rowhouse front
  let front = null;
  if (S.rowFront && !anyShop && y0 < 0.5) {
    let best = Infinity;
    for (const e of edges) if (!e.party && e.facing && e.L > 3.2 && e.L < 13 && e.roadDist < best) { best = e.roadDist; front = e; }
    if (front) front.front = true;
  }

  // ---- vertical layout ----
  const tintW = S.tint, tintG = S.gTint || S.tint, tintTop = S.topTint || S.tint;
  let gfH = S.gnd !== null && S.gnd !== undefined && y0 < 0.5 ? S.gfH : 0;
  if (anyShop) gfH = Math.max(gfH, 4.2);
  const topBand = Math.min(S.topBand, (wallTop - y0) * 0.3);
  const upTop = wallTop - topBand;
  let gTop = y0 + gfH;
  let upperH = upTop - gTop;
  if (upperH < S.fh * 0.55) {
    if (gfH > 0) { gTop = upTop; upperH = 0; } else { upperH = upTop - y0; }
  }
  const nF = upperH > 0 ? Math.max(1, Math.round(upperH / S.fh)) : 0;
  const fh = nF ? upperH / nF : S.fh;
  const L = { y0, gTop, upTop, wallTop, H, nF, fh };

  // ---- runs ----
  const runs = [];
  let start = 0;
  // start runs at a sharp corner if possible
  for (let i = 0; i < n; i++) if (turn(edges[(i - 1 + n) % n], edges[i]) > 0.45) { start = i; break; }
  let cur = null;
  for (let k = 0; k < n; k++) {
    const e = edges[(start + k) % n];
    const key = `${e.party ? 1 : 0}${e.shop ? 1 : 0}${e.front ? 1 : 0}`;
    if (cur && cur.key === key && !e.front && turn(cur.edges[cur.edges.length - 1], e) < 0.45) cur.edges.push(e);
    else { cur = { key, edges: [e] }; runs.push(cur); }
  }
  if (runs.length > 1) { // merge wrap-around
    const f = runs[0], l = runs[runs.length - 1];
    if (f.key === l.key && !f.edges[0].front && turn(l.edges[l.edges.length - 1], f.edges[0]) < 0.45) { f.edges = l.edges.concat(f.edges); runs.pop(); }
  }

  for (const run of runs) emitRun(B, run, S, L, { tintW, tintG, tintTop });
  for (const h of holes) {
    const he = [];
    for (let i = 0; i < h.length; i++) {
      const a = h[i], c = h[(i + 1) % h.length], Lh = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (Lh < 0.05) continue;
      he.push({ a, c, L: Lh, nx: (c[1] - a[1]) / Lh, nz: -(c[0] - a[0]) / Lh, hn: 0, party: false });
    }
    emitRun(B, { edges: he, key: 'hole' }, S, L, { tintW, tintG, tintTop });
  }
  if (front) rowFront(ctx, B, front, S, L, R, tintW, tintG);

  // ---- cornices ----
  if (S.cornice) {
    const c = S.cornice, yc1 = wallTop - (roof === 'mansard' ? 0 : 0.05), yc0 = yc1 - c.h;
    for (const e of edges) {
      if (e.L < 0.9 || e.hn > yc0) continue;
      corniceBox(B, e.a, e.c, e.nx, e.nz, yc0, yc1, c.o, c.tint);
    }
  }

  // ---- floating parts: soffit ----
  if (y0 > 0.5) { B.set(T.stoneBlank, tintW); B.flat(ring, y0, holes, 3, true); }

  // ---- roofs ----
  const roofT = S.roofTile !== undefined ? S.roofTile : T.roofFlat;
  if (roof === 'flat') flatRoof(B, b, ring, holes, S, L, R, roofT, edges);
  else if (roof === 'mansard') mansard(B, ring, edges, S, L, R, roofT);
  else if (roof === 'gabled' || roof === 'hipped') pitched(B, ring, S, L, roof, roofT, tintW);
  else if (roof === 'pyramidal' || roof === 'dome' || roof === 'round' || roof === 'onion') ringRoof(B, ring, S, L, roof);
}

function turn(e1, e2) {
  const d = e1.nx * e2.nx + e1.nz * e2.nz;
  return Math.acos(Math.max(-1, Math.min(1, d)));
}

// ---------- walls ----------
function wallQuad(B, a, c, ya, yb, u0, u1, v0, v1, n0, n1) {
  B.quad([[a[0], ya, a[1]], [c[0], ya, c[1]], [c[0], yb, c[1]], [a[0], yb, a[1]]],
    [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], [(n0[0] + n1[0]) / 2, 0, (n0[1] + n1[1]) / 2], [[n0[0], 0, n0[1]], [n1[0], 0, n1[1]], [n1[0], 0, n1[1]], [n0[0], 0, n0[1]]]);
}

/** emit all bands for a run of edges (continuous u) */
function emitRun(B, run, S, L, tints) {
  const es = run.edges;
  const len = es.reduce((s, e) => s + e.L, 0);
  // smooth normals inside run
  const nrm = [];
  for (let i = 0; i <= es.length; i++) {
    if (i === 0) nrm.push([es[0].nx, es[0].nz]);
    else if (i === es.length) nrm.push([es[i - 1].nx, es[i - 1].nz]);
    else { const x = es[i - 1].nx + es[i].nx, z = es[i - 1].nz + es[i].nz, l = Math.hypot(x, z) || 1; nrm.push([x / l, z / l]); }
  }
  const party = es[0].party, shop = es[0].shop, isFront = es[0].front;
  if (isFront) return; // handled by rowFront
  const bands = [];
  const bm = S.blankM || 3;
  if (party) {
    // only the part above the (lowest) neighbour, blank
    for (let i = 0; i < es.length; i++) {
      const e = es[i];
      const yb = Math.max(L.y0, Math.min(e.hn, L.wallTop));
      if (yb >= L.wallTop - 0.05) continue;
      B.set(S.blank, tints.tintW);
      const u0 = es.slice(0, i).reduce((s, q) => s + q.L, 0);
      wallQuad(B, e.a, e.c, yb, L.wallTop, u0 / bm, (u0 + e.L) / bm, yb / bm, L.wallTop / bm, nrm[i], nrm[i + 1]);
    }
    return;
  }
  const windowless = S.key === 'row' && len > 11.5 && S.rowFront; // rowhouse side walls
  if (L.gTop > L.y0 + 0.01) {
    const tile = shop ? T.shopG : S.gnd;
    bands.push({ y0: L.y0, y1: L.gTop, tile: windowless && !shop ? S.blank : tile, bay: shop ? 4.2 : S.gBayW, vf: L.gTop - L.y0, tint: shop ? tints.tintW : tints.tintG, blankTile: shop ? S.blank : S.blank });
  }
  if (L.nF > 0) bands.push({ y0: L.gTop, y1: L.upTop, tile: windowless ? S.blank : S.up, bay: S.bayW, vf: L.fh, tint: tints.tintW });
  if (L.wallTop > L.upTop + 0.01) bands.push({ y0: L.upTop, y1: L.wallTop, tile: S.topTile || S.blank, bay: 0, tint: tints.tintTop });
  for (const bd of bands) {
    let blank = !bd.bay || bd.tile === S.blank || bd.tile === T.brickBlank || bd.tile === T.stoneBlank || bd.tile === T.metal;
    let nb = 0;
    if (!blank) { nb = Math.round(len / bd.bay); if (nb < 1) { if (len > bd.bay * 0.45) nb = 1; else blank = true; } }
    const uS = blank ? 1 / bm : nb / len;
    B.set(blank ? (bd.tile === S.up || bd.tile === S.gnd ? S.blank : bd.tile) : bd.tile, bd.tint);
    let u = 0;
    for (let i = 0; i < es.length; i++) {
      const e = es[i];
      const v0 = blank ? bd.y0 / bm : 0, v1 = blank ? bd.y1 / bm : (bd.y1 - bd.y0) / bd.vf;
      wallQuad(B, e.a, e.c, bd.y0, bd.y1, u * uS, (u + e.L) * uS, v0, v1, nrm[i], nrm[i + 1]);
      e.uS = uS; e.u0 = u; e.blankUp = blank;
      u += e.L;
    }
  }
}

// ---------- rowhouse front: door column, bay/bow window, stoop ----------
function rowFront(ctx, B, e, S, L, R, tintW, tintG) {
  const n = [e.nx, e.nz];
  const dir = [(e.c[0] - e.a[0]) / e.L, (e.c[1] - e.a[1]) / e.L];
  const P = (t) => [e.a[0] + dir[0] * t, e.a[1] + dir[1] * t];
  const doorW = 1.7;
  const hasDoor = e.L > 4.0;
  const side = R() < 0.5;
  let segs;
  if (hasDoor) {
    const s0 = side ? 0.3 : e.L - 0.3 - doorW, s1 = s0 + doorW;
    segs = side ? [[0, s0, 'blank'], [s0, s1, 'door'], [s1, e.L, 'win']] : [[0, s0, 'win'], [s0, s1, 'door'], [s1, e.L, 'blank']];
  } else segs = [[0, e.L, 'win']];
  const bm = S.blankM || 3;
  let winSeg = null;
  for (const [t0, t1, kind] of segs) {
    const a = P(t0), c = P(t1), w = t1 - t0;
    if (w < 0.01) continue;
    if (kind === 'blank') {
      B.set(S.blank, tintW); wallQuad(B, a, c, L.y0, L.wallTop, t0 / bm, t1 / bm, L.y0 / bm, L.wallTop / bm, n, n); continue;
    }
    const nb = kind === 'door' ? 1 : Math.max(1, Math.round(w / S.bayW));
    if (kind === 'win') winSeg = [t0, t1, nb];
    // basement
    if (L.gTop > L.y0 + 0.01) {
      B.set(kind === 'door' ? T.stoneBlank : S.gnd, tintG);
      if (kind === 'door') wallQuad(B, a, c, L.y0, L.gTop, t0 / bm, t1 / bm, 0, (L.gTop - L.y0) / bm, n, n);
      else wallQuad(B, a, c, L.y0, L.gTop, 0, nb, 0, 1, n, n);
    }
    if (L.nF > 0) {
      if (kind === 'door') {
        B.set(T.rowDoor, tintW); wallQuad(B, a, c, L.gTop, L.gTop + L.fh, 0, 1, 0, 1, n, n);
        if (L.nF > 1) { B.set(S.up, tintW); wallQuad(B, a, c, L.gTop + L.fh, L.upTop, 0, 1, 1, L.nF, n, n); }
      } else { B.set(S.up, tintW); wallQuad(B, a, c, L.gTop, L.upTop, 0, nb, 0, L.nF, n, n); }
    }
    if (L.wallTop > L.upTop + 0.01) { B.set(S.topTile || S.blank, S.topTint || tintW); wallQuad(B, a, c, L.upTop, L.wallTop, t0 / bm, t1 / bm, L.upTop / bm, L.wallTop / bm, n, n); }
  }
  // stoop
  if (hasDoor && L.gTop > 0.6) {
    const s0 = side ? 0.3 : e.L - 0.3 - doorW, mid = P(s0 + doorW / 2);
    const steps = S.stoopLow ? 2 : 4, totalH = L.gTop, depth = S.stoopLow ? 1.2 : 2.2;
    const ang = Math.atan2(dir[1], dir[0]);
    B.set(T.stoneBlank, tintG);
    for (let k = 0; k < steps; k++) {
      const h = totalH * (steps - k) / steps;
      const d = depth * (k + 1) / steps;
      const cx = mid[0] + n[0] * (d / 2), cz = mid[1] + n[1] * (d / 2);
      B.box(cx, 0, cz, doorW - 0.1, d, h, ang, T.stoneBlank, T.stoneBlank, 1.5);
    }
    // iron railing: thin rails along both sides, sloping with the steps
    B.set(T.dark, [1, 1, 1]);
    for (const sgn of [-1, 1]) {
      const off = (doorW / 2 - 0.06) * sgn;
      const bx = mid[0] + dir[0] * off, bz = mid[1] + dir[1] * off;
      const pA = [bx + n[0] * 0.05, bz + n[1] * 0.05], pB = [bx + n[0] * depth, bz + n[1] * depth];
      const yA = totalH + 0.9, yB = totalH / steps + 0.9;
      const q = [[pA[0], yA - 0.05, pA[1]], [pB[0], yB - 0.05, pB[1]], [pB[0], yB, pB[1]], [pA[0], yA, pA[1]]];
      B.quad(q, [[0, 0], [1, 0], [1, 0.1], [0, 0.1]], [dir[0] * sgn, 0, dir[1] * sgn]);
      B.quad(q, [[0, 0], [1, 0], [1, 0.1], [0, 0.1]], [-dir[0] * sgn, 0, -dir[1] * sgn]);
      for (let k = 0; k < 3; k++) {
        const t = k / 2, px = pA[0] + (pB[0] - pA[0]) * t, pz = pA[1] + (pB[1] - pA[1]) * t;
        const yTop = yA + (yB - yA) * t, yBase = totalH * (steps - Math.min(steps - 1, Math.floor(t * steps))) / steps;
        B.box(px, yBase, pz, 0.05, 0.05, Math.max(0.3, yTop - yBase), 0, T.dark, null, 1);
      }
    }
    ctx.colliders.addBox(mid[0] + n[0] * depth / 2, mid[1] + n[1] * depth / 2, doorW, depth, -ang, 0, totalH);
  }
  // bay / bow window
  if (winSeg && R() < S.bayP && L.nF > 0) {
    const [t0, t1] = winSeg, w = t1 - t0;
    const bw = Math.min(w - 0.5, 3.8);
    if (bw < 2.0) return;
    const tc = (t0 + t1) / 2, depth = 0.85 + R() * 0.35;
    const bow = !S.bayAngled && R() < 0.6;
    const prof = [];
    if (bow) { const K = 6; for (let k = 0; k <= K; k++) { const th = (k / K) * Math.PI; prof.push([tc - (bw / 2) * Math.cos(th), depth * Math.sin(th)]); } }
    else { const cut = Math.min(depth * 0.9, bw * 0.3); prof.push([tc - bw / 2, 0], [tc - bw / 2 + cut, depth], [tc + bw / 2 - cut, depth], [tc + bw / 2, 0]); }
    const pts = prof.map(([t, d]) => { const p = P(t); return [p[0] + n[0] * d, p[1] + n[1] * d]; });
    const yb0 = S.key === 'house' ? L.gTop * 0.25 : 0;
    const yb1 = L.wallTop - (S.cornice ? S.cornice.h : 0.2);
    // facets
    const fe = [];
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], c = pts[k + 1], Lf = Math.hypot(c[0] - a[0], c[1] - a[1]);
      fe.push({ a, c, L: Lf, nx: (c[1] - a[1]) / Lf, nz: -(c[0] - a[0]) / Lf });
    }
    // make sure normals point outward (away from wall)
    const mf = fe[Math.floor(fe.length / 2)];
    if (mf.nx * n[0] + mf.nz * n[1] < 0) for (const f of fe) { f.nx = -f.nx; f.nz = -f.nz; }
    const tot = fe.reduce((s, f) => s + f.L, 0);
    const nbw = bow ? Math.max(2, Math.round(tot / 1.3)) : 1;
    let u = 0;
    for (let k = 0; k < fe.length; k++) {
      const f = fe[k];
      let n0 = [f.nx, f.nz], n1 = n0;
      if (bow) {
        const pv = fe[k - 1], nx = fe[k + 1];
        if (pv) { const x = pv.nx + f.nx, z = pv.nz + f.nz, l = Math.hypot(x, z); n0 = [x / l, z / l]; }
        if (nx) { const x = nx.nx + f.nx, z = nx.nz + f.nz, l = Math.hypot(x, z); n1 = [x / l, z / l]; }
      }
      const ua = bow ? (u / tot) * nbw : 0, ub = bow ? ((u + f.L) / tot) * nbw : 1;
      if (L.gTop > yb0 + 0.01) { B.set(S.gnd || S.blank, tintG); wallQuad(B, f.a, f.c, yb0, L.gTop, ua, ub, 0, 1, n0, n1); }
      B.set(S.up, tintW); wallQuad(B, f.a, f.c, L.gTop, L.upTop, ua, ub, 0, L.nF, n0, n1);
      if (yb1 > L.upTop + 0.01) { B.set(S.blank, tintW); wallQuad(B, f.a, f.c, L.upTop, yb1, u / 3, (u + f.L) / 3, L.upTop / 3, yb1 / 3, n0, n1); }
      u += f.L;
    }
    // cap + cornice band on the bay
    const capRing = [P(tc - bw / 2), ...pts.slice(1, -1), P(tc + bw / 2)];
    B.set(T.stoneBlank, S.cornice ? S.cornice.tint : tintW);
    B.flat(capRing, yb1 + 0.25, null, 2);
    for (const f of fe) {
      B.set(T.cornice, S.cornice ? S.cornice.tint : tintW);
      wallQuad(B, f.a, f.c, yb1, yb1 + 0.25, 0, f.L, 0.7, 1, [f.nx, f.nz], [f.nx, f.nz]);
    }
    if (yb0 > 0.01) { B.set(T.stoneBlank, tintG); B.flat(capRing, yb0, null, 2, true); }
    ctx.colliders.addPolygon(capRing, 0, yb1);
  }
}

function corniceBox(B, a, c, nx, nz, y0, y1, o, tint) {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const dx = (c[0] - a[0]) / L, dz = (c[1] - a[1]) / L;
  const ext = o * 0.95;
  const a2 = [a[0] - dx * ext + nx * o, a[1] - dz * ext + nz * o], c2 = [c[0] + dx * ext + nx * o, c[1] + dz * ext + nz * o];
  const a1 = [a[0] - dx * ext, a[1] - dz * ext], c1 = [c[0] + dx * ext, c[1] + dz * ext];
  const Lx = L + 2 * ext;
  B.set(T.cornice, tint);
  B.quad([[a2[0], y0, a2[1]], [c2[0], y0, c2[1]], [c2[0], y1, c2[1]], [a2[0], y1, a2[1]]], [[0, 0], [Lx, 0], [Lx, 1], [0, 1]], [nx, 0, nz]);
  B.set(T.dark, [0.9, 0.85, 0.8]);
  B.quad([[a1[0], y0, a1[1]], [c1[0], y0, c1[1]], [c2[0], y0, c2[1]], [a2[0], y0, a2[1]]], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, -1, 0]);
  B.set(T.stoneBlank, tint);
  B.quad([[a1[0], y1, a1[1]], [c1[0], y1, c1[1]], [c2[0], y1, c2[1]], [a2[0], y1, a2[1]]], [[0, 0], [Lx / 3, 0], [Lx / 3, 0.2], [0, 0.2]], [0, 1, 0]);
  // end caps
  B.set(T.cornice, tint);
  B.quad([[a1[0], y0, a1[1]], [a2[0], y0, a2[1]], [a2[0], y1, a2[1]], [a1[0], y1, a1[1]]], [[0, 0], [o, 0], [o, 1], [0, 1]], [-dx, 0, -dz]);
  B.quad([[c1[0], y0, c1[1]], [c2[0], y0, c2[1]], [c2[0], y1, c2[1]], [c1[0], y1, c1[1]]], [[0, 0], [o, 0], [o, 1], [0, 1]], [dx, 0, dz]);
}

// ---------- roofs ----------
function flatRoof(B, b, ring, holes, S, L, R, roofT, edges) {
  const H = L.H;
  let roofRing = ring, roofY = H, ins = null;
  const par = S.parapet || 0;
  if (par > 0.05 && !holes.length && ring.length < 200) {
    const d = Math.min(0.3, b._st.short * 0.08);
    ins = insetRing(ring, d);
    if (insetOk(ring, ins, 0.3)) {
      roofRing = ins; roofY = H - par;
      // inner parapet faces + cap
      B.set(S.topTile || S.blank, S.topTint || S.tint);
      for (let i = 0; i < ring.length; i++) {
        const j = (i + 1) % ring.length, a = ins[i], c = ins[j];
        const e = edges[i];
        if (e && e.hn >= H - 0.05) continue;
        const Lq = Math.hypot(c[0] - a[0], c[1] - a[1]); if (Lq < 0.02) continue;
        B.set(S.topTile || S.blank, S.topTint || S.tint);
        B.quad([[a[0], roofY, a[1]], [c[0], roofY, c[1]], [c[0], H, c[1]], [a[0], H, a[1]]], [[0, roofY / 3], [Lq / 3, roofY / 3], [Lq / 3, H / 3], [0, H / 3]], [-(c[1] - a[1]) / Lq, 0, (c[0] - a[0]) / Lq]);
        B.set(T.stoneBlank, S.cornice ? S.cornice.tint : S.topTint || S.tint);
        B.quad([[ring[i][0], H, ring[i][1]], [ring[j][0], H, ring[j][1]], [c[0], H, c[1]], [a[0], H, a[1]]], [[0, 0], [Lq / 3, 0], [Lq / 3, 0.1], [0, 0.1]], [0, 1, 0]);
      }
    } else ins = null;
  }
  B.set(roofT, S.roofTint);
  if (!B.flat(roofRing, roofY, roofRing === ring ? holes : null, 6)) B.flat(ring, H, null, 6);
  // rooftop equipment
  const st = b._st;
  if (ins && S.rooftop && st.A > 120) rooftop(B, ins, roofY, S, L, R, st);
  if (S.chimneys) {
    for (const e of edges) {
      if (!e.party || e.L < 4 || R() < 0.35) continue;
      const t = 0.3 + R() * 0.4;
      const px = e.a[0] + (e.c[0] - e.a[0]) * t - e.nx * 0.45, pz = e.a[1] + (e.c[1] - e.a[1]) * t - e.nz * 0.45;
      B.set(T.brickBlank, S.tint);
      B.box(px, roofY, pz, 1.4 + R() * 0.8, 0.7, 1.0 + R() * 0.8, Math.atan2(e.c[1] - e.a[1], e.c[0] - e.a[0]), T.brickBlank, T.dark, 1.5);
    }
  }
}

function rooftop(B, ring, y, S, L, R, st) {
  // dominant axis
  let best = 0, ang = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (l > best) { best = l; ang = Math.atan2(c[1] - a[1], c[0] - a[0]); }
  }
  const bb = bbox(ring);
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const fits = (x, z, w, d) => {
    for (const [u, v] of [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [0, 0]]) {
      if (!pointInPoly(x + u * ca - v * sa, z + u * sa + v * ca, ring)) return false;
    }
    return true;
  };
  const place = (w, d, tries = 12) => {
    for (let k = 0; k < tries; k++) {
      const x = bb.minX + R() * (bb.maxX - bb.minX), z = bb.minZ + R() * (bb.maxZ - bb.minZ);
      if (fits(x, z, w + 1.2, d + 1.2)) return [x, z];
    }
    return null;
  };
  const modern = S.key === 'glass' || S.key === 'panel';
  // crown / mechanical penthouse on towers
  if ((S.crown || L.H > 30) && st.A > 400) {
    const ins = insetRing(ring, Math.min(4, st.short * 0.18));
    if (insetOk(ring, ins, 0.2)) {
      const hh = Math.max(3.5, Math.min(8, L.H * 0.06));
      B.set(T.metal, S.topTint || [0.75, 0.77, 0.78]);
      B.prismRing(ins, y, y + hh, T.metal, T.roofFlat, 2);
      return;
    }
  }
  if (L.H > 16 && st.A > 300) { // elevator / stair penthouse
    const w = 4 + R() * 4, d = 3 + R() * 2.5, p = place(w, d);
    if (p) { B.set(modern ? T.metal : S.blank, modern ? [0.8, 0.82, 0.84] : S.tint); B.box(p[0], y, p[1], w, d, 3 + R() * 1.2, ang, modern ? T.metal : S.blank, T.roofFlat, 2.5); }
  }
  const nBox = Math.min(7, Math.floor(st.A / 300) + (R() < 0.6 ? 1 : 0));
  for (let k = 0; k < nBox; k++) {
    const w = 1.4 + R() * 3, d = 1.2 + R() * 2, h = 0.9 + R() * 1.4, p = place(w, d, 6);
    if (!p) continue;
    const g = 0.75 + R() * 0.2;
    B.set(T.metal, [g, g, g * 1.02]);
    B.box(p[0], y, p[1], w, d, h, ang, T.metal, T.metal, 1.5);
  }
  // water tank (older brick buildings)
  if (!modern && L.H < 45 && L.H > 14 && R() < 0.14) {
    const p = place(4, 4, 8);
    if (p) {
      B.set(T.dark, [1, 1, 1]);
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.box(p[0] + u * 1.1, y, p[1] + v * 1.1, 0.2, 0.2, 2.2, 0, T.dark, T.dark, 1);
      cylinder(B, p[0], y + 2.2, p[1], 1.6, 3.2, 10, T.slate, [0.62, 0.48, 0.36]);
    }
  }
}

function cylinder(B, x, y0, z, r, h, seg, tile, tint) {
  B.set(tile, tint);
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
    const p0 = [x + Math.cos(a0) * r, z + Math.sin(a0) * r], p1 = [x + Math.cos(a1) * r, z + Math.sin(a1) * r];
    const am = (a0 + a1) / 2;
    B.quad([[p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y0 + h, p1[1]], [p0[0], y0 + h, p0[1]]], [[i / seg * 4, 0], [(i + 1) / seg * 4, 0], [(i + 1) / seg * 4, 1.5], [i / seg * 4, 1.5]], [Math.cos(am), 0, Math.sin(am)]);
    B.tri([[p0[0], y0 + h, p0[1]], [p1[0], y0 + h, p1[1]], [x, y0 + h + r * 0.6, z]], [[0, 0], [1, 0], [0.5, 1]], [Math.cos(am) * 0.5, 0.85, Math.sin(am) * 0.5]);
  }
}

function mansard(B, ring, edges, S, L, R, roofT) {
  const d = edges.map((e) => (e.party ? 0 : 0.95));
  const ins = insetRing(ring, d);
  const yTop = L.H - 0.12;
  if (!insetOk(ring, ins, 0.15)) { B.set(S.blank, S.tint); for (const e of edges) if (e.hn < L.H) wallQuad(B, e.a, e.c, L.wallTop, L.H, 0, e.L / 3, L.wallTop / 3, L.H / 3, [e.nx, e.nz], [e.nx, e.nz]); B.set(roofT, S.roofTint); B.flat(ring, L.H, null, 6); return; }
  const slateTint = R() < 0.6 ? [0.42, 0.45, 0.5] : [0.36, 0.33, 0.32];
  for (let i = 0; i < ring.length; i++) {
    const e = edges[i], j = (i + 1) % ring.length;
    const a = ring[i], c = ring[j], a2 = ins[i], c2 = ins[j];
    if (e.party) {
      if (e.hn >= L.H - 0.05) continue;
      B.set(S.blank, S.tint);
      wallQuad(B, a, c, Math.max(L.wallTop, e.hn), yTop, 0, e.L / 3, L.wallTop / 3, yTop / 3, [e.nx, e.nz], [e.nx, e.nz]);
      continue;
    }
    // slope normal
    const sx = e.nx * (yTop - L.wallTop), sz = e.nz * (yTop - L.wallTop), sy = 0.95;
    const nl = Math.hypot(sx, sy, sz);
    const nrm = [sx / nl, sy / nl, sz / nl];
    let u0 = 0, u1 = e.L / 2.2, tile = T.slate;
    if (e.L > 2.5 && (e.front || (e.uS && !e.blankUp && e.L < 40))) {
      tile = T.slateDormer;
      if (e.front) { const nb = Math.max(1, Math.round(e.L / S.bayW)); u0 = 0; u1 = nb; } else { u0 = e.u0 * e.uS; u1 = (e.u0 + e.L) * e.uS; }
    }
    B.set(tile, slateTint);
    B.quad([[a[0], L.wallTop, a[1]], [c[0], L.wallTop, c[1]], [c2[0], yTop, c2[1]], [a2[0], yTop, a2[1]]], [[u0, 0], [u1, 0], [u1, 1], [u0, 1]], nrm);
  }
  B.set(roofT, S.roofTint);
  B.flat(ins, yTop, null, 6);
  // chimneys on party walls
  for (const e of edges) {
    if (!e.party || e.L < 4 || R() < 0.4) continue;
    const t = 0.3 + R() * 0.4;
    const px = e.a[0] + (e.c[0] - e.a[0]) * t - e.nx * 0.4, pz = e.a[1] + (e.c[1] - e.a[1]) * t - e.nz * 0.4;
    B.set(T.brickBlank, S.tint);
    B.box(px, yTop, pz, 1.4 + R() * 0.8, 0.7, 1.0 + R() * 0.9, Math.atan2(e.c[1] - e.a[1], e.c[0] - e.a[0]), T.brickBlank, T.dark, 1.5);
  }
}

function pitched(B, ring, S, L, roof, roofT, tintW) {
  const [p0, p1, p2, p3] = ring;
  const l = (a, c) => Math.hypot(c[0] - a[0], c[1] - a[1]);
  let q = [p0, p1, p2, p3];
  if (l(p0, p1) + l(p2, p3) < l(p1, p2) + l(p3, p0)) q = [p1, p2, p3, p0];
  // eaves: q0-q1 and q2-q3 ; gables at q1-q2 and q3-q0
  const [a, b, c, d] = q;
  const yE = L.wallTop, yR = L.H;
  const m12 = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], m30 = [(d[0] + a[0]) / 2, (d[1] + a[1]) / 2];
  let r0 = m30, r1 = m12;
  if (roof === 'hipped') {
    const rl = l(r0, r1), hip = Math.min((l(b, c) + l(d, a)) / 4, rl * 0.45);
    const ux = (r1[0] - r0[0]) / rl, uz = (r1[1] - r0[1]) / rl;
    r0 = [r0[0] + ux * hip, r0[1] + uz * hip]; r1 = [r1[0] - ux * hip, r1[1] - uz * hip];
  }
  const slT = S.key === 'church' ? T.slate : T.slate;
  const tint = S.roofTint;
  const slope = (pA, pB, rA, rB) => {
    const v1 = [pB[0] - pA[0], 0, pB[1] - pA[1]], v2 = [rA[0] - pA[0], yR - yE, rA[1] - pA[1]];
    let nx = v1[1] * v2[2] - v1[2] * v2[1], ny = v1[2] * v2[0] - v1[0] * v2[2], nz = v1[0] * v2[1] - v1[1] * v2[0];
    if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const nl = Math.hypot(nx, ny, nz); const n = [nx / nl, ny / nl, nz / nl];
    const Ls = l(pA, pB), sl = Math.hypot(yR - yE, l(pA, rA) * 0.7);
    B.set(slT, tint);
    B.quad([[pA[0], yE, pA[1]], [pB[0], yE, pB[1]], [rB[0], yR, rB[1]], [rA[0], yR, rA[1]]], [[0, 0], [Ls / 2, 0], [Ls / 2, sl / 2], [0, sl / 2]], n);
  };
  slope(a, b, r0, r1);
  slope(c, d, r1, r0);
  const endTri = (pA, pB, r) => {
    const ex = pB[0] - pA[0], ez = pB[1] - pA[1], Le = Math.hypot(ex, ez);
    let n = [ez / Le, 0, -ex / Le];
    const cx = (a[0] + b[0] + c[0] + d[0]) / 4, cz = (a[1] + b[1] + c[1] + d[1]) / 4;
    if ((pA[0] - cx) * n[0] + (pA[1] - cz) * n[2] < 0) n = [-n[0], 0, -n[2]];
    if (roof === 'gabled') {
      B.set(S.blank, tintW);
      const bm = S.blankM || 3;
      B.tri([[pA[0], yE, pA[1]], [pB[0], yE, pB[1]], [r[0], yR, r[1]]], [[0, yE / bm], [Le / bm, yE / bm], [Le / 2 / bm, yR / bm]], n);
    } else {
      const v2 = [r[0] - pA[0], yR - yE, r[1] - pA[1]];
      let nx = ez * v2[1] - 0, ny = 0 * v2[0] - ex * v2[2] + 0, nz = ex * v2[1];
      // normal = (pB-pA) x (r-pA)
      nx = 0 * v2[2] - ez * v2[1]; ny = ez * v2[0] - ex * v2[2]; nz = ex * v2[1] - 0 * v2[0];
      if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const nl = Math.hypot(nx, ny, nz);
      B.set(slT, tint);
      B.tri([[pA[0], yE, pA[1]], [pB[0], yE, pB[1]], [r[0], yR, r[1]]], [[0, 0], [Le / 2, 0], [Le / 4, 1.5]], [nx / nl, ny / nl, nz / nl]);
    }
  };
  endTri(b, c, r1);
  endTri(d, a, r0);
}

function ringRoof(B, ring, S, L, roof) {
  let cx = 0, cz = 0; for (const p of ring) { cx += p[0]; cz += p[1]; } cx /= ring.length; cz /= ring.length;
  const rh = L.H - L.wallTop;
  const rings = roof === 'pyramidal' ? [[1, 0], [0, 1]] : [[1, 0], [0.97, 0.26], [0.87, 0.5], [0.71, 0.71], [0.5, 0.87], [0.26, 0.97], [0, 1]];
  const tint = S.roofTint;
  B.set(roof === 'pyramidal' ? T.slate : T.metal, tint);
  for (let k = 0; k < rings.length - 1; k++) {
    const [s0, h0] = rings[k], [s1, h1] = rings[k + 1];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], c = ring[(i + 1) % ring.length];
      const P = (p, s) => [cx + (p[0] - cx) * s, cz + (p[1] - cz) * s];
      const a0 = P(a, s0), c0 = P(c, s0), a1 = P(a, s1), c1 = P(c, s1);
      const y0 = L.wallTop + h0 * rh, y1 = L.wallTop + h1 * rh;
      const v1 = [c0[0] - a0[0], 0, c0[1] - a0[1]], v2 = [a1[0] - a0[0], y1 - y0, a1[1] - a0[1]];
      let nx = v1[1] * v2[2] - v1[2] * v2[1], ny = v1[2] * v2[0] - v1[0] * v2[2], nz = v1[0] * v2[1] - v1[1] * v2[0];
      if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const nl = Math.hypot(nx, ny, nz) || 1;
      const Le = Math.hypot(v1[0], v1[2]);
      B.quad([[a0[0], y0, a0[1]], [c0[0], y0, c0[1]], [c1[0], y1, c1[1]], [a1[0], y1, a1[1]]], [[0, 0], [Le / 2, 0], [Le / 2, 1], [0, 1]], [nx / nl, ny / nl, nz / nl]);
    }
  }
}

function canopy(B, b, ring, S, H) {
  // gas-station style canopy: thin roof slab on posts (est height -> ~4.8 m)
  const top = b.est ? 4.8 : H;
  const y0 = b.minh && b.minh < top - 0.2 ? Math.max(b.minh, top - 0.9) : top - 0.7;
  B.set(T.metal, [0.82, 0.83, 0.85]);
  B.flat(ring, top, null, 4);
  B.set(T.stoneBlank, [0.9, 0.9, 0.9]);
  B.flat(ring, y0, null, 4, true);
  B.set(T.metal, [0.85, 0.86, 0.88]);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length], Lq = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (Lq < 0.05) continue;
    const n = [(c[1] - a[1]) / Lq, (-(c[0] - a[0])) / Lq];
    wallQuad(B, a, c, y0, top, 0, Lq / 2, 0, 0.3, n, n);
  }
  // posts (only for free-standing canopies, i.e. not ones attached at height to another structure)
  if (b.minh && b.minh > 6) return;
  const ins = insetRing(ring, 1.2);
  const pts = insetOk(ring, ins, 0.1) ? ins : ring;
  const st = b._st, step = Math.max(6, Math.sqrt(st.A) / 2);
  B.set(T.metal, [0.7, 0.7, 0.72]);
  let acc = step / 2;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], c = pts[(i + 1) % pts.length], Lq = Math.hypot(c[0] - a[0], c[1] - a[1]);
    while (acc < Lq) { const t = acc / Lq; B.box(a[0] + (c[0] - a[0]) * t, 0, a[1] + (c[1] - a[1]) * t, 0.35, 0.35, y0, 0, T.metal, null, 1); acc += step; }
    acc -= Lq;
  }
}
