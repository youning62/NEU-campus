// Private sign atlas for sb-gainsborough-corner: one 1024×512 colour canvas + one emissive canvas -> ONE material.
// Everything is drawn in code (text + simple shapes; no image files, no logo bitmaps). Colours / layout from the
// Mapillary references listed in research/buildings/sb-gainsborough-corner/spec.md.
// Emissive canvas = what glows at night (scaled by material.emissiveIntensity): LED/listing/neon bright, posters and
// boards medium, awning letters dim, banner/flag ~off.
const W = 1024, H = 512;
const LAYOUT = {
  symScript: [0, 0, 700, 84],        // "Symphony Market" white script (transparent bg) - shed awnings
  symShort: [702, 0, 320, 84],       // "Symphony" white script (B1 awning)
  symCorner: [0, 86, 506, 100],      // corner box-awning front face: black + "Symphony Market" bold rounded sans
  twoSaints: [508, 86, 420, 84],     // "TWO SAINTS" + small "— TAVERN —" white serif (transparent)
  tavern: [930, 86, 92, 40],         // "TAVERN" small white caps (transparent)
  num58: [930, 128, 92, 46],         // white "58" (transparent)
  lease: [0, 188, 1024, 48],         // blue "Office Available For Lease" banner + white phone tail
  pavement: [0, 238, 420, 52],       // Pavement board: black, cream condensed PAVEMENT + stacked COFFEE HOUSE + logo disc
  listings: [422, 238, 152, 150],    // 4x5 grid of blue lit listing cards on black
  led: [576, 238, 340, 64],          // realty blue LED text sign on dark
  transom: [576, 304, 340, 26],      // small blue strip (Gainsborough transom)
  blade: [918, 238, 104, 104],       // Pavement round blade sign: cream disc + dark tulip-cup mark
  posterRed: [0, 390, 90, 122],      // red "SYMPHONY MARKET" poster with skyline
  posterBeige: [92, 390, 90, 122],   // beige figure poster
  posterCone: [184, 390, 70, 122],   // red/pink cone/cup poster
  ring: [256, 390, 100, 100],        // red ring decal
  green: [358, 390, 200, 120],       // B2 green window graphic
  banner: [560, 390, 40, 122],       // red/white vertical banner
  litPanel: [602, 390, 112, 70],     // lit white window sign (2 illegible lines)
  neon: [716, 390, 70, 60],          // small red/green neon
  awnFabric: [788, 390, 64, 64],     // plain black awning fabric (for 50: no text)
};

export function makeAtlas(THREE) {
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const cc = mk(), ce = mk();
  const g = cc.getContext('2d'), e = ce.getContext('2d');
  g.clearRect(0, 0, W, H); e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  const R = {};
  for (const [k, [x, y, w, h]] of Object.entries(LAYOUT)) R[k] = { u0: (x + 1) / W, u1: (x + w - 1) / W, v0: 1 - (y + h - 1) / H, v1: 1 - (y + 1) / H, aspect: (w - 2) / (h - 2) };
  const reg = (k, fn) => {
    const [x, y, w, h] = LAYOUT[k];
    for (const c of [g, e]) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); }
    try { fn(w, h); } finally { g.restore(); e.restore(); }
  };
  const txt = (c, s, x, y, font, col, align = 'center') => { c.font = font; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y); };
  const fit = (c, s, font, maxW) => { c.font = font; const m = c.measureText(s).width; return m > maxW ? maxW / m : 1; };
  const fitTxt = (c, s, x, y, size, family, col, maxW, weight = '') => {
    const f = `${weight} ${size}px ${family}`, k = fit(c, s, f, maxW);
    txt(c, s, x, y, `${weight} ${Math.floor(size * k)}px ${family}`, col);
  };
  const SCRIPT = '"DejaVu Serif", "Liberation Serif", serif';
  const SANS = 'Inter, "Liberation Sans", "DejaVu Sans", sans-serif';
  const SERIF = '"Liberation Serif", "DejaVu Serif", serif';

  // ---------------------------------------------------------------- Symphony Market awning letters
  reg('symScript', (w, h) => {
    fitTxt(g, 'Symphony Market', w / 2, h / 2 + 2, 70, SCRIPT, '#f2f2f0', w - 10, 'italic bold');
    fitTxt(e, 'Symphony Market', w / 2, h / 2 + 2, 70, SCRIPT, '#3a3a38', w - 10, 'italic bold');
  });
  reg('symShort', (w, h) => {
    fitTxt(g, 'Symphony', w / 2, h / 2 + 2, 70, SCRIPT, '#f2f2f0', w - 10, 'italic bold');
    fitTxt(e, 'Symphony', w / 2, h / 2 + 2, 70, SCRIPT, '#3a3a38', w - 10, 'italic bold');
  });
  reg('symCorner', (w, h) => {
    g.fillStyle = '#18181a'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(0, h - 8, w, 8);
    fitTxt(g, 'Symphony Market', w / 2, h * 0.5, 50, SANS, '#f4f4f2', w * 0.66, '700');
    fitTxt(e, 'Symphony Market', w / 2, h * 0.5, 50, SANS, '#3a3a38', w * 0.66, '700');
  });

  // ---------------------------------------------------------------- Two Saints Tavern
  reg('twoSaints', (w, h) => {
    for (const [c, col] of [[g, '#f0ede4'], [e, '#333230']]) {
      fitTxt(c, 'TWO SAINTS', w / 2, h * 0.38, 52, SERIF, col, w - 30, 'bold');
      fitTxt(c, 'TAVERN', w / 2, h * 0.82, 15, SERIF, col, w - 30, 'bold');
      c.fillStyle = col; c.fillRect(w * 0.3, h * 0.82 - 1, w * 0.1, 2); c.fillRect(w * 0.6, h * 0.82 - 1, w * 0.1, 2);
    }
  });
  reg('tavern', (w, h) => { fitTxt(g, 'TAVERN', w / 2, h / 2 + 1, 26, SERIF, '#f0ede4', w - 6, 'bold'); fitTxt(e, 'TAVERN', w / 2, h / 2 + 1, 26, SERIF, '#2a2a28', w - 6, 'bold'); });
  reg('num58', (w, h) => { txt(g, '58', w / 2, h / 2 + 2, `700 38px ${SANS}`, '#efefea'); txt(e, '58', w / 2, h / 2 + 2, `700 38px ${SANS}`, '#2a2a28'); });

  // ---------------------------------------------------------------- leasing banner (corner block, Huntington B range)
  reg('lease', (w, h) => {
    const tail = w * 0.19;
    g.fillStyle = '#2f6fc4'; g.fillRect(0, 0, w - tail, h);
    g.fillStyle = '#f4f4f2'; g.fillRect(w - tail, 0, tail, h);
    fitTxt(g, 'Office Available For Lease', (w - tail) / 2, h / 2 + 2, 36, SERIF, '#ffffff', w - tail - 40);
    g.fillStyle = 'rgba(47,111,196,0.55)';                                        // illegible phone digits
    for (let i = 0; i < 10; i++) if (i !== 3 && i !== 7) g.fillRect(w - tail + 14 + i * (tail - 28) / 10, h * 0.3, (tail - 28) / 10 - 5, h * 0.4);
    e.fillStyle = '#0a1420'; e.fillRect(0, 0, w, h);
  });

  // ---------------------------------------------------------------- Pavement Coffeehouse
  const tulip = (c, x, y, r, col) => {                                           // generic tulip-in-cup mark (code-drawn)
    c.fillStyle = col; c.beginPath(); c.moveTo(x - r * 0.55, y - r * 0.35); c.lineTo(x - r * 0.2, y - r * 0.05); c.lineTo(x, y - r * 0.5);
    c.lineTo(x + r * 0.2, y - r * 0.05); c.lineTo(x + r * 0.55, y - r * 0.35); c.lineTo(x + r * 0.42, y + r * 0.15); c.lineTo(x - r * 0.42, y + r * 0.15); c.fill();
    c.fillRect(x - r * 0.07, y + r * 0.15, r * 0.14, r * 0.35); c.fillRect(x - r * 0.35, y + r * 0.5, r * 0.7, r * 0.1);
  };
  reg('pavement', (w, h) => {
    g.fillStyle = '#1d1c1a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d9d0b8'; g.lineWidth = 2; g.strokeRect(4, 4, w - 8, h - 8);
    g.save(); g.translate(18, 0); g.scale(0.78, 1); txt(g, 'PAVEMENT', 0, h * 0.55, `700 46px ${SANS}`, '#e4dcc4', 'left'); g.restore();
    txt(g, 'COFFEE', w - 82, h * 0.33, `700 13px ${SANS}`, '#e4dcc4'); txt(g, 'HOUSE', w - 82, h * 0.67, `700 13px ${SANS}`, '#e4dcc4');
    g.fillStyle = '#e4dcc4'; g.beginPath(); g.arc(w - 30, h / 2, 20, 0, Math.PI * 2); g.fill(); tulip(g, w - 30, h / 2, 17, '#1d1c1a');
    e.fillStyle = '#000'; e.fillRect(0, 0, w, h);
    e.save(); e.translate(18, 0); e.scale(0.78, 1); txt(e, 'PAVEMENT', 0, h * 0.55, `700 46px ${SANS}`, '#5a5446', 'left'); e.restore();
  });
  reg('blade', (w, h) => {
    for (const [c, glow] of [[g, false], [e, true]]) {
      c.fillStyle = glow ? '#3a3730' : '#e4dcc4'; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2); c.fill();
      c.strokeStyle = glow ? '#000' : '#1d1c1a'; c.lineWidth = 4; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 8, 0, Math.PI * 2); c.stroke();
      tulip(c, w / 2, h / 2, 34, glow ? '#000' : '#1d1c1a');
    }
  });

  // ---------------------------------------------------------------- realty office (58)
  const listingCards = (c, glow) => {
    c.fillStyle = '#060708'; c.fillRect(0, 0, 152, 150);
    const cw = 32, ch = 25, gx = 5, gy = 4.5;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
      const x = 6 + i * (cw + gx), y = 6 + j * (ch + gy);
      c.fillStyle = glow ? '#7fb6e8' : '#bfe0f6'; c.fillRect(x, y, cw, ch);
      c.fillStyle = glow ? '#3d7fc0' : '#3f8fd2'; c.fillRect(x + 3, y + 3, cw - 6, ch * 0.55);       // photo
      c.fillStyle = glow ? '#244a70' : '#2a5e93'; c.fillRect(x + 3, y + ch * 0.68, cw - 10, 2); c.fillRect(x + 3, y + ch * 0.8, cw - 16, 2);
    }
  };
  reg('listings', () => { listingCards(g, false); listingCards(e, true); });
  reg('led', (w, h) => {
    for (const [c, glow] of [[g, false], [e, true]]) {
      c.fillStyle = '#07090c'; c.fillRect(0, 0, w, h);
      fitTxt(c, 'RealEstate Boston', w / 2, h * 0.36, 30, SANS, glow ? '#3d8bff' : '#3f7fe8', w - 20, '700');
      c.fillStyle = glow ? '#2f6fe0' : '#3567c8';                                  // second line: digits illegible
      for (let i = 0; i < 10; i++) if (i !== 3 && i !== 7) c.fillRect(w * 0.24 + i * w * 0.052, h * 0.68, w * 0.036, h * 0.14);
    }
  });
  reg('transom', (w, h) => { for (const [c, glow] of [[g, false], [e, true]]) { c.fillStyle = '#07090c'; c.fillRect(0, 0, w, h); fitTxt(c, 'RealEstate Boston', w / 2, h / 2 + 1, 18, SANS, glow ? '#3d8bff' : '#3f7fe8', w - 16, '700'); } });

  // ---------------------------------------------------------------- Symphony Market window dressing
  reg('posterRed', (w, h) => {
    for (const [c, glow] of [[g, false], [e, true]]) {
      c.fillStyle = glow ? '#5a1416' : '#c8282e'; c.fillRect(0, 0, w, h);
      c.fillStyle = glow ? '#6a6a66' : '#ffffff';
      txt(c, 'SYMPHONY', w / 2, h * 0.2, `800 14px ${SANS}`, c.fillStyle); txt(c, 'MARKET', w / 2, h * 0.33, `800 14px ${SANS}`, c.fillStyle);
      for (let i = 0; i < 9; i++) { const bh = 14 + ((i * 37) % 23); c.fillRect(4 + i * 9.4, h - 8 - bh, 7, bh); }   // skyline
      c.fillRect(0, h - 10, w, 10);
    }
  });
  reg('posterBeige', (w, h) => {
    g.fillStyle = '#e6dcc6'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c9a98a'; g.beginPath(); g.arc(w / 2, h * 0.3, 16, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#7a5a48'; g.fillRect(w / 2 - 24, h * 0.45, 48, h * 0.5);
    g.fillStyle = '#b8332e'; g.fillRect(6, h - 22, w - 12, 14);
    e.fillStyle = '#4a463e'; e.fillRect(0, 0, w, h);
  });
  reg('posterCone', (w, h) => {
    g.fillStyle = '#f4e8e6'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e46c8c'; g.beginPath(); g.arc(w / 2, h * 0.32, 20, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#d4a060'; g.beginPath(); g.moveTo(w / 2 - 18, h * 0.38); g.lineTo(w / 2 + 18, h * 0.38); g.lineTo(w / 2, h * 0.86); g.fill();
    g.fillStyle = '#c8282e'; g.fillRect(0, h - 12, w, 12);
    e.fillStyle = '#4c4644'; e.fillRect(0, 0, w, h);
  });
  reg('ring', (w, h) => {
    for (const [c, glow] of [[g, false], [e, true]]) {
      c.fillStyle = glow ? '#4a1012' : '#c8282e'; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2); c.fill();
      c.fillStyle = glow ? '#555' : '#ffffff'; c.beginPath(); c.arc(w / 2, h / 2, w * 0.33, 0, Math.PI * 2); c.fill();
      c.fillStyle = glow ? '#4a1012' : '#c8282e'; c.beginPath(); c.arc(w / 2, h / 2, w * 0.17, 0, Math.PI * 2); c.fill();
    }
  });
  reg('green', (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9cc66a'); gr.addColorStop(0.55, '#5f9a3c'); gr.addColorStop(1, '#3f7a2c');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8efe0'; g.fillRect(10, 10, w * 0.32, h * 0.5);
    g.fillStyle = '#5f9a3c'; for (let i = 0; i < 4; i++) g.fillRect(16, 18 + i * 13, w * 0.26, 6);
    e.fillStyle = '#2c4420'; e.fillRect(0, 0, w, h);
  });
  reg('banner', (w, h) => {
    g.fillStyle = '#d0202a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.beginPath(); g.moveTo(w * 0.2, 0); g.bezierCurveTo(w * 1.0, h * 0.3, -w * 0.2, h * 0.65, w * 0.75, h); g.stroke();
    e.fillStyle = '#4a0c10'; e.fillRect(0, 0, w, h);
  });
  reg('litPanel', (w, h) => {
    for (const [c, glow] of [[g, false], [e, true]]) {
      c.fillStyle = glow ? '#f2f2ea' : '#f6f6f2'; c.fillRect(2, 2, w - 4, h - 4);
      c.fillStyle = glow ? '#202020' : '#26262a';
      c.fillRect(14, h * 0.22, w - 28, h * 0.18); c.fillRect(22, h * 0.6, w - 44, h * 0.18);   // illegible text bars
    }
  });
  reg('neon', (w, h) => {
    for (const [c, glow] of [[g, false], [e, true]]) {
      c.lineWidth = 5; c.strokeStyle = glow ? '#ff3030' : '#e83838'; c.beginPath(); c.arc(w * 0.38, h * 0.4, 14, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = glow ? '#30ff60' : '#38c858'; c.beginPath(); c.moveTo(8, h * 0.82); c.lineTo(w - 8, h * 0.82); c.stroke();
      c.beginPath(); c.moveTo(w * 0.62, h * 0.2); c.lineTo(w * 0.62, h * 0.7); c.stroke();
    }
  });
  reg('awnFabric', (w, h) => { g.fillStyle = '#1a1a1c'; g.fillRect(0, 0, w, h); });

  const map = new THREE.CanvasTexture(cc); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const emap = new THREE.CanvasTexture(ce); emap.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: emap, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.06,
    roughness: 0.5, metalness: 0.05, alphaTest: 0.35, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  mat.name = 'sb-gainsborough-corner:atlas';
  mat.userData.noShadow = true;
  return { R, mat };
}
