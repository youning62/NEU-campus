// East Village (Northeastern University residence hall), 291 St Botolph St, 2008 — 17 storeys, ~61.5 m (BPDA).
// Verified against Mapillary (the brief's "brick + glass" is wrong): the slab is clad in apricot/tan precast panels
// (one horizontal joint per floor) with white-framed windows set in recessed slots over striated orange spandrel panels,
// staggered half a bay on alternate floors. Glass parts (OSM "silver"): the SW entry bay on St Botolph (facade 3,
// set back 4 m, with the white "Northeastern University" fin sign and a flat canopy on a round column) and the north
// spine facing the YMCA (light grey-blue curtain wall with opaque light panels), which rises to 65.5 m above the
// tan roof. Ground floor on St Botolph: tall aluminium storefronts between tan piers, and at the east end a deep
// arcade with granite-clad piers and a small guard booth. Mechanical penthouse from BPDA (66-68 m).
// Research: research/buildings/east-village/ (spec.md, spec.json, compare-*.png).
import { eastKit, edgeFrame, P3, cw, yawTo, getBpdaRaw, holedWall } from './_kit/index.js';
import { canvasTexture, rng, pointInPoly } from '../../../core/util.js';

export const meta = {
  name: 'East Village (NEU)', zh: '东北大学东村宿舍', region: 'east',
  sources: [
    'mapillary:520159972730081', 'mapillary:290048652659298', 'mapillary:770402320513456', 'mapillary:478281833288438',
    'mapillary:1629667670566254', 'mapillary:1177120214880957', 'mapillary:1631836767910992', 'mapillary:303449668023356',
    'bpda:BOS-CWR9H-W8FN1-BJQSM', 'bpda:BOS-WL0TT-K7KFZ-BQVWQ',
  ],
};
export const replaces = ['w485216231', 'w694623408', 'w694623409', 'w694623410', 'w694623411'];

// ---- measured layout (metres) ----
const G = 6.4;          // ground storey (storefronts / arcade)
const FH = 3.35;        // typical floor
const NUP = 16;         // floors 2..17
const TOP = 61.5;       // tan parapet top (BPDA 61.5-62)
const SPINE = 65.5;     // glass north spine (BPDA 65.5)
const BAY = 3.0, WW = 1.5, WIN_Y0 = 1.15, WIN_H = 2.05, SP_H = 1.1, REC = 0.22; // stacked columns: spandrel + window per floor
const C = {
  wall: '#e8ae73', spand: '#b9814c', frame: '#f1f0ea', base: '#3b3f3e', granite: '#8b8e8f', cream: '#efe1c4',
  coping: '#d8cdb8', white: '#eceeee', alu: '#c9ccce', soffit: '#dfe2e3', red: '#b5162b', booth: '#e2c79a',
};

function makeMaterials(K) {
  const THREE = K.THREE;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
  if (!K.M.evPanel) {
    // tan precast: one tile = BAY x FH, horizontal joint at the tile bottom (aligned to floor lines via offset)
    const r = rng(8101);
    const t = canvasTexture(256, 256, (g, w, h) => {
      g.fillStyle = C.wall; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.06)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
      g.fillStyle = 'rgba(90,60,30,0.55)'; g.fillRect(0, h - 3, w, 3);              // floor joint
      g.fillStyle = 'rgba(255,240,215,0.35)'; g.fillRect(0, h - 5, w, 2);
      g.fillStyle = 'rgba(90,60,30,0.28)'; g.fillRect(w / 2 - 1, 0, 2, h);           // faint vertical joint
    }, { repeat: [1 / BAY, 1 / FH] });
    t.offset.set(0, -G / FH);
    K.addMaterial('evPanel', std({ map: t, roughness: 0.8 }));
    // striated spandrel (horizontal ribs, 5 cm)
    const s = canvasTexture(64, 64, (g, w, h) => {
      g.fillStyle = C.spand; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(70,35,10,0.45)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(255,220,170,0.25)'; g.fillRect(0, y + 2, w, 1); }
    }, { repeat: [1 / 0.4, 1 / 0.4] });
    K.addMaterial('evSpand', std({ map: s, roughness: 0.7 }));
    // windows: 4x4 atlas of white-framed 2-column windows with low transom; night variants lit / dark
    const rw = rng(8102);
    const winDraw = (night) => (g, w, h) => {
      const cw_ = w / 4, ch = h / 4;
      for (let k = 0; k < 16; k++) {
        const x = (k % 4) * cw_, y = Math.floor(k / 4) * ch, on = rw() < 0.55, f = 0.85 + rw() * 0.3;
        if (night) g.fillStyle = on ? `rgb(${(246 * f) | 0},${(212 * f) | 0},${(150 * f) | 0})` : '#05070a';
        else { const gr = g.createLinearGradient(x, y, x + cw_ * 0.6, y + ch); gr.addColorStop(0, '#c9dcea'); gr.addColorStop(0.45, '#8fb0c8'); gr.addColorStop(1, '#5f7f97'); g.fillStyle = gr; }
        g.fillRect(x, y, cw_, ch);
        if (!night && rw() < 0.5) { g.fillStyle = 'rgba(235,232,222,0.55)'; g.fillRect(x, y, cw_, ch * (0.1 + rw() * 0.3)); } // blinds
        g.fillStyle = night ? '#2a2a28' : C.frame;
        const fw = cw_ * 0.07;
        g.fillRect(x, y, cw_, fw); g.fillRect(x, y + ch - fw, cw_, fw); g.fillRect(x, y, fw, ch); g.fillRect(x + cw_ - fw, y, fw, ch);
        g.fillRect(x + cw_ / 2 - fw / 2, y, fw, ch);            // centre mullion
        g.fillRect(x, y + ch * 0.7, cw_, fw * 0.9);            // low transom
      }
    };
    const wm = canvasTexture(512, 512, winDraw(false)), we = canvasTexture(128, 128, winDraw(true));
    K.addMaterial('evWin', std({ map: wm, emissive: 0xffffff, emissiveMap: we, emissiveIntensity: 0, roughness: 0.15, metalness: 0.35 }), { night: 0.9, shadow: true });
    // curtain wall: tile 6 m x 2 floors; vision glass + opaque light panels, silver mullions
    const rc = rng(8103);
    const cells = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) cells.push({ op: rc() < 0.5, on: rc() < 0.5, f: 0.9 + rc() * 0.2 });
    const cDraw = (night) => (g, w, h) => {
      g.fillStyle = night ? '#1a1c1e' : '#d3d7d9'; g.fillRect(0, 0, w, h);
      const cw_ = w / 4, ch = h / 4;
      cells.forEach((c, k) => {
        const x = (k % 4) * cw_, y = Math.floor(k / 4) * ch;
        if (night) g.fillStyle = c.op ? '#0c0d0e' : (c.on ? '#e9cf9c' : '#0a0c10');
        else if (c.op) g.fillStyle = `rgb(${(206 * c.f) | 0},${(212 * c.f) | 0},${(215 * c.f) | 0})`;
        else { const gr = g.createLinearGradient(x, y, x + cw_, y + ch); gr.addColorStop(0, '#c8d5dd'); gr.addColorStop(1, '#93a7b4'); g.fillStyle = gr; }
        g.fillRect(x + 3, y + 3, cw_ - 6, ch - 6);
      });
    };
    const cm = canvasTexture(512, 512, cDraw(false), { repeat: [1 / 6, 1 / (2 * FH)] });
    const ce = canvasTexture(128, 128, cDraw(true), { repeat: [1 / 6, 1 / (2 * FH)] });
    cm.offset.set(0, -G / (2 * FH)); ce.offset.copy(cm.offset);
    K.addMaterial('evCurtain', std({ map: cm, emissive: 0xffffff, emissiveMap: ce, emissiveIntensity: 0, roughness: 0.08, metalness: 0.55 }), { night: 0.8, shadow: true });
    // entry-bay glass: lighter blue, reflective (photo #81b0cd)
    const bm = canvasTexture(256, 256, (g, w, h) => {
      g.fillStyle = '#d7dde0'; g.fillRect(0, 0, w, h);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
        const gr = g.createLinearGradient(i * w / 2, j * h / 4, i * w / 2 + w / 2, j * h / 4 + h / 4);
        gr.addColorStop(0, '#a9cde3'); gr.addColorStop(1, '#6f9cba'); g.fillStyle = gr; g.fillRect(i * w / 2 + 3, j * h / 4 + 3, w / 2 - 6, h / 4 - 6);
      }
    }, { repeat: [1 / 3, 1 / (4 * FH)] });
    bm.offset.set(0, -G / (4 * FH));
    const be = canvasTexture(64, 64, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9c39a'; for (let j = 0; j < 4; j++) if (j % 2 === 0) g.fillRect(4, j * h / 4 + 3, w - 8, h / 4 - 6); }, { repeat: [1 / 3, 1 / (4 * FH)] });
    be.offset.copy(bm.offset);
    K.addMaterial('evBayGlass', std({ map: bm, emissive: 0xffffff, emissiveMap: be, emissiveIntensity: 0, roughness: 0.06, metalness: 0.6 }), { night: 0.9, shadow: false });
  }
}

export async function build(ctx) {
  const K = eastKit(ctx);
  makeMaterials(K);
  const B = K.builder();
  const P = (hex) => K.paint(hex);
  const ROOF = 'roofGravel', MECH = K.mat('metal', '#a7abad');

  const main = K.osm('w485216231');
  const mainPoly = main ? main.p : null;
  if (!mainPoly) return;
  const parts = [
    { id: 'w694623411', kind: 'tan', h: TOP },
    { id: 'w694623409', kind: 'tan', h: TOP },
    { id: 'w694623408', kind: 'bay', h: TOP },
    { id: 'w694623410', kind: 'spine', h: SPINE },
  ].map((p) => ({ ...p, poly: K.poly(p.id) })).filter((p) => p.poly);

  // distance from a point to the main outline
  const dOut = (x, z) => {
    let bd = Infinity; const n = mainPoly.length;
    for (let i = 0; i < n; i++) {
      const a = mainPoly[i], b = mainPoly[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
      bd = Math.min(bd, Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z));
    }
    return bd;
  };
  // St Botolph frame (facade 4) for placing the entrance features
  const F4 = edgeFrame([184.5, -58.4], [226.1, -81.7]);
  // BPDA check 2026-12-21: BPDA BOS-WL0TT (roof 61.6-61.8 m) has the entry bay 3.1 m behind the tan St Botolph face for its
  // full height (OSM: 4.1 m); it was brought flush (+4.2 m) here. Now +1.0 m from OSM = BPDA (front at d = -3.1).
  // Blender: .agent/bpda-core/scripts/ev_bay_setback.py moved the bay front / soffit / roof cap / west side wall.
  const BAYF = 1.0, BAYY = 5.6;

  // ------------------------------------------------------------------ helpers
  const floorY = (k) => G + k * FH;      // k = 0 -> floor 2
  const coping = (E, u0, u1, y) => K.pbox(B, P(C.coping), E, u0, u1, y - 0.12, y + 0.08, -0.05, 0.12);

  /** tan wall with stacked window slots (or 2 aligned columns for narrow end walls) */
  const tanFacade = (E, { ground = 'plain', cols = null, u0 = 0, u1 = E.L } = {}) => {
    const L = u1 - u0;
    // upper floors
    for (let k = 0; k < NUP; k++) {
      const yb = floorY(k), yt = k === NUP - 1 ? TOP : floorY(k + 1);
      const holes = [];
      let us = [];
      if (cols) us = cols.map((c) => u0 + c);
      else if (L >= 4.5) {
        const nb = Math.max(1, Math.floor((L - 1.2) / BAY)), first = u0 + (L - nb * BAY) / 2 + BAY / 2;
        for (let i = 0; i < nb; i++) { const u = first + i * BAY; if (u - WW / 2 > u0 + 0.5 && u + WW / 2 < u1 - 0.5) us.push(u); }
      }
      const topF = k === NUP - 1, wh = topF ? WIN_H + 0.55 : WIN_H;
      for (const u of us) {
        const cell = (Math.abs(Math.round(u * 7 + k * 3)) % 16);
        holes.push({ u0: u - WW / 2, u1: u + WW / 2, y0: yb + WIN_Y0 - SP_H, y1: yb + WIN_Y0 + wh, glass: 'evWin', cell });
      }
      holedWall(B, 'evPanel', E, 0, yb, yt, holes, { reveal: REC, revealMat: 'evPanel', u0, u1 });
      for (const h of holes) {
        // striated spandrel panel filling the lower part of the slot (in front of the glass plane)
        B.boxE('evSpand', E, h.u0, h.u1, h.y0, h.y0 + SP_H, -REC, -REC + 0.06, { bottom: false, ends: false });
        K.pbox(B, P(C.frame), E, h.u0 + 0.02, h.u1 - 0.02, h.y0 + SP_H, h.y0 + SP_H + 0.05, -REC, -REC + 0.08); // sill
      }
    }
    // cream strip between aligned columns (east end)
    if (cols && cols.length === 2) {
      const a = u0 + cols[0] + WW / 2 + 0.25, b = u0 + cols[1] - WW / 2 - 0.25;
      K.pbox(B, P(C.cream), E, a, b, G, TOP - 1.0, 0, 0.03, { bottom: false });
    }
    coping(E, u0, u1, TOP);
    // ground storey
    if (ground === 'plain') {
      const holes = [];
      if (L > 6) { const nb = Math.floor(L / 4.6); for (let i = 0; i < nb; i++) { const u = u0 + (L - nb * 4.6) / 2 + 2.3 + i * 4.6; holes.push({ u0: u - 0.9, u1: u + 0.9, y0: 1.2, y1: 4.4, glass: 'shopGlass', cell: -1 }); } }
      holedWall(B, 'evPanel', E, 0, 0.55, G, holes, { reveal: 0.18, revealMat: 'evPanel', u0, u1 });
      K.pbox(B, P(C.base), E, u0, u1, 0, 0.55, -0.02, 0.06, { bottom: false });
    }
  };

  /** glass curtain face with silver mullions/transoms */
  const curtainFace = (E, y0, y1, mat = 'evCurtain', mod = 1.5) => {
    const n = [E.nx, 0, E.nz];
    B.quad(mat, P3(E, 0, y0), P3(E, E.L, y0), P3(E, E.L, y1), P3(E, 0, y1), [0, y0], [E.L, y0], [E.L, y1], [0, y1], n);
    const nm = Math.round(E.L / mod);
    for (let i = 0; i <= nm; i++) { const u = (E.L * i) / nm; K.pbox(B, P(C.alu), E, u - 0.04, u + 0.04, y0, y1, 0, 0.09, { bottom: false }); }
    for (let y = Math.max(y0, G); y < y1 - 0.2; y += FH) K.pbox(B, P(C.alu), E, 0, E.L, y - 0.05, y + 0.05, 0, 0.08, { ends: false });
    K.pbox(B, P(C.alu), E, -0.05, E.L + 0.05, y1 - 0.5, y1, -0.05, 0.12);
  };

  // ------------------------------------------------------------------ walls per part
  for (const part of parts) {
    const p = part.poly, n = p.length;
    for (let i = 0; i < n; i++) {
      const a = p[i], b = p[(i + 1) % n];
      const E = edgeFrame(a, b);
      if (E.L < 0.3) continue;
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      const ext = dOut(mx, mz) < 0.08 && dOut(a[0], a[1]) < 0.08 && dOut(b[0], b[1]) < 0.08;
      if (!ext) {
        // interior edge: only the spine rises above its neighbours
        if (part.kind === 'spine') curtainFace(E, TOP - 0.6, SPINE);
        continue;
      }
      if (part.kind === 'spine') { curtainFace(E, 0.0, SPINE); K.pbox(B, P(C.base), E, 0, E.L, 0, 0.5, 0, 0.12, { bottom: false }); continue; }
      if (part.kind === 'bay') {
        if (Math.abs(E.tx - F4.tx) < 0.05 && Math.abs(E.tz - F4.tz) < 0.05) { curtainFace(E, 0.0, BAYY, 'evBayGlass', 1.5); continue; } // recessed lobby under the canopy
        const W = edgeFrame(a, [b[0] + F4.nx * BAYF, b[1] + F4.nz * BAYF]);
        curtainFace(W, 0.0, TOP, 'evBayGlass', 1.5); continue;
      }
      // tan
      const isF4 = Math.abs(E.tx - F4.tx) < 0.02 && Math.abs(E.tz - F4.tz) < 0.02 && E.L > 30;
      if (isF4) { tanFacade(E, { ground: 'none' }); stBotolphGround(E); continue; }
      if (E.L < 2.6) { B.boxE('evPanel', E, 0, E.L, 0, TOP, -0.01, 0, { top: false, bottom: false, ends: false }); coping(E, 0, E.L, TOP); continue; }
      if (E.L < 9.0 && E.L > 7.5) { tanFacade(E, { cols: [E.L / 2 - 1.75, E.L / 2 + 1.75] }); continue; }
      tanFacade(E);
    }
    // roofs
    const rh = part.h - (part.kind === 'tan' ? 0.7 : 0.4);
    B.flat(ROOF, cw(p), rh);
  }

  // ------------------------------------------------------------------ St Botolph ground floor: storefronts + east arcade
  function stBotolphGround(E) {
    const L = E.L;
    const ARC0 = 33.0, DEP = 4.4, CEIL = 5.4;
    // storefront zone: groups of 2 glass panels (3.1 m) between tan piers (1.5 m)
    let u = 0.6;
    const holes = [];
    while (u + 3.1 < ARC0 - 0.6) { holes.push({ u0: u, u1: u + 3.1, y0: 0.5, y1: 4.95, glass: 'shopGlass', cell: -1 }); u += 4.6; }
    holedWall(B, 'evPanel', E, 0, 0, G, holes, { reveal: 0.25, revealMat: 'evPanel', u0: 0, u1: ARC0 });
    for (const h of holes) {
      for (const m of [h.u0, (h.u0 + h.u1) / 2, h.u1]) K.pbox(B, P(C.alu), E, m - 0.05, m + 0.05, h.y0, h.y1, -0.25, -0.17);
      for (const y of [h.y0, 3.95, h.y1 - 0.06]) K.pbox(B, P(C.alu), E, h.u0, h.u1, y, y + 0.08, -0.25, -0.17);
    }
    K.pbox(B, P(C.base), E, 0, ARC0, 0, 0.5, -0.02, 0.06, { bottom: false });
    // band above the ground storey
    K.pbox(B, P('#d4a670'), E, -0.02, L + 0.02, G - 0.3, G, 0, 0.1);
    // arcade (photos f4_0_*): upper floors overhang a deep arcade on large square granite/concrete piers (1.2 m), storefront set back
    const PW = 1.2, piersU = [38.4, 43.4];
    B.boxE('evPanel', E, ARC0, ARC0 + PW, 0.5, CEIL, -DEP, 0, { bottom: false, top: false });          // west end pier/wall
    B.boxE('evPanel', E, L - 1.5, L, 0.5, CEIL, -DEP, 0, { bottom: false, top: false });                // corner pier (tan)
    for (const [p, q] of [[ARC0, ARC0 + PW], [L - 1.5, L]]) K.pbox(B, P(C.base), E, p - 0.02, q + 0.02, 0, 0.5, -DEP, 0.06, { bottom: false });
    for (const uc of piersU) {
      K.pbox(B, P(C.granite), E, uc - PW / 2, uc + PW / 2, 0, CEIL, -PW - 0.15, -0.15, { bottom: false, top: false });
      K.pbox(B, P('#6c6f71'), E, uc - PW / 2 - 0.04, uc + PW / 2 + 0.04, 0, 0.45, -PW - 0.19, -0.11, { bottom: false });
    }
    // set-back storefront wall
    const back = { ...E, ax: E.ax - E.nx * DEP, az: E.az - E.nz * DEP };
    const bu0 = ARC0 + PW, bu1 = L - 1.5;
    holedWall(B, 'evPanel', back, 0, 0, CEIL, [{ u0: bu0 + 0.4, u1: bu1 - 0.4, y0: 0.45, y1: 4.6, glass: 'shopGlass', cell: -1 }], { reveal: 0.1, u0: bu0, u1: bu1 });
    for (let m = bu0 + 0.4; m <= bu1 - 0.39; m += (bu1 - bu0 - 0.8) / 6) K.pbox(B, P(C.alu), back, m - 0.05, m + 0.05, 0.45, 4.6, -0.1, -0.02);
    for (const y of [0.45, 3.7, 4.54]) K.pbox(B, P(C.alu), back, bu0 + 0.4, bu1 - 0.4, y, y + 0.07, -0.1, -0.02);
    // soffit (visible from the street) + fascia above the arcade
    K.pq(B, P(C.soffit), P3(E, ARC0, CEIL, -DEP), P3(E, L, CEIL, -DEP), P3(E, L, CEIL, 0), P3(E, ARC0, CEIL, 0), [0, -1, 0]);
    for (let u = ARC0 + 2.5; u < L - 1.5; u += 2.5) K.pq(B, P('#f4f1e6'), P3(E, u - 0.3, CEIL - 0.01, -DEP + 0.6), P3(E, u + 0.3, CEIL - 0.01, -DEP + 0.6), P3(E, u + 0.3, CEIL - 0.01, -0.6), P3(E, u - 0.3, CEIL - 0.01, -0.6), [0, -1, 0], 'paintGlow');
    B.boxE('evPanel', E, ARC0, L, CEIL, G - 0.3, -0.4, 0, { top: false, ends: false });
    // guard booth under the arcade (photo: small cream clapboard hut with gable roof)
    {
      const ub = 41.0, d = -2.6;
      K.pbox(B, P(C.booth), E, ub - 0.8, ub + 0.8, 0.0, 2.5, d - 0.8, d + 0.8, { bottom: false });
      K.pbox(B, P(C.white), E, ub - 0.9, ub + 0.9, 2.5, 2.65, d - 0.9, d + 0.9);
      K.pbox(B, P('#6a6e72'), E, ub - 0.75, ub + 0.75, 2.65, 3.05, d - 0.6, d + 0.6);
      K.pbox(B, P('#2d3236'), E, ub - 0.35, ub + 0.35, 0.1, 2.1, d + 0.8, d + 0.84);
    }
  }

  // ------------------------------------------------------------------ entry bay: fin sign + canopy (facade-4 frame, u<0 west)
  {
    const E = F4;
    // white fin perpendicular to the street at the tan's west return
    const fu0 = -0.75, fu1 = -0.3, fd0 = -0.4, fd1 = 2.7, fy0 = 5.2, fy1 = 22.5;
    K.pbox(B, P(C.white), E, fu0, fu1, fy0, fy1, fd0, fd1);
    const txt = K.sign('Northeastern University', { font: '600 88px "Times New Roman", Georgia, serif', fg: C.red, bg: C.white, h: 120, pad: 30 });
    // vertical text reading bottom->top, both faces
    const tL = Math.min(fy1 - fy0 - 3.0, 2.1 * txt.aspect), tH = tL / txt.aspect;
    const ys = fy0 + 1.8, ye = ys + tL, dm = fd1 - 1.3;
    for (const side of [1, -1]) {
      const uf = side > 0 ? fu1 + 0.02 : fu0 - 0.02;
      const dR = side > 0 ? dm - tH / 2 : dm + tH / 2, dL = side > 0 ? dm + tH / 2 : dm - tH / 2; // glyph bottom toward the viewer's right
      const n = [E.tx * side, 0, E.tz * side];
      B.quad('signGlow', P3(E, uf, ys, dR), P3(E, uf, ye, dR), P3(E, uf, ye, dL), P3(E, uf, ys, dL),
        [txt.u0, txt.v0], [txt.u1, txt.v0], [txt.u1, txt.v1], [txt.u0, txt.v1], n);
    }
    // canopy: flat slab over the drop-off in front of the glass entry bay
    const cu0 = -17.6, cu1 = -0.75, cd0 = -4.1, cd1 = 4.3, cy = 5.0;
    K.pbox(B, P(C.white), E, cu0, cu1, cy, cy + 0.55, cd0, cd1);
    K.pbox(B, P(C.soffit), E, cu0 + 0.2, cu1 - 0.1, cy - 0.06, cy, cd0, cd1 - 0.2, { top: false });
    K.pbox(B, P('#2f3438'), E, cu0, cu1, cy + 0.55, cy + 0.7, cd1 - 0.25, cd1, { bottom: false });
    const [cx, , cz] = P3(E, -3.2, 0, 3.6);
    const nc = B.acc('paint').u.length; B.cyl('paint', cx, cz, 0.15, cy, 0.34, 0.34, 14, false); K.repaint(B, P('#c4c8cb'), nc);
    ctx.colliders.addCircle(cx, cz, 0.38, 0, cy);
    // glass bay (BPDA setback): front face above the canopy, soffit, roof, east return
    {
      const u0 = -18.56, u1 = -0.05, d = -3.1;   // BPDA: bay face 3.1 m behind the tan face
      const xz = (p) => [p[0], p[2]], FE = edgeFrame(xz(P3(E, u0, 0, d)), xz(P3(E, u1, 0, d)));
      curtainFace(FE, BAYY, TOP, 'evBayGlass', 1.5);
      K.pq(B, P(C.soffit), P3(E, u0, BAYY, -4.1), P3(E, u1, BAYY, -4.1), P3(E, u1, BAYY, d), P3(E, u0, BAYY, d), [0, -1, 0]);
      K.pq(B, P('#8a8c8a'), P3(E, u0, TOP - 0.4, -4.1), P3(E, u1, TOP - 0.4, -4.1), P3(E, u1, TOP - 0.4, d), P3(E, u0, TOP - 0.4, d), [0, 1, 0]);
      ctx.colliders.addPolygon([P3(E, u0, 0, -4.1), P3(E, u1, 0, -4.1), P3(E, u1, 0, d), P3(E, u0, 0, d)].map(xz), BAYY, TOP);
    }
    // entrance doors + lit lobby glazing behind the canopy
    for (let i = 0; i < 3; i++) {
      const u = -10.5 + i * 2.6;
      K.pbox(B, P('#2c3134'), E, u - 1.0, u + 1.0, 0.15, 2.7, -4.12, -4.06, { bottom: false });
      K.pbox(B, P('#6f9cba'), E, u - 0.9, u + 0.9, 0.25, 2.55, -4.06, -4.04, { bottom: false, top: false });
    }
  }

  // ------------------------------------------------------------------ mechanical penthouse (BPDA, above the spine roof)
  try {
    const raw = await getBpdaRaw('w485216231');
    if (raw && raw.indices.length) {
      const Pp = raw.positions, I = raw.indices;
      for (let t = 0; t < I.length; t += 3) {
        const v = [0, 1, 2].map((k) => [Pp[I[t + k] * 3], Pp[I[t + k] * 3 + 1], Pp[I[t + k] * 3 + 2]]);
        const cx = (v[0][0] + v[1][0] + v[2][0]) / 3, cz = (v[0][2] + v[1][2] + v[2][2]) / 3;
        const ymax = Math.max(v[0][1], v[1][1], v[2][1]);
        if (ymax < 65.9 || !pointInPoly(cx, cz, mainPoly) || dOut(cx, cz) < 1.0) continue;
        const q = v.map(([x, y, z]) => [x, Math.max(y, SPINE - 0.4), z]);
        const e1 = [q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], e2 = [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]];
        let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
        const L = Math.hypot(nx, ny, nz); if (L < 1e-6) continue;
        nx /= L; ny /= L; nz /= L;
        const uv = Math.abs(ny) > 0.5 ? q.map(([x, , z]) => [x, -z]) : q.map(([x, y, z]) => [x * -nz + z * nx, y]);
        B.tri(MECH, q[0], q[1], q[2], uv[0], uv[1], uv[2], [nx, ny, nz]);
      }
    }
  } catch (e) { console.warn('[east:east-village] bpda penthouse failed', e); }

  // ------------------------------------------------------------------ rooftop mechanical screen + fans (ortho 2023)
  {
    const E7 = edgeFrame([214.8, -95.5], [182.5, -79.4]); // north face, outward = north; spine interior d < 0 (9.4 m deep)
    const y0 = SPINE - 0.4, y1 = y0 + 2.8, ua = 1.2, ub = 30.5, da = -8.4, db = -1.0;
    const SC = P('#c3c6c6'), SL = P('#9ea2a3');
    for (const [u0, u1, d0, d1] of [[ua, ub, db - 0.15, db], [ua, ub, da, da + 0.15], [ua, ua + 0.15, da, db], [ub - 0.15, ub, da, db]]) K.pbox(B, SC, E7, u0, u1, y0, y1, d0, d1);
    for (let y = y0 + 0.5; y < y1 - 0.2; y += 0.55) K.pbox(B, SL, E7, ua, ub, y, y + 0.1, db, db + 0.06, { ends: false }); // louvre lines
    // twin cooling towers (ortho: two square cells with fan circles at the NE end), fan discs on top
    for (const u of [4.2, 9.0]) {
      K.pbox(B, P('#b5b9ba'), E7, u - 2.3, u + 2.3, y0, y0 + 3.4, -7.0, -2.4);
      for (let y = y0 + 0.4; y < y0 + 2.6; y += 0.35) K.pbox(B, P('#8f9496'), E7, u - 2.3, u + 2.3, y, y + 0.12, -2.4, -2.36, { ends: false, top: false, bottom: false }); // intake louvres
      const [x, , z] = P3(E7, u, 0, -4.7);
      let n0 = B.acc('paint').u.length; B.cyl('paint', x, z, y0 + 3.4, y0 + 4.2, 1.85, 1.85, 18, false); K.repaint(B, P('#a3a8aa'), n0); // fan shroud
      n0 = B.acc('paint').u.length; B.cyl('paint', x, z, y0 + 3.45, y0 + 3.5, 1.8, 1.8, 18, true); K.repaint(B, P('#2c2f31'), n0);   // fan opening
      n0 = B.acc('paint').u.length; B.cyl('paint', x, z, y0 + 3.5, y0 + 3.75, 0.35, 0.35, 10, true); K.repaint(B, P('#55595b'), n0); // hub
      for (let i = 0; i < 4; i++) { const ang = (i * Math.PI) / 4; const Ef = { ax: x, az: z, tx: Math.cos(ang), tz: Math.sin(ang), nx: -Math.sin(ang), nz: Math.cos(ang) }; K.pbox(B, P('#6b7072'), Ef, -1.8, 1.8, y0 + 4.1, y0 + 4.2, -0.04, 0.04); } // fan guard bars
    }
    // ducts from the towers / AHUs along the spine
    K.pbox(B, P('#c9cccd'), E7, 11.3, 27.0, y0 + 0.4, y0 + 1.3, -2.2, -1.4);
    K.pbox(B, P('#c9cccd'), E7, 15.0, 15.9, y0 + 0.4, y0 + 1.3, -3.0, -2.2);
    K.pbox(B, P('#c9cccd'), E7, 23.5, 24.4, y0 + 0.4, y0 + 1.3, -2.5, -2.2);
    K.pbox(B, P('#b9bcbd'), E7, 12, 19, y0, y0 + 2.1, -7.5, -3.0); // air handlers
    K.pbox(B, P('#b9bcbd'), E7, 21, 27.5, y0, y0 + 1.8, -6.5, -2.5);
  }

  K.flush(B, 'east-village', { maxDraws: 12, maxTris: 80000 });

  // ------------------------------------------------------------------ colliders, label
  K.collide(mainPoly, 0, SPINE);
  const [tx, , tz] = P3(F4, 3.5, 0, 4.0);
  const [ex, , ez] = P3(F4, -7.5, 0, -4.0);
  const [lx, , lz] = P3(F4, 20, 0, -10);
  K.label({ name: 'East Village (NEU)', zh: '东北大学东村宿舍', poly: mainPoly, x: lx, z: lz, teleport: { x: tx, z: tz, yaw: yawTo(tx, tz, ex, ez) } });
}
