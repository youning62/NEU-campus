// West-campus streets (region pass of the ground module): splices the precomputed street surfaces of
// ./surfaces.json into the ground inside its change mask CM - sidewalks at their groundplan widths, kerb walls with
// granite tops, real curb ramps (kerb cut, 1:10-1:12 slope to a 2 cm lip, flares, detectable-warning pads), driveway
// aprons, the roundabout island, Field St and the Leon St drop-off loop. Outside CM the baseline ground is kept
// triangle for triangle (the region never reaches outside polygons.json `region`, the Snell exclusion or the
// accepted Ryder / Law plaza sites: the generator, research/streets/kerbs/gen_region.py, cuts CM to that).
// surfaces.json: cm / cmgrid (mask, 8 m cells: 1 = full cell, else its ExPolygons), flat {layer: ExPolygons},
// solid [{m, t, e, pl | y | dome}], walls [[ax,az,ay, bx,bz,by, y0, top, yin0, yin1]], pads, marks, xwalks, items.
// Nothing here throws: prepare() returns null on any error and ground.js then builds the baseline unchanged.
import * as THREE from 'three';
import DATA from './surfaces.json';
import { C } from './geom2d.js';

// clipper units per metre: 0.1 mm, so the baseline cut and the region pieces meet on the same CM edges to well under a
// pixel (the baseline and surfaces.json coordinates are whole centimetres and stay exact)
const S = 10000;
const CM2 = (S / 100) * (S / 100); // 1 cm2 in clipper units
const ip = (x, z) => ({ X: Math.round(x * S), Y: Math.round(z * S) });
const exToPaths = (e) => {
  const out = [];
  const o = e.o.map(([x, z]) => ip(x, z)); if (!C.Clipper.Orientation(o)) o.reverse(); out.push(o);
  for (const h of e.h || []) { const q = h.map(([x, z]) => ip(x, z)); if (C.Clipper.Orientation(q)) q.reverse(); out.push(q); }
  return out;
};
const inRing = (x, z, r) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const a = r[i], b = r[j];
    if ((a[1] > z) !== (b[1] > z) && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
};
const inEx = (x, z, e) => inRing(x, z, e.o) && !(e.h || []).some((h) => inRing(x, z, h));
const bbEx = (e) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, z] of e.o) { if (x < a) a = x; if (x > c) c = x; if (z < b) b = z; if (z > d) d = z; } return [a, b, c, d]; };
function clipRun(type, subj, clip) {
  const c = new C.Clipper();
  c.AddPaths(subj, C.PolyType.ptSubject, true); c.AddPaths(clip, C.PolyType.ptClip, true);
  const tree = new C.PolyTree();
  c.Execute(type, tree, C.PolyFillType.pftNonZero, C.PolyFillType.pftNonZero);
  return C.JS.PolyTreeToExPolygons(tree);
}
// clipper ops of the fit below: degenerate paths (< 3 points or no area, e.g. from slivers) are dropped first
const okPaths = (paths) => paths.filter((p) => p && p.length >= 3 && Math.abs(C.Clipper.Area(p)) > 1);
function clipPaths(type, subj, clip) {
  const c = new C.Clipper(), a = okPaths(subj), b = okPaths(clip);
  if (a.length) c.AddPaths(a, C.PolyType.ptSubject, true);
  if (b.length) c.AddPaths(b, C.PolyType.ptClip, true);
  const sol = new C.Paths();
  c.Execute(type, sol, C.PolyFillType.pftNonZero, C.PolyFillType.pftNonZero);
  return okPaths(sol);
}
const exArea = (list) => { let A = 0; for (const e of list) { A += Math.abs(C.Clipper.Area(e.outer)); for (const h of e.holes) A -= Math.abs(C.Clipper.Area(h)); } return A; };
/** earcut an ExPolygon (clipper units) -> flat [x,z, x,z, x,z ...] triangles in metres, counter-clockwise from +y */
function triEx(e) {
  const outer = e.outer.map((p) => new THREE.Vector2(p.X / S, p.Y / S));
  if (outer.length < 3) return [];
  if (THREE.ShapeUtils.isClockWise(outer)) outer.reverse();
  const holes = e.holes.filter((h) => h.length >= 3).map((h) => { const v = h.map((p) => new THREE.Vector2(p.X / S, p.Y / S)); if (!THREE.ShapeUtils.isClockWise(v)) v.reverse(); return v; });
  let tris; try { tris = THREE.ShapeUtils.triangulateShape(outer, holes); } catch (err) { return []; }
  const all = outer.concat(...holes), out = [];
  for (const t of tris) for (const i of [t[0], t[2], t[1]]) out.push(all[i].x, all[i].y);
  return out;
}
/** an ExPolygon in metres {o, h} -> clipper units {outer, holes} */
const exClip = (e) => ({ outer: e.o.map(([x, z]) => ip(x, z)), holes: (e.h || []).map((h) => h.map(([x, z]) => ip(x, z))) });

/** opts.layerY: flat layer heights for layerAt ({road, parking, path, plaza, grass, dirt, brick, conc, yard}; ground.js
 *  passes its own, the defaults are the same values) */
export function prepare(opts = {}) {
  try {
    if (!DATA || DATA.v !== 1 || !DATA.cmgrid) return null;
    const CELL = DATA.cmgrid.cell, cells = new Map();
    for (const [k, v] of Object.entries(DATA.cmgrid.cells)) {
      const [i, j] = k.split(',').map(Number);
      cells.set(i * 100003 + j, v === 1 ? { full: true, i, j } : { full: false, ex: v, paths: [].concat(...v.map(exToPaths)), i, j });
    }
    const cellAt = (i, j) => cells.get(i * 100003 + j);
    const inCM = (x, z) => {
      const c = cellAt(Math.floor(x / CELL), Math.floor(z / CELL));
      if (!c) return false;
      return c.full || c.ex.some((e) => inEx(x, z, e));
    };
    const cellPaths = (c) => c.full ? [[ip(c.i * CELL, c.j * CELL), ip((c.i + 1) * CELL, c.j * CELL), ip((c.i + 1) * CELL, (c.j + 1) * CELL), ip(c.i * CELL, (c.j + 1) * CELL)]] : c.paths;
    /** CM paths of every cell a bbox touches ([] = nowhere near CM) */
    const maskFor = (x0, z0, x1, z1) => {
      const out = [];
      for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
        const c = cellAt(i, j); if (c) out.push(...cellPaths(c));
      }
      return out;
    };
    /** triangle (metres) against CM: null = untouched (keep as is), [] = inside (drop), else the outside part as [x,z..] triangles */
    const clipTri = (ax, az, bx, bz, cx, cz) => {
      const clip = maskFor(Math.min(ax, bx, cx), Math.min(az, bz, cz), Math.max(ax, bx, cx), Math.max(az, bz, cz));
      if (!clip.length) return null;
      const tri = [ip(ax, az), ip(bx, bz), ip(cx, cz)];
      if (!C.Clipper.Orientation(tri)) tri.reverse();
      const A = Math.abs(C.Clipper.Area(tri));
      if (A < CM2) return null;
      const inside = exArea(clipRun(C.ClipType.ctIntersection, [tri], clip));
      if (inside < 0.5 * CM2) return null;
      if (inside >= A - 0.5 * CM2) return [];
      const rest = clipRun(C.ClipType.ctDifference, [tri], clip), out = [];
      for (const e of rest) out.push(...triEx(e));
      return out;
    };
    /** segment a-b (metres) outside CM: null = untouched, else [[ax,az,bx,bz,t0,t1]...] pieces (t along a->b) */
    const clipSeg = (ax, az, bx, bz) => {
      const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = Math.min(az, bz), z1 = Math.max(az, bz);
      const cs = [];
      for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const c = cellAt(i, j); if (c) cs.push(c); }
      if (!cs.length) return null;
      const dx = bx - ax, dz = bz - az, ts = [0, 1];
      const cut = (p, q) => { // intersection parameter of a->b with edge p-q
        const ex = q[0] - p[0], ez = q[1] - p[1], den = dx * ez - dz * ex;
        if (Math.abs(den) < 1e-12) return;
        const t = ((p[0] - ax) * ez - (p[1] - az) * ex) / den, u = ((p[0] - ax) * dz - (p[1] - az) * dx) / den;
        if (t > 0 && t < 1 && u >= 0 && u <= 1) ts.push(t);
      };
      for (const c of cs) {
        const rings = c.full ? [[[c.i * CELL, c.j * CELL], [(c.i + 1) * CELL, c.j * CELL], [(c.i + 1) * CELL, (c.j + 1) * CELL], [c.i * CELL, (c.j + 1) * CELL]]] : [].concat(...c.ex.map((e) => [e.o, ...(e.h || [])]));
        for (const r of rings) for (let k = 0; k < r.length; k++) cut(r[k], r[(k + 1) % r.length]);
      }
      ts.sort((p, q) => p - q);
      const out = []; let any = false;
      for (let k = 1; k < ts.length; k++) {
        const t0 = ts[k - 1], t1 = ts[k]; if (t1 - t0 < 1e-6) continue;
        const tm = (t0 + t1) / 2;
        if (inCM(ax + dx * tm, az + dz * tm)) { any = true; continue; }
        const last = out[out.length - 1];
        if (last && Math.abs(last[5] - t0) < 1e-9) { last[2] = ax + dx * t1; last[3] = az + dz * t1; last[5] = t1; } else out.push([ax + dx * t0, az + dz * t0, ax + dx * t1, az + dz * t1, t0, t1]);
      }
      return any ? out : null;
    };

    // ---- region pieces
    const flat = DATA.flat || {};
    const solids = (DATA.solid || []).map((s) => {
      let f;
      if (s.pl) { const [a, b, c] = s.pl; f = (x, z) => a * x + b * z + c; }
      else if (s.dome) { const [cx, cz, R, y0, y1, fw] = s.dome, Ri = R - fw; f = (x, z) => { const r = Math.hypot(x - cx, z - cz); return r >= Ri ? y0 : y0 + (y1 - y0) * (1 - (r / Ri) * (r / Ri)); }; }
      else { const y = s.y; f = () => y; }
      return { m: s.m, t: s.t, e: s.e, f, sloped: !!(s.pl || s.dome) };
    });
    // Pieces fitted to CM and to each other: surfaces.json rounds CM and every layer to 1 cm separately, so along CM
    // a piece and the baseline cut (clipTri) missed each other by up to ~1 cm, neighbouring pieces by a few mm
    // (hairlines of the base ground showing through), and pieces poked past CM over the kept baseline. Here, once:
    // GAPS = the thin parts (mean width < 6 cm) of CM that no piece covers, PROT = the parts of pieces outside CM;
    // every piece takes the gap ground within 1.5 cm of it and loses PROT, so it ends on exactly the cell edges the
    // baseline cut ends on (two pieces may share a few mm of a gap: hidden by the kerb or the same paving). Wide
    // uncovered ground (other modules' sites, under buildings) is left alone. On any clipper error, or if a fitted
    // piece does not triangulate cleanly, the pieces stay as stored.
    const bbPath = (p) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const q of p) { if (q.X < a) a = q.X; if (q.X > c) c = q.X; if (q.Y < b) b = q.Y; if (q.Y > d) d = q.Y; } return [a / S, b / S, c / S, d / S]; };
    const hit = (p, q, m) => p[0] <= q[2] + m && p[2] >= q[0] - m && p[1] <= q[3] + m && p[3] >= q[1] - m;
    const perim = (p) => { let L = 0; for (let k = 0; k < p.length; k++) { const a = p[k], b = p[(k + 1) % p.length]; L += Math.hypot(b.X - a.X, b.Y - a.Y); } return L; };
    const grow = (paths, d) => { const co = new C.ClipperOffset(2, 0.005 * S); co.AddPaths(okPaths(paths), C.JoinType.jtMiter, C.EndType.etClosedPolygon); const sol = new C.Paths(); co.Execute(sol, d * S); return okPaths(sol); };
    const PIECES = [];
    for (const L of Object.values(flat)) for (const e of L || []) PIECES.push({ e, bb: bbEx(e), p: exToPaths(e), ext: [] });
    for (const s of solids) if (!s.dome) for (const e of s.e) PIECES.push({ e, bb: bbEx(e), p: exToPaths(e), ext: [] });
    const FIT = new Map();
    try {
      const CMC = []; for (const c of cells.values()) CMC.push(...cellPaths(c));
      const ALL = clipPaths(C.ClipType.ctUnion, [].concat(...PIECES.map((q) => q.p)), []);
      const GAPS = [];
      for (const g of clipRun(C.ClipType.ctDifference, CMC, ALL)) {
        const rings = [g.outer, ...g.holes], A = exArea([g]), L = rings.reduce((t, r) => t + perim(r), 0);
        if (A > 0 && (2 * A) / L < 0.06 * S) GAPS.push({ p: okPaths(rings), bb: bbPath(g.outer) });
      }
      const PROT = clipRun(C.ClipType.ctDifference, ALL, CMC).map((g) => ({ p: okPaths([g.outer, ...g.holes]), bb: bbPath(g.outer) }));
      for (const q of PIECES) {
        const near = GAPS.filter((g) => hit(g.bb, q.bb, 0.025));
        if (near.length) q.ext.push(...clipPaths(C.ClipType.ctIntersection, grow(q.p, 0.015), [].concat(...near.map((g) => g.p))));
      }
      for (const q of PIECES) {
        const prot = PROT.filter((g) => hit(g.bb, q.bb, 0.01));
        if (!q.ext.length && !prot.length) continue;
        const res = clipRun(C.ClipType.ctDifference, okPaths(q.p.concat(q.ext)), [].concat(...prot.map((g) => g.p)));
        // triangulate now and keep the fit only if the triangles add up to the polygon (else the stored piece)
        const tris = [];
        let A = 0, At = 0;
        for (const e of res) {
          const c = { outer: C.Clipper.CleanPolygon(e.outer, 2), holes: e.holes.map((h) => C.Clipper.CleanPolygon(h, 2)).filter((h) => h.length >= 3) };
          if (c.outer.length < 3) continue;
          A += exArea([c]) / (S * S);
          const t = triEx(c); tris.push(...t);
          for (let k = 0; k < t.length; k += 6) At += Math.abs((t[k + 2] - t[k]) * (t[k + 5] - t[k + 1]) - (t[k + 3] - t[k + 1]) * (t[k + 4] - t[k])) / 2;
        }
        if (Math.abs(At - A) <= Math.max(1e-3, 1e-4 * A)) FIT.set(q.e, tris);
      }
    } catch (err) {
      FIT.clear();
    }
    /** triangles [x,z, ...] (metres) of a list of pieces: fitted where the fit worked, else as stored */
    const fitTris = (list) => { const out = []; for (const e of list || []) { const t = FIT.get(e) || triEx(exClip(e)); for (const v of t) out.push(v); } return out; };
    /** flat layer pieces -> {pos, nrm, uv} arrays at height y (uv = world x, -z like ground.js) */
    const flatArrays = (list, y) => {
      const pos = [], nrm = [], uv = [];
      const t = fitTris(list);
      for (let k = 0; k < t.length; k += 2) { pos.push(t[k], y, t[k + 1]); nrm.push(0, 1, 0); uv.push(t[k], -t[k + 1]); }
      return { pos, nrm, uv };
    };
    /** solid pieces of material m -> arrays (height from the piece's plane / dome; normals from the surface) */
    const solidArrays = (m, lift = 0) => {
      const pos = [], nrm = [], uv = [];
      for (const s of solids) {
        if (s.m !== m) continue;
        if (s.dome) { polarDome(s.dome, s.f, lift, pos, nrm, uv); continue; }
        const t = fitTris(s.e);
        for (let k = 0; k < t.length; k += 6) {
          const P3 = [0, 2, 4].map((o) => [t[k + o], s.f(t[k + o], t[k + o + 1]) + lift, t[k + o + 1]]);
          pushTri(P3, pos, nrm, uv);
        }
      }
      return { pos, nrm, uv };
    };
    // ---- walkable: every raised region surface inside CM (paving / beds at 0.15, ramps, aprons, drives, island)
    const WC = 4, wgrid = new Map();
    const wadd = (e, f) => {
      const [a, b, c, d] = bbEx(e), it = { e, f, bb: [a, b, c, d] };
      for (let i = Math.floor(a / WC); i <= Math.floor(c / WC); i++) for (let j = Math.floor(b / WC); j <= Math.floor(d / WC); j++) {
        const k = i * 100003 + j; let L = wgrid.get(k); if (!L) wgrid.set(k, (L = [])); L.push(it);
      }
    };
    const SWY = DATA.y.sidewalk;
    for (const k of ['brick', 'conc', 'yard']) for (const e of flat[k] || []) wadd(e, () => SWY);
    for (const s of solids) for (const e of s.e) wadd(e, s.f);
    const heightAt = (x, z) => {
      const L = wgrid.get(Math.floor(x / WC) * 100003 + Math.floor(z / WC));
      if (!L) return null;
      let best = null;
      for (const it of L) {
        const b = it.bb; if (x < b[0] || x > b[2] || z < b[1] || z > b[3] || !inEx(x, z, it.e)) continue;
        const y = it.f(x, z); if (best === null || y > best) best = y;
      }
      return best;
    };
    let wb = [Infinity, Infinity, -Infinity, -Infinity];
    for (const L of wgrid.values()) for (const it of L) { wb = [Math.min(wb[0], it.bb[0]), Math.min(wb[1], it.bb[1]), Math.max(wb[2], it.bb[2]), Math.max(wb[3], it.bb[3])]; }

    // ---- layer query (ctx.ground.region.layerAt): what the region draws at a point, for the modules that place
    // trees, poles, signs or parked cars. null = outside CM (the baseline ground is there: ask it as before) or
    // nothing drawn (under a building, another module's site); else {kind, layer, tag, y, wall}:
    //   kind   roadway (road, parking, Tavern Way drive) | apron (driveway aprons and their side slopes, the garage
    //          apron) | ramp (curb ramp runs and flares) | paving (brick / concrete sidewalks, plazas, paths) |
    //          planting (lawn, mulch beds and pits, flush soil beds 'yard', the roundabout island) |
    //          kerb (granite: the 22 cm top strip of a kerb wall, the Tavern Way edging, the Centennial drive kerb)
    //   layer  surfaces.json layer or solid material: road parking brick conc plaza path grass dirt yard granite
    //   tag    solid tag (ramp flare apron apron-trans garage-apron tavern-drive roundabout-island centennial-kerb
    //          tavern-edging) or 'kerb-top'; null on a flat layer
    //   y      surface height there (m)
    //   wall   distance (m) to the nearest region wall face (kerb, bed or pit edge, step) if under 2 m, else null
    const LY = { road: 0.02, parking: 0.02, path: 0.05, plaza: 0.05, grass: 0.01, dirt: 0.01, brick: SWY, conc: SWY, yard: SWY, ...(opts.layerY || {}) };
    const KIND = { road: 'roadway', parking: 'roadway', brick: 'paving', conc: 'paving', plaza: 'paving', path: 'paving', grass: 'planting', dirt: 'planting', yard: 'planting', granite: 'kerb' };
    const TKIND = { 'tavern-drive': 'roadway', 'garage-apron': 'apron', apron: 'apron', 'apron-trans': 'apron', ramp: 'ramp', flare: 'ramp', 'roundabout-island': 'planting' };
    const LC = 4, WR = 2, lgrid = new Map(), kgrid = new Map();
    const gadd = (G, bb, it) => {
      for (let i = Math.floor(bb[0] / LC); i <= Math.floor(bb[2] / LC); i++) for (let j = Math.floor(bb[1] / LC); j <= Math.floor(bb[3] / LC); j++) {
        const k = i * 100003 + j; let L = G.get(k); if (!L) G.set(k, (L = [])); L.push(it);
      }
    };
    for (const [layer, list] of Object.entries(flat)) {
      const y = LY[layer], f = () => (Number.isFinite(y) ? y : SWY);
      for (const e of list || []) gadd(lgrid, bbEx(e), { e, bb: bbEx(e), layer, tag: null, kind: KIND[layer] || 'paving', f, pri: 0 });
    }
    for (const s of solids) for (const e of s.e) gadd(lgrid, bbEx(e), { e, bb: bbEx(e), layer: s.m, tag: s.t || null, kind: TKIND[s.t] || KIND[s.m] || 'paving', f: s.f, pri: 1 });
    for (const w of DATA.walls || []) {
      const [ax, az, ay, bx, bz, by, , top] = w, L = Math.hypot(bx - ax, bz - az);
      if (L < 1e-3) continue;
      gadd(kgrid, [Math.min(ax, bx) - WR, Math.min(az, bz) - WR, Math.max(ax, bx) + WR, Math.max(az, bz) + WR], { ax, az, ay, by, dx: (bx - ax) / L, dz: (bz - az) / L, L, top });
    }
    const layerAt = (x, z) => {
      try {
        if (!inCM(x, z)) return null;
        const ck = Math.floor(x / LC) * 100003 + Math.floor(z / LC);
        let best = null;
        for (const it of lgrid.get(ck) || []) {
          const b = it.bb; if (x < b[0] || x > b[2] || z < b[1] || z > b[3] || (best && best.pri >= it.pri) || !inEx(x, z, it.e)) continue;
          best = it;
        }
        let wall = null, strip = null;
        for (const k of kgrid.get(ck) || []) {
          const px = x - k.ax, pz = z - k.az, t = px * k.dx + pz * k.dz, s = pz * k.dx - px * k.dz; // s > 0: the raised side (where addRegionWalls lays the top strip)
          const tc = Math.max(0, Math.min(k.L, t)), d = Math.hypot(px - k.dx * tc, pz - k.dz * tc);
          if (d < WR && (wall === null || d < wall)) wall = d;
          if (k.top > 0 && t >= 0 && t <= k.L && s >= -0.005 && s <= k.top) strip = k.ay + ((k.by - k.ay) * t) / k.L;
        }
        if (strip !== null) return { kind: 'kerb', layer: 'granite', tag: 'kerb-top', y: strip, wall };
        if (!best) return null;
        return { kind: best.kind, layer: best.layer, tag: best.tag, y: best.f(x, z), wall };
      } catch (e) {
        return null;
      }
    };

    return {
      inCM, clipTri, clipSeg, flatArrays, solidArrays, heightAt, layerAt, walkBox: wb,
      flat, solids, walls: DATA.walls || [], pads: DATA.pads || [], marks: DATA.marks || [], xwalks: DATA.xwalks || [], items: DATA.items || [],
    };
  } catch (e) {
    console.error('[ground/region] disabled:', e);
    return null;
  }
}

function pushTri(P3, pos, nrm, uv) {
  const [a, b, c] = P3;
  // counter-clockwise seen from above: cross((b-a),(c-a)).y > 0
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  let Q = P3;
  if (ny < 0) { Q = [a, c, b]; nx = -nx; ny = -ny; nz = -nz; }
  const L = Math.hypot(nx, ny, nz) || 1;
  for (const p of Q) { pos.push(p[0], p[1], p[2]); nrm.push(nx / L, ny / L, nz / L); uv.push(p[0], -p[2]); }
}
/** domed island on a polar grid (64 rim segments like the generator's circle, so rim and kerb wall meet) */
function polarDome(d, f, lift, pos, nrm, uv) {
  const [cx, cz, R, , , fw] = d, Ri = R - fw, NS = 64, rings = [0, 0.2, 0.38, 0.54, 0.68, 0.8, 0.9, 1].map((k) => k * Ri).concat([R]);
  const P = (r, k) => { const a = (k / NS) * Math.PI * 2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; return [x, f(x, z) + lift, z]; };
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < NS; k++) {
    const a0 = P(rings[i - 1], k), a1 = P(rings[i - 1], k + 1), b0 = P(rings[i], k), b1 = P(rings[i], k + 1);
    pushTri([a0, b0, b1], pos, nrm, uv);
    if (i > 1) pushTri([a0, b1, a1], pos, nrm, uv);
  }
}

/**
 * Cut a ground layer mesh (flat, uv = world x,-z) at CM: triangles outside CM are kept exactly (same order, same
 * values), triangles inside are dropped, straddling ones are replaced by their outside part. Works on plain and on
 * indexed + grouped geometry (the sidewalk mesh after lib/surfaces.js splitSidewalks), keeping every triangle in its
 * material group. extra: {group: {pos, nrm, uv}} appended to that group. Returns false (mesh untouched) on error.
 */
export function spliceMesh(R, mesh, extra = null) {
  try {
    const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, idx = g.index;
    const nt = (idx ? idx.count : P.count) / 3;
    const groups = g.groups.length ? g.groups.map((q) => ({ start: q.start, count: q.count, mi: q.materialIndex })) : [{ start: 0, count: idx ? idx.count : P.count, mi: 0 }];
    const pos = [], nrm = [], uv = [], ng = [];
    let changed = false;
    for (const gr of groups) {
      const start = pos.length / 3;
      for (let t = gr.start / 3; t < (gr.start + gr.count) / 3 && t < nt; t++) {
        const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
        const ax = P.getX(i0), az = P.getZ(i0), bx = P.getX(i1), bz = P.getZ(i1), cx = P.getX(i2), cz = P.getZ(i2);
        const r = R.clipTri(ax, az, bx, bz, cx, cz);
        if (r === null) {
          for (const i of [i0, i1, i2]) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nrm.push(N.getX(i), N.getY(i), N.getZ(i)); uv.push(UV.getX(i), UV.getY(i)); }
          continue;
        }
        changed = true;
        const y = P.getY(i0);
        for (let k = 0; k < r.length; k += 2) { pos.push(r[k], y, r[k + 1]); nrm.push(0, 1, 0); uv.push(r[k], -r[k + 1]); }
      }
      const ex = extra && extra[gr.mi];
      if (ex && ex.pos.length) { pos.push(...ex.pos); nrm.push(...ex.nrm); uv.push(...ex.uv); changed = true; }
      const cnt = pos.length / 3 - start;
      if (cnt) ng.push({ start, count: cnt, mi: gr.mi });
    }
    if (!changed) return true;
    const h = new THREE.BufferGeometry();
    h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    h.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    h.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (g.groups.length) for (const q of ng) h.addGroup(q.start, q.count, q.mi);
    Object.assign(h.userData, g.userData);
    h.computeBoundingSphere(); h.computeBoundingBox();
    mesh.geometry = h; g.dispose();
    return true;
  } catch (e) {
    console.error('[ground/region] splice failed for', mesh.name, e);
    return false;
  }
}

/** kerb walls + granite tops of the region into a ground.js GeoBuf (same material as the baseline curbs) */
export function addRegionWalls(R, buf) {
  const Q = (a, b, c, d, n, uvs) => buf.quad(a, b, c, d, n, uvs);
  let u = 0;
  for (const w of R.walls) {
    const [ax, az, ay, bx, bz, by, y0, top, yi0, yi1] = w;
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    if (L < 1e-3) continue;
    const nx = dz / L, nz = -dx / L; // outward (solid on the left of a->b)
    // face seen from outside: a(bottom), b(bottom), b(top), a(top) must wind counter-clockwise around n
    let P4 = [[ax, y0, az], [bx, y0, bz], [bx, by, bz], [ax, ay, az]], U4 = [[u, y0], [u + L, y0], [u + L, by], [u, ay]];
    if (-dz * nx + dx * nz < 0) { P4 = [P4[1], P4[0], P4[3], P4[2]]; U4 = [U4[1], U4[0], U4[3], U4[2]]; }
    Q(P4[0], P4[1], P4[2], P4[3], [nx, 0, nz], U4);
    if (top > 0) {
      const ix = -nx * top, iz = -nz * top, e = 0.004;
      let T = [[ax, ay + e, az], [bx, by + e, bz], [bx + ix, yi1 + e, bz + iz], [ax + ix, yi0 + e, az + iz]];
      const ex_ = T[1][0] - T[0][0], ez_ = T[1][2] - T[0][2], fx = T[2][0] - T[0][0], fz = T[2][2] - T[0][2];
      if (ez_ * fx - ex_ * fz < 0) T = [T[1], T[0], T[3], T[2]];
      Q(T[0], T[1], T[2], T[3], [0, 1, 0], T.map((q) => [q[0], -q[2]]));
    }
    u += L;
  }
  // granite solids (Tavern Way edging, Centennial drive kerb): their tops
  const g = R.solidArrays('granite', 0.004);
  for (let k = 0; k < g.pos.length; k += 9) {
    const a = g.pos.slice(k, k + 3), b = g.pos.slice(k + 3, k + 6), c = g.pos.slice(k + 6, k + 9);
    buf.pos.push(...a, ...b, ...c); buf.nrm.push(...g.nrm.slice(k, k + 9)); buf.uv.push(...g.uv.slice((k / 3) * 2, (k / 3) * 2 + 6));
  }
}
