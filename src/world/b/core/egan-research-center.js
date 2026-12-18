// Maureen and Richard J. Egan Engineering and Science Research Center (2001), 120 Forsyth St.
// White granite-aggregate precast panels (NOT brick), blue reflective glass in dark navy frames.
// Massing from BPDA BOS-VGVSI-F9V8E-FM5VY: 5-storey main bar (23.0 m) with a 4-storey NW strip (17.0 m, 5.4 m deep),
// a 2.4 m deep 16.6 m SE front with a 3-storey curtain wall + "NORTHEASTERN UNIVERSITY" band, a cooling-tower
// court (penthouse 24.75 m), the NE stair/core tower (25.2 m), the projecting NW entrance bay (columns,
// inscribed lintel, two-storey window) and the curved glass N corner facing the Snell plaza.
// The SW end is wrapped by the Raytheon Amphitheater rotunda (separate module, w29806482).
// Spec + references: research/buildings/egan-research-center/spec.md
import * as THREE from 'three';
import { Kit, nightLit, frame } from './_kit/index.js';
import { canvasTexture } from '../../../core/util.js';

export const meta = {
  name: 'Egan Research Center', zh: '伊根工程与科学研究中心', region: 'core',
  longName: 'Maureen and Richard J. Egan Engineering and Science Research Center',
  sources: [
    'bpda:BOS-VGVSI-F9V8E-FM5VY', 'osm:w88147649',
    'commons:File:Egan Research Center, Northeastern University.jpg',
    'commons:File:Ruggles station aerial view, December 2018.JPG',
    'commons:File:ISEC Bridge at Snell Library.jpg',
    'mapillary:771674846875401', 'mapillary:140248378083335', 'mapillary:137961461716416',
    'mapillary:774606943237807', 'mapillary:1110479628700072', 'mapillary:29113849734975849',
    'mapillary:1616264810181043',
    'aerial:BPDA 2023 orthophoto (PDDL)', 'aerial:Esri World Imagery (reference only)',
  ],
};
export const replaces = ['w88147649'];

// ---- local frame: u along the SE face (from the SW corner toward NE), v inward (toward NW) ----
const O = [10.9, 266.5];
const TU = [0.71565, -0.69846];
const TV = [-0.69852, -0.71559];
const L = (u, v) => [+(O[0] + TU[0] * u + TV[0] * v).toFixed(2), +(O[1] + TU[1] * u + TV[1] * v).toFixed(2)];

// ---- footprints (game metres; OSM w88147649 + BPDA roof prints) ----
const M1 = [32.4, 217.1], TW1 = [54.8, 205.2];
const ARC = [[54.8, 196.5], [55.7, 196.1], [56.7, 195.9], [57.7, 196.0], [58.6, 196.3], [59.4, 196.9], [60.3, 197.9]];
const MAIN = [M1, TW1, [61.6, 214.5], [65.6, 221.7], [48.9, 229.4], L(49.2, 0), L(49.2, 2.4), L(37.2, 2.4), L(37.2, 11.1),
  L(22.3, 11.1), L(22.3, 2.4), L(10, 2.4), L(10, 0), [10.9, 266.5], L(0, 20.4)];
const LOWSE = [L(10, 0), L(49.2, 0), L(49.2, 2.4), L(37.2, 2.4), L(37.2, 11.1), L(22.3, 11.1), L(22.3, 2.4), L(10, 2.4)];
const BAY = [[35.6, 204.1], [46.6, 198.1], [48.5, 201.6], [37.5, 207.6]];
const STRIP = [[-7.1, 247.9], [33.4, 208.5], [36.9, 206.5], [37.5, 207.6], [48.5, 201.6], [47.8, 200.4], ...ARC, [62.3, 201.3], TW1, M1, L(0, 20.4)];
const TOWER = [TW1, [62.3, 201.3], [67.8, 211.6], [61.6, 214.5]];
const COOL = [L(24.6, 0.9), L(31.4, 0.9), L(31.4, 7.4), L(24.6, 7.4)];

// ---- vertical structure (spec.md) ----
const G = 0.15;                          // grade / sidewalk
const FL = [0, 4.5, 8.4, 12.3, 16.2];    // floor levels G, 2, 3, 4, 5
const H_MAIN = 23.0, H_STRIP = 17.0, H_LOW = 16.6, H_BAY = 17.6, H_TOWER = 25.2, H_COOL = 24.75;

function pip(x, z, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  }
  return c;
}

// ---- private glass atlas: blue reflective glass in dark navy frames (the shared atlas has no such type) ----
// 512 x 512, 4 x 4 cells of 128: rows = type (lite, lite with transom, 3x2 ribbon unit, double door), cols = variant
// (0,1 lit at night / 2,3 dark at night; tones differ per variant).
const GT = { lite: 0, tran: 1, rib: 2, door: 3 };
let _glassMat = null;
function eganGlass() {
  if (_glassMat) return _glassMat;
  const S = 128, FR = '#1d2733';
  const panes = (t) => {
    if (t === 0) return [[0, 0, 1, 1]];
    if (t === 1) return [[0, 0, 1, 0.3], [0, 0.3, 1, 1]];
    if (t === 2) return [[0, 0, 1 / 3, 0.3], [1 / 3, 0, 2 / 3, 0.3], [2 / 3, 0, 1, 0.3], [0, 0.3, 1 / 3, 1], [1 / 3, 0.3, 2 / 3, 1], [2 / 3, 0.3, 1, 1]];
    return [[0, 0, 0.5, 0.22], [0.5, 0, 1, 0.22], [0, 0.22, 0.5, 1], [0.5, 0.22, 1, 1]];
  };
  const draw = (night) => (g) => {
    g.fillStyle = night ? '#000' : FR; g.fillRect(0, 0, 512, 512);
    let seed = 7;
    const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let t = 0; t < 4; t++) for (let vv = 0; vv < 4; vv++) {
      const x0 = vv * S, y0 = t * S, fw = t === 3 ? 7 : 5, mw = t === 3 ? 7 : 4;
      for (const [a, b, c, d] of panes(t)) {
        const px = x0 + fw + a * (S - 2 * fw) + (a > 0 ? mw / 2 : 0), py = y0 + fw + b * (S - 2 * fw) + (b > 0 ? mw / 2 : 0);
        const w = (c - a) * (S - 2 * fw) - (a > 0 ? mw / 2 : 0) - (c < 1 ? mw / 2 : 0);
        const h = (d - b) * (S - 2 * fw) - (b > 0 ? mw / 2 : 0) - (d < 1 ? mw / 2 : 0);
        if (night) {
          if (vv < 2) { const k = 0.55 + r() * 0.45; g.fillStyle = `rgb(${Math.round(255 * k)},${Math.round(216 * k)},${Math.round(156 * k)})`; }
          else g.fillStyle = '#000';
          if (t === 3) g.fillStyle = '#e8d2a0';
          g.fillRect(px, py, w, h);
          continue;
        }
        // reflective blue: sky gradient (lighter top) with a soft diagonal sheen; doors darker (interior)
        const tone = [1.0, 0.9, 0.82, 0.95][vv] * (t === 3 ? 0.72 : 1);
        const gr = g.createLinearGradient(px, py, px + w * 0.3, py + h);
        const col = (rr, gg, bb, k) => `rgb(${Math.round(rr * k)},${Math.round(gg * k)},${Math.round(bb * k)})`;
        gr.addColorStop(0, col(178, 206, 228, tone)); gr.addColorStop(0.55, col(112, 152, 188, tone)); gr.addColorStop(1, col(72, 108, 144, tone));
        g.fillStyle = gr; g.fillRect(px, py, w, h);
        g.fillStyle = 'rgba(255,255,255,0.07)'; g.beginPath(); g.moveTo(px + w * 0.15, py); g.lineTo(px + w * 0.45, py); g.lineTo(px + w * 0.1, py + h); g.lineTo(px, py + h); g.lineTo(px, py + h * 0.6); g.fill();
        if (t !== 3 && r() < 0.3) { g.fillStyle = 'rgba(215,215,205,0.28)'; g.fillRect(px, py, w, h * (0.15 + r() * 0.4)); }
      }
      if (t === 3 && !night) { g.fillStyle = '#b9bcbf'; g.fillRect(x0 + 18, y0 + 76, 36, 3); g.fillRect(x0 + 74, y0 + 76, 36, 3); }
    }
  };
  const map = canvasTexture(512, 512, draw(false), { anisotropy: 8 });
  const emissiveMap = canvasTexture(512, 512, draw(true));
  _glassMat = new THREE.MeshStandardMaterial({ name: 'egan-glass', map, emissiveMap, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.12, metalness: 0.35 });
  nightLit(_glassMat, 0.95, 0);
  return _glassMat;
}
function gUV(type, lit) {
  const t = GT[type], vv = (lit ? 0 : 2) + (Math.random() < 0.5 ? 0 : 1);
  const p = 0.003;
  return [vv / 4 + p, 1 - (t + 1) / 4 + p, (vv + 1) / 4 - p, 1 - t / 4 - p];
}

export async function build(ctx) {
  const K = new Kit(ctx, 'egan-research-center');
  // ---- materials (≤ 12 draw calls) ----
  const pre = K.stone('#cdcec8', { bw: 3.0, bh: 1.5, speck: 2.5, vary: 0.025, joint: '#b3b4ae', rough: 0.9 })   // = raytheon-amphitheater (shared);
  const cope2 = pre;
  const cope = K.stone('#a9aaa5', { bw: 2.4, bh: 0.6, vary: 0.05, joint: '#9a9b96', rough: 0.85 });
  const navy = K.metal('#1f2934', { rough: 0.45, metalness: 0.5 });
  const roofM = K.roofMat('#bdb8ad');
  const roofDark = K.roofMat('#3b3c3e');
  const mech = K.metal('#9c9fa1', { rough: 0.6, metalness: 0.4 });
  const glassKey = K.reg(eganGlass(), { shadow: false });
  const lampMat = new THREE.MeshStandardMaterial({ name: 'egan-lamp', color: '#e8e4da', emissive: new THREE.Color('#fff1d0'), emissiveIntensity: 0, roughness: 0.6 });
  nightLit(lampMat, 1.5, 0);
  const lamp = K.reg(lampMat, { shadow: false });
  const GB = K.bk(glassKey);

  /** blue-glass quad on frame F (any orientation): s0..s1 × y0..y1 at distance d */
  const eg = (F, s0, s1, y0, y1, d, type = 'lite', lit = null) => {
    const [u0, v0, u1, v1] = gUV(type, lit === null ? Math.random() < 0.5 : lit);
    GB.quad(F.P(s0, y0, d), F.P(s1, y0, d), F.P(s1, y1, d), F.P(s0, y1, d), F.N, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
  };
  /** window opening with n×m lites of blue glass */
  const win = (m, i, s0, s1, y0, y1, { cols = 1, rows = 1, type = 'lite', depth = 0.18, sill = false, lit = null, rowsY = null } = {}) => {
    m.opening(i, s0, s1, y0, y1, { type: null, depth, reveal: pre });
    const F = m.F[i], L0 = lit === null ? Math.random() < 0.5 : lit;
    const ys = rowsY || Array.from({ length: rows + 1 }, (_, k) => y0 + (y1 - y0) * k / rows);
    for (let c = 0; c < cols; c++) for (let r = 0; r < ys.length - 1; r++) eg(F, s0 + (s1 - s0) * c / cols, s0 + (s1 - s0) * (c + 1) / cols, ys[r], ys[r + 1], -depth, type, L0);
    if (sill) K.box(cope, F, s0 - 0.05, s1 + 0.05, y0 - 0.1, y0, -0.02, 0.06);
  };

  /** smooth cylinder with metre UVs (column shafts / rings) */
  const col = (x, z, r, y0, h, mat = cope2) => {
    const g = new THREE.CylinderGeometry(r, r, h, 24, 1, false);
    const uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 2 * Math.PI * r, 0.3 + uv.getY(k) * Math.min(h, 1.0));
    g.translate(x, y0 + h / 2, z);
    K.geom(mat, g);
  };

  // ---- masses ----
  const main = K.mass(MAIN, { y0: 0, y1: H_MAIN, wall: pre });
  const low = K.mass(LOWSE, { y0: 0, y1: H_LOW, wall: pre });
  const strip = K.mass(STRIP, { y0: 0, y1: H_STRIP, wall: pre });
  const bay = K.mass(BAY, { y0: 0, y1: H_BAY, wall: pre });
  const tower = K.mass(TOWER, { y0: 0, y1: H_TOWER, wall: pre });
  const cool = K.mass(COOL, { y0: H_LOW, y1: H_COOL, wall: pre, collide: false });
  const masses = [main, low, strip, bay, tower];
  // hide walls buried inside a neighbouring mass at least as tall (party walls)
  for (const m of masses) m.F.forEach((F, i) => {
    const mid = F.P(F.L / 2, 0, 0.12);
    for (const o of masses) if (o !== m && o.y1 >= m.y1 - 1e-3 && pip(mid[0], mid[2], o.poly)) { m.hideEdges(i); break; }
  });
  const E = (m, x, z) => m.edgeNear(x, z);
  // party wall with Raytheon (OSM facade 4, shared with w29806482): Raytheon's podium (to 8.8 m) runs along all of it
  // and its 23 m tall block covers t 11.5..25.9. Omit our wall there (no coplanar faces) and emit only the exposed part.
  {
    const RO = [-7.1, 247.9], RU = [18.0 / 25.88, 18.6 / 25.88], RT = (t) => [RO[0] + RU[0] * t, RO[1] + RU[1] * t];
    for (const [m, t0, t1, top] of [[strip, 0, 5.6, H_STRIP], [main, 5.4, 11.5, H_MAIN]]) {
      const i = m.edgeNear(...RT((t0 + t1) / 2)), F = m.F[i];
      m.hideEdges(i);
      const a = m.sOf(i, ...RT(t0)), b = m.sOf(i, ...RT(t1));
      K.box(pre, F, Math.max(0, Math.min(a, b)), Math.min(F.L, Math.max(a, b)), 8.0, top, 0, 0, { top: false, bottom: false, ends: false });
    }
  }

  // =============================== NW entrance bay (OSM facade 2, 12.5 m, az 331) ===============================
  {
    const i = E(bay, 41.1, 201.1), F = bay.F[i], W = F.L;   // a = (35.6,204.1) left seen from outside
    const mid = W / 2, RD = 1.3;                         // entrance recess depth
    // recessed two-storey-high entrance between the piers: glass wall with double door, '120' over the door
    bay.opening(i, mid - 4.1, mid + 4.1, G, 4.9, { type: null, depth: RD, reveal: pre });
    const gw = [mid - 2.75, mid - 1.6, mid - 0.9, mid + 0.9, mid + 1.6, mid + 2.75];
    for (let k = 0; k < gw.length - 1; k++) for (const [y0, y1] of [[G, 2.75], [2.75, 3.85], [3.85, 4.9]]) {
      const door = k === 2 && y0 === G;
      eg(F, gw[k], gw[k + 1], y0, y1, -RD + 0.05, door ? 'door' : 'lite', true);
    }
    for (const s of [mid - 4.1, mid - 2.75, mid + 2.75]) K.box(pre, F, s, s + (s === mid + 2.75 ? 1.35 : 1.35), G, 4.9, -RD, -RD + 0.06);
    K.box(navy, F, mid - 2.75, mid + 2.75, 4.82, 4.9, -RD, -RD + 0.08);
    K.sign(F, mid, 3.3, '120', { h: 0.2, color: '#f1efe8', font: 'Georgia, serif', weight: 'normal', d: -RD + 0.07 });
    // two drum columns in front of the glass (base block, shaft, ring capital)
    for (const s of [mid - 3.15, mid + 3.15]) {
      const p = F.P(s, 0, -0.55);
      K.wbox(pre, p[0], p[2], 1.0, 1.0, 0, 0.75, Math.atan2(F.t[0], F.t[1]) + Math.PI / 2);
      col(p[0], p[2], 0.42, 0.75, 3.55);
      col(p[0], p[2], 0.48, 4.3, 0.18); col(p[0], p[2], 0.46, 4.48, 0.22); col(p[0], p[2], 0.5, 4.7, 0.2);
      ctx.colliders.addCircle(p[0], p[2], 0.5, 0, 4.9);
    }
    for (const d of [0.4, 0.9]) for (const s of [mid - 1.8, mid, mid + 1.8]) K.box(lamp, F, s - 0.18, s + 0.18, 4.86, 4.9, -d - 0.18, -d + 0.18);
    // inscribed lintel band (projects 0.25 m) with bronze letters
    K.box(pre, F, 0.9, W - 0.9, 4.9, 6.45, -0.01, 0.25);
    K.box(pre, F, 0.9, W - 0.9, 4.9, 4.96, 0.25, 0.27);
    const ins = { color: '#3a3833', font: 'Georgia, "Times New Roman", serif', weight: 'normal', spacing: 0.32, d: 0.28 };
    K.sign(F, mid, 5.95, 'MAUREEN AND RICHARD J. EGAN', { ...ins, h: 0.17 });
    K.sign(F, mid, 5.48, 'ENGINEERING \u2022 SCIENCE RESEARCH CENTER', { ...ins, h: 0.17 });
    // two-storey window over the lintel: 5 columns × 6 rows of lites in navy frames, recessed in the pier frame
    const s0 = mid - 3.7, s1 = mid + 3.7;
    bay.opening(i, s0, s1, 6.45, 13.4, { type: null, depth: 0.35, reveal: pre });
    const cx = [0, 0.15, 0.36, 0.64, 0.85, 1].map((f) => s0 + (s1 - s0) * f);
    const ry = [6.45, 7.4, 8.5, 9.2, 10.3, 11.4, 12.5, 13.4];
    for (let c = 0; c < 5; c++) for (let r = 0; r < ry.length - 1; r++) eg(F, cx[c], cx[c + 1], ry[r], ry[r + 1], -0.35, 'lite', r > 3);
    K.box(pre, F, s0 - 0.35, s1 + 0.35, 13.4, 14.0, -0.01, 0.12);              // head band
    K.box(cope, F, -0.05, W + 0.05, H_BAY - 0.45, H_BAY, -0.01, 0.12);          // coping
    bay.roof({ parapet: 0.8, coping: { mat: cope, h: 0.08, d: 0.12 }, mat: roofM });
    ctx.walkable.addFlat([[F.P(mid - 4.1, 0, 0)], [F.P(mid + 4.1, 0, 0)], [F.P(mid + 4.1, 0, -RD)], [F.P(mid - 4.1, 0, -RD)]].map((q) => [q[0][0], q[0][2]]), G);
  }

  // =============================== NW strip (OSM facades 1, 3 + curved N corner), 4 storeys =================
  {
    // long NW facade (56.6 m): 15 bays × 3.77 m, punched windows per floor (assumed from the bay flanks; unverified)
    const i = E(strip, 13, 228), F = strip.F[i], n = 15, bw = F.L / n;
    for (let k = 0; k < n; k++) {
      const c = (k + 0.5) * bw;
      win(strip, i, c - 1.3, c + 1.3, 1.0, 3.7, { cols: 2, rows: 1, type: 'tran' });
      for (const f of [1, 2, 3]) win(strip, i, c - 1.3, c + 1.3, FL[f] + 0.85, FL[f] + 3.1, { cols: 2, rows: 1, type: 'tran', sill: true });
    }
    for (const y of [FL[1] - 0.2, FL[2] - 0.2, FL[3] - 0.2]) K.box(pre, F, 0, F.L, y, y + 0.2, -0.01, 0.05);
    strip.roof({ parapet: 0.8, coping: { mat: cope, h: 0.1, d: 0.06 }, mat: roofM });
    // short jog left of the bay (2.7 m)
    // facade 1 (between the bay and the drum, 9 m): two tall two-storey windows + ground-floor glazing
    const j = E(strip, 51.7, 198.3), Fj = strip.F[j];
    for (const c of [2.6, 6.2]) {
      win(strip, j, c - 0.75, c + 0.75, FL[1] + 0.6, FL[3] - 0.4, { cols: 1, rows: 4, type: 'lite' });
      win(strip, j, c - 0.75, c + 0.75, 0.9, 3.9, { cols: 1, rows: 2, type: 'lite' });
      win(strip, j, c - 0.75, c + 0.75, FL[3] + 0.9, FL[3] + 3.0, { cols: 1, rows: 1, type: 'tran' });
    }
    void Fj;
    // curved N corner (OSM arc): continuous curved glass on floors 2-3, white drum above with a ring band
    for (let k = 0; k < strip.F.length; k++) {
      const Fk = strip.F[k];
      const mx = (Fk.a[0] + Fk.b[0]) / 2, mz = (Fk.a[1] + Fk.b[1]) / 2;
      if (Fk.L > 1.3 || Math.hypot(mx - 57.6, mz - 197.5) > 3.5) continue;
      strip.opening(k, 0, Fk.L, FL[1] + 0.3, FL[3] - 0.2, { type: null, depth: 0.12, reveal: pre });
      for (const [y0, y1] of [[FL[1] + 0.3, 6.6], [6.6, 8.6], [8.6, 10.5], [10.5, FL[3] - 0.2]]) eg(Fk, 0, Fk.L, y0, y1, -0.12, 'lite', y0 < 8);
      strip.opening(k, 0, Fk.L, 0.9, 3.9, { type: null, depth: 0.12, reveal: pre });
      eg(Fk, 0, Fk.L, 0.9, 3.9, -0.12, 'tran', true);
      K.box(pre, Fk, -0.02, Fk.L + 0.02, FL[3] + 0.1, FL[3] + 0.45, -0.01, 0.18);
    }
    // NE end of the strip (OSM facade 0 north part, ~4 m): one window stack
    const q = E(strip, 61.3, 199.6), Fq = strip.F[q];
    if (Fq.L > 2.5) for (const f of [0, 1, 2, 3]) win(strip, q, Fq.L / 2 - 0.7, Fq.L / 2 + 0.7, FL[f] + 0.9, FL[f] + 3.1, { type: 'tran' });
  }

  // =============================== main bar (23.0 m) ===============================
  {
    // SE facade, SW part (u 0..10): full height, a vertical stack of small punched windows + narrow slot
    const i = E(main, ...L(5, 0)), F = main.F[i];
    for (const f of [1, 2, 3]) win(main, i, 7.6, 8.9, FL[f] + 1.0, FL[f] + 2.6, { type: 'lite', sill: true });
    win(main, i, 2.2, 2.75, FL[1] + 0.5, FL[4] - 0.5, { rows: 6, type: 'lite' });
    // SE facade, NE part (u 49.2..53.1) + OSM facade 6 (18.4 m): horizontal ribbon windows on floors G-4, solid floor 5
    const r1 = E(main, ...L(51, 0)), r2 = E(main, 57.2, 225.6);
    for (const [ii, a0, a1] of [[r1, 0.4, main.F[r1].L - 0.3], [r2, 0.5, main.F[r2].L - 0.6]]) {
      const Fr = main.F[ii], n = Math.max(1, Math.round((a1 - a0) / 1.55));
      for (const f of [0, 1, 2, 3]) {
        const y0 = FL[f] + (f ? 0.95 : 0.8), y1 = FL[f] + 3.0;
        main.opening(ii, a0, a1, y0, y1, { type: null, depth: 0.2, reveal: pre });
        for (let k = 0; k < n; k++) eg(Fr, a0 + (a1 - a0) * k / n, a0 + (a1 - a0) * (k + 1) / n, y0, y1, -0.2, 'tran');
        K.box(cope, Fr, a0 - 0.05, a1 + 0.05, y0 - 0.1, y0, -0.02, 0.06);
      }
    }
    // OSM facade 7 (8.2 m, faces ENE): ribbons as well
    const r3 = E(main, 63.6, 218.1), F3 = main.F[r3];
    for (const f of [1, 2, 3]) win(main, r3, 0.6, F3.L - 0.6, FL[f] + 0.95, FL[f] + 3.0, { cols: 4, type: 'tran', sill: true });
    // set-back walls above the low SE front (v = 2.4) and the court stay solid (oblique aerial)
    // set-back wall above the NW strip (v = 20.4): floor-5 ribbon windows in 15 bays
    const nw = E(main, ...L(25, 20.4)), Fn = main.F[nw], nb = 13, bwn = Fn.L / nb;
    for (let k = 0; k < nb; k++) win(main, nw, (k + 0.5) * bwn - 1.2, (k + 0.5) * bwn + 1.2, FL[4] + 0.9, FL[4] + 3.0, { cols: 2, type: 'tran' });
    // SW end (OSM facade 4): plain precast. The stepped 23 m 'Egan head' beyond this line belongs to the
    // raytheon-amphitheater module (BPDA puts it inside w29806482), so nothing projects past the party line here.
    main.band(21.75, 21.9, 0.04, pre);   // top cornice line, continuous with the Raytheon tall block
    main.band(FL[4] - 0.15, FL[4] + 0.05, 0.04, pre);
    main.roof({ parapet: 0.9, coping: { mat: cope, h: 0.06, d: 0.04 }, mat: roofM });   // 23.0 like Raytheon; coping tucks under its 23.12 cap
  }

  // =============================== low SE front (16.6 m): curtain wall + NORTHEASTERN UNIVERSITY ===============
  {
    const i = E(low, ...L(30, 0)), F = low.F[i];   // s = u - 10
    const c0 = 0.6, c1 = 37.8;                       // curtain wall u 10.6 .. 47.8 (oblique aerial)
    low.opening(i, c0, c1, 0.9, FL[3] + 0.2, { type: null, depth: 0.25, reveal: pre });
    const nm = 24, du = (c1 - c0) / nm;
    const rowsY = [0.9, 2.9, FL[1], FL[1] + 2.1, FL[2], FL[2] + 2.1, FL[3] + 0.2];
    for (let k = 0; k < nm; k++) for (let r = 0; r < rowsY.length - 1; r++) eg(F, c0 + k * du, c0 + (k + 1) * du, rowsY[r], rowsY[r + 1], -0.25, 'lite', null);
    for (const y of [FL[1], FL[2]]) K.box(navy, F, c0, c1, y - 0.12, y + 0.12, -0.25, -0.12);
    for (let k = 0; k <= nm; k += 4) K.box(navy, F, c0 + k * du - 0.05, c0 + k * du + 0.05, 0.9, FL[3] + 0.2, -0.25, -0.1);
    // lettering band (floor 4 level) with incised serif caps
    K.box(pre, F, c0 - 0.4, c1 + 0.4, FL[3] + 0.2, FL[3] + 0.55, -0.01, 0.15);
    K.sign(F, (c0 + c1) / 2, 14.15, 'NORTHEASTERN   UNIVERSITY', { h: 0.72, color: '#8c8b84', font: 'Georgia, "Times New Roman", serif', weight: 'normal', spacing: 0.55, d: 0.02 });
    low.roof({ parapet: 0.9, coping: { mat: cope, h: 0.1, d: 0.06 }, mat: roofM });
  }

  // =============================== NE core tower (25.2 m) ===============================
  {
    // NE face (OSM facade 0, tower part): vertical stair slot of blue glass
    const i = E(tower, 65.1, 206.5), F = tower.F[i];
    win(tower, i, F.L / 2 - 0.8, F.L / 2 + 0.8, FL[1], H_TOWER - 2.0, { rows: 9, type: 'lite' });
    const j = E(tower, 64.7, 213.1), Fj = tower.F[j];
    win(tower, j, Fj.L / 2 - 0.8, Fj.L / 2 + 0.8, FL[1] + 0.8, FL[4] + 2.6, { rows: 6, type: 'lite' });
    tower.roof({ parapet: 0.9, coping: { mat: cope, h: 0.1, d: 0.06 }, mat: roofDark });
    // white diamond hatch on the dark roof (Esri)
    const c = [(TOWER[0][0] + TOWER[2][0]) / 2, (TOWER[0][1] + TOWER[2][1]) / 2];
    K.wbox(cope, c[0], c[1], 1.6, 1.6, H_TOWER - 0.9, 0.35, Math.PI / 4 + 0.47);
  }

  // =============================== cooling-tower court & rooftop equipment ===============================
  {
    // louvered screen enclosure on the 16.6 m court roof (aerial + Esri: two big fans)
    for (let k = 0; k < cool.F.length; k++) {
      const F = cool.F[k];
      cool.opening(k, 0.3, F.L - 0.3, H_LOW + 1.0, H_COOL - 0.9, { type: null, depth: 0.15, reveal: pre });
      const n = Math.max(1, Math.round((F.L - 0.6) / 1.1));
      for (let q = 0; q < n; q++) for (let y = H_LOW + 1.0; y < H_COOL - 0.95; y += 0.32)
        K.box(mech, F, 0.3 + (F.L - 0.6) * q / n + 0.03, 0.3 + (F.L - 0.6) * (q + 1) / n - 0.03, y, y + 0.06, -0.15, -0.02);
    }
    K.slab(mech, cool.poly, H_COOL - 0.4);
    K.box(pre, cool.F[0], 0, cool.F[0].L, H_COOL - 0.9, H_COOL, -0.01, 0.01, { ends: false, bottom: false });
    const cc = L(28, 4.15);
    for (const du of [-1.7, 1.7]) {
      const p = L(28 + du, 4.15);
      K.cyl(mech, p[0], p[1], 1.45, H_COOL - 0.4, 0.55, 20, 1.45);
      K.cyl(navy, p[0], p[1], 1.25, H_COOL + 0.12, 0.04, 20);
    }
    void cc;
    // exhaust stacks along the court edge and the SE side of the main roof (Esri / oblique aerial)
    const yR = H_MAIN - 0.9;
    for (let k = 0; k < 8; k++) { const p = L(38.5 + k * 1.4, 4.0 + (k % 2) * 0.6); K.cyl(mech, p[0], p[1], 0.28, yR, 2.6, 10); }
    for (let k = 0; k < 6; k++) { const p = L(12.0 + k * 1.6, 4.0); K.cyl(mech, p[0], p[1], 0.25, yR, 2.2, 10); }
    for (let k = 0; k < 5; k++) { const p = L(14 + k * 2.2, 15.5); K.cyl(mech, p[0], p[1], 0.3, yR, 2.0, 10); }
    // rooftop units / housings on the main roof
    const box = (u, v, w, d, h) => { const p = L(u, v); K.wbox(mech, p[0], p[1], w, d, yR, h, Math.atan2(TU[1], TU[0]) * -1); };
    box(42, 10, 3.2, 2.0, 1.6); box(56, 8, 2.4, 2.4, 1.4); box(30, 15, 4.0, 2.2, 1.8); box(8, 12, 2.6, 2.0, 1.4);
    box(62.5, 14.5, 4.5, 2.2, 1.3);   // roof hatch housing near the tower
  }

  K.collide();
  K.label({
    name: 'Egan Research Center', zh: '伊根研究中心', poly: ctx.data.buildings.find((b) => b.id === 'w88147649')?.p,
    teleport: { x: 36.3, z: 192.3, yaw: 208.6 },
  });
  K.finish();
}
