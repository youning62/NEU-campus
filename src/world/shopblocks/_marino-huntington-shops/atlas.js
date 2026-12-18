// Private sign / window-graphics atlas for the marino-huntington-shops block (one 1024² colour canvas + one emissive
// canvas -> ONE material). Regions are fixed rectangles (px); R[key] -> {u0,u1,v0,v1} texture coords.
// Everything is drawn procedurally (no image files). Colours/fonts from the Mapillary references (see spec.md).
const LAYOUT = {
  film: [0, 0, 256, 256],          // colonnade: light teal frosted window film (vacant units)
  tatteInt: [256, 0, 256, 384],    // Tatte: warm interior seen through the recessed curve glass (globe pendants)
  wollInt: [512, 0, 384, 192],     // Wollaston's: dark shop interior (shelves) behind tinted glass
  wollWin: [512, 192, 384, 192],   // Wollaston's entrance bay glass with white logo decals
  wollAwn: [0, 384, 512, 128],     // "Wollaston's / your neighborhood grocer" printed on the awning (transparent bg)
  tatteDoor: [512, 384, 192, 256], // Tatte double door with "TATTE" decal
  annas: [704, 384, 256, 128],     // Anna's Taqueria window decal (transparent bg)
  menuTatte: [0, 512, 128, 192],   // A-frame chalkboards
  menuWoll: [128, 512, 128, 192],
  wollDoor: [704, 512, 192, 256],  // Wollaston's glass door with decal
  hours: [256, 512, 128, 64],      // small white door vinyl (hours) (transparent bg)
};

export function makeAtlas(THREE) {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 1024; return c; };
  const cc = mk(), ce = mk();
  const g = cc.getContext('2d'), e = ce.getContext('2d');
  g.clearRect(0, 0, 1024, 1024); e.fillStyle = '#000'; e.fillRect(0, 0, 1024, 1024);
  const R = {};
  for (const [k, [x, y, w, h]] of Object.entries(LAYOUT)) R[k] = { u0: (x + 1) / 1024, u1: (x + w - 1) / 1024, v0: 1 - (y + h - 1) / 1024, v1: 1 - (y + 1) / 1024, aspect: w / h };
  const reg = (k, fn) => { const [x, y, w, h] = LAYOUT[k]; for (const c of [g, e]) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); } try { fn(w, h); } finally { g.restore(); e.restore(); } };
  const txt = (c, s, x, y, font, col, align = 'center') => { c.font = font; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y); };
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  reg('film', (w, h) => {   // sampled #2d4a4b in the dim Nov-2026 panos; reads light teal in the open
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5f9c9c'); gr.addColorStop(1, '#6eaaa8');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.03 + rnd() * 0.04})`; g.fillRect(rnd() * w, rnd() * h, 20 + rnd() * 60, 2 + rnd() * 8); }
    g.fillStyle = 'rgba(20,50,50,0.18)'; for (const x of [w / 3, 2 * w / 3]) g.fillRect(x - 1, 0, 2, h);   // film panel seams
    e.fillStyle = '#0a1212'; e.fillRect(0, 0, w, h);
  });
  reg('tatteInt', (w, h) => {   // 4.3 m tall: ceiling/transom zone at top, room, counter/display, floor
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a2420'); gr.addColorStop(0.35, '#4a3c30'); gr.addColorStop(1, '#3a2e24');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    e.fillStyle = '#2a1c10'; e.fillRect(0, h * 0.25, w, h * 0.75);
    g.fillStyle = '#6e655a'; g.fillRect(0, h * 0.42, w, h * 0.2);           // back wall (white tile, in shade)
    e.fillStyle = '#6a5034'; e.fillRect(0, h * 0.42, w, h * 0.2);
    g.fillStyle = '#3e2c1e'; g.fillRect(0, h * 0.62, w, h * 0.16);          // wood counter / bakery display
    g.fillStyle = '#cfa56a'; for (let i = 0; i < 8; i++) g.fillRect(8 + i * 31, h * 0.635, 22, 10); // pastries
    e.fillStyle = '#a07040'; e.fillRect(0, h * 0.62, w, h * 0.05);
    g.fillStyle = '#1e1a17'; for (let i = 0; i < 3; i++) { const x = 30 + i * 85; g.fillRect(x, h * 0.8, 46, 5); g.fillRect(x + 20, h * 0.8, 6, 40); } // tables
    for (const [x, y] of [[40, 0.27], [128, 0.3], [216, 0.27], [84, 0.36], [172, 0.36]]) {   // globe pendants
      g.strokeStyle = '#111'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y * h - 12); g.stroke();
      const rg = g.createRadialGradient(x, y * h, 2, x, y * h, 14); rg.addColorStop(0, '#fff6dc'); rg.addColorStop(1, '#e8c890');
      g.fillStyle = rg; g.beginPath(); g.arc(x, y * h, 12, 0, Math.PI * 2); g.fill();
      const re = e.createRadialGradient(x, y * h, 2, x, y * h, 22); re.addColorStop(0, '#fff0c8'); re.addColorStop(0.6, '#ffd890'); re.addColorStop(1, 'rgba(0,0,0,0)');
      e.fillStyle = re; e.beginPath(); e.arc(x, y * h, 22, 0, Math.PI * 2); e.fill();
    }
  });
  const shelves = (c, w, h, lit) => {
    c.fillStyle = lit ? '#3a3020' : '#0b0c0c'; c.fillRect(0, 0, w, h);
    if (!lit) { c.globalAlpha = 0.35; }
    for (let r = 0; r < 4; r++) for (let i = 0; i < 18; i++) {
      const cols = lit ? ['#c8a060', '#b88850', '#d8c090'] : ['#3a2a22', '#2a3324', '#3b3420', '#283040', '#4a2420'];
      c.fillStyle = cols[(i * 7 + r * 3) % cols.length]; c.fillRect(i * w / 18 + 2, h * (0.2 + r * 0.13), w / 18 - 4, h * 0.09);
    }
    c.globalAlpha = 1;
    if (lit) { c.fillStyle = '#fff0d0'; for (let i = 0; i < 5; i++) c.fillRect(i * w / 5 + 20, 6, w / 5 - 40, 5); }
  };
  reg('wollInt', (w, h) => { shelves(g, w, h, false); shelves(e, w, h, true); });
  const wollLogo = (c, cx, cy, s, col) => {
    txt(c, "Wollaston's", cx, cy, `bold ${Math.round(26 * s)}px Georgia, "Times New Roman", serif`, col);
    txt(c, 'your neighborhood grocer', cx, cy + 20 * s, `italic ${Math.round(11 * s)}px Georgia, serif`, col);
  };
  reg('wollWin', (w, h) => {
    shelves(g, w, h, false); shelves(e, w, h, true);
    for (const c of [g, e]) { c.fillStyle = 'rgba(0,0,0,0.75)'; c.fillRect(30, 46, 150, 50); c.fillRect(w - 92, 50, 86, 44); }
    wollLogo(g, 105, 64, 1, '#f4f2ec'); wollLogo(e, 105, 64, 1, '#ffffff');
    txt(g, 'GROCERY · DELI · COFFEE', w - 49, 66, 'bold 8px Helvetica, Arial, sans-serif', '#f4f2ec'); txt(e, 'GROCERY · DELI · COFFEE', w - 49, 66, 'bold 8px Helvetica, Arial, sans-serif', '#ffffff');
    txt(g, 'OPEN 7 DAYS', w - 49, 84, 'bold 8px Helvetica, Arial, sans-serif', '#f4f2ec'); txt(e, 'OPEN 7 DAYS', w - 49, 84, 'bold 8px Helvetica, Arial, sans-serif', '#ffffff');
  });
  reg('wollAwn', (w, h) => {   // white serif wordmark + italic tagline (awning print, transparent background)
    txt(g, "Wollaston's", w / 2, h * 0.4, 'bold 70px Georgia, "Times New Roman", serif', '#f6f1e8');
    txt(g, 'your neighborhood grocer', w / 2, h * 0.82, 'italic 26px Georgia, serif', '#f6f1e8');
    e.fillStyle = '#000'; e.fillRect(0, 0, w, h);
    txt(e, "Wollaston's", w / 2, h * 0.4, 'bold 70px Georgia, "Times New Roman", serif', '#ffe8d8');
    txt(e, 'your neighborhood grocer', w / 2, h * 0.82, 'italic 26px Georgia, serif', '#ffe8d8');
  });
  reg('tatteDoor', (w, h) => {   // 1.8 x 2.4 m double door: aluminium frames, glass showing the warm interior
    g.fillStyle = '#3d3229'; g.fillRect(0, 0, w, h); e.fillStyle = '#4a3420'; e.fillRect(0, 0, w, h);
    g.fillStyle = '#d8c8a8'; g.fillRect(10, h * 0.35, w - 20, h * 0.25); e.fillStyle = '#806040'; e.fillRect(10, h * 0.35, w - 20, h * 0.25);
    g.fillStyle = '#e4e4e0'; for (const [x, y, ww, hh] of [[0, 0, w, 8], [0, h - 14, w, 14], [0, 0, 8, h], [w - 8, 0, 8, h], [w / 2 - 4, 0, 8, h]]) g.fillRect(x, y, ww, hh);
    txt(g, 'TATTE', w / 4, h * 0.3, '300 22px Georgia, "Times New Roman", serif', '#ffffff'); txt(g, 'TATTE', 3 * w / 4, h * 0.3, '300 22px Georgia, "Times New Roman", serif', '#ffffff');
    txt(g, 'BAKERY & CAFE', w / 4, h * 0.35, '9px Helvetica, Arial, sans-serif', '#ffffff'); txt(g, 'BAKERY & CAFE', 3 * w / 4, h * 0.35, '9px Helvetica, Arial, sans-serif', '#ffffff');
  });
  reg('annas', (w, h) => {   // Anna's Taqueria decal (approximation, see spec.md: no storefront sign in the 2026 imagery)
    g.fillStyle = 'rgba(250,246,236,0.95)'; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 4, h / 2 - 4, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#c8202e'; g.lineWidth = 5; g.stroke();
    txt(g, "Anna's", w / 2, h * 0.42, 'italic bold 46px Georgia, serif', '#c8202e');
    txt(g, 'TAQUERIA', w / 2, h * 0.74, 'bold 22px Helvetica, Arial, sans-serif', '#1c6b38');
    e.fillStyle = '#000'; e.fillRect(0, 0, w, h);
  });
  const aboard = (c, glow, lines, head) => {
    c.fillStyle = glow ? '#000' : '#5b4430'; c.fillRect(0, 0, 128, 192);
    c.fillStyle = glow ? '#000' : '#1d211f'; c.fillRect(8, 8, 112, 176);
    const col = glow ? '#202020' : '#eeeae0';
    txt(c, head, 64, 32, 'bold 20px Georgia, serif', col);
    lines.forEach((s, i) => txt(c, s, 64, 64 + i * 22, '13px "Comic Sans MS", Helvetica, sans-serif', glow ? '#181818' : ['#eeeae0', '#f2c060', '#9fd0a8'][i % 3]));
  };
  reg('menuTatte', () => { aboard(g, false, ['shakshuka', 'halva latte', 'pastries', 'challah'], 'TATTE'); aboard(e, true, [], ''); });
  reg('menuWoll', () => { aboard(g, false, ['sandwiches', 'hot coffee', 'groceries', 'open late'], "Wollaston's"); aboard(e, true, [], ''); });
  reg('wollDoor', (w, h) => {
    shelves(g, w, h, false); shelves(e, w, h, true);
    g.fillStyle = '#26292a'; for (const [x, y, ww, hh] of [[0, 0, w, 10], [0, h - 22, w, 22], [0, 0, 10, h], [w - 10, 0, 10, h], [w / 2 - 5, 0, 10, h]]) g.fillRect(x, y, ww, hh);
    for (const c of [g, e]) { c.fillStyle = '#000'; for (const [x, y, ww, hh] of [[0, 0, w, 10], [0, h - 22, w, 22], [0, 0, 10, h], [w - 10, 0, 10, h], [w / 2 - 5, 0, 10, h]]) if (c === e) c.fillRect(x, y, ww, hh); }
    wollLogo(g, w / 4 + 2, h * 0.38, 0.62, '#f4f2ec'); wollLogo(g, 3 * w / 4 - 2, h * 0.38, 0.62, '#f4f2ec');
  });
  reg('hours', (w, h) => {
    txt(g, 'OPEN', w / 2, 16, 'bold 18px Helvetica, Arial, sans-serif', '#f4f4f0');
    txt(g, 'MON–SUN 7AM–9PM', w / 2, 42, '11px Helvetica, Arial, sans-serif', '#f4f4f0');
  });

  const map = new THREE.CanvasTexture(cc); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const emap = new THREE.CanvasTexture(ce); emap.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: emap, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.25, roughness: 0.35, metalness: 0.05, alphaTest: 0.35, transparent: false, side: THREE.DoubleSide });
  mat.name = 'marino-shops:atlas';
  return { R, mat };
}
