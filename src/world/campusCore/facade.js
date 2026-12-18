// Parametric facade / building generator: real window openings with reveals, stone trim, entrances, roofs.
import * as THREE from 'three';
import { flatGeometry, pointInPoly, bbox, rng } from '../../core/util.js';
import { orient, offsetPoly, edgeFrame, frameBox, bandGeoms, boxGeom, closestEdge, cleanPoly, wallGeo } from './geo.js';
import { cellUV, CELLS } from './textures.js';
import { signOnFrame } from './signs.js';

export function flipGeom(g) {
  const pos = g.attributes.position, nrm = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i += 3) {
    for (const a of [pos, nrm, uv]) {
      if (!a) continue;
      const k = a.itemSize;
      for (let c = 0; c < k; c++) { const t = a.array[(i + 1) * k + c]; a.array[(i + 1) * k + c] = a.array[(i + 2) * k + c]; a.array[(i + 2) * k + c] = t; }
    }
  }
  for (let i = 0; i < nrm.array.length; i++) nrm.array[i] = -nrm.array[i];
  return g;
}

/** Wall face with rectangular holes. holes: [{s0,s1,y0,y1}] (non-overlapping). Emits quads at d=0 (u = uOff + s). */
function wallWithHoles(bk, F, L, Y0, Y1, holes, uOff) {
  const ys = new Set([Y0, Y1]);
  for (const h of holes) { ys.add(Math.max(Y0, Math.min(Y1, h.y0))); ys.add(Math.max(Y0, Math.min(Y1, h.y1))); }
  const Ys = [...ys].sort((a, b) => a - b);
  for (let k = 0; k < Ys.length - 1; k++) {
    const ya = Ys[k], yb = Ys[k + 1];
    if (yb - ya < 1e-4) continue;
    const ym = (ya + yb) / 2;
    const iv = holes.filter((h) => h.y0 <= ym && h.y1 >= ym).map((h) => [Math.max(0, h.s0), Math.min(L, h.s1)]).sort((a, b) => a[0] - b[0]);
    let s = 0;
    const emit = (s0, s1) => {
      if (s1 - s0 < 1e-4) return;
      bk.quad(F.P(s0, ya), F.P(s1, ya), F.P(s1, yb), F.P(s0, yb), F.N, [[uOff + s0, ya], [uOff + s1, ya], [uOff + s1, yb], [uOff + s0, yb]]);
    };
    for (const [a, b] of iv) { emit(s, a); s = Math.max(s, b); }
    emit(s, L);
  }
}

function glassQuad(bk, F, s0, s1, y0, y1, d, cell) {
  const [u0, v0, u1, v1] = cellUV(cell);
  bk.quad(F.P(s0, y0, d), F.P(s1, y0, d), F.P(s1, y1, d), F.P(s0, y1, d), F.N, [[u1, v0], [u0, v0], [u0, v1], [u1, v1]]);
}

/** reveals of an opening (4 inner faces) */
function reveals(bk, F, h, depth, uOff) {
  const { s0, s1, y0, y1 } = h, d = -depth;
  const TT = [F.T[0], 0, F.T[2]], TN = [-F.T[0], 0, -F.T[2]];
  // left side faces +t, right side faces -t
  bk.quad(F.P(s0, y0, 0), F.P(s0, y0, d), F.P(s0, y1, d), F.P(s0, y1, 0), TT, [[uOff + s0, y0], [uOff + s0 + depth, y0], [uOff + s0 + depth, y1], [uOff + s0, y1]]);
  bk.quad(F.P(s1, y0, 0), F.P(s1, y0, d), F.P(s1, y1, d), F.P(s1, y1, 0), TN, [[uOff + s1, y0], [uOff + s1 + depth, y0], [uOff + s1 + depth, y1], [uOff + s1, y1]]);
  // head faces down, bottom faces up
  bk.quad(F.P(s0, y1, 0), F.P(s1, y1, 0), F.P(s1, y1, d), F.P(s0, y1, d), [0, -1, 0], [[uOff + s0, y1], [uOff + s1, y1], [uOff + s1, y1 + depth], [uOff + s0, y1 + depth]]);
  bk.quad(F.P(s0, y0, 0), F.P(s1, y0, 0), F.P(s1, y0, d), F.P(s0, y0, d), [0, 1, 0], [[uOff + s0, y0], [uOff + s1, y0], [uOff + s1, y0 + depth], [uOff + s0, y0 + depth]]);
}

const DEF = {
  floors: 5, fh: 3.9, floor0: 0.15, groundH: null, attic: 1.3,
  wall: 'brickRed', trim: 'stone', reveal: null,
  plinth: 1.1, plinthD: 0.06,
  bands: [], coping: true, copingMat: null,
  win: { style: 'punched', w: 1.4, h: 2.3, bay: 2.8, sill: 0.85, cells: 'classic', depth: 0.2, sills: true, lintel: false, margin: 1.4, pier: 0.35 },
  ground: null, // overrides for floor 0 windows
  entrances: [],
  roof: { units: 3, penthouse: null, mat: 'roof' },
  edge: null, // (F, i, info) => override win style for edge, or 'blank' / 'curtain'
};

/**
 * Build a building. Returns {H, poly} and registers colliders/labels via ctx.
 * spec: see DEF. ctx2: {ctx, bk (Buckets), signs (atlas), heightOf(x,z,selfIds)}
 */
export function computeH(spec) {
  const S = { ...DEF, ...spec };
  const groundH = S.groundH || S.fh;
  return S.H || S.floor0 + groundH + (S.floors - 1) * S.fh + S.attic;
}

export function buildBuilding(spec, env) {
  const { ctx, bk, signs } = env;
  const S = { ...DEF, ...spec, win: { ...DEF.win, ...(spec.win || {}) }, roof: { ...DEF.roof, ...(spec.roof || {}) } };
  const R = rng(S.key || S.name || 'b');
  const poly = orient(cleanPoly(S.poly));
  const groundH = S.groundH || S.fh;
  const floorY = (f) => S.floor0 + (f === 0 ? 0 : groundH + (f - 1) * S.fh);
  const topY = floorY(S.floors);
  const H = S.H || topY + S.attic;
  const y0b = S.y0 || 0;
  const wallMat = S.wall, trimMat = S.trim, revMat = S.reveal || S.wall;
  S.H = H; S.floorY = floorY; S.topY = topY;

  // entrances resolved to edges
  const ents = (S.entrances || []).map((e) => {
    const ce = closestEdge(poly, e.at[0], e.at[1]);
    return { ...e, edge: ce.i, s: e.s !== undefined ? e.s : ce.s };
  });

  let uOff = 0;
  const n = poly.length;
  const frames = [];
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n];
    const F = edgeFrame(a, b);
    const L = F.L;
    frames.push(F);
    if (L < 0.05) continue;
    // neighbor height (shared walls)
    let hn = y0b;
    for (const t of [0.2, 0.5, 0.8]) {
      const p = F.P(L * t, 0, 0.7);
      const h = env.heightOf(p[0], p[2], S.ids || []);
      if (h > hn) hn = h;
    }
    const covered = hn >= H - 0.3;
    const info = { L, hn, mid: F.P(L / 2, 0, 0) };
    let style = S.edge ? S.edge(F, i, info) : null;
    if (typeof style === 'string') style = { style };
    const win = { ...S.win, ...(style || {}) };
    const holes = [];
    if (!covered && win.style !== 'blank' && win.style !== 'curtain') {
      const margin = win.margin;
      const bay = win.bay;
      const nb = Math.floor((L - 2 * margin + (bay - win.w)) / bay + 1e-6);
      if (nb > 0) {
        const span = (nb - 1) * bay + win.w;
        const sStart = (L - span) / 2;
        for (let f = (win.skipGround ? 1 : 0); f < S.floors; f++) {
          const W = f === 0 && S.ground ? { ...win, ...S.ground } : win;
          if (W.style === 'none') continue;
          const yb = floorY(f) + W.sill, yt = yb + (W.hf ? W.hf : W.h);
          if (yb < hn + 0.2) continue;
          for (let k = 0; k < nb; k++) {
            const sc = sStart + k * bay + win.w / 2;
            // skip around entrances
            if (f === 0 && ents.some((e) => e.edge === i && Math.abs(e.s - sc) < (e.w || 3) / 2 + W.w / 2 + 0.4)) continue;
            if (f === 1 && ents.some((e) => e.edge === i && e.tall && Math.abs(e.s - sc) < (e.w || 3) / 2 + W.w / 2 + 0.4)) continue;
            const ww = W.w;
            if (W.style === 'pair') {
              const w2 = (ww - W.pier) / 2;
              holes.push({ s0: sc - ww / 2, s1: sc - ww / 2 + w2, y0: yb, y1: yt, W });
              holes.push({ s0: sc + ww / 2 - w2, s1: sc + ww / 2, y0: yb, y1: yt, W });
            } else {
              holes.push({ s0: sc - ww / 2, s1: sc + ww / 2, y0: yb, y1: yt, W });
            }
          }
        }
        // vertical strips: merge holes of consecutive floors into stacks (spandrels at the glass plane)
        if (win.style === 'strip') {
          const bySc = new Map();
          for (const h of holes) { const k = h.s0.toFixed(2); if (!bySc.has(k)) bySc.set(k, []); bySc.get(k).push(h); }
          holes.length = 0;
          for (const list of bySc.values()) {
            list.sort((p, q) => p.y0 - q.y0);
            const lower = list.filter((h) => h.W !== win);
            const rest = list.filter((h) => h.W === win);
            holes.push(...lower);
            if (rest.length) holes.push({ s0: rest[0].s0, s1: rest[0].s1, y0: rest[0].y0, y1: rest[rest.length - 1].y1, W: win, stack: rest });
          }
        }
      }
    }
    // entrance door openings
    for (const e of ents.filter((e) => e.edge === i)) {
      const dw = e.w || 3, dh = e.h || 3.0;
      const y0 = e.y !== undefined ? e.y : S.floor0;
      e.F = F; e.y0 = y0; e.dh = dh; e.L = L;
      const ndoors = Math.max(1, Math.round(dw / 2.2));
      const pier = 0.3, wd = (dw - pier * (ndoors - 1)) / ndoors;
      for (let k = 0; k < ndoors; k++) {
        const s0 = e.s - dw / 2 + k * (wd + pier);
        holes.push({ s0, s1: s0 + wd, y0, y1: y0 + dh, door: true, W: { depth: e.depth || 0.45, cells: 'door' } });
      }
    }
    holes.sort((p, q) => p.s0 - q.s0);

    // --- wall face ---
    if (win.style === 'curtain' && !covered) {
      const cy0 = win.y0 !== undefined ? win.y0 : y0b, cy1 = win.y1 !== undefined ? win.y1 : H - 0.6;
      const holesC = holes.filter((h) => h.door);
      // opaque wall below/above the curtain
      wallWithHoles(bk.get(wallMat), F, L, y0b, cy0, holesC.filter((h) => h.y0 < cy0), uOff);
      wallWithHoles(bk.get(wallMat), F, L, cy1, H, [], uOff);
      // curtain plane (with door holes)
      wallWithHoles(bk.get('curtain'), F, L, cy0, cy1, holesC, uOff);
      // mullion fins
      const fin = win.fin || 1.5;
      for (let s = fin; s < L - 0.3; s += fin) {
        if (holesC.some((h) => s > h.s0 - 0.1 && s < h.s1 + 0.1)) continue;
        frameBox(bk.get('darkMetal'), F, s - 0.04, s + 0.04, cy0, cy1, 0, win.finD || 0.15, { bottom: false });
      }
      // slab edge lines
      for (let f = 1; f < S.floors; f++) {
        const y = floorY(f);
        if (y > cy0 + 0.5 && y < cy1 - 0.5) frameBox(bk.get('darkMetal'), F, 0, L, y - 0.08, y + 0.08, 0, 0.1);
      }
    } else {
      wallWithHoles(bk.get(wallMat), F, L, y0b, H, holes, uOff);
    }

    // --- openings: reveals, glass, sills, lintels ---
    for (const h of holes) {
      const W = h.W || win;
      const depth = W.depth || 0.2;
      reveals(bk.get(h.door ? trimMat : (W.revMat || revMat)), F, h, depth, uOff);
      if (h.stack) {
        for (let k = 0; k < h.stack.length; k++) {
          const g = h.stack[k];
          glassQuad(bk.get('glass'), F, h.s0, h.s1, g.y0, g.y1, -depth, CELLS[W.cells][Math.floor(R() * CELLS[W.cells].length)]);
          const nx = h.stack[k + 1];
          if (nx) bk.get(W.spandrel || 'darkMetal').quad(F.P(h.s0, g.y1, -depth), F.P(h.s1, g.y1, -depth), F.P(h.s1, nx.y0, -depth), F.P(h.s0, nx.y0, -depth), F.N, [[h.s0, g.y1], [h.s1, g.y1], [h.s1, nx.y0], [h.s0, nx.y0]]);
        }
        if (W.fins) frameBox(bk.get(W.finMat || 'darkMetal'), F, h.s0 - 0.06, h.s0 + 0.06, h.y0, h.y1, -depth, 0.0, { bottom: false });
      } else {
        const cells = CELLS[h.door ? 'door' : W.cells];
        glassQuad(bk.get('glass'), F, h.s0, h.s1, h.y0, h.y1, -depth, cells[Math.floor(R() * cells.length)]);
      }
      if (!h.door && W.sills !== false) frameBox(bk.get(trimMat), F, h.s0 - 0.08, h.s1 + 0.08, h.y0 - 0.12, h.y0 + 0.01, -0.05, 0.09);
      if (!h.door && W.lintel) frameBox(bk.get(trimMat), F, h.s0 - 0.18, h.s1 + 0.18, h.y1, h.y1 + (W.lintelH || 0.32), -0.02, 0.035, { bottom: true });
      if (!h.door && W.mullion) frameBox(bk.get('darkMetal'), F, (h.s0 + h.s1) / 2 - 0.04, (h.s0 + h.s1) / 2 + 0.04, h.y0, h.y1, -depth, -depth + 0.06, { bottom: false });
      if (!h.door && W.awning) frameBox(bk.get('darkMetal'), F, h.s0 - 0.1, h.s1 + 0.1, h.y1 + 0.05, h.y1 + 0.15, 0, 0.6);
    }
    // limestone quoins at the corners (classic buildings)
    if (S.quoins && !covered && L > 4) {
      const qTop = topY - 0.15;
      let k = 0;
      for (let y = Math.max(S.plinth || 0, hn) + 0.05; y + 0.5 < qTop; y += 0.62, k++) {
        const w = k % 2 ? 0.55 : 0.95;
        frameBox(bk.get(trimMat), F, 0, w, y, y + 0.56, -0.01, 0.045, { bottom: true });
        frameBox(bk.get(trimMat), F, L - w, L, y, y + 0.56, -0.01, 0.045, { bottom: true });
      }
    }
    if (S.onEdge) S.onEdge(F, i, info, env, S);
    uOff += L;
  }

  // --- horizontal stone bands ---
  const bands = [];
  if (S.plinth) bands.push({ y: y0b, h: S.plinth, d: S.plinthD });
  for (const b of S.bands) bands.push(typeof b === 'function' ? b(S) : b);
  for (const b of bands) {
    if (!b) continue;
    for (const g of bandGeoms(poly, b.y, b.y + b.h, b.d)) bk.get(b.mat || trimMat).add(g);
  }

  // --- parapet coping, roof ---
  const roofY = H - (S.parapet !== undefined ? S.parapet : 0.9);
  const inset = offsetPoly(poly, -0.3);
  const copingMat = S.copingMat || trimMat;
  if (S.coping) {
    const o = offsetPoly(poly, 0.08);
    bk.get(copingMat).add(wallGeo(o, H - 0.18, H + 0.06));
    bk.get(copingMat).add(flatGeometry(o, H - 0.18, [poly], true));
    bk.get(copingMat).add(flatGeometry(o, H + 0.06, [inset]));
  } else {
    bk.get(wallMat).add(flatGeometry(poly, H, [inset]));
  }
  bk.get(S.parapetInner || wallMat).add(wallGeo(inset, roofY, S.coping ? H + 0.06 : H, true));
  bk.get(S.roof.mat).add(flatGeometry(inset, roofY));
  roofUnits(S, inset, roofY, env, R);

  // --- entrances ---
  for (const e of ents) if (e.F) entrance(S, e, env);

  // colliders
  ctx.colliders.addPolygon(S.poly, y0b, H);
  return { H, poly, S, ents };
}

function roofUnits(S, poly, roofY, env, R) {
  const { bk } = env;
  const bb = bbox(poly);
  const F0 = edgeFrame(poly[0], poly[1]);
  let longest = 0, rot = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L > longest) { longest = L; rot = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); }
  }
  void F0;
  const inside = (x, z, w, d) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    for (const [u, v] of [[-w / 2 - 1, -d / 2 - 1], [w / 2 + 1, -d / 2 - 1], [w / 2 + 1, d / 2 + 1], [-w / 2 - 1, d / 2 + 1], [0, 0]]) {
      if (!pointInPoly(x + u * c + v * s, z - u * s + v * c, poly)) return false;
    }
    return true;
  };
  const placed = [];
  const tryPlace = (w, d, h, mat, extra) => {
    for (let k = 0; k < 40; k++) {
      const x = bb.minX + R() * (bb.maxX - bb.minX), z = bb.minZ + R() * (bb.maxZ - bb.minZ);
      if (!inside(x, z, w, d)) continue;
      if (placed.some((p) => Math.hypot(p[0] - x, p[1] - z) < (p[2] + Math.max(w, d)) / 2 + 1)) continue;
      placed.push([x, z, Math.max(w, d)]);
      bk.get(mat).add(boxGeom(w, h, d, x, roofY, z, rot));
      if (extra) extra(x, z, w, d, h);
      return true;
    }
    return false;
  };
  const p = S.roof.penthouse;
  if (p) tryPlace(p.w, p.d, p.h, p.mat || S.wall, (x, z, w, d, h) => {
    bk.get(p.cap === 'darkMetal' ? 'metal' : (p.cap || S.trim)).add(boxGeom(w + 0.2, 0.2, d + 0.2, x, roofY + h, z, rot));
  });
  const area = Math.abs(poly.reduce((a, p, i) => { const q = poly[(i + 1) % poly.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
  const nUnits = S.roof.units ? Math.max(S.roof.units, Math.round(area / 220)) : 0;
  for (let k = 0; k < nUnits; k++) {
    const w = 2 + R() * 3, d = 1.6 + R() * 2, h = 1.2 + R() * 1.2;
    tryPlace(w, d, h, 'metal', (x, z) => {
      // fan housings on top
      const c = Math.cos(rot), s = Math.sin(rot);
      for (const u of [-w / 4, w / 4]) bk.get('darkMetal').add(new THREE.CylinderGeometry(0.45, 0.45, 0.25, 10).translate(x + u * c, roofY + h + 0.12, z - u * s).toNonIndexed());
    });
  }
  // a few vent pipes
  for (let k = 0; k < 4; k++) {
    const x = bb.minX + R() * (bb.maxX - bb.minX), z = bb.minZ + R() * (bb.maxZ - bb.minZ);
    if (pointInPoly(x, z, poly)) bk.get('metal').add(new THREE.CylinderGeometry(0.15, 0.15, 0.9, 6).translate(x, roofY + 0.45, z).toNonIndexed());
  }
}

/** Entrance: stone surround / canopy, sign, steps (walkable) */
function entrance(S, e, env) {
  const { bk, signs, ctx } = env;
  const F = e.F, dw = e.w || 3, s0 = e.s - dw / 2, s1 = e.s + dw / 2, y0 = e.y0, y1 = y0 + e.dh;
  const trim = S.trim;
  if (e.surround !== false && e.type !== 'canopy') {
    // pilasters + entablature
    const pw = 0.55, pd = e.pd || 0.28;
    frameBox(bk.get(trim), F, s0 - pw - 0.05, s0 - 0.05, Math.max(0, y0 - 0.2), y1 + 0.05, 0, pd);
    frameBox(bk.get(trim), F, s1 + 0.05, s1 + pw + 0.05, Math.max(0, y0 - 0.2), y1 + 0.05, 0, pd);
    const eh = e.eh || 1.1;
    frameBox(bk.get(trim), F, s0 - pw - 0.25, s1 + pw + 0.25, y1 + 0.05, y1 + eh, 0, pd + 0.04);
    frameBox(bk.get(trim), F, s0 - pw - 0.4, s1 + pw + 0.4, y1 + eh, y1 + eh + 0.18, 0, pd + 0.2);
    if (e.sign) signOnFrame(bk.get('signs'), signs, F, e.sign, e.s, y1 + 0.05 + eh / 2, pd + 0.045, eh * 0.42, e.signStyle || 'carve', dw + 2 * pw);
  }
  if (e.type === 'canopy') {
    const cd = e.cd || 2.6, ch = 0.35;
    frameBox(bk.get(e.canopyMat || 'darkMetal'), F, s0 - 0.8, s1 + 0.8, y1 + 0.25, y1 + 0.25 + ch, 0, cd);
    // supports
    for (const s of [s0 - 0.6, s1 + 0.6]) frameBox(bk.get('darkMetal'), F, s - 0.06, s + 0.06, y0, y1 + 0.25, cd - 0.25, cd - 0.13);
    if (e.sign) {
      // letters standing on top of canopy
      signOnFrame(bk.get('signs'), signs, F, e.sign, e.s, y1 + 0.25 + ch + 0.28, cd - 0.1, 0.5, e.signStyle || 'white', dw + 6);
    }
  }
  // steps up to raised floor
  if (y0 > 0.3 && e.steps !== false) {
    const nSteps = Math.ceil((y0 - 0.15) / 0.17);
    const rise = (y0 - 0.15) / nSteps, tread = 0.34;
    const landing = e.landing || 1.6;
    const sw0 = s0 - (e.stepExtra ?? 0.9), sw1 = s1 + (e.stepExtra ?? 0.9);
    // landing
    frameBox(bk.get('granite'), F, sw0, sw1, 0, y0, 0, landing, { bottom: false });
    for (let k = 0; k < nSteps - 1; k++) {
      const top = 0.15 + rise * (k + 1);
      frameBox(bk.get('granite'), F, sw0, sw1, 0, top, landing, landing + tread * (nSteps - 1 - k), { bottom: false });
    }
    // railings
    const tot = landing + tread * (nSteps - 1) + 0.05;
    for (const s of [sw0 + 0.15, sw1 - 0.15]) {
      frameBox(bk.get('darkMetal'), F, s - 0.03, s + 0.03, y0 + 0.9, y0 + 0.95, 0.2, landing, { bottom: true });
      const P0 = F.P(s, y0 + 0.92, landing), P1 = F.P(s, 0.15 + 0.92, tot);
      const len = Math.hypot(P1[0] - P0[0], P1[1] - P0[1], P1[2] - P0[2]);
      const g = new THREE.CylinderGeometry(0.03, 0.03, len, 6);
      g.rotateX(Math.PI / 2);
      g.lookAt(new THREE.Vector3(P1[0] - P0[0], P1[1] - P0[1], P1[2] - P0[2]));
      g.translate((P0[0] + P1[0]) / 2, (P0[1] + P1[1]) / 2, (P0[2] + P1[2]) / 2);
      bk.get('darkMetal').add(g.toNonIndexed());
      for (const d of [0.3, landing, tot - 0.2]) {
        const yy = d <= landing ? y0 : 0.15 + rise * Math.max(0, nSteps - 1 - Math.floor((d - landing) / tread));
        const p = F.P(s, 0, d);
        bk.get('darkMetal').add(new THREE.CylinderGeometry(0.025, 0.025, 0.92, 5).translate(p[0], yy + 0.46, p[2]).toNonIndexed());
      }
    }
    const pts = [F.P(sw0, 0, 0), F.P(sw1, 0, 0), F.P(sw1, 0, tot), F.P(sw0, 0, tot)].map((p) => [p[0], p[2]]);
    const A = F.P(0, 0, 0);
    ctx.colliders.addPolyline([pts[0], pts[3]], 0, y0 - 0.25);
    ctx.colliders.addPolyline([pts[1], pts[2]], 0, y0 - 0.25);
    ctx.walkable.addFn(pts, (x, z) => {
      const d = (x - A[0]) * F.n[0] + (z - A[2]) * F.n[1];
      if (d <= landing) return y0;
      const k = Math.floor((d - landing) / tread);
      return Math.max(0.15, 0.15 + rise * (nSteps - 1 - k));
    });
  }
}
