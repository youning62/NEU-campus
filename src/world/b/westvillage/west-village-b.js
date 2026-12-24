// West Village B (西村B楼) — 460 Parker St. Round-2 1:1 module (westvillage region).
// Spec: research/buildings/west-village-b/spec.md (+ facade-*.json). Massing: BPDA BOS-SP8A4-QJFMG-NTQGS (this building only).
// Hooked slab bent around the east side of the WV Quad: north arm (W end on the quad) + south wing, concave quad facade
// (corner glass bay at the SW corner of the W end, storefront lobby on the curve) ending in an 8-storey glass stair/lounge
// tower at the south end (rooftop screen to 28.2 m). 6 storeys (ground 4.6 + 5 x 3.1), uniform warm salmon cast stone
// with fine joints, light-grey precast surrounds, light coping + thin dark metal eave, set-back grey-brown mansard to 25.5 m over
// the east half (BPDA 22.5 eave / 25.5 inner roof), light rooftop screens + units, Field St (SE) entrance (inferred).
// Main reference: Commons "West Village B, Northeastern University.jpg" (Edward Orde, CC BY-SA 4.0) = quad facade.
// No street-level imagery exists within ~78 m (Mapillary) -> N / E / S faces from BPDA + aerials only (see spec.md).
// Facade campaign (2026-12): the game geometry is the GLB assets/glb/westvillage/west-village-b.glb, modelled in Blender by
// research/buildings/west-village-b/facades.py (real recessed openings, frames, mullions, sills). The meshes below are only the
// ?noglb fallback; colliders, labels and the teleport here stay authoritative.
import * as THREE from 'three';
import { getKit } from './_kit/index.js';
import { pointInPoly } from '../../../core/util.js';

export const meta = {
  name: 'West Village B', zh: '西村B楼', region: 'westvillage',
  sources: ['commons:File:West Village B, Northeastern University.jpg (Edward Orde, CC BY-SA 4.0)',
    'commons:File:Northeastern University aerial view, December 2018.JPG (Pi.1415926535, CC BY-SA 3.0)',
    'mapillary:2251506642098297', 'mapillary:3592942137556504',
    'bpda:BOS-SP8A4-QJFMG-NTQGS', 'bpda:ortho-2023', 'esri:world-imagery (reference only)'],
};
export const replaces = ['w29842451'];

// ------------------------------------------------------------------ palette (sampled; see spec.md)
const STONE = '#cf977b';                           // uniform warm salmon cast stone (Commons: shade #c48d72, sunlit #d49c7c; PAL.wvSalmon family)
const STONE_D = '#c08a70';                         // service-door surround / slightly deeper tone
const SURR = '#c9c5bb';                             // light grey precast window surrounds
const SASH = '#ecebe5';                             // white window frames
const GLASS = '#6f8696';
const TGLASS = '#a3b8bc', TFRAME = '#e2e4e2';       // tower curtain wall: pale grey-teal glass, silver frames
const TGLASS_DK = '#5f7880';                        // darker glass only at levels 2-3 around the canopy
const TFRIT = '#dcd7c2';                            // pale frit / louvres (upper third reads white-gold in sun)
const SF_FRAME = '#d4d8d9', SF_GLASS = '#7d8a8f';

// ------------------------------------------------------------------ vertical rhythm
const G = 4.6, FH = 3.1, NF = 6, TOPF = G + (NF - 1) * FH;   // 20.1
const Y = (f) => (f <= 0 ? 0 : G + (f - 1) * FH);
const COPE = 21.7, FASC = 21.9, EAVE = 22.25, ROOF = 22.3, RIDGE = 25.5;
const T_GLASS_TOP = 23.2, T_TOP = 28.2;

// named footprint corners (OSM w29842451)
const V0 = [-241.5, 274.3], V1 = [-260.5, 272.2], V2 = [-250.7, 254.1], V3 = [-255.5, 238.6], V4 = [-263.6, 234.2],
  V5 = [-255.0, 218.3], V6 = [-216.8, 239.1], V7 = [-220.0, 245.1], V8 = [-232.3, 257.1];
const T_W = [-255.4, 262.7], T_E = [-239.1, 270.0];          // tower north line (BPDA 28 m block) on the W / E faces
// BPDA 25.5 m inner roof (top of the mansard), simplified, kept >= ~1 m inside the facades
const ZT = [[-249.5, 238.5], [-239.1, 234.6], [-224.0, 237.6], [-225.0, 245.0], [-227.6, 248.6], [-231.6, 252.9], [-234.7, 257.6],
  [-240.6, 268.0], [-250.3, 262.5], [-246.4, 254.0], [-245.9, 251.4], [-245.5, 248.4], [-246.0, 244.9], [-247.2, 241.7]];
const NE_SCREEN = [[-217.4, 239.3], [-220.3, 244.7], [-224.0, 247.2], [-221.9, 236.9]];

// ------------------------------------------------------------------ polyline helpers
function nearestIdx(p, q) { let b = 0, bd = 1e9; p.forEach((v, i) => { const d = Math.hypot(v[0] - q[0], v[1] - q[1]); if (d < bd) { bd = d; b = i; } }); return b; }
function pathBetween(ring, i, j, avoid) {
  const n = ring.length, fwd = [], bwd = [];
  for (let k = i; ; k = (k + 1) % n) { fwd.push(k); if (k === j) break; }
  for (let k = i; ; k = (k - 1 + n) % n) { bwd.push(k); if (k === j) break; }
  return (fwd.includes(avoid) ? bwd : fwd).map((k) => ring[k]);
}
function run(pts) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = L[L.length - 1];
  const at = (s) => {
    s = Math.max(0, Math.min(len, s));
    let i = 1; while (i < L.length - 1 && L[i] < s) i++;
    const t = (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
  };
  return { pts, len, at };
}
/** cast-stone texture: one warm salmon colour, fine horizontal joints every 0.68 m, faint staggered vertical joints
 *  every 1.52 m, slight per-panel tone variation (covers T x T m; T = 4 x 0.68) */
function stoneTexture(T = 2.72) {
  const N = 512, px = N / T, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d');
  const course = 0.68 * px, joint = 1.52 * px;
  let seed = 7; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const base = new THREE.Color(STONE);
  for (let r = 0, y = 0; y < N - 0.5; r++, y += course) {
    for (let x = -(r % 2) * joint / 2; x < N; x += joint) {
      g.fillStyle = '#' + base.clone().multiplyScalar(0.975 + R() * 0.045).getHexString();
      g.fillRect(x, y, joint, course);
      g.fillStyle = 'rgba(60,30,20,0.07)'; g.fillRect(x, y, 1, course);
    }
    g.fillStyle = 'rgba(60,30,20,0.16)'; g.fillRect(0, y, N, 1.5);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / T, 1 / T); t.anisotropy = 8;
  return t;
}

export async function build(ctx) {
  const K = getKit(ctx), B = K.builder('west-village-b');
  const fp = K.footprint('w29842451');
  if (!fp) { console.warn('[b/westvillage/west-village-b] footprint w29842451 missing'); return; }
  const P = fp.p;

  // ---- materials (own keys)
  const mStone = K.mat('wvbStone', { color: STONE, tex: 'plain', T: 2.72, rough: 0.86 });
  if (!mStone.userData.wvbTex) { if (mStone.map) mStone.map.dispose(); mStone.map = stoneTexture(); mStone.userData.wvbTex = true; mStone.needsUpdate = true; }
  K.mat('wvbTrim', { color: '#d8cfc0', rough: 0.8 });
  K.mat('wvbCap', { color: '#57504b', rough: 0.6, metal: 0.25 });     // dark grey-brown metal eave / mansard
  K.mat('wvbUnit', { color: '#d6d8d5', rough: 0.7, metal: 0.1 });    // light rooftop equipment / screens (BPDA ortho)
  K.mat('wvbRoof', { color: '#4b4a47', rough: 0.95 });
  const S = 'wvbStone';

  // ---- atlas cells
  const WIN = { w: 1.65, h: 1.9, sill: 0.75 };                  // opening incl. 0.15 m precast surround
  const cWin = K.cell({ cw: 1.65, ch: 1.9, wall: SURR, tex: 'plain', openings: [{ r: [0.15, 0.15, 1.5, 1.75], frame: SASH, frameW: 0.05, mv: 1, mh: [0.72], glass: GLASS, blinds: 0.4 }] });
  const WIN_G = { w: 1.55, h: 2.5, sill: 0.8 };
  const cWinG = K.cell({ cw: 1.55, ch: 2.5, wall: SURR, tex: 'plain', openings: [{ r: [0.13, 0.13, 1.42, 2.37], frame: SASH, frameW: 0.05, mv: 1, mh: [0.7], glass: GLASS, blinds: 0.3 }] });
  const cStore = K.cell({ type: 'glass', cw: 1.25, ch: 3.4, glass: SF_GLASS, frame: SF_FRAME, frameW: 0.07, mv: 0, mh: [0.04, 0.74], blinds: 0.2 });
  const cDoor2 = K.cell({ cw: 2.0, ch: 3.4, wall: SF_FRAME, tex: 'plain', openings: [{ r: [0.08, 0.0, 1.92, 2.4], kind: 'door', frame: SF_FRAME, mv: 1, mh: [] }, { r: [0.08, 2.5, 1.92, 3.32], glass: SF_GLASS, frame: SF_FRAME, mv: 1, mh: [] }] });
  const cService = K.cell({ cw: 1.4, ch: 2.6, wall: STONE_D, tex: 'plain', openings: [{ r: [0.2, 0.0, 1.2, 2.2], kind: 'panel', color: '#7a3f3c' }] });
  const cBay = K.cell({ type: 'glass', cw: 1.25, ch: 2.3, glass: GLASS, frame: SASH, frameW: 0.07, mv: 0, mh: [0.25], blinds: 0.35 });
  const cTowA = K.cell({ type: 'glass', cw: 1.25, ch: FH, glass: TGLASS, frame: TFRAME, frameW: 0.09, mv: 0, mh: [0.18, 0.36, 0.55, 0.74, 0.88] });
  const cTowB = K.cell({ type: 'glass', cw: 1.7, ch: FH, glass: TGLASS, frame: TFRAME, frameW: 0.09, mv: 1, mh: [0.28, 0.62, 0.9] });
  const cTowL = K.cell({ type: 'glass', cw: 1.35, ch: G, glass: '#8a9ea3', frame: TFRAME, frameW: 0.07, mv: 0, mh: [0.55, 0.8] });
  const cTowD = K.cell({ cw: 2.0, ch: G, wall: TFRAME, tex: 'plain', openings: [{ r: [0.1, 0.0, 1.9, 2.4], kind: 'door', frame: TFRAME, mv: 1, mh: [] }, { r: [0.1, 2.5, 1.9, 4.5], glass: '#8a9ea3', frame: TFRAME, mv: 1, mh: [0.5] }] });
  const cTowDk = K.cell({ type: 'glass', cw: 1.55, ch: FH, glass: TGLASS_DK, frame: TFRAME, frameW: 0.09, mv: 1, mh: [0.3, 0.9] });
  const cTowP = K.cell({ type: 'glass', cw: 1.55, ch: FH, glass: TFRIT, frame: TFRAME, frameW: 0.09, mv: 1, mh: [0.18, 0.36, 0.55, 0.74, 0.9], blinds: 0 });
  const cScreen = K.cell({ cw: 1.6, ch: 2.5, wall: '#d4d7d2', tex: 'plain', openings: [{ r: [0.05, 0.05, 1.55, 2.45], kind: 'louver', color: '#bfc4c0' }] });
  const cTowScreen = K.cell({ type: 'glass', cw: 1.7, ch: 2.5, glass: '#e4dfca', frame: '#e8e9e6', frameW: 0.08, mv: 1, mh: [0.25, 0.5, 0.75] });

  // ---- edges / slabs
  function E(a, b) {
    let e = K.edge(a, b);
    if (pointInPoly(e.mid[0] + e.nx * 0.3, e.mid[1] + e.nz * 0.3, P)) e = K.edge(b, a);
    return e;
  }
  function chords(r, s0, s1, bw) {
    const n = Math.max(1, Math.round((s1 - s0) / bw)), out = [];
    for (let k = 0; k < n; k++) out.push(E(r.at(s0 + ((s1 - s0) * k) / n), r.at(s0 + ((s1 - s0) * (k + 1)) / n)));
    return out;
  }
  function slab(e, u0, u1, y0, y1, out, inset, k) {
    const [cx, cz] = K.at(e, (u0 + u1) / 2, (out - inset) / 2);
    B.box(u1 - u0, y1 - y0, out + inset, cx, y0, cz, e.angle, k);
  }
  /** parapet + coping + brown fascia on a chord */
  function top(e, y0 = TOPF) {
    const L = e.len;
    B.wall(e, 0, L, y0, COPE, S);
    slab(e, -0.04, L + 0.04, COPE, FASC, 0.1, 0.3, 'wvbTrim');
    slab(e, -0.06, L + 0.06, FASC, EAVE, 0.18, 0.35, 'wvbCap');
  }
  /** facade zone on run r (s0..s1): o = {bw, ground: 'punch'|'store'|'wall'|fn(e,i), upper: 'punch'|'wall'} */
  function zone(r, s0, s1, o) {
    const es = chords(r, s0, s1, o.bw || 2.9);
    es.forEach((e, i) => {
      const L = e.len;
      const gr = typeof o.ground === 'function' ? o.ground(e, i, es.length) : o.ground;
      if (gr === 'punch') {
        B.punched(e, { y0: 0, y1: G, cols: 1, rows: 1, wall: S, win: { ...WIN_G, cell: cWinG, depth: 0.12 }, sill: { k: 'wvbTrim', h: 0.08, out: 0.06, ext: 0.04 }, litP: 0.4 });
      } else if (gr === 'store' || gr === 'door') {
        B.wall(e, 0, L, 0, 0.3, 'wvbTrim');
        B.grid(e, { u0: 0, u1: L, y0: 0.3, y1: 3.7, cols: gr === 'door' ? 1 : Math.max(1, Math.round(L / 1.25)), rows: 1, cell: gr === 'door' ? cDoor2 : cStore, off: 0, litP: 0.7 });
        slab(e, -0.02, L + 0.02, 3.7, 3.85, 0.08, 0.05, 'alu');
        B.wall(e, 0, L, 3.85, G, S);
      } else if (gr === 'wall') B.wall(e, 0, L, 0, G, S);
      if (o.upper === 'punch') B.punched(e, { y0: G, y1: TOPF, cols: 1, rows: NF - 1, wall: S, win: { ...WIN, cell: cWin, depth: 0.1 }, sill: { k: 'wvbTrim', h: 0.08, out: 0.06, ext: 0.04 }, litP: 0.35 });
      else if (o.upper === 'wall') B.wall(e, 0, L, G, TOPF, S);
      if (o.top !== false) top(e);
    });
    return es;
  }

  // ---- runs
  const idx = (v) => nearestIdx(P, v);
  const iV0 = idx(V0), iV1 = idx(V1), iV2 = idx(V2), iV4 = idx(V4), iV5 = idx(V5), iV6 = idx(V6), iV7 = idx(V7), iV8 = idx(V8);
  const quad = run(pathBetween(P, iV4, iV1, iV5));               // W-end SW corner -> curve -> tower SW corner (seen from the quad: left -> right)
  const sT = quad.len - Math.hypot(V1[0] - T_W[0], V1[1] - T_W[1]);   // tower starts here
  const sArc = Math.hypot(V3[0] - V4[0], V3[1] - V4[1]);           // straight part before the curve (9.2 m)
  const west = run([P[iV5], P[iV4]]);                               // W end (on the quad), N -> S
  const north = run([P[iV6], P[iV5]]);                              // north face (service lane), E -> W
  const neEnd = run([P[iV7], P[iV6]]);
  const eastPts = pathBetween(P, iV7, iV8, iV5);
  const east = run([...eastPts, T_E]);                              // outer arc + SE straight up to the tower

  // ================================================================ QUAD FACADE (Commons reference)
  // s 0-3.0: corner glass bay (floors 2-6), ground: punched window
  zone(quad, 0, 3.0, { bw: 3.0, ground: 'punch', upper: 'wall' });
  // s 3.0-sArc: 2 bays; ground: service door (maroon, small canopy + wall lamp) then punched
  zone(quad, 3.0, sArc, { bw: 3.1, upper: 'punch', ground: (e, i) => {
    if (i === 0) {
      B.wall(e, 0, e.len, 2.6, G, S);
      const u0 = (e.len - 1.4) / 2;
      B.wall(e, 0, u0, 0, 2.6, S); B.wall(e, u0 + 1.4, e.len, 0, 2.6, S);
      B.grid(e, { u0, u1: u0 + 1.4, y0: 0, y1: 2.6, cols: 1, rows: 1, cell: cService, off: 0.01 });
      slab(e, u0 - 0.2, u0 + 1.6, 2.65, 2.75, 0.7, 0, 'alu');
      const [lx, lz] = K.at(e, u0 - 0.45, 0.1); B.box(0.16, 0.3, 0.14, lx, 2.0, lz, e.angle, 'lamp');
      return null;
    }
    return 'punch';
  } });
  // curve + straight up to the tower: storefront lobby (double door ~7 m into the curve), punched floors above
  {
    const s0 = sArc, s1 = sT - 0.6, sDoor = sArc + 6.6;
    zone(quad, s0, sDoor, { bw: 2.9, ground: 'store', upper: 'punch' });
    zone(quad, sDoor, sDoor + 2.0, { bw: 2.0, ground: 'door', upper: 'punch' });
    zone(quad, sDoor + 2.0, s1, { bw: 2.9, ground: 'store', upper: 'punch' });
    zone(quad, s1, sT, { bw: 0.6, ground: 'wall', upper: 'wall' });
    // lobby lights: 2 downlights in front of the double door
    const ed = E(quad.at(sDoor), quad.at(sDoor + 2.0)); const [x, z] = K.at(ed, 1.0, 0.25);
    B.box(0.5, 0.06, 0.5, x, 3.88, z, ed.angle, 'lamp');
  }

  // corner glass bay at V4 (W end x quad face), floors 2-6: chamfered 5-sided box projecting 0.75 m
  {
    const d1 = [(V5[0] - V4[0]) / 18.08, (V5[1] - V4[1]) / 18.08], d2 = [(V3[0] - V4[0]) / sArc, (V3[1] - V4[1]) / sArc];
    const p = (a, b) => [V4[0] + d1[0] * a + d2[0] * b, V4[1] + d1[1] * a + d2[1] * b];
    const O = 0.75;
    const ring = [p(2.6, 0), p(2.6, -O), p(0.15, -O), p(-O, 0.15), p(-O, 3.0), p(0, 3.0)];
    const bayPoly = [...ring, p(0, 0)];
    for (let i = 0; i < ring.length - 1; i++) {
      let e = K.edge(ring[i], ring[i + 1]);
      if (pointInPoly(e.mid[0] + e.nx * 0.2, e.mid[1] + e.nz * 0.2, bayPoly)) e = K.edge(ring[i + 1], ring[i]);
      const narrow = e.len < 1.0;
      B.punched(e, { y0: G, y1: TOPF, cols: 1, rows: NF - 1, wall: S, litP: 0.45,
        win: { w: Math.max(0.4, e.len - (narrow ? 0.2 : 0.3)), h: 2.3, sill: 0.45, depth: 0.06, cell: cBay } });
      top(e);
    }
    B.flat(bayPoly, G - 0.02, S, [], true);                      // soffit
    B.flat(bayPoly, ROOF, 'wvbRoof');
    // the W end & quad face behind the bay (wall only, hidden behind the glass)
  }

  // ================================================================ W END (18 m, quad side, aerial + oblique in Commons photo)
  zone(west, 0, west.len - 2.6, { bw: 3.1, ground: 'punch', upper: 'punch' });
  zone(west, west.len - 2.6, west.len, { bw: 2.6, ground: 'punch', upper: 'wall' });

  // ================================================================ NORTH FACE (43.5 m service lane, unverified)
  zone(north, 0, north.len, { bw: 2.9, ground: 'punch', upper: 'punch' });
  // NE END + OUTER ARC + SE straight (unverified: aerial only)
  zone(neEnd, 0, neEnd.len, { bw: 3.4, ground: 'punch', upper: 'punch' });
  // main entrance on the Field St (SE) face: Field St is the drive along the east side, the OSM address is 460 Parker St and
  // the quad door is signed "Rear"; Esri shows a long dark linear feature (canopy?) along the base of the SE straight.
  // Position along the face NOT verified (no imagery).
  {
    const sE = east.len - 9.5;
    zone(east, 0, sE - 2.9, { bw: 2.9, ground: 'punch', upper: 'punch' });
    zone(east, sE - 2.9, sE, { bw: 2.9, ground: 'store', upper: 'punch' });
    zone(east, sE, sE + 2.2, { bw: 2.2, ground: 'door', upper: 'punch' });
    zone(east, sE + 2.2, sE + 5.1, { bw: 2.9, ground: 'store', upper: 'punch' });
    zone(east, sE + 5.1, east.len, { bw: 2.9, ground: 'punch', upper: 'punch' });
    const ee = E(east.at(sE - 2.9), east.at(sE + 5.1));
    slab(ee, -0.3, ee.len + 0.3, 3.95, 4.25, 2.2, 0, 'wvbCap');
    for (const u of [1.5, 4.0, 6.5]) { const [x, z] = K.at(ee, u, 1.1); B.box(0.4, 0.05, 0.4, x, 3.9, z, ee.angle, 'lamp'); }
  }

  // ================================================================ SOUTH GLASS TOWER (Commons photo W face; Esri S face)
  {
    const tw = E(T_W, V1), ts = E(V1, V0), te = E(V0, T_E), tn = E(T_E, T_W);
    const curtain = (e, cellFn, y0, y1, rows) => B.grid(e, { u0: 0, u1: e.len, y0, y1, cols: Math.max(1, Math.round(e.len / 1.5)), rows, cell: cellFn, off: 0, litP: 0.5 });
    // W face (10.8 m): left 4.6 m narrow stair modules, right part wider lounge glazing (photo); lobby + doors at ground
    const uSplit = 4.6;
    const twL = K.edge(tw.a, K.at(tw, uSplit)), twR = K.edge(K.at(tw, uSplit), tw.b);
    for (const e of [twL, twR]) { e.nx = tw.nx; e.nz = tw.nz; e.angle = tw.angle; }
    // levels 2-3 (canopy zone) darker glass; middle floors pale grey-teal; upper third pale frit (white-gold in sun)
    B.grid(twL, { u0: 0, u1: twL.len, y0: G, y1: Y(3), cols: 4, rows: 2, cell: cTowDk, off: 0, litP: 0.5 });
    B.grid(twR, { u0: 0, u1: twR.len, y0: G, y1: Y(3), cols: 4, rows: 2, cell: cTowDk, off: 0, litP: 0.5 });
    B.grid(twL, { u0: 0, u1: twL.len, y0: Y(3), y1: Y(5), cols: 4, rows: 2, cell: cTowA, off: 0, litP: 0.4 });
    B.grid(twR, { u0: 0, u1: twR.len, y0: Y(3), y1: Y(5), cols: 4, rows: 2, cell: cTowB, off: 0, litP: 0.4 });
    B.grid(twL, { u0: 0, u1: twL.len, y0: Y(5), y1: T_GLASS_TOP, cols: 4, rows: 2, cell: cTowP, off: 0, litP: 0.25 });
    B.grid(twR, { u0: 0, u1: twR.len, y0: Y(5), y1: T_GLASS_TOP, cols: 4, rows: 2, cell: cTowP, off: 0, litP: 0.25 });
    B.grid(tw, { u0: 0, u1: 7.9, y0: 0, y1: G, cols: 6, rows: 1, cell: cTowL, off: 0, litP: 0.8 });
    B.grid(tw, { u0: 7.9, u1: 9.9, y0: 0, y1: G, cols: 1, rows: 1, cell: cTowD, off: 0, litP: 1 });
    B.grid(tw, { u0: 9.9, u1: tw.len, y0: 0, y1: G, cols: 1, rows: 1, cell: cTowL, off: 0, litP: 0.8 });
    // S and E faces, N (above the main roof)
    for (const e of [ts, te]) { curtain(e, cTowL, 0, G, 1); curtain(e, cTowDk, G, Y(3), 2); curtain(e, cTowB, Y(3), Y(5), 2); curtain(e, cTowP, Y(5), T_GLASS_TOP, 2); }
    curtain(tn, cTowP, ROOF - 0.3, T_GLASS_TOP, 1);
    // rooftop screen 23.2 -> 28.2 (frit glass / louvres, open top), floor-line slabs
    for (const e of [tw, ts, te, tn]) {
      B.grid(e, { u0: 0, u1: e.len, y0: T_GLASS_TOP, y1: T_TOP, cols: Math.max(1, Math.round(e.len / 1.7)), rows: 2, cell: cTowScreen, off: 0, litP: 0 });
      slab(e, -0.05, e.len + 0.05, T_GLASS_TOP - 0.15, T_GLASS_TOP + 0.1, 0.12, 0.2, 'alu');
      slab(e, -0.05, e.len + 0.05, T_TOP - 0.15, T_TOP, 0.08, 0.2, 'alu');
      slab(e, -0.03, e.len + 0.03, G - 0.1, G + 0.05, 0.08, 0.1, 'alu');
    }
    const TW = [T_W, V1, V0, T_E];
    B.flat(TW, T_GLASS_TOP, 'wvbRoof');
    B.roofUnits([[-249.5, 270.0, 3.2, 2.2, 1.8, tw.angle], [-244.0, 271.0, 2.4, 2.0, 1.5, tw.angle]], T_GLASS_TOP);
    // entrance canopy at ~8 m (dark, wraps past the SW corner) + small canopy on the S face; downlights
    slab(tw, 5.2, tw.len + 2.0, 7.85, 8.15, 2.6, 0, 'wvbRoof');
    slab(ts, 0, 2.6, 4.1, 4.3, 1.3, 0, 'wvbRoof');
    for (const u of [7.0, 9.0, 11.0]) { const [x, z] = K.at(tw, u, 1.2); B.box(0.4, 0.05, 0.4, x, 7.8, z, tw.angle, 'lamp'); }
    // signage: white "B" beside the door, address plaque "460 Parker Street Rear"
    { const [x, z] = K.at(tw, 10.35, 0.03); B.sign('B', { x, z, y: 2.6, rotY: tw.angle, h: 0.55, style: 'white' }); }
    { const [x, z] = K.at(tw, 7.2, 0.03); B.sign('460 Parker Street Rear', { x, z, y: 2.3, rotY: tw.angle, h: 0.16, style: 'white' }); }
    ctx.colliders.addPolygon(TW, 0, T_TOP);
  }

  // ================================================================ ROOF
  B.flat(P, ROOF, 'wvbRoof');
  // brown mansard: base ring 22.3 (ZT offset ~0.8 m outward) -> 25.5 inner roof
  {
    const top0 = K.orientCW(ZT); let top = K.offsetPoly(top0, -1.0);
    const ar = (p) => Math.abs(p.reduce((s, q, i) => s + q[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * q[1], 0));
    if (ar(top) > ar(top0)) top = K.offsetPoly(top0, 1.0);
    const base = K.offsetPoly(top, 0.45);
    // offsetPoly orientation: make sure base is the larger ring
    const area = (p) => p.reduce((s, q, i) => s + q[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * q[1], 0);
    const bse = Math.abs(area(base)) > Math.abs(area(top)) ? base : K.offsetPoly(top, -0.45);
    const pos = [], n = top.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a0 = bse[i], b0 = bse[j], a1 = top[i], b1 = top[j];
      pos.push(a0[0], ROOF, a0[1], b0[0], ROOF, b0[1], b1[0], RIDGE, b1[1], a0[0], ROOF, a0[1], b1[0], RIDGE, b1[1], a1[0], RIDGE, a1[1]);
    }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    // flip faces whose normal points down / inward
    const nrm = g.attributes.normal; let down = 0; for (let i = 0; i < nrm.count; i++) if (nrm.getY(i) < 0) down++;
    if (down > nrm.count / 2) { for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) { const t = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = t; }
      g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); }
    const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push(pos[i], pos[i + 1]); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    B.add('wvbCap', g);
    B.flat(top, RIDGE, 'wvbRoof');
  }
  // mech penthouse (BPDA 28.3, Esri louvred screen) + roof units (BPDA 23.9 / 25.3 / 26.1 / 27.7 / 28.1)
  {
    const r = Math.atan2(20.8, 38.2);  // along the north face
    // NW penthouse: light louvred screen enclosure ~10 x 8 m (ortho x -254..-242.5, z 226..235) around a core box (BPDA 28.3)
    {
      const c = [-248.3, 230.6], ax = [Math.cos(r), Math.sin(r)], az = [-Math.sin(r), Math.cos(r)];
      const q = (u, v) => [c[0] + ax[0] * u + az[0] * v, c[1] + ax[1] * u + az[1] * v];
      const ring = K.orientCW([q(-5, -3.6), q(5, -3.6), q(5, 3.6), q(-5, 3.6)]);
      for (const e of K.edges(ring)) B.grid(e, { u0: 0, u1: e.len, y0: ROOF, y1: ROOF + 2.6, cols: Math.max(1, Math.round(e.len / 1.6)), rows: 1, cell: cScreen, off: 0 });
      B.flat(ring, ROOF + 0.4, 'wvbRoof');
      B.roofUnits([[c[0], c[1], 3.4, 3.4, 6.0, r]], ROOF, 'wvbUnit');
      B.roofUnits([[q(-2.6, 1.2)[0], q(-2.6, 1.2)[1], 2.6, 2.2, 1.6, r], [q(2.8, 1.0)[0], q(2.8, 1.0)[1], 2.4, 3.0, 1.8, r]], ROOF, 'mech');
    }
    // light units along the north arm + centre / south (BPDA ortho white boxes; BPDA 23.9 / 25.3 / 26.1 / 27.7 / 28.1)
    B.roofUnits([[-234.5, 233.9, 5.0, 3.4, 2.9, -r], [-228.6, 235.8, 5.2, 3.4, 1.5, -r]], ROOF, 'wvbUnit');
    B.roofUnits([[-240.3, 243.6, 8.0, 2.8, 0.7, -r], [-238.0, 250.2, 3.6, 3.4, 2.6, 0.4], [-244.0, 259.0, 4.8, 4.6, 2.2, 0.5]], RIDGE, 'wvbUnit');
    B.roofUnits([[-242.0, 241.0, 1.2, 1.2, 0.9, 0], [-236.0, 246.5, 1.0, 1.0, 0.8, 0], [-247.5, 252.0, 1.6, 1.2, 1.0, 0.5]], RIDGE, 'mech');
    // light paver walkways (Esri / ortho white lines): penthouse -> centre -> NE, centre -> S tower
    const walk = (a, b, y) => { const e = K.edge(a, b); const p0 = K.at(e, 0, 0.45), p1 = K.at(e, e.len, 0.45), p2 = K.at(e, e.len, -0.45), p3 = K.at(e, 0, -0.45); B.flat(K.orientCW([p0, p1, p2, p3]), y, 'wvbTrim'); };
    walk([-243.0, 235.5], [-241.5, 239.0], ROOF + 0.03);
    walk([-241.0, 240.5], [-238.5, 247.5], RIDGE + 0.03); walk([-238.5, 247.5], [-226.5, 240.5], RIDGE + 0.03); walk([-238.5, 247.5], [-245.5, 262.0], RIDGE + 0.03);
  }
  // NE-end rooftop screen 22.3 -> 25.5 (light box in Esri; BPDA 25.3)
  {
    const ring = K.orientCW(NE_SCREEN);
    for (const e of K.edges(ring)) B.grid(e, { u0: 0, u1: e.len, y0: ROOF, y1: RIDGE, cols: Math.max(1, Math.round(e.len / 1.6)), rows: 1, cell: cScreen, off: 0 });
    B.flat(ring, ROOF + 1.2, 'mech');
  }

  ctx.colliders.addPolygon(P, 0, EAVE);

  const res = B.flush();
  K.label({ name: 'West Village B', zh: '西村B楼', poly: P, teleport: { x: -287.0, z: 276.0, yaw: 298 } });
  console.log('[b/westvillage/west-village-b]', 'draw calls', res.drawCalls, 'tris', Math.round(res.tris));
}
