// St. Cyprian's Episcopal Church (1924, Gothic Revival, red brick) + its white parish hall, St Cyprians Pl at
// Tremont St; plus the rest of the brief's block: 1065-1067 Tremont (Empire Insurance, 6-storey residential over a
// storefront), 22/24 St Cyprians Pl (3 storeys + basement, red brick) and the white one-storey building at
// (164,360) across from 780 Columbus. Round-2 1:1 rebuild. Spec: research/buildings/st-cyprians-church/spec.md.
//
// What the references show (Mapillary 2017-2026, BPDA massing + 2023 ortho, Esri aerial):
//  - There is NO tower. The silhouette is a steep (45 deg) nave roof (ridge 12.0 m, eaves 5.3 m) running NW from
//    Tremont, with a parapeted front gable crowned by a stone cross, two flat-topped 6.6 m corner blocks flanking
//    it, and two cross-gabled transepts (NE ridge 10.7, SW ridge 10.4) two-thirds of the way back.
//  - FRONT (SE, Tremont): two tall trefoil-headed lancets in the gable; three pointed arches at porch level (wood
//    doors); a single lancet in each corner block. Porch landing at +0.9 m with steps and a wooden ramp that runs
//    NW along the St Cyprians Pl side to a side door.
//  - NE side: round-headed aisle windows between stepped buttresses; SW side: two-light pointed windows.
//  - Behind: a low brick sacristy with a tall chimney (SW), a lower cross-gabled wing (NE) and the white-painted
//    one-storey parish hall (3.7 m, boarded windows, brown doors).
import { makeKit, label, signs, THREE } from './_kit/index.js';
import { signedArea } from '../../../core/util.js';
import { frame, faceFrame, archPts, archGrow, trefoilPts, circlePts, slab, plate, fbox, quad, beam } from './_st-cyprians-church/geo.js';
import { brickTex, shingleTex, stainedTex, panelTex } from './_st-cyprians-church/tex.js';

export const meta = {
  name: "St. Cyprian's Episcopal Church",
  zh: '圣西普里安圣公会教堂',
  region: 'columbus',
  sources: [
    'mapillary:991977083506852', 'mapillary:158743536177373', 'mapillary:1566783558819124', 'mapillary:1654584529495042',
    'mapillary:487840472645237', 'mapillary:1750968796565565', 'mapillary:2304290183440104', 'mapillary:4562579717399986',
    'mapillary:2547476185760310', 'mapillary:1445504904109560', 'mapillary:3066615953700362', 'mapillary:459400585155411',
    'mapillary:2542030522986808', 'mapillary:1195442339819808', 'mapillary:1256491766603223',
    'bpda:BOS-R19WQ-NHZN9-XJAPQ', 'bpda:BOS-U45BP-G2T6E-4RIIO', 'bpda:BOS-P20QQ-P93LL-C3VQY',
    'bpda:2023 orthophoto (PDDL)', 'esri:World Imagery (reference only)',
  ],
};
export const replaces = ['w29742290', 'r15644098', 'w29861347', 'w405513143', 'w1157241769'];

// ------------------------------------------------------------------ church local frame
// u = metres from the Tremont front towards NW along the nave axis, v = across (+ = NE, St Cyprians Pl side)
const O = [206.35, 419.25], VV = [0.8286, -0.5599], UU = [-0.5599, -0.8286];
const W = (u, v) => [O[0] + u * UU[0] + v * VV[0], O[1] + u * UU[1] + v * VV[1]];
const W3 = (u, v, y) => { const p = W(u, v); return [p[0], y, p[1]]; };
const HU = UU, HV = VV, HmU = [-UU[0], -UU[1]], HmV = [-VV[0], -VV[1]];
const sOf = (F, u, v) => { const p = W(u, v); return (p[0] - F.a[0]) * F.t[0] + (p[1] - F.a[1]) * F.t[1]; };
const ROT = Math.atan2(-VV[1], VV[0]);   // K.box rotation that puts the box's local x along +v

const RIDGE = 12.0, EAVE = 5.3, HW = 6.7, BLOCK_H = 6.6, BLOCK_D = 2.7, GW = 3.85, NAVE_L = 29.5, FLOOR = 0.9, WD = 0.4;
const CHURCH_OSM = [[200.8, 423.0], [192.3, 409.8], [189.9, 411.5], [172.4, 386.8], [188.6, 374.9], [202.8, 395.7], [201.8, 396.6], [204.9, 401.3], [202.7, 402.6], [211.9, 415.5]];

// other buildings (OSM, game coords)
const EMP = { A: [205.0, 379.8], B: [226.5, 409.2], C: [243.0, 397.2], D: [221.5, 367.7] };   // A-B St Cyprians Pl, B-C Tremont
const ST22 = [[176.4, 359.9], [180.0, 364.8], [183.5, 369.6], [170.8, 379.0], [167.8, 375.0], [172.6, 371.5], [172.0, 370.7], [171.4, 369.9], [166.7, 373.4], [163.7, 369.3]];
const MOD = [[168.5, 351.4], [173.4, 357.0], [159.7, 369.0], [154.8, 363.4]];

export async function build(ctx) {
  const K = makeKit(ctx, 'st-cyprians-church');
  const S = signs(ctx);

  // ---------------------------------------------------------------- materials (8 private + roof, wood, metalDark + 1 sign page = 12)
  const M = (key, p, o) => { const m = new THREE.MeshStandardMaterial(p); K.defMat(key, m, o); return m; };
  M('scBrick', { map: brickTex('#9e6a58', '#bdb3a7', 3, 0.12), roughness: 0.92 });          // red brick (sunlit reads salmon #d2b8a7)
  M('scTrim', { color: 0xcfc6b4, roughness: 0.85 });                                           // limestone / concrete trim, steps, tracery
  M('scShingle', { map: shingleTex(), color: 0xd8d2c8, roughness: 0.95 });                    // pale grey-tan shingles (#d0c1ad sunlit)
  const st = stainedTex();
  const stained = M('scStained', { map: st.map, emissiveMap: st.em, emissive: 0xffe2b8, emissiveIntensity: 0, roughness: 0.25, metalness: 0.2 }, { cast: false });
  const glass = M('scGlass', { color: 0x4c5b66, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: 0.12, metalness: 0.35 }, { cast: false });
  M('scWhite', { map: brickTex('#dcdad3', '#cfccc4', 9, 0.03), roughness: 0.9 });            // white-painted brick / modular siding
  M('scBeige', { map: panelTex('#e2d6b8', 1.2, 0.6, 5), roughness: 0.85 });                  // Empire beige fibre-cement panels
  M('scGrey', { map: panelTex('#bfc3c1', 2.0, 0.2, 6, 'rgba(70,72,74,0.30)'), roughness: 0.8 }); // Empire grey lap siding
  ctx.time.onChange((t) => {
    stained.emissiveIntensity = 0.04 + t.night * 1.3;
    glass.emissiveIntensity = t.night * 0.75;
  });
  const BR = 'scBrick', TR = 'scTrim', SH = 'scShingle', SG = 'scStained', GL = 'scGlass', WH = 'scWhite', BE = 'scBeige', GR = 'scGrey', WOOD = 'wood', MD = 'metalDark', RF = 'roof';

  // ---------------------------------------------------------------- opening helper (holes + glass + surround + sill + tracery)
  function openings(F, list, depth = WD) {
    const holes = [];
    for (const o of list) {
      const ya = o.ya ?? o.ys, pts = archPts(o.s, o.w, o.y0, o.ys, ya, 10);
      holes.push(pts);
      const rec = o.rec ?? depth - 0.1;
      K.add(o.fill || SG, plate(F, pts, -rec));
      if (o.surround) K.add(TR, slab(F, archGrow(o.s, o.w, o.y0, o.ys, ya, 0.1), [pts], 0.05, 0.05));
      if (o.y0 > 0.3 && o.sill !== false) K.add(TR, fbox(F, o.s - o.w / 2 - 0.1, o.s + o.w / 2 + 0.1, o.y0 - 0.1, o.y0, -0.05, 0.1));
      const wt = -rec + 0.1;   // tracery plane, just in front of the glass
      if (o.kind === 'lancet') {           // plate tracery: cusped (trefoil) head
        const head = archPts(o.s, o.w, o.ys - 0.12, o.ys, ya, 10);
        K.add(TR, slab(F, head, [trefoilPts(o.s, o.ys + (ya - o.ys) * 0.36, o.w * 0.3)], 0.08, wt));
      } else if (o.kind === 'two' || o.kind === 'three') {
        const n = o.kind === 'two' ? 2 : 3, ring = o.ys + (ya - o.ys) * 0.5, r = o.w * (n === 2 ? 0.2 : 0.16);
        for (let k = 1; k < n; k++) K.add(TR, fbox(F, o.s - o.w / 2 + (o.w * k) / n - 0.05, o.s - o.w / 2 + (o.w * k) / n + 0.05, o.y0, ring - r * 0.7, wt - 0.08, wt));
        K.add(TR, slab(F, circlePts(o.s, ring, r, 20), [circlePts(o.s, ring, r - 0.07, 20)], 0.08, wt));
        if (n === 3) K.add(TR, fbox(F, o.s - o.w / 2, o.s + o.w / 2, o.y0 + (o.ys - o.y0) * 0.5 - 0.04, o.y0 + (o.ys - o.y0) * 0.5 + 0.04, wt - 0.08, wt));
      } else if (o.kind === 'round') {
        K.add(TR, fbox(F, o.s - o.w / 2, o.s + o.w / 2, o.ys - 0.04, o.ys + 0.04, wt - 0.08, wt));
        K.add(TR, fbox(F, o.s - 0.03, o.s + 0.03, o.y0, o.ys, wt - 0.08, wt));
      } else if (o.kind === 'door') {      // boarded / panelled wood leaves: centre stile + rails
        K.add(MD, fbox(F, o.s - 0.03, o.s + 0.03, o.y0, o.ys, -rec, -rec + 0.05));
      }
    }
    return holes;
  }
  const wallSlab = (F, outline, list, key = BR, depth = WD) => K.add(key, slab(F, outline, openings(F, list, depth), depth));
  const rect = (s0, s1, y0, y1) => [[s0, y0], [s1, y0], [s1, y1], [s0, y1]];

  // ================================================================ CHURCH
  // ---- front (SE, Tremont): s = v + 6.7
  const F0 = frame(W(0, -HW), W(0, HW));
  const C0 = HW;
  wallSlab(F0, [[C0 - GW, 0], [C0 + GW, 0], [C0 + GW, 8.4], [C0, RIDGE + 0.3], [C0 - GW, 8.4]], [
    { s: C0 - 0.575, w: 0.72, y0: 4.7, ys: 7.0, ya: 8.25, kind: 'lancet', surround: true },
    { s: C0 + 0.575, w: 0.72, y0: 4.7, ys: 7.0, ya: 8.25, kind: 'lancet', surround: true },
    { s: C0 - 2.15, w: 1.6, y0: FLOOR, ys: 2.7, ya: 3.6, fill: WOOD, kind: 'door', surround: true, sill: false },
    { s: C0, w: 1.6, y0: FLOOR, ys: 2.7, ya: 3.6, fill: WOOD, kind: 'door', surround: true, sill: false },
    { s: C0 + 2.15, w: 1.6, y0: FLOOR, ys: 2.7, ya: 3.6, fill: WOOD, kind: 'door', surround: true, sill: false },
  ]);
  for (const [a, b, cx] of [[0, C0 - GW, 1.5], [C0 + GW, 2 * HW, 2 * HW - 1.5]]) {
    wallSlab(F0, rect(a, b, 0, BLOCK_H), [{ s: cx, w: 0.65, y0: 1.6, ys: 3.3, ya: 3.85, surround: true }]);
    K.add(TR, fbox(F0, a - 0.05, b + 0.05, BLOCK_H, BLOCK_H + 0.18, -BLOCK_D, 0.08));          // flat coping of the corner block
    K.add(TR, fbox(F0, a, b, 0, 0.6, -0.02, 0.06));                                             // stone water table
  }
  // gable coping (stone rakes), kneelers, cross
  {
    const sh = 8.4, ap = RIDGE + 0.3;
    for (const sgn of [-1, 1]) {
      const p0 = F0.P(C0 + sgn * (GW + 0.08), sh + 0.1, -0.2), p1 = F0.P(C0, ap + 0.12, -0.2);
      K.add(TR, beam(p0, p1, 0.55, 0.2));
      K.add(TR, fbox(F0, C0 + sgn * GW - 0.32, C0 + sgn * GW + 0.32, sh - 0.35, sh + 0.05, -0.45, 0.08));
    }
    K.add(TR, fbox(F0, C0 - 0.35, C0 + 0.35, ap, ap + 0.35, -0.4, 0.0));
    K.add(TR, fbox(F0, C0 - 0.09, C0 + 0.09, ap + 0.35, ap + 2.0, -0.29, -0.11));
    K.add(TR, fbox(F0, C0 - 0.45, C0 + 0.45, ap + 1.3, ap + 1.48, -0.29, -0.11));
    K.add(TR, fbox(F0, C0 - GW, C0 + GW, 0, 0.6, -0.02, 0.06));
  }

  // ---- NE side (s = u)
  const FNE = frame(W(0, HW), W(NAVE_L, HW));
  wallSlab(FNE, [[0, 0], [NAVE_L, 0], [NAVE_L, EAVE], [BLOCK_D, EAVE], [BLOCK_D, BLOCK_H], [0, BLOCK_H]], [
    { s: 1.35, w: 0.6, y0: 1.6, ys: 3.3, ya: 3.8, surround: true },
    { s: 4.2, w: 1.1, y0: 0.55, ys: 2.6, ya: 3.15, fill: WOOD, kind: 'door', surround: true, sill: false },
    ...[6.3, 8.95, 11.7, 14.3].map((s) => ({ s, w: 0.95, y0: 1.7, ys: 3.55, ya: 4.02, kind: 'round', surround: true })),
  ]);
  // ---- SW side (faceFrame -> s runs from the NW end)
  const FSW = faceFrame(W(0, -HW), W(NAVE_L, -HW), HmV);
  const sw = (u) => sOf(FSW, u, -HW);
  wallSlab(FSW, [[0, 0], [NAVE_L, 0], [NAVE_L, BLOCK_H], [NAVE_L - BLOCK_D, BLOCK_H], [NAVE_L - BLOCK_D, EAVE], [0, EAVE]], [
    { s: sw(1.12), w: 0.36, y0: 1.8, ys: 3.9 }, { s: sw(1.58), w: 0.36, y0: 1.8, ys: 3.9 },
    ...[6.3, 8.95, 11.7, 14.3].map((u) => ({ s: sw(u), w: 1.1, y0: 1.7, ys: 3.35, ya: 4.45, kind: 'two', surround: true })),
  ]);
  // stepped buttresses with stone weatherings, both sides
  for (const [F, sf] of [[FNE, (u) => u], [FSW, sw]]) {
    for (const u of [2.95, 5.25, 7.6, 10.35, 13.0]) {
      const s = sf(u), big = u === 2.95, h1 = big ? 3.2 : 2.6, h2 = big ? 6.0 : 4.6;
      K.add(BR, fbox(F, s - 0.3, s + 0.3, 0, h1, -0.05, big ? 0.8 : 0.6));
      K.add(TR, fbox(F, s - 0.32, s + 0.32, h1, h1 + 0.14, -0.05, big ? 0.85 : 0.65));
      K.add(BR, fbox(F, s - 0.26, s + 0.26, h1 + 0.14, h2, -0.05, big ? 0.5 : 0.4));
      K.add(TR, fbox(F, s - 0.29, s + 0.29, h2, h2 + 0.14, -0.05, big ? 0.55 : 0.45));
    }
    K.add(TR, fbox(F, 0, NAVE_L, 0, 0.5, -0.02, 0.05));
  }
  // corner blocks' inner side walls (visible above the roof between v 5.4 and 6.7) + side lancets done above
  for (const sg of [-1, 1]) {
    const Fb = faceFrame(W(BLOCK_D, sg * HW), W(BLOCK_D, sg * GW), HU);
    K.add(BR, slab(Fb, rect(0, Fb.L, 0, BLOCK_H), [], 0.3));
    K.add(BR, quad(W3(0.2, sg * GW, BLOCK_H), W3(BLOCK_D, sg * GW, BLOCK_H), W3(BLOCK_D, sg * HW, BLOCK_H), W3(0.2, sg * HW, BLOCK_H), [0, 1, 0]));
  }
  // ---- NW gable (behind, above the hall)
  {
    const F = faceFrame(W(NAVE_L, -HW), W(NAVE_L, HW), HU);
    wallSlab(F, [[0, 0], [2 * HW, 0], [2 * HW, EAVE], [HW, RIDGE + 0.25], [0, EAVE]], [{ s: HW, w: 1.0, y0: 6.0, ys: 7.6, ya: 8.5, kind: 'lancet', surround: true }]);
    for (const sgn of [-1, 1]) K.add(TR, beam(F.P(HW + sgn * (HW + 0.1), EAVE + 0.05, -0.2), F.P(HW, RIDGE + 0.35, -0.2), 0.5, 0.18));
    K.add(TR, fbox(F, HW - 0.08, HW + 0.08, RIDGE + 0.4, RIDGE + 1.5, -0.28, -0.12));
    K.add(TR, fbox(F, HW - 0.35, HW + 0.35, RIDGE + 0.95, RIDGE + 1.1, -0.28, -0.12));
  }
  // ---- nave roof (45 deg, 0.35 m eave overhang), ridge cap
  const slope = (RIDGE - EAVE) / HW;
  for (const sg of [-1, 1]) {
    // inner strip (|v| < GW) runs the full length; outer strip starts behind the flat-topped corner blocks
    const ov = 0.35, ve = sg * (HW + ov), ye = EAVE - ov * slope, yg = RIDGE - GW * slope, u1 = NAVE_L - 0.25;
    const hint = [VV[0] * sg * 0.7, 0.7, VV[1] * sg * 0.7], nh = [-hint[0], -0.7, -hint[2]];
    const sG = Math.hypot(GW, RIDGE - yg), sE = Math.hypot(HW + ov, RIDGE - ye);
    for (const [ua, va, ya, sa] of [[0.25, sg * GW, yg, sG], [BLOCK_D, ve, ye, sE]]) {
      const vb = ua === 0.25 ? 0 : sg * GW, yb = ua === 0.25 ? RIDGE : yg, sb = ua === 0.25 ? 0 : sG;
      K.add(SH, quad(W3(ua, va, ya + 0.05), W3(u1, va, ya + 0.05), W3(u1, vb, yb + 0.05), W3(ua, vb, yb + 0.05), hint, [[ua, sE - sa], [u1, sE - sa], [u1, sE - sb], [ua, sE - sb]]));
      K.add(SH, quad(W3(ua, va, ya - 0.1), W3(u1, va, ya - 0.1), W3(u1, vb, yb - 0.1), W3(ua, vb, yb - 0.1), nh));
    }
    K.add(TR, quad(W3(BLOCK_D, ve, ye - 0.1), W3(u1, ve, ye - 0.1), W3(u1, ve, ye + 0.05), W3(BLOCK_D, ve, ye + 0.05), [VV[0] * sg, 0, VV[1] * sg]));      // fascia
    // brick gable-end piece above each corner block (closes the outer roof strip at u = BLOCK_D)
    const vTop = (RIDGE - BLOCK_H) / slope;
    K.add(BR, quad(W3(BLOCK_D, sg * GW, BLOCK_H), W3(BLOCK_D, sg * vTop, BLOCK_H), W3(BLOCK_D, sg * GW, yg + 0.05), W3(BLOCK_D, sg * GW, yg + 0.05), HmU, [[0, 0], [1.5, 0], [0, 1.5], [0, 1.5]]));
  }
  K.add(SH, beam(W3(0.25, 0, RIDGE + 0.1), W3(NAVE_L - 0.25, 0, RIDGE + 0.1), 0.3, 0.14));

  // ---- transepts (cross gables; ridge along v)
  function transept(u0, u1, vin, vout, eave, ridge, win) {
    const sg = Math.sign(vout), uc = (u0 + u1) / 2, hw = (u1 - u0) / 2;
    const F = faceFrame(W(u0, vout), W(u1, vout), sg > 0 ? HV : HmV);
    wallSlab(F, [[0, 0], [F.L, 0], [F.L, eave], [F.L / 2, ridge + 0.25], [0, eave]], [{ s: F.L / 2, ...win }]);
    for (const k of [-1, 1]) K.add(TR, beam(F.P(F.L / 2 + k * (hw + 0.08), eave + 0.05, -0.2), F.P(F.L / 2, ridge + 0.32, -0.2), 0.5, 0.18));
    K.add(TR, fbox(F, 0, F.L, 0, 0.5, -0.02, 0.05));
    for (const [u, h] of [[u0, HmU], [u1, HU]]) {
      const Fs = faceFrame(W(u, vin), W(u, vout), h);
      K.add(BR, slab(Fs, rect(0, Fs.L, 0, eave), [], WD));
    }
    // roof planes: eave line (u0|u1, eave) -> ridge (uc, ridge); valley on the nave roof (y = RIDGE - |v|*slope)
    const vEave = (RIDGE - eave) / slope, vRidge = (RIDGE - ridge) / slope, vEnd = Math.abs(vout) - 0.2;
    for (const ue of [u0, u1]) {
      const sl = Math.hypot(hw, ridge - eave);
      const hint = [UU[0] * Math.sign(ue - uc), 1, UU[1] * Math.sign(ue - uc)];
      K.add(SH, quad(W3(ue, sg * vEnd, eave + 0.05), W3(uc, sg * vEnd, ridge + 0.05), W3(uc, sg * vRidge, ridge + 0.05), W3(ue, sg * vEave, eave + 0.05), hint,
        [[vEnd, 0], [vEnd, sl], [vRidge, sl], [vEave, 0]]));
    }
    K.add(SH, beam(W3(uc, sg * vRidge, ridge + 0.1), W3(uc, sg * vEnd, ridge + 0.1), 0.26, 0.12));
  }
  transept(15.7, 21.4, 5.0, 8.9, 6.5, 10.7, { w: 2.2, y0: 2.2, ys: 4.9, ya: 6.7, kind: 'three', surround: true });
  transept(15.6, 22.4, -5.0, -9.3, 7.0, 10.4, { w: 2.2, y0: 2.4, ys: 5.0, ya: 6.9, kind: 'three', surround: true });

  // ---- generic prism walls with openings (ring oriented so frame normals face outward)
  function prism(poly, y0, y1, key, holesFn = () => [], { roof = RF, depth = 0.3, coping = TR } = {}) {
    const P = signedArea(poly) > 0 ? poly.slice().reverse() : poly.slice();
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length], F = frame(a, b);
      if (F.L < 0.3) return;
      K.add(key, slab(F, rect(0, F.L, y0, y1), openings(F, holesFn(F, i), depth), depth));
    });
    if (roof) K.flat(poly, y1 - 0.25, roof);
    if (coping) K.band(poly, y1, y1 + 0.12, coping, 0.06, depth + 0.02);
  }
  // pick the openings for the edge of a ring whose outward normal is closest to `hint`, given in local u positions
  const facing = (F, hint) => F.n[0] * hint[0] + F.n[1] * hint[1] > 0.95;

  // ---- sacristy (SW, flat 4.7 m) + chimney
  prism([W(22.4, -6.6), W(29.5, -6.6), W(29.5, -9.6), W(22.4, -9.45)], 0, 4.7, BR, (F) => facing(F, HmV)
    ? [24.6, 27.4].map((u) => ({ s: sOf(F, u, -9.5), w: 0.8, y0: 1.5, ys: 3.2, ya: 3.6, surround: true })) : []);
  K.box(0.95, 10.9, 0.75, ...((p) => [p[0], 0, p[1]])(W(23.2, -8.6)), ROT, BR);
  K.box(1.1, 0.2, 0.9, ...((p) => [p[0], 10.9, p[1]])(W(23.2, -8.6)), ROT, TR);
  // ---- NE link (flat 4.8 m) and the small cross-gabled wing behind it (eaves 4.2, ridge 7.9)
  prism([W(21.4, 6.5), W(26.3, 6.5), W(26.3, 10.15), W(21.4, 10.15)], 0, 4.8, BR, (F) => facing(F, HV)
    ? [22.8, 25.0].map((u) => ({ s: sOf(F, u, 10.15), w: 0.8, y0: 1.4, ys: 3.2, ya: 3.6, surround: true })) : []);
  {
    const u0 = 26.3, u1 = 32.5, uc = 29.4, eave = 4.2, ridge = 7.9;
    for (const [vv, h] of [[10.15, HV], [3.6, HmV]]) {
      const F = faceFrame(W(u0, vv), W(u1, vv), h);
      wallSlab(F, [[0, 0], [F.L, 0], [F.L, eave], [F.L / 2, ridge + 0.2], [0, eave]], h === HV ? [{ s: F.L / 2 - 0.6, w: 0.7, y0: 1.4, ys: 3.4, ya: 3.8, surround: true }, { s: F.L / 2 + 0.6, w: 0.7, y0: 1.4, ys: 3.4, ya: 3.8, surround: true }] : []);
      for (const k of [-1, 1]) K.add(TR, beam(F.P(F.L / 2 + k * 3.2, eave, -0.2), F.P(F.L / 2, ridge + 0.27, -0.2), 0.45, 0.16));
    }
    for (const [u, h] of [[u0, HmU], [u1, HU]]) { const F = faceFrame(W(u, 3.6), W(u, 10.15), h); K.add(BR, slab(F, rect(0, F.L, 0, eave), [], WD)); }
    for (const ue of [u0 - 0.25, u1 + 0.25]) {
      const ye = eave - 0.25 * (ridge - eave) / 3.1, hint = [UU[0] * Math.sign(ue - uc), 1, UU[1] * Math.sign(ue - uc)];
      K.add(SH, quad(W3(ue, 3.7, ye), W3(uc, 3.7, ridge + 0.05), W3(uc, 10.0, ridge + 0.05), W3(ue, 10.0, ye), hint, [[0, 0], [3.4, 0], [3.4, 6.3], [0, 6.3]]));
    }
  }
  // ---- white parish hall (3.7 m, flat; boarded windows, brown doors)
  const HALL = [W(29.5, -9.6), W(29.5, 3.6), W(32.5, 3.6), W(32.5, 10.15), [188.6, 374.9], [172.4, 386.8]];
  prism(HALL, 0, 3.7, WH, (F) => {
    if (F.L < 8) return [];
    const out = [], u0 = Math.min(...[0, F.L]), n = Math.max(1, Math.floor((F.L - 3.5) / 2.05));
    const step = (F.L - 3.4) / n;
    out.push({ s: 1.1, w: 1.0, y0: 0, ys: 2.3, fill: WOOD, kind: 'door', rec: 0.2 });
    if (F.L > 14) out.push({ s: F.L - 1.1, w: 1.0, y0: 0, ys: 2.3, fill: WOOD, kind: 'door', rec: 0.2 });
    for (let k = 0; k < n; k++) { const s = 1.9 + step * (k + 0.5); if (s > F.L - 1.9 + u0) break; out.push({ s, w: 1.25, y0: 1.0, ys: 2.75, fill: WOOD, rec: 0.08 }); }
    return out;
  }, { depth: 0.3 });

  // ---- porch: landing (+0.9), five steps, wooden ramp along the NE side, railings
  const LAND_W = 1.8, ST0 = C0 - 2.6, ST1 = C0 + 2.6, L0 = C0 - 4.3, L1 = 2 * HW + 1.7;
  K.add(TR, fbox(F0, L0, L1, 0, FLOOR, 0, LAND_W));
  for (let i = 1; i <= 4; i++) K.add(TR, fbox(F0, ST0, ST1, 0, 0.15 + 0.15 * i, LAND_W, LAND_W + 0.35 * (5 - i)));
  {
    const RL = 9.0, v0 = HW + 0.2, v1 = HW + 1.7;
    const top = (u) => FLOOR - (FLOOR - 0.15) * (u / RL);
    K.add(WOOD, quad(W3(0, v0, FLOOR), W3(RL, v0, top(RL)), W3(RL, v1, top(RL)), W3(0, v1, FLOOR), [0, 1, 0]));
    K.add(WOOD, quad(W3(0, v1, 0), W3(RL, v1, 0), W3(RL, v1, top(RL)), W3(0, v1, FLOOR), HV));
    // railing: posts every 1.5 m + top & mid rails (outer side), inner wall-side handrail
    for (let u = 0; u <= RL + 0.01; u += 1.5) K.box(0.1, 1.0, 0.1, ...((p) => [p[0], top(u), p[1]])(W(u, v1 - 0.05)), ROT, WOOD);
    K.add(WOOD, beam(W3(0, v1 - 0.05, FLOOR + 1.0), W3(RL, v1 - 0.05, top(RL) + 1.0), 0.08, 0.08));
    K.add(WOOD, beam(W3(0, v1 - 0.05, FLOOR + 0.5), W3(RL, v1 - 0.05, top(RL) + 0.5), 0.05, 0.12));
    K.add(MD, beam(W3(0, v0 + 0.05, FLOOR + 0.9), W3(RL, v0 + 0.05, top(RL) + 0.9), 0.05, 0.05));
    // landing railings (front edge either side of the steps, west end)
    const rail = (pa, pb) => {
      const L = Math.hypot(pb[0] - pa[0], pb[2] - pa[2]), n = Math.max(1, Math.round(L / 1.5));
      for (let k = 0; k <= n; k++) { const t = k / n; K.box(0.1, 1.0, 0.1, pa[0] + (pb[0] - pa[0]) * t, FLOOR, pa[2] + (pb[2] - pa[2]) * t, ROT, WOOD); }
      K.add(WOOD, beam([pa[0], FLOOR + 1.0, pa[2]], [pb[0], FLOOR + 1.0, pb[2]], 0.08, 0.08));
      K.add(WOOD, beam([pa[0], FLOOR + 0.5, pa[2]], [pb[0], FLOOR + 0.5, pb[2]], 0.05, 0.12));
    };
    rail(F0.P(ST1, 0, LAND_W - 0.05), F0.P(L1, 0, LAND_W - 0.05));
    rail(F0.P(L0, 0, LAND_W - 0.05), F0.P(ST0, 0, LAND_W - 0.05));
    rail(F0.P(L0 + 0.05, 0, 0.1), F0.P(L0 + 0.05, 0, LAND_W - 0.05));
    // handrails beside the steps
    for (const s of [ST0 + 0.1, ST1 - 0.1]) K.add(MD, beam(F0.P(s, FLOOR + 0.9, LAND_W), F0.P(s, 0.15 + 0.9, LAND_W + 1.4), 0.05, 0.05));
    // walkables + colliders
    const landPoly = [F0.P(L0, 0, 0), F0.P(L1, 0, 0), F0.P(L1, 0, LAND_W), F0.P(L0, 0, LAND_W)].map((p) => [p[0], p[2]]);
    ctx.walkable.addFlat(landPoly, FLOOR);
    const stepPoly = [F0.P(ST0, 0, LAND_W), F0.P(ST1, 0, LAND_W), F0.P(ST1, 0, LAND_W + 1.4), F0.P(ST0, 0, LAND_W + 1.4)].map((p) => [p[0], p[2]]);
    ctx.walkable.addFn(stepPoly, (x, z) => {
      const w = (x - F0.a[0]) * F0.n[0] + (z - F0.a[1]) * F0.n[1];
      const i = Math.max(0, Math.min(4, 4 - Math.floor((w - LAND_W) / 0.35)));
      return 0.15 + 0.15 * i;
    });
    const rampPoly = [W(0, v0), W(RL, v0), W(RL, v1), W(0, v1)];
    ctx.walkable.addFn(rampPoly, (x, z) => { const u = (x - O[0]) * UU[0] + (z - O[1]) * UU[1]; return top(Math.max(0, Math.min(RL, u))); });
    ctx.colliders.addPolyline([W(0.4, v1), W(RL, v1)], 0, 2.0);
    const pl = (s0, s1) => [F0.P(s0, 0, LAND_W), F0.P(s1, 0, LAND_W)].map((p) => [p[0], p[2]]);
    ctx.colliders.addPolyline(pl(ST1, L1), 0, 2.0);
    ctx.colliders.addPolyline(pl(L0, ST0), 0, 2.0);
    ctx.colliders.addPolyline([F0.P(L0, 0, 0), F0.P(L0, 0, LAND_W)].map((p) => [p[0], p[2]]), 0, 2.0);
  }
  // church notice board on the NE wall by the ramp (red panel, white letters)
  {
    const p = FNE.P(3.2, 2.0, 0.12);
    S.add("St. Cyprian's Episcopal Church", { x: p[0], y: p[1], z: p[2], rotY: Math.atan2(FNE.n[0], FNE.n[1]), h: 0.22, style: 'red', sub: 'All Are Welcome' });
  }
  ctx.colliders.addPolygon(CHURCH_OSM, 0, RIDGE + 1);

  // ================================================================ 1065-1067 TREMONT (Empire Insurance)
  {
    const G = 3.9, FL = [3.9, 7.0, 10.1, 13.2], TOPF = 16.3, ROOFY = 19.5;
    const wins = (cols, floors = FL, sill = 0.75, head = 2.45) => floors.flatMap((fy) => cols.map(([a, b]) => ({ s0: a, s1: b, y0: fy + sill, y1: fy + head })));
    // a wall zone with rectangular windows (white frames, mullions, glass)
    const zone = (F, s0, s1, y0, y1, key, ws = [], w0 = 0) => {
      const mine = ws.filter((o) => o.s0 >= s0 - 1e-3 && o.s1 <= s1 + 1e-3 && o.y0 >= y0 - 1e-3 && o.y1 <= y1 + 1e-3);
      const holes = mine.map((o) => rect(o.s0, o.s1, o.y0, o.y1));
      K.add(key, slab(F, rect(s0, s1, y0, y1), holes, 0.3, w0));
      for (const o of mine) {
        K.add(o.fill || GL, plate(F, rect(o.s0, o.s1, o.y0, o.y1), w0 - 0.2));
        if (o.fill) continue;
        K.add(WH, slab(F, rect(o.s0, o.s1, o.y0, o.y1), [rect(o.s0 + 0.06, o.s1 - 0.06, o.y0 + 0.06, o.y1 - 0.06)], 0.06, w0 - 0.12));
        const wd = o.s1 - o.s0, nm = wd > 1.9 ? 2 : wd > 1.0 ? 1 : 0;
        for (let k = 1; k <= nm; k++) { const s = o.s0 + (wd * k) / (nm + 1); K.add(WH, fbox(F, s - 0.03, s + 0.03, o.y0, o.y1, w0 - 0.2, w0 - 0.12)); }
        K.add(WH, fbox(F, o.s0, o.s1, o.y0 + 0.55, o.y0 + 0.6, w0 - 0.2, w0 - 0.12));
      }
    };
    const storefront = (F, s0, s1, doorAt) => {
      K.add(GL, plate(F, rect(s0, s1, 0.0, 3.3), -0.25));
      const n = Math.round((s1 - s0) / 1.1);
      for (let k = 0; k <= n; k++) { const s = s0 + ((s1 - s0) * k) / n; K.add(MD, fbox(F, s - 0.04, s + 0.04, 0, 3.3, -0.25, -0.12)); }
      K.add(MD, fbox(F, s0, s1, 2.55, 2.62, -0.25, -0.12));
      K.add(MD, fbox(F, s0, s1, 0, 0.35, -0.25, -0.1));
      if (doorAt != null) K.add(MD, fbox(F, doorAt - 0.95, doorAt + 0.95, 2.3, 2.4, -0.25, -0.08));
      K.add(MD, fbox(F, s0 - 0.1, s1 + 0.1, 3.3, 3.62, -0.05, 1.0));        // dark canopy / fascia
    };
    // SE (Tremont) — a = St Cyprians Pl corner
    const FSE = frame(EMP.B, EMP.C);
    storefront(FSE, 0, 11.0, 7.4);
    zone(FSE, 0, 11.0, 3.3, G, BE);
    zone(FSE, 11.0, 20.4, 0, G, GR, [[12.7, 13.6], [14.6, 15.8], [18.1, 19.7]].map(([a, b]) => ({ s0: a, s1: b, y0: 0.9, y1: 3.0 })));
    zone(FSE, 0, 1.56, G, TOPF, WH);
    zone(FSE, 1.56, 16.9, G, TOPF, BE, wins([[1.8, 2.6], [3.96, 5.28], [6.5, 7.9], [8.5, 10.6], [12.4, 13.1], [14.0, 15.5]]));
    zone(FSE, 16.9, 20.4, G, 20.0, GR, wins([[17.4, 19.2]]));
    for (const fy of FL) K.add(MD, fbox(FSE, 17.4, 19.2, fy + 2.45, fy + 3.85, -0.18, -0.1));   // dark spandrel panels
    for (const x of [6.0, 11.2]) K.add(BE, fbox(FSE, x - 0.04, x + 0.04, G, TOPF, 0, 0.04));         // panel reveals (vertical joints)
    // SW (St Cyprians Pl) — a = NW end, Tremont corner at s = 36.4
    const FSWe = frame(EMP.A, EMP.B), Ls = FSWe.L;
    storefront(FSWe, Ls - 6.0, Ls, null);
    zone(FSWe, Ls - 6.0, Ls, 3.3, G, BE);
    zone(FSWe, 0, Ls - 6.0, 0, G, GR, [
      ...[1.8, 5.0, 8.2, 11.4, 14.6, 17.8, 21.0].map((c) => ({ s0: c - 0.6, s1: c + 0.6, y0: 0.9, y1: 3.0 })),
      { s0: 24.8, s1: 27.0, y0: 0.0, y1: 3.0 },     // residential lobby door
    ]);
    K.add(MD, fbox(FSWe, 24.4, 27.4, 3.05, 3.3, -0.05, 1.4));
    const swCols = [...[0, 1, 2, 3, 4, 5].map((k) => [1.5 + 3.2 * k, 2.9 + 3.2 * k])];
    zone(FSWe, 0, 20.2, G, TOPF, BE, wins(swCols));
    zone(FSWe, 20.2, 24.6, G, TOPF, GR, wins([[21.6, 23.2]]));
    for (const fy of FL) K.add(MD, fbox(FSWe, 21.6, 23.2, fy + 2.45, fy + 3.85, -0.18, -0.1));
    zone(FSWe, 24.6, Ls, G, TOPF, BE, wins([[25.0, 26.4], [28.2, 28.9], [31.0, 32.4], [34.0, 34.8]]));
    // NW + NE (side / back): grey ground, grey (NW) / beige (NE) upper floors
    const FNW = frame(EMP.D, EMP.A), FNEe = frame(EMP.C, EMP.D);
    zone(FNW, 0, FNW.L, 0, G, GR, [{ s0: 3.4, s1: 4.6, y0: 0, y1: 2.4, fill: MD }, { s0: 9.4, s1: 10.6, y0: 0.9, y1: 3.0 }, { s0: 14.4, s1: 15.6, y0: 0.9, y1: 3.0 }]);
    zone(FNW, 0, FNW.L, G, TOPF, GR, wins([[2.5, 3.9], [8.0, 9.4], [11.1, 12.5], [16.6, 18.0]]));
    zone(FNEe, 0, FNEe.L, 0, G, GR, [{ s0: 30, s1: 31.2, y0: 0, y1: 2.4, fill: MD }]);
    zone(FNEe, 0, FNEe.L, G, TOPF, BE, wins([0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => [1.8 + 3.8 * k, 3.0 + 3.8 * k])));
    const MAIN = [EMP.A, EMP.B, EMP.C, EMP.D];
    K.flat(MAIN, TOPF, RF);
    K.band(MAIN, TOPF, TOPF + 0.15, WH, 0.06, 0.32);
    // top floor: set back 0.6 m from Tremont and St Cyprians Pl (terrace with railing in front)
    const inSW = [-FSWe.n[0] * 0.6, -FSWe.n[1] * 0.6], inSE = [-FSE.n[0] * 0.6, -FSE.n[1] * 0.6];
    const A2 = [EMP.A[0] + inSW[0], EMP.A[1] + inSW[1]], B2 = [EMP.B[0] + inSW[0] + inSE[0], EMP.B[1] + inSW[1] + inSE[1]], C2 = [EMP.C[0] + inSE[0], EMP.C[1] + inSE[1]];
    const TOPP = [A2, B2, C2, EMP.D];
    {
      const top = [TOPF];
      const fT = frame(B2, C2), fS = frame(A2, B2), fN = frame(EMP.D, A2), fE = frame(C2, EMP.D);
      const tw = (cols) => wins(cols, top, 0.7, 2.5);
      zone(fT, 0, fT.L, TOPF, ROOFY, GR, tw([[3.4, 4.7], [5.9, 7.3], [7.9, 10.0], [11.8, 12.5], [13.4, 14.9], [16.8, 18.6]]));
      zone(fS, 0, fS.L, TOPF, ROOFY, GR, tw([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => [1.4 + 3.4 * k, 2.7 + 3.4 * k])));
      zone(fN, 0, fN.L, TOPF, ROOFY, GR, tw([[2.5, 3.9], [8.0, 9.4], [11.1, 12.5], [16.6, 18.0]]));
      zone(fE, 0, fE.L, TOPF, ROOFY, GR, tw([0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => [1.8 + 3.8 * k, 3.0 + 3.8 * k])));
    }
    K.flat(TOPP, ROOFY - 0.2, RF);
    K.band(TOPP, ROOFY, ROOFY + 0.5, GR, 0.02, 0.25);
    // terrace railing along the two street faces
    for (const [a, b] of [[EMP.A, EMP.B], [EMP.B, EMP.C]]) {
      const F = frame(a, b);
      K.add(MD, fbox(F, 0.05, F.L - 0.05, TOPF + 1.0, TOPF + 1.06, -0.12, -0.06));
      for (let s = 0.1; s < F.L; s += 1.6) K.add(MD, fbox(F, s - 0.03, s + 0.03, TOPF, TOPF + 1.0, -0.12, -0.06));
    }
    // roof: stair/elevator penthouse (23.3 m) + condensing units
    const cx = (EMP.A[0] + EMP.C[0]) / 2, cz = (EMP.A[1] + EMP.C[1]) / 2, er = Math.atan2(-(EMP.B[1] - EMP.A[1]), EMP.B[0] - EMP.A[0]);
    K.box(7.0, 3.8, 4.2, cx + 1.5, ROOFY, cz + 2.0, er, GR);
    K.box(7.3, 0.15, 4.5, cx + 1.5, ROOFY + 3.8, cz + 2.0, er, WH);
    // condensing-unit grid on the south half of the roof (ortho: ~6 x 4 units NW of the penthouse)
    {
      const tA = [FSWe.t[0], FSWe.t[1]], tC = [FSE.t[0], FSE.t[1]];
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
        const a = (i - 2.5) * 1.9, c = (j - 1.5) * 2.2;
        K.box(1.0, 0.9, 1.0, 219.5 + tA[0] * a + tC[0] * c, ROOFY - 0.2, 381.5 + tA[1] * a + tC[1] * c, er, MD);
      }
    }
    // signage (photo: REALTY | EMPIRE INSURANCE over the canopy, phone number on the canopy fascia)
    const rotSE = Math.atan2(FSE.n[0], FSE.n[1]);
    const put = (F, s, y, w, txt, h, style) => { const p = F.P(s, y, w); S.add(txt, { x: p[0], y: p[1], z: p[2], rotY: Math.atan2(F.n[0], F.n[1]), h, style }); };
    put(FSE, 3.95, 3.42, 0.04, 'REALTY', 0.3, 'lettersDark');
    put(FSE, 8.6, 3.42, 0.04, 'EMPIRE INSURANCE', 0.32, 'lettersDark');
    put(FSE, 6.6, 3.32, 1.03, '617-445-1525', 0.22, 'letters');
    void rotSE;
    ctx.colliders.addPolygon(MAIN, 0, 23.5);
    label(ctx, { name: 'Empire Insurance (1065 Tremont St)', osmName: 'Empire Insurance', zh: '帝国保险（特里蒙特街1065号）', poly: MAIN, teleport: { x: 247.5, z: 418.5, yaw: (35 * Math.PI) / 180 } });
  }

  // ================================================================ 22/24 ST CYPRIANS PL (brick, basement + 3 floors, 9.8 m)
  prism(ST22, 0, 9.8, BR, (F) => {
    if (F.L < 4) return [];
    const n = Math.max(1, Math.floor(F.L / 2.4)), out = [];
    for (let k = 0; k < n; k++) {
      const s = (F.L * (k + 0.5)) / n;
      out.push({ s, w: 0.9, y0: 0.35, ys: 1.0, fill: GL, rec: 0.2 });
      for (const fy of [1.6, 4.3, 7.0]) out.push({ s, w: 0.95, y0: fy + 0.8, ys: fy + 2.4, fill: GL, rec: 0.2, surround: false });
    }
    return out;
  });
  ctx.colliders.addPolygon(ST22, 0, 10);

  // ================================================================ white one-storey building at (164,360) (4.0 m, flat roof)
  prism(MOD, 0, 4.0, WH, (F) => {
    const n = Math.floor(F.L / 3.5), out = [];
    for (let k = 0; k < n; k++) out.push({ s: (F.L * (k + 0.5)) / n, w: 1.0, y0: 1.2, ys: 2.3, fill: GL, rec: 0.15 });
    if (F.L > 15) out.splice(1, 1, { s: F.L * (1.5 / n), w: 1.0, y0: 0, ys: 2.2, fill: MD, rec: 0.15 });
    return out;
  }, { coping: WH });
  ctx.colliders.addPolygon(MOD, 0, 4.2);

  // ---------------------------------------------------------------- flush + label
  const meshes = K.flush(ctx.scene);
  S.build(ctx.scene);
  label(ctx, { name: meta.name, osmName: "St. Cyprian's Episcopal Church", zh: meta.zh, poly: CHURCH_OSM, teleport: { x: 216.9, z: 435.0, yaw: (34 * Math.PI) / 180 } });
  return meshes;
}
