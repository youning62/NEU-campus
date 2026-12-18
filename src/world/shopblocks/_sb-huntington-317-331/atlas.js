// Private sign atlas for sb-huntington-317-331: one 1024×512 colour canvas + one emissive canvas -> ONE material.
// Everything is drawn in code (text + simple shapes, no image files, no real logo bitmaps). Colours / layout from the
// 2026-11 Mapillary references listed in research/buildings/sb-huntington-317-331/spec.md.
const W = 1024, H = 512;
const LAYOUT = {
  dome: [0, 0, 512, 256],        // Mamacitas teal dome awning, unrolled (u = around, v = wall top -> front bottom edge)
  wings: [512, 0, 512, 100],     // Wings Over Boston lightbox face (3.4 × 0.6 m)
  teado: [512, 112, 256, 110],   // TEA·DO black box sign face (1.4 × 0.6 m)
  teaDecal: [768, 112, 256, 96], // "Tea Do" white script window decal (transparent background)
  aframe: [512, 256, 128, 192],  // dark sidewalk A-frame board (chalk text unreadable in the photos -> none drawn)
};

export function makeAtlas(THREE) {
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const cc = mk(), ce = mk();
  const g = cc.getContext('2d'), e = ce.getContext('2d');
  g.clearRect(0, 0, W, H); e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  const R = {};
  for (const [k, [x, y, w, h]] of Object.entries(LAYOUT)) R[k] = { u0: (x + 1) / W, u1: (x + w - 1) / W, v0: 1 - (y + h - 1) / H, v1: 1 - (y + 1) / H };
  const reg = (k, fn) => { const [x, y, w, h] = LAYOUT[k]; for (const c of [g, e]) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); } try { fn(w, h); } finally { g.restore(); e.restore(); } };
  const txt = (c, s, x, y, font, col, align = 'center') => { c.font = font; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y); };
  const rrect = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

  // ---------------------------------------------------------------- Mamacitas dome (teal canvas, skull, bottom text)
  reg('dome', (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a6e79'); gr.addColorStop(1, '#1f8290');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,0.06)'; for (let i = 0; i < w; i += 32) g.fillRect(i, 0, 2, h);          // canvas seams
    e.fillStyle = '#06191b'; e.fillRect(0, 0, w, h);
    // sugar skull (simple code-drawn shape): pink flower crown, white skull, dark sockets
    const cx = w / 2, cy = h * 0.42, s = 1.0;
    for (const [dx, col] of [[-26, '#e35a9c'], [0, '#f07ab5'], [26, '#e35a9c']]) { g.fillStyle = col; g.beginPath(); g.arc(cx + dx * s, cy - 34 * s, 13 * s, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#f4efe6'; g.beginPath(); g.ellipse(cx, cy, 30 * s, 28 * s, 0, 0, Math.PI * 2); g.fill();
    g.fillRect(cx - 17 * s, cy + 14 * s, 34 * s, 22 * s);
    g.fillStyle = '#2a2a33'; for (const dx of [-12, 12]) { g.beginPath(); g.arc(cx + dx * s, cy - 2 * s, 8 * s, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.moveTo(cx, cy + 6 * s); g.lineTo(cx - 4 * s, cy + 13 * s); g.lineTo(cx + 4 * s, cy + 13 * s); g.fill();
    for (let i = -2; i <= 2; i++) g.fillRect(cx + i * 6 * s - 1, cy + 22 * s, 2, 12 * s);
    g.fillStyle = '#e35a9c'; for (const dx of [-12, 12]) { g.beginPath(); g.arc(cx + dx * s, cy - 2 * s, 3 * s, 0, Math.PI * 2); g.fill(); }
    txt(g, 'Authentic Mexican Comida', w / 2, h * 0.86, 'bold 30px "Trebuchet MS", Helvetica, Arial, sans-serif', '#eef4f2');
    txt(e, 'Authentic Mexican Comida', w / 2, h * 0.86, 'bold 30px "Trebuchet MS", Helvetica, Arial, sans-serif', '#5a6a68');
    e.fillStyle = '#4a4440'; e.beginPath(); e.ellipse(cx, cy, 30 * s, 28 * s, 0, 0, Math.PI * 2); e.fill();
  });

  // ---------------------------------------------------------------- Wings Over Boston lightbox
  reg('wings', (w, h) => {
    g.fillStyle = '#f7f6f1'; g.fillRect(0, 0, w, h);
    e.fillStyle = '#d8d6cc'; e.fillRect(0, 0, w, h);
    // round mascot badge (generic chicken head drawn in code) left of the wordmark
    const bx = 120, by = h / 2;
    for (const c of [g, e]) {
      c.fillStyle = '#d42a24'; c.beginPath(); c.arc(bx, by - 26, 10, 0, Math.PI * 2); c.arc(bx + 12, by - 30, 9, 0, Math.PI * 2); c.fill();   // comb
      c.fillStyle = c === g ? '#ffffff' : '#e0e0e0'; c.beginPath(); c.arc(bx + 4, by, 24, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#f2a81d'; c.beginPath(); c.moveTo(bx + 24, by - 4); c.lineTo(bx + 40, by + 2); c.lineTo(bx + 24, by + 8); c.fill();   // beak
      c.fillStyle = '#d42a24'; c.beginPath(); c.ellipse(bx + 26, by + 16, 5, 8, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1a1a1a'; c.beginPath(); c.arc(bx + 12, by - 6, 4, 0, Math.PI * 2); c.fill();
    }
    const font = '900 70px "Arial Black", Impact, Helvetica, sans-serif';
    for (const c of [g, e]) { c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = '#a5221c'; c.strokeText('WINGS', 310, 40); c.fillStyle = '#f5c01a'; c.fillText('WINGS', 310, 40); }
    txt(g, 'over boston', 310, 84, 'bold 22px Helvetica, Arial, sans-serif', '#2a2a2a');
    txt(e, 'over boston', 310, 84, 'bold 22px Helvetica, Arial, sans-serif', '#1a1a1a');
    g.strokeStyle = '#c9c7c0'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
  });

  // ---------------------------------------------------------------- TEA·DO box sign
  const teado = (c, glow) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, 256, 110);
    c.fillStyle = glow ? '#000' : '#151517'; rrect(c, 3, 3, 250, 104, 14); c.fill();
    c.strokeStyle = glow ? '#000' : '#3a3a3e'; c.lineWidth = 3; rrect(c, 6, 6, 244, 98, 12); c.stroke();
    const font = 'bold 58px "Arial Rounded MT Bold", "Trebuchet MS", Helvetica, sans-serif';
    txt(c, 'TEA', 86, 56, font, glow ? '#f4f4f4' : '#f6f6f4');
    c.fillStyle = glow ? '#f4f4f4' : '#f6f6f4'; c.fillRect(135, 72, 20, 6);              // dash
    txt(c, 'DO', 196, 56, font, glow ? '#ff3a40' : '#e0303a');
  };
  reg('teado', () => { teado(g, false); teado(e, true); });
  reg('teaDecal', (w, h) => { txt(g, 'Tea Do', w / 2, h * 0.5, 'italic bold 54px "Brush Script MT", "Segoe Script", cursive', '#f4f4f2'); e.fillStyle = '#000'; e.fillRect(0, 0, w, h); txt(e, 'Tea Do', w / 2, h * 0.5, 'italic bold 54px "Brush Script MT", "Segoe Script", cursive', '#606060'); });
  reg('aframe', (w, h) => {
    g.fillStyle = '#18181a'; g.fillRect(0, 0, w, h); g.fillStyle = '#26272a'; g.fillRect(8, 8, w - 16, h - 16);
    g.strokeStyle = 'rgba(230,230,225,0.18)'; g.lineWidth = 2;
    for (let y = 40; y < h - 20; y += 22) { g.beginPath(); g.moveTo(22, y); g.lineTo(w - 22 - ((y * 7) % 30), y); g.stroke(); }   // illegible chalk smudges
  });

  const map = new THREE.CanvasTexture(cc); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const emap = new THREE.CanvasTexture(ce); emap.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: emap, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.1, roughness: 0.45, metalness: 0.05, alphaTest: 0.35, side: THREE.DoubleSide });
  mat.name = 'sb-huntington-317-331:atlas';
  return { R, mat };
}
