// Global look: HDRI image-based lighting, tone mapping and the "style" knobs (exposure, contrast, saturation, warmth).
// Every adjustable style choice lives in STYLE below, so the owner's art-direction feedback is a one-file change.
// engine.js is the only user: it builds the environment here (scene.environment is the single global IBL source) and
// reads the exposure / tone-mapping settings; post.js installGrade() reads the grade constants.
import * as THREE from 'three';
import HDRI_DAY from './hdri/day.js';
import HDRI_GOLDEN from './hdri/golden.js';
import HDRI_OVERCAST from './hdri/overcast.js';

// ------------------------------------------------------------------------------------------------ style constants
export const STYLE = {
  // tone mapping base under the grade: 'aces' (ACES filmic, three's) or 'agx'. See research/render notes / report:
  // ACES keeps the contrast and saturation the owner already signed off on the photo compares; AgX desaturates
  // bright colours more gracefully (snow, sunlit precast) but flattens brick and needs ~1.6x exposure.
  toneMapper: 'aces',
  agxExposure: 1.6, // exposure multiplier applied when toneMapper is 'agx' (keeps mid-grey where ACES had it)
  // exposure = base + day * dayGain, then x a per-elevation trim (golden hour lifted, high noon held back) and the
  // season trim (snow is bright: winter held back so it doesn't clip)
  exposure: { base: 0.57, dayGain: 0.42, noonTrim: -0.04, goldenTrim: 0.06 },
  seasonExposure: { spring: 1.0, summer: 1.0, autumn: 1.0, winter: 0.93 },
  // grade (post.js CustomToneMapping): saturation 1 = untouched, contrast = toe lift (negative opens shadows),
  // warmth = highlight warm / shade neutral split strength (1 = the tuned split)
  saturation: 0.9,
  toeLift: 0.16,
  warmth: 1.0,
  // HDRI environment
  env: {
    skyRadiance: 1.9,      // mean sky radiance the HDRIs are normalised to (env units, before environmentIntensity)
    saturation: 0.7,       // 30 % toward grey: unoccluded sky light under soffits read blue-white (shade job)
    overcastBySeason: { spring: 0.15, summer: 0.0, autumn: 0.2, winter: 0.35 }, // overcast HDRI share
    goldenFrom: 35, goldenTo: 8, // sun elevation (deg): day HDRI above goldenFrom, golden below goldenTo, blend between
    night: [0.006, 0.009, 0.016], // night sky radiance (moonless city glow); no daylight reflections at night
    nightIntensity: 0.25,  // environmentIntensity factor at night (x env scale)
  },
};

// ------------------------------------------------------------------------------------------------ HDRI environment
const HDRIS = [HDRI_DAY, HDRI_GOLDEN, HDRI_OVERCAST];
/** Poly Haven credits (CC0) for research/ATTRIBUTION.md */
export const HDRI_CREDITS = HDRIS.map((h) => `https://polyhaven.com/a/${h.key} (CC0)`);

function decodeRGBE(h) {
  const bin = atob(h.data), n = bin.length, u8 = new Uint8Array(n);
  for (let i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
  // RGBE -> half floats (linear), normalised to unit mean sky radiance
  const out = new Uint16Array(h.w * h.h * 4), k = 1 / h.skyL;
  for (let i = 0; i < h.w * h.h; i++) {
    const e = u8[i * 4 + 3], f = e ? Math.pow(2, e - 136) * k : 0;
    out[i * 4] = THREE.DataUtils.toHalfFloat(u8[i * 4] * f);
    out[i * 4 + 1] = THREE.DataUtils.toHalfFloat(u8[i * 4 + 1] * f);
    out[i * 4 + 2] = THREE.DataUtils.toHalfFloat(u8[i * 4 + 2] * f);
    out[i * 4 + 3] = 15360; // 1.0
  }
  const t = new THREE.DataTexture(out, h.w, h.h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
  t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true;
  return t;
}

/**
 * The env sky: a sphere blending the three HDRIs by sun elevation / season, each rotated so its sun sits at the game's
 * sun azimuth (the clamped sun disc of the HDRI then lines up with the DirectionalLight and the shadows).
 * Returns { mesh, update(sunDir, day, season) }.
 */
export function createHdriSky() {
  const tex = HDRIS.map(decodeRGBE);
  const u = {
    t0: { value: tex[0] }, t1: { value: tex[1] }, t2: { value: tex[2] },
    w: { value: new THREE.Vector3(1, 0, 0) },          // weights day / golden / overcast (sum 1)
    rot: { value: new THREE.Vector3() },               // azimuth offsets (radians) per HDRI
    gain: { value: 1 }, sat: { value: STYLE.env.saturation },
    night: { value: new THREE.Color().setRGB(...STYLE.env.night) }, day: { value: 1 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: /* glsl */`
      uniform sampler2D t0, t1, t2; uniform vec3 w, rot; uniform float gain, sat, day; uniform vec3 night; varying vec3 vDir;
      vec3 eq( sampler2D t, vec3 d, float r ) {
        float phi = atan( d.z, d.x ) + r;
        return texture2D( t, vec2( phi * 0.15915494 + 0.5, acos( clamp( d.y, -1.0, 1.0 ) ) * 0.31830989 ) ).rgb;
      }
      void main() {
        vec3 d = normalize( vDir );
        vec3 c = w.x * eq( t0, d, rot.x ) + w.y * eq( t1, d, rot.y ) + w.z * eq( t2, d, rot.z );
        c = mix( vec3( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) ), c, sat ) * gain;
        gl_FragColor = vec4( mix( night, c, day ), 1.0 );
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(450, 48, 24), mat);
  mesh.renderOrder = -1;
  const S = STYLE.env;
  // HDRI sun azimuth in our equirect convention: phi = (u - 0.5) * 2 pi = atan(z, x)
  const phiS = HDRIS.map((h) => (h.sunU - 0.5) * 2 * Math.PI);
  return {
    mesh, textures: tex,
    update(sunDir, day, season = 'winter') {
      const el = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(sunDir.y, -1, 1)));
      const g = THREE.MathUtils.clamp((S.goldenFrom - el) / (S.goldenFrom - S.goldenTo), 0, 1);
      const oc = S.overcastBySeason[season] ?? 0;
      u.w.value.set((1 - g) * (1 - oc), g * (1 - oc), oc);
      // sample direction phi + r must land on the HDRI's sun when phi is the game sun: r = phiS - phiGame
      const phiG = Math.atan2(sunDir.z, sunDir.x);
      u.rot.value.set(phiS[0] - phiG, phiS[1] - phiG, phiS[2] - phiG);
      u.gain.value = S.skyRadiance;
      u.day.value = day;
    },
  };
}

/** Exposure for the time of day / season (renderer.toneMappingExposure). */
export function exposureFor(day, elevDeg, season) {
  const E = STYLE.exposure;
  const noon = THREE.MathUtils.smoothstep(elevDeg, 40, 62), golden = THREE.MathUtils.smoothstep(elevDeg, 25, 8) * day;
  let e = E.base + E.dayGain * day;
  e *= 1 + E.noonTrim * noon + E.goldenTrim * golden;
  e *= STYLE.seasonExposure[season] ?? 1;
  if (STYLE.toneMapper === 'agx') e *= STYLE.agxExposure;
  return e;
}
