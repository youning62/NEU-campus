// One canvas atlas for all building-name signs / inscriptions → a single material & draw call.
import * as THREE from 'three';

const W = 2048, H = 2048;
const STYLES = {
  carve: { font: '600 {s}px "Trajan Pro", Georgia, "Times New Roman", serif', color: '#3b3934', hi: 'rgba(255,255,255,0.35)', spacing: 0.18 },
  bronze: { font: '600 {s}px Georgia, "Times New Roman", serif', color: '#8a6a32', hi: 'rgba(30,20,10,0.8)', spacing: 0.14 },
  white: { font: 'bold {s}px Helvetica, Arial, sans-serif', color: '#ffffff', hi: null, spacing: 0.06 },
  whiteSerif: { font: '600 {s}px Georgia, "Times New Roman", serif', color: '#ffffff', hi: null, spacing: 0.12 },
  red: { font: 'bold {s}px Helvetica, Arial, sans-serif', color: '#ffffff', bg: '#c8102e', spacing: 0.08 },
  black: { font: 'bold {s}px Helvetica, Arial, sans-serif', color: '#1d1d1d', bg: '#f2f0ea', spacing: 0.06 },
};

export function createSignAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, W, H);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const material = new THREE.MeshStandardMaterial({
    map: tex, transparent: true, alphaTest: 0.05, depthWrite: false, roughness: 0.55, metalness: 0.1,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.FrontSide,
    emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0,
  });
  let x = 0, y = 0, rowH = 0;
  const cache = new Map();
  /** returns {uv:[u0,v0,u1,v1], aspect} */
  function get(text, style = 'carve', px = 72) {
    const key = style + '|' + px + '|' + text;
    if (cache.has(key)) return cache.get(key);
    const st = STYLES[style];
    const font = st.font.replace('{s}', px);
    g.font = font;
    const sp = px * st.spacing;
    let tw = 0;
    for (const ch of text) tw += g.measureText(ch).width + sp;
    tw -= sp;
    const pad = Math.round(px * (st.bg ? 0.45 : 0.15));
    const w = Math.ceil(tw + pad * 2), h = Math.ceil(px * 1.35 + (st.bg ? px * 0.3 : 0));
    if (x + w > W) { x = 0; y += rowH + 4; rowH = 0; }
    if (y + h > H) { console.warn('sign atlas full'); return cache.get([...cache.keys()][0]); }
    if (st.bg) { g.fillStyle = st.bg; g.fillRect(x, y, w, h); }
    g.font = font; g.textBaseline = 'middle';
    let cx = x + pad;
    const cy = y + h / 2 + px * 0.04;
    for (const ch of text) {
      if (st.hi) { g.fillStyle = st.hi; g.fillText(ch, cx + 1, cy + 2); }
      g.fillStyle = st.color; g.fillText(ch, cx, cy);
      cx += g.measureText(ch).width + sp;
    }
    const r = { uv: [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H], aspect: w / h };
    cache.set(key, r);
    x += w + 4; rowH = Math.max(rowH, h);
    tex.needsUpdate = true;
    return r;
  }
  return { material, get, texture: tex };
}

/**
 * Add a sign quad to a bucket. F = edge frame (geo.edgeFrame), s = center along edge, y = center height,
 * d = offset from wall, hgt = text height (m). Returns width in m.
 */
export function signOnFrame(bk, atlas, F, text, s, y, d, hgt, style = 'carve', maxW = Infinity) {
  const sg = atlas.get(text, style);
  let h = hgt, w = h * sg.aspect;
  if (w > maxW) { w = maxW; h = w / sg.aspect; }
  const [u0, v0, u1, v1] = sg.uv;
  bk.quad(F.P(s - w / 2, y - h / 2, d), F.P(s + w / 2, y - h / 2, d), F.P(s + w / 2, y + h / 2, d), F.P(s - w / 2, y + h / 2, d), F.N,
    [[u1, v0], [u0, v0], [u0, v1], [u1, v1]]);
  return w;
}
