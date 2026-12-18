// Region `core` building kit: footprint masses with real openings (holes + reveals + recessed glass from the shared
// window atlas), bands/cornices, entrances, signs, roofs, colliders, labels, night lights.
// One mesh per material per building (Kit.finish()).  See _kit/README in research/regions/core.md for the API tour.
import * as THREE from 'three';
import { flatGeometry, canvasTexture } from '../../../../core/util.js';
import { Bucket, orient, cleanPoly, frame, frameBox, offsetPoly, boxGeom, cylGeom, place, profileSweep } from './geo.js';
import * as M from './mat.js';

let _uid = 0;

export class Kit {
  /**
   * @param ctx  module ctx
   * @param slug building slug (names meshes)
   */
  constructor(ctx, slug) {
    this.ctx = ctx; this.slug = slug;
    this.buckets = new Map(); // key -> {mat, bk, shadow}
    this.masses = [];
    this.signs = [];
    M.bindNight(ctx);
    this.GLASS = this.reg(M.GLASS_MAT(), { shadow: false });
  }
  /** register a material, returns its key (pass material objects or keys to all drawing functions) */
  reg(mat, { shadow = true } = {}) {
    const key = mat.name || ('m' + (++_uid));
    if (!mat.name) mat.name = key;
    if (!this.buckets.has(key)) this.buckets.set(key, { mat, bk: new Bucket(), shadow });
    return key;
  }
  bk(m) {
    if (m && typeof m === 'object') m = this.reg(m);
    const b = this.buckets.get(m);
    if (!b) throw new Error(`core kit (${this.slug}): unknown material ${m}`);
    return b.bk;
  }
  // material shorthands (registered automatically)
  brick(hex, o) { return this.reg(M.brick(hex, o)); }
  stone(hex, o) { return this.reg(M.stone(hex, o)); }
  precast(hex, o) { return this.reg(M.precast(hex, o)); }
  metal(hex, o) { return this.reg(M.metal(hex, o)); }
  flat(hex, o) { return this.reg(M.flat(hex, o)); }
  roofMat(hex) { return this.reg(M.roof(hex)); }

  /** footprint mass: poly [[x,z]...], y0..y1, wall material key */
  mass(poly, opts) { const m = new Mass(this, poly, opts); this.masses.push(m); return m; }

  // ---- free geometry ----
  box(mat, F, s0, s1, y0, y1, d0, d1, o) { frameBox(this.bk(mat), F, s0, s1, y0, y1, d0, d1, o); }
  wbox(mat, x, z, w, d, y0, h, rotY = 0) { this.bk(mat).add(boxGeom(w, h, d, x, y0, z, rotY)); }
  cyl(mat, x, z, r, y0, h, seg = 12, rTop = null) { this.bk(mat).add(cylGeom(rTop ?? r, r, h, x, y0, z, seg)); }
  geom(mat, g) { this.bk(mat).add(g); }
  sweep(mat, F, s0, s1, profile, y0 = 0) { this.bk(mat).add(profileSweep(F, s0, s1, profile, y0)); }
  /** flat horizontal polygon at y (up-facing; down=true faces down) */
  slab(mat, poly, y, { down = false, holes = [] } = {}) { this.bk(mat).add(flatGeometry(poly, y, holes, down)); }
  /** prism walls+top for any polygon (planters, plinths, penthouses) */
  prism(mat, poly, y0, y1, { top = true, topMat = null } = {}) {
    const p = orient(poly), bk = this.bk(mat);
    let u = 0;
    for (let i = 0; i < p.length; i++) {
      const F = frame(p[i], p[(i + 1) % p.length]);
      if (F.L < 1e-3) continue;
      bk.quad(F.P(0, y0), F.P(F.L, y0), F.P(F.L, y1), F.P(0, y1), F.N, [[u, y0], [u + F.L, y0], [u + F.L, y1], [u, y1]]);
      u += F.L;
    }
    if (top) this.slab(topMat || mat, p, y1);
  }

  /** window/glass quad in frame F (any orientation): s0..s1, y0..y1 at distance d, atlas type */
  glass(F, s0, s1, y0, y1, d, type, lit = null) {
    const L = lit === null ? Math.random() < 0.5 : lit;
    const [u0, v0, u1, v1] = M.winUV(type, L);
    this.bk(this.GLASS).quad(F.P(s0, y0, d), F.P(s1, y0, d), F.P(s1, y1, d), F.P(s0, y1, d), F.N, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
  }

  /**
   * text sign on a frame. opts: h (cap height m), color, bg (null = transparent letters), font (css font family),
   * weight, d (offset from wall, default 0.03), depth (>0 adds a backing plate box of that thickness using plateMat),
   * glow (night emissive), spacing (letter spacing em), align 'center'|'left'
   */
  sign(F, s, y, text, opts = {}) { this.signs.push({ F, s, y, text, o: opts }); }

  _flushSigns() {
    if (!this.signs.length) return;
    // pack texts into one canvas atlas (rows of 64 px)
    const RH = 64, W = 1024;
    const meas = document.createElement('canvas').getContext('2d');
    const items = this.signs.map((sg) => {
      const o = sg.o;
      const font = `${o.weight || 'bold'} ${Math.round(RH * 0.72)}px ${o.font || 'Helvetica, Arial, sans-serif'}`;
      meas.font = font;
      const sp = (o.spacing || 0) * RH * 0.72;
      const tw = Math.ceil(meas.measureText(sg.text).width + sp * (sg.text.length - 1)) + 12;
      // texts wider than one atlas row are squeezed horizontally into the row (sx < 1) and stretched back on the quad
      return { ...sg, font, sp, tw: Math.min(W, tw), twFull: tw, sx: Math.min(1, W / tw) };
    });
    let x = 0, row = 0;
    for (const it of items) { if (x + it.tw > W) { x = 0; row++; } it.px = x; it.row = row; x += it.tw + 4; }
    const H = Math.min(1024, Math.max(64, 2 ** Math.ceil(Math.log2((row + 1) * RH))));
    const draw = (lit) => (g) => {
      g.clearRect(0, 0, W, H);
      if (lit) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }
      for (const it of items) {
        const y = it.row * RH;
        if (it.o.bg) { g.fillStyle = lit ? '#000' : it.o.bg; g.fillRect(it.px, y, it.tw, RH); }
        g.font = it.font; g.textBaseline = 'middle';
        g.fillStyle = lit ? (it.o.glow ? (it.o.glowColor || it.o.color || '#fff') : '#000') : (it.o.color || '#222');
        g.save(); g.translate(it.px, 0); g.scale(it.sx, 1);
        let cx = 6;
        if (it.sp) { for (const ch of it.text) { g.fillText(ch, cx, y + RH * 0.54); cx += g.measureText(ch).width + it.sp; } }
        else g.fillText(it.text, cx, y + RH * 0.54);
        g.restore();
      }
    };
    const map = canvasTexture(W, H, draw(false), { mipmaps: true });
    const anyGlow = items.some((i) => i.o.glow);
    const mat = new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.35, roughness: 0.6, metalness: 0.1, name: `${this.slug}-signs`, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    if (anyGlow) { mat.emissiveMap = canvasTexture(W, H, draw(true)); mat.emissive = new THREE.Color(0xffffff); M.nightLit(mat, 1.6, 0); }
    const key = this.reg(mat, { shadow: false });
    const bk = this.bk(key);
    for (const it of items) {
      const o = it.o, h = o.h || 0.5;
      const w = h / 0.72 * (it.twFull / RH);
      const s0 = o.align === 'left' ? it.s : it.s - w / 2, s1 = s0 + w;
      const yb = it.y - h / 0.72 * 0.5, yt = yb + h / 0.72;
      const d = (o.d ?? 0.03) + (o.depth || 0);
      const u0 = it.px / W, u1 = (it.px + it.tw) / W, v1 = 1 - it.row * RH / H, v0 = 1 - (it.row + 1) * RH / H;
      const F = it.F;
      bk.quad(F.P(s0, yb, d), F.P(s1, yb, d), F.P(s1, yt, d), F.P(s0, yt, d), F.N, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
      if (o.depth && o.plateMat) frameBox(this.bk(o.plateMat), F, s0 - 0.05, s1 + 0.05, yb, yt, (o.d ?? 0.03) - 0.01, d - 0.005);
    }
  }

  /** collider for a polygon (default: all masses) */
  collide() { for (const m of this.masses) if (m.collide !== false) this.ctx.colliders.addPolygon(m.poly, m.y0, m.y1); }

  /** label with zh + teleport viewpoint {x,z,yaw (deg, game convention)} */
  label({ name, zh, poly, x, z, teleport, kind = 'landmark', priority = 2 }) {
    const L = this.ctx.labels;
    const tp = teleport ? { x: teleport.x, z: teleport.z, yaw: (teleport.yaw || 0) * Math.PI / 180 } : undefined;
    const ex = L.list ? L.list.find((l) => l.name === name && !l.part) : null;
    const info = { zh, kind, priority, neu: true };
    if (tp) info.teleport = tp;
    if (ex) Object.assign(ex, info);
    else L.add({ name, poly: poly || (this.masses[0] && this.masses[0].poly), x, z, ...info });
  }

  /** emit walls for all masses, signs, merge per material, add to scene. Returns {calls, tris} */
  finish() {
    for (const m of this.masses) m._emit();
    this._flushSigns();
    const group = new THREE.Group();
    group.name = 'b-core-' + this.slug;
    let calls = 0, tris = 0;
    for (const [key, { mat, bk, shadow }] of this.buckets) {
      if (bk.empty) continue;
      const g = bk.geometry();
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, mat);
      mesh.castShadow = shadow; mesh.receiveShadow = true;
      mesh.name = `${this.slug}:${key}`;
      mesh.matrixAutoUpdate = false; mesh.updateMatrix();
      group.add(mesh);
      calls++; tris += g.attributes.position.count / 3;
    }
    this.ctx.scene.add(group);
    this.stats = { calls, tris: Math.round(tris) };
    console.log(`[b/core/${this.slug}] draw calls ${calls}, tris ${this.stats.tris}`);
    return this.stats;
  }
}

/**
 * A prismatic footprint mass. Walls are emitted at finish() with all openings cut out.
 * opts: { y0=0, y1 (top of wall incl. parapet), wall: matKey, clean=true }
 */
export class Mass {
  constructor(kit, poly, { y0 = 0, y1, wall, clean = true, collide = true } = {}) {
    this.kit = kit;
    this.poly = orient(clean ? cleanPoly(poly) : poly);
    this.y0 = y0; this.y1 = y1; this.collide = collide;
    this.zones = [{ y0, y1, mat: wall }];
    this.F = []; this.holes = []; this.uo = []; this.hide = new Set();
    let u = 0;
    for (let i = 0; i < this.poly.length; i++) {
      const F = frame(this.poly[i], this.poly[(i + 1) % this.poly.length]);
      F.i = i; this.F.push(F); this.holes.push([]); this.uo.push(u); u += F.L;
    }
  }
  /** index of the edge closest to (x,z) */
  edgeNear(x, z) {
    let best = -1, bd = 1e9;
    this.F.forEach((F, i) => {
      const ex = F.b[0] - F.a[0], ez = F.b[1] - F.a[1];
      const t = Math.max(0, Math.min(1, ((x - F.a[0]) * ex + (z - F.a[1]) * ez) / (ex * ex + ez * ez)));
      const d = Math.hypot(x - F.a[0] - ex * t, z - F.a[1] - ez * t);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }
  /** s coordinate of point (x,z) projected on edge i */
  sOf(i, x, z) { const F = this.F[i]; return (x - F.a[0]) * F.t[0] + (z - F.a[1]) * F.t[1]; }
  /** wall material zone (later zones override earlier ones in overlapping ranges). edges: optional list of edge indices */
  zone(y0, y1, mat, edges = null) { this.zones.push({ y0, y1, mat, edges: edges ? new Set(edges) : null }); return this; }
  /** don't emit wall on these edges (shared party walls) */
  hideEdges(...idx) { idx.flat().forEach((i) => this.hide.add(i)); return this; }

  /**
   * Opening cut through edge i: s0..s1 along, y0..y1 up.
   * o: { type: window atlas type (null = no glass, e.g. passage), depth=0.2, reveal: matKey (default wall zone),
   *      sill: {mat, h=0.08, d=0.06, ext=0.08}, lintel: {mat, h, ext, d}, lit, frame: {mat, w} (projecting surround),
   *      panes: [[y0,y1,type]...] (several glass rows inside one opening), spandrels: [[y0,y1,mat]...] (opaque panels at glass plane) }
   */
  opening(i, s0, s1, y0, y1, o = {}) {
    const F = this.F[i], K = this.kit, depth = o.depth ?? 0.2;
    this.holes[i].push({ s0, s1, y0, y1 });
    const uo = this.uo[i];
    // reveals
    const rm = o.reveal || this._zoneMat(i, (y0 + y1) / 2);
    const rb = K.bk(rm), d = -depth;
    const TT = F.T, TN = [-F.T[0], 0, -F.T[2]];
    rb.quad(F.P(s0, y0, 0), F.P(s0, y0, d), F.P(s0, y1, d), F.P(s0, y1, 0), TT, [[uo + s0, y0], [uo + s0 + depth, y0], [uo + s0 + depth, y1], [uo + s0, y1]]);
    rb.quad(F.P(s1, y0, 0), F.P(s1, y0, d), F.P(s1, y1, d), F.P(s1, y1, 0), TN, [[uo + s1, y0], [uo + s1 + depth, y0], [uo + s1 + depth, y1], [uo + s1, y1]]);
    rb.quad(F.P(s0, y1, 0), F.P(s1, y1, 0), F.P(s1, y1, d), F.P(s0, y1, d), [0, -1, 0], [[uo + s0, y1], [uo + s1, y1], [uo + s1, y1 + depth], [uo + s0, y1 + depth]]);
    rb.quad(F.P(s0, y0, 0), F.P(s1, y0, 0), F.P(s1, y0, d), F.P(s0, y0, d), [0, 1, 0], [[uo + s0, y0], [uo + s1, y0], [uo + s1, y0 + depth], [uo + s0, y0 + depth]]);
    // glass / panels
    const lit = o.lit ?? (Math.random() < 0.5);
    if (o.panes) for (const [a, b, t] of o.panes) K.glass(F, s0, s1, a, b, d, t, o.litPer ? null : lit);
    else if (o.type) K.glass(F, s0, s1, y0, y1, d, o.type, lit);
    if (o.spandrels) for (const [a, b, m] of o.spandrels) frameBox(K.bk(m), F, s0, s1, a, b, d - 0.02, d + 0.01, { ends: false });
    if (o.sill) { const S = o.sill; frameBox(K.bk(S.mat), F, s0 - (S.ext ?? 0.08), s1 + (S.ext ?? 0.08), y0 - (S.h ?? 0.08), y0, -0.02, S.d ?? 0.06, {}); }
    if (o.lintel) { const Lt = o.lintel; frameBox(K.bk(Lt.mat), F, s0 - (Lt.ext ?? 0.1), s1 + (Lt.ext ?? 0.1), y1, y1 + (Lt.h ?? 0.3), -0.02, Lt.d ?? 0.03, {}); }
    if (o.frame) { const fr = o.frame, w = fr.w ?? 0.15, fd = fr.d ?? 0.05; const fb = K.bk(fr.mat);
      frameBox(fb, F, s0 - w, s0, y0 - (fr.bottom ? w : 0), y1 + w, -0.02, fd); frameBox(fb, F, s1, s1 + w, y0 - (fr.bottom ? w : 0), y1 + w, -0.02, fd);
      frameBox(fb, F, s0, s1, y1, y1 + w, -0.02, fd); if (fr.bottom) frameBox(fb, F, s0, s1, y0 - w, y0, -0.02, fd); }
    return this;
  }

  /**
   * Regular window grid on edge i.
   * cols: array of [sCentre, width]  (use bays()),  rows: array of [y0, y1] (or [y0,y1,type]); o: opening opts;
   * skip(ci, ri) -> true to leave solid wall.
   */
  grid(i, cols, rows, o = {}, skip = null) {
    rows.forEach((r, ri) => cols.forEach((c, ci) => {
      if (skip && skip(ci, ri)) return;
      const w = c[1];
      this.opening(i, c[0] - w / 2, c[0] + w / 2, r[0], r[1], { ...o, type: r[2] || o.type });
    }));
    return this;
  }

  /**
   * Vertical pier-and-spandrel strip (1930s NEU style): one tall recessed opening s0..s1, y0..y1,
   * glass rows per floor separated by spandrel panels. floors: [[y0,y1,type], ...] glass rows; gaps become spandrels.
   */
  strip(i, s0, s1, y0, y1, floors, o = {}) {
    const sp = [];
    let y = y0;
    for (const [a, b] of floors) { if (a - y > 0.01) sp.push([y, a, o.spandrel]); y = b; }
    if (y1 - y > 0.01) sp.push([y, y1, o.spandrel]);
    return this.opening(i, s0, s1, y0, y1, { ...o, panes: floors, spandrels: o.spandrel ? sp : null, litPer: true });
  }

  /**
   * Projecting horizontal band all around (or on selected edges): y0..y1, projection d. mat key.
   * all-around uses a mitred offset ring; with edges = [..] it's per-edge boxes.
   */
  band(y0, y1, d, mat, { edges = null, top = true, bottom = true } = {}) {
    const K = this.kit;
    if (!edges) {
      const o = offsetPoly(this.poly, d);
      const bk = K.bk(mat);
      let u = 0;
      for (let i = 0; i < o.length; i++) {
        const F = frame(o[i], o[(i + 1) % o.length]);
        if (F.L < 1e-3) continue;
        bk.quad(F.P(0, y0), F.P(F.L, y0), F.P(F.L, y1), F.P(0, y1), F.N, [[u, y0], [u + F.L, y0], [u + F.L, y1], [u, y1]]);
        u += F.L;
      }
      if (top) K.slab(mat, o, y1, { holes: [this.poly] });
      if (bottom && y0 > 0.05) K.slab(mat, o, y0, { holes: [this.poly], down: true });
    } else for (const i of edges) { const F = this.F[i]; frameBox(K.bk(mat), F, -d, F.L + d, y0, y1, -0.01, d, { uo: this.uo[i] }); }
    return this;
  }
  /** stepped cornice: steps [[h, d], ...] bottom-up starting at y */
  cornice(y, steps, mat, opts) { let yy = y; for (const [h, d] of steps) { this.band(yy, yy + h, d, mat, opts); yy += h; } return this; }

  /**
   * Roof: membrane at y (default y1 - parapet), inner parapet walls & coping cap.
   * o: { mat (roof), parapet: h (0 = none), coping: {mat, h=0.12, d=0.06}, inset = 0.3 (parapet thickness) }
   */
  roof(o = {}) {
    const K = this.kit;
    const ph = o.parapet ?? 0.9, t = o.inset ?? 0.3;
    const yR = this.y1 - ph;
    const rm = o.mat || K.roofMat('#8d8c87');
    if (ph > 0.01) {
      const inner = offsetPoly(this.poly, -t);
      // inner parapet faces (facing inward)
      const bk = K.bk(this._zoneMat(0, this.y1 - 0.1));
      for (let i = 0; i < inner.length; i++) {
        const F = frame(inner[i], inner[(i + 1) % inner.length]);
        bk.quad(F.P(0, yR), F.P(F.L, yR), F.P(F.L, this.y1), F.P(0, this.y1), [-F.N[0], 0, -F.N[2]], [[0, yR], [F.L, yR], [F.L, this.y1], [0, this.y1]]);
      }
      K.slab(rm, inner, yR);
      const c = o.coping || {};
      const cm = c.mat || this._zoneMat(0, this.y1 - 0.1);
      const ch = c.h ?? 0.1, cd = c.d ?? 0.04;
      const outer = offsetPoly(this.poly, cd), inn = offsetPoly(this.poly, -t - 0.02);
      K.slab(cm, outer, this.y1 + ch, { holes: [inn] });
      const cb = K.bk(cm);
      for (let i = 0; i < outer.length; i++) {
        const F = frame(outer[i], outer[(i + 1) % outer.length]);
        cb.quad(F.P(0, this.y1 - 0.02), F.P(F.L, this.y1 - 0.02), F.P(F.L, this.y1 + ch), F.P(0, this.y1 + ch), F.N, [[0, 0], [F.L, 0], [F.L, ch], [0, ch]]);
      }
    } else K.slab(rm, this.poly, this.y1);
    return yR;
  }

  /**
   * Entrance: door opening on edge i centred at s, width w, height h, from y (floor level, default this.y0+0.15)
   * o: { type: 'door2', depth: 0.5, surround: {mat, w=0.35, d=0.12, top=0.5}, canopy: {mat, d=2, t=0.25, y, ext=0.5},
   *      steps: {n, rise=0.16, run=0.32, mat, ext=0.4}, sign: {text, ...sign opts, y}, transom: [h, type] }
   */
  door(i, s, w, h, o = {}) {
    const F = this.F[i], K = this.kit;
    const y = o.y ?? (this.y0 + 0.15);
    const s0 = s - w / 2, s1 = s + w / 2;
    const panes = [[y, y + h - (o.transom ? o.transom[0] : 0), o.type || 'door2']];
    if (o.transom) panes.push([y + h - o.transom[0], y + h, o.transom[1]]);
    this.opening(i, s0, s1, y, y + h, { depth: o.depth ?? 0.45, panes, reveal: o.reveal, lit: true });
    if (o.surround) { const S = o.surround, sw = S.w ?? 0.35, sd = S.d ?? 0.12, top = S.top ?? 0.5; const b = K.bk(S.mat);
      frameBox(b, F, s0 - sw, s0, y, y + h + top, -0.02, sd); frameBox(b, F, s1, s1 + sw, y, y + h + top, -0.02, sd); frameBox(b, F, s0, s1, y + h, y + h + top, -0.02, sd); }
    if (o.canopy) { const C = o.canopy, cy = C.y ?? (y + h + 0.3), ext = C.ext ?? 0.5;
      frameBox(K.bk(C.mat), F, s0 - ext, s1 + ext, cy, cy + (C.t ?? 0.25), 0, C.d ?? 2); }
    if (o.steps) { const S = o.steps, n = S.n, rise = S.rise ?? 0.16, run = S.run ?? 0.32, ext = S.ext ?? 0.4;
      // step k (0 = top, against the wall) is y - k*rise high and reaches (k+1)*run out; set y = n*rise (+ ground) for a flush bottom step
      for (let k = 0; k < n; k++) frameBox(K.bk(S.mat), F, s0 - ext, s1 + ext, 0, y - k * rise, 0, (k + 1) * run, { bottom: false });
      const w0 = s0 - ext, w1 = s1 + ext, pts = [F.P(w0, 0, 0), F.P(w1, 0, 0), F.P(w1, 0, n * run), F.P(w0, 0, n * run)].map((p) => [p[0], p[2]]);
      this.kit.ctx.walkable.addFn(pts, (x, z) => { const d = (x - F.a[0]) * F.n[0] + (z - F.a[1]) * F.n[1]; return Math.max(0, Math.min(y, y - Math.floor(Math.max(0, d) / run) * rise)); });
    }
    if (o.sign) { const sg = o.sign; K.sign(F, s, sg.y ?? (y + h + 0.35), sg.text, { d: (o.surround ? (o.surround.d ?? 0.12) : 0) + 0.03, ...sg }); }
    return this;
  }

  /** edge matching a fetch_mapillary / footprintEdges facade {a:[x,z], b:[x,z]} (or its outward azimuth az in deg) */
  edgeOf(fac) {
    if (fac.a && fac.b) return this.edgeNear((fac.a[0] + fac.b[0]) / 2, (fac.a[1] + fac.b[1]) / 2);
    let best = -1, bd = 1e9;
    this.F.forEach((F, i) => { const az = (Math.atan2(F.n[0], -F.n[1]) * 180 / Math.PI + 360) % 360; let d = Math.abs(az - fac.az); d = Math.min(d, 360 - d); const sc = d - F.L * 0.01; if (sc < bd) { bd = sc; best = i; } });
    return best;
  }

  /**
   * Apply a photo-to-model facade-spec JSON (schema in .claude/skills/photo-to-model/SKILL.md, x from end a = left seen
   * from outside, y from the mass base) to edge i using kit primitives. Windows use the shared atlas: the type is
   * chosen from window.atlas (explicit WIN key) or from mullions {v,h} + frame colour. Returns {F, floors (y list)}.
   * Supports: wall, trim, base, ground_h/floor_h/floors/floor_heights, bays (count,width,first_edge_x,skip), window
   * (w, sill, head, type punched|ribbon|curtain|none, recess, frame, mullions, sill_depth, lintel), floor_overrides,
   * pilasters, bands, cornice, entrances, signs. Parapet/roof stay with m.roof().
   */
  applySpec(i, S) {
    const K = this.kit, F = this.F[i], W = F.L, y0 = this.y0;
    const matOf = (m, fallbackKind) => {
      if (!m || !m.color) return null;
      const kind = m.material || fallbackKind;
      if (kind === 'brick') return K.brick(m.color, { bond: m.brick?.bond === 'flemish' ? 'common' : 'running', mortar: m.mortar });
      if (kind === 'precast' || kind === 'concrete') return K.precast(m.color);
      if (kind === 'metal') return K.metal(m.color);
      if (kind === 'stucco') return K.flat(m.color);
      return K.stone(m.color);
    };
    const wall = matOf(S.wall, 'brick');
    const trim = matOf(S.trim, 'limestone') || K.stone('#d8d3c6');
    const total = this.y1 - y0;
    let fl = S.floor_heights ? S.floor_heights.slice() : null;
    if (!fl) { const fh = S.floor_h || 3.6, g = S.ground_h || fh; const n = S.floors || Math.max(1, Math.round((total - g) / fh) + 1); fl = [g]; for (let k = 1; k < n; k++) fl.push(fh); }
    const top = y0 + fl.reduce((a, b) => a + b, 0);
    if (wall) this.zone(this.y0, this.y1, wall, [i]);
    if (S.base?.h) { const bm = matOf({ color: S.base.color || '#9c978d', material: S.base.material || 'limestone' }); this.zone(y0, y0 + S.base.h, bm, [i]); const d = S.base.depth ?? 0.06; if (d > 0) frameBox(K.bk(bm), F, -d, W + d, y0, y0 + S.base.h, -0.01, d, { uo: this.uo[i] }); }
    const ys = [];
    let y = y0;
    fl.forEach((fh, fi) => {
      ys.push(y);
      const ov = S.floor_overrides?.[fi] || S.floor_overrides?.[String(fi)] || {};
      const win = { w: 1.4, sill: 0.9, head: 2.6, type: 'punched', recess: 0.2, ...(S.window || {}), ...(ov.window || {}) };
      const bays = { ...(S.bays || {}), ...(ov.bays || {}) };
      if (win.type !== 'none') {
        const bw = bays.width || (bays.count ? W / bays.count : 3.0);
        const n = bays.count || Math.max(1, Math.floor(W / bw));
        const x0 = bays.first_edge_x ?? (W - n * bw) / 2;
        const type = win.atlas || pickWin(win);
        if (win.type === 'curtain') {
          const c = S.curtain || {}, mw = c.module_w || 1.5, nm = Math.max(1, Math.round(W / mw)), du = W / nm;
          this.holes[i].push({ s0: 0, s1: W, y0: y, y1: y + fh });
          for (let k = 0; k < nm; k++) K.glass(F, k * du, (k + 1) * du, y, y + fh, -0.05, win.atlas || 'silver1x3');
          const fm = K.metal(c.frame || '#9aa0a6');
          for (let k = 0; k <= nm; k++) frameBox(K.bk(fm), F, k * du - (c.mullion_w || 0.08) / 2, k * du + (c.mullion_w || 0.08) / 2, y, y + fh, -0.06, 0.06, { top: false, bottom: false });
          frameBox(K.bk(fm), F, 0, W, y - 0.06, y + 0.06, -0.06, 0.06, { ends: false });
        } else for (let k = 0; k < n; k++) {
          if (bays.skip?.includes(k)) continue;
          const cx = x0 + (k + 0.5) * bw;
          const ww = win.type === 'ribbon' ? bw - (S.pilasters?.w || 0.25) : Math.min(win.w, bw - 0.2);
          const h0 = y + win.sill, h1 = y + Math.min(win.head, fh - 0.12);
          if (h1 - h0 < 0.3) continue;
          if (fi === 0 && (S.entrances || []).some((e) => Math.abs(e.x - cx) < (e.w + ww) / 2 + 0.2)) continue;
          this.opening(i, cx - ww / 2, cx + ww / 2, h0, h1, {
            type, depth: win.recess ?? 0.2,
            sill: (win.sill_depth ?? 0.06) > 0 && win.type !== 'ribbon' ? { mat: trim, d: win.sill_depth ?? 0.06 } : null,
            lintel: win.lintel ? { mat: trim } : null,
          });
        }
      }
      y += fh;
    });
    for (const e of S.entrances || []) {
      const dt = e.atlas || (e.type === 'double' || e.w > 1.8 ? 'door2' : 'door1');
      this.door(i, e.x, e.w, e.h, { y: y0 + (e.y ?? 0.15), type: e.glass === false ? 'doorWood2' : dt, depth: e.recess ?? 0.5,
        steps: e.steps ? { n: e.steps, mat: K.stone(e.step_color || '#9a958c') } : null,
        canopy: e.canopy ? { mat: K.metal(e.canopy.color || '#2b2b2b'), d: e.canopy.depth || 1.8, t: e.canopy.h || 0.3 } : null,
        sign: e.sign ? { text: e.sign.text, h: e.sign.h || 0.4, y: y0 + (e.sign.y ?? e.h + 0.4), color: e.sign.color, font: e.sign.fontFamily, weight: e.sign.weight } : null });
    }
    if (S.pilasters && S.bays) {
      const pm = S.pilasters.color ? K.stone(S.pilasters.color) : (wall || this._zoneMat(i, y0 + 3));
      const bw = S.bays.width || W / (S.bays.count || 1), n = S.bays.count || Math.floor(W / bw);
      const x0 = S.bays.first_edge_x ?? (W - n * bw) / 2, pw = S.pilasters.w || 0.5, pd = S.pilasters.depth || 0.12;
      for (let k = 0; k <= n; k++) { const x = x0 + k * bw; if (x - pw / 2 < -0.01 || x + pw / 2 > W + 0.01) continue; frameBox(K.bk(pm), F, x - pw / 2, x + pw / 2, y0 + (S.pilasters.from || 0), y0 + (S.pilasters.to ?? (top - y0)), -0.01, pd, { bottom: false, uo: this.uo[i] }); }
    }
    for (const bd of S.bands || []) { const bm = bd.color ? K.stone(bd.color) : trim, d = bd.depth || 0.06; frameBox(K.bk(bm), F, -d, W + d, y0 + bd.y, y0 + bd.y + (bd.h || 0.3), -0.01, d); }
    if (S.cornice?.h) { const cm = S.cornice.color ? K.stone(S.cornice.color) : trim, d = S.cornice.depth || 0.4, h = S.cornice.h, t = S.cornice.y != null ? y0 + S.cornice.y + h : top;
      frameBox(K.bk(cm), F, -d * 0.3, W + d * 0.3, t - h, t - h * 0.6, -0.01, d * 0.3); frameBox(K.bk(cm), F, -d * 0.6, W + d * 0.6, t - h * 0.6, t - h * 0.25, -0.01, d * 0.6); frameBox(K.bk(cm), F, -d, W + d, t - h * 0.25, t, -0.01, d); }
    for (const s of S.signs || []) K.sign(F, s.x, y0 + s.y, s.text, { h: s.h, color: s.color, bg: s.bg, d: s.depth ?? 0.03, font: s.fontFamily, weight: s.weight, spacing: s.spacing, glow: s.glow });
    return { F, floors: ys, top };
  }

  _zoneMat(i, y) {
    let m = null;
    for (const z of this.zones) if (y >= z.y0 - 1e-6 && y <= z.y1 + 1e-6 && (!z.edges || z.edges.has(i))) m = z.mat;
    return m || this.zones[0].mat;
  }
  _emit() {
    const K = this.kit;
    for (let i = 0; i < this.F.length; i++) {
      if (this.hide.has(i)) continue;
      const F = this.F[i], L = F.L, uo = this.uo[i];
      if (L < 0.02) continue;
      const holes = this.holes[i];
      // y breakpoints: zones + holes
      const ys = new Set([this.y0, this.y1]);
      for (const z of this.zones) if (!z.edges || z.edges.has(i)) { ys.add(Math.min(this.y1, Math.max(this.y0, z.y0))); ys.add(Math.min(this.y1, Math.max(this.y0, z.y1))); }
      for (const h of holes) { ys.add(Math.max(this.y0, Math.min(this.y1, h.y0))); ys.add(Math.max(this.y0, Math.min(this.y1, h.y1))); }
      const Y = [...ys].sort((a, b) => a - b);
      for (let k = 0; k < Y.length - 1; k++) {
        const ya = Y[k], yb = Y[k + 1];
        if (yb - ya < 1e-4) continue;
        const ym = (ya + yb) / 2;
        const bk = K.bk(this._zoneMat(i, ym));
        const iv = holes.filter((h) => h.y0 <= ym && h.y1 >= ym).map((h) => [Math.max(0, h.s0), Math.min(L, h.s1)]).sort((a, b) => a[0] - b[0]);
        let s = 0;
        const emit = (s0, s1) => { if (s1 - s0 < 1e-4) return; bk.quad(F.P(s0, ya), F.P(s1, ya), F.P(s1, yb), F.P(s0, yb), F.N, [[uo + s0, ya], [uo + s1, ya], [uo + s1, yb], [uo + s0, yb]]); };
        for (const [a, b] of iv) { emit(s, a); s = Math.max(s, b); }
        emit(s, L);
      }
    }
  }
}

/** choose the closest atlas window type for a spec window {mullions:{v,h}, frame} */
export function pickWin(win) {
  const c = (win.mullions?.v ?? 0) + 1, r = (win.mullions?.h ?? 0) + 1;
  const fc = new THREE.Color(win.frame || '#2c2c2c');
  let best = 'alu1x1', bd = 1e9;
  for (const [k, T] of Object.entries(M.WIN)) {
    if (T.door || T.glass === 'panel' || T.louver) continue;
    const tc = new THREE.Color(T.frame);
    const d = Math.abs(T.c - c) * 3 + Math.abs(T.r - r) * 2 + (Math.abs(tc.r - fc.r) + Math.abs(tc.g - fc.g) + Math.abs(tc.b - fc.b)) * 4;
    if (d < bd) { bd = d; best = k; }
  }
  return best;
}

/** n bays of width w at pitch p, centred on sMid (or starting with first centre at s0 if given) -> [[sCentre, w], ...] */
export function bays(n, w, p, { mid = null, s0 = null } = {}) {
  const out = [];
  const first = s0 !== null ? s0 : mid - (n - 1) * p / 2;
  for (let k = 0; k < n; k++) out.push([first + k * p, w]);
  return out;
}
/** floor rows: n floors starting at y0 with floor height fh, window sill offset and window height -> [[y0,y1], ...] */
export function floors(n, y0, fh, sill, wh, type = null) {
  const out = [];
  for (let k = 0; k < n; k++) out.push(type ? [y0 + k * fh + sill, y0 + k * fh + sill + wh, type] : [y0 + k * fh + sill, y0 + k * fh + sill + wh]);
  return out;
}

export { place, frame, orient, cleanPoly, offsetPoly, boxGeom, cylGeom, M };
