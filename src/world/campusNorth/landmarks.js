// Hand-modeled landmarks: Symphony Hall, Horticulture Hall, Huntington Theatre, NEC (Jordan Hall,
// St. Botolph Building), Museum of Fine Arts, YMCA, East Village, Gainsborough Garage, Fenway Center.
import { cw, edgeFrame, P3, offsetPoly, simplify } from './kit.js';
import { building, relabel, yawTo, windowTrim } from './facade.js';
import { column, colonnade, entablature, pediment, balustrade, dome, appealStatue } from './classical.js';
import { signQuad } from './signs.js';
import { centroid, rng, signedArea, pointInPoly as pointIn } from '../../core/util.js';

const onEdge = (E, x, z, tol = 2.5) => {
  const t = (x - E.ax) * E.tx + (z - E.az) * E.tz, d = Math.abs((x - E.ax) * E.nx + (z - E.az) * E.nz);
  return d < tol && t > -tol && t < E.L + tol;
};
const proj = (E, x, z) => (x - E.ax) * E.tx + (z - E.az) * E.tz;
const W2 = (E, u, d) => [E.ax + E.tx * u + E.nx * d, E.az + E.tz * u + E.nz * d];

let R = rng(7);
function hole(u, y0, w, h, o = {}) { return { u0: u - w / 2, u1: u + w / 2, y0, y1: y0 + h, glass: 'glassW', cell: (R() * 16) | 0, ...o }; }
function label(ctx, name, zh, at, look, poly, kind = 'landmark') {
  const c = poly ? centroid(poly) : look;
  relabel(ctx, name, { zh, priority: 2, kind, poly, x: c[0], z: c[1], teleport: { x: at[0], z: at[1], yaw: yawTo(at[0], at[1], look[0], look[1]) } });
}

export function buildLandmarks(ctx, env, byId, chunkOf) {
  const B = env.B;
  // each landmark's primary OSM id: skip landmarks a per-building module has taken over (filtered out of ctx.data)
  const KEY = { symphony: 'w29560864', horticulture: 'w29741813', theatre: 'w181035324', nec: 'w29551776', ymca: 'w29865786',
    eastVillage: 'w485216231', garage: 'w29719023', fenwayCenter: 'w212126995', mfa: 'r63938' };
  const run = (name, fn) => {
    if (KEY[name] && !byId.has(KEY[name])) return;
    try { fn(); } catch (e) { console.warn('[campusNorth] landmark failed', name, e); }
  };
  B.chunk = 'e';
  run('symphony', () => symphony(ctx, env, byId));
  run('horticulture', () => horticulture(ctx, env, byId));
  run('theatre', () => theatre(ctx, env, byId));
  run('nec', () => nec(ctx, env, byId));
  run('ymca', () => ymca(ctx, env, byId));
  run('eastVillage', () => eastVillage(ctx, env, byId));
  run('garage', () => garage(ctx, env, byId));
  B.chunk = 'm';
  run('fenwayCenter', () => fenwayCenter(ctx, env, byId));
  B.chunk = 'w';
  run('mfa', () => mfa(ctx, env, byId));
}

// ------------------------------------------------------------------ Symphony Hall (McKim, Mead & White, 1900)
function symphony(ctx, env, byId) {
  const B = env.B, sb = byId.get('w29560864'), rb = byId.get('w240474014');
  const T = 'limestone';
  const rect = cw(rb.p);
  const H = 22.6, g = 5.4;
  building(env, sb.p, {
    osm: sb, name: 'Symphony Hall', wall: 'brickOrange', trim: T, plinth: 'granite', g, floors: 2, h: H, parapet: 1.3,
    win: { w: 2.3, h: 6.8, sillH: 1.7, bay: 5.2, arch: true, lintel: 'arch', glass: 'glassW' },
    gwin: { w: 1.5, h: 2.4, y0: 1.3, lintel: 'key' },
    pilasters: true, cornice: 'classical', entries: null, rooftop: false, bands: 'one',
    edgeHook(E) {
      if (onEdge(E, 305, -356)) return massAve(E);
      if (onEdge(E, 313, -317)) return huntington(E);
      return null;
    },
  });
  // --- Mass Ave front: projecting Ionic portico
  function massAve(E) {
    const uc = E.L / 2, holes = [], trims = [];
    const pairs = [-10, -3.3, 3.3, 10];
    for (let k = -5; k <= 5; k++) {
      const u = uc + k * 5.6;
      if (u < 2 || u > E.L - 2) continue;
      const upper = hole(u, g + 1.7, 2.3, 6.8, { arch: true }); holes.push(upper); trims.push([upper, { lintel: 'arch' }]);
      if (Math.abs(k) <= 1) holes.push(hole(u, 0.9, 2.8, 4.3, { arch: true, glass: 'door', cell: -1, transom: 'glassW', tcell: 3 }));
      else { const gh = hole(u, 1.3, 1.5, 2.4); holes.push(gh); trims.push([gh, { lintel: 'key' }]); }
    }
    return {
      holes, trims, noPilasters: true,
      after(E) {
        for (const p of pairs) for (const s of [-0.65, 0.65]) B.boxE(T, E, uc + p + s - 0.38, uc + p + s + 0.38, 0.9, 12.5, 0, 0.18, { bottom: false });
        B.boxE('granite', E, uc - 12.6, uc + 12.6, 0, 0.9, 0, 5.4);
        for (let k = 0; k < 2; k++) B.boxE('granite', E, uc - 12.6 + k * 0.1, uc + 12.6 - k * 0.1, 0, 0.3 * (k + 1), 0, 6.3 - k * 0.45);
        const us = [];
        for (const p of pairs) us.push(uc + p - 0.65, uc + p + 0.65);
        colonnade(B, T, E, us, 4.3, 0.9, 11.6, 0.52, { order: 'ionic', mat: 'trim' });
        for (const u of us) { const [x, z] = W2(E, u, 4.3); ctx.colliders.addCircle(x, z, 0.6, 0, 13); }
        entablature(B, T, E, uc - 12, uc + 12, 12.5, 0, 5.0, { h: 2.3 });
        for (const s of [-1, 1]) B.boxE(T, E, uc + s * 12 - 0.7, uc + s * 12 + 0.7, 0.9, 12.5, 0, 5.0, { bottom: false });
        const rct = env.signs.add('SYMPHONY HALL', { font: '600 76px "Times New Roman", Georgia, serif', fg: '#5b4c3a', h: 96, letterSpacing: 10 });
        signQuad(B, 'sign', E, rct, uc, 13.33, 0.68, 5.02);
        balustrade(B, T, E, uc - 12.3, uc + 12.3, 14.8, 4.75);
        const p0 = W2(E, uc - 12.6, 0), p1 = W2(E, uc + 12.6, 0), p2 = W2(E, uc + 12.6, 5.4), p3 = W2(E, uc - 12.6, 5.4);
        ctx.walkable.addFlat([p0, p1, p2, p3], 0.9);
        const q2 = W2(E, uc + 12.6, 6.3), q3 = W2(E, uc - 12.6, 6.3);
        ctx.walkable.addFlat([p3, p2, q2, q3], 0.45);
      },
    };
  }
  // --- Huntington Ave end: temple front with engaged columns and pediment (gable end of the hall)
  function huntington(E) {
    const ua = Math.min(proj(E, rect[0][0], rect[0][1]), ...rect.map((p) => proj(E, p[0], p[1])).filter((u) => u > -1 && u < E.L + 1).concat([1e9]));
    const ends = rect.filter((p) => onEdge(E, p[0], p[1], 3)).map((p) => proj(E, p[0], p[1])).sort((a, b) => a - b);
    const u0 = ends.length >= 2 ? ends[0] : E.L * 0.25, u1 = ends.length >= 2 ? ends[ends.length - 1] : E.L * 0.75;
    void ua;
    const cols = [];
    for (let i = 0; i < 6; i++) cols.push(u0 + 1.4 + (i * (u1 - u0 - 2.8)) / 5);
    const holes = [], trims = [];
    for (let i = 0; i < 5; i++) {
      const u = (cols[i] + cols[i + 1]) / 2;
      const up = hole(u, g + 1.9, 2.0, 6.2, { arch: true }); holes.push(up); trims.push([up, { lintel: 'archThin' }]);
      if (i >= 1 && i <= 3) holes.push(hole(u, 0.15, 2.4, 4.0, { arch: true, glass: 'door', cell: -1, transom: 'glassW', tcell: 3 }));
      else { const gh = hole(u, 1.3, 1.4, 2.4); holes.push(gh); trims.push([gh, { lintel: 'key' }]); }
    }
    for (const u of [u0 / 2, (u1 + E.L) / 2]) {
      if (u < 2 || u > E.L - 2) continue;
      const up = hole(u, g + 1.7, 2.3, 6.8, { arch: true }); holes.push(up); trims.push([up, { lintel: 'arch' }]);
      const gh = hole(u, 1.3, 1.5, 2.4); holes.push(gh); trims.push([gh, { lintel: 'key' }]);
    }
    return {
      holes, trims, noPilasters: true,
      after(E) {
        B.boxE(T, E, u0, u1, g - 0.4, g, 0, 1.35);
        colonnade(B, T, E, cols, 0.6, g, 19.4 - g, 0.55, { order: 'ionic', plinth: true, mat: 'trim' });
        for (const u of [0.4, u0 - 0.5, u1 + 0.5, E.L - 0.4]) B.boxE(T, E, u - 0.4, u + 0.4, g, 19.4, 0, 0.2, { bottom: false });
        entablature(B, T, E, u0 - 0.2, u1 + 0.2, 19.4, 0, 1.35, { h: 1.9 });
        const ap = pediment(B, T, E, u0 - 0.5, u1 + 0.5, 21.3, -0.6, 1.4, { pitch: Math.atan2(26.9 - 21.3, (u1 - u0) / 2 + 0.5), roofMat: 'slate' });
        void ap;
        const rct = env.signs.add('SYMPHONY HALL', { font: '600 76px "Times New Roman", Georgia, serif', fg: '#5b4c3a', h: 96, letterSpacing: 10 });
        signQuad(B, 'sign', E, rct, (u0 + u1) / 2, 20.05, 0.6, 1.37);
        // BSO banners on the wings
        const ban = env.signs.addVertical('BSO', { bg: '#1b2f5e', fg: '#f2e6c8', border: '#c9a24a' });
        for (const u of [u0 / 2, (u1 + E.L) / 2]) {
          B.boxE('dark', E, u - 0.05, u + 0.05, 6.5, 6.6, 0, 1.1);
          const F = { ...E, ax: E.ax + E.nx * 1.0, az: E.az + E.nz * 1.0 };
          signQuad(B, 'sign', F, ban, u, 3.2, 3.3, 0);
        }
      },
    };
  }
  // hall roof: gable over the auditorium rectangle (ridge parallel to Mass Ave)
  let li = 0;
  for (let i = 0; i < 4; i++) if (Math.hypot(rect[(i + 1) % 4][0] - rect[i][0], rect[(i + 1) % 4][1] - rect[i][1]) > Math.hypot(rect[(li + 1) % 4][0] - rect[li][0], rect[(li + 1) % 4][1] - rect[li][1])) li = i;
  const a = rect[li], b = rect[(li + 1) % 4], c = rect[(li + 2) % 4], d = rect[(li + 3) % 4];
  const ye = H - 0.75, yr = 26.9;
  const m1 = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], m2 = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2];
  B.quad('slate', [a[0], ye, a[1]], [b[0], ye, b[1]], [m2[0], yr, m2[1]], [m1[0], yr, m1[1]], [0, 0], [64, 0], [64, 12], [0, 12], [0, 1, 0]);
  B.quad('slate', [c[0], ye, c[1]], [d[0], ye, d[1]], [m1[0], yr, m1[1]], [m2[0], yr, m2[1]], [0, 0], [64, 0], [64, 12], [0, 12], [0, 1, 0]);
  for (const [p, q, m] of [[b, c, m2], [d, a, m1]]) {
    const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
    B.tri('brickOrange', [p[0], ye, p[1]], [q[0], ye, q[1]], [m[0], yr, m[1]], [0, ye], [23, ye], [11.5, yr], [m[0] - (mx - m[0]) * 0 + (m[0] - ((a[0] + b[0] + c[0] + d[0]) / 4)), 0, m[1] - ((a[1] + b[1] + c[1] + d[1]) / 4)]);
  }
  // ridge cap + roof vents (the famous rooftop lanterns are small; keep simple)
  const rd = [m2[0] - m1[0], m2[1] - m1[1]];
  B.box('copper', (m1[0] + m2[0]) / 2, (m1[1] + m2[1]) / 2, Math.hypot(rd[0], rd[1]), 0.5, yr - 0.1, yr + 0.25, Math.atan2(-rd[1], rd[0]));
  // Cohen Wing (modern, 1990s)
  const cb = byId.get('w181035612');
  building(env, cb.p, { osm: cb, name: 'Cohen Wing', wall: 'brickOrange', trim: T, plinth: 'granite', h: 9.1, floors: 2, g: 4.5, parapet: 0.6,
    win: { w: 2.4, h: 2.2, bay: 3.4, glass: 'glassD', lintel: 'none' }, gwin: { w: 2.8, h: 2.8, glass: 'glassD' }, cornice: 'simple', entries: 'auto', entryType: 'canopy', rooftop: true });
  label(ctx, 'Symphony Hall', '波士顿交响乐厅', [334, -388], [304, -352], sb.p);
}

// ------------------------------------------------------------------ Horticulture Hall (1901)
function horticulture(ctx, env, byId) {
  const B = env.B, hb = byId.get('w29741813');
  let front = null;
  const info = building(env, hb.p, {
    osm: hb, name: 'Horticulture Hall', wall: 'brickRed', base: 'limestone', trim: 'limestone', g: 5.2, floors: 3, h: 19.2, parapet: 0.4,
    win: { w: 2.1, h: 4.2, bay: 4.0, arch: true, lintel: 'arch', sillH: 0.9 }, gwin: { w: 1.6, h: 2.6, y0: 1.2, lintel: 'key' },
    twin: { w: 1.5, h: 1.7, arch: false, lintel: 'surround' }, pilasters: true, quoins: true, cornice: 'classical', rooftop: false,
    entries: [{ street: 'Massachusetts Avenue', type: 'arch', w: 2.6, h: 4.2 }],
    edgeHook(E) { if (E.street && E.street.name === 'Massachusetts Avenue' && (!front || E.L > front.L)) front = E; return null; },
  });
  for (const E of info.edges) if (E.street && E.L > 8) balustrade(B, 'limestone', E, 0.5, E.L - 0.5, info.h, -0.05, { h: 1.0 });
  if (front) {
    const uc = front.L / 2;
    const cu = [uc - 5.2, uc - 2.0, uc + 2.0, uc + 5.2];
    B.boxE('limestone', front, uc - 6.0, uc + 6.0, info.g - 0.45, info.g, 0, 1.2);
    colonnade(B, 'limestone', front, cu, 0.62, info.g, info.topWall - 1.3 - info.g, 0.5, { order: 'corinthian', mat: 'trim' });
    entablature(B, 'limestone', front, uc - 6.0, uc + 6.0, info.topWall - 1.3, 0, 1.25, { h: 1.3 });
    pediment(B, 'limestone', front, uc - 6.3, uc + 6.3, info.topWall, -0.4, 1.3, { pitch: 0.36, roofMat: 'copper' });
    const r = env.signs.add('HORTICULTURAL HALL', { font: '600 70px "Times New Roman", Georgia, serif', fg: '#4e4436', h: 90, letterSpacing: 6 });
    signQuad(B, 'sign', front, r, uc, info.topWall - 0.85, 0.42, 1.27);
  }
  label(ctx, 'Horticulture Hall', '园艺大厅', [318, -360], [322, -385], hb.p);
}

// ------------------------------------------------------------------ Huntington Theatre (1925)
function theatre(ctx, env, byId) {
  const B = env.B, tb = byId.get('w181035324');
  const info = building(env, tb.p, {
    osm: tb, name: 'Huntington Avenue Theatre', wall: 'brickRed', base: 'limestone', trim: 'limestone', g: 5.6, floors: 4, h: 18.5,
    win: { w: 1.4, h: 2.0, bay: 3.1, lintel: 'key' }, gwin: { w: 2.0, h: 3.4, arch: true, lintel: 'arch' }, cornice: 'classical', quoins: true,
    entries: [{ street: 'Huntington Avenue', type: 'canopy', w: 6.5, h: 3.2, glass: 'glassD' }], rooftop: true,
  });
  const en = info.entries[0];
  if (en) {
    const E = en.E, uc = en.u;
    // marquee
    B.boxE('dark', E, uc - 5.5, uc + 5.5, 4.0, 5.3, 0, 3.0);
    B.boxE('lampGlow', E, uc - 5.5, uc + 5.5, 3.95, 4.0, 0.2, 2.9, { top: false, ends: false });
    const r = env.signs.add('HUNTINGTON THEATRE', { font: 'bold 70px Helvetica, Arial, sans-serif', fg: '#fff3c4', bg: '#1a1a1a', h: 100, border: '#e0b44a' });
    const F = { ...E, ax: E.ax + E.nx * 3.0, az: E.az + E.nz * 3.0 };
    signQuad(B, 'signGlow', F, r, uc, 4.1, 1.1, 0.02);
    // vertical blade sign
    const v = env.signs.addVertical('HUNTINGTON', { bg: '#7a1420', fg: '#fff2c8', border: '#e0b44a' });
    const bu = uc + 6.8, bw = 1.3, bh = 9.5;
    const blade = { ax: E.ax + E.tx * bu, az: E.az + E.tz * bu, tx: E.nx, tz: E.nz, nx: -E.tx, nz: -E.tz, L: 0 };
    B.boxE('dark', blade, 0.1, 0.2 + bw, 6.4, 6.4 + bh, -0.12, 0.12);
    for (const s of [1, -1]) {
      const F2 = s > 0 ? blade : { ax: blade.ax + blade.tx * (0.3 + bw), az: blade.az + blade.tz * (0.3 + bw), tx: -blade.tx, tz: -blade.tz, nx: -blade.nx, nz: -blade.nz, L: 0 };
      signQuad(B, 'signGlow', F2, v, (0.3 + bw) / 2, 6.4, bh, 0.13);
    }
    const t = [E.ax + E.tx * uc + E.nx * 16, E.az + E.tz * uc + E.nz * 16];
    label(ctx, 'Huntington Avenue Theatre', '亨廷顿剧院', t, [E.ax + E.tx * uc, E.az + E.tz * uc], tb.p);
  }
}

// ------------------------------------------------------------------ New England Conservatory
function nec(ctx, env, byId) {
  const B = env.B, jb = byId.get('w29551776');
  const info = building(env, jb.p, {
    osm: jb, name: 'Jordan Hall Building', wall: 'brickRed', base: 'limestone', trim: 'limestone', g: 5.2, floors: 4, h: 22,
    win: { w: 1.4, h: 2.2, bay: 3.2, lintel: 'key' }, gwin: { w: 1.8, h: 3.2, arch: true, lintel: 'arch' }, twin: { w: 1.3, h: 1.6, lintel: 'none', arch: true },
    cornice: 'classical', pilasters: false, quoins: true,
    entries: [{ street: 'Huntington Avenue', type: 'portico' }, { street: 'Gainsborough Street', type: 'arch', w: 2.4 }], rooftop: true,
  });
  for (const E of info.edges) {
    if (!E.street || E.L < 25) continue;
    const r = env.signs.add('NEW ENGLAND CONSERVATORY', { font: '600 72px "Times New Roman", Georgia, serif', fg: '#3f372c', h: 92, letterSpacing: 8 });
    signQuad(B, 'sign', E, r, E.L / 2, info.topWall - 1.0, 0.62, 0.08);
  }
  const en = info.entries[0];
  if (en) {
    const r = env.signs.add('JORDAN HALL', { font: '600 64px "Times New Roman", Georgia, serif', fg: '#f1e8d0', bg: '#2c3a2c', h: 84, border: '#c8a85a' });
    signQuad(B, 'sign', en.E, r, en.u, 4.3, 0.55, 2.25);
    label(ctx, 'Jordan Hall Building', '新英格兰音乐学院乔丹音乐厅', W2(en.E, en.u, 15), W2(en.E, en.u, 0), jb.p);
  }
  // St. Botolph Building (2017): glass base, terracotta-red brick tower with big punched windows
  const sb = byId.get('w818553218');
  const si = building(env, sb.p, {
    osm: sb, name: 'St. Botolph Building', wall: 'brickBrown', base: 'curtain', trim: 'trim', plinth: null, g: 6.6, floors: 11, h: 41.1, parapet: 1.0,
    win: { w: 2.4, h: 2.1, bay: 3.0, glass: 'glassD', lintel: 'none', sill: false, reveal: 0.35 }, gblank: true, cornice: 'modern', bands: 'one',
    entries: [{ street: 'Saint Botolph Street', type: 'canopy', glass: 'glassD' }], rooftop: true,
  });
  const se = si.entries[0];
  if (se) {
    const r = env.signs.add('NEC  ·  ST. BOTOLPH BUILDING', { font: 'bold 56px Helvetica, Arial, sans-serif', fg: '#ffffff', h: 80 });
    signQuad(B, 'sign', se.E, r, se.u, 4.35, 0.42, 2.1);
  }
  label(ctx, 'St. Botolph Building', '新英格兰音乐学院圣博托尔夫楼', se ? W2(se.E, se.u, 14) : centroid(sb.p), se ? W2(se.E, se.u, 0) : centroid(sb.p), sb.p);
}

// ------------------------------------------------------------------ YMCA (1913)
function ymca(ctx, env, byId) {
  const yb = byId.get('w29865786');
  const poly = [[135.5, -102.0], [187.0, -128.7], [196.8, -112.7], [201.2, -115.1], [205.2, -109.8], [217.1, -97.3], [214.8, -95.5], [182.5, -79.4], [157.4, -69.3], [154.6, -67.9]];
  const info = building(env, poly, {
    osm: yb, name: 'YMCA', wall: 'brickRed', base: 'limestone', trim: 'limestone', g: 5.4, floors: 7, h: 26.7,
    win: { w: 1.2, h: 1.8, bay: 2.6, lintel: 'flat', pair: false }, gwin: { w: 2.1, h: 3.3, arch: true, lintel: 'arch' },
    cornice: 'classical', quoins: true, entries: [{ street: 'Huntington Avenue', type: 'portico' }],
    sign: { text: 'YOUNG MEN\'S CHRISTIAN ASSOCIATION', h: 0.55, y: 5.5, d: 0.06, opts: { font: '600 66px "Times New Roman", Georgia, serif', fg: '#3c342a', h: 86 } },
  });
  const en = info.entries[0];
  if (en) {
    const r = env.signs.add('YMCA', { font: 'bold 90px Helvetica, Arial, sans-serif', fg: '#ffffff', bg: '#c8102e', h: 120 });
    signQuad(env.B, 'signGlow', en.E, r, en.u + 6.5, 4.0, 1.1, 0.08);
    label(ctx, 'YMCA', '基督教青年会', W2(en.E, en.u, 16), W2(en.E, en.u, 0), poly, 'NEU');
  }
}

// ------------------------------------------------------------------ East Village (2014, 17 floors)
function eastVillage(ctx, env, byId) {
  const B = env.B;
  const cream = { wall: 'precast', base: 'curtain', trim: 'trim', plinth: 'granite', g: 5.2, parapet: 1.0,
    win: { w: 1.5, h: 1.75, bay: 2.5, glass: 'glassD', lintel: 'none', sill: false, reveal: 0.25 }, gblank: true, cornice: 'modern', bands: 'one', rooftop: true, entries: null };
  const glass = { wall: 'curtain', base: 'curtain', trim: 'metal', plinth: 'granite', g: 5.2, parapet: 1.0, blankEdges: () => true, cornice: 'modern', bands: false, rooftop: true, entries: null, coping: 'metal' };
  let mainInfo = null;
  for (const [id, sp] of [['w694623409', cream], ['w694623411', cream], ['w694623408', glass], ['w694623410', glass]]) {
    const b = byId.get(id);
    const info = building(env, b.p, { ...sp, osm: b, name: 'East Village ' + id, h: b.h, floors: Math.round((b.h - 6) / 3.33) + 1,
      entries: id === 'w694623409' ? [{ street: 'Saint Botolph Street', type: 'canopy', glass: 'glassD', cw: 7, out: 2.6, w: 3.2, posts: true }] : null });
    if (id === 'w694623409') mainInfo = info;
    if (sp === glass) {
      // vertical metal fins on the glass towers
      for (const E of info.edges) {
        if (E.party || E.L < 3) continue;
        const k = Math.floor(E.L / 1.5);
        for (let i = 1; i < k; i++) { const u = (i * E.L) / k; B.boxE('metal', E, u - 0.05, u + 0.05, 5.2, b.h - 0.6, 0, 0.3, { bottom: false }); }
        for (let y = 5.2; y < b.h - 1; y += 3.33) B.boxE('metal', E, 0, E.L, y, y + 0.25, 0, 0.12, { ends: false });
      }
    }
    // horizontal precast spandrels emphasize floors on the cream parts
    if (sp === cream) for (const E of info.edges) if (!E.party && E.L > 4) for (let y = 5.2 + 3.33 * 4; y < b.h - 2; y += 3.33 * 4) B.boxE('trim', E, 0, E.L, y - 0.15, y + 0.15, 0, 0.12, { ends: false });
  }
  const en = mainInfo && mainInfo.entries[0];
  const outline = byId.get('w485216231');
  if (en) {
    const r = env.signs.add('EAST VILLAGE', { font: 'bold 64px Helvetica, Arial, sans-serif', fg: '#ffffff', h: 84 });
    signQuad(B, 'sign', en.E, r, en.u, 4.75, 0.55, 2.62);
    const n = env.signs.add('Northeastern University', { font: 'bold 54px Helvetica, Arial, sans-serif', fg: '#ffffff', bg: '#c8102e', h: 78 });
    signQuad(B, 'signGlow', en.E, n, en.u, 6.0, 0.6, 0.06);
    label(ctx, 'East Village Residence Hall', '东村宿舍', W2(en.E, en.u, 18), [W2(en.E, en.u, 0)[0], W2(en.E, en.u, 0)[1] - 0], outline.p, 'NEU');
  }
}

// ------------------------------------------------------------------ Gainsborough Parking Garage
function garage(ctx, env, byId) {
  const B = env.B, gb = byId.get('w29719023');
  const lv = 3.3, nl = 4, h = lv * nl + 1.1;
  const info = building(env, gb.p, {
    osm: gb, name: 'Gainsborough Parking Garage', wall: 'concrete', base: 'concrete', trim: 'concrete', plinth: null, g: lv, floors: nl, h, parapet: 1.1,
    cornice: 'none', bands: false, entries: null, rooftop: false, roofMat: 'concrete',
    edgeHook(E) {
      if (E.party || E.L < 1.5) return { holes: [] };
      const holes = [];
      const piers = Math.max(1, Math.round(E.L / 8.5));
      for (let l = 0; l < nl; l++) for (let p = 0; p < piers; p++) {
        const a = (p * E.L) / piers + 0.3, bb = ((p + 1) * E.L) / piers - 0.3;
        holes.push({ u0: a, u1: bb, y0: l * lv + 1.05, y1: (l + 1) * lv - 0.05, glass: 'garage', cell: -1 });
      }
      return { holes, reveal: 1.4 };
    },
  });
  // floor slab edges + light poles on roof
  for (const E of info.edges) if (!E.party && E.L > 1.5) for (let l = 1; l <= nl; l++) B.boxE('concrete', E, 0, E.L, l * lv - 0.05, l * lv + 0.12, 0, 0.1, { ends: false });
  const st = info.edges.filter((e) => e.street).sort((a, b) => b.L - a.L)[0];
  if (st) {
    const r = env.signs.add('P', { font: 'bold 96px Helvetica, Arial, sans-serif', fg: '#ffffff', bg: '#1f4fa0', h: 120, pad: 30 });
    signQuad(B, 'signGlow', st, r, st.L * 0.15, 6.0, 1.6, 0.12);
    const r2 = env.signs.add('GAINSBOROUGH GARAGE', { font: 'bold 60px Helvetica, Arial, sans-serif', fg: '#ffffff', bg: '#c8102e', h: 84 });
    signQuad(B, 'sign', st, r2, st.L * 0.5, 9.0 + 1.1 - 0.5, 0.9, 0.12);
    label(ctx, 'Gainsborough Parking Garage', '盖恩斯伯勒停车场', W2(st, st.L / 2, 14), W2(st, st.L / 2, 0), gb.p, 'NEU');
  }
}

// ------------------------------------------------------------------ Fenway Center (former church)
function obb(poly) {
  let best = null;
  for (let i = 0; i < poly.length; i++) {
    const E = edgeFrame(poly[i], poly[(i + 1) % poly.length]);
    if (E.L < 2) continue;
    let mu = 1e9, Mu = -1e9, mv = 1e9, Mv = -1e9;
    for (const p of poly) { const u = (p[0] - E.ax) * E.tx + (p[1] - E.az) * E.tz, v = (p[0] - E.ax) * E.nx + (p[1] - E.az) * E.nz; mu = Math.min(mu, u); Mu = Math.max(Mu, u); mv = Math.min(mv, v); Mv = Math.max(Mv, v); }
    const A = (Mu - mu) * (Mv - mv);
    if (!best || A < best.A) best = { A, E, mu, Mu, mv, Mv };
  }
  return best;
}
function fenwayCenter(ctx, env, byId) {
  const B = env.B, fb = byId.get('w212126995');
  const he = 11;
  const o = obb(cw(simplify(fb.p, 0.3)));
  const E = o.E;
  const long = o.Mu - o.mu > o.Mv - o.mv;
  const C = (u, v) => [E.ax + E.tx * u + E.nx * v, E.az + E.tz * u + E.nz * v];
  const rectP = [C(o.mu, o.mv), C(o.Mu, o.mv), C(o.Mu, o.Mv), C(o.mu, o.Mv)];
  const info = building(env, rectP, {
    osm: fb, name: 'Fenway Center', wall: 'brickRed', base: 'brickRed', trim: 'brownstone', plinth: 'brownstone', g: 3.2, floors: 2, h: he, parapet: 0.3,
    win: { w: 1.5, h: 4.6, bay: 3.6, arch: true, lintel: 'arch', sillH: 0.8 }, gwin: { w: 0.9, h: 1.4, y0: 1.1, arch: true, lintel: 'archThin' },
    cornice: 'simple', bands: true, rooftop: false, entries: 'auto', entryType: 'arch', noParty: true,
  });
  const ins = 0.0;
  let corners;
  if (long) corners = [C(o.mu + ins, o.mv + ins), C(o.Mu - ins, o.mv + ins), C(o.Mu - ins, o.Mv - ins), C(o.mu + ins, o.Mv - ins)];
  else corners = [C(o.mu + ins, o.Mv - ins), C(o.mu + ins, o.mv + ins), C(o.Mu - ins, o.mv + ins), C(o.Mu - ins, o.Mv - ins)];
  // corners: a-b long side, b-c short side
  const [a, b2, c, d] = corners;
  const wdt = Math.hypot(c[0] - b2[0], c[1] - b2[1]);
  const ye = he + 0.3, yr = ye + (wdt / 2) * 1.1;
  const m1 = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], m2 = [(b2[0] + c[0]) / 2, (b2[1] + c[1]) / 2];
  const ov = 0.5;
  const ext = (p, q) => [p[0] + (p[0] - q[0]) / Math.hypot(p[0] - q[0], p[1] - q[1]) * ov, p[1] + (p[1] - q[1]) / Math.hypot(p[0] - q[0], p[1] - q[1]) * ov];
  const A2 = ext(a, d), Bq = ext(b2, c), Cq = ext(c, b2), D2 = ext(d, a);
  B.quad('slate', [A2[0], ye - 0.3, A2[1]], [Bq[0], ye - 0.3, Bq[1]], [m2[0], yr, m2[1]], [m1[0], yr, m1[1]], [0, 0], [30, 0], [30, 10], [0, 10], [0, 1, 0]);
  B.quad('slate', [Cq[0], ye - 0.3, Cq[1]], [D2[0], ye - 0.3, D2[1]], [m1[0], yr, m1[1]], [m2[0], yr, m2[1]], [0, 0], [30, 0], [30, 10], [0, 10], [0, 1, 0]);
  // gable ends with rose window on the street-facing end
  const ends = [[b2, c, m2], [d, a, m1]];
  let best = null;
  for (const [p, q, m] of ends) {
    const G = edgeFrame(p, q);
    // outward normal should point away from the other ridge end
    const other = m === m2 ? m1 : m2;
    if ((other[0] - m[0]) * G.nx + (other[1] - m[1]) * G.nz > 0) { G.nx = -G.nx; G.nz = -G.nz; }
    B.tri('brickRed', [p[0], ye - 0.3, p[1]], [q[0], ye - 0.3, q[1]], [m[0], yr, m[1]], [0, ye], [wdt, ye], [wdt / 2, yr], [G.nx, 0, G.nz]);
    const st = env.street({ ...G, ax: p[0], az: p[1], tx: (q[0] - p[0]) / wdt, tz: (q[1] - p[1]) / wdt, L: wdt });
    if (st && (!best || st.dist < best.st.dist)) best = { G, p, q, m, st };
  }
  if (best) {
    const { p, q } = best;
    const tx = (q[0] - p[0]) / wdt, tz = (q[1] - p[1]) / wdt;
    const G = { ax: p[0], az: p[1], tx, tz, nx: best.G.nx, nz: best.G.nz, L: wdt };
    // make frame right-handed for quads: if t != right-of-normal, flip direction
    if (Math.abs(G.nx - (-tz)) > 0.5) { G.ax = q[0]; G.az = q[1]; G.tx = -tx; G.tz = -tz; }
    const uc = wdt / 2, yc = ye + (yr - ye) * 0.38, rr = Math.min(2.2, wdt * 0.14);
    const K = 24;
    for (let k = 0; k < K; k++) {
      const a0 = (k / K) * Math.PI * 2, a1 = ((k + 1) / K) * Math.PI * 2;
      const pt = (an, r2, dd) => P3(G, uc + Math.cos(an) * r2, yc + Math.sin(an) * r2, dd);
      B.tri('glassW', pt(0, 0, 0.05), pt(a0, rr, 0.05), pt(a1, rr, 0.05), [0.62, 0.62], [0.62 + Math.cos(a0) * 0.12, 0.62 + Math.sin(a0) * 0.12], [0.62 + Math.cos(a1) * 0.12, 0.62 + Math.sin(a1) * 0.12], [G.nx, 0, G.nz]);
      B.quad('brownstone', pt(a0, rr, 0.12), pt(a1, rr, 0.12), pt(a1, rr + 0.35, 0.12), pt(a0, rr + 0.35, 0.12), [0, 0], [1, 0], [1, 1], [0, 1], [G.nx, 0, G.nz]);
      if (k % 3 === 0) { const c0 = pt(a0, rr * 0.5, 0.1); B.boxAxes('brownstone', c0, [Math.cos(a0) * G.tx, Math.sin(a0), Math.cos(a0) * G.tz], [G.nx, 0, G.nz], [-Math.sin(a0) * G.tx, Math.cos(a0), -Math.sin(a0) * G.tz], rr * 0.5, 0.05, 0.05); }
    }
    // raking trim
    for (const s of [-1, 1]) {
      const p0 = P3(G, s < 0 ? -0.3 : wdt + 0.3, ye - 0.3, 0.15), p1 = P3(G, uc, yr + 0.2, 0.15);
      const c0 = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2];
      const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
      const dir = [(p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L, (p1[2] - p0[2]) / L];
      const n = [G.nx, 0, G.nz];
      const up = [dir[1] * n[2] - dir[2] * n[1], dir[2] * n[0] - dir[0] * n[2], dir[0] * n[1] - dir[1] * n[0]];
      B.boxAxes('brownstone', c0, dir, up, n, L / 2, 0.18, 0.18);
    }
    // cross on the apex
    const ap = P3(G, uc, yr + 0.2, 0);
    B.box('dark', ap[0], ap[2], 0.12, 0.12, yr, yr + 1.8, Math.atan2(-G.tz, G.tx));
    B.box('dark', ap[0], ap[2], 0.9, 0.12, yr + 1.1, yr + 1.22, Math.atan2(-G.tz, G.tx));
    const r = env.signs.add('FENWAY CENTER', { font: '600 62px "Times New Roman", Georgia, serif', fg: '#f0e6cf', bg: '#3a2418', h: 84, border: '#b08d57' });
    signQuad(B, 'sign', G, r, uc, ye - 1.6, 0.6, 0.15);
    const mid = P3(G, uc, 0, 0);
    label(ctx, 'Fenway Center', '芬威中心', [mid[0] + G.nx * 14, mid[2] + G.nz * 14], [mid[0], mid[2]], fb.p, 'NEU');
  }
}

// ------------------------------------------------------------------ Museum of Fine Arts (Guy Lowell, 1909; Foster wing 2010)
function mfa(ctx, env, byId) {
  const B = env.B, mb = byId.get('r63938');
  // straighten the portico bump out of the front line; we model the portico by hand
  const bump = [[-379.1, 77.2], [-382.3, 78.9], [-380.1, 83.1], [-390.2, 88.4], [-392.5, 84.4], [-395.6, 86.1]];
  const raw = mb.p.filter((p) => !bump.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3));
  const H = 21.5, G = 'granite';
  let front = null, fenway = null;
  const isGlass = (E) => { const mx = E.ax + E.tx * E.L / 2, mz = E.az + E.tz * E.L / 2; return mx > -353 && mz > -48 && mz < 38 && E.L > 3; };
  const info = building(env, raw, {
    osm: mb, name: 'Museum of Fine Arts', wall: G, base: G, trim: G, plinth: 'granitePink', g: 6.5, floors: 2, h: H, parapet: 2.0,
    win: { w: 2.0, h: 4.0, bay: 9.0, sillH: 2.2, lintel: 'surround' }, gwin: { w: 1.4, h: 2.4, y0: 1.6, lintel: 'flat' },
    pilasters: true, pilasterBay: 4.5, cornice: 'classical', bands: 'one', entries: null, rooftop: false, noParty: true,
    edgeHook(E, L) {
      if (onEdge(E, -389, 79, 2)) { front = E; return frontEdge(E); }
      if (onEdge(E, -436, -25, 2)) { fenway = E; return fenwayEdge(E, L); }
      if (isGlass(E)) return { wall: 'curtainG', base: 'curtainG', holes: [], noPilasters: true, after: (E2) => { for (let u = 2; u < E2.L - 1; u += 2.0) B.boxE('metal', E2, u - 0.06, u + 0.06, 0.7, H - 2.6, 0, 0.45, { bottom: false }); } };
      return null;
    },
  });
  // ----- Huntington Ave entrance: recessed wall with doors + projecting Ionic portico + rotunda
  function frontEdge(E) {
    const uc = proj(E, -388.6, 79.0);
    const holes = [], trims = [];
    for (const k of [-1, 0, 1]) holes.push(hole(uc + k * 5.4, 2.0, k ? 2.4 : 3.0, k ? 4.6 : 5.6, { arch: true, glass: 'door', cell: -1, transom: 'glassW', tcell: 2 }));
    for (const k of [-2, 2]) { const w = hole(uc + k * 5.0, 9.0, 1.8, 3.4); holes.push(w); trims.push([w, { lintel: 'surround' }]); }
    // wings of the recessed front: sparse windows
    for (let u = 4; u < E.L - 3; u += 9) {
      if (Math.abs(u - uc) < 13) continue;
      const w = hole(u, 8.7, 2.0, 4.0); holes.push(w); trims.push([w, { lintel: 'surround' }]);
      const gw = hole(u, 1.6, 1.4, 2.4); holes.push(gw); trims.push([gw, { lintel: 'flat' }]);
    }
    return {
      holes, trims,
      after(E) {
        const us = []; for (let i = 0; i < 6; i++) us.push(uc - 8.5 + i * 3.4);
        const dC = 4.4, y0 = 2.0, ytop = 15.6;
        // podium & steps
        B.boxE(G, E, uc - 11, uc + 11, 0, y0, 0, 6.0);
        for (let k = 0; k < 5; k++) B.boxE(G, E, uc - 10.6 + k * 0.08, uc + 10.6 - k * 0.08, 0, y0 - 0.4 * (k + 1) + 0.4, 6.0, 6.0 + (5 - k) * 0.55);
        for (const s of [-1, 1]) B.boxE(G, E, uc + s * 11 - (s > 0 ? 1.2 : 0), uc + s * 11 + (s > 0 ? 0 : 1.2), 0, y0 + 1.0, 0, 8.6);
        colonnade(B, G, E, us, dC, y0, ytop - y0, 0.68, { order: 'ionic', mat: 'stoneSmooth' });
        for (const u of us) { const [x, z] = W2(E, u, dC); ctx.colliders.addCircle(x, z, 0.75, 0, ytop); }
        for (const s of [-1, 1]) B.boxE(G, E, uc + s * 10 - 0.9, uc + s * 10 + 0.9, y0, ytop, 0, 5.4, { bottom: false }); // antae
        entablature(B, G, E, uc - 10.9, uc + 10.9, ytop, 0, 5.4, { h: 2.6 });
        const r = env.signs.add('MUSEUM OF FINE ARTS', { font: '600 78px "Times New Roman", Georgia, serif', fg: '#4a4740', h: 96, letterSpacing: 12 });
        signQuad(B, 'sign', E, r, uc, ytop + 0.88, 0.8, 5.39);
        B.boxE(G, E, uc - 10.5, uc + 10.5, ytop + 2.6, H - 0.3, 0, 4.6); // attic
        B.boxE(G, E, uc - 10.8, uc + 10.8, H - 0.3, H, 0, 4.9);
        // walkable podium + steps
        const sq = (d0, d1) => [W2(E, uc - 10.6, d0), W2(E, uc + 10.6, d0), W2(E, uc + 10.6, d1), W2(E, uc - 10.6, d1)];
        ctx.walkable.addFlat(sq(0, 6.0), y0);
        for (let k = 0; k < 4; k++) ctx.walkable.addFlat(sq(6.0 + k * 0.55, 6.0 + (k + 1) * 0.55), y0 - 0.4 * (k + 1));
        // exhibition banners between the doors
        const cols = ['#c8102e', '#1d4f91', '#e0a526'];
        cols.forEach((c, i) => {
          const v = env.signs.addVertical(i === 1 ? 'MFA' : 'ART', { bg: c, fg: '#ffffff', lh: 100, w: 120 });
          signQuad(B, 'sign', E, v, uc + (i - 1) * 2.7 + (i === 1 ? 0 : 0), 8.2, 4.8, 0.1);
        });
        // rotunda dome behind the portico
        const [dx, dz] = W2(E, uc, -20);
        dome(B, dx, dz, H - 1.5, 10.5, { drumH: 5.5, drumMat: G, domeMat: 'copper', trim: G, rise: 0.45 });
        // Appeal to the Great Spirit, in the forecourt facing Huntington Ave
        const [sx, sz] = W2(E, uc + 1.5, 27);
        appealStatue(B, sx, sz, Math.atan2(E.nx, E.nz));
        ctx.colliders.addBox(sx, sz, 5.4, 2.8, Math.atan2(E.nx, E.nz) + Math.PI / 2, 0, 3.4);
        label(ctx, 'Museum of Fine Arts', '波士顿美术馆', W2(E, uc + 5, 36), W2(E, uc, 0), mb.p);
        ctx.labels.add({ name: 'Appeal to the Great Spirit', zh: '《向大神灵祈求》雕像', x: sx, z: sz, kind: 'landmark', priority: 2, radius: 4,
          teleport: { x: W2(E, uc + 1.5, 36)[0], z: W2(E, uc + 1.5, 36)[1], yaw: yawTo(...W2(E, uc + 1.5, 36), sx, sz) } });
      },
    };
  }
  // ----- Fenway side: Evans Wing colonnade
  function fenwayEdge(E) {
    const us = []; const n = Math.floor((E.L - 14) / 4.2);
    const u0 = (E.L - n * 4.2) / 2;
    for (let i = 0; i <= n; i++) us.push(u0 + i * 4.2);
    const holes = [], trims = [];
    for (let i = 0; i < n; i++) {
      const u = us[i] + 2.1;
      const w = hole(u, 3.2, 2.2, 7.5); holes.push(w); trims.push([w, { lintel: 'flat' }]);
    }
    return {
      holes, trims, noPilasters: true,
      after(E) {
        B.boxE(G, E, us[0] - 2, us[n] + 2, 0, 1.4, 0, 2.6);
        colonnade(B, G, E, us, 1.5, 1.4, 14.2, 0.62, { order: 'ionic', mat: 'stoneSmooth' });
        for (const u of us) { const [x, z] = W2(E, u, 1.5); ctx.colliders.addCircle(x, z, 0.7, 0, 15); }
        entablature(B, G, E, us[0] - 1.2, us[n] + 1.2, 15.6, 0, 2.4, { h: 2.2 });
      },
    };
  }
  // glazed Shapiro courtyard roof (OSM hole)
  if (mb.holes) for (const hpoly of mb.holes) {
    const hp = cw(hpoly);
    B.flat('curtainG', hp, H - 0.6);
    const bb = hp.reduce((a, p) => [Math.min(a[0], p[0]), Math.max(a[1], p[0])], [1e9, -1e9]);
    for (let x = Math.ceil(bb[0] / 3) * 3; x < bb[1]; x += 3) {
      // ribs across courtyard roof
      const zs = [];
      for (let i = 0; i < hp.length; i++) {
        const a = hp[i], b = hp[(i + 1) % hp.length];
        if ((a[0] - x) * (b[0] - x) < 0) zs.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]));
      }
      zs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < zs.length; k += 2) B.box('metal', x, (zs[k] + zs[k + 1]) / 2, 0.15, zs[k + 1] - zs[k], H - 0.6, H - 0.35, 0);
    }
  }
  // gallery skylight monitors on the roof
  {
    const rr = rng(99);
    const inner = offsetPoly(info.pts, -6);
    const bbx = inner.reduce((a, p) => [Math.min(a[0], p[0]), Math.min(a[1], p[1]), Math.max(a[2], p[0]), Math.max(a[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
    const E0 = front || info.edges[0];
    const rot = Math.atan2(-E0.tz, E0.tx);
    let n = 0;
    for (let t = 0; t < 200 && n < 16; t++) {
      const x = bbx[0] + rr() * (bbx[2] - bbx[0]), z = bbx[1] + rr() * (bbx[3] - bbx[1]);
      const ok = [[0, 0], [9, 0], [-9, 0], [0, 4], [0, -4]].every(([a, b]) => pointIn(x + a, z + b, inner));
      if (!ok) continue;
      const hole0 = mb.holes && mb.holes.some((hp) => pointIn(x, z, offsetPoly(cw(hp), 4)));
      if (hole0) continue;
      const ry = H - 0.75;
      B.box('granite', x, z, 16, 5.6, ry, ry + 0.6, rot);
      // glazed hip: two sloped glass panes
      const Ef = { ax: x, az: z, tx: Math.cos(rot), tz: -Math.sin(rot), nx: Math.sin(rot), nz: Math.cos(rot) };
      for (const sgn of [-1, 1]) {
        const P = (u, y, d) => [Ef.ax + Ef.tx * u + Ef.nx * d, y, Ef.az + Ef.tz * u + Ef.nz * d];
        B.quad('curtainG', P(-7.8, ry + 0.6, sgn * 2.7), P(7.8, ry + 0.6, sgn * 2.7), P(7.8, ry + 1.8, 0), P(-7.8, ry + 1.8, 0), [0, 0], [6, 0], [6, 2], [0, 2], [Ef.nx * sgn, 1, Ef.nz * sgn]);
      }
      n++;
    }
  }
  void fenway;
}
