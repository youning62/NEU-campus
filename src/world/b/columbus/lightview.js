// Lightview (Northeastern University / American Campus Communities residence, 742-744 Columbus Ave, 2018).
// 1:1 rebuild, round 2 — region `columbus`. Spec: research/buildings/lightview/spec.md (+ facades/*.json).
//
// Massing: BPDA 3D Smart Model BOS-WYTYL-PXUAN-ZLU71 (roof levels 5.5 podium, 28.5 Columbus block, 30 SE wing,
// 55 south block (+57.5 stair head), 71 tower, 77 tower head, 79/80.5 penthouses). Footprints follow BPDA.
// Facades from Mapillary street-level refs (see spec.md):
//   Columbus block (8 st.): red-orange brick, projecting white slab band at every floor, curved glass north corner,
//     glazed retail/lobby ground floor recessed under a white fascia with the LIGHTVIEW sign;
//   tower (24 st.): white panels, punched window columns, curved-glass corner + a column of glazed bow bays (SW),
//     red brick strip at the SE end; 2-storey head at 77 m with penthouses;
//   south block (17 st.): tan brick with punched windows + grey louvre panels, rounded NW corner;
//   blue glass curtain-wall connector between tower and south block; SE wing (9 st.) brick + white bands.
// Draw calls: lvBrick, lvTan, lvPanel, lvGlass, lvSign + shared finWhite, metalDark, roof, mech, concrete = 10.
import { makeKit, label, nightGlow, THREE } from './_kit/index.js';
import { Geo, edges, ccw, fillet, distToPoly, hash, offset } from './_lightview/geom.js';
import { brickTexture, panelTexture, glassAtlas, cellUV, lightviewSign } from './_lightview/textures.js';

export const meta = {
  name: 'Lightview',
  zh: '光景学生公寓',
  region: 'columbus',
  sources: [
    'bpda:BOS-WYTYL-PXUAN-ZLU71', 'bpda:ortho-2023',
    'mapillary:1695589658651212', 'mapillary:4426243874355340', 'mapillary:4166936023596508', 'mapillary:1690753312843013',
    'mapillary:1587428729802844', 'mapillary:1642002334286752', 'mapillary:812619648613206', 'mapillary:1109981375144626',
    'mapillary:811322836473664', 'mapillary:1038977469208250', 'mapillary:1864322144600685', 'mapillary:1149016611397637',
  ],
};
export const replaces = ['w665636671', 'w694282103', 'w694282102', 'w830162726'];

const G = 5.2;    // ground floor (retail / lobby) height
const FH = 3.05;  // residential floor-to-floor (measured on the rectified Columbus Ave facade)
const yF = (k) => G + k * FH;

// ---- massing (BPDA, game coords) ---------------------------------------------------------------------------
// Columbus block (28.5): north corner rebuilt as the virtual corner + 2.8 m fillet (curved glass corner)
const C = fillet([[281.4, 260.3], [292.2, 274.0], [295.2, 271.7], [294.8, 270.6], [301.3, 265.7], [303.7, 265.8], [304.7, 265.0], [293.86, 250.11]], 7, 2.8, 6);
const T71 = [[290.2, 275.5], [290.0, 277.6], [293.6, 283.8], [304.4, 293.8], [318.7, 313.8], [321.7, 312.0], [323.9, 315.2], [331.5, 310.3], [330.7, 308.6], [334.6, 305.8], [312.9, 276.0], [311.6, 276.6], [303.7, 265.7], [301.3, 265.6], [294.6, 270.7], [295.0, 271.8]];
const T77 = [[297.9, 284.2], [323.9, 304.0], [326.6, 300.2], [319.5, 291.1], [314.0, 279.9], [303.7, 265.7], [301.3, 265.6], [294.6, 270.7], [296.4, 273.5]];
// south block (55): NW corner = virtual corner + 5 m fillet (rounded brick corner)
const S = fillet([[281.2, 305.2], [299.6, 330.5], [309.0, 323.8], [306.0, 319.2], [310.2, 316.3], [301.6, 304.4], [306.5, 296.8], [305.0, 294.7], [300.1, 302.0], [296.6, 297.6], [294.5, 297.2]], 0, 5.0, 7);
const W30 = [[326.5, 317.9], [337.6, 310.1], [334.5, 305.9], [330.5, 308.7], [331.2, 310.4], [324.3, 314.9]];
const POD = [[316.8, 309.7], [309.5, 314.9], [301.9, 303.6], [306.9, 295.8]];
const PH1 = [[300.9, 274.0], [305.2, 280.2], [307.3, 278.8], [303.0, 272.5]];
const PH2 = [[299.6, 282.7], [301.1, 284.9], [304.0, 282.7], [302.6, 280.6]];
const STAIR_S = [[301.1, 315.1], [299.5, 312.6], [297.4, 313.9], [300.4, 318.6], [301.9, 317.7], [300.5, 315.5]];
const CONNECTOR_MIDS = [[302.55, 298.35], [298.35, 299.8], [305.75, 295.75]];

const inRange = (az, a, b) => (a <= b ? az >= a && az < b : az >= a || az < b);

export async function build(ctx) {
  const K = makeKit(ctx, 'lightview');
  const g = new Geo();

  // ---- private materials -------------------------------------------------------------------------------------
  const atlas = glassAtlas();
  const glassM = new THREE.MeshStandardMaterial({ map: atlas.map, emissiveMap: atlas.emissiveMap, emissive: new THREE.Color(1, 0.9, 0.75), emissiveIntensity: 0, roughness: 0.2, metalness: 0.15 });
  nightGlow(ctx, glassM, 1.25);
  K.defMat('lvGlass', glassM, { cast: false });
  K.defMat('lvBrick', new THREE.MeshStandardMaterial({ map: brickTexture('#c07050', 11), roughness: 0.9 }), { cast: true });
  K.defMat('lvTan', new THREE.MeshStandardMaterial({ map: brickTexture('#c48d5e', 12), roughness: 0.9 }), { cast: true });
  K.defMat('lvPanel', new THREE.MeshStandardMaterial({ map: panelTexture(G), roughness: 0.6, metalness: 0.05 }), { cast: true });
  const sg = lightviewSign();
  const signM = new THREE.MeshStandardMaterial({ map: sg.texture, transparent: true, alphaTest: 0.35, roughness: 0.5, emissive: new THREE.Color('#fff2dc'), emissiveMap: sg.texture, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -2 });
  K.defMat('lvSign', signM, { cast: false });
  ctx.time.onChange((t) => { signM.emissiveIntensity = t.night * 0.9; });

  // ---- window helpers -----------------------------------------------------------------------------------------
  const resUV = (s, wide) => cellUV(Math.floor(hash(s, 1) * 4) + (wide ? 4 : 0), Math.floor(hash(s, 2) * 5));
  const bayUV = (s) => cellUV(Math.floor(hash(s, 3) * 8), 5);
  const cwUV = (s) => cellUV(Math.floor(hash(s, 4) * 7), 6);
  const louvreUV = cellUV(7, 6);
  const storeUV = (s) => cellUV(Math.floor(hash(s, 5) * 8), 7);
  /** windows for floors ks at columns cols [[uc, w], ...] */
  const grid = (id, cols, ks, sill, head, { stagger = 0 } = {}) => {
    const out = [];
    for (const k of ks) cols.forEach(([uc, w, kind], i) => {
      const du = stagger && k % 2 ? stagger * (i % 2 ? -1 : 1) : 0;
      const c = uc + du, yf = yF(k);
      out.push({ u0: c - w / 2, u1: c + w / 2, y0: yf + sill, y1: yf + head, uv: kind === 'louvre' ? louvreUV : resUV(id * 97 + k * 13 + i, w > 1.6) });
    });
    return out;
  };
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  /** evenly spaced window columns for a wall of length L (period ~p), alternating widths */
  const cols = (L, p = 2.9, ws = [1.0, 1.3], margin = 0.7) => {
    if (L < 2.0) return [];
    const n = Math.max(1, Math.round((L - 2 * margin) / p)), s = (L - 2 * margin) / n;
    return Array.from({ length: n }, (_, i) => [margin + (i + 0.5) * s, ws[i % ws.length]]);
  };
  /** storefront run along a frame at recess w = -rec: glass cells every ~1.6 m, mullions, soffit, fascia */
  const storefront = (F, u0, u1, rec, { fascia = true, doorAt = null } = {}) => {
    const L = u1 - u0, n = Math.max(1, Math.round(L / 1.6)), m = L / n, yT = 3.7;
    for (let i = 0; i < n; i++) g.fq('lvGlass', F, 'n', u0 + i * m, u0 + (i + 1) * m, 0.15, yT, -rec, -rec, storeUV(F.a[0] * 7 + i));
    for (let i = 0; i <= n; i++) g.fbox('metalDark', F, u0 + i * m - 0.05, u0 + i * m + 0.05, 0.15, yT, -rec, -rec + 0.12, 'nlr');
    g.fbox('metalDark', F, u0, u1, yT - 0.12, yT, -rec, -rec + 0.1, 'nd');
    g.fbox('metalDark', F, u0, u1, 2.75, 2.85, -rec, -rec + 0.08, 'nud');
    if (doorAt != null) {
      // double entry door: frame + push bars, slightly proud of the storefront
      g.fbox('metalDark', F, doorAt - 1.0, doorAt + 1.0, 2.55, 2.75, -rec, -rec + 0.18, 'nud');
      for (const du of [-1.0, 0, 1.0]) g.fbox('metalDark', F, doorAt + du - 0.06, doorAt + du + 0.06, 0.15, 2.55, -rec, -rec + 0.18, 'nlr');
      for (const du of [-0.25, 0.25]) g.fbox('aluminum', F, doorAt + du - 0.02, doorAt + du + 0.02, 0.9, 1.9, -rec + 0.18, -rec + 0.24, 'nlr');
    }
    g.fq('finWhite', F, 'd', u0, u1, yT, yT, -rec, 0);              // soffit
    g.fq('concrete', F, 'u', u0, u1, 0.15, 0.15, -rec, 0);          // paving under the overhang
    if (fascia) g.fq('finWhite', F, 'n', u0, u1, yT, G, 0, 0);      // white fascia band
  };

  // =============================================================================================================
  // Columbus block (Columbus Ave, 28.5): ground 5.2 + 7 floors x 3.05, top band to 27.65, mech screen to 28.5
  // =============================================================================================================
  {
    const ks = range(0, 6), REC = 1.2, top = 27.62;
    let uo = 0;
    for (const e of edges(C)) {
      const F = g.frame(e.a, e.b, uo); uo += e.L;
      const isArc = e.L < 1.5 && (inRange(e.az, 300, 360) || inRange(e.az, 0, 70));
      const side = isArc ? 'arc' : inRange(e.az, 290, 345) ? 'NW' : inRange(e.az, 30, 85) ? 'NE' : inRange(e.az, 200, 260) ? 'SW' : null;
      if (!side) continue; // faces shared with the tower
      let wins = [];
      if (side === 'arc') {
        // curved glass corner: glass from band to band
        for (const k of ks) wins.push({ u0: 0, u1: e.L, y0: yF(k) + 0.5, y1: yF(k) + FH - 0.05, uv: bayUV(e.i * 31 + k), recess: 0.04 });
      } else if (side === 'NW') {
        // measured on the rectified Mapillary pano f2_0 (u from the curved corner)
        wins = grid(1, [[2.36, 1.0], [5.76, 1.2], [8.31, 1.3], [10.56, 2.2]], ks, 0.62, 2.6);
      } else if (side === 'SW') {
        // f3_1 / f5_0: narrow glass slot at the W corner, wide pair, then single windows
        wins = grid(2, [[0.95, 0.7], [3.6, 2.0], [6.9, 1.2], [9.5, 1.2], [12.2, 1.3], [14.9, 1.2]], ks, 0.62, 2.6);
      } else {
        wins = grid(3, [[1.8, 1.2], [4.6, 2.2], [7.6, 1.2], [10.2, 1.3], [12.9, 1.0]], ks, 0.62, 2.6);
      }
      g.wall('lvBrick', F, 0, e.L, G, top, wins, { recess: 0.22 });
      // ground floor
      if (side === 'NW') storefront(F, 0, e.L - REC, REC, { doorAt: 4.6 });
      else if (side === 'arc') storefront(F, 0, e.L, REC);
      else if (side === 'SW') {
        storefront(F, REC, 9.0, REC);
        g.fq('finWhite', F, 'n', 0, REC, 3.7, G, 0, 0);
        g.fq('finWhite', F, 'd', 0, REC, 3.7, 3.7, -REC, 0); g.fq('concrete', F, 'u', 0, REC, 0.15, 0.15, -REC, 0);
        g.fq('lvBrick', F, 'l', 9.0, 9.0, 0, 3.7, -REC, 0);             // return wall at the end of the recess
        g.wall('lvBrick', F, 9.0, e.L, 0, G, [
          { u0: 10.2, u1: 12.6, y0: 0.9, y1: 3.4, uv: storeUV(41) }, { u0: 13.6, u1: 16.0, y0: 0.9, y1: 3.4, uv: storeUV(42) }]);
        g.fq('finWhite', F, 'n', 9.0, e.L, 3.7, G, 0.02, 0.02);
      } else {
        // NE (private way / parking): brick base, service door + roll-up door, lobby windows near Columbus
        g.wall('lvBrick', F, 0, e.L, 0, G, [
          { u0: 2.0, u1: 3.2, y0: 0.15, y1: 2.5, uv: cellUV(7, 6), recess: 0.12 },
          { u0: 5.0, u1: 8.0, y0: 0.15, y1: 3.4, uv: cellUV(7, 6), recess: 0.15 },
          { u0: 10.0, u1: 12.6, y0: 0.9, y1: 3.4, uv: storeUV(43) }, { u0: 13.0, u1: e.L - 0.3, y0: 0.9, y1: 3.4, uv: storeUV(44) }]);
        g.fq('lvBrick', F, 'r', e.L, e.L, 0, 3.7, -REC, 0);             // return wall where the corner recess starts
        g.fq('finWhite', F, 'n', 0, e.L, 3.7, G, 0.02, 0.02);
      }
      if (side === 'NW') {
        // LIGHTVIEW sign on the fascia (centre 7.8 m from the curved corner, 0.55 m letters)
        const h = 0.62, w = h * sg.aspect, P = F.L(7.8, 4.45, 0.04);
        const pg = new THREE.PlaneGeometry(w, h);
        pg.rotateY(Math.atan2(F.n[0], F.n[1])); pg.translate(P[0], P[1], P[2]);
        K.add('lvSign', pg);
        // white column under the overhang at the W corner
        const Q = F.L(e.L - 0.45, 0, -0.45);
        K.cyl(0.28, 0.28, 3.7, Q[0], 0, Q[2], 14, 'finWhite');
      }
    }
    // projecting white slab bands at every floor + thick top band
    for (const k of ks) g.band('finWhite', C, yF(k) - 0.05, yF(k) + 0.3, 0.3);
    g.band('finWhite', C, yF(7) - 0.05, 27.65, 0.3);
    g.flat('roof', ccw(C), top);
    // set-back mechanical screen + units (BPDA 28.5)
    const scr = offset(ccw([[287.0, 260.5], [293.0, 268.0], [299.5, 264.5], [294.0, 256.0]]), 0);
    g.walls('mech', scr, top, 28.5); g.walls('mech', scr, top, 28.5, { inward: true });
    K.box(3.0, 1.6, 2.2, 292.5, top, 262.0, -0.94, 'mech');
    K.box(2.2, 1.3, 2.2, 295.6, top, 261.2, -0.94, 'mech');
    ctx.colliders.addPolygon(offset(ccw(C), -1.2), 0, G);
    ctx.colliders.addPolygon(C, G - 1.5, 28.5);
  }

  // =============================================================================================================
  // Tower (71, head 77): white panels, punched windows, curved corner glass (W), bow bays (SW), brick strip (SE)
  // =============================================================================================================
  const towerTop = yF(21); // 69.25 = top of the 21st residential floor; parapet to 71
  {
    let uo = 0;
    const bays = [];
    for (const e of edges(T71)) {
      const F = g.frame(e.a, e.b, uo); uo += e.L;
      const sw = inRange(e.az, 195, 260), ne = inRange(e.az, 20, 80), nw = inRange(e.az, 280, 360) || inRange(e.az, 0, 20), se = inRange(e.az, 100, 195);
      let y0 = 0;
      if (nw && e.mid[1] < 272.5) y0 = 26.5;            // behind the Columbus block
      if (se && e.mid[0] > 323.5) y0 = 29.6;            // SE wing in front
      if (sw && e.mid[0] > 304.3) y0 = G;               // podium in front (0-5.5)
      const coincide = distToPoly(e.mid, T77) < 0.4;
      const y1 = coincide ? towerTop : 71.0;
      if (Math.abs(e.mid[0] - 290.1) < 0.6 && Math.abs(e.mid[1] - 276.55) < 0.6) {
        for (let k = 0; k <= 21; k++) {
          const yf = yF(k);
          g.fbox('finWhite', F, -0.15, e.L + 0.15, yf - 0.1, yf + 0.25, 0, 0.18, 'nlrud');
          if (k < 21) g.fq('lvGlass', F, 'n', 0, e.L, yf + 0.25, yf + FH - 0.1, 0, 0, bayUV(900 + k));
        }
        g.wall('lvPanel', F, 0, e.L, 0, G, []);
        g.wall('lvPanel', F, 0, e.L, towerTop, y1, []);
        continue;
      }
      // wall key by zone: red brick strip at the SE end (f0_1 ref) = whole short SE edge + first 7 m of the NE face
      const brickZone = (se && e.mid[0] > 332) ? [0, e.L] : (ne && e.L > 30) ? [0, 7.0] : null;
      // window columns
      let cs = cols(e.L, 2.9);
      if (sw && e.L > 14 && e.L < 15.5) { bays.push({ F, uc: 3.0, bw: 3.6 }); cs = cs.filter(([u]) => Math.abs(u - 3.0) > 2.6); }
      if (e.L < 3.2) cs = e.L > 2.2 ? [[e.L / 2, 1.0]] : [];
      const ks = range(0, 20).filter((k) => yF(k) >= y0 - 0.01);
      const wins = grid(10 + e.i, cs, ks, 0.75, 2.55);
      // ground floor windows / doors (only where the tower meets the street level)
      if (y0 === 0 && e.L > 6) {
        const n = Math.floor((e.L - 2) / 6);
        for (let i = 0; i < n; i++) {
          const u = 2 + (i + 0.5) * ((e.L - 2) / n);
          if (ne && i % 3 === 1) wins.push({ u0: u - 0.6, u1: u + 0.6, y0: 0.15, y1: 2.4, uv: cellUV(7, 6), recess: 0.15 });
          else wins.push({ u0: u - 1.2, u1: u + 1.2, y0: 0.9, y1: 3.6, uv: storeUV(e.i * 11 + i) });
        }
      }
      const runs = brickZone ? [[brickZone[0], brickZone[1], 'lvBrick'], [brickZone[1], e.L, 'lvPanel']] : [[0, e.L, 'lvPanel']];
      for (const [ua, ub, key] of runs) {
        if (ub - ua < 0.01) continue;
        g.wall(key, F, ua, ub, y0, towerTop, wins.filter((w) => w.u0 >= ua - 0.01 && w.u1 <= ub + 0.01), { recess: 0.2 });
        if (y1 > towerTop) g.wall(key, F, ua, ub, towerTop, y1, []);
      }
      if (y0 === 0 || y0 === G) g.fbox('finWhite', F, 0, e.L, y0 === 0 ? G - 0.35 : G, G + 0.05, 0, 0.12, 'nud'); // ground-floor head band
    }
    // glazed bow bays: one per floor, white slab between floors
    for (const { F, uc, bw } of bays) {
      const d = 0.9, segs = 6;
      const pts = Array.from({ length: segs + 1 }, (_, s) => [uc - bw / 2 + (bw * s) / segs, d * Math.pow(Math.sin((Math.PI * s) / segs), 0.45)]);
      const W = (u, y, w) => F.L(u, y, w);
      for (let k = 0; k <= 21; k++) {
        const yf = yF(k), yb = yf + 0.25, yt = yf + FH - 0.08;
        if (k < 21) for (let s = 0; s < segs; s++) {
          const [u0, w0] = pts[s], [u1, w1] = pts[s + 1];
          const du = u1 - u0, dw = w1 - w0, l = Math.hypot(du, dw), nu = -dw / l, nw = du / l;
          const N = [F.t[0] * nu + F.n[0] * nw, 0, F.t[1] * nu + F.n[1] * nw];
          const uv = bayUV(k * 7 + s + F.a[0]);
          g.quad('lvGlass', [W(u0, yb, w0), W(u1, yb, w1), W(u1, yt, w1), W(u0, yt, w0)], N, [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]);
        }
        // slab (extends 0.12 beyond the glass)
        const sp = [[uc - bw / 2 - 0.12, 0], ...pts.map(([u, w]) => [uc + (u - uc) * (1 + 0.24 / bw), w + 0.12 * (w > 0 ? 1 : 0)]), [uc + bw / 2 + 0.12, 0]];
        const ring = sp.map(([u, w]) => { const p = W(u, 0, w); return [p[0], p[2]]; });
        const yl = yf - 0.08, yh = yf + 0.25;
        g.flat('finWhite', ccw(ring), yh); g.flat('finWhite', ccw(ring), yl, true);
        for (let s = 0; s < sp.length - 1; s++) {
          const [u0, w0] = sp[s], [u1, w1] = sp[s + 1];
          const du = u1 - u0, dw = w1 - w0, l = Math.hypot(du, dw) || 1;
          const N = [F.t[0] * (-dw / l) + F.n[0] * (du / l), 0, F.t[1] * (-dw / l) + F.n[1] * (du / l)];
          g.quad('finWhite', [W(u0, yl, w0), W(u1, yl, w1), W(u1, yh, w1), W(u0, yh, w0)], N, [[0, 0], [1, 0], [1, 1], [0, 1]]);
        }
      }
    }
    // head (77): floors 21-22, parapet
    uo = 0;
    for (const e of edges(T77)) {
      const F = g.frame(e.a, e.b, uo); uo += e.L;
      let cs = cols(e.L, 2.9);
      if (e.L < 3.2) cs = e.L > 2.2 ? [[e.L / 2, 1.0]] : [];
      const brick = inRange(e.az, 20, 80) && e.mid[0] > 320;
      g.wall(brick ? 'lvBrick' : 'lvPanel', F, 0, e.L, towerTop, 77.0, grid(60 + e.i, cs, [21, 22], 0.75, 2.55), { recess: 0.2 });
    }
    // roofs, inner parapets, copings
    const roofRing = (poly, yR, yTop, key = 'lvPanel') => {
      const P = ccw(poly), I = offset(P, -0.3);
      g.flat('roof', P, yR);
      g.walls(key, I, yR, yTop, { inward: true });
      g.band('finWhite', I, yTop, yTop + 0.1, 0.36);
    };
    roofRing(T71, 70.3, 71.0);
    roofRing(T77, 76.3, 77.0);
    for (const [ph, h] of [[PH1, 80.5], [PH2, 79.0]]) { g.walls('lvPanel', ccw(ph), 76.3, h); g.flat('roof', ccw(ph), h); g.band('finWhite', ph, h - 0.25, h, 0.08); }
    // rooftop mechanical units on the 71 m roof (SE part, Esri aerial) — aligned with the tower axis
    for (const [x, z, w, h, d] of [[317.5, 302.5, 6.5, 2.6, 3.4], [311.0, 296.0, 4.0, 2.0, 2.6], [325.5, 307.0, 3.4, 2.2, 2.4], [321.4, 309.6, 2.4, 1.6, 2.0]]) K.box(w, h, d, x, 70.3, z, -0.94, 'mech');
    ctx.colliders.addPolygon(T71, 0, 71);
    ctx.colliders.addPolygon(T77, 70, 80.5);
  }

  // =============================================================================================================
  // South block (55): tan brick, punched windows + grey louvre panels, rounded NW corner; blue glass connector
  // =============================================================================================================
  {
    const top = yF(16); // 54.0
    let uo = 0;
    for (const e of edges(S)) {
      const F = g.frame(e.a, e.b, uo); uo += e.L;
      if (CONNECTOR_MIDS.some((m) => Math.hypot(m[0] - e.mid[0], m[1] - e.mid[1]) < 1.2)) {
        // curtain wall: one glass cell per 1.5 m module and floor, slim mullion fins
        const n = Math.max(1, Math.round(e.L / 1.5)), m = e.L / n;
        for (let k = -1; k < 16; k++) {
          const ya = k < 0 ? 0.15 : yF(k), yb = k < 0 ? G : yF(k + 1);
          for (let i = 0; i < n; i++) g.fq('lvGlass', F, 'n', i * m, (i + 1) * m, ya, yb, 0, 0, k < 0 ? storeUV(i + 60) : cwUV(k * 11 + i + e.i));
        }
        for (let i = 0; i <= n; i++) g.fbox('metalDark', F, i * m - 0.04, i * m + 0.04, 0.15, top + 0.6, 0, 0.16, 'nlr');
        g.fbox('metalDark', F, -0.05, e.L + 0.05, top + 0.6, 55.0, 0, 0.1, 'nud');
        continue;
      }
      const isArc = e.L < 1.6 && inRange(e.az, 240, 330);
      const ne = inRange(e.az, 20, 110), sw = inRange(e.az, 200, 260), se = inRange(e.az, 110, 200);
      const y0 = ne && distToPoly(e.mid, POD) < 2.5 ? G : 0;
      let cs;
      if (isArc) cs = e.i % 2 ? [[e.L / 2, 0.8]] : [];
      else if (sw || se) {
        // window + grey louvre panel pairs (f5_0 / f3_0)
        cs = [];
        const p = 3.4, n = Math.max(1, Math.floor((e.L - 0.8) / p)), s = (e.L - 0.8) / n;
        for (let i = 0; i < n; i++) { const c = 0.4 + (i + 0.5) * s; if (e.L < 3) break; cs.push([c - 0.5, 1.0]); if (i % 2 === 0) cs.push([c + 0.6, 0.85, 'louvre']); }
      } else cs = cols(e.L, 2.7, [1.0]);
      const ks = range(0, 15).filter((k) => yF(k) >= y0 - 0.01);
      const wins = grid(30 + e.i, cs, ks, 0.8, 2.55, { stagger: isArc || sw || se ? 0 : 0.35 });
      if (y0 === 0 && e.L > 4 && !isArc) {
        const n = Math.floor(e.L / 4.5);
        for (let i = 0; i < n; i++) { const u = (i + 0.5) * (e.L / n); wins.push(se && i === 0 ? { u0: u - 0.55, u1: u + 0.55, y0: 0.15, y1: 2.4, uv: cellUV(7, 6), recess: 0.15 } : { u0: u - 0.8, u1: u + 0.8, y0: 1.0, y1: 3.4, uv: resUV(e.i * 5 + i, true) }); }
      }
      g.wall('lvTan', F, 0, e.L, y0, 55.0, wins.map((w) => (w.uv === louvreUV ? { ...w, recess: 0.08 } : w)), { recess: 0.2 });
      if (y0 === 0) g.fbox('finWhite', F, 0, e.L, G - 0.3, G, 0, 0.08, 'nud');
    }
    const P = ccw(S), I = offset(P, -0.3);
    g.flat('roof', P, 54.3); g.walls('lvTan', I, 54.3, 55.0, { inward: true }); g.band('finWhite', I, 55.0, 55.12, 0.36);
    g.walls('lvTan', ccw(STAIR_S), 54.3, 57.5); g.flat('roof', ccw(STAIR_S), 57.5);
    K.box(3.2, 1.8, 2.2, 292.0, 54.3, 309.0, -0.94, 'mech');
    K.box(2.4, 1.5, 2.4, 297.0, 54.3, 322.0, -0.94, 'mech');
    ctx.colliders.addPolygon(S, 0, 55);
  }

  // =============================================================================================================
  // SE wing (30): brick with white slab bands (f0_1), podium (5.5) between tower and south block
  // =============================================================================================================
  {
    const ks = range(0, 7);
    let uo = 0;
    for (const e of edges(W30)) {
      const F = g.frame(e.a, e.b, uo); uo += e.L;
      if (inRange(e.az, 280, 360) || inRange(e.az, 0, 20)) continue; // against the tower
      let cs;
      if (e.L > 10) cs = [[1.6, 1.2], [4.4, 2.2], [8.0, 1.2], [11.2, 1.6]];
      else cs = cols(e.L, 2.8, [1.2]);
      const wins = grid(50 + e.i, cs, ks, 0.62, 2.6);
      if (e.L > 10) wins.push({ u0: 3.0, u1: 4.1, y0: 0.15, y1: 2.4, uv: cellUV(7, 6), recess: 0.15 }, { u0: 7.0, u1: 9.4, y0: 0.9, y1: 3.4, uv: storeUV(70) });
      g.wall('lvBrick', F, 0, e.L, 0, 30.0, wins, { recess: 0.22 });
    }
    for (const k of ks) g.band('finWhite', W30, yF(k) - 0.05, yF(k) + 0.3, 0.3);
    g.band('finWhite', W30, yF(8) - 0.05, 30.1, 0.3);
    g.flat('roof', ccw(W30), 30.05);
    ctx.colliders.addPolygon(W30, 0, 30);
    // podium: only the SE (backyard) face is exposed
    for (const e of edges(POD)) {
      if (!inRange(e.az, 110, 180)) continue;
      const F = g.frame(e.a, e.b);
      g.wall('lvPanel', F, 0, e.L, 0, 5.5, [{ u0: 2.0, u1: 3.1, y0: 0.15, y1: 2.4, uv: cellUV(7, 6), recess: 0.12 }, { u0: 4.5, u1: 7.5, y0: 1.0, y1: 3.4, uv: storeUV(71) }]);
    }
    g.flat('roof', ccw(POD), 5.5);
    ctx.colliders.addPolygon(POD, 0, 5.5);
  }

  g.emit(K);
  K.flush(ctx.scene);

  const osmB = ctx.data.buildings.find((b) => b.id === 'w665636671');
  label(ctx, {
    name: 'Lightview', osmName: 'Lightview', zh: '光景学生公寓', poly: osmB ? osmB.p : C,
    teleport: { x: 270.5, z: 236.5, yaw: (219 * Math.PI) / 180 },
  });
}
