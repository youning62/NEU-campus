// Badger & Rosen SquashBusters Center (Northeastern / SquashBusters, 2003), 795 Columbus Ave, tucked between the
// Columbus Parking Garage (NW wall shared) and the Southwest Corridor park playground. Round-2 1:1 rebuild.
// Spec: research/buildings/squashbusters/spec.md (+ facades/*.json). References: Mapillary panoramas 2593308901093698,
// 1843198730169160, 1476440641008911 (south / entrance front), 2219305359013298, 1765931001300311, 1790712009736504,
// 2355062351947813 (curved east side from the SW Corridor path), BPDA 2023 ortho + BPDA 3D massing (plan, heights).
//
// What the references show (and what is modelled):
//  - FOOTPRINT: OSM's east side is ~3 m too far east. The BPDA massing, the BPDA ortho and the photos (the entrance
//    front measures 10.8 m wide in two frontal panoramas, OSM says 14.4 m) agree, so the curved east facade and the
//    entrance front follow BPDA. The north / NW / SW edges follow OSM. The NW wall is shared with the garage and is
//    NOT built here (the garage is taller and owns that wall).
//  - MASSING: a tall squash-court hall (top ~19.3 m) in the middle, with a translucent clerestory band at the top of
//    its south and east faces. Lower 14 m wings wrap it to the north and west (three rooftop AHUs on the west wing).
//    A 12.8 m entrance block at the south end is raised over a recessed, glazed ground-floor lobby on round columns.
//  - ENTRANCE FRONT (SSE): silver metal panels. A 2-row curtain band (7 modules) wraps the SE corner, with a stair
//    behind its west end (diagonal stringers read through the glass) and a small window above it. The fascia
//    lettering reads "SquashBusters at Northeastern". A canted blade projects from the SE top corner.
//  - CURVED EAST SIDE: silver horizontal-joint panels over a dark glazed ground band, with small square windows.
//  - The SW (alley) and N sides have no imagery; they get plain panels with service doors and louvres.
import { makeKit, label, signs, THREE, canvasTexture, rng } from './_kit/index.js';
import { signedArea } from '../../../core/util.js';

export const meta = {
  name: 'Badger & Rosen SquashBusters Center',
  zh: '巴杰与罗森壁球中心',
  region: 'columbus',
  sources: [
    'mapillary:2593308901093698', 'mapillary:1843198730169160', 'mapillary:1476440641008911',
    'mapillary:2219305359013298', 'mapillary:1765931001300311', 'mapillary:1790712009736504', 'mapillary:2355062351947813',
    'bpda:BOS-V1V6W-B4ZCE-O387S', 'bpda:2023 orthophoto (PDDL)', 'esri:World Imagery (reference only)',
  ],
};
export const replaces = ['w181014014'];

// ------------------------------------------------------------------ measured plan (game coords)
// Outline: OSM for N / NW / SW, BPDA for the curved east side and the entrance front.
const FULL = [
  [263.3, 149.4], [272.7, 150.6], [271.8, 162.5], [271.9, 166.9], [272.3, 172.6], [272.9, 178.3], [273.8, 184.7],
  [275.1, 191.4], [276.6, 197.4], [278.6, 204.0], [268.5, 208.2], [259.3, 199.8], [261.5, 197.3], [237.4, 176.4],
];
// court hall (tall box): north line z 163.3, west edge per BPDA / ortho, slanted south line to the east vertex 275.1,191.4
const HALL = [[257.0, 163.3], [271.83, 163.3], [271.9, 166.9], [272.3, 172.6], [272.9, 178.3], [273.8, 184.7], [275.1, 191.4], [259.0, 194.2]];
// entrance block
const FRONT = [[259.0, 194.2], [275.1, 191.4], [276.6, 197.4], [278.6, 204.0], [268.5, 208.2], [259.3, 199.8], [261.5, 197.3]];
// L-shaped 14 m wing (north part + west wing along the garage)
const WING = [[263.3, 149.4], [272.7, 150.6], [271.83, 163.3], [257.0, 163.3], [259.0, 194.2], [261.5, 197.3], [237.4, 176.4]];

const H_WING = 14.0, H_HALL = 19.3, H_FRONT = 12.6, PARA = 0.55;
const SOFFIT = 4.0;            // underside of the raised entrance box
const BAND = 3.4;              // top of the dark glazed ground band on the east side
const GLASS0 = 6.1, TRANSOM = 7.5, GLASS1 = 10.1;   // entrance curtain band

// ------------------------------------------------------------------ small geometry toolkit
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const lenOf = (v) => Math.hypot(v[0], v[1]);
const ORIENT = Math.sign(signedArea(FULL)) || 1;   // all rings here run the same way as FULL (positive area)
/** frame of a wall run a->b, a = LEFT end seen from outside (facade convention): P(u, y, w) with w > 0 = outward */
function frame(a, b) {
  const d = sub(b, a), L = lenOf(d), t = [d[0] / L, d[1] / L];
  const n = [-t[1], t[0]];
  return { a, b, L, t, n, P: (u, y, w = 0) => [a[0] + t[0] * u + n[0] * w, y, a[1] + t[1] * u + n[1] * w] };
}
function quadGeo(p0, p1, p2, p3, hint, uv) { // p0..p3 CCW seen from the front (hint = approximate outward normal)
  const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], e2 = [p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]];
  let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  const l = Math.hypot(...n) || 1; n = n.map((v) => v / l);
  let q = [p0, p1, p2, p3], U = uv;
  if (hint && n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) { q = [p0, p3, p2, p1]; U = [uv[0], uv[3], uv[2], uv[1]]; n = n.map((v) => -v); }
  const pos = [...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]];
  const uvs = [...U[0], ...U[1], ...U[2], ...U[0], ...U[2], ...U[3]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([...n, ...n, ...n, ...n, ...n, ...n], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return g;
}

function makeTools(K) {
  /** face-parallel rectangle at depth w (u0..u1 x y0..y1), facing outward (or inward with dir = -1) */
  const rect = (key, F, u0, u1, y0, y1, w = 0, U0 = 0, dir = 1) => {
    const n3 = [F.n[0] * dir, 0, F.n[1] * dir];
    K.add(key, quadGeo(F.P(u0, y0, w), F.P(u1, y0, w), F.P(u1, y1, w), F.P(u0, y1, w), n3,
      [[U0 + u0, y0], [U0 + u1, y0], [U0 + u1, y1], [U0 + u0, y1]]));
  };
  /** perpendicular reveal side at u from depth w0 to w1 (normal along +t (side = 1) or -t) */
  const side = (key, F, u, y0, y1, w0, w1, s) => {
    K.add(key, quadGeo(F.P(u, y0, w1), F.P(u, y0, w0), F.P(u, y1, w0), F.P(u, y1, w1), [F.t[0] * s, 0, F.t[1] * s],
      [[w1, y0], [w0, y0], [w0, y1], [w1, y1]]));
  };
  /** horizontal strip (reveal head / sill / soffit) at height y between u0..u1, depth w0..w1, facing up (s=1) or down */
  const horiz = (key, F, u0, u1, y, w0, w1, s) => {
    K.add(key, quadGeo(F.P(u0, y, w0), F.P(u1, y, w0), F.P(u1, y, w1), F.P(u0, y, w1), [0, s, 0],
      [[u0, w0], [u1, w0], [u1, w1], [u0, w1]]));
  };
  /** box aligned with the frame: u0..u1, y0..y1, w0..w1 */
  const fbox = (key, F, u0, u1, y0, y1, w0, w1) => {
    rect(key, F, u0, u1, y0, y1, w1); rect(key, F, u0, u1, y0, y1, w0, 0, -1);
    side(key, F, u0, y0, y1, w0, w1, -1); side(key, F, u1, y0, y1, w0, w1, 1);
    horiz(key, F, u0, u1, y1, w0, w1, 1); if (y0 > 0.05) horiz(key, F, u0, u1, y0, w0, w1, -1);
  };
  /** wall plane u0..u1 x y0..y1 with rectangular openings [{u0,u1,y0,y1,recess,fill,revealKey}] */
  const wall = (key, F, u0, u1, y0, y1, holes = [], U0 = 0) => {
    const ys = new Set([y0, y1]);
    for (const h of holes) { ys.add(Math.max(y0, Math.min(y1, h.y0))); ys.add(Math.max(y0, Math.min(y1, h.y1))); }
    const Y = [...ys].sort((p, q) => p - q);
    for (let i = 0; i < Y.length - 1; i++) {
      const ya = Y[i], yb = Y[i + 1]; if (yb - ya < 1e-3) continue;
      const cut = holes.filter((h) => h.y0 <= ya + 1e-4 && h.y1 >= yb - 1e-4).map((h) => [h.u0, h.u1]).sort((p, q) => p[0] - q[0]);
      let u = u0;
      for (const [c0, c1] of cut) { if (c0 > u + 1e-3) rect(key, F, u, Math.min(c0, u1), ya, yb, 0, U0); u = Math.max(u, c1); }
      if (u1 > u + 1e-3) rect(key, F, u, u1, ya, yb, 0, U0);
    }
    for (const h of holes) {
      const r = h.recess ?? 0.2, rk = h.revealKey || key;
      side(rk, F, h.u0, h.y0, h.y1, -r, 0, 1); side(rk, F, h.u1, h.y0, h.y1, -r, 0, -1);
      horiz(rk, F, h.u0, h.u1, h.y1, -r, 0, -1); if (h.y0 > 0.05) horiz(rk, F, h.u0, h.u1, h.y0, -r, 0, 1);
      if (h.fill) rect(h.fill, F, h.u0, h.u1, h.y0, h.y1, -r, U0);
    }
  };
  /** mullion grid on an opening: verticals every module, horizontals at given ys */
  const mullions = (key, F, u0, u1, y0, y1, w, nV, hYs = [], mw = 0.07, md = 0.09) => {
    for (let i = 0; i <= nV; i++) { const u = u0 + ((u1 - u0) * i) / nV; fbox(key, F, u - mw / 2, u + mw / 2, y0, y1, w, w + md); }
    for (const y of hYs) fbox(key, F, u0, u1, y - mw / 2, y + mw / 2, w, w + md);
  };
  return { rect, side, horiz, fbox, wall, mullions };
}

/** per-edge inward offset of a ring (nearly collinear joints with different offsets get a small step) */
function offsetRing(P, offs) {
  const n = P.length, lines = [];
  for (let i = 0; i < n; i++) {
    const F = frame(P[i], P[(i + 1) % n]), d = (offs[i] || 0) * ORIENT;   // ring order: frame normal points inward
    lines.push({ p: [P[i][0] + F.n[0] * d, P[i][1] + F.n[1] * d], q: [P[(i + 1) % n][0] + F.n[0] * d, P[(i + 1) % n][1] + F.n[1] * d], t: F.t });
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const A = lines[(i - 1 + n) % n], B = lines[i];
    const cr = A.t[0] * B.t[1] - A.t[1] * B.t[0];
    if (Math.abs(cr) < 0.2 && (offs[(i - 1 + n) % n] || 0) !== (offs[i] || 0)) { out.push(A.q, B.p); continue; }
    if (Math.abs(cr) < 1e-6) { out.push(B.p); continue; }
    const w = sub(B.p, A.p), s = (w[0] * B.t[1] - w[1] * B.t[0]) / cr;
    out.push([A.p[0] + A.t[0] * s, A.p[1] + A.t[1] * s]);
  }
  return out;
}

// ------------------------------------------------------------------ procedural textures
function panelTexture() { // silver metal panels: 1 m horizontal joints, 4 m vertical joints; tile = 4 x 4 m
  return canvasTexture(256, 256, (g, w, h) => {
    const r = rng(31);
    g.fillStyle = '#c2c7ca'; g.fillRect(0, 0, w, h);
    for (let row = 0; row < 4; row++) { // each panel slightly different (oil-canning / reflection)
      for (let col = 0; col < 1; col++) {
        const v = (r() - 0.5) * 14; g.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 100})`;
        g.fillRect(0, row * h / 4, w, h / 4);
        const gr = g.createLinearGradient(0, row * h / 4, 0, (row + 1) * h / 4);
        gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0.06)');
        g.fillStyle = gr; g.fillRect(0, row * h / 4, w, h / 4);
      }
    }
    g.fillStyle = 'rgba(40,45,50,0.55)';
    for (let row = 0; row < 4; row++) g.fillRect(0, row * h / 4, w, 2);
    g.fillStyle = 'rgba(40,45,50,0.35)'; g.fillRect(0, 0, 2, h);
  }, { repeat: [0.25, 0.25] });
}
function clereTextures() { // translucent insulated panels (Kalwall-like) on a 1.8 x 1.2 m grid; tile 3.6 x 2.4 m
  const draw = (lit) => (g, w, h) => {
    g.fillStyle = lit ? '#b8b0a0' : '#dfe3e1'; g.fillRect(0, 0, w, h);
    g.strokeStyle = lit ? 'rgba(60,55,45,0.6)' : 'rgba(150,158,160,0.55)'; g.lineWidth = 1.5;
    for (let x = 0; x < w; x += w / 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }  // grid ribs
    for (let y = 0; y < h; y += h / 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = lit ? '#2a2620' : '#9aa1a4';
    g.fillRect(0, 0, 3, h); g.fillRect(w / 2, 0, 3, h); g.fillRect(0, 0, w, 3); g.fillRect(0, h / 2, w, 3); // panel frames
  };
  return { map: canvasTexture(256, 128, draw(false), { repeat: [1 / 3.6, 1 / 2.4] }), em: canvasTexture(256, 128, draw(true), { repeat: [1 / 3.6, 1 / 2.4] }) };
}
function lobbyTextures() { // 6 m x 4 m tile (u along the face, v = height): grey reflective glass over a lit interior
  const draw = (night) => (g, w, h) => {
    const r = rng(night ? 5 : 5);
    const ypx = (y) => h - (y / 4) * h;
    if (night) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); } else {
      const gr = g.createLinearGradient(0, 0, 0, h);   // sky/street reflection: lighter at the top
      gr.addColorStop(0, '#5a6670'); gr.addColorStop(0.45, '#3a4650'); gr.addColorStop(1, '#2e363d');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
    const a = night ? 1 : 0.22;
    g.fillStyle = night ? '#ffe9c8' : `rgba(235,225,205,${a})`; g.fillRect(0, ypx(3.55), w, ypx(3.35) - ypx(3.55));   // ceiling light strip
    for (let x = 12; x < w; x += 48) { g.fillStyle = night ? '#fff4dc' : `rgba(250,245,230,${a})`; g.fillRect(x, ypx(3.7), 22, 6); }  // downlights
    g.fillStyle = night ? '#a07a50' : `rgba(150,120,85,${a * 0.7})`; g.fillRect(0, ypx(3.3), w, ypx(0.9) - ypx(3.3));    // warm interior wall
    g.fillStyle = night ? '#5a4632' : `rgba(90,72,55,${a * 0.8})`; g.fillRect(w * 0.3, ypx(1.1), w * 0.35, ypx(0) - ypx(1.1)); // reception desk
    for (let i = 0; i < 5; i++) { const x = r() * w; g.fillStyle = night ? '#3a2e22' : `rgba(40,40,40,${a * 0.6})`; g.fillRect(x, ypx(1.8), 10, ypx(0) - ypx(1.8)); } // people / posts
    g.fillStyle = night ? '#000' : 'rgba(20,24,28,0.5)'; g.fillRect(0, ypx(0.9), w, 3);
  };
  return { map: canvasTexture(256, 192, draw(false), { repeat: [1 / 6, 1 / 4] }), em: canvasTexture(256, 192, draw(true), { repeat: [1 / 6, 1 / 4] }) };
}
function roofTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    const r = rng(9);
    g.fillStyle = '#6c7174'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { const v = 80 + r() * 50; g.fillStyle = `rgba(${v},${v + 3},${v + 6},0.25)`; g.fillRect(r() * w, r() * h, 3, 3); }
    g.fillStyle = 'rgba(30,32,34,0.25)'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 1); // membrane seams (8 m tile / 1 m)
  }, { repeat: [1 / 8, 1 / 8] });
}

// ------------------------------------------------------------------ build
export async function build(ctx) {
  const K = makeKit(ctx, 'squashbusters');
  const T = makeTools(K);
  const S = signs(ctx);

  // private materials (6) + shared aluminum, metalDark, concreteLight + 1 sign page = 10 draw calls
  K.defMat('sbPanel', new THREE.MeshStandardMaterial({ map: panelTexture(), color: 0xf2f5f7, roughness: 0.55, metalness: 0.12 }));
  K.defMat('sbRoof', new THREE.MeshStandardMaterial({ map: roofTexture(), roughness: 0.95 }));
  const glass = new THREE.MeshStandardMaterial({ color: 0x5e8a94, roughness: 0.15, metalness: 0.15 });
  const ct = clereTextures();
  const clere = new THREE.MeshStandardMaterial({ map: ct.map, emissiveMap: ct.em, color: 0xffffff, roughness: 0.6, metalness: 0.05 });
  K.defMat('sbGlass', glass); K.defMat('sbClere', clere);
  // storefront glass of the recessed lobby / east ground band: reflective grey (#3a4650) with the lit interior behind it
  // (ceiling light strip, warm interior, reception desk) baked into the map; the emissive map lights it up at night
  const lt = lobbyTextures();
  const lobbyGlass = new THREE.MeshStandardMaterial({ map: lt.map, emissiveMap: lt.em, color: 0xffffff, roughness: 0.12, metalness: 0.1 });
  K.defMat('sbLobby', lobbyGlass, { cast: false });
  const daySky = new THREE.Color('#a7c2cf'), nightIn = new THREE.Color('#ffe0b0'), dayCl = new THREE.Color('#ffffff'), nightCl = new THREE.Color('#fff1d6');
  ctx.time.onChange((t) => { // glass: fake sky reflection by day (no env map), warm interior light at night
    const n = t.night;
    glass.emissive.copy(daySky).lerp(nightIn, n); glass.emissiveIntensity = 0.3 * (1 - n) + 0.85 * n;
    clere.emissive.copy(dayCl).lerp(nightCl, n); clere.emissiveIntensity = 0.12 * (1 - n) + 1.1 * n;
    lobbyGlass.emissive.copy(dayCl).lerp(nightIn, n); lobbyGlass.emissiveIntensity = 0.15 * (1 - n) + 1.2 * n;
  });

  const P = 'sbPanel', AL = 'aluminum', DK = 'metalDark', IN = 'sbLobby', GL = 'sbGlass', CL = 'sbClere';
  // ring edge i (poly[i] -> poly[i+1]) as a facade frame (reversed so that a = left seen from outside); F.s/F.e = ring start/end
  const ring = (poly) => poly.map((a, i) => { const b = poly[(i + 1) % poly.length], F = frame(b, a); F.s = a; F.e = b; return F; });
  const isSharedNW = (F) => Math.abs(F.s[0] - 237.4) < 0.2 && Math.abs(F.e[0] - 263.3) < 0.2;   // garage party wall

  // ---------------------------------------------------------------- roofs, parapet caps
  const roofDeck = (poly, h) => K.flat(poly, h - PARA, 'sbRoof');
  roofDeck(WING, H_WING); roofDeck(HALL, H_HALL); roofDeck(FRONT, H_FRONT);
  const capRing = (poly, h, skip = () => false) => {
    for (const F of ring(poly)) {
      if (skip(F)) continue;
      T.fbox(AL, F, -0.05, F.L + 0.05, h, h + 0.08, -0.35, 0.05);                  // white coping (reads in the aerial)
      T.rect(P, F, 0, F.L, h - PARA, h, -0.3, 0, -1);                             // inner face of parapet
    }
  };

  // ---------------------------------------------------------------- 14 m wing (north part + west wing)
  {
    // WING edges: 0 north, 1 east (north part), 2/3 against the hall, 4 inside the entrance block, 5 SW alley, 6 garage
    ring(WING).forEach((F, i) => {
      if (i === 0) {            // north wall (no imagery): panels, service door, louvre, high strip window
        T.wall(P, F, 0, F.L, 0, H_WING, [
          { u0: 2.0, u1: 3.8, y0: 0, y1: 2.6, recess: 0.15, fill: DK },
          { u0: 5.0, u1: 7.6, y0: 1.2, y1: 2.8, recess: 0.1, fill: 'louver' },
          { u0: 1.5, u1: 8.0, y0: 10.6, y1: 11.6, recess: 0.15, fill: GL },
        ]);
        T.mullions(AL, F, 1.5, 8.0, 10.6, 11.6, -0.15, 5);
      } else if (i === 1) {              // east wall of the north part (start of the curve): dark glazed band + panels
        T.wall(P, F, 0, F.L, BAND, H_WING, [{ u0: 3.0, u1: 9.5, y0: 4.2, y1: 5.0, recess: 0.15, fill: GL }, { u0: 6.2, u1: 7.4, y0: 8.6, y1: 9.8, recess: 0.15, fill: GL }]);
      } else if (i === 5) {              // SW alley wall: panels, two service doors, louvres
        T.wall(P, F, 0, F.L, 0, H_WING, [
          { u0: 4.0, u1: 5.8, y0: 0, y1: 2.6, recess: 0.15, fill: DK },
          { u0: 14.0, u1: 17.0, y0: 0, y1: 3.2, recess: 0.15, fill: DK },
          { u0: 20.0, u1: 23.0, y0: 6.0, y1: 7.8, recess: 0.1, fill: 'louver' },
          { u0: 8.0, u1: 11.0, y0: 6.0, y1: 7.8, recess: 0.1, fill: 'louver' },
        ]);
      }
    });
    capRing(WING, H_WING, (F) => isSharedNW(F) || F.s[0] === 271.83 || F.s[0] === 257.0 || F.s[0] === 259.0);
  }

  // ---------------------------------------------------------------- dark glazed ground band along the curved east side
  // (inset 0.5 m under the panel wall; ground floor of the north part + hall)
  const EAST = [[272.7, 150.6], [271.8, 162.5], [271.9, 166.9], [272.3, 172.6], [272.9, 178.3], [273.8, 184.7], [275.1, 191.4]];
  {
    let U = 0;
    for (let i = 0; i < EAST.length - 1; i++) {
      const F = frame(EAST[i + 1], EAST[i]);
      T.rect(IN, F, 0, F.L, 0, BAND, -0.5, U);                          // glazing (dark by day, warm at night)
      T.horiz(P, F, 0, F.L, BAND, -0.5, 0, -1);                          // soffit
      const n = Math.max(1, Math.round(F.L / 1.6));
      T.mullions(DK, F, 0, F.L, 0, BAND, -0.5, n, [2.6], 0.08, 0.08);
      U += F.L;
    }
  }

  // ---------------------------------------------------------------- court hall (19.3 m)
  {
    const E = ring(HALL);
    let U = 0;
    for (const F of E) {
      const east = F.s[0] >= 271.8 && F.e[0] >= 271.8 && F.s[1] < F.e[1] && F.s[1] >= 163.3;
      if (east) {                         // curved east face: panels from the ground band up, clerestory at the top
        const holes = [{ u0: 0, u1: F.L, y0: 16.8, y1: 18.6, recess: 0.12, fill: CL }];
        const mid = U + F.L / 2;
        if (Math.abs(mid - 14.5) < F.L / 2) holes.push({ u0: F.L / 2 - 0.6, u1: F.L / 2 + 0.6, y0: 9.4, y1: 10.6, recess: 0.2, fill: GL });
        T.wall(P, F, 0, F.L, BAND, H_HALL, holes, U);
        T.mullions(AL, F, 0, F.L, 16.8, 18.6, -0.12, Math.max(1, Math.round(F.L / 1.8)), [], 0.06, 0.06);
        U += F.L;
      } else if (F.s[0] === 275.1) {      // south face above the entrance block: panels + clerestory band
        T.wall(P, F, 0, F.L, H_FRONT - PARA, H_HALL, [{ u0: 0.6, u1: F.L - 0.6, y0: 14.0, y1: 18.6, recess: 0.15, fill: CL }]);
        T.mullions(AL, F, 0.6, F.L - 0.6, 14.0, 18.6, -0.15, Math.round((F.L - 1.2) / 1.8), [16.3], 0.07, 0.07);
      } else {                            // north + west faces above the 14 m wing
        T.rect(P, F, 0, F.L, H_WING - PARA, H_HALL);
      }
    }
    capRing(HALL, H_HALL);
  }

  // ---------------------------------------------------------------- entrance block (raised box over recessed lobby)
  const FR = frame([268.5, 208.2], [278.6, 204.0]);       // entrance front (SSE), a = west end
  const FE1 = frame([278.6, 204.0], [276.6, 197.4]);      // east side, south part (a = SE corner)
  const FE2 = frame([276.6, 197.4], [275.1, 191.4]);      // east side, north part
  const FW = frame([259.3, 199.8], [268.5, 208.2]);       // west (alley) side
  const FJ = frame([261.5, 197.3], [259.3, 199.8]);       // short jog on the alley side
  const REC_F = 2.5, REC_E = 1.8;                          // lobby glazing set back from the box faces
  {
    // ---- front face (above the soffit)
    const holes = [
      { u0: 1.1, u1: 10.75, y0: GLASS0, y1: GLASS1, recess: 0.18, fill: GL },  // curtain band (wraps the SE corner)
      { u0: 0.4, u1: 1.0, y0: GLASS0, y1: GLASS1, recess: 0.18, fill: GL },    // narrow stair slot
      { u0: 0.4, u1: 1.6, y0: 10.6, y1: 12.1, recess: 0.18, fill: GL },        // window at the stair head
    ];
    T.wall(P, FR, 0, FR.L, SOFFIT, H_FRONT, holes);
    T.mullions(AL, FR, 1.1, 10.75, GLASS0, GLASS1, -0.18, 7, [TRANSOM]);
    T.mullions(AL, FR, 0.4, 1.6, 10.6, 12.1, -0.18, 2, [11.35]);
    // stair flights behind the west end of the curtain (diagonal stringers read through the glass)
    for (const [ua, ya, ub, yb] of [[1.15, 6.1, 3.6, 7.9], [3.6, 7.9, 1.15, 9.7], [1.15, 9.7, 1.8, 10.1]]) {
      const n = 10;
      for (let k = 0; k < n; k++) {
        const u = ua + ((ub - ua) * (k + 0.5)) / n, y = ya + ((yb - ya) * (k + 0.5)) / n;
        T.fbox(AL, FR, u - Math.abs(ub - ua) / n / 2 - 0.02, u + Math.abs(ub - ua) / n / 2 + 0.02, y - 0.05, y + 0.05, -0.17, -0.15);
      }
    }
    // horizontal frame band over the glass and coping line
    T.fbox(AL, FR, 0, FR.L, GLASS1 + 0.05, GLASS1 + 0.25, 0, 0.08);
    T.fbox(AL, FR, 0, FR.L, SOFFIT, SOFFIT + 0.18, 0, 0.06);
    // fascia lettering (cap height ~0.35 m, spans u 1.5-9.4 like the photos)
    {
      const p = FR.P(5.45, 5.25, 0.04);
      S.add('SquashBusters at Northeastern', { x: p[0], y: p[1], z: p[2], rotY: Math.atan2(FR.n[0], FR.n[1]), h: 0.68, style: 'lettersDark' });
    }
    // ---- east side: curtain band wraps the corner, then panels
    T.wall(P, FE1, 0, FE1.L, SOFFIT, H_FRONT, [{ u0: -0.0, u1: 5.6, y0: GLASS0, y1: GLASS1, recess: 0.18, fill: GL }]);
    T.mullions(AL, FE1, 0.0, 5.6, GLASS0, GLASS1, -0.18, 4, [TRANSOM]);
    T.fbox(AL, FE1, 0, FE1.L, SOFFIT, SOFFIT + 0.18, 0, 0.06);
    T.rect(P, FE2, 0, FE2.L, SOFFIT, H_FRONT);
    T.fbox(AL, FE2, 0, FE2.L, SOFFIT, SOFFIT + 0.18, 0, 0.06);
    // top slab overhanging the east side (white edge seen from the SW Corridor path)
    T.fbox(AL, FE1, -0.6, FE1.L, H_FRONT - 0.05, H_FRONT + 0.25, 0, 0.7);
    // ---- alley sides: full height (lobby recess only near the front)
    T.wall(P, FW, 0, FW.L - REC_F * 1.1, 0, H_FRONT, [{ u0: 3.0, u1: 4.8, y0: 0, y1: 2.6, recess: 0.15, fill: DK }]);
    T.rect(P, FW, FW.L - REC_F * 1.1, FW.L, SOFFIT, H_FRONT);
    T.rect(P, FJ, 0, FJ.L, 0, H_FRONT);
    capRing(FRONT, H_FRONT, (F) => F.s[0] === 259.0);

    // ---- recessed ground floor: lobby glazing + soffit
    const G = offsetRing(FULL, [0, 0, 0, 0, 0, 0, 0, REC_E, REC_E, REC_F, 0, 0, 0, 0]);
    // G: vertex 7 (275.1,191.4) splits into [outer, inset]; lobby line = inset east-north point .. west-face point
    const lobby = G.slice(8, 12);
    let U = 0;
    for (let i = 0; i < lobby.length - 1; i++) {
      const F = frame(lobby[i + 1], lobby[i]);
      T.rect(IN, F, 0, F.L, 0, SOFFIT, 0, U);
      const n = Math.max(1, Math.round(F.L / 1.5));
      T.mullions(DK, F, 0, F.L, 0, SOFFIT, 0, n, [2.7], 0.08, 0.08);
      U += F.L;
    }
    // entrance doors (pair of glass doors at the centre of the front) - darker frames
    {
      const F = frame(lobby[lobby.length - 1], lobby[lobby.length - 2]);
      const uc = F.L * 0.55;
      // double doors: dark frame around two 0.9 m leaves, stiles, kick plates and pull handles
      T.fbox(DK, F, uc - 1.0, uc + 1.0, 2.45, 2.7, 0, 0.14);                      // header
      for (const u of [uc - 1.0, uc, uc + 1.0]) T.fbox(DK, F, u - 0.06, u + 0.06, 0, 2.45, 0, 0.14);   // jambs + meeting stile
      for (const s of [-1, 1]) {
        T.fbox(DK, F, uc + s * 0.5 - 0.45, uc + s * 0.5 + 0.45, 0, 0.25, 0, 0.1);   // kick plate
        T.fbox(AL, F, uc + s * 0.14 - 0.025, uc + s * 0.14 + 0.025, 0.8, 1.6, 0.12, 0.18); // vertical pull
      }
    }
    // soffit (underside of the box) over the recess
    const outer = [[268.5, 208.2], [278.6, 204.0], [276.6, 197.4], [275.1, 191.4]];
    const soff = lobby.slice().concat(outer);
    K.flat(soff, SOFFIT, 'concreteLight', [], true);          // light mid-grey soffit
    // round columns under the front edge of the box + one at the SE corner
    for (const u of [2.1, 8.6]) { const p = FR.P(u, 0, -0.45); K.cyl(0.22, 0.22, SOFFIT, p[0], 0, p[2], 14, AL); }
    { const p = FE1.P(1.0, 0, -0.45); K.cyl(0.22, 0.22, SOFFIT, p[0], 0, p[2], 14, AL); }
    // exposed corner mast at the SE corner + canted blade projecting from the top
    { const p = FR.P(FR.L - 0.1, 0, 0.1); K.box(0.22, H_FRONT + 1.0 - SOFFIT, 0.22, p[0], SOFFIT, p[2], Math.atan2(-FR.t[1], FR.t[0]), AL); }
    {
      const c = FR.P(FR.L, H_FRONT, 0);           // SE top corner
      const dir = FE1.n;                          // blade runs outward east (normal of the east side) ...
      const g = new THREE.BoxGeometry(2.6, 0.3, 1.3);
      g.translate(1.3, 0, 0);
      g.rotateZ(0.6);                             // ... and up at ~34 deg
      g.rotateY(Math.atan2(-dir[1], dir[0]));
      g.translate(c[0] - FR.t[0] * 0.65, c[1] - 0.2, c[2] - FR.t[1] * 0.65);
      K.add(AL, g);
    }
  }

  // ---------------------------------------------------------------- rooftop equipment (BPDA ortho): 3 AHUs on the west wing
  {
    const t = [0.69, -0.72], nrm = [0.72, 0.69], o = [237.4, 176.4], ang = Math.atan2(-nrm[1], nrm[0]);
    for (const along of [4.4, 9.2, 13.8]) {
      const x = o[0] + t[0] * along + nrm[0] * 5.2, z = o[1] + t[1] * along + nrm[1] * 5.2;
      K.box(7.2, 2.3, 2.9, x, H_WING - PARA, z, ang, AL);
      K.box(7.4, 0.12, 3.1, x, H_WING - PARA + 2.3, z, ang, AL);
      for (const s of [-1.8, 1.8]) K.cyl(0.6, 0.6, 0.3, x + nrm[0] * s, H_WING - PARA + 2.42, z + nrm[1] * s, 12, DK);   // fan stacks
    }
    K.box(1.2, 1.0, 1.6, 260.6, H_WING - PARA, 153.6, 0.75, AL);        // vent at the north corner
    for (const [x, z] of [[264.5, 172], [266.5, 182], [263.0, 188]]) K.box(0.6, 0.5, 0.6, x, H_HALL - PARA, z, 0, AL); // roof hatches / vents
  }

  // ---------------------------------------------------------------- flush, colliders, label
  const meshes = K.flush(ctx.scene);
  S.build(ctx.scene);
  // ground-level collider follows the recessed lobby line; columns separately
  const G = offsetRing(FULL, [0, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, REC_E, REC_E, REC_F, 0, 0, 0, 0]);
  ctx.colliders.addPolygon(G, 0, H_HALL);
  for (const u of [2.1, 8.6]) { const p = FR.P(u, 0, -0.45); ctx.colliders.addCircle(p[0], p[2], 0.25, 0, SOFFIT); }
  label(ctx, {
    name: meta.name, osmName: 'Badger & Rosen SquashBusters Center', zh: meta.zh, poly: FULL,
    teleport: { x: 282.5, z: 228.5, yaw: 0.3 },
  });
  return meshes;
}
