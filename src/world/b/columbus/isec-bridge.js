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
const Y_NORTH = 4.15;
// elevator platform (owner photo 24 + owner report 2026-12-30): the bridge deck and the grand stair are one complete,
// full-width piece; the elevator tower stands OUTSIDE the deck's east (Snell) edge (its deck face is 0.84-1.64 m clear of
// the edge) and is reached over its own small steel-grating platform that branches off the deck edge. The platform runs
// along the tower face from 0.5 m north of the portal to between the portal and the tower's south corner, with its two
// side guards square to the tower face back to the deck edge (photo 24: north guard returns to the face just north of
// the portal lip; south guard meets the face just short of the corner). Positions are tower-face u (m, +u = south) — see ELEV_PT.
const ELEV_DOOR_U = 0.06, LAND_U0 = -1.6, LAND_U1 = 1.7;   // door-surround centre; platform ends on the tower face
// start of the Cor-Ten plate parapet along Snell's wing (deck station, m): the deck-edge mesh guard runs up to here (round 9 value)
const S_MESH1 = 13.28;
// north grand stair geometry shared by the deck flare at the stair head (stair width, cheek width)
const STAIR_SW = 6.2, STAIR_CW = 0.4;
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
const ELEV_C = [74.60, 191.90], ELEV_U = [0.4707, 0.8823], ELEV_V = [0.8823, -0.4707], ELEV_L = 4.56, ELEV_W = 4.4, ELEV_H = 8.85;   // round 7: size from the joint fit of photos 24 (deck face NW->SW 4.7) + snell-42 (north face ~4.4-5.5); ELEV_C kept, 0.79 m clear of Snell's SW wing (BPDA)
// round 6/7 note: ELEV_U/V rotated 12.9 deg to parallel Snell's SW-wing west wall (BPDA NW 74.08,195.67 -> SW 83.17,212.71)
   // round 5: back at (74.60, 191.90) — 6-landmark fit of owner photo 24 (rms 12 px vs 76 px at the round-4 spot) and the BPDA 2023 ortho roof; ~2.1 m grating landing, light well between the tower and Snell's wing (BPDA wall)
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
function stairPerfTexture() { // round 11 (snell-42): Cor-Ten wall of the grand stair, tall rectangular perforations of mixed
  // widths in close columns, ~45 % open (see-through, alpha-tested). 512 px tile = 2 m (256 px/m), 14 columns of ~0.14 m.
  const r = rng(43);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#9a5232'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 900; k++) { const v = r(); g.fillStyle = `rgba(${110 + v * 60},${50 + v * 30},${24 + v * 14},0.25)`; g.fillRect(r() * w, r() * h, 2 + r() * 14, 2 + r() * 14); }
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';   // opaque cutter (the mottling fill is 25 % alpha)
    const cw = w / 14;
    for (let col = 0; col < 14; col++) {
      let y = r() * 30;
      while (y < 490) { const hh = 45 + r() * 140, ww = cw * (0.4 + r() * 0.35); if (y + hh > 506) break; if (r() < 0.85) g.fillRect(col * cw + (cw - ww) * r(), y, ww, hh); y += hh + 10 + r() * 14; }
    }
    g.globalCompositeOperation = 'source-over';
  }, { repeat: [1, 1] });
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
function wireMeshTexture() { // stainless woven rope mesh, X-Tend style (owner photos 22 / 24): ~70 mm diamonds of thin grey wire
  // with ferrule dots at the crossings; round 11: crossings jittered per cell (softer, slightly irregular diamonds, like
  // the hand-tensioned rope mesh), wire darker. Alpha-tested, so the gaps are clear. UV = metres; 512 px tile = 1 m.
  return canvasTexture(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    let r = 91; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    const nx = 17, ny = 19, cw = w / nx, ch = h / ny;   // diamonds 59 x 53 mm (round 11: smaller, photo 24 near guard)
    const J = []; for (let j = 0; j <= ny; j++) { J.push([]); for (let i = 0; i <= nx; i++) J[j].push([(rnd() - 0.5) * cw * 0.26, (rnd() - 0.5) * ch * 0.22]); }
    const P = (i, j) => { const ii = ((i % nx) + nx) % nx, jj = ((j % ny) + ny) % ny; return [i * cw + (j % 2 ? cw / 2 : 0) + J[jj][ii][0], j * ch + J[jj][ii][1]]; };
    g.strokeStyle = 'rgba(112,117,122,1)'; g.lineWidth = 1.5; g.lineCap = 'round';
    for (let j = -1; j <= ny; j++) for (let i = -1; i <= nx; i++) {
      const a = P(i, j), bl = j % 2 ? P(i, j + 1) : P(i - 1, j + 1), br = j % 2 ? P(i + 1, j + 1) : P(i, j + 1);
      for (const b of [bl, br]) { g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2 + (b[0] - a[0]) * 0.2, (a[1] + b[1]) / 2 - (b[1] - a[1]) * 0.06, b[0], b[1]); g.stroke(); }
    }
    g.fillStyle = 'rgba(150,155,160,1)';   // ferrule dots at the crossings
    for (let j = 0; j <= ny; j++) for (let i = -1; i <= nx; i++) { const [x, y] = P(i, j); g.beginPath(); g.arc(x, y, 2.4, 0, Math.PI * 2); g.fill(); }
  }, { repeat: [1, 1] });
}
function gratingTexture() { // dark steel bar grating (owner photo 24): bearing bars every 30 mm, cross bars every 100 mm. UV = metres.
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#16181a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#4c5054'; for (let x = 0; x < w; x += w / 33) g.fillRect(x, 0, 2.2, h);
    g.fillStyle = '#3a3d40'; for (let y = 0; y < h; y += h / 10) g.fillRect(0, y, w, 1.6);
  }, { repeat: [1, 1] });
}
function bPlateTexture() { // the small level plate beside the deck-level elevator door (owner photo 24: white "B" on black)
  return canvasTexture(64, 64, (g, w, h) => {
    g.fillStyle = '#111214'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2f2f2'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('B', w / 2, h / 2 + 2);
  });
}
/** round tube (CylinderGeometry) between two 3D points */
function brushedTexture() { // brushed stainless: fine vertical streaks, light grey (owner photo 24 portal / slot frame)
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#c9ccce'; g.fillRect(0, 0, 128, 128);
  let r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 220; k++) { const v = 150 + Math.floor(rnd() * 100); g.fillStyle = `rgba(${v},${v + 2},${v + 4},0.45)`; g.fillRect(Math.floor(rnd() * 128), 0, 1, 128); }   // round 9: stronger anisotropic-looking streaks
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

function tube(a, b, r = 0.021, seg = 8) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const g = new THREE.CylinderGeometry(r, r, L, seg, 1, false);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}
/** flat horizontal plate (top face only) with UVs in metres: centre x,z at height y, size w (along ang) x d */
function flatPlate(x, y, z, w, d, ang) {
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
  const u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) * w, u.getY(k) * d);
  g.rotateY(-ang); g.translate(x, y, z); return g;
}
/** box panel whose side faces get UVs in metres (for the wire mesh) */
function meshPanel(x, y, z, w, h, t, ang) {
  const g = panel(x, y, z, w, h, t, ang), u = g.attributes.uv;
  for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) * w, u.getY(k) * h);
  return g;
}
function deckTexture() { // warm grey broom-finished concrete with sawn joints (owner photo 21: no edge strip, no
  // tiles). u: 0..1 = full deck width (5 m), v: 5 m along the deck.
  return canvasTexture(512, 512, (g, w, h) => {
    const r = rng(5), px = w / W;   // px per metre
    g.fillStyle = '#919391'; g.fillRect(0, 0, w, h);   // round 12: neutral mid grey (photo 21; was warm #ad9f8e, read near-white in game)
    for (let i = 0; i < 9000; i++) { const v = 118 + r() * 60; g.fillStyle = `rgba(${v},${v + 1},${v + 2},0.10)`; g.fillRect(r() * w, r() * h, 2, 1.2); }
    for (let i = 0; i < 260; i++) { const v = 130 + r() * 30; g.fillStyle = `rgba(${v},${v},${v + 1},0.10)`; g.fillRect(0, r() * h, w, 1); }   // broom texture
    g.strokeStyle = 'rgba(70,66,62,0.55)'; g.lineWidth = 1.4;
    for (let y = 0; y < h; y += 1.65 * px) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 0.12 * px, w * 0.7, y + 0.12 * px, w, y); g.stroke(); }   // gently curved sawn joints
    g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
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
  const finMat = new THREE.MeshStandardMaterial({ map: rust, color: 0xffffff,   // round 12: rust-mapped like the curbs (photo 21 fins: brown rust, dark faces)
    roughness: 0.72, metalness: 0.25, side: THREE.DoubleSide, emissive: 0xffb866, emissiveMap: upGlowTexture(), emissiveIntensity: 0 });
  nightGlow(ctx, finMat, 0.9);
  K.defMat('cortenFin', finMat);
  // fin glazing: thin clear pane with a faint sky reflection (owner photo 21)
  // owner photo 21: one continuous tall clear glass wall behind the fins (you see through it to the far side)
  K.defMat('finGlass', new THREE.MeshStandardMaterial({ color: 0x8a9ea8, transparent: true, opacity: 0.32,   // round 12: clearer (photo 21: the fins and the cut read through it; it was a pale grey veil)
    roughness: 0.04, metalness: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  K.defMat('stainless', new THREE.MeshStandardMaterial({ color: 0x74787b, roughness: 0.28, metalness: 0.6 }));   // brushed stainless (rails, elevator portal)
  K.defMat('wireMesh', new THREE.MeshStandardMaterial({ map: wireMeshTexture(), color: 0xffffff, alphaTest: 0.5, roughness: 0.38, metalness: 0.85, side: THREE.DoubleSide }));   // round 9: alpha-tested thin-wire diamonds
  // smooth weathered sheet for the west wall (owner photo 21: one continuous curved plate, no mottling)
  // round 6 (owner photo 21): rust texture + vertical crimp ripples (normal map)
  K.defMat('cortenStep', new THREE.MeshStandardMaterial({ color: 0x2a140b, roughness: 0.85, metalness: 0.1, side: THREE.DoubleSide }));
  // round 12: no ripple normal map -- the stripes on the wall in photo 21 are shadows of the east fins (they run on across
  // the deck), the plate itself is smooth
  K.defMat('cortenSheet', new THREE.MeshStandardMaterial({ color: 0x8c5030, roughness: 0.72, metalness: 0.15, side: THREE.DoubleSide }));   // round 7: orange rust (#9a5a32 in sun, photo 21), vertical ripples
  // brushed stainless for the elevator portal, doors and slot frame (owner photo 24: bright, deep brushed metal)
  K.defMat('brushed', new THREE.MeshStandardMaterial({ map: brushedTexture(), color: 0xc2c6ca, roughness: 0.28, metalness: 1.0, envMapIntensity: 1.6 }));   // round 10: lighter so the frames read stainless   // full metal; base tint keeps it from mirroring the bright sky as white
  const pt = perfTextures();
  const perfMat = new THREE.MeshStandardMaterial({ map: pt.map, roughness: 0.8, metalness: 0.2, emissive: 0xffd49a, emissiveMap: pt.em, emissiveIntensity: 0, side: THREE.DoubleSide });
  nightGlow(ctx, perfMat, 1.6);
  K.defMat('perf', perfMat);
  K.defMat('stairPerf', new THREE.MeshStandardMaterial({ map: stairPerfTexture(), roughness: 0.8, metalness: 0.15, alphaTest: 0.5, side: THREE.DoubleSide }));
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
  // path station of a point (projection on the nearest centreline sample's tangent)
  const sOf = (x, z) => { const q = Q[near(x, z)]; return q.s + (x - q.x) * q.tx + (z - q.z) * q.tz; };
  // elevator platform: tower-face corners (PF0 north, PF1 south) and where its side guards, square to the tower face,
  // meet the deck's east edge (PD0, PD1). The platform lies entirely outside the deck: the deck keeps its full width.
  const offOf = (x, z) => { const q = Q[near(x, z)]; return ((x - q.x) * q.nx + (z - q.z) * q.nz) * IN; };
  const toDeckEdge = (F, d = HW) => { let lo = 0, hi = 4; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (offOf(F[0] - ELEV_V[0] * m, F[1] - ELEV_V[1] * m) > d) lo = m; else hi = m; } return [F[0] - ELEV_V[0] * lo, F[1] - ELEV_V[1] * lo]; };
  const PF0 = ELEV_PT(LAND_U0, -ELEV_W / 2 - 0.02), PF1 = ELEV_PT(LAND_U1, -ELEV_W / 2 - 0.02);
  const PD0 = toDeckEdge(PF0), PD1 = toDeckEdge(PF1);
  // deck-edge opening onto the platform
  const sL0 = sOf(...PD0), sL1 = sOf(...PD1);
  // owner photo 24: south of the landing, alongside Snell's south-west wing, the east parapet is solid Cor-Ten plate
  // (no fins / glass); the fins and glazing start past the wing's south-west corner
  const sPlate1 = sOf(82.0 - 1.5, 212.9);

  // ---- deck slab, soffit, fascia girders
  const yTop = (q) => q.y, yBot = (q) => (q.y - GIRDER < 0.9 ? 0.0 : q.y - GIRDER);
  // owner report 2026-12-30: the deck is one complete full-width piece from the stair head on (the round-10 "light well"
  // cut that took the east 1.7 m out of the deck between the stair and the elevator is gone; the elevator platform now
  // hangs off the deck edge instead of eating into it)
  K.add('deck', band(Q, 0, N - 1, -HW, HW, yTop, false, W, HW));
  K.add('corten', band(Q, 0, N - 1, -HW, HW, (q) => yBot(q) + 0.001, true, 3));
  // the IN-side curb stops north of the plate parapet: the concrete deck runs flush to the mesh guard and the grating (owner photo 24)
  const sMesh1 = S_MESH1;   // end of the deck-edge mesh guard (see meshGuard below)
  let iM1 = N - 1; for (let i = N - 1; i >= 0; i--) if (Q[i].s >= sMesh1) iM1 = i;
  for (const sd of [-1, 1]) {
    for (const [i0, i1] of (sd === IN ? [[0, iM1], [iM1, N - 1]] : [[0, N - 1]])) {
      if (i1 <= i0) continue;
      if (sd === IN && i0 !== iM1) { K.add('corten', strip(Q, i0, i1, sd * HW, yBot, (q) => q.y + 0.005, { uScale: 2.5, vScale: 2.5 })); continue; }   // round 9: no curb under the mesh guard (photo 24); fascia continuous past the platform
      K.add('corten', strip(Q, i0, i1, sd * HW, yBot, (q) => q.y + 0.22, { uScale: 2.5, vScale: 2.5 }));
      // inner curb face + top (rust channel at the parapet foot), LED strip under its lip
      K.add('corten', strip(Q, i0, i1, sd * (HW - 0.5), yTop, (q) => q.y + 0.22, { uScale: 2.5, vScale: 2.5 }));
      K.add('corten', band(Q, i0, i1, sd * (HW - 0.5), sd * HW, (q) => q.y + 0.22, false, 2.5));
      { const g = strip(Q, i0, i1, sd * (HW - 0.505), (q) => q.y + 0.13, (q) => q.y + 0.19); const u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setY(k, 0.005); K.add('cortenFin', g); }
    }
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
  const typeAt = (sd, s) => (s < sA - 0.5 ? 'low' : sd === OUT ? 'wall' : s < sL1 ? 'low' : s < sPlate1 ? 'plate' : 'fin');
  const s21b = 58, s21 = sOf(86.4, 227.6);   // owner photo 21 camera station (west wall is tallest there)
  function smooth01(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  // wall/mid/low = warped plates: ruled surface between the base line and an outward-leaning (12°) top line whose
  // height sweeps smoothly along the span; alternate plates sit 4 cm proud and overlap 6 cm (vertical seams).
  // fin = narrow canted plates over the NEC tracks, all canted the same way (sawtooth in "ISEC Bridge 01/02").
  const LEAN = Math.tan(0.21);
  const TYPES = {
    // round 6 (owner photo 21): ~3 m where the photo is taken, sloping to ~1.5 m toward the ISEC end, wavy top, kink ~1 m up
    wall: { pitch: 1.95, base: 0.12, inset: 0.15, fold: true, foldH: 1.0, hf: (s) => (s < s21 ? 2.7 + 0.3 * Math.min(1, Math.max(0, (s - sA) / (s21 - sA))) : s < s21b ? 3.0 + 0.7 * smooth01((s - s21) / (s21b - s21)) : 3.7 - 0.3 * smooth01((s - s21b) / (S - s21b))) + 0.08 * Math.sin(s * 0.45 + 0.7) + 0.05 * Math.sin(s * 0.17) },   // round 7: >= 3.5 m at the photo-21 camera (s ~58), kink at 1 m; round 12: photo 21's wall stays ~3.4 m tall to its square end at the deck end (top/kink span ratios at u 700-880), not 1.5 m
    // owner photo 24: south of the elevator landing (along Snell's wing) the east side is short, upright, flat rusty plate
    plate: { pitch: 1.2, base: 0.02, inset: 0.15, lean: 0, hf: () => 1.6 },   // round 9: the 1.07 m run along the light well is now mesh guard   // round 8: guard-height along the light well (hidden behind its mesh guard in photo 24), 1.6 m beyond   // round 7: flat upright 1.2 x 1.6 m plates standing on the deck
    mid: { pitch: 1.45, base: 0.2, inset: 0.3, hf: (s) => 1.95 + 0.22 * Math.sin(s * 0.37 + 1.9) },
    fin: { d: 0.25, pitch: 0.42, h: 4.0, base: 0.08, cant: 0.35, lean: 0.19, gv: 0.3 },   // round 12 (photo 21 close read): one glass pane per bay between rust fins at ~0.42 m (bay count u 120-440), fins ~0.25 m deep outboard of the glass with the outboard edge turned back toward the north end (their broad dark faces read from the north), fins + glass lean ~11 deg outward, common top ~4.0 m (fin top / curb span ratio), no cap rail, no dark mullions
      // round 8: narrower (0.12 m faces), denser, wall rust   // round 7 (photo 21): rust blades OUTBOARD of the glass, spaced so the 1.2 m glass joints read   // round 6 (photo 21): dark rust blades from the deck to just under the ~3.45 m glass top, dense (almost merging at an angle), tight to the glass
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
      const s = s0 + (s1 - s0) * k / n, q = qAt(s), h = T.hf(s), d0 = HW - T.inset + seam, lean = T.lean ?? LEAN;
      const b = off(q, sd * d0), t = off(q, sd * (d0 + h * lean));
      if (T.fold) { // horizontal fold ~1/3 up: lower band leans out, upper sheet near-vertical
        const hk = T.foldH ?? h * 0.34, dk = d0 + hk * 0.55, kk = off(q, sd * dk), tt = off(q, sd * (dk + (h - hk) * 0.09));
        const k2 = off(q, sd * (dk - 0.05));   // round 7: a real 0.05 m step at the kink (the upper sheet stands proud toward the walk)
        rows.push([[b[0], q.y + T.base, b[1]], [kk[0], q.y + T.base + hk, kk[1]], k / n, [tt[0], q.y + T.base + h, tt[1]], [k2[0], q.y + T.base + hk, k2[1]], [k2[0], q.y + T.base + hk - 0.08, k2[1]]]);
      } else rows.push([[b[0], q.y + T.base, b[1]], [t[0], q.y + T.base + h, t[1]], k / n]);
    }
    const segs = T.fold ? [[0, 1], [4, 3]] : [[0, 1]];
    for (const [i0, i1] of segs) for (let k = 0; k < n; k++) {
      const a0 = rows[k][i0], a1 = rows[k][i1], ua = rows[k][2], b0 = rows[k + 1][i0], b1 = rows[k + 1][i1], ub = rows[k + 1][2];
      const ex = b0[0] - a0[0], ey = b0[1] - a0[1], ez = b0[2] - a0[2], fx = a1[0] - a0[0], fy = a1[1] - a0[1], fz = a1[2] - a0[2];
      let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      pos.push(...a0, ...b0, ...b1, ...a0, ...b1, ...a1);
      uv.push(ua, 0, ub, 0, ub, 1, ua, 0, ub, 1, ua, 1);
      for (let m = 0; m < 6; m++) nrm.push(nx, ny, nz);
    }
    K.add(T.fold ? 'cortenSheet' : T === TYPES.plate ? 'corten' : 'cortenFin', geo(pos, nrm, uv));
    if (T.fold) { // round 9 (photo 21 shadow line): dark rust step face at the kink + a 0.08 m drip lip hanging from the upper sheet
      const p2 = [], n2 = [], u2 = [];
      for (const [i0, i1] of [[1, 4], [5, 4]]) for (let k = 0; k < n; k++) {
        const a0 = rows[k][i0], a1 = rows[k][i1], b0 = rows[k + 1][i0], b1 = rows[k + 1][i1];
        const ex = b0[0] - a0[0], ey = b0[1] - a0[1], ez = b0[2] - a0[2], fx = a1[0] - a0[0], fy = a1[1] - a0[1], fz = a1[2] - a0[2];
        let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx; const l = Math.hypot(nx, ny, nz) || 1;
        p2.push(...a0, ...b0, ...b1, ...a0, ...b1, ...a1); u2.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
        for (let m = 0; m < 6; m++) n2.push(nx / l, ny / l, nz / l);
      }
      K.add('cortenStep', geo(p2, n2, u2));
    }
    // top edge lip (plate thickness reads from below / along the span)
    K.add('corten', geo(...(() => { const p = [], nn = [], u = []; for (let k = 0; k < n; k++) { const a = rows[k][T.fold ? 3 : 1], b = rows[k + 1][T.fold ? 3 : 1]; p.push(a[0], a[1], a[2], b[0], b[1], b[2], b[0], b[1] - 0.03, b[2], a[0], a[1], a[2], b[0], b[1] - 0.03, b[2], a[0], a[1] - 0.03, a[2]); for (let m = 0; m < 6; m++) nn.push(0, 1, 0); u.push(0, 0, 1, 0, 1, 0.1, 0, 0, 1, 0.1, 0, 0.1); } return [p, nn, u]; })()));
  };
  // east-side opening onto the elevator platform (sL0..sL1)
  const qE = Q[near(ELEV_C[0] - ELEV_V[0] * 3.5, ELEV_C[1] - ELEV_V[1] * 3.5)];
  const innerOpen = (s) => s > sL0 && s < sL1;
  const outerOpen = () => false;
  // owner photos 22 / 24 + owner report 2026-12-30: on the Snell (east) side of the north landing the guard is stainless
  // rails with rope-mesh infill. It is ONE continuous guard: the stair's east (left going up) cheek guard carries on over a
  // small deck flare at the stair head, along the deck's east edge, turns out along the platform's north side to the
  // tower face, and comes back from the tower face along the platform's south side to the deck edge, then runs on along
  // the deck edge to the Cor-Ten plate parapet at S_MESH1 (round 9). No guard stands on the walkway.
  const meshGuard = (s) => s < sMesh1 && !innerOpen(s);
  const GD = HW - 0.1;   // guard line on the deck (just inside the fascia)
  const PG0 = toDeckEdge(PF0, GD), PG1 = toDeckEdge(PF1, GD);   // platform guard corners on the deck guard line
  // stair head: the stair (6.2 m + 0.4 m cheeks) is wider than the deck (5 m); the deck flares out on the east side to
  // meet the cheek, so the cheek guard runs on without a break
  const qS0 = Q[0], sdx = qS0.x - STAIR_FOOT[0], sdz = qS0.z - STAIR_FOOT[1], sdl = Math.hypot(sdx, sdz), snx = -sdz / sdl, snz = sdx / sdl;
  const stairOff = (d) => [qS0.x + snx * IN * d, qS0.z + snz * IN * d];   // + = east (IN), across the stair head
  const CE = stairOff(STAIR_SW / 2 + STAIR_CW / 2), CEo = stairOff(STAIR_SW / 2 + STAIR_CW), FLS = 1.6;
  const flare = [off(qS0, IN * HW), CEo, off(qAt(FLS), IN * HW)];
  {
    const fan = (P, y, down) => {   // flat triangle fan, normals up (or down), UV in deck units
      const pos = [], nrm = [], uv = [];
      for (let k = 1; k < P.length - 1; k++) {
        let t = [P[0], P[k], P[k + 1]];
        const cr = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]);
        if ((cr > 0) !== down) t = [t[0], t[2], t[1]];   // y up, z south: cr < 0 = CCW seen from above
        for (const q of t) { pos.push(q[0], y, q[1]); nrm.push(0, down ? -1 : 1, 0); uv.push(q[0] / W, q[1] / HW); }
      }
      return geo(pos, nrm, uv);
    };
    K.add('deck', fan(flare, Y_NORTH, false));
    K.add('corten', fan(flare, Y_NORTH - GIRDER, true));
    const [f0, f1, f2] = flare, fl = Math.hypot(f2[0] - f1[0], f2[1] - f1[1]);
    K.add('corten', panel((f1[0] + f2[0]) / 2, Y_NORTH - GIRDER, (f1[1] + f2[1]) / 2, fl, GIRDER - 0.005, 0.02, Math.atan2(f2[1] - f1[1], f2[0] - f1[0])));   // flare edge face
    ctx.walkable.addFlat(flare, Y_NORTH);
  }
  // the continuous guard: polyline of [x, base y, z]
  const meshRun = (pts) => {
    const mp = [], mn = [], mu = [];
    let u = 0;
    for (let i = 0; i < pts.length - 1; i++) {   // rope-mesh infill first (keeps the kit's material order = the .blend's Material_<i> names)
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]), nx_ = -(b[2] - a[2]) / L, nz_ = (b[0] - a[0]) / L;
      const A0 = [a[0], a[1] + 0.12, a[2]], A1 = [a[0], a[1] + 1.0, a[2]], B0 = [b[0], b[1] + 0.12, b[2]], B1 = [b[0], b[1] + 1.0, b[2]];
      mp.push(...A0, ...B0, ...B1, ...A0, ...B1, ...A1); mu.push(u, 0, u + L, 0, u + L, 0.88, u, 0, u + L, 0.88, u, 0.88);
      for (let m = 0; m < 6; m++) mn.push(nx_, 0, nz_);
      u += L;
    }
    K.add('wireMesh', geo(mp, mn, mu));
    for (let i = 0; i < pts.length - 1; i++) {   // round stainless top rail + thin bottom rail, flat-bar posts at the corners and <= 1.5 m
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]);
      for (const hy of [1.07, 0.1]) K.add('stainless', tube([a[0], a[1] + hy, a[2]], [b[0], b[1] + hy, b[2]], hy > 1 ? 0.021 : 0.012, hy > 1 ? 10 : 6));
      const np = Math.max(1, Math.round(L / 1.5)), ang2 = Math.atan2(b[2] - a[2], b[0] - a[0]);
      for (let k = 0; k < np; k++) { const t = k / np; K.add('stainless', panel(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, 0.05, 1.07, 0.012, ang2)); }
    }
    { const e = pts[pts.length - 1], d = pts[pts.length - 2]; K.add('stainless', panel(e[0], e[1], e[2], 0.05, 1.07, 0.012, Math.atan2(e[2] - d[2], e[0] - d[0]))); }
    ctx.colliders.addPolyline(pts.map((p) => [p[0], p[2]]), Y_NORTH - 0.5, Y_NORTH + 1.2);
  };
  const onDeck = (s0, s1) => Q.filter((q) => q.s > s0 + 0.3 && q.s < s1 - 0.3).map((q) => { const p = off(q, IN * GD); return [p[0], q.y, p[1]]; });
  const g0 = off(qAt(FLS - 0.1), IN * GD);
  meshRun([[CE[0], Y_NORTH + 0.15, CE[1]], [g0[0], Y_NORTH, g0[1]], ...onDeck(FLS - 0.1, sL0), [PG0[0], Y_NORTH, PG0[1]], [PF0[0], Y_NORTH, PF0[1]]]);   // stair cheek -> deck edge -> platform north side -> tower
  { const qe = qAt(sMesh1), e = off(qe, IN * GD); meshRun([[PF1[0], Y_NORTH, PF1[1]], [PG1[0], Y_NORTH, PG1[1]], ...onDeck(sL1, sMesh1), [e[0], qe.y, e[1]]]); }   // tower -> platform south side -> deck edge -> plate parapet
  // west side of the stair head: close the jog between the stair's west wall (6.2 m stair) and the deck's west parapet
  // along the stair-head line (the stair walkable ends there; the deck's begins at its parapet line)
  ctx.colliders.addPolyline([stairOff(-STAIR_SW / 2), off(qS0, OUT * (HW - 0.15))], 0, Y_NORTH + 1.3);
  for (const sd of [-1, 1]) {
    let s = 0.6, k = 0;
    while (s < S - 0.3) {
      if (sd === OUT && outerOpen(s)) { s += 0.5; continue; }
      if (sd === IN && innerOpen(s)) { s += 0.25; continue; }
      if (sd === IN && meshGuard(s)) { s += 0.25; continue; }
      const type = typeAt(sd, s), T = TYPES[type];
      if (type === 'fin') {
        const q = qAt(s), L = (T.h - T.base) / Math.cos(T.lean);
        const [x, z] = off(q, sd * (HW - T.gv - 0.01));   // inner edge just proud of the glass
        const g = new THREE.BoxGeometry(T.d, L, 0.02); g.translate(T.d / 2, L / 2, 0); g.rotateZ(-T.lean);   // +x = outboard, top leans out
        g.rotateY(-(Math.atan2(sd * q.nz, sd * q.nx) + T.cant * sd)); g.translate(x, q.y + T.base, z);
        K.add('cortenFin', g);
        s += T.pitch;
      } else {
        let s1 = Math.min(S - 0.1, s + T.pitch);
        if (sd === OUT) for (let t = s; t < s1; t += 0.25) if (outerOpen(t)) { s1 = t; break; }
        if (s1 - s > 0.3) plate(sd, s - 0.09, s1 + 0.09, T, (k++ % 2) * (type === 'wall' ? 0.012 : 0.04));   // round 12: wall plates nearly flush (photo 21: no stepped seams, a clean kink line)
        s = s1 + 0.001;
      }
    }
  }
  // perforated base band under the west wall; perforated band + polycarbonate + top channel behind the NEC fins
  const run = (sd, type) => { let a = -1, b = -1; for (let i = 0; i < N; i++) if (typeAt(sd, Q[i].s) === type) { if (a < 0) a = i; b = i; } return a < 0 ? null : [a, Math.min(N - 1, b + 1)]; };
  for (const sd of [-1, 1]) {
    const f = run(sd, 'fin');
    if (f) {
      for (const [a, b] of [f]) {
        if (b <= a) continue;
        // round 12 (photo 21): clear glass on the walkway side of the fins, leaning out with them, top flush with the fin tops;
        // no cap rail and no separate mullions (the fin edges are the joints)
        const T = TYPES.fin, GV = HW - T.gv, lt = Math.tan(T.lean), y0 = 0.12, pos = [], nrm = [], uv = [];
        for (let i = a; i < b; i++) {
          const q0 = Q[i], q1 = Q[i + 1];
          const P = (q, hy) => { const [x, z] = off(q, sd * (GV + (hy - T.base) * lt)); return [x, q.y + hy, z]; };
          const a0 = P(q0, y0), a1 = P(q0, T.h), b0 = P(q1, y0), b1 = P(q1, T.h);
          pos.push(...a0, ...b0, ...b1, ...a0, ...b1, ...a1); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
          for (let m = 0; m < 6; m++) nrm.push(-sd * q0.nx, 0, -sd * q0.nz);
        }
        K.add('finGlass', geo(pos, nrm, uv));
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
    // IN side: north of S_MESH1 the continuous mesh guard (its own colliders) bounds the deck, flare and platform
    for (const q of Q) { if ((sd === OUT && outerOpen(q.s)) || (sd === IN && (innerOpen(q.s) || q.s < sMesh1))) { flushRun(); continue; } if (sd === IN && !run.length) run.push(qAt(sMesh1)); run.push(q); }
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
    const NR = 26, NF = 13, LL = 1.6, rise = Y_NORTH / NR, tread = (L - LL) / NR, SW = STAIR_SW, ang = Math.atan2(uz, ux), CW = STAIR_CW;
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
      // granite cheek wall: both faces + top, from grade; end cap at the foot (east side only: on the west the
      // perforated Cor-Ten wall runs straight up from the tread ends, snell-42)
      if (nx * sd > 0) {
        K.add('graniteJ', strip(Qs, 0, n, -CW / 2, () => 0, (q) => q.y, { uScale: 2, vScale: 2 }));
        K.add('graniteJ', strip(Qs, 0, n, CW / 2, () => 0, (q) => q.y, { uScale: 2, vScale: 2 }));
        K.add('graniteJ', band(Qs, 0, n, -CW / 2, CW / 2, (q) => q.y, false, 2));
        K.add('graniteJ', panel(a[0], 0, a[1], 0.02, Qs[0].y, CW, ang));
      }
      // stainless guard with mesh infill on top of the cheek wall (owner photo 22), east side
      if (nx * sd > 0) {
        K.add('wireMesh', strip(Qs, 0, n, 0, (q) => q.y + 0.06, (q) => q.y + 0.98));
        for (let i = 0; i < n; i++) K.add('stainless', tube([Qs[i].x, Qs[i].y + 1.02, Qs[i].z], [Qs[i + 1].x, Qs[i + 1].y + 1.02, Qs[i + 1].z], 0.021, 10));
        { const ga = Math.atan2(Qs[n].z - Qs[0].z, Qs[n].x - Qs[0].x); for (let i = 0; i <= n; i += 4) K.add('stainless', panel(Qs[i].x, Qs[i].y, Qs[i].z, 0.05, 1.02, 0.012, ga)); }   // round 9: flat-bar posts
      } else {
        // round 11 (snell-42 photo, pose x 75.69 z 161.38 eye 3.2 yaw 170.1): the west side is a tall perforated Cor-Ten
        // wall at the tread ends (no granite cheek). Back-projected: its top runs at deck level (~4.25) at the stair head and eases down
        // to ~2.7 m at the foot, where it drops to grade; in plan it bows slightly outward (convex arc toward the court).
        const BOW = 0.35, ow = sd * (SW / 2 + 0.03), pw = [];
        for (let k = 0; k <= 24; k++) { const t = k / 24, bo = ow + sd * BOW * Math.sin(Math.PI * t); pw.push([STAIR_FOOT[0] + dx * t + nx * bo, STAIR_FOOT[1] + dz * t + nz * bo]); }
        const Qw = resample(pw, 0.4), m = Qw.length - 1;
        // top: convex arc, nearly level near the head and dropping toward the foot (snell-42); solid 0.6 m Cor-Ten cap
        // band over the perforated panel, which runs down to grade (the solid stair hides it below the treads)
        const topY = (s) => 2.7 + (Y_NORTH + 0.1 - 2.7) * Math.sin(Math.PI * Math.min(1, s / L) / 2);
        const CAP = 0.6, capLo = (q) => topY(q.s) - CAP;
        K.add('stairPerf', strip(Qw, 0, m, 0, () => 0, capLo, { uScale: 2, vScale: 2, vAbs: true }));
        for (const d of [-0.015, 0.015]) K.add('cortenSheet', strip(Qw, 0, m, d, capLo, (q) => topY(q.s), { uScale: 2.5, vScale: 2.5 }));   // cap band
        K.add('cortenSheet', band(Qw, 0, m, -0.015, 0.015, (q) => topY(q.s), false, 1));                                      // top edge
        K.add('cortenSheet', band(Qw, 0, m, -0.015, 0.015, capLo, false, 1));                                                 // cap underside
        K.add('cortenSheet', panel(Qw[0].x, 0, Qw[0].z, 0.03, topY(0), 0.06, ang + Math.PI / 2));                             // end at grade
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

  // ---- elevator tower beside the north landing (Snell side; owner photos 2026-12, photo 24 close-up): large dark
  // charcoal metal panels with crisp dark joints, a tall glass slot in a stainless frame at the north end of the deck
  // face, a brushed-stainless portal with stainless/glass sliding doors, call panel and a "B" level plate at deck level
  // (facing the deck, over a short dark steel-grating landing with round stainless rails and rope-mesh guards), and a
  // plain stainless door at grade (facing the Snell plaza, north). Decor only: no lift.
  {
    // charcoal panels with a slight purple-brown cast and a brushed sheen (photo 24)
    K.defMat('elevPanel', new THREE.MeshStandardMaterial({ color: 0x3a3a40, roughness: 0.78, metalness: 0.12 }));   // round 10: matte charcoal, no streaks
    K.defMat('brushedShade', new THREE.MeshStandardMaterial({ map: brushedTexture(), color: 0x585c60, roughness: 0.4, metalness: 1.0, envMapIntensity: 0.3 }));   // round 11: recess lining in shade (photo 24)
    K.defMat('carDark', new THREE.MeshStandardMaterial({ color: 0x0e1012, roughness: 0.6, metalness: 0.0 }));
    K.defMat('leafGlass', new THREE.MeshStandardMaterial({ color: 0x9aa4aa, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.5, side: THREE.DoubleSide, depthWrite: false }));
    K.defMat('elevJoint', new THREE.MeshStandardMaterial({ color: 0x060607, roughness: 0.9, metalness: 0.0 }));
    K.defMat('grating', new THREE.MeshStandardMaterial({ map: gratingTexture(), roughness: 0.6, metalness: 0.5 }));
    K.defMat('bPlate', new THREE.MeshStandardMaterial({ map: bPlateTexture(), roughness: 0.5, metalness: 0.1 }));
    // clear glass of the slot screen: low opacity so the undercroft reads through it, mirror-ish for the sky reflection
    K.defMat('slotGlass', new THREE.MeshStandardMaterial({ color: 0xdfe7ea, transparent: true, opacity: 0.15, roughness: 0.03, metalness: 0.7, side: THREE.DoubleSide, depthWrite: false }));
    const ang = Math.atan2(ELEV_U[1], ELEV_U[0]);           // heading of the long (bridge-axis) side
    const WV = -ELEV_W / 2, SK = 0.75;                     // deck (west) face line, portal recess depth (round 10: photo 24's deep stainless-lined recess)
    const bx = (u0, u1, v0, v1, y0, y1, mat) => { const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2; K.add(mat, panel(ELEV_C[0] + ELEV_U[0] * uc + ELEV_V[0] * vc, y0, ELEV_C[1] + ELEV_U[1] * uc + ELEV_V[1] * vc, u1 - u0, y1 - y0, v1 - v0, ang)); };
    const uD = ELEV_DOOR_U, PW = 2.32, PH = 2.7, DW = 1.2, DH = 2.18, JN = 0.12, uP0 = uD - PW / 2, uP1 = uD + PW / 2, uL = uP0 + JN + DW / 2;
    // body: core box + a 0.2 m skin on the deck face with the portal opening cut out (the doors sit in a real recess)
    bx(-ELEV_L / 2, ELEV_L / 2, WV + SK, -WV, 0, ELEV_H, 'elevPanel');
    bx(-ELEV_L / 2, uP0, WV, WV + SK, 0, ELEV_H, 'elevPanel');
    bx(uP1, ELEV_L / 2, WV, WV + SK, 0, ELEV_H, 'elevPanel');
    bx(uP0, uP1, WV, WV + SK, 0, Y_NORTH, 'elevPanel');
    bx(uP0, uP1, WV, WV + SK, Y_NORTH + PH, ELEV_H, 'elevPanel');
    K.add('elevPanel', panel(ELEV_C[0], ELEV_H, ELEV_C[1], ELEV_L + 0.06, 0.1, ELEV_W + 0.06, ang));   // coping
    const face = (u, v, y, w, h, mat, d = 0.03) => { const [x, z] = ELEV_PT(u, v); const along = Math.abs(u) > Math.abs(v) ? ang + Math.PI / 2 : ang; K.add(mat, panel(x, y, z, w, h, d, along)); };
    // panel joints: ~1.15 m wide panels, horizontal joints every 1.46 m on the deck-level datum (photo 24: one joint at
    // the photographer's eye, ~5.35, the next at the portal head, ~6.81)
    const JY = []; for (let y = 5.35 - 1.46 * 3; y < ELEV_H - 0.3; y += 1.46) if (y > 0.3) JY.push(y);
    for (const [fu, fv, len] of [[0, -1, ELEV_L], [0, 1, ELEV_L], [-1, 0, ELEV_W], [1, 0, ELEV_W]]) {
      const n = Math.max(2, Math.round(len / 1.15)), off_ = fv ? Math.abs(WV) + 0.006 : ELEV_L / 2 + 0.006;
      for (let k = 1; k < n; k++) {
        const t = -len / 2 + k * len / n;
        if (fv < 0 && t > uP0 - 0.05 && t < uP1 + 0.05) { face(t, -off_, Y_NORTH + PH, 0.032, ELEV_H - Y_NORTH - PH, 'elevJoint', 0.012); face(t, -off_, 0, 0.032, Y_NORTH, 'elevJoint', 0.012); continue; }
        face(fv ? t : fu * off_, fv ? fv * off_ : t, 0, 0.032, ELEV_H, 'elevJoint', 0.012);
      }
      for (const y of JY) {
        if (fv < 0 && y > Y_NORTH && y < Y_NORTH + PH) { const a0 = -ELEV_L / 2, a1 = uP0, b0 = uP1, b1 = ELEV_L / 2; face((a0 + a1) / 2, -off_, y, a1 - a0, 0.032, 'elevJoint', 0.012); face((b0 + b1) / 2, -off_, y, b1 - b0, 0.032, 'elevJoint', 0.012); continue; }
        face(fv ? 0 : fu * off_, fv ? fv * off_ : 0, y, len, 0.032, 'elevJoint', 0.012);
      }
    }
    // slot window on the south face
    face(ELEV_L / 2 + 0.02, -0.7, Y_NORTH + 0.4, 0.55, ELEV_H - Y_NORTH - 1.0, 'glassDarkSolid');
    // tall glass screen in the deck-face plane just north of the tower (photo-24 pose: its posts back-project to
    // u -2.86 / -3.65 on the deck-face line, 0.58 m clear of the NW corner): deep brushed-stainless frame round clear
    // glass; the undercroft granite and windows read through it; a stainless head ties it back to the tower
    const sU0 = -ELEV_L / 2 - 1.37, sU1 = -ELEV_L / 2 - 0.58, SB = 0.15, SD = 0.2, sy0 = Y_NORTH - 0.7, sy1 = ELEV_H - 0.2;
    bx(sU0, sU0 + SB, WV - SD / 2, WV + SD / 2, sy0, sy1, 'brushed');
    bx(sU1 - SB, sU1, WV - SD / 2, WV + SD / 2, sy0, sy1, 'brushed');
    bx(sU0, sU1, WV - SD / 2, WV + SD / 2, sy1 - SB, sy1, 'brushed');
    bx(sU0, sU1, WV - SD / 2, WV + SD / 2, sy0, sy0 + SB, 'brushed');
    bx(sU1, -ELEV_L / 2, WV - SD / 2, WV + SD / 2, sy1 - SB, sy1, 'brushed');
    bx(sU0 + SB, sU1 - SB, WV - 0.006, WV + 0.006, sy0 + SB, sy1 - SB, 'slotGlass');
    // deck-level portal, round 10 (owner photo 24 close crop): the 2.32 m opening is a ~0.75 m deep recess fully lined in
    // brushed stainless (soffit, both returns, back wall) with a thin stainless lip round the opening. From the photo's
    // north-west viewpoint the north part of the back is hidden and the south return reads as a wide stainless face
    // (seam + call button). At the back: two stainless leaves with tall vision glass, then a 0.37 m jamb with the "B" plate.
    const VB = WV + SK, LIP = 0.05, uJb = uP1 - 0.37, uLf = uJb - 1.24;
    bx(uP0, uP1, WV, VB, Y_NORTH + PH - 0.02, Y_NORTH + PH, 'brushedShade');            // soffit (in shade)
    bx(uP0, uP0 + 0.02, WV, VB, Y_NORTH, Y_NORTH + PH, 'brushedShade');                // north return
    bx(uP1 - 0.02, uP1, WV, VB, Y_NORTH, Y_NORTH + PH, 'brushed');                     // south return
    bx(uP1 - 0.03, uP1 - 0.02, WV + SK * 0.42, WV + SK * 0.42 + 0.006, Y_NORTH, Y_NORTH + PH, 'elevJoint');   // return seam
    bx(uP0, uLf, VB - 0.02, VB, Y_NORTH, Y_NORTH + PH, 'brushedShade');                // back wall north of the leaves
    bx(uJb, uP1, VB - 0.02, VB, Y_NORTH, Y_NORTH + PH, 'brushed');                     // jamb panel ("B" plate)
    bx(uLf, uJb, VB - 0.02, VB, Y_NORTH + DH, Y_NORTH + PH, 'brushedShade');           // transom over the leaves
    bx(uLf, uJb, VB - 0.01, VB, Y_NORTH, Y_NORTH + DH, 'carDark');                     // car behind the leaves (dark)
    for (const [l0, l1] of [[uLf, uLf + 0.615], [uLf + 0.625, uJb]]) {                 // two leaves, tall vision glass
      const g0 = Y_NORTH + 0.25, g1 = Y_NORTH + DH - 0.12;                           // leaf frame round a tall glass panel
      bx(l0, l0 + 0.08, VB - 0.05, VB - 0.03, Y_NORTH, Y_NORTH + DH, 'stainless');
      bx(l1 - 0.08, l1, VB - 0.05, VB - 0.03, Y_NORTH, Y_NORTH + DH, 'stainless');
      bx(l0 + 0.08, l1 - 0.08, VB - 0.05, VB - 0.03, Y_NORTH, g0, 'stainless');
      bx(l0 + 0.08, l1 - 0.08, VB - 0.05, VB - 0.03, g1, Y_NORTH + DH, 'stainless');
      bx(l0 + 0.08, l1 - 0.08, VB - 0.042, VB - 0.038, g0, g1, 'leafGlass');             // faint reflection
      bx(l0 + 0.08, l1 - 0.08, VB - 0.012, VB - 0.01, g0, g1, 'carDark');               // dark car interior behind the glass
    }
    for (const [u0, u1, y0, y1] of [[uP0 - LIP, uP0, Y_NORTH, Y_NORTH + PH + LIP], [uP1, uP1 + LIP, Y_NORTH, Y_NORTH + PH + LIP], [uP0, uP1, Y_NORTH + PH, Y_NORTH + PH + LIP]])
      bx(u0, u1, WV - 0.02, WV + 0.01, y0, y1, 'stainless');                            // thin outer lip
    const uBp = (uJb + uP1) / 2;
    bx(uBp - 0.06, uBp + 0.06, VB - 0.028, VB - 0.02, Y_NORTH + 1.4, Y_NORTH + 1.52, 'bPlate');      // "B" plate
    bx(uP1 - 0.028, uP1 - 0.02, WV + SK * 0.25 - 0.03, WV + SK * 0.25 + 0.03, Y_NORTH + 0.95, Y_NORTH + 1.15, 'elevJoint');   // call panel on the south return
    { // the landing grating continues into the recess
      const a = ELEV_PT(uP0, WV), b = ELEV_PT(uP1, WV), c = ELEV_PT(uP1, VB), d = ELEV_PT(uP0, VB), lang0 = Math.atan2(ELEV_V[1], ELEV_V[0]);
      const pos = [], uv = [];
      for (const q of [a, c, b, a, d, c]) { pos.push(q[0], Y_NORTH + 0.012, q[1]); uv.push(q[0] * Math.cos(lang0) + q[1] * Math.sin(lang0), -q[0] * Math.sin(lang0) + q[1] * Math.cos(lang0)); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
      if (g.attributes.normal.getY(0) < 0) { const P_ = g.attributes.position; for (let k = 0; k < P_.count; k += 3) { const t = [P_.getX(k + 1), P_.getY(k + 1), P_.getZ(k + 1)]; P_.setXYZ(k + 1, P_.getX(k + 2), P_.getY(k + 2), P_.getZ(k + 2)); P_.setXYZ(k + 2, ...t); } g.computeVertexNormals(); }
      K.add('grating', g);
    }
    face(-ELEV_L / 2 - 0.02, 0.6, 0, 1.5, 2.45, 'stainless', 0.05);                     // grade door frame (north face)
    face(-ELEV_L / 2 - 0.05, 0.6, 0.05, 1.1, 2.25, 'glassDarkSolid', 0.03);
    ctx.colliders.addPolygon(ELEVATOR_FOOTPRINT, 0, ELEV_H + 0.15);
    // elevator platform (owner report 2026-12-30, photo 24): a small dark steel bar-grating platform of its own, OUTSIDE
    // the deck, between the deck's east edge and the tower's deck face, from 0.5 m north of the portal to just short of
    // the tower's south corner; perimeter angle, two stringers under its guarded sides, thin tray under the grating. Its
    // guards are the continuous deck-edge mesh guard (see meshRun above).
    const lang = Math.atan2(ELEV_V[1], ELEV_V[0]);
    const C = [PD0, PF0, PF1, PD1];   // deck edge N, tower face N, tower face S, deck edge S
    {
      const pos = [], uv = [], slab = [];
      for (const t of [[0, 1, 2], [0, 2, 3]]) {
        const cr = (C[t[1]][0] - C[t[0]][0]) * (C[t[2]][1] - C[t[0]][1]) - (C[t[1]][1] - C[t[0]][1]) * (C[t[2]][0] - C[t[0]][0]);
        for (const k of (cr < 0 ? t : [t[0], t[2], t[1]])) {   // CCW seen from above (y up, z south) -> normal up
          pos.push(C[k][0], Y_NORTH + 0.012, C[k][1]); slab.unshift(C[k][0], Y_NORTH - 0.07, C[k][1]);   // tray reversed: faces down (seen from the court)
          uv.push(C[k][0] * Math.cos(lang) + C[k][1] * Math.sin(lang), -C[k][0] * Math.sin(lang) + C[k][1] * Math.cos(lang));
        }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
      K.add('grating', g);
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(slab, 3)); g2.computeVertexNormals(); K.add('metalDark', g2);   // thin dark steel tray
    }
    for (let k = 0; k < C.length; k++) { const a = C[k], b = C[(k + 1) % C.length]; K.add('metalDark', bar([a[0], Y_NORTH - 0.03, a[1]], [b[0], Y_NORTH - 0.03, b[1]], 0.06)); }   // perimeter angle
    for (const [a0, a1] of [[PD0, PF0], [PD1, PF1]]) {   // stringers under the guarded sides (photo 23)
      K.add('metalDark', panel((a0[0] + a1[0]) / 2, Y_NORTH - 0.45, (a0[1] + a1[1]) / 2, Math.hypot(a1[0] - a0[0], a1[1] - a0[1]), 0.38, 0.12, Math.atan2(a1[1] - a0[1], a1[0] - a0[0])));
    }
    // walkable: the platform, overlapping the deck edge and the tower face a little so there is no seam to fall through
    { const W_ = [ELEV_V[0], ELEV_V[1]], ex = (p, d) => [p[0] + W_[0] * d, p[1] + W_[1] * d];
      ctx.walkable.addFlat([ex(PD0, -0.15), ex(PF0, 0.05), ex(PF1, 0.05), ex(PD1, -0.15)], Y_NORTH); }
    console.log(`[isec-bridge] elevator platform corners ${C.map((c) => c.map((v) => v.toFixed(2)).join(',')).join(' ')}; deck opening s ${sL0.toFixed(2)}-${sL1.toFixed(2)}`);
  }

  K.flush(ctx.scene);

  // ---- label (teleport onto the deck at the north end of the span, looking along it toward ISEC)
  const tq = Q[Math.round((sA + 6) / (S / (N - 1)))];
  const span = Q.filter((q) => q.s <= sLand + 4);
  const poly = [...span.map((q) => off(q, -HW)), ...span.slice().reverse().map((q) => off(q, HW))];
  label(ctx, { name: meta.name, osmName: 'ISEC Pedestrian Bridge', zh: meta.zh, poly, teleport: { x: tq.x, z: tq.z, yaw: Math.atan2(-tq.tx, -tq.tz) } });
  console.log(`[isec-bridge] path ${S.toFixed(1)} m, flat north landing to s=${sFlat.toFixed(1)} y=${Q[0].y.toFixed(2)}, crest y=${yMax.toFixed(2)}, cut wall s=${sCut.toFixed(1)} y=${yAt(sCut).toFixed(2)}, end y=${Q[N - 1].y.toFixed(2)}; IN side x at elevator ${off(qE, IN * HW)[0].toFixed(1)}`);
}
