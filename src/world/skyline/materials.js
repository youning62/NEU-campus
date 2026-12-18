// Facade textures, materials and the "atmospheric perspective" haze used by skyline buildings.
import * as THREE from 'three';
import { rng } from '../../core/util.js';

const PPM = 16;            // pixels per meter in facade textures
const TW = 32, TH = 64;    // tile size in meters (512 x 1024 px)

// shared haze uniforms (updated on time change)
export const haze = {
  color: { value: new THREE.Color(0xb9cbe0) },
  density: { value: 0.00030 },
};

/** Inject a stronger, bluish distance haze in place of the standard fog (far buildings only). */
export function addHaze(mat, strength = 1) {
  mat.fog = true;
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uHazeColor = haze.color;
    sh.uniforms.uHazeDen = haze.density;
    sh.uniforms.uHazeK = { value: strength };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\nuniform vec3 uHazeColor; uniform float uHazeDen; uniform float uHazeK;')
      .replace('#include <fog_fragment>', `#ifdef USE_FOG
  float fogF = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  float hd = uHazeDen * uHazeK;
  float hz = 1.0 - exp( - hd * hd * vFogDepth * vFogDepth );
  hz = clamp(max(fogF, hz) , 0.0, 0.92);
  gl_FragColor.rgb = mix( gl_FragColor.rgb, uHazeColor, hz );
#endif`);
  };
  mat.customProgramCacheKey = () => 'haze' + strength;
  return mat;
}

function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.repeat.set(1 / TW, 1 / TH);
  return t;
}
const hsl = (h, s, l) => `hsl(${h},${s}%,${l}%)`;

/**
 * Facade style definitions. bay/floor in meters, win = window fraction of bay [w, h].
 */
export const STYLES = {
  glass:   { bay: 1.6, floor: 4.0, win: [0.94, 0.78], kind: 'curtain', lit: 0.42 },
  dglass:  { bay: 1.5, floor: 4.0, win: [0.94, 0.80], kind: 'curtain', lit: 0.38 },
  stone:   { bay: 3.2, floor: 3.8, win: [0.55, 0.58], kind: 'punched', lit: 0.36 },
  precast: { bay: 1.8, floor: 3.8, win: [0.70, 0.62], kind: 'punched', lit: 0.40 },
  brick:   { bay: 2.9, floor: 3.4, win: [0.48, 0.55], kind: 'punched', lit: 0.33 },
};

function drawFacade(name, seed) {
  const st = STYLES[name];
  const W = TW * PPM, H = TH * PPM;
  const nb = Math.max(1, Math.round(TW / st.bay)), nf = Math.max(1, Math.round(TH / st.floor));
  const bw = W / nb, fh = H / nf;
  const c = makeCanvas(W, H), g = c.getContext('2d');
  const e = makeCanvas(W, H), ge = e.getContext('2d');
  ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H);
  const r = rng(seed);
  // base wall
  const base = { glass: '#8a9caa', dglass: '#4b5866', stone: '#d3cab9', precast: '#c2bfb8', brick: '#a5634b' }[name];
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  if (name === 'brick') { // brick noise
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${60 + r() * 80},${20 + r() * 30},${10 + r() * 20},${0.08 + r() * 0.1})`; g.fillRect(r() * W, r() * H, 4, 2); }
  }
  for (let f = 0; f < nf; f++) {
    const litFloor = r() < 0.12, darkFloor = r() < 0.25;
    for (let b = 0; b < nb; b++) {
      const x = b * bw, y = H - (f + 1) * fh;
      const ww = bw * st.win[0], wh = fh * st.win[1];
      const wx = x + (bw - ww) / 2, wy = y + fh * 0.12;
      if (st.kind === 'curtain') {
        // glass panel with sky-reflection gradient & per-panel jitter
        const j = (r() - 0.5) * 10;
        const lum = name === 'glass' ? 50 + j : 28 + j * 0.8;
        const gr = g.createLinearGradient(0, wy, 0, wy + wh);
        gr.addColorStop(0, hsl(208, 22, lum + 6)); gr.addColorStop(1, hsl(210, 18, lum - 6));
        g.fillStyle = gr; g.fillRect(wx, wy, ww, wh);
        // spandrel
        g.fillStyle = name === 'glass' ? 'rgba(70,85,100,0.55)' : 'rgba(20,26,34,0.6)';
        g.fillRect(x, y + fh * 0.9, bw, fh * 0.1);
        g.fillRect(x, y, bw, fh * 0.12);
      } else {
        const j = r();
        g.fillStyle = j < 0.15 ? '#5b6670' : j < 0.6 ? '#3b444e' : '#2c333b';
        g.fillRect(wx, wy, ww, wh);
        g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(wx, wy, ww, wh * 0.35);
        // sill shadow
        g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(wx - 1, wy + wh, ww + 2, 2);
      }
      // night: lit windows
      const p = litFloor ? 0.85 : darkFloor ? 0.05 : st.lit;
      if (r() < p) {
        const k = r();
        ge.fillStyle = k < 0.55 ? `rgb(255,${200 + r() * 30 | 0},${130 + r() * 40 | 0})` : k < 0.85 ? `rgb(${215 + r() * 30 | 0},${225 + r() * 20 | 0},255)` : `rgb(255,${170 + r() * 30 | 0},90)`;
        const dim = 0.45 + r() * 0.55;
        ge.globalAlpha = dim;
        ge.fillRect(wx, wy, ww, wh);
        ge.globalAlpha = 1;
      }
    }
    if (st.kind === 'curtain') {
      // mullions
      g.fillStyle = name === 'glass' ? 'rgba(220,228,235,0.55)' : 'rgba(120,130,140,0.5)';
      for (let b = 0; b <= nb; b++) g.fillRect(b * bw - 1, 0, 2, H);
    } else {
      // floor bands (stone/precast)
      g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(0, H - (f + 1) * fh, W, 2);
    }
  }
  return { map: tex(c), emissiveMap: tex(e) };
}

const cache = {};
/** Material for a generic far building facade style. Vertex colours tint the albedo. */
export function facadeMaterial(name) {
  if (cache[name]) return cache[name];
  const { map, emissiveMap } = drawFacade(name, 1234 + name.length * 77);
  const glassy = name === 'glass' || name === 'dglass';
  const m = new THREE.MeshStandardMaterial({
    map, emissiveMap, emissive: 0xffffff, emissiveIntensity: 0,
    vertexColors: true, roughness: glassy ? 0.3 : 0.85, metalness: glassy ? 0.25 : 0.0,
  });
  m.userData.glassy = glassy;
  addHaze(m);
  cache[name] = m;
  return m;
}

export function roofMaterial() {
  if (cache.roof) return cache.roof;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
  addHaze(m);
  return (cache.roof = m);
}

/** Make a canvas texture with a draw callback (meters -> repeat handled by caller). */
export function drawTexture(w, h, draw, { srgb = true, repeat = [1, 1] } = {}) {
  const c = makeCanvas(w, h);
  draw(c.getContext('2d'), w, h);
  const t = tex(c, srgb);
  t.repeat.set(repeat[0], repeat[1]);
  return t;
}

/** All materials that should react to night (emissive windows) & reflect the sky. */
export const nightMats = [];   // {mat, k}
export const glassMats = [];   // materials that get scene.environment as envMap

export function registerNight(mat, k = 1) { nightMats.push({ mat, k }); return mat; }
export function registerGlass(mat, k = 1) { glassMats.push({ mat, k }); return mat; }

/** A soft, controlled sky/ground gradient environment for glass reflections (the engine's Sky env is HDR-hot). */
function makeGlassEnv(renderer) {
  const c = makeCanvas(256, 128), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0.0, '#5f82ad'); gr.addColorStop(0.35, '#9db6cf'); gr.addColorStop(0.49, '#d3dde6');
  gr.addColorStop(0.51, '#8d9296'); gr.addColorStop(0.62, '#62666a'); gr.addColorStop(1.0, '#3e4042');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  // a few soft clouds
  const r = rng(3);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.12})`; g.beginPath(); g.ellipse(r() * 256, 20 + r() * 38, 8 + r() * 22, 2 + r() * 5, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromEquirectangular(t);
  pm.dispose();
  return rt.texture;
}

export function hookTime(ctx) {
  const dayHaze = new THREE.Color(0xb7c9df);
  let env = null;
  try { env = makeGlassEnv(ctx.renderer); } catch (e) { env = null; }
  ctx.time.onChange((t) => {
    // haze: bluish by day, follows fog at dusk/night
    const fog = ctx.scene.fog ? ctx.scene.fog.color : new THREE.Color(0xc9d6e3);
    haze.color.value.copy(dayHaze).lerp(fog, 0.35 + 0.65 * Math.min(1, t.night * 1.4));
    for (const { mat, k } of nightMats) mat.emissiveIntensity = k * THREE.MathUtils.smoothstep(t.night, 0.15, 0.85);
    for (const { mat, k } of glassMats) {
      if (!mat.envMap && env) { mat.envMap = env; mat.needsUpdate = true; }
      mat.envMapIntensity = k * (0.08 + 0.92 * (1 - t.night));
    }
  });
}
