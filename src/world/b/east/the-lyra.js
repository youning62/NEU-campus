// The Lyra (252-264 Huntington Ave, completed ~2024-25, 34-storey residential tower next to the Huntington Avenue
// Theatre) + the 3-storey rowhouse strip at 250 Huntington Ave (OSM w181035326) along the public alley to its NE.
// Round-2 1:1 module (east region). Research: research/buildings/the-lyra/ (spec.md, spec.json, mapillary/, extra/).
//
// Verified on Mapillary panoramas of Nov 2026 (the BPDA model BOS-B2VAJ is a pre-construction proposal and the BPDA
// 2023 ortho shows an excavation -> photos win):
//  * Tower = the whole OSM quad (45 x 33 m), flat top ~108.6 m (31 tower floors x 2.9 m above a 17 m podium;
//    BPDA proposal 105.5-108.7 m main roof, OSM 123.9 m is too high - no spire/crown visible in any photo).
//  * Huntington (NW) and rear (SE) faces: blue curtain wall, silver slab-edge band per floor, dark mullions.
//  * Short faces (SW, NE): from the Huntington corner a solid white panel band (~12 m) with vertical "LYRA"
//    lettering, a recessed dark green glass strip, a taupe metal-panel section and blue glass at the rear corner;
//    an orange light at the top of the NE white band.
//  * Podium (Huntington): white aluminium "picture frame" (u 14-45 m, 5-18.3 m) projecting ~1 m, wood soffit, folded
//    (zig-zag) glass wall inside; double-height lobby glass at the theatre end with a blue canopy; ground floor lobby
//    (black frames, white round columns, hanging gold "LYRA" letters); NE part dark glass + black perforated screen.
//  * White-framed cantilevered glass box (2 floors) on the Huntington face, 22.8-28.6 m.
//  * The brief's "corner building at Huntington/Mass Ave" is actually the 250 Huntington rowhouse strip at the
//    Huntington / public-alley corner (Mass Ave is 70 m further NE): 3-storey stucco/brick houses with white wooden
//    oriels facing the alley, a 1-storey corner storefront with beige siding fascia and a pink script sign.
import { eastKit, edgeFrame, P3, cw, yawTo, holedWall } from './_kit/index.js';
import { canvasTexture, rng } from '../../../core/util.js';

export const meta = {
  name: 'The Lyra', zh: '莱拉公寓大楼', region: 'east',
  sources: [
    'mapillary:1464405276757601', 'mapillary:1460969236241011', 'mapillary:2560197457798105', 'mapillary:1030276833437465',
    'mapillary:2125432798337648', 'mapillary:2589463681523213', 'mapillary:1100662593004903', 'mapillary:2207572750111741',
    'mapillary:29636105239358215', 'mapillary:803888719486466', 'mapillary:29717626177927972', 'mapillary:40301241172853535',
    'mapillary:2330406781131664',
    'bpda:BOS-B2VAJ-0TN5C-PRK2A', 'bpda:BOS-QM5JA-P2R60-VVOG7', 'bpda:ortho2023',
  ],
};
export const replaces = ['w1390810270', 'w181035326'];

// ---------------------------------------------------------------- footprint (OSM w1390810270)
const A = [329.7, -276.9];  // north corner (Huntington x alley side)
const Bc = [300.0, -243.2]; // west corner (Huntington x theatre side)
const C = [324.1, -220.9];  // south corner (rear)
const D = [354.0, -254.4];  // east corner (rear x alley side)
const G = 0.15;             // sidewalk
const F0 = 17.0, FH = 2.9, NF = 31; // first tower floor, floor height, tower floors
const ROOF = F0 + NF * FH;  // 106.9
const TOP = ROOF + 1.7;     // parapet top 108.6

function glassTex(seed, { tint, tint2, mull, lit = 0.55, blinds = 0.35, cols = 8, rows = 4 }) {
  const draw = (night) => (g, w, h) => {
    const r = rng(seed);
    const cw_ = w / cols, ch = h / rows;
    g.fillStyle = mull; g.fillRect(0, 0, w, h);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = i * cw_, y = j * ch, f = 0.86 + r() * 0.28, on = r() < lit, bl = r() < blinds ? r() * 0.6 : 0, vent = r() < 0.18;
      if (night) {
        g.fillStyle = on ? `rgb(${(250 * f) | 0},${(212 * f) | 0},${(150 * f) | 0})` : '#000';
        g.fillRect(x + 2, y + 2, cw_ - 4, ch - 14);
        if (on && bl) { g.fillStyle = 'rgba(120,90,50,0.55)'; g.fillRect(x + 2, y + 2, cw_ - 4, (ch - 14) * bl); }
        continue;
      }
      const gr = g.createLinearGradient(x, y, x + cw_ * 0.3, y + ch);
      gr.addColorStop(0, `rgb(${tint2.map((c) => Math.min(255, c * f) | 0).join(',')})`);
      gr.addColorStop(1, `rgb(${tint.map((c) => Math.min(255, c * f) | 0).join(',')})`);
      g.fillStyle = gr; g.fillRect(x + 2, y + 2, cw_ - 4, ch - 14);
      if (bl) { g.fillStyle = 'rgba(200,205,205,0.35)'; g.fillRect(x + 2, y + 2, cw_ - 4, (ch - 14) * bl); }
      if (vent) { g.fillStyle = 'rgba(10,20,30,0.35)'; g.fillRect(x + 6, y + ch * 0.35, cw_ - 12, ch * 0.4); }
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 2, y + ch * 0.62, cw_ - 4, 2); // transom
    }
  };
  const repeat = [1 / 12, 1 / 11.6];
  return { map: canvasTexture(512, 512, draw(false), { repeat }), emissive: canvasTexture(256, 256, draw(true), { repeat }) };
}
function lobbyTex(seed) { // warm, bright lobby / shop interior (tile 4 x 5 m)
  const draw = (night) => (g, w, h) => {
    const r = rng(seed);
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, night ? '#f7d9a4' : '#4a4640'); gr.addColorStop(0.25, night ? '#c9935a' : '#24221f'); gr.addColorStop(1, night ? '#5a3e24' : '#121212');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { g.fillStyle = night ? 'rgba(255,240,200,0.9)' : 'rgba(225,215,190,0.6)'; g.fillRect(r() * w, h * 0.04, 10, 4); }
    for (let i = 0; i < 14; i++) { // furniture / people silhouettes
      const x = r() * w, ww = 10 + r() * 40, hh = 14 + r() * 50;
      g.fillStyle = night ? `rgba(${40 + r() * 60 | 0},${30 + r() * 40 | 0},${25 + r() * 30 | 0},0.7)` : `rgba(${50 + r() * 40 | 0},${48 + r() * 30 | 0},${45 + r() * 25 | 0},0.6)`; g.fillRect(x, h - hh - r() * 20, ww, hh);
    }
    if (!night) { const s = g.createLinearGradient(0, 0, w, h); s.addColorStop(0, 'rgba(200,215,225,0.35)'); s.addColorStop(0.5, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); }
  };
  const repeat = [1 / 4, 1 / 5];
  return { map: canvasTexture(256, 256, draw(false), { repeat }), emissive: canvasTexture(128, 128, draw(true), { repeat }) };
}

export async function build(ctx) {
  const K = eastKit(ctx);
  const THREE = K.THREE;
  const B = K.builder();
  // ---------------------------------------------------------------- private materials (sampled from sunlit refs)
  if (!K.M.lyraGlass) {
    const gb = glassTex(9101, { tint: [104, 142, 170], tint2: [178, 206, 224], mull: '#1d242b', lit: 0.5 });
    K.addMaterial('lyraGlass', new THREE.MeshStandardMaterial({ map: gb.map, emissive: 0xffffff, emissiveMap: gb.emissive, emissiveIntensity: 0, roughness: 0.2, metalness: 0.1 }), { night: 0.85, shadow: true });
    const gg = glassTex(9102, { tint: [30, 52, 54], tint2: [78, 110, 110], mull: '#111618', lit: 0.4, blinds: 0.2 });
    K.addMaterial('lyraGlassG', new THREE.MeshStandardMaterial({ map: gg.map, emissive: 0xffffff, emissiveMap: gg.emissive, emissiveIntensity: 0, roughness: 0.15, metalness: 0.3 }), { night: 0.7, shadow: true });
    const lb = lobbyTex(9103);
    // lobby glass keeps a little daytime glow (bright interiors read through the glass)
    K.addMaterial('lyraLobby', new THREE.MeshStandardMaterial({ map: lb.map, emissive: 0xffffff, emissiveMap: lb.emissive, emissiveIntensity: 0.02, roughness: 0.1, metalness: 0.1 }), { night: 1.0, shadow: false });
    ctx.time.onChange((t) => { K.M.lyraLobby.emissiveIntensity = 0.02 + t.night * 1.05; });
  }
  const WH = K.mat('precast', '#dedcd6');     // white aluminium / precast panels (frame, tower bands)
  const TP = K.mat('metal', '#716c65');       // taupe metal panel section of the short faces
  const ST = K.mat('stucco', '#958877');      // rowhouse taupe stucco (sunlit Huntington face)
  const BR = K.mat('brick', '#8e5c49');       // rowhouse red-brown brick
  const BO = K.mat('stucco', '#dcd8cf');      // white-painted rowhouse walls (SE-end houses)
  const pSlab = K.paint('#c3ccd3'), pMul = K.paint('#262c33'), pBlk = K.paint('#0e0f10'), pWood = K.paint('#94643a');
  const pSoff = K.paint('#3d4146'), pJoint = K.paint('#bdbab2'), pRoof = K.paint('#6f7173'), pRoof2 = K.paint('#8d8f8f');
  const pBlue = K.paint('#2c6db5'), pGold = K.paint('#c8a265'), pMesh = K.paint('#24272a'), pWhiteB = K.paint('#e9e7e0');
  const pBay = K.paint('#e6e3da'), pTar = K.paint('#4c4a47'), pSiding = K.paint('#cbbda6'), pBrown = K.paint('#5b4537');
  const pPink = K.paint('#d9798f'), pDoor = K.paint('#3a2e28'), pCope = K.paint('#b9b2a5'), pFrameW = K.paint('#f1efe8');
  const gLight = K.paint('#ffe6b0'), gOrange = K.paint('#ee8a2c');

  const EH = edgeFrame(A, Bc);   // Huntington (NW), u from the alley corner (0) to the theatre corner (44.9)
  const ESW = edgeFrame(Bc, C);  // SW (theatre side), u from the Huntington corner
  const ESE = edgeFrame(C, D);   // SE rear (Public Alley 821)
  const ENE = edgeFrame(D, A);   // NE (rowhouse / alley side), u from the rear corner

  // ---------------------------------------------------------------- helpers
  const box = (m, E, u0, u1, y0, y1, d0, d1, o) => B.boxE(m, E, u0, u1, y0, y1, d0, d1, o);
  const pbox = (sw, E, u0, u1, y0, y1, d0, d1, mat) => K.pbox(B, sw, E, u0, u1, y0, y1, d0, d1, {}, mat);
  /** flat quad on E at offset d, facing outward; uv = [u, y - vOff] (metres) */
  const wq = (m, E, u0, u1, y0, y1, d = 0, vOff = 0, uOff = 0) => B.quad(m, P3(E, u0, y0, d), P3(E, u1, y0, d), P3(E, u1, y1, d), P3(E, u0, y1, d),
    [uOff + u0, y0 - vOff], [uOff + u1, y0 - vOff], [uOff + u1, y1 - vOff], [uOff + u0, y1 - vOff], [E.nx, 0, E.nz]);
  const pq = (sw, E, u0, u1, y0, y1, d = 0, mat = 'paint') => K.pq(B, sw, P3(E, u0, y0, d), P3(E, u1, y0, d), P3(E, u1, y1, d), P3(E, u0, y1, d), [E.nx, 0, E.nz], mat);
  /** recessed panel run: glass at d, reveal sides/top/bottom painted */
  function recess(m, E, u0, u1, y0, y1, d, rev = pSoff, vOff = F0) {
    wq(m, E, u0, u1, y0, y1, d, vOff);
    const t = [E.tx, 0, E.tz];
    K.pq(B, rev, P3(E, u0, y0, 0), P3(E, u0, y0, d), P3(E, u0, y1, d), P3(E, u0, y1, 0), t);
    K.pq(B, rev, P3(E, u1, y0, d), P3(E, u1, y0, 0), P3(E, u1, y1, 0), P3(E, u1, y1, d), [-t[0], 0, -t[2]]);
  }
  /** vertical text quad reading bottom->top (letters' tops toward -u) */
  function vText(E, rect, uc, y0, len, d, mat = 'sign') {
    const th = len / rect.aspect;
    B.quad(mat, P3(E, uc + th / 2, y0, d), P3(E, uc + th / 2, y0 + len, d), P3(E, uc - th / 2, y0 + len, d), P3(E, uc - th / 2, y0, d),
      [rect.u0, rect.v0], [rect.u1, rect.v0], [rect.u1, rect.v1], [rect.u0, rect.v1], [E.nx, 0, E.nz]);
  }
  const floors = (y0 = F0, y1 = ROOF) => { const a = []; for (let k = 0; k <= NF; k++) { const y = F0 + k * FH; if (y >= y0 - 1e-3 && y <= y1 + 1e-3) a.push(y); } return a; };
  /** blue curtain-wall run with slab bands + mullion fins */
  function curtain(E, u0, u1, y0 = F0, y1 = ROOF, { fins = 3.0, mat = 'lyraGlass' } = {}) {
    wq(mat, E, u0, u1, y0, y1, 0, F0);
    for (const y of floors(y0, y1)) pbox(pSlab, E, u0, u1, y - 0.12, y + 0.24, 0, 0.07);
    if (fins) {
      const n = Math.max(1, Math.round((u1 - u0) / fins));
      for (let k = 1; k < n; k++) { const u = u0 + (u1 - u0) * k / n; pbox(pMul, E, u - 0.04, u + 0.04, y0, y1, 0, 0.13); }
    }
  }
  /** opaque panel band (white / taupe) projecting dp, with floor joints */
  function panelBand(m, E, u0, u1, y0, y1, dp, joint = pJoint) {
    box(m, E, u0, u1, y0, y1, 0, dp, { bottom: false });
    for (const y of floors(y0 + 0.5, y1 - 0.5)) pbox(joint, E, u0 + 0.02, u1 - 0.02, y - 0.03, y + 0.03, dp, dp + 0.012);
  }

  // ================================================================ 1. tower faces (17 m -> roof) + parapet band
  // Huntington (NW) + rear (SE): blue curtain walls
  curtain(EH, 0, EH.L);
  curtain(ESE, 0, ESE.L);
  // SW face (u from Huntington corner): white 0-12, green slot 12-16.5, taupe 16.5-26, glass 26-L
  const sw = { w1: 12.0, g1: 16.5, t1: 26.0 };
  panelBand(WH, ESW, 0, sw.w1, F0, TOP, 0.25);
  recess('lyraGlassG', ESW, sw.w1, sw.g1, F0, ROOF, -0.3);
  panelBand(TP, ESW, sw.g1, sw.t1, F0, TOP, 0.15, pMul);
  curtain(ESW, sw.t1, ESW.L, F0, ROOF, { fins: 3.4 });
  // NE face (u from the rear corner D): blue glass 0-14.5, green slot 14.5-20, white 20-L
  const ne = { g0: 3.5, t1: 14.5, g1: 20.0 };
  // rear part of the NE face = reflective blue glass (same curtain family; East-lead review r1)
  curtain(ENE, 0, ne.t1, 14.0, ROOF, { fins: 1.5 });
  recess('lyraGlassG', ENE, ne.t1, ne.g1, 14.0, ROOF, -0.3);
  panelBand(WH, ENE, ne.g1, ENE.L, 14.0, TOP, 0.25);
  // green slots: slab lines + mullions
  for (const [E, a, b, y0] of [[ESW, sw.w1, sw.g1, F0], [ENE, ne.t1, ne.g1, 14.0]]) {
    for (const y of floors(y0, ROOF)) pbox(pMul, E, a, b, y - 0.1, y + 0.15, -0.3, -0.24);
    pbox(pMul, E, (a + b) / 2 - 0.04, (a + b) / 2 + 0.04, y0, ROOF, -0.3, -0.2);
  }
  // NE white band: glass slot near the top + orange light (Mass Ave view)
  recess('lyraGlassG', ENE, ne.g1 + 2.4, ne.g1 + 5.0, ROOF - 22.0, ROOF - 3.2, 0.05);
  pbox(gOrange, ENE, ne.g1 + 2.0, ne.g1 + 3.0, ROOF - 3.0, TOP - 0.3, 0.25, 0.3, 'paintGlow');
  pbox(gOrange, ENE, ne.g1 + 2.0, ne.g1 + 6.0, TOP - 1.3, TOP - 0.3, 0.25, 0.3, 'paintGlow');
  // parapet band (dark glass) over the curtain-wall runs, roof, inner parapet faces
  for (const [E, a, b] of [[EH, 0, EH.L], [ESE, 0, ESE.L], [ESW, sw.g1 - 0.0, sw.g1 + 0.0], [ESW, sw.t1, ESW.L], [ENE, 0, ne.t1]]) {
    if (b - a < 0.1) continue;
    wq('lyraGlassG', E, a, b, ROOF, TOP, 0, F0);
    pbox(pSlab, E, a, b, TOP - 0.25, TOP, -0.25, 0.1);
  }
  for (const [E, a, b] of [[ESW, sw.w1, sw.g1], [ENE, ne.t1, ne.g1]]) { wq('lyraGlassG', E, a, b, ROOF, TOP, -0.3, F0); pbox(pSlab, E, a, b, TOP - 0.25, TOP, -0.3, 0.0); }
  {
    const inset = (p, q, r) => { const c = [(A[0] + Bc[0] + C[0] + D[0]) / 4, (A[1] + Bc[1] + C[1] + D[1]) / 4]; return [p[0] + (c[0] - p[0]) * r, p[1] + (c[1] - p[1]) * r]; };
    const rp = [A, Bc, C, D].map((p) => inset(p, null, 0.012));
    const RY = ROOF + 0.3;
    K.pq(B, pRoof, [rp[0][0], RY, rp[0][1]], [rp[1][0], RY, rp[1][1]], [rp[2][0], RY, rp[2][1]], [rp[3][0], RY, rp[3][1]], [0, 1, 0]);
    // rooftop plant (low, set back - not visible from the street)
    const c = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2], rot = Math.atan2(-EH.tz, EH.tx);
    for (const [du, dd, w, d, h] of [[0, 0, 14, 7, 2.6], [-12, 4, 4, 3, 1.6], [11, -5, 5, 3, 1.8], [12, 6, 3, 2.5, 1.4]]) {
      const x = c[0] + EH.tx * du + EH.nx * dd, z = c[1] + EH.tz * du + EH.nz * dd;
      K.pboxW(B, du === 0 ? pRoof2 : pSlab, x, z, w, d, RY, RY + h, rot);
    }
  }

  // ================================================================ 2. Huntington podium (EH, u from the alley corner)
  {
    const E = EH;
    // --- NE part u 0-14: dark glass podium, black perforated screen at the corner
    wq('lyraLobby', E, 3.2, 14.0, G, 4.4, -0.35);
    for (const u of [3.2, 6.8, 10.4, 14.0]) pbox(pBlk, E, u - 0.07, u + 0.07, G, 4.4, -0.35, -0.2);
    pbox(pBlk, E, 0, 14.0, 4.4, 5.7, -0.35, 0.08);
    wq('lyraGlassG', E, 0, 14.0, 5.7, 11.0, 0, 5.7);
    for (const u of [2.8, 5.6, 8.4, 11.2]) pbox(pMul, E, u - 0.04, u + 0.04, 5.7, 17.0, 0, 0.1);
    pbox(pSlab, E, 0, 14.0, 10.9, 11.2, 0, 0.07);
    wq('lyraGlass', E, 0, 14.0, 11.0, F0, 0, 11.0 - 3 * FH);
    // corner: black frame with a perforated screen
    pbox(pMesh, E, 0.2, 3.0, G, 9.6, 0.25, 0.32);
    for (const [a, b] of [[0.0, 0.2], [3.0, 3.2]]) pbox(pBlk, E, a, b, G, 9.8, -0.35, 0.42);
    pbox(pBlk, E, 0.0, 3.2, 9.6, 9.8, -0.35, 0.42);
    pbox(pBlk, E, 0.0, 3.2, G, 0.5, -0.35, 0.35);

    // --- white picture frame u 14-45.2, y 5-18.3, front at d = 1.0
    const FU0 = 14.0, FU1 = E.L + 0.3, JU = 15.6, BU = 37.0, FD = 1.0;
    box(WH, E, FU0, FU1, 16.3, 18.3, 0, FD);                 // top band
    box(WH, E, FU0, JU, 5.0, 16.3, -1.6, FD, { top: false }); // left jamb
    box(WH, E, FU0, BU, 5.0, 7.0, -0.4, FD, { top: false });  // bottom band
    // panel joints on the frame faces
    for (let u = FU0 + 1.6; u < FU1 - 0.5; u += 1.6) pbox(pJoint, E, u - 0.015, u + 0.015, 16.3, 18.3, FD, FD + 0.01);
    for (let u = FU0 + 1.6; u < BU - 0.3; u += 1.6) pbox(pJoint, E, u - 0.015, u + 0.015, 5.0, 7.0, FD, FD + 0.01);
    for (const y of [9.0, 11.0, 13.0, 15.0]) pbox(pJoint, E, FU0, JU, y - 0.015, y + 0.015, FD, FD + 0.01);
    // wood soffit + downlights, wood left reveal, terrace sill
    K.pq(B, pWood, P3(E, JU, 16.3, -1.7), P3(E, FU1, 16.3, -1.7), P3(E, FU1, 16.3, FD), P3(E, JU, 16.3, FD), [0, -1, 0]);
    for (let u = JU + 1.2; u < FU1 - 0.6; u += 2.4) for (const d of [-0.6, 0.4]) pbox(gLight, E, u - 0.1, u + 0.1, 16.24, 16.3, d - 0.1, d + 0.1, 'paintGlow');
    K.pq(B, pWood, P3(E, JU, 7.0, -1.6), P3(E, JU, 7.0, FD), P3(E, JU, 16.3, FD), P3(E, JU, 16.3, -1.6), [E.tx, 0, E.tz]);
    K.pq(B, pSlab, P3(E, JU, 7.0, -1.6), P3(E, BU, 7.0, -1.6), P3(E, BU, 7.0, FD), P3(E, JU, 7.0, FD), [0, 1, 0]);
    pbox(pFrameW, E, JU, BU, 8.05, 8.12, -0.75, -0.65); // glass balustrade top rail behind the sill
    // folded glass wall u 15.6-36.6 (zig-zag between d -1.6 and -0.8, pitch 1.25 m), white fold mullions
    {
      const n = Math.round((BU - 0.4 - JU) / 1.25), pitch = (BU - 0.4 - JU) / n;
      for (let k = 0; k < n; k++) {
        const ua = JU + k * pitch, ub = ua + pitch, da = k % 2 ? -0.8 : -1.6, db = k % 2 ? -1.6 : -0.8;
        B.quad('lyraGlass', P3(E, ua, 7.0, da), P3(E, ub, 7.0, db), P3(E, ub, 16.3, db), P3(E, ua, 16.3, da), [ua, 7.0 - 1.2], [ub, 7.0 - 1.2], [ub, 16.3 - 1.2], [ua, 16.3 - 1.2], [E.nx, 0, E.nz]);
        pbox(pFrameW, E, ua - 0.04, ua + 0.04, 7.0, 16.3, da - 0.04, da + 0.04);
      }
    }
    // theatre end u 36.6-45: flat double-height glass with mullions, blue canopy, lobby/café below
    wq('lyraGlass', E, BU - 0.4, E.L, 5.3, 16.3, -0.3, 5.3 - FH);
    for (let u = BU + 1.4; u < E.L - 0.2; u += 2.2) pbox(pMul, E, u - 0.05, u + 0.05, G, 16.3, -0.3, -0.18);
    pbox(pSlab, E, BU - 0.4, E.L, 10.7, 10.9, -0.3, -0.2);
    pbox(pBlue, E, BU, E.L - 0.3, 5.0, 5.35, -0.3, 1.4);
    pbox(gLight, E, BU + 0.2, E.L - 0.5, 4.96, 5.0, 0.6, 1.2, 'paintGlow');
    // --- ground floor u 14-45: lobby glazing (d -0.4), black frames, columns, doors, LYRA letters
    wq('lyraLobby', E, FU0, E.L, G, 4.4, -0.4);
    pbox(pBlk, E, FU0, E.L, 4.4, 5.0, -0.45, -0.3);
    pbox(pBlk, E, FU0, E.L, G, 0.35, -0.45, -0.3);
    for (const u of [FU0, 16.8, 19.0, 22.9, 25.3, 27.6, 31.0, 34.2, BU]) pbox(pBlk, E, u - 0.08, u + 0.08, G, 4.4, -0.45, -0.28);
    // entrance: double doors (frames) u 22.9-25.3 + transom
    pbox(pBlk, E, 22.9, 25.3, 2.55, 2.68, -0.45, -0.3);
    pbox(pBlk, E, 24.06, 24.14, G, 2.55, -0.45, -0.3);
    for (const u of [23.5, 24.7]) pbox(K.paint('#b9b4a8'), E, u - 0.03, u + 0.03, 1.0, 1.5, -0.3, -0.24);
    // soffit under the bottom band (d -0.4 .. 1.0) with downlights
    K.pq(B, pSoff, P3(E, FU0, 5.0, -0.4), P3(E, BU, 5.0, -0.4), P3(E, BU, 5.0, FD), P3(E, FU0, 5.0, FD), [0, -1, 0]);
    for (let u = FU0 + 1.2; u < BU - 0.5; u += 2.0) pbox(gLight, E, u - 0.09, u + 0.09, 4.95, 5.0, 0.2, 0.38, 'paintGlow');
    // white round columns at the frame line
    for (const u of [22.3, 28.9]) { const p = P3(E, u, 0, 0.35); const n0 = B.acc('paint').u.length; B.cyl('paint', p[0], p[2], G, 5.0, 0.34, 0.34, 12, false); K.repaint(B, pWhiteB, n0); }
    // hanging gold "LYRA" letters
    const rl = K.sign('LYRA', { font: '400 120px "Helvetica Neue", Helvetica, Arial, sans-serif', fg: '#e2c690', h: 130, pad: 8, letterSpacing: 22 });
    K.signAt(B, rl, E, 20.4, 3.45, 0.9, -0.15, false);
  }

  // ================================================================ 3. cantilevered glass box (Huntington, floors 3-4)
  {
    const E = EH, u0 = 13.7, u1 = 36.6, y0 = F0 + 2 * FH - 0.9, y1 = F0 + 4 * FH - 0.9, DP = 3.0;
    box(WH, E, u0, u1, y1 - 0.7, y1, 0.07, DP);                     // roof slab / fascia
    box(WH, E, u0, u1, y0, y0 + 0.8, 0.07, DP, { bottom: false });   // floor slab fascia
    K.pq(B, pSoff, P3(E, u0, y0, 0.07), P3(E, u1, y0, 0.07), P3(E, u1, y0, DP), P3(E, u0, y0, DP), [0, -1, 0]);
    for (const [a, b] of [[u0, u0 + 0.6], [u1 - 0.6, u1]]) box(WH, E, a, b, y0 + 0.8, y1 - 0.7, 0.07, DP, { top: false, bottom: false });
    wq('lyraGlass', E, u0 + 0.6, u1 - 0.6, y0 + 0.8, y1 - 0.7, DP - 0.25, y0 + 0.8 - FH * 0.25);
    for (let u = u0 + 0.6 + 1.9; u < u1 - 1.0; u += 1.9) pbox(pMul, E, u - 0.04, u + 0.04, y0 + 0.8, y1 - 0.7, DP - 0.25, DP - 0.15);
    pbox(pBlk, E, u0 + 0.6, u1 - 0.6, y0 + 1.75, y0 + 1.82, DP - 0.25, DP - 0.1);
    // glazed ends
    for (const [uu, sgn] of [[u0 + 0.6, 1], [u1 - 0.6, -1]]) {
      const t = [E.tx * sgn, 0, E.tz * sgn];
      B.quad('lyraGlass', P3(E, uu, y0 + 0.8, 0.07), P3(E, uu, y0 + 0.8, DP - 0.25), P3(E, uu, y1 - 0.7, DP - 0.25), P3(E, uu, y1 - 0.7, 0.07), [0, 0], [3, 0], [3, 3], [0, 3], t);
    }
  }

  // ================================================================ 4. other podium faces
  {
    // SE rear (Public Alley 821): service base (taupe panels, loading doors), dark glass podium floors
    const E = ESE;
    box(TP, E, 0, E.L, -0.3, 5.0, -0.2, 0, { top: false });
    for (const [a, b] of [[6.0, 10.5], [13.0, 17.5]]) pbox(K.paint('#55585a'), E, a, b, G, 4.2, 0, 0.04);
    for (const a of [24.0, 33.0, 40.0]) pbox(pBlk, E, a, a + 1.1, G, 2.4, 0, 0.04);
    pbox(pBlk, E, 0, E.L, 4.9, 5.4, 0, 0.08);
    wq('lyraGlassG', E, 0, E.L, 5.4, F0, 0, 5.4);
    for (let u = 3; u < E.L; u += 3) pbox(pMul, E, u - 0.04, u + 0.04, 5.4, F0, 0, 0.1);
    pbox(pSlab, E, 0, E.L, 11.1, 11.35, 0, 0.07);
  }
  {
    // SW podium (abuts the Huntington Avenue Theatre up to ~20 m; only the top shows) and NE podium above the rowhouses
    box(TP, ESW, 0, ESW.L, -0.3, F0, -0.2, 0, { top: false });
    pbox(WH === null ? pSlab : pSlab, ESW, 0, ESW.L, F0 - 0.35, F0, 0, 0.07);
    box(TP, ENE, 0, ENE.L, -0.3, 14.0, -0.2, 0, { top: false });
  }

  // ================================================================ 5. 250 Huntington rowhouses (OSM w181035326)
  // Alley face frame: u from the SE end (359.4,-260.7) toward Huntington, d outward (NE). Back wall = Lyra NE face.
  {
    const EA = edgeFrame([359.4, -260.7], [335.0, -282.3]);       // L 32.59
    const EHr = edgeFrame([335.0, -282.3], A);                     // Huntington face, u from the alley corner, L 7.57
    const ESn = edgeFrame(D, [359.4, -260.7]);                     // SE end wall (side), L 8.3
    const Y1 = 4.4, Y2 = 8.2, Y3 = 12.0;
    // houses along the alley: [u0, u1, wall mat, ground mat, top, bay [ua, ub] | null, nFloorsAboveGround]
    const H = [
      [0.0, 6.4, BO, BO, 13.0, [1.2, 5.5], 2],
      [6.4, 11.6, BO, BO, 13.0, null, 2],
      [11.6, 18.2, BR, BR, 13.0, [12.4, 17.0], 2],
      [18.2, 24.6, ST, BR, 13.0, [19.4, 23.6], 2],
      [24.6, EA.L, ST, ST, 13.0, [27.2, 31.5], 2],
    ];
    const sashWin = (E, u0, u1, y0, y1, d, cell) => {
      wq('sash', E, u0, u1, y0, y1, d); // placeholder uv overwritten below
      const U = B.acc('sash').u, n = U.length;
      const cu = (cell % 4) / 4, cv = Math.floor(cell / 4) / 4;
      const set = (i, a, b) => { U[n - 12 + i * 2] = cu + a / 4; U[n - 12 + i * 2 + 1] = cv + b / 4; };
      // quad = 2 tris: (p0,p1,p2) (p0,p2,p3)
      set(0, 0, 0); set(1, 1, 0); set(2, 1, 1); set(3, 0, 0); set(4, 1, 1); set(5, 0, 1);
    };
    const frameWin = (E, u0, u1, y0, y1, d, sw_ = pFrameW) => {
      pbox(sw_, E, u0 - 0.08, u1 + 0.08, y0 - 0.12, y0, d, d + 0.1);
      pbox(sw_, E, u0 - 0.08, u1 + 0.08, y1, y1 + 0.1, d, d + 0.06);
      pbox(sw_, E, u0 - 0.08, u0, y0, y1, d, d + 0.06); pbox(sw_, E, u1, u1 + 0.08, y0, y1, d, d + 0.06);
    };
    const bayPts = (ua, ub, dp) => [[ua, 0], [ua + 0.65, dp], [ub - 0.65, dp], [ub, 0]];
    /** 3-sided white wooden oriel from y0 to y1 on frame E between ua..ub, depth dp, windows per floor */
    function oriel(E, ua, ub, y0, y1, dp, fl) {
      const pts = bayPts(ua, ub, dp).map(([u, d]) => { const p = P3(E, u, 0, d); return [p[0], p[2]]; });
      const n0 = B.acc('paint').u.length;
      B.prism('paint', [...pts, pts[0]].slice(0, 4).concat([]), y0, y1, { top: true, bottom: true });
      K.repaint(B, pBay, n0);
      const segs = [[pts[0], pts[1], 1], [pts[1], pts[2], 2], [pts[2], pts[3], 1]];
      for (const [p, q, nw] of segs) {
        const Es = edgeFrame(p, q);
        // edgeFrame normal must point away from the main wall
        const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        const out = (mid[0] - (E.ax + E.tx * (ua + ub) / 2)) * Es.nx + (mid[1] - (E.az + E.tz * (ua + ub) / 2)) * Es.nz;
        const Eo = out >= 0 ? Es : edgeFrame(q, p);
        for (const [fy0, fy1] of fl) {
          const w = (Eo.L - 0.3 * (nw + 1)) / nw;
          for (let k = 0; k < nw; k++) {
            const a = 0.3 + k * (w + 0.3), b = a + w;
            sashWin(Eo, a, b, fy0, fy1, 0.03, (k * 5 + Math.round(fy0)) % 16);
            frameWin(Eo, a, b, fy0, fy1, 0.0);
          }
        }
        pbox(pBay, Eo, -0.05, Eo.L + 0.05, y1 - 0.35, y1 - 0.05, 0, 0.12); // bay cornice
        for (const [fy0] of fl) pbox(pBay, Eo, -0.02, Eo.L + 0.02, fy0 - 0.55, fy0 - 0.4, 0, 0.06); // panel line
      }
    }
    for (const [u0, u1, wm, gm, top, bay, nfa] of H) {
      const yTop = top - 0.6, fl = [];
      for (let k = 0; k < nfa; k++) { const yb = Y1 + k * 3.8; fl.push([yb + 0.75, yb + 2.85]); }
      const holes = [];
      const isCorner = u0 > 24;
      // ground floor (alley): doors + windows, or the corner storefront
      if (isCorner) holes.push({ u0: 26.0, u1: u1 - 0.25, y0: 0.5, y1: 3.4, glass: 'xSkip' });
      else {
        holes.push({ u0: u0 + 0.7, u1: u0 + 1.8, y0: G + 0.3, y1: 2.9, glass: 'xSkip' });
        holes.push({ u0: u0 + 2.8, u1: u0 + 3.9, y0: 1.2, y1: 2.9, glass: 'sash', cell: 3 });
        if (u1 - u0 > 6) holes.push({ u0: u0 + 4.6, u1: u0 + 5.7, y0: 1.2, y1: 2.9, glass: 'sash', cell: 7 });
      }
      // upper floors: flat windows beside / instead of the bay
      for (const [fy0, fy1] of fl) {
        const slots = bay ? [[u0 + 0.35, bay[0] - 0.35], [bay[1] + 0.35, u1 - 0.35]] : [[u0 + 0.6, u0 + 1.7], [u1 - 1.7, u1 - 0.6]];
        for (const [a, b] of slots) { if (b - a < 0.8) continue; const c = (a + b) / 2, hw = Math.min(0.55, (b - a) / 2); holes.push({ u0: c - hw, u1: c + hw, y0: fy0, y1: fy1, glass: 'sash', cell: (Math.round(c * 3 + fy0)) % 16 }); }
      }
      holedWall(B, gm, EA, 0, -0.3, Y1, holes, { reveal: 0.15, u0, u1 });
      holedWall(B, wm, EA, 0, Y1, yTop, holes, { reveal: 0.15, u0, u1 });
      for (const h of holes) if (h.glass === 'sash' && h.y0 > Y1) { pbox(pCope, EA, h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.1, h.y0, 0, 0.08); pbox(pCope, EA, h.u0 - 0.1, h.u1 + 0.1, h.y1, h.y1 + 0.18, 0, 0.05); }
      // doors
      for (const h of holes) if (h.glass === 'xSkip' && !isCorner) pq(pDoor, EA, h.u0, h.u1, h.y0, h.y1, -0.12);
      if (bay) oriel(EA, bay[0], bay[1], Y1 - 0.15, yTop - 0.15, 1.1, fl);
      // cornice + parapet
      box(wm, EA, u0, u1, yTop, top, -0.3, 0, { bottom: false });
      pbox(isCorner || wm === ST ? pBay : pCope, EA, u0, u1, yTop - 0.25, yTop + 0.05, 0, 0.3);
      pbox(pCope, EA, u0, u1, top - 0.12, top, -0.35, 0.05);
      // flat roof (tar) back to the Lyra wall
      const r0 = P3(EA, u0, top - 0.3, -0.3), r1 = P3(EA, u1, top - 0.3, -0.3), r2 = P3(EA, u1, top - 0.3, -8.3), r3 = P3(EA, u0, top - 0.3, -8.3);
      K.pq(B, pTar, r0, r1, r2, r3, [0, 1, 0]);
    }
    // SE end side wall (blank brick, faces the rear alley)
    box(BR, ESn, 0, ESn.L, -0.3, 13.0, -0.3, 0, { top: false });
    // corner storefront (alley u 26-32.6 + Huntington face): lobby glass, white frames, beige siding fascia, pink script sign
    pq(pBlk, EA, 26.0, EA.L, G, 0.5, -0.15);
    wq('lyraLobby', EA, 26.0, EA.L - 0.25, 0.5, 3.4, -0.15);
    for (const u of [26.0, 27.6, 29.3, 31.0, EA.L - 0.25]) pbox(pFrameW, EA, u - 0.06, u + 0.06, 0.5, 3.4, -0.15, -0.05);
    pbox(pBrown, EA, 25.6, EA.L + 0.3, 3.4, 3.75, -0.15, 0.55);
    pbox(pSiding, EA, 25.6, EA.L + 0.3, 3.75, Y1 + 0.25, 0.25, 0.5);
    for (let y = 3.95; y < Y1 + 0.2; y += 0.2) pbox(K.paint('#b8aa94'), EA, 25.6, EA.L + 0.3, y, y + 0.02, 0.5, 0.51);
    {
      const E = EHr;
      wq('lyraLobby', E, 0.3, 5.6, 0.5, 3.4, -0.15);
      pq(pBlk, E, 0.0, 7.57, G, 0.5, -0.15);
      for (const u of [0.3, 1.6, 2.9, 4.3, 5.6]) pbox(pFrameW, E, u - 0.06, u + 0.06, 0.5, 3.4, -0.15, -0.05);
      pq(pDoor, E, 5.9, 7.1, G, 3.0, -0.2);
      pbox(pBrown, E, -0.3, 7.57, 3.4, 3.75, -0.15, 0.55);
      pbox(pSiding, E, -0.3, 7.57, 3.75, Y1 + 0.25, 0.25, 0.5);
      for (let y = 3.95; y < Y1 + 0.2; y += 0.2) pbox(K.paint('#b8aa94'), E, -0.3, 7.57, y, y + 0.02, 0.5, 0.51);
      const rs = K.sign('Bangkok Kitchen', { font: 'italic bold 96px "Brush Script MT", "Segoe Script", cursive', fg: '#d9798f', h: 120, pad: 10 });
      K.signAt(B, rs, E, 3.9, 3.85, 0.62, 0.52, false);
      const rs2 = K.sign('Bangkok Kitchen ', { font: 'italic bold 96px "Brush Script MT", "Segoe Script", cursive', fg: '#d9798f', h: 120, pad: 10 });
      K.signAt(B, rs2, EA, 29.6, 3.85, 0.62, 0.52, false);
      // upper walls with the 5-sided oriel (floors 2-3) and flanking windows
      const fl = [[Y1 + 0.75, Y1 + 2.85], [Y2 + 0.75, Y2 + 2.85]];
      const holes = [];
      for (const [fy0, fy1] of fl) for (const c of [0.95, 6.75]) holes.push({ u0: c - 0.45, u1: c + 0.45, y0: fy0, y1: fy1, glass: 'sash', cell: Math.round(c + fy0) % 16 });
      holedWall(B, ST, E, 0, Y1 - 0.1, 12.4, holes, { reveal: 0.15, u0: 0, u1: 7.57 });
      for (const h of holes) { pbox(pCope, E, h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.1, h.y0, 0, 0.08); pbox(pCope, E, h.u0 - 0.1, h.u1 + 0.1, h.y1, h.y1 + 0.18, 0, 0.05); }
      oriel(E, 1.9, 6.1, Y1 - 0.15, 12.25, 1.2, fl);
      box(ST, E, -0.3, 7.57, 12.4, 13.0, -0.3, 0, { bottom: false });
      pbox(pBay, E, -0.3, 7.57, 12.15, 12.45, 0, 0.3);
      pbox(pCope, E, -0.3, 7.57, 12.88, 13.0, -0.35, 0.05);
    }
    // colliders
    K.collide(cw(ctx.data.buildings.find((b) => b.id === 'w181035326')?.p || [A, D, [359.4, -260.7], [335.0, -282.3]]), 0, 13.2);
  }

  // ================================================================ 6. vertical LYRA lettering on the white bands
  {
    const r1 = K.sign('LYRA', { font: '600 150px "Helvetica Neue", Helvetica, Arial, sans-serif', fg: '#4b4f53', h: 170, pad: 6, letterSpacing: 34 });
    vText(ESW, r1, 5.2, 40.0, 11.5, 0.27);
    vText(ENE, r1, 25.8, 63.0, 12.0, 0.27);
    const r2 = K.sign('LEASE NOW', { font: '500 90px "Helvetica Neue", Helvetica, Arial, sans-serif', fg: '#55595d', h: 110, pad: 6, letterSpacing: 10 });
    vText(ENE, r2, 28.3, 63.0, 8.6, 0.27);
  }

  // ---------------------------------------------------------------- flush, colliders, label
  for (const k of [...B.groups.keys()]) if (k.endsWith('|xSkip')) B.groups.delete(k);
  K.flush(B, 'the-lyra', { maxDraws: 12, maxTris: 80000 });

  // tower collider: Huntington wall pulled back to the lobby glass (walk under the frame up to the doors)
  const Ai = P3(EH, 0, 0, -0.5), Bi = P3(EH, EH.L, 0, -0.5);
  K.collide([[Ai[0], Ai[2]], [Bi[0], Bi[2]], C, D], 0, TOP);
  for (const u of [22.3, 28.9]) { const p = P3(EH, u, 0, 0.35); ctx.colliders.addCircle(p[0], p[2], 0.36, 0, 5); }
  { const p = P3(EH, 1.6, 0, 0.3); ctx.colliders.addBox(p[0], p[2], 3.2, 0.3, Math.atan2(-EH.tz, EH.tx), 0, 9.8); }
  const poly = cw([A, Bc, C, D]);
  const cx = (A[0] + Bc[0] + C[0] + D[0]) / 4, cz = (A[1] + Bc[1] + C[1] + D[1]) / 4;
  const T = P3(EH, 24.1, 0, 7.5), Fp = P3(EH, 24.1, 0, 0);
  K.label({ name: meta.name, zh: meta.zh, poly, x: cx, z: cz, teleport: { x: T[0], z: T[2], yaw: yawTo(T[0], T[2], Fp[0], Fp[2]) } });
}
