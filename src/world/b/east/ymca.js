// Huntington Avenue YMCA, 316 Huntington Ave (Shepley, Rutan & Coolidge, 1913). Round-2 1:1 module (east region).
// Research: research/buildings/ymca/ (spec.md, spec.json, mapillary/, compare-*.png).
//
// Verified on references (Mapillary 2026-11 panoramas along Huntington Ave + the east side street):
//  * OSM w29865786 (YMCA) CONTAINS Hastings Hall (w668276987, the west 21.6 m of the Huntington front + the west wing).
//    This module builds the YMCA outline MINUS Hastings Hall: Huntington front u = 0..58 m from the east corner.
//  * Huntington front: 7 storeys, buff brick on a limestone water table; 25 window axes at 2.85 m over the whole 79.6 m
//    front (centre axis = main entrance, u = 39.8), 19 of them here. Tall multi-pane ground-floor windows, 2nd floor
//    with bowed iron balconettes, limestone belt course, 5 upper floors with stone sills / ornament panels, limestone
//    frieze + dentil/modillion cornice with antefix cresting.
//  * Main entrance: limestone portal (carved frame, double archivolt, rosettes) up 6 steps, arched glazed screen with
//    dark green doors; iron balcony over it with the four roundels "Y M C A". Dark door in the next bay to the west.
//  * East return: corner pier, two vertical YMCA banners (blue, teal), 3 window axes, black fire escape.
//  * Roof: "175 YEARS / YMCA" letters on a steel frame near the east end, facing ENE along Huntington Ave; flagpole
//    over the entrance; elevator/mechanical penthouse at the Hastings end (BPDA 32.5 m).
// Massing: BPDA BOS-B8RS9-8GY8J-DONID (front bar 14 m deep, roof 27.4-28.3 m; rear blocks 12.0 / 17.2 / 6 m, light
// court 5.1 m). BOS-WL0TT-K7KFZ-BQVWQ is East Village (not used).
import { eastKit, edgeFrame, frameN, P3, yawTo, holedWall, hcyl } from './_kit/index.js';
import { canvasTexture, rng } from '../../../core/util.js';

export const meta = {
  name: 'Huntington YMCA', zh: '亨廷顿基督教青年会', region: 'east',
  sources: [
    'mapillary:1496008085735245', 'mapillary:1671406821393932', 'mapillary:1773700688088409',
    'mapillary:2048653599114469', 'mapillary:1918362399582444', 'mapillary:1583391730258030',
    'mapillary:1197302515954385', 'mapillary:995428103120520', 'mapillary:1631836767910992',
    'mapillary:29322533760689570', 'mapillary:1530390945582684',
    'bpda:BOS-B8RS9-8GY8J-DONID', 'bpda:BOS-MGQHL-C0JII-DIPF1',
  ],
};
export const replaces = ['w29865786'];

// ---------------------------------------------------------------- local frame
// origin = NE (east) corner of the Huntington front; u along the front toward the west (Hastings Hall), d outward
// (toward Huntington Ave, NNW). d < 0 = into the block.
const O = [187.0, -128.7];
const T = [-0.888059, 0.459730];
const N = [-0.459730, -0.888059];
const W = (u, d) => [O[0] + T[0] * u + N[0] * d, O[1] + T[1] * u + N[1] * d];
const LF = 58.0;           // YMCA part of the front (Hastings Hall beyond)
const DEPTH = 14.0;        // front bar depth (BPDA)
const PITCH = 2.85, CU = 39.8; // window axes; CU = entrance axis
const AX = []; for (let k = -12; k <= 6; k++) AX.push({ k, u: CU + PITCH * k });

const Y = {
  base: 1.75, gfSill: 2.0, gfHead: 5.2, f2Sill: 6.25, f2Head: 8.6,
  belt0: 9.35, belt1: 9.9, fl: 3.25, upSill: 0.25, upH: 2.2,
  frieze: 25.9, cor0: 26.5, cor1: 27.65, roof: 27.6, par: 28.1,
};
const upY = (i) => Y.belt1 + Y.fl * i; // floor 3..7 -> i = 0..4
const WIN_W = 1.45, GF_W = 1.7;

// ---------------------------------------------------------------- private window atlas (dark green multi-pane)
function ymcaWindows(THREE) {
  const r = rng(316);
  const cells = []; for (let i = 0; i < 16; i++) cells.push({ lit: r() < 0.5, shade: r() < 0.45 ? 0.15 + r() * 0.45 : 0, warm: r() });
  const draw = (night) => (g, w, h) => {
    const c = w / 4;
    for (let i = 0; i < 16; i++) {
      const x = (i % 4) * c, y = Math.floor(i / 4) * c, s = cells[i];
      if (night) {
        if (s.lit) { const k = 0.7 + s.warm * 0.3; g.fillStyle = `rgb(${255 * k | 0},${205 * k | 0},${140 * k | 0})`; } else g.fillStyle = '#04060a';
        g.fillRect(x, y, c, c);
        if (s.lit && s.shade) { g.fillStyle = 'rgba(90,60,30,0.55)'; g.fillRect(x, y, c, c * s.shade); }
      } else {
        const gr = g.createLinearGradient(x, y, x + c * 0.4, y + c);
        gr.addColorStop(0, '#7f94a6'); gr.addColorStop(0.45, '#34404b'); gr.addColorStop(1, '#1a2028');
        g.fillStyle = gr; g.fillRect(x, y, c, c);
        if (s.shade) { g.fillStyle = 'rgba(222,214,196,0.9)'; g.fillRect(x, y, c, c * s.shade); }
      }
      g.fillStyle = night ? '#000' : '#232c27';
      const f = c * 0.07, m = c * 0.025;
      g.fillRect(x, y, c, f); g.fillRect(x, y + c - f, c, f); g.fillRect(x, y, f, c); g.fillRect(x + c - f, y, f, c);
      g.fillRect(x, y + c / 2 - f * 0.6, c, f * 1.2); // meeting rail
      for (const q of [1, 2]) g.fillRect(x + (c * q) / 3 - m, y, 2 * m, c); // 3 panes wide
      for (const q of [1, 3]) g.fillRect(x, y + (c * q) / 4 - m, c, 2 * m); // 2 panes per sash
    }
  };
  const map = canvasTexture(512, 512, draw(false)), em = canvasTexture(256, 256, draw(true));
  return new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: em, emissiveIntensity: 0, roughness: 0.2, metalness: 0.3 });
}

/** entrance screen glass: light sky reflection with the brick buildings across the avenue mirrored in it (uv 0..1 over the opening) */
function ymcaScreen(THREE) {
  const r = rng(317);
  const draw = (night) => (g, w, h) => {
    if (night) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f0c886'); gr.addColorStop(1, '#b8874c'); g.fillStyle = gr; g.fillRect(0, 0, w, h); return; }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#a9bfcf'); gr.addColorStop(0.55, '#7f97a8'); gr.addColorStop(1, '#3e4c56');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(150,84,62,0.75)'; g.fillRect(w * 0.08, h * 0.3, w * 0.84, h * 0.32); // reflected brick block
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(40,48,56,${0.5 + r() * 0.3})`; g.fillRect(w * (0.12 + i * 0.13), h * (0.33 + j * 0.075), w * 0.06, h * 0.045); }
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(w * 0.1, 0); g.lineTo(w * 0.45, 0); g.lineTo(w * 0.05, h); g.lineTo(0, h); g.fill();
  };
  const o = { };
  return new THREE.MeshStandardMaterial({ map: canvasTexture(256, 256, draw(false), o), emissive: 0xffffff, emissiveMap: canvasTexture(64, 64, draw(true), o), emissiveIntensity: 0, roughness: 0.08, metalness: 0.35 });
}

export async function build(ctx) {
  const K = eastKit(ctx);
  const B = K.builder();
  const THREE = ctx.THREE;
  const BRICK = K.mat('brick', '#c0ad8f');      // buff brick (overcast/shade samples #847c6e-#908574, lifted to sunlit)
  const LIME = K.mat('limestone', '#cdc1aa');   // limestone trim / portal / cornice
  K.addMaterial('ymcaWin', ymcaWindows(THREE), { night: 0.9, shadow: false });
  K.addMaterial('ymcaScreen', ymcaScreen(THREE), { night: 0.9, shadow: false });
  const WIN = 'ymcaWin';
  const ROOF = 'roofTar';
  const IRON = K.paint('#1c1f1e'), DOOR = K.paint('#1e2a24'), MECH = K.paint('#9a9a96'), STEEL = K.paint('#3c3f42');
  const TEALD = K.paint('#2f6f73');
  let cn = 0; const cell = () => (cn++ * 7) % 16;

  // front frame: a = east corner, b = Hastings boundary; normal (-tz, tx) = N (toward Huntington Ave)
  const EF = edgeFrame(O, W(LF, 0));
  const fu = (u) => u;
  // east return: a = south end (196.8,-112.7), b = NE corner; 28 m part = last 14 m
  const E5 = edgeFrame([196.8, -112.7], O);
  const L5 = E5.L, e2u = (e) => L5 - e; // e = metres from the NE corner along the east face
  // rear wall of the front bar (faces SSE), u_r from the Hastings end
  const ER = edgeFrame(W(LF, -DEPTH), W(-0.97, -DEPTH));

  // ------------------------------------------------------------------ helpers
  const railRect = K.sign('', {
    h: 64, w: 256, draw: (g, x, y, w, h) => {
      g.fillStyle = '#1b1d1d';
      g.fillRect(x, y, w, 6); g.fillRect(x, y + h - 6, w, 6); g.fillRect(x, y + 14, w, 3);
      for (let i = 0; i <= 16; i++) g.fillRect(x + (i * (w - 4)) / 16, y, 4, h);
      for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(x + ((i + 0.5) * (w - 4)) / 16 + 2, y + h - 14, 5, 0, Math.PI * 2); g.lineWidth = 2; g.strokeStyle = '#1b1d1d'; g.stroke(); }
    },
  });
  /** railing panel (sign atlas, see-through) between plan points p,q (world xz) from y0, height h */
  const railPanel = (p, q, y0, h) => {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]); const rep = Math.max(1, Math.round(L / 1.2));
    for (let i = 0; i < rep; i++) {
      const a = [p[0] + (q[0] - p[0]) * i / rep, p[1] + (q[1] - p[1]) * i / rep], b = [p[0] + (q[0] - p[0]) * (i + 1) / rep, p[1] + (q[1] - p[1]) * (i + 1) / rep];
      B.quad('sign', [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y0 + h, b[1]], [a[0], y0 + h, a[1]],
        [railRect.u0, railRect.v0], [railRect.u1, railRect.v0], [railRect.u1, railRect.v1], [railRect.u0, railRect.v1]);
    }
  };
  const PE = (E, u, d) => { const p = P3(E, u, 0, d); return [p[0], p[2]]; };
  const halfRing = (m, E, u, y, r0, r1, d0, d1, seg = 12) => {
    const n = [E.nx, 0, E.nz];
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI, a1 = ((i + 1) / seg) * Math.PI;
      const p = (a, r, d) => P3(E, u + Math.cos(a) * r, y + Math.sin(a) * r, d);
      B.quad(m, p(a0, r0, d1), p(a0, r1, d1), p(a1, r1, d1), p(a1, r0, d1), [0, 0], [1, 0], [1, 1], [0, 1], n);
      const am = (a0 + a1) / 2, on = [E.tx * Math.cos(am), Math.sin(am), E.tz * Math.cos(am)];
      B.quad(m, p(a0, r1, d0), p(a1, r1, d0), p(a1, r1, d1), p(a0, r1, d1), [0, 0], [1, 0], [1, 1], [0, 1], on);
      B.quad(m, p(a1, r0, d0), p(a0, r0, d0), p(a0, r0, d1), p(a1, r0, d1), [0, 0], [1, 0], [1, 1], [0, 1], [-on[0], -on[1], -on[2]]);
    }
  };
  const disc = (m, E, u, y, r, d0, d1, seg = 10) => hcyl(B, m, P3(E, u, y, (d0 + d1) / 2), [E.nx, 0, E.nz], r, d1 - d0, seg);

  // upper-floor window: hole + stone sill + lintel strip with three dots (ornament panel), per photos
  const upperWindow = (E, u, i, holes, { orn = true } = {}) => {
    const y0 = upY(i) + Y.upSill, y1 = y0 + Y.upH;
    holes.push({ u0: u - WIN_W / 2, u1: u + WIN_W / 2, y0, y1, glass: WIN, cell: cell() });
    B.boxE(LIME, E, u - WIN_W / 2 - 0.14, u + WIN_W / 2 + 0.14, y0 - 0.15, y0, -0.02, 0.11);       // sill
    B.boxE(LIME, E, u - WIN_W / 2 - 0.1, u + WIN_W / 2 + 0.1, y1, y1 + 0.2, -0.02, 0.05, { bottom: false }); // lintel
    if (orn && i < 4) { // ornament panel between this head and the next sill
      const yb = y1 + 0.32;
      B.boxE(LIME, E, u - 0.62, u + 0.62, yb, yb + 0.5, -0.02, 0.035, { bottom: false });
      for (const s of [-0.38, 0, 0.38]) B.boxE(LIME, E, u + s - 0.09, u + s + 0.09, yb + 0.16, yb + 0.34, 0.035, 0.085);
      for (const s of [-1, 1]) B.boxE(LIME, E, u + s * (WIN_W / 2 + 0.06) - 0.09, u + s * (WIN_W / 2 + 0.06) + 0.09, y1 + 0.02, y1 + 0.18, 0.05, 0.1); // corner dots
    }
  };
  const balconette = (E, u, yb) => { // bowed iron balconette (2nd floor)
    const pts = [[-0.86, 0.02], [-0.72, 0.3], [-0.38, 0.44], [0.38, 0.44], [0.72, 0.3], [0.86, 0.02]].map(([s, d]) => PE(E, u + s, d));
    for (let i = 0; i < pts.length - 1; i++) railPanel(pts[i], pts[i + 1], yb, 0.85);
    K.pbox(B, IRON, E, u - 0.8, u + 0.8, yb - 0.06, yb, 0, 0.42);
    for (const s of [-0.5, 0.5]) K.pbox(B, IRON, E, u + s - 0.03, u + s + 0.03, yb - 0.4, yb - 0.06, 0, 0.3, { top: false }); // brackets
  };

  // ------------------------------------------------------------------ Huntington front (EF)
  const ef = (u) => fu(u); // our u -> frame u
  const span = (u0, u1) => [Math.min(ef(u0), ef(u1)), Math.max(ef(u0), ef(u1))];
  const PORT0 = CU - 3.8, PORT1 = CU + 3.8; // portal frame
  {
    const E = EF;
    const lower = [], base = [], upper = [];
    const doorU = CU + 2 * PITCH; // dark door west of the portal
    for (const { k, u } of AX) {
      for (let i = 0; i < 5; i++) upperWindow(E, ef(u), i, upper);
      if (Math.abs(k) <= 1) continue;
      if (k === 2) { // door: sidewalk level, transom above
        const h = { u0: ef(u) - 0.8, u1: ef(u) + 0.8, y0: 0.15, y1: Y.gfHead, glass: WIN, cell: 2, transom: WIN, tcell: 9 };
        lower.push(h); base.push(h);
        K.pbox(B, DOOR, E, ef(u) - 0.8, ef(u) + 0.8, 0.15, 3.9, -0.24, -0.18);
        for (const s of [-0.03, 0.75]) K.pbox(B, DOOR, E, ef(u) - 0.8 + s, ef(u) - 0.72 + s + 0.03, 0.15, Y.gfHead, -0.22, -0.16);
        B.boxE(LIME, E, ef(u) - 1.0, ef(u) + 1.0, Y.gfHead, Y.gfHead + 0.3, 0, 0.12);
      } else {
        lower.push({ u0: ef(u) - GF_W / 2, u1: ef(u) + GF_W / 2, y0: Y.gfSill, y1: Y.gfHead, glass: WIN, cell: cell() });
        B.boxE(LIME, E, ef(u) - GF_W / 2 - 0.1, ef(u) + GF_W / 2 + 0.1, Y.gfSill - 0.12, Y.gfSill, -0.02, 0.1);
      }
      lower.push({ u0: ef(u) - WIN_W / 2, u1: ef(u) + WIN_W / 2, y0: Y.f2Sill, y1: Y.f2Head, glass: WIN, cell: cell() });
      B.boxE(LIME, E, ef(u) - WIN_W / 2 - 0.1, ef(u) + WIN_W / 2 + 0.1, Y.f2Sill - 0.12, Y.f2Sill, -0.02, 0.08);
      balconette(E, ef(u), Y.f2Sill);
    }
    void doorU;
    for (const [a, b] of [span(0, PORT0), span(PORT1, LF)]) {
      holedWall(B, LIME, E, 0, 0, Y.base, base, { reveal: 0.3, revealMat: LIME, u0: a, u1: b });
      holedWall(B, BRICK, E, 0, Y.base, Y.belt0, lower, { reveal: 0.28, revealMat: BRICK, u0: a, u1: b });
    }
    holedWall(B, BRICK, E, 0, Y.belt1, Y.frieze, upper, { reveal: 0.26, revealMat: BRICK, u0: 0, u1: LF });
    // water table: plinth + moulded top, broken at the door; belt course; frieze; cornice; cresting
    const [x0, x1] = span(0, LF), c0 = ef(0) < ef(LF); // c0: corner at frame start
    const ext = (d) => (c0 ? [x0 - d, x1] : [x0, x1 + d]);
    const dU = ef(CU + 2 * PITCH);
    for (const [a, b] of [span(0, PORT0), span(PORT1, LF)]) {
      const cuts = a < dU && dU < b ? [[a, dU - 1.0], [dU + 1.0, b]] : [[a, b]];
      for (const [p, q] of cuts) {
        B.boxE(LIME, E, p, q, 0, 0.45, 0, 0.12, { bottom: false });
        B.boxE(LIME, E, p, q, Y.base - 0.2, Y.base + 0.05, 0, 0.14, { bottom: false });
      }
    }
    let [p, q] = ext(0.2); B.boxE(LIME, E, p, q, Y.belt0, Y.belt1, 0, 0.2);
    [p, q] = ext(0.06); B.boxE(LIME, E, p, q, Y.frieze, Y.cor0, -0.01, 0.06, { bottom: false });
    [p, q] = ext(0.3); B.boxE(LIME, E, p, q, Y.cor0, Y.cor0 + 0.22, 0, 0.3);
    for (let u = x0 + 0.15; u < x1; u += 0.32) B.boxE(LIME, E, u, u + 0.16, Y.cor0 + 0.22, Y.cor0 + 0.42, 0.3, 0.45, { top: false });
    [p, q] = ext(0.42); B.boxE(LIME, E, p, q, Y.cor0 + 0.42, Y.cor0 + 0.52, 0, 0.42);
    for (let u = x0 + 0.4; u < x1 - 0.2; u += 0.95) B.boxE(LIME, E, u - 0.09, u + 0.09, Y.cor0 + 0.52, Y.cor0 + 0.75, 0.42, 0.85, { top: false });
    [p, q] = ext(0.95); B.boxE(LIME, E, p, q, Y.cor0 + 0.75, Y.cor1 - 0.18, 0, 0.95);
    [p, q] = ext(1.05); B.boxE(LIME, E, p, q, Y.cor1 - 0.18, Y.cor1, 0, 1.05);
    [p, q] = ext(0.0); B.boxE(LIME, E, p, q, Y.cor1, Y.par, -0.35, 0.05);
    for (let u = x0 + 0.3; u < x1 - 0.1; u += 0.6) B.boxE(LIME, E, u - 0.1, u + 0.1, Y.par, Y.par + 0.28, 0.6, 0.85); // antefixes
    // Hastings boundary: end wall (hidden by Hastings Hall)
  }

  // ------------------------------------------------------------------ main portal
  {
    const E = EF, uc = ef(CU), [pa, pb] = span(PORT0, PORT1);
    const AR = 1.55, ys = 5.4, LAND = 1.23;
    const ORN = K.sign('', { h: 64, w: 64, pad: 0, draw: (g, x, y, w, h) => { // carved stone ornament tile (quatrefoil + border)
      g.fillStyle = '#cdc1aa'; g.fillRect(x, y, w, h);
      g.fillStyle = '#8f8573'; g.fillRect(x, y, w, 3); g.fillRect(x, y + h - 3, w, 3);
      g.strokeStyle = '#968b78'; g.lineWidth = 4;
      for (const [cx, cy] of [[0.5, 0.3], [0.5, 0.7], [0.3, 0.5], [0.7, 0.5]]) { g.beginPath(); g.arc(x + cx * w, y + cy * h, w * 0.18, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = '#e2d8c3'; g.beginPath(); g.arc(x + w / 2, y + h / 2, w * 0.1, 0, Math.PI * 2); g.fill();
    } });
    // stepped opening: face radius R0, three 0.15 m orders stepping in to the glazed screen (radius AR) at d = -0.95
    const R0 = AR + 0.45, RK = [R0, AR + 0.3, AR + 0.15, AR], GD = -0.95;
    const hole = { u0: uc - R0, u1: uc + R0, y0: LAND, y1: ys + R0, arch: true, glass: 'ymcaScreen', cell: -1 };
    holedWall(B, LIME, E, 0, 0, Y.belt0, [hole], { reveal: -GD, revealMat: LIME, u0: pa, u1: pb });
    for (let k = 1; k <= 3; k++) {
      const df = -0.3 * k + (k === 3 ? 0.0 : 0), r0 = RK[k], r1 = RK[k - 1];
      for (const sg of [-1, 1]) B.boxE(LIME, E, sg < 0 ? uc - r1 : uc + r0, sg < 0 ? uc - r0 : uc + r1, LAND, ys, GD, df, { bottom: false, top: false });
      halfRing(LIME, E, uc, ys, r0, r1, GD, df, 14);
    }
    // frame mouldings (projecting), carved border bands
    B.boxE(LIME, E, pa - 0.05, pa + 0.55, 0, Y.belt0, 0, 0.32, { bottom: false });
    B.boxE(LIME, E, pb - 0.55, pb + 0.05, 0, Y.belt0, 0, 0.32, { bottom: false });
    B.boxE(LIME, E, pa - 0.05, pb + 0.05, 8.65, Y.belt0, 0, 0.36);
    B.boxE(LIME, E, pa + 0.55, pb - 0.55, 8.35, 8.65, 0, 0.2);
    for (const s of [-1, 1]) { // carved inner border strips
      const u0 = s < 0 ? pa + 0.55 : pb - 0.95, u1 = u0 + 0.4;
      B.boxE(LIME, E, u0, u1, 0.45, 8.35, 0, 0.12, { bottom: false });
      for (let y = 0.75; y < 7.6; y += 0.4) K.signAt(B, ORN, E, (u0 + u1) / 2, y, 0.4, 0.125);
    }
    B.boxE(LIME, E, pa + 0.55, pb - 0.55, 7.95, 8.35, 0, 0.12); // carved top border
    for (let u = pa + 0.75; u < pb - 0.7; u += 0.4) K.signAt(B, ORN, E, u + 0.2, 7.95, 0.4, 0.125);
    B.boxE(LIME, E, pa + 0.95, pb - 0.95, 0.45, 0.75, 0, 0.1, { bottom: false }); // plinth of the frame
    halfRing(LIME, E, uc, ys, R0, R0 + 0.3, 0, 0.26, 14);       // archivolt, two rings
    halfRing(LIME, E, uc, ys, R0 + 0.3, R0 + 0.5, 0, 0.16, 14);
    for (let i = 0; i < 12; i++) { // carved blocks on the outer ring
      const a = ((i + 0.5) / 12) * Math.PI, r = R0 + 0.4;
      B.boxE(LIME, E, uc + Math.cos(a) * r - 0.07, uc + Math.cos(a) * r + 0.07, ys + Math.sin(a) * r - 0.07, ys + Math.sin(a) * r + 0.07, 0.16, 0.21);
    }
    B.boxE(LIME, E, uc - 0.3, uc + 0.3, ys + R0 - 0.15, ys + R0 + 0.55, 0, 0.36);        // keystone
    B.boxE(LIME, E, uc - 0.22, uc + 0.22, ys + R0 - 0.3, ys + R0 - 0.15, -0.3, 0.3, { top: false });
    for (const s of [-1, 1]) { // jamb pilasters + imposts, spandrel rosettes
      const u0 = s < 0 ? uc - R0 - 0.5 : uc + R0, u1 = u0 + 0.5;
      B.boxE(LIME, E, u0, u1, LAND, ys, 0, 0.2, { bottom: false });
      B.boxE(LIME, E, u0 - 0.06, u1 + 0.06, ys - 0.25, ys, 0, 0.28);
      for (let k = 1; k <= 3; k++) { const r = RK[k - 1]; B.boxE(LIME, E, s < 0 ? uc - r : uc + r - 0.0, s < 0 ? uc - r + 0.02 : uc + r + 0.0, ys - 0.25, ys, -0.3 * k, -0.3 * (k - 1), { ends: false }); }
      disc(LIME, E, uc + s * 2.45, 7.45, 0.36, 0, 0.12, 12);
      disc(LIME, E, uc + s * 2.45, 7.45, 0.18, 0.12, 0.2, 8);
    }
    // glazed screen grid (green #232c27): two pairs of double doors, transom bar 3 m above the landing,
    // rectangular lights to the springing, fanlight with radial bars + inner ring in the arch head
    const FR = K.paint('#232c27'), gd = GD + 0.02, gf = GD + 0.08;
    const bar = (u0, y0, u1, y1, w = 0.07) => { // straight bar in the screen plane
      const du = u1 - u0, dy = y1 - y0, L = Math.hypot(du, dy);
      const X = [E.tx * du / L, dy / L, E.tz * du / L], Yp = [-E.tx * dy / L, du / L, -E.tz * dy / L], Z = [E.nx, 0, E.nz];
      const c = P3(E, (u0 + u1) / 2, (y0 + y1) / 2, (gd + gf) / 2);
      const n0 = B.acc('paint').u.length; B.boxAxes('paint', c, X, Yp, Z, L / 2, w / 2, (gf - gd) / 2); K.repaint(B, FR, n0);
    };
    const yT = LAND + 3.0;
    K.pbox(B, FR, E, uc - AR, uc + AR, yT - 0.08, yT + 0.08, gd, gf);             // transom bar
    K.pbox(B, FR, E, uc - AR, uc + AR, ys - 0.05, ys + 0.05, gd, gf);              // springing bar
    K.pbox(B, FR, E, uc - AR, uc + AR, LAND, LAND + 0.08, gd, gf);
    for (const u of [-AR, 0, AR]) K.pbox(B, FR, E, uc + u - 0.08, uc + u + 0.08, LAND, ys, gd, gf); // frame posts / centre mullion
    for (const u of [-AR * 0.5, AR * 0.5]) K.pbox(B, FR, E, uc + u - 0.04, uc + u + 0.04, LAND, ys, gd, gf); // door meeting stiles / mullions
    for (const s of [-1, 1]) for (const m of [0.25, 0.75]) { // door leaves: kick rail, mid rail, push bar
      const cu = uc + s * AR * m;
      K.pbox(B, FR, E, cu - AR * 0.25, cu + AR * 0.25, LAND, LAND + 0.32, gd, gf);
      K.pbox(B, FR, E, cu - AR * 0.25, cu + AR * 0.25, LAND + 1.05, LAND + 1.11, gd, gf);
      K.pbox(B, K.paint('#9c8a5a'), E, cu - 0.25, cu + 0.25, LAND + 1.0, LAND + 1.05, gf, gf + 0.05);
    }
    for (const u of [-AR * 0.75, -AR * 0.25, AR * 0.25, AR * 0.75]) K.pbox(B, FR, E, uc + u - 0.03, uc + u + 0.03, yT, ys, gd, gf); // upper lights
    const FRr = 0.8;
    for (let i = 0; i < 10; i++) { // fanlight: inner ring + outer frame ring
      const a0 = (i / 10) * Math.PI, a1 = ((i + 1) / 10) * Math.PI;
      bar(uc + Math.cos(a0) * FRr, ys + Math.sin(a0) * FRr, uc + Math.cos(a1) * FRr, ys + Math.sin(a1) * FRr, 0.06);
      bar(uc + Math.cos(a0) * (AR - 0.05), ys + Math.sin(a0) * (AR - 0.05), uc + Math.cos(a1) * (AR - 0.05), ys + Math.sin(a1) * (AR - 0.05), 0.1);
    }
    for (const deg of [30, 60, 90, 120, 150]) { const a = (deg * Math.PI) / 180; bar(uc + Math.cos(a) * 0.1, ys + Math.sin(a) * 0.1, uc + Math.cos(a) * AR, ys + Math.sin(a) * AR, 0.06); }
    // steps: 6 risers out onto the sidewalk + cheek walls
    const s0 = uc - 2.0, s1 = uc + 2.0, nR = 6, tread = 0.38, rise = 0.18;
    for (let i = 0; i < nR; i++) B.boxE(LIME, E, s0, s1, 0, 0.15 + rise * (i + 1), 0, nR * tread - i * tread, { bottom: false });
    for (const s of [-1, 1]) {
      const a = s < 0 ? s0 - 0.35 : s1, b = a + 0.35;
      B.boxE(LIME, E, a, b, 0, 1.55, 0, 1.0, { bottom: false });
      B.boxE(LIME, E, a, b, 0, 0.9, 1.0, nR * tread, { bottom: false });
      // brass/iron handrail posts
      K.pbox(B, IRON, E, (s < 0 ? s0 + 0.25 : s1 - 0.25) - 0.025, (s < 0 ? s0 + 0.25 : s1 - 0.25) + 0.025, 0.4, 2.1, 1.9, 1.95);
    }
    // YMCA balcony over the portal at the 3rd-floor sill: stone slab on consoles, iron railing, four roundels
    const b0 = ef(CU - PITCH) - 1.25, b1 = ef(CU + PITCH) + 1.25, bu0 = Math.min(b0, b1), bu1 = Math.max(b0, b1), bd = 0.7;
    B.boxE(LIME, E, bu0, bu1, Y.belt1, Y.belt1 + 0.14, 0, bd + 0.05);
    for (let i = 0; i <= 4; i++) { const u = bu0 + 0.3 + ((bu1 - bu0 - 0.6) * i) / 4; B.boxE(LIME, E, u - 0.12, u + 0.12, Y.belt1 - 0.4, Y.belt1, 0.2, bd - 0.05, { top: false }); }
    K.pbox(B, IRON, E, bu0, bu1, Y.belt1 + 1.0, Y.belt1 + 1.06, bd - 0.03, bd + 0.03);
    K.pbox(B, IRON, E, bu0, bu1, Y.belt1 + 0.14, Y.belt1 + 1.0, bd - 0.01, bd);       // solid iron band behind roundels
    for (const s of [bu0, bu1]) railPanel(PE(E, s, 0), PE(E, s, bd), Y.belt1 + 0.14, 0.9);
    const letters = ['Y', 'M', 'C', 'A'];
    for (let i = 0; i < 4; i++) {
      const rect = K.sign(letters[i], {
        h: 128, w: 128, draw: (g, x, y, w, h) => {
          g.strokeStyle = '#b9b2a3'; g.lineWidth = 9; g.beginPath(); g.arc(x + w / 2, y + h / 2, w * 0.42, 0, Math.PI * 2); g.stroke();
          g.lineWidth = 4; g.beginPath(); g.arc(x + w / 2, y + h / 2, w * 0.34, 0, Math.PI * 2); g.stroke();
          g.fillStyle = '#c4bdae'; g.font = 'bold 62px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(letters[i], x + w / 2, y + h / 2 + 3);
        },
      });
      const u = bu0 + ((bu1 - bu0) * (i + 0.5)) / 4;
      K.signAt(B, rect, E, u, Y.belt1 + 0.12, 0.92, bd + 0.02);
    }
    // lamp standards with "175" pole banners either side of the steps
    for (const s of [-1, 1]) {
      const u = uc + s * 2.75, [x, z] = PE(E, u, 1.1);
      const n0 = B.acc('paint').u.length;
      B.cyl('paint', x, z, 0.15, 4.3, 0.07, 0.045, 8, false); K.repaint(B, IRON, n0);
      B.cyl('lampGlow', x, z, 4.3, 4.75, 0.14, 0.17, 8, true);
      K.pboxW(B, IRON, x, z, 0.42, 0.42, 4.75, 4.85);
      const bn = K.sign('175', {
        h: 256, w: 80, draw: (g, x0, y0, w, h) => {
          g.fillStyle = '#1f8a5a'; g.fillRect(x0, y0, w, h * 0.45); g.fillStyle = '#1c5aa8'; g.fillRect(x0, y0 + h * 0.45, w, h * 0.55);
          g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 30px Helvetica, Arial, sans-serif';
          g.fillText('175', x0 + w / 2, y0 + h * 0.2); g.font = 'bold 15px Helvetica, Arial, sans-serif'; g.fillText('YEARS', x0 + w / 2, y0 + h * 0.32);
          g.font = 'bold 44px Helvetica, Arial, sans-serif'; g.fillText('Y', x0 + w / 2, y0 + h * 0.72);
        },
      });
      // banner hangs perpendicular to the facade from two arms
      const Eb = frameN(x, z, E.tx * s, E.tz * s);
      K.pbox(B, IRON, Eb, -0.02, 0.02, 3.95, 3.99, 0, 0.75);
      K.pbox(B, IRON, Eb, -0.02, 0.02, 2.05, 2.09, 0, 0.75);
      void Eb;
      const Ep = edgeFrame(PE(E, u, 1.1 + 0.05), PE(E, u, 1.1 + 0.72));
      K.signAt(B, bn, Ep, 0.34, 2.0, 2.0, 0.0);
      ctx.colliders.addCircle(x, z, 0.2, 0, 4.5);
    }
  }

  // ------------------------------------------------------------------ east return (E5), 28 m part e = 0..14 from NE corner
  {
    const E = E5, uA = e2u(DEPTH), uB = L5;
    const lower = [], base = [], upper = [];
    const cols = [7.0, 9.4, 11.8];
    for (const e of cols) {
      const u = e2u(e);
      for (let i = 0; i < 5; i++) upperWindow(E, u, i, upper, { orn: false });
      if (e === 7.0) {
        const h = { u0: u - 0.6, u1: u + 0.6, y0: 0.15, y1: 3.2, glass: WIN, cell: 1 };
        lower.push(h); base.push(h);
        K.pbox(B, TEALD, E, u - 0.6, u + 0.6, 0.15, 3.0, -0.2, -0.15);
      } else lower.push({ u0: u - 0.75, u1: u + 0.75, y0: Y.gfSill, y1: Y.gfHead, glass: WIN, cell: cell() });
      lower.push({ u0: u - WIN_W / 2, u1: u + WIN_W / 2, y0: Y.f2Sill, y1: Y.f2Head, glass: WIN, cell: cell() });
    }
    holedWall(B, LIME, E, 0, 0, Y.base, base, { reveal: 0.25, revealMat: LIME, u0: uA, u1: uB });
    holedWall(B, BRICK, E, 0, Y.base, Y.belt0, lower, { reveal: 0.25, revealMat: BRICK, u0: uA, u1: uB });
    holedWall(B, BRICK, E, 0, Y.belt1, Y.frieze, upper, { reveal: 0.25, revealMat: BRICK, u0: uA, u1: uB });
    B.boxE(LIME, E, uA, uB, 0, 0.45, 0, 0.12, { bottom: false });
    B.boxE(LIME, E, uA, uB, Y.base - 0.2, Y.base + 0.05, 0, 0.14, { bottom: false });
    B.boxE(LIME, E, uA, uB, Y.belt0, Y.belt1, 0, 0.2);
    B.boxE(LIME, E, uA, uB, Y.frieze, Y.cor0, -0.01, 0.06, { bottom: false });
    B.boxE(LIME, E, uA, uB, Y.cor0, Y.cor0 + 0.22, 0, 0.3);
    for (let u = uA + 0.15; u < uB; u += 0.32) B.boxE(LIME, E, u, u + 0.16, Y.cor0 + 0.22, Y.cor0 + 0.42, 0.3, 0.45, { top: false });
    B.boxE(LIME, E, uA, uB, Y.cor0 + 0.42, Y.cor0 + 0.52, 0, 0.42);
    for (let u = uA + 0.4; u < uB - 0.2; u += 0.95) B.boxE(LIME, E, u - 0.09, u + 0.09, Y.cor0 + 0.52, Y.cor0 + 0.75, 0.42, 0.85, { top: false });
    B.boxE(LIME, E, uA, uB, Y.cor0 + 0.75, Y.cor1 - 0.18, 0, 0.95);
    B.boxE(LIME, E, uA, uB, Y.cor1 - 0.18, Y.cor1, 0, 1.05);
    B.boxE(LIME, E, uA, uB, Y.cor1, Y.par, -0.35, 0.05);
    for (let u = uA + 0.3; u < uB - 0.1; u += 0.6) B.boxE(LIME, E, u - 0.1, u + 0.1, Y.par, Y.par + 0.28, 0.6, 0.85);
    // vertical banners on the blank wall next to the corner
    const banner = (txt1, txt2, col) => K.sign(txt1, {
      h: 512, w: 96, draw: (g, x, y, w, h) => {
        g.fillStyle = col; g.fillRect(x, y, w, h);
        g.save(); g.translate(x + w / 2, y + h * 0.36); g.rotate(Math.PI / 2);
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 26px Helvetica, Arial, sans-serif';
        g.fillText(txt1, 0, -16, h * 0.66); g.fillText(txt2, 0, 18, h * 0.66); g.restore();
        g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(x + 22, y + h * 0.74, w - 44, 40);
        g.fillStyle = '#fff'; g.font = 'bold 26px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('175', x + w / 2, y + h * 0.74 + 21); g.font = 'bold 54px Helvetica, Arial, sans-serif'; g.fillText('Y', x + w / 2, y + h * 0.9);
      },
    });
    const bT = banner('YMCA OF GREATER BOSTON', '175 YEARS', '#22a6ad'), bB = banner('YMCA OF GREATER BOSTON', '175 YEARS', '#1f5fc4');
    K.signAt(B, bT, E, e2u(2.1), 14.4, 9.6, 0.06);
    K.signAt(B, bB, E, e2u(4.4), 14.4, 9.6, 0.06);
    // fire escape over e = 8.2 .. 13.0 (floors 2..7) with stair flights and drop ladder
    const fa = e2u(13.0), fb = e2u(8.2), fd = 1.15;
    const levels = [Y.f2Sill - 0.1, ...[0, 1, 2, 3, 4].map((i) => upY(i) + Y.upSill - 0.1)];
    for (let j = 0; j < levels.length; j++) {
      const y = levels[j];
      K.pbox(B, IRON, E, fa, fb, y - 0.06, y, 0.02, fd);
      railPanel(PE(E, fa, fd), PE(E, fb, fd), y, 0.95);
      railPanel(PE(E, fa, 0.02), PE(E, fa, fd), y, 0.95);
      railPanel(PE(E, fb, 0.02), PE(E, fb, fd), y, 0.95);
      for (const u of [fa, fb]) K.pbox(B, IRON, E, u - 0.03, u + 0.03, y - 0.5, y, fd - 0.06, fd, { top: false });
      if (j > 0) { // stair flight from the level below (slanted stringer pair)
        const y0 = levels[j - 1];
        const ua = j % 2 ? fa + 0.4 : fb - 0.4, ub = j % 2 ? fb - 1.2 : fa + 1.2;
        const pa = P3(E, ua, y0, fd - 0.35), pb = P3(E, ub, y, fd - 0.35);
        const qa = P3(E, ua, y0, 0.35), qb = P3(E, ub, y, 0.35);
        B.quad('sign', pa, pb, [pb[0], pb[1] + 0.9, pb[2]], [pa[0], pa[1] + 0.9, pa[2]], [railRect.u0, railRect.v0], [railRect.u1, railRect.v0], [railRect.u1, railRect.v1], [railRect.u0, railRect.v1]);
        const sw = [IRON.u, IRON.v];
        B.quad('paint', pa, pb, qb, qa, sw, sw, sw, sw);
        B.quad('paint', qa, qb, pb, pa, sw, sw, sw, sw);
      }
    }
    // drop ladder below the lowest platform
    const lu = (fa + fb) / 2;
    for (const s of [-0.22, 0.22]) K.pbox(B, IRON, E, lu + s - 0.025, lu + s + 0.025, 2.6, levels[0], fd - 0.1, fd - 0.05);
    for (let y = 2.8; y < levels[0]; y += 0.3) K.pbox(B, IRON, E, lu - 0.22, lu + 0.22, y, y + 0.03, fd - 0.1, fd - 0.06);
    // 12 m part of the east face (e = 14 .. 18.7): plain brick on the water table, simple coping
    const u12 = e2u(DEPTH);
    B.boxE(LIME, E, 0, u12, 0, Y.base, -0.01, 0.0, { bottom: false, top: false, ends: false });
    B.boxE(LIME, E, 0, u12, Y.base - 0.2, Y.base + 0.05, 0, 0.14, { bottom: false });
    const h12 = [];
    for (const yy of [6.25, 9.6]) h12.push({ u0: u12 / 2 - 0.65, u1: u12 / 2 + 0.65, y0: yy, y1: yy + 1.9, glass: WIN, cell: cell() });
    holedWall(B, BRICK, E, 0, Y.base, 12.0, h12, { reveal: 0.22, revealMat: BRICK, u0: 0, u1: u12 });
    B.boxE(LIME, E, 0, u12, 12.0, 12.35, -0.3, 0.08);
  }

  // ------------------------------------------------------------------ rear wall of the front bar (faces the court / East Village)
  {
    const E = ER, holes = [];
    for (const { u } of AX) for (let i = 1; i < 5; i++) {
      const y0 = upY(i) + Y.upSill;
      holes.push({ u0: LF - u - 0.7, u1: LF - u + 0.7, y0, y1: y0 + 2.0, glass: WIN, cell: cell() });
    }
    holedWall(B, BRICK, E, 0, 5.0, Y.cor1, holes, { reveal: 0.2, revealMat: BRICK, u0: 0, u1: E.L });
    B.boxE(LIME, E, 0, E.L, Y.cor1 - 0.35, Y.par, -0.35, 0.12);
    // end wall at the Hastings boundary (hidden by Hastings Hall when present)
    const EH = edgeFrame(W(LF, 0), W(LF, -DEPTH));
    B.quad(BRICK, P3(EH, 0, 0), P3(EH, EH.L, 0), P3(EH, EH.L, Y.par), P3(EH, 0, Y.par), [0, 0], [EH.L, 0], [EH.L, Y.par], [0, Y.par]);
  }
  // front-bar roof + parapet backs, penthouse, flagpole
  B.flat(ROOF, [W(0, 0), W(LF, 0), W(LF, -DEPTH), W(-0.97, -DEPTH)].map(([x, z]) => [x, z]), Y.roof);
  B.prism(BRICK, [W(40.8, -6.3), W(LF, -6.3), W(LF, -16.1), W(40.8, -16.1)], Y.roof, 32.4, { top: true, topMat: ROOF });
  B.prism(LIME, [W(40.6, -6.1), W(LF, -6.1), W(LF, -16.3), W(40.6, -16.3)], 32.4, 32.7, { top: true });
  {
    const [x, z] = W(CU, -1.6);
    const n0 = B.acc('paint').u.length;
    B.cyl('paint', x, z, Y.roof, 37.2, 0.09, 0.05, 8, true); K.repaint(B, K.paint('#d8d8d4'), n0);
    const flag = K.sign('', {
      h: 120, w: 190, draw: (g, x0, y0, w, h) => {
        for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#b22234'; g.fillRect(x0, y0 + (i * h) / 13, w, h / 13 + 1); }
        g.fillStyle = '#3c3b6e'; g.fillRect(x0, y0, w * 0.4, h * 7 / 13);
        g.fillStyle = '#fff'; for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) g.fillRect(x0 + 5 + i * 12, y0 + 5 + j * 12, 3, 3);
      },
    });
    const Efl = edgeFrame([x, z], [x + E5.nx, z + E5.nz]); // flag streams ENE (prevailing breeze in the refs)
    K.signAt(B, flag, Efl, 1.0, 35.6, 1.35, 0.0);
  }

  // ------------------------------------------------------------------ rooftop sign "175 YEARS / YMCA" (faces ENE)
  {
    const [cx, cz] = W(16.0, -7.2);
    const Es = frameN(cx, cz, E5.nx, E5.nz);
    const y0 = Y.roof, w = 6.0, yT = 35.0, yM = 31.4;
    for (const u of [-w + 0.4, -2.0, 2.0, w - 0.4]) { // lattice columns (pairs front/back)
      K.pbox(B, STEEL, Es, u - 0.08, u + 0.08, y0, yT + 0.1, -0.1, 0.06);
      K.pbox(B, STEEL, Es, u - 0.08, u + 0.08, y0, yM + 1.2, -1.6, -1.44);
      K.pbox(B, STEEL, Es, u - 0.05, u + 0.05, y0 + 0.6, y0 + 0.66, -1.5, 0); // ties
      K.pbox(B, STEEL, Es, u - 0.05, u + 0.05, yM, yM + 0.06, -1.5, 0);
    }
    for (const y of [28.45, yM - 0.05, yM + 2.2, yT]) K.pbox(B, STEEL, Es, -w, w, y, y + 0.1, -0.12, 0.0);
    for (let i = 0; i < 8; i++) { // diagonal lattice bracing as thin slanted strips
      const u0 = -w + (2 * w * i) / 8, u1 = -w + (2 * w * (i + 1)) / 8, ya = i % 2 ? 28.5 : yM, yb = i % 2 ? yM : 28.5;
      const p0 = P3(Es, u0, ya, -0.14), p1 = P3(Es, u1, yb, -0.14), sw = [STEEL.u, STEEL.v];
      B.quad('paint', p0, p1, [p1[0], p1[1] + 0.08, p1[2]], [p0[0], p0[1] + 0.08, p0[2]], sw, sw, sw, sw);
    }
    const ymca = K.sign('YMCA', { font: 'bold 150px Helvetica, Arial, sans-serif', fg: '#c8202c', h: 170, pad: 10, draw: (g, x, y, ww, h) => {
      g.font = 'bold 150px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 10; g.strokeStyle = '#f2efe8'; g.strokeText('YMCA', x + ww / 2, y + h / 2 + 6); g.fillStyle = '#c8202c'; g.fillText('YMCA', x + ww / 2, y + h / 2 + 6);
    } });
    const yrs = K.sign('175 YEARS', { font: 'bold 64px Helvetica, Arial, sans-serif', fg: '#f4f1ea', h: 72, pad: 8, letterSpacing: 6 });
    const hY = Math.min(3.8, (2 * w - 0.4) / ymca.aspect);
    K.signAt(B, ymca, Es, 0, 28.6, hY, 0.06, true);
    K.signAt(B, yrs, Es, 0, 28.6 + hY + 0.25, 1.25, 0.06, true);
  }

  // ------------------------------------------------------------------ rear blocks (BPDA massing)
  const blocks = [
    { h: 17.2, p: [[-1.3, -18.6], [-6.4, -18.6], [-7.5, -25.2], [-12.3, -41.7], [-9.4, -42.3], [24.4, -42.0], [24.4, -31.5], [18, -31.5], [18, -18.6]], win: [0, 1, 2] },
    { h: 12.0, p: [[-0.97, -DEPTH], [18, -DEPTH], [18, -18.6], [-1.3, -18.6]] },
    { h: 5.1, p: [[18, -DEPTH], [24.4, -DEPTH], [24.4, -31.5], [18, -31.5]] },
    { h: 12.0, p: [[24.4, -DEPTH], [52.2, -DEPTH], [52.2, -39.1], [26.3, -39.3], [26.5, -42.0], [24.4, -42.0]] },
    { h: 6.2, p: [[52.2, -DEPTH], [57.5, -DEPTH], [56.7, -39.1], [52.2, -39.1]] },
  ];
  for (const bl of blocks) {
    const pts = bl.p.map(([u, d]) => W(u, d)); // already clockwise-on-map? enforce via edge normal test below
    let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
    const ring = area > 0 ? pts.slice().reverse() : pts;
    const winEdges = new Set();
    if (bl.win) { // windowed alley/jog walls: edges whose outward normal points roughly east/north-east
      for (let i = 0; i < ring.length; i++) { const E = edgeFrame(ring[i], ring[(i + 1) % ring.length]); if (E.nx > 0.3 && E.L > 4) winEdges.add(i); }
    }
    for (let i = 0; i < ring.length; i++) {
      const E = edgeFrame(ring[i], ring[(i + 1) % ring.length]);
      if (E.L < 0.05) continue;
      if (winEdges.has(i)) {
        const holes = [];
        for (let u = 1.6; u < E.L - 1.0; u += 2.9) for (const yy of [2.2, 5.6, 9.0, 12.4]) holes.push({ u0: u - 0.6, u1: u + 0.6, y0: yy, y1: yy + 1.8, glass: WIN, cell: cell() });
        holedWall(B, BRICK, E, 0, 0, bl.h, holes, { reveal: 0.18, revealMat: BRICK, u0: 0, u1: E.L });
      } else B.quad(BRICK, P3(E, 0, 0), P3(E, E.L, 0), P3(E, E.L, bl.h), P3(E, 0, bl.h), [0, 0], [E.L, 0], [E.L, bl.h], [0, bl.h], [E.nx, 0, E.nz]);
      B.boxE(LIME, E, 0, E.L, bl.h, bl.h + 0.3, -0.3, 0.05, { ends: false }); // coping
    }
    B.flat(ROOF, ring, bl.h);
  }
  // rooftop mechanical units / skylight (BPDA 18.7-20.4 m on the 17.2 m block, 15.7 m on the 12 m block)
  for (const [u0, u1, d0, d1, y0, y1] of [
    [1.6, 2.6, -30.1, -23.1, 17.2, 19.5], [6.6, 8.6, -33.4, -27.6, 17.2, 19.0], [10.3, 14.9, -25.3, -23.7, 17.2, 18.8],
    [12.0, 14.0, -34.3, -29.2, 17.2, 18.7], [16.0, 17.0, -33.9, -28.1, 17.2, 18.8], [-10.3, -8.0, -35.0, -23.4, 17.2, 18.9],
    [46.8, 50.0, -27.4, -20.5, 12.0, 13.4],
  ]) {
    const pts = [W(u0, d0), W(u1, d0), W(u1, d1), W(u0, d1)];
    const n0 = B.acc('paint').u.length; B.prism('paint', pts, y0, y1, { top: true }); K.repaint(B, MECH, n0);
  }
  { // pyramid skylight on the 12 m roof (Esri)
    const c = W(48.4, -24.0), sw = [K.paint('#5c6a70').u, K.paint('#5c6a70').v];
    const q = [W(46.8, -20.5), W(50.0, -20.5), W(50.0, -27.4), W(46.8, -27.4)];
    for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; B.tri('paint', [a[0], 13.4, a[1]], [b[0], 13.4, b[1]], [c[0], 15.7, c[1]], sw, sw, sw, [0, 1, 0]); }
  }

  K.flush(B, 'ymca', { maxDraws: 12, maxTris: 60000 });

  // ------------------------------------------------------------------ colliders, walkable steps, label
  const myPoly = [[0, 0], [-1.3, -18.7], [-6.4, -18.6], [-7.5, -25.2], [-12.3, -41.7], [-9.4, -42.3], [26.7, -41.7], [26.1, -39.3],
    [56.7, -39.1], [LF, 0], [CU + 1.5, 0], [CU + 1.5, -0.95], [CU - 1.5, -0.95], [CU - 1.5, 0]].map(([u, d]) => W(u, d));
  K.collide(myPoly, 0, Y.par);
  {
    const uc = CU, s0 = uc - 2.0, s1 = uc + 2.0, nR = 6, tread = 0.38, rise = 0.18;
    const stair = [W(s0, -0.95), W(s1, -0.95), W(s1, nR * tread), W(s0, nR * tread)];
    ctx.walkable.addFn(stair, (x, z) => {
      const d = (x - O[0]) * N[0] + (z - O[1]) * N[1];
      if (d <= 0.4) return 0.15 + rise * nR;
      const s = Math.max(0, Math.min(nR, Math.floor((nR * tread - d) / tread) + 1));
      return 0.15 + rise * s;
    });
    for (const s of [-1, 1]) { const a = s < 0 ? s0 - 0.35 : s1; ctx.colliders.addPolygon([W(a, 0), W(a + 0.35, 0), W(a + 0.35, nR * tread), W(a, nR * tread)], 0, 1.5); }
  }
  const [tx, tz] = W(CU, 4.5), [ex, ez] = W(CU, 0), [lx, lz] = W(28, -9);
  const labelPoly = [[0, 0], [-1.3, -18.7], [-12.3, -41.7], [-9.4, -42.3], [26.7, -41.7], [56.7, -39.1], [LF, 0]].map(([u, d]) => W(u, d));
  K.label({ name: 'Huntington YMCA', zh: '亨廷顿基督教青年会', poly: labelPoly, x: lx, z: lz, teleport: { x: tx, z: tz, yaw: yawTo(tx, tz, ex, ez) } });
}
