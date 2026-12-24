// ISEC — Interdisciplinary Science & Engineering Complex, 805 Columbus Ave (Payette, 2017). Round-2 1:1 rebuild.
// Spec: research/buildings/isec/spec.md (+ facades/*.json). Massing from BPDA BOS-AI0MX-XI3VR-YVDWE:
//   curved atrium "drum" (SW) with a charcoal vertical-fin screen, rolled shoulder to the roof at 28.3 m, 3 oval skylights;
//   lab block (NE) in grey perforated folded metal panels with aluminium floor bands, roof 39.5 m sloping to 35 m at the
//   Columbus Ave (SE) end, NW mechanical well (33 m) behind 40 m screen walls with exhaust stacks to 42 m;
//   rounded-corner glazed cut-out on the SE facade, tapered blue ribbon windows on the NE facade.
// Facade campaign (2026-12-23): the game geometry now comes from assets/glb/columbus/isec.glb, modelled in Blender by
// research/buildings/isec/facades.py (all facades as geometry: recessed ribbons with mullions, leaning panel bands,
// rounded E corner, panel joints, fin screen, storefronts, stone base). This module keeps the colliders, label and POI;
// its meshes below are only the ?noglb fallback.
import { makeKit, signs, label, nightGlow, THREE, cleanPoly, orient, offsetPoly, clipHalf, canvasTexture, rng } from './_kit/index.js';
import { pointInPoly } from '../../../core/util.js';

export const meta = {
  name: 'Interdisciplinary Science & Engineering Complex (ISEC)',
  zh: '跨学科科学与工程综合楼',
  region: 'columbus',
  sources: [
    'mapillary:2456770231798050', 'mapillary:1772213367373889', 'mapillary:1023105944139606', 'mapillary:1513821307467006',
    'mapillary:1676309300775471', 'mapillary:1861279981557946', 'mapillary:2220389731841773', 'mapillary:1846573333211189',
    'mapillary:2014587322553515', 'mapillary:1827162998430938', 'mapillary:4752248721670961', 'mapillary:1793488308624403',
    'mapillary:912285621852033', 'mapillary:3252032634990382', 'mapillary:1695589658651212', 'mapillary:4166936023596508',
    'mapillary:1850508149316314', 'mapillary:346264650169573', 'mapillary:1843198730169160', 'mapillary:1750740192699945',
    'mapillary:501062344575236', 'mapillary:768347023697958', 'mapillary:471943920691829',
    'bpda:BOS-AI0MX-XI3VR-YVDWE', 'bpda:ortho-2023', 'esri:world-imagery (roof reference only)',
  ],
};
// w1486700521 = OSM amenity=shelter strip (30 x 4 m) on the rail service road north of ISEC: the generic extruder drew it
// as a 10 m 'building'; BPDA has no mass there (BPDA check 2026-12-21), so it is suppressed here.
export const replaces = ['w604056696', 'w694280336', 'w1486700521'];
export const claimsPois = ['Caffé Strega'];

// ------------------------------------------------------------------ measured data
const FULL = [[171.7, 199.3], [174.9, 194.5], [191.8, 205.3], [188.9, 209.4], [201.0, 218.5], [215.0, 231.1], [233.7, 252.8], [216.7, 267.3], [203.8, 252.8], [202.1, 253.7], [200.2, 254.9], [202.2, 257.5], [202.1, 259.0], [201.9, 260.2], [200.8, 261.5], [199.1, 262.6], [193.2, 265.1], [188.3, 265.2], [183.2, 264.8], [178.3, 263.1], [174.0, 261.1], [170.0, 258.5], [165.7, 254.8], [162.3, 250.8], [163.0, 249.7], [161.3, 247.7], [159.7, 246.1], [155.2, 240.3], [152.4, 236.3], [149.6, 232.2], [147.6, 229.2], [146.5, 227.0], [146.4, 225.2], [146.7, 223.5], [147.4, 222.1], [148.8, 220.9], [150.7, 220.0], [152.8, 219.5], [154.8, 219.4], [156.9, 219.8], [158.9, 220.6], [161.3, 221.8], [162.2, 220.5], [163.6, 218.3], [162.1, 217.3], [160.4, 215.8]];
const LAB = [[160.4, 215.8], [162.1, 217.3], [163.6, 218.3], [175.5, 225.4], [185.3, 233.0], [191.3, 238.3], [198.0, 245.9], [202.0, 250.4], [203.8, 252.8], [216.7, 267.3], [233.7, 252.8], [215.0, 231.1], [201.0, 218.5], [188.9, 209.4], [191.8, 205.3], [174.9, 194.5], [171.7, 199.3]];
const IFACE = [[163.6, 218.3], [175.5, 225.4], [185.3, 233.0], [191.3, 238.3], [198.0, 245.9], [202.0, 250.4], [203.8, 252.8]];
const FLOORS = [5.8, 10.4, 14.8, 19.2, 23.6, 30.4];   // aluminium band / floor lines (m)
const ATR_ROOF = 28.3;
// lab roof: s = position along the block axis (NW -> SE)
const UX = 0.653, UZ = 0.757;
const sOf = (x, z) => UX * x + UZ * z;
const S_WELL = 285, S_SLOPE0 = 303, S_SLOPE1 = 320;
const roofH = (s) => (s <= S_SLOPE0 ? 39.5 : s >= S_SLOPE1 ? 35.0 : 39.5 - (4.5 * (s - S_SLOPE0)) / (S_SLOPE1 - S_SLOPE0));
const wallH = (s) => (s < S_WELL ? 40.0 : roofH(s));

const near = (p, q, e = 0.05) => Math.abs(p[0] - q[0]) < e && Math.abs(p[1] - q[1]) < e;
const onIface = (p) => IFACE.some((q) => near(p, q));
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// ------------------------------------------------------------------ procedural textures
function panelTexture() {
  // 1 tile = 6 m (4 panels of 1.5 m) x 18.4 m (4 floors of 4.6 m); folded perforated mid-grey aluminium
  const W = 512, H = 1024, R = rng(805);
  return canvasTexture(W, H, (g) => {
    g.fillStyle = '#767a7d'; g.fillRect(0, 0, W, H);
    const pw = W / 4, ph = H / 16;
    for (let c = 0; c < 4; c++) for (let r = 0; r < 16; r++) {
      // folded planes: each panel slightly lighter at one side
      const base = 119 + (R() - 0.5) * 4;
      const grd = g.createLinearGradient(c * pw, 0, (c + 1) * pw, 0);
      const k = R() < 0.5 ? 1 : -1;
      grd.addColorStop(0, `rgb(${base + 3 * k | 0},${base + 3 * k + 5 | 0},${base + 3 * k + 8 | 0})`);
      grd.addColorStop(1, `rgb(${base - 3 * k | 0},${base - 3 * k + 5 | 0},${base - 3 * k + 8 | 0})`);
      g.fillStyle = grd; g.fillRect(c * pw, r * ph, pw, ph);
    }
    // perforation speckle
    // fine perforation: regular dot grid + speckle
    g.fillStyle = 'rgba(28,30,32,0.22)';
    for (let y = 2; y < H; y += 5) for (let x = (y % 10 ? 2 : 4.5); x < W; x += 5) g.fillRect(x, y, 1.4, 1.4);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(30,32,34,${0.04 + R() * 0.06})`; g.fillRect(R() * W, R() * H, 1.5, 1.5); }
    // joints
    g.fillStyle = 'rgba(25,27,29,0.45)';
    for (let c = 0; c <= 4; c++) g.fillRect(c * pw - 1, 0, 2, H);
    g.fillStyle = 'rgba(25,27,29,0.12)';
    for (let r = 0; r <= 16; r++) g.fillRect(0, r * ph - 1, W, 2);
  }, { repeat: [1, 1] });
}
function glassTextures() {
  // 1 tile = 6 m (4 mullion modules) x one 4.6 m floor. v: 0..0.1 slab edge + spandrel, 0.1..0.9 vision glass, top = wood ceiling
  const W = 512, H = 512, R = rng(2017);
  const lit = [];
  const map = canvasTexture(W, H, (g) => {
    const mw = W / 4;
    for (let c = 0; c < 4; c++) {
      const grd = g.createLinearGradient(0, 0, 0, H);
      const t = (R() - 0.5) * 18;
      grd.addColorStop(0, `rgb(${84 + t | 0},${100 + t | 0},${112 + t | 0})`);
      grd.addColorStop(0.55, `rgb(${52 + t | 0},${62 + t | 0},${70 + t | 0})`);
      grd.addColorStop(1, `rgb(${40 + t | 0},${46 + t | 0},${52 + t | 0})`);
      g.fillStyle = grd; g.fillRect(c * mw, 0, mw, H);
      lit.push([c * mw, H * 0.1, mw, H * 0.8]);
    }
    // wood ceiling glimpse + interior shadow under it
    g.fillStyle = 'rgba(150,108,66,0.55)'; g.fillRect(0, H * 0.1, W, H * 0.07);
    g.fillStyle = 'rgba(20,22,24,0.25)'; g.fillRect(0, H * 0.17, W, H * 0.05);
    // slab edge (white) + dark spandrel at the bottom of the floor (= top of canvas row 0.9..1.0)
    g.fillStyle = '#2a2f33'; g.fillRect(0, H * 0.9, W, H * 0.1);
    g.fillStyle = '#d9dad6'; g.fillRect(0, H * 0.965, W, H * 0.035);
    g.fillStyle = '#d9dad6'; g.fillRect(0, 0, W, H * 0.03);
    g.fillStyle = '#1e2124'; g.fillRect(0, H * 0.03, W, H * 0.07);
    // mullions + one transom
    g.fillStyle = '#25292c';
    for (let c = 0; c <= 4; c++) g.fillRect(c * mw - 3, 0, 6, H);
    g.fillRect(0, H * 0.62, W, 4);
  }, { repeat: [1, 1] });
  const emissiveMap = canvasTexture(256, 256, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
    const R2 = rng(7);
    for (const [x, y, w, h] of lit) {
      if (R2() > 0.8) continue;
      const k = 0.55 + R2() * 0.45;
      g.fillStyle = `rgb(${255 * k | 0},${222 * k | 0},${170 * k | 0})`;
      g.fillRect(x / 2 + 3, y / 2, w / 2 - 6, h / 2);
    }
  }, { repeat: [1, 1] });
  for (const t of [map, emissiveMap]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return { map, emissiveMap };
}

// ------------------------------------------------------------------ geometry accumulator (flat-shaded triangles per key)
function makeAcc(K) {
  const buf = new Map();
  const get = (key) => { let b = buf.get(key); if (!b) buf.set(key, (b = { pos: [], uv: [] })); return b; };
  const tri = (key, a, b, c, ua, ub, uc) => { const B = get(key); B.pos.push(...a, ...b, ...c); B.uv.push(...ua, ...ub, ...uc); };
  // quad p0..p3 counter-clockwise as seen from the visible side
  const quad = (key, p0, p1, p2, p3, u0 = [0, 0], u1 = [1, 0], u2 = [1, 1], u3 = [0, 1], both = false) => {
    tri(key, p0, p1, p2, u0, u1, u2); tri(key, p0, p2, p3, u0, u2, u3);
    if (both) { tri(key, p0, p2, p1, u0, u2, u1); tri(key, p0, p3, p2, u0, u3, u2); }
  };
  // quad with automatic winding so that its face normal points along n = [nx, ny, nz]
  const quadN = (key, n, p0, p1, p2, p3, u0 = [0, 0], u1 = [1, 0], u2 = [1, 1], u3 = [0, 1]) => {
    const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2], bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
    const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
    if (cx * n[0] + cy * n[1] + cz * n[2] >= 0) quad(key, p0, p1, p2, p3, u0, u1, u2, u3);
    else quad(key, p0, p3, p2, p1, u0, u3, u2, u1);
  };
  const flush = () => {
    for (const [key, B] of buf) {
      if (!B.pos.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
      g.computeVertexNormals();
      K.add(key, g);
    }
    buf.clear();
  };
  return { tri, quad, quadN, flush };
}

// smooth an open polyline (Chaikin) and resample at ~step metres
function smoothResample(pts, iters, step) {
  let p = pts.map((q) => [q[0], q[1]]);
  for (let k = 0; k < iters; k++) {
    const o = [p[0]];
    for (let i = 0; i < p.length - 1; i++) { o.push(lerp2(p[i], p[i + 1], 0.25), lerp2(p[i], p[i + 1], 0.75)); }
    o.push(p[p.length - 1]); p = o;
  }
  const out = [p[0]]; let acc = 0;
  for (let i = 1; i < p.length; i++) {
    let a = out[out.length - 1]; const b = p[i];
    let L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (acc + L >= step) {
      const t = (step - acc) / L; const q = lerp2(a, b, t); out.push(q);
      a = q; L = Math.hypot(b[0] - a[0], b[1] - a[1]); acc = 0;
    }
    acc += L;
  }
  if (acc > step * 0.3) out.push(p[p.length - 1]); else out[out.length - 1] = p[p.length - 1];
  return out;
}

// ------------------------------------------------------------------ build
export async function build(ctx) {
  const K = makeKit(ctx, 'isec');
  const A = makeAcc(K);
  const S = signs(ctx);

  // private materials
  const panelMap = panelTexture();
  K.defMat('isecPanel', new THREE.MeshStandardMaterial({ map: panelMap, roughness: 0.7, metalness: 0.2 }));
  const gt = glassTextures();
  const glassMat = new THREE.MeshStandardMaterial({ map: gt.map, emissiveMap: gt.emissiveMap, emissive: new THREE.Color(1, 0.9, 0.75), emissiveIntensity: 0, roughness: 0.12, metalness: 0.55, envMapIntensity: 1.3 });
  nightGlow(ctx, glassMat, 1.0);
  K.defMat('isecGlass', glassMat);
  // screen fins / frames: charcoal anodised aluminium (reads warm dark grey in sun)
  K.defMat('isecFin', new THREE.MeshStandardMaterial({ color: 0x4b4741, roughness: 0.4, metalness: 0.6 }));   // dark bronze-grey (owner photos 04/08/12)
  // drum upper glazing: clear (the slab edges and wood soffits behind it must read through the fin screen)
  K.defMat('isecAtrGlass', new THREE.MeshStandardMaterial({ color: 0x7d95a3, roughness: 0.05, metalness: 0.35, transparent: true, opacity: 0.32, depthWrite: false, envMapIntensity: 1.4 }), { cast: false });
  // warm wood soffits inside the atrium (glow softly at night like lit ceilings)
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xa8784a, roughness: 0.7, emissive: new THREE.Color(1.0, 0.78, 0.5), emissiveIntensity: 0 });
  nightGlow(ctx, woodMat, 0.7);
  K.defMat('isecWood', woodMat, { cast: false });
  // bright white roof membrane (aerial)
  K.defMat('isecRoof', new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.85 }));
  // frit panels / slab edges: translucent-looking pale grey
  K.defMat('isecFrit', new THREE.MeshStandardMaterial({ color: 0xc9ced0, roughness: 0.4, metalness: 0.1, transparent: true, opacity: 0.88 }), { cast: false });
  // ribbon / skylight glass: sky-reflecting blue
  K.defMat('isecBlue', new THREE.MeshStandardMaterial({ color: 0x3f6fae, roughness: 0.08, metalness: 0.6, envMapIntensity: 1.6 }));

  const PANEL_U = 6, PANEL_V = 18.4, GLASS_U = 6, GLASS_V = 4.6;
  const up = (p, y) => [p[0], y, p[1]];

  // ---------------------------------------------------------------- lab block walls
  const lab = orient(LAB);              // signedArea < 0 -> outward normal of a->b is (-dz, dx)
  const edges = [];
  for (let i = 0; i < lab.length; i++) {
    const a = lab[i], b = lab[(i + 1) % lab.length];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    edges.push({ a, b, L, tx: (b[0] - a[0]) / L, tz: (b[1] - a[1]) / L, nx: -(b[1] - a[1]) / L, nz: (b[0] - a[0]) / L, shared: onIface(a) && onIface(b) });
  }
  const find = (p, q) => edges.find((e) => (near(e.a, p, 0.2) && near(e.b, q, 0.2)) || (near(e.a, q, 0.2) && near(e.b, p, 0.2)));
  const eSE = find([216.7, 267.3], [233.7, 252.8]);
  const eNE7 = find([233.7, 252.8], [215.0, 231.1]);
  const eNE8 = find([215.0, 231.1], [201.0, 218.5]);
  const eNE9 = find([201.0, 218.5], [188.9, 209.4]);
  const eNE10 = find([191.8, 205.3], [174.9, 194.5]);
  const eSW5 = find([203.8, 252.8], [216.7, 267.3]);
  const eNW = find([174.9, 194.5], [171.7, 199.3]);
  const eNW2 = find([171.7, 199.3], [160.4, 215.8]);
  // point on edge at distance t from its left end (a) as seen from outside, offset off outward
  const P = (e, t, off = 0) => [e.a[0] + e.tx * t + e.nx * off, e.a[1] + e.tz * t + e.nz * off];

  // NE faces: folded panel planes — each floor band leans out (FO at its top) and steps back at the aluminium band,
  // so every band casts a shadow line (f7 / f9 photos)
  const FACETED = new Set([eNE7, eNE8, eNE9]);
  const FY = [5.8, 10.4, 14.8, 19.2, 23.6, 30.4], FO = 0.28;
  const facetOff = (y) => { for (let k = 0; k < FY.length - 1; k++) if (y >= FY[k] && y <= FY[k + 1]) return (FO * (y - FY[k])) / (FY[k + 1] - FY[k]); return 0; };
  let uRun = 0;
  for (const e of edges) {
    if (e === eSE) { uRun += e.L; continue; }   // built with its cut-out below
    const key = e === eNE10 ? 'isecGlass' : 'isecPanel';
    let y0 = e.shared ? ATR_ROOF - 0.6 : 0;
    if (FACETED.has(e)) {
      const u0 = uRun / PANEL_U, u1 = (uRun + e.L) / PANEL_U;
      A.quad('isecPanel', up(e.a, 0), up(e.b, 0), up(e.b, 5.8), up(e.a, 5.8), [u0, 0], [u1, 0], [u1, 5.8 / PANEL_V], [u0, 5.8 / PANEL_V]);
      for (let k = 0; k < FY.length - 1; k++) {
        const ya = FY[k], yb = FY[k + 1];
        A.quad('isecPanel', up(e.a, ya), up(e.b, ya), up(P(e, e.L, FO), yb), up(P(e, 0, FO), yb), [u0, ya / PANEL_V], [u1, ya / PANEL_V], [u1, yb / PANEL_V], [u0, yb / PANEL_V]);
        // underside of the fold (faces down) = shadow line
        A.quadN('isecPanel', [0, -1, 0], up(P(e, 0, FO), yb), up(P(e, e.L, FO), yb), up(e.b, yb), up(e.a, yb));
      }
      y0 = FY[FY.length - 1];
    }
    // breakpoints where the roof profile changes slope
    const sa = sOf(...e.a), sb = sOf(...e.b);
    const ts = [0, e.L];
    for (const sb0 of [S_WELL - 0.01, S_WELL + 0.01, S_SLOPE0, S_SLOPE1]) {
      if ((sb0 - sa) * (sb0 - sb) < 0) ts.push(((sb0 - sa) / (sb - sa)) * e.L);
    }
    ts.sort((p, q) => p - q);
    for (let k = 0; k < ts.length - 1; k++) {
      const t0 = ts[k], t1 = ts[k + 1]; if (t1 - t0 < 1e-3) continue;
      const p0 = P(e, t0), p1 = P(e, t1);
      const h0 = wallH(sOf(...p0)), h1 = wallH(sOf(...p1));
      const u0 = uRun + t0, u1 = uRun + t1;
      if (key === 'isecGlass') A.quad(key, up(p0, y0), up(p1, y0), up(p1, h1), up(p0, h0), [u0 / GLASS_U, (y0 - 5.8) / GLASS_V], [u1 / GLASS_U, (y0 - 5.8) / GLASS_V], [u1 / GLASS_U, (h1 - 5.8) / GLASS_V], [u0 / GLASS_U, (h0 - 5.8) / GLASS_V]);
      else A.quad(key, up(p0, y0), up(p1, y0), up(p1, h1), up(p0, h0), [u0 / PANEL_U, y0 / PANEL_V], [u1 / PANEL_U, y0 / PANEL_V], [u1 / PANEL_U, h1 / PANEL_V], [u0 / PANEL_U, h0 / PANEL_V]);
    }
    uRun += e.L;
  }

  // aluminium floor bands (thin proud strips) on all exterior lab faces
  const band = (e, t0, t1, y, hgt = 0.14) => { if (t1 - t0 > 0.2) K.segBox(P(e, t0), P(e, t1), y - hgt / 2, y + hgt / 2, 0.1, 'aluminum', 0.04); };
  for (const e of edges) {
    if (e === eSE || e === eNE10) continue;
    for (const y of [...FLOORS, 35.0]) {
      if (e.shared && y < ATR_ROOF + 0.5) continue;
      const top = Math.min(wallH(sOf(...e.a)), wallH(sOf(...e.b)));
      if (y > top - 0.6) continue;
      if (FACETED.has(e) && y <= 30.5) K.segBox(e.a, e.b, y - 0.07, y + 0.07, FO + 0.06, 'aluminum', (FO + 0.06) / 2);
      else band(e, 0, e.L, y);
    }
  }
  // rounded aluminium corner trims (vertical) at the SE corners, like the photos
  for (const c of [[216.7, 267.3], [233.7, 252.8]]) K.cyl(0.16, 0.16, 35, c[0], 0, c[1], 8, 'aluminum');

  // ---------------------------------------------------------------- SE facade (Columbus Ave) with the rounded glazed cut-out
  {
    const e = eSE, L = e.L, H = 35.0, D = 0.6;       // recess depth of the glazing
    // asymmetric frame (f6): left side vertical, rounded top corners, right side an S-curve that leans out and
    // sweeps to the right into a horizontal head over the ground floor, then a post to the ground
    const r = 1.3, x0 = 0.6, yTop = 14.8, xTopR = 6.4, xBotR = 10.8, yKnee = 4.6;
    const path = [];
    const arc = (cx, cy, rad, a0, a1, n = 6) => { for (let k = 0; k <= n; k++) { const a = a0 + ((a1 - a0) * k) / n; path.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)]); } };
    path.push([x0, 0]);
    arc(x0 + r, yTop - r, r, Math.PI, Math.PI / 2);
    arc(xTopR - r, yTop - r, r, Math.PI / 2, -0.25, 6);          // top-right corner, ends heading down-right
    const p0 = path[path.length - 1], dir0 = [Math.sin(0.25), -Math.cos(0.25)];
    const B0 = p0, B1 = [p0[0] + dir0[0] * 4.2, p0[1] + dir0[1] * 4.2], B2 = [xBotR - 3.2, yKnee], B3 = [xBotR - 0.6, yKnee];
    for (let k = 1; k <= 14; k++) {
      const t = k / 14, m = 1 - t;
      path.push([m * m * m * B0[0] + 3 * m * m * t * B1[0] + 3 * m * t * t * B2[0] + t * t * t * B3[0], m * m * m * B0[1] + 3 * m * m * t * B1[1] + 3 * m * t * t * B2[1] + t * t * t * B3[1]]);
    }
    arc(xBotR - 0.6, yKnee - 0.6, 0.6, Math.PI / 2, 0, 3);       // small corner into the post
    path.push([xBotR, 0]);
    const kx = xBotR;
    // wall shape = facade rectangle minus the cut-out (cut-out touches the ground, so it is part of the outline)
    const shp = new THREE.Shape();
    shp.moveTo(0, 0); for (const q of path) shp.lineTo(q[0], q[1]);
    shp.lineTo(L, 0); shp.lineTo(L, H); shp.lineTo(0, H); shp.lineTo(0, 0);
    const sg = new THREE.ShapeGeometry(shp);
    const pa = sg.attributes.position, idx = sg.index.array;
    const W3 = (u, y, off = 0) => [e.a[0] + e.tx * u + e.nx * off, y, e.a[1] + e.tz * u + e.nz * off];
    for (let k = 0; k < idx.length; k += 3) {
      const v = [idx[k], idx[k + 1], idx[k + 2]].map((i) => [pa.getX(i), pa.getY(i)]);
      // shape is in (u,y) with +z out of plane; u axis = e.t, outward = e.n : (u, y, n) is right-handed when viewed from outside
      A.tri('isecPanel', W3(v[0][0], v[0][1]), W3(v[1][0], v[1][1]), W3(v[2][0], v[2][1]),
        [v[0][0] / PANEL_U, v[0][1] / PANEL_V], [v[1][0] / PANEL_U, v[1][1] / PANEL_V], [v[2][0] / PANEL_U, v[2][1] / PANEL_V]);
    }
    // reveal (aluminium) + proud frame ring
    for (let k = 0; k < path.length - 1; k++) {
      const [u0, y0] = path[k], [u1, y1] = path[k + 1];
      A.quad('aluminum', W3(u0, y0, 0), W3(u0, y0, -D), W3(u1, y1, -D), W3(u1, y1, 0), undefined, undefined, undefined, undefined, true);
      // frame lip: offset outward from the opening (normal in the facade plane)
      const dl = Math.hypot(u1 - u0, y1 - y0) || 1, ou = -(y1 - y0) / dl * 0.28, oy = (u1 - u0) / dl * 0.28;
      A.quad('aluminum', W3(u0, y0, 0.05), W3(u1, y1, 0.05), W3(u1 + ou, y1 + oy, 0.05), W3(u0 + ou, y0 + oy, 0.05), undefined, undefined, undefined, undefined, true);
    }
    // recessed 3-storey blue curtain wall: glass plane + 1.5 m aluminium mullions + transoms at the floor lines
    const gshape = new THREE.Shape();
    gshape.moveTo(path[0][0], path[0][1]); for (const q of path) gshape.lineTo(q[0], q[1]); gshape.lineTo(path[0][0], 0);
    const gg = new THREE.ShapeGeometry(gshape), gp = gg.attributes.position, gi = gg.index.array;
    for (let k = 0; k < gi.length; k += 3) {
      const v = [gi[k], gi[k + 1], gi[k + 2]].map((i) => [gp.getX(i), gp.getY(i)]);
      // dark blue-green reflective glass with thin dark mullions every 1.5 m (from the glass texture)
      A.tri('isecGlass', W3(v[0][0], v[0][1], -D), W3(v[1][0], v[1][1], -D), W3(v[2][0], v[2][1], -D), [v[0][0] / GLASS_U, (v[0][1] - 5.8) / GLASS_V], [v[1][0] / GLASS_U, (v[1][1] - 5.8) / GLASS_V], [v[2][0] / GLASS_U, (v[2][1] - 5.8) / GLASS_V]);
    }
    const holeRightAt = (y) => { let xr = x0; for (const q of path) if (Math.abs(q[1] - y) < 1.2) xr = Math.max(xr, q[0]); return y < yKnee ? xBotR : xr; };
    // frit panels (5 bays, ground row) + mullions
    const nb = 5, fw = (xBotR - x0 - 0.3) / nb;
    for (let b = 0; b < nb; b++) {
      const u0 = x0 + 0.15 + b * fw + 0.08, u1 = u0 + fw - 0.16;
      A.quad('isecFrit', W3(u0, 0.5, -D + 0.04), W3(u1, 0.5, -D + 0.04), W3(u1, 3.9, -D + 0.04), W3(u0, 3.9, -D + 0.04));
    }
    // vertical post at the knee down to the ground
    K.segBox(P(e, xBotR - 0.1, 0.02), P(e, xBotR + 0.1, 0.02), 0, yKnee, 0.2, 'aluminum');
    // bands interrupted by the opening
    for (const y of FLOORS.slice(1)) band(e, (y >= yTop ? x0 : holeRightAt(y)) + 0.45, L, y);
    // right of the cut-out the panel wall runs down to the planting (no storefront in the photos)
  }
  // NE ribbon windows (f7): four blue ribbons sloping down across the facade (high at the E corner end, ~1.1 m lower
  // at the NW end) and tapering to points at both ends; they continue level on f8 / f9. Glass sits on the folded planes.
  const ribbonSeg = (e, pts) => {   // pts: [[t, yBottom, yTop], ...] along the edge
    for (let k = 0; k < pts.length - 1; k++) {
      const [ta, ba, ca] = pts[k], [tb, bb, cb] = pts[k + 1];
      const o = (y) => 0.03 + (FACETED.has(e) ? facetOff(y) : 0);
      A.quad('isecBlue', up(P(e, ta, o(ba)), ba), up(P(e, tb, o(bb)), bb), up(P(e, tb, o(cb)), cb), up(P(e, ta, o(ca)), ca));
    }
  };
  const ribbons = [[10.4, 2.2], [14.8, 2.2], [19.2, 2.2], [23.6, 3.0]];
  const e7E = near(eNE7.a, [233.7, 252.8], 0.2);
  const t7 = (dE) => (e7E ? dE : eNE7.L - dE);   // edge parameter from distance to the E corner
  for (const [y, h] of ribbons) {
    const L7 = eNE7.L, d0 = 6, d1 = L7 + 2.0;    // ribbon spans past the f7/f8 corner? no: clamp at L7
    const pts = [];
    for (let k = 0; k <= 12; k++) {
      const dE = d0 + ((Math.min(d1, L7) - d0) * k) / 12;
      const f = Math.max(0, Math.min(1, (dE - d0) / 7, (L7 - 0.2 - dE) / 3.0 + 0.0));
      const sill = y + 1.55 - (1.1 * (dE - d0)) / (L7 - d0);
      pts.push([t7(dE), sill, sill + h * Math.max(f, 0)]);
    }
    if (!e7E) pts.reverse();
    ribbonSeg(eNE7, pts);
    for (const e of [eNE8, eNE9]) ribbonSeg(e, [[0.4, y + 0.45, y + 0.45 + h], [e.L - 0.4, y + 0.45, y + 0.45 + h]]);
  }
  // floor-2 strip windows and dark ground-floor glazing on f7/f8, stone base + tall windows on f9 / NW faces
  const strip = (e, t0, t1, y0, y1, off = 0.04) => {
    const o0 = off + (FACETED.has(e) ? facetOff(y0) : 0), o1 = off + (FACETED.has(e) ? facetOff(y1) : 0);
    A.quad('isecGlass', up(P(e, t0, o0), y0), up(P(e, t1, o0), y0), up(P(e, t1, o1), y1), up(P(e, t0, o1), y1), [t0 / GLASS_U, 0.14], [t1 / GLASS_U, 0.14], [t1 / GLASS_U, 0.86], [t0 / GLASS_U, 0.86]);
  };
  {
    const r7 = e7E ? [8, eNE7.L] : [0, eNE7.L - 8];
    strip(eNE7, r7[0], r7[1], 6.5, 8.6);
    strip(eNE8, 0, eNE8.L, 6.5, 8.6);
    strip(eNE9, 0, eNE9.L, 6.5, 8.6);
    const g7 = e7E ? [2, eNE7.L] : [0, eNE7.L - 2];
    // glazed ground floor (f7 photo): full-height storefront with 1.5 m mullions
    strip(eNE7, g7[0], g7[1], 0.2, 5.4);
    strip(eNE8, 0, eNE8.L, 0.2, 5.4);
    for (const [e, ta, tb] of [[eNE7, g7[0], g7[1]], [eNE8, 0, eNE8.L]]) for (let t = ta; t <= tb + 0.01; t += 1.5) K.segBox(P(e, t - 0.04, 0.08), P(e, t + 0.04, 0.08), 0.2, 5.4, 0.1, 'aluminum');
  }
  // stone (board-formed) base with tall windows: f9, f10, NW end
  for (const e of [eNE9, eNE10, eNW, eNW2]) {
    K.segBox(e.a, e.b, 0, 5.8, 0.16, 'granite', 0.08);
    const n = Math.max(1, Math.floor(e.L / 3.2));
    for (let k = 0; k < n; k++) {
      const c = (e.L / n) * (k + 0.5);
      strip(e, c - 0.8, c + 0.8, 0.3, 5.2, 0.18);
    }
  }
  // f10 curtain wall: louvre screen at the top (mechanical floor)
  K.segBox(eNE10.a, eNE10.b, 35.4, 40.0, 0.3, 'isecPanel', 0.15);
  // NW end: louvre band in front of the mechanical well
  for (const e of [eNW, eNW2]) K.segBox(e.a, e.b, 35.4, 40.0, 0.3, 'isecPanel', 0.15);
  // f5 (plaza side of the lab block, SW notch): glazed ground floor with the plaza entrance
  {
    const e = eSW5;
    strip(e, 0.6, e.L - 0.6, 0, 5.6, 0.05);
    for (let t = 0.6; t <= e.L - 0.5; t += 3.0) K.segBox(P(e, t - 0.05, 0.08), P(e, t + 0.05, 0.08), 0, 5.6, 0.12, 'aluminum');
    // double doors + small canopy
    const c = e.L * 0.35;
    K.segBox(P(e, c - 1.6, 0.1), P(e, c + 1.6, 0.1), 2.6, 2.85, 0.14, 'aluminum');
    K.segBox(P(e, c - 1.9, 1.0), P(e, c + 1.9, 1.0), 3.3, 3.5, 2.0, 'aluminum');
  }

  // ---------------------------------------------------------------- lab roofs
  {
    const strips = [
      [-1e9, S_WELL], [S_WELL, S_SLOPE0], [S_SLOPE0, S_SLOPE1], [S_SLOPE1, 1e9],
    ];
    for (const [s0, s1] of strips) {
      let poly = clipHalf(LAB, UX, UZ, s1);                 // s <= s1
      poly = clipHalf(poly, -UX, -UZ, -s0);                 // s >= s0
      if (poly.length < 3) continue;
      if (s1 === S_WELL) {
        // mechanical well: floor at 33, screen walls (inner faces) to 40, cap
        const inset = offsetPoly(cleanPoly(poly, 0.2), -0.45);
        K.flat(inset, 33.0, 'isecRoof');
        const ri = orient(inset).reverse();
        for (let i = 0; i < ri.length; i++) {
          const a = ri[i], b = ri[(i + 1) % ri.length];
          A.quad('isecPanel', up(a, 33), up(b, 33), up(b, 40), up(a, 40));
        }
        K.flat(cleanPoly(poly, 0.2), 40.0, 'aluminum', [inset]);
        continue;
      }
      const g = new THREE.ShapeGeometry(new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, z))));
      const p = g.attributes.position, id = g.index.array;
      for (let k = 0; k < id.length; k += 3) {
        const v = [id[k], id[k + 1], id[k + 2]].map((i) => { const x = p.getX(i), z = p.getY(i); return [x, roofH(sOf(x, z)), z]; });
        // make it face up
        const n = (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]) - (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]);
        const tri = n > 0 ? [v[0], v[1], v[2]] : [v[0], v[2], v[1]];
        // cross (b-a)x(c-a) y-component = dz1*dx2 - dx1*dz2 ; want positive -> order with n<0 ... handled below
        const ny = (tri[1][2] - tri[0][2]) * (tri[2][0] - tri[0][0]) - (tri[1][0] - tri[0][0]) * (tri[2][2] - tri[0][2]);
        const T = ny >= 0 ? tri : [tri[0], tri[2], tri[1]];
        A.tri('isecRoof', T[0], T[1], T[2], [T[0][0] / 8, T[0][2] / 8], [T[1][0] / 8, T[1][2] / 8], [T[2][0] / 8, T[2][2] / 8]);
      }
    }
    // roof edge coping
    for (const e of edges) {
      if (e === eNE10) continue;
      const ha = wallH(sOf(...e.a)), hb = wallH(sOf(...e.b));
      if (Math.abs(ha - hb) < 0.05) K.segBox(e.a, e.b, ha - 0.05, ha + 0.12, 0.35, 'aluminum', -0.1);
    }
  }

  // ---------------------------------------------------------------- rooftop equipment (BPDA + aerial)
  {
    const axisAng = Math.atan2(-UZ, UX);
    const at = (s, w) => [UX * s + 0.757 * w, UZ * s - 0.653 * w];   // w = across the block (+ = towards NE)
    // centre-line offset: find w for which the point is mid-block at given s
    const mid = (s) => { let lo = -40, hi = 40, a = null, b = null; for (let w = lo; w <= hi; w += 0.5) { const q = at(s, w); const inn = pointInPoly(q[0], q[1], LAB); if (inn && a == null) a = w; if (inn) b = w; } return a == null ? 0 : (a + b) / 2; };
    const tower = (s, dw, w = 6, d = 4.4, h = 4.2) => {
      const m = mid(s) + dw, q = at(s, m);
      K.box(w, h, d, q[0], 33, q[1], axisAng, 'mech');
      for (const k of [-1, 1]) {
        const f = [q[0] + Math.cos(axisAng) * k * w / 4, q[1] - Math.sin(axisAng) * k * w / 4];
        K.cyl(1.25, 1.25, 1.0, f[0], 33 + h, f[1], 14, 'mech');
      }
    };
    tower(272, -4.5); tower(272, 4.5);
    { const q = at(280, mid(280)); K.box(8, 2.6, 3, q[0], 33, q[1], axisAng, 'mech'); }
    // lab exhaust stacks
    for (const [x, z, h, r] of [[165.5, 216.7, 42.2, 0.45], [166.7, 216.0, 42.2, 0.45], [166.9, 217.4, 42.2, 0.45], [178.6, 218.4, 41.3, 0.5], [161.9, 216.4, 40.2, 0.4]]) {
      K.cyl(r, r, h - 33, x, 33, z, 10, 'mech');
      K.cyl(r * 1.25, r * 1.25, 0.3, x, h - 0.3, z, 10, 'aluminum');
    }
    // exhaust fans + units on the 35 m roof (SE end) and the 39.5 m roof
  }

  // ---------------------------------------------------------------- the atrium drum
  const outer = FULL.slice(11, 42).filter((_, i) => i !== 24 - 11); // drop the tiny OSM notch at (163.0,249.7)
  const C = smoothResample(outer, 3, 0.36);
  const N = C.map((p, i) => {
    const a = C[Math.max(0, i - 1)], b = C[Math.min(C.length - 1, i + 1)];
    const tx = b[0] - a[0], tz = b[1] - a[1], L = Math.hypot(tx, tz) || 1;
    return [tz / L, -tx / L];
  });
  {
    // orient normals outward
    const m = Math.floor(C.length / 2), q = [C[m][0] + N[m][0] * 0.8, C[m][1] + N[m][1] * 0.8];
    if (pointInPoly(q[0], q[1], FULL)) for (const n of N) { n[0] = -n[0]; n[1] = -n[1]; }
  }
  const T = N.map(([nx, nz]) => [nz, -nx]);
  const cum = [0]; for (let i = 1; i < C.length; i++) cum.push(cum[i - 1] + Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]));
  const at3 = (i, d, y) => [C[i][0] + N[i][0] * d, y, C[i][1] + N[i][1] * d];
  // taper the sculpted profile to nothing over the last 3 m at both ends (meets the straight glazed connectors)
  const endW = (i) => Math.min(1, cum[i] / 3, (cum[C.length - 1] - cum[i]) / 3);

  // swept screen profile (d = offset from the OSM line, + outward; y): tucked in at the soffit (5.8 m), bulging ~1.2 m
  // at mid-height, then a big pillow shoulder (r = 3.5 m) rolling onto the roof at 28.3 m
  const PROF = [[-0.65, 5.8], [-0.2, 7.6], [0.2, 9.6], [0.45, 11.8], [0.58, 14.2], [0.6, 16.6], [0.55, 19.0], [0.47, 21.3], [0.4, 23.4], [0.4, 24.8]];
  { const cx = -3.1, cy = 24.8, rr = 3.5; for (let k = 1; k <= 8; k++) { const a = (k / 8) * (Math.PI / 2); PROF.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); } }
  const GL = -1.2;    // upper-floor glass line (behind the screen)
  const GL0 = -3.2;   // recessed, dark glazed ground floor
  const dAt = (d, w) => GL + (d - GL) * w;   // tapered offset (profile fades out over the last 3 m at both ends)
  const SLABS = [10.4, 14.8, 19.2, 23.6];
  for (let i = 0; i < C.length - 1; i++) {
    const u0 = cum[i] / GLASS_U, u1 = cum[i + 1] / GLASS_U, w0 = endW(i), w1 = endW(i + 1);
    const nO = [N[i][0], 0, N[i][1]];
    const g00 = GL + (GL0 - GL) * w0, g01 = GL + (GL0 - GL) * w1;
    // ground floor glass (deep recess) + soffit from the glass line to the screen foot
    A.quadN('isecGlass', nO, at3(i, g00, 0), at3(i + 1, g01, 0), at3(i + 1, g01, 5.8), at3(i, g00, 5.8), [u0, 0.13], [u1, 0.13], [u1, 0.9], [u0, 0.9]);
    A.quadN('isecFin', [0, -1, 0], at3(i, g00, 5.8), at3(i + 1, g01, 5.8), at3(i + 1, dAt(-0.65, w1), 5.8), at3(i, dAt(-0.65, w0), 5.8));
    // upper curtain wall
    A.quadN('isecAtrGlass', nO, at3(i, GL, 5.8), at3(i + 1, GL, 5.8), at3(i + 1, GL, 27.4), at3(i, GL, 27.4));
    // interior backdrop 4.2 m inside (offices / balconies), glows at night
    A.quadN('isecGlass', nO, at3(i, GL - 4.2, 5.8), at3(i + 1, GL - 4.2, 5.8), at3(i + 1, GL - 4.2, 27.4), at3(i, GL - 4.2, 27.4), [u0, 0], [u1, 0], [u1, 21.6 / GLASS_V], [u0, 21.6 / GLASS_V]);
    // interior: light slab-edge strips just behind the glass + warm wood soffit planes 0.3–4 m inside
    for (const y of [5.8, ...SLABS]) {
      A.quadN('isecFrit', nO, at3(i, GL - 0.08, y - 0.45), at3(i + 1, GL - 0.08, y - 0.45), at3(i + 1, GL - 0.08, y), at3(i, GL - 0.08, y));
      A.quadN('isecWood', [0, -1, 0], at3(i, GL - 0.3, y - 0.45), at3(i + 1, GL - 0.3, y - 0.45), at3(i + 1, GL - 4.0, y - 0.45), at3(i, GL - 4.0, y - 0.45));
    }
  }
  // solid rolled shoulder behind the fins (top of the pillow, from 25.5 m onto the roof)
  {
    const prof = PROF.filter(([, y]) => y >= 25.5);
    for (let i = 0; i < C.length - 1; i++) {
      const w0 = endW(i), w1 = endW(i + 1);
      for (let k = 0; k < prof.length - 1; k++) {
        const [da, ya] = prof[k], [db, yb] = prof[k + 1];
        A.quadN('isecFin', [N[i][0], 0.6, N[i][1]], at3(i, dAt(da - 0.2, w0), ya), at3(i + 1, dAt(da - 0.2, w1), ya), at3(i + 1, dAt(db - 0.2, w1), yb), at3(i, dAt(db - 0.2, w0), yb));
      }
    }
  }
  // fins: thin bronze plates swept along the profile (see-through: glass and slab bands read between them)
  {
    const th = 0.06, dep = 0.32;
    for (let i = 0; i < C.length; i++) {
      const w = endW(i); if (w <= 0.05) continue;
      const [tx, tz] = T[i], [nx, nz] = N[i];
      const pts = PROF.map(([d, y]) => [C[i][0] + nx * dAt(d, w), y, C[i][1] + nz * dAt(d, w)]);
      for (let k = 0; k < pts.length - 1; k++) {
        const a = pts[k], b = pts[k + 1];
        // plate depth along the profile normal (perpendicular to the segment, in the N/up plane)
        const dd = Math.hypot(PROF[k + 1][0] - PROF[k][0], PROF[k + 1][1] - PROF[k][1]) || 1;
        const pn = (PROF[k + 1][1] - PROF[k][1]) / dd, py = -(PROF[k + 1][0] - PROF[k][0]) / dd;   // outward-ish
        const c4 = (p) => [
          [p[0] + nx * pn * dep / 2 + tx * th / 2, p[1] + py * dep / 2, p[2] + nz * pn * dep / 2 + tz * th / 2],
          [p[0] + nx * pn * dep / 2 - tx * th / 2, p[1] + py * dep / 2, p[2] + nz * pn * dep / 2 - tz * th / 2],
          [p[0] - nx * pn * dep / 2 - tx * th / 2, p[1] - py * dep / 2, p[2] - nz * pn * dep / 2 - tz * th / 2],
          [p[0] - nx * pn * dep / 2 + tx * th / 2, p[1] - py * dep / 2, p[2] - nz * pn * dep / 2 + tz * th / 2],
        ];
        const A4 = c4(a), B4 = c4(b);
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
        for (let s = 0; s < 4; s++) {
          const s2 = (s + 1) % 4;
          const n = [(A4[s][0] + A4[s2][0] + B4[s][0] + B4[s2][0]) / 4 - mid[0], (A4[s][1] + A4[s2][1] + B4[s][1] + B4[s2][1]) / 4 - mid[1], (A4[s][2] + A4[s2][2] + B4[s][2] + B4[s2][2]) / 4 - mid[2]];
          A.quadN('isecFin', n, A4[s], A4[s2], B4[s2], B4[s]);
        }
      }
    }
  }
  // atrium roof: inner edge of the shoulder + interface with the lab block
  {
    const roofPoly = [[203.8, 252.8], [202.1, 253.7], [200.2, 254.9]];
    for (let i = 0; i < C.length; i += 3) { const p = at3(i, dAt(-3.0, endW(i)), 0); roofPoly.push([p[0], p[2]]); }
    { const p = at3(C.length - 1, GL, 0); roofPoly.push([p[0], p[2]]); }
    roofPoly.push([162.2, 220.5], [163.6, 218.3], [175.5, 225.4], [185.3, 233.0], [191.3, 238.3], [198.0, 245.9], [202.0, 250.4]);
    K.flat(roofPoly, ATR_ROOF, 'isecRoof');
    // oval skylights (glass domes, BPDA peaks 31–33 m)
    const ang = Math.atan2(-UZ, UX);
    for (const [x, z, a, b] of [[173.4, 229.6, 8, 9, 2.8], [184.6, 238.4, 10.5, 11, 4.2], [193.0, 246.6, 8, 9, 3.0]]) {
      // low faceted lozenge skylight (~1 m high) on a light metal curb/frame
      const g = new THREE.SphereGeometry(1, 8, 2, 0, Math.PI * 2, 0, Math.PI / 2);
      g.scale(a / 2, 0.75, b / 2); g.rotateY(ang); g.translate(x, ATR_ROOF + 0.35, z);
      K.add('isecGlass', g.toNonIndexed());   // dark grey-green skylight glass
      const c = new THREE.CylinderGeometry(1, 1, 0.35, 8, 1, true);
      c.scale(a / 2 + 0.1, 1, b / 2 + 0.1); c.rotateY(ang); c.translate(x, ATR_ROOF + 0.175, z);
      K.add('aluminum', c);
      { const r = new THREE.BoxGeometry(0.1, 0.1, b * 0.6); r.rotateY(ang); r.translate(x, ATR_ROOF + 1.05, z); K.add('aluminum', r); }
    }
  }
  // straight glazed connectors at both ends of the drum (to the lab block / entrance recess)
  {
    const glassWall = (pts, y0, y1) => {
      let u = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        // orient: outward normal (-dz,dx) must point outside FULL
        const m = lerp2(a, b, 0.5), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
        const out = !pointInPoly(m[0] + nx * 0.3, m[1] + nz * 0.3, FULL);
        const [p, q] = out ? [a, b] : [b, a];
        A.quad('isecGlass', up(p, y0), up(q, y0), up(q, y1), up(p, y1), [u / GLASS_U, (y0 - 5.8) / GLASS_V], [(u + L) / GLASS_U, (y0 - 5.8) / GLASS_V], [(u + L) / GLASS_U, (y1 - 5.8) / GLASS_V], [u / GLASS_U, (y1 - 5.8) / GLASS_V]);
        u += L;
      }
    };
    const e0 = at3(0, GL, 0), e1 = at3(C.length - 1, GL, 0);
    glassWall([[203.8, 252.8], [202.1, 253.7], [200.2, 254.9], [e0[0], e0[2]]], 0, ATR_ROOF);
    glassWall([[e1[0], e1[2]], [161.3, 221.8], [162.2, 220.5], [163.6, 218.3]], 0, ATR_ROOF);
    // entrance doors in the recess between drum and lab block (Columbus Ave plaza main entry)
    K.segBox([202.1, 253.7], [200.2, 254.9], 2.7, 2.95, 0.2, 'aluminum', 0.12);
    K.segBox([203.0, 253.2], [200.6, 254.7], 4.2, 4.4, 2.4, 'aluminum', 1.0);
  }
  // ground-floor mullions of the drum + doors (west entry toward Ruggles / bridge, south café)
  for (let i = 0; i < C.length; i += 4) {
    const p = at3(i, GL + (GL0 - GL) * endW(i) + 0.06, 0);
    K.box(0.08, 5.8, 0.08, p[0], 0, p[2], 0, 'aluminum');
  }
  const doorAt = (x, z) => {
    let bi = 0, bd = 1e9; C.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; bi = i; } });
    const i0 = Math.max(0, bi - 4), i1 = Math.min(C.length - 1, bi + 4);
    const a = at3(i0, GL0 + 0.1, 0), b = at3(i1, GL0 + 0.1, 0);
    K.segBox([a[0], a[2]], [b[0], b[2]], 2.6, 2.85, 0.15, 'aluminum');
    return bi;
  };
  doorAt(149.0, 231.0);   // west entry (Ruggles / bridge side)
  const cafeI = doorAt(181.0, 264.4);   // Caffé Strega, south apex on the Columbus Ave plaza
  {
    const p = at3(cafeI, GL0 + 0.12, 0), [nx, nz] = N[cafeI];
    S.add('Caffé Strega', { x: p[0], y: 3.6, z: p[2], rotY: Math.atan2(nx, nz), h: 0.8, style: 'letters' });
  }

  // ---------------------------------------------------------------- plaza bits: granite benches (f6 photo) at the SE corner
  // the two Columbus Ave blocks that stood on the bike path (221.2,272.0 / 226.0,268.0) are gone: owner photo 01 shows
  // one long zig-zag cast-stone bench on the setts between the face and the bike path instead, which the
  // isec-exp-landscape site GLB models (site-isec-exp, sef frame a 0.8-8.4, o 3.9-4.6)
  for (const [x, z, a] of [[196.5, 268.5, 0.1]]) K.box(2.6, 0.5, 0.75, x, 0.15, z, a, 'granite');

  // ---------------------------------------------------------------- flush, colliders, label
  A.flush();
  const meshes = K.flush(ctx.scene);
  S.build(ctx.scene);
  // ground storey: the drum's glazing sits ~2-3 m inside the fin screen (walkable soffit, zone A), so the collider follows
  // the recessed glass line there; above 5.8 m the full outline
  {
    const gl = C.map((_, i) => { const p = at3(i, GL + (GL0 - GL) * endW(i), 0); return [p[0], p[2]]; });
    ctx.colliders.addPolygon([...FULL.slice(0, 11), ...gl, ...FULL.slice(41)], 0, 5.8);
    ctx.colliders.addPolygon(FULL, 5.8, 40);
  }
  label(ctx, {
    name: meta.name, osmName: 'Interdisciplinary Science & Engineering Complex', zh: meta.zh, poly: FULL,
    teleport: { x: 190.5, z: 300.0, yaw: 0.05 },
  });
  return meshes;
}
