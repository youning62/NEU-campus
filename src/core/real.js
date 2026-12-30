// Realism pass (owner's Three.js realism spec, 2026-12-27): the knobs and helpers for the parts of the spec that the
// earlier lighting / materials passes did not cover. Appearance only: no geometry, colliders or positions.
//   ?real=0   turns the whole pass off (A/B: the look exactly as before this pass)
// What lives here (engine.js, post.js, matEnhance.js and glb.js read it):
//   (a) fill balance: hemisphere light 0.1-0.3 by day, the HDRI IBL carries the sky fill   -> engine.js LIGHT / time.set
//   (b) bloom on High / Ultra, restrained, threshold in display terms                    -> post.js createPost
//   (c) albedo soft-cap (saturation / value knee, "aged" darkening of pure hues)          -> installAlbedoCap (all presets)
//   (d) flat materials: generic world-space detail from the shared PBR library            -> matEnhance.js fallback rules
//   (e) glass on MeshPhysicalMaterial with a real IOR                                    -> matEnhance.js doGlass
import * as THREE from 'three';

const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams('');

export const REAL = {
  on: q.get('real') !== '0',
  // (a) daytime med/high: hemisphere [base, +day] (was [0.2, 0.2], i.e. ~0.4 by day): ~0.2 by day, night unchanged.
  //     The lost uniform fill is partly given back by the directional HDRI IBL (env scale 0.16 -> env).
  hemi: [0.2, 0.0],
  env: 0.19,
  // (b) bloom (UnrealBloomPass on the HDR scene target, before exposure / tone mapping). The threshold is set in display
  //     terms: a pixel blooms only if it would tone-map above `display` (linear, ~sRGB 245) at the current exposure,
  //     and never below `floor` in scene units (the spec's >= 0.85). Lit snow / white precast stay below it; sun glints
  //     on glass and paint, lamps and signs go above.
  bloom: { floor: 0.85, display: 0.9, day: 0.18, night: 0.25, radius: 0.35, scale: 0.5 },
  // (c) albedo soft-cap, measured in sqrt(linear) space (close to sRGB): HSV saturation above satKnee is compressed
  //     toward satMax, value above valKnee toward valMax, and colours past the knee lose up to `darken` of their value
  //     (pigment fade / dirt). Materials tuned to the owner photos (brick tones, pavers #a5644f, lawn, mulch) sit below
  //     the knee and are untouched. Per-material overrides: material.defines REAL_SATK / REAL_SATM / REAL_VMUL.
  albedo: { satKnee: 0.55, satMax: 0.76, valKnee: 0.93, valMax: 0.97, darken: 0.3 },
};
// diagnostics: ?realx=alb,grime,canvas,phys,bloom,age switches single parts off (perf / look bisection)
const SKIP = new Set((q.get('realx') || '').split(',').filter(Boolean));
/** is realism part `k` on (?real != 0 and not listed in ?realx) */
REAL.has = (k) => REAL.on && !SKIP.has(k);

const f4 = (v) => Number(v).toFixed(4);
let capInstalled = false;
/** Patch the physical lighting chunk (Standard + Physical materials only; Basic signs / lamps / lenses untouched). */
export function installAlbedoCap() {
  if (!REAL.has('alb') || capInstalled) return;
  capInstalled = true;
  const A = REAL.albedo, C = THREE.ShaderChunk;
  C.lights_physical_fragment = /* glsl */`
#ifndef REAL_SATK
	#define REAL_SATK ${f4(A.satKnee)}
#endif
#ifndef REAL_SATM
	#define REAL_SATM ${f4(A.satMax)}
#endif
#ifndef REAL_VMUL
	#define REAL_VMUL 1.0
#endif
{
	vec3 rG = sqrt( max( diffuseColor.rgb, 0.0 ) );
	float rMx = max( rG.r, max( rG.g, rG.b ) ), rMn = min( rG.r, min( rG.g, rG.b ) );
	float rS = rMx > 1e-4 ? ( rMx - rMn ) / rMx : 0.0;
	float rSx = max( rS - REAL_SATK, 0.0 );
	float rSn = rS - rSx + ( REAL_SATM - REAL_SATK ) * ( 1.0 - exp( - rSx / ( REAL_SATM - REAL_SATK ) ) );
	float rVx = max( rMx - ${f4(A.valKnee)}, 0.0 );
	float rV = ( rMx - rVx + ${f4(A.valMax - A.valKnee)} * ( 1.0 - exp( - rVx / ${f4(A.valMax - A.valKnee)} ) ) ) * ( 1.0 - ${f4(A.darken)} * rSx ) * REAL_VMUL;
	vec3 rH = ( rG - rMn ) / max( rMx - rMn, 1e-4 );
	rG = rV * ( 1.0 - rSn * ( 1.0 - rH ) );
	diffuseColor.rgb = rG * rG;
}
` + C.lights_physical_fragment;
}

// ---- (b) bloom threshold in display terms: invert three's ACES fit (grey axis) -------------------------------
const rrt = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
/** scene-linear luminance that ACESFilmic (three's fit, exposure e) maps to display value y */
export function acesSceneFor(y, e) {
  let lo = 0, hi = 64;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (rrt(m) < y) lo = m; else hi = m; }
  return ((lo + hi) / 2) * 0.6 / Math.max(e, 1e-3);
}

// ---- (e) glass on MeshPhysicalMaterial, in place --------------------------------------------------------------
// The material OBJECT stays the same (glb.js day/night emissive listeners, shared references, onBeforeCompile chains
// keep working); it only gains the physical fields and prototype, then recompiles once.
let _phys = null;
export function toPhysical(m, ior = 1.52) {
  if (!m || m.isMeshPhysicalMaterial || !m.isMeshStandardMaterial) return m;
  const t = _phys || (_phys = new THREE.MeshPhysicalMaterial());
  for (const k of Object.keys(t)) {
    if (k === 'uuid' || k === 'id' || (k in m && k !== 'type')) continue;
    const v = t[k]; m[k] = v && typeof v.clone === 'function' ? v.clone() : v;
  }
  m.type = 'MeshPhysicalMaterial';
  m.defines = { ...(m.defines || {}), STANDARD: '', PHYSICAL: '' };
  Object.setPrototypeOf(m, THREE.MeshPhysicalMaterial.prototype);
  m.ior = ior; m.specularIntensity = 1;
  m.needsUpdate = true;
  return m;
}

// ---- (d) generic procedural surface set ("grime"), generated in code (no image assets) -----------------------
// Fine grain + pitting (height -> normal map), large soft stains / wear (albedo multiplier and roughness), cavity.
// Same layout as the library 'd' sets (d: albedo x2 around 0.5, n: tangent normal, orm: R cavity, G roughness rel. 0.75,
// B 1), world-space box-projected by matEnhance.js like every library set. Tileable (periodic lattice noise).
export const GRIME_META = { tile: 2.4, maps: ['d', 'n', 'orm'], roughMean: 0.75, kind: 'generic', procedural: true };
export function makeGrimeMaps(N = 512) {
  let seed = 1234567;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const lattice = (p) => { const a = new Float32Array(p * p); for (let i = 0; i < a.length; i++) a[i] = rnd(); return a; };
  const noise = (p, oct, gain) => { // periodic fbm in [0,1], base period p cells over the tile
    const out = new Float32Array(N * N); let amp = 1, tot = 0;
    for (let o = 0; o < oct; o++, p *= 2, amp *= gain) {
      const L = lattice(p); tot += amp;
      for (let y = 0; y < N; y++) {
        const fy = (y / N) * p, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty), y1 = (y0 + 1) % p;
        for (let x = 0; x < N; x++) {
          const fx = (x / N) * p, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % p;
          const a = L[y0 * p + x0], b = L[y0 * p + x1], c = L[y1 * p + x0], d = L[y1 * p + x1];
          out[y * N + x] += amp * (a + (b - a) * sx + (c - a + (a - b - c + d) * sx) * sy);
        }
      }
    }
    for (let i = 0; i < out.length; i++) out[i] /= tot;
    return out;
  };
  const fine = noise(32, 4, 0.55), stain = noise(3, 4, 0.5), pit = noise(96, 2, 0.5);
  const d = new Uint8Array(N * N * 4), n = new Uint8Array(N * N * 4), orm = new Uint8Array(N * N * 4);
  const H = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) {
    const pv = Math.max(0, 0.5 - pit[i]) * 2; // small pits where the pit noise is low
    H[i] = fine[i] * 0.7 - pv * pv * 0.9;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    const s = Math.min(1, Math.max(0, (stain[i] - 0.5) * 3.2 + 0.5)); // soft stain mask, ~50 % coverage, wide edges
    const g = (fine[i] - 0.5);
    const k = 1 + 0.12 * g - 0.12 * (s - 0.5); // albedo multiplier around 1
    d[i * 4] = Math.round(Math.min(255, 127.5 * k * (1 + 0.02 * s)));
    d[i * 4 + 1] = Math.round(Math.min(255, 127.5 * k));
    d[i * 4 + 2] = Math.round(Math.min(255, 127.5 * k * (1 - 0.03 * s)));
    d[i * 4 + 3] = 255;
    const hx = H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N], hy = H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x];
    const sN = 6.0, nx = -hx * sN, ny = -hy * sN, nl = Math.hypot(nx, ny, 1);
    n[i * 4] = Math.round((nx / nl * 0.5 + 0.5) * 255); n[i * 4 + 1] = Math.round((ny / nl * 0.5 + 0.5) * 255); n[i * 4 + 2] = Math.round((1 / nl * 0.5 + 0.5) * 255); n[i * 4 + 3] = 255;
    const cav = Math.max(0, -H[i] + fine[i] * 0.7 - 0.0); // pit depth
    orm[i * 4] = Math.round(255 * Math.max(0.55, 1 - cav * 0.8));
    orm[i * 4 + 1] = Math.round(255 * Math.min(1, Math.max(0.3, 0.75 * (1 + 0.22 * (s - 0.5) * 2 + 0.25 * g))));
    orm[i * 4 + 2] = 255; orm[i * 4 + 3] = 255;
  }
  const tex = (data, name) => {
    const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.colorSpace = THREE.NoColorSpace; t.channel = 1; t.name = name; t.needsUpdate = true;
    return t;
  };
  return { d: tex(d, 'grime_d'), n: tex(n, 'grime_n'), orm: tex(orm, 'grime_orm') };
}

// ---- (c) per-material ageing overrides (all presets but the legacy ?q=low; run from engine time.set) ---------------
// Only for surfaces the global knee cannot reach because they are pastel rather than saturated: the playground EPDM
// rubber (owner photos park-*: sun-faded blue-grey / dull green, ours read lavender and mint).
const AGE_RULES = [
  { re: /^swcp_ground(\.\d+)?$/i, satK: 0.05, satM: 0.18, vmul: 0.8 },
];
const _aged = new WeakSet();
export function ageMaterials(scene) {
  if (!REAL.has('age')) return 0;
  let n = 0;
  scene.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    for (const m of [].concat(o.material)) {
      if (!m || _aged.has(m)) continue;
      _aged.add(m);
      if (!m.isMeshStandardMaterial) continue;
      const r = AGE_RULES.find((x) => x.re.test(m.name || ''));
      if (!r) continue;
      m.defines = { ...(m.defines || {}), REAL_SATK: f4(r.satK), REAL_SATM: f4(r.satM), REAL_VMUL: f4(r.vmul) };
      m.userData.real = { aged: r.re.source };
      m.needsUpdate = true; n++;
    }
  });
  return n;
}
