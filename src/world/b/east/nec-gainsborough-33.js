// NEC 33 Gainsborough St — New England Conservatory residence hall (Burnes / "33 Gainsborough") with the Harriet M.
// Spaulding Library and Bistro 33. Round-2 1:1 module. Research: research/buildings/nec-gainsborough-33/ (spec.md,
// spec.json, mapillary/, refs/, aerial*.jpg, compare-*.png).
//
// Verified on references (Mapillary 2026-11 panoramas on Huntington Ave / Gainsborough St, 2017-2021 photos on
// Gainsborough, Commons "Boston - buildings 48.JPG" 2008, BPDA 2023 ortho + Esri aerial). The brief called it
// "red brick": the photos show a mid-century BUFF brick + light precast building, two parts:
//  * Low block at the Huntington / Gainsborough corner (OSM facades 2,3,4): 2 storeys, ~11.6 m. A blank buff-brick
//    upper box (double-height hall) cantilevered over a recessed ground floor on granite piers. Huntington face:
//    2026 NEC banner "the future of music. made here." (covers the old cast "NEW ENGLAND CONSERVATORY OF MUSIC"
//    letters), recessed corner passage with a granite pier. Notch face (facade 4): 5 x 4 aluminium window grid.
//    Brick screen wall + iron gate closes the courtyard notch on Gainsborough.
//  * Residence slab (facades 7, 0, 1, 6): 8 storeys = brick ground floor + 7 ribbon floors (counted on 2019 and 2026
//    images) — projecting precast floor-slab bands, recessed continuous light-framed glazing with blue lower panes,
//    a precast frame (NW pier, SE L-return wrapping the corner, top fascia). Ribbon roof ~25.2 m; the NW end (stair /
//    elevator core, smooth precast end walls with a window stack and a two-storey glazed lobby in the notch) rises
//    to ~27.8 m. SE end on the St Botolph side: precast return + full-height buff-brick pier + smooth grey panel wall
//    with a ground-floor window band. OSM h 30.3 m is too high for the 8 counted storeys (pano photogrammetry
//    24-27 m) — measured heights used. Scroll sculpture on a stone pedestal at the SE corner.
//  * Rear (alley, facade 1) has no usable imagery: assumed ribbon floors like the street side (double-loaded dorm).
import { eastKit, edgeFrame, P3, cw, yawTo } from './_kit/index.js';
import { canvasTexture, rng } from '../../../core/util.js';

export const meta = {
  name: 'NEC 33 Gainsborough St (Residence Hall / Spaulding Library)', zh: '新英格兰音乐学院盖恩斯伯勒街33号楼', region: 'east',
  sources: [
    'mapillary:1810221713528941', 'mapillary:1657989079140635', 'mapillary:1622866052919031', 'mapillary:2006949083320017',
    'mapillary:1843259006957365', 'mapillary:1656726605827019', 'mapillary:338352474326824', 'mapillary:388005215708119',
    'mapillary:482456006304320', 'mapillary:505285760515818',
    'commons:File:Boston - buildings 48.JPG',
    'bpda:ortho-2023 (no BPDA massing model: site marked History)',
  ],
};
export const replaces = ['w29617064'];

// ---------------------------------------------------------------- footprint (OSM w29617064)
const FALLBACK = [[287.0, -136.0], [258.0, -163.0], [263.5, -169.0], [257.9, -174.1], [251.8, -167.5], [240.6, -178.0], [251.5, -189.8], [297.3, -147.2]];

const G = 0.15;                       // sidewalk top
const LB_G = 4.0, LB_TOP = 11.6;      // low block: ground storey top (box soffit), coping top
const L0 = 4.2, FH = 2.9, NF = 7;     // slab: 2nd-floor level, floor height, ribbon floors
const RIB_TOP = L0 + FH * NF;         // 24.5 roof slab
const PAR = 25.2;                     // fascia / parapet top
const CORE = 27.8;                    // NW core top
const CORE_U = 4.2;                   // core length along Gainsborough
const PIER = 1.2;                     // frame pier width

/** ribbon glazing atlas: 4 rows (floor variants) x 4 modules; module = light frame, short blue lower pane, tall
 *  sky-reflecting upper pane, random blinds; emissive: warm rooms at night. */
function ribbonTex(seed) {
  const R = rng(seed);
  const cells = [];
  for (let i = 0; i < 16; i++) cells.push({ lit: R() < 0.5, blind: R() < 0.3 ? 0.12 + R() * 0.25 : 0, warm: R() < 0.6, t: 0.88 + R() * 0.24, curtain: R() < 0.2 });
  const draw = (night) => (g, w, h) => {
    const cwid = w / 4, ch = h / 4, f = 5;
    for (let i = 0; i < 16; i++) {
      const c = cells[i], x0 = (i % 4) * cwid, y0 = Math.floor(i / 4) * ch;
      g.fillStyle = night ? '#050607' : '#d4d8d3'; g.fillRect(x0, y0, cwid, ch);
      const lowH = ch * 0.27, upH = ch - lowH - 3 * f;
      // upper pane
      const px = x0 + f, pw = cwid - 2 * f, py = y0 + f;
      if (night) {
        g.fillStyle = c.lit ? (c.warm ? `rgb(${(244 * c.t) | 0},${(206 * c.t) | 0},${(146 * c.t) | 0})` : `rgb(${(220 * c.t) | 0},${(226 * c.t) | 0},${(232 * c.t) | 0})`) : '#06080b';
        g.fillRect(px, py, pw, upH);
        if (c.lit && c.blind) { g.fillStyle = 'rgba(110,80,46,0.6)'; g.fillRect(px, py, pw, upH * c.blind); }
        g.fillStyle = c.lit ? 'rgba(60,46,30,1)' : '#030405'; g.fillRect(px, py + upH + f, pw, lowH);
      } else {
        const gr = g.createLinearGradient(px, py, px + pw * 0.5, py + upH);
        gr.addColorStop(0, `rgb(${(176 * c.t) | 0},${(200 * c.t) | 0},${(222 * c.t) | 0})`);
        gr.addColorStop(0.5, `rgb(${(118 * c.t) | 0},${(146 * c.t) | 0},${(172 * c.t) | 0})`);
        gr.addColorStop(1, `rgb(${(70 * c.t) | 0},${(88 * c.t) | 0},${(104 * c.t) | 0})`);
        g.fillStyle = gr; g.fillRect(px, py, pw, upH);
        if (c.blind) { g.fillStyle = c.curtain ? 'rgba(214,200,170,0.92)' : 'rgba(236,234,226,0.9)'; g.fillRect(px, py, pw, upH * c.blind); }
        // lower (blue) pane
        const lg = g.createLinearGradient(px, py + upH + f, px, py + upH + f + lowH);
        lg.addColorStop(0, `rgb(${(84 * c.t) | 0},${(124 * c.t) | 0},${(160 * c.t) | 0})`); lg.addColorStop(1, `rgb(${(52 * c.t) | 0},${(84 * c.t) | 0},${(116 * c.t) | 0})`);
        g.fillStyle = lg; g.fillRect(px, py + upH + f, pw, lowH);
      }
    }
  };
  return { map: canvasTexture(512, 512, draw(false), { repeat: [1, 1] }), emissive: canvasTexture(256, 256, draw(true), { repeat: [1, 1] }) };
}

/** NEC 2026 banner (white, yellow blocks, musicians' photos, gold serif lettering) painted into the sign atlas */
function bannerDraw(g, x, y, w, h) {
  g.fillStyle = '#f1f0ea'; g.fillRect(x, y, w, h);
  const Y = '#e3c13a', Yl = '#efd98a';
  const blk = (bx, by, bw, bh, c) => { g.fillStyle = c; g.fillRect(x + bx * w, y + by * h, bw * w, bh * h); };
  // left musician (violinist) panel
  blk(0.03, 0.12, 0.05, 0.55, Y); blk(0.08, 0.05, 0.1, 0.72, Yl); blk(0.13, 0.25, 0.08, 0.6, '#cfcfcc');
  g.fillStyle = '#5a4a3c'; g.beginPath(); g.ellipse(x + 0.155 * w, y + 0.3 * h, 0.03 * w, 0.09 * h, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e9e2d0'; g.fillRect(x + 0.11 * w, y + 0.4 * h, 0.1 * w, 0.42 * h);
  g.fillStyle = '#7a4e2a'; g.save(); g.translate(x + 0.1 * w, y + 0.5 * h); g.rotate(-0.5); g.fillRect(0, 0, 0.12 * w, 0.03 * h); g.restore();
  // right group: two figures with yellow strips
  blk(0.56, 0.15, 0.06, 0.65, '#c9c8c6'); blk(0.62, 0.12, 0.05, 0.6, Yl); blk(0.67, 0.08, 0.035, 0.66, Y); blk(0.71, 0.2, 0.03, 0.5, Y);
  blk(0.75, 0.1, 0.035, 0.72, Yl); blk(0.79, 0.25, 0.025, 0.45, Y);
  g.fillStyle = '#2d2520'; g.beginPath(); g.ellipse(x + 0.6 * w, y + 0.33 * h, 0.028 * w, 0.1 * h, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#3a3532'; g.fillRect(x + 0.575 * w, y + 0.43 * h, 0.06 * w, 0.4 * h);
  g.fillStyle = '#2a2a2c'; g.beginPath(); g.ellipse(x + 0.82 * w, y + 0.3 * h, 0.03 * w, 0.09 * h, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#34363a'; g.fillRect(x + 0.79 * w, y + 0.4 * h, 0.075 * w, 0.42 * h);
  blk(0.55, 0.8, 0.35, 0.1, '#bcbcbc');
  // lettering
  g.fillStyle = '#5b5f6a'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.font = `${Math.round(h * 0.055)}px Helvetica, Arial, sans-serif`;
  g.fillText('New England', x + 0.3 * w, y + 0.2 * h); g.fillText('Conservatory', x + 0.3 * w, y + 0.26 * h);
  g.fillStyle = '#c9a43a'; g.font = `italic ${Math.round(h * 0.11)}px Georgia, 'Times New Roman', serif`;
  g.fillText('the future', x + 0.3 * w, y + 0.44 * h); g.fillText('of music.', x + 0.3 * w, y + 0.56 * h); g.fillText('made here.', x + 0.3 * w, y + 0.68 * h);
}

export async function build(ctx) {
  const K = eastKit(ctx);
  const B = K.builder();
  const THREE = ctx.THREE;
  if (!K.M.ng33Rib) {
    const t = ribbonTex(3301);
    K.addMaterial('ng33Rib', new THREE.MeshStandardMaterial({ map: t.map, emissive: 0xffffff, emissiveMap: t.emissive, emissiveIntensity: 0, roughness: 0.2, metalness: 0.05 }), { night: 0.9, shadow: false });
  }
  // sampled colours (sunlit 2019 / 2026 frames): buff brick #d4bf91 sun -> #c8b083, precast #efe5ba sun -> #d8cfb6,
  // grey SE panel wall (shaded #7c857c) -> #c4c1b4, granite piers #8a6f66
  const BR = K.mat('brick', '#c6b494');
  const PC = K.mat('precast', '#d8cfb6');
  const RIB = 'ng33Rib', SHOP = 'shopGlass';
  const pGran = K.paint('#857770'), pCop = K.paint('#b9bbb7'), pRoof = K.paint('#4d4c49'), pRoof2 = K.paint('#5d5c58');
  const pUnit = K.paint('#b4b6b2'), pIron = K.paint('#1f2122'), pAlu = K.paint('#c8cbc7'), pSoff = K.paint('#b9ad93');
  const pDark = K.paint('#2c2f31'), pDoor = K.paint('#3b3f42'), pSteel = K.paint('#3f4447'), pPed = K.paint('#5a5d5f');
  const pGP = K.paint('#c4c1b4'), pAC = K.paint('#e2e2dc'), pGroove = K.paint('#a59c86'), pLight = K.paint('#d9d9d4');

  const osm = K.osm('w29617064');
  const ring = (osm ? osm.p : FALLBACK).map((p) => [p[0], p[1]]);
  const near = (q) => ring.reduce((b, p) => (Math.hypot(p[0] - q[0], p[1] - q[1]) < Math.hypot(b[0] - q[0], b[1] - q[1]) ? p : b), ring[0]);
  const A = near([287.0, -136.0]), Bp = near([297.3, -147.2]), C = near([251.5, -189.8]), D = near([240.6, -178.0]);
  const E1p = near([251.8, -167.5]), F = near([257.9, -174.1]), Gp = near([263.5, -169.0]), H = near([258.0, -163.0]);

  const box = (m, E, u0, u1, y0, y1, d0, d1, o) => B.boxE(m, E, u0, u1, y0, y1, d0, d1, o);
  const pbox = (sw, E, u0, u1, y0, y1, d0, d1, o) => K.pbox(B, sw, E, u0, u1, y0, y1, d0, d1, o);
  const N = (E) => [E.nx, 0, E.nz];
  const wq = (m, E, u0, u1, y0, y1, d = 0, uv = null) => B.quad(m, P3(E, u0, y0, d), P3(E, u1, y0, d), P3(E, u1, y1, d), P3(E, u0, y1, d),
    uv ? uv[0] : [u0, y0], uv ? uv[1] : [u1, y0], uv ? uv[2] : [u1, y1], uv ? uv[3] : [u0, y1], N(E));
  const pq0 = (sw, E, u0, u1, y0, y1) => K.pq(B, sw, P3(E, u0, y0, 0), P3(E, u1, y0, 0), P3(E, u1, y1, 0), P3(E, u0, y1, 0), N(E));
  const gq = (E, u0, u1, y0, y1, d) => wq(SHOP, E, u0, u1, y0, y1, d, [[u0 / 3, y0 / 3], [u1 / 3, y0 / 3], [u1 / 3, y1 / 3], [u0 / 3, y1 / 3]]);
  const lineX = (p, d1, q, d2) => { // intersection of lines p + s d1 and q + t d2
    const den = d1[0] * d2[1] - d1[1] * d2[0]; const s = ((q[0] - p[0]) * d2[1] - (q[1] - p[1]) * d2[0]) / den;
    return [p[0] + s * d1[0], p[1] + s * d1[1]];
  };
  const dir = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
  const at = (E, u, d = 0) => [E.ax + E.tx * u + E.nx * d, E.az + E.tz * u + E.nz * d];
  const quadP = (E, u0, u1, d0, d1) => [at(E, u0, d0), at(E, u1, d0), at(E, u1, d1), at(E, u0, d1)];
  const flatPaint = (sw, poly, y, down = false) => { const n0 = B.acc('paint').u.length; B.flat('paint', poly, y, null, down); K.repaint(B, sw, n0); };

  // ---------------------------------------------------------------- frames
  const E7 = edgeFrame(H, A);        // Gainsborough, slab
  const E0 = edgeFrame(A, Bp);       // SE end (St Botolph side)
  const E1 = edgeFrame(Bp, C);       // rear alley
  const E2 = edgeFrame(C, D);        // Huntington Ave, low block
  const E3 = edgeFrame(D, E1p);      // Gainsborough, low block
  const E4 = edgeFrame(E1p, F);      // notch: low block SE face
  const E5 = edgeFrame(F, Gp);       // notch back (connector)
  const S2 = lineX(H, dir(H, Gp), Bp, dir(Bp, C));   // slab NW end at the alley
  const L2 = lineX(E1p, dir(E1p, F), Bp, dir(Bp, C)); // low block SE end at the alley
  const E6 = edgeFrame(S2, H);       // slab NW end wall (alley -> street); notch part from uG
  const uG = Math.hypot(Gp[0] - S2[0], Gp[1] - S2[1]);
  const uS2 = Math.hypot(S2[0] - Bp[0], S2[1] - Bp[1]), uL2 = Math.hypot(L2[0] - Bp[0], L2[1] - Bp[1]);
  const W = E0.L;                    // slab depth ~15.2

  // ================================================================ RESIDENCE SLAB
  /** ribbon floors on frame E between u0..u1 (inner glass span), frame piers outside, rows offset by seed */
  let rowN = 0;
  function ribbon(E, u0, u1, { bandD = 0.12, glassD = -0.55, seed = 0 } = {}) {
    const nMod = Math.max(1, Math.round((u1 - u0) / 1.19));
    for (let k = 0; k <= NF; k++) {
      const y = L0 + FH * k;
      if (k < NF) {
        // slab band (floor edge)
        box(PC, E, u0, u1, y - 0.05, y + 0.3, glassD - 0.02, bandD, { ends: false });
        // glass
        const r = (rowN++ * 3 + seed) % 4, s0 = ((k * 0.37 + seed * 0.21) % 1);
        wq(RIB, E, u0, u1, y + 0.3, y + FH - 0.05, glassD, [[s0, 1 - (r + 1) / 4], [s0 + nMod / 4, 1 - (r + 1) / 4], [s0 + nMod / 4, 1 - r / 4], [s0, 1 - r / 4]]);
        // mullion fins (light frames) every 4 modules to break the texture
        for (let m = 4; m < nMod; m += 4) { const um = u0 + (u1 - u0) * m / nMod; pbox(pLight, E, um - 0.04, um + 0.04, y + 0.3, y + FH - 0.05, glassD, glassD + 0.06, { top: false, bottom: false }); }
      } else {
        box(PC, E, u0, u1, y - 0.05, PAR, glassD - 0.02, bandD + 0.03, { ends: false }); // top fascia
      }
    }
  }

  // --- Gainsborough face (E7): core u 0..CORE_U, NW pier, ribbon, SE pier (wraps onto E0)
  const uR0 = CORE_U + PIER, uR1 = E7.L - PIER;
  ribbon(E7, uR0, uR1, { seed: 1 });
  box(PC, E7, CORE_U, uR0, L0 - 0.2, PAR, -0.6, 0.15);                 // NW frame pier
  box(PC, E7, uR1, E7.L, L0 - 0.2, PAR, -0.6, 0.15, { ends: false });  // SE frame pier (corner)
  // ground floor: buff brick, Bistro 33 glazing near the NW end, windows + service door further SE
  {
    const y1 = L0 - 0.2, d = -0.3;
    const holes = [[uR0 + 0.4, uR0 + 9.2, G + 0.3, 3.5], [17.0, 18.4, 1.7, 3.4], [21.4, 22.8, 1.7, 3.4], [25.8, 27.2, 1.7, 3.4], [30.2, 31.6, 1.7, 3.4]];
    const us = [CORE_U, ...holes.flatMap((h) => [h[0], h[1]]), E7.L].sort((a, b) => a - b);
    // wall pieces (brick around holes, simple column-wise split)
    let u = CORE_U;
    for (const h of holes) {
      wq(BR, E7, u, h[0], 0, y1, d);
      wq(BR, E7, h[0], h[1], 0, h[2], d); wq(BR, E7, h[0], h[1], h[3], y1, d);
      gq(E7, h[0], h[1], h[2], h[3], d - 0.15);
      box(PC, E7, h[0] - 0.05, h[1] + 0.05, h[2] - 0.08, h[2], d, d + 0.06);  // sill
      // reveals
      wq(BR, edgeFrame(at(E7, h[0], d), at(E7, h[0], d - 0.15)), 0, 0.15, h[2], h[3], 0);
      wq(BR, edgeFrame(at(E7, h[1], d - 0.15), at(E7, h[1], d)), 0, 0.15, h[2], h[3], 0);
      u = h[1];
    }
    wq(BR, E7, u, 33.6, 0, y1, d); wq(BR, E7, 35.2, E7.L, 0, y1, d);
    wq(BR, E7, 33.6, 35.2, 2.7, y1, d); pbox(pDoor, E7, 33.6, 35.2, 0, 2.7, d - 0.12, d - 0.06);   // service door
    // Bistro mullions + entrance door
    for (let m = uR0 + 0.4 + 1.76; m < uR0 + 9.1; m += 1.76) pbox(pAlu, E7, m - 0.04, m + 0.04, G + 0.3, 3.5, d - 0.15, d - 0.08);
    pbox(pAlu, E7, uR0 + 0.4, uR0 + 9.2, 2.6, 2.68, d - 0.15, d - 0.08);
    // ground-floor soffit under the projecting 2nd-floor band
    box(PC, E7, CORE_U, E7.L, y1, L0 + 0.3, d, 0.25, { ends: false, top: false });
    void us;
  }
  // AC units in a few windows (2019 photo)
  for (const [k, u] of [[2, 12.4], [3, 21.0], [5, 27.5], [4, 9.3]]) pbox(pAC, E7, u, u + 0.65, L0 + FH * k + 0.95, L0 + FH * k + 1.4, -0.55, -0.05);

  // --- NW core: Gainsborough face, SE face above the ribbon roof, NW end wall E6, rear
  box(PC, E7, 0, CORE_U, 0, CORE, -0.02, 0.0, { bottom: false, ends: false });
  pbox(pGroove, E7, 1.0, 1.12, L0, CORE - 0.6, 0, 0.01);                            // vertical reveal line
  gq(E7, 0.6, 3.6, G, 3.4, 0.01); pbox(pAlu, E7, 0.5, 3.7, 3.4, 3.55, 0, 0.06);     // lobby glazing / door
  pbox(pAlu, E7, 2.08, 2.14, G, 3.4, 0.01, 0.05);
  pbox(pCop, E7, 0, CORE_U, CORE - 0.1, CORE + 0.05, -0.02, 0.06);
  {
    const a = at(E7, CORE_U), b = at(E1, uS2 - CORE_U);
    const Ec = edgeFrame(a, b);                         // core SE face (above ribbon roof)
    wq(PC, Ec, 0, Ec.L, RIB_TOP, CORE, 0);
    pbox(pCop, Ec, 0, Ec.L, CORE - 0.1, CORE + 0.05, -0.02, 0.06);
    pbox(pDoor, Ec, 5.6, 6.6, RIB_TOP + 0.3, RIB_TOP + 2.4, 0, 0.04);   // roof door
    flatPaint(pRoof2, [at(E7, 0), at(E7, CORE_U), b, S2], CORE);
  }
  // NW end wall (E6): alley half above the connector (window stack at the joint), notch half full height with
  // the 2-storey glazed lobby at the inner corner and a narrow window strip above
  wq(PC, E6, 0, uG, LB_TOP, CORE, 0);
  for (let k = 3; k < NF; k++) { const y = L0 + FH * k; gq(E6, uG - 1.7, uG - 0.3, y + 0.9, y + 2.4, 0.02); pbox(pAlu, E6, uG - 1.04, uG - 0.96, y + 0.9, y + 2.4, 0.02, 0.06); }
  {
    const g0 = uG + 0.2, g1 = uG + 3.4;
    wq(PC, E6, g1, E6.L, 0, CORE, 0); wq(PC, E6, uG, g1, 7.4, CORE, 0);
    gq(E6, g0, g1, G, 7.2, -0.1);
    wq(PC, E6, uG, g0, 0, 7.4, 0);
    for (let m = g0; m <= g1 + 0.01; m += (g1 - g0) / 3) pbox(pAlu, E6, m - 0.05, m + 0.05, G, 7.2, -0.1, -0.02);
    for (const y of [2.8, 4.4]) pbox(pAlu, E6, g0, g1, y - 0.05, y + 0.05, -0.1, -0.02);
    pbox(pAlu, E6, uG, g1 + 0.1, 7.2, 7.4, -0.1, 0.05);
    for (let k = 2; k < NF; k++) { const y = L0 + FH * k; gq(E6, g0 + 0.2, g0 + 1.1, y + 0.6, y + 2.5, 0.02); }
    pbox(pCop, E6, 0, E6.L, CORE - 0.1, CORE + 0.05, -0.02, 0.06);
  }

  // --- SE end (E0): precast L-return, full-height buff brick pier, grey panel wall with ground window band
  {
    const uB0 = 3.3, uB1 = 8.6;
    box(PC, E0, 0, uB0, L0 - 0.2, PAR, -0.02, 0.15, { ends: true });
    wq(BR, E0, 0, uB0, 0, L0 - 0.2, -0.1);
    box(BR, E0, uB0, uB1, 0, PAR, -0.02, 0.0, { ends: false, bottom: false });
    box(PC, E0, uB0, uB1, PAR - 0.05, PAR + 0.05, -0.02, 0.05);
    // grey panel wall
    pq0(pGP, E0, uB1, W, 0, 2.5); pq0(pGP, E0, uB1, W, 3.9, PAR);
    pq0(pGP, E0, uB1, uB1 + 0.5, 2.5, 3.9); pq0(pGP, E0, W - 0.5, W, 2.5, 3.9);
    gq(E0, uB1 + 0.5, W - 0.5, 2.5, 3.9, -0.12);
    for (let m = uB1 + 0.5 + 1.4; m < W - 0.6; m += 1.4) pbox(pAlu, E0, m - 0.04, m + 0.04, 2.5, 3.9, -0.12, -0.06);
    pbox(pGP, E0, uB1, W, 4.4, 4.75, 0, 0.12);
    pbox(pCop, E0, uB1, W, PAR - 0.05, PAR + 0.05, -0.02, 0.05);
    pbox(pIron, E0, 11.0, 12.4, 0, 2.3, 0.01, 0.04);  // door
  }

  // --- rear (E1): slab part u 0..uS2 (core at the NW end), ribbon assumed
  {
    const uc0 = uS2 - CORE_U;
    ribbon(E1, PIER, uc0 - PIER, { seed: 2 });
    box(PC, E1, 0, PIER, L0 - 0.2, PAR, -0.6, 0.1);
    box(PC, E1, uc0 - PIER, uc0, L0 - 0.2, PAR, -0.6, 0.1);
    wq(BR, E1, 0, uc0, 0, L0 - 0.2, -0.3);
    box(PC, E1, 0, uc0, L0 - 0.2, L0 + 0.3, -0.3, 0.1, { ends: false, top: false });
    pbox(pDoor, E1, 20.0, 23.0, 0, 3.0, -0.3, -0.25); pbox(pDoor, E1, 36.0, 37.2, 0, 2.3, -0.3, -0.25);
    wq(PC, E1, uc0, uS2, 0, CORE, 0);
    for (let k = 1; k < NF; k++) { const y = L0 + FH * k; gq(E1, uc0 + 1.4, uc0 + 2.8, y + 0.9, y + 2.4, 0.02); }
  }
  // slab roof (inside the fascia), rooftop units (aerial)
  {
    const r0 = at(E7, CORE_U, -0.3), r1 = at(E7, E7.L, -0.3), r2 = at(E1, 0, -0.3), r3 = at(E1, uS2 - CORE_U, -0.3);
    flatPaint(pRoof, [r0, r1, r2, r3], RIB_TOP + 0.4);
    for (const [u, dd, w, dp, h] of [[12, 5, 2.6, 1.8, 1.4], [20, 9, 1.6, 1.6, 1.1], [27, 6, 2.2, 1.6, 1.3], [33, 10, 1.4, 1.4, 1.0], [8, 11, 1.8, 1.2, 1.0]]) {
      pbox(pUnit, E7, u, u + w, RIB_TOP + 0.4, RIB_TOP + 0.4 + h, -dd - dp, -dd);
    }
  }

  // ================================================================ LOW BLOCK (corner) + connector
  // upper box: brick from LB_G to LB_TOP on all street faces, coping, soffit band
  const boxFaces = [[E2, 0, E2.L], [E3, 0, E3.L], [E4, 0, E4.L]];
  for (const [E, u0, u1] of boxFaces) {
    box(BR, E, u0, u1, LB_G, LB_TOP - 0.2, -0.02, 0.0, { top: false, bottom: false, ends: false });
    box(PC, E, u0, u1, LB_G - 0.05, LB_G + 0.25, -0.02, 0.06, { ends: false });           // soffit edge band
    pbox(pCop, E, u0, u1, LB_TOP - 0.2, LB_TOP, -0.05, 0.08, { ends: false });           // metal coping
  }
  // Huntington face: banner (2026) + light bar
  {
    const rect = K.sign('ng33-banner', { w: 1024, h: 472, pad: 0, draw: bannerDraw });
    K.signAt(B, rect, E2, (1.6 + 13.2) / 2, 5.1, 5.2, 0.05); // 11.3 x 5.2 m (aspect 1024/472)
    box(PC, E2, 1.55, 13.25, 5.05, 5.1, 0, 0.06); // bottom rail
    pbox(pCop, E2, 1.6, 13.2, 10.45, 10.6, 0.02, 0.3);
    for (const u of [2.3, 7.4, 12.5]) pbox(pCop, E2, u, u + 0.06, 10.45, 10.6, 0, 0.3);
  }
  // notch face (E4): 5 x 4 aluminium window grid
  {
    const u0 = 0.9, u1 = E4.L - 0.9, y0 = 4.6, y1 = 11.0;
    gq(E4, u0, u1, y0, y1, -0.12);
    for (let i = 0; i <= 5; i++) { const u = u0 + (u1 - u0) * i / 5; pbox(pAlu, E4, u - 0.05, u + 0.05, y0, y1, -0.12, 0.02); }
    for (const y of [y0, 5.4, 7.3, 9.15, y1]) pbox(pAlu, E4, u0 - 0.05, u1 + 0.05, y - 0.05, y + 0.05, -0.12, 0.02);
    wq(BR, edgeFrame(at(E4, u0, 0), at(E4, u0, -0.12)), 0, 0.12, y0, y1, 0);
    wq(BR, edgeFrame(at(E4, u1, -0.12), at(E4, u1, 0)), 0, 0.12, y0, y1, 0);
  }
  // ground floor: recessed walls (undercroft at the corner), granite piers
  const dH = -9.0, dGs = -2.8;   // Huntington: gated passage 9 m deep at the corner (u 10.6 -> Gainsborough)
  const Rh = at(E2, 10.6, -0.25), Rh2 = at(E2, 10.6, dH);
  const Q = lineX(at(E2, 0, dH), [E2.tx, E2.tz], at(E3, 0, dGs), [E3.tx, E3.tz]);
  const Q2 = lineX(at(E3, 0, dGs), [E3.tx, E3.tz], at(E4, 0, dGs), [E4.tx, E4.tz]);
  const Fp = at(E4, E4.L, dGs);
  const GF = [at(E2, 0, -0.25), Rh, Rh2, Q, Q2, Fp, F, Gp, S2, L2, C];  // ground-floor walls (with connector)
  {
    const pts = GF;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if (i >= 6 && i <= 9) continue; // slab-side / rear walls handled separately
      const E = edgeFrame(a, b); if (E.L < 0.05) continue;
      wq(BR, E, 0, E.L, 0, LB_G, 0);
    }
    // glazing + doors on the recessed walls
    const Eg = edgeFrame(Q, Q2), gL = Eg.L;
    gq(Eg, 0.6, gL - 3.4, G + 0.2, LB_G - 0.3, 0.03); pbox(pAlu, Eg, (gL - 2.8) / 2 - 0.05, (gL - 2.8) / 2 + 0.05, G + 0.2, LB_G - 0.3, 0.03, 0.07);
    gq(Eg, gL - 2.6, gL - 0.6, G, 3.0, 0.03); pbox(pAlu, Eg, gL - 1.65, gL - 1.55, G, 3.0, 0.03, 0.07);           // library entrance doors
    // passage (Huntington, u 10.6..corner): 3.5 m clear under a precast header, darker ceiling, lit door at the back,
    // iron gate 3 m in
    const Eh = edgeFrame(Rh2, Q);
    gq(Eh, 0.5, Eh.L - 0.4, G, 2.9, 0.03); pbox(pDoor, Eh, 0.4, Eh.L - 0.3, 2.9, 3.1, 0.03, 0.08);
    box(PC, E2, 10.6, E2.L, 3.5, LB_G, -0.5, -0.05, { ends: false });
    const pCeil = K.paint('#6a655c');
    flatPaint(pCeil, [at(E2, 10.6, -0.5), at(E2, 13.4, -0.5), at(E2, 13.4, dH), Rh2], 3.5, true);
    { const Ev = edgeFrame(at(E2, 13.4, dH), at(E2, 13.4, -0.5)); wq(BR, Ev, 0, Ev.L, 3.5, LB_G, 0); }   // header return
    const Eq = edgeFrame(at(E2, 10.6, -3.2), at(E2, 16.06, -3.2));
    for (let u = 0.1; u < Eq.L - 0.1; u += 0.14) pbox(pIron, Eq, u, u + 0.03, G, 3.0, -0.02, 0.02, { top: false, bottom: false });
    for (const y of [0.35, 1.6, 2.95]) pbox(pIron, Eq, 0, Eq.L, y, y + 0.06, -0.03, 0.03);
    for (const u of [0, 2.7, Eq.L - 0.08]) pbox(pIron, Eq, u, u + 0.08, G, 3.05, -0.04, 0.04);
    K.collide(quadP(Eq, 0, Eq.L, -0.05, 0.05), 0, 3.0);
    // soffit of the undercroft
    flatPaint(pSoff, [at(E2, 10.6, 0), D, E1p, F, Fp, Q2, Q, Rh2], LB_G - 0.02, true);
    // piers
    for (const [E, u] of [[E2, 14.5], [E3, 5.6], [E3, 10.6], [E3, 14.7], [E4, 4.5]]) {
      pbox(pGran, E, u, u + 0.6, 0, LB_G, -0.75, -0.15);
      K.collide(quadP(E, u, u + 0.6, -0.75, -0.15), 0, LB_G);
    }
  }
  // connector (notch back, E5) + low block rear / connector rear on the alley
  wq(BR, E5, 0, E5.L, 0, LB_TOP - 0.2, 0);
  pbox(pDoor, E5, 3.0, 4.6, 0, 2.6, 0, 0.04);
  for (const u of [1.2, 5.4]) gq(E5, u, u + 1.2, 5.0, 10.0, -0.1);
  pbox(pCop, E5, 0, E5.L, LB_TOP - 0.2, LB_TOP, -0.05, 0.08);
  {
    const Er = edgeFrame(S2, C);   // alley wall of connector + low block
    wq(BR, Er, 0, Er.L, 0, LB_TOP - 0.2, 0);
    pbox(pCop, Er, 0, Er.L, LB_TOP - 0.2, LB_TOP, -0.05, 0.08);
    pbox(pDoor, Er, 9.0, 11.2, 0, 2.8, 0, 0.04);
    for (const u of [3.0, 14.0]) gq(Er, u, u + 1.4, 4.8, 6.4, -0.08);
  }
  // low block + connector roof, rooftop unit (aerial: small unit near the Huntington end)
  flatPaint(pRoof, [D, E1p, F, Gp, S2, C], LB_TOP - 0.25);
  pbox(pUnit, E2, 4.0, 6.4, LB_TOP - 0.25, LB_TOP + 1.2, -7.5, -5.5);
  pbox(pUnit, E2, 9.5, 10.7, LB_TOP - 0.25, LB_TOP + 0.8, -11.0, -10.0);

  // brick screen wall + iron gate across the notch (Gainsborough street line)
  {
    const Es = edgeFrame(E1p, H);
    box(BR, Es, 0, 2.2, 0, 3.0, -0.3, 0); box(BR, Es, 5.2, Es.L, 0, 3.0, -0.3, 0);
    pbox(pCop, Es, 0, 2.2, 3.0, 3.08, -0.32, 0.02); pbox(pCop, Es, 5.2, Es.L, 3.0, 3.08, -0.32, 0.02);
    for (let u = 2.3; u < 5.15; u += 0.14) pbox(pIron, Es, u, u + 0.03, G, 2.6, -0.17, -0.13, { top: false, bottom: false });
    for (const y of [0.4, 2.45]) pbox(pIron, Es, 2.2, 5.2, y, y + 0.05, -0.18, -0.12);
    K.collide(quadP(Es, 0, Es.L, -0.3, 0), 0, 3.0);
  }

  // scroll sculpture on its stone pedestal (SE corner, St Botolph side)
  {
    const u = 3.4, d = 2.0;
    pbox(pPed, E0, u - 0.65, u + 0.65, G, 1.25, d - 0.5, d + 0.5);
    K.collide(quadP(E0, u - 0.65, u + 0.65, d - 0.5, d + 0.5), 0, 1.25);
    const segs = [[0, 1.25, 0.1, 2.3], [0.1, 2.3, 0.0, 3.1], [0.0, 3.1, -0.15, 3.6]];
    for (const [ua, ya, ub, yb] of segs) pbox(pSteel, E0, u + Math.min(ua, ub) - 0.18, u + Math.max(ua, ub) + 0.18, ya, yb, d - 0.06, d + 0.06);
    const cu = u + 0.15, cy = 3.95;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 * 1.15 + Math.PI, r = 0.5 - i * 0.03;
      const uu = cu + r * Math.cos(a), yy = cy + r * Math.sin(a);
      pbox(pSteel, E0, uu - 0.09, uu + 0.09, yy - 0.09, yy + 0.09, d - 0.06, d + 0.06);
    }
  }

  // ---------------------------------------------------------------- flush, colliders, labels
  K.flush(B, 'nec-gainsborough-33', { maxDraws: 12, maxTris: 60000 });
  K.collide([H, A, Bp, S2], 0, CORE);
  K.collide(GF, 0, LB_TOP);
  K.collide([D, E1p, F, Gp, S2, C], LB_G, LB_TOP);
  const cx = (H[0] + A[0] + Bp[0] + C[0] + D[0]) / 5, cz = (H[1] + A[1] + Bp[1] + C[1] + D[1]) / 5;
  const [tx, tz] = at(E7, -2.0, 5.0), [fx, fz] = at(E7, -2.5, -4.0);
  K.label({ name: meta.name, zh: meta.zh, poly: cw(ring), x: cx, z: cz, teleport: { x: tx, z: tz, yaw: yawTo(tx, tz, fx, fz) } });
  const [bx, bz] = at(E7, uR0 + 4.5, 2.0), [lx, lz] = at(E3, 8.3, 0.5);
  ctx.labels.add({ name: 'Bistro 33', kind: 'shop', x: bx, z: bz });
  ctx.labels.add({ name: 'Harriet M. Spaulding Library', zh: '斯伯丁图书馆', kind: 'shop', x: lx, z: lz });
}
