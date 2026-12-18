// Low-poly vehicle geometries. Local frame: +z = forward, +y = up, x across (car centered at x=0, z=0, y=0 = road).
// Every vertex carries `color` and `aMat` = (paint, glass, headlight, taillight):
//   paint=1 -> vertex color is multiplied by the per-instance paint color; glass -> glossy dark;
//   headlight / taillight -> emissive at night (taillights also when braking, via per-instance iBrake).
import * as THREE from 'three';
import { mergeGeometries } from '../../core/util.js';

const C = (hex) => new THREE.Color(hex);
const WHITE = C(0xffffff);
const GLASS = C(0x1a2128);
const DARK = C(0x1d1e20);
const TRIM = C(0x3a3c40);
const HEAD = C(0xfff4dc);
const TAIL = C(0xb3120f);
const AMBER = C(0xffa21a);
const CHROME = C(0x9a9ea3);

function finish(g, color, mat) {
  g = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3), am = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    col[i * 3] = color.r; col[i * 3 + 1] = color.g; col[i * 3 + 2] = color.b;
    am[i * 4] = mat[0]; am[i * 4 + 1] = mat[1]; am[i * 4 + 2] = mat[2]; am[i * 4 + 3] = mat[3];
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aMat', new THREE.BufferAttribute(am, 4));
  return g;
}
const PAINT = [1, 0, 0, 0], GL = [0, 1, 0, 0], FIX = [0, 0, 0, 0], HL = [0, 0, 1, 0], TL = [0, 0, 0, 1];

function box(w, h, d, x, y, z, color, mat) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return finish(g, color, mat);
}
/** Side profile (pts as [z, y]) extruded across width w centered at x = cx. */
function ext(pts, w, color, mat, cx = 0) {
  const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false, curveSegments: 1 });
  g.rotateY(-Math.PI / 2); // shape x -> +z (forward); extrusion z -> -x
  g.translate(w / 2 + cx, 0, 0);
  return finish(g, color, mat);
}

function lightsAndBumpers(parts, L, W, yLight, { bumperY = 0.32, tailY = yLight, headW = 0.36, tailW = 0.34 } = {}) {
  const zf = L / 2, zr = -L / 2;
  for (const s of [-1, 1]) {
    parts.push(box(headW, 0.13, 0.08, s * (W / 2 - 0.08 - headW / 2), yLight, zf - 0.02, HEAD, HL));
    parts.push(box(tailW, 0.14, 0.08, s * (W / 2 - 0.06 - tailW / 2), tailY, zr + 0.02, TAIL, TL));
  }
  parts.push(box(W * 0.98, 0.2, 0.12, 0, bumperY, zf - 0.02, TRIM, FIX));
  parts.push(box(W * 0.98, 0.2, 0.12, 0, bumperY, zr + 0.02, TRIM, FIX));
  parts.push(box(W * 0.42, 0.14, 0.04, 0, yLight - 0.02, zf + 0.005, DARK, FIX)); // grille
}

function sedan(L = 4.7, W = 1.82, roofH = 1.44, taxi = false) {
  const p = [];
  const hz = L / 2;
  p.push(ext([[-hz, 0.24], [hz, 0.24], [hz, 0.62], [hz - 0.12, 0.76], [L * 0.2, 0.86], [-hz + 0.35, 0.92], [-hz + 0.05, 0.84], [-hz, 0.62]], W, WHITE, PAINT));
  // greenhouse (glass) + roof cap + pillars
  const gw = W - 0.14;
  p.push(ext([[L * 0.2, 0.86], [-hz + 0.38, 0.91], [-L * 0.28, roofH - 0.02], [L * 0.02, roofH - 0.02]], gw, GLASS, GL));
  p.push(ext([[L * 0.03, roofH - 0.04], [-L * 0.27, roofH - 0.04], [-L * 0.25, roofH + 0.01], [L * 0.01, roofH + 0.01]], gw + 0.02, WHITE, PAINT));
  p.push(box(gw + 0.02, roofH - 0.9, 0.1, 0, (roofH + 0.9) / 2 - 0.02, -L * 0.12, WHITE, PAINT)); // B pillar
  lightsAndBumpers(p, L, W, 0.68, { tailY: 0.78 });
  for (const s of [-1, 1]) p.push(box(0.08, 0.06, 0.18, s * (W / 2 + 0.02), 0.95, L * 0.16, WHITE, PAINT)); // mirrors
  if (taxi) {
    p.push(box(0.62, 0.2, 0.26, 0, roofH + 0.11, -L * 0.1, C(0xfff2b0), HL));
    p.push(box(0.64, 0.03, 0.28, 0, roofH + 0.02, -L * 0.1, DARK, FIX));
  }
  return mergeGeometries(p);
}

function hatch(L = 4.1, W = 1.78) {
  const p = [];
  const hz = L / 2;
  p.push(ext([[-hz, 0.24], [hz, 0.24], [hz, 0.62], [hz - 0.15, 0.78], [L * 0.22, 0.88], [-hz + 0.05, 0.96], [-hz, 0.62]], W, WHITE, PAINT));
  const gw = W - 0.14;
  p.push(ext([[L * 0.22, 0.88], [-hz + 0.08, 0.95], [-hz + 0.2, 1.46], [L * 0.0, 1.48]], gw, GLASS, GL));
  p.push(ext([[L * 0.01, 1.46], [-hz + 0.19, 1.44], [-hz + 0.2, 1.51], [0, 1.52]], gw + 0.02, WHITE, PAINT));
  p.push(box(gw + 0.02, 0.56, 0.1, 0, 1.18, -L * 0.18, WHITE, PAINT));
  p.push(box(gw + 0.02, 0.5, 0.12, 0, 1.2, -hz + 0.16, WHITE, PAINT)); // C pillar block
  lightsAndBumpers(p, L, W, 0.7, { tailY: 0.86, tailW: 0.24 });
  return mergeGeometries(p);
}

function suv(L = 4.8, W = 1.96) {
  const p = [];
  const hz = L / 2;
  p.push(ext([[-hz, 0.32], [hz, 0.32], [hz, 0.8], [hz - 0.1, 0.98], [L * 0.24, 1.08], [-hz, 1.1], [-hz, 0.32]], W, WHITE, PAINT));
  const gw = W - 0.12;
  p.push(ext([[L * 0.24, 1.08], [-hz + 0.04, 1.1], [-hz + 0.1, 1.74], [L * 0.07, 1.76]], gw, GLASS, GL));
  p.push(ext([[L * 0.08, 1.74], [-hz + 0.09, 1.72], [-hz + 0.1, 1.8], [L * 0.06, 1.81]], gw + 0.02, WHITE, PAINT));
  p.push(box(gw + 0.02, 0.66, 0.12, 0, 1.42, -L * 0.08, WHITE, PAINT));
  p.push(box(gw + 0.02, 0.66, 0.2, 0, 1.42, -hz + 0.2, WHITE, PAINT));
  p.push(box(W * 0.75, 0.04, L * 0.55, 0, 1.84, -L * 0.1, DARK, FIX)); // roof rails
  lightsAndBumpers(p, L, W, 0.86, { bumperY: 0.42, tailY: 0.98 });
  for (const s of [-1, 1]) p.push(box(0.08, 0.08, 0.2, s * (W / 2 + 0.02), 1.15, L * 0.2, WHITE, PAINT));
  return mergeGeometries(p);
}

function van(L = 5.9, W = 2.04) {
  const p = [];
  const hz = L / 2;
  p.push(ext([[-hz, 0.34], [hz, 0.34], [hz, 0.95], [hz - 0.25, 1.2], [hz - 0.95, 2.35], [hz - 1.1, 2.5], [-hz, 2.5]], W, WHITE, PAINT));
  // windshield + cab side windows (slightly proud of the body)
  p.push(ext([[hz - 0.27, 1.25], [hz - 0.24, 1.24], [hz - 0.94, 2.36], [hz - 0.97, 2.37]], W - 0.16, GLASS, GL, 0));
  for (const s of [-1, 1]) p.push(box(0.02, 0.6, 0.75, s * (W / 2 + 0.005), 1.6, hz - 1.2, GLASS, GL));
  p.push(box(W * 0.98, 0.25, 0.12, 0, 0.42, hz - 0.02, TRIM, FIX));
  p.push(box(W * 0.98, 0.25, 0.12, 0, 0.42, -hz + 0.02, TRIM, FIX));
  for (const s of [-1, 1]) {
    p.push(box(0.3, 0.14, 0.08, s * (W / 2 - 0.25), 0.85, hz - 0.03, HEAD, HL));
    p.push(box(0.14, 0.4, 0.08, s * (W / 2 - 0.1), 0.95, -hz + 0.02, TAIL, TL));
    p.push(box(0.08, 0.2, 0.12, s * (W / 2 + 0.04), 1.55, hz - 1.0, DARK, FIX));
  }
  p.push(box(0.02, 2.0, 0.02, 0, 1.45, -hz - 0.005, DARK, FIX)); // rear door split
  p.push(box(W + 0.01, 0.06, L - 1.2, 0, 0.62, -0.5, TRIM, FIX)); // rub strip
  return mergeGeometries(p);
}

function pickup(L = 5.6, W = 2.0) {
  const p = [];
  const hz = L / 2;
  p.push(ext([[-hz, 0.38], [hz, 0.38], [hz, 0.95], [hz - 0.12, 1.12], [L * 0.17, 1.16], [-hz, 1.14], [-hz, 0.38]], W, WHITE, PAINT));
  const gw = W - 0.12;
  // cab
  p.push(ext([[L * 0.17, 1.16], [-L * 0.13, 1.16], [-L * 0.12, 1.86], [L * 0.03, 1.86]], gw, GLASS, GL));
  p.push(ext([[L * 0.04, 1.84], [-L * 0.125, 1.84], [-L * 0.125, 1.92], [L * 0.03, 1.92]], gw + 0.02, WHITE, PAINT));
  p.push(box(gw + 0.02, 0.7, 0.14, 0, 1.5, -L * 0.125, WHITE, PAINT));
  p.push(box(gw + 0.02, 0.7, 0.1, 0, 1.5, -L * 0.04, WHITE, PAINT));
  // bed: dark floor visible between side walls
  p.push(box(W - 0.2, 0.02, L * 0.36, 0, 1.15, -hz + L * 0.19, DARK, FIX));
  lightsAndBumpers(p, L, W, 0.92, { bumperY: 0.45, tailY: 0.95, tailW: 0.16 });
  p.push(box(W * 0.6, 0.3, 0.05, 0, 0.82, hz + 0.01, CHROME, FIX));
  return mergeGeometries(p);
}

function bus(L = 12.2, W = 2.56) {
  const p = [];
  const hz = L / 2;
  const SILVER = C(0xe6e7e4), YEL = C(0xf2b51c), BLK = C(0x18191b);
  p.push(ext([[-hz, 0.36], [hz, 0.36], [hz, 2.95], [hz - 0.25, 3.12], [-hz + 0.2, 3.12], [-hz, 2.95]], W, SILVER, FIX));
  // window band both sides + windshield + rear window
  for (const s of [-1, 1]) {
    p.push(box(0.02, 1.08, L - 2.6, s * (W / 2 + 0.006), 1.78, -0.55, GLASS, [0, 1, 0.9, 0])); // lit interior at night
    p.push(box(0.025, 0.14, L - 0.4, s * (W / 2 + 0.008), 1.08, 0, YEL, FIX)); // yellow stripe
    p.push(box(0.025, 0.05, L - 0.4, s * (W / 2 + 0.009), 0.98, 0, BLK, FIX));
    p.push(box(0.03, 0.25, L, s * (W / 2 + 0.004), 0.48, 0, C(0x4a4c50), FIX)); // skirt
  }
  // front door (right side = -x)
  p.push(box(0.025, 2.0, 1.1, -(W / 2 + 0.01), 1.4, hz - 1.15, GLASS, GL));
  p.push(box(0.025, 2.0, 1.1, -(W / 2 + 0.01), 1.4, -0.4, GLASS, GL));
  p.push(box(W - 0.2, 1.55, 0.03, 0, 1.85, hz + 0.01, GLASS, GL));
  p.push(box(W - 0.4, 0.7, 0.03, 0, 2.2, -hz - 0.01, GLASS, GL));
  p.push(box(W - 0.5, 0.28, 0.04, 0, 2.8, hz + 0.02, AMBER, HL)); // destination sign
  p.push(box(W * 0.98, 0.32, 0.14, 0, 0.5, hz, BLK, FIX));
  p.push(box(W * 0.98, 0.32, 0.14, 0, 0.5, -hz, BLK, FIX));
  p.push(box(1.7, 0.32, 2.6, 0, 3.26, -1.5, C(0xcfd0cc), FIX)); // roof AC pod
  p.push(box(W * 0.95, 0.12, 0.05, 0, 0.84, hz + 0.02, YEL, FIX));
  for (const s of [-1, 1]) {
    p.push(box(0.32, 0.18, 0.06, s * (W / 2 - 0.3), 0.85, hz + 0.03, HEAD, HL));
    p.push(box(0.2, 0.36, 0.06, s * (W / 2 - 0.18), 1.0, -hz - 0.02, TAIL, TL));
    p.push(box(0.08, 0.35, 0.1, s * (W / 2 + 0.12), 2.3, hz - 0.1, BLK, FIX)); // mirrors
  }
  return mergeGeometries(p);
}

/** Vehicle type table. `wheels`: list of [x, z] wheel centers; r: wheel radius; tw: tire width. */
export function vehicleTypes() {
  const T = [
    { name: 'sedan', geo: sedan(), L: 4.7, W: 1.82, r: 0.33, ly: 0.68, axle: [1.42, -1.38] },
    { name: 'suv', geo: suv(), L: 4.8, W: 1.96, r: 0.38, ly: 0.86, axle: [1.45, -1.42] },
    { name: 'hatch', geo: hatch(), L: 4.1, W: 1.78, r: 0.32, ly: 0.7, axle: [1.28, -1.25] },
    { name: 'taxi', geo: sedan(4.75, 1.82, 1.44, true), L: 4.75, W: 1.82, r: 0.33, ly: 0.68, axle: [1.44, -1.4] },
    { name: 'van', geo: van(), L: 5.9, W: 2.04, r: 0.37, ly: 0.85, axle: [2.05, -1.75] },
    { name: 'pickup', geo: pickup(), L: 5.6, W: 2.0, r: 0.4, ly: 0.92, axle: [1.85, -1.55] },
    { name: 'bus', geo: bus(), L: 12.2, W: 2.56, r: 0.5, ly: 0.9, axle: [4.2, -2.6] },
  ];
  for (const t of T) {
    t.tw = t.name === 'bus' ? 0.3 : 0.24;
    t.wheels = [];
    for (const z of t.axle) for (const s of [-1, 1]) t.wheels.push([s * (t.W / 2 - t.tw / 2 + 0.01), z]);
  }
  return T;
}

/** Unit wheel (radius 1, width 1, axle along x), dark tire + grey hub. */
export function wheelGeometry() {
  const tire = finish(new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).rotateZ(Math.PI / 2), C(0x161616), FIX);
  const cap = (sx) => {
    const g = finish(new THREE.CircleGeometry(0.97, 10).rotateY(sx * Math.PI / 2).translate(sx * 0.5, 0, 0), C(0x1c1c1c), FIX);
    const pos = g.attributes.position, col = g.attributes.color;
    for (let i = 0; i < pos.count; i++) if (Math.hypot(pos.getY(i), pos.getZ(i)) < 0.05) col.setXYZ(i, 0.42, 0.43, 0.45); // lighter hub fading to dark rim
    return g;
  };
  return mergeGeometries([tire, cap(1), cap(-1)]);
}

/** Shared vehicle material: vertex colors * (paint ? instance color : 1), glossy glass, night emissive lights. */
export function vehicleMaterial(uniforms) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.35 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNight = uniforms.uNight;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aMat;\nattribute float iBrake;\nvarying vec4 vMat;\nvarying float vBrake;')
      .replace('#include <color_vertex>', `
        vColor = vec3(color);
        #ifdef USE_INSTANCING_COLOR
          vColor = mix(vColor, vColor * instanceColor.rgb, aMat.x);
        #endif
        vMat = aMat; vBrake = iBrake;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;\nvarying vec4 vMat;\nvarying float vBrake;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.08, vMat.y);\nroughnessFactor = mix(roughnessFactor, 0.85, 1.0 - max(vMat.x, vMat.y));')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.6, vMat.y) * max(vMat.x, vMat.y);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float lightsOn = step(-0.5, vBrake);
        totalEmissiveRadiance += vColor.rgb * lightsOn * (vMat.z * (0.15 + uNight * 5.0) + vMat.w * (uNight * 1.8 + max(vBrake, 0.0) * 2.4));`);
  };
  m.customProgramCacheKey = () => 'neu-vehicle';
  return m;
}
