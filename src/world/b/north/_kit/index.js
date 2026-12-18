// north region kit — entry point. Import everything from here:
//   import { M, PAL, Batch, edgesOf, describeEdges, wallWithOpenings, windowAt, doorAt, ... , osm, bpdaInfo, label,
//            collide, Signs, finish } from './_kit/index.js';
// See ./README.md for the authoring workflow and a worked example.
import * as THREE from 'three';
import { getBpdaModels, getBpdaMesh } from '../../../lib/bpda.js';
import { canvasTexture, centroid } from '../../../../core/util.js';
import { M, PAL, GLASS, glassCell, nightHook, signMaterial } from './materials.js';
import { Batch, Frame, edgesOf, describeEdges } from './batch.js';
export * from './facade.js';
export { M, PAL, GLASS, glassCell, nightHook, signMaterial, Batch, Frame, edgesOf, describeEdges, THREE };

/** OSM building by id from ctx.data (unfiltered data — fine for your own ids). */
export function osm(ctx, id) { return ctx.data.buildings.find((b) => b.id === id); }

/** BPDA models for OSM id(s) / BPDA Model_ID(s) -> { models, h (max height), minY, bbox } */
export async function bpdaInfo(key) {
  const models = await getBpdaModels(key);
  let h = 0;
  for (const m of models) for (let i = 1; i < m.pos.length; i += 3) h = Math.max(h, m.pos[i]);
  return { models, h };
}
/** BPDA massing as geometry into the batch (e.g. for hidden rear wings / roof shapes you don't detail).
 *  Walls -> wallMat/wallColor, roofs -> M.roof. Optionally clip by a polygon (only models whose centre is inside). */
export async function bpdaMassing(B, key, { wallMat = M.brick, wallColor = PAL.brickRed, roofColor = PAL.roofTar } = {}) {
  const r = await getBpdaMesh(THREE, key, { split: true });
  if (!r) return false;
  B.geom(wallMat, wallColor, r.walls);
  B.geom(M.roof, roofColor, r.roofs);
  return true;
}

/** Colliders for a footprint (prism). */
export function collide(ctx, poly, h, y0 = 0) { ctx.colliders.addPolygon(poly, y0, h); }

/** Label with zh + teleport viewpoint; updates the auto-generated OSM label if one with the same name exists
 *  (avoids duplicates). view = [x, z] standing point; look = [x, z] target (default footprint centroid). */
export function label(ctx, { name, zh, poly, view, look, kind = 'NEU', priority = 2 }) {
  const c = look || (poly ? centroid(poly) : view);
  const tp = view ? { x: view[0], z: view[1], yaw: Math.atan2(-(c[0] - view[0]), -(c[1] - view[1])) } : undefined;
  const ex = ctx.labels.list.find((l) => l.name === name);
  if (ex) { Object.assign(ex, { zh, kind, priority, teleport: tp || ex.teleport }); if (poly && !ex.poly) { ex.poly = poly; } return ex; }
  return ctx.labels.add({ name, zh, poly, x: c[0], z: c[1], kind, priority, teleport: tp });
}

/** Small per-building sign atlas: add text strips, then .material() -> one material (one extra draw call).
 *  const S = new Signs(1024, 256); const r = S.text('KERR HALL', { font:'600 70px Georgia', fg:'#e9e2cf', bg:null });
 *  S.quad(B, F, u, y, heightM, r, { w: 0.05 })   // places a quad of height heightM keeping aspect, centred at u */
export class Signs {
  constructor(w = 1024, h = 256) {
    this.W = w; this.H = h; this.x = 0; this.y = 0; this.row = 0; this.items = [];
    this.canvas = document.createElement('canvas'); this.canvas.width = w; this.canvas.height = h;
    this.g = this.canvas.getContext('2d');
    this._mat = null;
  }
  /** returns rect {u0,v0,u1,v1,aspect} */
  text(str, { font = 'bold 64px Helvetica, Arial, sans-serif', fg = '#f3eee0', bg = null, h = 84, pad = 18, stroke = null, border = null } = {}) {
    const g = this.g; g.font = font;
    const w = Math.ceil(g.measureText(str).width) + pad * 2;
    return this.draw(w, h, (g2, x, y) => {
      if (bg) { g2.fillStyle = bg; g2.fillRect(x, y, w, h); }
      if (border) { g2.strokeStyle = border; g2.lineWidth = 4; g2.strokeRect(x + 3, y + 3, w - 6, h - 6); }
      g2.font = font; g2.textAlign = 'center'; g2.textBaseline = 'middle';
      if (stroke) { g2.strokeStyle = stroke; g2.lineWidth = 5; g2.strokeText(str, x + w / 2, y + h / 2 + 2); }
      g2.fillStyle = fg; g2.fillText(str, x + w / 2, y + h / 2 + 2);
    });
  }
  /** custom drawing into a w x h px cell: fn(g, x, y) */
  draw(w, h, fn) {
    if (this.x + w > this.W) { this.x = 0; this.y += this.row + 2; this.row = 0; }
    if (this.y + h > this.H) console.warn(`[north kit] sign atlas full (${this.W}x${this.H}, need y ${this.y + h}) - enlarge new Signs(w,h)`);
    const x = this.x, y = this.y;
    fn(this.g, x, y);
    this.x += w + 2; this.row = Math.max(this.row, h);
    return { u0: x / this.W, u1: (x + w) / this.W, v0: 1 - (y + h) / this.H, v1: 1 - y / this.H, aspect: w / h };
  }
  material(opts) {
    if (!this._mat) {
      const t = new THREE.CanvasTexture(this.canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      this._mat = signMaterial(t, opts);
    }
    return this._mat;
  }
  /** quad centred at u, bottom at y, height hm (width from aspect unless wm given), offset w from wall */
  quad(B, F, u, y, hm, r, { w = 0.04, wm } = {}) {
    const W = wm ?? hm * r.aspect, mat = this.material();
    B.quad(mat, '#fff', F, [[u - W / 2, y, w], [u + W / 2, y, w], [u + W / 2, y + hm, w], [u - W / 2, y + hm, w]],
      [[r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1], [r.u0, r.v1]]);
    return W;
  }
}

/** Flush the batch to the scene, hook night lighting, and log stats. Returns stats. */
export function finish(ctx, B, slug) {
  nightHook(ctx);
  const s = B.flush(ctx.scene, { name: slug });
  console.log(`[b/north/${slug}] calls ${s.calls} tris ${(s.tris / 1000).toFixed(1)}k`);
  return s;
}

// ------------------------------------------------------------------------------------------ convenience
import { wallWithOpenings as _wwo, windowAt as _win, flatRoof as _roof } from './facade.js';
/** Push a grid of windows: us = bay centres, ys = sill heights; opts as windowAt (or fn(u,y,i,j) -> opts|null to skip). */
export function grid(B, F, ops, us, ys, opts = {}) {
  ys.forEach((y, j) => us.forEach((u, i) => {
    const o = typeof opts === 'function' ? opts(u, y, i, j) : opts;
    if (o) ops.push(_win(B, F, u, y, o));
  }));
  return ops;
}
/** Building shell from a footprint: every edge gets a wall (with the openings your per-edge callback pushes),
 *  a flat roof at h - parapetH with inner parapet faces, and a collider.
 *  shell(B, ctx, poly, { h, mat, color, parapetH: 0.9, roofColor, edges: { 3: (F, ops, info) => {...}, default: fn },
 *                        byFacing: { SW: fn } , walls: { 5: { color: '#..' } } })
 *  Returns the edge Frames (edgesOf order). Per-edge callbacks may also add trim (belts, cornices) to B. */
export function shell(B, ctx, poly, o) {
  const h = o.h, ph = o.parapetH ?? 0;
  const Fs = edgesOf(poly);
  for (const F of Fs) {
    const ops = [];
    const fn = (o.edges && o.edges[F.i]) || (o.byFacing && o.byFacing[F.facing]) || (o.edges && o.edges.default);
    if (fn) fn(F, ops, { h });
    const ws = (o.walls && o.walls[F.i]) || {};
    _wwo(B, F, 0, F.len, 0, h, ops, { mat: ws.mat || o.mat || M.brick, color: ws.color || o.color || PAL.brickRed });
    if (ph > 0) B.quad(ws.mat || o.mat || M.brick, ws.color || o.color || PAL.brickRed, F, [[F.len, h - ph, -0.3], [0, h - ph, -0.3], [0, h, -0.3], [F.len, h, -0.3]]);
  }
  _roof(B, poly, h - ph, { color: o.roofColor || PAL.roofMembrane });
  if (o.collide !== false) collide(ctx, poly, h);
  return Fs;
}

// Shared spec-driven facade kit (model lead). Use it for the bulk shell from your facade-spec JSON, and this region
// kit's Batch parts for details it lacks (stoops, swell/oriel bays, Back Bay hoods, iron balconies, fire escapes,
// AC units, lanterns, chimneys). Both use the same edge orientation (outward normal = (-t.z, t.x)).
export { Kit, footprintEdges } from '../../../lib/facadeKit.js';
