// 狙击对局 Sniper Duel — 皮肤 Skins: B04 电路 Circuit (B tier).
// Finish: a green circuit board laid out on a grid like a real one: buses of parallel traces with 45 degree chamfered
// turns and staggered vias, SMD pads, a chip footprint with its pins, test points and white silkscreen outlines (no
// text), gold vias and pads. Light pulses run along the live traces from the grip to the tip (glow A: a travelling
// wave on the trace mask), the vias and pads of those traces blink in a slower counter-wave (glow B). Handle: a dark
// board with copper traces, a few of them live (they pulse green too); guard / rings: gold plating; trim (ring, spine,
// pommel): deeper gold.
// Draw: a boot-up pulse from the grip (the glow sweep over the trace mask), a few green sparks, a digital power-on
// chirp (plus the tier's equip shimmer). Trail / tracer / muzzle flash: green. Inspect: data pulses race along the
// traces (thin fast run bands on the trace masks, fx.run), a second boot pulse with a chirp run, sparks at the tip.
import { fill, noise, pixels, hex, mix, rng } from '../paint.js';

const GREEN = '#3dff8a', PALE = '#c8ffdc';
const GRID = 32; // board grid cells per texture tile
const DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1]; // 8 directions, 0 = +x, 2 = +y

/** parallel offset of a polyline (miter joins; all turns here are 45 degrees) */
function offsetLine(pts, d) {
  const n = pts.length, N = [];
  for (let i = 0; i + 1 < n; i++) { const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], L = Math.hypot(dx, dy) || 1; N.push([-dy / L, dx / L]); }
  const out = [[pts[0][0] + N[0][0] * d, pts[0][1] + N[0][1] * d]];
  for (let j = 1; j + 1 < n; j++) { const a = N[j - 1], b = N[j], k = 1 + a[0] * b[0] + a[1] * b[1]; out.push([pts[j][0] + ((a[0] + b[0]) / k) * d, pts[j][1] + ((a[1] + b[1]) / k) * d]); }
  out.push([pts[n - 1][0] + N[n - 2][0] * d, pts[n - 1][1] + N[n - 2][1] * d]);
  return out;
}
const unit = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; };
function samples(pts, step = 0.2) {
  const out = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
    for (let k = 0; k <= n; k++) out.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
  }
  return out;
}

/**
 * a tileable board (cell units, toroidal occupancy so nothing overlaps across the tile edge). Generated from `seed`,
 * independent of the canvas size, so the albedo and data painters (and every resolution) draw the same board.
 * o: { chip (a chip footprint with traces leaving its pins), buses (attempts), glow (share of live buses), parts }
 */
function makeBoard(seed, { chip = true, tries = 150, glow = 0.55, parts = 5, stitch = 4, maxLen = 7 } = {}) {
  const R = rng(seed), G = GRID, occ = new Uint8Array(G * G);
  const cell = (x, y) => (((Math.round(y) % G) + G) % G) * G + (((Math.round(x) % G) + G) % G);
  const freeAt = (x, y) => !occ[cell(x, y)] && !occ[cell(x + 0.45, y)] && !occ[cell(x - 0.45, y)] && !occ[cell(x, y + 0.45)] && !occ[cell(x, y - 0.45)];
  const mark = (x, y) => { occ[cell(x, y)] = 1; };
  const traces = [], vias = [], pads = [], chips = [], silk = [], leds = [];
  const box = (x0, y0, x1, y1) => { for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) mark(x, y); };
  const boxFree = (x0, y0, x1, y1) => { for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) if (occ[cell(x, y)]) return false; return true; };
  /** try to lay a bus of m traces along centreline `cl` (grid points, 45 degree steps); caps 'via' | 'pad' | null */
  function bus(cl, m, { startCap = 'via', endCap = 'via', live = R() < glow, stagger = true, skip = 0 } = {}) {
    const lines = [];
    const flip = R() < 0.5;
    for (let i = 0; i < m; i++) {
      const d = i - (m - 1) / 2;
      let pts = offsetLine(cl, d);
      if (stagger && m > 1) { // stagger the ends so the vias do not touch: each trace runs a little further
        const rank = flip ? m - 1 - i : i, n = pts.length, ue = unit(pts[n - 2], pts[n - 1]);
        pts[n - 1] = [pts[n - 1][0] + ue[0] * rank * 0.9, pts[n - 1][1] + ue[1] * rank * 0.9];
        if (startCap) { const us = unit(pts[1], pts[0]); pts[0] = [pts[0][0] + us[0] * (m - 1 - rank) * 0.9, pts[0][1] + us[1] * (m - 1 - rank) * 0.9]; }
      }
      lines.push(pts);
    }
    const all = lines.flatMap((p) => samples(p).slice(skip)); // skip: the stubs leaving a chip's pins
    if (!all.every(([x, y]) => freeAt(x, y))) return false;
    for (const p of lines) {
      for (const [x, y] of samples(p)) mark(x, y);
      const a = p[0], b = p[p.length - 1];
      for (const [q, cap] of [[a, startCap], [b, endCap]]) { if (cap === 'via') vias.push([q[0], q[1], live]); else if (cap === 'pad') pads.push([q[0], q[1], 0.62, 0.62, live]); if (cap) mark(q[0], q[1]); }
      traces.push({ pts: p, live });
    }
    return true;
  }
  function centreline(x0, y0, d0) {
    const pts = [[x0, y0]]; let x = x0, y = y0, d = d0;
    const nSeg = 2 + Math.floor(R() * 3);
    for (let s = 0; s < nSeg; s++) {
      const L = 2 + Math.floor(R() * (maxLen - 1));
      x += DX[d] * L; y += DY[d] * L; pts.push([x, y]);
      if (s === nSeg - 1) break;
      const turn = R() < 0.5 ? 1 : -1, K = 1 + Math.floor(R() * 3), dd = (d + turn + 8) % 8;
      x += DX[dd] * K; y += DY[dd] * K; pts.push([x, y]);
      if (R() < 0.55) d = (d + 2 * turn + 8) % 8; // a 90 degree turn (two chamfers) or a jog back onto the same heading
    }
    return pts;
  }
  // the chip: body, pins on the two long sides, a bus leaving from groups of pins
  if (chip) {
    const w = 6 + Math.floor(R() * 2), h = 3, cx = Math.floor(R() * G), cy = Math.floor(R() * G);
    const c = { x: cx, y: cy, w, h, pins: [] };
    box(cx, cy, cx + w, cy + h);
    for (let k = 0; k < w; k++) for (const side of [-1, 1]) c.pins.push([cx + 0.5 + k, side < 0 ? cy - 0.38 : cy + h + 0.38]);
    chips.push(c);
    silk.push({ rect: [cx - 0.35, cy - 0.05, w + 0.7, h + 0.1] }, { dot: [cx + 0.45, cy + 0.6, 0.18] });
    for (const side of [-1, 1]) {
      let k = 0;
      while (k < w) {
        const m = Math.min(w - k, 1 + Math.floor(R() * 4)), mid = cx + 0.5 + k + (m - 1) / 2, y0 = side < 0 ? cy - 0.6 : cy + h + 0.6;
        if (R() < 0.85) for (let t = 0; t < 3; t++) if (bus(centreline(mid, y0, side < 0 ? 6 : 2), m, { startCap: null, endCap: R() < 0.75 ? 'via' : 'pad', stagger: true, skip: 5 })) break;
        k += m;
      }
    }
  }
  // free buses
  for (let t = 0; t < tries; t++) {
    const m = [1, 1, 2, 2, 3, 3, 4][Math.floor(R() * 7)], cl = centreline(Math.floor(R() * G), Math.floor(R() * G), Math.floor(R() * 4) * 2);
    bus(cl, m, { startCap: R() < 0.7 ? 'via' : 'pad', endCap: R() < 0.7 ? 'via' : 'pad' });
  }
  // two-pad parts (resistor / capacitor) with a silkscreen outline, then a few stitching vias, test points and LEDs
  for (let t = 0, n = 0; t < 120 && n < parts; t++) {
    const x = Math.floor(R() * G), y = Math.floor(R() * G), vert = R() < 0.5;
    const [x0, y0, x1, y1] = vert ? [x - 0.6, y - 1.3, x + 0.6, y + 1.3] : [x - 1.3, y - 0.6, x + 1.3, y + 0.6];
    if (!boxFree(x0 - 0.5, y0 - 0.5, x1 + 0.5, y1 + 0.5)) continue;
    box(x0, y0, x1, y1); n++;
    const off = 0.72, live = R() < 0.5;
    pads.push(vert ? [x, y - off, 0.8, 0.62, live] : [x - off, y, 0.62, 0.8, live], vert ? [x, y + off, 0.8, 0.62, live] : [x + off, y, 0.62, 0.8, live]);
    silk.push({ rect: [x0, y0, x1 - x0, y1 - y0] });
    if (R() < 0.35) leds.push([vert ? x + 1.2 : x, vert ? y : y + 1.2]);
  }
  for (let t = 0, n = 0; t < 80 && n < stitch; t++) {
    const x = Math.floor(R() * G), y = Math.floor(R() * G);
    if (!boxFree(x - 1, y - 1, x + 2, y + 2)) continue;
    box(x, y, x + 1, y + 1); n++;
    const live = R() < 0.4;
    if (R() < 0.5) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) vias.push([x + a, y + b, live]);
    else { silk.push({ ring: [x + 0.5, y + 0.5, 0.55] }); pads.push([x + 0.5, y + 0.5, 0.5, 0.5, live, true]); }
  }
  return { traces, vias, pads, chips, silk, leds };
}
const boards = new Map();
const board = (seed, o) => { if (!boards.has(seed)) boards.set(seed, makeBoard(seed, o)); return boards.get(seed); };

/** draw fn(ox, oy) at the nine wrapped copies (everything on the board is drawn this way: tileable) */
const wrap9 = (S, fn) => { for (const oy of [-S, 0, S]) for (const ox of [-S, 0, S]) fn(ox, oy); };
/** fn(ox, oy) for the wrapped copies of the pixel box [x0, x1] x [y0, y1] that reach the canvas (the others draw nothing) */
const OFF = [-1, 0, 1];
function wrapBox(S, x0, y0, x1, y1, fn) {
  for (const oy of OFF) { const Y = oy * S; if (y1 + Y < 0 || y0 + Y > S) continue; for (const ox of OFF) { const X = ox * S; if (x1 + X >= 0 && x0 + X <= S) fn(X, Y); } }
}
function strokeLines(g, S, list, w, col, alpha = 1) {
  const k = S / GRID;
  g.strokeStyle = col; g.globalAlpha = alpha; g.lineWidth = Math.max(1, w * k); g.lineCap = 'round'; g.lineJoin = 'round';
  const m = g.lineWidth;
  for (const p of list) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const q of p) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }
    wrapBox(S, x0 * k - m, y0 * k - m, x1 * k + m, y1 * k + m, (ox, oy) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x * k + ox, y * k + oy) : g.moveTo(x * k + ox, y * k + oy))); g.stroke(); });
  }
  g.globalAlpha = 1;
}
function discs(g, S, list, r, col) {
  const k = S / GRID, R = Math.max(0.6, r * k); g.fillStyle = col;
  for (const [x, y] of list) wrapBox(S, x * k - R - 1, y * k - R - 1, x * k + R + 1, y * k + R + 1, (ox, oy) => { g.beginPath(); g.arc(x * k + ox, y * k + oy, R, 0, Math.PI * 2); g.fill(); });
}
function rects(g, S, list, col, grow = 0) {
  const k = S / GRID; g.fillStyle = col;
  for (const [x, y, w, h] of list) {
    const X = (x - w / 2 - grow) * k, Y = (y - h / 2 - grow) * k, W = Math.max(1, (w + 2 * grow) * k), H = Math.max(1, (h + 2 * grow) * k);
    wrapBox(S, X - 1, Y - 1, X + W + 1, Y + H + 1, (ox, oy) => g.fillRect(X + ox, Y + oy, W, H));
  }
}

const TRACE_W = 0.34, VIA_R = 0.4, HOLE_R = 0.16;
function boardAlbedo(seed, o, pal) {
  return (g, S, R) => {
    const B = board(seed, o), n = noise(S, rng(seed + 7), { cells: 5, oct: 3 }), f = noise(S, rng(seed + 8), { cells: 48, oct: 1 });
    const c0 = hex(pal.mask0), c1 = hex(pal.mask1);
    pixels(g, S, (x, y, i) => mix(c0, c1, n[i] * 0.75 + f[i] * 0.25));
    const k = S / GRID;
    strokeLines(g, S, B.traces.map((t) => t.pts), TRACE_W + 0.12, pal.traceEdge);
    strokeLines(g, S, B.traces.map((t) => t.pts), TRACE_W, pal.trace);
    // chips: body + pins
    for (const c of B.chips) {
      rects(g, S, c.pins.map(([x, y]) => [x, y, 0.42, 0.78]), pal.pin);
      wrap9(S, (ox, oy) => { g.fillStyle = pal.chip; g.fillRect(c.x * k + ox, c.y * k + oy, c.w * k, c.h * k); g.fillStyle = pal.chipHi; g.fillRect(c.x * k + ox, c.y * k + oy, c.w * k, Math.max(1, 0.18 * k)); });
    }
    rects(g, S, B.pads.map(([x, y, w, h]) => [x, y, w, h]), pal.gold);
    rects(g, S, B.pads.map(([x, y, w, h]) => [x, y - h * 0.18, w * 0.7, h * 0.22]), pal.goldHi);
    discs(g, S, B.vias, VIA_R, pal.gold); discs(g, S, B.vias.map(([x, y]) => [x - 0.08, y - 0.08]), VIA_R * 0.55, pal.goldHi); discs(g, S, B.vias, HOLE_R, pal.hole);
    // silkscreen
    g.strokeStyle = pal.silk; g.lineWidth = Math.max(1, 0.11 * k);
    wrap9(S, (ox, oy) => {
      for (const s of B.silk) {
        g.beginPath();
        if (s.rect) g.rect(s.rect[0] * k + ox, s.rect[1] * k + oy, s.rect[2] * k, s.rect[3] * k);
        if (s.ring) g.arc(s.ring[0] * k + ox, s.ring[1] * k + oy, s.ring[2] * k, 0, Math.PI * 2);
        g.stroke();
        if (s.dot) { g.fillStyle = pal.silk; g.beginPath(); g.arc(s.dot[0] * k + ox, s.dot[1] * k + oy, Math.max(0.7, s.dot[2] * k), 0, Math.PI * 2); g.fill(); }
      }
    });
    rects(g, S, B.leds.map(([x, y]) => [x, y, 0.62, 0.42]), pal.led);
  };
}
/** data: R metal (pads, vias, pins) / satin mask; G the live traces; B the live vias / pads and the LEDs */
function boardData(seed, o) {
  return (g, S) => {
    const B = board(seed, o), k = S / GRID;
    fill(g, S, '#000');
    strokeLines(g, S, B.traces.map((t) => t.pts), TRACE_W, '#200000');
    for (const c of B.chips) { rects(g, S, c.pins.map(([x, y]) => [x, y, 0.42, 0.78]), '#ff0000'); wrap9(S, (ox, oy) => { g.fillStyle = '#500000'; g.fillRect(c.x * k + ox, c.y * k + oy, c.w * k, c.h * k); }); }
    g.globalCompositeOperation = 'lighter';
    const live = B.traces.filter((t) => t.live).map((t) => t.pts);
    strokeLines(g, S, live, TRACE_W * 3.2, '#00ff00', 0.16);
    strokeLines(g, S, live, TRACE_W, '#00ff00');
    g.globalCompositeOperation = 'source-over';
    rects(g, S, B.pads.map(([x, y, w, h, lv]) => [x, y, w, h]), '#ff0000');
    discs(g, S, B.vias, VIA_R, '#ff0000');
    g.globalCompositeOperation = 'lighter';
    rects(g, S, B.pads.filter((p) => p[4]).map(([x, y, w, h]) => [x, y, w, h]), '#0000ff');
    discs(g, S, B.vias.filter((v) => v[2]), VIA_R, '#0000ff');
    rects(g, S, B.leds.map(([x, y]) => [x, y, 0.62, 0.42]), '#0000ff');
    g.globalCompositeOperation = 'source-over';
    discs(g, S, B.vias, HOLE_R, '#000000');
  };
}

const MAIN = 0xB04A, DARK = 0xB04B;
const MAIN_O = { chip: true, tries: 300, glow: 0.55, parts: 8, stitch: 6, maxLen: 8 };
const DARK_O = { chip: false, tries: 40, glow: 0.3, parts: 2, stitch: 3, maxLen: 6 }; // a few live traces: the handles pulse too
const PCB = { mask0: '#083f23', mask1: '#0e5a32', trace: '#1f8d4c', traceEdge: '#0b4a28', gold: '#d9a63e', goldHi: '#f6d27a', hole: '#04120a', pin: '#c9cdd1', chip: '#151816', chipHi: '#2a2e2b', silk: '#e4eee6', led: '#d8ffe6' };
const BLACK = { mask0: '#0b110e', mask1: '#131b16', trace: '#3a2a12', traceEdge: '#0b0f0c', gold: '#b88a30', goldHi: '#e0b860', hole: '#050806', pin: '#9aa0a4', chip: '#0c0e0d', chipHi: '#1d201e', silk: '#8c968e', led: '#c8ffd8' };

// draw: green sparkles popping off the board as it boots
const DRAW_SPARK = { spread: 0.04, life: 0.35, size: 0.008, size1: 0.002, color: '#eafff2', color2: GREEN, kind: 2, drag: 3 };
// inspect: data pulses race along the live traces (fx.run: thin, fast, sharp bands on the trace masks), a second boot
// pulse, then sparks at the tip
const INSPECT_T = { rifle: [0.3, 1.3], M9: [0.45, 1.5], BF: [0.35, 1.35], KB: [0.45, 1.5] };
const SPARK = { pos: null, spread: 0.12, life: 0.45, size: 0.01, size1: 0.002, color: '#eafff2', color2: GREEN, kind: 2, drag: 3 };
const spark = (ctx, at, n) => { SPARK.pos = ctx.vm.at(at); ctx.vm.emit(SPARK, n); }; // at(): shared vector, read at once

export default {
  id: 'B04', tier: 'B', zh: '电路', en: 'Circuit',
  desc: { zh: '绿色电路板: 铜走线, 过孔, 焊盘, 光脉冲沿走线奔跑; 拔出时从握把启动', en: 'Green circuit board with copper traces, vias and pads; light pulses run along the traces; boots up from the grip on the draw' },
  swatch: '#18c27a',
  layers: {
    primary: {
      albedo: boardAlbedo(MAIN, MAIN_O, PCB), data: boardData(MAIN, MAIN_O), size: 512, scale: 4.2,
      rough: [0.42, 0.22], metal: [0.06, 0.95], edge: ['#46ffa0', 0.12],
      // A: pulses travelling grip -> tip along the live traces; B: vias / pads blinking in a slower counter-wave
      glow: { a: GREEN, b: PALE, ka: 2.1, kb: 1.6, pulse: [4.2, 10, 2.3, -6], k: [0.05, 1.0, 0.08, 0.95] },
    },
    secondary: {
      albedo: boardAlbedo(DARK, DARK_O, BLACK), data: boardData(DARK, DARK_O), size: 256, scale: 6,
      rough: [0.55, 0.25], metal: [0.05, 0.9],
      glow: { a: GREEN, b: PALE, ka: 1.2, kb: 1.4, pulse: [4.2, 10, 2.3, -6], k: [0.05, 1.0, 0.08, 0.9] },
    },
    accent: { albedo: '#d3a23c', rough: [0.24, 0.24], metal: [0.95, 0.95], edge: ['#ffe7a0', 0.12] },
    // trim (the karambit's ring and frame, the bayonet's spine strip and pommel): a deeper gold plating
    trim: { albedo: '#b8862e', rough: [0.28, 0.28], metal: [0.95, 0.95], edge: ['#46ffa0', 0.1] },
  },
  fx: {
    // the trail's outer (tip) colour is the one that shows (additive): a clear green with little blue, so it stays green
    // over light walls instead of going mint-white
    color: GREEN, color2: PALE, trail: ['#1fd860', '#3dff66'], tracer: '#4dff9a', flash: '#9affc0',
    inspectRun: 1.6, run: [3, 3.4, 16],
    drawSound: 'B04:boot',
    draw(ctx) {
      ctx.sweep(0.5, 0.8); // the boot pulse: from the grip to the tip over the trace mask
      ctx.vm.stream(0.45, 22, DRAW_SPARK);
      ctx.sound('shimmer');
    },
  },
  inspect: Object.fromEntries(Object.entries(INSPECT_T).map(([w, [a, b]]) => [w, { events: [
    [a, (ctx) => { ctx.sweep(0.45, 0.6); ctx.sound('B04:data'); }],
    [b, (ctx) => { spark(ctx, 'tip', 10); ctx.flash(0.3, 0.35); }],
  ] }])),
  registerAudio(engine, key) {
    // power-on: a soft rising hum, then three quick square blips climbing (low-passed), a tiny relay click
    engine.register(key, 'B04:boot', (v) => {
      v.tone(0, 0.35, { f: 110, f1: 220, gain: 0.035, attack: 0.05 });
      const lp = v.ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.connect(v.out);
      [[0.1, 1318.5], [0.16, 1760], [0.22, 2637]].forEach(([at, f]) => { const b = v.tone(at, 0.07, { type: 'square', f, gain: 0.02, attack: 0.003 }); b.g.disconnect(); b.g.connect(lp); });
      v.click(0.02, { f: 3200, q: 3, gain: 0.08 }); v.click(0.3, { f: 4200, q: 4, gain: 0.05 });
    }, { gain: 0.8 });
    // inspect data pulse: a fast chirp run
    engine.register(key, 'B04:data', (v) => {
      const lp = v.ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3000; lp.connect(v.out);
      for (let i = 0; i < 6; i++) { const b = v.tone(i * 0.045, 0.04, { type: 'square', f: 1568 * 2 ** ((i % 3) * 4 / 12), gain: 0.014, attack: 0.002 }); b.g.disconnect(); b.g.connect(lp); }
    }, { gain: 0.8 });
  },
};
