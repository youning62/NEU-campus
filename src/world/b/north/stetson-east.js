// Stetson East (斯泰森东楼) — NEU residence hall, 10 Forsyth St / Hemenway St. 1960s modernist H-plan:
// two 5-storey painted-white-brick wings (full-height white piers + recessed dark window strips) joined by a
// low dining connector (The Eatery at Stetson East) with five pitched glass skylight ridges; Hemenway fence and the
// north (Hemenway) court landscape (drop-off loop, curbs, shrub beds, lawn — no trees).
// Spec: research/buildings/stetson-east/spec.md (+ facade-*.json). Massing: BPDA BOS-IR2H6-GATAL-CZVEI.
import { THREE, M, Batch, Frame, glassCell, wallWithOpenings, stoop, railing, flatRoof, roofBox, lamp, label, collide, Signs, finish, osm } from './_kit/index.js';

export const meta = {
  name: 'Stetson East', zh: '斯泰森东楼', region: 'north',
  sources: [
    'bpda:BOS-IR2H6-GATAL-CZVEI',
    'mapillary:2008689136469144', 'mapillary:795628900098914', 'mapillary:1660391755868144', 'mapillary:1187126350541681',
    'mapillary:1635230717752894', 'mapillary:1130083589873861', 'mapillary:1480276990704747', 'mapillary:1131404775817620',
    'mapillary:1812654729777618',
  ],
};
export const replaces = ['w152566866'];
export const claimsPois = ['The Eatery at Stetson East'];
// north court: the OSM drop-off loop and the entrance steps are redrawn here (with curbs / paved walk)
export const hidesRoads = [{ near: [-105.8, -211.2], r: 2 }, { near: [-97.1, -202.1], r: 2 },
  // south (Eatery) court: legacy straight footway to the Eatery (its quad-side stub is redrawn unchanged up to the
  // court line as the asphalt drive seen in f4, so nothing disappears before the speare-stetson-quad item takes over)
  { near: [-54.8, -124.1], r: 2 }];

// ---------------------------------------------------------------------------------------------- measurements
const WALL = '#d3d0c8';        // painted white brick (overcast #767474, shade-corrected)
const STRIP = '#2b2d2f';       // dark charcoal spandrels: each strip reads as one continuous dark band
const WFRAME = '#1c1d1e';      // thin dark window frames
const COPING = '#2a2826';
const ROOF = '#a9a6a0';
let FLOORS = [0, 3.3, 6.2, 9.1, 12.0];   // floor levels (m); roof 15.2, parapet top 16.0 (BPDA 15.5/16.0)
let ROOF_Y = 15.2, TOP = 16.0, STRIP_TOP = 14.5;   // west wing; east wing is 0.6 m lower (BPDA 16.0 vs 15.4)
const COP_H = 0.22;
const PITCH = 3.5, STRIP_W = 2.1, RECESS = 0.35;
const CONN_H = 6.4, MON_TOP = 8.5;

// footprint corners (OSM w152566866)
const W_NW = [-120.7, -186.6], W_SW = [-86.9, -123.9], W_SE = [-70.9, -132.5], W_NE = [-105.0, -195.1];
const E_SW = [-58.6, -156.6], E_SE = [-41.8, -165.6], E_NE = [-71.3, -220.3], E_NW = [-88.2, -211.2];
const C_SW = [-86.6, -161.4], C_SE = [-66.9, -172.1], C_NE = [-80.5, -196.9], C_NW = [-100.3, -186.2];

let _seed = 12345;
const rnd = () => ((_seed = (_seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

/** glass pane using a cropped part of the shared atlas cell (avoids the atlas' light curtain/blind edges, which read
 *  as white frame rings at this distance); night lighting still follows the cell's lit state. */
function glass(B, F, u0, u1, y0, y1, w, style = 'fixed', variant) {
  const c = glassCell(style, variant ?? Math.floor(rnd() * 8)), cw = c[2] - c[0], ch = c[3] - c[1];
  const vr = style === 'store' ? [0.5, 0.95] : [0.03, 0.28];
  const a = c[0] + cw * 0.25, b = c[0] + cw * 0.75, v0 = c[1] + ch * vr[0], v1 = c[1] + ch * vr[1];
  B.quad(M.glass, '#fff', F, [[u0, y0, w], [u1, y0, w], [u1, y1, w], [u0, y1, w]], [[a, v0], [b, v0], [b, v1], [a, v1]]);
}

/** dark window (1–2 lights, thin dark frame) set into a strip recess, nearly flush with the spandrel */
function stripWindow(B, F, u0, u1, y, h, w, ac) {
  const lights = u1 - u0 > 1.6 ? 2 : 1, t = 0.04;
  glass(B, F, u0, u1, y, y + h, w, 'fixed');
  const fw = w + 0.025;
  B.box(M.smooth, WFRAME, F, u0, u1, y, y + t, w, fw, 'ft');
  B.box(M.smooth, WFRAME, F, u0, u1, y + h - t, y + h, w, fw, 'fd');
  B.box(M.smooth, WFRAME, F, u0, u0 + t, y, y + h, w, fw, 'fr');
  B.box(M.smooth, WFRAME, F, u1 - t, u1, y, y + h, w, fw, 'fl');
  if (lights > 1) { const m = (u0 + u1) / 2; B.box(M.smooth, WFRAME, F, m - 0.025, m + 0.025, y, y + h, w, fw, 'flr'); }
  if (ac) { const c = (u0 + u1) / 2 + (rnd() < 0.5 ? -0.45 : 0.45); B.box(M.smooth, '#c9c6bd', F, c - 0.33, c + 0.33, y + 0.05, y + 0.45, w - 0.1, w + 0.12); }
}

/** fill a recessed strip: dark back panel + windows per floor (skip floors below yMin) */
function fillStrip(B, F, u0, u1, yMin, yTop, depth, { acRate = 0.08 } = {}) {
  const w = -depth;
  B.quad(M.dark, STRIP, F, [[u0, yMin, w - 0.01], [u1, yMin, w - 0.01], [u1, yTop, w - 0.01], [u0, yTop, w - 0.01]]);
  for (const f of FLOORS) {
    const sill = f + (f === 0 ? 0.9 : 0.75), h = 1.6;
    if (sill < yMin + 0.1 || sill + h > yTop) continue;
    stripWindow(B, F, u0 + 0.1, u1 - 0.1, sill, h, w + 0.005, f > 0 && rnd() < acRate);
  }
}

/** parapet inner face + dark coping along a face */
function topOf(B, F, u0 = 0, u1 = F.len) {
  B.quad(M.brick, WALL, F, [[u1, ROOF_Y, -0.3], [u0, ROOF_Y, -0.3], [u0, TOP - COP_H, -0.3], [u1, TOP - COP_H, -0.3]]);
  B.box(M.metal, COPING, F, u0, u1, TOP - COP_H, TOP, -0.34, 0.05, 'ftd');
}

/** long wing face: blank end zones, then n strips (2.1 m) separated by white piers (1.4 m), pitch 3.5 m.
 *  hide: [u0, u1, y] range covered by the connector up to y; party: [u0, u1] party wall (inset, no strips). */
function longFace(B, F, n, { hide, party } = {}) {
  const L = F.len, E = (L - (n * PITCH - (PITCH - STRIP_W))) / 2;
  const ops = [];
  for (let k = 0; k < n; k++) {
    const s0 = E + k * PITCH, s1 = s0 + STRIP_W;
    if (party && s1 > party[0] && s0 < party[1]) continue;
    const y0 = hide && s1 > hide[0] && s0 < hide[1] ? hide[2] : 0;
    ops.push({ u0: s0, u1: s1, y0, y1: STRIP_TOP, depth: RECESS, noSill: y0 === 0 });
    fillStrip(B, F, s0, s1, y0, STRIP_TOP, RECESS);
  }
  const runs = party ? [[0, party[0]], [party[1], L]] : [[0, L]];
  for (const [a, b] of runs) wallWithOpenings(B, F, a, b, 0, TOP - COP_H, ops, { mat: M.brick, color: WALL, depth: RECESS });
  if (party) B.quad(M.brick, WALL, F, [[party[0], 0, -0.1], [party[1], 0, -0.1], [party[1], TOP - COP_H, -0.1], [party[0], TOP - COP_H, -0.1]]);
  topOf(B, F);
}

/** end wall: blank white with recessed dark strips [[u0, w], ...] */
function endFace(B, F, strips, { door } = {}) {
  const ops = [];
  strips.forEach(([u0, w], i) => {
    ops.push({ u0, u1: u0 + w, y0: 0, y1: STRIP_TOP - 0.1, depth: 0.15, noSill: true });
    fillStrip(B, F, u0, u0 + w, door === i ? 2.4 : 0, STRIP_TOP - 0.1, 0.15, { acRate: 0 });
    if (door === i) {   // dark glass exit door at the foot of the strip
      glass(B, F, u0 + 0.25, u0 + w - 0.25, 0.15, 2.35, -0.14, 'door');
      B.quad(M.dark, STRIP, F, [[u0, 0, -0.16], [u0 + w, 0, -0.16], [u0 + w, 2.4, -0.16], [u0, 2.4, -0.16]]);
    }
  });
  wallWithOpenings(B, F, 0, F.len, 0, TOP - COP_H, ops, { mat: M.brick, color: WALL, depth: 0.15 });
  topOf(B, F);
}

/** connector curtain face: posts at us, beam, fascia, glass bays (lower glass lights up at night) */
function connFace(B, F, us, { frame, beamY, fascia0, door, doorW = 2.4, plinthTop = 0, low = 'store', pw = 0.35 }) {
  for (let i = 0; i < us.length - 1; i++) {
    const a = us[i] + pw / 2, b = us[i + 1] - pw / 2;
    // lower glass (door bay handled separately)
    if (door != null && door > a && door < b) {
      const d0 = door - doorW / 2, d1 = door + doorW / 2;
      if (d0 > a) glass(B, F, a, d0, plinthTop, beamY, -0.08, low);
      if (b > d1) glass(B, F, d1, b, plinthTop, beamY, -0.08, low);
      glass(B, F, d0, door - 0.03, plinthTop, plinthTop + 2.5, -0.25, 'door');
      glass(B, F, door + 0.03, d1, plinthTop, plinthTop + 2.5, -0.25, 'door');
      glass(B, F, d0, d1, plinthTop + 2.6, beamY, -0.08, 'fixed');
      B.box(M.metal, frame, F, d0 - 0.06, d1 + 0.06, plinthTop + 2.5, plinthTop + 2.6, -0.25, 0.0);
      for (const s of [d0, d1]) B.box(M.metal, frame, F, s - 0.06, s + 0.06, plinthTop, plinthTop + 2.6, -0.25, 0.0, 'flr');
    } else glass(B, F, a, b, plinthTop, beamY, -0.08, low);
    glass(B, F, a, b, beamY + 0.4, fascia0, -0.08, 'fixed');
    // mullion splitting each bay
    const m = (a + b) / 2;
    B.box(M.metal, frame, F, m - 0.05, m + 0.05, plinthTop, fascia0, -0.08, 0.02, 'flr');
  }
  if (plinthTop > 0) B.box(M.stone, frame, F, us[0], us[us.length - 1], 0, plinthTop, -0.08, 0.05, 'ft');
  for (const u of us) B.box(M.stone, frame, F, Math.max(0, u - pw / 2), Math.min(F.len, u + pw / 2), 0, CONN_H, -0.08, 0.3, 'flr');
  B.box(M.stone, frame, F, 0, F.len, beamY, beamY + 0.4, -0.08, 0.25, 'ftd');
  B.box(M.stone, frame, F, 0, F.len, fascia0, CONN_H, -0.08, 0.32, 'ftd');
}

// ------------------------------------------------------------------------------------------------- site helpers
/** offset an open polyline by d (left of travel direction = +d) */
function offsetLine(pts, d) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    return [p[0] - (dz / L) * d, p[1] + (dx / L) * d];
  });
}
/** flat ribbon (road / walk) along a polyline, width w at height y */
function ribbon(B, mat, color, pts, w, y) {
  const L = offsetLine(pts, w / 2), R = offsetLine(pts, -w / 2);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = [L[i][0], y, L[i][1]], b = [R[i][0], y, R[i][1]], c = [R[i + 1][0], y, R[i + 1][1]], d = [L[i + 1][0], y, L[i + 1][1]];
    B.wquad(mat, color, a, d, c, b);   // CCW from above
  }
}
/** granite curb along a polyline (top at y0 + h) */
function curb(B, pts, { y0 = 0.02, h = 0.13, t = 0.15, color = '#a9a49b' } = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    const F = new Frame(pts[i], pts[i + 1]);
    if (F.len < 0.05) continue;
    B.box(M.stone, color, F, 0, F.len, y0, y0 + h, -t / 2, t / 2, 'ftb');
  }
}
/** polygon fill at height y (top face) */
function fill(B, mat, color, poly, y) {
  const v = poly.map(([x, z]) => new THREE.Vector2(x, z));
  if (THREE.ShapeUtils.isClockWise(v)) v.reverse();
  for (const t of THREE.ShapeUtils.triangulateShape(v, [])) {
    const p = [t[0], t[2], t[1]].map((k) => [v[k].x, y, v[k].y]);
    B.tri(mat, color, p[0], p[1], p[2]);
  }
}
const _shrub = new THREE.IcosahedronGeometry(1, 0);
function shrub(B, x, z, r, color) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, r * 0.55, z), new THREE.Quaternion(), new THREE.Vector3(r, r * 0.7, r));
  B.geom(M.dark, color, _shrub, m);
}
/** bed of shrubs between u0..u1, w0..w1 of a frame (mulch + staggered shrubs) */
function bed(B, F, u0, u1, w0, w1) {
  const p = [F.xz(u0, w0), F.xz(u1, w0), F.xz(u1, w1), F.xz(u0, w1)];
  fill(B, M.dark, '#4a3b2e', p, 0.045);
  curb(B, [...p, p[0]], { y0: 0, h: 0.12, t: 0.12, color: '#b8b3aa' });
  const greens = ['#3f5a34', '#4b6a3a', '#5a5f33', '#36502f', '#6a3f35'];
  for (let u = u0 + 0.7; u < u1 - 0.4; u += 1.1 + rnd() * 0.5) {
    const w = w0 + (w1 - w0) * (0.3 + rnd() * 0.4), r = 0.45 + rnd() * 0.35;
    const [x, z] = F.xz(u, w);
    shrub(B, x, z, r, greens[Math.floor(rnd() * greens.length)]);
  }
}
/** black iron picket fence on a white concrete base along a polyline */
function fence(B, ctx, pts) {
  for (let i = 0; i < pts.length - 1; i++) {
    const F = new Frame(pts[i], pts[i + 1]);
    B.box(M.stone, '#d6d2c8', F, 0, F.len, 0, 0.35, -0.15, 0.15, 'ftblr');
    railing(B, F, 0.05, F.len - 0.05, 0.35, { w: 0, h: 1.15, step: 0.14 });
  }
  ctx.colliders.addPolyline(pts, 0, 1.5);
}
/** intersection of lines p+t*r and q+u*s */
function meet(p, r, q, s2) {
  const cr = r[0] * s2[1] - r[1] * s2[0], t = ((q[0] - p[0]) * s2[1] - (q[1] - p[1]) * s2[0]) / cr;
  return [p[0] + r[0] * t, p[1] + r[1] * t];
}

export async function build(ctx) {
  const b = osm(ctx, 'w152566866');
  if (!b) return;
  _seed = 12345;
  ROOF_Y = 15.2; TOP = 16.0; STRIP_TOP = 14.5; FLOORS = [0, 3.3, 6.2, 9.1, 12.0];
  const B = new Batch();
  // Bs: site / landscape / signs / lamps (kept from JS in the Blender source, see research/buildings/stetson-east/facades.py);
  // B: the building itself (replaced by the Blender facades when the GLB exists)
  const Bs = new Batch();
  const S = new Signs(1024, 512);

  // ------------------------------------------------------------------------------------------- west wing
  const w0 = new Frame(W_NE, W_NW), w1 = new Frame(W_NW, W_SW), w2 = new Frame(W_SW, W_SE), w3 = new Frame(W_SE, W_NE);
  endFace(B, w0, [[4.2, 2.1], [8.2, 1.5], [11.0, 2.1]], { door: 2 });            // Hemenway end (f0 rect)
  longFace(B, w1, 19, { party: [35.4, 56.2] });                                   // Stetson West party wall
  endFace(B, w2, [[4.96, 2.1], [8.4, 1.5], [11.9, 2.1]]);                         // Speare Pl end
  const cw0 = Math.hypot(C_SW[0] - W_SE[0], C_SW[1] - W_SE[1]), cw1 = Math.hypot(C_NW[0] - W_SE[0], C_NW[1] - W_SE[1]);
  longFace(B, w3, 19, { hide: [cw0, cw1, CONN_H] });
  // building name: three short lines of small dark metal letters, left-aligned ~1 m from the NE corner (f0/f9_0;
  // illegible in the refs — line lengths 7/4/4 chars → "STETSON / HALL / EAST")
  const font = '600 56px Helvetica, Arial, sans-serif';
  ['STETSON', 'HALL', 'EAST'].forEach((t, i) => {
    const r = S.text(t, { font, fg: '#34312e', h: 64, pad: 4 });
    const hm = 0.11, wm = hm * r.aspect;
    S.quad(Bs, w0, 1.0 + wm / 2, 2.55 - i * 0.16, hm, r, { w: 0.02 });
  });
  for (const u of [3.4, 10.3, 13.7]) lamp(Bs, w0, u, 2.8, { s: 0.6 });
  // red NEU "N" banner on a black bracket at the NE corner (f0, f9_0), hanging just past the corner
  const nb = S.draw(160, 240, (g, x, y) => {
    g.fillStyle = '#c8102e'; g.fillRect(x, y, 160, 240);
    g.font = '700 190px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 6; g.strokeStyle = '#ffffff'; g.fillStyle = '#e9d9d9';
    g.fillText('N', x + 80, y + 128); g.strokeText('N', x + 80, y + 128);
  });
  S.quad(Bs, w0, -0.75, 5.0, 1.8, nb, { w: 0.42, wm: 1.2 });
  const w0r = new Frame(W_NW, W_NE);                                    // back side (seen from the court)
  S.quad(Bs, w0r, w0.len + 0.75, 5.0, 1.8, nb, { w: -0.40, wm: 1.2 });
  Bs.box(M.metal, COPING, w0, -1.45, 0.05, 6.8, 6.86, 0.38, 0.44);        // bracket arm
  Bs.box(M.metal, COPING, w0, -0.05, 0.05, 6.6, 7.0, 0, 0.44);            // wall plate
  const westPoly = [W_NE, W_NW, W_SW, W_SE];
  flatRoof(B, westPoly, ROOF_Y, { color: ROOF });

  // ------------------------------------------------------------------------------------------- east wing
  ROOF_Y = 14.6; TOP = 15.4; STRIP_TOP = 14.1; FLOORS = [0, 3.2, 6.0, 8.8, 11.6];
  const e6 = new Frame(E_SW, E_SE), e7 = new Frame(E_SE, E_NE), e8 = new Frame(E_NE, E_NW), e9 = new Frame(E_NW, E_SW);
  endFace(B, e6, [[4.9, 2.3], [8.6, 2.3]]);                                       // Speare Pl end (f6 frontal)
  longFace(B, e7, 16);                                                            // parking-lot face (unseen; copied rhythm)
  endFace(B, e8, [[8.3, 2.3], [12.0, 2.3]]);                                      // Hemenway-side end
  const ce0 = Math.hypot(C_NE[0] - E_NW[0], C_NE[1] - E_NW[1]), ce1 = Math.hypot(C_SE[0] - E_NW[0], C_SE[1] - E_NW[1]);
  longFace(B, e9, 16, { hide: [ce0, ce1, CONN_H] });
  const eastPoly = [E_SW, E_SE, E_NE, E_NW];
  flatRoof(B, eastPoly, ROOF_Y, { color: ROOF });

  // rooftop bulkheads (BPDA 17.2–17.9 m), long axis along the wings
  const rot = -Math.atan2(w3.tz, w3.tx);
  roofBox(B, -107.9, -179.1, 15.2, 11.7, 4.7, 2.7, { rot, mat: M.brick, color: WALL });
  roofBox(B, -85.9, -137.7, 15.2, 12.1, 4.7, 2.6, { rot, mat: M.brick, color: WALL });
  roofBox(B, -72.8, -201.6, 14.6, 15.7, 5.0, 2.6, { rot, mat: M.brick, color: WALL });

  // ------------------------------------------------------------------------------------------- connector
  const cs = new Frame(C_SW, C_SE), cn = new Frame(C_NE, C_NW);
  // north face (Hemenway court): light concrete frame, 5 bays aligned with the skylight ridges, stair in the
  // middle bay (OSM steps way meets the face at u ≈ 12.5)
  const nUs = [0, 1, 2, 3, 4, 5].map((i) => (cn.len * i) / 5);
  const stairU = (nUs[2] + nUs[3]) / 2;
  connFace(B, cn, nUs, { frame: '#bdb9b0', beamY: 3.9, fascia0: 5.7, door: stairU, doorW: 1.9, plinthTop: 1.2, low: 'fixed', pw: 0.26 });
  stoop(Bs, cn, stairU, { y0: 0, top: 1.2, wb: 2.6, land: 1.2, mat: M.stone, color: '#b9b5ac', rail: '#e8e6e0', ctx });
  // south face (Speare Pl garden court): dark bronze frame, The Eatery entrance
  const sUs = [0, 1, 2, 3, 4].map((i) => (cs.len * i) / 4);
  const doorU = 15.5;
  connFace(B, cs, sUs, { frame: '#3a2f28', beamY: 4.0, fascia0: 5.7, door: doorU, doorW: 2.4 });
  const eat = S.draw(420, 120, (g, x, y) => {
    g.fillStyle = '#c8102e'; g.fillRect(x, y, 420, 120);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 54px Helvetica, Arial, sans-serif'; g.fillText('THE EATERY', x + 210, y + 46);
    g.font = '400 28px Helvetica, Arial, sans-serif'; g.fillText('at Stetson East', x + 210, y + 94);
  });
  S.quad(Bs, cs, doorU, 2.9, 0.8, eat, { w: 0.06 });
  for (const s of [-1, 1]) lamp(Bs, cs, doorU + s * 1.6, 2.3, { s: 0.7 });
  // roof + 5 pitched glass skylight ridges (aerial: row of ridges across the link; BPDA 8.5 peaks / 7.5 valleys),
  // ridge lines parallel to the wings, 17 m long from the north face; metal upstands, ridge caps and gable ends.
  flatRoof(B, [C_SW, C_SE, C_NE, C_NW], CONN_H, { color: '#6e6c67' });
  const RL = 17, UP = 7.0;
  const gc = glassCell('fixed', 3), gUV = (cw, ch) => [[gc[0] + cw * 0.25, gc[1] + ch * 0.03], [gc[0] + cw * 0.75, gc[1] + ch * 0.03], [gc[0] + cw * 0.75, gc[1] + ch * 0.32], [gc[0] + cw * 0.25, gc[1] + ch * 0.32]];
  const uvG = gUV(gc[2] - gc[0], gc[3] - gc[1]);
  for (let k = 0; k < 5; k++) {
    const uc = (nUs[k] + nUs[k + 1]) / 2, hw = 1.9;
    // upstand curb (metal) all round
    B.box(M.metal, COPING, cn, uc - hw, uc + hw, CONN_H, UP, -RL, 0.3, 'fblrt');
    // two glazed slopes (left slope faces -u/up, right slope faces +u/up)
    const P = (u, y, w) => cn.p(u, y, w);
    B.wquad(M.glass, '#fff', P(uc - hw, UP, 0.3), P(uc - hw, UP, -RL), P(uc, MON_TOP, -RL), P(uc, MON_TOP, 0.3), uvG);
    B.wquad(M.glass, '#fff', P(uc + hw, UP, -RL), P(uc + hw, UP, 0.3), P(uc, MON_TOP, 0.3), P(uc, MON_TOP, -RL), uvG);
    // glazing bars across the slopes + ridge cap
    for (let w = 0.3; w > -RL; w -= 2.1) for (const sg of [-1, 1]) B.wquad(M.metal, COPING, P(uc + sg * hw, UP + 0.02, w), P(uc, MON_TOP + 0.02, w), P(uc, MON_TOP + 0.02, w - 0.08), P(uc + sg * hw, UP + 0.02, w - 0.08));
    B.box(M.metal, COPING, cn, uc - 0.08, uc + 0.08, MON_TOP - 0.02, MON_TOP + 0.08, -RL, 0.3, 'tlrf');
    // gable ends (north: glazed triangle with metal edge; south: metal)
    B.tri(M.glass, '#fff', P(uc - hw, UP, 0.3), P(uc + hw, UP, 0.3), P(uc, MON_TOP, 0.3), [uvG[0], uvG[1], uvG[2]]);
    B.tri(M.metal, COPING, P(uc + hw, UP, -RL), P(uc - hw, UP, -RL), P(uc, MON_TOP, -RL));
  }

  // ------------------------------------------------------------------------------------------- Hemenway fence
  // lot line = east edge of the Hemenway St sidewalk (OSM footway, 2.5 m) + 0.3 m; the fence turns along the
  // west wing's end 2.6 m off the wall (f0) and stops at the court; the court opening (drop-off loop) stays open.
  const swk = [[-137.1, -163.0], [-123.6, -192.1], [-112.8, -214.0]];
  const lot = offsetLine(swk, 1.55);                          // +d = left of travel (north-going) = east side
  const e0dir = [w0.tx, w0.tz], e0p = w0.xz(0, 2.6);
  const ldir = [lot[2][0] - lot[1][0], lot[2][1] - lot[1][1]];
  const corner = meet(e0p, e0dir, lot[1], ldir);
  const lotS = [lot[0][0] + (lot[1][0] - lot[0][0]) * 0.3, lot[0][1] + (lot[1][1] - lot[0][1]) * 0.3];
  fence(Bs, ctx, [lotS, corner, w0.xz(-3.5, 2.6)]);
  // (no fence along the east wing's Hemenway-side end: the OSM drive runs within ~2.5 m of that wall)

  // ------------------------------------------------------------------------------------------- north court
  // drop-off loop (OSM service way, asphalt 5 m) with granite curbs, round planted island, paved walk from the
  // loop to the connector stair, shrub beds along the court walls, lawn. No trees (site trees are not modelled).
  const loop = [[-112.8, -214.0], [-105.8, -211.2], [-105.3, -207.3], [-104.0, -204.7], [-101.1, -202.2], [-97.1, -202.1], [-94.4, -203.8], [-93.0, -206.8], [-92.8, -210.7], [-87.4, -214.3]];
  const court = [W_NE, C_NW, C_NE, E_NW, w0.xz(-3.5, 2.6)];
  fill(Bs, M.dark, '#5d7344', court, 0.012);
  ribbon(Bs, M.roof, '#3a3a3c', loop, 5.0, 0.03);
  curb(Bs, offsetLine(loop, 2.55)); curb(Bs, offsetLine(loop, -2.55).slice(1, -1));
  // island: round bed with low shrubs
  const isl = Array.from({ length: 12 }, (_, i) => [-99.0 + 1.8 * Math.cos(i * Math.PI / 6), -207.2 + 1.8 * Math.sin(i * Math.PI / 6)]);
  fill(Bs, M.dark, '#4a3b2e', isl, 0.05);
  curb(Bs, [...isl, isl[0]], { y0: 0, h: 0.15, t: 0.15 });
  for (let i = 0; i < 5; i++) shrub(Bs, -99.0 + Math.cos(i * 1.26) * 0.9, -207.2 + Math.sin(i * 1.26) * 0.9, 0.45 + rnd() * 0.2, '#46623a');
  // paved walk: stair foot -> loop
  const sf = cn.xz(stairU, 1.2 + 7 * 0.3), lp = [-97.6, -199.7];
  ribbon(Bs, M.stone, '#c4beb2', [sf, lp], 2.6, 0.04);
  // shrub beds against the court walls (both sides of the stair on the connector face)
  const w11 = new Frame(C_NW, W_NE), e9n = new Frame(E_NW, C_NE);
  bed(Bs, w11, 0.6, w11.len - 0.4, 0.2, 2.0);
  bed(Bs, e9n, 3.0, e9n.len - 0.6, 0.2, 2.0);
  bed(Bs, cn, 0.6, stairU - 2.0, 0.4, 2.2);
  bed(Bs, cn, stairU + 2.0, cn.len - 0.6, 0.4, 2.2);

  // ------------------------------------------------------------------------------------------- south court
  // Eatery court between the wings, open to the Speare quad; boundary = straight line W_SE–E_SW across the wing ends.
  // Ortho + f4/f5: curving 5 m asphalt drive entering from the quad near the west wing, running up the court to a
  // teardrop loop around a round planted island in front of the Eatery glazing; granite curbs; shrub beds along both
  // wings and the Eatery face; lawn; concrete apron at the Eatery doors. No trees.
  const Fw = new Frame(W_SE, C_SW);                        // u: court line (0) -> Eatery face (32.9); w: into court
  const P = (u, w) => Fw.xz(u, w);
  const southCourt = [W_SE, C_SW, C_SE, E_SW];
  fill(Bs, M.dark, '#5d7344', southCourt, 0.012);
  const LC = [25.0, 11.5], LR = 4.0;                       // loop centre / centreline radius (u, w)
  const circ = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return P(LC[0] + r * Math.cos(a), LC[1] + r * Math.sin(a)); });
  const stem = [P(6.0, 8.8), P(9.0, 7.6), P(14.0, 7.3), P(20.5, 7.5), P(25.0, 7.5)];
  ribbon(Bs, M.roof, '#3a3a3c', [...stem, ...circ(LR, -90, 250, 34).slice(1)], 5.0, 0.03);
  curb(Bs, offsetLine(stem.slice(0, 4), 2.55)); curb(Bs, offsetLine(stem.slice(0, 4), -2.55));
  curb(Bs, circ(LR + 2.55, -62, 238, 30));                  // outer edge of the loop (gap where the stem joins)
  const isl2 = circ(2.0, 0, 360, 14);
  fill(Bs, M.dark, '#4a3b2e', isl2, 0.05);
  curb(Bs, isl2, { y0: 0, h: 0.15, t: 0.15 });
  for (let i = 0; i < 6; i++) { const [x, z] = P(LC[0] + Math.cos(i * 1.05) * 1.0, LC[1] + Math.sin(i * 1.05) * 1.0); shrub(Bs, x, z, 0.5 + rnd() * 0.25, '#46623a'); }
  // concrete apron from the loop to the Eatery doors (door at w = doorU on the Eatery face u = 32.9)
  fill(Bs, M.stone, '#c4beb2', [P(30.6, doorU - 3), P(Fw.len, doorU - 3), P(Fw.len, doorU + 3), P(30.0, doorU + 3)], 0.04);
  // shrub beds: west wing (left in f4), east wing, Eatery face either side of the apron
  bed(Bs, Fw, 1.0, Fw.len - 1.0, 0.3, 3.6);
  const e5 = new Frame(C_SE, E_SW);
  bed(Bs, e5, 0.8, e5.len - 0.8, 0.3, 2.4);
  bed(Bs, cs, 4.2, doorU - 3.4, 0.4, 1.3);
  bed(Bs, cs, doorU + 3.4, cs.len - 0.6, 0.4, 1.3);

  // ------------------------------------------------------------------------------------------- colliders, labels
  collide(ctx, westPoly, 16.0);
  collide(ctx, eastPoly, TOP);
  collide(ctx, [C_SW, C_SE, C_NE, C_NW], MON_TOP);
  const view = cs.xz(doorU - 4, 11);
  label(ctx, { name: 'Stetson East', zh: '斯泰森东楼', poly: b.p, view, look: cs.xz(doorU - 2, 0) });
  const ep = cs.xz(doorU, 1.5), ev = cs.xz(doorU, 7);
  ctx.labels.add({ name: 'The Eatery at Stetson East', zh: '斯泰森东楼餐厅', x: ep[0], z: ep[1], kind: 'shop', radius: 8,
    teleport: { x: ev[0], z: ev[1], yaw: Math.atan2(-(ep[0] - ev[0]), -(ep[1] - ev[1])) } });

  finish(ctx, B, 'stetson-east');
  finish(ctx, Bs, 'stetson-east-site');
}
