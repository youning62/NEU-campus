// Top-down campus map (2D canvas, world units = metres, screen x = east, screen y = south / down = north-up map).
import { CAMPUS, getPaths, plantableAt, buildingAt } from './campus.js';
import { TYPES } from './veg.js';
import { drawZones, zonePath } from './zones.js';

export const PAL2D = {
  bg: '#e9e5db', parking: '#d4d0c7', plaza: '#e1dacb', pitch: '#c6d6ae', water: '#a8c3d3', lawn: '#bcd4a0', bed: '#adc88c', wood: '#a3c28c',
  road: '#5f646a', path: '#f7f3ea', pathEdge: '#cbc3b2', rail: '#8a7f74', bld: '#a9a6a0', bldEdge: '#7f7c76',
};
export const PAL3D = {
  bg: '#8c8a83', parking: '#5b5d5f', plaza: '#a29c90', pitch: '#55683f', water: '#4c6774', lawn: '#56683c', bed: '#4a5a34', wood: '#46592f',
  road: '#47494c', path: '#b3ad9f', pathEdge: '#9a9486', rail: '#5a5048', bld: '#77736c', bldEdge: '#66625c',
};

/** draw the vector base map; ctx must already carry the world -> pixel transform; pxPerM for hairlines */
export function drawBase(ctx, pal, pxPerM, opts = {}) {
  const P = getPaths();
  ctx.fillStyle = pal.bg; ctx.fillRect(CAMPUS.bounds.x0, CAMPUS.bounds.z0, CAMPUS.bounds.x1 - CAMPUS.bounds.x0, CAMPUS.bounds.z1 - CAMPUS.bounds.z0);
  if (opts.image) opts.image();
  ctx.globalAlpha = opts.vectorAlpha ?? 1;
  for (const k of ['parking', 'plaza', 'pitch', 'water', 'wood', 'lawn', 'bed']) { ctx.fillStyle = pal[k]; ctx.fill(P.areas[k], 'evenodd'); }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [w, path] of P.roads) { ctx.strokeStyle = pal.road; ctx.lineWidth = w; ctx.stroke(path); }
  if (pxPerM > 0.6) for (const [w, path] of P.paths) { ctx.strokeStyle = pal.pathEdge; ctx.lineWidth = w + 2 / pxPerM; ctx.stroke(path); }
  for (const [w, path] of P.paths) { ctx.strokeStyle = pal.path; ctx.lineWidth = Math.max(w, 1.2 / pxPerM); ctx.stroke(path); }
  ctx.strokeStyle = pal.rail; ctx.lineWidth = Math.max(1.2, 1.5 / pxPerM); ctx.setLineDash([3, 2]); ctx.stroke(P.rails); ctx.setLineDash([]);
  ctx.fillStyle = pal.bld; ctx.fill(P.buildings);
  if (opts.bldEdge !== false) { ctx.strokeStyle = pal.bldEdge; ctx.lineWidth = 1 / pxPerM; ctx.stroke(P.buildings); }
  ctx.globalAlpha = 1;
}

/** colour that represents an instance on the map */
export function iconColor(inst) {
  const p = inst.params;
  if (inst.type === 'flowers') return p.flowerColor || '#b8434f';
  if (inst.type === 'maple' && p.season === 'autumn') return p.seasonTint > 0.5 ? '#b2442a' : '#c98a2c';
  return p.color || '#4a6b3a';
}

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) * k), g = Math.min(255, ((n >> 8) & 255) * k), b = Math.min(255, (n & 255) * k);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

/** draw one instance icon in world coordinates (ctx has world transform) */
export function drawIcon(ctx, inst, pxPerM, ghost = false, bad = false) {
  const { x, z } = inst.position, p = inst.params, rot = inst.rotationY || 0;
  const col = iconColor(inst);
  const minR = 3 / pxPerM;
  ctx.save();
  ctx.translate(x, z);
  ctx.rotate(-rot);
  ctx.globalAlpha = ghost ? 0.55 : 0.88;
  const px = 1 / pxPerM;
  if (inst.type === 'hedge') {
    const L = p.hedgeLength || 6, W = Math.max(p.canopyRadius, minR / 2);
    ctx.fillStyle = col; ctx.fillRect(-L / 2, -W, L, 2 * W);
    ctx.strokeStyle = shade(col, 0.55); ctx.lineWidth = 1.2 * px; ctx.strokeRect(-L / 2, -W, L, 2 * W);
  } else {
    const r = Math.max(minR, p.canopyRadius);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    if (inst.type === 'pine') { // star-ish outline for conifers
      ctx.beginPath();
      for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2, rr = i % 2 ? r * 0.78 : r; i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(rr, 0); }
    }
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, shade(col, 1.35)); g.addColorStop(1, shade(col, 0.8));
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = inst.type === 'flowers' ? '#4d6b37' : shade(col, 0.5); ctx.lineWidth = (inst.type === 'flowers' ? 2 : 1.2) * px; ctx.stroke();
    if (inst.type === 'oak' || inst.type === 'maple' || inst.type === 'pine') {
      ctx.beginPath(); ctx.arc(0, 0, Math.max(1.6 * px, (p.trunkThickness || 0.4) / 2), 0, Math.PI * 2); ctx.fillStyle = '#4a3a2c'; ctx.fill();
    }
  }
  // direction tick: local -Z ("forward", rotationY = 0 -> north / up)
  if (pxPerM * Math.max(p.canopyRadius, 0.5) > 5 || ghost) {
    const r = inst.type === 'hedge' ? Math.max(p.canopyRadius, minR / 2) : Math.max(minR, p.canopyRadius);
    ctx.globalAlpha = ghost ? 0.9 : 0.85;
    ctx.strokeStyle = '#fffbe8'; ctx.lineWidth = 1.6 * px;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r); ctx.stroke();
  }
  if (ghost) {
    const r = inst.type === 'hedge' ? null : Math.max(minR, p.canopyRadius);
    ctx.globalAlpha = 1; ctx.setLineDash([5 * px, 4 * px]); ctx.lineWidth = 1.6 * px; ctx.strokeStyle = bad ? '#d2462e' : '#1f3d1a';
    if (r) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
    else { const L = p.hedgeLength || 6, W = p.canopyRadius; ctx.strokeRect(-L / 2, -W, L, 2 * W); }
    ctx.setLineDash([]);
  }
  ctx.restore();
}

export class Map2D {
  constructor(canvas, app) {
    this.canvas = canvas; this.app = app; this.ctx = canvas.getContext('2d');
    this.view = { cx: 30, cz: 60, scale: 1.6 }; // px per metre (CSS px)
    this.cursor = null; this.dirty = true; this.dpr = 1;
    this.drag = null; this.space = false;
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    this.resize();
    this.bind();
    const loop = () => { requestAnimationFrame(loop); if (this.dirty && this.canvas.offsetParent !== null) { this.dirty = false; this.draw(); } };
    loop();
  }
  resize() {
    const el = this.canvas.parentElement; this.dpr = window.devicePixelRatio || 1;
    this.w = el.clientWidth; this.h = el.clientHeight;
    this.canvas.width = Math.max(1, this.w * this.dpr); this.canvas.height = Math.max(1, this.h * this.dpr);
    this.dirty = true;
  }
  toWorld(sx, sy) { return { x: this.view.cx + (sx - this.w / 2) / this.view.scale, z: this.view.cz + (sy - this.h / 2) / this.view.scale }; }
  toScreen(x, z) { return { x: (x - this.view.cx) * this.view.scale + this.w / 2, y: (z - this.view.cz) * this.view.scale + this.h / 2 }; }
  centerOn(x, z, scale) { this.view.cx = x; this.view.cz = z; if (scale) this.view.scale = scale; this.dirty = true; }
  evPos(e) { const r = this.canvas.getBoundingClientRect(); return { sx: e.clientX - r.left, sy: e.clientY - r.top }; }

  bind() {
    const c = this.canvas;
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      const { sx, sy } = this.evPos(e);
      const tool = this.app.state.tool;
      const zoneMode = this.app.state.mode === 'zones';
      const panOnly = e.button === 1 || this.space || (!zoneMode && tool === 'pan');
      this.drag = { sx, sy, cx: this.view.cx, cz: this.view.cz, button: e.button, moved: false, pan: panOnly, painting: false, zone: false };
      if (zoneMode && !panOnly) { const w = this.toWorld(sx, sy); this.drag.zone = this.app.zones.down(e, w, sx, sy); this.dirty = true; return; }
      if (e.button === 0 && !panOnly && tool === 'paint') { this.drag.painting = true; const w = this.toWorld(sx, sy); this.app.paintStart(w.x, w.z); }
    });
    c.addEventListener('pointermove', (e) => {
      const { sx, sy } = this.evPos(e);
      this.cursor = this.toWorld(sx, sy);
      const d = this.drag;
      if (d) {
        if (Math.hypot(sx - d.sx, sy - d.sy) > 5) d.moved = true;
        if (d.zone) { this.app.zones.move(this.cursor, true); }
        else if (d.painting) { this.app.paintMove(this.cursor.x, this.cursor.z); }
        else if (d.moved) { this.view.cx = d.cx - (sx - d.sx) / this.view.scale; this.view.cz = d.cz - (sy - d.sy) / this.view.scale; c.style.cursor = 'grabbing'; }
      }
      else if (this.app.state.mode === 'zones') this.app.zones.move(this.cursor, false);
      this.app.onHover(this.cursor.x, this.cursor.z);
      this.dirty = true;
    });
    c.addEventListener('pointerup', (e) => {
      const d = this.drag; this.drag = null; c.style.cursor = '';
      if (!d) return;
      const { sx, sy } = this.evPos(e); const w = this.toWorld(sx, sy);
      if (d.painting) { this.app.paintEnd(); return; }
      if (d.zone) { this.app.zones.up(w); this.dirty = true; return; }
      if (this.app.state.mode === 'zones') return;
      if (d.moved || d.pan) return;
      if (d.button === 2 || (d.button === 0 && this.app.state.tool === 'erase')) this.app.eraseNear(w.x, w.z, 14 / this.view.scale);
      else if (d.button === 0 && (this.app.state.tool === 'plant' || this.app.state.tool === 'paint')) this.app.plantAt(w.x, w.z);
    });
    c.addEventListener('pointerleave', () => { this.cursor = null; this.dirty = true; this.app.onHover(null); });
    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      const { sx, sy } = this.evPos(e); const before = this.toWorld(sx, sy);
      const k = Math.exp(-e.deltaY * 0.0015);
      this.view.scale = Math.max(0.15, Math.min(60, this.view.scale * k));
      const after = this.toWorld(sx, sy);
      this.view.cx += before.x - after.x; this.view.cz += before.z - after.z;
      this.dirty = true;
    }, { passive: false });
    window.addEventListener('keydown', (e) => { if (e.code === 'Space' && e.target === document.body) { this.space = true; e.preventDefault(); } });
    window.addEventListener('keyup', (e) => { if (e.code === 'Space') this.space = false; });
  }

  draw() {
    const { ctx, w, h, dpr } = this, s = this.view.scale, st = this.app.state;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#d9d5cb'; ctx.fillRect(0, 0, w, h);
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (w / 2 - this.view.cx * s), dpr * (h / 2 - this.view.cz * s));
    const bi = st.baseImage;
    const drawImg = () => {
      if (!bi.img || !bi.visible) return;
      ctx.save(); ctx.globalAlpha = bi.opacity; ctx.translate(bi.cx, bi.cz); ctx.rotate((bi.rot * Math.PI) / 180);
      ctx.drawImage(bi.img, -bi.width / 2, -bi.height / 2, bi.width, bi.height); ctx.restore();
    };
    if (st.layers.base) drawBase(ctx, PAL2D, s, { image: drawImg, vectorAlpha: bi.img && bi.visible ? st.layers.vectorAlpha : 1 });
    const P = getPaths();
    const view = { x0: this.view.cx - w / 2 / s, x1: this.view.cx + w / 2 / s, z0: this.view.cz - h / 2 / s, z1: this.view.cz + h / 2 / s };
    if (st.layers.plantable && st.layers.zoneGreen) {
      ctx.fillStyle = 'rgba(64,150,52,0.30)';
      for (const k of ['lawn', 'bed', 'wood']) ctx.fill(P.areas[k], 'evenodd');
      ctx.strokeStyle = 'rgba(46,120,40,0.75)'; ctx.lineWidth = 1.2 / s;
      for (const k of ['lawn', 'bed', 'wood']) ctx.stroke(P.areas[k]);
    }
    const zs = this.app.sortedZones();
    drawZones(ctx, zs, s, st.layers, view);
    if (st.mode === 'plant' && st.layers.zoneGreen) { // planting: emphasise drawn green zones
      ctx.strokeStyle = 'rgba(40,150,30,0.95)'; ctx.lineWidth = 2 / s;
      for (const z of zs) if (z.type === 'green_zone' && !(z._bb.maxX < view.x0 || z._bb.minX > view.x1 || z._bb.maxZ < view.z0 || z._bb.minZ > view.z1)) ctx.stroke(zonePath(z));
    }
    if (st.layers.trees && st.layers.vegetation) {
      if (!this.treePath) { this.treePath = new Path2D(); for (const t of CAMPUS.trees) { this.treePath.moveTo(t.x + t.r, t.z); this.treePath.arc(t.x, t.z, t.r, 0, Math.PI * 2); } }
      ctx.fillStyle = 'rgba(52,96,44,0.08)'; ctx.fill(this.treePath);
      if (s > 1.5) { ctx.strokeStyle = 'rgba(52,96,44,0.22)'; ctx.lineWidth = 0.8 / s; ctx.stroke(this.treePath); }
    }
    // planted instances (ground cover first, trees last)
    const order = { flowers: 0, grass: 1, hedge: 2, shrub: 3, maple: 4, oak: 5, pine: 6 };
    const vis = st.instances.slice().sort((a, b) => order[a.type] - order[b.type]);
    if (st.layers.vegetation) for (const inst of vis) drawIcon(ctx, inst, s);
    if (st.mode === 'zones') this.app.zones.draw(ctx, s);
    if (st.hoverId) { const it = st.instances.find((i) => i.id === st.hoverId); if (it) { ctx.strokeStyle = '#e8402a'; ctx.lineWidth = 2.2 / s; ctx.beginPath(); ctx.arc(it.position.x, it.position.z, Math.max(4 / s, it.params.canopyRadius) + 1.5 / s, 0, 7); ctx.stroke(); } }
    // ghost
    this.lastOk = null;
    if (st.mode === 'plant' && this.cursor && (st.tool === 'plant' || st.tool === 'paint') && !this.drag?.moved) {
      const ok = this.app.plantCheck(this.cursor.x, this.cursor.z);
      const ghost = { type: st.current.type, params: st.current.params, position: { x: this.cursor.x, z: this.cursor.z }, rotationY: this.app.ghostRotation() };
      if (ok.ring) { // over asphalt / brick: light yellow ring (street trees are fine)
        ctx.strokeStyle = 'rgba(255,226,90,0.95)'; ctx.lineWidth = 5 / s; ctx.beginPath();
        ctx.arc(this.cursor.x, this.cursor.z, Math.max(10 / s, st.current.params.canopyRadius) + 5 / s, 0, 7); ctx.stroke();
      }
      drawIcon(ctx, ghost, s, true, !ok.ok && !ok.ring);
      this.lastOk = ok;
    }
    if (this.cursor && st.mode === 'plant' && st.tool === 'erase') { ctx.strokeStyle = '#d2462e'; ctx.lineWidth = 1.5 / s; ctx.setLineDash([4 / s, 3 / s]); ctx.beginPath(); ctx.arc(this.cursor.x, this.cursor.z, 14 / s, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    // overlays in screen space
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.drawScale();
    this.drawNorth();
    let msg = '';
    if (this.lastOk && !this.lastOk.ok) msg = this.lastOk.ring ? `${this.lastOk.why}：可作行道树种植` : `⚠ 不在可种植区域（${this.lastOk.why}），仍可种植`;
    if (st.mode === 'zones' && this.cursor) msg = this.app.zones.draftLabel();
    if (this.cursor && msg) {
      const p = this.toScreen(this.cursor.x, this.cursor.z);
      ctx.font = '12px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
      const tw = ctx.measureText(msg).width;
      ctx.fillStyle = 'rgba(255,248,225,0.95)'; ctx.strokeStyle = st.mode === 'zones' ? '#555' : '#d2862e'; ctx.lineWidth = 1;
      const bx = Math.min(p.x + 16, w - tw - 20), by = p.y + 18;
      ctx.beginPath(); ctx.roundRect(bx, by, tw + 14, 22, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = st.mode === 'zones' ? '#222' : '#8a4a12'; ctx.fillText(msg, bx + 7, by + 15);
    }
  }
  drawScale() {
    const { ctx, h } = this, s = this.view.scale;
    const target = 120 / s; const pow = Math.pow(10, Math.floor(Math.log10(target)));
    const m = [1, 2, 5, 10].map((k) => k * pow).filter((v) => v <= target).pop() || pow;
    const L = m * s, x = 16, y = h - 22;
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(x - 6, y - 18, L + 50, 28);
    ctx.strokeStyle = '#333'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x, y); ctx.lineTo(x + L, y); ctx.lineTo(x + L, y - 5); ctx.stroke();
    ctx.fillStyle = '#333'; ctx.font = '12px sans-serif'; ctx.fillText(m >= 1000 ? `${m / 1000} km` : `${m} m`, x + L + 6, y);
  }
  drawNorth() {
    const { ctx, w } = this, x = w - 34, y = 44;
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.roundRect(x - 18, y - 32, 36, 54, 8); ctx.fill();
    ctx.fillStyle = '#222'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('N', x, y - 18); ctx.textAlign = 'left';
    ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(x, y - 13); ctx.lineTo(x + 6, y + 3); ctx.lineTo(x - 6, y + 3); ctx.fill();
    ctx.fillStyle = '#666'; ctx.beginPath(); ctx.moveTo(x, y + 17); ctx.lineTo(x + 6, y + 3); ctx.lineTo(x - 6, y + 3); ctx.fill();
  }
}
export { plantableAt, buildingAt, TYPES };
