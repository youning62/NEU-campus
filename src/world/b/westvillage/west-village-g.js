// Facade campaign 2026-12-23: geometry is Blender-authored (assets/blender/westvillage/west-village-g.blend -> assets/glb/
// westvillage/west-village-g.glb, built by research/buildings/west-village-g/facades.py). The meshes below are only the
// ?noglb fallback; meta, colliders and the label stay here.
// West Village G (西村G楼) — 450 Parker St (OSM name typo "West Villlage G"). Round-2 1:1 module (westvillage region).
// Spec: research/buildings/west-village-g/spec.md (+ facade-*.json). Massing: OSM w87905237 + BPDA BOS-UXBLK-5UXPR-OPEIY
// (photogrammetric, roof 21.5-21.8 m) / BOS-VSTO1-6G61Y-ARONN (CyberCity 24.0 m + rooftop box 26.2 m).
// Curved slab: a saw-toothed outer arc (7 segments of ~14.5 m, facing NW toward WV H) wraps a concave inner face on the
// south-east courtyard (pitch); short NE end on the plaza off Huntington Ave, a SW wing ending at the WV A side.
// 6 storeys (tall ground 4.8 + 5 x 3.1, parapet to 21.6 m): uniform salmon cast stone in fine horizontal courses,
// white-framed pale punched windows (alternating wide 2-light / narrow), a 2-window light-grey bay group near the NE corner
// of the SE face, a ~10 m ribbon-glazed lounge stack on the west knee (f5/f6) with light sill bands and a canopy band
// over the ground storey, thin dark metal cap, flat dark roof with a small penthouse box + white duct runs.
// References: Mapillary 368772954575007 / 291248599329170 (NE corner, SE + NE faces), 1832181398092160, 1886375322711447,
// 1225231756695550 / 822609627614183 / 2347289006055911 (west knee from Parker St), BPDA ortho 2023, Esri (reference only).
// The outer NW arc is not visible from any public image (hidden behind WV H) -> typical rhythm from the other faces.
import * as THREE from 'three';
import { getKit } from './_kit/index.js';

export const meta = {
  name: 'West Village G', zh: '西村G楼', region: 'westvillage',
  sources: ['mapillary:368772954575007', 'mapillary:291248599329170', 'mapillary:1832181398092160', 'mapillary:1886375322711447',
    'mapillary:1225231756695550', 'mapillary:822609627614183', 'mapillary:2347289006055911', 'mapillary:1169745085524378',
    'bpda:BOS-UXBLK-5UXPR-OPEIY', 'bpda:BOS-VSTO1-6G61Y-ARONN', 'bpda:ortho-2023', 'esri:world-imagery (reference only)'],
};
export const replaces = ['w87905237'];

// ------------------------------------------------------------------ palette (sampled; see spec.md)
const STONE = '#cf987c';          // salmon cast stone (house tone: shade #c48d72 / sun #d49c7c)
const TRIM = '#d9cfc2';           // light coping / sill bands
const SASH = '#eceae4';           // white window frames
const GLASS = '#7f939e';          // pale grey glass (reads light / reflective in refs)
const PANEL = '#c9c8c2';          // light grey panel between the paired bay windows
const SF_FRAME = '#d6d9d9', SF_GLASS = '#6f7f86';

// ------------------------------------------------------------------ vertical rhythm
const G = 4.8, FH = 3.1, NUP = 5, TOPF = G + NUP * FH;      // 20.3
const COPE = 21.45, CAP0 = 21.55, CAP1 = 21.7, ROOF = 21.6;

// key points (OSM w87905237)
const NE = [-170.4, 139.2];        // NE corner (SE face x NE end)
const KNEE = [-247.5, 190.1];      // west knee: ribbon-glazed lounge stack centred here
const NE_END = [[-170.4, 139.2], [-188.8, 130.5]];
const SE_FACE = [[-205.3, 157.0], [-170.4, 139.2]];

function stoneTexture(T = 2.4) {
  const N = 512, px = N / T, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d');
  const course = 0.6 * px, joint = 1.5 * px;
  let seed = 11; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const base = new THREE.Color(STONE);
  for (let r = 0, y = 0; y < N - 0.5; r++, y += course) {
    for (let x = -(r % 2) * joint / 2; x < N; x += joint) {
      g.fillStyle = '#' + base.clone().multiplyScalar(0.985 + R() * 0.03).getHexString();
      g.fillRect(x, y, joint, course);
      g.fillStyle = 'rgba(60,30,20,0.06)'; g.fillRect(x, y, 1, course);
    }
    g.fillStyle = 'rgba(70,35,20,0.035)'; g.fillRect(0, y + course / 2, N, course / 2);   // faint two-tone coursing (overcast refs)
    g.fillStyle = 'rgba(60,30,20,0.13)'; g.fillRect(0, y, N, 1.2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / T, 1 / T); t.anisotropy = 8;
  return t;
}

const d2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const same = (e, seg) => (d2(e.a, seg[0]) < 0.6 && d2(e.b, seg[1]) < 0.6) || (d2(e.a, seg[1]) < 0.6 && d2(e.b, seg[0]) < 0.6);

export async function build(ctx) {
  const K = getKit(ctx), B = K.builder('west-village-g');
  const fp = K.footprint('w87905237');
  if (!fp) { console.warn('[b/westvillage/west-village-g] footprint w87905237 missing'); return; }
  const P = fp.p;

  // ---- materials (own keys)
  const mStone = K.mat('wvgStone', { color: STONE, tex: 'plain', T: 2.4, rough: 0.86 });
  if (!mStone.userData.wvgTex) { if (mStone.map) mStone.map.dispose(); mStone.map = stoneTexture(); mStone.userData.wvgTex = true; mStone.needsUpdate = true; }
  K.mat('wvgTrim', { color: TRIM, rough: 0.8 });
  K.mat('wvgCap', { color: '#4e4a47', rough: 0.6, metal: 0.25 });
  K.mat('wvgRoof', { color: '#3f3f3e', rough: 0.95 });
  K.mat('wvgUnit', { color: '#d9dbd8', rough: 0.7, metal: 0.1 });
  const S = 'wvgStone';

  // ---- atlas cells (sized like the openings)
  const WIDE = { w: 1.5, h: 1.95, sill: 0.7 }, NARROW = { w: 0.8, h: 1.95, sill: 0.7 }, SINGLE = { w: 1.2, h: 2.0, sill: 0.65 };
  const cWide = K.cell({ type: 'glass', cw: 1.5, ch: 1.95, glass: GLASS, frame: SASH, frameW: 0.07, mv: 1, mh: [0.3], blinds: 0.4 });
  const cNarrow = K.cell({ type: 'glass', cw: 0.8, ch: 1.95, glass: GLASS, frame: SASH, frameW: 0.07, mv: 0, mh: [0.3], blinds: 0.4 });
  const cSingle = K.cell({ type: 'glass', cw: 1.2, ch: 2.0, glass: GLASS, frame: SASH, frameW: 0.07, mv: 0, mh: [0.3], blinds: 0.4 });
  const cBayWin = K.cell({ type: 'glass', cw: 1.3, ch: 2.35, glass: GLASS, frame: SASH, frameW: 0.07, mv: 1, mh: [0.25], blinds: 0.35 });
  const cBayPanel = K.cell({ cw: 0.55, ch: 2.35, wall: PANEL, tex: 'plain' });
  const cGround = K.cell({ type: 'glass', cw: 1.5, ch: 2.9, glass: GLASS, frame: SASH, frameW: 0.07, mv: 1, mh: [0.75], blinds: 0.3 });
  const cRibbon = K.cell({ type: 'glass', cw: 1.45, ch: 2.25, glass: GLASS, frame: SASH, frameW: 0.08, mv: 0, mh: [0.28], blinds: 0.3 });
  const cStore = K.cell({ type: 'glass', cw: 1.3, ch: 3.6, glass: SF_GLASS, frame: SF_FRAME, frameW: 0.07, mv: 0, mh: [0.05, 0.72], blinds: 0.15 });
  const cDoor = K.cell({ cw: 2.0, ch: 3.6, wall: SF_FRAME, tex: 'plain', openings: [{ r: [0.08, 0.0, 1.92, 2.45], kind: 'door', frame: SF_FRAME, mv: 1, mh: [] }, { r: [0.08, 2.55, 1.92, 3.52], glass: SF_GLASS, frame: SF_FRAME, mv: 1, mh: [] }] });

  const sill = { k: 'wvgTrim', h: 0.07, out: 0.06, ext: 0.05 };
  const slab = (e, u0, u1, y0, y1, out, inset, k) => { const [cx, cz] = K.at(e, (u0 + u1) / 2, (out - inset) / 2); B.box(u1 - u0, y1 - y0, out + inset, cx, y0, cz, e.angle, k); };
  const top = (e) => {
    B.wall(e, 0, e.len, TOPF, COPE, S);
    slab(e, -0.03, e.len + 0.03, COPE, CAP0, 0.08, 0.3, 'wvgTrim');
    slab(e, -0.05, e.len + 0.05, CAP0, CAP1, 0.12, 0.3, 'wvgCap');
  };
  const upper = (e, u0, u1, win, depth = 0.12) => B.punched(e, { u0, u1, y0: G, y1: TOPF, cols: 1, rows: NUP, wall: S, win: typeof win === 'function' ? win : { ...win, depth }, sill, litP: 0.35 });
  const groundPunch = (e, u0, u1) => B.punched(e, { u0, u1, y0: 0, y1: G, cols: 1, rows: 1, wall: S, win: { w: 1.5, h: 2.9, sill: 0.9, cell: cGround, depth: 0.15 }, sill, litP: 0.45 });
  const groundStore = (e, u0, u1, door = false) => {
    B.wall(e, u0, u1, 0, 0.35, 'wvgTrim');
    const n = door ? 1 : Math.max(1, Math.round((u1 - u0) / 1.3));
    B.grid(e, { u0, u1, y0: 0.35, y1: 3.95, cols: n, rows: 1, cell: door ? cDoor : cStore, off: 0, litP: 0.7 });
    slab(e, u0 - 0.01, u1 + 0.01, 3.95, 4.08, 0.06, 0.05, 'alu');
    B.wall(e, u0, u1, 4.08, G, S);
  };
  /** ribbon-glazed bay u0..u1 on edge e: salmon spandrels, light sill band per floor, white-mullioned glazing */
  const ribbon = (e, u0, u1) => {
    const n = Math.max(1, Math.round((u1 - u0) / 1.45));
    for (let f = 0; f < NUP; f++) {
      const y = G + f * FH;
      B.wall(e, u0, u1, y, y + 0.78, S);
      slab(e, u0, u1, y + 0.72, y + 0.85, 0.1, 0, 'wvgTrim');
      B.grid(e, { u0, u1, y0: y + 0.85, y1: y + FH, cols: n, rows: 1, cell: cRibbon, off: 0.0, litP: 0.45 });
    }
  };

  // ---- facades
  const edges = K.edges(P, { minLen: 0.3 });
  let entrance = null;
  for (const e of edges) {
    const L = e.len;
    if (L < 4.5) {                                     // saw-tooth jogs / notch returns: solid stone (narrow window if >= 2.5 m)
      if (L >= 2.5) { upper(e, 0, L, { ...NARROW, cell: cNarrow }); B.wall(e, 0, L, 0, G, S); } else B.wall(e, 0, L, 0, TOPF, S);
      top(e); continue;
    }
    // NE end (20.35 m): 7 columns of single tall windows, tall ground windows
    if (same(e, NE_END)) {
      const n = 7, bw = L / n;
      for (let c = 0; c < n; c++) { upper(e, c * bw, (c + 1) * bw, { ...SINGLE, cell: cSingle }); groundPunch(e, c * bw, (c + 1) * bw); }
      top(e); continue;
    }
    // SE face toward the plaza / courtyard (39.2 m): wide window next to the NE corner, light-grey 2-window bay group
    // (floors 2-5) 6-9.6 m from the corner, entrance lobby storefront below; alternating wide/narrow to the west
    if (same(e, SE_FACE)) {
      const fromNE = d2(e.a, NE) < 1 ? (u) => u : (u) => L - u;     // u measured from the NE corner
      const toU = (s0, s1) => { const a = fromNE(s0), b = fromNE(s1); return [Math.min(a, b), Math.max(a, b)]; };
      let [u0, u1] = toU(0, 2.6); upper(e, u0, u1, { ...WIDE, cell: cWide }); groundPunch(e, u0, u1);
      [u0, u1] = toU(2.6, 6.0); upper(e, u0, u1, { ...NARROW, cell: cNarrow }); groundStore(e, u0, u1);
      // bay group
      [u0, u1] = toU(6.0, 9.8);
      B.punched(e, { u0, u1, y0: G, y1: TOPF, cols: 1, rows: NUP, wall: S, sill, litP: 0.4,
        win: (c, r) => (r === NUP - 1 ? { ...WIDE, cell: cWide, depth: 0.12 } : { w: 3.25, h: 2.35, sill: 0.45, depth: 0.08, cell: null }) });
      for (let f = 0; f < NUP - 1; f++) {
        const y = G + f * FH + 0.45, eu = (u0 + u1) / 2, de = -0.08;
        B.grid(e, { u0: eu - 1.625, u1: eu - 0.275, y0: y, y1: y + 2.35, cols: 1, rows: 1, cell: cBayWin, off: de, litP: 0.4 });
        B.grid(e, { u0: eu - 0.275, u1: eu + 0.275, y0: y, y1: y + 2.35, cols: 1, rows: 1, cell: cBayPanel, off: de });
        B.grid(e, { u0: eu + 0.275, u1: eu + 1.625, y0: y, y1: y + 2.35, cols: 1, rows: 1, cell: cBayWin, off: de, litP: 0.4 });
      }
      [u0, u1] = toU(6.0, 9.8); groundStore(e, u0, u1);
      const rest0 = 9.8, rest1 = L, n = Math.round((rest1 - rest0) / 2.9), bw = (rest1 - rest0) / n;
      { const [a, b] = toU(rest0, rest0 + bw); groundStore(e, a, b, true); entrance = { e, u: (a + b) / 2 }; }
      for (let c = 0; c < n; c++) {
        const [a, b] = toU(rest0 + c * bw, rest0 + (c + 1) * bw);
        upper(e, a, b, c % 2 ? { ...WIDE, cell: cWide } : { ...NARROW, cell: cNarrow });
        if (c === 0) continue;                                 // entrance bay handled above
        if (c < 7) groundStore(e, a, b); else groundPunch(e, a, b);   // long lounge glazing on the east half (ref f13_1)
      }
      top(e); continue;
    }
    // everything else: 2.9 m bays alternating wide / narrow; ribbon lounge stack within 5 m of the west knee
    const n = Math.max(1, Math.round(L / 2.9)), bw = L / n;
    let rib0 = null, rib1 = null;
    for (let c = 0; c < n; c++) {
      const u0 = c * bw, u1 = u0 + bw, mid = K.at(e, (u0 + u1) / 2);
      if (d2(mid, KNEE) < 5.2) { rib0 = rib0 === null ? u0 : Math.min(rib0, u0); rib1 = rib1 === null ? u1 : Math.max(rib1, u1); continue; }
      upper(e, u0, u1, c % 2 ? { ...NARROW, cell: cNarrow } : { ...WIDE, cell: cWide });
      groundPunch(e, u0, u1);
    }
    if (rib0 !== null) {
      ribbon(e, rib0, rib1);
      groundStore(e, rib0, rib1);
      slab(e, rib0 - 0.3, rib1 + 0.3, G - 0.55, G - 0.1, 0.7, 0, S);       // canopy band over the ground storey (refs f5/f7)
      B.wall(e, rib0, rib1, G - 0.1, G, S);
    }
    top(e);
  }

  // ---- entrance: canopy, downlights, signage (sign text/position not legible in refs -> modest bronze letters)
  if (entrance) {
    const { e, u } = entrance;
    slab(e, u - 1.6, u + 1.6, 4.1, 4.3, 1.4, 0, 'wvgCap');
    for (const du of [-0.8, 0.8]) { const [x, z] = K.at(e, u + du, 0.9); B.box(0.35, 0.04, 0.35, x, 4.06, z, e.angle, 'lamp'); }
    const [sx, sz] = K.at(e, u, 0.02); B.sign('WEST VILLAGE G', { x: sx, z: sz, y: 4.35, rotY: e.angle, h: 0.32, style: 'bronze' });
  }

  // ---- roof: flat dark membrane, penthouse box (BPDA 26.2 m at (-231.5, 200.4)), white duct runs + vents (Esri)
  B.flat(P, ROOF, 'wvgRoof');
  const r7 = Math.atan2(15.4, 31.8);                // SW wing axis
  B.roofUnits([[-231.4, 200.3, 4.6, 4.6, 2.3, -r7]], ROOF, 'mech');
  B.roofUnits([[-231.6, 200.5, 2.8, 2.8, 4.6, -r7]], ROOF, 'wvgUnit');
  const duct = (a, b, w = 0.9, h = 0.8) => { const e = K.edge(a, b); const [cx, cz] = K.at(e, e.len / 2); B.box(e.len, h, w, cx, ROOF, cz, e.angle, 'wvgUnit'); };
  duct([-207.5, 140.0], [-203.5, 141.8]); duct([-205.3, 141.0], [-202.5, 147.5]);
  duct([-237.2, 161.0], [-228.5, 164.6]); duct([-229.0, 164.2], [-227.8, 166.5]);
  duct([-240.0, 180.0], [-232.0, 181.5]); duct([-236.0, 180.8], [-236.6, 186.0]);
  B.roofUnits([[-196, 145, 0.7, 0.7, 0.6, 0], [-212, 151, 0.7, 0.7, 0.6, 0], [-222, 160, 0.7, 0.7, 0.6, 0], [-233, 172, 0.7, 0.7, 0.6, 0],
    [-240, 193, 0.7, 0.7, 0.6, 0], [-226, 207, 0.7, 0.7, 0.6, 0], [-218, 211, 0.7, 0.7, 0.6, 0], [-185, 137, 0.7, 0.7, 0.6, 0]], ROOF, 'mech');

  ctx.colliders.addPolygon(P, 0, CAP1);
  const res = B.flush();
  K.label({ name: 'West Village G', zh: '西村G楼', poly: P, teleport: { x: -134.7, z: 143.9, yaw: 97 } });
  console.log('[b/westvillage/west-village-g]', 'draw calls', res.drawCalls, 'tris', Math.round(res.tris));
}
