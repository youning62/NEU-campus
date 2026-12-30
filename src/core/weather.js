// Weather for the seasons (seasons agent, round 4, 2026-12-24): falling snow + snow cover in winter, falling leaves +
// leaf litter in autumn. State follows src/core/season.js (key J, ?season=); ?weather=0 turns all of it off.
//
//   particles  one THREE.Points per kind (1 draw call each), GPU-animated (uTime); positions wrap in a cell around the
//              camera (snow) or respawn from the nearest deciduous crowns (leaves). Density: setWeatherQuality(level).
//   cover      a small shader patch on the scene's lit materials (MeshStandard / Physical / Lambert / Phong): upward-
//              facing fragments that see the sky get snow (winter) or the leaf-litter map (autumn). "Sees the sky" =
//              a top-down depth map of the 160 m cell around the player (one orthographic depth render, redone after
//              the player moves 40 m; trees, instanced props and people are left out of it), so nothing indoors, under
//              canopies, overhangs or the Snell undercroft gets snow. Walkable surfaces get a lighter dusting
//              (per-material factor from its name: roads / paving less, lawns / beds / roofs full).
//   hook       installed from main.js after the world modules (ctx.onUpdate per frame); engine.js / post.js unchanged.
//
// API: installWeather(ctx) -> { setQuality, stats }; setWeatherQuality(level) with level low | med | high | ultra
// (low = off), or a number 0..1.6 (density scale).
import * as THREE from 'three';
import { getSeason, onSeason } from './season.js';
import { treeColor } from '../world/streetscape/greenery/seasons.js';

const LEVELS = { low: 0, med: 0.55, high: 1, ultra: 1.6 };
const MAX_SNOW = 26000, MAX_LEAF = 4000, LEAF_SLOTS = 48;
const CELL = 160, RES = 512, REFRESH = 40;           // top-depth cell (m), texels, re-render distance (m)
const TOP_Y = 420, NEAR = 1, FAR = 520;

// shared uniforms of the cover patch (one object for every patched material; per-material factors are separate)
const U = {
  uWxSnow: { value: 0 }, uWxLitter: { value: 0 },
  uWxTop: { value: null }, uWxVP: { value: new THREE.Matrix4() }, uWxEps: { value: 0.35 / (FAR - NEAR) }, uWxHasTop: { value: 0 },
  uWxNoise: { value: null }, uWxLit: { value: null }, uWxLitBox: { value: new THREE.Vector4(0, 0, CELL, 0) },
};
let density = 1, inst = null;

/** tileable smooth value noise (256^2, R8, repeat): the snow patches sample it twice instead of hashing per fragment */
function noiseTexture() {
  const N = 256, G = 16, g = new Float32Array(G * G), d = new Uint8Array(N * N);
  let sd = 7; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < G * G; i++) g[i] = r();
  const sm = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0, a = 0.6, f = 1;
    for (let o = 0; o < 3; o++, a *= 0.5, f *= 2) {
      const fx = x / N * G * f, fy = y / N * G * f, ix = Math.floor(fx), iy = Math.floor(fy), tx = sm(fx - ix), ty = sm(fy - iy), M = G * f;
      const at = (i, j) => g[((j % M) % G) * G + ((i % M) % G)] * 0.5 + g[(((j * 7 + i * 3) % M) % G) * G + (((i * 5 + j) % M) % G)] * 0.5;
      v += a * ((at(ix, iy) * (1 - tx) + at(ix + 1, iy) * tx) * (1 - ty) + (at(ix, iy + 1) * (1 - tx) + at(ix + 1, iy + 1) * tx) * ty);
    }
    d[y * N + x] = Math.min(255, v / 1.05 * 255);
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RedFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

/** density scale for the particles (and cover on/off): 'low' | 'med' | 'high' | 'ultra' or a number */
export function setWeatherQuality(level) {
  density = typeof level === 'number' ? Math.max(0, Math.min(1.6, level)) : (LEVELS[level] ?? 1);
  if (inst) inst.apply(getSeason());
  return density;
}

// ------------------------------------------------------------------ cover patch
const SKIP_NAME = /glass|water|sky|lamp|glow|neon|sign|text|label|flag|screen|window|win\b|curtain|emissive|led|light/i;
function factors(name) {
  const n = name || '';
  // thin-layer fix (owner shot 138): the full-strength cover on planter mulch / soil read as a flat grey sheet lying in the
  // raised beds (Snell / ISEC-bridge planters); the shrubs and lawns keep their snow
  if (/mulch|soil|\bbed\b|planting/i.test(n) && !/grass|lawn|turf|hedge|shrub/i.test(n)) return [0, 1.0];
  if (/grass|lawn|turf|mulch|soil|bed|planting|hedge|shrub|gravel|roof|garden/i.test(n)) return [1.0, /roof/i.test(n) ? 0 : 1.0];
  // thin-layer fix (owner shot 137, 2026-12-27): the noise-masked cover on walked hard surfaces read as stray white sheets
  // lying on the paths and decks (cleared / trodden in a snowy campus anyway): no snow cover there; litter (autumn) unchanged
  if (/road|asphalt|street|crosswalk|marking|lane|curb|busway|rail/i.test(n)) return [0, 0.25];
  if (/pave|paving|sidewalk|walk|path|brick|sett|plaza|granite|concrete|ground|terrace|stair|step|court|deck/i.test(n)) return [0, 0.6];
  if (/tree|bark|twig|leaf|bare|conifer|spruce/i.test(n)) return [0.85, 0];
  return [0.85, 0.3];
}
const VERT_DECL = 'varying vec3 vWxW;\nvarying vec3 vWxN;\nvarying vec3 vWxT;\nuniform mat4 uWxVP;\n';
const VERT = `#include <project_vertex>
	{ vec4 wxW = vec4( transformed, 1.0 ); vec3 wxN = objectNormal;
	#ifdef USE_INSTANCING
		wxW = instanceMatrix * wxW; wxN = mat3( instanceMatrix ) * wxN;
	#endif
	wxW = modelMatrix * wxW; vWxW = wxW.xyz; vWxN = normalize( mat3( modelMatrix ) * wxN );
	vWxT = ( uWxVP * wxW ).xyz * 0.5 + 0.5; }   // top-depth map coords (orthographic: affine, exact per vertex)`;
const FRAG_DECL = `varying vec3 vWxW;
varying vec3 vWxN;
varying vec3 vWxT;
uniform float uWxSnow, uWxLitter, uWxEps, uWxHasTop, uWxMatS, uWxMatL;
uniform sampler2D uWxTop, uWxLit, uWxNoise;
uniform vec4 uWxLitBox;
`;
const FRAG = `#include <color_fragment>
	if ( uWxSnow * uWxMatS + uWxLitter * uWxMatL > 0.0 ) {
		float wxUp = smoothstep( 0.45, 0.85, normalize( vWxN ).y );
		// cheap masks first; the sky-visibility lookup only runs where something would be drawn
		float wxS = 0.0; vec4 wxT = vec4( 0.0 );
		if ( wxUp > 0.0 && uWxSnow > 0.0 ) {
			float wxN = texture2D( uWxNoise, vWxW.xz * 0.0121 ).r * 0.62 + texture2D( uWxNoise, vWxW.xz * 0.083 ).r * 0.38;
			wxS = wxUp * uWxMatS * smoothstep( 0.78 - 0.62 * uWxSnow, 1.18 - 0.62 * uWxSnow, wxN );
		}
		if ( wxUp > 0.0 && uWxLitter > 0.0 ) {
			vec2 wxL = ( vWxW.xz - uWxLitBox.xy ) / uWxLitBox.z;
			if ( wxL.x > 0.0 && wxL.y > 0.0 && wxL.x < 1.0 && wxL.y < 1.0 ) { wxT = texture2D( uWxLit, wxL ); wxT.a *= wxUp * uWxLitter * uWxMatL; }
		}
		if ( wxS + wxT.a > 0.003 ) {
			if ( uWxHasTop > 0.5 && vWxT.x > 0.0 && vWxT.y > 0.0 && vWxT.x < 1.0 && vWxT.y < 1.0 ) {
				float wxEx = step( vWxT.z, texture2D( uWxTop, vWxT.xy ).r + uWxEps );
				wxS *= wxEx; wxT.a *= wxEx;
			}
			diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.84, 0.87, 0.92 ), wxS * 0.92 );
			diffuseColor.rgb = mix( diffuseColor.rgb, wxT.rgb, wxT.a );
		}
	}`;
const patched = new WeakSet();
function patchMaterial(m) {
  if (patched.has(m)) return false;
  patched.add(m);
  if (!(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial) || m.transparent || m.opacity < 1 || SKIP_NAME.test(m.name || '')) return false;
  const [ks, kl] = factors(m.name);
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) {
    if (prev !== THREE.Material.prototype.onBeforeCompile) prev.call(this, sh, r);
    if (!sh.vertexShader.includes('#include <project_vertex>') || !sh.fragmentShader.includes('#include <color_fragment>')) return;
    Object.assign(sh.uniforms, U, { uWxMatS: { value: ks }, uWxMatL: { value: kl } });
    sh.vertexShader = VERT_DECL + sh.vertexShader.replace('#include <project_vertex>', VERT);
    sh.fragmentShader = FRAG_DECL + sh.fragmentShader.replace('#include <color_fragment>', FRAG);
  };
  m.customProgramCacheKey = function () { return (prevKey !== THREE.Material.prototype.customProgramCacheKey ? prevKey.call(this) : '') + '|wx2'; };
  m.needsUpdate = true;
  return true;
}

// ------------------------------------------------------------------ particles
const PVERT_COMMON = `
uniform float uTime, uPx, uHasTop, uEps, uDensity;
uniform sampler2D uTop; uniform mat4 uVP;
attribute vec4 aRnd;
varying float vA; varying vec4 vRnd; varying float vAge;
float groundAt( vec3 p ) {      // top surface height test: 1 = p is above whatever the top-depth map saw
	if ( uHasTop < 0.5 ) return 1.0;
	vec4 c = uVP * vec4( p, 1.0 ); vec2 uv = c.xy * 0.5 + 0.5;
	if ( uv.x <= 0.0 || uv.y <= 0.0 || uv.x >= 1.0 || uv.y >= 1.0 ) return 1.0;
	return step( c.z * 0.5 + 0.5, texture2D( uTop, uv ).r + uEps );
}
`;
const SNOW_VERT = PVERT_COMMON + `
uniform vec3 uCam, uWind; uniform vec3 uBox;
void main() {
	vRnd = aRnd; vAge = 0.0;
	float on = step( aRnd.w, uDensity );                     // density: the first fraction of the particles
	float sp = 0.55 + aRnd.y * 0.6;
	vec3 p = position + uWind * uTime * ( 0.7 + 0.6 * aRnd.z ) + vec3( 0.0, -sp * uTime, 0.0 );
	p.x += sin( uTime * ( 0.6 + aRnd.x ) + aRnd.z * 30.0 ) * 0.35; p.z += cos( uTime * ( 0.5 + aRnd.y ) + aRnd.x * 20.0 ) * 0.35;
	p = mod( p - uCam + uBox * 0.5, uBox ) - uBox * 0.5 + uCam;
	vec4 mv = modelViewMatrix * vec4( p, 1.0 );
	float d = -mv.z;
	float size = mix( 0.022, 0.065, aRnd.x * aRnd.x );
	vA = on * groundAt( p ) * smoothstep( 0.8, 2.0, d ) * ( 1.0 - smoothstep( 12.0, 22.0, d ) );
	gl_PointSize = clamp( size * uPx / max( d, 0.1 ), 1.0, uPx * 0.016 );   // cap: no big discs right at the lens
	gl_Position = projectionMatrix * mv;
	if ( vA <= 0.001 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
}`;
const SNOW_FRAG = `
uniform vec3 uCol;
varying float vA; varying vec4 vRnd; varying float vAge;
void main() {
	vec2 q = gl_PointCoord - 0.5; float r = dot( q, q ) * 4.0;
	float a = vA * ( 1.0 - smoothstep( 0.35, 1.0, r ) ) * 0.9;
	if ( a < 0.02 ) discard;
	gl_FragColor = vec4( uCol, a );
}`;
const LEAF_VERT = PVERT_COMMON + `
uniform vec4 uCrown[${LEAF_SLOTS}]; uniform vec3 uLeafCol[${LEAF_SLOTS}]; uniform vec3 uWind;
varying vec3 vCol;
void main() {
	vRnd = aRnd;
	float on = step( aRnd.w, uDensity );
	int ci = int( mod( floor( aRnd.w * 997.0 ), float( ${LEAF_SLOTS} ) ) );
	vec4 cr = uCrown[ ci ];
	float life = 7.0 + aRnd.z * 5.0, ph = fract( uTime / life + aRnd.x ), age = ph * life;
	float cyc = floor( uTime / life + aRnd.x );
	vec3 o = vec3( fract( sin( cyc * 12.9898 + aRnd.y * 78.233 ) * 43758.5 ) - 0.5, fract( sin( cyc * 4.1414 + aRnd.z * 51.7 ) * 23421.6 ) - 0.3, fract( sin( cyc * 7.77 + aRnd.x * 33.1 ) * 13758.9 ) - 0.5 );
	vec3 p0 = cr.xyz + o * cr.w * vec3( 1.6, 0.9, 1.6 );
	float fall = ( 0.75 + aRnd.y * 0.6 ) * age;
	vec3 p = p0 + vec3( 0.0, -fall, 0.0 ) + uWind * age * ( 0.6 + aRnd.z * 0.6 );
	p.x += sin( age * ( 1.3 + aRnd.x ) + aRnd.y * 9.0 ) * 0.7; p.z += cos( age * ( 1.1 + aRnd.z ) + aRnd.x * 7.0 ) * 0.7;
	float landed = 1.0 - groundAt( p );                     // below the top surface: lying on the ground (frozen)
	float fade = smoothstep( 0.0, 0.06, ph ) * ( 1.0 - smoothstep( 0.82, 1.0, ph ) );
	vAge = age + landed * 100.0;
	vCol = uLeafCol[ ci ] * ( 0.8 + 0.4 * aRnd.y );
	vec4 mv = modelViewMatrix * vec4( p, 1.0 ); float d = -mv.z;
	vA = on * step( 0.5, cr.w ) * fade * smoothstep( 1.5, 3.5, d ) * ( 1.0 - smoothstep( 30.0, 45.0, d ) ) * ( 1.0 - landed * 0.6 );
	gl_PointSize = clamp( ( 0.11 + aRnd.x * 0.07 ) * uPx / max( d, 0.1 ), 1.5, uPx * 0.045 );
	gl_Position = projectionMatrix * mv;
	if ( vA <= 0.001 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
}`;
const LEAF_FRAG = `
uniform float uTime, uLight;
varying float vA; varying vec4 vRnd; varying float vAge; varying vec3 vCol;
void main() {
	float t = vAge > 99.0 ? 0.0 : vAge;
	float ang = vRnd.x * 6.28 + t * ( 2.0 + vRnd.z * 3.0 ), flip = abs( cos( t * ( 1.5 + vRnd.y * 2.5 ) + vRnd.z * 6.0 ) );
	if ( vAge > 99.0 ) flip = 0.35;                           // landed: seen flat at a slant
	vec2 q = gl_PointCoord - 0.5; q = mat2( cos( ang ), -sin( ang ), sin( ang ), cos( ang ) ) * q;
	q.x /= max( 0.15, flip ) * 0.55; q.y /= 1.0;
	float r = dot( q, q ) * 4.0;                               // leaf: an ellipse with a pointed tip
	r += max( 0.0, q.y ) * 0.9;
	if ( r > 1.0 || vA < 0.02 ) discard;
	vec3 c = vCol * ( 0.75 + 0.35 * flip ) * uLight;
	gl_FragColor = vec4( c, vA );
}`;

function points(n, vert, frag, uniforms, name, fill) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), rnd = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { fill(pos, i); rnd[i * 4] = Math.random(); rnd[i * 4 + 1] = Math.random(); rnd[i * 4 + 2] = Math.random(); rnd[i * 4 + 3] = (i + Math.random()) / n * 1.6; }   // density gate: w <= density
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 4));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7);
  const m = new THREE.ShaderMaterial({ name, uniforms, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, fog: false });
  const p = new THREE.Points(g, m); p.name = name; p.frustumCulled = false; p.renderOrder = 5; p.visible = false; p.userData.module = 'weather';
  return p;
}

// ------------------------------------------------------------------ install
export function installWeather(ctx) {
  const q = new URLSearchParams(location.search);
  if (q.get('weather') === '0') { console.log('[weather] off (?weather=0)'); return null; }
  const { renderer: R, scene, camera } = ctx;
  if (q.has('wq')) density = +q.get('wq'); else density = LEVELS[ctx.quality] ?? 1;
  const cover = ctx.quality !== 'low' && renderer2(R) && q.get('wxcover') !== '0';   // ?wxcover=0: particles only (A/B)
  const parts = q.get('wxpart') !== '0';                                                // ?wxpart=0: cover only (A/B)
  U.uWxNoise.value = noiseTexture();

  // top-depth map (sky visibility) of the cell around the player
  const rt = new THREE.WebGLRenderTarget(RES, RES);
  rt.depthTexture = new THREE.DepthTexture(RES, RES, THREE.FloatType);
  rt.texture.generateMipmaps = false;
  const topCam = new THREE.OrthographicCamera(-CELL / 2, CELL / 2, CELL / 2, -CELL / 2, NEAR, FAR);
  topCam.up.set(0, 0, -1);
  const depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  let cx = Infinity, cz = Infinity, topMs = 0;
  // left out of the sky-visibility map: trees / props (instanced, alpha-clipped cards), people and cars, particles, the sky
  const excluded = (o) => o.isInstancedMesh || o.isPoints || o.isLine || o.isSprite || o.userData.module === 'life' || o.userData.module === 'weather'
    || o === ctx.sky || (o.geometry?.boundingSphere?.radius ?? 0) > 3000
    || [].concat(o.material || []).some((m) => m && (m.alphaTest > 0 || m.isShaderMaterial || m.transparent && m.opacity < 0.05));
  function renderTop(x, z) {
    const t0 = performance.now();
    cx = x; cz = z;
    topCam.position.set(x, TOP_Y, z); topCam.lookAt(x, 0, z); topCam.updateMatrixWorld(); topCam.updateProjectionMatrix();
    const hidden = [];
    scene.traverseVisible((o) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && excluded(o)) hidden.push(o); });
    for (const o of hidden) o.visible = false;
    const sm = R.shadowMap, au = sm.autoUpdate, nu = sm.needsUpdate, fog = scene.fog, bg = scene.background, om = scene.overrideMaterial, prevRT = R.getRenderTarget();
    sm.autoUpdate = false; sm.needsUpdate = false; scene.fog = null; scene.background = null; scene.overrideMaterial = depthMat;
    try { R.setRenderTarget(rt); R.clear(true, true, false); R.render(scene, topCam); }
    finally {
      R.setRenderTarget(prevRT); scene.overrideMaterial = om; scene.fog = fog; scene.background = bg; sm.autoUpdate = au; sm.needsUpdate = nu;
      for (const o of hidden) o.visible = true;
    }
    U.uWxVP.value.multiplyMatrices(topCam.projectionMatrix, topCam.matrixWorldInverse);
    U.uWxTop.value = rt.depthTexture; U.uWxHasTop.value = 1;
    topMs = performance.now() - t0;
    if (cover) patchScene();
    if (getSeason() === 'autumn') drawLitter();
  }
  let nPatched = 0;
  function patchScene() { scene.traverse((o) => { if (!o.isMesh || o.userData.module === 'life' || o.userData.module === 'weather' || o === ctx.sky) return; for (const m of [].concat(o.material)) if (m && patchMaterial(m)) nPatched++; }); }

  // deciduous crowns (falling leaves, litter): greenery street trees + module trees (ctx.weatherTrees) + treekit leaf cards
  const crowns = [];
  const tmpC = new THREE.Color();
  for (const it of ctx.weatherTrees || []) {
    const col = it.autumn || (it.a !== undefined && it.c0 ? treeColor(it, 'autumn', tmpC.clone()) : tmpC.set(0xd99a22).clone());
    const h = it.fh || it.h || 8, w = it.fw || it.w || 6;
    crowns.push({ x: it.x, y: (it.y || 0) + h * 0.62, z: it.z, r: Math.max(1.2, w * 0.38), gy: it.y || 0, w, col });
  }
  const AUT = [0xe3b52a, 0xd99a22, 0xe07a1e, 0xc9561a, 0xb3341c, 0xcf9a2c].map((h) => new THREE.Color(h));
  scene.traverse((o) => {
    if (!o.isMesh || !/^leaf_/i.test(o.material?.name || '')) return;
    const p = o.geometry.attributes.position, v = new THREE.Vector3(); o.updateWorldMatrix(true, false);
    for (let k = 0; k < p.count; k += 60) {
      v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld);
      crowns.push({ x: v.x, y: v.y, z: v.z, r: 1.2, gy: v.y - 4, w: 2.5, col: AUT[(k / 60 | 0) % AUT.length] });
    }
  });

  // snow
  const BOX = new THREE.Vector3(44, 22, 44);
  const pxU = { value: 800 }, timeU = { value: 0 }, densU = { value: density };
  const common = { uTime: timeU, uPx: pxU, uHasTop: U.uWxHasTop, uEps: U.uWxEps, uTop: U.uWxTop, uVP: U.uWxVP, uDensity: densU };
  const snow = points(MAX_SNOW, SNOW_VERT, SNOW_FRAG, { ...common, uCam: { value: new THREE.Vector3() }, uWind: { value: new THREE.Vector3(0.7, 0, 0.3) }, uBox: { value: BOX }, uCol: { value: new THREE.Color(1, 1, 1) } }, 'weather:snow',
    (a, i) => { a[i * 3] = (Math.random() - 0.5) * BOX.x; a[i * 3 + 1] = (Math.random() - 0.5) * BOX.y; a[i * 3 + 2] = (Math.random() - 0.5) * BOX.z; });
  // leaves
  const crownU = Array.from({ length: LEAF_SLOTS }, () => new THREE.Vector4(0, -999, 0, 0)), colU = Array.from({ length: LEAF_SLOTS }, () => new THREE.Color(1, 0.6, 0.2));
  const leaves = points(MAX_LEAF, LEAF_VERT, LEAF_FRAG, { ...common, uCrown: { value: crownU }, uLeafCol: { value: colU }, uWind: { value: new THREE.Vector3(0.5, 0, 0.2) }, uLight: { value: 1 } }, 'weather:leaves', (a, i) => { a[i * 3] = 0; a[i * 3 + 1] = 0; a[i * 3 + 2] = 0; });
  scene.add(snow, leaves);
  const slotOf = new Map();   // crown -> slot (stable while it stays near)
  function pickCrowns(px, pz) {
    const near = [];
    for (const c of crowns) { const d = (c.x - px) ** 2 + (c.z - pz) ** 2; if (d < 50 * 50) near.push([d, c]); }
    near.sort((a, b) => a[0] - b[0]);
    const keep = new Set(near.slice(0, LEAF_SLOTS).map((e) => e[1]));
    const used = new Set();
    for (const [c, s] of [...slotOf]) { if (keep.has(c)) used.add(s); else slotOf.delete(c); }
    let s = 0;
    for (const c of keep) {
      if (slotOf.has(c)) continue;
      while (used.has(s)) s++;
      if (s >= LEAF_SLOTS) break;
      slotOf.set(c, s); used.add(s); crownU[s].set(c.x, c.y, c.z, c.r); colU[s].copy(c.col);
    }
    for (let k = 0; k < LEAF_SLOTS; k++) if (!used.has(k)) crownU[k].w = 0;
  }

  // leaf litter map (autumn): leaf-coloured specks under the deciduous crowns of the cell
  const lc = document.createElement('canvas'); lc.width = lc.height = RES;
  const lg = lc.getContext('2d');
  const litTex = new THREE.CanvasTexture(lc); litTex.flipY = false; litTex.colorSpace = THREE.SRGBColorSpace;
  U.uWxLit.value = litTex;
  function drawLitter() {
    const x0 = cx - CELL / 2, z0 = cz - CELL / 2, k = RES / CELL;
    U.uWxLitBox.value.set(x0, z0, CELL, 0);
    lg.clearRect(0, 0, RES, RES);
    let seed = 1;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const c of crowns) {
      if (c.x < x0 - 10 || c.x > x0 + CELL + 10 || c.z < z0 - 10 || c.z > z0 + CELL + 10) continue;
      const R0 = Math.max(1.5, c.w * 0.55), n = Math.round(R0 * R0 * 5);
      for (let i = 0; i < n; i++) {
        const a = rnd() * 6.283, r = R0 * Math.sqrt(rnd()) * (rnd() < 0.2 ? 1.5 : 1), f = 0.7 + rnd() * 0.45;
        const px = (c.x + Math.cos(a) * r - x0) * k, pz = (c.z + Math.sin(a) * r - z0) * k;
        lg.fillStyle = `rgba(${Math.min(255, c.col.r ** (1 / 2.2) * 255 * f) | 0},${Math.min(255, c.col.g ** (1 / 2.2) * 255 * f) | 0},${Math.min(255, c.col.b ** (1 / 2.2) * 255 * f) | 0},${0.55 + rnd() * 0.4})`;
        lg.beginPath(); lg.ellipse(px, pz, 0.7 + rnd() * 0.9, 0.4 + rnd() * 0.5, rnd() * 3.14, 0, 6.283); lg.fill();
      }
    }
    litTex.needsUpdate = true;
  }

  // season / density
  const apply = (s) => {
    densU.value = density;
    snow.geometry.setDrawRange(0, Math.ceil(MAX_SNOW * density / 1.6)); leaves.geometry.setDrawRange(0, Math.ceil(MAX_LEAF * density / 1.6));
    snow.visible = parts && s === 'winter' && density > 0;
    leaves.visible = parts && s === 'autumn' && density > 0;
    U.uWxSnow.value = cover && s === 'winter' && density > 0 ? 0.62 : 0;
    U.uWxLitter.value = cover && s === 'autumn' && density > 0 ? 0.85 : 0;
    if (s === 'autumn' && isFinite(cx)) drawLitter();
  };
  onSeason(apply);
  const tmpV = new THREE.Vector2();
  ctx.onUpdate((dt, el) => {
    const p = camera.position;
    timeU.value = el;
    R.getDrawingBufferSize(tmpV);
    pxU.value = tmpV.y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    const day = ctx.time.day ?? 1, li = 0.18 + 0.82 * day;
    snow.material.uniforms.uCol.value.setRGB(0.95 * li, 0.97 * li, 1.0 * li);
    leaves.material.uniforms.uLight.value = li;
    snow.material.uniforms.uCam.value.copy(p);
    const active = snow.visible || leaves.visible || U.uWxSnow.value > 0 || U.uWxLitter.value > 0;
    if (active && Math.hypot(p.x - cx, p.z - cz) > REFRESH) renderTop(Math.round(p.x), Math.round(p.z));
    if (leaves.visible && (el - (pickCrowns.t || -9) > 1.5)) { pickCrowns.t = el; pickCrowns(p.x, p.z); }
  });
  if (cover) patchScene();
  // perf A/B without reloading: 'off' (uniforms 0, particles hidden), 'cover' (no particles), 'full'
  const ab = (mode) => { apply(getSeason()); if (mode !== 'full') { snow.visible = leaves.visible = false; } if (mode === 'off') { U.uWxSnow.value = 0; U.uWxLitter.value = 0; } };
  inst = { apply, ab, setQuality: setWeatherQuality, stats: () => ({ patched: nPatched, crowns: crowns.length, density, topMs: +topMs.toFixed(1), cover }) };
  apply(getSeason());
  window.__weather = inst;
  console.log(`[weather] ${getSeason()}: ${JSON.stringify(inst.stats())}`);
  return inst;
}
const renderer2 = (R) => !!R.capabilities.isWebGL2;
