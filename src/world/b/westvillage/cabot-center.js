// Cabot Physical Education Center (400 Huntington Ave, 1954) — round-2 1:1 module (westvillage region).
// Spec & measurements: research/buildings/cabot-center/spec.md + facade-*.json.
// Massing: BPDA BOS-3IVZN-TXRQJ-7G2NV (shared with Barletta; split by the OSM footprint w29572600):
//   - main hall (gym) ~57.8 x 52 m, eaves 11.0-11.4 m, very low gable roof with the ridge parallel to Huntington Ave at 12.9 m
//   - low annex on the east (notch next to the quad) + a thin strip along Barletta, flat roof 7.8 m
// Facades (Mapillary 2017-2026 panoramas): the hall is a steel "glass box": above a ~3.3-4.3 m light buff-grey brick base
// the walls are glazed to the eaves with a grid of BRONZE steel frames (~1.93 m modules, 5 rows of panes), with a thin
// dark-grey overhanging roof edge. Huntington base carries a colourful athletics photo-collage wrap; the NE base near the
// north corner a dark graphic wrap with the red "EXPERIENCE powered by Northeastern" sign. Annex: plain light grey-beige
// masonry with a ground-floor window ribbon + door on the north (quad) face.
import * as THREE from 'three';
import { getKit, Kit } from './_kit/index.js';
import { canvasTexture, rng } from '../../../core/util.js';

export const meta = {
  name: 'Cabot Physical Education Center', zh: '卡伯特体育中心', region: 'westvillage',
  sources: [
    'mapillary:2073486616648182', 'mapillary:1156555716743418', 'mapillary:535352361184539', 'mapillary:1079031928513079',
    'mapillary:1630801858038049', 'mapillary:2327273371146741', 'mapillary:1714538256852159', 'mapillary:951756498973787',
    'mapillary:1494903219408892', 'mapillary:1666741855092899',
    'bpda:BOS-3IVZN-TXRQJ-7G2NV', 'bpda-ortho-2023', 'esri-world-imagery (reference only)',
  ],
};
export const replaces = ['w29572600'];

// ---------------------------------------------------------------- measured constants (spec.md)
const BRICK = '#ddd7c9';    // pale cream/buff block (renders ~#d3cdbf with the kit's limestone joint map)
const ANNEX = '#e4e2dc';    // white-painted masonry: Forsyth base, SE wall, annex
const TRIM = '#cfc9bb';     // sill ledge / coping
const GLASS = '#435d74';    // reflective glazing (sky reflections; interior visible)
const BRONZE = '#7d6c58';   // bronze/brown steel window frames (sunlit #857664)
const EAVE = 11.4, RIDGE = 12.9, ANNEX_H = 7.8;
const MOD = 1.93, ROW = 1.34; // glazing module width / pane row height

// hall corners (OSM NW + SW lines, BPDA SE line, OSM NE line)
const N = [-38.2, -9.1], W = [-88.4, 19.5], E = [-12.33, 36.63], S = [-63.37, 63.65];
const HALL = [N, W, S, E];
// annex (+ strip along Barletta) = rest of the OSM footprint
const A_NW = [-18.4, 25.9], A_N = [-2.3, 16.7], A_E = [4.1, 28.1], A_S = [-62.1, 65.9];
const ANNEXP = [A_NW, [-11.7, 22.0], A_N, A_E, A_S, S, E];

export async function build(ctx) {
  const K = getKit(ctx), B = K.builder('cabot-center');
  const kit = new Kit(ctx, { seed: 'cabot-center' });
  const brickB = kit.bucket('wall', BRICK, 'limestone');
  const annexB = kit.bucket('wall', ANNEX, 'stucco');
  const trimB = kit.bucket('trim', TRIM, 'limestone');
  const glassB = kit.bucket('glassLit', GLASS);   // one big lit hall: every pane glows at night
  const frameB = kit.bucket('frame', BRONZE);
  K.mat('cabotRoof', { color: '#d9d9d5', rough: 0.92 });   // white membrane (aerials)
    K.mat('cabotFascia', { color: '#55595c', rough: 0.6, metal: 0.3 });
  const R = rng(1954);

  /** glazed band on facade frame F: glass recessed 0.08, bronze grid (verticals every MOD, transoms every ROW) */
  function glassBand(F, u0, u1, y0, y1) {
    kit.quad(F, glassB, 'n', u0, u1, y0, y1, -0.08, -0.08);
    const n = Math.max(1, Math.round((u1 - u0) / MOD)), du = (u1 - u0) / n;
    for (let k = 0; k <= n; k++) {
      const u = u0 + k * du, w = k % 2 === 0 ? 0.09 : 0.06;   // heavier column every 2nd module
      kit.fbox(F, frameB, Math.max(u0, u - w), Math.min(u1, u + w), y0, y1, -0.08, 0.07, 'nlr');
    }
    const rows = Math.max(1, Math.round((y1 - y0) / ROW)), dy = (y1 - y0) / rows;
    for (let r = 0; r <= rows; r++) {
      const y = y0 + r * dy;
      kit.fbox(F, frameB, u0, u1, Math.max(y0, y - 0.05), Math.min(y1, y + 0.05), -0.08, 0.05, 'nud');
    }
    // slim intermediate verticals in some panes (f5_3)
    for (let k = 0; k < n; k++) for (let r = 0; r < rows; r++) if (R() < 0.18) {
      const u = u0 + (k + 0.5) * du, y = y0 + r * dy;
      kit.fbox(F, frameB, u - 0.025, u + 0.025, y, y + dy, -0.08, -0.03, 'nlr');
    }
    kit.fbox(F, trimB, u0, u1, y0 - 0.12, y0, 0, 0.12, 'nud');   // sill ledge
  }
  const wall = (F, bk, u0, u1, y0, y1) => kit.quad(F, bk, 'n', u0, u1, y0, y1, 0, 0);

  // ============================================================== hall facades
  // NW — Huntington Ave (a = N corner, b = W corner): cream block base 0-4.8, photo collage wrap 0-3.3, glazing 4.8-eave
  const fNW = kit.frame(N, W);
  wall(fNW, brickB, 0, fNW.len, 0, 4.8);
  glassBand(fNW, 0, fNW.len, 4.8, EAVE);
  // NE — quad side (a = E, b = N): annex covers u 0..12.33 below 7.8; dark graphic wrap at the north corner
  const fNE = kit.frame(E, N), uAn = Math.hypot(A_NW[0] - E[0], A_NW[1] - E[1]);
  wall(fNE, brickB, uAn, fNE.len, 0, 3.3);
  glassBand(fNE, uAn, fNE.len, 3.3, EAVE);
  glassBand(fNE, 0, uAn, ANNEX_H + 0.12, EAVE);
  // SW — Forsyth St (a = W, b = S): base 0-3.3 then glazing; Barletta's 4.8 m front block abuts from u 26.8 on
  const fSW = kit.frame(W, S), uBar = Math.hypot(-75.2 - W[0], 42.8 - W[1]);
  // white-painted solid base 0-4.8 (lead review r1, f0_0), bronze glazing above to the eave
  wall(fSW, annexB, 0, uBar, 0, 4.8);
  glassBand(fSW, 0, fSW.len, 4.8, EAVE);
  // generator boxes on the Forsyth side (f0_0): one in front of Cabot, two in front of Barletta's front block
  {
    const gen = (x, z, rot) => {
      const F = kit.frame([x - Math.cos(rot) * 1.1, z + Math.sin(rot) * 1.1], [x + Math.cos(rot) * 1.1, z - Math.sin(rot) * 1.1]);
      kit.fbox(F, annexB, 0, 2.2, 0.15, 2.5, -0.8, 0.8, 'nslrud');
      kit.fbox(F, frameB, 0.3, 1.9, 1.9, 2.3, 0.8, 0.82, 'n');   // louvre strip
      ctx.colliders.addBox(x, z, 2.2, 1.6, rot, 0, 2.5);
    };
    const rot = Math.atan2(fSW.n[0], fSW.n[1]);
    const g1 = fSW.L(21.0, 0, 2.6); gen(g1[0], g1[2], rot);
    const bt = [0.464, 0.886], bn = [-0.886, 0.464];
    for (const s of [3.0, 6.0]) gen(-88.4 + bt[0] * s + bn[0] * 2.6, 49.9 + bt[1] * s + bn[1] * 2.6, Math.atan2(bn[0], bn[1]));
  }
  // SE — above the annex strip roof (faces Barletta 2-3 m away; no photo -> white-painted like the rear walls)
  const fSE = kit.frame(S, E);
  wall(fSE, annexB, 0, fSE.len, ANNEX_H, EAVE);

  // ---- one canvas (1024²) = one material: top half = photo-collage wrap (Huntington, tiles every 18 m),
  //      bottom half = speckled granite/terrazzo panel with the EXPERIENCE sign (NE corner, 12.8 x 3.0 m)
  const muralTex = canvasTexture(1024, 1024, (g, w, h) => {
    const Rm = rng(77);
    // --- collage (rows 0..511): photo-like, muted blues / whites / greys, a few reds
    const pal = ['#5b6f8a', '#7f93ab', '#3f5470', '#d9dbdc', '#eeeeec', '#9aa1a8', '#6b6f73', '#2e3640', '#b8c3cf', '#a3313b'];
    g.fillStyle = '#c9cdd1'; g.fillRect(0, 0, w, 512);
    for (let i = 0; i < 190; i++) {
      const x = Rm() * w, y = Rm() * 512 - 60, bw = 30 + Rm() * 110, bh = 80 + Rm() * 260;
      const c = Rm() < 0.08 ? '#a3313b' : pal[Math.floor(Rm() * (pal.length - 1))];
      g.fillStyle = c; g.fillRect(x, y, bw, bh);
      const gr = g.createLinearGradient(x, y, x + bw * 0.3, y + bh);          // photographic shading
      gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(0,0,0,0.30)');
      g.fillStyle = gr; g.fillRect(x, y, bw, bh);
      if (Rm() < 0.5) { // people / athletes silhouettes
        g.fillStyle = Rm() < 0.15 ? '#9c2f38' : (Rm() < 0.5 ? '#2a2f36' : '#e8e6e1');
        const cx = x + bw * (0.3 + Rm() * 0.4); g.beginPath(); g.arc(cx, y + bh * 0.28, bw * 0.09, 0, 7); g.fill();
        g.fillRect(cx - bw * 0.12, y + bh * 0.36, bw * 0.24, bh * 0.5);
      }
      if (Rm() < 0.12) { g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(x + 4, y + bh * 0.8, bw * 0.6, 8); }  // caption strip
    }
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = 'bold 44px Helvetica, Arial, sans-serif';
    g.fillText('Northeastern', 30, 470); g.fillText('HUSKIES', 640, 120);
    // --- terrazzo panel (rows 512..1023) in metric units: 80 px/m across (12.8 m), 170.67 px/m up (3.0 m)
    g.fillStyle = '#4a4a4a'; g.fillRect(0, 512, w, 512);
    for (let i = 0; i < 26000; i++) {
      const v = Rm(), c = v < 0.45 ? '#1c1c1c' : v < 0.8 ? '#8a8a88' : '#e2e1dc';
      g.fillStyle = c; const r = 0.6 + Rm() * 1.8; g.fillRect(Rm() * w, 512 + Rm() * 512, r, r);
    }
    g.save(); g.setTransform(80, 0, 0, 170.67, 0, 512);  // metres, y down from panel top
    // sloped dark swoosh + dots (graphic on the wrap, f3_0)
    g.fillStyle = 'rgba(20,20,22,0.85)'; g.beginPath(); g.moveTo(0, 0.25); g.lineTo(8.6, 0.25); g.lineTo(11.0, 3.0); g.lineTo(0, 3.0); g.fill();
    g.fillStyle = '#e8e6e0'; for (const [x, y] of [[2.2, 0.6], [3.9, 0.9], [6.1, 0.5], [2.9, 2.5], [6.6, 2.6], [1.2, 1.7]]) { g.beginPath(); g.arc(x, y, 0.06, 0, 7); g.fill(); }
    // EXPERIENCE sign: ~40 % of the panel width (5.1 m), red panel, white-outlined letters
    const sx = 8.45, sw = 5.1, sy = 0.75, sh = 0.78;
    g.fillStyle = '#d23a2f'; g.fillRect(sx - sw / 2, sy, sw, sh);
    g.restore(); g.save(); g.setTransform(80, 0, 0, 170.67, 0, 512);
    g.scale(1, 80 / 170.67);   // isotropic units for text (1 unit = 1 m horizontally)
    const ty = (sy + sh * 0.5) * 170.67 / 80;
    g.font = 'bold 0.62px "Courier New", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 0.045; g.strokeStyle = '#ffffff'; g.fillStyle = '#e65a4c';
    g.fillText('EXPERIENCE', sx, ty, sw * 0.94); g.strokeText('EXPERIENCE', sx, ty, sw * 0.94);
    g.font = '0.2px Helvetica, Arial, sans-serif'; g.fillStyle = '#ffffff'; g.textAlign = 'left';
    g.fillText('powered by Northeastern', sx - sw / 2 + 0.1, (sy + sh + 0.22) * 170.67 / 80);
    g.restore();
  }, { repeat: null });
  muralTex.wrapS = THREE.RepeatWrapping;
  const muralMat = new THREE.MeshStandardMaterial({ map: muralTex, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 });
  {
    const pos = [], nor = [], uv = [];
    const quadOn = (F, u0, u1, y0, y1, off, ua, ub, va, vb) => {
      const p0 = F.L(u0, 0, off), p1 = F.L(u1, 0, off), nn = [F.n[0], 0, F.n[1]];
      pos.push(p0[0], y0, p0[2], p1[0], y0, p1[2], p1[0], y1, p1[2], p0[0], y0, p0[2], p1[0], y1, p1[2], p0[0], y1, p0[2]);
      for (let k = 0; k < 6; k++) nor.push(...nn);
      uv.push(ua, va, ub, va, ub, vb, ua, va, ub, vb, ua, vb);
    };
    // Huntington collage: ground to 3.3 m (v 0.503..1), u in metres / 18
    const u0 = 0.6, u1 = fNW.len - 0.6;
    quadOn(fNW, u0, u1, 0.05, 3.3, 0.02, 0, (u1 - u0) / 18, 0.503, 1.0);
    // NE corner terrazzo panel with sign (v 0..0.497, u 0..0.999 — no repeat)
    quadOn(fNE, fNE.len - 13.0, fNE.len - 0.2, 0.2, 3.2, 0.03, 0.001, 0.999, 0.0, 0.497);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, muralMat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix();
    m.name = 'cabot-center:wraps';
    ctx.scene.add(m);
  }

  // ============================================================== gable roof with dark overhanging edge
  {
    const O = K.offsetPoly(HALL, 0.6);
    const near = (p) => O.reduce((b, q) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(b[0] - p[0], b[1] - p[1]) ? q : b));
    const No = near(N), Wo = near(W), Eo = near(E), So = near(S);
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const RNE = mid(No, Eo), RSW = mid(Wo, So);
    const v = (p, y) => new THREE.Vector3(p[0], y, p[1]);
    // NW slope, SE slope
    tris(B, 'cabotRoof', [[v(No, EAVE), v(Wo, EAVE), v(RSW, RIDGE)], [v(No, EAVE), v(RSW, RIDGE), v(RNE, RIDGE)],
      [v(RNE, RIDGE), v(RSW, RIDGE), v(So, EAVE)], [v(RNE, RIDGE), v(So, EAVE), v(Eo, EAVE)]], 1);
    // soffit under the overhang (flat, pale)
    B.flat(O, EAVE - 0.3, 'cabotRoof', [HALL], true);
    // gable infill triangles in the wall planes (NE, SW)
    tris(B, 'cabotFascia', [[v(E, EAVE), v(N, EAVE), v(mid(E, N), RIDGE - 0.05)], [v(W, EAVE), v(S, EAVE), v(mid(W, S), RIDGE - 0.05)]], 0, HALL);
    // fascia band along the roof edge (0.45 m deep, follows the gable slope)
    const ring = [[No, EAVE], [RNE, RIDGE], [Eo, EAVE], [So, EAVE], [RSW, RIDGE], [Wo, EAVE]];
    const fas = [];
    for (let i = 0; i < ring.length; i++) {
      const [p, yp] = ring[i], [q, yq] = ring[(i + 1) % ring.length];
      fas.push([v(p, yp + 0.08), v(q, yq + 0.08), v(q, yq - 0.4)], [v(p, yp + 0.08), v(q, yq - 0.4), v(p, yp - 0.4)]);
    }
    tris(B, 'cabotFascia', fas, 0, HALL);
    // roof vents (two round domes in the aerials) + a small unit
    // roof height at (x,z): distance from the NW wall line, ridge at mid-depth
    const roofY = (x, z) => { const d = (x - N[0]) * -fNW.n[0] + (z - N[1]) * -fNW.n[1], D = 52.0; return EAVE + (RIDGE - EAVE) * (1 - Math.abs(d - D / 2) / (D / 2)); };
    for (const [x, z] of [[-43.3, 13.1], [-66.1, 26.1]]) B.cyl(0.75, 0.95, 0.55, x, roofY(x, z) - 0.15, z, 10, 'mech');
  }
  ctx.colliders.addPolygon(HALL, 0, RIDGE);

  // ============================================================== annex (7.8 m)
  {
    // north face (towards the quad), a = A_N, b = A_NW: plain masonry, ground window ribbon + door at the west end
    const F = kit.frame(A_N, A_NW), L = F.len;
    const r0 = 9.5, r1 = L - 0.6, h0 = 0.45, h1 = 2.7, d = 0.12;
    kit.wallWithHoles(F, annexB, 0, L, 0, ANNEX_H, [[r0, r1, 0, h1]]);
    kit.quad(F, annexB, 'r', r0 - 0.001, r0, 0, h1, -d, 0);
    kit.quad(F, annexB, 'l', r1, r1 + 0.001, 0, h1, -d, 0);
    kit.quad(F, annexB, 'd', r0, r1, h1, h1 + 0.001, -d, 0);
    kit.quad(F, glassB, 'n', r0, r1, 0, h1, -d, -d);
    const dr0 = 14.75, dr1 = 16.65;   // glass double door, centred u 15.7 = in front of the interior's 'Quad Annex Entrance' trigger (-16.0, 21.8)
    kit.fbox(F, annexB, r0, dr0, 0, h0, -d, -d + 0.02, 'nu');
    kit.fbox(F, annexB, dr1, r1, 0, h0, -d, -d + 0.02, 'nu');
    for (const u of [r0, dr0, dr0 + 0.95, dr1, ...Array.from({ length: 4 }, (_, k) => dr1 + ((r1 - dr1) * (k + 1)) / 4)]) kit.fbox(F, frameB, u - 0.04, u + 0.04, 0, h1, -d, -d + 0.05, 'nlr');
    kit.fbox(F, frameB, r0, r1, h0 - 0.04, h0, -d, -d + 0.05, 'nu');
    kit.fbox(F, frameB, r0, r1, h1 - 0.06, h1, -d, -d + 0.05, 'nd');
    kit.fbox(F, trimB, 0, L, 3.0, 3.12, 0, 0.04, 'nud');       // horizontal joint line seen in f3_0
    kit.fbox(F, trimB, -0.05, L, ANNEX_H, ANNEX_H + 0.12, -0.3, 0.05, 'nud');
    const lp = F.L((dr0 + dr1) / 2, 0, 0.1);
    B.box(0.35, 0.06, 0.2, lp[0], h1 + 0.2, lp[2], Math.atan2(F.n[0], F.n[1]), 'lamp');
    // east face (a = A_E, b = A_N): plain (no clear photo)
    const F2 = kit.frame(A_E, A_N);
    wall(F2, annexB, 0, F2.len, 0, ANNEX_H);
    kit.fbox(F2, trimB, 0, F2.len + 0.05, ANNEX_H, ANNEX_H + 0.12, -0.3, 0.05, 'nud');
    // party face along Barletta: only the part above Barletta's own walls is never seen -> skip
    B.flat(ANNEXP, ANNEX_H, 'cabotFascia');   // dark annex roof (shares the fascia grey)
    B.roofUnits([[-6.0, 25.5, 2.2, 1.6, 1.1, 0.52], [-1.5, 28.0, 1.2, 1.2, 0.8, 0.52], [-11.0, 31.0, 1.4, 1.0, 0.7, 0.52],
      [-30.0, 51.5, 1.2, 0.9, 0.6, 0.52]], ANNEX_H, 'mech');
    ctx.colliders.addPolygon(ANNEXP, 0, ANNEX_H);
  }

  const km = kit.flush();
  const r = B.flush();
  for (const m of r.meshes) if (m.name.endsWith(':cabotFascia')) m.castShadow = false;   // thin edge: no stray shadow line
  let tris_ = r.tris + 2;
  for (const m of km) tris_ += m.geometry.attributes.position.count / 3;
  K.label({
    name: 'Cabot Physical Education Center', zh: '卡伯特体育中心',
    poly: [N, W, [-75.2, 42.8], A_S, A_E, A_N, A_NW],
    teleport: { x: -79.0, z: -22.0, yaw: 210 },
  });
  console.log('[b/westvillage/cabot-center]', 'draw calls', km.length + r.drawCalls + 1, '(kit', km.length, '+ B', r.drawCalls, '+ mural 1)', 'tris', Math.round(tris_));
}

/** push triangles (THREE.Vector3 triples) as one geometry under material key k. up=1: orient normals upward;
 *  up=0 with poly: orient normals away from the polygon centroid (outward walls). */
function tris(B, k, list, up, poly) {
  const pos = [], nor = [], uv = [];
  const c = poly ? poly.reduce((s, p) => [s[0] + p[0] / poly.length, s[1] + p[1] / poly.length], [0, 0]) : null;
  for (let [a, b, d] of list) {
    let n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
    let flip = false;
    if (up) flip = n.y < 0;
    else if (c) { const mx = (a.x + b.x + d.x) / 3 - c[0], mz = (a.z + b.z + d.z) / 3 - c[1]; flip = n.x * mx + n.z * mz < 0; }
    if (flip) { [b, d] = [d, b]; n.negate(); }
    for (const p of [a, b, d]) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(p.x + p.z, p.y); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  B.add(k, g);
}
