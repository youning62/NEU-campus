// Davenport Commons A — Northeastern University residence hall, 700 Columbus Ave (2001; courtyard block between
// Columbus Ave, Davenport St and Benton St). 1:1 rebuild, round 2 — region `columbus`.
//
// Massing: BPDA BOS-UP52D-YQ981-PQ5AC (eaves 19.5–20 m) + BOS-QMVG7-AMJYQ-0RIY4 (CyberCity: roof 21–21.5, a 2-storey
// 8.2 m wing on Benton St that opens the courtyard to the SW, a 24 m mechanical penthouse on the Columbus wing and
// ~22 m rooftop units). Facades from Mapillary refs (research/buildings/davenport-a/spec.md):
//   ground floor: buff cast-stone plinth, grey-brown brick with paired windows (side streets; Columbus front from the
//   N corner to the entrance bay is buff cast stone with dark storefront frames), deep buff cast-stone belt course;
//   floors 2–6: red brick, white-framed double-hung windows with buff sills; buff cornice + low parapet;
//   corner pavilions (N, W and E street corners) projecting 0.3 m, triple windows between buff spandrel bands;
//   Columbus Ave: a curved red-brick bow (floors 3–5, buff sill/head bands, 4 groups of paired white double-hung
//   windows per floor, buff cornice) over a buff two-storey entrance bay
//   with a glazed lobby, thin metal canopy and the main door.
// Draw calls: red brick, grey-brown brick, buff trim, buff wall, glass, lit glass, white frames, dark frames, roof,
// penthouse = 10.
import { Kit } from '../../lib/facadeKit.js';
import { label, signedArea, THREE } from './_kit/index.js';

export const meta = {
  name: 'Davenport Commons A',
  zh: '达文波特公寓 A',
  region: 'columbus',
  sources: [
    'mapillary:2215111709108397', 'mapillary:1438210458469155', 'mapillary:1421309119795241', 'mapillary:1512479737459273',
    'mapillary:2450492325095492', 'mapillary:759905571366278', 'mapillary:1444176503848906', 'mapillary:29803387992596572',
    'mapillary:485061762941800', 'mapillary:1502983086575833',
    'bpda:BOS-QMVG7-AMJYQ-0RIY4 + BOS-UP52D-YQ981-PQ5AC', 'aerial:BPDA 2023 ortho', 'aerial:Esri World Imagery (reference only)',
  ],
};
export const replaces = ['r63926', 'w29624725'];

// ---- palette (sampled from overcast / sunlit Mapillary views, see spec.md) ---------------------------------
const C = {
  brick: '#c49a8c',     // red brick (lead palette, = davenport-b red bays; kit brick map + lighting darken it)
  char: '#8f8077',      // grey-brown ground-floor brick (#7a706a sunlit; lead palette, shared with davenport-b)
  buff: '#cbb995',      // buff cast stone (bands, cornice, sills, plinth)
  frame: '#dedcd4',     // white window frames, canopy
  dark: '#3e4144',      // dark storefront frames of the Columbus ground storey (= davenport-b 'dark')
  glass: '#5e7387',     // private key (unique colour -> own material; day emissive toned down after flush)
  roof: '#5c5e60',
  ph: '#a8aaa7',        // penthouse metal panels / rooftop units
};

// ---- plan (game coords) ------------------------------------------------------------------------------------
const S = [382.3, 259.5], E = [413.3, 232.8], N = [374.8, 179.9], W = [343.9, 206.7];   // OSM corners
const H1 = [378.4, 237.3], H2 = [393.9, 223.8], H3 = [378.4, 202.1], H4 = [363.0, 215.4]; // courtyard (OSM hole)
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const LW3 = dist(W, S);
const Q1 = lerp2(W, S, 19.6 / LW3), Q2 = lerp2(W, S, 47.2 / LW3);                   // low (8.2 m) Benton wing
const TALL = [S, E, N, W, Q1, H4, H3, H2, H1, Q2];                                    // U-shaped 6-storey block
const LOW = [Q1, Q2, H1, H4];
const PENT = [[370.1, 192.2], [379.1, 202.9], [376.3, 205.3], [364.8, 208.0], [360.1, 206.3], [355.7, 201.1], [358.7, 198.6], [360.4, 200.6]];
const PENT2 = [[380.2, 195.3], [383.5, 200.0], [381.7, 201.2], [378.5, 196.6]];

// ---- heights -----------------------------------------------------------------------------------------------
const G = 4.2;                 // ground floor incl. belt course
const FH = 3.05;               // typical floor
const TOPW = 19.5;             // top of floor 6 wall zone
const EAVE = 20.4;             // top of cornice (BPDA 19.5–21)
const PAR = 0.4;               // parapet above cornice (+0.12 coping) -> 20.92
const LOWH = 8.2;              // Benton wing (BPDA 8.2)
const PAV = 4.2, PAVD = 0.3;   // corner pavilion width / projection

// ---- facade specs (facadeKit schema; JSON copies in research/buildings/davenport-a/facades/) --------------
const WIN_UP = { w: 1.45, sill: 0.8, head: 2.45, type: 'punched', recess: 0.13, frame: C.frame, glass: C.glass, mullions: { v: 0, h: 1 }, sill_depth: 0.07 };
const WIN_G = { w: 1.9, sill: 0.95, head: 2.95, type: 'punched', recess: 0.13, frame: C.frame, glass: C.glass, mullions: { v: 1, h: 1 }, sill_depth: 0 };
const brickWall = { color: C.brick, material: 'brick' };
const charWall = { color: C.char, material: 'brick' };
const buffWall = { color: C.buff, material: 'limestone' };
const trim = { color: C.buff };

function bays(len, n, w = len / n) { return { count: n, width: w, first_edge_x: (len - n * w) / 2 }; }
const upper = (len, n, extra = {}) => ({ wall: brickWall, trim, floor_heights: [FH, FH, FH, FH, FH], bays: bays(len, n), window: WIN_UP, lit: 0.42, ...extra });
const ground = (len, n, extra = {}) => ({ wall: charWall, trim, floor_heights: [G], bays: bays(len, n), window: WIN_G, lit: 0.5, ...extra });
// pavilion: triple windows framed by buff sill / lintel bands on every floor
const pavBands = [];
for (let f = 0; f < 5; f++) { pavBands.push({ y: f * FH + 0.3, h: 0.5, depth: 0.05 }, { y: f * FH + 2.45, h: 0.26, depth: 0.05 }); }
const pavUpper = (len) => ({ wall: brickWall, trim, floor_heights: [FH, FH, FH, FH, FH], bays: bays(len, 1, Math.min(len, 3.2)),
  window: { ...WIN_UP, w: 2.65, mullions: { v: 2, h: 1 }, sill_depth: 0 }, bands: pavBands, lit: 0.45 });
const pavGround = (len, gw = charWall) => ({ wall: gw, trim, floor_heights: [G], bays: bays(len, 1, Math.min(len, 3.2)), window: { ...WIN_G, w: 2.65, mullions: { v: 2, h: 1 }, frame: gw === charWall ? C.frame : C.dark, sill: 0.6 }, lit: 0.5 });
// Columbus Ave ground storey (photo exception, f2_0 / f2_2 / f2_3): buff cast-stone base with dark storefront windows
const buffGround = (len, n, extra = {}) => ground(len, n, { wall: buffWall, window: { ...WIN_G, sill: 0.6, frame: C.dark, mullions: { v: 1, h: 0 } }, ...extra });

export async function build(ctx) {
  const kit = new Kit(ctx, { seed: 'davenport-a' });
  const bk = {
    trim: kit.bucket('trim', C.buff, 'limestone'),
    buffW: kit.bucket('wall', C.buff, 'limestone'),
    brick: kit.bucket('wall', C.brick, 'brick'),
    glass: kit.bucket('glass', C.glass),
    lit: kit.bucket('glassLit', C.glass),
    frame: kit.bucket('frame', C.frame),
    roof: kit.bucket('roof', C.roof),
    ph: kit.bucket('wall', C.ph),
  };

  // ---- generic run: ground + upper (pieces) + belt/plinth/cornice/parapet over the whole run ---------------
  // pieces: [{ len, g: spec|null, u: spec|null }] laid out from a toward b (the last piece takes the remainder)
  function run(a, b, pieces, { y0 = 0, top = TOPW, eave = EAVE, par = PAR, belt = true, plinth = true, upY0 = G } = {}) {
    const L = dist(a, b);
    let u = 0;
    pieces.forEach((p, i) => {
      const len = i === pieces.length - 1 ? L - u : p.len;
      const pa = lerp2(a, b, u / L), pb = lerp2(a, b, (u + len) / L);
      if (p.g) kit.facade(pa, pb, p.g, { y0, y1: upY0 });
      if (p.u) kit.facade(pa, pb, p.u, { y0: upY0, y1: top });
      u += len;
    });
    const F = kit.frame(a, b);
    if (plinth) kit.fbox(F, bk.trim, -0.06, L + 0.06, -0.3, 0.7, 0, 0.06, 'nud');
    if (belt) {
      kit.fbox(F, bk.trim, -0.06, L + 0.06, 3.2, 4.0, 0, 0.06, 'nud');
      kit.fbox(F, bk.trim, -0.16, L + 0.16, 3.95, 4.22, 0, 0.16, 'nud');
    }
    // wall above the last floor, cornice (3 tiers) and parapet + coping
    kit.quad(F, bk.brick, 'n', 0, L, top, eave, 0, 0);
    const ch = 0.9, d = 0.42;
    kit.fbox(F, bk.trim, -d * 0.3, L + d * 0.3, eave - ch, eave - ch * 0.55, 0, d * 0.3, 'nud');
    kit.fbox(F, bk.trim, -d * 0.6, L + d * 0.6, eave - ch * 0.55, eave - ch * 0.22, 0, d * 0.6, 'nud');
    kit.fbox(F, bk.trim, -d, L + d, eave - ch * 0.22, eave, 0, d, 'nud');
    if (par > 0) {
      kit.fbox(F, bk.brick, 0, L, eave, eave + par, -0.3, 0, 'nus');
      kit.fbox(F, bk.trim, -0.05, L + 0.05, eave + par, eave + par + 0.12, -0.35, 0.05, 'nud');
    }
    return F;
  }

  // ---- outer facades with corner pavilions ----------------------------------------------------------------
  const edgeOf = (a, b) => { const L = dist(a, b), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { a, b, L, t, n: [-t[1], t[0]] }; };
  const off = (p, n, d) => [p[0] + n[0] * d, p[1] + n[1] * d];
  function cornerOffset(ei, ej, X) {   // intersection of the two offset lines through corner X
    const p = off(X, ei.n, PAVD), q = off(X, ej.n, PAVD);
    const den = ei.t[0] * ej.t[1] - ei.t[1] * ej.t[0];
    const s = ((q[0] - p[0]) * ej.t[1] - (q[1] - p[1]) * ej.t[0]) / den;
    return [p[0] + ei.t[0] * s, p[1] + ei.t[1] * s];
  }
  const e0 = edgeOf(S, E), e1 = edgeOf(E, N), e2 = edgeOf(N, W), e3 = edgeOf(W, S);
  const cE = cornerOffset(e0, e1, E), cN = cornerOffset(e1, e2, N), cW = cornerOffset(e2, e3, W);
  // pavilion at the END of edge e (corner X, offset corner c) and at the START of edge e
  function pavEnd(e, c, gw = charWall) {
    const p0 = lerp2(e.a, e.b, (e.L - PAV) / e.L), p1 = off(p0, e.n, PAVD);
    run(p0, p1, [{ g: ground(PAVD, 0, { wall: gw, window: { type: 'none' } }), u: upper(PAVD, 0, { window: { type: 'none' } }) }], { par: PAR });
    run(p1, c, [{ g: pavGround(dist(p1, c), gw), u: pavUpper(dist(p1, c)) }]);
  }
  function pavStart(e, c, gw = charWall) {
    const p0 = lerp2(e.a, e.b, PAV / e.L), p1 = off(p0, e.n, PAVD);
    run(c, p1, [{ g: pavGround(dist(p1, c), gw), u: pavUpper(dist(p1, c)) }]);
    run(p1, p0, [{ g: ground(PAVD, 0, { wall: gw, window: { type: 'none' } }), u: upper(PAVD, 0, { window: { type: 'none' } }) }]);
  }
  const along = (e, u) => lerp2(e.a, e.b, u / e.L);

  // f0 (SE, rear, parking side): 12 bays, rear door in the middle; pavilion at the E corner
  {
    const L = e0.L - PAV;
    run(e0.a, along(e0, L), [{ g: ground(L, 11, { entrances: [{ x: L / 2, w: 1.8, h: 2.7, type: 'opening', recess: 0.5 }] }), u: upper(L, 12) }]);
    pavEnd(e0, cE);
  }
  // f1 (NE, Davenport St): 18 bays between the E and N pavilions; buff service door near the N end
  {
    pavStart(e1, cE);
    const L = e1.L - 2 * PAV;
    run(along(e1, PAV), along(e1, e1.L - PAV), [{ g: ground(L, 17, { entrances: [{ x: L - 3.2, w: 2.4, h: 3.0, type: 'opening', recess: 0.12 }] }), u: upper(L, 18) }]);
    // the buff panel double door itself
    const F = kit.frame(along(e1, PAV), along(e1, e1.L - PAV));
    kit.fbox(F, bk.buffW, L - 4.4, L - 2.0, 0, 3.0, -0.12, -0.08, 'n');
    kit.fbox(F, bk.trim, L - 3.22, L - 3.18, 0, 2.3, -0.12, -0.06, 'n');
    kit.fbox(F, bk.trim, L - 4.4, L - 2.0, 2.3, 2.34, -0.12, -0.06, 'nu');
    pavEnd(e1, cN);
  }
  // f2 (NW, Columbus Ave, main front): pavilion N | 2 bays | entrance bay + bow | 4 bays | pavilion W
  let door = null;
  {
    pavStart(e2, cN, buffWall);
    const u0 = PAV, uB0 = 12.2, uB1 = 24.0, u1 = e2.L - PAV;
    run(along(e2, u0), along(e2, uB0), [{ g: buffGround(uB0 - u0, 2), u: upper(uB0 - u0, 2) }]);
    run(along(e2, uB1), along(e2, u1), [{ g: ground(u1 - uB1, 4, { entrances: [{ x: 1.7, w: 1.0, h: 2.3, type: 'opening', recess: 0.08 }, { x: 5.0, w: 1.0, h: 2.3, type: 'opening', recess: 0.08 }] }), u: upper(u1 - uB1, 4) }]);
    // white service doors (f2_0: two white doors right of the lobby)
    {
      const F = kit.frame(along(e2, uB1), along(e2, u1));
      for (const x of [1.7, 5.0]) kit.fbox(F, bk.frame, x - 0.5, x + 0.5, 0, 2.3, -0.08, -0.05, 'n');
    }
    // entrance bay (11.8 m): buff ground floor with a glazed lobby + door, buff floor 2, bow floors 3-5, brick floor 6
    const a = along(e2, uB0), b = along(e2, uB1), BL = uB1 - uB0;
    const DX = 5.6, DW = 2.6, DR = 1.2;  // main door: centre (from bay start), width, recess
    kit.facade(a, b, { wall: buffWall, trim, floor_heights: [G], bays: { count: 4, width: 2.75, first_edge_x: 0.4 },
      window: { w: 2.45, sill: 0.5, head: 3.0, type: 'punched', recess: 0.1, frame: C.dark, glass: C.glass, mullions: { v: 1, h: 0 }, sill_depth: 0 },
      entrances: [{ x: DX, w: DW, h: 3.0, type: 'opening', recess: DR }], lit: 0.9 }, { y0: 0, y1: G });
    const BOW0 = 6.45;
    kit.facade(a, b, { wall: buffWall, trim, floor_heights: [BOW0 - G], bays: { count: 4, width: 2.75, first_edge_x: 0.4 },
      window: { ...WIN_UP, w: 1.5, sill: 0.75, head: 2.15, frame: '#dedcd4' }, lit: 0.45 }, { y0: G, y1: BOW0 });
    const BOW1 = 16.4 + 0.35;
    kit.facade(a, b, { wall: brickWall, trim, floor_heights: [TOPW - BOW1], bays: { count: 4, width: 2.75, first_edge_x: 0.4 },
      window: { ...WIN_UP, sill: 0.45, head: 2.1 }, lit: 0.4 }, { y0: BOW1, y1: TOPW });
    const F = run(a, b, [], {});
    bow(F, 0, BL, 1.1, BOW0, BOW1);
    // lobby door: glass leaves at the back of the recess, recess floor at sidewalk height, metal canopy over the lobby
    const dA = DX - DW / 2, dB = DX + DW / 2;
    kit.quad(F, bk.lit, 'n', dA, dB, 0, 3.0, -DR, -DR);
    for (let k = 0; k <= 4; k++) { const x = dA + (DW * k) / 4; kit.fbox(F, bk.frame, x - 0.04, x + 0.04, 0, 3.0, -DR, -DR + 0.06, 'nlr'); }
    kit.fbox(F, bk.frame, dA, dB, 2.3, 2.36, -DR, -DR + 0.06, 'nud');
    kit.fbox(F, bk.trim, dA, dB, 0, 0.15, -DR, 0, 'u');
    kit.fbox(F, bk.frame, 0.6, BL - 0.6, 3.22, 3.34, 0, 1.3, 'nlrud');
    door = { F, dA, dB, DR, a, b };
    pavEnd(e2, cW);
  }
  // f3 (SW, Benton St): pavilion W | NW block 6 st. | low wing 2 st. | SE block 6 st. (pairs + singles)
  {
    pavStart(e3, cW);
    const nwL = 19.6 - PAV;
    run(along(e3, PAV), Q1, [{ g: ground(nwL, 4), u: upper(nwL, 4) }]);
    const lwL = dist(Q1, Q2);
    run(Q1, Q2, [{ g: ground(lwL, 8), u: { ...upper(lwL, 8), floor_heights: [FH] } }], { top: G + FH, eave: LOWH, par: 0 });
    // SE block: pair / single alternating (f3_2 close-up)
    const pair = (len) => ({ g: ground(len, 1), u: upper(len, 1, { window: { ...WIN_UP, w: 1.9, mullions: { v: 1, h: 1 } } }) });
    const single = (len) => ({ g: ground(len, 1, { window: { ...WIN_G, w: 0.9, mullions: { v: 0, h: 1 } } }), u: upper(len, 1, { window: { ...WIN_UP, w: 0.7 } }) });
    run(Q2, S, [{ len: 3.7, ...pair(3.7) }, { len: 2.6, ...single(2.6) }, { len: 3.7, ...pair(3.7) }, { len: 2.6, ...single(2.6) }, { len: 3.7, ...pair(3.7) }, { ...single(1.8) }]);
  }
  // courtyard faces + the two side walls of the tall wings above the low Benton wing
  {
    const sideUp = (len, n) => ({ ...upper(len, n), floor_heights: [10.3 - LOWH, FH, FH, FH], floor_overrides: { 0: { window: { type: 'none' } } } });
    run(Q1, H4, [{ u: sideUp(dist(Q1, H4), 3) }], { y0: LOWH, upY0: LOWH, belt: false, plinth: false });
    run(H1, Q2, [{ u: sideUp(dist(H1, Q2), 3) }], { y0: LOWH, upY0: LOWH, belt: false, plinth: false });
    for (const [p, q] of [[H4, H3], [H3, H2], [H2, H1]]) {
      const L = dist(p, q), n = Math.max(1, Math.round(L / 3.15));
      run(p, q, [{ g: ground(L, n), u: upper(L, n) }]);
    }
    // low wing, courtyard side
    const L = dist(H1, H4);
    run(H1, H4, [{ g: ground(L, 8), u: { ...upper(L, 8), floor_heights: [FH] } }], { top: G + FH, eave: LOWH, par: 0 });
  }

  // ---- bow (Columbus Ave): segmental plan, buff cast stone, 4 ribbon windows per floor, floors 3-5 ----------
  function bow(F, u0, u1, sag, y0, y1) {
    const c = (u1 - u0) / 2, R = (c * c + sag * sag) / (2 * sag), uc = (u0 + u1) / 2, th0 = Math.asin(c / R);
    const NS = 16, units = 4;
    const P = (th, dw = 0) => [uc + (R + dw) * Math.sin(th), sag - R + (R + dw) * Math.cos(th)];
    const W3 = (pu, y) => F.L(pu[0], y, pu[1]);
    const nrm = (th) => { const s = Math.sin(th), co = Math.cos(th); return [F.t[0] * s + F.n[0] * co, 0, F.t[1] * s + F.n[1] * co]; };
    const strip = (bkt, ya, yb, dw) => {
      for (let k = 0; k < NS; k++) {
        const ta = -th0 + (2 * th0 * k) / NS, tb = -th0 + (2 * th0 * (k + 1)) / NS, tm = (ta + tb) / 2;
        const pa = P(ta, dw), pb = P(tb, dw), N = nrm(tm);
        const A = W3(pa, ya), B = W3(pb, ya), Cc = W3(pb, yb), D = W3(pa, yb);
        bkt.tri(A, B, Cc, N, [0, ya], [1, ya], [1, yb]); bkt.tri(A, Cc, D, N, [0, ya], [1, yb], [0, yb]);
      }
    };
    const ledge = (ya, yb, dw) => {  // projecting band: outer face + top + bottom
      strip(bk.trim, ya, yb, dw);
      for (const [y, up] of [[yb, 1], [ya, -1]]) for (let k = 0; k < NS; k++) {
        const ta = -th0 + (2 * th0 * k) / NS, tb = -th0 + (2 * th0 * (k + 1)) / NS;
        const a0 = W3(P(ta, 0), y), b0 = W3(P(tb, 0), y), a1 = W3(P(ta, dw), y), b1 = W3(P(tb, dw), y);
        bk.trim.tri(a0, b0, b1, [0, up, 0], [0, 0], [1, 0], [1, 1]); bk.trim.tri(a0, b1, a1, [0, up, 0], [0, 0], [1, 1], [0, 1]);
      }
    };
    const flat = (bkt, y, up) => {  // segment between chord and arc
      const cA = W3([u0, 0], y), cB = W3([u1, 0], y);
      for (let k = 0; k < NS; k++) {
        const ta = -th0 + (2 * th0 * k) / NS, tb = -th0 + (2 * th0 * (k + 1)) / NS;
        const mid = W3([uc, 0], y);
        bkt.tri(mid, W3(P(ta), y), W3(P(tb), y), [0, up, 0], [0, 0], [0, 0], [0, 0]);
      }
      void cA; void cB;
    };
    // corbel at the bottom, soffit, cap at the top
    ledge(y0, y0 + 0.5, 0.12);
    strip(bk.brick, y0 + 0.5, y0 + 0.8, 0);
    flat(bk.trim, y0, -1);
    // floors 3-5: red brick like the wall, buff cast-stone sill + head bands, 4 groups of paired white double-hung
    // windows per floor between brick piers (lead review of f2_0)
    const floors = [7.25, 7.25 + FH, 7.25 + 2 * FH];
    strip(bk.brick, y0 + 0.8, floors[0], 0);
    const fbar = (tA, tB, ya, yb, dw = -0.08) => {  // white frame bar following the arc between angles tA..tB
      const n = Math.max(1, Math.ceil(((tB - tA) * R) / 0.8));
      for (let k = 0; k < n; k++) {
        const qa = P(tA + ((tB - tA) * k) / n, dw), qb = P(tA + ((tB - tA) * (k + 1)) / n, dw), Nq = nrm(tA + ((tB - tA) * (k + 0.5)) / n);
        bk.frame.tri(W3(qa, ya), W3(qb, ya), W3(qb, yb), Nq, [0, 0], [1, 0], [1, 1]); bk.frame.tri(W3(qa, ya), W3(qb, yb), W3(qa, yb), Nq, [0, 0], [1, 1], [0, 1]);
      }
    };
    for (const fy of floors) {
      const s0 = fy + 0.8, s1 = fy + 2.45;
      strip(bk.brick, fy, s0 - 0.28, 0);
      ledge(s0 - 0.28, s0, 0.07);                 // buff sill band
      ledge(s1, s1 + 0.3, 0.06);                  // buff head band
      strip(bk.brick, s1 + 0.3, fy + FH, 0);
      // glass recessed 0.12 + reveals (brick) top/bottom
      for (let k = 0; k < NS; k++) {
        const ta = -th0 + (2 * th0 * k) / NS, tb = -th0 + (2 * th0 * (k + 1)) / NS, tm = (ta + tb) / 2;
        const g = (k * 7 + Math.round(fy)) % 3 === 0 ? bk.lit : bk.glass;
        const pa = P(ta, -0.12), pb = P(tb, -0.12), N = nrm(tm);
        g.tri(W3(pa, s0), W3(pb, s0), W3(pb, s1), N, [0, 0], [1, 0], [1, 1]); g.tri(W3(pa, s0), W3(pb, s1), W3(pa, s1), N, [0, 0], [1, 1], [0, 1]);
        for (const [y, up] of [[s0, 1], [s1, -1]]) {
          const a0 = W3(P(ta, 0), y), b0 = W3(P(tb, 0), y), a1 = W3(P(ta, -0.12), y), b1 = W3(P(tb, -0.12), y);
          bk.brick.tri(a0, b0, b1, [0, up, 0], [0, 0], [1, 0], [1, 1]); bk.brick.tri(a0, b1, a1, [0, up, 0], [0, 0], [1, 1], [0, 1]);
        }
      }
      // brick piers (0.6 m inside, 0.35 m at the ends) with reveals; white frames: perimeter, centre mullion, meeting rail
      for (let j = 0; j <= units; j++) {
        const th = -th0 + (2 * th0 * j) / units, wP = j === 0 || j === units ? 0.35 : 0.6;
        const dth = wP / 2 / R, ta = j === 0 ? th : th - dth, tb = j === units ? th : th + dth;
        const pa = P(ta, 0), pb = P(tb, 0), pa1 = P(ta, -0.12), pb1 = P(tb, -0.12);
        const N = nrm(th);
        bk.brick.tri(W3(pa, s0), W3(pb, s0), W3(pb, s1), N, [0, 0], [1, 0], [1, 1]); bk.brick.tri(W3(pa, s0), W3(pb, s1), W3(pa, s1), N, [0, 0], [1, 1], [0, 1]);
        for (const [q0, q1] of [[pa, pa1], [pb1, pb]]) {
          const Nn = [W3(q1, 0)[0] - W3(q0, 0)[0], 0, W3(q1, 0)[2] - W3(q0, 0)[2]];
          bk.brick.tri(W3(q0, s0), W3(q1, s0), W3(q1, s1), [Nn[2], 0, -Nn[0]], [0, 0], [1, 0], [1, 1]);
          bk.brick.tri(W3(q0, s0), W3(q1, s1), W3(q0, s1), [Nn[2], 0, -Nn[0]], [0, 0], [1, 1], [0, 1]);
        }
        if (j < units) {
          const tA = th + (j === 0 ? 0.35 : 0.3) / R, tB = th + (2 * th0) / units - (j === units - 1 ? 0.35 : 0.3) / R, tm = (tA + tB) / 2;
          const fw = 0.06 / R;
          fbar(tA, tB, s0, s0 + 0.07); fbar(tA, tB, s1 - 0.07, s1);                    // sill / head
          fbar(tA, tB, s0 + 0.74, s0 + 0.8);                                         // meeting rails
          fbar(tA, tA + fw, s0, s1); fbar(tB - fw, tB, s0, s1);                      // jambs
          fbar(tm - fw * 0.8, tm + fw * 0.8, s0, s1);                                // centre mullion (2 sashes)
        }
      }
    }
    ledge(y1 - 0.35, y1, 0.14);
    flat(bk.trim, y1, 1);
  }

  // ---- roofs, penthouse, rooftop units -------------------------------------------------------------------------
  function flatPoly(bkt, poly, y, up = 1) {
    const ring = signedArea(poly) < 0 ? poly : poly.slice().reverse();
    const tris = THREE.ShapeUtils.triangulateShape(ring.map(([x, z]) => new THREE.Vector2(x, z)), []);
    for (const [i, j, k] of tris) {
      const A = [ring[i][0], y, ring[i][1]], B = [ring[j][0], y, ring[j][1]], Cc = [ring[k][0], y, ring[k][1]];
      bkt.tri(A, B, Cc, [0, up, 0], [A[0], A[2]], [B[0], B[2]], [Cc[0], Cc[2]]);
    }
  }
  function prism(bkt, roofB, poly, y0, y1) {
    const ring = signedArea(poly) < 0 ? poly : poly.slice().reverse();
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], F = kit.frame(a, b);
      kit.quad(F, bkt, 'n', 0, F.len, y0, y1, 0, 0);
    }
    flatPoly(roofB, poly, y1);
  }
  flatPoly(bk.roof, TALL, EAVE - 0.1);
  flatPoly(bk.roof, LOW, LOWH - 0.08);
  prism(bk.ph, bk.roof, PENT, EAVE - 0.2, 24.0);
  prism(bk.ph, bk.roof, PENT2, EAVE - 0.2, 24.0);
  // penthouse panel joints + a louvre band (frame colour) so the box reads as metal cladding
  {
    const ring = signedArea(PENT) < 0 ? PENT : PENT.slice().reverse();
    for (let i = 0; i < ring.length; i++) {
      const F = kit.frame(ring[i], ring[(i + 1) % ring.length]);
      if (F.len < 2) continue;
      kit.fbox(F, bk.frame, 0, F.len, 23.7, 24.0, 0, 0.05, 'nud');
      for (let x = 1.5; x < F.len - 0.5; x += 1.5) kit.fbox(F, bk.frame, x - 0.02, x + 0.02, EAVE + 0.5, 23.7, 0, 0.03, 'n');
    }
  }
  const rtu = (x, z, w, d, rot, h) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]);
    prism(bk.ph, bk.ph, pts, EAVE - 0.1, h);
  };
  const rotF = Math.atan2(e2.t[1], e2.t[0]);
  rtu(390.1, 241.9, 3.4, 2.4, rotF, 22.2);
  rtu(394.0, 218.0, 3.4, 2.4, rotF, 22.0);
  rtu(372.0, 222.0, 2.2, 1.6, rotF, 21.6);
  rtu(398.0, 238.0, 2.2, 1.6, rotF, 21.6);

  const meshes = kit.flush();
  // private glass: tone down facadeKit's sky-tint day emissive (unique colour key -> only this building's material)
  for (const m of meshes) {
    const mat = m.material;
    if (mat.name === `glass|${C.glass}|` || mat.name === `glassLit|${C.glass}|`) {
      mat.roughness = 0.12; mat.metalness = 0.15;
      mat.userData.dayEmissive = new THREE.Color('#8ea3b4'); mat.userData.dayIntensity = 0.2;
      mat.emissive.copy(mat.userData.dayEmissive); mat.emissiveIntensity = 0.2;
    }
  }

  // ---- colliders (walkable main-door recess), label --------------------------------------------------------
  const ringT = TALL.slice();
  if (door) {
    const { F, dA, dB, DR } = door;
    const p = (u, w) => { const q = F.L(u, 0, w); return [q[0], q[2]]; };
    // insert the recess notch into edge N->W (index 2 -> 3)
    ringT.splice(3, 0, p(dA, 0), p(dA, -DR + 0.1), p(dB, -DR + 0.1), p(dB, 0));
  }
  ctx.colliders.addPolygon(ringT, 0, EAVE + PAR + 0.12);
  ctx.colliders.addPolygon(LOW, 0, LOWH);
  ctx.colliders.addPolygon(PENT, EAVE, 24.0);

  const mid = lerp2(N, W, 0.43);
  label(ctx, {
    name: 'Davenport Commons A', osmName: 'Davenport Commons A', zh: '达文波特公寓 A', poly: [S, E, N, W],
    teleport: { x: mid[0] + e2.n[0] * 20, z: mid[1] + e2.n[1] * 20, yaw: Math.atan2(e2.n[0], e2.n[1]) },
  });
}
