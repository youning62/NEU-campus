// Ruggles Station (MBTA Orange Line / Commuter Rail / busway; Stull & Lee, 1987) — station building, busway roof,
// glass barrel vault, Orange Line platform canopy, NW headhouse panel, bus platforms A/B, signage.
// The trench, tracks, platforms below grade and the trains stay with the round-1 `greenline` module.
//
// Massing: BPDA BOS-FACTE-YMDA6-9VYSX (NW concourse wing 8.5 m, busway / concourse roof 8–9 m, vault crest 15.6 m,
// vault SE end frame 16 m, Orange Line canopy 6–6.5 m, NE bridge block 7 m). Facades: Mapillary 2021–2026 + Commons
// (see meta.sources, research/buildings/ruggles-station/spec.md).
//
// Local frame: U along the tracks (NE, 0 = SW roof edge), V across (SE, 0 = NW facade on the Northeastern side).
import { makeKit, label, nightGlow } from './_kit/index.js';
import { makeTextures, uvRect, R, MURAL_PX_PER_M, ATLAS, THREE } from './_ruggles-station/textures.js';

export const meta = {
  name: 'Ruggles Station', zh: '拉格斯站', region: 'columbus',
  sources: [
    'bpda:BOS-FACTE-YMDA6-9VYSX', 'bpda:BOS-WUIWB-2TSEX-AHKF6',
    'mapillary:1335139865352524', 'mapillary:513990326407500', 'mapillary:29113849734975849', 'mapillary:3009717755925299',
    'mapillary:1447487698937578', 'mapillary:4640687429592112', 'mapillary:30228442536744419', 'mapillary:902393399391959',
    'commons:File:Ruggles Station seen from International Village.jpg', 'commons:File:Ruggles station aerial view, December 2018.JPG',
    'aerial:BPDA 2023 ortho', 'aerial:Esri World Imagery (reference only)',
  ],
};
export const replaces = ['w29803203', 'r20296998', 'w1486700520'];

// ---------------------------------------------------------------- frame
const E1 = [0.6740604, -0.7386762], E2 = [0.7386762, 0.6740604], U0 = -304.2227, V0 = 200.9572;
const P = (U, V) => [E1[0] * (U + U0) + E2[0] * (V + V0), E1[1] * (U + U0) + E2[1] * (V + V0)];
const toUV = ([x, z]) => [x * E1[0] + z * E1[1] - U0, x * E2[0] + z * E2[1] - V0];
const RU = Math.atan2(-E1[1], E1[0]); // rotation.y: local x -> U, local z -> V

// vault: skewed barrel, sections parallel to U, crest from (59.6, 5.7) to (1.5, 110.7)
const VA = 5.5, VB = 110.7, VH = 7.35, VSPR = 9.0, VRISE = 6.6;
const Uc = (V) => 59.6 - 0.5533 * (V - 5.7);

// footprint points (OSM w29803203)
const F = {
  f12a: [-21.6, 321.8], f12b: [-67.2, 372.8], f13b: [-61.6, 390.5], f11a: [-5.1, 310.4], f11b: [-20.0, 326.3],
  nub1: [14.4, 302.0], nub2: [10.1, 288.8], nub3: [-6.6, 305.3], wsw: [-37.8, 378.1],
};
const STRIP = [[-37.8, 378.1], [-75.4, 420.1], [-76.4, 419.1], [-81.5, 424.8], [-89.6, 433.8], [-92.3, 436.8], [-92.6, 436.6], [-95.2, 434.2],
  [-85.6, 423.6], [-79.3, 416.5], [-80.6, 415.3], [-81.5, 414.5], [-71.7, 402.7], [-64.9, 394.5], [-61.6, 390.5]];
const SHELTER = [[48.1, 327.3], [42.5, 322.5], [26.3, 340.5], [31.8, 345.4]];

// clip polygon (in UV) by half-plane a*U + b*V <= c
function clipUV(poly, a, b, c) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const fp = a * p[0] + b * p[1] - c, fq = a * q[0] + b * q[1] - c;
    if (fp <= 0) out.push(p);
    if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) { const t = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return out;
}
// split a world polygon into the parts left / right of the vault band
function cutVault(polyWorld) {
  const uv = polyWorld.map(toUV), k = 0.5533, c0 = 59.6 + k * 5.7;
  return [clipUV(uv, 1, k, c0 - VH), clipUV(uv, -1, -k, -(c0 + VH))].filter((p) => p.length >= 3).map((p) => p.map(([U, V]) => P(U, V)));
}

// ---------------------------------------------------------------- build
export async function build(ctx) {
  const K = makeKit(ctx, 'ruggles-station');
  const T = makeTextures();

  const decal = new THREE.MeshStandardMaterial({ map: T.map, emissive: 0xffffff, emissiveMap: T.emissiveMap, emissiveIntensity: 0, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  nightGlow(ctx, decal, 1.1);
  K.defMat('rgDecal', decal, { cast: false });
  const gb = new THREE.MeshStandardMaterial({ map: T.glassBlock, emissive: 0xfff0d8, emissiveMap: T.glassBlockE, emissiveIntensity: 0, roughness: 0.25, metalness: 0.1 });
  T.glassBlock.offset.y = -4.4 / 3.2; T.glassBlockE.offset.y = -4.4 / 3.2;
  nightGlow(ctx, gb, 0.9);
  K.defMat('rgGlassBlock', gb);
  const cw = new THREE.MeshStandardMaterial({ map: T.curtain, emissive: 0xffffff, emissiveMap: T.curtainE, emissiveIntensity: 0, roughness: 0.15, metalness: 0.4 });
  nightGlow(ctx, cw, 1.0);
  K.defMat('rgGlazing', cw);
  K.defMat('rgVault', new THREE.MeshStandardMaterial({ map: T.vault, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.1, metalness: 0.3 }), { cast: false });
  K.defMat('rgRoof', new THREE.MeshStandardMaterial({ map: T.roof, roughness: 0.95 }));
  // shared region keys used: concreteLight, metalDark, steelWhite, paver, louver, emissiveWarm

  // own accumulator for custom quads/tris (one geometry per key, handed to the kit batcher)
  const acc = {};
  const A = (key) => acc[key] || (acc[key] = { p: [], n: [], u: [] });
  function tri(key, a, b, c, ua, ub, uc) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const L = Math.hypot(...n) || 1; n = n.map((v) => v / L);
    const o = A(key);
    o.p.push(...a, ...b, ...c); o.n.push(...n, ...n, ...n); o.u.push(...ua, ...ub, ...uc);
  }
  // quad a0 a1 (bottom, ccw seen from front) b1 b0 (top)
  const quad = (key, a0, a1, b1, b0, u) => { tri(key, a0, a1, b1, u[0], u[1], u[2]); tri(key, a0, b1, b0, u[0], u[2], u[3]); };
  // vertical wall a->b (outside = right of a->b), uv in metres (u along from u0, v = y)
  function wall(key, a, b, y0, y1, u0 = 0) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    quad(key, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [[u0, y0], [u0 + L, y0], [u0 + L, y1], [u0, y1]]);
  }
  // decal quad on a wall plane (atlas rect), centred at along-distance s from a, offset off m outward
  function decalOn(a, b, s, y0, w, h, rect, off = 0.04) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, nx = -tz, nz = tx;
    const c = [a[0] + tx * s + nx * off, a[1] + tz * s + nz * off];
    const p0 = [c[0] - tx * w / 2, c[1] - tz * w / 2], p1 = [c[0] + tx * w / 2, c[1] + tz * w / 2];
    const [u0, v0, u1, v1] = uvRect(rect);
    // seen from outside (right side of a->b) text reads from a towards b
    quad('rgDecal', [p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y0 + h, p1[1]], [p0[0], y0 + h, p0[1]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
  }
  // mural band along a wall a->b from y0..y1 using an atlas strip, split at the 32 m strip length
  function mural(a, b, y0, y1, rect, uStart = 0) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), stripM = rect[2] / MURAL_PX_PER_M;
    const [ru0, rv0, ru1, rv1] = uvRect(rect);
    // reading direction seen from outside goes a -> b
    let s = 0, u = uStart % stripM;
    while (s < L - 1e-3) {
      const len = Math.min(L - s, stripM - u);
      const pa = at(a, b, s / L), pb = at(a, b, (s + len) / L);
      const ua = ru0 + (ru1 - ru0) * (u / stripM), ub = ru0 + (ru1 - ru0) * ((u + len) / stripM);
      const va = rv0 + (rv1 - rv0) * 0.0, vb = rv0 + (rv1 - rv0) * Math.min(1, (y1 - y0) / 4.4);
      quad('rgDecal', [pa[0], y0, pa[1]], [pb[0], y0, pb[1]], [pb[0], y1, pb[1]], [pa[0], y1, pa[1]], [[ua, va], [ub, va], [ub, vb], [ua, vb]]);
      s += len; u = 0;
    }
  }
  const box = (key, U, V, y0, w, h, d, rot = RU) => { const [x, z] = P(U, V); K.box(w, h, d, x, y0, z, rot, key); };
  const beam = (key, p, q, w, h) => {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (L < 1e-3) return;
    const g = new THREE.BoxGeometry(w, h, L);
    const o = new THREE.Object3D(); o.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
    o.up.set(Math.abs(q[1] - p[1]) > 0.95 * L ? 1 : 0, Math.abs(q[1] - p[1]) > 0.95 * L ? 0 : 1, 0);
    o.lookAt(q[0], q[1], q[2]); o.updateMatrix(); g.applyMatrix4(o.matrix); K.add(key, g);
  };
  const W3 = (U, V, y) => { const [x, z] = P(U, V); return [x, y, z]; };
  const at = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const colliders = [];

  // =============================================================== NW concourse wing (Northeastern side)
  const HG = 4.4, HC = 7.6, HW = 8.5; // ground storey top, glass-block top, wing roof
  const f11Panel = at(F.f11a, F.f11b, (71.5 - 64.7) / 21.8);   // f11 at U 64.7 (SW edge of the headhouse panel)
  // walls walking with the outside on the right: f13b <- f12b <- f12a <- f11b <- f11a
  const wingRuns = [[F.f12b, F.f13b, 'muralC', 0], [F.f12a, F.f12b, 'muralA', 0], [F.f11b, F.f12a, 'muralA', 20], [F.f11a, F.f11b, 'muralB', 0]];
  for (const [a, b, row, u0] of wingRuns) {
    wall('concreteLight', a, b, 0, HG);
    mural(a, b, 0.0, HG, R[row], u0);
  }
  // glass-block clerestory + dark fascia
  for (const [a, b] of [[F.f12b, F.f13b], [F.f12a, F.f12b], [F.f11b, F.f12a], [f11Panel, F.f11b]]) {
    wall('rgGlassBlock', a, b, HG, HC);
    wall('metalDark', a, b, HC, HW);
  }
  // ground-storey storefront bays: glass (lit interior at night) set back behind dark aluminium jambs / head / kick plate
  const bay = (U, Vw, w, h) => {
    box('rgGlazing', U, Vw - 0.02, 0, w, h, 0.04);
    for (const d of [-1, 1]) box('metalDark', U + d * (w / 2 + 0.08), Vw - 0.14, 0, 0.16, h + 0.2, 0.3);
    box('metalDark', U, Vw - 0.14, h, w + 0.32, 0.2, 0.3);
    box('metalDark', U, Vw - 0.08, 0, w, 0.3, 0.12);
    box('metalDark', U, Vw - 0.06, 2.55, w, 0.08, 0.1); // transom bar
  };
  {
    const a = F.f12a, b = F.f12b, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let s = 5.5; s < L - 2; s += 7.4) { const [U, V] = toUV(at(a, b, s / L)); bay(U, V, 3.0, 3.6); }
    for (const [U, w] of [[51.6, 2.4], [55.2, 3.2]]) bay(U, 4.22 + (U - 49.7) * 0.0138, w, 3.6);
    // NW entrance under the panel: glazed doors + transoms, fascia band with the "RUGGLES" lettering above
    bay(68.3, 4.45, 6.0, 3.45);
    box('concreteLight', 68.3, 4.2, 3.65, 6.8, 0.8, 0.2);
    decalOn(F.f11a, F.f11b, ((71.5 - 68.3) / 21.8) * Math.hypot(F.f11b[0] - F.f11a[0], F.f11b[1] - F.f11a[1]), 3.78, 4.0, 0.6, R.ruggles, 0.38);
    decalOn(F.f11a, F.f11b, ((71.5 - 55.2) / 21.8) * 21.8, 3.82, 1.3, 0.49, R.strive, 0.33);
    // green concentric-ring logo on the precast right of the panel
    decalOn(F.f11a, F.f11b, ((71.5 - 63.6) / 21.8) * 21.8, 3.45, 0.9, 0.9, R.rings, 0.06);
  }
  // wing roof (cut by the vault)
  const wingPoly = [F.f12b, F.f12a, F.f11b, F.f11a, P(71.5, 13), P(1.5, 13), P(1.5, 16.8), F.f13b];
  for (const p of cutVault(wingPoly)) K.flat(p, HW, 'rgRoof');
  colliders.push([wingPoly, 0, HW]);
  // big tubular steel beams across the wing roof (white pipes cantilevering over the NW facade)
  for (const U of [-12.5, -1, 10.5, 22, 33.5, 45]) {
    const v0 = -1.7 + (U < 0 ? (0.7 * -U) / 16.5 : 0);
    beam('steelWhite', W3(U, v0, 8.8), W3(U, 13, 8.8), 0.85, 0.85);
    beam('steelWhite', W3(U, v0 + 0.25, 7.45), W3(U, v0 + 0.4, 8.45), 0.3, 0.3);
    box('steelWhite', U, v0 - 0.05, 8.38, 0.92, 0.84, 0.1);
  }

  // =============================================================== headhouse panel over the NW entrance
  {
    const U0p = 64.7, U1p = 77.0, Vf = 4.3, D = 1.2, top = 14.5;
    box('concreteLight', (U0p + U1p) / 2, Vf + D / 2, HG, U1p - U0p, top - HG, D);
    box('metalDark', (U0p + U1p) / 2, Vf + D / 2, top, U1p - U0p + 0.1, 0.18, D + 0.1);
    const a = P(U1p, Vf - 0.03), b = P(U0p, Vf - 0.03); // walking NE->SW, outside (NW) on the right
    const [u0, v0, u1, v1] = uvRect(R.panel);
    quad('rgDecal', [a[0], HG, a[1]], [b[0], HG, b[1]], [b[0], top, b[1]], [a[0], top, a[1]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
    // glazed arch inside the fan panel: dark glass + white mullion grid (arch 7.4 m wide, crown 12.3 m)
    {
      const Ucn = (U0p + U1p) / 2, r = 3.7, ys = 8.6, Vg = Vf - 0.06, NS = 14;
      wall('rgGlazing', P(Ucn + r, Vg), P(Ucn - r, Vg), HG, ys);
      const c = W3(Ucn, Vg, ys);
      for (let k = 0; k < NS; k++) {
        const t0 = (k / NS) * Math.PI, t1 = ((k + 1) / NS) * Math.PI;
        tri('rgGlazing', c, W3(Ucn + r * Math.cos(t1), Vg, ys + r * Math.sin(t1)), W3(Ucn + r * Math.cos(t0), Vg, ys + r * Math.sin(t0)), [3.7, 0], [3.7 - r * Math.cos(t1), r * Math.sin(t1)], [3.7 - r * Math.cos(t0), r * Math.sin(t0)]);
        beam('steelWhite', W3(Ucn + r * Math.cos(t0), Vg - 0.05, ys + r * Math.sin(t0)), W3(Ucn + r * Math.cos(t1), Vg - 0.05, ys + r * Math.sin(t1)), 0.14, 0.14);
      }
      const md = (2 * r) / 10;
      for (let i = 1; i < 10; i++) { const du = -r + i * md, yt = ys + Math.sqrt(Math.max(0, r * r - du * du)); beam('steelWhite', W3(Ucn + du, Vg - 0.05, HG), W3(Ucn + du, Vg - 0.05, yt), 0.08, 0.08); }
      for (let y = HG + md; y < ys + r - 0.1; y += md) { const hw = y <= ys ? r : Math.sqrt(r * r - (y - ys) ** 2); beam('steelWhite', W3(Ucn - hw, Vg - 0.05, y), W3(Ucn + hw, Vg - 0.05, y), 0.08, 0.08); }
      for (const d of [-r, r]) beam('steelWhite', W3(Ucn + d, Vg - 0.05, HG), W3(Ucn + d, Vg - 0.05, ys), 0.14, 0.14);
    }
    // tube over the vault's NW end, on a post
    beam('steelWhite', W3(U0p + 0.5, 5.0, 15.3), W3(50.5, 5.0, 15.3), 0.8, 0.8);
    beam('steelWhite', W3(53.5, 5.0, HW), W3(53.5, 5.0, 15.0), 0.45, 0.45);
  }

  // =============================================================== NE bridge block (f8–f10), roof 7 m
  {
    const nubPoly = [F.nub3, F.nub2, F.nub1, P(71.5, 13.1), F.f11a];
    const runs = [[F.nub2, F.nub3], [F.nub1, F.nub2], [P(71.5, 13.1), F.nub1], [F.nub3, F.f11a]];
    for (const [a, b] of runs) {
      wall('concreteLight', a, b, 0, 4.0);
      wall('rgGlazing', a, b, 4.0, 6.6);
      wall('metalDark', a, b, 6.6, 7.0);
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L > 8) for (let s = 2.5; s < L - 1.5; s += 3.2) { const c = at(a, b, s / L), [U, V] = toUV(c); const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; const [Uo, Vo] = toUV([c[0] + nx * 0.05, c[1] + nz * 0.05]); box('rgGlazing', Uo, Vo, 1.0, 1.6, 1.9, 0.1, Math.atan2(-(b[1] - a[1]), b[0] - a[0])); }
    }
    K.flat(nubPoly, 7.0, 'rgRoof');
    colliders.push([nubPoly, 0, 7.0]);
    for (const U of [80, 86.5, 93]) {
      beam('steelWhite', W3(U, -1.2, 7.9), W3(U, 13.0, 7.9), 0.7, 0.7);
      for (const V of [1.5, 11]) beam('steelWhite', W3(U, V, 7.0), W3(U, V, 7.6), 0.3, 0.3);
    }
  }

  // =============================================================== main roof over concourse + busway (8–9 m)
  const RU0 = 0, RU1 = 68.1, RV0 = 13, RV1 = 89.8, ROOF_T = 9.0, ROOF_B = 7.8, TR_B = 6.5;
  const mainRect = [P(RU0, RV0), P(RU1, RV0), P(RU1, RV1), P(RU0, RV1)];
  for (const p of cutVault(mainRect)) {
    K.flat(p, ROOF_T, 'rgRoof');
    K.flat(p, ROOF_B, 'metalDark', [], true);
    K.walls(p, ROOF_B, ROOF_T, 'rgRoof');
  }
  // skylight pyramids (BPDA 13.5 m tops; photos show low glazed pyramids on curbs)
  for (const [U, V] of [[17.3, 20.2], [17.1, 40.7]]) {
    const s = 3.5, c = [P(U - s, V - s), P(U + s, V - s), P(U + s, V + s), P(U - s, V + s)];
    K.walls(c, ROOF_T, ROOF_T + 0.5, 'metalDark');
    const apex = W3(U, V, ROOF_T + 2.6);
    for (let i = 0; i < 4; i++) {
      const p = c[i], q = c[(i + 1) % 4];
      tri('rgVault', [q[0], ROOF_T + 0.5, q[1]], [p[0], ROOF_T + 0.5, p[1]], apex, [0, 0], [7, 0], [3.5, 3]);
      beam('steelWhite', [p[0], ROOF_T + 0.5, p[1]], apex, 0.14, 0.14);
    }
  }
  // white steel Warren truss fascia along the open SW / SE / NE edges
  function truss(a, b, inset) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, nx = tz, nz = -tx;
    const pt = (s, y) => [a[0] + tx * s + nx * inset, y, a[1] + tz * s + nz * inset];
    beam('steelWhite', pt(0, ROOF_B - 0.15), pt(L, ROOF_B - 0.15), 0.3, 0.3);
    beam('steelWhite', pt(0, TR_B + 0.15), pt(L, TR_B + 0.15), 0.3, 0.3);
    const n = Math.max(2, Math.round(L / 1.8));
    for (let i = 0; i < n; i++) {
      const s0 = (i / n) * L, s1 = ((i + 1) / n) * L;
      beam('steelWhite', i % 2 ? pt(s0, ROOF_B - 0.15) : pt(s0, TR_B + 0.15), i % 2 ? pt(s1, TR_B + 0.15) : pt(s1, ROOF_B - 0.15), 0.14, 0.14);
    }
  }
  const vg0 = Uc(RV1) - VH, vg1 = Uc(RV1) + VH;
  truss(P(RU0, RV1), P(RU0, 26), -0.25);              // SW edge (busway entrance)
  truss(P(vg1, RV1), P(RU1, RV1), 0.25);              // SE edge, east of the vault
  truss(P(RU0, RV1), P(vg0, RV1), 0.25);              // SE edge, west of the vault
  truss(P(RU1, RV1), P(RU1, RV0), 0.25);              // NE edge (busway exit)
  // concrete columns (round) on the bus platforms and along the edges
  const cols = [[0.7, 54], [17, 54], [46, 54], [67.4, 54], [0.7, 72.4], [11, 72.4], [36, 72.4], [52, 72.4], [67.4, 72.4], [0.7, 89.1], [25, 89.1], [42, 89.1], [59, 89.1], [67.4, 89.1]];
  for (const [U, V] of cols) { const [x, z] = P(U, V); K.cyl(0.42, 0.42, TR_B, x, 0, z, 14, 'concreteLight'); ctx.colliders.addCircle(x, z, 0.45, 0, TR_B); }
  // light strips under the busway roof
  for (const V of [62, 82]) for (let U = 5; U < 66; U += 9) box('emissiveWarm', U, V, ROOF_B - 0.08, 4.5, 0.06, 0.35);

  // =============================================================== concourse enclosure under the main roof
  {
    const c = [P(1.5, 16.8), P(1.5, 48), P(68.1, 48), P(68.1, 13)];
    // SW face (U 1.5), SE face toward the busway (V 48), NE face (U 68.1)
    wall('rgGlazing', c[0], c[1], 0, ROOF_B);
    wall('rgGlazing', c[1], c[2], 0, ROOF_B);
    wall('rgGlazing', c[2], c[3], 0, ROOF_B);
    for (const [a, b] of [[c[0], c[1]], [c[1], c[2]], [c[2], c[3]]]) wall('concreteLight', a, b, 0, 0.35);
    colliders.push([[P(1.5, 13), P(1.5, 48), P(68.1, 48), P(68.1, 13)], 0, ROOF_B]);
    // shop / ATM signs facing the busway (Dunkin' U 32.7, Ruggles Pizza & Cafe U 62, Bank of America ATM U 50)
    const sideL = 66.6;
    decalOn(c[1], c[2], 32.7 - 1.5, 3.1, 3.0, 0.75, R.dunkin, 0.06);
    decalOn(c[1], c[2], 62.0 - 1.5, 3.1, 4.5, 0.75, R.pizza, 0.06);
    decalOn(c[1], c[2], 50.0 - 1.5, 2.6, 1.6, 0.4, R.boa, 0.06);
    decalOn(c[1], c[2], 16.0 - 1.5, 5.6, 10.7, 1.0, R.busway, 0.06);
    decalOn(c[0], c[1], 20.0, 5.4, 6.0, 1.2, R.station, 0.06);
    void sideL;
  }
  // hanging busway platform signs (double sided)
  for (const [U, V, rect] of [[28, 54, R.platA], [44, 72.4, R.platB]]) {
    for (const s of [1, -1]) {
      const a = P(U - 1.5 * s, V + 0.02 * s), b = P(U + 1.5 * s, V + 0.02 * s);
      decalOn(a, b, 1.5, 4.6, 3.0, 1.0, rect, 0);
    }
    box('metalDark', U, V, 5.6, 3.1, 0.08, 0.12);
    for (const d of [-1.2, 1.2]) box('metalDark', U + d, V, 5.68, 0.04, ROOF_B - 5.68, 0.04);
  }

  // =============================================================== glass barrel vault (crest 15.6 m) + SE extension
  {
    const NS = 16, step = 3.0;
    const Vs = []; for (let V = VA; V < VB - 0.01; V += step) Vs.push(V); Vs.push(VB);
    const prof = (V) => { const out = []; for (let k = 0; k <= NS; k++) { const t = (k / NS) * Math.PI; out.push([Uc(V) + VH * Math.cos(t), VSPR + VRISE * Math.sin(t)]); } return out; };
    const arc = []; { let s = 0; const p = prof(0); arc.push(0); for (let k = 1; k <= NS; k++) { s += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]); arc.push(s); } }
    for (let i = 0; i < Vs.length - 1; i++) {
      const pa = prof(Vs[i]), pb = prof(Vs[i + 1]);
      for (let k = 0; k < NS; k++) {
        const a0 = W3(pa[k][0], Vs[i], pa[k][1]), a1 = W3(pa[k + 1][0], Vs[i], pa[k + 1][1]), b0 = W3(pb[k][0], Vs[i + 1], pb[k][1]), b1 = W3(pb[k + 1][0], Vs[i + 1], pb[k + 1][1]);
        quad('rgVault', a0, b0, b1, a1, [[arc[k], Vs[i]], [arc[k], Vs[i + 1]], [arc[k + 1], Vs[i + 1]], [arc[k + 1], Vs[i]]]);
      }
      if (i % 2 === 0) for (let k = 0; k < NS; k++) beam('steelWhite', W3(pa[k][0], Vs[i], pa[k][1]), W3(pa[k + 1][0], Vs[i], pa[k + 1][1]), 0.16, 0.26);
    }
    // longitudinal chords at the springing lines and crest
    for (const k of [0, NS / 2, NS]) {
      const p0 = prof(VA)[k], p1 = prof(VB)[k];
      beam('steelWhite', W3(p0[0], VA, p0[1]), W3(p1[0], VB, p1[1]), k === NS / 2 ? 0.25 : 0.4, k === NS / 2 ? 0.25 : 0.4);
    }
    // end arches: glazed fans with radial mullions; SE end with a dark steel frame (BPDA 16 m)
    for (const [V, sgn] of [[VA, -1], [VB, 1]]) {
      const p = prof(V), c = W3(Uc(V), V, VSPR);
      for (let k = 0; k < NS; k++) {
        const a = W3(p[k][0], V, p[k][1]), b = W3(p[k + 1][0], V, p[k + 1][1]);
        if (sgn > 0) tri('rgVault', c, a, b, [0, 0], [1, 0], [1, 1]); else tri('rgVault', c, b, a, [0, 0], [1, 0], [1, 1]);
        if (k % 2 === 0) beam('steelWhite', c, a, 0.1, 0.1);
      }
      beam('steelWhite', W3(Uc(V) - VH, V, VSPR), W3(Uc(V) + VH, V, VSPR), 0.3, 0.3);
      if (sgn > 0) for (let k = 0; k < NS; k++) {
        const a = W3(Uc(V) + (VH + 0.35) * Math.cos((k / NS) * Math.PI), V + 0.3, VSPR + (VRISE + 0.6) * Math.sin((k / NS) * Math.PI));
        const b = W3(Uc(V) + (VH + 0.35) * Math.cos(((k + 1) / NS) * Math.PI), V + 0.3, VSPR + (VRISE + 0.6) * Math.sin(((k + 1) / NS) * Math.PI));
        beam('metalDark', a, b, 0.6, 0.7);
      }
    }
    // SE extension (beyond the busway roof, toward the Ruggles St / garage side): glazed walls under the vault
    const ve0 = RV1, l0 = P(Uc(ve0) - VH, ve0), l1 = P(Uc(VB) - VH, VB), r0 = P(Uc(ve0) + VH, ve0), r1 = P(Uc(VB) + VH, VB);
    wall('rgGlazing', l0, l1, 0, VSPR);  // SW side (outside on the right walking SE)
    wall('rgGlazing', r1, r0, 0, VSPR);  // NE side
    wall('rgGlazing', l1, r1, 0, VSPR);  // SE end (under the arch)
    for (const [a, b] of [[l0, l1], [r1, r0], [l1, r1]]) { wall('concreteLight', a, b, 0, 0.4); wall('metalDark', a, b, VSPR - 0.5, VSPR); }
    K.flat([l0, l1, r1, r0], 0.16, 'paver');
    // end-wall piers + rose window
    for (const U of [Uc(VB) - VH, Uc(VB) + VH]) box('concreteLight', U, VB + 0.25, 0, 1.0, VSPR + 0.3, 0.9);
    decalOn(l1, r1, VH * 2 * 0.72, 4.3, 3.2, 3.2, R.rosette, 0.08);
    for (let V = ve0 + 3.5; V < VB - 1; V += 5) for (const U of [Uc(V) - VH, Uc(V) + VH]) box('metalDark', U, V, 0, 0.22, VSPR, 0.22);
    colliders.push([[l0, l1, r1, r0], 0, VSPR]);
  }

  // =============================================================== Orange Line platform canopy (SW strip, 6–6.5 m)
  {
    const poly = STRIP.concat([P(1.5, 16.8), P(1.5, 26.0)]);
    const top = 6.3, bot = 5.6;
    K.flat(poly, top, 'rgRoof');
    K.flat(poly, bot, 'concreteLight', [], true);
    K.walls(poly, bot, top, 'metalDark');
    for (let U = -4; U > -80; U -= 12) {
      const base = U < -31 ? -4.45 : 0, V = 21.4, [x, z] = P(U, V);
      K.cyl(0.24, 0.26, bot - 0.6 - base, x, base, z, 10, 'steelWhite');
      for (const dv of [-3.4, 3.4]) beam('steelWhite', W3(U, V, bot - 0.7), W3(U, V + dv, bot - 0.05), 0.18, 0.18);
      if (base === 0) ctx.colliders.addCircle(x, z, 0.3, 0, bot);
      box('emissiveWarm', U - 6, V, bot - 0.06, 5, 0.05, 0.3);
    }
  }

  // =============================================================== Track 2 headhouse canopy (OSM w1486700520)
  {
    const pts = SHELTER.map(toUV), Ua = Math.min(...pts.map((p) => p[0])), Ub = Math.max(...pts.map((p) => p[0]));
    const Va = 51.6, Vb = Math.max(...pts.map((p) => p[1]));
    const roofP = [P(Ua, Va - 2.5), P(Ub, Va - 2.5), P(Ub, Vb), P(Ua, Vb)];
    K.flat(roofP, 3.9, 'rgVault');
    K.walls(roofP, 3.6, 3.9, 'metalDark');
    for (let U = Ua + 0.5; U <= Ub; U += 6) for (const V of [Va, Vb - 0.3]) { const [x, z] = P(U, V); K.cyl(0.12, 0.12, 3.6, x, 0, z, 8, 'metalDark'); ctx.colliders.addCircle(x, z, 0.2, 0, 3.6); }
    wall('rgGlazing', P(Ub, Vb - 0.3), P(Ua, Vb - 0.3), 0.15, 2.4);
  }

  // =============================================================== bus platforms A / B (+ small shelter at the B bulb)
  const busPolys = ctx.data.rails.filter((r) => r.t === 'platform' && /^Ruggles - Bus/.test(r.name || '')).map((r) => r.p);
  for (const p of busPolys) {
    K.walls(p, 0, 0.25, 'concreteLight');
    K.flat(p, 0.25, 'paver');
    ctx.walkable.addFlat(p, 0.25);
  }
  {
    const U = -2.6, V = 73.5;
    for (const [du, dv] of [[-2, -1], [2, -1], [-2, 1], [2, 1]]) { const [x, z] = P(U + du, V + dv); K.cyl(0.05, 0.05, 2.25, x, 0.25, z, 6, 'metalDark'); }
    box('rgVault', U, V, 2.5, 4.4, 0.06, 2.4);
    box('rgGlazing', U, V + 1.0, 0.45, 3.8, 1.8, 0.05);
  }

  // =============================================================== MBTA pylon on the NW plaza (T roundel, Orange Line, Commuter Rail)
  {
    const U = 66.5, V = -5.5, [x, z] = P(U, V);
    K.cyl(0.08, 0.08, 4.4, x, 0.15, z, 8, 'metalDark');
    for (const s of [1, -1]) {
      const a = P(U + 0.7 * s, V - 0.03 * s), b = P(U - 0.7 * s, V - 0.03 * s);
      decalOn(a, b, 0.7, 3.95, 1.0, 1.0, R.troundel, 0.0);
      decalOn(a, b, 0.7, 3.25, 1.6, 0.34, R.orange, 0.0);
      decalOn(a, b, 0.7, 2.85, 1.6, 0.34, R.cr, 0.0);
    }
    box('metalDark', U, V, 2.8, 1.7, 1.2, 0.02);
    ctx.colliders.addCircle(x, z, 0.15, 0, 4);
  }

  // ---------------------------------------------------------------- flush
  for (const [key, o] of Object.entries(acc)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2));
    K.add(key, g);
  }
  const meshes = K.flush(ctx.scene);
  for (const m of meshes) if (/rgVault|rgDecal/.test(m.name)) m.renderOrder = 1;
  for (const [poly, y0, y1] of colliders) ctx.colliders.addPolygon(poly, y0, y1);


  label(ctx, {
    name: 'Ruggles Station', osmName: 'Ruggles', zh: '拉格斯站', poly: [F.f12b, F.f12a, F.f11b, F.f11a, F.nub3, F.nub2, F.nub1, P(68.1, 13), P(68.1, 89.8), P(0, 89.8), F.wsw, F.f13b],
    teleport: { x: P(60, -19)[0], z: P(60, -19)[1], yaw: Math.atan2(-E2[0], -E2[1]) },
  });
  void ATLAS;
}
