// Sign atlas: all campusSouth signage drawn into shared canvas pages, merged into one mesh per page.
import * as THREE from 'three';
import { mergeGeometries } from '../../core/util.js';

const W = 1024, H = 1024;
const STYLES = {
  // transparent background letters
  letters: { fg: '#f4f4f2', bg: null, font: '600 {s}px Helvetica, Arial, sans-serif', glow: 0.7 },
  lettersDark: { fg: '#2b2d30', bg: null, font: '600 {s}px Helvetica, Arial, sans-serif', glow: 0 },
  lettersBronze: { fg: '#7a6040', bg: null, font: '600 {s}px Georgia, "Times New Roman", serif', glow: 0.2 },
  serifCarved: { fg: '#6e6658', bg: null, font: '{s}px Georgia, "Times New Roman", serif', glow: 0, spacing: 6 },
  red: { fg: '#ffffff', bg: '#c8102e', font: 'bold {s}px Helvetica, Arial, sans-serif', glow: 0.8 },
  black: { fg: '#ffffff', bg: '#1e2124', font: 'bold {s}px Helvetica, Arial, sans-serif', glow: 0.6, accent: '#c8102e' },
  white: { fg: '#1d1f22', bg: '#f2f2ee', font: 'bold {s}px Helvetica, Arial, sans-serif', glow: 0.5, accent: '#c8102e' },
  parking: { fg: '#ffffff', bg: '#1f4e9c', font: 'bold {s}px Helvetica, Arial, sans-serif', glow: 0.8 },
};

export function createSigns(ctx) {
  const items = [];
  /** text; o: {x,y,z, rotY (local +z faces viewer), h (meters), style, sub (second smaller line)} */
  function add(text, o) { items.push({ text, ...o }); }
  /** place on polygon wall nearest (x,z): o.nearest = {px,pz,nx,nz} from nearestEdge */
  function onWall(text, e, y, h, style, o = {}) {
    const off = o.off ?? 0.08;
    add(text, { x: e.px + e.nx * off + (o.along || 0) * e.tx, z: e.pz + e.nz * off + (o.along || 0) * e.tz, y, rotY: Math.atan2(e.nx, e.nz), h, style, sub: o.sub });
  }

  function build(scene) {
    if (!items.length) return [];
    const pages = [];
    let page = null, cx = 0, cy = 0, rowH = 0;
    const newPage = () => {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d'); g.clearRect(0, 0, W, H);
      page = { c, g, quads: [] }; pages.push(page); cx = 0; cy = 0; rowH = 0;
    };
    newPage();
    const pxH = 64; // main text px height
    for (const it of items) {
      const st = STYLES[it.style || 'letters'];
      const g = page.g;
      const font = st.font.replace('{s}', pxH * 0.72 | 0);
      const subFont = st.font.replace('{s}', pxH * 0.34 | 0).replace('bold', '').replace('600', '400');
      g.font = font;
      const tw = Math.ceil(g.measureText(it.text).width + (st.spacing || 0) * it.text.length);
      let sw = 0; if (it.sub) { g.font = subFont; sw = Math.ceil(g.measureText(it.sub).width); }
      const pad = st.bg ? 22 : 6;
      const accentW = st.accent ? 14 : 0;
      const w = Math.min(W, Math.max(tw, sw) + pad * 2 + accentW);
      const h = it.sub ? Math.round(pxH * 1.45) : pxH;
      if (cx + w > W) { cx = 0; cy += rowH + 4; rowH = 0; }
      if (cy + h > H) { newPage(); }
      const G = page.g;
      const x = cx, y = cy;
      if (st.bg) { G.fillStyle = st.bg; G.fillRect(x, y, w, h); }
      if (st.accent) { G.fillStyle = st.accent; G.fillRect(x, y, accentW, h); }
      G.fillStyle = st.fg; G.textBaseline = 'middle'; G.textAlign = 'center';
      G.font = font;
      const mid = x + accentW + (w - accentW) / 2;
      if (st.spacing) { try { G.letterSpacing = st.spacing + 'px'; } catch (e) { /* older canvas */ } }
      G.fillText(it.text, mid, y + (it.sub ? pxH * 0.48 : h / 2));
      if (st.spacing) { try { G.letterSpacing = '0px'; } catch (e) { /* */ } }
      if (it.sub) { G.font = subFont; G.fillText(it.sub, mid, y + pxH * 1.08); }
      page.quads.push({ it, u0: x / W, v0: 1 - (y + h) / H, u1: (x + w) / W, v1: 1 - y / H, aspect: w / h, glow: st.glow });
      cx += w + 4; rowH = Math.max(rowH, h);
    }
    const meshes = [];
    for (const p of pages) {
      const tex = new THREE.CanvasTexture(p.c);
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const geoms = [];
      for (const q of p.quads) {
        const hh = q.it.h * (q.it.sub ? 1.45 : 1);
        const g = new THREE.PlaneGeometry(hh * q.aspect, hh);
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? q.u1 : q.u0, uv.getY(i) ? q.v1 : q.v0);
        g.rotateY(q.it.rotY || 0);
        g.translate(q.it.x, q.it.y, q.it.z);
        geoms.push(g);
        if (q.it.back) { /* double-sided handled by material */ }
      }
      const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.35, roughness: 0.5, metalness: 0.1, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.FrontSide });
      const mesh = new THREE.Mesh(mergeGeometries(geoms), mat);
      mesh.name = 'campusSouth:signs'; mesh.matrixAutoUpdate = false; mesh.updateMatrix();
      scene.add(mesh); meshes.push(mesh);
      ctx.time.onChange((t) => { mat.emissiveIntensity = 0.05 + t.night * 0.55; });
    }
    return meshes;
  }
  return { add, onWall, build };
}
