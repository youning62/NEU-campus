// Huntington/Gainsborough corner & Gainsborough St 50–58 storefronts (亨廷顿/盖恩斯伯勒街转角商铺): shop block.
// Mounted on src/world/b/north/huntington-gainsborough-corner.js (accepted; storefront shells recessed 0.35 m, sign
// band 3.9–4.4, piers proud 0.08) and on the 50–58 Gainsborough row (gainsborough-50-58; built against the OSM face,
// every element ≤ 0.6 m proud). Host modules are NOT edited. Spec: research/buildings/sb-gainsborough-corner/spec.md.
//  - Symphony Market: black shed awnings with white script on B1 ("Symphony"), B2 and G1–G4 ("Symphony Market"),
//    black box awning on the corner face, window posters / green graphic / lit panel + neon.
//  - Pavement Coffeehouse (G5): dark sign board (cream PAVEMENT / COFFEE HOUSE + logo disc), globe lamps, round blade.
//  - "Office Available For Lease" blue banner on the Huntington B range (building signage seen in every frontal view).
//  - 50 Gainsborough: plain black awning (tenant unidentified). 52: Two Saints Tavern (ex Our House East) awning.
//  - 56: Kang's Corner closed (no sign 2026-11). 58: real-estate office (lit listing grids + blue LED sign, "58").
// Sources: Mapillary (CC-BY-SA 4.0), see meta.sources.
import * as THREE from 'three';
import { M, Batch, Frame, nightHook } from '../b/north/_kit/index.js';
import { makeAtlas } from './_sb-gainsborough-corner/atlas.js';

export const meta = {
  name: 'Huntington/Gainsborough corner & Gainsborough St 50–58 shops', zh: '亨廷顿/盖恩斯伯勒街转角商铺', region: 'north',
  sources: ['mapillary:2195335518025965', 'mapillary:2416605779087345', 'mapillary:1865021128009725', 'mapillary:2006949083320017',
    'mapillary:1404731608148472', 'mapillary:2975889342794079', 'mapillary:1617757742904355', 'mapillary:1607109350718071',
    'mapillary:1622136152392912', 'mapillary:169449551780598', 'mapillary:516823729462199', 'mapillary:178406660858891'],
};
export const claimsPois = ['Symphony Market', 'Pavement Coffeehouse', "Kang's Corner", 'Our House East'];
export const replaces = [];   // building shells belong to the building agents

// ---------------------------------------------------------------- host geometry
// corner block frontage (copied from the host module) and its storefront spans
const P2 = [191.7, -177.5], P3 = [202.6, -188.5], P4 = [202.6, -193.8], P5 = [179.8, -214.6];
const SPAN = { B1: [0.9, 6.0], B2: [7.3, 13.6], C: [0.55, 4.75], G1: [0.6, 4.4], G2: [6.6, 9.6], G3: [10.6, 13.6], G4: [14.6, 17.9], G5: [23.6, 30.2] };
const GLASS_C = -0.305;          // decal plane just in front of the host's recessed glass (w -0.32)
// 50–58 row: fronts per house on the OSM main line (bays start above the shop cornice); 58 annex per the host module
const ROW_GLASS = -0.255;        // decal plane just in front of the 50–58 host glass (recess 0.3 -> glass w -0.27)
const Y0 = 0.15;

const C = { awn: '#1a1a1c', hem: '#101012', frame: '#2a2a2c', board: '#f1efe9', blue: '#2f6fc4', back: '#3a3a3c' };

export async function build(ctx) {
  nightHook(ctx);
  const B = new Batch();
  const { R, mat: A } = makeAtlas(THREE);
  const FB = new Frame(P2, P3), FC = new Frame(P3, P4), FG = new Frame(P4, P5);
  const uvq = (r, flip = false) => (flip ? [[r.u1, r.v0], [r.u0, r.v0], [r.u0, r.v1], [r.u1, r.v1]] : [[r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1], [r.u0, r.v1]]);
  /** atlas quad flat on frame F at depth w (u0..u1, y0..y1) */
  const flat = (F, u0, u1, y0, y1, w, r) => B.quad(A, '#fff', F, [[u0, y0, w], [u1, y0, w], [u1, y1, w], [u0, y1, w]], uvq(r));
  /** atlas quad centred at u, height hm, width from aspect */
  const flatC = (F, u, y0, hm, w, r, wm) => { const W = wm ?? hm * r.aspect; flat(F, u - W / 2, u + W / 2, y0, y0 + hm, w, r); return W; };

  /** shed awning on frame F: wall top (wT,yT) -> front (wF,yF), valance vh; optional atlas text on slope / valance */
  const shed = (F, u0, u1, { wT = 0.09, yT = 4.35, wF = 1.05, yF = 3.35, vh = 0.22, text = null, th = 0.46, tf = 0.5, val = null, flatCheek = false } = {}) => {
    const sw = wF - wT, sy = yF - yT, sl = Math.hypot(sw, sy), nw = -sy / sl, ny = sw / sl;    // slope normal (out + up)
    const S = (u, t, o = 0) => [u, yT + sy * t + ny * o, wT + sw * t + nw * o];
    B.quad(M.smooth, C.awn, F, [S(u0, 1), S(u1, 1), S(u1, 0), S(u0, 0)]);                         // slope (top)
    B.quad(M.smooth, C.hem, F, [S(u0, 0, -0.02), S(u1, 0, -0.02), S(u1, 1, -0.02), S(u0, 1, -0.02)]);   // underside
    B.box(M.smooth, C.awn, F, u0, u1, yF - vh, yF, wF - 0.02, wF, 'fbd');                          // valance
    for (const [u, s] of [[u0, -1], [u1, 1]]) {                                                    // side cheeks (both faces)
      const p = [[u, yT, wT], [u, yF, wF], [u, yF - vh, wF], [u, flatCheek ? yF - vh : yT - 0.25, wT]];
      const q = s > 0 ? p : [p[0], p[3], p[2], p[1]];
      B.quad(M.smooth, C.awn, F, q); B.quad(M.smooth, C.hem, F, [q[0], q[3], q[2], q[1]]);
    }
    B.box(M.metal, C.frame, F, u0, u1, yT - 0.04, yT + 0.02, wT - 0.06, wT, 'ftd');                 // head rail
    if (text) {                                                                                     // letters on the slope
      const r = R[text], Wt = Math.min(th * r.aspect, (u1 - u0) - 0.3), Ht = Wt / r.aspect, um = (u0 + u1) / 2;
      const t0 = tf - (Ht / sl) / 2, t1 = tf + (Ht / sl) / 2;
      B.quad(A, '#fff', F, [S(um - Wt / 2, t1, 0.012), S(um + Wt / 2, t1, 0.012), S(um + Wt / 2, t0, 0.012), S(um - Wt / 2, t0, 0.012)], uvq(r));
    }
    if (val) { const r = R[val], Ht = vh * 0.7; flatC(F, (u0 + u1) / 2, yF - vh + (vh - Ht) / 2, Ht, wF + 0.004, r); }
  };
  /** box awning (corner face): short top slope + vertical atlas front face, closed sides, soffit */
  const boxAwning = (F, u0, u1, { wT = 0.09, yT = 4.35, wF = 0.75, yTop = 4.15, yBot = 3.3 } = {}) => {
    B.quad(M.smooth, C.awn, F, [[u0, yTop, wF], [u1, yTop, wF], [u1, yT, wT], [u0, yT, wT]]);
    B.quad(M.smooth, C.hem, F, [[u0, yBot, wT], [u1, yBot, wT], [u1, yBot, wF], [u0, yBot, wF]]);   // soffit (faces down)
    flat(F, u0, u1, yBot, yTop, wF, R.symCorner);
    B.box(M.smooth, C.awn, F, u0, u1, yBot, yTop, wF - 0.03, wF - 0.005, 'b');
    for (const [u, s] of [[u0, -1], [u1, 1]]) {
      const p = [[u, yBot, wT], [u, yBot, wF], [u, yTop, wF], [u, yT, wT]];
      B.quad(M.smooth, C.awn, F, s > 0 ? [p[1], p[0], p[3], p[2]] : p);
      B.quad(M.smooth, C.hem, F, s > 0 ? p : [p[1], p[0], p[3], p[2]]);
    }
  };
  const yawTo = (F) => Math.atan2(-F.nx, -F.nz);
  const shopLabel = (name, zh, F, u, wv = 9) => {
    const [x, z] = F.xz(u, 2.0), [vx, vz] = F.xz(u, wv);
    ctx.labels.add({ kind: 'shop', name, zh, x, z, radius: 6, teleport: { x: vx, z: vz, yaw: yawTo(F) } });
  };

  // ================================================================ Symphony Market (B1, B2, corner, G1–G4)
  {
    const pad = 0.1;
    shed(FB, SPAN.B1[0] - pad, SPAN.B1[1] + pad, { text: 'symShort', th: 0.5 });
    shed(FB, SPAN.B2[0] - pad, SPAN.B2[1] + pad, { text: 'symScript', th: 0.5 });
    boxAwning(FC, SPAN.C[0] - 0.12, SPAN.C[1] + 0.12);
    shed(FG, SPAN.G1[0] - pad, SPAN.G1[1] + pad, { text: 'symScript', th: 0.5 });
    shed(FG, SPAN.G2[0] - pad, SPAN.G2[1] + pad, { text: 'symScript', th: 0.46 });
    shed(FG, SPAN.G3[0] - pad, SPAN.G3[1] + pad, { text: 'symScript', th: 0.42 });
    shed(FG, SPAN.G4[0] - pad, SPAN.G4[1] + pad, { text: 'symScript', th: 0.42 });
    // window dressing on the host glass (decals just in front of it)
    flat(FC, 2.0, 2.6, 0.45, 1.25, GLASS_C, R.posterRed); flat(FC, 2.7, 3.3, 0.45, 1.25, GLASS_C, R.posterRed);   // door posters
    flat(FB, 4.85, 5.6, 2.05, 2.52, GLASS_C, R.litPanel); flat(FB, 5.15, 5.6, 0.75, 1.15, GLASS_C, R.neon);        // B1 lit panel + neon
    flat(FB, 7.45, 9.7, 0.62, 2.45, GLASS_C, R.green);                                                            // B2 green graphic
    flat(FB, 13.2, 13.52, 0.62, 2.95, GLASS_C, R.banner);                                                         // B2 red/white banner
    flat(FG, 0.75, 1.75, 0.6, 2.0, GLASS_C, R.posterBeige); flat(FG, 3.2, 3.9, 0.7, 1.95, GLASS_C, R.posterCone);  // G1
    flat(FG, 6.8, 7.5, 1.35, 2.05, GLASS_C, R.ring); flat(FG, 7.6, 8.0, 0.65, 1.55, GLASS_C, R.posterRed);         // G2
    flat(FG, 10.8, 11.35, 0.65, 1.4, GLASS_C, R.posterRed); flat(FG, 14.8, 15.5, 0.7, 1.9, GLASS_C, R.posterCone); // G3, G4
    shopLabel('Symphony Market', '交响乐便利店', FC, FC.len / 2, 9);
  }

  // ================================================================ Pavement Coffeehouse (G5)
  {
    // dark sign board across the shopfront (cream condensed PAVEMENT, stacked COFFEE HOUSE, logo disc at the NW end)
    const u0 = 23.75, u1 = 30.05, y0 = 3.74, y1 = 4.38;
    B.box(M.smooth, '#1d1c1a', FG, u0, u1, y0, y1, 0.07, 0.15, 'ftdlr');
    flat(FG, u0 + 0.02, u1 - 0.02, y0 + 0.02, y1 - 0.02, 0.152, R.pavement);
    // row of globe lamps under the board on short arms
    for (let k = 0; k < 6; k++) {
      const u = u0 + 0.45 + (k * (u1 - u0 - 0.9)) / 5, [x, z] = FG.xz(u, 0.42);
      B.box(M.metal, C.frame, FG, u - 0.015, u + 0.015, 3.62, 3.65, 0.1, 0.42, 'ftd');
      B.box(M.metal, C.frame, FG, u - 0.012, u + 0.012, 3.5, 3.64, 0.405, 0.435, 'flr');
      const g = new THREE.SphereGeometry(0.13, 10, 7); g.deleteAttribute('uv');
      B.geom(M.glow, '#fff1d6', g, new THREE.Matrix4().makeTranslation(x, 3.38, z));
    }
    // round blade sign on a bracket at the pier SE of G5
    const ub = 23.25, Fb = new Frame(FG.xz(ub, 0.0), FG.xz(ub, 0.62));          // u along the outward normal
    B.box(M.metal, C.frame, FG, ub - 0.025, ub + 0.025, 3.64, 3.68, 0.0, 0.6, 'ftdlr');
    B.box(M.metal, C.frame, FG, ub - 0.02, ub + 0.02, 3.5, 3.72, 0.0, 0.05, 'flr');
    for (const s of [1, -1]) {
      const q = [[0.08, 3.06, 0.012 * s], [0.6, 3.06, 0.012 * s], [0.6, 3.58, 0.012 * s], [0.08, 3.58, 0.012 * s]];
      B.quad(A, '#fff', Fb, s > 0 ? q : [q[1], q[0], q[3], q[2]], s > 0 ? uvq(R.blade) : uvq(R.blade, true));
    }
    for (const uu of [0.16, 0.52]) B.box(M.metal, C.frame, Fb, uu - 0.008, uu + 0.008, 3.55, 3.65, -0.008, 0.008, 'flr');
    shopLabel('Pavement Coffeehouse', '人行道咖啡馆', FG, 26.9, 8.5);
  }

  // ================================================================ leasing banner (corner block Huntington B range, upper floors)
  {
    flat(FB, 0.9, 15.0, 7.95, 8.62, 0.15, R.lease);
    B.quad(M.smooth, C.back, FB, [[15.0, 7.95, 0.145], [0.9, 7.95, 0.145], [0.9, 8.62, 0.145], [15.0, 8.62, 0.145]]);
    for (const u of [0.9, 15.0]) for (const y of [7.98, 8.59]) B.box(M.metal, C.frame, FB, u - 0.02, u + 0.02, y - 0.02, y + 0.02, 0, 0.15, 'ftdlr');
  }

  // ================================================================ 50–58 Gainsborough row (host gainsborough-50-58)
  {
    const H50 = new Frame([176.1, -216.2], [171.6, -220.2]), H52 = new Frame([171.6, -220.2], [166.4, -224.7]);
    const AF = new Frame([157.8, -233.5], [155.8, -235.3]), CH = new Frame([155.8, -235.3], [153.3, -235.0]);   // 58 annex front + chamfer
    const row = { wT: 0.03, yT: 3.93, wF: 0.6, yF: 3.5, vh: 0.3 };                   // ≤ 0.6 m proud of the OSM face
    shed(H50, 0.35, 4.3, row);                                                         // 50: unidentified, plain black awning
    shed(H52, 2.3, 4.65, { ...row, yF: 3.55, vh: 0.42, val: 'twoSaints', flatCheek: true });                               // 52: Two Saints Tavern
    {                                                                                  // "TWO SAINTS / TAVERN" on the SE cheek
      const r = R.twoSaints, wm = 0.48, hm = wm / r.aspect, u = 2.3 - 0.004, y = 3.2, w1 = 0.56, w0 = w1 - wm;
      const q = [[u, y, w0], [u, y, w1], [u, y + hm, w1], [u, y + hm, w0]];   // seen from the SE: street side on the right
      B.quad(A, '#fff', H52, q, uvq(r));
    }
    shopLabel('Two Saints Tavern', '双圣徒酒馆（原Our House East）', H52, 3.5, 8.5);
    // 58: real-estate office on the annex front (Gainsborough) and the chamfer (corner door) of the host
    flat(AF, 0.32, 1.25, 1.0, 2.35, ROW_GLASS, R.listings); flat(AF, 1.44, 2.37, 1.0, 2.35, ROW_GLASS, R.listings);
    flat(AF, 0.3, 2.39, 3.42, 3.6, ROW_GLASS, R.transom);
    flat(CH, 0.3, 1.16, 1.0, 2.25, ROW_GLASS, R.listings);
    flat(CH, 0.25, 2.27, 3.36, 3.74, ROW_GLASS, R.led);
    flatC(CH, 1.79, 2.9, 0.2, ROW_GLASS + 0.005, R.num58);
    shopLabel('RealEstateBoston office (58 Gainsborough)', '房地产中介（盖恩斯伯勒街58号）', CH, 1.25, 7.5);
  }

  // ---------------------------------------------------------------- flush + night
  const s = B.flush(ctx.scene, { name: 'sb-gainsborough-corner' });
  ctx.time.onChange((t) => { A.emissiveIntensity = 0.06 + 1.15 * t.night; });
  console.log('[shopblocks/sb-gainsborough-corner] draw calls', s.calls, 'tris', Math.round(s.tris));
}
