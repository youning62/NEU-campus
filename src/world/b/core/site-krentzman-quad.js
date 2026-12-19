// Krentzman Quadrangle (NEU academic core, between Huntington Ave, Ell Hall, Richards Hall and Dodge Hall).
// Layout from the BPDA 2023 ortho + Esri aerial (reference) + Commons photos (research/buildings/site-core):
//  - the whole quad is red-brick paving (raised to sidewalk level 0.15) around six lawns/beds (OSM landuse=grass);
//  - central oval lawn (24 x 18 m) with a low granite seat-curb, ringed by wooden-slat benches on grey aluminium frames;
//  - north lawn on Huntington Ave: semicircular brick walk + granite stepping-stone path off the sidewalk, the
//    "NORTHEASTERN UNIVERSITY" red-brick gateway wall (bronze letters + seal, granite cap carved "KRENTZMAN
//    QUADRANGLE", dedication plaque of 16 May 1996 on its back), flower beds, clipped hedges, black picket fence;
//  - planted beds (shrubs, boulders) either side of Ell Hall's steps, foundation shrubs, lamp posts, bins, bike racks.
// Everything is laid out in the quad's own axis frame: origin = Ell Hall main doors, t = metres toward Huntington Ave
// along the quad axis, s = metres to the right (toward Dodge Hall). The OSM lawns line up with this frame to ~0.3 m.
import * as THREE from 'three';
import { Kit, nightLit } from './_kit/index.js';
import { canvasTexture } from '../../../core/util.js';
import DATA from './_site/data.js';
import { MAT, slab, curb, bench, lamp, bins, racks, fence, shrub, hedge, arcPts, pip, keepOut, frame } from './_site/lib.js';

export const meta = {
  name: 'Krentzman Quadrangle', zh: '克伦茨曼广场', region: 'core',
  sources: ['osm:leisure=park Krentzman Quadrangle + landuse=grass lawns', 'bpda:ortho-2023 (PDDL)', 'esri:world-imagery (reference only)',
    'commons:File:Krentzman Quad, Northeastern University.jpg', 'commons:File:Northeastern University - Krentzman Quadrangle, Huntington Ave.jpg',
    'commons:File:Northeastern University Quad 2024.png', 'commons:File:Krentzman Quad 03, Northeastern University.jpg',
    'commons:File:Krentzman Quad Plaque, Northeastern University.jpg', 'commons:File:Ell Hall - Northeastern University (54953357542).jpg'],
};
export const replaces = [];

// ---- quad axis frame
const O = [87.85, -8.7], U = [-0.474, -0.88], V = [0.88, -0.474];
const P = (s, t) => [O[0] + U[0] * t + V[0] * s, O[1] + U[1] * t + V[1] * s];
const ST = ([x, z]) => [(x - O[0]) * V[0] + (z - O[1]) * V[1], (x - O[0]) * U[0] + (z - O[1]) * U[1]];
const yawToward = (dx, dz) => Math.atan2(dx, dz); // rotation.y so that local +z points along (dx,dz)
const G = 0.15; // plaza top

const T_WALK = 59.0;          // Huntington sidewalk edge (back of the north lawn)
const SEMI_R = 7.8, SEMI_W = 1.5; // semicircular brick walk: outer radius / width (centre on the sidewalk edge, s = 0)
const WALL_T = 50.7, WALL_L = 9.0, WALL_TH = 0.6, WALL_H = 1.15, CAP = 0.2;

function sealTexture() {
  return canvasTexture(512, 512, (g) => {
    const c = 256;
    g.clearRect(0, 0, 512, 512);
    const ring = (r, col) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.fill(); };
    ring(252, '#3d2f1f'); ring(240, '#7a6140'); ring(228, '#4a3a27'); ring(160, '#6f5739'); ring(150, '#4a3a27');
    g.fillStyle = '#b89a66'; g.font = 'bold 42px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const ringText = (txt, r, a0, a1, flip) => {
      for (let i = 0; i < txt.length; i++) {
        const a = a0 + ((a1 - a0) * (i + 0.5)) / txt.length;
        g.save(); g.translate(c + Math.cos(a) * r, c + Math.sin(a) * r); g.rotate(a + (flip ? -Math.PI / 2 : Math.PI / 2)); g.fillText(txt[i], 0, 0); g.restore();
      }
    };
    ringText('NORTHEASTERN', 194, -Math.PI * 0.92, -Math.PI * 0.08, false);
    ringText('YTISREVINU', 194, Math.PI * 0.2, Math.PI * 0.8, true);
    g.font = 'bold 30px Georgia, serif'; g.fillText('18', c - 175, c + 8); g.fillText('98', c + 175, c + 8);
    // torch + shield + motto
    g.fillStyle = '#b89a66';
    g.beginPath(); g.moveTo(c - 70, c - 40); g.lineTo(c + 70, c - 40); g.lineTo(c + 62, c + 70); g.quadraticCurveTo(c, c + 128, c - 62, c + 70); g.closePath(); g.fill();
    g.fillStyle = '#4a3a27'; g.font = 'bold 30px Georgia, serif';
    g.fillText('LVX', c, c - 5); g.fillText('VERITAS', c, c + 30); g.fillText('VIRTVS', c, c + 64);
    g.fillStyle = '#b89a66';
    g.fillRect(c - 9, c - 125, 18, 80);
    g.beginPath(); g.moveTo(c - 26, c - 125); g.quadraticCurveTo(c, c - 200, c + 26, c - 125); g.fill();
    for (let k = -4; k <= 4; k++) { g.save(); g.translate(c, c - 140); g.rotate(k * 0.3); g.fillRect(-2, -70, 4, 30); g.restore(); }
  }, { mipmaps: true });
}

export async function build(ctx) {
  const K = new Kit(ctx, 'site-krentzman-quad');
  const pave = K.reg(MAT.pave()), granite = K.reg(MAT.granite()), brickWall = K.reg(MAT.brickWall());
  const hedgeM = K.reg(MAT.hedge()), bed = K.reg(MAT.bed(), { shadow: false }), black = K.reg(MAT.black());
  const alu = K.reg(MAT.alu()), wood = K.reg(MAT.wood()), glow = K.reg(MAT.glow(), { shadow: false });
  const sealMat = K.reg(nightLit(new THREE.MeshStandardMaterial({ name: 'site-kq-seal', map: sealTexture(), transparent: true, alphaTest: 0.4, roughness: 0.45, metalness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }), 0, 0), { shadow: false });

  const D = DATA.kq;
  // ------------------------------------------------------------- brick plaza + lawn curbs
  slab(K, pave, D.plaza, G, { sides: true, holeSides: false });
  const lawns = D.lawns.map((l) => ({ p: l, c: l.reduce((a, q) => [a[0] + q[0] / l.length, a[1] + q[1] / l.length], [0, 0]) }));
  const which = (s, t) => lawns.find((L) => { const [ls, lt] = ST(L.c); return Math.hypot(ls - s, lt - t) < 6; });
  const oval = which(0, 28.5), north = which(0, 50), ne = which(23, 47), w = which(-25, 47), sw = which(-13, 14), se = which(13, 13);
  const chordGaps = [[...P(-(SEMI_R - SEMI_W / 2), T_WALK), 1.0], [...P(SEMI_R - SEMI_W / 2, T_WALK), 1.0]];
  for (const L of lawns) curb(K, granite, L.p, { w: 0.3, y: L === oval ? 0.42 : 0.3, gaps: L === north ? chordGaps : null });
  // curb colliders only for the oval seat-curb (others are ankle high)
  if (oval) ctx.colliders.addPolyline([...oval.p, oval.p[0]], 0, 0.42);

  // ------------------------------------------------------------- north lawn: semicircle walk, stepping stones, gateway wall
  const C = [0, T_WALK];
  const toW = (st) => P(st[0], st[1]);
  const semi = (r0, r1, a0, a1, n = 28) => {
    const outer = arcPts(C[0], C[1], r1, a0, a1, n), inner = arcPts(C[0], C[1], r0, a1, a0, n);
    return [...outer, ...inner].map(toW);
  };
  // angles in (s,t) plane measured from +s; the walk bulges toward Ell (t decreasing): angles PI..2PI
  slab(K, pave, [{ o: semi(SEMI_R - SEMI_W, SEMI_R, Math.PI, Math.PI * 2), h: [] }], 0.06, { sides: false });
  for (let t = T_WALK - 0.55; t > T_WALK - SEMI_R + SEMI_W + 0.3; t -= 0.62) {
    const F = frame(P(-0.45, t), P(0.45, t));
    K.box(granite, F, 0, F.L, 0, 0.05, -0.22, 0.22);
  }
  // flower bed between the walk and the wall
  slab(K, bed, [{ o: semi(SEMI_R, WALL_T > 0 ? T_WALK - WALL_T : SEMI_R + 0.7, Math.PI * 1.28, Math.PI * 1.72), h: [] }], 0.03, { sides: false });
  // the gateway wall (faces Huntington Ave = +t). Frame a->b walks from s=+L/2 to -L/2 so the outward normal is +t.
  {
    const Fn = frame(P(WALL_L / 2, WALL_T), P(-WALL_L / 2, WALL_T));
    K.box(brickWall, Fn, 0, WALL_L, 0, WALL_H, -WALL_TH, 0, { bottom: false, back: true });
    K.box(granite, Fn, -0.05, WALL_L + 0.05, WALL_H, WALL_H + CAP, -WALL_TH - 0.05, 0.05, { back: true });
    // bronze letters (Trajan-like serif caps), seal in the middle, carved cap inscription
    // large cream raised serif capitals filling the wall either side of the seal (photos 03/04/06)
    const capsFont = '"Times New Roman", "Liberation Serif", Georgia, serif';
    K.sign(Fn, WALL_L * 0.245, 0.6, 'NORTHEASTERN', { h: 0.42, color: '#e6dcc3', font: capsFont, weight: 'bold', spacing: 0.02, d: 0.02, depth: 0.03 });
    K.sign(Fn, WALL_L * 0.765, 0.6, 'UNIVERSITY', { h: 0.42, color: '#e6dcc3', font: capsFont, weight: 'bold', spacing: 0.04, d: 0.02, depth: 0.03 });
    K.sign(Fn, WALL_L / 2, WALL_H + CAP * 0.5, 'KRENTZMAN   QUADRANGLE', { h: 0.075, color: '#4e4d4a', font: 'Georgia, "Times New Roman", serif', weight: 'normal', spacing: 0.12, d: 0.056 });
    {
      const g = new THREE.CircleGeometry(0.46, 40);
      const p = Fn.P(WALL_L / 2, 0.62, 0.025);
      g.rotateY(Fn.angle); g.translate(p[0], p[1], p[2]);
      K.geom(sealMat, g);
    }
    ctx.colliders.addPolyline([P(-WALL_L / 2, WALL_T - WALL_TH / 2), P(WALL_L / 2, WALL_T - WALL_TH / 2)], 0, WALL_H + CAP);
    // dedication plaque on the back (faces the quad)
    const Fb = frame(P(-WALL_L / 2, WALL_T - WALL_TH), P(WALL_L / 2, WALL_T - WALL_TH));
    const sc = WALL_L / 2;
    K.box(black, Fb, sc - 0.4, sc + 0.4, 0.28, 0.98, 0, 0.025);
    const lines = [['THE KRENTZMAN QUADRANGLE', 0.9, 0.034], ['Named in Recognition of the Lifelong Support of', 0.84, 0.02], ['The Krentzman Family', 0.79, 0.03],
      ['Farla and Harvey "Chet" Krentzman, E \'49, Hon. \'91', 0.73, 0.018], ['Mark A. Krentzman, BA \'77 · Scott D. Krentzman, E \'89', 0.69, 0.018],
      ['Northeastern University is grateful for the innovative leadership', 0.6, 0.017], ['and dedication of Harvey "Chet" Krentzman and his family.', 0.565, 0.017],
      ['A Project of The Centennial Campaign', 0.46, 0.018], ['Presented on the occasion of the dedication of The Krentzman Quadrangle', 0.425, 0.016], ['May 16, 1996', 0.36, 0.02]];
    for (const [txt, y, h] of lines) K.sign(Fb, sc, y, txt, { h, color: '#c8b27a', font: 'Georgia, "Times New Roman", serif', weight: 'normal', d: 0.03 });
  }
  // hedges: around the semicircle (behind the bed, either side of the wall) and along the sidewalk edge, + black fence
  const wallHalfA = Math.asin((WALL_L / 2 + 0.3) / (T_WALK - WALL_T + 0.3));
  for (const sgn of [-1, 1]) {
    const a0 = Math.PI * 1.5 + sgn * wallHalfA, a1 = Math.PI * 1.5 + sgn * Math.PI * 0.5;
    hedge(K, hedgeM, arcPts(C[0], C[1], SEMI_R + 1.2, a0, a1, 10).map(toW), { w: 1.1, h: 1.05 });
  }
  hedge(K, hedgeM, [P(-21, 57.7), P(-SEMI_R - 1.6, 57.7)], { w: 1.4, h: 1.1 });
  hedge(K, hedgeM, [P(SEMI_R + 1.6, 57.7), P(20.3, 57.7)], { w: 1.4, h: 1.1 });
  for (const [s0, s1] of [[-30.6, -27.2], [-21.2, -SEMI_R - 0.4], [SEMI_R + 0.4, 20.8], [27.3, 29.1]]) fence(K, black, [P(s0, 58.5), P(s1, 58.5)]);

  // ------------------------------------------------------------- benches around the oval, lamps, bins, racks
  if (oval) {
    const [cs, ct] = [0.2, 28.5];
    const edgeR = (a) => { // distance from the oval centre to its curb along direction a (s,t plane)
      let r = 2;
      while (r < 20 && pip(...P(cs + Math.cos(a) * r, ct + Math.sin(a) * r), oval.p)) r += 0.1;
      return r;
    };
    for (const deg of [22, 52, 128, 158, 202, 232, 308, 338]) {
      const a = (deg * Math.PI) / 180, r = edgeR(a) + 2.7;
      const [x, z] = P(cs + Math.cos(a) * r, ct + Math.sin(a) * r), [cx, cz] = P(cs, ct);
      bench(K, wood, alu, x, z, yawToward(cx - x, cz - z), G);
    }
    for (const deg of [45, 135, 225, 315]) {
      const a = (deg * Math.PI) / 180, r = edgeR(a) + 4.6;
      lamp(K, black, glow, ...P(cs + Math.cos(a) * r, ct + Math.sin(a) * r), G);
    }
  }
  lamp(K, black, glow, ...P(-13.1, 3.4), G); lamp(K, black, glow, ...P(13.1, 3.4), G);   // Ell forecourt (photo)
  lamp(K, black, glow, ...P(-24.5, 30.5), G); lamp(K, black, glow, ...P(23.5, 29.0), G); // cross walks to Richards / Dodge
  for (const sg of [-1, 1]) { const [x, z] = P(sg * 19.5, 23.3); bins(K, alu, black, x, z, yawToward(-U[0], -U[1]), G); }
  { const [x, z] = P(-25.6, 3.2); racks(K, black, x, z, Math.atan2(-U[1], U[0]), 5, G); }

  // ------------------------------------------------------------- planting: beds by Ell's steps, foundation shrubs, lawns
  let seed = 1;
  const scatter = (L, n, rMin, rMax, hMul = 1) => {
    if (!L) return;
    const xs = L.p.map((q) => q[0]), zs = L.p.map((q) => q[1]);
    let k = 0, tries = 0;
    const R = (() => { let a = 1234 + seed * 97; return () => ((a = (a * 16807) % 2147483647) / 2147483647); })();
    while (k < n && tries++ < n * 30) {
      const x = Math.min(...xs) + R() * (Math.max(...xs) - Math.min(...xs)), z = Math.min(...zs) + R() * (Math.max(...zs) - Math.min(...zs));
      if (!pip(x, z, L.p)) continue;
      // keep 1 m inside the curb
      if (L.p.some((q, i) => { const b = L.p[(i + 1) % L.p.length]; const ex = b[0] - q[0], ez = b[1] - q[1], l2 = ex * ex + ez * ez || 1; const tt = Math.max(0, Math.min(1, ((x - q[0]) * ex + (z - q[1]) * ez) / l2)); return Math.hypot(x - q[0] - ex * tt, z - q[1] - ez * tt) < 1.0; })) continue;
      const r = rMin + R() * (rMax - rMin), h = r * (1.1 + R() * 0.5) * hMul;
      // the park is flagged trees:'greenery' (LiDAR crowns): only low shrubs here, no tree-sized lib blobs
      if (h > 1.2 && pip(x, z, D.park)) continue;
      shrub(K, hedgeM, x, z, r, h, seed++ * 13, 0);
      k++;
    }
  };
  scatter(sw, 14, 0.5, 1.1); scatter(se, 14, 0.5, 1.1); scatter(ne, 9, 0.8, 1.6, 1.3); scatter(w, 5, 0.7, 1.3);
  // boulders in the two Ell beds (aerial photo 01)
  for (const [s, t, r] of [[-16, 12, 0.5], [-10.5, 9.5, 0.4], [-14, 17.5, 0.35], [15.5, 10.5, 0.5], [11, 8.5, 0.4], [16.5, 16.5, 0.35]]) {
    const [x, z] = P(s, t);
    const g = new THREE.IcosahedronGeometry(r, 0); g.scale(1.3, 0.6, 1); g.translate(x, r * 0.25, z); K.geom(granite, g);
  }
  // Ell foundation shrubs either side of the steps (photo: low clipped shrubs along the facade)
  for (const sg of [-1, 1]) for (let s = 7.6; s < 22.6; s += 1.45) shrub(K, hedgeM, ...P(sg * s, 1.5), 0.62, 0.9, 500 + seed++, G);
  // flower bed strips at the foot of the north-lawn hedges facing the quad
  ctx.colliders.addPolyline([P(-21, 57.7), P(-SEMI_R - 1.6, 57.7)], 0, 1); ctx.colliders.addPolyline([P(SEMI_R + 1.6, 57.7), P(20.3, 57.7)], 0, 1);

  const parkKO = D.park.slice(); parkKO.trees = 'greenery'; // greenery plants LiDAR crowns inside (opt-in)
  keepOut(ctx, [parkKO]);
  K.label({ name: 'Krentzman Quadrangle', zh: '克伦茨曼广场', poly: D.park, kind: 'area', priority: 2, teleport: { x: P(0, 55.5)[0], z: P(0, 55.5)[1], yaw: 208 } });
  K.finish();
}
