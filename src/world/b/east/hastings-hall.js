// Hastings Hall (Northeastern University), 320 Huntington Ave — the west wing of the Huntington YMCA block.
// Round-2 1:1 module (east region). Research: research/buildings/hastings-hall/ (spec.md, spec.json, compare-*.png).
//
// Verified on references (Mapillary 2026-11 panoramas on Huntington Ave, 2019 photos on St Botolph St, Esri aerial):
//  * OSM w668276987 lies inside the YMCA outline (w29865786); the ymca module builds the YMCA minus this footprint.
//    Hastings = the west 21.6 m of the Huntington front (u = 58..79.6 in the YMCA frame) + a 61.7 m wing to St Botolph St.
//  * Huntington front: ONE facade with the YMCA. Same 2.85 m axes centred on the YMCA portal (Hastings has k = 7..12),
//    same floor lines / water table / balconettes / belt / ornament panels / frieze / dentil-modillion cornice /
//    antefixes, same materials (K.mat keys shared with ymca.js). Entrance "320" between axes 10 and 11 (u = 69.7):
//    limestone surround with a capped lintel, up 5 steps, dark double doors with a glazed transom.
//    Blank brick from the last axis (u 74.0) to the west corner (u 79.6).
//  * West face on the 5 m alley to Dodge Hall: buff brick (Esri), ~20 window axes; full cornice returns for 14 m.
//  * St Botolph end (south face + the exposed south part of the east face): orange-red brick with limestone lintels /
//    sills, tall ground-floor openings, an entrance with steps + ramp at the west end (2019 Mapillary, St Botolph St).
//  * Roof 27.6 m (BPDA 27.0-29.0, terrain), light well at the NE (BPDA 21.4 m), stair tower at the SE (BPDA 35.5 m).
import { eastKit, edgeFrame, P3, yawTo, holedWall } from './_kit/index.js';
import { canvasTexture, rng } from '../../../core/util.js';

export const meta = {
  name: 'Hastings Hall (NEU)', zh: '东北大学黑斯廷斯宿舍', region: 'east',
  sources: [
    'mapillary:1936730597758264', 'mapillary:1627429398531225', 'mapillary:1003660948848415', 'mapillary:1792834411945563',
    'mapillary:1649953455210274', 'mapillary:257970805971532', 'mapillary:481010269770947', 'mapillary:1217269238691616',
    'bpda:BOS-B8RS9-8GY8J-DONID',
  ],
};
export const replaces = ['w668276987'];

// ---------------------------------------------------------------- YMCA local frame (identical to ymca.js)
const O = [187.0, -128.7];
const T = [-0.888059, 0.459730];
const N = [-0.459730, -0.888059];
const W = (u, d) => [O[0] + T[0] * u + N[0] * d, O[1] + T[1] * u + N[1] * d];
const PITCH = 2.85, CU = 39.8;
const U0 = 58.0, U1 = 79.6;                 // Hastings part of the Huntington front
const UE = CU + 10.5 * PITCH;               // Hastings entrance axis (between k = 10 and 11) = 69.725
const Y = {
  base: 1.75, gfSill: 2.0, gfHead: 5.2, f2Sill: 6.25, f2Head: 8.6,
  belt0: 9.35, belt1: 9.9, fl: 3.25, upSill: 0.25, upH: 2.2,
  frieze: 25.9, cor0: 26.5, cor1: 27.65, roof: 27.6, par: 28.1,
};
const upY = (i) => Y.belt1 + Y.fl * i;
const WIN_W = 1.45, GF_W = 1.7;
// OSM corners: front east (= YMCA boundary), front west, rear west, rear east
const PA = [135.5, -102.0], PB = [116.3, -92.1], PC = [147.1, -38.6], PD = [165.8, -48.4];

// same window atlas as ymca.js (registered under the same key: whichever module builds first provides it)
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
      g.fillRect(x, y + c / 2 - f * 0.6, c, f * 1.2);
      for (const q of [1, 2]) g.fillRect(x + (c * q) / 3 - m, y, 2 * m, c);
      for (const q of [1, 3]) g.fillRect(x, y + (c * q) / 4 - m, c, 2 * m);
    }
  };
  const map = canvasTexture(512, 512, draw(false)), em = canvasTexture(256, 256, draw(true));
  return new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: em, emissiveIntensity: 0, roughness: 0.2, metalness: 0.3 });
}

export async function build(ctx) {
  const K = eastKit(ctx);
  const B = K.builder();
  const BRICK = K.mat('brick', '#c0ad8f');      // buff brick, same key as ymca.js (shade samples #6a5a4a-#7e7064 lifted like the YMCA)
  const LIME = K.mat('limestone', '#cdc1aa');   // limestone, same key as ymca.js
  const RED = K.mat('brick', '#a35f44');        // St Botolph end: orange-red brick (sunlit 2019 refs)
  K.addMaterial('ymcaWin', ymcaWindows(ctx.THREE), { night: 0.9, shadow: false });
  const WIN = 'ymcaWin', ROOF = K.mat('plain', '#cfcdc6'); // white membrane roof (Esri)
  const IRON = K.paint('#1c1f1e'), WOOD = K.paint('#2a241e'), BRONZE = K.paint('#4a3d2a'), MECH = K.paint('#9a9a96'), AC = K.paint('#d4d2cb');
  let cn = 3; const cell = () => (cn++ * 7) % 16;

  const EF = edgeFrame(O, W(U0, 0));            // front frame exactly as ymca.js (u from the YMCA NE corner)
  const EW = edgeFrame(PB, PC);                 // west face (alley), a = front corner
  const ES = edgeFrame(PC, PD);                 // St Botolph face, a = west corner
  const EE = edgeFrame(PD, PA);                 // east face, a = St Botolph corner, b = YMCA front
  const PE = (E, u, d) => { const p = P3(E, u, 0, d); return [p[0], p[2]]; };

  // ------------------------------------------------------------------ helpers (same parts as ymca.js)
  const railRect = K.sign('', {
    h: 64, w: 256, draw: (g, x, y, w, h) => {
      g.fillStyle = '#1b1d1d';
      g.fillRect(x, y, w, 6); g.fillRect(x, y + h - 6, w, 6); g.fillRect(x, y + 14, w, 3);
      for (let i = 0; i <= 16; i++) g.fillRect(x + (i * (w - 4)) / 16, y, 4, h);
      for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(x + ((i + 0.5) * (w - 4)) / 16 + 2, y + h - 14, 5, 0, Math.PI * 2); g.lineWidth = 2; g.strokeStyle = '#1b1d1d'; g.stroke(); }
    },
  });
  const railPanel = (p, q, y0, h) => {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]); const rep = Math.max(1, Math.round(L / 1.2));
    for (let i = 0; i < rep; i++) {
      const a = [p[0] + (q[0] - p[0]) * i / rep, p[1] + (q[1] - p[1]) * i / rep], b = [p[0] + (q[0] - p[0]) * (i + 1) / rep, p[1] + (q[1] - p[1]) * (i + 1) / rep];
      B.quad('sign', [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y0 + h, b[1]], [a[0], y0 + h, a[1]],
        [railRect.u0, railRect.v0], [railRect.u1, railRect.v0], [railRect.u1, railRect.v1], [railRect.u0, railRect.v1]);
    }
  };
  const upperWindow = (E, u, i, holes, { orn = true, w = WIN_W } = {}) => {
    const y0 = upY(i) + Y.upSill, y1 = y0 + Y.upH;
    holes.push({ u0: u - w / 2, u1: u + w / 2, y0, y1, glass: WIN, cell: cell() });
    B.boxE(LIME, E, u - w / 2 - 0.14, u + w / 2 + 0.14, y0 - 0.15, y0, -0.02, 0.11);
    B.boxE(LIME, E, u - w / 2 - 0.1, u + w / 2 + 0.1, y1, y1 + 0.2, -0.02, 0.05, { bottom: false });
    if (orn && i < 4) {
      const yb = y1 + 0.32;
      B.boxE(LIME, E, u - 0.62, u + 0.62, yb, yb + 0.5, -0.02, 0.035, { bottom: false });
      for (const s of [-0.38, 0, 0.38]) B.boxE(LIME, E, u + s - 0.09, u + s + 0.09, yb + 0.16, yb + 0.34, 0.035, 0.085);
      for (const s of [-1, 1]) B.boxE(LIME, E, u + s * (w / 2 + 0.06) - 0.09, u + s * (w / 2 + 0.06) + 0.09, y1 + 0.02, y1 + 0.18, 0.05, 0.1);
    }
  };
  const balconette = (E, u, yb) => {
    const pts = [[-0.86, 0.02], [-0.72, 0.3], [-0.38, 0.44], [0.38, 0.44], [0.72, 0.3], [0.86, 0.02]].map(([s, d]) => PE(E, u + s, d));
    for (let i = 0; i < pts.length - 1; i++) railPanel(pts[i], pts[i + 1], yb, 0.85);
    K.pbox(B, IRON, E, u - 0.8, u + 0.8, yb - 0.06, yb, 0, 0.42);
    for (const s of [-0.5, 0.5]) K.pbox(B, IRON, E, u + s - 0.03, u + s + 0.03, yb - 0.4, yb - 0.06, 0, 0.3, { top: false });
  };
  /** first value of the series a0 + n*step that is >= x (keeps the YMCA's dentil/modillion/antefix rhythm across the seam) */
  const phase = (a0, step, x) => a0 + Math.ceil((x - a0) / step - 1e-9) * step;
  /** YMCA cornice stack on frame E over [p, q]; extA/extB: extend the projecting layers past a / b (outside corner) */
  const cornice = (E, p, q, { extA = false, extB = false, ph = null } = {}) => {
    const ex = (d) => [p - (extA ? d : 0), q + (extB ? d : 0)];
    let [a, b] = ex(0.06); B.boxE(LIME, E, a, b, Y.frieze, Y.cor0, -0.01, 0.06, { bottom: false });
    [a, b] = ex(0.3); B.boxE(LIME, E, a, b, Y.cor0, Y.cor0 + 0.22, 0, 0.3);
    for (let u = ph ? phase(0.15, 0.32, p) : p + 0.15; u + 0.16 <= q + (extB ? 0.3 : 0); u += 0.32) B.boxE(LIME, E, u, u + 0.16, Y.cor0 + 0.22, Y.cor0 + 0.42, 0.3, 0.45, { top: false });
    [a, b] = ex(0.42); B.boxE(LIME, E, a, b, Y.cor0 + 0.42, Y.cor0 + 0.52, 0, 0.42);
    for (let u = ph ? phase(0.4, 0.95, p - 0.2) : p + 0.4; u < q - 0.2; u += 0.95) B.boxE(LIME, E, u - 0.09, u + 0.09, Y.cor0 + 0.52, Y.cor0 + 0.75, 0.42, 0.85, { top: false });
    [a, b] = ex(0.95); B.boxE(LIME, E, a, b, Y.cor0 + 0.75, Y.cor1 - 0.18, 0, 0.95);
    [a, b] = ex(1.05); B.boxE(LIME, E, a, b, Y.cor1 - 0.18, Y.cor1, 0, 1.05);
    B.boxE(LIME, E, p, q, Y.cor1, Y.par, -0.35, 0.05);
    for (let u = ph ? phase(0.3, 0.6, p - 0.1) : p + 0.3; u < q - 0.1; u += 0.6) B.boxE(LIME, E, u - 0.1, u + 0.1, Y.par, Y.par + 0.28, 0.6, 0.85);
  };

  // ------------------------------------------------------------------ Huntington front (continues the YMCA, u 58 .. 79.6)
  const LAND = 1.0, nR = 5, rise = (LAND - 0.15) / nR, tread = 0.32;
  {
    const E = EF, lower = [], base = [], upper = [];
    for (let k = 7; k <= 12; k++) {
      const u = CU + PITCH * k;
      for (let i = 0; i < 5; i++) upperWindow(E, u, i, upper);
      if (k !== 10 && k !== 11) {
        lower.push({ u0: u - GF_W / 2, u1: u + GF_W / 2, y0: Y.gfSill, y1: Y.gfHead, glass: WIN, cell: cell() });
        B.boxE(LIME, E, u - GF_W / 2 - 0.1, u + GF_W / 2 + 0.1, Y.gfSill - 0.12, Y.gfSill, -0.02, 0.1);
        if (k === 8 || k === 9) K.pbox(B, AC, E, u - 0.33, u + 0.33, Y.gfSill + 0.02, Y.gfSill + 0.44, -0.12, 0.22); // window AC units (refs)
      }
      lower.push({ u0: u - WIN_W / 2, u1: u + WIN_W / 2, y0: Y.f2Sill, y1: Y.f2Head, glass: WIN, cell: cell() });
      B.boxE(LIME, E, u - WIN_W / 2 - 0.1, u + WIN_W / 2 + 0.1, Y.f2Sill - 0.12, Y.f2Sill, -0.02, 0.08);
      balconette(E, u, Y.f2Sill);
    }
    // entrance opening (recessed doors)
    const door = { u0: UE - 1.0, u1: UE + 1.0, y0: LAND, y1: 4.85, glass: WIN, cell: 6 };
    base.push(door); lower.push(door);
    holedWall(B, LIME, E, 0, 0, Y.base, base, { reveal: 0.5, revealMat: LIME, u0: U0, u1: U1 });
    holedWall(B, BRICK, E, 0, Y.base, Y.belt0, lower, { reveal: 0.28, revealMat: BRICK, u0: U0, u1: U1 });
    B.boxE(BRICK, E, U0, U1, Y.belt0, Y.belt1, -0.05, 0, { top: false, bottom: false, ends: false }); // wall behind the belt
    holedWall(B, BRICK, E, 0, Y.belt1, Y.frieze, upper, { reveal: 0.26, revealMat: BRICK, u0: U0, u1: U1 });
    // water table broken at the steps; belt course; frieze + cornice + antefixes (wrap the west corner)
    for (const [p, q] of [[U0, UE - 1.95], [UE + 1.95, U1]]) {
      B.boxE(LIME, E, p, q + (q === U1 ? 0.12 : 0), 0, 0.45, 0, 0.12, { bottom: false });
      B.boxE(LIME, E, p, q + (q === U1 ? 0.14 : 0), Y.base - 0.2, Y.base + 0.05, 0, 0.14, { bottom: false });
    }
    B.boxE(LIME, E, U0, U1 + 0.2, Y.belt0, Y.belt1, 0, 0.2);
    cornice(E, U0, U1, { extB: true, ph: true });

    // entrance surround (limestone): jambs, lintel, capped cornice; landing, steps, handrails, doors, "320"
    const s0 = UE - 1.85, s1 = UE + 1.85;
    for (const [a, b] of [[s0, UE - 1.0], [UE + 1.0, s1]]) B.boxE(LIME, E, a, b, 0.45, 5.2, 0, 0.16, { bottom: false });
    B.boxE(LIME, E, s0 - 0.05, s1 + 0.05, 4.85, 5.55, 0, 0.2);                 // lintel
    B.boxE(LIME, E, s0 - 0.15, s1 + 0.15, 5.55, 5.7, 0, 0.3);                  // bed moulding
    B.boxE(LIME, E, s0 - 0.25, s1 + 0.25, 5.7, 5.95, 0, 0.4);                  // cap
    for (const s of [s0 + 0.12, s1 - 0.12]) B.boxE(LIME, E, s - 0.1, s + 0.1, 4.95, 5.4, 0.2, 0.26); // ears
    B.boxE(LIME, E, UE - 1.0, UE + 1.0, 0, LAND, -0.5, 0, { bottom: false }); // landing in the recess
    for (let i = 0; i < nR; i++) B.boxE(LIME, E, UE - 1.6, UE + 1.6, 0, 0.15 + rise * (i + 1), 0, (nR - i) * tread, { bottom: false });
    for (const s of [-1, 1]) {
      const u = UE + s * 1.45, d1 = nR * tread + 0.1;
      for (const d of [0.15, d1]) K.pbox(B, IRON, E, u - 0.025, u + 0.025, 0.15, (d < 1 ? LAND : 0.15) + 0.95, d - 0.025, d + 0.025);
      const pa = P3(E, u, LAND + 0.95, 0.15), pb = P3(E, u, 0.15 + 0.95, d1), sw = [IRON.u, IRON.v];
      B.quad('paint', pa, pb, [pb[0], pb[1] + 0.05, pb[2]], [pa[0], pa[1] + 0.05, pa[2]], sw, sw, sw, sw);
      B.quad('paint', pb, pa, [pa[0], pa[1] + 0.05, pa[2]], [pb[0], pb[1] + 0.05, pb[2]], sw, sw, sw, sw);
    }
    const dd = -0.44; // dark double doors with glazed upper panels, transom bar, glazed transom above (= glass behind)
    for (const s of [-1, 1]) {
      const a = UE + (s < 0 ? -0.95 : 0.02), b = UE + (s < 0 ? -0.02 : 0.95);
      K.pbox(B, WOOD, E, a, b, LAND, LAND + 1.2, dd, dd + 0.05);
      K.pbox(B, WOOD, E, a, b, LAND + 2.55, LAND + 2.75, dd, dd + 0.05);
      K.pbox(B, WOOD, E, a, a + 0.14, LAND + 1.2, LAND + 2.55, dd, dd + 0.05);
      K.pbox(B, WOOD, E, b - 0.14, b, LAND + 1.2, LAND + 2.55, dd, dd + 0.05);
    }
    K.pbox(B, WOOD, E, UE - 1.0, UE + 1.0, LAND + 2.75, LAND + 2.95, dd, dd + 0.06);
    const no = K.sign('320', { font: 'bold 60px Georgia, "Times New Roman", serif', fg: '#e8dcb8', h: 72, pad: 6 });
    K.signAt(B, no, E, UE, LAND + 3.05, 0.42, dd + 0.08, true);
    // small bronze plaque left of the door and two wall lanterns (refs: fixtures either side)
    K.pbox(B, BRONZE, E, s0 - 0.85, s0 - 0.35, 2.3, 2.95, 0, 0.03);
    for (const u of [s0 - 0.6, s1 + 0.6]) { K.pbox(B, IRON, E, u - 0.1, u + 0.1, 3.5, 3.58, 0, 0.22); B.boxE('lampGlow', E, u - 0.08, u + 0.08, 3.2, 3.5, 0.06, 0.2); }
  }

  // ------------------------------------------------------------------ west face on the alley (EW, 61.7 m)
  const LW = EW.L, FB = 14.0; // full YMCA cornice returns along the front bar depth
  {
    const E = EW, low = [], up = [];
    for (let j = 0; j < 20; j++) {
      const u = 3.4 + 2.95 * j;
      if (u > LW - 1.5) break;
      for (let i = 0; i < 5; i++) upperWindow(E, u, i, up, { orn: false, w: 1.2 });
      low.push({ u0: u - 0.6, u1: u + 0.6, y0: Y.f2Sill, y1: Y.f2Head, glass: WIN, cell: cell() });
      B.boxE(LIME, E, u - 0.7, u + 0.7, Y.f2Sill - 0.12, Y.f2Sill, -0.02, 0.08);
      if (u > FB + 1) { low.push({ u0: u - 0.6, u1: u + 0.6, y0: 2.2, y1: 4.6, glass: WIN, cell: cell() }); B.boxE(LIME, E, u - 0.7, u + 0.7, 2.08, 2.2, -0.02, 0.08); }
    }
    holedWall(B, BRICK, E, 0, 0, Y.belt0, low, { reveal: 0.22, revealMat: BRICK, u0: 0, u1: LW });
    B.boxE(BRICK, E, 0, LW, Y.belt0, Y.belt1, -0.05, 0, { top: false, bottom: false, ends: false });
    holedWall(B, BRICK, E, 0, Y.belt1, Y.frieze, up, { reveal: 0.22, revealMat: BRICK, u0: 0, u1: LW });
    B.boxE(LIME, E, -0.12, FB, 0, Y.base, 0, 0.12, { bottom: false });     // water table returns along the front bar
    B.boxE(LIME, E, -0.14, FB, Y.base - 0.2, Y.base + 0.05, 0, 0.14, { bottom: false });
    B.boxE(LIME, E, FB, LW, 0, 0.45, 0, 0.08, { bottom: false });          // plain plinth beyond
    B.boxE(LIME, E, -0.2, FB, Y.belt0, Y.belt1, 0, 0.2);
    B.boxE(LIME, E, FB, LW, Y.belt0 + 0.15, Y.belt1 - 0.1, 0, 0.08);
    cornice(E, 0, FB, { extA: true });
    // beyond the front bar: brick frieze up to the parapet, stone band + coping
    B.boxE(BRICK, E, FB, LW, Y.frieze, Y.par, -0.35, 0, { bottom: false, ends: false });
    B.boxE(LIME, E, FB, LW, Y.frieze, Y.frieze + 0.3, 0, 0.1);
    B.boxE(LIME, E, FB, LW, Y.par, Y.par + 0.12, -0.4, 0.06);
    B.boxE(LIME, E, FB - 0.05, FB, Y.cor0, Y.cor1, 0, 1.05, { ends: false }); // cornice end stop
  }

  // ------------------------------------------------------------------ St Botolph face (ES, red brick)
  const SRED = { top: 26.75 };
  const redFace = (E, u0, u1, y0, axes, { ground = true } = {}) => {
    const holes = [];
    for (const u of axes) {
      for (let i = -1; i < 5; i++) {
        const ya = i < 0 ? Y.f2Sill : upY(i) + Y.upSill, yb = ya + 2.3;
        if (ya < y0 + 0.2) continue;
        holes.push({ u0: u - 0.5, u1: u + 0.5, y0: ya, y1: yb, glass: WIN, cell: cell() });
        B.boxE(LIME, E, u - 0.62, u + 0.62, ya - 0.12, ya, -0.02, 0.09);
        B.boxE(LIME, E, u - 0.66, u + 0.66, yb, yb + 0.38, -0.02, 0.06, { bottom: false });
      }
      if (ground && y0 < 0.5) {
        holes.push({ u0: u - 0.55, u1: u + 0.55, y0: 0.7, y1: 4.5, glass: WIN, cell: cell() });
        B.boxE(LIME, E, u - 0.72, u + 0.72, 4.5, 4.92, -0.02, 0.07, { bottom: false });
      }
    }
    holedWall(B, RED, E, 0, y0, SRED.top, holes, { reveal: 0.22, revealMat: RED, u0, u1 });
    B.boxE(RED, E, u0, u1, SRED.top, Y.par, -0.3, 0, { bottom: false, ends: false });
    // stone band, corona and coping
    B.boxE(LIME, E, u0, u1, SRED.top, SRED.top + 0.3, 0, 0.18);
    B.boxE(LIME, E, u0, u1, SRED.top + 0.3, SRED.top + 0.55, 0, 0.45);
    B.boxE(LIME, E, u0, u1, Y.par, Y.par + 0.12, -0.38, 0.06);
  };
  {
    const E = ES, L = E.L, ax = []; for (let j = 0; j < 7; j++) ax.push(1.9 + 2.88 * j);
    redFace(E, 0, L, 0, ax);
    B.boxE(LIME, E, 0, L, 0, 0.6, 0, 0.08, { bottom: false });
    for (const u of [0.25, L - 0.25]) { // corner consoles under the corona (refs: SW corner bracket)
      B.boxE(LIME, E, u - 0.22, u + 0.22, SRED.top - 0.65, SRED.top, 0, 0.36, { bottom: true });
    }
    // entrance at axis 2: three steps + landing, ramp along the wall from the west, rails
    const ud = ax[2];
    B.boxE(LIME, E, ud - 1.2, ud + 1.2, 0, 0.7, 0, 1.3, { bottom: false });
    for (let i = 0; i < 3; i++) B.boxE(LIME, E, ud - 1.2, ud + 1.2, 0, 0.15 + 0.18 * (i + 1), 1.3, 1.3 + (3 - i) * 0.3, { bottom: false });
    { // ramp 1:12 from u 0.4 up to the landing
      const a0 = 0.4, a1 = ud - 1.2, sw = [K.paint('#9c978d').u, K.paint('#9c978d').v];
      const p = (u, y, d) => P3(E, u, y, d);
      B.quad('paint', p(a0, 0.16, 1.3), p(a1, 0.7, 1.3), p(a1, 0.7, 0.05), p(a0, 0.16, 0.05), sw, sw, sw, sw, [0, 1, 0]);
      B.quad('paint', p(a0, 0.0, 1.3), p(a1, 0.0, 1.3), p(a1, 0.7, 1.3), p(a0, 0.16, 1.3), sw, sw, sw, sw, [E.nx, 0, E.nz]);
      railPanel(PE(E, a0, 1.25), PE(E, a1, 1.25), 0.45, 0.9);
    }
    K.pbox(B, WOOD, E, ud - 0.5, ud + 0.5, 0.7, 3.0, -0.18, -0.12);
    for (const u of ax) if (u !== ud) K.pbox(B, IRON, E, u - 0.12, u + 0.12, 4.6, 4.7, 0, 0.3); // wall lights over openings
  }

  // ------------------------------------------------------------------ east face (EE): exposed south part + light court
  {
    const E = EE, L = E.L; // u_e = 0 at St Botolph, d_ymca = u_e - 61.6 roughly
    const ax = (a, b) => { const r = []; for (let u = a; u < b - 0.8; u += 2.9) r.push(u); return r; };
    redFace(E, 0, 22.5, 0, ax(1.8, 22.5));
    redFace(E, 22.5, 38.6, 6.0, ax(24.0, 38.6), { ground: false });
    redFace(E, 38.6, 47.6, 6.0, [40.6, 43.1, 45.6], { ground: false });
    B.boxE(LIME, E, 0, 22.5, 0, 0.6, 0, 0.08, { bottom: false });
    // light court above 21.4 m (BPDA): walls set back 5.4 m, roof at 21.4
    const nd = -5.4, y0 = 21.4;
    const q = (a, b, ya, yb) => B.quad(RED, [a[0], ya, a[1]], [b[0], ya, b[1]], [b[0], yb, b[1]], [a[0], yb, a[1]], [0, ya], [Math.hypot(b[0] - a[0], b[1] - a[1]), ya], [Math.hypot(b[0] - a[0], b[1] - a[1]), yb], [0, yb]);
    const c1 = PE(E, 38.6, 0), c2 = PE(E, 38.6, nd), c3 = PE(E, 47.6, nd), c4 = PE(E, 47.6, 0);
    q(c2, c3, y0, Y.par); q(c1, c2, y0, Y.par); q(c3, c4, y0, Y.par);
    const EN = edgeFrame(c2, c3), hs = [];
    for (const u of [2.2, 4.5, 6.8]) hs.push({ u0: u - 0.5, u1: u + 0.5, y0: 22.4, y1: 24.6, glass: WIN, cell: cell() });
    holedWall(B, RED, EN, 0, y0, 26.9, hs, { reveal: 0.2, revealMat: RED, u0: 0.01, u1: EN.L - 0.01 });
    B.flat(ROOF, [c1, c4, c3, c2], y0);
    // stair / elevator tower at the SE corner (BPDA 35.5 m) and a chimney (BPDA 29.5 m)
    B.prism(RED, [PE(E, 3.4, -0.3), PE(E, 8.0, -0.3), PE(E, 8.0, -3.0), PE(E, 3.4, -3.0)], Y.roof, 35.3, { top: false });
    B.prism(LIME, [PE(E, 3.3, -0.2), PE(E, 8.1, -0.2), PE(E, 8.1, -3.1), PE(E, 3.3, -3.1)], 35.3, 35.55, { top: true });
    B.prism(RED, [PE(E, 30.2, -0.4), PE(E, 32.2, -0.4), PE(E, 32.2, -2.2), PE(E, 30.2, -2.2)], Y.roof, 29.5, { top: true, topMat: LIME });
    // main roof (footprint minus the court) + rooftop units (Esri)
    B.flat(ROOF, [PB, PC, PD, c1, c2, c3, c4, PA], Y.roof);
    for (const [ua, ub, da, db, h] of [[50, 52.5, -8, -10.5, 1.6], [12, 15, -9, -12, 1.4], [20, 21.6, -12, -14, 1.2]]) {
      const n0 = B.acc('paint').u.length; B.prism('paint', [PE(E, ua, da), PE(E, ub, da), PE(E, ub, db), PE(E, ua, db)], Y.roof, Y.roof + h, { top: true }); K.repaint(B, MECH, n0);
    }
  }

  // ------------------------------------------------------------------ alley gate between Hastings and Dodge Hall (refs)
  const g0 = W(U1 + 0.1, -0.3), g1 = W(84.5, -0.6);
  railPanel(g0, g1, 0.15, 2.0);
  K.pboxW(B, IRON, g1[0], g1[1], 0.1, 0.1, 0.15, 2.2);

  K.flush(B, 'hastings-hall', { maxDraws: 12, maxTris: 60000 });

  // ------------------------------------------------------------------ colliders, walkable steps, label
  K.collide([PA, PB, PC, PD], 0, Y.par);
  ctx.colliders.addPolyline([g0, g1], 0, 2.2);
  {
    const stair = [W(UE - 1.6, -0.5), W(UE + 1.6, -0.5), W(UE + 1.6, nR * tread), W(UE - 1.6, nR * tread)];
    ctx.walkable.addFn(stair, (x, z) => {
      const d = (x - O[0]) * N[0] + (z - O[1]) * N[1];
      if (d <= 0) return LAND;
      const s = Math.max(0, Math.min(nR, Math.floor((nR * tread - d) / tread) + 1));
      return 0.15 + rise * s;
    });
  }
  const [tx, tz] = W(UE, 7.0), [ex, ez] = W(UE, 0), mid = W(68, -30);
  K.label({ name: 'Hastings Hall (NEU)', zh: '东北大学黑斯廷斯宿舍', poly: [PA, PB, PC, PD], x: mid[0], z: mid[1], teleport: { x: tx, z: tz, yaw: yawTo(tx, tz, ex, ez) } });
}
