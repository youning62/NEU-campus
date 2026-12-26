// Facade generator: real recessed windows (wall with holes + reveals + glass), stone trim, cornices,
// parapets, entrances, signage. Used for every brick / stone building in campusNorth.
import { cw, edgeFrame, P3, offsetPoly, simplify } from './kit.js';
import { signQuad } from './signs.js';
import { rng, pointInPoly, signedArea } from '../../core/util.js';

/** UV inside atlas cell c (0..15) for local s,t in [0,1] */
export function cellUV(c, s, t) {
  if (c < 0) return [s, t];
  const cx = c % 4, cy = Math.floor(c / 4);
  const e = 0.004;
  return [(cx + e + s * (1 - 2 * e)) / 4, 1 - (cy + 1 - e - t * (1 - 2 * e)) / 4];
}

/**
 * Wall on edge frame E between y0..y1 with rectangular / arched holes.
 * hole: {u0,u1,y0,y1, arch?, glass: matKey, cell, transom?: matKey}
 */
export function holedWall(B, mat, E, uOff, y0, y1, holes, { reveal = 0.2, revealMat = null, u0 = 0, u1 = E.L } = {}) {
  B.tag = 'wall';
  const rm = revealMat || mat;
  const us = [u0, u1], ys = [y0, y1];
  const hs = holes.filter((h) => h.y1 > y0 + 1e-3 && h.y0 < y1 - 1e-3 && h.u1 > u0 && h.u0 < u1);
  for (const h of hs) { us.push(h.u0, h.u1); ys.push(Math.max(y0, h.y0), Math.min(y1, h.y1)); }
  const U = [...new Set(us.map((v) => Math.round(v * 1000) / 1000))].sort((a, b) => a - b);
  const Y = [...new Set(ys.map((v) => Math.round(v * 1000) / 1000))].sort((a, b) => a - b);
  const n = [E.nx, 0, E.nz];
  for (let j = 0; j < Y.length - 1; j++) {
    const yb = Y[j], yt = Y[j + 1], yc = (yb + yt) / 2;
    let run = null;
    const flushRun = (ue) => {
      if (run === null) return;
      B.quad(mat, P3(E, run, yb), P3(E, ue, yb), P3(E, ue, yt), P3(E, run, yt), [uOff + run, yb], [uOff + ue, yb], [uOff + ue, yt], [uOff + run, yt], n);
      run = null;
    };
    for (let i = 0; i < U.length - 1; i++) {
      const uc = (U[i] + U[i + 1]) / 2;
      const inHole = hs.some((h) => uc > h.u0 && uc < h.u1 && yc > h.y0 && yc < h.y1);
      if (inHole) flushRun(U[i]);
      else if (run === null) run = U[i];
    }
    flushRun(U[U.length - 1]);
  }
  B.tag = 'hole'; for (const h of hs) holeInterior(B, mat, rm, E, uOff, h, reveal);
}

function holeInterior(B, mat, rm, E, uOff, h, r) {
  const t = [E.tx, 0, E.tz], n = [E.nx, 0, E.nz];
  const R = (h.u1 - h.u0) / 2, uc = (h.u0 + h.u1) / 2;
  const yr = h.arch ? h.y1 - R : h.y1;
  const d = -r;
  // jambs
  B.quad(rm, P3(E, h.u0, h.y0, 0), P3(E, h.u0, h.y0, d), P3(E, h.u0, yr, d), P3(E, h.u0, yr, 0), [0, h.y0], [r, h.y0], [r, yr], [0, yr], t);
  B.quad(rm, P3(E, h.u1, h.y0, d), P3(E, h.u1, h.y0, 0), P3(E, h.u1, yr, 0), P3(E, h.u1, yr, d), [0, h.y0], [r, h.y0], [r, yr], [0, yr], [-t[0], 0, -t[2]]);
  // sill (bottom reveal)
  B.quad(rm, P3(E, h.u0, h.y0, 0), P3(E, h.u1, h.y0, 0), P3(E, h.u1, h.y0, d), P3(E, h.u0, h.y0, d), [h.u0, 0], [h.u1, 0], [h.u1, r], [h.u0, r], [0, 1, 0]);
  const gm = h.glass || 'glassW', c = h.cell ?? -1;
  const W = h.u1 - h.u0, H = h.y1 - h.y0;
  const uvAt = (u, y) => cellUV(c, (u - h.u0) / W, (y - h.y0) / H);
  const tm = h.transom;
  const yd = tm ? yr - Math.min(0.7, (yr - h.y0) * 0.22) : yr;
  if (!h.arch) {
    B.quad(rm, P3(E, h.u1, h.y1, 0), P3(E, h.u0, h.y1, 0), P3(E, h.u0, h.y1, d), P3(E, h.u1, h.y1, d), [h.u0, 0], [h.u1, 0], [h.u1, r], [h.u0, r], [0, -1, 0]);
  }
  // glass (or door)
  const gq = (m, ya, yb2, uvf) => B.quad(m, P3(E, h.u0, ya, d), P3(E, h.u1, ya, d), P3(E, h.u1, yb2, d), P3(E, h.u0, yb2, d), uvf(h.u0, ya), uvf(h.u1, ya), uvf(h.u1, yb2), uvf(h.u0, yb2), n);
  if (tm) {
    gq(gm, h.y0, yd, (u, y) => [(u - h.u0) / W, (y - h.y0) / (yd - h.y0)]);
    B.boxE('dark', E, h.u0, h.u1, yd - 0.04, yd + 0.04, d, d + 0.05);
    const tc = h.tcell ?? 5;
    gq(tm, yd, yr, (u, y) => cellUV(tc, (u - h.u0) / W, (y - yd) / Math.max(0.01, h.y1 - yd)));
  } else gq(gm, h.y0, yr, uvAt);
  if (h.arch) {
    const K = 10;
    const arc = [];
    for (let k = 0; k <= K; k++) { const a = Math.PI * k / K; arc.push([uc + R * Math.cos(a), yr + R * Math.sin(a), Math.cos(a), Math.sin(a)]); }
    const cR = [h.u1, h.y1], cL = [h.u0, h.y1];
    for (let k = 0; k < K; k++) {
      const A = arc[k], Bp = arc[k + 1];
      // spandrel
      const corner = k < K / 2 ? cR : cL;
      B.tri(mat, P3(E, corner[0], corner[1], 0), P3(E, A[0], A[1], 0), P3(E, Bp[0], Bp[1], 0), [uOff + corner[0], corner[1]], [uOff + A[0], A[1]], [uOff + Bp[0], Bp[1]], n);
      // intrados
      const cm = (A[2] + Bp[2]) / 2, sm = (A[3] + Bp[3]) / 2;
      B.quad(rm, P3(E, A[0], A[1], 0), P3(E, Bp[0], Bp[1], 0), P3(E, Bp[0], Bp[1], d), P3(E, A[0], A[1], d), [0, 0], [0.3, 0], [0.3, r], [0, r], [-E.tx * cm, -sm, -E.tz * cm]);
      // glass fan
      const gmat = tm || gm, gc = tm ? (h.tcell ?? 5) : c;
      const fuv = (u, y) => tm ? cellUV(gc, (u - h.u0) / W, (y - yd) / Math.max(0.01, h.y1 - yd)) : uvAt(u, y);
      B.tri(gmat, P3(E, uc, yr, d), P3(E, A[0], A[1], d), P3(E, Bp[0], Bp[1], d), fuv(uc, yr), fuv(A[0], A[1]), fuv(Bp[0], Bp[1]), n);
    }
  }
}

/** stone trim around a window hole */
export function windowTrim(B, trim, E, h, style = 'flat', { sill = true } = {}) {
  B.tag = 'wtrim' + style;
  if (sill) B.boxE(trim, E, h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.1, h.y0 + 0.01, -0.02, 0.07, { bottom: false, ends: false });
  if (h.arch) {
    const R = (h.u1 - h.u0) / 2, uc = (h.u0 + h.u1) / 2, yr = h.y1 - R, w = style === 'archThin' ? 0.14 : 0.26, dd = 0.05;
    const K = 8;
    for (let k = 0; k < K; k++) {
      const a0 = Math.PI * k / K, a1 = Math.PI * (k + 1) / K;
      const p = (a, rr, d) => P3(E, uc + rr * Math.cos(a), yr + rr * Math.sin(a), d);
      B.quad(trim, p(a0, R, dd), p(a0, R + w, dd), p(a1, R + w, dd), p(a1, R, dd), [0, 0], [w, 0], [w, 0.3], [0, 0.3], [E.nx, 0, E.nz]);
    }
    if (style !== 'archThin') B.boxE(trim, E, uc - 0.16, uc + 0.16, h.y1 - 0.08, h.y1 + w + 0.06, 0, 0.1); // keystone
    return;
  }
  if (style === 'flat' || style === 'key') B.boxE(trim, E, h.u0 - 0.14, h.u1 + 0.14, h.y1, h.y1 + 0.28, -0.02, 0.04, { bottom: false, top: false, ends: false });
  if (style === 'key') B.boxE(trim, E, (h.u0 + h.u1) / 2 - 0.15, (h.u0 + h.u1) / 2 + 0.15, h.y1 - 0.06, h.y1 + 0.36, -0.02, 0.08, { bottom: false, ends: false });
  if (style === 'hood') { // projecting cornice hood (brownstone)
    B.boxE(trim, E, h.u0 - 0.2, h.u1 + 0.2, h.y1, h.y1 + 0.3, -0.02, 0.06, { top: false, bottom: false });
    B.boxE(trim, E, h.u0 - 0.28, h.u1 + 0.28, h.y1 + 0.3, h.y1 + 0.42, -0.02, 0.16);
  }
  if (style === 'surround') {
    B.boxE(trim, E, h.u0 - 0.16, h.u0, h.y0, h.y1, -0.02, 0.05, { top: false, bottom: false });
    B.boxE(trim, E, h.u1, h.u1 + 0.16, h.y0, h.y1, -0.02, 0.05, { top: false, bottom: false });
    B.boxE(trim, E, h.u0 - 0.2, h.u1 + 0.2, h.y1, h.y1 + 0.32, -0.02, 0.07);
  }
}

// ------------------------------------------------------------------ environment helpers
export function makeEnv(ctx, B, signs) {
  const roads = ctx.data.roads.filter((r) => !/footway|path|steps|cycleway|pedestrian|service|track/.test(r.t) && !r.tunnel);
  const segs = [];
  for (const r of roads) for (let i = 1; i < r.p.length; i++) segs.push({ a: r.p[i - 1], b: r.p[i], w: r.w || 8, name: r.name || '', t: r.t });
  const CELL = 40, grid = new Map();
  const key = (a, b) => a * 100003 + b;
  for (const s of segs) {
    const x0 = Math.floor(Math.min(s.a[0], s.b[0]) / CELL), x1 = Math.floor(Math.max(s.a[0], s.b[0]) / CELL);
    const z0 = Math.floor(Math.min(s.a[1], s.b[1]) / CELL), z1 = Math.floor(Math.max(s.a[1], s.b[1]) / CELL);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = key(x, z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); }
  }
  function roadAt(x, z) {
    const arr = grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || [];
    let best = null;
    for (const s of arr) {
      const ex = s.b[0] - s.a[0], ez = s.b[1] - s.a[1], L2 = ex * ex + ez * ez || 1;
      let t = ((x - s.a[0]) * ex + (z - s.a[1]) * ez) / L2; t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(x - s.a[0] - ex * t, z - s.a[1] - ez * t);
      if (d < s.w / 2 + 0.5 && (!best || d < best.d)) best = { d, s };
    }
    return best;
  }
  const ignore = new Set();
  const env = {
    ctx, B, signs, ignore,
    /** road the edge faces (within 28 m), or null */
    street(E) {
      const mx = E.ax + E.tx * E.L / 2, mz = E.az + E.tz * E.L / 2;
      for (let d = 2; d <= 28; d += 1.5) {
        const r = roadAt(mx + E.nx * d, mz + E.nz * d);
        if (r) {
          // blocked by another building first?
          return { name: r.s.name, dist: d, t: r.s.t };
        }
        const b = ctx.footprints.at(mx + E.nx * d, mz + E.nz * d);
        if (b && !ignore.has(b.id) && b.h > 4 && !b.part && b.type !== 'roof') return null;
      }
      return null;
    },
    /** edge is against another building (party wall) */
    party(E, self) {
      let hits = 0;
      for (const f of [0.2, 0.5, 0.8]) {
        const x = E.ax + E.tx * E.L * f + E.nx * 0.9, z = E.az + E.tz * E.L * f + E.nz * 0.9;
        const b = ctx.footprints.near(x, z, 0).find((o) => o !== self && !ignore.has(o.id) && !o.part && o.type !== 'roof' && o.h > 4 && pointInPoly(x, z, o.p));
        if (b) hits++;
      }
      return hits >= 2;
    },
  };
  return env;
}

export function relabel(ctx, name, o) {
  const l = ctx.labels.list.find((q) => q.name === name);
  if (l) { Object.assign(l, o); return l; }
  return ctx.labels.add({ name, ...o });
}
export function yawTo(fx, fz, tx, tz) { return Math.atan2(-(tx - fx), -(tz - fz)); }

// ------------------------------------------------------------------ generic building
const DEF = {
  g: 4.0, wall: 'brickRed', base: null, plinth: 'granite', trim: 'limestone', parapet: 0.9,
  win: { w: 1.2, h: 1.75, bay: 3.0, glass: 'glassW', lintel: 'flat', sill: true, reveal: 0.2, pair: false, arch: false },
  cornice: 'simple', bands: true, entries: 'auto', entryType: 'canopy', rooftop: true, roofMat: 'roof',
};

/**
 * Build a block from footprint `poly` with spec. Returns info {pts, edges, h}.
 */
export function building(env, poly, spec) {
  const { B, ctx } = env;
  const S = { ...DEF, ...spec, win: { ...DEF.win, ...(spec.win || {}) } };
  const gw = { ...S.win, ...(spec.gwin || {}) };
  const tw = spec.twin ? { ...S.win, ...spec.twin } : null; // top floor windows
  const r = rng(S.seed || (S.name || 'x') + poly.length);
  const pts = cw(simplify(poly, 0.3));
  const h = S.h, topWall = h - S.parapet;
  const g = S.g;
  let n = S.floors || Math.max(1, Math.round((topWall - g - 0.9) / 3.1) + 1);
  const fh = n > 1 ? (topWall - 0.9 - g) / (n - 1) : 0;
  const self = S.osm || null;
  const edges = [];
  let uOff = 0;
  for (let i = 0; i < pts.length; i++) {
    const E = edgeFrame(pts[i], pts[(i + 1) % pts.length]);
    E.i = i; E.uOff = uOff; uOff += E.L;
    E.party = E.L > 0.8 && !S.noParty && (env.party(E, self) || !!(S.partyEdge && S.partyEdge(E)));
    E.street = !E.party && E.L > 3 ? env.street(E) : null;
    edges.push(E);
  }
  // entries
  let entries = [];
  if (S.entries === 'auto') {
    const cand = edges.filter((E) => E.street && E.L > 6).sort((a, b) => (b.L - a.L));
    if (cand.length) entries.push({ E: cand[0], u: cand[0].L / 2, type: S.entryType });
  } else if (S.entries === 'street') {
    for (const E of edges) if (E.street && E.L >= 4.5) entries.push({ E, u: E.L / 2, type: S.entryType });
  } else if (Array.isArray(S.entries)) {
    for (const en of S.entries) {
      if (en.street) {
        const E = edges.filter((e) => e.street && e.street.name === en.street).sort((a, b) => b.L - a.L)[0];
        if (E) entries.push({ ...en, E, u: en.u ?? E.L / 2, type: en.type || S.entryType });
        continue;
      }
      let best = null;
      for (const E of edges) {
        const ex = E.tx, ez = E.tz;
        let t = (en.x - E.ax) * ex + (en.z - E.az) * ez; t = Math.max(0, Math.min(E.L, t));
        const d = Math.hypot(en.x - (E.ax + ex * t), en.z - (E.az + ez * t));
        if (!best || d < best.d) best = { d, E, u: t };
      }
      if (best) entries.push({ ...en, E: best.E, u: Math.max(1.2, Math.min(best.E.L - 1.2, best.u)), type: en.type || S.entryType });
    }
  }
  const baseMat = S.base || S.wall;
  for (const E of edges) {
    if (E.L < 0.05) continue;
    let holes = [], trims = [];
    const hook = S.edgeHook ? S.edgeHook(E, { g, n, fh, h, topWall }) : null;
    if (hook && hook.skip) continue;
    const ens = entries.filter((e) => e.E === E);
    if (hook && hook.holes) { holes = hook.holes; trims = hook.trims || []; }
    else if (!E.party && E.L >= 1.0 && !(S.blankEdges && S.blankEdges(E))) {
      const W = S.win;
      let cols = Math.floor(E.L / W.bay);
      if (cols === 0 && E.L >= W.w + 0.5) cols = 1;
      const sp = cols ? E.L / cols : 0;
      for (let k = 0; k < cols; k++) {
        const uc = sp * (k + 0.5);
        const entryHere = ens.find((e) => Math.abs(e.u - uc) < sp / 2 + 0.01);
        for (let f = 0; f < n; f++) {
          const top = f === n - 1 && tw;
          const Wf = f === 0 ? gw : top ? tw : W;
          if (f === 0 && (S.gblank || entryHere)) continue;
          let y0, wh;
          if (f === 0) { y0 = Wf.y0 ?? 0.95; wh = Math.min(Wf.h, g - y0 - 0.55); }
          else { const yb = g + (f - 1) * fh; y0 = yb + (Wf.sillH ?? 0.85); wh = Math.min(Wf.h, fh - (Wf.sillH ?? 0.85) - 0.35); }
          if (wh < 0.6) continue;
          const pairs = Wf.pair && sp > Wf.w * 2 + 0.6 ? [-1, 1] : [0];
          for (const pk of pairs) {
            const ww = Math.min(Wf.w, sp - 0.5);
            const c0 = uc + pk * (ww / 2 + 0.15);
            const hole = { u0: c0 - ww / 2, u1: c0 + ww / 2, y0, y1: y0 + wh, arch: !!Wf.arch, glass: Wf.glass, cell: (r() * 16) | 0 };
            holes.push(hole); trims.push([hole, Wf]);
          }
        }
      }
    }
    // entrance holes
    for (const en of ens) {
      const sh = en.type === 'stoop' ? 0.9 : 0;
      const dw = en.w || 2.0, dh = en.h || (en.type === 'arch' ? 3.6 : 2.9);
      const hole = { u0: en.u - dw / 2, u1: en.u + dw / 2, y0: sh, y1: sh + dh, arch: en.type === 'arch', glass: en.glass || 'door', cell: -1, transom: 'glassW', tcell: 7 };
      // remove window holes overlapping the door
      for (let i = holes.length - 1; i >= 0; i--) {
        const o = holes[i];
        if (o.u1 > hole.u0 - 0.3 && o.u0 < hole.u1 + 0.3 && o.y0 < hole.y1 + 0.3) { holes.splice(i, 1); const ti = trims.findIndex((t) => t[0] === o); if (ti >= 0) trims.splice(ti, 1); }
      }
      holes.push(hole);
      entranceDeco(env, S, E, en, hole);
    }
    const reveal = (hook && hook.reveal) || S.win.reveal;
    const wm = (hook && hook.wall) || S.wall, bm = (hook && hook.base) || (hook && hook.wall) || baseMat;
    if (bm !== wm) {
      holedWall(B, bm, E, E.uOff, 0, g, holes, { reveal });
      holedWall(B, wm, E, E.uOff, g, h, holes, { reveal });
    } else holedWall(B, wm, E, E.uOff, 0, h, holes, { reveal });
    if (hook && hook.after) hook.after(E);
    for (const [hole, Wf] of trims) windowTrim(B, S.trim, E, hole, Wf.lintel, { sill: Wf.sill });
    B.tag = 'pil'; if (S.pilasters && !E.party && E.L > 4 && !(hook && hook.noPilasters)) {
      const cols = Math.max(1, Math.floor(E.L / (S.pilasterBay || S.win.bay)));
      const sp = E.L / cols;
      for (let k = 0; k <= cols; k++) {
        const u = Math.max(0.3, Math.min(E.L - 0.3, k * sp));
        B.boxE(S.trim, E, u - 0.3, u + 0.3, g, topWall - 1.0, -0.02, 0.12, { bottom: false });
        B.boxE(S.trim, E, u - 0.38, u + 0.38, topWall - 1.25, topWall - 1.0, -0.02, 0.2);
      }
    }
    if (S.quoins && !E.party) quoins(B, S.trim, E, g, topWall - 0.8);
  }
  // bands, plinth, cornice, roof
  B.tag = 'band'; if (S.plinth) B.band(S.plinth, pts, 0, 0.7, 0.05, { bottom: false });
  if (S.bands) {
    B.band(S.trim, pts, g - 0.3, g + 0.02, 0.1);
    if (n > 3 && S.bands !== 'one') B.band(S.trim, pts, g + (n - 2) * fh + 0.62, g + (n - 2) * fh + 0.8, 0.06);
  }
  cornice(B, S, pts, topWall, edges);
  roof(B, S, pts, h, r);
  if (S.sign) {
    const en = entries[0];
    const E = en ? en.E : edges.filter((e) => e.street).sort((a, b) => b.L - a.L)[0] || edges[0];
    const u = en ? en.u : E.L / 2;
    const rect = env.signs.add(S.sign.text, S.sign.opts || { font: 'bold 64px Helvetica, Arial, sans-serif', fg: '#f4efe2', bg: null, h: 88 });
    const sy = S.sign.y ?? (en ? (en.type === 'stoop' ? 4.3 : 3.55) : g - 0.9);
    signQuad(B, S.sign.glow ? 'signGlow' : 'sign', E, rect, u, sy, S.sign.h || 0.5, S.sign.d ?? 0.06);
  }
  ctx.colliders.addPolygon(pts, 0, h);
  return { pts, edges, h, topWall, entries, n, fh, g };
}

function quoins(B, trim, E, y0, y1) {
  B.tag = 'quoin';
  for (const u of [0, E.L]) {
    let k = 0;
    for (let y = y0; y < y1 - 0.4; y += 0.45, k++) {
      const w = k % 2 ? 0.45 : 0.75;
      const a = u === 0 ? 0 : E.L - w, b = u === 0 ? w : E.L;
      B.boxE(trim, E, a, b, y, y + 0.4, -0.02, 0.05, { ends: u !== 0 ? true : true });
    }
  }
}

export function cornice(B, S, pts, topWall, edges) {
  B.tag = 'cornice';
  const t = S.trim;
  switch (S.cornice) {
    case 'none': break;
    case 'modern': B.band('metal', pts, topWall + S.parapet - 0.45, topWall + S.parapet, 0.06); break;
    case 'classical':
      B.band(t, pts, topWall - 1.2, topWall - 0.95, 0.07);
      B.band(t, pts, topWall - 0.55, topWall - 0.35, 0.22);
      B.band(t, pts, topWall - 0.35, topWall, 0.6);
      if (S.dentils !== false) dentils(B, t, edges, topWall - 0.55, 0.2);
      break;
    case 'bracket':
      B.band(S.corniceMat || t, pts, topWall - 0.45, topWall, 0.65);
      B.band(S.corniceMat || t, pts, topWall - 1.0, topWall - 0.45, 0.12);
      for (const E of edges) {
        if (E.party || E.L < 2) continue;
        const k = Math.floor(E.L / 1.0);
        for (let i = 0; i < k; i++) { const u = (i + 0.5) * E.L / k; B.boxE(S.corniceMat || t, E, u - 0.08, u + 0.08, topWall - 1.0, topWall - 0.45, 0, 0.55, { back: false }); }
      }
      break;
    default:
      B.band(t, pts, topWall - 0.5, topWall, 0.16);
  }
}
function dentils(B, m, edges, y, out) {
  for (const E of edges) {
    if (E.party || E.L < 2) continue;
    const k = Math.floor(E.L / 0.62);
    for (let i = 0; i < k; i++) { const u = (i + 0.5) * E.L / k; B.boxE(m, E, u - 0.13, u + 0.13, y - 0.22, y, 0, out, { top: false, ends: false }); }
  }
}

export function roof(B, S, pts, h, r) {
  B.tag = 'roof';
  if (S.hip) return hipRoof(B, S, pts, h);
  const inset = 0.32, ry = h - 0.75;
  const inner = offsetPoly(pts, -inset);
  if (signedArea(inner) * signedArea(pts) <= 0) { B.flat(S.roofMat, pts, h); return; }
  B.flat(S.roofMat, inner, ry);
  // parapet inner faces
  for (let i = 0; i < inner.length; i++) {
    const E = edgeFrame(inner[i], inner[(i + 1) % inner.length]);
    B.quad(S.wall, P3(E, 0, ry), P3(E, E.L, ry), P3(E, E.L, h), P3(E, 0, h), [0, ry], [E.L, ry], [E.L, h], [0, h], [-E.nx, 0, -E.nz]);
  }
  B.band(S.coping || S.trim, pts, h, h + 0.1, 0.05, { inset, bottom: true });
  if (!S.rooftop) return;
  // mechanical units + penthouse
  const bb = pts.reduce((a, p) => [Math.min(a[0], p[0]), Math.min(a[1], p[1]), Math.max(a[2], p[0]), Math.max(a[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
  const area = Math.abs(signedArea(pts));
  const cnt = Math.min(6, Math.floor(area / 350));
  const okAt = (x, z, m) => pointInPoly(x, z, inner) && [[m, 0], [-m, 0], [0, m], [0, -m]].every(([a, b]) => pointInPoly(x + a, z + b, inner));
  let placed = 0;
  for (let tries = 0; tries < 60 && placed < cnt; tries++) {
    const x = bb[0] + r() * (bb[2] - bb[0]), z = bb[1] + r() * (bb[3] - bb[1]);
    const big = placed === 0 && h > 16;
    const w = big ? 5 + r() * 3 : 1.5 + r() * 2.5, d = big ? 4 + r() * 2 : 1.2 + r() * 2;
    if (!okAt(x, z, Math.max(w, d) / 2 + 0.8)) continue;
    const e = edgeFrame(pts[0], pts[1]);
    const rot = Math.atan2(-e.tz, e.tx);
    B.box(big ? S.wall : 'metal', x, z, w, d, ry, ry + (big ? 3.2 : 0.9 + r() * 1.2), rot);
    placed++;
  }
}

/** hipped / mansard roof (BPDA-checked massing): slopes rise from the eave `h` inward by `hip.inset`
 * to `h + hip.rise`, flat ridge deck on what is left. */
function hipRoof(B, S, pts, h) {
  const { inset = 5, rise = 4, mat = 'slate' } = S.hip;
  const top = offsetPoly(pts, -inset), y1 = h + rise;
  B.band(S.trim, pts, h - 0.25, h, 0.35);
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length, E = edgeFrame(pts[i], pts[j]);
    const sl = Math.hypot(inset, rise), ny = inset / sl, nh = rise / sl;
    B.quad(mat, [pts[i][0], h, pts[i][1]], [pts[j][0], h, pts[j][1]], [top[j][0], y1, top[j][1]], [top[i][0], y1, top[i][1]],
      [0, 0], [E.L, 0], [E.L, sl], [0, sl], [E.nx * nh, ny, E.nz * nh]);
  }
  B.flat(mat, top, y1);
}

function entranceDeco(env, S, E, en, hole) {
  env.B.tag = 'entry';
  const { B, ctx } = env;
  const uc = en.u;
  const trim = S.trim;
  const wx = (u, d) => [E.ax + E.tx * u + E.nx * d, E.az + E.tz * u + E.nz * d];
  if (en.type === 'canopy') {
    const cw2 = (en.cw || 4.2) / 2, out = en.out || 2.0, y = hole.y1 + 0.35;
    B.boxE('dark', E, uc - cw2, uc + cw2, y, y + 0.32, 0, out);
    // tie rods
    for (const s of [-1, 1]) B.boxE('dark', E, uc + s * (cw2 - 0.3) - 0.03, uc + s * (cw2 - 0.3) + 0.03, y + 0.3, y + 1.4, 0, 0.06);
    if (en.posts) for (const s of [-1, 1]) B.boxE('dark', E, uc + s * (cw2 - 0.2) - 0.06, uc + s * (cw2 - 0.2) + 0.06, 0.15, y, out - 0.25, out - 0.13);
  } else if (en.type === 'stoop') {
    const sw = 1.3, steps = 5, sh = 0.18, sd = 0.32;
    for (let k = 0; k < steps; k++) B.boxE(S.stoopMat || 'granite', E, uc - sw, uc + sw, 0, (k + 1) * sh, 0, (steps - k) * sd + 0.4);
    for (const s of [-1, 1]) {
      const u = uc + s * (sw - 0.05);
      B.boxE('dark', E, u - 0.025, u + 0.025, 0.9, 1.85, 0, 0.05 + 0.4);
      // sloped rail approximated by short segments
      for (let k = 0; k < steps; k++) B.boxE('dark', E, u - 0.02, u + 0.02, (steps - k) * sh + 0.9, (steps - k) * sh + 0.95, (k) * sd + 0.4, (k + 1) * sd + 0.4);
      B.boxE('dark', E, u - 0.025, u + 0.025, 0, 1.1, steps * sd + 0.35, steps * sd + 0.4);
    }
    const p = [wx(uc - sw, 0), wx(uc + sw, 0), wx(uc + sw, steps * sd + 0.4), wx(uc - sw, steps * sd + 0.4)];
    ctx.walkable.addFn(p, (x, z) => {
      const d = (x - E.ax) * E.nx + (z - E.az) * E.nz - 0.4;
      return d <= 0 ? steps * sh : Math.max(0, steps - Math.floor(d / sd)) * sh;
    });
  } else if (en.type === 'portico') {
    const out = 2.2, cw2 = 2.0, y = hole.y1 + 0.5;
    for (const s of [-1, 1]) {
      const [x, z] = wx(uc + s * cw2, out - 0.3);
      B.lathe(trim, x, z, [[0.28, 0], [0.28, 0.25], [0.2, 0.3], [0.17, y - 0.35], [0.24, y - 0.15], [0.26, y]], 10);
      ctx.colliders.addCircle(x, z, 0.3, 0, y);
    }
    B.boxE(trim, E, uc - cw2 - 0.4, uc + cw2 + 0.4, y, y + 0.7, 0, out);
    B.boxE(trim, E, uc - cw2 - 0.55, uc + cw2 + 0.55, y + 0.7, y + 0.9, 0, out + 0.15);
    B.boxE('granite', E, uc - cw2 - 0.5, uc + cw2 + 0.5, 0, 0.16, 0, out + 0.4);
  } else if (en.type === 'arch') {
    windowTrim(B, trim, E, hole, 'arch', { sill: false });
  }
  if (en.type !== 'arch' && en.type !== 'portico') {
    // stone door surround
    B.boxE(trim, E, hole.u0 - 0.22, hole.u0, hole.y0, hole.y1, -0.02, 0.08, { bottom: false });
    B.boxE(trim, E, hole.u1, hole.u1 + 0.22, hole.y0, hole.y1, -0.02, 0.08, { bottom: false });
    B.boxE(trim, E, hole.u0 - 0.3, hole.u1 + 0.3, hole.y1, hole.y1 + 0.3, -0.02, 0.12);
  }
}
