// Private sign atlas for sb-huntington-303-315: one 1024×512 colour canvas + one emissive canvas -> ONE material.
// Everything is drawn in code (text + simple shapes; no image files, no real logo bitmaps). Text, colours and layout come
// from the 2026-11 Mapillary references listed in research/buildings/sb-huntington-303-315/spec.md.
// Emissive canvas: black = unlit; only signs/neon that light up at night are painted there.
const W = 1024, H = 512;
const SANS = 'Helvetica, Arial, sans-serif';
const ROUND = '"Arial Rounded MT Bold", "Trebuchet MS", Helvetica, Arial, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const SCRIPT = '"Brush Script MT", "Segoe Script", "Comic Sans MS", cursive';

// [key, w, h] in px. Packed by a simple shelf packer (tallest first).
const CELLS = [
  ['poke', 1024, 72], ['shawarma', 640, 72], ['amelia', 512, 90], ['vape', 384, 70], ['addr313', 80, 78],
  ['sproutSlope', 256, 96], ['gyroSlope', 176, 96], ['comingSoon', 64, 92], ['vapeWin', 56, 120], ['nowLeasing', 44, 76],
  ['sproutVal', 288, 28], ['gyroVal', 192, 28], ['salsVal', 320, 28], ['wineA1', 320, 28], ['wineA2', 384, 28],
  ['wineA3', 384, 28], ['a4Val', 384, 28], ['wineFlap', 72, 28], ['pizza', 96, 40], ['tile', 192, 40],
  ['foodA', 256, 56], ['foodB', 256, 56], ['paper', 256, 52], ['ameliaNeon', 192, 64], ['open', 80, 36], ['openGreen', 80, 36],
  ['pokeDecal', 56, 56], ['barber', 112, 64], ['aframeBlue', 64, 96], ['aframeWhite', 64, 96],
];

function pack() {
  const order = [...CELLS].sort((a, b) => b[2] - a[2]);
  const L = {}, shelves = []; let top = 0;
  for (const [k, w, h] of order) {           // first-fit shelves
    let s = shelves.find((q) => q.x + w <= W && h <= q.h);
    if (!s) { s = { x: 0, y: top, h }; shelves.push(s); top += h + 2; }
    if (s.y + h > H) { console.warn(`[sb-huntington-303-315] atlas full at ${k}`); }
    L[k] = [s.x, s.y, w, h]; s.x += w + 2;
  }
  return L;
}

export function makeAtlas(THREE) {
  const LAYOUT = pack();
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const cc = mk(), ce = mk();
  const g = cc.getContext('2d'), e = ce.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  const R = {};
  for (const [k, [x, y, w, h]] of Object.entries(LAYOUT)) R[k] = { u0: (x + 0.5) / W, u1: (x + w - 0.5) / W, v0: 1 - (y + h - 0.5) / H, v1: 1 - (y + 0.5) / H, aspect: w / h };
  const reg = (k, fn) => {
    const [x, y, w, h] = LAYOUT[k];
    for (const c of [g, e]) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); }
    try { fn(w, h); } finally { g.restore(); e.restore(); }
  };
  const txt = (c, s, x, y, font, col, align = 'center', maxW) => {
    c.font = font; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle';
    if (maxW) c.fillText(s, x, y, maxW); else c.fillText(s, x, y);
  };
  const both = (fn) => { fn(g, false); fn(e, true); };
  const rect = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };

  // ---------------------------------------------------------------- Poké Station (red box, logo, big rounded white text)
  reg('poke', (w, h) => {
    rect(g, '#b51e2b', 0, 0, w, h); rect(e, '#3a0608', 0, 0, w, h);
    rect(g, '#8f1520', 0, h - 4, w, 4);
    const cx = 92, cy = h / 2;
    both((c, glow) => {
      c.fillStyle = glow ? '#1a1a14' : '#3c3a33'; c.beginPath(); c.ellipse(cx, cy + 2, 58, 30, 0, 0, Math.PI * 2); c.fill();   // dark bowl
      c.fillStyle = glow ? '#e8e8e8' : '#f4f2ec'; c.beginPath(); c.ellipse(cx, cy - 22, 44, 10, 0, Math.PI, 0); c.fill();     // rice
      c.strokeStyle = glow ? '#e8e8e8' : '#f4f2ec'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx + 10, cy - 32); c.lineTo(cx + 64, cy - 27); c.stroke();
      txt(c, 'POKÉ', cx, cy + 0, `bold 24px ${ROUND}`, glow ? '#f2d64a' : '#f4d23c');
      txt(c, 'STATION', cx, cy + 20, `bold 11px ${SANS}`, glow ? '#f2d64a' : '#f4d23c');
      txt(c, 'POKé STATION', 600, h * 0.42, `bold 54px ${ROUND}`, glow ? '#ffffff' : '#fbf8f2', 'center', 700);
      txt(c, 'Poke Bar · Kitchen', 600, h * 0.82, `bold 17px ${SANS}`, glow ? '#ffffff' : '#fbf8f2');
    });
  });

  // ---------------------------------------------------------------- Boston Shawarma (red, white brush script, cone icon)
  reg('shawarma', (w, h) => {
    rect(g, '#b3202b', 0, 0, w, h); rect(e, '#3a0608', 0, 0, w, h);
    both((c, glow) => {
      const wc = glow ? '#ffffff' : '#fbf6ee';
      txt(c, 'Boston', 175, h * 0.46, `italic bold 48px ${SCRIPT}`, wc);
      // shawarma cone (rotisserie spit): stacked tapered bands on a skewer
      c.fillStyle = wc; c.fillRect(342, 6, 3, h - 14);
      for (let i = 0; i < 6; i++) { const yy = 12 + i * 8, ww = 26 - i * 3; c.fillRect(343 - ww / 2, yy, ww, 6); }
      txt(c, 'Shawarma', 462, h * 0.44, `italic bold 46px ${SCRIPT}`, wc);
      c.fillStyle = wc; c.fillRect(512, h - 17, 120, 13);
      txt(c, 'Fresh. Healthy. Authentic.', 572, h - 10.5, `bold 10px ${SANS}`, glow ? '#5a0a0a' : '#b3202b');
    });
  });
  reg('addr313', (w, h) => {
    rect(g, '#5b3b30', 0, 0, w, h);
    txt(g, '315 313', w / 2, h * 0.62, `14px ${SERIF}`, '#f0e8da');
    txt(e, '315 313', w / 2, h * 0.62, `14px ${SERIF}`, '#3a3a3a');
  });

  // ---------------------------------------------------------------- Boston Vape & Smoke (black box, thin white caps)
  reg('vape', (w, h) => {
    rect(g, '#141414', 0, 0, w, h);
    both((c, glow) => {
      const wc = glow ? '#f0f0f0' : '#f4f4f2';
      txt(c, 'BOSTON VAPE', 150, h / 2, `500 30px ${SANS}`, wc);
      c.fillStyle = wc; c.beginPath(); c.ellipse(258, h / 2, 6, 14, 0.3, 0, Math.PI * 2); c.fill();      // leaf / hand icon
      c.fillRect(256, h / 2 + 6, 3, 14);
      txt(c, 'SMOKE', 318, h / 2, `500 30px ${SANS}`, wc);
    });
  });
  reg('vapeWin', (w, h) => {   // window column: SMOKE SHOP box, OPEN, TOBACCO, VAPE
    rect(g, '#0c0c18', 0, 0, w, h); rect(e, '#000', 0, 0, w, h);
    both((c, glow) => {
      c.fillStyle = glow ? '#1d4fd8' : '#2a4fb8'; c.fillRect(3, 3, w - 6, 38);
      txt(c, 'SMOKE', w / 2, 13, `bold 12px ${SANS}`, '#ffffff'); txt(c, 'SHOP', w / 2, 30, `bold 12px ${SANS}`, '#ffffff');
      c.strokeStyle = glow ? '#ff3060' : '#d83050'; c.lineWidth = 3; c.beginPath(); c.ellipse(w / 2, 56, 22, 10, 0, 0, Math.PI * 2); c.stroke();
      txt(c, 'OPEN', w / 2, 57, `bold 11px ${SANS}`, glow ? '#40a0ff' : '#3a7ae0');
      c.fillStyle = glow ? '#202020' : '#e8e4da'; c.fillRect(5, 74, w - 10, 16);
      txt(c, 'TOBACCO', w / 2, 82, `bold 9px ${SANS}`, glow ? '#000' : '#1a1a1a');
      c.fillStyle = glow ? '#8030ff' : '#6a3ad0'; c.fillRect(8, 96, w - 16, 20);
      txt(c, 'VAPE', w / 2, 106, `bold 11px ${SANS}`, '#ffffff');
    });
  });

  // ---------------------------------------------------------------- Amelia's Cluck & Smash (black box, logo, two-tone)
  reg('amelia', (w, h) => {
    rect(g, '#121212', 0, 0, w, h);
    both((c, glow) => {
      const lx = 70, ly = h * 0.55;
      c.fillStyle = glow ? '#ffffff' : '#f2eee6'; c.beginPath(); c.arc(lx, ly, 32, 0, Math.PI * 2); c.fill();
      c.fillStyle = glow ? '#f0a030' : '#e89a2c'; c.beginPath(); c.ellipse(lx, ly - 6, 24, 12, 0, Math.PI, 0); c.fill();   // bun
      c.fillStyle = glow ? '#c83a20' : '#b8381f'; c.fillRect(lx - 25, ly - 4, 50, 7);                                  // patty
      c.fillStyle = glow ? '#f0a030' : '#e89a2c'; c.fillRect(lx - 23, ly + 4, 46, 8);
      c.fillStyle = glow ? '#e03020' : '#d42a24'; c.beginPath(); c.arc(lx - 4, ly - 26, 6, 0, Math.PI * 2); c.arc(lx + 6, ly - 28, 5, 0, Math.PI * 2); c.fill();  // comb
      const wc = glow ? '#ffffff' : '#f6f3ec';
      txt(c, "Amelia's", 290, 15, `bold 19px ${ROUND}`, wc);
      for (const sx of [218, 362]) { c.fillStyle = wc; c.fillRect(sx, 12, 10, 3); c.fillRect(sx + 2, 18, 8, 3); }
      c.font = `900 46px ${ROUND}`; c.textBaseline = 'middle'; c.textAlign = 'left';
      const y = 50; let x = 132;
      c.fillStyle = glow ? '#ff6040' : '#f0553a'; c.fillText('CLUCK', x, y); x += c.measureText('CLUCK ').width;
      c.fillStyle = wc; c.fillText('&', x, y); x += c.measureText('& ').width;
      c.fillStyle = glow ? '#ffb840' : '#f2a93b'; c.fillText('smasH', x, y);
      txt(c, 'spice it. smash it. love it', 290, 78, `bold 15px ${ROUND}`, wc);
    });
  });
  reg('ameliaNeon', (w, h) => {
    rect(g, '#1a1410', 0, 0, w, h);
    txt(g, 'BREAKFAST', w / 2, 18, `bold 24px ${SANS}`, '#ff4a4a'); txt(e, 'BREAKFAST', w / 2, 18, `bold 24px ${SANS}`, '#ff3030');
    txt(g, "AMELIA'S WAY", w / 2, 48, `bold 21px ${SANS}`, '#3ae07a'); txt(e, "AMELIA'S WAY", w / 2, 48, `bold 21px ${SANS}`, '#20ff60');
  });

  // ---------------------------------------------------------------- food posters (generic, code-drawn)
  const food = (k, base, seed) => reg(k, (w, h) => {
    rect(g, base, 0, 0, w, h);
    let s = seed; const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const cols = ['#e0a040', '#c8442a', '#f0d070', '#7a9a3a', '#f4efe4', '#a0602a', '#e86a3a'];
    const n = 4, pw = w / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? '#f4efe6' : '#fbf6ea'; g.fillRect(i * pw + 3, 3, pw - 6, h - 6);
      for (let j = 0; j < 9; j++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath(); g.ellipse(i * pw + 10 + r() * (pw - 20), 12 + r() * (h - 24), 6 + r() * 10, 4 + r() * 7, r() * 3, 0, Math.PI * 2); g.fill(); }
    }
    e.fillStyle = '#2a2420'; e.fillRect(0, 0, w, h);          // backlit posters glow faintly at night
  });
  food('foodA', '#2a5ab0', 11);    // Shawarma: yellow/blue posters
  food('foodB', '#1a1a1a', 37);    // Amelia's / Poké food photos

  reg('pokeDecal', (w, h) => {
    rect(g, '#2a3038', 0, 0, w, h);
    g.fillStyle = '#f4f4f0'; g.beginPath(); g.arc(w / 2, h / 2, 26, 0, Math.PI * 2); g.fill();
    txt(g, 'POKÉ', w / 2, h / 2 - 2, `bold 13px ${ROUND}`, '#2a2a2a'); txt(g, 'STATION', w / 2, h / 2 + 12, `bold 7px ${SANS}`, '#2a2a2a');
  });
  reg('open', (w, h) => {
    rect(g, '#14101a', 0, 0, w, h);
    for (const c of [g, e]) { c.strokeStyle = '#ff2a3a'; c.lineWidth = 3; c.beginPath(); c.ellipse(w / 2, h / 2, w / 2 - 4, h / 2 - 4, 0, 0, Math.PI * 2); c.stroke(); }
    txt(g, 'OPEN', w / 2, h / 2 + 1, `bold 20px ${SANS}`, '#3a6aff'); txt(e, 'OPEN', w / 2, h / 2 + 1, `bold 20px ${SANS}`, '#3060ff');
  });
  reg('openGreen', (w, h) => {
    rect(g, '#101410', 0, 0, w, h);
    for (const c of [g, e]) { c.strokeStyle = '#30ff60'; c.lineWidth = 2; c.strokeRect(5, 5, w - 10, h - 10); }
    txt(g, 'OPEN', w / 2, h / 2 + 1, `bold 20px ${SANS}`, '#30e060'); txt(e, 'OPEN', w / 2, h / 2 + 1, `bold 20px ${SANS}`, '#20ff50');
  });

  // ---------------------------------------------------------------- sprout / gyro·scope awnings, tile riser, A-frames
  reg('sproutSlope', (w, h) => {
    rect(g, '#4a4f52', 0, 0, w, h); rect(g, '#3fae49', 0, 0, 7, h); rect(g, '#3fae49', w - 7, 0, 7, h);
    g.fillStyle = 'rgba(0,0,0,0.07)'; for (let i = 10; i < w; i += 20) g.fillRect(i, 0, 1, h);
    g.font = `bold 40px ${ROUND}`; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#f6f6f2';
    g.fillText('sprout', w / 2, h * 0.62);
    g.fillStyle = '#3fae49'; g.beginPath(); g.ellipse(w / 2 - 34, h * 0.36, 8, 4, -0.6, 0, Math.PI * 2); g.fill();   // leaf on the "p"
  });
  reg('sproutVal', (w, h) => {
    rect(g, '#3a3f42', 0, 0, w, h); rect(g, '#3fae49', 0, 0, 6, h); rect(g, '#3fae49', w - 6, 0, 6, h); rect(g, '#3fae49', 0, 0, w, 2);
    txt(g, 'Mediterranean Inspired Salads', w / 2, h / 2 + 1, `600 17px ${SANS}`, '#f2f2ee');
  });
  reg('gyroSlope', (w, h) => {
    rect(g, '#3d9fd9', 0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,0.06)'; for (let i = 10; i < w; i += 20) g.fillRect(i, 0, 1, h);
    g.strokeStyle = '#2f7fb4'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2 - 22, h * 0.3); g.lineTo(w / 2, h * 0.42); g.lineTo(w / 2 + 22, h * 0.26); g.stroke();   // faint logo
    txt(g, 'gyro·scope', w / 2, h * 0.68, `600 29px ${SANS}`, '#eef6fb');
  });
  reg('gyroVal', (w, h) => {
    rect(g, '#3591cc', 0, 0, w, h);
    txt(g, 'Gyros · Bowls · Salads', w / 2, h / 2 + 1, `600 16px ${SANS}`, '#173f7a');
  });
  reg('tile', (w, h) => {   // blue-white patterned tile (azulejo-like), 20 px = one tile
    rect(g, '#eef0f2', 0, 0, w, h);
    for (let x = 0; x < w; x += 20) for (let y = 0; y < h; y += 20) {
      g.strokeStyle = '#2f5a9a'; g.lineWidth = 2; g.beginPath(); g.arc(x + 10, y + 10, 6, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#2f5a9a'; g.fillRect(x + 9, y + 1, 2, 3); g.fillRect(x + 9, y + 16, 2, 3); g.fillRect(x + 1, y + 9, 3, 2); g.fillRect(x + 16, y + 9, 3, 2);
      g.fillStyle = '#c9ced6'; g.fillRect(x, y, 20, 1); g.fillRect(x, y, 1, 20);
    }
  });
  reg('aframeBlue', (w, h) => {
    rect(g, '#1f63b8', 0, 0, w, h); rect(g, '#f4f0e6', 6, 8, w - 12, h - 16);
    g.fillStyle = '#7aa840'; g.beginPath(); g.ellipse(w / 2, h * 0.4, 20, 14, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e8b040'; g.beginPath(); g.ellipse(w / 2 + 6, h * 0.42, 8, 6, 0, 0, Math.PI * 2); g.fill();
    txt(g, 'sprout', w / 2, h * 0.76, `bold 12px ${ROUND}`, '#3a3f42');
  });
  reg('aframeWhite', (w, h) => {
    rect(g, '#f0eee8', 0, 0, w, h); rect(g, '#1a1a1a', 4, 4, w - 8, 16);
    txt(g, "Amelia's", w / 2, 12, `bold 9px ${ROUND}`, '#f2a93b');
    g.fillStyle = '#e09a3a'; g.beginPath(); g.ellipse(w / 2, h * 0.45, 22, 12, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#b8381f'; g.fillRect(w / 2 - 20, h * 0.45 - 2, 40, 5);
    g.fillStyle = '#c8442a'; g.beginPath(); g.ellipse(w / 2, h * 0.75, 18, 9, 0, 0, Math.PI * 2); g.fill();
  });

  // ---------------------------------------------------------------- PIZZA transom sign
  reg('pizza', (w, h) => {
    rect(g, '#0e0e0e', 0, 0, w, h);
    for (const c of [g, e]) { c.strokeStyle = '#c8c8c0'; c.lineWidth = 2; c.strokeRect(3, 3, w - 6, h - 6); }
    txt(g, 'PIZZA', w / 2, h / 2 + 2, `bold 24px ${SERIF}`, '#d82a3a'); txt(e, 'PIZZA', w / 2, h / 2 + 2, `bold 24px ${SERIF}`, '#ff2030');
  });

  // ---------------------------------------------------------------- Sal's Barber Shop (awning valance, window decals)
  reg('salsVal', (w, h) => {
    rect(g, '#4e555e', 0, 0, w, h); rect(g, '#5e6670', 0, 0, w, 3);
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#f4f4f2';
    g.font = `italic bold 19px ${SERIF}`; g.fillText("Sal's", 14, h / 2 + 1);
    g.font = `600 19px ${SANS}`; g.fillText('BARBER SHOP', 84, h / 2 + 1);
  });
  reg('barber', (w, h) => {   // OPEN neon (left), barber pole (right), pink decal (bottom)
    rect(g, '#16121a', 0, 0, w, h);
    for (const c of [g, e]) { c.fillStyle = '#ff3050'; c.fillRect(6, 6, 56, 3); c.fillRect(6, 27, 56, 3); c.fillRect(6, 6, 3, 24); c.fillRect(59, 6, 3, 24); }
    txt(g, 'OPEN', 34, 18, `bold 15px ${SANS}`, '#4a6aff'); txt(e, 'OPEN', 34, 18, `bold 15px ${SANS}`, '#3050ff');
    for (let y = 0; y < 60; y += 10) for (const c of [g, e]) {
      c.fillStyle = '#d82a2a'; c.beginPath(); c.moveTo(84, 2 + y); c.lineTo(100, 2 + y - 6); c.lineTo(100, 2 + y - 1); c.lineTo(84, 2 + y + 5); c.fill();
      c.fillStyle = '#2a4ad8'; c.beginPath(); c.moveTo(84, 7 + y); c.lineTo(100, 7 + y - 6); c.lineTo(100, 7 + y - 3); c.lineTo(84, 7 + y + 3); c.fill();
    }
    g.fillStyle = 'rgba(255,255,255,0.0)';
    txt(g, 'BARBER SHOP', 36, 48, `italic bold 11px ${SCRIPT}`, '#ff7ab0'); txt(e, 'BARBER SHOP', 36, 48, `italic bold 11px ${SCRIPT}`, '#a03060');
  });

  // ---------------------------------------------------------------- #301 Huntington Wine & Spirits + A4 awning valances
  const val = (k, s, bg = '#141414', fg = '#f4f4f2', font = `600 18px ${SANS}`) => reg(k, (w, h) => { rect(g, bg, 0, 0, w, h); rect(g, '#262626', 0, 0, w, 2); txt(g, s, w / 2, h / 2 + 1, font, fg, 'center', w - 10); });
  val('wineA1', 'Craft Beer - Wine & Spirits');
  val('wineA2', 'Serving The Neighborhood Since 1936');
  val('wineA3', '301   Huntington Wine & Spirits   301');
  val('a4Val', 'Fresh Panini', '#2a4250', '#8fcde8', `600 20px ${SERIF}`);
  reg('wineFlap', (w, h) => { rect(g, '#141414', 0, 0, w, h); txt(g, 'Craft Beer', w / 2, 8, `bold 10px ${SANS}`, '#f4f4f2'); txt(g, 'Wine & Spirits', w / 2, 20, `bold 9px ${SANS}`, '#f4f4f2'); });
  reg('comingSoon', (w, h) => {
    rect(g, '#121212', 0, 0, w, h);
    g.strokeStyle = '#6a6a66'; g.lineWidth = 1; g.beginPath(); g.ellipse(w / 2, 26, 26, 14, 0, 0, Math.PI * 2); g.stroke();
    txt(g, 'SYMPHONY', w / 2, 26, `bold 10px ${SERIF}`, '#9a9890');
    txt(g, 'COMING', w / 2, 52, `bold 14px ${SERIF}`, '#d8d6cf'); txt(g, 'SOON', w / 2, 68, `bold 17px ${SERIF}`, '#d8d6cf');
    txt(g, 'Corona   Modelo', w / 2, 85, `italic 8px ${SERIF}`, '#c8c6bf');
  });
  reg('nowLeasing', (w, h) => {
    rect(g, '#101010', 0, 0, w, h);
    txt(g, 'NOW', w / 2, 14, `bold 10px ${SANS}`, '#f2f2f0'); txt(g, 'LEASING', w / 2, 27, `bold 8px ${SANS}`, '#f2f2f0');
    g.fillStyle = '#8a8a86'; for (let y = 42; y < 70; y += 7) g.fillRect(8, y, w - 16, 2);
  });
  reg('paper', (w, h) => {   // A1 window paper signs
    rect(g, '#1c1a18', 0, 0, w, h);
    const s = [['WE HAVE', 'IT ALL'], ['WE', 'DELIVER'], ['VALUE', 'WINES'], ['Established', '1936']];
    s.forEach(([a, b], i) => {
      const x = i * 64 + 4; g.fillStyle = '#e8e4d8'; g.fillRect(x, 4, 56, h - 8);
      txt(g, a, x + 28, 18, `bold ${a.length > 8 ? 8 : 11}px ${SANS}`, '#3a3a3a'); txt(g, b, x + 28, 34, `bold 11px ${SANS}`, '#3a3a3a');
    });
  });

  const map = new THREE.CanvasTexture(cc); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const emap = new THREE.CanvasTexture(ce); emap.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: emap, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.1, roughness: 0.5, metalness: 0.05, side: THREE.DoubleSide });
  mat.name = 'sb-huntington-303-315:atlas';
  mat.userData.noShadow = true;
  return { R, mat };
}
