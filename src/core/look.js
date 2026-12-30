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
    update(sunDir, day, season = 'winter', overcast = 0) {
      const el = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(sunDir.y, -1, 1)));
      const g = THREE.MathUtils.clamp((S.goldenFrom - el) / (S.goldenFrom - S.goldenTo), 0, 1);
      const oc = Math.max(S.overcastBySeason[season] ?? 0, overcast);
      u.w.value.set((1 - g) * (1 - oc), g * (1 - oc), oc);
      // sample direction phi + r must land on the HDRI's sun when phi is the game sun: r = phiS - phiGame
      const phiG = Math.atan2(sunDir.z, sunDir.x);
      u.rot.value.set(phiS[0] - phiG, phiS[1] - phiG, phiS[2] - phiG);
      u.gain.value = S.skyRadiance;
      u.day.value = day;
    },
  };
}

// ------------------------------------------------------------------------------------------------ sun & daylight
// Real solar position for the campus (NOAA approximation), local clock time. The date follows the season (a
// representative day of each; winter = mid-December, when the owner's reference photos were taken on clear
// afternoons with a low SW sun). ?doy=<1..366> overrides the day of the year, ?solar=legacy restores the old
// fixed late-spring arc (sunrise 6:00, sunset 20:30, 62 deg max) for A/B.
export const SOLAR = {
  lat: 42.3398, lon: -71.0892,
  // [day of year, UTC offset of the local clock (EDT -4 / EST -5)]
  dates: { spring: [115, -4], summer: [222, -4], autumn: [288, -4], winter: [349, -5] },
};
/** { elev, azim } in degrees (azimuth from north, clockwise) for local clock hours on day doy. */
export function solarPosition(hours, doy, tz, lat = SOLAR.lat, lon = SOLAR.lon) {
  const D = Math.PI / 180, g = (2 * Math.PI / 365) * (doy - 1 + (hours - 12) / 24);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g)
    - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = ((hours * 60 + eqt + 4 * lon - 60 * tz) / 4 - 180) * D, la = lat * D;
  const sinEl = Math.sin(la) * Math.sin(decl) + Math.cos(la) * Math.cos(decl) * Math.cos(ha);
  const az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(la) - Math.tan(decl) * Math.cos(la)) / D + 180;
  return { elev: Math.asin(THREE.MathUtils.clamp(sinEl, -1, 1)) / D, azim: az };
}
// Daylight balance (med/high pipelines). Sun colour and strength from a simple clear-air transmittance
// exp(-tau * airmass) per channel (Kasten-Young air mass), so the sun warms and weakens smoothly toward the
// horizon instead of the old linear tint; the sky fill (hemisphere + IBL) falls with the sun too, but less, so at a
// low sun the ground is lit mostly by the sky while sun-facing walls glow warm (the December photo look).
export const DAYLIGHT = {
  tau: [0.04, 0.07, 0.15],    // R, G, B optical depth per air mass (clear winter air, a little city haze)
  skyLow: 0.9,               // sky fill at a sun on the horizon, relative to a high sun
  skyFull: 40,               // sun elevation (deg) from which the sky fill is full
  twilight: [-6, 6],         // elevation band over which daylight (time.day) goes 0 -> 1 (civil twilight)
  // exposure: partial adaptation to the key light (a camera that rebalances, but dusk still reads darker)
  // (raised 2026-12-27 to match the photos' mean levels: phone HDR lifts shade a lot; was adapt 0.55, ref 0.98)
  adapt: 0.9, expRef: 1.4, expMax: 2.6,
  overcast: { sun: 0.08, sky: 1.35, fog: 1.8 },
  skyFill: 1.3,
  // visible sky (engine Sky + post.js patchSkyHaze): radiance gain and saturation. The old 0.42 / 1.0 read as a pale
  // grey-white sky after the tone curve; the owner photos show a deep blue clear sky (sRGB ~60,123,204 overhead)
  skyGain: 0.2, skySat: 1.4, skyTint: [0.7, 1.0, 2.1],
  skyExpRef: 1.36, // exposure the sky gain was tuned at: by day the sky gain follows 1 / exposure, so it stays deep blue              // approx. sky irradiance on the ground at full daylight (hemi + IBL, light units)
};

/** Exposure from the key light (daylight pipelines): partial adaptation, night as before (STYLE.exposure.base). */
export function exposureDaylight(day, elevDeg, sunI, skyK, overcast, season) {
  const DL = DAYLIGHT, E = STYLE.exposure, s = Math.sin(elevDeg * Math.PI / 180), c = Math.cos(elevDeg * Math.PI / 180);
  const key = (i, k, sn, cs) => i * (0.35 * Math.max(sn, 0) + 0.25 * Math.max(cs, 0)) + DL.skyFill * k;
  const ref = key(3.4 * 0.985, 1, 0.766, 0.643); // sun at 50 deg, clear: the exposure the look was tuned at
  const e = Math.min(DL.expMax, DL.expRef * Math.pow(ref / Math.max(key(sunI, skyK, s, c), 1e-3), DL.adapt));
  let x = E.base + (e - E.base) * day;
  x *= STYLE.seasonExposure[season] ?? 1;
  if (STYLE.toneMapper === 'agx') x *= STYLE.agxExposure;
  return x;
}
const _tr = [0, 0, 0];
/** Sun colour (max channel 1, written into color) and relative intensity (1 at the zenith) for an elevation. */
export function sunTransmittance(elevDeg, color) {
  const h = Math.max(elevDeg, -1);
  const m = 1 / (Math.sin(Math.max(h, 0.0) * Math.PI / 180) + 0.50572 * Math.pow(h + 6.07995, -1.6364));
  for (let i = 0; i < 3; i++) _tr[i] = Math.exp(-DAYLIGHT.tau[i] * m);
  const mx = Math.max(_tr[0], _tr[1], _tr[2]);
  color.setRGB(_tr[0] / mx, _tr[1] / mx, _tr[2] / mx);
  const lum = 0.2126 * _tr[0] + 0.7152 * _tr[1] + 0.0722 * _tr[2];
  const lum0 = 0.2126 * Math.exp(-DAYLIGHT.tau[0]) + 0.7152 * Math.exp(-DAYLIGHT.tau[1]) + 0.0722 * Math.exp(-DAYLIGHT.tau[2]);
  return lum / lum0;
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
