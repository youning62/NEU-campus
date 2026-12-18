// Asa S. Knowles Center (Northeastern University School of Law, 416 Huntington Ave) — round-2 1:1 module.
// Spec & measurements: research/buildings/knowles-center/spec.md (+ facade-*.json).
// Massing: OSM w29738909 (38.9 x 28.5 m box) + BPDA BOS-S1RE7-6TTWU-OKXMW: main roof 19.2 m, parapet 19.8 m,
//   set-back rooftop penthouse 22.4-23.0 m (BPDA quad), exhaust stack to ~23.9 m (visible above the parapet in photos).
// Facades (Commons "Northeastern University School of Law" 2025 frontal photo of the Huntington face, Mapillary 2026-11
// panoramas of Huntington + Forsyth faces, Esri oblique for the south face): re-clad light grey mottled glazed brick;
// full-height brick piers (~1.0 m) between narrow recessed window strips (0.91 m) at a 1.95 m pitch, corner piers 1.11 m,
// a continuous 3 m brick band on top. Each strip alternates dark vision glass / light (shaded) panels ~2.1 m tall, with a
// clear transom at the top. 4 storeys inside (slabs ~4.0 / 7.6 / 11.8 / 15.8 m).
//   N (Huntington): 8 strips | 6.0 m central curtain-wall entrance bay ("ASA S. KNOWLES CENTER", seal, "SCHOOL OF LAW") | 8 strips
//   E (Forsyth):    14 strips, projecting limestone portal "ETHEL & REUBEN GRYZMISH HALL" on strip 7, granite steps
//   S (courtyard):  8 | dark glazed central bay + low vestibule (Esri / BPDA 4.4 m) | 8   (UNVERIFIED detail)
//   W (towards Stearns): 14 strips (Mapillary f3_0 shows the north end only)
import { getKit, Kit, footprintEdges } from './_kit/index.js';

export const meta = {
  name: 'Knowles Center (School of Law)', zh: '诺尔斯中心（法学院）', region: 'westvillage',
  sources: [
    'commons:File:Northeastern University School of Law (54954548995).jpg',
    'mapillary:1174601941657862', 'mapillary:1638006488059310', 'mapillary:3232968613701946', 'mapillary:3012325099087497',
    'mapillary:4666575280285022', 'mapillary:1620918306717514', 'mapillary:1628392738610720', 'mapillary:1693015855803269',
    'bpda:BOS-S1RE7-6TTWU-OKXMW', 'bpda-ortho-2023', 'esri-world-imagery (reference only)',
  ],
};
export const replaces = ['w29738909'];

// ---------------------------------------------------------------- measured constants
const BRICK = '#efede9';     // light grey glazed brick (neutralised from shade samples #9ba9c6 (blue cast) / #6e7275 overcast)
const TRIM = '#d6d5cf';      // limestone portal, white curtain-wall bands, coping
const GLASS = '#1f262c';     // vision glass: near-black (private material; facadeKit's day emissive washed it out) - lead r1
const BAYGLASS = '#3e5566';  // entrance curtain bay: darker reflective blue-grey glass (lead r1)
const GRANITE = '#8a8780';   // steps, landings, portal plinth, strip base panels
const PANEL = '#e6e8ea';     // light (shaded / frosted) panels of the window strips
const FRAME = '#3a3e43';     // dark window frames, railings
const Y_HEAD = 16.8, ROOF = 19.2, TOP = 19.8, SILL = 0.6, R = 0.38;   // strip head, roof, parapet top, strip sill, recess
const BANDS_N = [[SILL, 3.2, 'g'], [3.2, 4.9, 'p'], [4.9, 7.0, 'g'], [7.0, 9.1, 'p'], [9.1, 11.1, 'g'], [11.1, 13.3, 'p'], [13.3, 15.35, 'g'], [15.35, Y_HEAD, 't']];   // Huntington: taller ground lite
const BANDS = [[SILL, 2.8, 'g'], [2.8, 4.9, 'p'], [4.9, 7.0, 'g'], [7.0, 9.1, 'p'], [9.1, 11.1, 'g'], [11.1, 13.3, 'p'], [13.3, 15.35, 'g'], [15.35, Y_HEAD, 't']];
const CORNER = 1.11, WIN = 0.91, FLANK = 1.11;
const PENT = [[-154.2, 68.2], [-127.0, 53.7], [-120.5, 65.9], [-147.8, 80.4]], PENT_TOP = 22.6;

export async function build(ctx) {
  const K = getKit(ctx), B = K.builder('knowles-center');
  const kit = new Kit(ctx, { seed: 'knowles-center' });
  const fp = K.footprint('w29738909');
  const wallB = kit.bucket('wall', BRICK, 'brick');
  const trimB = kit.bucket('trim', TRIM, 'limestone');
  const frameB = kit.bucket('frame', FRAME);
  const panelB = kit.bucket('wall', PANEL, '');          // matte light panels (no metalness -> read clearly lighter)
  const graniteB = kit.bucket('trim', GRANITE, 'limestone');
  // private glass materials (B meshes): near-black strip glass, its night-lit twin, darker reflective bay glass
  K.mat('kcGlass', { color: GLASS, rough: 0.12, metal: 0.3, emissive: '#8aa0b4', dayGlow: 0.05, nightGlow: 0.0 });
  K.mat('kcGlassLit', { color: GLASS, rough: 0.12, metal: 0.3, emissive: '#ffd59c', dayGlow: 0.0, nightGlow: 1.0 });
  K.mat('kcBay', { color: BAYGLASS, rough: 0.08, metal: 0.15, emissive: '#ffd59c', dayGlow: 0.0, nightGlow: 0.7 });
  K.mat('kcRoof', { color: '#6f7173', rough: 0.95 });     // dark grey membrane (BPDA ortho) - lead r1
  const glassB = 'kcGlass', litB = 'kcGlassLit', bayB = 'kcBay';
  /** glass quad in facade frame F at depth w, into a private B material */
  const gq = (F, k, u0, u1, y0, y1, w) => {
    const o = F.L(0, 0, 0);
    B.wall({ a: [o[0], o[2]], tx: F.t[0], tz: F.t[1], nx: F.n[0], nz: F.n[1] }, u0, u1, y0, y1, k, w);
  };
  const rnd = K.rng(416);
  const ang = (F) => Math.atan2(F.n[0], F.n[1]);

  // facades by outward azimuth (footprintEdges merges the collinear OSM vertex on the south side)
  const E = footprintEdges(fp.p);
  const pick = (az) => E.reduce((b, e) => (Math.abs(((e.az - az + 540) % 360) - 180) < Math.abs(((b.az - az + 540) % 360) - 180) ? e : b));
  const eN = pick(332), eE = pick(63), eS = pick(152), eW = pick(243);

  /** one recessed window strip between piers (u0..u1), with alternating glass / light panels */
  function strip(F, u0, u1, yTop = Y_HEAD, skipBelow = 0, bands = BANDS) {
    kit.quad(F, wallB, 'r', u0 - 0.001, u0, 0, yTop, -R, 0);            // pier reveals
    kit.quad(F, wallB, 'l', u1, u1 + 0.001, 0, yTop, -R, 0);
    kit.quad(F, wallB, 'd', u0, u1, yTop, yTop + 0.001, -R, 0);          // underside of the top band
    if (skipBelow <= 0) {
      kit.fbox(F, graniteB, u0, u1, 0, SILL, -R, -R + 0.08, 'nu');        // granite sill / base panel
    }
    for (const [y0, y1, k] of bands) {
      if (y1 <= skipBelow) continue;
      const ya = Math.max(y0, skipBelow);
      const bk = k === 'p' ? panelB : (rnd() < (k === 't' ? 0.5 : 0.38) ? litB : glassB);
      if (k === 'p') kit.quad(F, bk, 'n', u0, u1, ya, y1, -R, -R); else gq(F, bk, u0, u1, ya, y1, -R);
      if (y0 >= skipBelow) kit.fbox(F, frameB, u0, u1, y0 - 0.03, y0 + 0.03, -R, -R + 0.05, 'nud');
    }
    kit.fbox(F, frameB, u0, u0 + 0.05, Math.max(SILL, skipBelow), yTop, -R, -R + 0.05, 'nr');
    kit.fbox(F, frameB, u1 - 0.05, u1, Math.max(SILL, skipBelow), yTop, -R, -R + 0.05, 'nl');
  }
  /** pier facade: strips at the given centres; piers = flush brick everywhere else; top band + parapet + coping.
   *  gaps: [[u0,u1]] ranges left open (curtain bays) - handled by caller. */
  function pierFacade(F, centres, gaps = [], opts = {}) {
    const holes = centres.map((c) => [c - WIN / 2, c + WIN / 2]).concat(gaps).sort((a, b) => a[0] - b[0]);
    let u = 0;
    for (const [a, b] of holes) { if (a > u) kit.quad(F, wallB, 'n', u, a, 0, Y_HEAD, 0, 0); u = b; }
    if (u < F.len) kit.quad(F, wallB, 'n', u, F.len, 0, Y_HEAD, 0, 0);
    kit.quad(F, wallB, 'n', 0, F.len, Y_HEAD, TOP, 0, 0);                 // top band
    kit.fbox(F, wallB, 0, F.len, ROOF, TOP, -0.3, 0, 'su');                // parapet inner face
    kit.fbox(F, trimB, -0.03, F.len + 0.03, TOP, TOP + 0.08, -0.34, 0.04, 'nud'); // metal coping
    for (const c of centres) strip(F, c - WIN / 2, c + WIN / 2, Y_HEAD, opts.skip?.(c) || 0, opts.bands);
  }
  /** strip centres: n strips from u0 at pitch p (first strip starts after the corner pier) */
  const run = (uStart, n, pier) => Array.from({ length: n }, (_, k) => uStart + WIN / 2 + k * (WIN + pier));

  // ============================================================== N — Huntington Ave (main facade)
  {
    const F = kit.frame(eN.a, eN.b), L = F.len;
    const G = 5.97, gu0 = (L - G) / 2, gu1 = gu0 + G;
    const pier = (gu0 - CORNER - FLANK - 8 * WIN) / 7;
    const left = run(CORNER, 8, pier), right = left.map((c) => L - c);
    pierFacade(F, left.concat(right), [[gu0, gu1]], { bands: BANDS_N });
    // curtain-wall entrance bay: recessed side lights, slightly projecting central 4-pane section with white bands
    const cu0 = gu0 + 1.1, cu1 = gu1 - 1.1, wc = -0.12, ws = -0.55;
    kit.quad(F, wallB, 'r', gu0 - 0.001, gu0, 0, Y_HEAD, ws, 0);
    kit.quad(F, wallB, 'l', gu1, gu1 + 0.001, 0, Y_HEAD, ws, 0);
    kit.quad(F, wallB, 'd', gu0, gu1, Y_HEAD, Y_HEAD + 0.001, ws, 0);
    const lvl = [0.6, 2.95, 3.6, 4.3, 5.0, 6.4, 7.3, 7.85, 9.0, 10.3, 11.5, 12.1, 13.0, 14.4, 15.6, 16.3, Y_HEAD];
    for (const [a, b] of [[gu0, cu0], [cu1, gu1]]) {                       // side lights
      gq(F, bayB, a, b, 0.6, Y_HEAD, ws);
      for (const y of lvl) kit.fbox(F, trimB, a, b, y - 0.03, y + 0.03, ws, ws + 0.06, 'nud');
      kit.fbox(F, trimB, a, a + 0.06, 0.6, Y_HEAD, ws, ws + 0.06, 'nlr'); kit.fbox(F, trimB, b - 0.06, b, 0.6, Y_HEAD, ws, ws + 0.06, 'nlr');
    }
    kit.fbox(F, trimB, gu0, gu1, 0, 0.6, ws, ws + 0.05, 'nu');
    // central section (glass + white frame)
    const bands = [[15.6, 16.3], [11.5, 12.1], [7.3, 7.85], [3.6, 4.3]];
    let yb = 0.6;
    const doorTop = 2.95;
    for (const [y0, y1] of bands.slice().reverse().concat([[Y_HEAD, Y_HEAD]])) {
      if (y0 > yb) gq(F, bayB, cu0, cu1, yb, y0, wc);
      if (y1 > y0) kit.fbox(F, trimB, cu0 - 0.08, cu1 + 0.08, y0, y1, wc, wc + 0.18, 'nlrud');
      yb = y1;
    }
    kit.fbox(F, trimB, cu0 - 0.12, cu0, 0.6, Y_HEAD, ws, wc + 0.18, 'nlr');   // white side frames of the centre section
    kit.fbox(F, trimB, cu1, cu1 + 0.12, 0.6, Y_HEAD, ws, wc + 0.18, 'nlr');
    // light mullion grid: 4 columns, a transom at every floor band plus narrower intermediate lites
    for (let k = 1; k < 4; k++) { const u = cu0 + ((cu1 - cu0) * k) / 4; kit.fbox(F, trimB, u - 0.05, u + 0.05, doorTop, Y_HEAD, wc, wc + 0.1, 'nlr'); }
    for (const y of [doorTop, 5.0, 6.4, 9.0, 10.3, 13.0, 14.4]) kit.fbox(F, trimB, cu0, cu1, y - 0.045, y + 0.045, wc, wc + 0.09, 'nud');
    // thin light fins framing the bay, slightly proud of the pier face
    for (const u of [gu0, gu1]) kit.fbox(F, trimB, u - 0.07, u + 0.07, 0.6, Y_HEAD, ws, 0.16, 'nlrud');
    // doors: pair in the middle + side lights (dark frames)
    const cm = (cu0 + cu1) / 2;
    for (const u of [cu0 + 0.05, cm - 0.9, cm, cm + 0.9, cu1 - 0.05]) kit.fbox(F, frameB, u - 0.05, u + 0.05, 0.6, doorTop, wc, wc + 0.08, 'nlr');
    kit.fbox(F, frameB, cm - 0.9, cm + 0.9, 2.45, 2.52, wc, wc + 0.08, 'nud');
    // seal ring (white) between the two sign bands
    { const rr = 0.95, yc = 5.95, N = 20;
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
        const u = cm + Math.cos((a0 + a1) / 2) * rr, y = yc + Math.sin((a0 + a1) / 2) * rr, s = 2 * rr * Math.sin(Math.PI / N) + 0.02;
        kit.fbox(F, trimB, u - s / 2, u + s / 2, y - s / 2, y + s / 2, wc, wc + 0.03, 'n');
      }
      kit.fbox(F, trimB, cm - 0.06, cm + 0.06, yc - 0.6, yc + 0.6, wc, wc + 0.03, 'n');   // pen nib / column of the seal
    }
    const sp = (u, y, off) => F.L(u, y, off);
    let p = sp(cm, 0, wc + 0.19);
    B.sign('ASA S. KNOWLES CENTER', { x: p[0], z: p[2], y: 7.38, h: 0.4, rotY: ang(F), style: 'black', off: 0.01 });
    B.sign('SCHOOL OF LAW', { x: p[0], z: p[2], y: 3.62, h: 0.42, rotY: ang(F), style: 'black', off: 0.01 });
    B.sign('NORTHEASTERN UNIVERSITY', { x: p[0], z: p[2], y: 4.05, h: 0.2, rotY: ang(F), style: 'black', off: 0.01 });
    // entrance landing + steps, ADA ramp along the facade to the east (Commons photo), black railings
    const lw0 = gu0 - 0.6, lw1 = gu1 + 0.6, LD = 2.6, H = 0.6;
    kit.fbox(F, graniteB, lw0, lw1, 0, H, 0, LD, 'nlru');
    walk(F, lw0, lw1, 0, LD, H);
    for (let s = 0; s < 3; s++) {
      const h = H - (s + 1) * 0.15, w0 = LD + s * 0.35;
      kit.fbox(F, graniteB, cu0 - 0.5, cu1 + 0.5, 0, h, w0, w0 + 0.35, 'nlru');
      walk(F, cu0 - 0.5, cu1 + 0.5, w0, w0 + 0.35, h);
    }
    const r0 = lw0 - 7.4;   // ramp (1:12) from the sidewalk up to the landing, along the wall
    ramp(F, r0, lw0, 0.6, 2.0, 0, H);
    for (const w of [2.05, 0.6]) rail(F, r0, lw0, w, 0, H);
    rail(F, lw0, cu0 - 0.5, LD, H, H); rail(F, cu1 + 0.5, lw1, LD, H, H);
    for (const u of [gu0 - 0.5, gu1 + 0.5]) { const q = F.L(u, 0, 0.12); B.box(0.2, 0.32, 0.16, q[0], 2.8, q[2], ang(F), 'lamp'); }
  }

  // ============================================================== E — Forsyth St (Gryzmish Hall entrance)
  {
    const F = kit.frame(eE.a, eE.b), L = F.len;
    const pier = (L - 2 * CORNER - 14 * WIN) / 13;
    const cs = run(CORNER, 14, pier);
    const c = cs[6], PW = 2.35, PH = 5.6, PD = 0.5, DW = 1.15, DH = 4.2;
    pierFacade(F, cs, [], { skip: (u) => (Math.abs(u - c) < 0.1 ? DH : 0) });
    // projecting limestone portal with recessed glass door, sign plate above the door
    kit.fbox(F, trimB, c - PW, c - DW, SILL, PH, 0, PD, 'nlru');
    kit.fbox(F, trimB, c + DW, c + PW, SILL, PH, 0, PD, 'nlru');
    kit.fbox(F, graniteB, c - PW - 0.03, c - DW, 0, SILL, 0, PD + 0.03, 'nlru');   // dark granite plinth of the portal
    kit.fbox(F, graniteB, c + DW, c + PW + 0.03, 0, SILL, 0, PD + 0.03, 'nlru');
    kit.fbox(F, trimB, c - DW, c + DW, DH, PH, 0, PD, 'nud');
    gq(F, litB, c - DW, c + DW, SILL, DH, 0.06);
    for (const u of [c - DW + 0.05, c, c + DW - 0.05]) kit.fbox(F, frameB, u - 0.05, u + 0.05, SILL, DH, 0.06, 0.14, 'nlr');
    kit.fbox(F, frameB, c - DW, c + DW, 2.75, 2.85, 0.06, 0.14, 'nud');
    kit.quad(F, graniteB, 'n', c - DW, c + DW, 0, SILL, 0.02, 0.02);
    let p = F.L(c, 0, PD);
    B.sign('ETHEL & REUBEN', { x: p[0], z: p[2], y: 5.0, h: 0.26, rotY: ang(F), style: 'serif', off: 0.01 });
    B.sign('GRYZMISH HALL', { x: p[0], z: p[2], y: 4.62, h: 0.3, rotY: ang(F), style: 'serif', off: 0.01 });
    const lp = F.L(c, 0, 0.3); B.box(0.3, 0.04, 0.3, lp[0], DH - 0.04, lp[2], ang(F), 'lamp');
    { const q = F.L(c, 0, PD / 2); ctx.colliders.addBox(q[0], q[2], 2 * PW, PD, ang(F), 0, PH); }
    // landing (0.6 m) + 4 granite steps, ~11 m wide (Mapillary 4666575280285022)
    const s0 = c - 5.5, s1 = c + 5.5, LD = 2.0, H = 0.6;
    kit.fbox(F, graniteB, s0, s1, 0, H, 0, LD, 'nlru'); walk(F, s0, s1, 0, LD, H);
    for (let s = 0; s < 3; s++) {
      const h = H - (s + 1) * 0.15, w0 = LD + s * 0.36;
      kit.fbox(F, graniteB, s0, s1, 0, h, w0, w0 + 0.36, 'nlru'); walk(F, s0, s1, w0, w0 + 0.36, h);
    }
    rail(F, s0 - 0.1, s0 - 0.1, 0, H, H, LD + 1.1);
  }

  // ============================================================== S — courtyard side (Esri oblique; detail UNVERIFIED)
  {
    const F = kit.frame(eS.a, eS.b), L = F.len;
    const G = 5.97, gu0 = (L - G) / 2, gu1 = gu0 + G;
    const pier = (gu0 - CORNER - FLANK - 8 * WIN) / 7;
    const left = run(CORNER, 8, pier), right = left.map((c) => L - c);
    pierFacade(F, left.concat(right), [[gu0, gu1]]);
    { const fl = [0, 4.0, 7.6, 11.8, 15.8, Y_HEAD], nm = 4, mw = G / nm;   // dark glazed bay, 1.5 m modules
      for (let i = 0; i < fl.length - 1; i++) for (let k = 0; k < nm; k++) gq(F, rnd() < 0.4 ? litB : glassB, gu0 + k * mw, gu0 + (k + 1) * mw, fl[i], fl[i + 1], -0.4);
      for (const y of fl) kit.fbox(F, frameB, gu0, gu1, y - 0.05, y + 0.05, -0.4, -0.32, 'nud');
      for (let k = 0; k <= nm; k++) kit.fbox(F, frameB, gu0 + k * mw - 0.04, gu0 + k * mw + 0.04, 0, Y_HEAD, -0.4, -0.3, 'nlr'); }
    kit.quad(F, wallB, 'r', gu0 - 0.001, gu0, 0, Y_HEAD, -0.4, 0);
    kit.quad(F, wallB, 'l', gu1, gu1 + 0.001, 0, Y_HEAD, -0.4, 0);
    kit.quad(F, wallB, 'd', gu0, gu1, Y_HEAD, Y_HEAD + 0.001, -0.4, 0);
    // low vestibule (BPDA 4.4 m level south of the bay): brick sides, glazed front, flat roof
    const vu0 = gu0 + 0.2, vu1 = gu1 - 0.2, VD = 4.2, VH = 4.4;
    const Fv = kit.frame(F.L(vu0, 0, VD).filter((_, i) => i !== 1), F.L(vu1, 0, VD).filter((_, i) => i !== 1));
    gq(Fv, litB, 0.3, Fv.len - 0.3, 0, 3.2, 0);
    kit.quad(Fv, wallB, 'n', 0, 0.3, 0, VH, 0, 0); kit.quad(Fv, wallB, 'n', Fv.len - 0.3, Fv.len, 0, VH, 0, 0);
    kit.quad(Fv, wallB, 'n', 0.3, Fv.len - 0.3, 3.2, VH, 0, 0);
    for (const u of [0.3, Fv.len / 2 - 0.9, Fv.len / 2, Fv.len / 2 + 0.9, Fv.len - 0.3]) kit.fbox(Fv, frameB, u - 0.05, u + 0.05, 0, 3.2, 0, 0.06, 'nlr');
    kit.fbox(Fv, trimB, -0.05, Fv.len + 0.05, VH, VH + 0.1, -VD, 0.05, 'nud');
    kit.fbox(F, wallB, vu0, vu0 + 0.001, 0, VH, 0, VD, 'l'); kit.fbox(F, wallB, vu1 - 0.001, vu1, 0, VH, 0, VD, 'r');
    B.flat([F.L(vu0, 0, 0), F.L(vu1, 0, 0), F.L(vu1, 0, VD), F.L(vu0, 0, VD)].map((q) => [q[0], q[2]]), VH + 0.001, 'kcRoof');
    const lp = Fv.L(Fv.len / 2, 0, 0.6); B.box(0.3, 0.04, 0.3, lp[0], 3.4, lp[2], 0, 'lamp');
    ctx.colliders.addPolygon([F.L(vu0, 0, 0), F.L(vu1, 0, 0), F.L(vu1, 0, VD), F.L(vu0, 0, VD)].map((q) => [q[0], q[2]]), 0, VH);
  }

  // ============================================================== W — towards Stearns Center
  {
    const F = kit.frame(eW.a, eW.b), L = F.len;
    const pier = (L - 2 * CORNER - 14 * WIN) / 13;
    pierFacade(F, run(CORNER, 14, pier));
  }

  // ============================================================== roof, penthouse, exhaust stack
  B.flat(fp.p, ROOF, 'kcRoof');
  {
    const P = K.orientCW(PENT);
    // walls as a prism (mech grey metal panels) + white roof
    B.prism(P, ROOF, PENT_TOP, 'mech', 'kcRoof');
    B.band(P, PENT_TOP - 0.15, PENT_TOP + 0.05, 'mech', 0.05);
    // exhaust fan stack on the BPDA 23.9 m square near the north edge (visible in the Commons photo above the parapet)
    B.cyl(0.8, 0.8, 1.3, -139.6, PENT_TOP, 62.9, 16, 'mech');
    B.cyl(0.55, 0.8, 0.3, -139.6, PENT_TOP + 1.3, 62.9, 16, 'mech');
    B.roofUnits([[-134.7, 70.2, 2.2, 1.8, 1.1, 0.49], [-129.0, 62.0, 1.4, 1.4, 0.6, 0.49], [-145.0, 72.5, 1.2, 1.2, 0.5, 0.49]], PENT_TOP, 'mech');
    B.roofUnits([[-118.8, 59.0, 0.9, 0.9, 0.7, 0.49], [-155.5, 76.0, 0.9, 0.9, 0.7, 0.49]], ROOF, 'mech');   // roof hatches / vents (Esri)
  }
  ctx.colliders.addPolygon(fp.p, 0, TOP);

  const km = kit.flush();
  const r = B.flush();
  let tris = r.tris;
  for (const m of km) tris += m.geometry.attributes.position.count / 3;
  K.label({ name: 'Knowles Center (School of Law)', zh: '诺尔斯中心（法学院）', poly: fp.p, teleport: { x: -160.5, z: 22.5, yaw: 208 } });
  ctx.labels.add({ name: 'School of Law Library', zh: '法学院图书馆', x: -135, z: 61, kind: 'shop', radius: 14 });
  console.log('[b/westvillage/knowles-center]', 'draw calls', km.length + r.drawCalls, '(kit', km.length, '+ B', r.drawCalls + ')', 'tris', Math.round(tris));

  // ---- helpers (closures over ctx / kit / B)
  function xz(q) { return [q[0], 0, q[2]]; }
  function walk(F, u0, u1, w0, w1, y) {
    ctx.walkable.addFlat([F.L(u0, 0, w0), F.L(u1, 0, w0), F.L(u1, 0, w1), F.L(u0, 0, w1)].map((q) => [q[0], q[2]]), y);
  }
  function ramp(F, u0, u1, w0, w1, y0, y1) {
    const q = [F.L(u0, 0, w0), F.L(u1, 0, w0), F.L(u1, 0, w1), F.L(u0, 0, w1)].map((v) => [v[0], v[2]]);
    const t = F.t, a = F.L(u0, 0, 0);
    const fy = (x, z) => y0 + (y1 - y0) * Math.min(1, Math.max(0, (((x - a[0]) * t[0] + (z - a[2]) * t[1]) - u0) / (u1 - u0)));
    ctx.walkable.addFn(q, fy);
    // sloped slab as thin boxes (8 steps of the slope, visually a ramp)
    const n = 8;
    for (let i = 0; i < n; i++) {
      const ua = u0 + ((u1 - u0) * i) / n, ub = u0 + ((u1 - u0) * (i + 1)) / n, h = y0 + ((y1 - y0) * (i + 1)) / n;
      kit.fbox(F, graniteB, ua, ub, 0, h, w0, w1, 'nlru');
    }
  }
  /** black railing along the facade at distance w (from u0 to u1, top 1.0 m above the slope y0..y1); len>0: perpendicular */
  function rail(F, u0, u1, w, y0, y1, len = 0) {
    if (len) { kit.fbox(F, frameB, u0 - 0.03, u0 + 0.03, y0 + 0.95, y0 + 1.0, w, w + len, 'nlrud'); return; }
    const n = Math.max(1, Math.round((u1 - u0) / 1.5));
    for (let i = 0; i < n; i++) {
      const ua = u0 + ((u1 - u0) * i) / n, ub = u0 + ((u1 - u0) * (i + 1)) / n, ya = y0 + ((y1 - y0) * i) / n;
      kit.fbox(F, frameB, ua, ub, ya + 0.95, ya + 1.0, w - 0.025, w + 0.025, 'nud');
      kit.fbox(F, frameB, ua - 0.025, ua + 0.025, ya, ya + 0.95, w - 0.025, w + 0.025, 'nlr');
    }
  }
}
