// Dana Research Center (达纳研究中心), 110 Forsyth St — light grey brick lab block with recessed vertical window strips
// and a red metal-clad penthouse. Measurements & sources: research/buildings/dana-research-center/spec.md
import * as THREE from 'three';
import { Kit, nightLit } from './_kit/index.js';

export const meta = {
  name: 'Dana Research Center', zh: '达纳研究中心', region: 'core',
  sources: [
    'commons:File:Northeastern University Latinx Student Cultural Center.jpg',
    'mapillary:1469536591911035', 'mapillary:973963206756947', 'mapillary:1125463970258660',
    'bpda:BOS-SOXGL-OGXZ7-W8RWJ', 'bpda:ortho2023',
  ],
};
export const replaces = ['w29948394'];

const N = [2.4, 168.4], W = [-34.7, 189.6], S = [-20.3, 216.0], E = [17.7, 193.9];
const Y1 = 18.5;                 // parapet top (BPDA roof 18.5)
const ROOF = 17.4;               // roof membrane
// glass rows inside a full strip (G + 4 upper floors); upper-only strips start at 4.6
const ROWS = [[1.0, 3.4], [4.6, 6.6], [7.8, 9.8], [11.0, 13.0], [14.2, 16.3]];

export async function build(ctx) {
  const K = new Kit(ctx, 'dana-research-center');
  const brick = K.brick('#c4c0b8', { mortar: '#d2cfc8', vary: 0.07 });
  const panel = K.metal('#a8aaa7', { rough: 0.6, metalness: 0.2 });
  const alu = K.metal('#b9bcbd', { rough: 0.5, metalness: 0.4 });
  const red = K.metal('#b4503c', { rough: 0.55, metalness: 0.3 });
  const mech = K.metal('#9ea2a5', { rough: 0.6, metalness: 0.3 });
  const roofM = K.roofMat('#5d5e5f');
  const lamp = new THREE.MeshStandardMaterial({ name: 'dana-research-center-lamp', color: '#f2efe6', emissive: new THREE.Color('#ffe2a8'), emissiveIntensity: 0, roughness: 0.5 });
  nightLit(lamp, 2.2, 0);
  const lampK = K.reg(lamp, { shadow: false });

  // footprint (OSM w29948394 minus the collinear kink at (-29.2,199.8))
  const m = K.mass([N, E, S, W], { y1: Y1, wall: brick });
  const iNE = m.edgeNear((N[0] + E[0]) / 2, (N[1] + E[1]) / 2);
  const iNW = m.edgeNear((N[0] + W[0]) / 2, (N[1] + W[1]) / 2);
  const iSW = m.edgeNear((W[0] + S[0]) / 2, (W[1] + S[1]) / 2);
  const iSE = m.edgeNear((S[0] + E[0]) / 2, (S[1] + E[1]) / 2);
  m.hideEdges(iNE); // party wall with Snell Engineering Center (taller; modelled by its own module)

  // s along edge i of the point at distance t from world corner A toward corner B
  const sAt = (i, A, B, t) => {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    return m.sOf(i, A[0] + (B[0] - A[0]) * t / L, A[1] + (B[1] - A[1]) * t / L);
  };
  const strip = (i, s, w, rows) => m.strip(i, s - w / 2, s + w / 2, rows[0][0], rows[rows.length - 1][1],
    rows.map(([a, b]) => [a, b, 'black1x2']), { spandrel: panel, depth: 0.3 });

  // ---- NW face: 12 continuous strips, pitch 3.266, first centre 3.4 m from the N corner ----
  for (let k = 0; k < 12; k++) strip(iNW, sAt(iNW, N, W, 3.4 + k * 3.266), 1.0, ROWS);

  // ---- SE face (no photo; mirrored from NW): 12 strips, pitch 3.3, centred ----
  const LSE = m.F[iSE].L;
  for (let k = 0; k < 12; k++) strip(iSE, sAt(iSE, S, E, LSE / 2 + (k - 5.5) * 3.3), 1.0, ROWS);

  // ---- SW face (lawn toward Forsyth St): 9 bays at 3.125 centred, entrance in the centre bay ----
  const FSW = m.F[iSW], LSW = FSW.L;
  const bayS = (k) => sAt(iSW, W, S, LSW / 2 + (k - 4) * 3.125);
  const dir = Math.sign(bayS(1) - bayS(0)); // +1 if s grows from W to S
  for (let k = 0; k < 9; k++) {
    const s = bayS(k);
    strip(iSW, s, 1.1, ROWS.slice(1));
    if (k === 4) continue;
    if (k >= 6) m.opening(iSW, s - 0.95, s + 0.95, 0.4, 3.6, { type: 'black2x2', depth: 0.3 });
    else m.opening(iSW, s - 0.55, s + 0.55, 0.6, 3.3, { type: 'black1x2', depth: 0.3 });
  }
  // entrance: recessed double glass door + transom, flat aluminium canopy over bays 3-4
  const sd = bayS(4);
  m.door(iSW, sd, 1.9, 3.1, { y: 0.15, type: 'door2', transom: [0.8, 'black2x2'], depth: 0.6 });
  const c0 = bayS(3) - 0.9 * dir, c1 = sd + 1.1 * dir;   // canopy extends from the door toward the W corner
  K.box(alu, FSW, Math.min(c0, c1), Math.max(c0, c1), 4.05, 4.55, 0, 1.6);
  K.box(lampK, FSW, sd - 0.6, sd + 0.6, 4.02, 4.05, 0.4, 1.2);               // downlight panel under the canopy
  // handrail at the door (steel)
  K.box(mech, FSW, sd - 1.6, sd - 1.55, 0.15, 1.05, 0.2, 2.2);
  K.box(mech, FSW, sd + 1.55, sd + 1.6, 0.15, 1.05, 0.2, 2.2);

  // ---- parapet & roof ----
  m.roof({ parapet: Y1 - ROOF, mat: roofM, coping: { mat: alu, h: 0.12, d: 0.06 } });

  // ---- penthouse (BPDA): local frame u along NW from N corner, v inward ----
  const Lnw = Math.hypot(W[0] - N[0], W[1] - N[1]);
  const u = [(W[0] - N[0]) / Lnw, (W[1] - N[1]) / Lnw];
  let v = [-u[1], u[0]];
  if ((-12.8 - N[0]) * v[0] + (193.5 - N[1]) * v[1] < 0) v = [-v[0], -v[1]];
  const P = (a, b) => [N[0] + u[0] * a + v[0] * b, N[1] + u[1] * a + v[1] * b];
  const rect = (a0, a1, b0, b1) => [P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1)];
  const ph = K.mass(rect(7, 33, 3, 24), { y0: ROOF, y1: 21.7, wall: red, collide: false });
  const phRoof = K.roofMat('#3c3d3e');
  ph.roof({ parapet: 0.3, mat: phRoof, coping: { mat: red, h: 0.08, d: 0.04 } });
  // row of louvers along the penthouse walls (seen on the NW side)
  const iph = ph.edgeNear(...P(20, 3));
  for (let k = 0; k < 7; k++) { const s = 2 + k * 3.6; ph.opening(iph, s, s + 1.3, ROOF + 0.6, ROOF + 1.2, { type: 'louver', depth: 0.06 }); }
  K.prism(red, rect(33, 35.5, 8, 16), ROOF, 21.7, { topMat: phRoof });
  K.prism(mech, rect(26, 31, 5, 16), 21.4, 24.2, { topMat: phRoof });                        // tall mechanical box
  for (const b of [7, 13, 21]) K.prism(mech, rect(2.4, 4.8, b - 1.2, b + 1.2), ROOF, ROOF + 1.8);   // rooftop units near N end
  for (const [a, b] of [[12, 8], [17, 8], [12, 19], [17, 19], [22, 19]]) { const p = P(a, b); K.cyl(mech, p[0], p[1], 0.55, 21.7, 0.9, 10); }

  K.collide();
  K.label({ name: 'Dana Research Center', zh: '达纳研究中心', teleport: { x: -44, z: 222, yaw: 319 } });
  K.finish();
}
