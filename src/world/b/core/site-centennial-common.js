// Centennial Common (west of Forsyth St, between Ryder Hall, the Latino/a Student Cultural Center and Columbus Ave
// side): big open oval lawn (48 x 33 m) with a concrete curb, ringed by a red-brick band and dark asphalt walks; a
// round brick plaza where the walks meet north-east of the oval; a flagpole and a curved concrete seat wall at the
// oval's north-east edge; colourful Adirondack chairs on the lawn; lamps and benches along the ring.
// From OSM (leisure=common + 12 landuse=grass pieces), the BPDA 2023 / Esri aerials and the Commons photo
// "Centennial Common at Northeastern University.jpg" (2021).
import * as THREE from 'three';
import { Kit } from './_kit/index.js';
import { canvasTexture } from '../../../core/util.js';
import { offsetPoly } from './_kit/geo.js';
import DATA from './_site/data.js';
import { MAT, slab, curb, bench, lamp, ellipse, pip, keepOut } from './_site/lib.js';

export const meta = {
  name: 'Centennial Common', zh: '百年草坪', region: 'core',
  sources: ['osm:leisure=common Centennial Common + landuse=grass', 'bpda:ortho-2023 (PDDL)', 'esri:world-imagery (reference only)',
    'commons:File:Centennial Common at Northeastern University.jpg'],
};
export const replaces = [];

const PLAZA = [-89.0, 283.6], PLAZA_R = 7.4;   // round brick plaza (aerial)
const FLAG = [-92.2, 288.6];                   // flagpole (photo: behind the curved seat wall)
const SEAT = { c: [-97.5, 293.5], r: 3.6, a0: -1.25, a1: 0.55 }; // curved concrete seat wall (aerial white arc)

function chairTex() {
  return canvasTexture(64, 16, (g) => {
    ['#e0702a', '#8cc63f', '#2a9fb0', '#f2c230'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 16, 0, 16, 16); });
  }, { mipmaps: false });
}

/** Adirondack chair (slatted, sloped back), local +z = facing; colour index ci (0..3) via palette UVs */
function chair(K, mat, x, z, ry, ci) {
  const parts = [[0.66, 0.04, 0.55, 0, 0.36, 0.05, -0.12], [0.62, 0.8, 0.04, 0, 0.62, -0.28, 0.42], [0.07, 0.04, 0.72, -0.33, 0.6, 0.05, 0], [0.07, 0.04, 0.72, 0.33, 0.6, 0.05, 0],
    [0.05, 0.6, 0.05, -0.31, 0.3, 0.32, 0], [0.05, 0.6, 0.05, 0.31, 0.3, 0.32, 0], [0.05, 0.4, 0.05, -0.3, 0.2, -0.25, 0], [0.05, 0.4, 0.05, 0.3, 0.2, -0.25, 0]];
  for (const [w, h, d, px, py, pz, rx] of parts) {
    const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx); g.translate(px, py, pz); g.rotateY(ry); g.translate(x, 0.01, z);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (ci + 0.5) / 4, 0.5);
    K.geom(mat, g);
  }
}

export async function build(ctx) {
  const K = new Kit(ctx, 'site-centennial-common');
  const pave = K.reg(MAT.pave(), { shadow: false }), asph = K.reg(MAT.asphalt(), { shadow: false });
  const concrete = K.reg(MAT.concrete()), black = K.reg(MAT.black()), alu = K.reg(MAT.alu()), wood = K.reg(MAT.wood());
  const glow = K.reg(MAT.glow(), { shadow: false }), white = K.reg(MAT.alu());
  const chairs = K.reg(new THREE.MeshStandardMaterial({ name: 'site-adirondack', map: chairTex(), roughness: 0.7 }));
  const D = DATA.cc;

  // walks: everything paved in the common is dark asphalt (aerial), drawn just above the ground's plaza layer
  slab(K, asph, D.paved, 0.058, { sides: false });
  // the oval lawn = the largest lawn piece
  const oval = D.lawns.reduce((a, b) => (Math.abs(area(b)) > Math.abs(area(a)) ? b : a));
  const oc = oval.reduce((s, q) => [s[0] + q[0] / oval.length, s[1] + q[1] / oval.length], [0, 0]);
  // brick band around the oval (photo: ~1.6 m red brick inside the asphalt ring) + concrete curb
  slab(K, pave, [{ o: offsetPoly(oval, 1.7), h: [oval] }], 0.066, { sides: false });
  curb(K, concrete, oval, { w: 0.25, y: 0.2, off: 0.1 });
  for (const L of D.lawns) if (L !== oval) curb(K, concrete, L, { w: 0.2, y: 0.12, off: 0.08 });
  // round brick plaza
  {
    const g = new THREE.CircleGeometry(PLAZA_R, 48).rotateX(-Math.PI / 2);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i), -p.getZ(i));
    g.translate(PLAZA[0], 0.075, PLAZA[1]); K.geom(pave, g);
  }
  // flagpole (~15 m, white aluminium) with a flag
  K.cyl(white, FLAG[0], FLAG[1], 0.11, 0.0, 0.5, 12, 0.11);
  K.cyl(white, FLAG[0], FLAG[1], 0.08, 0.5, 14.5, 10, 0.045);
  K.geom(white, new THREE.SphereGeometry(0.1, 8, 6).translate(FLAG[0], 15.05, FLAG[1]));
  ctx.colliders.addCircle(FLAG[0], FLAG[1], 0.15, 0, 15, 8);
  // curved concrete seat wall
  {
    const n = 14, bk = K.bk(concrete);
    for (let i = 0; i < n; i++) {
      const a = SEAT.a0 + ((SEAT.a1 - SEAT.a0) * (i + 0.5)) / n, len = ((SEAT.a1 - SEAT.a0) * SEAT.r) / n + 0.02;
      const x = SEAT.c[0] + Math.cos(a) * SEAT.r, z = SEAT.c[1] + Math.sin(a) * SEAT.r;
      const g = new THREE.BoxGeometry(len, 0.48, 0.55); g.rotateY(-a + Math.PI / 2); g.translate(x, 0.24, z); bk.add(g);
    }
    const pts = []; for (let i = 0; i <= 8; i++) { const a = SEAT.a0 + ((SEAT.a1 - SEAT.a0) * i) / 8; pts.push([SEAT.c[0] + Math.cos(a) * SEAT.r, SEAT.c[1] + Math.sin(a) * SEAT.r]); }
    ctx.colliders.addPolyline(pts, 0, 0.5);
  }
  // Adirondack chairs scattered on the lawn (photo), facing roughly toward the oval centre
  {
    let a = 7;
    const R = () => ((a = (a * 16807) % 2147483647) / 2147483647);
    let k = 0, tries = 0;
    while (k < 16 && tries++ < 400) {
      const x = oc[0] - 18 + R() * 36, z = oc[1] - 12 + R() * 24;
      if (!pip(x, z, oval) || Math.hypot(x - SEAT.c[0], z - SEAT.c[1]) < 5) continue;
      chair(K, chairs, x, z, Math.atan2(oc[0] - x, oc[1] - z) + (R() - 0.5) * 1.2, k % 4); k++;
    }
  }
  // lamps + benches on the outer edge of the ring
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * Math.PI * 2 + 0.2;
    const x = oc[0] + Math.cos(t) * 29.8, z = oc[1] + Math.sin(t) * 22.2;
    if (Math.hypot(x - PLAZA[0], z - PLAZA[1]) < PLAZA_R + 1) continue;
    if (i % 2) lamp(K, black, glow, x, z, 0.06);
    else bench(K, wood, alu, x, z, Math.atan2(oc[0] - x, oc[1] - z), 0.06);
  }
  oval.trees = 'greenery'; // greenery plants LiDAR crowns inside (opt-in)
  keepOut(ctx, [oval]);
  K.label({ name: 'Centennial Common', zh: '百年草坪', poly: D.common, kind: 'area', priority: 2, teleport: { x: -70, z: 276, yaw: 122 } });
  K.finish();
}

function area(p) { let s = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; s += p[i][0] * q[1] - q[0] * p[i][1]; } return s / 2; }
