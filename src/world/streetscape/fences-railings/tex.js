// fences-railings: one procedural 1024x1024 atlas, 8 rows of 128 px. Each row tiles horizontally (wrapS = repeat),
// so a fence quad maps u = metres / tile length and v = its row band. Drawn white/grey with alpha; tinted by vertex colour.
import * as THREE from 'three';

export const ROW = { spear: 0, loop: 1, chain: 2, screen: 3, bars: 4, catenary: 5, mural: 6, mesh: 7 };
// tile length (m) represented by one atlas width for each row
export const TILE = { spear: 2.4, loop: 1.8, chain: 3.0, screen: 3.0, bars: 2.0, catenary: 2.5, mural: 9.6, mesh: 3.0 };
const W = 1024, RH = 128;

export function atlasTexture() {
  const c = document.createElement('canvas'); c.width = W; c.height = W;
  const g = c.getContext('2d');
  g.clearRect(0, 0, W, W);
  const row = (r, fn) => { g.save(); g.translate(0, r * RH); g.beginPath(); g.rect(0, 0, W, RH); g.clip(); fn(); g.restore(); };
  const px = (m, tile) => (m / tile) * W; // metres -> px along u

  // 0: spear-top steel picket (h band = whole fence height). Pickets 0.12 m, rails near top & bottom, post at u=0.
  row(ROW.spear, () => {
    g.fillStyle = '#ffffff';
    const T = TILE.spear, n = 20, step = W / n, bw = px(0.022, T);
    for (let i = 0; i < n; i++) {
      const x = i * step + step / 2;
      g.fillRect(x - bw / 2, 10, bw, RH - 12);
      g.beginPath(); g.moveTo(x - bw * 1.1, 11); g.lineTo(x, 1); g.lineTo(x + bw * 1.1, 11); g.fill(); // spear finial
    }
    g.fillRect(0, 17, W, 6); g.fillRect(0, RH - 14, W, 6);  // top & bottom rails
    g.fillRect(0, 0, px(0.06, T), RH); g.fillRect(W - px(0.03, T), 0, px(0.03, T), RH);  // post (split across the seam)
  });

  // 1: low front-yard iron fence: thin balusters with a looped top rail (hairpin), ~0.95 m
  row(ROW.loop, () => {
    g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff';
    const T = TILE.loop, n = 16, step = W / n, bw = px(0.016, T);
    for (let i = 0; i < n; i++) { const x = i * step + step / 2; g.fillRect(x - bw / 2, 16, bw, RH - 18); }
    g.lineWidth = bw * 0.9;
    for (let i = 0; i < n; i++) { const x = i * step; g.beginPath(); g.arc(x + step / 2, 22, step / 2 - 1, Math.PI, 0); g.stroke(); }
    g.fillRect(0, 20, W, 5); g.fillRect(0, RH - 12, W, 5);
    g.fillRect(0, 0, px(0.05, T), RH); g.fillRect(W - px(0.03, T), 0, px(0.03, T), RH);
    g.beginPath(); g.arc(px(0.025, T), 4, 5, 0, Math.PI * 2); g.fill();
  });

  // 2: galvanised chain-link: diamond mesh, top rail, line post at u = 0
  const chainMesh = (dark) => {
    const T = TILE.chain, d = px(0.06, T);
    g.strokeStyle = dark ? 'rgba(255,255,255,0.9)' : '#ffffff'; g.lineWidth = 1.6;
    for (let x = -RH; x < W + RH; x += d) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + RH, RH); g.stroke();
      g.beginPath(); g.moveTo(x + RH, 0); g.lineTo(x, RH); g.stroke();
    }
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, W, 6);                                   // top rail
    g.fillRect(0, 0, px(0.05, T), RH); g.fillRect(W - px(0.03, T), 0, px(0.03, T), RH);
  };
  row(ROW.chain, () => chainMesh(false));

  // 3: windscreen / scrim on chain-link: near-opaque fabric with weave, grommet line and tie wraps
  row(ROW.screen, () => {
    g.fillStyle = 'rgb(235,235,235)'; g.fillRect(0, 6, W, RH - 8);
    g.fillStyle = 'rgba(0,0,0,0.10)';
    for (let y = 6; y < RH; y += 3) g.fillRect(0, y, W, 1);
    for (let x = 0; x < W; x += 3) g.fillRect(x, 6, 1, RH);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    for (let x = 8; x < W; x += 40) { g.fillRect(x, 9, 3, 3); g.fillRect(x, RH - 8, 3, 3); }
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, 6);
    g.fillRect(0, 0, px(0.05, TILE.screen), RH); g.fillRect(W - px(0.03, TILE.screen), 0, px(0.03, TILE.screen), RH);
  });

  // 4: plain vertical-bar railing (underpass parapets, guard railings): bars 0.11 m, top & bottom rails
  row(ROW.bars, () => {
    g.fillStyle = '#ffffff';
    const T = TILE.bars, n = 18, step = W / n, bw = px(0.02, T);
    for (let i = 0; i < n; i++) g.fillRect(i * step + step / 2 - bw / 2, 0, bw, RH);
    g.fillRect(0, 0, W, 10); g.fillRect(0, RH - 12, W, 8);
    g.fillRect(0, 0, px(0.05, T), RH); g.fillRect(W - px(0.03, T), 0, px(0.03, T), RH);
  });

  // 5: hanging chain between posts (catenary over the band height, links drawn as small ovals)
  row(ROW.catenary, () => {
    g.strokeStyle = '#ffffff'; g.lineWidth = 3;
    const sag = RH * 0.55, top = 14;
    for (let x = 0; x < W; x += 9) {
      const t = x / W, y = top + sag * 4 * t * (1 - t);
      g.beginPath(); g.ellipse(x + 4, y, 5, 3, 0.3 * (1 - 2 * t), 0, Math.PI * 2); g.stroke();
    }
  });

  // 6: construction hoarding mural (geometric shards in blue / orange / red / teal / yellow), opaque, white frame base
  row(ROW.mural, () => {
    const pal = ['#1e5aa8', '#f08a24', '#d8352a', '#1aa3a0', '#f4c430', '#2a2f7a', '#ef6f8f', '#3cb371', '#ffffff', '#0d1b3e'];
    let s = 1234567; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    g.fillStyle = '#1b3f86'; g.fillRect(0, 0, W, RH);
    for (let k = 0; k < 170; k++) {
      const x = rnd() * W, y = rnd() * RH, r = 12 + rnd() * 46;
      g.fillStyle = pal[Math.floor(rnd() * pal.length)];
      g.beginPath();
      const a0 = rnd() * Math.PI * 2;
      for (let q = 0; q < 3; q++) { const a = a0 + q * 2.1 + rnd() * 0.6; const xx = x + Math.cos(a) * r, yy = y + Math.sin(a) * r * 0.8; q ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }
      g.fill();
      // wrap horizontally so the tile is seamless
      if (x < 60 || x > W - 60) { g.save(); g.translate(x < 60 ? W : -W, 0); g.fill(); g.restore(); }
    }
    g.fillStyle = 'rgba(0,0,0,0.25)';
    for (let x = 0; x < W; x += W / 8) g.fillRect(x, 0, 2, RH);   // plywood panel joints (1.2 m)
    g.fillStyle = '#d9d4c8'; g.fillRect(0, RH - 6, W, 6);
  });

  // 7: welded wire mesh panel (heavy-duty temporary construction fence) with frame
  row(ROW.mesh, () => {
    g.strokeStyle = '#ffffff'; g.lineWidth = 1.5;
    const T = TILE.mesh, dx = px(0.1, T), dy = RH / 12;
    for (let x = 0; x < W; x += dx) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, RH); g.stroke(); }
    for (let y = 0; y < RH; y += dy) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, 5); g.fillRect(0, RH - 5, W, 5);
    g.fillRect(0, 0, px(0.05, T), RH); g.fillRect(W - px(0.05, T), 0, px(0.05, T), RH);
  });

  // hand-built mip chain with coverage-preserving alpha: plain box filtering would fade 2-px bars below the alpha test
  // and make fences vanish at 10+ m. Each level is half the previous one, alpha boosted where any bar survives.
  const mips = [c];
  let prev = c, size = W;
  while (size > 1) {
    size >>= 1;
    const m = document.createElement('canvas'); m.width = m.height = size;
    const mg = m.getContext('2d'); mg.imageSmoothingEnabled = true; mg.imageSmoothingQuality = 'high';
    mg.drawImage(prev, 0, 0, size, size);
    if (size >= 4) {
      const id = mg.getImageData(0, 0, size, size), d = id.data;
      for (let i = 3; i < d.length; i += 4) { const a = d[i]; if (a > 18) d[i] = Math.min(255, a * 1.9); }
      mg.putImageData(id, 0, 0);
    }
    mips.push(m); prev = m;
  }
  const t = new THREE.CanvasTexture(c);
  t.mipmaps = mips;
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

/** v range [v0, v1] (bottom, top) for an atlas row, with 1 px inset */
export function rowV(r) {
  const top = r * RH + 1, bot = (r + 1) * RH - 1;
  return [1 - bot / W, 1 - top / W];
}
