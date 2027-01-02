// Engine: renderer, sky & lighting, time of day, colliders, labels, per-frame updaters.
import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { pointInPoly, bbox, centroid, signedArea, hypot2 } from './util.js';
import { pickQuality, installGrade, installHeightFog, patchSkyHaze, createPost, installSkyVis, installLampPools } from './post.js';
import { createMaterialEnhancer } from '../world/lib/matEnhance.js';
import { STYLE, createHdriSky, exposureFor, exposureDaylight, SOLAR, solarPosition, DAYLIGHT, sunTransmittance } from './look.js';
import { getSeason, onSeason } from './season.js';
import { QUALITY_PRESETS, resolveQuality, applyQuality } from './quality.js';
import { REAL, installAlbedoCap, ageMaterials } from './real.js';
import { perfOn } from './perfSwitch.js';

// The NEU core (Snell / Curry / Krentzman Quad / Ell-Dodge-Richards-Hayden-Churchill-Mugar / Forsyth St edge / main gate
// on Huntington): where material enhancement and AO are applied and tuned. Game metres, x east, z south.
export const CORE_BOX = { minX: -120, maxX: 240, minZ: -130, maxZ: 230 };

// Lighting per quality preset. 'low' = the original values (look and cost unchanged).
//   hemi = [base, +day], env = PMREM sky environment scale, exposure = [base, +day],
//   fog = FogExp2 density (low) / ground-level density of the height fog (med/high, post.js installHeightFog)
const LIGHT = {
  low: { hemi: [0.25, 0.45], sun: 2.8, env: 0.12, exposure: [0.55, 0.4], fog: 0.00022 },
  // less flat fill than low, image-based light from the sky (real reflections), stronger sun; shade fill is a neutral
  // hemi + warm paving bounce (hemi ground, env ground disc) so soffits and building shadows read warm-grey, not blue
  med: { hemi: [0.2, 0.2], sun: 3.4, env: 0.16, exposure: [0.57, 0.42], fog: 0.00035 },
};
LIGHT.high = LIGHT.med;

export function createEngine(canvas, data) {
  // preserveDrawingBuffer only for automation (Playwright tests / shots read the canvas) or ?pdb: for players it costs a
  // full-screen copy every frame, which is heavy on Windows (WebGL runs on Direct3D there) and on integrated graphics
  const preserve = !!navigator.webdriver || new URLSearchParams(location.search).has('pdb');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: preserve, stencil: true }); // stencil: ctx.pits ground openings
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, perfOn('prcap') ? 1.5 : 2)); // (the preset sets it again below)
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  // graphics preset (quality.js: ?quality=low|high|ultra, saved, default high) -> render pipeline; the legacy
  // ?q=low|med|high still picks a pipeline directly (?q=low = the original look)
  const urlQ = new URLSearchParams(location.search);
  const preset = resolveQuality(), P = QUALITY_PRESETS[preset];
  const quality = urlQ.has('q') ? pickQuality(renderer) : P.pipeline;
  // realism pass (real.js, ?real=0 = off): High / Ultra fill balance = hemisphere ~0.2 by day, the HDRI IBL carries the
  // sky fill; every preset but the legacy ?q=low gets the albedo soft-cap (a few ALU in the lighting chunk)
  const realLook = REAL.on && quality !== 'low' && preset !== 'low';
  const L = realLook ? { ...LIGHT[quality], hemi: REAL.hemi, env: REAL.env } : LIGHT[quality];
  if (quality !== 'low') installAlbedoCap();
  if (urlQ.get('tonemap') === 'agx' || urlQ.get('tonemap') === 'aces') STYLE.toneMapper = urlQ.get('tonemap'); // A/B
  if (quality !== 'low') { installGrade(STYLE); installHeightFog(); renderer.toneMapping = THREE.CustomToneMapping; }
  // sky visibility for covered spaces (post.js installSkyVis): patched into every lit material before any compiles,
  // baked from the finished world on the first frame. ?skyvis=0 turns it off (A/B).
  const skyVis = quality !== 'low' && P.skyVis && renderer.capabilities.isWebGL2 && urlQ.get('skyvis') !== '0'
    ? installSkyVis(CORE_BOX, { debug: new URLSearchParams(location.search).has('skyvisdebug') }) : null;
  // night lamp pools (post.js installLampPools): also patched in before any compiles, baked on the first frame
  const lampPools = quality !== 'low' && urlQ.get('lamppools') !== '0' ? installLampPools() : null;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 9000);
  camera.position.set(0, 1.7, 0);
  camera.rotation.order = 'YXZ';

  // ---------- sky ----------
  const sky = new Sky();
  sky.scale.setScalar(8000);
  const su = sky.material.uniforms;
  su.turbidity.value = 4; su.rayleigh.value = 1.2; su.mieCoefficient.value = 0.004; su.mieDirectionalG.value = 0.8;
  // med/high: clearer, bluer zenith (lower turbidity, more Rayleigh); the horizon is blended into the fog colour
  // (warm haze) by patchSkyHaze below, so distant fogged buildings melt into the sky instead of a grey-white band
  if (quality !== 'low') { su.turbidity.value = 2.4; su.rayleigh.value = 1.9; su.mieCoefficient.value = 0.0035; su.mieDirectionalG.value = 0.82; }
  scene.add(sky);

  const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x6b6a5e, 0.9);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2dd, 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  const S = 160;
  Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 10, far: 1600 });
  // depth bias: the old -0.0004 was 0.64 m along the light over the 10..1600 m depth range (light leaked under wall
  // bases and steps); med/high now rely on the normal offset (quality.js shadowNormalBias) plus ~3 cm of depth bias
  sun.shadow.bias = quality === 'low' ? -0.0004 : -0.03 / 1590;
  sun.shadow.normalBias = quality === 'low' ? 0.6 : 0.18; // less peter-panning: shadows touch the objects that cast them
  scene.add(sun, sun.target);

  scene.fog = new THREE.FogExp2(0xc9d6e3, L.fog);
  // fog colours by time of day; med/high use a warmer, slightly brighter day haze that the sky horizon blends into
  const FOG = quality === 'low'
    ? { day: new THREE.Color(0xc9d6e3), dusk: new THREE.Color(0xd9b49a), night: new THREE.Color(0x0d1320) }
    : { day: new THREE.Color(0xc3cfdc), dusk: new THREE.Color(0xdcb497), night: new THREE.Color(0x0d1320) };
  FOG.overcast = new THREE.Color(0xc4c8cc); // flat grey cloud light

  const pmrem = new THREE.PMREMGenerator(renderer);
  // Image-based light: three CC0 Poly Haven sky HDRIs (day / low sun / overcast) blended by sun elevation and season,
  // rotated to the game's sun (look.js), rendered with the warm ground disc into a cube and prefiltered (PMREM).
  // ?env=procedural keeps the old procedural Sky environment (A/B).
  const envScene = new THREE.Scene();
  const hdriEnv = urlQ.get('env') === 'procedural' ? null : createHdriSky();
  const envSky = new Sky(); envSky.scale.setScalar(1000);
  if (hdriEnv) envScene.add(hdriEnv.mesh); else envScene.add(envSky);
  let envCube = null, envCam = null;
  const setEnvSize = (n) => { // env cube before PMREM: 64 (Low) / 256 / 512 (Ultra)
    if (envCube && envCube.width === n) return;
    envCube?.dispose();
    envCube = new THREE.WebGLCubeRenderTarget(n, { type: THREE.HalfFloatType });
    envCam = new THREE.CubeCamera(0.1, 2000, envCube);
  };
  setEnvSize(P.envSize);
  let overcastU = null;
  if (quality !== 'low') { overcastU = patchSkyHaze(sky.material, scene.fog.color, 0.6, DAYLIGHT.skyGain, 1.1); sky.material.uniforms.hazeBase.value = 0.78; sky.material.uniforms.skySat.value = DAYLIGHT.skySat; sky.material.uniforms.skyTint.value.set(...DAYLIGHT.skyTint); patchSkyHaze(envSky.material, scene.fog.color, 0.5); }
  // Ground in the environment: sunlit warm-grey paving/granite fills the lower hemisphere of the IBL (radiance set per
  // time in time.set), so shaded vertical faces, undersides and metal pick up a warm neutral bounce instead of the
  // blue below-horizon sky continuation (the HDRIs are 'puresky': mirrored sky below the horizon).
  const envGround = new THREE.Mesh(new THREE.CircleGeometry(480, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  envGround.position.y = -3; envScene.add(envGround);
  // and a less saturated sky in the IBL (30 % toward luminance): unoccluded sky light under soffits read blue-white
  // on metal and pale surfaces; the visible sky keeps its colour
  if (quality !== 'low') envSky.material.fragmentShader = envSky.material.fragmentShader.replace('gl_FragColor = vec4( retColor, 1.0 );',
    'retColor = mix( vec3( dot( retColor, vec3( 0.2126, 0.7152, 0.0722 ) ) ), retColor, 0.7 );\n\t\t\tgl_FragColor = vec4( retColor, 1.0 );');
  const GROUND_TINT = new THREE.Color().setRGB(1.0, 0.92, 0.8); // linear: granite/concrete paving lit by the sun
  const sunDirV = new THREE.Vector3();
  const _fogG = new THREE.Color();
  let envRT = null, envRTSize = 0;
  // perf pass (?pmremreuse=0 / ?perfpass=0 off): each time.set prefilters into the previous PMREM target when the cube
  // size is unchanged (no render-target allocation / disposal per change; scene.environment keeps its texture object, so
  // no material needs a program re-check)
  const envReuse = perfOn('pmremreuse');
  let envScale = L.env;
  const enhancer = quality === 'low' || !P.enhance ? null : createMaterialEnhancer({ THREE, scene, renderer }, { box: CORE_BOX, sun, sunDir: sunDirV, hq: quality === 'high' });
  let post = null; // created after the engine object (needs camera); see ctx.post below

  // ---------- time of day ----------
  const timeListeners = [];
  // ?solar=legacy (and ?q=low): the old fixed arc and linear sun/sky ramp; ?doy= day of year; ?overcast=0..1 or
  // ?sky=overcast: cloud cover (time.setOvercast(v) live)
  const legacySun = quality === 'low' || urlQ.get('solar') === 'legacy';
  const doyOverride = urlQ.has('doy') ? THREE.MathUtils.clamp(+urlQ.get('doy') || 1, 1, 366) : 0;
  const _ocSun = new THREE.Color();
  let skyK = 1;
  const time = {
    hours: 15.5, night: 0, sunDir: sunDirV, elev: 0, azim: 0,
    overcast: THREE.MathUtils.clamp(urlQ.get('sky') === 'overcast' ? 1 : +(urlQ.get('overcast') || 0), 0, 1),
    setOvercast(v) { time.overcast = THREE.MathUtils.clamp(+v || 0, 0, 1); time.set(time.hours); },
    onChange(fn) { timeListeners.push(fn); fn(time); },
    set(h) {
      time.hours = ((h % 24) + 24) % 24;
      const season = getSeason();
      let elev, azim;
      if (legacySun) { // the old fixed late-spring arc (?solar=legacy, and the original ?q=low look)
        const dayFrac = (time.hours - 6) / 14.5; // sunrise 6:00, sunset 20:30
        elev = Math.sin(Math.PI * dayFrac) * 68 - 6; // degrees
        azim = 90 + 180 * dayFrac; // east -> south -> west (deg from north, clockwise)
      } else { // real sun for the campus on the season's date (look.js SOLAR), local clock time
        const [doy, tz] = SOLAR.dates[season] || SOLAR.dates.winter;
        ({ elev, azim } = solarPosition(time.hours, doyOverride || doy, tz));
      }
      time.elev = elev; time.azim = azim;
      const el = THREE.MathUtils.degToRad(elev), az = THREE.MathUtils.degToRad(azim);
      // north = -z, east = +x
      time.sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
      su.sunPosition.value.copy(time.sunDir);
      envSky.material.uniforms.sunPosition.value.copy(time.sunDir);
      for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) envSky.material.uniforms[k].value = su[k].value;
      const oc = time.overcast;
      // dusk tint of the haze: the old ramp (from 27 deg down) turned a clear winter afternoon's horizon pink
      const warm = THREE.MathUtils.clamp(1 - (elev - (legacySun ? 2 : 1)) / (legacySun ? 25 : 14), 0, 1);
      let day;
      if (legacySun) {
        day = THREE.MathUtils.clamp((elev + 4) / 14, 0, 1);
        sun.color.setRGB(1, 0.95 - 0.35 * warm, 0.87 - 0.55 * warm);
        sun.intensity = L.sun * day;
        hemi.intensity = L.hemi[0] + L.hemi[1] * day;
      } else {
        // daylight: civil twilight band; the sun itself: clear-air transmittance (colour + strength), set at the horizon
        const DL = DAYLIGHT;
        day = THREE.MathUtils.smoothstep(elev, DL.twilight[0], DL.twilight[1]);
        const tr = sunTransmittance(elev, sun.color);
        sun.intensity = L.sun * tr * THREE.MathUtils.smoothstep(elev, -1.5, 2.5) * (1 - (1 - DL.overcast.sun) * oc);
        sun.color.lerp(_ocSun.setRGB(1, 0.97, 0.94), oc); // what little sun gets through cloud is near white
        // sky fill falls with the sun, but less than the direct beam (Rayleigh sky stays bright at a low sun)
        skyK = (DL.skyLow + (1 - DL.skyLow) * THREE.MathUtils.smoothstep(elev, 0, DL.skyFull)) * (1 + (DL.overcast.sky - 1) * oc);
        hemi.intensity = (L.hemi[0] + L.hemi[1] * day) * (day * skyK + (1 - day));
      }
      time.night = 1 - day;
      hemi.color.setRGB(0.55 + 0.31 * day, 0.6 + 0.28 * day, 0.75 + 0.16 * day);
      // ?env=procedural = the previous look (procedural sky IBL, linear exposure) for A/B
      renderer.toneMappingExposure = quality === 'low' || !hdriEnv ? L.exposure[0] + L.exposure[1] * day
        : legacySun ? exposureFor(day, elev, season) : exposureDaylight(day, elev, sun.intensity, skyK, oc, season);
      if (quality !== 'low') hemi.groundColor.setRGB(0.36 + 0.22 * day, 0.35 + 0.16 * day, 0.31 + 0.09 * day); // warm bounce
      scene.fog.color.copy(FOG.day).lerp(FOG.dusk, warm * day * 0.7 * (1 - oc)).lerp(_fogG.copy(FOG.overcast), oc * day).lerp(FOG.night, time.night);
      scene.fog.density = (ctx.fogBase ?? L.fog) * (ctx.qualitySettings?.fogMul ?? 1) * (1 + (DAYLIGHT.overcast.fog - 1) * oc);
      if (overcastU) overcastU.value = oc * day;
      if (overcastU && !legacySun) su.skyGain.value = DAYLIGHT.skyGain * (1 + (DAYLIGHT.skyExpRef / renderer.toneMappingExposure - 1) * day);
      sun.shadow.intensity = 1 - 0.6 * oc;
      // paving radiance ~ albedo * E_sun / pi, rescaled by 1/envScale since the whole env is scaled by environmentIntensity
      envGround.material.color.copy(GROUND_TINT).multiplyScalar(0.25 * sun.intensity * Math.max(time.sunDir.y, 0) / Math.PI / envScale)
        .add(_fogG.copy(scene.fog.color).multiplyScalar(0.25 * (legacySun ? 1 : day * skyK + (1 - day))));
      if (hdriEnv) hdriEnv.update(time.sunDir, day, season, oc);
      if (envReuse && envRT && envRTSize === envCube.width) {
        envCam.update(renderer, envScene);
        pmrem.fromCubemap(envCube.texture, envRT);
      } else {
        if (envRT) envRT.dispose();
        envCam.update(renderer, envScene);
        envRT = pmrem.fromCubemap(envCube.texture);
        envRTSize = envCube.width;
      }
      scene.environment = envRT.texture;
      scene.environmentIntensity = (STYLE.env.nightIntensity + (1 - STYLE.env.nightIntensity) * day * skyK) * envScale;
      if (quality !== 'low') ageMaterials(scene); // realism pass: per-material albedo ageing (no-op with ?real=0)
      if (enhancer) { enhancer.run(); enhancer.setEnv(envRT.texture, scene.environmentIntensity); }
      lampPools?.setNight(time.night);
      if (skyVis) skyVis.bakeBounce(renderer, scene, time.sunDir, day * (1 - time.overcast)); // sun bounce under cover (no-op before the first bake)
      time.day = day;
      if (post) post.update(time);
      for (const fn of timeListeners) fn(time);
    },
  };

  onSeason(() => time.set(time.hours)); // overcast HDRI share and exposure follow the season

  // ---------- colliders: 2D segments with vertical extent, spatial hash ----------
  const CELL = 16;
  const grid = new Map();
  const key = (cx, cz) => cx * 73856093 ^ cz * 19349663;
  function addSeg(x1, z1, x2, z2, y0, y1) {
    const seg = { x1, z1, x2, z2, y0, y1 };
    const minX = Math.floor(Math.min(x1, x2) / CELL), maxX = Math.floor(Math.max(x1, x2) / CELL);
    const minZ = Math.floor(Math.min(z1, z2) / CELL), maxZ = Math.floor(Math.max(z1, z2) / CELL);
    for (let cx = minX; cx <= maxX; cx++) for (let cz = minZ; cz <= maxZ; cz++) {
      const k = key(cx, cz);
      let arr = grid.get(k); if (!arr) grid.set(k, (arr = []));
      arr.push(seg);
    }
  }
  const colliders = {
    /** polygon [[x,z],...] solid between y0..y1 */
    addPolygon(poly, y0 = 0, y1 = 100) {
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length];
        addSeg(a[0], a[1], b[0], b[1], y0, y1);
      }
    },
    /** open polyline wall (fence, rail barrier) */
    addPolyline(pts, y0 = 0, y1 = 2) {
      for (let i = 1; i < pts.length; i++) addSeg(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], y0, y1);
    },
    /** axis-free box: center x,z, size w (local x) d (local z), rotation about Y */
    addBox(x, z, w, d, rotY = 0, y0 = 0, y1 = 3) {
      const c = Math.cos(rotY), s = Math.sin(rotY);
      const corners = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]);
      colliders.addPolygon(corners, y0, y1);
    },
    addCircle(x, z, r, y0 = 0, y1 = 3, n = 8) {
      const p = [];
      for (let i = 0; i < n; i++) p.push([x + Math.cos((i / n) * Math.PI * 2) * r, z + Math.sin((i / n) * Math.PI * 2) * r]);
      colliders.addPolygon(p, y0, y1);
    },
    /** read-only: every segment {x1,z1,x2,z2,y0,y1} in the cells overlapping the box, each once (line-of-sight tests,
     *  src/modes/sniper/hitreg.js; nothing calls it with the modes off) */
    query(minX, minZ, maxX, maxZ) {
      const out = new Set();
      for (let cx = Math.floor(minX / CELL); cx <= Math.floor(maxX / CELL); cx++) for (let cz = Math.floor(minZ / CELL); cz <= Math.floor(maxZ / CELL); cz++) for (const s of grid.get(key(cx, cz)) || []) out.add(s);
      return [...out];
    },
    /** resolve a moving circle (feet at y, head at y+h). Mutates pos (Vector3). */
    resolve(pos, radius, h = 1.8) {
      const cx = Math.floor(pos.x / CELL), cz = Math.floor(pos.z / CELL);
      for (let iter = 0; iter < 3; iter++) {
        let moved = false;
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
          const arr = grid.get(key(cx + dx, cz + dz));
          if (!arr) continue;
          for (const s of arr) {
            if (pos.y + h < s.y0 || pos.y + 0.3 > s.y1) continue;
            const ex = s.x2 - s.x1, ez = s.z2 - s.z1;
            const L2 = ex * ex + ez * ez || 1e-9;
            let t = ((pos.x - s.x1) * ex + (pos.z - s.z1) * ez) / L2;
            t = Math.max(0, Math.min(1, t));
            const qx = s.x1 + ex * t, qz = s.z1 + ez * t;
            const ddx = pos.x - qx, ddz = pos.z - qz;
            const d2 = ddx * ddx + ddz * ddz;
            if (d2 < radius * radius) {
              const d = Math.sqrt(d2) || 1e-6;
              const push = radius - d;
              pos.x += (ddx / d) * push; pos.z += (ddz / d) * push;
              moved = true;
            }
          }
        }
        if (!moved) break;
      }
    },
  };

  // ---------- walkable surfaces (stairs, plazas, bridges, platforms) ----------
  // Each: {poly, y} flat, or {poly, fn(x,z)->y}. Player stands on highest surface below head that is <= feet + stepHeight.
  // Pits (sunken stairwells / forecourts below grade): inside a pit polygon the floor is the pit's height (may be
  // negative) instead of the ground at 0, and ground-layer surfaces (y < GROUND_Y, i.e. paving at grade) are ignored
  // there; anything higher (a bridge, a landing over the pit) still counts. Pit walls need their own colliders.
  const surfaces = [], pitSurfaces = [];
  const GROUND_Y = 0.3;
  const surfY = (s, x, z) => {
    const b = s.bb;
    if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ || !pointInPoly(x, z, s.poly)) return null;
    return s.fn ? s.fn(x, z) : s.y;
  };
  const heightScan = (x, z, maxY = Infinity) => {
    let best = 0, inPit = false;
    for (const s of pitSurfaces) {
      const y = surfY(s, x, z);
      if (y === null) continue;
      if (!inPit || y > best) best = y;
      inPit = true;
    }
    for (const s of surfaces) {
      const y = surfY(s, x, z);
      if (y === null || (inPit && y < GROUND_Y)) continue;
      if (y <= maxY && y > best) best = y;
    }
    return best;
  };
  // perf pass (?hgrid=0 / ?perfpass=0: the scan above for every query): the player asks every frame, people for each new
  // spot, kart / sniper for their grids, and the scan tests every surface. Buckets over a 16 m grid list, per cell, the
  // surfaces whose bounding box touches it, in the order they were added; a point can only be on a surface whose box
  // contains it, and that surface is in the point's cell, so a query tests the same surfaces in the same order as the
  // scan (same result, fn called for the same surfaces). Boxes that are huge or not finite go in a list every query
  // merges in by index; points off the grid (or NaN) use the scan.
  const hgrid = perfOn('hgrid') ? (() => {
    const W = 16, OFF = 16384, MAXC = 4096; // key (cx + OFF) * 32768 + (cz + OFF) stays a small integer
    const mk = () => ({ cells: new Map(), big: [] });
    const S = mk(), P = mk();
    const add = (g, i, b) => {
      const x0 = Math.floor(b.minX / W), x1 = Math.floor(b.maxX / W), z0 = Math.floor(b.minZ / W), z1 = Math.floor(b.maxZ / W);
      if (!(Math.abs(x0) < OFF && Math.abs(x1) < OFF && Math.abs(z0) < OFF && Math.abs(z1) < OFF) || (x1 - x0 + 1) * (z1 - z0 + 1) > MAXC) { g.big.push(i); return; }
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
        const k = (cx + OFF) * 32768 + (cz + OFF), l = g.cells.get(k);
        if (l) l.push(i); else g.cells.set(k, [i]);
      }
    };
    const key = (x, z) => {
      const cx = Math.floor(x / W), cz = Math.floor(z / W);
      return Math.abs(cx) < OFF && Math.abs(cz) < OFF ? (cx + OFF) * 32768 + (cz + OFF) : -1;
    };
    const info = (g) => { let n = 0, mx = 0; for (const l of g.cells.values()) { n += l.length; if (l.length > mx) mx = l.length; } return { cells: g.cells.size, big: g.big.length, meanList: g.cells.size ? +(n / g.cells.size).toFixed(2) : 0, maxList: mx }; };
    return { S, P, add, key, stats: () => ({ cell: W, surfaces: info(S), pits: info(P) }) };
  })() : null;
  // every add goes into the grid at once (surfaces added after the world build, pits added from an updater: same path)
  const addSurface = (s) => { if (hgrid) hgrid.add(hgrid.S, surfaces.length, s.bb); surfaces.push(s); };
  const addPitSurface = (s) => { if (hgrid) hgrid.add(hgrid.P, pitSurfaces.length, s.bb); pitSurfaces.push(s); };
  let forceScan = false; // tests: the whole heightAt chain (sites wrap it) on the scan, for an A/B in one page
  const heightGrid = (x, z, maxY = Infinity) => {
    const k = hgrid && !forceScan ? hgrid.key(x, z) : -1;
    if (k < 0) return heightScan(x, z, maxY);
    let best = 0, inPit = false;
    // candidates: the cell's list merged with the big list, ascending index = the scan's order
    let L = hgrid.P.cells.get(k), B = hgrid.P.big;
    for (let a = 0, b = 0, na = L ? L.length : 0, nb = B.length; a < na || b < nb;) {
      const s = pitSurfaces[b >= nb || (a < na && L[a] < B[b]) ? L[a++] : B[b++]];
      const y = surfY(s, x, z);
      if (y === null) continue;
      if (!inPit || y > best) best = y;
      inPit = true;
    }
    L = hgrid.S.cells.get(k); B = hgrid.S.big;
    for (let a = 0, b = 0, na = L ? L.length : 0, nb = B.length; a < na || b < nb;) {
      const s = surfaces[b >= nb || (a < na && L[a] < B[b]) ? L[a++] : B[b++]];
      const y = surfY(s, x, z);
      if (y === null || (inPit && y < GROUND_Y)) continue;
      if (y <= maxY && y > best) best = y;
    }
    return best;
  };
  const walkable = {
    addFlat(poly, y) { addSurface({ poly, y, bb: bbox(poly) }); },
    addFn(poly, fn) { addSurface({ poly, fn, bb: bbox(poly) }); },
    /** pit floor: yOrFn = number or fn(x,z) -> y (stairs down); overlapping pits: the highest wins */
    addPit(poly, yOrFn) { addPitSurface(typeof yOrFn === 'function' ? { poly, fn: yOrFn, bb: bbox(poly) } : { poly, y: yOrFn, bb: bbox(poly) }); },
    heightAt: heightGrid, // (site modules wrap this one)
    /** the engine's own lookup (grid) and the plain scan over every surface: the pair the grid is tested with */
    heightAtGrid: heightGrid,
    heightAtScan: heightScan,
    /** tests: the surface lists and the grid's numbers (grid null with ?hgrid=0); { scan: true } routes heightAt to the scan */
    debug: (o) => { if (o && 'scan' in o) forceScan = !!o.scan; return { surfaces, pitSurfaces, grid: hgrid ? hgrid.stats() : null, scan: forceScan }; },
  };

  // ---------- pits: visual openings in the ground (stencil) ----------
  // ctx.pits.add(poly): an invisible mask drawn first writes stencil 1 over the opening; every flat ground-layer mesh
  // (world bbox max y < GROUND_Y) that overlaps an opening is drawn with stencil test NotEqual 1, so the
  // ground is cut out there and the pit interior below grade shows. Pit interiors (objects named pit_* in a GLB, or
  // userData.pit = true anywhere up the parent chain) are never cut. Meshes are (re)classified lazily before a
  // render whenever the scene's top-level child count or the pit list changed.
  const pitGroup = new THREE.Group();
  pitGroup.name = 'pits';
  scene.add(pitGroup);
  const pitMaskMat = new THREE.MeshBasicMaterial({
    colorWrite: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
  });
  const pitBoxes = [];
  let pitSig = '';
  const isPitObj = (o) => { for (let p = o; p; p = p.parent) if (p.userData.pit || /^pit_/i.test(p.name || '')) return true; return false; };
  // the stencil test is GL state, not part of the shader program: switch it on around this mesh's draw calls only
  // (materials stay shared and untouched for every other mesh, no recompiles)
  // (perf pass: a stack with its own top index; push + splice(-6) + destructuring allocated per cut mesh per frame)
  const saved = []; let nSaved = 0;
  function cutBefore(r, s, c, g, m) {
    const k = nSaved; nSaved += 6;
    saved[k] = m.stencilWrite; saved[k + 1] = m.stencilFunc; saved[k + 2] = m.stencilRef; saved[k + 3] = m.stencilFail; saved[k + 4] = m.stencilZFail; saved[k + 5] = m.stencilZPass;
    m.stencilWrite = true; m.stencilFunc = THREE.NotEqualStencilFunc; m.stencilRef = 1;
    m.stencilFail = m.stencilZFail = m.stencilZPass = THREE.KeepStencilOp;
  }
  function cutAfter(r, s, c, g, m) {
    if (nSaved < 6) return;
    const k = (nSaved -= 6);
    m.stencilWrite = saved[k]; m.stencilFunc = saved[k + 1]; m.stencilRef = saved[k + 2]; m.stencilFail = saved[k + 3]; m.stencilZFail = saved[k + 4]; m.stencilZPass = saved[k + 5];
  }
  const flagCut = (o) => {
    if (o.userData.pitCut) return;
    o.userData.pitCut = true;
    const b0 = o.onBeforeRender, a0 = o.onAfterRender;
    o.onBeforeRender = function (...a) { b0.apply(this, a); cutBefore(...a); };
    o.onAfterRender = function (...a) { cutAfter(...a); a0.apply(this, a); };
  };
  const _bb = new THREE.Box3();
  function syncPits() {
    const sig = pitBoxes.length + ':' + scene.children.length;
    if (!pitBoxes.length || sig === pitSig) return;
    pitSig = sig;
    scene.updateMatrixWorld();
    scene.traverse((o) => {
      if (!o.isMesh || o.parent === pitGroup || !o.geometry || !o.material) return;
      if (o.userData.pitCut) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      if (o.isInstancedMesh) { if (!o.boundingBox) o.computeBoundingBox(); _bb.copy(o.boundingBox); } else _bb.copy(o.geometry.boundingBox);
      _bb.applyMatrix4(o.matrixWorld);
      if (_bb.max.y >= GROUND_Y || _bb.isEmpty()) return;
      if (!pitBoxes.some((b) => _bb.max.x >= b.minX && _bb.min.x <= b.maxX && _bb.max.z >= b.minZ && _bb.min.z <= b.maxZ)) return;
      if (isPitObj(o)) return;
      flagCut(o);
    });
  }
  const pits = {
    /** opening polygon [[x,z],...] at grade (y = 0) */
    add(poly, { y = 0.005 } = {}) {
      const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
      const g = new THREE.ShapeGeometry(shape);
      g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
      const m = new THREE.Mesh(g, pitMaskMat);
      m.renderOrder = -1e6; m.castShadow = m.receiveShadow = false; m.userData.pit = true;
      pitGroup.add(m);
      pitBoxes.push(bbox(poly));
      pitSig = '';
      return m;
    },
    sync: syncPits,
  };

  // ---------- labels / locations ----------
  const labelList = [];
  const labels = {
    list: labelList,
    /** {name, x, z, poly?, kind?, teleport?: {x,z,yaw}?, priority?} */
    add(l) {
      if (!l.name) return;
      if (l.poly && (l.x === undefined)) { const c = centroid(l.poly); l.x = c[0]; l.z = c[1]; }
      if (l.poly) l.bb = bbox(l.poly);
      labelList.push(l);
      return l;
    },
    at(x, z) {
      let inside = null, near = null, nd = 40;
      for (const l of labelList) {
        if (l.poly && l.bb && x >= l.bb.minX - 1 && x <= l.bb.maxX + 1 && z >= l.bb.minZ - 1 && z <= l.bb.maxZ + 1 && pointInPoly(x, z, l.poly)) {
          if (!inside || (l.priority || 0) > (inside.priority || 0)) inside = l;
        }
        const d = hypot2(l.x - x, l.z - z) - (l.radius || 0); // (perf pass: exact Math.hypot without its allocation)
        if (d < nd && l.kind !== 'area') { nd = d; near = l; }
      }
      return { inside, near };
    },
  };

  // ---------- per-frame updaters ----------
  const updaters = [];
  const onUpdate = (fn) => updaters.push(fn);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (post) post.setSize(window.innerWidth, window.innerHeight);
  });

  const ctx = { THREE, renderer, scene, camera, sky, sun, hemi, time, colliders, walkable, pits, labels, onUpdate, updaters, data, quality };
  { // classify ground meshes for pit openings before each render of the main scene (cheap when nothing changed)
    const render0 = renderer.render.bind(renderer);
    renderer.render = (s, c) => { if (s === scene) syncPits(); return render0(s, c); };
  }
  ctx.enhancer = enhancer;
  ctx.look = { STYLE, DAYLIGHT, FOG }; // live tuning / A-B from the console (call ctx.time.set(ctx.time.hours) after)
  // ---------- post chain (Ultra): the plain renderer.render(scene, camera) call from the frame loop is routed through
  // it (guarded against re-entry; any other scene/camera or render target, e.g. PMREM, passes straight through).
  // Created on first use, so a live switch to Ultra works without a reload.
  const coreBox3 = new THREE.Box3(new THREE.Vector3(CORE_BOX.minX, -5, CORE_BOX.minZ), new THREE.Vector3(CORE_BOX.maxX, 120, CORE_BOX.maxZ));
  const rawRender = renderer.render.bind(renderer);
  const postOff = { enabled: false, quality, render: () => rawRender(scene, camera), setSize() {}, update() {} };
  let chain = null, usePost = false, inPost = false;
  renderer.render = (s, c) => {
    if (!usePost || inPost || s !== scene || c !== camera || renderer.getRenderTarget() !== null) return rawRender(s, c);
    inPost = true; try { chain.render(0); } finally { inPost = false; }
  };
  // mode: false (no chain) | 'ao' (High: GTAO-lite + the final grade pass) | 'full' / true (Ultra). ?post=0|ao|full overrides.
  const postUrl = urlQ.get('post');
  ctx.setPostChain = (mode) => {
    if (postUrl !== null) mode = postUrl === '0' ? false : postUrl;
    const on = !!mode;
    if (on && !chain && quality !== 'low') { chain = createPost(ctx, 'high', { coreBox: coreBox3 }); if (time.day !== undefined) chain.update(time); }
    if (on && chain) chain.setLite?.(mode === 'ao');
    usePost = !!(on && chain && chain.enabled);
    post = usePost ? chain : postOff;
    ctx.post = post;
  };
  ctx.setPostChain(quality === 'high' ? 'full' : urlQ.has('q') ? false : P.post);
  ctx.setEnvSize = setEnvSize;
  ctx.fogBase = L.fog;
  // presets: applied now (resolution, shadows, env, fog) and again by main.js once the world is built (prop shadows,
  // leaf layer, draw distance); ctx.setQuality(name) switches live (HUD settings, key G)
  ctx.startSettings = P;
  ctx.setQuality = (name) => applyQuality(ctx, name);
  if (!urlQ.has('q')) applyQuality(ctx, preset); else { ctx.preset = preset; ctx.qualitySettings = P; }
  if (lampPools) { // first frame of the real view = the world is built: find the lamp heads, bake the pool map
    const inner = renderer.render.bind(renderer);
    let pending = true;
    ctx.lampPools = lampPools;
    renderer.render = (s, c) => {
      if (pending && s === scene && c === camera) { pending = false; try { lampPools.bake(scene); lampPools.setNight(time.night); } catch (e) { console.error('[lamps]', e); } }
      return inner(s, c);
    };
  }
  if (skyVis) {
    // first frame of the real view = the world is built: bake, then render as usual. ctx.skyVis.rebake() after big changes.
    const inner = renderer.render.bind(renderer);
    let pending = true;
    const skipLife = (o) => o.parent === scene && o.userData.module === 'life'; // people, cars: moving
    ctx.skyVis = { sv: skyVis, setEnabled: skyVis.setEnabled, rebake: () => { syncPits(); skyVis.bake(renderer, scene, { skip: skipLife }); skyVis.bakeBounce(renderer, scene, time.sunDir, time.day * (1 - time.overcast)); } };
    renderer.render = (s, c) => {
      if (pending && s === scene && c === camera) { pending = false; try { ctx.skyVis.rebake(); } catch (e) { console.error('[skyvis]', e); } }
      return inner(s, c);
    };
  }
  return ctx;
}
