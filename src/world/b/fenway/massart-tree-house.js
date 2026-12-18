// Tree House Residence Hall — Massachusetts College of Art and Design (578 Huntington Ave, 2012, ADD Inc).
// 21-storey slab, set back south of Huntington Ave behind Edwards/Rodgers, plaza to the west, parking to the east.
// Massing: BPDA BOS-UQT28-TENUP-287OC (CyberCity LOD 1.5, mislabelled "Wentworth - 500 Huntington Avenue PDA",
// covers exactly this footprint): 16.6 x 40.0 m slab, main roof 74.5 m, mechanical well along the east side
// enclosed by screens to ~79 m, dark stair shaft bump on the south face (roof 69.5 m).
// Facade (Commons 2018 photos + Mapillary): 2-storey base in dark chocolate metal panels, recessed glass
// storefront under a canopy with "MASSACHUSETTS COLLEGE OF ART AND DESIGN" on the W side; east entrance with
// canopy, dark granite plinth and lime-green framed windows. 18 storeys of copper / orange vertical metal panels
// in 2-storey bands with irregular punched windows and lime-green strips ("birch/tree trunks"), staggered
// 2-storey glazed bays at the NW corner, solid copper top band.
// Spec + sources: research/buildings/massart-tree-house/spec.md
import { fenwayKit, edgeFrame, P3, yawTo } from './_kit/index.js';
import { rng } from '../../../core/util.js';
import { treeHouseMaterials, ATLAS } from './_massart-tree-house/mats.js';

export const meta = {
  name: 'Tree House Residence Hall (MassArt)',
  zh: '麻省艺术学院树屋宿舍',
  region: 'fenway',
  sources: [
    'bpda:BOS-UQT28-TENUP-287OC', 'bpda:BOS-AXEGP-2LEGZ-UIN33', 'bpda:ortho-2023', 'osm:w212128068',
    'commons:File:2018 MassArt Treehouse Residence from west.jpg',
    'commons:File:2018 MassArt Treehouse Residence from below.jpg',
    'mapillary:153186173358012', 'mapillary:160511669329282', 'mapillary:1139201482340856',
    'mapillary:2205084756778729', 'mapillary:2622842728203663', 'mapillary:1152558660582062',
    'mapillary:1102039229512760', 'mapillary:4698510720473296',
  ],
};
export const replaces = ['w212128068'];

// ---------------------------------------------------------------- massing (BPDA footprint, rectified)
const NW = [-635.4, 329.5];
const TS = [-0.4251, 0.9052];   // unit vector along the slab, north -> south
const TE = [0.9052, 0.4251];    // unit vector across, west -> east
const WID = 16.64, LEN = 40.0;
const at = (e, s) => [NW[0] + TE[0] * e + TS[0] * s, NW[1] + TE[1] * e + TS[1] * s];
const NE = at(WID, 0), SW = at(0, LEN), SE = at(WID, LEN);
const BUMP = { e0: 9.0, d: 1.65, top: 69.5 };   // south stair shaft
const WELL_E = 9.74;                            // inner mechanical screen line (BPDA 78.7-79.3 m)

const Y_COP = 7.4;      // copper starts (top of the 2-storey base); windowless copper skirt up to F0
const F0 = 8.4;         // first copper floor (storey 3)
const FH = 3.25;        // floor-to-floor
const NBAND = 9;        // 9 two-storey panel bands + 1 single-storey band = 19 floors (storeys 3..21)
const Y_TOPF = F0 + (NBAND * 2 + 1) * FH;   // 70.15 (BPDA shaft roof 69.5); solid top band to 74.5
const ROOF = 74.5, SCREEN = 79.0;
// low 2-storey glass pavilion north of the tower, flush with the W face (no BPDA/OSM outline: from Mapillary
// 2205084756778729 / 2622842728203663 bearings): e 0..14, s -8..0, roof 6.8 m, deep overhang N/W
const PAV = { e1: 14.0, s: -8.0, h: 6.8, over: 1.2 };

export async function build(ctx) {
  const K = fenwayKit(ctx);
  treeHouseMaterials(K);
  const B = K.builder();
  const R = rng(578);

  const FW = edgeFrame(NW, SW), FS = edgeFrame(SW, SE), FE = edgeFrame(SE, NE), FN = edgeFrame(NE, NW);

  // ---------------------------------------------------------- copper skin
  // per face: [u0, u1, topY] runs (u0..u1 where the copper reaches topY)
  const faces = [
    { E: FW, id: 0, bands: [[0, LEN]], tops: [[0, LEN, ROOF]] },
    { E: FS, id: 1, bands: [[0, BUMP.e0]], tops: [[0, WELL_E, ROOF], [WELL_E, WID, SCREEN]] },
    { E: FE, id: 2, bands: [[0, LEN]], tops: [[0, LEN, SCREEN]] },
    { E: FN, id: 3, bands: [[0, WID]], tops: [[0, WID - WELL_E, SCREEN], [WID - WELL_E, WID, ROOF]] },
  ];
  for (const f of faces) {
    for (const [u0, u1] of f.bands) {
      copper(B, f.E, u0, u1, Y_COP, F0, 'solid', R() * 20, false, (F0 - Y_COP) / ATLAS.SOLID_H);
      for (let j = 0; j < NBAND; j++) {
        const y0 = F0 + j * 2 * FH;
        copper(B, f.E, u0, u1, y0, y0 + 2 * FH, (f.id * 3 + j * 5 + (j >> 1)) % 4, R() * 20, R() < 0.5);
      }
      copper(B, f.E, u0, u1, Y_TOPF - FH, Y_TOPF, (f.id + 1) % 4, R() * 20, R() < 0.5, 0.5); // storey 21 (lower half of a band)
    }
    for (const [u0, u1, top] of f.tops) copper(B, f.E, u0, u1, Y_TOPF, top, 'solid', R() * 20, R() < 0.5, Math.min(1, (top - Y_TOPF) / ATLAS.SOLID_H));
  }
  // the bump top / south face above the shaft is covered by the S top run; copper soffit under the W/N overhang
  for (const E of [FW, FN]) copperUnder(B, E, 0, E.L, Y_COP, -0.7, 0);

  // ---------------------------------------------------------- NW corner: staggered 2-storey glazed bays
  for (let j = 0; j < NBAND; j++) {
    const y0 = F0 + j * 2 * FH, odd = j % 2;
    const cw = odd ? 1.6 : 3.1, cn = odd ? 3.1 : 1.6;
    bay(B, FW, -0.12, cw, y0, true);                       // W face, wraps the corner
    bay(B, FN, WID - cn, WID + 0.12, y0, true);            // N face, wraps the corner
    const gw = odd ? 2.7 : 4.7;
    if (j < NBAND - 1 || odd) bay(B, FW, gw, gw + 3.3, y0);   // second W bay, alternating position
    const gn = odd ? 6.6 : 8.4;
    bay(B, FN, WID - gn - 3.3, WID - gn, y0);
    // NE corner: narrow stacked corner windows on the east face
    bay(B, FE, LEN - (odd ? 1.5 : 2.4), LEN - 0.05, y0);
  }
  bay(B, FW, -0.12, 3.1, Y_TOPF - FH, true, 1); bay(B, FN, WID - 1.6, WID + 0.12, Y_TOPF - FH, true, 1);
  // lime-green square frames (box windows)
  greenFrame(B, FW, 7.2, 9.6, F0 + 14 * FH - 0.2, F0 + 16 * FH - 0.4);
  greenFrame(B, FW, 31.0, 32.8, F0 + 7 * FH - 0.3, F0 + 8 * FH + 0.15);
  greenFrame(B, FE, 29.5, 31.0, F0 + 2 * FH - 0.25, F0 + 3 * FH + 0.1);
  greenFrame(B, FN, 3.0, 4.6, F0 + 9 * FH - 0.25, F0 + 10 * FH + 0.1);

  // ---------------------------------------------------------- base: west + north (recessed under the copper)
  const SF = 5.6, CY0 = 5.6, CY1 = 6.6;   // storefront head; lettering band bottom/top (Mapillary 2205084756778729)
  for (const E of [FW, FN]) {
    const L = E.L, isW = E === FW;
    // storefront glass 0..4.0 at d=-1.4, brown band above at d=-0.7
    glassRect(B, 'storeGlass', E, 0, L, 0.15, SF, -1.4);
    for (let u = 1.5; u < L; u += 1.5) B.boxE('dark', E, u - 0.04, u + 0.04, 0.15, SF, -1.4, -1.33, { ends: false });
    B.boxE('thGranite', E, 0, L, 0, 0.15, -1.6, -1.35, { ends: false });
    B.quad('thBrown', P3(E, 0, SF, -0.7), P3(E, 0, SF, -1.4), P3(E, L, SF, -1.4), P3(E, L, SF, -0.7), [0, 0], [0, 0.7], [L, 0.7], [L, 0], [0, -1, 0]);
    const ribbons = [];
    const holes = ribbons.map(([u0, u1]) => ({ u0, u1, y0: 5.0, y1: 6.3 }));
    wallHoles(B, 'thBrown', E, SF, Y_COP, holes, -0.7);
    for (const [u0, u1, g] of ribbons) {
      reveal(B, E, u0, u1, 5.0, 6.3, -0.7, 0.15, 'thBrown');
      glassRect(B, 'storeGlass', E, u0, u1, 5.0, 6.3, -0.85);
      if (g) frame(B, 'thGreen', E, u0, u1, 5.0, 6.3, -0.7, 0.22, 0.1);
    }
    // columns on the facade line
    for (let u = isW ? 4.0 : 4.2; u < L - 1; u += 8.0) B.boxE('dark', E, u - 0.18, u + 0.18, 0, CY0, -0.55, -0.2);
    // end returns where the recess meets a flush face
    if (isW) endReturn(B, E, L, 0, Y_COP, -1.4, 0, false);
    else endReturn(B, E, 0, 0, Y_COP, -1.4, 0, true);
  }
  // NW corner column
  const cNW = at(-0.3, -0.3);
  B.box('dark', cNW[0], cNW[1], 0.4, 0.4, 0, Y_COP, -0.4396);
  // continuous dark band along the top of the W glazing; lettering runs from the pavilion onto the tower
  B.boxE('thBrown', FW, 0, LEN, CY0, CY1, -1.4, 0.1, { ends: true });
  B.quad('thSign', P3(FW, PAV.s, CY0 + 0.05, 0.115), P3(FW, 10.0, CY0 + 0.05, 0.115), P3(FW, 10.0, CY1 - 0.05, 0.115), P3(FW, PAV.s, CY1 - 0.05, 0.115), [0, 0], [1, 0], [1, 1], [0, 1], [FW.nx, 0, FW.nz]);
  for (let u = 1.5; u < LEN; u += 3.0) B.quad('lampGlow', P3(FW, u - 0.15, CY0 - 0.01, -0.5), P3(FW, u + 0.15, CY0 - 0.01, -0.5), P3(FW, u + 0.15, CY0 - 0.01, -0.2), P3(FW, u - 0.15, CY0 - 0.01, -0.2), [0, 0], [1, 0], [1, 1], [0, 1], [0, -1, 0]);
  pavilion(B);

  // ---------------------------------------------------------- base: east (entrance, granite plinth, green frames)
  {
    const E = FE, L = E.L;
    const sf = { u0: 5.5, u1: 12.5, y0: 0, y1: 3.2 };
    const rib = { u0: 5.2, u1: 12.8, y0: 4.25, y1: 5.6 };
    const tall = { u0: 25.5, u1: 27.3, y0: 0.35, y1: 6.0 };
    const svc = { u0: 0, u1: 5.5, y0: 0, y1: 2.8 };
    const GH = 1.2; // granite plinth height
    wallHoles(B, 'thBrown', E, 0, Y_COP, [sf, rib, tall, svc, { u0: 12.5, u1: L, y0: 0, y1: GH }], 0);
    // granite plinth (proud), service base (grey metal, two doors)
    B.boxE('thGranite', E, 12.5, tall.u0, 0, GH, 0, 0.08, { ends: false }); B.boxE('thGranite', E, tall.u1, L, 0, GH, 0, 0.08, { ends: false });
    B.boxE('thGranite', E, 12.5, L, GH, GH + 0.05, 0, 0.1, { ends: false, bottom: false });
    B.boxE('metal', E, svc.u0, svc.u1, 0, svc.y1, -0.02, 0.04, { ends: false });
    for (const u of [1.4, 3.8]) B.boxE('dark', E, u, u + 1.0, 0, 2.3, 0.04, 0.06, { ends: false });
    // entrance storefront (recessed) + canopy
    reveal(B, E, sf.u0, sf.u1, 0, sf.y1, 0, 0.35, 'thBrown');
    glassRect(B, 'storeGlass', E, sf.u0, sf.u1, 0, sf.y1, -0.35);
    for (let u = sf.u0; u <= sf.u1 + 0.01; u += 1.0) B.boxE('dark', E, u - 0.04, u + 0.04, 0, sf.y1, -0.35, -0.28, { ends: false });
    canopy(B, E, 1.0, 16.5, 3.2, 4.0, 0, 3.0, null, true);
    // green-framed ribbon window above the canopy, tall green-framed window
    for (const o of [rib, tall]) {
      reveal(B, E, o.u0, o.u1, o.y0, o.y1, 0, 0.18, 'thBrown');
      glassRect(B, 'storeGlass', E, o.u0, o.u1, o.y0, o.y1, -0.18);
      frame(B, 'thGreen', E, o.u0, o.u1, o.y0, o.y1, 0, 0.3, 0.12);
      const n = Math.max(1, Math.round((o.u1 - o.u0) / 1.0));
      for (let k = 1; k < n; k++) { const u = o.u0 + (o.u1 - o.u0) * k / n; B.boxE('dark', E, u - 0.03, u + 0.03, o.y0, o.y1, -0.18, -0.12, { ends: false }); }
    }
    for (let k = 1; k < 4; k++) { const y = tall.y0 + (tall.y1 - tall.y0) * k / 4; B.boxE('dark', E, tall.u0, tall.u1, y - 0.04, y + 0.04, -0.18, -0.12, { ends: false }); }
    // lime-green and copper accent strips on the brown base
    B.boxE('thGreen', E, 1.0, 1.28, 0.9, 6.1, 0, 0.06);
    B.boxE('thGreen', E, 19.4, 19.7, 1.1, 5.6, 0, 0.06);
    copperStrip(B, E, 22.2, 22.55, 1.3, 5.6);
    copperStrip(B, E, 35.5, 35.85, 1.4, 6.0);
  }

  // ---------------------------------------------------------- base: south (granite plinth + brown, door)
  {
    const E = FS, u1 = BUMP.e0;
    const door = { u0: 3.2, u1: 5.0, y0: 0, y1: 2.6 }, GH = 1.2;
    wallHoles(B, 'thBrown', E, 0, Y_COP, [door, { u0: 0, u1: u1, y0: 0, y1: GH }, { u0: u1, u1: WID, y0: 0, y1: Y_COP }], 0);
    B.boxE('thGranite', E, 0, door.u0, 0, GH, 0, 0.08, { ends: false }); B.boxE('thGranite', E, door.u1, u1, 0, GH, 0, 0.08, { ends: false });
    B.boxE('dark', E, door.u0, door.u1, 0, 2.5, -0.15, -0.1, { ends: false });
    B.boxE('metal', E, door.u0 - 0.2, door.u1 + 0.2, 2.5, 2.7, 0, 0.9);
    // stair shaft bump: dark brown to 69.5 m with a thin cap
    const bp = [at(BUMP.e0, LEN), at(BUMP.e0, LEN + BUMP.d), at(WID, LEN + BUMP.d), at(WID, LEN)];
    B.prism('thBrown', bp, 0, BUMP.top, { top: true });
    B.band('metal', bp, BUMP.top - 0.1, BUMP.top + 0.15, 0.04, { bottom: false });
  }

  // ---------------------------------------------------------- roof: membrane, copings, mechanical well
  B.flat('white', [NW, SW, SE, NE], ROOF - 0.02);
  for (const [E, u0, u1] of [[FW, 0, LEN], [FS, 0, WELL_E], [FN, WID - WELL_E, WID]]) B.boxE('metal', E, u0, u1, ROOF, ROOF + 0.75, -0.3, 0.06, { ends: false });
  for (const [E, u0, u1] of [[FE, 0, LEN], [FS, WELL_E, WID], [FN, 0, WID - WELL_E]]) {
    B.boxE('metal', E, u0, u1, SCREEN, SCREEN + 0.15, -0.3, 0.06, { ends: false });
    B.quad('thBrown', P3(E, u1, ROOF, -0.3), P3(E, u0, ROOF, -0.3), P3(E, u0, SCREEN, -0.3), P3(E, u1, SCREEN, -0.3), [0, 0], [u1 - u0, 0], [u1 - u0, 4.5], [0, 4.5], [-E.nx, 0, -E.nz]);
  }
  const SC = edgeFrame(at(WELL_E, 0), at(WELL_E, LEN));
  B.boxE('metal', SC, 0, LEN, ROOF, SCREEN, -0.2, 0, { back: true });
  const RY = -0.4396; // building rotation for B.box
  for (const [e, s, w, d, h] of [[13.2, 11.5, 3.6, 4.5, 3.0], [13.0, 20.0, 4.0, 5.2, 3.7], [13.3, 28.5, 3.0, 4.0, 3.3], [12.6, 35.0, 2.2, 2.2, 2.0]]) {
    const c = at(e, s); B.box('metal', c[0], c[1], w, d, ROOF, ROOF + h, RY);
  }
  { const c = at(4.0, 3.2); B.box('metal', c[0], c[1], 5.0, 3.6, ROOF, ROOF + 2.8, RY); }
  { const c = at(5.0, 22.0); B.box('metal', c[0], c[1], 2.0, 1.4, ROOF, ROOF + 1.3, RY); }

  K.flush(B, 'massart-tree-house', { maxDraws: 12, maxTris: 60000 });

  const foot = [NW, SW, at(BUMP.e0, LEN), at(BUMP.e0, LEN + BUMP.d), at(WID, LEN + BUMP.d), NE];
  K.collide(foot, 0, SCREEN);
  K.collide([at(0, PAV.s), at(0, 0), at(PAV.e1, 0), at(PAV.e1, PAV.s)], 0, PAV.h + 0.3);
  const tp = [-674.0, 333.0];
  const c = at(WID / 2, LEN / 2);
  K.label({ name: meta.name, zh: meta.zh, poly: foot, x: c[0], z: c[1], teleport: { x: tp[0], z: tp[1], yaw: yawTo(tp[0], tp[1], -641.0, 345.0) } });
}

// ---------------------------------------------------------------- helpers
/** north pavilion: glazed walls with mullions, dark band at the top, flat roof with deep overhang + wood soffit */
function pavilion(B) {
  const { e1, s: s0, h, over } = PAV;
  const fW = edgeFrame(at(0, 0), at(0, s0));      // west face (outward west); u from tower corner northwards
  const fN = edgeFrame(at(e1, s0), at(0, s0));    // north face
  const fE = edgeFrame(at(e1, 0), at(e1, s0));    // east face
  for (const [E, band] of [[fW, false], [fN, true], [fE, true]]) {
    const L = E.L;
    // west face sits under the tower lettering band (band drawn by the W band box/sign), others get their own
    glassRect(B, 'storeGlass', E, 0, L, 0.15, 5.6, -0.25);
    for (let u = 0; u <= L + 0.01; u += L / Math.max(1, Math.round(L / 1.6))) B.boxE('dark', E, u - 0.05, u + 0.05, 0.15, 5.6, -0.25, -0.15, { ends: false });
    B.boxE('dark', E, 0, L, 2.9, 2.98, -0.25, -0.17, { ends: false });
    B.boxE('thGranite', E, 0, L, 0, 0.15, -0.3, 0, { ends: false });
    B.boxE('thBrown', E, 0, L, 5.6, h, -0.3, band ? 0 : 0.1, { ends: false, bottom: true });
  }
  // the west lettering band continues over the pavilion face
  B.boxE('thBrown', FWfor(), s0, 0, 5.6, 6.6, -0.3, 0.1, { ends: false });
  // roof slab with overhang on N + W, wood-brown soffit, white membrane top
  const r0 = [at(-over, s0 - over), at(-over, 0), at(e1, 0), at(e1, s0 - over)];
  B.prism('thBrown', r0, h, h + 0.3, { top: false, bottom: true });
  B.flat('white', r0, h + 0.3);
  for (let e = 1.2; e < e1; e += 3.0) for (const s of [s0 - over / 2]) {
    const c = at(e, s); B.box('lampGlow', c[0], c[1], 0.3, 0.3, h - 0.02, h - 0.01, -0.4396);
  }
}
const FWfor = () => edgeFrame(NW, SW);

/** copper panel skin quad on face E, u0..u1 x y0..y1 at depth d. row: band variant 0..3 or 'solid';
 *  off: texture offset (m), mirror: flip horizontally, vFrac: fraction of the row height used (solid strips) */
function copper(B, E, u0, u1, y0, y1, row, off, mirror, vFrac = 1, d = 0) {
  const [va, vb] = ATLAS.v(row);
  const v0 = va, v1 = va + (vb - va) * vFrac;
  const U = (u) => (mirror ? off - u : off + u) / ATLAS.W;
  B.quad('thCopper', P3(E, u0, y0, d), P3(E, u1, y0, d), P3(E, u1, y1, d), P3(E, u0, y1, d), [U(u0), v0], [U(u1), v0], [U(u1), v1], [U(u0), v1], [E.nx, 0, E.nz]);
}
function copperUnder(B, E, u0, u1, y, d0, d1) {
  const [va] = ATLAS.v('solid');
  B.quad('thCopper', P3(E, u0, y, d0), P3(E, u1, y, d0), P3(E, u1, y, d1), P3(E, u0, y, d1), [u0 / 20, va], [u1 / 20, va], [u1 / 20, va + 0.01], [u0 / 20, va + 0.01], [0, -1, 0]);
}
function copperStrip(B, E, u0, u1, y0, y1) {
  const [va, vb] = ATLAS.v('solid');
  const uc = 0.37; // a plain orange panel column of the solid strip
  for (const [a, b, d] of [[u0, u1, 0.06]]) B.quad('thCopper', P3(E, a, y0, d), P3(E, b, y0, d), P3(E, b, y1, d), P3(E, a, y1, d), [uc, va], [uc + 0.004, va], [uc + 0.004, vb], [uc, vb], [E.nx, 0, E.nz]);
}
function glassRect(B, mat, E, u0, u1, y0, y1, d) {
  B.quad(mat, P3(E, u0, y0, d), P3(E, u1, y0, d), P3(E, u1, y1, d), P3(E, u0, y1, d), [u0, y0], [u1, y0], [u1, y1], [u0, y1], [E.nx, 0, E.nz]);
}
/** opening reveals (jambs + head + sill) from face depth d back by r */
function reveal(B, E, u0, u1, y0, y1, d, r, mat) {
  const t = [E.tx, 0, E.tz];
  B.quad(mat, P3(E, u0, y0, d), P3(E, u0, y0, d - r), P3(E, u0, y1, d - r), P3(E, u0, y1, d), [0, y0], [r, y0], [r, y1], [0, y1], t);
  B.quad(mat, P3(E, u1, y0, d - r), P3(E, u1, y0, d), P3(E, u1, y1, d), P3(E, u1, y1, d - r), [0, y0], [r, y0], [r, y1], [0, y1], [-t[0], 0, -t[2]]);
  B.quad(mat, P3(E, u1, y1, d), P3(E, u0, y1, d), P3(E, u0, y1, d - r), P3(E, u1, y1, d - r), [u0, 0], [u1, 0], [u1, r], [u0, r], [0, -1, 0]);
  if (y0 > 0.01) B.quad(mat, P3(E, u0, y0, d), P3(E, u1, y0, d), P3(E, u1, y0, d - r), P3(E, u0, y0, d - r), [u0, 0], [u1, 0], [u1, r], [u0, r], [0, 1, 0]);
}
/** surround frame of width w protruding p around an opening */
function frame(B, mat, E, u0, u1, y0, y1, d, w, p) {
  B.boxE(mat, E, u0 - w, u0, y0 - w, y1 + w, d, d + p, { bottom: true });
  B.boxE(mat, E, u1, u1 + w, y0 - w, y1 + w, d, d + p, { bottom: true });
  B.boxE(mat, E, u0, u1, y1, y1 + w, d, d + p, { ends: false });
  B.boxE(mat, E, u0, u1, y0 - w, y0, d, d + p, { ends: false });
}
/** projecting lime-green box frame with its own window inside */
function greenFrame(B, E, u0, u1, y0, y1) {
  B.quad('thBrown', P3(E, u0, y0, 0.03), P3(E, u1, y0, 0.03), P3(E, u1, y1, 0.03), P3(E, u0, y1, 0.03), [u0, y0], [u1, y0], [u1, y1], [u0, y1], [E.nx, 0, E.nz]);
  const fy = y1 - y0 > 4 ? [[y0 + 0.35, y0 + (y1 - y0) / 2 - 0.35], [y0 + (y1 - y0) / 2 + 0.35, y1 - 0.35]] : [[y0 + 0.3, y1 - 0.3]];
  for (const [a, b] of fy) glassRect(B, 'storeGlass', E, u0 + 0.25, u1 - 0.25, a, b, 0.05);
  frame(B, 'thGreen', E, u0 + 0.22, u1 - 0.22, y0 + 0.22, y1 - 0.22, 0, 0.22, 0.32);
}
/** 2-storey glazed bay: dark brown frame panel + 2 floors of glass with mullions, slightly proud of the copper */
function bay(B, E, u0, u1, y0, corner = false, nf = 2) {
  const p = 0.14;
  B.boxE('thBrown', E, u0, u1, y0 + 0.12, y0 + nf * FH - 0.12, 0, p, { ends: !corner });
  if (corner) { // only the inner end gets a return
    const inner = u0 < 0 ? u1 : u0, s = u0 < 0 ? 1 : -1;
    B.quad('thBrown', P3(E, inner, y0 + 0.12, 0), P3(E, inner, y0 + 0.12, p), P3(E, inner, y0 + nf * FH - 0.12, p), P3(E, inner, y0 + nf * FH - 0.12, 0), [0, 0], [p, 0], [p, 6], [0, 6], [E.tx * s, 0, E.tz * s]);
  }
  const g0 = Math.max(u0, -0.0) + 0.16, g1 = Math.min(u1, E.L) - 0.16;
  if (g1 - g0 < 0.4) return;
  for (let f = 0; f < nf; f++) {
    const ya = y0 + f * FH + 0.45, yb = y0 + f * FH + 2.95;
    glassRect(B, 'storeGlass', E, g0, g1, ya, yb, p + 0.01);
    const n = Math.max(1, Math.round((g1 - g0) / 1.25));
    for (let k = 1; k < n; k++) { const u = g0 + (g1 - g0) * k / n; B.boxE('dark', E, u - 0.035, u + 0.035, ya, yb, p, p + 0.05, { ends: false, top: false, bottom: false }); }
    B.boxE('dark', E, g0, g1, ya + 0.85, ya + 0.9, p, p + 0.04, { ends: false });
  }
}
/** canopy box: u0..u1, y0..y1, from d0 (wall) to d1 (front). sign: [u0,u1] of sign text on the fascia */
function canopy(B, E, u0, u1, y0, y1, d0, d1, sign, copperFascia = false) {
  const nn = [E.nx, 0, E.nz];
  // fascia (front)
  const fq = (mat, a, b, ya, yb, uv) => B.quad(mat, P3(E, a, ya, d1), P3(E, b, ya, d1), P3(E, b, yb, d1), P3(E, a, yb, d1), ...(uv || [[a, ya], [b, ya], [b, yb], [a, yb]]), nn);
  if (sign) {
    const [s0, s1] = sign;
    fq('thBrown', u0, s0, y0, y1); fq('thBrown', s1, u1, y0, y1);
    fq('thSign', s0, s1, y0, y1, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  } else if (copperFascia) {
    const [va, vb] = ATLAS.v('solid');
    const ym = (y0 + y1) / 2;
    fq('thCopper', u0, u1, y0, ym, [[u0 / 20, va], [u1 / 20, va], [u1 / 20, va + (vb - va) * 0.08], [u0 / 20, va + (vb - va) * 0.08]]);
    fq('thBrown', u0, u1, ym, y1);
  } else fq('thBrown', u0, u1, y0, y1);
  B.boxE('metal', E, u0, u1, y1, y1 + 0.05, d0, d1 + 0.03, { bottom: false });
  B.quad('thBrown', P3(E, u0, y0, d0), P3(E, u1, y0, d0), P3(E, u1, y0, d1), P3(E, u0, y0, d1), [u0, 0], [u1, 0], [u1, d1 - d0], [u0, d1 - d0], [0, -1, 0]);
  // canopy ends
  for (const [u, s] of [[u0, -1], [u1, 1]]) B.quad('thBrown', P3(E, u, y0, d0), P3(E, u, y0, d1), P3(E, u, y1, d1), P3(E, u, y1, d0), [0, y0], [d1 - d0, y0], [d1 - d0, y1], [0, y1], [E.tx * s, 0, E.tz * s]);
  // downlights
  for (let u = u0 + 1.2; u < u1 - 0.6; u += 2.6) {
    const d = (d0 + d1) / 2;
    B.quad('lampGlow', P3(E, u - 0.15, y0 - 0.01, d - 0.15), P3(E, u + 0.15, y0 - 0.01, d - 0.15), P3(E, u + 0.15, y0 - 0.01, d + 0.15), P3(E, u - 0.15, y0 - 0.01, d + 0.15), [0, 0], [1, 0], [1, 1], [0, 1], [0, -1, 0]);
  }
}
/** side return wall at u (between depths d0..d1), facing +t (sPos) or -t */
function endReturn(B, E, u, y0, y1, d0, d1, sPos) {
  const s = sPos ? -1 : 1;
  B.quad('thBrown', P3(E, u, y0, d0), P3(E, u, y0, d1), P3(E, u, y1, d1), P3(E, u, y1, d0), [d0, y0], [d1, y0], [d1, y1], [d0, y1], [E.tx * s, 0, E.tz * s]);
}
/** wall quads on face E between y0..y1 at depth d, leaving rectangular holes */
function wallHoles(B, mat, E, y0, y1, holes, d = 0) {
  const hs = holes.filter((h) => h.y1 > y0 + 1e-3 && h.y0 < y1 - 1e-3);
  const U = new Set([0, E.L]), Y = new Set([y0, y1]);
  for (const h of hs) { U.add(Math.max(0, Math.min(E.L, h.u0))); U.add(Math.max(0, Math.min(E.L, h.u1))); Y.add(Math.max(y0, h.y0)); Y.add(Math.min(y1, h.y1)); }
  const us = [...U].sort((a, b) => a - b), ys = [...Y].sort((a, b) => a - b);
  const nn = [E.nx, 0, E.nz];
  for (let j = 0; j < ys.length - 1; j++) {
    const yb = ys[j], yt = ys[j + 1], yc = (yb + yt) / 2;
    if (yt - yb < 1e-4) continue;
    let run = null;
    const fl = (ue) => { if (run === null) return; if (ue - run > 1e-4) B.quad(mat, P3(E, run, yb, d), P3(E, ue, yb, d), P3(E, ue, yt, d), P3(E, run, yt, d), [run, yb], [ue, yb], [ue, yt], [run, yt], nn); run = null; };
    for (let i = 0; i < us.length - 1; i++) {
      const uc = (us[i] + us[i + 1]) / 2;
      if (hs.some((h) => uc > h.u0 && uc < h.u1 && yc > h.y0 && yc < h.y1)) fl(us[i]);
      else if (run === null) run = us[i];
    }
    fl(us[us.length - 1]);
  }
}
