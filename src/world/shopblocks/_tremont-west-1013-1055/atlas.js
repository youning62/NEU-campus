// Sign / storefront atlas for tremont-west-1013-1055: one 1024² colour canvas + one emissive canvas -> ONE material.
// All drawn procedurally (text only, no logos). Texts/colours from the Nov-2026 Mapillary panoramas (see spec.md).
const LAYOUT = {
  penas: [0, 0, 512, 96],          // Peña's Market sign board over the corner kiosk (white, red/blue letters)
  fafa: [0, 96, 512, 96],          // "fafa" oval + HOOKAH SERVICES (blue band)
  tj: [0, 192, 512, 64],           // T&J NAIL DESIGN OF CALIFORNIA (dark green band)
  bpAwn: [0, 256, 512, 128],       // Bangkok Pinto / Thai Food awning print (transparent bg)
  tandoori: [512, 0, 512, 96],     // Tandoori Tales (white script on black awning front)
  ink: [512, 96, 256, 64],         // INK SOURCE (white board, black letters)
  bloom: [768, 96, 256, 64],       // BLOOM THEORY (gold on black)
  shutter: [512, 160, 256, 192],   // grey roll-down shutter with graffiti tags (1031, closed unit)
  shopDim: [768, 160, 256, 192],   // unsigned shop interior (1035 SW unit)
  fafaWin: [0, 384, 256, 192],
  tjWin: [256, 384, 256, 192],
  bpWin: [512, 384, 256, 192],
  tandooriWin: [768, 384, 256, 192],
  inkWin: [0, 576, 256, 192],
  bloomWin: [256, 576, 256, 192],
  penasWin: [512, 576, 256, 192],
  resGlass: [768, 576, 256, 192],  // dark residential door / ground-floor window glass with grille
  greenGrille: [0, 768, 256, 192], // 1023 dark-green storefront windows with iron grilles
  darkWin: [256, 768, 256, 192],   // 1021 / 1017 ground-floor windows (blinds)
};

export function makeAtlas(THREE) {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 1024; return c; };
  const cc = mk(), ce = mk();
  const g = cc.getContext('2d'), e = ce.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 1024, 1024);
  e.fillStyle = '#000'; e.fillRect(0, 0, 1024, 1024);
  const R = {};
  for (const [k, [x, y, w, h]] of Object.entries(LAYOUT)) R[k] = { u0: (x + 1) / 1024, u1: (x + w - 1) / 1024, v0: 1 - (y + h - 1) / 1024, v1: 1 - (y + 1) / 1024 };
  const reg = (k, fn) => {
    const [x, y, w, h] = LAYOUT[k];
    for (const c of [g, e]) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); }
    try { fn(w, h); } finally { g.restore(); e.restore(); }
  };
  const txt = (c, s, x, y, font, col, align = 'center') => { c.font = font; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y); };
  const fit = (c, s, x, y, maxW, px, family, col, weight = 'bold') => {
    let p = px; c.font = `${weight} ${p}px ${family}`;
    while (c.measureText(s).width > maxW && p > 8) { p -= 2; c.font = `${weight} ${p}px ${family}`; }
    txt(c, s, x, y, `${weight} ${p}px ${family}`, col);
  };
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const SANS = 'Helvetica, Arial, sans-serif', SERIF = 'Georgia, "Times New Roman", serif';
  // generic interior: back wall, shelves/products, ceiling lights (colour + glow)
  const interior = (w, h, wall, items, glow = '#6a5434', light = '#fff2d8') => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a2622'); gr.addColorStop(0.3, wall); gr.addColorStop(1, '#3a332c');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    e.fillStyle = glow; e.fillRect(0, h * 0.15, w, h * 0.85);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) {
      g.fillStyle = items[(i * 5 + r * 3) % items.length]; g.fillRect(6 + i * (w - 12) / 12, h * (0.32 + r * 0.17), (w - 12) / 12 - 4, h * 0.1);
    }
    for (let i = 0; i < 4; i++) { const x = w * (0.12 + i * 0.25); g.fillStyle = light; g.fillRect(x, h * 0.06, w * 0.14, 4); e.fillStyle = light; e.fillRect(x - 6, h * 0.04, w * 0.14 + 12, 10); }
  };
  const frameBars = (c, w, h, col, n = 2) => { c.fillStyle = col; for (let i = 1; i < n; i++) c.fillRect((w * i) / n - 3, 0, 6, h); };

  reg('penas', (w, h) => {
    g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1f6fc0'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
    e.fillStyle = '#9a9a98'; e.fillRect(0, 0, w, h);
    fit(g, "PEÑA'S", w * 0.3, h * 0.52, w * 0.42, 62, SANS, '#d0202a');
    fit(g, 'MARKET', w * 0.72, h * 0.52, w * 0.42, 58, SANS, '#1f4fa8');
    fit(e, "PEÑA'S", w * 0.3, h * 0.52, w * 0.42, 62, SANS, '#ff5040');
    fit(e, 'MARKET', w * 0.72, h * 0.52, w * 0.42, 58, SANS, '#6080ff');
  });
  reg('fafa', (w, h) => {
    g.fillStyle = '#20409c'; g.fillRect(0, 0, w, h); e.fillStyle = '#081430'; e.fillRect(0, 0, w, h);
    for (const c of [g, e]) { c.fillStyle = c === g ? '#f6f6f4' : '#d8d8d8'; c.beginPath(); c.ellipse(70, h / 2, 62, 40, 0, 0, Math.PI * 2); c.fill(); }
    txt(g, 'fafa', 70, h / 2 + 2, `italic bold 40px ${SERIF}`, '#20409c');
    for (const [c, col, st] of [[g, '#e8232f', '#ffffff'], [e, '#ff4040', '#ffffff']]) {
      let px = 52; c.font = `bold ${px}px ${SANS}`; while (c.measureText('HOOKAH SERVICES').width > 350 && px > 10) { px -= 2; c.font = `bold ${px}px ${SANS}`; }
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 5; c.strokeStyle = st; c.strokeText('HOOKAH SERVICES', 326, h / 2 + 2); c.fillStyle = col; c.fillText('HOOKAH SERVICES', 326, h / 2 + 2);
    }
  });
  reg('tj', (w, h) => {
    g.fillStyle = '#1e4a32'; g.fillRect(0, 0, w, h); e.fillStyle = '#04100a'; e.fillRect(0, 0, w, h);
    fit(g, 'T&J NAIL DESIGN OF CALIFORNIA', w / 2, h / 2 + 2, w - 24, 40, SERIF, '#f2f0e6');
    fit(e, 'T&J NAIL DESIGN OF CALIFORNIA', w / 2, h / 2 + 2, w - 24, 40, SERIF, '#fff8e0');
  });
  reg('bpAwn', (w, h) => {   // transparent background: alphaTest drops it; drawn on the brown awning geometry
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#f4ede2'; g.lineWidth = 4; g.beginPath(); g.arc(44, h * 0.42, 22, 0, Math.PI * 2); g.stroke();
    txt(g, 'Bangkok Pinto', w / 2 + 20, h * 0.42, `bold 64px ${SERIF}`, '#f4ede2');
    txt(g, 'Thai Food', w / 2 + 20, h * 0.82, `italic 30px ${SERIF}`, '#f4ede2');
    txt(e, 'Bangkok Pinto', w / 2 + 20, h * 0.42, `bold 64px ${SERIF}`, '#a89880');
    txt(e, 'Thai Food', w / 2 + 20, h * 0.82, `italic 30px ${SERIF}`, '#a89880');
  });
  reg('tandoori', (w, h) => {
    g.fillStyle = '#121212'; g.fillRect(0, 0, w, h); e.fillStyle = '#000'; e.fillRect(0, 0, w, h);
    txt(g, 'Tandoori Tales', w / 2, h * 0.42, `italic bold 52px ${SERIF}`, '#f4f2ee');
    txt(g, 'INDIAN BISTRO', w / 2, h * 0.8, `bold 18px ${SANS}`, '#d8d4cc');
    txt(e, 'Tandoori Tales', w / 2, h * 0.42, `italic bold 52px ${SERIF}`, '#f0e8d8');
    txt(e, 'INDIAN BISTRO', w / 2, h * 0.8, `bold 18px ${SANS}`, '#a09890');
  });
  reg('ink', (w, h) => {
    g.fillStyle = '#f2f1ee'; g.fillRect(0, 0, w, h); e.fillStyle = '#5a5a58'; e.fillRect(0, 0, w, h);
    fit(g, 'INK SOURCE', w / 2, h / 2 + 2, w - 20, 40, `"Times New Roman", ${SERIF}`, '#161616');
    fit(e, 'INK SOURCE', w / 2, h / 2 + 2, w - 20, 40, `"Times New Roman", ${SERIF}`, '#000');
  });
  reg('bloom', (w, h) => {
    g.fillStyle = '#18191a'; g.fillRect(0, 0, w, h); e.fillStyle = '#000'; e.fillRect(0, 0, w, h);
    fit(g, 'BLOOM THEORY', w / 2, h / 2 + 2, w - 18, 36, SERIF, '#d9b45a');
    fit(e, 'BLOOM THEORY', w / 2, h / 2 + 2, w - 18, 36, SERIF, '#ffd070');
  });
  reg('shutter', (w, h) => {
    g.fillStyle = '#8e9092'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 5) { g.fillStyle = y % 10 ? '#7c7e80' : '#a2a4a6'; g.fillRect(0, y, w, 2); }
    const tags = [['#e8e8f0', 'wiepsk', 30, 64, 20], ['#d0d4ff', 'zo', 40, 118, 16], ['#f0f0f0', 'NE', 170, 110, 18], ['#c8c8d8', 'kfz', 170, 58, 20]];
    for (const [col, s, x, y, px] of tags) { g.save(); g.translate(x, y); g.rotate(-0.08); g.font = `bold italic ${px}px "Comic Sans MS", ${SANS}`; g.lineWidth = 3; g.strokeStyle = '#2a2a3a'; g.strokeText(s, 0, 0); g.fillStyle = col; g.fillText(s, 0, 0); g.restore(); }
  });
  reg('shopDim', (w, h) => { interior(w, h, '#5a4c3e', ['#4a3a2c', '#6a5a48', '#3c3630', '#7a6a50'], '#3a2c1c'); frameBars(g, w, h, '#2e241c', 3); frameBars(e, w, h, '#000', 3); });
  reg('fafaWin', (w, h) => {
    interior(w, h, '#d8d6d0', ['#c03030', '#2040a0', '#e0c040', '#30a060', '#f0f0f0'], '#8a8478');
    for (const c of [g, e]) { c.fillStyle = c === g ? '#f4f2ee' : '#a0a0a0'; c.fillRect(w * 0.08, h * 0.2, w * 0.36, h * 0.5); c.fillRect(w * 0.56, h * 0.2, w * 0.36, h * 0.5); }
    txt(g, 'fafa', w * 0.26, h * 0.35, `italic bold 22px ${SERIF}`, '#20409c'); txt(g, 'HOOKAH', w * 0.74, h * 0.32, `bold 14px ${SANS}`, '#e8232f');
    g.fillStyle = '#e8232f'; g.fillRect(w * 0.6, h * 0.45, w * 0.28, h * 0.18);
    frameBars(g, w, h, '#f4f4f4', 2); frameBars(e, w, h, '#000', 2);
  });
  reg('tjWin', (w, h) => {
    interior(w, h, '#e6ddd0', ['#f0c8c8', '#c84870', '#f4f0f0', '#a03050'], '#9a8a78');
    for (const c of [g, e]) { c.fillStyle = c === g ? '#141414' : '#000'; c.fillRect(0, h * 0.18, w, h * 0.34); }
    txt(g, 'T&J', w * 0.18, h * 0.35, `bold 26px ${SERIF}`, '#f4f0e8'); txt(g, 'NAILS', w * 0.5, h * 0.3, `bold 20px ${SANS}`, '#f4f0e8');
    txt(g, 'THE BEST OF FINGERS', w * 0.5, h * 0.42, `10px ${SANS}`, '#e8e0d0'); txt(g, '617-442-2400', w * 0.84, h * 0.36, `bold 12px ${SANS}`, '#f4f0e8');
    frameBars(g, w, h, '#1a1a1a', 3); frameBars(e, w, h, '#000', 3);
  });
  reg('bpWin', (w, h) => {
    interior(w, h, '#6e5a44', ['#a07040', '#c09050', '#704830', '#e0c080'], '#6a4a28', '#ffe0b0');
    txt(g, 'THAI FOOD', w / 2, h * 0.7, `bold 30px ${SANS}`, '#f2efe6'); txt(e, 'THAI FOOD', w / 2, h * 0.7, `bold 30px ${SANS}`, '#b0a890');
    frameBars(g, w, h, '#a9c79c', 2); frameBars(e, w, h, '#000', 2);
  });
  reg('tandooriWin', (w, h) => {
    interior(w, h, '#4a2e24', ['#8a3020', '#c06030', '#402018', '#e0a050'], '#7a3a1c', '#ffd8a0');
    for (const c of [g, e]) { c.fillStyle = c === g ? '#1d9ab5' : '#0a3038'; c.fillRect(0, h * 0.62, w, h * 0.38); }
    for (const c of [g, e]) { c.strokeStyle = '#ff3050'; c.lineWidth = 4; c.beginPath(); c.ellipse(w * 0.5, h * 0.36, 26, 13, 0, 0, Math.PI * 2); c.stroke(); txt(c, 'OPEN', w * 0.5, h * 0.36, `bold 14px ${SANS}`, '#ff4060'); }
    frameBars(g, w, h, '#1a1a1a', 3); frameBars(e, w, h, '#000', 3);
  });
  reg('inkWin', (w, h) => {
    g.fillStyle = '#e8e6e0'; g.fillRect(0, 0, w, h);                 // white blinds
    for (let y = 0; y < h; y += 7) { g.fillStyle = '#d4d2cc'; g.fillRect(0, y, w, 2); }
    e.fillStyle = '#5a5246'; e.fillRect(0, 0, w, h);
    frameBars(g, w, h, '#f6f6f4', 2); frameBars(e, w, h, '#000', 2);
  });
  reg('bloomWin', (w, h) => {
    interior(w, h, '#3a3430', ['#2a2420', '#3a302a'], '#5a4024');
    for (const [x, col] of [[0.25, '#8a1a28'], [0.55, '#6a1420'], [0.8, '#c8b8a8']]) { g.fillStyle = col; g.fillRect(w * x - 14, h * 0.25, 28, h * 0.45); g.beginPath(); g.arc(w * x, h * 0.22, 9, 0, Math.PI * 2); g.fill(); }
    for (const c of [g, e]) { c.fillStyle = c === g ? '#f2f0ea' : '#7a7a7a'; c.fillRect(w * 0.1, h * 0.76, w * 0.8, h * 0.16); }
    txt(g, 'Boutique', w / 2, h * 0.84, `italic 20px ${SERIF}`, '#222');
    frameBars(g, w, h, '#151515', 2); frameBars(e, w, h, '#000', 2);
  });
  reg('penasWin', (w, h) => {
    interior(w, h, '#d8d4c8', ['#e04030', '#f0c020', '#2060c0', '#30a050', '#f08020'], '#9a8a6a');
    for (const [x, col] of [[0.1, '#f0a030'], [0.55, '#e05030']]) { g.fillStyle = col; g.fillRect(w * x, h * 0.18, w * 0.35, h * 0.5); g.fillStyle = '#fff3c0'; g.fillRect(w * x + 8, h * 0.24, w * 0.35 - 16, 18); }
    frameBars(g, w, h, '#1f7fc4', 2); frameBars(e, w, h, '#000', 2);
  });
  reg('resGlass', (w, h) => {
    g.fillStyle = '#1c2024'; g.fillRect(0, 0, w, h); e.fillStyle = '#3a2a18'; e.fillRect(0, 0, w, h);
    g.fillStyle = '#2c3238'; g.fillRect(w * 0.1, h * 0.1, w * 0.8, h * 0.5);
  });
  reg('greenGrille', (w, h) => {
    g.fillStyle = '#1e2622'; g.fillRect(0, 0, w, h); e.fillStyle = '#2a2010'; e.fillRect(0, 0, w, h);
    g.strokeStyle = '#2e4f3b'; g.lineWidth = 4;
    for (let x = 8; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (const y of [h * 0.15, h * 0.85]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = '#2e4f3b'; g.lineWidth = 3; for (let x = 24; x < w; x += 48) { g.beginPath(); g.arc(x, h * 0.5, 14, 0, Math.PI * 2); g.stroke(); }
  });
  reg('darkWin', (w, h) => {
    g.fillStyle = '#d8d4ca'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) { g.fillStyle = '#c2beb4'; g.fillRect(0, y, w, 2); }
    e.fillStyle = '#4a4030'; e.fillRect(0, 0, w, h);
    frameBars(g, w, h, '#f2f2ee', 2);
  });

  const map = new THREE.CanvasTexture(cc); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const emap = new THREE.CanvasTexture(ce); emap.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: emap, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.08, roughness: 0.4, metalness: 0.05, alphaTest: 0.35, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  mat.name = 'tremont-west:atlas';
  return { R, mat };
}
