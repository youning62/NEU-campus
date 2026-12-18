// Boston rowhouse facade generator (Back Bay / Fenway / South End type, 1880-1910): brick or brownstone fronts,
// round or angled bow fronts, raised parlor floor with stoop, English basement, window hoods/lintels, bracketed
// metal cornice, optional mansard with dormers. Everything goes into a campusNorth Builder through the east kit.
//
//   import { rowhouse } from '../_kit/rowhouse.js';
//   rowhouse(K, B, E, u0, u1, spec)   // E = edgeFrame of the street wall (outward normal = street), facade from u0..u1
//
// spec (all metres; every field optional except floors):
// {
//   floors: [2.2, 3.9, 3.4, 3.2, 3.0],   // storey heights from grade (y=0) upward; floors[0] = garden/basement level
//   wall: 'brickBack', base: 'brownstoneE', baseTop: 2.2,  // wall material; base material up to baseTop (water table)
//   trim: 'brownstoneE',                  // lintels / sills / hoods / bow trim
//   bays: 3,                              // window bays on the flat part (excl. bow)  – or bayU: [u...] explicit centres
//   win: { w: 1.05, h: [1.3, 2.4, 2.1, 1.9, 1.7], style: 'hood' | 'flat' | 'key' | 'arch' | 'surround' | 'none' },
//   bow: { type: 'round' | 'angled', u0: 0.4, u1: 5.2, depth: 1.5, from: 0, to: 4, wins: 3 },  // u relative to facade start
//   door: { u: 5.8, w: 1.2, h: 2.8, floor: 1, arch: true, transom: true },  // u = centre (rel.); door texture + sash transom
//   stoop: { u: 5.8, w: 1.8, depth: 3.2, mat: 'brownstoneE', rail: true },  // up to floor `door.floor` level
//   cornice: { h: 0.7, depth: 0.55, brackets: true, color: '#3a332c' },     // null -> simple brick parapet
//   mansard: { h: 3.2, mat: 'slate', dormers: 2, dormerW: 1.1 },            // adds a storey above the cornice
//   parapet: 0.6,
//   uOff: 0,                              // texture u offset (to continue brick texture between neighbours)
// }
// Returns { top: y of cornice top (or mansard top), doorU, floorsY: [y...] } so callers can add roofs / extras.
import { holedWall, windowTrim, edgeFrame, P3 } from './index.js';

export function rowhouse(K, B, E, u0, u1, S) {
  const fl = S.floors, nF = fl.length;
  const Y = [0]; for (const h of fl) Y.push(Y[Y.length - 1] + h);
  const H = Y[nF];
  const wall = S.wall || 'brickBack', trim = S.trim || 'brownstoneE', base = S.base || trim, baseTop = S.baseTop ?? Y[1];
  const W = u1 - u0, uOff = S.uOff || 0;
  const win = { w: 1.05, style: 'hood', ...(S.win || {}) };
  const winH = (f) => (Array.isArray(win.h) ? win.h[f] : win.h) || Math.min(2.2, fl[f] * 0.58);
  const winY0 = (f) => Y[f] + (f === 0 ? Math.max(0.35, fl[0] - winH(0) - 0.35) : Math.max(0.6, (fl[f] - winH(f)) * 0.42));
  const bow = S.bow ? { type: 'angled', depth: 1.4, from: 0, to: nF - 1, wins: 3, ...S.bow } : null;
  const door = S.door ? { w: 1.2, h: 2.7, floor: 1, arch: false, color: '#2b2622', transom: true, ...S.door } : null;

  // ---- flat-part window bay centres
  let bayU = S.bayU ? S.bayU.slice() : null;
  if (!bayU) {
    const lo = bow ? bow.u1 : 0, hi = W;
    const free = [];
    const n = S.bays ?? (bow ? 1 : 3);
    // leave the door bay out of the window list if the door sits on the flat part
    const span = hi - lo;
    for (let i = 0; i < n; i++) free.push(lo + span * (i + 0.5) / n);
    bayU = free;
  }
  // ---- holes on the flat wall
  const holes = [];
  let ci = Math.round((u0 + (S.uOff || 0)) * 7) % 16;
  const flat = (u, f, w = win.w, h = winH(f), y0 = winY0(f)) => holes.push({ u0: u - w / 2, u1: u + w / 2, y0, y1: y0 + h, arch: win.style === 'arch', f, glass: 'sash', cell: (ci++ * 5) % 16 });
  for (let f = 0; f < nF; f++) for (const u of bayU) {
    if (door && f === door.floor && Math.abs(u - door.u) < (door.w + win.w) / 2 + 0.1) continue;
    flat(u0 + u, f);
  }
  let doorHole = null;
  if (door) {
    const yD = Y[door.floor];
    doorHole = { u0: u0 + door.u - door.w / 2, u1: u0 + door.u + door.w / 2, y0: yD, y1: yD + door.h + (door.transom ? 0.6 : 0), arch: door.arch, door: true, glass: 'door', cell: -1, transom: door.transom ? 'sash' : null, tcell: 3 };
    holes.push(doorHole);
  }
  // ---- flat wall pieces (skip the bow span; the bow has its own walls from its `from` to `to` floors)
  const segs = bow ? [[0, bow.u0], [bow.u1, W]] : [[0, W]];
  for (const [a, b] of segs) if (b - a > 0.01) {
    holedWall(B, base, E, uOff, 0, baseTop, holes, { u0: u0 + a, u1: u0 + b, revealMat: trim });
    holedWall(B, wall, E, uOff, baseTop, H, holes, { u0: u0 + a, u1: u0 + b, revealMat: wall });
  }
  if (bow) { // wall above / below the bow floors behind it
    const yb0 = Y[bow.from], yb1 = Y[bow.to + 1];
    if (yb0 > 0) holedWall(B, base, E, uOff, 0, yb0, holes, { u0: u0 + bow.u0, u1: u0 + bow.u1 });
    if (yb1 < H) holedWall(B, wall, E, uOff, yb1, H, holes, { u0: u0 + bow.u0, u1: u0 + bow.u1 });
    buildBow(K, B, E, u0, bow, Y, wall, base, baseTop, trim, win, winH, winY0, uOff);
  }
  // ---- glass, trim
  for (const h of holes) {
    if (h.door) continue;
    if (win.style !== 'none') windowTrim(B, trim, E, h, h.arch ? 'arch' : win.style);
  }
  if (door) windowTrim(B, trim, E, doorHole, door.arch ? 'arch' : 'surround', { sill: false });
  // ---- string course at base top
  B.boxE(trim, E, u0, u1, baseTop - 0.12, baseTop + 0.04, 0, 0.08, { ends: false });
  // ---- stoop
  if (S.stoop && door) stoop(K, B, E, u0 + (S.stoop.u ?? door.u), Y[door.floor], { w: Math.max(door.w + 0.5, 1.7), depth: 3.0, mat: base, rail: true, ...S.stoop });
  // ---- cornice / parapet / mansard
  let top = H;
  if (S.cornice !== null) {
    const c = { h: 0.7, depth: 0.5, brackets: true, color: '#3a332c', ...(S.cornice || {}) };
    const sw = K.paint(c.color);
    const ext = bow ? Math.max(bow.depth, 0) : 0;
    K.pbox(B, sw, E, u0, u1, H, H + c.h * 0.35, 0, 0.18, { ends: false });           // frieze
    K.pbox(B, sw, E, u0, u1, H + c.h * 0.7, H + c.h, 0, c.depth + 0.05, { ends: true }); // corona
    if (c.brackets) for (let u = u0 + 0.35; u < u1 - 0.2; u += Math.max(0.7, W / Math.round(W / 0.9))) K.pbox(B, sw, E, u - 0.07, u + 0.07, H + c.h * 0.3, H + c.h * 0.7, 0, c.depth, {});
    void ext;
    top = H + c.h;
  }
  if (S.parapet) { holedWall(B, wall, E, uOff, top, top + S.parapet, [], { u0, u1 }); B.boxE(trim, E, u0, u1, top + S.parapet, top + S.parapet + 0.08, -0.25, 0.04, {}); top += S.parapet + 0.08; }
  if (S.mansard) top = mansard(K, B, E, u0, u1, top, S.mansard, trim);
  return { top, H, floorsY: Y, doorU: door ? u0 + door.u : null };
}

/** glass pane set back in a hole (sash texture for small windows, darker glass for big ones) */
export function glassIn(B, E, h, d = 0.18, mat = 'sash') {
  if (h.arch) {
    const R = (h.u1 - h.u0) / 2, uc = (h.u0 + h.u1) / 2, yr = h.y1 - R;
    B.quad(mat, P3(E, h.u0, h.y0, -d), P3(E, h.u1, h.y0, -d), P3(E, h.u1, yr, -d), P3(E, h.u0, yr, -d), [h.u0, h.y0], [h.u1, h.y0], [h.u1, yr], [h.u0, yr], [E.nx, 0, E.nz]);
    const K = 8;
    for (let k = 0; k < K; k++) {
      const a0 = Math.PI * k / K, a1 = Math.PI * (k + 1) / K;
      const p = (a) => P3(E, uc + R * Math.cos(a), yr + R * Math.sin(a), -d);
      B.tri(mat, P3(E, uc, yr, -d), p(a0), p(a1), [uc, yr], [uc + R * Math.cos(a0), yr + R * Math.sin(a0)], [uc + R * Math.cos(a1), yr + R * Math.sin(a1)], [E.nx, 0, E.nz]);
    }
    return;
  }
  B.quad(mat, P3(E, h.u0, h.y0, -d), P3(E, h.u1, h.y0, -d), P3(E, h.u1, h.y1, -d), P3(E, h.u0, h.y1, -d), [h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1], [E.nx, 0, E.nz]);
}

function buildBow(K, B, E, u0, bow, Y, wall, base, baseTop, trim, win, winH, winY0, uOff) {
  const a = u0 + bow.u0, b = u0 + bow.u1, w = b - a, d = bow.depth;
  // outline points in (u, d)
  let pts;
  if (bow.type === 'round') {
    pts = []; const n = 7;
    for (let i = 0; i <= n; i++) { const t = Math.PI * i / n; pts.push([a + w / 2 - Math.cos(t) * w / 2, Math.sin(t) * d]); }
  } else {
    const s = Math.min(d * 0.9, w * 0.28);
    pts = [[a, 0], [a + s, d], [b - s, d], [b, 0]];
  }
  const P = (p) => [E.ax + E.tx * p[0] + E.nx * p[1], E.az + E.tz * p[0] + E.nz * p[1]];
  const y0 = Y[bow.from], y1 = Y[bow.to + 1];
  const nSeg = pts.length - 1;
  // which segments carry windows: centre `wins` segments
  const wantW = Math.min(bow.wins, nSeg), first = Math.floor((nSeg - wantW) / 2);
  for (let i = 0; i < nSeg; i++) {
    const F = edgeFrame(P(pts[i]), P(pts[i + 1]));
    const holes = [];
    if (i >= first && i < first + wantW && F.L > 0.7) {
      for (let f = bow.from; f <= bow.to; f++) {
        const ww = Math.min(win.w, F.L - 0.35), hh = winH(f), yy = winY0(f);
        holes.push({ u0: F.L / 2 - ww / 2, u1: F.L / 2 + ww / 2, y0: yy, y1: yy + hh, glass: 'sash', cell: (i * 3 + f * 5) % 16 });
      }
    }
    const bt = Math.min(Math.max(baseTop, y0), y1);
    if (bt > y0) holedWall(B, base, F, uOff, y0, bt, holes, { revealMat: trim });
    holedWall(B, wall, F, uOff, bt, y1, holes, { revealMat: wall });
    for (const h of holes) { if (win.style !== 'none') windowTrim(B, trim, F, h, win.style === 'arch' ? 'flat' : win.style); }
  }
  // bow roof / floor caps
  const ring = pts.map(P);
  B.flat('roofTar', ring.slice().reverse(), y1 + 0.001);
  if (y0 > 0.01) B.flat(base, ring.slice().reverse(), y0, null, true);
}

/** brownstone stoop: straight run of steps perpendicular to the facade, up to landing at yTop, with cheek walls + railings */
export function stoop(K, B, E, uc, yTop, { w = 1.8, depth = 3.0, mat = 'brownstoneE', rail = true, railColor = '#151515', landing = 1.1 } = {}) {
  const n = Math.max(3, Math.round(yTop / 0.18)), rise = yTop / n, run = (depth - landing) / Math.max(1, n - 1);
  B.boxE(mat, E, uc - w / 2, uc + w / 2, 0, yTop, 0, landing, {});
  for (let i = 0; i < n - 1; i++) B.boxE(mat, E, uc - w / 2, uc + w / 2, 0, yTop - rise * (i + 1), landing + run * i, landing + run * (i + 1), {});
  // cheek walls
  for (const s of [-1, 1]) {
    const uu = uc + s * (w / 2 + 0.12);
    B.boxE(mat, E, uu - 0.12, uu + 0.12, 0, yTop + 0.25, 0, landing, {});
    for (let i = 0; i < n - 1; i++) B.boxE(mat, E, uu - 0.12, uu + 0.12, 0, yTop - rise * (i + 1) + 0.25, landing + run * i, landing + run * (i + 1), { ends: false });
  }
  if (rail) { // iron rails on top of cheek walls (sloped bar + balusters)
    const sw = K.paint(railColor);
    for (const s of [-1, 1]) {
      const uu = uc + s * (w / 2 + 0.12);
      for (let i = 0; i <= n; i += 2) {
        const dd = i === 0 ? 0.1 : landing + run * (i - 1), yy = (i === 0 ? yTop : yTop - rise * i) + 0.25;
        K.pbox(B, sw, E, uu - 0.015, uu + 0.015, yy, yy + 0.9, dd - 0.015, dd + 0.015, { top: false, bottom: false });
      }
      // handrail as thin sloped quad strip
      const a0 = P3(E, uu, yTop + 1.15, 0.1), a1 = P3(E, uu, 0.25 + 0.9 + rise, depth - 0.1);
      const o = [E.tx * 0.025, 0, E.tz * 0.025];
      K.pq(B, sw, [a0[0] - o[0], a0[1], a0[2] - o[2]], [a0[0] + o[0], a0[1], a0[2] + o[2]], [a1[0] + o[0], a1[1], a1[2] + o[2]], [a1[0] - o[0], a1[1], a1[2] - o[2]], [0, 1, 0]);
    }
  }
}

/** mansard storey above y0: steep slate face set back `inset`, with dormers; returns top y */
export function mansard(K, B, E, u0, u1, y0, { h = 3.2, mat = 'slate', dormers = 2, dormerW = 1.1, inset = 0.9, flatTop = true, color = '#3a332c' } = {}, trim = 'brownstoneE') {
  const y1 = y0 + h;
  const A = P3(E, u0, y0, 0), Bp = P3(E, u1, y0, 0), C = P3(E, u1, y1, -inset), D = P3(E, u0, y1, -inset);
  // slope with dormer gaps: draw full slope, then dormers in front (dormer boxes hide the slope behind them)
  B.quad(mat, A, Bp, C, D, [u0, 0], [u1, 0], [u1, h], [u0, h], [E.nx, 0.5, E.nz]);
  const sw = K.paint(color);
  for (let i = 0; i < dormers; i++) {
    const uc = u0 + (u1 - u0) * (i + 0.5) / dormers, dw = dormerW + 0.3;
    const dy0 = y0 + 0.25, dy1 = y0 + h * 0.8;
    K.pbox(B, sw, E, uc - dw / 2, uc + dw / 2, dy0, dy1, -inset * 0.9, 0.12, { back: false });
    B.boxE('sash', E, uc - dormerW / 2, uc + dormerW / 2, dy0 + 0.25, dy1 - 0.25, 0.121, 0.13, { top: false, bottom: false, ends: false });
    K.pbox(B, sw, E, uc - dw / 2 - 0.08, uc + dw / 2 + 0.08, dy1, dy1 + 0.18, -inset * 0.9, 0.22, {}); // dormer cap
  }
  if (flatTop) B.flat('roofTar', [[D[0], D[2]], [C[0], C[2]], [C[0] - E.nx * 6, C[2] - E.nz * 6], [D[0] - E.nx * 6, D[2] - E.nz * 6]], y1);
  return y1;
}
