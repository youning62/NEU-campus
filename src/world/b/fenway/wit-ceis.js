// Wentworth Center for Engineering, Innovation & Sciences (CEIS), 555 Parker St — Leers Weinzapfel, opened 2019.
// Massing: BPDA BOS-JR2EV-F3E6N-5Y4DH (main roof 19.3-19.5 m, mechanical screen 23.4-25.0 m) = the UPPER rectangle
// (49.3 x 36.4 m); OSM w835089778 = the glazed GROUND floor, set back under the upper floors (east 2.2 m, west 0.9 m,
// south 0.7 m, SW porch 4.4 m deep, SE entrance atrium recessed 2.9 m behind the Parker St box).
// Facades (Mapillary 2024-26 panoramas + Commons drone photo 2023, see research/buildings/wit-ceis/spec.md):
//   east (Parker St): 4-storey curtain wall on 1.34 m modules with staggered, angled aluminium blades; steel trellis
//                     canopy projecting 2.6 m at the roof + an open vertical frame at its north end; south return "pier".
//   SE atrium:        recessed full-height glass over the main entrance ("CENTER FOR ENGINEERING, INNOVATION AND
//                     SCIENCES" on the ground-floor glass, red/grey Wentworth banners inside).
//   west (quad lawn): framed curtain wall (deep mullion caps), grey panel zone at the north end, glass atrium + glazed
//                     "sail" at the SW corner, entrance canopy, recessed porch.
//   south / north:    light-grey metal rainscreen with scattered tall punched windows; flared skirt over the ground floor.
//   roof:             perforated-metal mechanical screen, 3 exhaust stacks, PV arrays on the south / west roof.
import { fenwayKit, edgeFrame, P3, yawTo } from './_kit/index.js';
import { rng } from '../../../core/util.js';
import { ceisMaterials, SIGN, MOD } from './_wit-ceis/mats.js';

export const meta = {
  name: 'Wentworth Center for Engineering, Innovation & Sciences',
  zh: '温特沃斯工程创新与科学中心',
  region: 'fenway',
  sources: [
    'bpda:BOS-JR2EV-F3E6N-5Y4DH', 'osm:w835089778', 'bpda:ortho-2023',
    'mapillary:2385969912213279', 'mapillary:3049196215432466', 'mapillary:2225327374736637',
    'mapillary:1466516072080551', 'mapillary:1967512017355126', 'mapillary:1849400789541024',
    'mapillary:1100385533052508', 'mapillary:1494242128521177', 'mapillary:3005007019846957',
    'mapillary:2474806886240948', 'mapillary:1687283988467731', 'mapillary:1886390226040837',
    'commons:File:Drone Photos Fall 2023-42.jpg',
  ],
};
export const replaces = ['w835089778'];

// ---- local frame: u east along the south face from the BPDA west corner, v north (inward from the south face) ----
const W0 = [-492.6, 442.5], T = [0.888674, 0.458540], NV = [0.458540, -0.888674];
const L = (u, v) => [W0[0] + T[0] * u + NV[0] * v, W0[1] + T[1] * u + NV[1] * v];
const EF = (p, q) => edgeFrame(L(p[0], p[1]), L(q[0], q[1]));

const Y_SOF = 4.6, Y_F2 = 5.5, Y_TOP = 19.5, Y_PAR = 20.0;
const FL = [5.5, 9.0, 12.5, 16.0];                // upper floor lines
const UA = 45.8, UE = 49.2, VJ = 9.6, VN = 37.0;  // atrium glass, east box face, pier, north face
const BU0 = 16.4, BU1 = 31.1, VNB = 39.0;         // north bump (full height, BPDA + OSM)
const TR = 2.6;                                    // trellis projection beyond the east face
const OSM_RING = [[-475.3, 410.2], [-487.4, 434.4], [-483.5, 436.4], [-487.6, 444.5], [-452.7, 462.0], [-448.9, 454.3], [-446.3, 455.6], [-434.1, 431.4], [-448.2, 424.3], [-447.1, 422.2], [-460.3, 415.6], [-461.1, 417.2]];

export async function build(ctx) {
  const K = fenwayKit(ctx); const B = K.builder();
  ceisMaterials(K);
  const R = rng('wit-ceis');
  const PAN = 'ceisPanel', MET = 'ceisMetal', GL = 'ceisGlass';

  // ------------------------------------------------------------------ helpers
  const nrm = (E) => [E.nx, 0, E.nz];
  /** glass plane u0..u1 x y0..y1 at depth d; texture lites = module x 1.75 m */
  function glass(E, u0, u1, y0, y1, d, mod, mat = GL) {
    const tu = (u) => (u - u0) / mod, tv = (y) => (y - y0) * 0.5;   // one lite = 1 module x 1 floor (3.5 m)
    B.quad(mat, P3(E, u0, y0, d), P3(E, u1, y0, d), P3(E, u1, y1, d), P3(E, u0, y1, d), [tu(u0), tv(y0)], [tu(u1), tv(y0)], [tu(u1), tv(y1)], [tu(u0), tv(y1)], nrm(E));
  }
  /** curtain wall: glass + mullions (every module) + transoms (floor lines and mid-floor) */
  function curtain(E, u0, u1, y0, y1, mod, { d = -0.1, cap = 0.08, mid = true, frame = 0 } = {}) {
    const k = Math.max(1, Math.round((u1 - u0) / mod)), du = (u1 - u0) / k;
    glass(E, u0, u1, y0, y1, d, du);
    for (let i = 0; i <= k; i++) { const x = u0 + i * du; B.boxE(MET, E, x - 0.035, x + 0.035, y0, y1, d, d + cap, { bottom: false, top: false }); }
    for (const fl of [y0, ...FL, y1]) if (fl >= y0 - 1e-3 && fl <= y1 + 1e-3) B.boxE(MET, E, u0, u1, Math.max(y0, fl - 0.06), Math.min(y1, fl + 0.06), d, d + 0.06, { ends: false });
    if (mid) for (const fl of FL) if (fl + 1.75 < y1 - 0.2 && fl + 1.75 > y0) B.boxE(MET, E, u0, u1, fl + 1.73, fl + 1.77, d, d + 0.04, { ends: false });
    if (frame) { // projecting light border around the glazed field
      B.boxE(PAN, E, u0 - frame, u0, y0, y1 + frame, -0.2, 0.25); B.boxE(PAN, E, u1, u1 + frame, y0, y1 + frame, -0.2, 0.25);
      B.boxE(PAN, E, u0, u1, y1, y1 + frame, -0.2, 0.25, { ends: false });
    }
    return du;
  }
  /** opaque panel wall with punched windows (holes [{u0,u1,y0,y1}]) */
  function panelWall(E, u0, u1, y0, y1, holes = []) {
    const us = [u0, u1], ys = [y0, y1];
    const hs = holes.filter((h) => h.u1 > u0 && h.u0 < u1 && h.y1 > y0 && h.y0 < y1);
    for (const h of hs) { us.push(h.u0, h.u1); ys.push(h.y0, h.y1); }
    const U = [...new Set(us)].sort((a, b) => a - b), Y = [...new Set(ys)].sort((a, b) => a - b);
    for (let j = 0; j < Y.length - 1; j++) {
      let run = null; const yc = (Y[j] + Y[j + 1]) / 2;
      const fl = (ue) => { if (run !== null) { B.quad(PAN, P3(E, run, Y[j]), P3(E, ue, Y[j]), P3(E, ue, Y[j + 1]), P3(E, run, Y[j + 1]), [run, Y[j]], [ue, Y[j]], [ue, Y[j + 1]], [run, Y[j + 1]], nrm(E)); run = null; } };
      for (let i = 0; i < U.length - 1; i++) {
        const uc = (U[i] + U[i + 1]) / 2;
        if (hs.some((h) => uc > h.u0 && uc < h.u1 && yc > h.y0 && yc < h.y1)) fl(U[i]); else if (run === null) run = U[i];
      }
      fl(U[U.length - 1]);
    }
    for (const h of hs) { // reveal + glass + thin frame
      const r = 0.22, t = [E.tx, 0, E.tz];
      B.quad(PAN, P3(E, h.u0, h.y0, 0), P3(E, h.u0, h.y0, -r), P3(E, h.u0, h.y1, -r), P3(E, h.u0, h.y1, 0), [0, h.y0], [r, h.y0], [r, h.y1], [0, h.y1], t);
      B.quad(PAN, P3(E, h.u1, h.y0, -r), P3(E, h.u1, h.y0, 0), P3(E, h.u1, h.y1, 0), P3(E, h.u1, h.y1, -r), [0, h.y0], [r, h.y0], [r, h.y1], [0, h.y1], [-t[0], 0, -t[2]]);
      B.quad(PAN, P3(E, h.u1, h.y1, 0), P3(E, h.u0, h.y1, 0), P3(E, h.u0, h.y1, -r), P3(E, h.u1, h.y1, -r), [0, 0], [1, 0], [1, r], [0, r], [0, -1, 0]);
      B.boxE(MET, E, h.u0, h.u1, h.y0, h.y0 + 0.06, -r, 0.03);                           // metal sill
      glass(E, h.u0, h.u1, h.y0, h.y1, -r, h.u1 - h.u0);
      if (h.y1 - h.y0 > 2.2) B.boxE(MET, E, h.u0, h.u1, h.y0 + 0.8, h.y0 + 0.85, -r, -r + 0.04, { ends: false });
    }
  }
  /** flared skirt under a panel wall: from (yTop, d=0) out to (Y_SOF, d=out), then soffit back to the ground line */
  function skirt(E, u0, u1, yTop, out, back) {
    const p = (u, y, d) => P3(E, u, y, d), s = Math.hypot(yTop - Y_SOF, out);
    B.quad(PAN, p(u0, Y_SOF, out), p(u1, Y_SOF, out), p(u1, yTop, 0), p(u0, yTop, 0), [u0, 0], [u1, 0], [u1, s], [u0, s], [E.nx, out / s, E.nz]);
    B.quad(MET, p(u0, Y_SOF, -back), p(u1, Y_SOF, -back), p(u1, Y_SOF, out), p(u0, Y_SOF, out), [u0, 0], [u1, 0], [u1, 1], [u0, 1], [0, -1, 0]);
    // flank triangles
    for (const [u, sg] of [[u0, -1], [u1, 1]]) B.tri(PAN, p(u, Y_SOF, out), p(u, yTop, 0), p(u, Y_SOF, 0), [0, 0], [0, 1], [1, 0], [E.tx * sg, 0, E.tz * sg]);
  }
  /** horizontal wood soffit (facing down) over a local rectangle */
  function soffitRect(u0, v0, u1, v1, y = Y_SOF, m = 'ceisWood') {
    const a = L(u0, v0), b = L(u1, v0), c = L(u1, v1), d = L(u0, v1);
    B.quad(m, [a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]], [u0, v0], [u1, v0], [u1, v1], [u0, v1], [0, -1, 0]);
  }
  /** punched-window pattern: tall slots scattered per floor (seeded) */
  function scatter(len, { from = 0.8, to = len - 0.8, floors = [1, 2, 3], every = 4.6, w = 1.15, skip = [] } = {}) {
    const H = [];
    for (const f of floors) {
      const y0 = FL[f] + 0.75, y1 = FL[f] + 3.15;
      let u = from + R() * every * 0.8;
      while (u + w < to) {
        if (!skip.some(([a, b]) => u + w > a && u < b)) H.push({ u0: u, u1: u + w, y0, y1 });
        u += every * (0.6 + R() * 0.8);
      }
    }
    return H;
  }

  // ================================================================== GROUND FLOOR (OSM outline, glazed)
  {
    // OSM ring in local terms; walk it so that outside is on the right (cw on the map)
    let ring = OSM_RING.slice();
    let a2 = 0; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; a2 += p[0] * q[1] - q[0] * p[1]; }
    if (a2 > 0) ring.reverse();
    for (let i = 0; i < ring.length; i++) {
      const E = edgeFrame(ring[i], ring[(i + 1) % ring.length]);
      if (E.L < 0.5) continue;
      const north = E.nx * NV[0] + E.nz * NV[1] > 0.7;
      if (north) { // service lane side: panels to the top of the ground floor + a door
        B.quad(PAN, P3(E, 0, 0), P3(E, E.L, 0), P3(E, E.L, Y_F2), P3(E, 0, Y_F2), [0, 0], [E.L, 0], [E.L, Y_F2], [0, Y_F2], nrm(E));
        if (E.L > 10) { B.boxE('dark', E, E.L * 0.5 - 0.9, E.L * 0.5 + 0.9, 0, 2.6, -0.05, 0.03); B.boxE(MET, E, E.L * 0.5 - 1.0, E.L * 0.5 + 1.0, 2.6, 2.75, 0, 0.6); }
        continue;
      }
      // storefront: dark glass, black mullions ~3 m, low kerb, transom at 3.0 m
      const k = Math.max(1, Math.round(E.L / 3.0)), du = E.L / k;
      B.quad('storeGlass', P3(E, 0, 0.15), P3(E, E.L, 0.15), P3(E, E.L, Y_SOF), P3(E, 0, Y_SOF), [0, 0.15], [E.L, 0.15], [E.L, Y_SOF], [0, Y_SOF], nrm(E));
      for (let j = 0; j <= k; j++) B.boxE('dark', E, j * du - 0.05, j * du + 0.05, 0.15, Y_SOF, -0.02, 0.1, { bottom: false });
      B.boxE('dark', E, 0, E.L, 0, 0.15, -0.02, 0.1, { ends: false });
      B.boxE('dark', E, 0, E.L, 3.0, 3.06, 0, 0.06, { ends: false });
    }
    // ground-floor ceiling under all overhangs (wood soffit)
    soffitRect(47.0, VJ, UE, VN);                 // Parker St cantilever (2.2 m)
    soffitRect(44.3, 0.9, UA, VJ);                // atrium canopy
    soffitRect(44.3, 0, UA, 0.9);
    soffitRect(0, VJ, 0.9, VN);                   // west cantilever
    soffitRect(0, 0, 5.3, VJ);                    // SW porch under the atrium
    soffitRect(5.3, 0, 44.3, 0.7, Y_SOF, MET);    // south (under the skirt)
    // porch columns (round steel, 16 seg) under the SW atrium corner
    for (const [u, v] of [[0.5, 0.5], [0.5, 5.0]]) { const p = L(u, v); B.cyl(MET, p[0], p[1], 0.0, Y_SOF, 0.16, 0.16, 16, false); ctx.colliders.addCircle(p[0], p[1], 0.2, 0, Y_SOF); }

    // --- main entrance in the SE atrium (Parker St): glass doors + name lettering on the glass
    const E3 = EF([44.3, 0.95], [44.3, 9.55]);
    for (const c of [3.2, 5.6]) {
      B.boxE('dark', E3, c - 1.0, c + 1.0, 0, 2.5, 0.0, 0.14, { back: false });
      glass(E3, c - 0.9, c + 0.9, 0.05, 2.42, 0.15, 0.9, 'storeGlass');
      B.boxE('dark', E3, c - 0.02, c + 0.02, 0.05, 2.42, 0.15, 0.2);
      B.boxE(MET, E3, c - 0.6, c + 0.6, 1.0, 1.05, 0.2, 0.26);
    }
    // name on the ground-floor glass of the Parker St box, near the entrance (2 lines, light letters)
    const E4 = EF([47.0, VJ], [47.0, VN]);
    { const [u0, v0, u1, v1] = SIGN.name, w = 5.6, h = 0.62, x = 0.8, y = 3.25, d = 0.11;
      B.quad('ceisSign', P3(E4, x, y, d), P3(E4, x + w, y, d), P3(E4, x + w, y + h, d), P3(E4, x, y + h, d), [u0, v0], [u1, v0], [u1, v1], [u0, v1], nrm(E4)); }
    // red / pale Wentworth banners standing just inside the glass (both ends of the Parker St storefront)
    const banner = (E, u, k) => { const [a, b, c, d] = SIGN[k], y0 = 0.2, y1 = 3.0, dd = -0.35;
      B.quad('ceisSign', P3(E, u, y0, dd), P3(E, u + 0.95, y0, dd), P3(E, u + 0.95, y1, dd), P3(E, u, y1, dd), [a, b], [c, b], [c, d], [a, d], nrm(E)); };
    banner(E4, 1.0, 'pale'); banner(E4, 2.05, 'red'); banner(E4, 24.6, 'pale'); banner(E4, 25.65, 'red');
    banner(E3, 7.0, 'red');
    // --- west entrance from the quad lawn: canopy + WENTWORTH sign
    const Ew = EF([0.9, VN], [0.9, VJ]);
    { const c = VN - 14.0;
      B.boxE('dark', Ew, c - 2.2, c + 2.2, 3.1, 3.35, 0, 1.6);
      const [u0, v0, u1, v1] = SIGN.wit, w = 2.8, h = 0.32;
      B.quad('ceisSign', P3(Ew, c - w / 2, 3.38, 0.4), P3(Ew, c + w / 2, 3.38, 0.4), P3(Ew, c + w / 2, 3.38 + h, 0.4), P3(Ew, c - w / 2, 3.38 + h, 0.4), [u0, v0], [u1, v0], [u1, v1], [u0, v1], nrm(Ew));
      B.boxE('dark', Ew, c - 1.6, c + 1.6, 0, 2.5, 0, 0.14);
      glass(Ew, c - 1.5, c + 1.5, 0.05, 2.42, 0.15, 1.5, 'storeGlass');
    }
    // planters with grasses on the Parker St sidewalk (weathered-steel / dark edges)
    const E4o = EF([47.0, VJ], [47.0, VN]);
    for (const [a, b, d0, d1] of [[0.6, 7.2, 2.6, 3.8], [-8.0, -1.2, 2.2, 3.4]]) {
      B.boxE('dark', E4o, a, b, 0.15, 0.6, d0, d1, { back: true });
      for (let u = a + 0.4; u < b - 0.2; u += 0.8) B.boxE('hedge', E4o, u - 0.38, u + 0.38, 0.6, 0.95 + R() * 0.3, d0 + 0.1, d1 - 0.1, { back: true });
    }
  }

  // ================================================================== UPPER VOLUME
  // --- south face (u 0 -> UA): panels, scattered punched windows, flared skirt over the ground floor
  {
    const E = EF([0, 0], [UA, 0]);
    const H = scatter(UA, { from: 1.2, to: UA - 1.0, floors: [1, 2, 3], every: 4.3 });
    panelWall(E, 0, UA, 8.6, Y_PAR, H);
    skirt(E, 0, UA, 8.6, 0.9, 0.7);
    B.boxE(MET, E, -0.05, UA, Y_PAR - 0.08, Y_PAR + 0.05, -0.3, 0.06, { ends: false }); // coping
  }
  // --- SE atrium (east glass, recessed) over the main entrance
  {
    const E = EF([UA, 0], [UA, VJ]);
    curtain(E, 0, VJ, Y_F2, Y_TOP, MOD.atrium, { d: -0.05, mid: false });
    for (let y = FL[0] + 1.17; y < Y_TOP - 0.3; y += 1.17) B.boxE(MET, E, 0, VJ, y - 0.03, y + 0.03, -0.05, 0.03, { ends: false });
    B.boxE(MET, E, 0, VJ, Y_SOF, Y_F2, 0, 0.18);                          // fascia
    // atrium south return: glass corner (narrow) where the atrium meets the south panels
    const Es = EF([UA - 1.2, 0], [UA, 0]);
    glass(Es, 0, 1.2, Y_F2, Y_TOP, 0.02, 1.2);
    B.boxE(MET, Es, -0.05, 0.05, Y_SOF, Y_PAR, -0.1, 0.1);
  }
  // --- pier (south return of the Parker St box) — light panel, chamfered where the trellis lands
  {
    const E = EF([UA, VJ], [UE, VJ]);
    B.quad(PAN, P3(E, 0, Y_SOF), P3(E, E.L, Y_SOF), P3(E, E.L, Y_PAR), P3(E, 0, Y_PAR), [0, Y_SOF], [E.L, Y_SOF], [E.L, Y_PAR], [0, Y_PAR], nrm(E));
    B.boxE(MET, E, 0, E.L, Y_SOF, Y_F2, 0, 0.18);
  }
  // --- east box (Parker St): curtain wall with angled blades, fascia, trellis canopy + north end frame
  {
    const E = EF([UE, VJ], [UE, VN]), Lb = E.L;
    const du = curtain(E, 0.35, Lb - 0.35, Y_F2, Y_TOP, MOD.east, { d: -0.08, mid: false });
    B.boxE(PAN, E, 0, 0.35, Y_SOF, Y_PAR, -0.1, 0.12); B.boxE(PAN, E, Lb - 0.35, Lb, Y_SOF, Y_PAR, -0.1, 0.12);
    B.boxE(PAN, E, 0, Lb, Y_TOP, Y_PAR, -0.1, 0.12, { ends: false });
    B.boxE(MET, E, 0, Lb, Y_SOF, Y_F2, 0, 0.2);                           // grey fascia band
    // blades: every 2nd mullion, per-floor segments of random length/offset, rotated ~35 deg (seen in f4_0/f3_1)
    const ang = 0.62, n = [E.nx, 0, E.nz], t = [E.tx, 0, E.tz];
    const X = [n[0] * Math.cos(ang) + t[0] * Math.sin(ang), 0, n[2] * Math.cos(ang) + t[2] * Math.sin(ang)];
    const Z = [-X[2], 0, X[0]], Yv = [0, 1, 0];
    const k = Math.round((Lb - 0.7) / du);
    for (let i = 1; i < k; i++) {
      const u = 0.35 + i * du;
      for (let f = 0; f < 4; f++) {
        if (R() < 0.45) continue;
        const len = 2.0 + R() * 1.4, y0 = FL[f] + 0.05 + R() * (3.45 - len);
        const c = P3(E, u, y0 + len / 2, 0.3);
        B.boxAxes(MET, c, X, Yv, Z, 0.3, len / 2, 0.03);
      }
    }
    // trellis canopy at the roof: rafters every module from the atrium to TR beyond the box face, edge beams
    const EtS = EF([UA, 0], [UA, VN]);                                     // rafters measured from the atrium line
    for (let v = 0.2; v <= VN - 0.1; v += du) {
      const d0 = v < VJ ? 0 : UE - UA;
      B.boxE(MET, EtS, v - 0.06, v + 0.06, Y_TOP + 0.15, Y_TOP + 0.45, d0 - 0.2, UE - UA + TR);
    }
    B.boxE(MET, EtS, 0, VN, Y_TOP + 0.15, Y_TOP + 0.5, UE - UA + TR - 0.18, UE - UA + TR, { ends: true });
    B.boxE(MET, EtS, 0, VN, Y_TOP + 0.3, Y_TOP + 0.45, UE - UA + TR * 0.5 - 0.06, UE - UA + TR * 0.5 + 0.06);
    B.boxE(MET, EtS, 0, VJ, Y_TOP + 0.3, Y_TOP + 0.45, 1.6, 1.72);
    // open vertical frame at the north end (perpendicular to the facade, TR deep)
    const En = EF([UE, VN], [UE + TR, VN]);
    B.boxE(MET, En, TR - 0.15, TR, Y_F2, Y_TOP + 0.5, -0.08, 0.08);
    B.boxE(MET, En, 0, TR, Y_F2 - 0.1, Y_F2 + 0.1, -0.08, 0.08);
    for (let y = Y_F2 + 1.17; y < Y_TOP; y += 1.17) B.boxE(MET, En, 0, TR, y - 0.04, y + 0.04, -0.06, 0.06);
    for (const x of [TR * 0.33, TR * 0.66]) B.boxE(MET, En, x - 0.03, x + 0.03, Y_F2, Y_TOP + 0.3, -0.05, 0.05, { top: false, bottom: false });
  }
  // --- north face (lane to Watson Hall): panels with slit windows, bump with a glazed west side
  {
    const runs = [[[UE, VN], [BU1, VN]], [[BU1, VN], [BU1, VNB]], [[BU1, VNB], [BU0, VNB]], [[BU0, VNB], [BU0, VN]], [[BU0, VN], [0, VN]]];
    for (const [p, q] of runs) {
      const E = EF(p, q);
      if (E.L < 3) {
        if (p[0] === BU0) { // west side of the bump: tall glazed slot
          B.quad(PAN, P3(E, 0, 0), P3(E, E.L, 0), P3(E, E.L, Y_F2), P3(E, 0, Y_F2), [0, 0], [E.L, 0], [E.L, Y_F2], [0, Y_F2], nrm(E));
          curtain(E, 0.15, E.L - 0.15, Y_F2, Y_TOP, 1.0, { d: -0.15, mid: false });
          B.boxE(PAN, E, 0, 0.15, Y_F2, Y_PAR, -0.2, 0); B.boxE(PAN, E, E.L - 0.15, E.L, Y_F2, Y_PAR, -0.2, 0);
          B.boxE(PAN, E, 0, E.L, Y_TOP, Y_PAR, -0.2, 0, { ends: false });
        } else panelWall(E, 0, E.L, 0, Y_PAR, []);
        continue;
      }
      const H = scatter(E.L, { floors: [0, 1, 2, 3], every: 5.2, w: 0.8 });
      panelWall(E, 0, E.L, p[1] === VNB ? 0 : Y_F2, Y_PAR, H);
      B.boxE(MET, E, 0, E.L, Y_PAR - 0.08, Y_PAR + 0.05, -0.3, 0.06, { ends: false });
    }
  }
  // --- west face (quad lawn), u' = 0 at the north end: panel zone, framed curtain wall, SW atrium + glazed sail
  {
    const E = EF([0, VN], [0, 0]), Lw = E.L;                      // 37.0 m
    const P0 = 7.3, C1 = Lw - 3.5;
    panelWall(E, 0, P0, 8.6, Y_PAR, [{ u0: 2.6, u1: 3.5, y0: 9.8, y1: 18.6 }]);
    skirt(E, 0, P0, 8.6, 1.0, 0.9);
    curtain(E, P0 + 0.6, C1 - 0.6, Y_F2, Y_TOP - 0.6, MOD.west, { d: -0.05, mid: true, frame: 0.6 });
    B.boxE(PAN, E, P0, P0 + 0.6, Y_SOF, Y_F2, -0.2, 0.25); B.boxE(PAN, E, C1 - 0.6, C1, Y_SOF, Y_F2, -0.2, 0.25);
    B.boxE(MET, E, P0 + 0.6, C1 - 0.6, Y_SOF, Y_F2, 0, 0.22);              // fascia under the glazed field
    B.boxE(PAN, E, P0, C1, Y_TOP, Y_PAR, -0.2, 0.25, { ends: false });
    // deep mullion caps on every module (read as vertical fins in the drone view)
    { const k = Math.round((C1 - P0 - 1.2) / MOD.west), du = (C1 - P0 - 1.2) / k;
      for (let i = 1; i < k; i++) { const x = P0 + 0.6 + i * du; B.boxE(MET, E, x - 0.04, x + 0.04, Y_F2, Y_TOP - 0.6, 0, 0.32, { bottom: false }); } }
    // SW atrium: glazed full height (horizontal transoms) over the porch
    curtain(E, C1, Lw, Y_F2, Y_TOP, 1.17, { d: 0, mid: false });
    for (let y = Y_F2 + 1.17; y < Y_TOP - 0.3; y += 1.17) B.boxE(MET, E, C1, Lw, y - 0.03, y + 0.03, 0, 0.06, { ends: false });
    B.boxE(MET, E, C1, Lw, Y_SOF, Y_F2, 0, 0.18);
    // glazed sail beyond the SW corner (west plane, widening upward to 4.5 m at the roof)
    const sw = 4.5, yb = 8.2;
    const n = nrm(E), A = P3(E, Lw, yb, 0), Bt = P3(E, Lw + sw, Y_TOP, 0), Ct = P3(E, Lw, Y_TOP, 0);
    B.tri(GL, A, Bt, Ct, [0, 0], [sw / 1.17, (Y_TOP - yb)], [0, Y_TOP - yb], n);
    B.tri(GL, A, Ct, Bt, [0, 0], [0, Y_TOP - yb], [sw / 1.17, (Y_TOP - yb)], [-n[0], 0, -n[2]]);
    for (let y = yb + 1.17; y < Y_TOP; y += 1.17) { const w = sw * (y - yb) / (Y_TOP - yb); B.boxE(MET, E, Lw, Lw + w, y - 0.03, y + 0.03, -0.04, 0.04, { ends: false }); }
    // slanted outer edge member + top beam
    { const a = P3(E, Lw, yb, 0), b = P3(E, Lw + sw, Y_TOP, 0), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], ln = Math.hypot(dx, dy, dz);
      const Yax = [dx / ln, dy / ln, dz / ln], Zax = n, Xax = [Yax[1] * Zax[2] - Yax[2] * Zax[1], Yax[2] * Zax[0] - Yax[0] * Zax[2], Yax[0] * Zax[1] - Yax[1] * Zax[0]];
      B.boxAxes(MET, c, Xax, Yax, Zax, 0.09, ln / 2, 0.12); }
    B.boxE(MET, E, Lw, Lw + sw, Y_TOP, Y_TOP + 0.3, -0.12, 0.12);
    // sail roof grid back to the south face (it closes a small glazed prism over the porch corner)
    const Es = EF([0, 0], [0, -sw]);
    for (let x = 0.0; x <= sw + 0.01; x += sw / 4) B.boxE(MET, Es, x - 0.05, x + 0.05, Y_TOP, Y_TOP + 0.25, -1.2, 0);
  }

  // ================================================================== ROOF
  {
    const UP = [[0, 0], [UA, 0], [UA, VJ], [UE, VJ], [UE, VN], [BU1, VN], [BU1, VNB], [BU0, VNB], [BU0, VN], [0, VN]].map(([u, v]) => L(u, v));
    B.flat('roof', UP, Y_TOP + 0.02);
    // parapet inner faces (short) — east/west tops are capped by their frames; low curb around
    // mechanical screen enclosure (perforated metal) + lower equipment block
    const scr = [[6.5, 14.5], [35.0, 14.5], [35.0, 34.5], [6.5, 34.5]].map(([u, v]) => L(u, v));
    B.prism('ceisMesh', scr, Y_TOP, 24.8, { top: false });
    B.flat('roof', scr, 23.2);
    B.band(MET, scr, 24.6, 24.85, 0.06);
    const blk = [[25.0, 8.2], [32.0, 8.2], [32.0, 14.5], [25.0, 14.5]].map(([u, v]) => L(u, v));
    B.prism(PAN, blk, Y_TOP, 21.4, { top: true, topMat: 'roof' });
    // exhaust stacks (16 seg) rising above the screen
    for (const [u, v] of [[18.5, 26.5], [20.6, 26.5], [22.7, 26.5]]) { const p = L(u, v); B.cyl(MET, p[0], p[1], 23.2, 27.2, 0.75, 0.75, 16, false); B.cyl('dark', p[0], p[1], 27.0, 27.25, 0.6, 0.6, 16, true); }
    // rooftop units inside the screen (visible from the drone / aerial)
    const rot = -Math.atan2(T[1], T[0]);
    for (const [u, v, w, d, h] of [[12, 20, 5, 3, 2.2], [28, 22, 4, 4, 2.6], [14, 30, 6, 2.5, 2.0]]) { const p = L(u, v); B.box(MET, p[0], p[1], w, d, 23.2, 23.2 + h, rot); }
    // PV arrays (aerial): rows along the south roof and the west strip, tilted ~10 deg
    const pv = (u0, u1, v0, v1) => {
      const a = L(u0, v0), b = L(u1, v0), c = L(u1, v1), d = L(u0, v1), y0 = Y_TOP + 0.35, y1 = Y_TOP + 0.6;
      B.quad('dark', [a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], [0, 0], [1, 0], [1, 1], [0, 1], [0, 1, 0]);
      B.quad(MET, [a[0], Y_TOP, a[1]], [b[0], Y_TOP, b[1]], [b[0], y0, b[1]], [a[0], y0, a[1]], [0, 0], [1, 0], [1, 1], [0, 1], [-NV[0], 0, -NV[1]]);
    };
    for (let v = 1.6; v < 12.6; v += 2.2) pv(2.0, v < 7 ? 43.0 : 24.0, v, v + 1.5);
    for (let v = 15.5; v < 34; v += 2.2) pv(1.6, 5.6, v, v + 1.5);
  }

  K.flush(B, 'wit-ceis', { maxDraws: 12, maxTris: 60000 });

  // ================================================================== colliders, label
  K.collide(OSM_RING, 0, Y_TOP);
  const ent = L(44.3, 4.4);
  const tp = L(53.5, -3.0);                         // Parker St sidewalk SE of the atrium entrance
  const c = L(24, 18);
  K.label({ name: meta.name, zh: meta.zh, poly: OSM_RING, x: c[0], z: c[1], teleport: { x: tp[0], z: tp[1], yaw: yawTo(tp[0], tp[1], ent[0], ent[1]) } });
}
