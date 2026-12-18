// Willis Hall (50 Leon St, 1960s residence hall) — round-2 1:1 module (westvillage region).
// Spec & measurements: research/buildings/willis-hall/spec.md + facade-*.json.
// Massing from BPDA BOS-OOVXJ-8K946-MZR9P (+ OSM w29860318): L-shaped plan.
//   - 10-storey slab ("tower") along Leon St oval, 44.85 x 16.2 m, roof 31.3 m + parapet to 32.5 m (BPDA 32.5)
//   - 4-storey wing to the SW (facing West Village F), roof 14.8 m + parapet to 15.5 m (BPDA 15.0-16.0)
//   - stair / elevator core at the junction, 8.6 x 7.4 m, to 36.5 m (BPDA 36.5-37.0)
// Facades (Mapillary 2026-11 panoramas, 2017 photos, Esri oblique): smooth white painted masonry, punched windows with
// BLACK frames in an alternating rhythm of narrow 2x2 windows (1.8 m) and wide 3-light windows (4.3 m), pitch 10.47 m;
// a full-height dark glazed strip on the short south return of the slab (next to the wing); single column of 2x2
// windows on the wing's east end; recessed main entrance on the east (Leon St oval) face.
import { getKit, Kit } from './_kit/index.js';

export const meta = {
  name: 'Willis Hall', zh: '威利斯楼', region: 'westvillage',
  sources: [
    'mapillary:1503691071673509', 'mapillary:2402814076789881', 'mapillary:4682041575364111',
    'mapillary:508321317020342', 'mapillary:822759475259725',
    'bpda:BOS-OOVXJ-8K946-MZR9P', 'bpda-ortho-2023', 'esri-world-imagery (reference only)',
  ],
};
export const replaces = ['w29860318'];

// ---------------------------------------------------------------- measured constants (see spec.md)
const WHITE = '#e4e2dc';   // painted masonry, slab (sunlit core face #d6dedf; shaded east face #b3c2ca)
const WING = '#e4e2dc';    // wing: painted the same smooth white as the slab (2017 photo still showed light grey brick)
const GLASS = '#33424b';   // dark reflective glass (photos #2c3030 .. #455365)
const FRAME = '#2a2d30';   // black window frames, dark grey metal coping
const ROOF_Y = 31.27, PAR_TOP = 32.5, WING_TOP = 14.8, WING_PAR = 15.5, CORE_TOP = 36.5;
const T_FL = [4.0, ...Array(9).fill(3.03)];   // slab: ground + 9 residential floors -> 31.27
const W_FL = [4.0, 3.6, 3.6, 3.6];            // wing: ground + 3 floors -> 14.8

// slab local frame: origin = north-east corner, u along the east face towards south, v east (outward of the east face)
const O = [-184.4, 158.5], TU = [0.4683, 0.8836], NV = [0.8836, -0.4683];
const P = (u, v) => [O[0] + TU[0] * u + NV[0] * v, O[1] + TU[1] * u + NV[1] * v];
const SL = 44.85, SD = 16.2;                  // slab length / depth
const SLOT_W = 2.5, SLOT_D = 1.5;          // recessed dark glass slot at the slab / wing joint (f1_0)
const CORE = { u0: 41.5, u1: 50.0, v0: -12.6, v1: -5.2 };

// wing (OSM)
const W_SW = [-201.0, 230.8], W_SE = [-162.0, 209.8], W_NE = [-167.3, 200.2], W_NW = [-208.9, 216.9], W_N = [-179.9, 201.5];

// ---------------------------------------------------------------- window types
const NARROW = { w: 1.8, mv: [0.5], mh: [0.42], blinds: 'narrow' };
const WIDE = { w: 4.3, mv: [0.22, 0.78], mh: [], blinds: 'wide' };
const WNARROW = { w: 1.6, mv: [0.5], mh: [0.42], blinds: 'narrow' };
const WWIDE = { w: 4.0, mv: [0.22, 0.78], mh: [], blinds: 'wide' };
/** alternating narrow/wide rhythm: narrow centres x0 + k*pitch (k < nN), wide halfway between */
function rhythm(x0, pitch, nN, nar = NARROW, wid = WIDE) {
  const out = [];
  for (let k = 0; k < nN; k++) {
    out.push({ ...nar, x: x0 + k * pitch });
    if (k < nN - 1) out.push({ ...wid, x: x0 + (k + 0.5) * pitch });
  }
  return out;
}

export async function build(ctx) {
  const K = getKit(ctx), B = K.builder('willis-hall');
  const kit = new Kit(ctx, { seed: 'willis-hall' });
  const wallT = kit.bucket('wall', WHITE, 'stucco');
  const wallW = wallT;   // wing: same smooth white painted masonry as the slab (region-lead review r1)
  const frameB = kit.bucket('frame', FRAME);
  const R = K.rng(4711);
  K.mat('willisRoof', { color: '#d6d7d3', rough: 0.9 });   // white membrane roofs (Esri / BPDA ortho)

  // one punched window with real reveal depth, black frame, mullions and light blinds / AC panels in some lights
  function win(F, wb, ua, ub, ya, yb, t, lit) {
    const r = 0.2;
    kit.quad(F, wb, 'r', ua - 0.001, ua, ya, yb, -r, 0);
    kit.quad(F, wb, 'l', ub, ub + 0.001, ya, yb, -r, 0);
    kit.quad(F, wb, 'u', ua, ub, ya - 0.001, ya, -r, 0);
    kit.quad(F, wb, 'd', ua, ub, yb, yb + 0.001, -r, 0);
    kit.quad(F, kit.bucket(lit ? 'glassLit' : 'glass', GLASS), 'n', ua, ub, ya, yb, -r, -r);
    const W = ub - ua, H = yb - ya, fw = 0.06, fd = 0.05;
    // blinds / AC sleeves (white) in the operable side lights, slightly in front of the glass
    if (t.blinds === 'wide') {
      for (const [f0, f1] of [[0, t.mv[0]], [t.mv[1], 1]]) if (R() < 0.8) kit.quad(F, wallT, 'n', ua + W * f0, ua + W * f1, ya, ya + H * (0.35 + R() * 0.35), -r + 0.015, -r + 0.015);
    } else if (t.blinds === 'narrow' && R() < 0.6) {
      const side = R() < 0.5 ? [0, 0.5] : [0.5, 1];
      kit.quad(F, wallT, 'n', ua + W * side[0], ua + W * side[1], ya, ya + H * 0.42, -r + 0.015, -r + 0.015);
    }
    kit.fbox(F, frameB, ua, ub, ya, ya + fw, -r, -r + fd, 'nu');
    kit.fbox(F, frameB, ua, ub, yb - fw, yb, -r, -r + fd, 'nd');
    kit.fbox(F, frameB, ua, ua + fw, ya, yb, -r, -r + fd, 'nr');
    kit.fbox(F, frameB, ub - fw, ub, ya, yb, -r, -r + fd, 'nl');
    for (const f of t.mv || []) { const u = ua + W * f; kit.fbox(F, frameB, u - fw / 2, u + fw / 2, ya, yb, -r, -r + fd, 'nlr'); }
    for (const f of t.mh || []) {
      const y = ya + H * f;
      if (t.blinds === 'wide') for (const [f0, f1] of [[0, t.mv[0]], [t.mv[1], 1]]) kit.fbox(F, frameB, ua + W * f0, ua + W * f1, y - fw / 2, y + fw / 2, -r, -r + fd, 'nud');
      else kit.fbox(F, frameB, ua, ub, y - fw / 2, y + fw / 2, -r, -r + fd, 'nud');
    }
  }

  /** punched facade a->b (a = left seen from outside). floors: heights from y0. cols(fi) -> [{x, w, sill, head, ...}]
   *  extra holes: [{x0, x1, y0, y1}] (cut only, caller fills). */
  function punched(a, b, wb, y0, floors, cols, { lit = 0.35, holes: extra = [] } = {}) {
    const F = kit.frame(a, b);
    let y = y0;
    floors.forEach((fh, fi) => {
      const list = cols(fi) || [];
      const holes = [];
      for (const c of list) {
        const ua = c.x - c.w / 2, ub = c.x + c.w / 2, ya = y + (c.sill ?? 0.8), yb = y + Math.min(c.head ?? 2.85, fh - 0.12);
        holes.push([ua, ub, ya, yb, c]);
      }
      for (const h of extra) if (h.y0 < y + fh && h.y1 > y) holes.push([h.x0, h.x1, Math.max(y, h.y0), Math.min(y + fh, h.y1), null]);
      kit.wallWithHoles(F, wb, 0, F.len, y, y + fh, holes);
      for (const h of holes) if (h[4]) win(F, wb, h[0], h[1], h[2], h[3], h[4], R() < lit);
      y += fh;
    });
    return { F, top: y };
  }
  const plain = (a, b, wb, y0, y1) => { const F = kit.frame(a, b); kit.quad(F, wb, 'n', 0, F.len, y0, y1, 0, 0); return F; };
  /** parapet ring segment with inner face + coping */
  function parapet(a, b, wb, y0, y1, cop = null) {
    const F = kit.frame(a, b);
    kit.fbox(F, wb, 0, F.len, y0, y1, -0.3, 0, 'nus');
    if (cop) kit.fbox(F, cop, -0.04, F.len + 0.04, y1, y1 + 0.1, -0.34, 0.05, 'nud');
  }

  const upperT = (cols) => (fi) => (fi === 0 ? null : cols);

  // ============================================================== slab (tower)
  // --- east face (facade 2, Leon St oval) a = SE corner (u=SL), b = NE corner. x from the south end.
  {
    const a = P(SL - SLOT_W, 0), b = P(0, 0);
    const upper = rhythm(7.2 - SLOT_W, 10.47, 4);       // 4 narrow 2x2 + 3 wide 3-light per row (f2-window-count.png)
    const ENT = { x0: 8.5 - SLOT_W, x1: 14.5 - SLOT_W, y0: 0, y1: 3.2 };
    const ground = upper.filter((c) => c.x + c.w / 2 < ENT.x0 - 0.3 || c.x - c.w / 2 > ENT.x1 + 0.3).map((c) => ({ ...c, sill: 0.9, head: 3.0 }));
    const { F } = punched(a, b, wallT, 0, T_FL, (fi) => (fi > 0 ? upper : ground), { lit: 0.4, holes: [ENT] });
    // recessed main entrance: 6 m x 3.2 m, 1.6 m deep, glass doors + sidelights at the back, lit soffit
    {
      const d = 1.6, u0 = ENT.x0, u1 = ENT.x1, h = ENT.y1;
      kit.quad(F, wallT, 'r', u0 - 0.001, u0, 0, h, -d, 0);
      kit.quad(F, wallT, 'l', u1, u1 + 0.001, 0, h, -d, 0);
      kit.quad(F, wallT, 'd', u0, u1, h, h + 0.001, -d, 0);
      kit.quad(F, kit.bucket('glassLit', GLASS), 'n', u0, u1, 0, h, -d, -d);
      for (const u of [u0, u0 + 1.5, u0 + 2.5, u0 + 3.5, u0 + 4.5, u1]) kit.fbox(F, frameB, u - 0.05, u + 0.05, 0, h, -d, -d + 0.08, 'nlr');
      kit.fbox(F, frameB, u0, u1, 2.35, 2.45, -d, -d + 0.08, 'nud');
      kit.fbox(F, frameB, u0 - 0.4, u1 + 0.4, h, h + 0.3, -0.05, 1.4, 'nlrud');   // dark flat canopy
      for (const u of [u0 + 1.5, u1 - 1.5]) { const p = F.L(u, 0, 0.6); B.box(0.3, 0.04, 0.3, p[0], h - 0.04, p[2], 0, 'lamp'); }
      for (const u of [u0 - 0.7, u1 + 0.7]) {                                       // wall lanterns flanking the entrance
        const q = F.L(u, 0, 0.14); B.box(0.24, 0.42, 0.24, q[0], 2.3, q[2], Math.atan2(F.n[0], F.n[1]), 'lamp');
        const k = F.L(u, 0, 0.05); B.box(0.08, 0.3, 0.1, k[0], 2.45, k[2], Math.atan2(F.n[0], F.n[1]), 'mech');
      }
      const s = F.L((u0 + u1) / 2, 0, 0.06);
      B.sign('WILLIS HALL', { x: s[0], z: s[2], y: h + 0.55, h: 0.3, rotY: Math.atan2(F.n[0], F.n[1]), style: 'neuBlack' });
    }
    parapet(a, b, wallT, ROOF_Y, PAR_TOP);
  }
  // --- north end (facade 3): one central column of narrow windows (corridor end; UNVERIFIED, no public view)
  {
    const a = P(0, 0), b = P(0, -SD);
    punched(a, b, wallT, 0, T_FL, (fi) => [{ ...NARROW, x: SD / 2, sill: fi ? 0.8 : 0.8, head: fi ? 2.85 : 3.0 }]);
    parapet(a, b, wallT, ROOF_Y, PAR_TOP);
  }
  // --- west face (facade 4, courtyard): same rhythm mirrored (Esri oblique shows window columns; UNVERIFIED detail)
  {
    const a = P(0, -SD), b = P(SL, -SD), wingU = 40.1;
    const cols = rhythm(SL - 7.2 - 3 * 10.47, 10.47, 4);
    const F = kit.frame(a, b);
    let y = 0;
    T_FL.forEach((fh, fi) => {
      const holes = cols.map((c) => [c.x - c.w / 2, c.x + c.w / 2, y + 0.8, y + (fi ? 2.85 : 3.0), c]);
      const uEnd = y < WING_PAR - 0.1 ? wingU : SL;
      if (y < WING_PAR - 0.1 && y + fh > WING_PAR) { // floor straddling the wing roof: split
        kit.wallWithHoles(F, wallT, 0, wingU, y, y + fh, holes);
        kit.quad(F, wallT, 'n', wingU, SL, WING_PAR, y + fh, 0, 0);
      } else kit.wallWithHoles(F, wallT, 0, uEnd, y, y + fh, holes);
      for (const h of holes) win(F, wallT, h[0], h[1], h[2], h[3], h[4], R() < 0.35);
      y += fh;
    });
    parapet(a, b, wallT, ROOF_Y, PAR_TOP);
  }
  // --- south return east of the core (dark full-height glazed strip; Mapillary 2402814076789881)
  {
    const sa = P(SL, -SLOT_D), sb = P(SL - SLOT_W, -SLOT_D);
    kit.facade(sa, sb, {
      wall: { color: GLASS, material: 'glass' }, window: { type: 'curtain', glass: GLASS }, floor_heights: T_FL,
      curtain: { module_w: SLOT_W, mullion_w: 0.06, transom_h: [], frame: FRAME, spandrel: '#2b3034', spandrel_h: 0.3 }, lit: 0.5,
    }, { y0: 0, y1: ROOF_Y });
    plain(sb, P(SL - SLOT_W, 0), wallT, 0, PAR_TOP);                      // north reveal of the slot (faces south)
    plain(P(SL, -4.3), sa, wallT, 0, PAR_TOP);                            // white return south of the slot
    parapet(sa, sb, wallT, ROOF_Y, PAR_TOP);
    // white strips above the wing between the strip and the core, and west of the core
    plain(P(SL, CORE.v1), P(SL, -4.3), wallT, WING_PAR, PAR_TOP);
    plain(P(SL, -SD), P(SL, CORE.v0), wallT, WING_PAR, ROOF_Y);
    parapet(P(SL, -SD), P(SL, CORE.v0), wallT, ROOF_Y, PAR_TOP);
  }
  // roof of the slab
  B.flat([P(0, 0), P(0, -SD), P(SL, -SD), P(SL, -SLOT_D), P(SL - SLOT_W, -SLOT_D), P(SL - SLOT_W, 0)], ROOF_Y, 'willisRoof');
  // rooftop items (Esri / BPDA 32-33 m: small vents + hatch near the core)
  B.roofUnits([
    [...P(12, -8), 2.0, 1.4, 1.0, Math.atan2(TU[0], TU[1])],
    [...P(25, -9), 1.2, 1.2, 0.8, Math.atan2(TU[0], TU[1])],
    [...P(33, -6), 1.6, 2.4, 1.2, Math.atan2(TU[0], TU[1])],
    [...P(6, -4), 0.8, 0.8, 0.7, 0],
  ], ROOF_Y, 'mech');

  // ============================================================== core (stair / elevator tower above the wing & slab)
  {
    const c = [P(CORE.u1, CORE.v1), P(CORE.u0, CORE.v1), P(CORE.u0, CORE.v0), P(CORE.u1, CORE.v0)];
    // east (above wing roof), south, west: from the wing roof; north: from the slab roof
    plain(P(CORE.u1, CORE.v1), P(SL, CORE.v1), wallT, WING_PAR, CORE_TOP - 0.6);
    plain(P(SL, CORE.v1), P(CORE.u0, CORE.v1), wallT, ROOF_Y, CORE_TOP - 0.6);
    plain(P(CORE.u1, CORE.v0), P(CORE.u1, CORE.v1), wallT, WING_PAR, CORE_TOP - 0.6);
    plain(P(SL, CORE.v0), P(CORE.u1, CORE.v0), wallT, WING_PAR, CORE_TOP - 0.6);
    plain(P(CORE.u0, CORE.v0), P(SL, CORE.v0), wallT, ROOF_Y, CORE_TOP - 0.6);
    plain(P(CORE.u0, CORE.v1), P(CORE.u0, CORE.v0), wallT, ROOF_Y, CORE_TOP - 0.6);
    for (let i = 0; i < 4; i++) parapet(c[i], c[(i + 1) % 4], wallT, CORE_TOP - 0.6, CORE_TOP);
    B.flat(c, CORE_TOP - 0.6, 'willisRoof');
    const m = P((CORE.u0 + CORE.u1) / 2, (CORE.v0 + CORE.v1) / 2);
    B.roofUnits([[m[0], m[1], 1.6, 1.6, 0.9, Math.atan2(TU[0], TU[1])]], CORE_TOP - 0.6, 'mech');
    B.cyl(0.05, 0.05, 3.0, m[0] + 1.2, CORE_TOP - 0.6, m[1], 6, 'mech');   // antenna mast (Esri)
    ctx.colliders.addPolygon(c, 0, CORE_TOP);
  }

  // ============================================================== wing (4 storeys)
  {
    const cop = frameB;
    // south face (facade 0): narrow/wide rhythm, pitch 9.5 m from the west end (Esri oblique); service door at east end
    {
      const cols = rhythm(8.7, 9.5, 4, WNARROW, WWIDE);
      const ground = cols.filter((c) => c.x < 36);
      const DOOR = { x0: 38.0, x1: 39.2, y0: 0, y1: 2.4 };
      const { F } = punched(W_SW, W_SE, wallW, 0, W_FL, (fi) => (fi ? cols : ground).map((c) => ({ ...c, sill: 0.8, head: 2.8 })), { holes: [DOOR] });
      kit.quad(F, wallW, 'r', DOOR.x0 - 0.001, DOOR.x0, 0, DOOR.y1, -0.15, 0);
      kit.quad(F, wallW, 'l', DOOR.x1, DOOR.x1 + 0.001, 0, DOOR.y1, -0.15, 0);
      kit.quad(F, wallW, 'd', DOOR.x0, DOOR.x1, DOOR.y1, DOOR.y1 + 0.001, -0.15, 0);
      kit.quad(F, frameB, 'n', DOOR.x0, DOOR.x1, 0, DOOR.y1, -0.15, -0.15);
      const p = F.L((DOOR.x0 + DOOR.x1) / 2, 0, 0.12);
      B.box(0.18, 0.05, 0.18, p[0], DOOR.y1 + 0.35, p[2], 0, 'lamp');   // downlight over the door (Mapillary 4682041575364111)
      parapet(W_SW, W_SE, wallW, WING_TOP, WING_PAR, cop);
    }
    // east end (facade 1): one column of 2x2 windows, 3.6 m from the south corner (Mapillary 2402814076789881 / 508321317020342)
    punched(W_SE, W_NE, wallW, 0, W_FL, () => [{ ...WNARROW, x: 3.6, sill: 0.8, head: 2.8 }]);
    parapet(W_SE, W_NE, wallW, WING_TOP, WING_PAR, cop);
    // short return between the wing's east end and the dark strip (OSM jog)
    plain(W_NE, P(SL, -4.3), wallW, 0, WING_PAR);
    // north face (facade 5, courtyard; UNVERIFIED): same rhythm
    {
      const L = Math.hypot(W_NW[0] - W_N[0], W_NW[1] - W_N[1]);
      const cols = rhythm(L - 8.7 - 2 * 9.5, 9.5, 3, WNARROW, WWIDE).map((c) => ({ ...c, sill: 0.8, head: 2.8 }));
      punched(W_N, W_NW, wallW, 0, W_FL, () => cols);
      parapet(W_N, W_NW, wallW, WING_TOP, WING_PAR, cop);
    }
    // west end (facade 6, UNVERIFIED): single column like the east end
    {
      const L = Math.hypot(W_SW[0] - W_NW[0], W_SW[1] - W_NW[1]);
      punched(W_NW, W_SW, wallW, 0, W_FL, () => [{ ...WNARROW, x: L / 2, sill: 0.8, head: 2.8 }]);
      parapet(W_NW, W_SW, wallW, WING_TOP, WING_PAR, cop);
    }
    // parapet where the wing roof meets the slab's west face is the slab wall itself; roof
    const roof = [W_SW, W_SE, W_NE, P(SL, -4.3), P(SL, -SD), W_N, W_NW];
    B.flat(roof, WING_TOP, 'willisRoof');
    B.roofUnits([
      [-190.0, 219.0, 1.4, 1.0, 0.8, 0.49], [-180.5, 214.5, 1.0, 1.0, 0.7, 0.49], [-197.5, 222.0, 2.2, 1.4, 1.0, 0.49],
      [-170.5, 207.5, 1.2, 1.2, 0.8, 0.49],
    ], WING_TOP, 'mech');
    ctx.colliders.addPolygon([W_SW, W_SE, W_NE, P(SL, -4.3), P(SL, -SD), W_N, W_NW], 0, WING_PAR);
  }
  ctx.colliders.addPolygon([P(0, 0), P(0, -SD), P(SL, -SD), P(SL, -SLOT_D), P(SL - SLOT_W, -SLOT_D), P(SL - SLOT_W, 0)], 0, PAR_TOP);

  const km = kit.flush();
  const r = B.flush();
  let tris = r.tris;
  for (const m of km) tris += m.geometry.attributes.position.count / 3;
  const outline = [P(0, 0), P(SL - SLOT_W, 0), P(SL - SLOT_W, -SLOT_D), P(SL, -SLOT_D), P(SL, -4.3), W_NE, W_SE, W_SW, W_NW, W_N, P(SL - 4.75, -SD), P(0, -SD)];
  K.label({ name: 'Willis Hall', zh: '威利斯楼', poly: outline, teleport: { x: -143.0, z: 162.0, yaw: 118 } });
  console.log('[b/westvillage/willis-hall]', 'draw calls', km.length + r.drawCalls, '(kit', km.length, '+ B', r.drawCalls + ')', 'tris', Math.round(tris));
}
