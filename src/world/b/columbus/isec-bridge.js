// ISEC Pedestrian Bridge ("PedX bridge", Payette / opened May 2019) over the Southwest Corridor cut
// (Orange Line + NEC commuter rail) between the Snell Library / Egan courtyard and ISEC. Round-2 1:1 rebuild.
// Spec: research/buildings/isec-bridge/spec.md. References: Wikimedia Commons "Category:ISEC pedestrian bridge"
// (E. Orde, CC BY-SA 4.0; ajay_suresh, CC BY 4.0), Mapillary 1513821307467006 (loop ramp), Esri/BPDA ortho (plan).
//
// What the photos show (and what is modelled):
//  - weathering-steel (Cor-Ten) structure, NOT white steel: rust box-girder fascia ~1 m deep, rust soffit,
//    concrete deck with saw-cut joints;
//  - over the north part and the tracks: tall (~2.75 m) canted rust fins on both sides with clear polycarbonate
//    behind them and a perforated "barcode" screen band at their base (lit from inside at night), fins up-lit;
//  - south landing + curved walkway along the cut to ISEC: low (~1.25 m) canted rust panels with lit slots,
//    LED strip in the curb at the base of every parapet;
//  - north end: wide granite grand stair down into the Snell Library courtyard, perforated rust guard on its
//    east side, stainless handrails (Commons "ISEC Bridge at Snell Library");
//  - spur + teardrop loop ramp with galvanised pipe railings down to the ISEC / Columbus Ave plaza.
// Deck profile: 3.6 m at the north landing (bike parking under it), >= 2.8 m above both cut walls of the game's
// corridor (its wall colliders reach y = 3 and the NEC catenary is at -0.3 / +0.9), then a ~4.5 % ramp down to
// y = 0.15 at ISEC's west entrance; a stair drops from the south landing to the EXP / Columbus Ave walk.
import { makeKit, label, nightGlow, THREE, canvasTexture, rng } from './_kit/index.js';

export const meta = {
  name: 'ISEC Pedestrian Bridge',
  zh: '跨学科科学与工程大楼人行天桥',
  region: 'columbus',
  sources: [
    'commons:File:ISEC Bridge 01.jpg', 'commons:File:ISEC Bridge 02.jpg', 'commons:File:ISEC Bridge Viewed from Below.jpg',
    'commons:File:ISEC Bridge at Snell Library.jpg', 'commons:File:ISEC Pedestrian Bridge 01.jpg', 'commons:File:ISEC Pedestrian Bridge 02.jpg',
    'commons:File:ISEC Pedestrian Bridge 03.jpg', 'commons:File:ISEC Pedestrian Bridge 04.jpg', 'commons:File:ISEC Pedestrian Bridge 05.jpg',
    'commons:File:ISEC Pedestrian Bridge - Northeastern University (54954549020).jpg', 'commons:File:Bike Parking under ISEC Bridge.jpg',
    'commons:File:Northeastern University MBTA Railway.jpg', 'commons:File:Northeastern ISEC from bridge.jpg',
    'mapillary:1513821307467006',
    'bpda:n/a (bridge not in BPDA buildings; plan from BPDA 2023 ortho + Esri World Imagery, reference only)',
  ],
};
export const replaces = [];
// the bridge footway, its spur, and the north grand stair (steps way starting in the Snell courtyard)
export const hidesRoads = ['ISEC Pedestrian Bridge', { name: undefined, near: [143.1, 230.5], r: 3 }, { name: undefined, near: [64.8, 175.5], r: 1.5 },
  { name: undefined, near: [143.1, 230.5], last: true, near2: [143.1, 230.5], r: 1.0 },
  { name: undefined, near: [130.8, 255.3], near2: [175.3, 317.5], r: 1.0 }];   // EXP–ISEC walk rebuilt as the ramp to Columbus Ave (Mapillary 1513821307467006)   // leftover loop footway (rebuilt as the loop ramp)

// ------------------------------------------------------------------ measured plan / parameters
const STAIR_FOOT = [64.8, 175.5], STAIR_TOP = [66.9, 184.8];   // OSM steps (north grand stair)
const W = 5.0;              // deck out-to-out (Esri/BPDA ortho: 4.8–5.3 m)
const HW = W / 2;
const Y_NORTH = 3.6;        // north landing deck (bike parking clearance ~2.6 m under the girder; 22 risers)
const Y_CUT = 2.85;         // deck at the south corridor wall (wall colliders reach y = 3)
const Y_END = 0.15;         // ISEC west entrance (ISEC ground floor y = 0)
const GIRDER = 0.95;        // girder depth below deck top
const CUT_N = 289, CUT_S = 361.5;   // game corridor cut walls ~ lines x + z = const (greenline/corridor.js)
const NEC_N = 336;                  // north edge of the electrified NEC tracks (x + z): fins + polycarbonate from here
const RAMP_W = 3.0;
const PLAZA = [130.8, 255.3], Y_PLAZA = 1.0;   // raised node where loop ramp, apron stair and the Columbus Ave ramp meet

// ------------------------------------------------------------------ path helpers
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
function fillet(P, i, R) {
  const a = P[i - 1], c = P[i], b = P[i + 1];
  const u = [(a[0] - c[0]) / len(a, c), (a[1] - c[1]) / len(a, c)], v = [(b[0] - c[0]) / len(b, c), (b[1] - c[1]) / len(b, c)];
  const th = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
  const d = Math.min(R / Math.tan(th / 2), len(a, c) * 0.9, len(b, c) * 0.9);
  const p0 = [c[0] + u[0] * d, c[1] + u[1] * d], p1 = [c[0] + v[0] * d, c[1] + v[1] * d];
  const out = [];
  for (let k = 0; k <= 10; k++) { // quadratic Bezier approximates the arc well enough
    const t = k / 10, m = (1 - t) * (1 - t), n = 2 * t * (1 - t), o = t * t;
    out.push([m * p0[0] + n * c[0] + o * p1[0], m * p0[1] + n * c[1] + o * p1[1]]);
  }
  return [...P.slice(0, i), ...out, ...P.slice(i + 1)];
}
function chaikin(P, it = 2) {
  for (let k = 0; k < it; k++) {
    const Q = [P[0]];
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1];
      Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    Q.push(P[P.length - 1]); P = Q;
  }
  return P;
}
/** resample at ~step m: samples {x,z,s,tx,tz,nx,nz} (n = right-hand normal looking along travel) */
function resample(P, step) {
  const cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + len(P[i - 1], P[i]));
  const total = cum[cum.length - 1], n = Math.max(2, Math.round(total / step)), out = [];
  let j = 1;
  for (let k = 0; k <= n; k++) {
    const s = (k / n) * total;
    while (j < P.length - 1 && cum[j] < s) j++;
    const t = (s - cum[j - 1]) / ((cum[j] - cum[j - 1]) || 1);
    out.push({ x: P[j - 1][0] + (P[j][0] - P[j - 1][0]) * t, z: P[j - 1][1] + (P[j][1] - P[j - 1][1]) * t, s });
  }
  for (let k = 0; k < out.length; k++) {
    const a = out[Math.max(0, k - 1)], b = out[Math.min(out.length - 1, k + 1)];
    const L = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    out[k].tx = (b.x - a.x) / L; out[k].tz = (b.z - a.z) / L; out[k].nx = -out[k].tz; out[k].nz = out[k].tx;
  }
  return out;
}
const off = (q, d) => [q.x + q.nx * d, q.z + q.nz * d];

// ------------------------------------------------------------------ procedural textures (canvas, small)
function rustTexture() { // brown-rust weathering steel: mottled, darker streaks, run-off variation (512², tile 2.5 m)
  return canvasTexture(512, 512, (g, w, h) => {
    const r = rng(77);
    g.fillStyle = '#7a3f22'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { // mottling: warm orange-brown and dark umber blotches
      const x = r() * w, y = r() * h, s = 3 + r() * 26, k = r();
      g.fillStyle = k < 0.35 ? `rgba(${150 + r() * 25},${78 + r() * 18},${38 + r() * 12},0.16)` : k < 0.8 ? `rgba(${70 + r() * 20},${34 + r() * 10},${18 + r() * 8},0.2)` : `rgba(${45 + r() * 15},${24 + r() * 8},${16 + r() * 6},0.25)`;
      g.beginPath(); g.ellipse(x, y, s, s * (0.35 + r() * 0.8), r() * 3, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 160; i++) { // vertical run-off streaks, darker and fading downward
      const x = r() * w, y0 = r() * h * 0.5, L = h * (0.2 + r() * 0.8), ww = 1 + r() * 5;
      const gr = g.createLinearGradient(0, y0, 0, y0 + L);
      const c = r() < 0.75 ? '52,26,14' : '150,84,44';
      gr.addColorStop(0, `rgba(${c},${0.15 + r() * 0.2})`); gr.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gr; g.fillRect(x, y0, ww, L);
    }
    for (let i = 0; i < 3000; i++) { const v = r(); g.fillStyle = v < 0.5 ? 'rgba(40,20,10,0.25)' : 'rgba(170,95,50,0.18)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  }, { repeat: [1, 1] });
}
function graniteTexture() { // #9c9a95 flamed granite, 0.6 x 0.3 m block joints (tile 2 m in metre-scaled UVs)
  return canvasTexture(256, 256, (g, w, h) => {
    const r = rng(31);
    g.fillStyle = '#9c9a95'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = r(); g.fillStyle = v < 0.45 ? 'rgba(70,68,66,0.22)' : v < 0.9 ? 'rgba(200,198,192,0.2)' : 'rgba(40,38,36,0.35)'; g.fillRect(r() * w, r() * h, 1.3, 1.3); }
    g.strokeStyle = 'rgba(60,58,55,0.6)'; g.lineWidth = 1.5;
    const bw = w * 0.3, bh = h * 0.15;
    for (let row = 0; row * bh < h; row++) {
      g.beginPath(); g.moveTo(0, row * bh); g.lineTo(w, row * bh); g.stroke();
      for (let x = (row % 2) * bw / 2; x < w; x += bw) { g.beginPath(); g.moveTo(x, row * bh); g.lineTo(x, row * bh + bh); g.stroke(); }
    }
  }, { repeat: [1, 1] });
}
function upGlowTexture() { // emissive: bright at the base of a fin, fading upward (in-curb uplights)
  return canvasTexture(8, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, h, 0, 0);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, '#8a8a8a'); gr.addColorStop(1, '#101010');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, { srgb: false, mipmaps: false });
}
function perfTextures() { // "barcode" perforation (random vertical rectangles), holes dark by day / glowing by night
  const r = rng(19), holes = [];
  for (let col = 0; col < 32; col++) {
    let y = 4 + r() * 10;
    while (y < 250) { const hgt = 10 + r() * 34; if (y + hgt > 252) break; if (r() < 0.8) holes.push([col * 8 + 2, y, 3 + (r() < 0.3 ? 2 : 0), hgt]); y += hgt + 4 + r() * 10; }
  }
  const map = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#6e381e'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1d1a18'; for (const [x, y, ww, hh] of holes) g.fillRect(x, y, ww, hh);
  }, { repeat: [1, 1] });
  const em = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; for (const [x, y, ww, hh] of holes) g.fillRect(x, y, ww, hh);
  }, { repeat: [1, 1], srgb: false });
  return { map, em };
}
function deckTexture() { // mid-grey concrete pavers (0.6 x 0.3 m running bond, subtle joints) + light/dark dotted
  // decorative strip inside each parapet curb. u: 0..1 = full deck width (5 m), v: 5 m along the deck.
  return canvasTexture(512, 512, (g, w, h) => {
    const r = rng(5), px = w / W;   // px per metre
    g.fillStyle = '#8e9193'; g.fillRect(0, 0, w, h);
    const rowH = 0.3 * px, pw = 0.6 * px;
    for (let row = 0; row * rowH < h; row++) {
      const y = row * rowH, o = row % 2 ? pw / 2 : 0;
      for (let x = -o; x < w; x += pw) { const v = 135 + r() * 16; g.fillStyle = `rgb(${v},${v + 3},${v + 5})`; g.fillRect(x + 1, y + 1, pw - 2, rowH - 2); }
    }
    for (let i = 0; i < 6000; i++) { const v = 110 + r() * 70; g.fillStyle = `rgba(${v},${v},${v},0.12)`; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
    // dotted decorative strip, 0.4 m wide, just inside the 0.5 m curbs
    const sq = 0.1 * px;
    for (const d0 of [0.55, W - 0.95]) {
      const x0 = d0 * px;
      for (let i = 0; i < 4; i++) for (let j = 0; j * sq < h; j++) {
        g.fillStyle = (i + j) % 2 ? '#a9abad' : '#6f7275';
        g.fillRect(x0 + i * sq + 0.5, j * sq + 0.5, sq - 1, sq - 1);
      }
    }
  }, { repeat: [1, 1] });
}

// ------------------------------------------------------------------ geometry builders
function geo(pos, nrm, uv) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
/** vertical strip along samples Q[i0..i1] at lateral offset d (m, + = right), y from lo(q) to hi(q). u = s / uScale, v = (y - lo) / vScale */
function strip(Q, i0, i1, d, lo, hi, { uScale = 1, vScale = 1, vAbs = false } = {}) {
  const pos = [], nrm = [], uv = [];
  for (let i = i0; i < i1; i++) {
    const a = Q[i], b = Q[i + 1];
    const [ax, az] = off(a, d), [bx, bz] = off(b, d);
    const a0 = lo(a), a1 = hi(a), b0 = lo(b), b1 = hi(b);
    if (a1 - a0 < 0.005 && b1 - b0 < 0.005) continue;
    const nx = (a.nx + b.nx) / 2 * Math.sign(d || 1), nz = (a.nz + b.nz) / 2 * Math.sign(d || 1);
    const ua = a.s / uScale, ub = b.s / uScale;
    const va0 = vAbs ? a0 / vScale : 0, va1 = vAbs ? a1 / vScale : (a1 - a0) / vScale, vb0 = vAbs ? b0 / vScale : 0, vb1 = vAbs ? b1 / vScale : (b1 - b0) / vScale;
    pos.push(ax, a0, az, bx, b0, bz, bx, b1, bz, ax, a0, az, bx, b1, bz, ax, a1, az);
    uv.push(ua, va0, ub, vb0, ub, vb1, ua, va0, ub, vb1, ua, va1);
    for (let k = 0; k < 6; k++) nrm.push(nx, 0, nz);
  }
  return pos.length ? geo(pos, nrm, uv) : null;
}
/** horizontal (sloped) band between offsets d0..d1 at height y(q)+dy; up/down normal */
function band(Q, i0, i1, d0, d1, yf, down = false, uvScale = 3, uOff = 0) {
  const pos = [], nrm = [], uv = [];
  for (let i = i0; i < i1; i++) {
    const a = Q[i], b = Q[i + 1], ya = yf(a), yb = yf(b);
    const A0 = off(a, d0), A1 = off(a, d1), B0 = off(b, d0), B1 = off(b, d1);
    let tri = [[A0, ya, d0, a.s], [B0, yb, d0, b.s], [B1, yb, d1, b.s], [A0, ya, d0, a.s], [B1, yb, d1, b.s], [A1, ya, d1, a.s]];
    // orient so the face normal points up (or down)
    const cr = (B0[0] - A0[0]) * (B1[1] - A0[1]) - (B0[1] - A0[1]) * (B1[0] - A0[0]);
    if ((cr > 0) !== down) tri = [tri[0], tri[2], tri[1], tri[3], tri[5], tri[4]];
    for (const [p, y, d, s] of tri) { pos.push(p[0], y, p[1]); nrm.push(0, down ? -1 : 1, 0); uv.push((d + uOff) / uvScale, s / uvScale); }
  }
  return pos.length ? geo(pos, nrm, uv) : null;
}
/** thin oriented box (panel/fin/post): centre x,z, base y, size w (along yaw dir) × h × t, yaw = heading angle (rad, atan2(dz,dx)) */
function panel(x, y, z, w, h, t, ang, tilt = 0) {
  const g = new THREE.BoxGeometry(w, h, t);
  g.translate(0, h / 2, 0);
  if (tilt) g.rotateX(tilt);
  g.rotateY(-ang);
  g.translate(x, y, z);
  return g;
}
/** tube-ish rail (box) between two 3D points */
function bar(a, b, t = 0.05) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz);
  const g = new THREE.BoxGeometry(L, t, t);
  g.rotateZ(Math.atan2(dy, Math.hypot(dx, dz)));
  g.rotateY(-Math.atan2(dz, dx));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}

// ------------------------------------------------------------------ build
export async function build(ctx) {
  const K = makeKit(ctx, 'isec-bridge');
  const roads = ctx.data.roads;
  const road = roads.find((r) => r.name === 'ISEC Pedestrian Bridge');
  if (!road) return;
  const spurRoad = roads.find((r) => r.name === undefined && r.bridge === 'yes' && Math.hypot(r.p[0][0] - 143.1, r.p[0][1] - 230.5) < 3);
  const loopRoad = roads.find((r) => r.name === undefined && r.p.length > 10 && Math.hypot(r.p[r.p.length - 1][0] - 143.1, r.p[r.p.length - 1][1] - 230.5) < 1);

  // ---- materials (8 keys -> 8 draw calls)
  const rust = rustTexture();
  K.defMat('corten', new THREE.MeshStandardMaterial({ map: rust, color: 0xffffff, roughness: 0.82, metalness: 0.2, side: THREE.DoubleSide }));
  const finMat = new THREE.MeshStandardMaterial({ map: rust, color: 0xffffff, roughness: 0.8, metalness: 0.2, side: THREE.DoubleSide, emissive: 0xffb866, emissiveMap: upGlowTexture(), emissiveIntensity: 0 });
  nightGlow(ctx, finMat, 0.9);
  K.defMat('cortenFin', finMat);
  const pt = perfTextures();
  const perfMat = new THREE.MeshStandardMaterial({ map: pt.map, roughness: 0.8, metalness: 0.2, emissive: 0xffd49a, emissiveMap: pt.em, emissiveIntensity: 0, side: THREE.DoubleSide });
  nightGlow(ctx, perfMat, 1.6);
  K.defMat('perf', perfMat);
  K.defMat('deck', new THREE.MeshStandardMaterial({ map: deckTexture(), roughness: 0.92, metalness: 0 }));
  K.defMat('graniteJ', new THREE.MeshStandardMaterial({ map: graniteTexture(), roughness: 0.78, metalness: 0 }));
  // shared kit keys: 'glassRail' (polycarbonate behind the fins), 'aluminum' (handrails), 'hedge' (stair-foot planting).
  // LED strips use 'cortenFin' with v = 0 (full emissive of its up-glow map) -> no separate material

  // ---- main path: north landing -> span -> filleted south landing -> walkway to ISEC
  let P = road.p.map((p) => [p[0], p[1]]);
  const iL = P.findIndex((p) => Math.hypot(p[0] - 122, p[1] - 250.1) < 0.5);
  // nudge the first ~25 m 0.5 m west (Snell Library's west wall is within 1 m of the OSM line)
  P = P.map((p, i) => (i < 8 ? [p[0] - 0.5 * (1 - i / 8), p[1]] : p));
  P = [STAIR_TOP, ...P];
  P = fillet(P, iL + 1, 6.5);
  // run into ISEC's west entrance: the OSM end node (162.2,220.5) is the entrance in ISEC's facade notch
  const END = P[P.length - 1], PRE = P[P.length - 2], el = len(PRE, END);
  P[P.length - 1] = [END[0] - (END[0] - PRE[0]) / el * 0.1, END[1] - (END[1] - PRE[1]) / el * 0.1];
  P = chaikin(P, 2);
  const Q = resample(P, 1.0);
  const N = Q.length, S = Q[N - 1].s;
  const near = (x, z) => { let bi = 0, bd = Infinity; for (let i = 0; i < N; i++) { const d = (Q[i].x - x) ** 2 + (Q[i].z - z) ** 2; if (d < bd) { bd = d; bi = i; } } return bi; };
  const sA = Q[near(69.1 - 0.5, 193.3)].s;          // end of the flat north landing
  const iLand = near(122, 250.1);
  // last sample whose deck edges are still over / at the south cut wall
  let iCut = 0;
  for (let i = 0; i < N; i++) { const l = off(Q[i], -HW), r = off(Q[i], HW); if (Math.min(l[0] + l[1], r[0] + r[1]) < CUT_S && i < iLand) iCut = i; }
  const sCut = Q[iCut].s + 1.0;
  const yAt = (s) => (s <= sA ? Y_NORTH : s <= sCut ? Y_NORTH + (Y_CUT - Y_NORTH) * (s - sA) / (sCut - sA) : Y_CUT + (Y_END - Y_CUT) * (s - sCut) / (S - sCut));
  for (const q of Q) q.y = yAt(q.s);
  const grade = ((Y_CUT - Y_END) / (S - sCut) * 100).toFixed(1);
  const sLand = Q[iLand].s;
  // which side is the cut / inner side of the turn at the landing (left turn -> -1)
  const tIn = Q[Math.max(0, iLand - 8)], tOut = Q[Math.min(N - 1, iLand + 8)];
  const IN = Math.sign(tIn.tx * tOut.tz - tIn.tz * tOut.tx) < 0 ? -1 : 1, OUT = -IN;

  // ---- deck slab, soffit, fascia girders
  const yTop = (q) => q.y, yBot = (q) => (q.y - GIRDER < 0.9 ? 0.0 : q.y - GIRDER);
  K.add('deck', band(Q, 0, N - 1, -HW, HW, yTop, false, W, HW));
  K.add('corten', band(Q, 0, N - 1, -HW, HW, (q) => yBot(q) + 0.001, true, 3));
  for (const sd of [-1, 1]) {
    K.add('corten', strip(Q, 0, N - 1, sd * HW, yBot, (q) => q.y + 0.22, { uScale: 2.5, vScale: 2.5 }));
    // inner curb face + top (rust channel at the parapet foot), LED strip under its lip
    K.add('corten', strip(Q, 0, N - 1, sd * (HW - 0.5), yTop, (q) => q.y + 0.22, { uScale: 2.5, vScale: 2.5 }));
    K.add('corten', band(Q, 0, N - 1, sd * (HW - 0.5), sd * HW, (q) => q.y + 0.22, false, 2.5));
    { const g = strip(Q, 0, N - 1, sd * (HW - 0.505), (q) => q.y + 0.13, (q) => q.y + 0.19); const u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setY(k, 0.005); K.add('cortenFin', g); }
  }
  // north end face of the landing (above the stair head) and the ISEC end
  {
    const a = Q[0], l = off(a, -HW), r = off(a, HW);
    K.add('corten', strip([{ ...a, x: l[0], z: l[1], nx: -a.tx, nz: -a.tz, s: 0 }, { ...a, x: r[0], z: r[1], nx: -a.tx, nz: -a.tz, s: W }], 0, 1, 0, (q) => Y_NORTH - GIRDER, () => Y_NORTH - 0.01));
  }

  // ---- parapets. West/outer side of the span: tall near-solid wall of large, slightly canted panels over a
  // perforated base band (Commons 54954549020, "ISEC Bridge 01"); east/cut side: canted panels with glass slits on
  // the north part, tall narrow fins with clear polycarbonate over the tracks ("ISEC Bridge 02"); both sides drop to
  // low canted panels at the south landing / walkway ("ISEC Pedestrian Bridge 01-05").
  let sFin = sA;   // east side: wide canted panels with glass slits, then narrow fins + polycarbonate over the NEC tracks
  for (const q of Q) { const p = off(q, IN * HW); if (p[0] + p[1] > NEC_N) { sFin = Math.max(sA + 2, q.s); break; } }
  const sWallEnd = sCut - 6;
  const typeAt = (sd, s) => {
    if (s < sA - 0.5) return 'low';
    if (sd === OUT) return s <= sWallEnd ? 'wall' : 'low';
    return s < sFin ? 'mid' : s <= sCut + 1.5 ? 'fin' : 'low';
  };
  // wall/mid/low = warped plates: ruled surface between the base line and an outward-leaning (12°) top line whose
  // height sweeps smoothly along the span; alternate plates sit 4 cm proud and overlap 6 cm (vertical seams).
  // fin = narrow canted plates over the NEC tracks, all canted the same way (sawtooth in "ISEC Bridge 01/02").
  const LEAN = Math.tan(0.21);
  const TYPES = {
    wall: { pitch: 1.95, base: 0.86, inset: 0.15, hf: (s) => 1.85 + 0.32 * Math.sin(s * 0.27 + 0.7) + 0.12 * Math.sin(s * 0.71) },
    mid: { pitch: 1.45, base: 0.2, inset: 0.3, hf: (s) => 1.95 + 0.22 * Math.sin(s * 0.37 + 1.9) },
    fin: { w: 1.15, pitch: 0.62, h: 2.75, base: 0.2, cant: 0.45, inset: 0.45 },
    low: { pitch: 1.5, base: 0.2, inset: 0.3, hf: (s) => 1.22 + 0.1 * Math.sin(s * 0.45) },
  };
  const qAt = (s) => {
    const i = Math.max(0, Math.min(N - 2, Math.floor(s / (S / (N - 1)))));
    const q0 = Q[i], q1 = Q[i + 1], t = (s - q0.s) / ((q1.s - q0.s) || 1);
    const tx = q0.tx + (q1.tx - q0.tx) * t, tz = q0.tz + (q1.tz - q0.tz) * t, l = Math.hypot(tx, tz) || 1;
    return { x: q0.x + (q1.x - q0.x) * t, z: q0.z + (q1.z - q0.z) * t, y: q0.y + (q1.y - q0.y) * t, s, tx: tx / l, tz: tz / l, nx: -tz / l, nz: tx / l };
  };
  const plate = (sd, s0, s1, T, seam) => {
    const pos = [], nrm = [], uv = [], n = Math.max(1, Math.ceil((s1 - s0) / 0.7)), rows = [];
    for (let k = 0; k <= n; k++) {
      const s = s0 + (s1 - s0) * k / n, q = qAt(s), h = T.hf(s), d0 = HW - T.inset + seam;
      const b = off(q, sd * d0), t = off(q, sd * (d0 + h * LEAN));
      rows.push([[b[0], q.y + T.base, b[1]], [t[0], q.y + T.base + h, t[1]], k / n]);
    }
    for (let k = 0; k < n; k++) {
      const [a0, a1, ua] = rows[k], [b0, b1, ub] = rows[k + 1];
      const ex = b0[0] - a0[0], ey = b0[1] - a0[1], ez = b0[2] - a0[2], fx = a1[0] - a0[0], fy = a1[1] - a0[1], fz = a1[2] - a0[2];
      let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      pos.push(...a0, ...b0, ...b1, ...a0, ...b1, ...a1);
      uv.push(ua, 0, ub, 0, ub, 1, ua, 0, ub, 1, ua, 1);
      for (let m = 0; m < 6; m++) nrm.push(nx, ny, nz);
    }
    K.add('cortenFin', geo(pos, nrm, uv));
    // top edge lip (plate thickness reads from below / along the span)
    K.add('corten', geo(...(() => { const p = [], nn = [], u = []; for (let k = 0; k < n; k++) { const a = rows[k][1], b = rows[k + 1][1]; p.push(a[0], a[1], a[2], b[0], b[1], b[2], b[0], b[1] - 0.03, b[2], a[0], a[1], a[2], b[0], b[1] - 0.03, b[2], a[0], a[1] - 0.03, a[2]); for (let m = 0; m < 6; m++) nn.push(0, 1, 0); u.push(0, 0, 1, 0, 1, 0.1, 0, 0, 1, 0.1, 0, 0.1); } return [p, nn, u]; })()));
  };
  const spurS = spurRoad ? Q[near(spurRoad.p[spurRoad.p.length - 1][0], spurRoad.p[spurRoad.p.length - 1][1])].s : -1;
  // apron stair opening on the outer side of the landing; spur opening
  const sStairApron = sLand + 1.0;
  const outerOpen = (s) => (Math.abs(s - sStairApron) < 3.0) || (spurS > 0 && Math.abs(s - spurS) < 2.1);
  for (const sd of [-1, 1]) {
    let s = 0.6, k = 0;
    while (s < S - 0.5) {
      if (sd === OUT && outerOpen(s)) { s += 0.5; continue; }
      const type = typeAt(sd, s), T = TYPES[type];
      if (type === 'fin') {
        const q = qAt(s), ang = Math.atan2(q.tz, q.tx), h = T.h + Math.sin(s * 0.21) * 0.12;
        const [x, z] = off(q, sd * (HW - T.inset));
        K.add('cortenFin', panel(x, q.y + T.base, z, T.w, h, 0.03, ang - T.cant * sd, sd * 0.1));
        s += T.pitch;
      } else {
        let s1 = Math.min(S - 0.1, s + T.pitch);
        if (sd === OUT) for (let t = s; t < s1; t += 0.25) if (outerOpen(t)) { s1 = t; break; }
        if (s1 - s > 0.3) plate(sd, s - 0.09, s1 + 0.09, T, (k++ % 2) * 0.04);
        s = s1 + 0.001;
      }
    }
  }
  // perforated base band under the west wall; perforated band + polycarbonate + top channel behind the NEC fins
  const run = (sd, type) => { let a = -1, b = -1; for (let i = 0; i < N; i++) if (typeAt(sd, Q[i].s) === type) { if (a < 0) a = i; b = i; } return a < 0 ? null : [a, Math.min(N - 1, b + 1)]; };
  for (const sd of [-1, 1]) {
    const r = run(sd, 'wall');
    if (r) K.add('perf', strip(Q, r[0], r[1], sd * (HW - 0.15), (q) => q.y + 0.22, (q) => q.y + 0.88, { uScale: 1.6, vScale: 1.6 }));
    const f = run(sd, 'fin');
    if (f) {
      K.add('perf', strip(Q, f[0], f[1], sd * (HW - 0.1), (q) => q.y + 0.22, (q) => q.y + 1.0, { uScale: 1.6, vScale: 1.6 }));
      K.add('glassRail', strip(Q, f[0], f[1], sd * (HW - 0.1), (q) => q.y + 1.0, (q) => q.y + 2.85));
      K.add('corten', strip(Q, f[0], f[1], sd * (HW - 0.08), (q) => q.y + 2.85, (q) => q.y + 2.93)); // top channel
    }
  }
  const tallRange = [Math.max(0, sA - 0.5), sCut + 1.5];
  // parapet colliders (per side, per 6 m chunk, with the chunk's y range) — openings left out
  for (const sd of [-1, 1]) {
    let run = [];
    const flushRun = () => {
      if (run.length > 1) {
        for (let k = 0; k < run.length - 1; k += 5) {
          const seg = run.slice(k, Math.min(run.length, k + 6));
          const ys = seg.map((q) => q.y);
          const top = Math.max(...ys) + (seg.some((q) => q.s >= tallRange[0] && q.s <= tallRange[1]) ? 2.8 : 1.4);
          ctx.colliders.addPolyline(seg.map((q) => off(q, sd * (HW - 0.15))), Math.max(0, Math.min(...ys) - GIRDER), top);
        }
      }
      run = [];
    };
    for (const q of Q) { if (sd === OUT && outerOpen(q.s)) { flushRun(); continue; } run.push(q); }
    flushRun();
  }
  // walkable deck (chunks of 6 samples, height by projection on the chunk's centreline)
  const chunkFn = (seg) => (x, z) => {
    let best = Infinity, y = seg[0].y;
    for (let k = 0; k < seg.length - 1; k++) {
      const a = seg[k], b = seg[k + 1], ex = b.x - a.x, ez = b.z - a.z, L2 = ex * ex + ez * ez || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / L2));
      const d = (a.x + ex * t - x) ** 2 + (a.z + ez * t - z) ** 2;
      if (d < best) { best = d; y = a.y + (b.y - a.y) * t; }
    }
    return y;
  };
  for (let k = 0; k < N - 1; k += 5) {
    const seg = Q.slice(k, Math.min(N, k + 6));
    const poly = [...seg.map((q) => off(q, -HW)), ...seg.slice().reverse().map((q) => off(q, HW))];
    ctx.walkable.addFn(poly, chunkFn(seg));
  }

  // ---- piers (concrete-grey blade piers outside the cut; photo "Bike Parking under ISEC Bridge")
  const pierAt = (s, wide = 3.4) => {
    const q = Q[Math.min(N - 1, Math.round(s / (S / (N - 1))))];
    const h = q.y - GIRDER; if (h < 0.9) return;
    const ang = Math.atan2(q.tz, q.tx);
    K.add('corten', panel(q.x, 0, q.z, 0.7, h, wide, ang));
    K.add('corten', panel(q.x, h - 0.35, q.z, 1.1, 0.35, W - 0.4, ang));
    ctx.colliders.addBox(q.x, q.z, 0.8, wide, -ang, 0, h);
  };
  // north part (outside the cut: deck edges with x + z < CUT_N)
  for (const s of [4.5, sA + 3.0]) { const q = Q[Math.round(s / (S / (N - 1)))]; const l = off(q, -HW), r = off(q, HW); if (Math.max(l[0] + l[1], r[0] + r[1]) < CUT_N - 1) pierAt(s); }
  for (let s = sCut + 3.0; s < S; s += 11) pierAt(s, 3.0);

  // ---- north grand stair to the Snell Library courtyard: two granite flights of 11 risers with a granite landing,
  // solid granite cheek walls down to grade, Cor-Ten perforated parapets on both sides, stainless side + centre rails
  {
    const top = [Q[0].x, Q[0].z];
    const dx = top[0] - STAIR_FOOT[0], dz = top[1] - STAIR_FOOT[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
    const NR = 22, NF = 11, LL = 1.6, rise = Y_NORTH / NR, tread = (L - LL) / NR, SW = 6.2, ang = Math.atan2(uz, ux), CW = 0.4;
    const along = (k) => (k < NF ? k * tread : LL + k * tread);             // start of tread k along the run
    for (let k = 0; k < NR; k++) K.add('graniteJ', panel(STAIR_FOOT[0] + ux * (along(k) + tread / 2), 0, STAIR_FOOT[1] + uz * (along(k) + tread / 2), tread + 0.02, (k + 1) * rise, SW, ang));
    const lc = NF * tread + LL / 2; // landing (solid to grade)
    K.add('graniteJ', panel(STAIR_FOOT[0] + ux * lc, 0, STAIR_FOOT[1] + uz * lc, LL + 0.02, NF * rise, SW, ang));
    const yOf = (t) => (t < NF * tread ? Math.min(NF, Math.floor(t / tread) + 1) * rise : t < NF * tread + LL ? NF * rise : Math.min(NR, NF + Math.floor((t - NF * tread - LL) / tread) + 1) * rise);
    const pitch = (t) => (t < NF * tread ? (t / (NF * tread)) * NF * rise : t < NF * tread + LL ? NF * rise : NF * rise + ((t - NF * tread - LL) / (NF * tread)) * NF * rise);
    const stairPoly = [[STAIR_FOOT[0] + nx * SW / 2, STAIR_FOOT[1] + nz * SW / 2], [top[0] + nx * SW / 2, top[1] + nz * SW / 2], [top[0] - nx * SW / 2, top[1] - nz * SW / 2], [STAIR_FOOT[0] - nx * SW / 2, STAIR_FOOT[1] - nz * SW / 2]];
    ctx.walkable.addFn(stairPoly, (x, z) => Math.max(0, yOf((x - STAIR_FOOT[0]) * ux + (z - STAIR_FOOT[1]) * uz)));
    for (const sd of [-1, 1]) {
      const oc = sd * (SW / 2 + CW / 2);
      const a = [STAIR_FOOT[0] + nx * oc, STAIR_FOOT[1] + nz * oc], b = [top[0] + nx * oc, top[1] + nz * oc];
      const Qs = resample([a, b], 0.4).map((q) => ({ ...q, y: Math.max(rise, pitch(q.s)) + 0.2 }));
      const n = Qs.length - 1;
      // granite cheek wall: both faces + top, from grade; end cap at the foot
      K.add('graniteJ', strip(Qs, 0, n, -CW / 2, () => 0, (q) => q.y, { uScale: 2, vScale: 2 }));
      K.add('graniteJ', strip(Qs, 0, n, CW / 2, () => 0, (q) => q.y, { uScale: 2, vScale: 2 }));
      K.add('graniteJ', band(Qs, 0, n, -CW / 2, CW / 2, (q) => q.y, false, 2));
      K.add('graniteJ', panel(a[0], 0, a[1], 0.02, Qs[0].y, CW, ang));
      // Cor-Ten parapet with the laser-cut pattern on top of the cheek wall + rust cap
      if (nx * sd > 0) { // east side only: the west side has just the low granite cheek + stainless rail (Commons photo)
        K.add('perf', strip(Qs, 0, n, 0, (q) => q.y, (q) => q.y + 1.0, { uScale: 1.6, vScale: 1.6 }));
        K.add('corten', band(Qs, 0, n, -0.06, 0.06, (q) => q.y + 1.0, false, 2));
        K.add('corten', strip(Qs, 0, n, -0.06, (q) => q.y + 0.9, (q) => q.y + 1.0));
        K.add('corten', strip(Qs, 0, n, 0.06, (q) => q.y + 0.9, (q) => q.y + 1.0));
      }
      ctx.colliders.addPolyline([[STAIR_FOOT[0] + nx * sd * SW / 2, STAIR_FOOT[1] + nz * sd * SW / 2], [top[0] + nx * sd * SW / 2, top[1] + nz * sd * SW / 2]], 0, Y_NORTH + 1.3);
    }
    // stainless handrails: both sides (wall-mounted, 0.9 m above the pitch line) + centre rail on posts
    for (const o of [-(SW / 2 - 0.08), 0, SW / 2 - 0.08]) {
      const P0 = (t) => [STAIR_FOOT[0] + ux * t + nx * o, pitch(t) + 0.9, STAIR_FOOT[1] + uz * t + nz * o];
      const ts = [-0.3, NF * tread, NF * tread + LL, L];
      for (let k = 0; k < ts.length - 1; k++) K.add('aluminum', bar(P0(Math.max(0, ts[k])).map((v, i) => (i === 1 && ts[k] < 0 ? 0.9 : v)).map((v, i) => (i === 0 ? v + (ts[k] < 0 ? ux * ts[k] : 0) : i === 2 ? v + (ts[k] < 0 ? uz * ts[k] : 0) : v)), P0(ts[k + 1]), 0.05));
      if (o === 0) for (let t = 0.2; t <= L; t += 1.5) { const p = P0(t); K.add('aluminum', bar([p[0], yOf(t), p[2]], p, 0.045)); }
    }
    // low planting beds with granite seat walls either side of the foot of the flight (Commons "ISEC Bridge at Snell Library")
    for (const sd of [-1, 1]) {
      const l0 = SW / 2 + CW + 0.6, l1 = l0 + 3.0, a0 = -4.2, a1 = 1.2, P = (a, l) => [STAIR_FOOT[0] + ux * a + nx * sd * l, STAIR_FOOT[1] + uz * a + nz * sd * l];
      const bed = [P(a0, l0), P(a1, l0), P(a1, l1), P(a0, l1)];
      const cx = (bed[0][0] + bed[2][0]) / 2, cz = (bed[0][1] + bed[2][1]) / 2;
      K.add('hedge', panel(cx, 0, cz, a1 - a0 - 0.5, 0.62, l1 - l0 - 0.5, ang));           // shrubs / groundcover mass
      for (let k = 0; k < 4; k++) {                                                          // 0.45 m granite seat walls
        const p = bed[k], q = bed[(k + 1) % 4], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], ll = Math.hypot(q[0] - p[0], q[1] - p[1]);
        K.add('graniteJ', panel(m[0], 0, m[1], ll + 0.45, 0.45, 0.45, Math.atan2(q[1] - p[1], q[0] - p[0])));
      }
      ctx.colliders.addPolygon(bed, 0, 0.45);
      ctx.walkable.addFlat(bed, 0.45);
    }
  }

  // ---- apron stair from the south landing down to the EXP / Columbus Ave walk (toward OSM node 130.8,255.3)
  {
    const qa = Q[Math.round(sStairApron / (S / (N - 1)))];
    const head = off(qa, OUT * HW);
    const tgt = [130.8, 255.3];
    let ux = tgt[0] - head[0], uz = tgt[1] - head[1]; const L0 = Math.hypot(ux, uz); ux /= L0; uz /= L0;
    const nx = -uz, nz = ux, y0 = qa.y, NR = Math.max(2, Math.round((y0 - Y_PLAZA) / 0.165)), rise = (y0 - Y_PLAZA) / NR, tread = 0.33, SW = 5.6, L = NR * tread, ang = Math.atan2(uz, ux);
    for (let k = 0; k < NR; k++) {
      const c = (k + 0.5) * tread, h = y0 - k * rise;
      K.add('graniteJ', panel(head[0] + ux * c, 0, head[1] + uz * c, tread + 0.02, h, SW, ang));
    }
    const poly = [[head[0] + nx * SW / 2 - ux * 0.6, head[1] + nz * SW / 2 - uz * 0.6], [head[0] + nx * SW / 2 + ux * L, head[1] + nz * SW / 2 + uz * L], [head[0] - nx * SW / 2 + ux * L, head[1] - nz * SW / 2 + uz * L], [head[0] - nx * SW / 2 - ux * 0.6, head[1] - nz * SW / 2 - uz * 0.6]];
    ctx.walkable.addFn(poly, (x, z) => { const t = (x - head[0]) * ux + (z - head[1]) * uz; return t < 0 ? y0 : t >= L ? Y_PLAZA : y0 - Math.floor(t / tread) * rise; });
    for (const sd of [-1, 1]) {
      const ox = nx * sd * SW / 2, oz = nz * sd * SW / 2;
      const a = [head[0] + ox, head[1] + oz], b = [head[0] + ox + ux * L, head[1] + oz + uz * L];
      K.add('corten', panel((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, L, y0 + 0.2, 0.06, ang)); // rust cheek walls
      K.add('aluminum', bar([a[0] - nx * sd * 0.25, y0 + 0.9, a[1] - nz * sd * 0.25], [b[0] - nx * sd * 0.25, 0.9, b[1] - nz * sd * 0.25], 0.05));
      ctx.colliders.addPolyline([a, b], 0, y0 + 1.0);
    }
  }
  // raised plaza node (granite-edged, paved) + ramp along the EXP–ISEC walk down to Columbus Ave grade
  {
    const RN = 3.4, ring = [];
    for (let k = 0; k < 24; k++) ring.push([PLAZA[0] + Math.cos(k / 24 * Math.PI * 2) * RN, PLAZA[1] + Math.sin(k / 24 * Math.PI * 2) * RN]);
    const disc = new THREE.CircleGeometry(RN, 24); disc.rotateX(-Math.PI / 2); disc.translate(PLAZA[0], Y_PLAZA, PLAZA[1]);
    const du = disc.attributes.uv; for (let k = 0; k < du.count; k++) du.setXY(k, 0.3 + du.getX(k) * 0.4, du.getY(k) * 0.4);
    K.add('deck', disc);
    const rq = ring.concat([ring[0]]).map((p, k, A) => { const b = A[Math.min(A.length - 1, k + 1)], a = A[Math.max(0, k - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: p[0], z: p[1], s: k * 0.9, y: Y_PLAZA, tx: (b[0] - a[0]) / l, tz: (b[1] - a[1]) / l, nx: -(b[1] - a[1]) / l, nz: (b[0] - a[0]) / l }; });
    K.add('graniteJ', strip(rq, 0, rq.length - 1, 0, () => 0, () => Y_PLAZA + 0.02, { uScale: 2, vScale: 2 }));
    ctx.walkable.addFlat(ring, Y_PLAZA);
    // stainless edge railing (same as the ramps), open where the loop ramp, apron stair and Columbus ramp arrive
    {
      const gaps = [];
      const dirTo = (p) => Math.atan2(p[1] - PLAZA[1], p[0] - PLAZA[0]);
      if (loopRoad) gaps.push(dirTo(loopRoad.p[1]));
      const cw0 = roads.find((r) => r.name === undefined && Math.hypot(r.p[0][0] - PLAZA[0], r.p[0][1] - PLAZA[1]) < 1 && Math.hypot(r.p[r.p.length - 1][0] - 175.3, r.p[r.p.length - 1][1] - 317.5) < 1);
      if (cw0) gaps.push(dirTo(cw0.p[2] || cw0.p[1]));
      gaps.push(dirTo(off(Q[Math.round((sLand + 1.0) / (S / (N - 1)))], OUT * HW)));
      const open = (a) => gaps.some((g) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < 0.5);
      const RR = RN - 0.1;
      let runPts = [];
      const flushR = () => { if (runPts.length > 1) ctx.colliders.addPolyline(runPts, 0, Y_PLAZA + 1.1); runPts = []; };
      for (let k = 0; k <= 48; k++) {
        const a = k / 48 * Math.PI * 2;
        if (open(a)) { flushR(); continue; }
        const p = [PLAZA[0] + Math.cos(a) * RR, PLAZA[1] + Math.sin(a) * RR];
        if (runPts.length) { const q = runPts[runPts.length - 1]; for (const hy of [1.07, 0.55]) K.add('aluminum', bar([q[0], Y_PLAZA + hy, q[1]], [p[0], Y_PLAZA + hy, p[1]], hy > 1 ? 0.05 : 0.03)); }
        if (k % 3 === 0) K.add('aluminum', bar([p[0], Y_PLAZA, p[1]], [p[0], Y_PLAZA + 1.07, p[1]], 0.05));
        runPts.push(p);
      }
      flushR();
    }
    const cr = roads.find((r) => r.name === undefined && Math.hypot(r.p[0][0] - PLAZA[0], r.p[0][1] - PLAZA[1]) < 1 && Math.hypot(r.p[r.p.length - 1][0] - 175.3, r.p[r.p.length - 1][1] - 317.5) < 1);
    if (cr) {
      const QC0 = resample(chaikin(cr.p.map((p) => [p[0], p[1]]), 2), 0.8);
      const QC = QC0.filter((q) => q.s >= RN - 0.3 && q.s <= RN + 34);
      const c0 = QC[0].s, c1 = QC[QC.length - 1].s, n = QC.length, hw = RAMP_W / 2;
      for (const q of QC) q.y = Y_PLAZA + (0.17 - Y_PLAZA) * (q.s - c0) / (c1 - c0);
      K.add('deck', band(QC, 0, n - 1, -hw, hw, (q) => q.y, false, W, HW));
      for (const sd of [-1, 1]) {
        K.add('graniteJ', strip(QC, 0, n - 1, sd * hw, () => 0, (q) => q.y + 0.08, { uScale: 3, vScale: 3 }));
        const rail = QC.map((q) => off(q, sd * (hw - 0.08)));
        for (let k = 0; k < n; k += 2) K.add('aluminum', bar([rail[k][0], QC[k].y, rail[k][1]], [rail[k][0], QC[k].y + 1.07, rail[k][1]], 0.05));
        for (let k = 0; k < n - 1; k++) for (const hy of [1.07, 0.55]) K.add('aluminum', bar([rail[k][0], QC[k].y + hy, rail[k][1]], [rail[k + 1][0], QC[k + 1].y + hy, rail[k + 1][1]], hy > 1 ? 0.05 : 0.03));
        ctx.colliders.addPolyline(rail, 0, Y_PLAZA + 1.1);
      }
      for (let k = 0; k < n - 1; k += 6) { const seg = QC.slice(k, Math.min(n, k + 7)); ctx.walkable.addFn([...seg.map((q) => off(q, -hw)), ...seg.slice().reverse().map((q) => off(q, hw))], chunkFn(seg)); }
    }
  }

  // ---- spur + teardrop loop ramp (galvanised pipe railings) down to the plaza at (130.8, 255.3)
  if (spurRoad && loopRoad) {
    const pts = [...spurRoad.p.slice().reverse().map((p) => [p[0], p[1]]), ...loopRoad.p.slice().reverse().slice(1).map((p) => [p[0], p[1]])];
    const QR0 = resample(chaikin(pts, 2), 0.8);
    // start where the ramp leaves the walkway's outer edge
    const iJ = near(pts[0][0], pts[0][1]);
    const yJ = Q[iJ].y;
    let k0 = 0;
    for (let k = 0; k < QR0.length; k++) { const j = near(QR0[k].x, QR0[k].z); if (Math.hypot(QR0[k].x - Q[j].x, QR0[k].z - Q[j].z) > HW - 0.3) { k0 = k; break; } }
    const QR = QR0.slice(k0);
    const s0 = QR[0].s, s1 = QR[QR.length - 1].s;
    for (const q of QR) q.y = yJ + (Y_PLAZA - yJ) * (q.s - s0) / (s1 - s0);
    const n = QR.length, hw = RAMP_W / 2;
    K.add('deck', band(QR, 0, n - 1, -hw, hw, (q) => q.y, false, W, HW));
    for (const sd of [-1, 1]) {
      K.add('graniteJ', strip(QR, 0, n - 1, sd * hw, () => 0, (q) => q.y + 0.08, { uScale: 3, vScale: 3 }));
      // galvanised railing: posts every ~1.8 m, top + mid rail
      const rail = QR.map((q) => off(q, sd * (hw - 0.08)));
      for (let k = 0; k < n; k += 2) K.add('aluminum', bar([rail[k][0], QR[k].y, rail[k][1]], [rail[k][0], QR[k].y + 1.07, rail[k][1]], 0.05));
      for (let k = 0; k < n - 1; k++) {
        for (const hy of [1.07, 0.55]) K.add('aluminum', bar([rail[k][0], QR[k].y + hy, rail[k][1]], [rail[k + 1][0], QR[k + 1].y + hy, rail[k + 1][1]], hy > 1 ? 0.05 : 0.03));
      }
      ctx.colliders.addPolyline(rail, 0, Math.max(...QR.map((q) => q.y)) + 1.1);
    }
    for (let k = 0; k < n - 1; k += 6) {
      const seg = QR.slice(k, Math.min(n, k + 7));
      ctx.walkable.addFn([...seg.map((q) => off(q, -hw)), ...seg.slice().reverse().map((q) => off(q, hw))], chunkFn(seg));
    }
  }

  K.flush(ctx.scene);

  // ---- label (teleport onto the deck at the north end of the span, looking along it toward ISEC)
  const tq = Q[Math.round((sA + 6) / (S / (N - 1)))];
  const span = Q.filter((q) => q.s <= sLand + 4);
  const poly = [...span.map((q) => off(q, -HW)), ...span.slice().reverse().map((q) => off(q, HW))];
  label(ctx, { name: meta.name, osmName: 'ISEC Pedestrian Bridge', zh: meta.zh, poly, teleport: { x: tq.x, z: tq.z, yaw: Math.atan2(-tq.tx, -tq.tz) } });
  console.log(`[isec-bridge] path ${S.toFixed(1)} m, north landing to s=${sA.toFixed(1)}, cut wall s=${sCut.toFixed(1)} y=${yAt(sCut).toFixed(2)}, landing s=${sLand.toFixed(1)} y=${yAt(sLand).toFixed(2)}, ramp ${grade}%`);
}
