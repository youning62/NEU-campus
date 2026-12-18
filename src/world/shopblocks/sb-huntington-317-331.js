// Huntington Ave 317–331 (north side) storefronts — shop block mounted on the accepted host modules
// src/world/b/north/327-huntington.js (w88160453) and 331-huntington.js (w88160449). Those modules are NOT edited.
// 319 Huntington has no shops, so nothing is placed on it. Everything sits 0.03–0.3 m proud of the host walls/fascias,
// except the awnings, the Wings canopy and the Mamacitas patio, which stand out over the sidewalk as photographed.
//  - Mamacitas (327 bays A/B): teal dome awning over the AB-recess door (sugar skull + "Authentic Mexican Comida"),
//    teal shed awnings on the bay A/B fronts, fenced patio with white planter boxes, red umbrellas and bistro tables.
//  - Wings Over Boston (327 bays C/D): white flat steel canopy on black posts across u 13.4–22.0 with the lit
//    "WINGS over boston" lightbox over bay C and a grey side screen at the left.
//  - TEA·DO (331, unmapped in OSM -> signs only, no claim/label): black box signs on both bay fronts, window decal,
//    A-frame board.
// Sources: Mapillary 2026-11 panoramas (CC-BY-SA 4.0), see meta.sources and research/buildings/sb-huntington-317-331/spec.md.
import * as THREE from 'three';
import { mergeGeometries } from '../../core/util.js';
import { makeAtlas } from './_sb-huntington-317-331/atlas.js';

export const meta = {
  name: 'Huntington Ave 317–331 (north side) shops', zh: '亨廷顿大道317-331号商铺', region: 'north',
  sources: ['mapillary:29775189328752879', 'mapillary:40193735736939983', 'mapillary:1691706162633402', 'mapillary:1133122639361141',
    'mapillary:1693092152394105', 'mapillary:1483121523791264', 'mapillary:1004866105376319', 'mapillary:1131444349464438'],
};
export const claimsPois = ['Mamacitas', 'Wings Over Boston'];
export const replaces = [];

// ---------------------------------------------------------------- host geometry (mirrors the host modules / specs)
const F27_A = [81.1, -111.3], F27_B = [100.9, -121.0];          // 327 front, L 22.05
const BAYS27 = [[0.75, 3.85], [6.35, 9.45], [13.15, 16.25], [18.5, 21.6]], P27 = 0.75;
const F31_A = [67.5, -104.4], F31_B = [81.1, -111.3];           // 331 front, L 15.25
const BAYS31 = [[0.35, 4.95], [10.6, 15.2]], P31 = 0.9;
const Y0 = 0.15;                                                 // sidewalk top

// frame: u along a->b, w outward (n = (-tz, tx), same as the north kit Frame), y up
function frame(a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), t = [dx / L, dz / L]; return { a, t, n: [-t[1], t[0]], L }; }
const pt = (F, u, w) => [F.a[0] + F.t[0] * u + F.n[0] * w, F.a[1] + F.t[1] * u + F.n[1] * w];
const P3 = (F, u, w, y) => { const p = pt(F, u, w); return [p[0], y, p[1]]; };
/** front facet frame of a canted bay [u0,u1] with projection P on frame F */
const bayFront = (F, [u0, u1], P) => frame(pt(F, u0 + P, P), pt(F, u1 - P, P));

export async function build(ctx) {
  const { R, mat: atlasMat } = makeAtlas(THREE);
  const vcMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.1, side: THREE.DoubleSide });
  vcMat.name = 'sb-huntington-317-331:paint';
  const VC = [], AT = [];
  const colCache = new Map();
  const col = (hex) => { if (!colCache.has(hex)) colCache.set(hex, new THREE.Color(hex)); return colCache.get(hex); };
  const paint = (g, hex) => {
    const c = col(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g;
  };
  const box = (F, u0, u1, y0, y1, w0, w1, hex) => {
    const g = new THREE.BoxGeometry(Math.abs(u1 - u0), y1 - y0, Math.abs(w1 - w0)).toNonIndexed();
    g.rotateY(Math.atan2(-F.t[1], F.t[0]));
    const c = pt(F, (u0 + u1) / 2, (w0 + w1) / 2); g.translate(c[0], (y0 + y1) / 2, c[1]);
    VC.push(paint(g, hex));
  };
  const cyl = (x, z, r0, r1, y0, y1, hex, seg = 8) => { const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, seg, 1).toNonIndexed(); g.translate(x, (y0 + y1) / 2, z); VC.push(paint(g, hex)); };
  const poly = (pts, hex) => {
    const pos = []; for (let i = 1; i < pts.length - 1; i++) pos.push(...pts[0], ...pts[i], ...pts[i + 1]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    VC.push(paint(g, hex));
  };
  const aquad = (p0, p1, p2, p3, r, nrm) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...p0, ...p1, ...p2, ...p0, ...p2, ...p3], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([r.u0, r.v0, r.u1, r.v0, r.u1, r.v1, r.u0, r.v0, r.u1, r.v1, r.u0, r.v1], 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(6).fill(nrm).flat(), 3));
    AT.push(g);
  };
  const aOn = (F, u0, u1, y0, y1, w, r) => aquad(P3(F, u0, w, y0), P3(F, u1, w, y0), P3(F, u1, w, y1), P3(F, u0, w, y1), r, [F.n[0], 0, F.n[1]]);
  /** shed awning on frame F: top edge y1 at w=wall, front edge y2 at depth d, valance vh */
  const awning = (F, u0, u1, wall, y1, y2, d, vh, hex, valHex) => {
    const A = (u, w, y) => P3(F, u, wall + w, y);
    poly([A(u0, 0, y1), A(u1, 0, y1), A(u1, d, y2), A(u0, d, y2)], hex);
    poly([A(u0, d, y2), A(u1, d, y2), A(u1, d, y2 - vh), A(u0, d, y2 - vh)], valHex);
    for (const u of [u0, u1]) poly([A(u, 0, y1), A(u, d, y2), A(u, d, y2 - vh), A(u, 0, y2 - vh * 0.4)], valHex);
    box(F, u0, u1, y1 - 0.05, y1, wall, wall + 0.05, '#232323');
  };
  /** dome awning: quarter ellipsoid on the wall, centre u, half-width a, height h above yb, projection d; atlas-mapped */
  const dome = (F, u, a, yb, h, d, wall, r) => {
    const NA = 20, NB = 8, pos = [], uv = [];
    const P = (al, be) => P3(F, u + a * Math.cos(al), wall + d * Math.sin(al) * Math.sin(be), yb + h * Math.sin(al) * Math.cos(be));
    const UV = (al, be) => [r.u0 + (r.u1 - r.u0) * (1 - al / Math.PI), r.v1 - (r.v1 - r.v0) * (be / (Math.PI / 2))];
    for (let i = 0; i < NA; i++) for (let j = 0; j < NB; j++) {
      const a0 = (Math.PI * i) / NA, a1 = (Math.PI * (i + 1)) / NA, b0 = (Math.PI / 2) * j / NB, b1 = (Math.PI / 2) * (j + 1) / NB;
      const q = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
      for (const k of [0, 2, 1, 0, 3, 2]) { pos.push(...P(...q[k])); uv.push(...UV(...q[k])); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals(); AT.push(g);
    // bottom edge rail (front hem) + wall mounting arc
    for (let i = 0; i < NA; i++) {
      const a0 = (Math.PI * i) / NA, a1 = (Math.PI * (i + 1)) / NA;
      const p0 = pt(F, u + a * Math.cos(a0), wall + d * Math.sin(a0)), p1 = pt(F, u + a * Math.cos(a1), wall + d * Math.sin(a1));
      const Fs = frame(p0, p1); box(Fs, 0, Fs.L, yb - 0.04, yb + 0.02, -0.02, 0.02, '#15474e');
    }
  };
  const fence = (pts, h = 1.0) => {
    for (let i = 1; i < pts.length; i++) {
      const F = frame(pts[i - 1], pts[i]), iron = '#17191a';
      box(F, 0, F.L, Y0 + h - 0.04, Y0 + h, -0.02, 0.02, iron);
      box(F, 0, F.L, Y0 + 0.1, Y0 + 0.14, -0.015, 0.015, iron);
      const np = Math.max(1, Math.round(F.L / 2.0));
      for (let k = 0; k <= np; k++) { const u = (F.L * k) / np; box(F, u - 0.03, u + 0.03, Y0, Y0 + h + 0.06, -0.03, 0.03, iron); }
      const nk = Math.max(1, Math.round(F.L / 0.14));
      for (let k = 1; k < nk; k++) { const u = (F.L * k) / nk; box(F, u - 0.008, u + 0.008, Y0 + 0.1, Y0 + h, -0.008, 0.008, iron); }
    }
    ctx.colliders.addPolyline(pts, 0, Y0 + h);
  };
  const umbrella = (x, z, r, hEdge, hTop, hex) => {
    const N = 8, top = [x, Y0 + hTop, z];
    for (let k = 0; k < N; k++) {
      const a0 = (k / N) * Math.PI * 2, a1 = ((k + 1) / N) * Math.PI * 2;
      poly([top, [x + Math.cos(a0) * r, Y0 + hEdge, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, Y0 + hEdge, z + Math.sin(a1) * r]], k % 2 ? hex : '#bd4035');
    }
    cyl(x, z, 0.02, 0.02, Y0, Y0 + hTop + 0.08, '#d9d6cf', 6);
    cyl(x, z, 0.3, 0.3, Y0 + 0.71, Y0 + 0.74, '#2a2c2b', 10); cyl(x, z, 0.18, 0.18, Y0, Y0 + 0.05, '#2a2c2b', 8);
    for (const a of [0.4, 0.4 + Math.PI]) {   // two folding chairs
      const cx = x + Math.cos(a) * 0.55, cz = z + Math.sin(a) * 0.55, F = { a: [cx, cz], t: [-Math.sin(a), Math.cos(a)], n: [Math.cos(a), Math.sin(a)] };
      box(F, -0.2, 0.2, Y0 + 0.43, Y0 + 0.46, -0.19, 0.19, '#1e2120');
      box(F, -0.2, 0.2, Y0 + 0.46, Y0 + 0.85, 0.16, 0.19, '#1e2120');
      for (const du of [-0.17, 0.17]) for (const dw of [-0.16, 0.16]) box(F, du - 0.012, du + 0.012, Y0, Y0 + 0.43, dw - 0.012, dw + 0.012, '#1e2120');
    }
    ctx.colliders.addCircle(x, z, 0.4, 0, 1);
  };
  const label = (name, zh, p, view) => ctx.labels.add({ kind: 'shop', name, zh, x: p[0], z: p[1], radius: 6, teleport: { x: view[0], z: view[1], yaw: view[2] } });

  const F27 = frame(F27_A, F27_B), F31 = frame(F31_A, F31_B);
  const yawTo = (F) => Math.atan2(-F.n[0], -F.n[1]);   // camera yaw (rad, game convention) looking at the facade

  // ================================================================ Mamacitas (327 bays A/B)
  {
    const teal = '#1c7a86', tealV = '#176a75';
    dome(F27, 5.1, 1.1, 2.0, 0.85, 1.0, 0.08, R.dome);
    for (const bay of [BAYS27[0], BAYS27[1]]) { const Fb = bayFront(F27, bay, P27); awning(Fb, -0.05, Fb.L + 0.05, 0.13, 2.75, 2.2, 0.6, 0.2, teal, tealV); }
    // patio: fence 2.7 m out, returns to the wall, gate gap u 8.9–9.9 next to the stoop; planter boxes on the front rail
    const fw = 2.7, f = (u, w) => pt(F27, u, w);
    fence([f(0.2, 0.05), f(0.2, fw), f(8.9, fw)]);
    fence([f(9.9, fw), f(9.9, 0.05)]);
    for (const [u0, u1] of [[0.4, 2.8], [3.2, 5.6], [6.0, 8.6]]) {
      box(F27, u0, u1, Y0 + 0.86, Y0 + 1.12, fw - 0.36, fw - 0.03, '#e6e3dc');
      for (let u = u0 + 0.12; u < u1 - 0.1; u += 0.24) {
        box(F27, u - 0.1, u + 0.1, Y0 + 1.12, Y0 + 1.3 + ((u * 37) % 7) * 0.012, fw - 0.32, fw - 0.07, (Math.round(u * 10) % 3) ? '#4a6a33' : '#5a7a3a');
        if (Math.round(u * 10) % 2) box(F27, u - 0.05, u + 0.05, Y0 + 1.28, Y0 + 1.36, fw - 0.24, fw - 0.12, (Math.round(u * 7) % 2) ? '#c8323a' : '#e2b030');
      }
    }
    for (const u of [1.3, 3.0, 7.9]) { const p = pt(F27, u, 1.95); umbrella(p[0], p[1], 0.85, 1.95, 2.4, '#c8483c'); }
    label('Mamacitas', '妈妈西塔墨西哥餐厅', pt(F27, 5.1, 3.2), [...pt(F27, 5.1, 9.0), yawTo(F27)]);
  }

  // ================================================================ Wings Over Boston (327 bays C/D)
  {
    const white = '#e9e7e0', u0 = 13.4, u1 = 22.0, wf = 1.9, yb = 2.0, yt = 2.68;
    box(F27, u0, u1, yb, yt, wf - 0.1, wf, white);                       // front fascia
    box(F27, u0, u1, yt - 0.1, yt, 0.0, wf - 0.1, '#d9d7d0');            // deck
    box(F27, u0, u1, yb + 0.28, yb + 0.31, 0.0, wf - 0.1, '#bdbab2');    // soffit
    for (const u of [u0, u1]) box(F27, u - 0.05, u + 0.05, yb, yt, 0.05, wf - 0.1, white);   // end fascias
    for (const u of [13.5, 17.0, 21.9]) { box(F27, u - 0.045, u + 0.045, Y0, yb, wf - 0.14, wf - 0.05, '#1c1c1c'); const p = pt(F27, u, wf - 0.095); ctx.colliders.addCircle(p[0], p[1], 0.12, 0, yb); }
    box(F27, u0 - 0.04, u0 + 0.04, Y0, yb, 0.2, wf - 0.1, '#8a8d8f');   // grey side screen at the left end
    // lightbox over bay C: thin frame + atlas face
    box(F27, 13.6, 17.0, yb + 0.02, yt - 0.02, wf, wf + 0.04, '#cfcdc6');
    aOn(F27, 13.64, 16.96, yb + 0.05, yt - 0.05, wf + 0.045, R.wings);
    ctx.colliders.addBox(...pt(F27, u0, wf / 2), 0.1, wf, Math.atan2(-F27.t[1], F27.t[0]), 0, yb);
    label('Wings Over Boston', '波士顿鸡翅店', pt(F27, 17.5, 3.0), [...pt(F27, 16.0, 9.0), yawTo(F27)]);
  }

  // ================================================================ TEA·DO (331 bay basements; no OSM POI -> signs only)
  {
    BAYS31.forEach((bay, i) => {
      const Fb = bayFront(F31, bay, P31), m = Fb.L / 2;
      box(Fb, m - 0.7, m + 0.7, 1.85, 2.45, 0.02, 0.12, '#141416');
      aOn(Fb, m - 0.7, m + 0.7, 1.85, 2.45, 0.122, R.teado);
      if (i === 0) aOn(Fb, m - 0.92, m - 0.12, 0.75, 1.05, -0.19, R.teaDecal);   // script decal on the left pane
    });
    // dark A-frame board at the W bay's west side
    const c = pt(F31, 0.9, 1.6), n = F31.n, t = F31.t;
    for (const s of [1, -1]) {
      const Fa = { a: [c[0] + n[0] * 0.02 * s, c[1] + n[1] * 0.02 * s], t: s > 0 ? t : [-t[0], -t[1]], n: [n[0] * s, n[1] * s] };
      aquad(P3(Fa, -0.3, 0.2, Y0), P3(Fa, 0.3, 0.2, Y0), P3(Fa, 0.3, 0.0, Y0 + 0.92), P3(Fa, -0.3, 0.0, Y0 + 0.92), R.aframe, [Fa.n[0], 0.2, Fa.n[1]]);
    }
    ctx.colliders.addCircle(c[0], c[1], 0.3, 0, 1);
  }

  // ---------------------------------------------------------------- flush: 2 meshes (paint + atlas)
  let tris = 0, calls = 0;
  const add = (list, m, shadow) => {
    if (!list.length) return;
    const g = mergeGeometries(list); const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = shadow; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.updateMatrix(); mesh.name = m.name;
    ctx.scene.add(mesh); tris += g.attributes.position.count / 3; calls++;
  };
  add(VC, vcMat, true);
  add(AT, atlasMat, true);
  ctx.time.onChange((t) => { atlasMat.emissiveIntensity = 0.06 + 1.1 * t.night; });
  console.log('[shopblocks/sb-huntington-317-331]', 'draw calls', calls, 'tris', Math.round(tris));
}
