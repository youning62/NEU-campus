// ISEC Pedestrian Bridge ("PedX bridge", Payette / opened May 2019) over the Southwest Corridor cut
// (Orange Line + NEC commuter rail) between the Snell Library / Egan courtyard and ISEC. Round-2 1:1 rebuild.
// Spec: research/buildings/isec-bridge/spec.md. References: Wikimedia Commons "Category:ISEC pedestrian bridge"
// (E. Orde, CC BY-SA 4.0; ajay_suresh, CC BY 4.0), Mapillary 1513821307467006 (loop ramp), Esri/BPDA ortho (plan).
//
// What the photos show (and what is modelled):
//  - weathering-steel (Cor-Ten) structure, NOT white steel: rust box-girder fascia ~1 m deep, rust soffit,
//    concrete deck with saw-cut joints;
//  - over the north part and the tracks: tall (~2.55 m) dense narrow leaning rust fins on the east side with full-height clear glass
//    behind them (no screen band), fins up-lit; west side: one smooth curved corten sheet ~2.4-2.6 m with a fold ~1/3 up;
//  - south landing + curved walkway along the cut to ISEC: low (~1.25 m) canted rust panels with lit slots,
//    LED strip in the curb at the base of every parapet;
//  - north end: wide granite grand stair down into the Snell Library courtyard, perforated rust guard on its
//    east side, stainless handrails (Commons "ISEC Bridge at Snell Library");
//  - north end, Snell (library) side: an elevator tower clad in charcoal metal panels with stainless trim and a slot
//    window, reached from the deck over a short steel-grate landing with mesh rails (owner photos 2026-12; LiDAR roof).
// Deck profile (2026-12 rework): measured from the MassGIS / USGS 3DEP 2021 LiDAR bridge-deck returns (class 17):
// 7.0 m NAVD at the north landing, crest 8.41 m over the tracks, 7.95 m where the deck meets the upper ISEC / EXP plaza
// (the plaza is 4.5 m above Columbus Ave). Game y = NAVD - local grade datum (Snell plaza 2.85 m at the north end,
// Columbus Ave 3.42 m at the south end): 4.15 m at the north landing, ~5.2 m crest, 4.55 m at the deck end. The deck
// now ends on the upper plaza (src/world/b/columbus/site-isec-exp.js builds the plaza, its stair and ramp to Columbus
// Ave); it no longer runs on along the tracks or ramps down to grade.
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
// (the plaza footways south of the deck end are hidden / rebuilt by site-isec-exp.js)
export const hidesRoads = ['ISEC Pedestrian Bridge', { name: undefined, near: [64.8, 175.5], r: 1.5 }];

// ------------------------------------------------------------------ measured plan / parameters
const STAIR_FOOT = [65.5, 178.6], STAIR_TOP = [67.6, 187.8];   // north grand stair (LiDAR: deck level from z ~187.5, foot at the plaza)
const W = 5.0;              // deck out-to-out (Esri/BPDA ortho: 4.8–5.3 m)
const HW = W / 2;
const Y_NORTH = 4.15;       // north landing deck (LiDAR 7.0 m NAVD over the 2.85 m Snell plaza; 26 risers)
const Y_END = 4.55;         // deck end = upper ISEC / EXP plaza (LiDAR 7.95-8.0 m NAVD, Columbus Ave 3.42-3.45 m)
// LiDAR deck-top profile (2021 USGS 3DEP / MassGIS, class 17 returns, median per 2 m cell): [x, z, NAVD m]
const PROFILE = [[68.6, 191.0, 7.0], [70.6, 197.5, 7.0], [72, 204, 7.37], [75, 210, 7.72], [78, 216, 7.99], [81, 219, 8.15], [84, 222, 8.27],
  [87, 226, 8.35], [91, 230, 8.40], [95, 234, 8.41], [99, 237.5, 8.37], [105, 241, 8.25], [111, 244.5, 8.08], [115, 246.5, 7.98], [119, 248.0, 7.96], [123.5, 250.8, 7.97]];
const DATUM_N = 2.85, DATUM_S = 3.42;
const GIRDER = 0.95;        // girder depth below deck top
const CUT_N = 318, CUT_S = 361.5;   // game corridor cut walls ~ lines x + z = const (greenline/corridor.js; north wall moved 289 -> ~316-320)
// deck end: 1.6 m past the OSM corner node (122.0, 250.1) along the last span segment, just clear of the service road
const DECK_END = [123.45, 250.77];
// elevator tower beside the north landing, Snell side (LiDAR building returns, roof 11.7 m NAVD; ortho footprint):
// 3.8 m along the bridge axis x 3.6 m across, roof y = 8.85; the deck-level door faces the deck (west face)
const ELEV_C = [74.6, 191.9], ELEV_U = [0.262, 0.965], ELEV_V = [0.965, -0.262], ELEV_L = 3.8, ELEV_W = 3.6, ELEV_H = 8.85;
const ELEV_PT = (u, v) => [+(ELEV_C[0] + ELEV_U[0] * u + ELEV_V[0] * v).toFixed(2), +(ELEV_C[1] + ELEV_U[1] * u + ELEV_V[1] * v).toFixed(2)];
/** north grand stair bottom point [x, z, y] (Snell plaza grade) — for snell-library.js */
export const NORTH_LANDING_FOOT = [STAIR_FOOT[0], STAIR_FOOT[1], 0];
/** elevator tower footprint [[x, z] x4] (corner order), roof y = 8.85 — for snell-library.js */
export const ELEVATOR_FOOTPRINT = [ELEV_PT(-ELEV_L / 2, -ELEV_W / 2), ELEV_PT(ELEV_L / 2, -ELEV_W / 2), ELEV_PT(ELEV_L / 2, ELEV_W / 2), ELEV_PT(-ELEV_L / 2, ELEV_W / 2)];
/** deck end on the upper plaza: centre [x, z], deck top y */
export const BRIDGE_DECK_END = { x: DECK_END[0], z: DECK_END[1], y: Y_END, w: W };

// ------------------------------------------------------------------ path helpers
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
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
function wireMeshTexture() { // stainless rope mesh (owner photos 22 / 24): diamond cells ~0.1 x 0.07 m with slightly wavy
  // wires; the gaps keep a faint tint so the mesh reads as a grey haze at distance. UV = metres (1 tile = 1 m).
  return canvasTexture(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(200,204,206,0.10)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(214,218,220,1)'; g.lineWidth = 2.2; g.lineCap = 'round';
    const nx = 10, ny = 14, cw = w / nx, ch = h / ny;
    for (let i = -1; i <= nx; i++) for (let j = 0; j < ny; j++) {
      const x = i * cw + (j % 2 ? cw / 2 : 0), y = j * ch;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + cw * 0.32, y + ch * 0.42, x + cw / 2, y + ch); g.stroke();
      g.beginPath(); g.moveTo(x + cw, y); g.quadraticCurveTo(x + cw * 0.68, y + ch * 0.42, x + cw / 2, y + ch); g.stroke();
    }
  }, { repeat: [1, 1] });
}
/** box panel whose side faces get UVs in metres (for the wire mesh) */
function meshPanel(x, y, z, w, h, t, ang) {
  const g = panel(x, y, z, w, h, t, ang), u = g.attributes.uv;
  for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) * w, u.getY(k) * h);
  return g;
}
function deckTexture() { // plain light concrete pavers (0.6 x 0.3 m running bond, fine joints; owner photo 21 shows no
  // edge strip). u: 0..1 = full deck width (5 m), v: 5 m along the deck.
  return canvasTexture(512, 512, (g, w, h) => {
    const r = rng(5), px = w / W;   // px per metre
    g.fillStyle = '#a3a3a0'; g.fillRect(0, 0, w, h);
    const rowH = 0.3 * px, pw = 0.6 * px;
    for (let row = 0; row * rowH < h; row++) {
      const y = row * rowH, o = row % 2 ? pw / 2 : 0;
      for (let x = -o; x < w; x += pw) { const v = 178 + r() * 14; g.fillStyle = `rgb(${v + 2},${v + 1},${v - 2})`; g.fillRect(x + 1, y + 1, pw - 2, rowH - 2); }
    }
    for (let i = 0; i < 6000; i++) { const v = 110 + r() * 70; g.fillStyle = `rgba(${v},${v},${v},0.12)`; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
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

  // ---- materials (8 keys -> 8 draw calls)
  const rust = rustTexture();
  K.defMat('corten', new THREE.MeshStandardMaterial({ map: rust, color: 0xffffff, roughness: 0.82, metalness: 0.2, side: THREE.DoubleSide }));
  const finMat = new THREE.MeshStandardMaterial({ color: 0x5e3421, roughness: 0.65, metalness: 0.2, side: THREE.DoubleSide, emissive: 0xffb866, emissiveMap: upGlowTexture(), emissiveIntensity: 0 });
  nightGlow(ctx, finMat, 0.9);
  K.defMat('cortenFin', finMat);
  // fin glazing: thin clear pane with a faint sky reflection (owner photo 21)
  K.defMat('finGlass', new THREE.MeshStandardMaterial({ color: 0xe4f0f4, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.0, side: THREE.DoubleSide, depthWrite: false }));
  K.defMat('wireMesh', new THREE.MeshStandardMaterial({ map: wireMeshTexture(), color: 0xffffff, transparent: true, roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide, depthWrite: false }));
  // smooth weathered sheet for the west wall (owner photo 21: one continuous curved plate, no mottling)
  K.defMat('cortenSheet', new THREE.MeshStandardMaterial({ color: 0x9a5530, roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide }));
  const pt = perfTextures();
  const perfMat = new THREE.MeshStandardMaterial({ map: pt.map, roughness: 0.8, metalness: 0.2, emissive: 0xffd49a, emissiveMap: pt.em, emissiveIntensity: 0, side: THREE.DoubleSide });
  nightGlow(ctx, perfMat, 1.6);
  K.defMat('perf', perfMat);
  K.defMat('deck', new THREE.MeshStandardMaterial({ map: deckTexture(), roughness: 0.92, metalness: 0 }));
  K.defMat('graniteJ', new THREE.MeshStandardMaterial({ map: graniteTexture(), roughness: 0.78, metalness: 0 }));
  // shared kit keys: 'glassRail' (polycarbonate behind the fins), 'aluminum' (handrails).
  // LED strips use 'cortenFin' with v = 0 (full emissive of its up-glow map) -> no separate material

  // ---- main path: north landing -> span -> deck end on the upper ISEC / EXP plaza (the OSM way's corner node; the
  // OSM way's continuation along the tracks is the upper plaza's edge walk, built by site-isec-exp.js)
  let P = road.p.map((p) => [p[0], p[1]]);
  const iL = P.findIndex((p) => Math.hypot(p[0] - 122, p[1] - 250.1) < 0.5);
  // nudge the first ~25 m 0.5 m west (Snell Library's west wall is within 1 m of the OSM line)
  P = P.map((p, i) => (i < 8 ? [p[0] - 0.5 * (1 - i / 8), p[1]] : p));
  P = [STAIR_TOP, ...P.slice(0, iL + 1), DECK_END];
  P = chaikin(P, 2);
  const Q = resample(P, 1.0);
  const N = Q.length, S = Q[N - 1].s;
  const near = (x, z) => { let bi = 0, bd = Infinity; for (let i = 0; i < N; i++) { const d = (Q[i].x - x) ** 2 + (Q[i].z - z) ** 2; if (d < bd) { bd = d; bi = i; } } return bi; };
  const sA = Q[near(69.1 - 0.5, 193.3)].s;          // end of the north landing's head (stair side)
  const iLand = near(122, 250.1);
  // last sample whose deck edges are still over / at the south cut wall
  let iCut = 0;
  for (let i = 0; i < N; i++) { const l = off(Q[i], -HW), r = off(Q[i], HW); if (Math.min(l[0] + l[1], r[0] + r[1]) < CUT_S && i < iLand) iCut = i; }
  const sCut = Q[iCut].s + 1.0;
  // LiDAR profile -> game y (datum: Snell plaza at the north landing, Columbus Ave grade at the deck end)
  const PS = PROFILE.map(([x, z, h]) => [Q[near(x, z)].s, h]).sort((a, b) => a[0] - b[0]);
  PS[0][0] = 0; PS[PS.length - 1][0] = S;
  const sFlat = PS[1][0];
  const navd = (s) => { for (let k = 1; k < PS.length; k++) if (s <= PS[k][0]) return PS[k - 1][1] + (PS[k][1] - PS[k - 1][1]) * (s - PS[k - 1][0]) / ((PS[k][0] - PS[k - 1][0]) || 1); return PS[PS.length - 1][1]; };
  const datum = (s) => DATUM_N + (DATUM_S - DATUM_N) * Math.max(0, Math.min(1, (s - sFlat) / (S - sFlat)));
  const yAt = (s) => navd(s) - datum(s);
  for (const q of Q) q.y = yAt(q.s);
  // light smoothing of the piecewise-linear profile (keeps the flat landing and the end level)
  { const ys = Q.map((q) => q.y); for (let i = 1; i < N - 1; i++) if (Q[i].s > sFlat + 1 && Q[i].s < S - 1.5) Q[i].y = (ys[i - 1] + 2 * ys[i] + ys[i + 1]) / 4; }
  const yMax = Math.max(...Q.map((q) => q.y));
  const sLand = Q[iLand].s;
  // IN = east side (Snell side at the north end, then over the tracks: fins + glazing), OUT = west side (solid wall)
  const q10 = Q[Math.min(N - 1, 10)];
  const IN = off(q10, 1)[0] > q10.x ? 1 : -1, OUT = -IN;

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
    // girder end face at the deck end (seen from the service road below; the deck top meets the plaza flush)
    const e = Q[N - 1], el = off(e, -HW), er = off(e, HW);
    K.add('corten', strip([{ ...e, x: el[0], z: el[1], nx: e.tx, nz: e.tz, s: 0 }, { ...e, x: er[0], z: er[1], nx: e.tx, nz: e.tz, s: W }], 0, 1, 0, () => e.y - GIRDER, () => e.y - 0.02));
  }

  // ---- parapets (owner photos 2026-12, Commons 54954549020 / "ISEC Bridge 01-02"): west/outer side = one tall
  // (~2.2-2.5 m), solid, gently curving Cor-Ten wall of large slightly canted plates from the north landing to the deck
  // end; east side (Snell side, then over the tracks) = tall narrow canted fins with clear glazing behind, also to the
  // deck end, where the fins finish at the plaza. Low panels only at the stair head.
  const typeAt = (sd, s) => (s < sA - 0.5 ? 'low' : sd === OUT ? 'wall' : 'fin');
  // wall/mid/low = warped plates: ruled surface between the base line and an outward-leaning (12°) top line whose
  // height sweeps smoothly along the span; alternate plates sit 4 cm proud and overlap 6 cm (vertical seams).
  // fin = narrow canted plates over the NEC tracks, all canted the same way (sawtooth in "ISEC Bridge 01/02").
  const LEAN = Math.tan(0.21);
  const TYPES = {
    wall: { pitch: 1.95, base: 0.12, inset: 0.15, fold: true, hf: (s) => 2.38 + 0.25 * Math.max(0, 1 - s / 60) + 0.06 * Math.sin(s * 0.11 + 0.7) },
    mid: { pitch: 1.45, base: 0.2, inset: 0.3, hf: (s) => 1.95 + 0.22 * Math.sin(s * 0.37 + 1.9) },
    fin: { w: 0.16, pitch: 0.22, h: 2.55, base: 0.12, cant: 0.9, tilt: 0.09, inset: 0.22 },   // dense narrow leaning blades, ~0.3 m apart, glass between (owner photo 21)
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
      if (T.fold) { // horizontal fold ~1/3 up: lower band leans out, upper sheet near-vertical
        const hk = h * 0.34, dk = d0 + hk * 0.55, kk = off(q, sd * dk), tt = off(q, sd * (dk + (h - hk) * 0.09));
        rows.push([[b[0], q.y + T.base, b[1]], [kk[0], q.y + T.base + hk, kk[1]], k / n, [tt[0], q.y + T.base + h, tt[1]]]);
      } else rows.push([[b[0], q.y + T.base, b[1]], [t[0], q.y + T.base + h, t[1]], k / n]);
    }
    const segs = T.fold ? [[0, 1], [1, 3]] : [[0, 1]];
    for (const [i0, i1] of segs) for (let k = 0; k < n; k++) {
      const a0 = rows[k][i0], a1 = rows[k][i1], ua = rows[k][2], b0 = rows[k + 1][i0], b1 = rows[k + 1][i1], ub = rows[k + 1][2];
      const ex = b0[0] - a0[0], ey = b0[1] - a0[1], ez = b0[2] - a0[2], fx = a1[0] - a0[0], fy = a1[1] - a0[1], fz = a1[2] - a0[2];
      let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      pos.push(...a0, ...b0, ...b1, ...a0, ...b1, ...a1);
      uv.push(ua, 0, ub, 0, ub, 1, ua, 0, ub, 1, ua, 1);
      for (let m = 0; m < 6; m++) nrm.push(nx, ny, nz);
    }
    K.add(T.fold ? 'cortenSheet' : 'cortenFin', geo(pos, nrm, uv));
    // top edge lip (plate thickness reads from below / along the span)
    K.add('corten', geo(...(() => { const p = [], nn = [], u = []; for (let k = 0; k < n; k++) { const a = rows[k][T.fold ? 3 : 1], b = rows[k + 1][T.fold ? 3 : 1]; p.push(a[0], a[1], a[2], b[0], b[1], b[2], b[0], b[1] - 0.03, b[2], a[0], a[1], a[2], b[0], b[1] - 0.03, b[2], a[0], a[1] - 0.03, a[2]); for (let m = 0; m < 6; m++) nn.push(0, 1, 0); u.push(0, 0, 1, 0, 1, 0.1, 0, 0, 1, 0.1, 0, 0.1); } return [p, nn, u]; })()));
  };
  // east-side opening onto the elevator's grate landing (door centre projected on the path)
  const qE = Q[near(ELEV_C[0] - ELEV_V[0] * 3.5, ELEV_C[1] - ELEV_V[1] * 3.5)], sElev = qE.s;
  const innerOpen = (s) => Math.abs(s - sElev) < 1.25;
  const outerOpen = () => false;
  // owner photos 22 / 24: on the Snell (east) side of the north landing, from the stair head to the elevator landing,
  // the guard is stainless rails with rope-mesh infill (continuing the stair's east guard), not Cor-Ten panels
  const meshGuard = (s) => s < sElev - 1.25 && typeAt(IN, s) === 'low';
  {
    const sM = sElev - 1.25, Qm = Q.filter((q) => q.s >= 0.1 && q.s <= sM), n = Qm.length - 1, d = IN * (HW - 0.3);
    if (n > 0) {
      K.add('wireMesh', strip(Qm, 0, n, d, (q) => q.y + 0.12, (q) => q.y + 1.0));
      for (let i = 0; i < n; i++) {
        const a = off(Qm[i], d), b = off(Qm[i + 1], d);
        for (const hy of [1.07, 0.1]) K.add('aluminum', bar([a[0], Qm[i].y + hy, a[1]], [b[0], Qm[i + 1].y + hy, b[1]], hy > 1 ? 0.06 : 0.04));
      }
      for (let i = 0; i <= n; i += Math.max(1, Math.round(1.5 / (Qm[1].s - Qm[0].s)))) { const p = off(Qm[i], d); K.add('aluminum', bar([p[0], Qm[i].y, p[1]], [p[0], Qm[i].y + 1.07, p[1]], 0.05)); }
      { const p = off(Qm[n], d); K.add('aluminum', bar([p[0], Qm[n].y, p[1]], [p[0], Qm[n].y + 1.07, p[1]], 0.05)); }
    }
  }
  for (const sd of [-1, 1]) {
    let s = 0.6, k = 0;
    while (s < S - 0.3) {
      if (sd === OUT && outerOpen(s)) { s += 0.5; continue; }
      if (sd === IN && innerOpen(s)) { s += 0.25; continue; }
      if (sd === IN && meshGuard(s)) { s += 0.25; continue; }
      const type = typeAt(sd, s), T = TYPES[type];
      if (type === 'fin') {
        const q = qAt(s), ang = Math.atan2(q.tz, q.tx), h = T.h + Math.sin(s * 0.21) * 0.06;
        const [x, z] = off(q, sd * (HW - T.inset));
        K.add('cortenFin', panel(x, q.y + T.base, z, T.w, h, 0.025, ang - T.cant * sd, T.tilt * sd));
        // owner photo 21: a clear glass pane in each bay, canted like the blades (sawtooth glazing that catches the sky)
        if (s + T.pitch < S - 0.3 && !(sd === IN && innerOpen(s + T.pitch / 2))) {
          const q2 = qAt(s + T.pitch / 2), [x2, z2] = off(q2, sd * (HW - T.inset - 0.05));   // deck side of the blades
          K.add('finGlass', panel(x2, q2.y + T.base + 0.05, z2, T.w * 1.15, h - 0.12, 0.012, Math.atan2(q2.tz, q2.tx) - T.cant * sd * 0.45, T.tilt * sd));
        }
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
    const f = run(sd, 'fin');
    if (f) {
      // split around the elevator opening
      const iO0 = near(qAt(sElev - 1.25).x, qAt(sElev - 1.25).z), iO1 = near(qAt(sElev + 1.25).x, qAt(sElev + 1.25).z);
      for (const [a, b] of (sd === IN ? [[f[0], Math.max(f[0], iO0)], [Math.min(f[1], iO1), f[1]]] : [f])) {
        if (b <= a) continue;
        K.add('finGlass', strip(Q, a, b, sd * (HW - 0.06), (q) => q.y + 0.12, (q) => q.y + 2.62));   // full-height clear glass
        K.add('corten', strip(Q, a, b, sd * (HW - 0.05), (q) => q.y + 2.62, (q) => q.y + 2.7)); // top channel
      }
    }
  }
  const tallRange = [Math.max(0, sA - 0.5), S];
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
    for (const q of Q) { if ((sd === OUT && outerOpen(q.s)) || (sd === IN && innerOpen(q.s))) { flushRun(); continue; } run.push(q); }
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
  // north part (outside the cut: deck edges with x + z < CUT_N), ~12 m bays up to the north trench wall
  for (const s of [4.5, sA + 3.0, sA + 15.0, sA + 27.0]) { const q = Q[Math.round(s / (S / (N - 1)))]; const l = off(q, -HW), r = off(q, HW); if (Math.max(l[0] + l[1], r[0] + r[1]) < CUT_N - 1) pierAt(s); }
  for (let s = sCut + 3.0; s < S - 2; s += 11) pierAt(s, 3.0);

  // ---- north grand stair to the Snell Library courtyard: two granite flights of 13 risers with a granite landing,
  // solid granite cheek walls down to grade, Cor-Ten perforated parapets on both sides, stainless side + centre rails
  {
    const top = [Q[0].x, Q[0].z];
    const dx = top[0] - STAIR_FOOT[0], dz = top[1] - STAIR_FOOT[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
    const NR = 26, NF = 13, LL = 1.6, rise = Y_NORTH / NR, tread = (L - LL) / NR, SW = 6.2, ang = Math.atan2(uz, ux), CW = 0.4;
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
      // stainless guard with mesh infill on top of the cheek wall (owner photo 22), east side; the west side has
      // the low granite cheek + wall-mounted handrail only
      if (nx * sd > 0) {
        K.add('wireMesh', strip(Qs, 0, n, 0, (q) => q.y + 0.06, (q) => q.y + 0.98));
        for (let i = 0; i < n; i++) K.add('aluminum', bar([Qs[i].x, Qs[i].y + 1.02, Qs[i].z], [Qs[i + 1].x, Qs[i + 1].y + 1.02, Qs[i + 1].z], 0.05));
        for (let i = 0; i <= n; i += 4) K.add('aluminum', panel(Qs[i].x, Qs[i].y, Qs[i].z, 0.04, 1.02, 0.04, ang));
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
  }

  // ---- elevator tower beside the north landing (Snell side; owner photos 2026-12): charcoal metal panels with
  // stainless corner trim and a tall slot window, stainless doors at deck level (facing the deck, over a steel-grate
  // landing with stainless/mesh rails) and at grade (facing the Snell plaza, north). Decor only: no lift.
  {
    K.defMat('elevPanel', new THREE.MeshStandardMaterial({ color: 0x4c5054, roughness: 0.5, metalness: 0.55 }));
    const ang = Math.atan2(ELEV_U[1], ELEV_U[0]);           // heading of the long (bridge-axis) side
    K.add('elevPanel', panel(ELEV_C[0], 0, ELEV_C[1], ELEV_L, ELEV_H, ELEV_W, ang));
    // roof cap + stainless trims: vertical corner angles, horizontal panel joints
    K.add('aluminum', panel(ELEV_C[0], ELEV_H, ELEV_C[1], ELEV_L + 0.08, 0.12, ELEV_W + 0.08, ang));
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [x, z] = ELEV_PT(u * ELEV_L / 2, v * ELEV_W / 2); K.add('aluminum', panel(x, 0, z, 0.09, ELEV_H, 0.09, ang)); }
    for (let y = 1.4; y < ELEV_H - 0.5; y += 2.4) K.add('aluminum', panel(ELEV_C[0], y, ELEV_C[1], ELEV_L + 0.03, 0.025, ELEV_W + 0.03, ang));
    // slot windows (north and south faces) and the two door sets
    const face = (u, v, y, w, h, mat, d = 0.03) => { const [x, z] = ELEV_PT(u, v); const along = Math.abs(u) > Math.abs(v) ? ang + Math.PI / 2 : ang; K.add(mat, panel(x, y, z, w, h, d, along)); };
    face(ELEV_L / 2 + 0.02, -0.7, Y_NORTH + 0.4, 0.55, ELEV_H - Y_NORTH - 1.0, 'glassDarkSolid');
    face(-ELEV_L / 2 - 0.02, -0.7, 0.6, 0.55, ELEV_H - 1.4, 'glassDarkSolid');
    // full-height glazed slot at the north end of the deck-level (west) face, stainless frame (owner photo 24)
    face(-ELEV_L / 2 + 0.62, -ELEV_W / 2 - 0.02, Y_NORTH - 0.6, 0.95, ELEV_H - Y_NORTH + 0.45, 'aluminum', 0.05);
    face(-ELEV_L / 2 + 0.62, -ELEV_W / 2 - 0.05, Y_NORTH - 0.55, 0.75, ELEV_H - Y_NORTH + 0.35, 'glassDarkSolid', 0.03);
    face(0.0, -ELEV_W / 2 - 0.02, Y_NORTH, 1.5, 2.45, 'aluminum', 0.05);       // deck-level door frame (west face)
    face(0.0, -ELEV_W / 2 - 0.05, Y_NORTH + 0.05, 1.1, 2.25, 'glassDarkSolid', 0.03);
    face(-ELEV_L / 2 - 0.02, 0.6, 0, 1.5, 2.45, 'aluminum', 0.05);             // grade door frame (north face)
    face(-ELEV_L / 2 - 0.05, 0.6, 0.05, 1.1, 2.25, 'glassDarkSolid', 0.03);
    ctx.colliders.addPolygon(ELEVATOR_FOOTPRINT, 0, ELEV_H + 0.15);
    // grate landing from the deck edge to the door: dark grating slab on two steel stringers, mesh-infill rails
    const e0 = off(qE, IN * (HW - 0.3)), dIn = ELEV_PT(0, -ELEV_W / 2);
    const lx = dIn[0] - e0[0], lz = dIn[1] - e0[1], LL = Math.hypot(lx, lz), lang = Math.atan2(lz, lx), cx = (e0[0] + dIn[0]) / 2, cz = (e0[1] + dIn[1]) / 2, LW = 3.0;   // owner photo 24: landing as wide as the door bay, tall mesh guards
    K.add('metalDark', panel(cx, Y_NORTH - 0.06, cz, LL, 0.06, LW, lang));
    for (let k = 0; k < LL / 0.12; k++) { const t = -LL / 2 + 0.06 + k * 0.12; K.add('aluminum', panel(cx + Math.cos(lang) * t, Y_NORTH - 0.005, cz + Math.sin(lang) * t, 0.02, 0.01, LW - 0.05, lang)); }
    const nx = -Math.sin(lang), nz = Math.cos(lang);
    for (const sd of [-1, 1]) {
      const a0 = [e0[0] + nx * sd * (LW / 2 - 0.05), e0[1] + nz * sd * (LW / 2 - 0.05)], a1 = [dIn[0] + nx * sd * (LW / 2 - 0.05), dIn[1] + nz * sd * (LW / 2 - 0.05)];
      K.add('metalDark', panel((a0[0] + a1[0]) / 2, Y_NORTH - 0.45, (a0[1] + a1[1]) / 2, LL, 0.4, 0.12, lang));
      for (const hy of [1.07, 0.1]) K.add('aluminum', bar([a0[0], Y_NORTH + hy, a0[1]], [a1[0], Y_NORTH + hy, a1[1]], hy > 1 ? 0.06 : 0.04));
      for (const p of [a0, a1]) K.add('aluminum', bar([p[0], Y_NORTH, p[1]], [p[0], Y_NORTH + 1.07, p[1]], 0.05));
      K.add('wireMesh', meshPanel((a0[0] + a1[0]) / 2, Y_NORTH + 0.12, (a0[1] + a1[1]) / 2, LL, 0.93, 0.01, lang));   // stainless mesh infill
      ctx.colliders.addPolyline([a0, a1], Y_NORTH - 0.5, Y_NORTH + 1.2);
    }
    ctx.walkable.addFlat([[e0[0] + nx * LW / 2, e0[1] + nz * LW / 2], [dIn[0] + nx * LW / 2, dIn[1] + nz * LW / 2], [dIn[0] - nx * LW / 2, dIn[1] - nz * LW / 2], [e0[0] - nx * LW / 2, e0[1] - nz * LW / 2]], Y_NORTH);
  }

  K.flush(ctx.scene);

  // ---- label (teleport onto the deck at the north end of the span, looking along it toward ISEC)
  const tq = Q[Math.round((sA + 6) / (S / (N - 1)))];
  const span = Q.filter((q) => q.s <= sLand + 4);
  const poly = [...span.map((q) => off(q, -HW)), ...span.slice().reverse().map((q) => off(q, HW))];
  label(ctx, { name: meta.name, osmName: 'ISEC Pedestrian Bridge', zh: meta.zh, poly, teleport: { x: tq.x, z: tq.z, yaw: Math.atan2(-tq.tx, -tq.tz) } });
  console.log(`[isec-bridge] path ${S.toFixed(1)} m, flat north landing to s=${sFlat.toFixed(1)} y=${Q[0].y.toFixed(2)}, crest y=${yMax.toFixed(2)}, cut wall s=${sCut.toFixed(1)} y=${yAt(sCut).toFixed(2)}, end y=${Q[N - 1].y.toFixed(2)}; IN side x at elevator ${off(qE, IN * HW)[0].toFixed(1)}`);
}
