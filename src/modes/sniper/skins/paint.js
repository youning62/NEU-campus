// 狙击对局 Sniper Duel — 皮肤 Skins: canvas painting helpers for the procedural finish textures.
//
// Every painter draws a TILEABLE square (the skin material maps it triplanar in object space, so the pattern repeats
// in all three planes): shapes near an edge are drawn again on the far side (wrap), noise is periodic.
// A painter is (g, S, R) => void: g = 2D context of an S x S canvas, R = seeded random (0..1). Albedo painters paint
// colour (sRGB); data painters paint R = wear / spec mask (0 -> layer rough[0] / metal[0], 1 -> rough[1] / metal[1]),
// G = glow mask A, B = glow mask B (both 0..1, black = no glow).

/** mulberry32: small, fast, seeded */
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

export const hex = (c) => { const n = parseInt(c.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c) => (Array.isArray(c) ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : c);
/** colour ramp: stops [[t, '#hex'], ...] (t ascending 0..1) -> f(t) = [r, g, b] */
export function ramp(stops) {
  const s = stops.map(([t, c]) => [t, hex(c)]);
  return (t) => {
    if (t <= s[0][0]) return s[0][1];
    for (let i = 1; i < s.length; i++) if (t <= s[i][0]) return mix(s[i - 1][1], s[i][1], (t - s[i - 1][0]) / Math.max(1e-6, s[i][0] - s[i - 1][0]));
    return s[s.length - 1][1];
  };
}
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** periodic value-noise fBm on an S x S grid, values 0..1. cells: lattice cells across the tile (octave 0) */
export function noise(S, R, { cells = 4, oct = 4, gain = 0.5, warp = 0 } = {}) {
  const out = new Float32Array(S * S);
  const layers = [];
  for (let o = 0; o < oct; o++) { const n = cells << o, L = new Float32Array(n * n); for (let i = 0; i < L.length; i++) L[i] = R(); layers.push([n, L]); }
  const wx = warp ? noise(S, R, { cells: 3, oct: 2 }) : null;
  let norm = 0; for (let o = 0; o < oct; o++) norm += gain ** o;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let v = 0, amp = 1;
    const ox = wx ? (wx[y * S + x] - 0.5) * warp * S : 0, oy = wx ? (wx[((y + (S >> 1)) % S) * S + x] - 0.5) * warp * S : 0;
    for (const [n, L] of layers) {
      const fx = (((x + ox) / S) * n % n + n) % n, fy = (((y + oy) / S) * n % n + n) % n;
      const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = (x0 + 1) % n, y1 = (y0 + 1) % n;
      let tx = fx - x0, ty = fy - y0; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const a = L[y0 * n + x0], b = L[y0 * n + x1], c = L[y1 * n + x0], d = L[y1 * n + x1];
      v += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty); amp *= gain;
    }
    out[y * S + x] = v / norm;
  }
  return out;
}

/** fill the canvas pixel by pixel: fn(x, y, i) -> [r, g, b] (0..255) */
export function pixels(g, S, fn) {
  const img = g.createImageData(S, S), d = img.data;
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const c = fn(x, y, i); d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
}
/** read the canvas back as Uint8ClampedArray RGBA (for painters that post-process) */
export const read = (g, S) => g.getImageData(0, 0, S, S).data;

/** call draw(ox, oy) once per wrapped copy a shape centred at (x, y) with radius r needs on a tile of size S */
export function wrap(S, x, y, r, draw) {
  for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
    if (x + ox + r < 0 || x + ox - r > S || y + oy + r < 0 || y + oy - r > S) continue;
    draw(ox, oy);
  }
}
export function fill(g, S, c) { g.fillStyle = css(c); g.fillRect(0, 0, S, S); }
export function dot(g, S, x, y, r, c) { g.fillStyle = css(c); wrap(S, x, y, r, (ox, oy) => { g.beginPath(); g.arc(x + ox, y + oy, r, 0, Math.PI * 2); g.fill(); }); }

/** scattered speckles: n dots of radius r0..r1 in colours cs (random pick) */
export function speckle(g, S, R, n, r0, r1, cs, alpha = 1) {
  g.globalAlpha = alpha;
  for (let i = 0; i < n; i++) dot(g, S, R() * S, R() * S, r0 + (r1 - r0) * R() ** 2, cs[Math.floor(R() * cs.length) % cs.length]);
  g.globalAlpha = 1;
}

/** thresholds that split the values of field n into shares (fractions summing to ~1) */
export function quantiles(n, shares) {
  const s = Float32Array.from(n).sort(), out = [];
  let acc = 0;
  for (let i = 0; i < shares.length - 1; i++) { acc += shares[i]; out.push(s[Math.min(s.length - 1, Math.floor(acc * s.length))]); }
  return out;
}
const band = (v, th) => { let j = 0; while (j < th.length && v > th[j]) j++; return j; };

/** camo / blotches: warped noise split into colour bands by area share. cols = [c0 (lowest), c1, ...] */
export function blotch(g, S, R, cols, { cells = 3, oct = 4, warp = 0.5, shares = null } = {}) {
  const n = noise(S, R, { cells, oct, warp }), cs = cols.map(hex);
  const th = quantiles(n, shares || cs.map(() => 1 / cs.length));
  pixels(g, S, (x, y, i) => cs[band(n[i], th)]);
  return n;
}

/** pixel (digital) camo: cells x cells grid, each cell coloured by the band of a jittered noise field */
export function pixelCamo(g, S, R, cols, cells = 24, shares = null) {
  const n = noise(cells, R, { cells: 3, oct: 3 }), cs = cols.map(hex), w = S / cells;
  for (let i = 0; i < n.length; i++) n[i] += (R() - 0.5) * 0.08;
  const th = quantiles(n, shares || cs.map(() => 1 / cs.length));
  for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) {
    g.fillStyle = css(cs[band(n[y * cells + x], th)]); g.fillRect(Math.floor(x * w), Math.floor(y * w), Math.ceil(w), Math.ceil(w));
  }
}

/** a random leaf (pointed oval + midrib) at x, y, length L, angle a */
export function leaf(g, S, x, y, L, a, c, vein) {
  wrap(S, x, y, L, (ox, oy) => {
    g.save(); g.translate(x + ox, y + oy); g.rotate(a);
    g.fillStyle = css(c); g.beginPath(); g.moveTo(-L / 2, 0);
    g.bezierCurveTo(-L / 4, -L * 0.32, L / 4, -L * 0.3, L / 2, 0); g.bezierCurveTo(L / 4, L * 0.3, -L / 4, L * 0.32, -L / 2, 0); g.fill();
    if (vein) { g.strokeStyle = css(vein); g.lineWidth = Math.max(1, L * 0.035); g.beginPath(); g.moveTo(-L / 2, 0); g.lineTo(L / 2, 0); g.stroke(); }
    g.restore();
  });
}

/** horizontal sine lines (anodised waves): n lines, amplitude amp (px), colour c, width w */
export function waves(g, S, R, n, amp, c, w, alpha = 1) {
  g.strokeStyle = css(c); g.lineWidth = w; g.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    const y0 = (i + R() * 0.5) * (S / n), ph = R() * Math.PI * 2, k = (Math.floor(R() * 2) + 1) * Math.PI * 2 / S;
    for (const oy of [-S, 0, S]) { g.beginPath(); for (let x = 0; x <= S; x += 4) { const y = y0 + oy + Math.sin(x * k + ph) * amp; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  }
  g.globalAlpha = 1;
}

/** running-bond bricks: rows x cols per tile, mortar width m (px). paint(brickIndex) -> colour */
export function bricks(g, S, R, rows, cols, m, mortar, paint) {
  fill(g, S, mortar);
  const h = S / rows, w = S / cols;
  for (let r = 0; r < rows; r++) for (let c = -1; c < cols; c++) {
    const x = c * w + (r % 2 ? w / 2 : 0);
    g.fillStyle = css(paint(r * 97 + c)); g.fillRect(x + m / 2, r * h + m / 2, w - m, h - m);
    if (x < 0) g.fillRect(x + S + m / 2, r * h + m / 2, w - m, h - m);
  }
}

/** multiply a noise grain over what is on the canvas (amount 0..1, cells = grain scale) */
export function grain(g, S, R, amount = 0.15, cells = 64, oct = 2) {
  const n = noise(S, R, { cells, oct }), img = g.getImageData(0, 0, S, S), d = img.data;
  for (let i = 0; i < S * S; i++) { const f = 1 + (n[i] - 0.5) * 2 * amount; d[i * 4] *= f; d[i * 4 + 1] *= f; d[i * 4 + 2] *= f; }
  g.putImageData(img, 0, 0);
}

/** brushed streaks along x (satin metal): n faint lines */
export function brushed(g, S, R, n, c, alpha = 0.08) {
  g.strokeStyle = css(c); g.lineWidth = 1;
  for (let i = 0; i < n; i++) { g.globalAlpha = alpha * (0.4 + R()); const y = R() * S; g.beginPath(); g.moveTo(0, y); g.lineTo(S, y + (R() - 0.5) * 2); g.stroke(); }
  g.globalAlpha = 1;
}

/** glowing lines for data masks: a polyline list [[x, y], ...] stroked in channel colour c with width w (+ soft halo) */
export function glowLine(g, S, pts, c, w, halo = 2.5) {
  for (const [lw, a] of [[w * halo, 0.25], [w, 1]]) {
    g.strokeStyle = css(c); g.globalAlpha = a; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + ox, y + oy) : g.moveTo(x + ox, y + oy))); g.stroke(); }
  }
  g.globalAlpha = 1;
}

/** a random branching vein (lightning / energy vein / crack) from (x, y): returns polylines */
export function veins(R, S, x, y, len, steps, branch = 0.25, depth = 0) {
  const out = [], pts = [[x, y]];
  let a = R() * Math.PI * 2;
  for (let i = 0; i < steps; i++) {
    a += (R() - 0.5) * 1.1; x += Math.cos(a) * len; y += Math.sin(a) * len; pts.push([x, y]);
    if (depth < 2 && R() < branch) out.push(...veins(R, S, x, y, len * 0.7, Math.max(2, steps >> 1), branch * 0.6, depth + 1));
  }
  out.unshift(pts);
  return out;
}
