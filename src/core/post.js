// Post-processing + render-quality presets (render realism, research/render/notes.md).
//
//   ?q=low   the original look and cost: renderer.render straight to the canvas, ACES, MSAA from the canvas.
//   ?q=med   no extra passes: rebalanced lighting (engine.js), filmic grade folded into the tone-mapping function
//            (CustomToneMapping, so it costs nothing), material enhancement (src/world/lib/matEnhance.js).
//   ?q=high  med + a hand-rolled post chain: scene -> HDR MSAA target (+ depth texture) -> GTAO (half res, normals
//            rebuilt from depth, so NO extra geometry pass) -> bloom (night only) -> one final pass doing AO composite,
//            vignette, the same tone-map/grade and sRGB output (exactly once).
//
// Default: high on desktop GPUs, med on phones/tablets and on SwiftShader (the headless screenshot tool: it keeps
// everyone's shots fast; pass ?q=high to see the full chain there).
import * as THREE from 'three';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { REAL, acesSceneFor } from './real.js';
import { perfOn } from './perfSwitch.js';

// Render-pipeline perf pass (?aofast=0 / ?perfpass=0 off): less GTAO work for pixels that get no AO, same image.
//  1. GTAO: the clip-box test (AO only around the NEU core) runs before the normal is rebuilt from 9 depth fetches (the
//     test does not use it), so pixels outside the box are dropped for the price of one fetch
//  2. denoise: a pixel whose centre and disk samples are all exactly 1 (no AO: outside the box) writes 1 without the
//     depth / normal weights (9+ fetches per sample); the weighted mean of equal values is that value
//  3. frames whose view does not reach the core box (grown by the AO radius) skip both passes; the AO target is
//     cleared to 1 once instead, which is what the two passes would write (every GTAO pixel would be discarded)
function patchAO(gtao) {
  const once = (s, a) => s.indexOf(a) >= 0 && s.indexOf(a) === s.lastIndexOf(a);
  const out = { gtao: false, pd: false };
  const g = gtao.gtaoMaterial, gs = g.fragmentShader, N = 'vec3 viewNormal = getViewNormal(vUv);', B = 'vec2 noiseResolution = vec2(textureSize(tNoise, 0));';
  if (once(gs, N) && once(gs, B) && gs.indexOf(N) < gs.indexOf(B) && gs.indexOf('viewNormal', gs.indexOf(N) + N.length) > gs.indexOf(B)) {
    const a = gs.indexOf(N), b = gs.indexOf(B);
    g.fragmentShader = gs.slice(0, a) + gs.slice(a + N.length, b) + N + '\n\t\t\t' + gs.slice(b);
    g.needsUpdate = out.gtao = true;
  }
  const p = gtao.pdMaterial, ps = p.fragmentShader, D = 'float depth = getDepth(vUv.xy);';
  if (once(ps, D) && ps.indexOf('void main()') >= 0 && ps.indexOf(D) > ps.indexOf('void main()') && /poissonDisk\[i\]/.test(ps) && /uniform int index;/.test(ps)) {
    const at = ps.indexOf(D) + D.length;
    p.fragmentShader = ps.slice(0, at) + `
			if (all(equal(textureLod(tDiffuse, vUv, 0.0).rgb, vec3(1.0)))) { // perf pass: all-white neighbourhood = white
				vec4 nt = textureLod(tNoise, vUv * resolution / vec2(textureSize(tNoise, 0)), 0.0);
				vec2 nv = vec2(sin(nt[index % 4] * 2. * PI), cos(nt[index % 4] * 2. * PI));
				mat2 rm = mat2(nv.x, -nv.y, nv.x, nv.y);
				bool flat1 = true;
				for (int i = 0; i < SAMPLES; i++) {
					vec3 sd = poissonDisk[i];
					flat1 = flat1 && all(equal(textureLod(tDiffuse, vUv + rm * (sd.xy * (1. + sd.z * (radius - 1.)) / resolution), 0.0).rgb, vec3(1.0)));
				}
				if (flat1) { gl_FragColor = vec4(1.0); return; }
			}` + ps.slice(at);
    p.needsUpdate = out.pd = true;
  }
  return out;
}

/** Resolve the quality preset from ?q= (low|med|high), else by device. */
export function pickQuality(renderer) {
  const q = new URLSearchParams(location.search).get('q');
  if (q === 'low' || q === 'med' || q === 'high') return q;
  if (/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) return 'med';
  try {
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    if (/swiftshader|llvmpipe|software/i.test(String(name))) return 'med';
  } catch { /* ignore */ }
  return 'high';
}

// Filmic grade, folded into three's tone-mapping step (CustomToneMapping): ACES or AgX (look.js STYLE) then a gentle
// desaturation of the over-saturated procedural colours, a touch of contrast and a neutral-shade / warm-highlight split (only the
// darkest, night-level tones keep a slight cool tint).
// Every material, the Sky and the final post pass use this one function, so tone mapping happens exactly once.
let gradeInstalled = false;
/** style: look.js STYLE (toneMapper 'aces' | 'agx', saturation, toeLift, warmth) */
export function installGrade(style = {}) {
  if (gradeInstalled) return;
  gradeInstalled = true;
  const { toneMapper = 'aces', saturation = 0.9, toeLift = 0.16, warmth = 1 } = style;
  const f = (v) => Number(v).toFixed(4), wm = (a, b) => f(1 + (a - 1) * warmth) + ', ' + f(1 + (b - 1) * warmth);
  const C = THREE.ShaderChunk;
  C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(
    'vec3 CustomToneMapping( vec3 color ) { return color; }',
    /* glsl */`vec3 CustomToneMapping( vec3 color ) {
	vec3 c = ${toneMapper === 'agx' ? 'AgXToneMapping' : 'ACESFilmicToneMapping'}( color );
	float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
	c = mix( vec3( l ), c, ${f(saturation)} );                            // desaturate procedural colours
	c += ${f(toeLift)} * c * ( 1.0 - c ) * ( 1.0 - c );                       // lift the crushed toe a little (open shadows)
	vec3 sh = mix( vec3( ${f(1 - 0.025 * warmth)}, ${f(1 - 0.01 * warmth)}, ${f(1 + 0.025 * warmth)} ), vec3( 0.995 ), smoothstep( 0.02, 0.15, l ) ); // neutral shade, night stays cool
	c *= mix( sh, vec3( ${wm(1.02, 1.0)}, ${f(1 - 0.025 * warmth)} ), smoothstep( 0.05, 0.7, l ) );
	return clamp( c, 0.0, 1.0 );
}`);
}

// Height-based aerial perspective (med/high): replaces FogExp2's exp(-(d*density)^2) — which is ~1 % at 300 m and then
// saturates fast, so far-proxy tiles popped in clear air while the skyline washed out — with exponential fog over the
// radial distance whose density falls off with the mean height of the view ray (scale height FOG_H): ground-level
// distance (200-350 m far-proxy band) hazes 15-25 %, tower tops and views from above stay clear.
// Uses scene.fog = FogExp2 (fogDensity uniform = density at ground level, colour as before).
export const FOG_H = 100.0;
let fogInstalled = false;
export function installHeightFog() {
  if (fogInstalled) return;
  fogInstalled = true;
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\n\tvarying float vFogDepth;\n\tvarying float vFogH;\n#endif\n';
  // world-space height from the (rigid) view matrix: world = R^T (mv - t); averaged with the camera height
  C.fog_vertex = `#ifdef USE_FOG
	vFogDepth = length( mvPosition.xyz );
	vFogH = 0.5 * ( dot( viewMatrix[ 1 ].xyz, mvPosition.xyz - viewMatrix[ 3 ].xyz ) + cameraPosition.y );
#endif
`;
  C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth;\n\tvarying float vFogH;');
  C.fog_fragment = C.fog_fragment.replace('float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );',
    `float fogFactor = 1.0 - exp( - fogDensity * exp( - max( vFogH, 0.0 ) / ${FOG_H.toFixed(1)} ) * vFogDepth );`);
}

/** Blend the Sky shader's horizon into the (linear) fog colour: warm haze band, matching fogged distant geometry. */
export function patchSkyHaze(material, fogColor, amount = 0.75, gain = 1.0, overcastGain = 1.0) {
  material.uniforms.hazeColor = { value: fogColor }; // the live scene.fog.color object
  material.uniforms.hazeAmount = { value: amount };
  // gain < 1 for the VISIBLE sky only: the raw Sky radiance is several times a sunlit white wall, so ACES burnt it to
  // a flat grey-white; real clear sky is ~1/3 of a sunlit white surface. The PMREM sky keeps gain 1 (IBL tuned on it).
  material.uniforms.skyGain = { value: gain };
  // overcast (0..1, engine time.overcast x daylight): the sky becomes a flat bright cloud deck in the haze colour,
  // slightly brighter overhead, no sun disc
  material.uniforms.overcast = { value: 0 };
  material.uniforms.overcastGain = { value: overcastGain };
  material.uniforms.skyTint = { value: new THREE.Vector3(1, 1, 1) }; // linear tint of the clear sky (bluer zenith)
  material.uniforms.skySat = { value: 1 };
  material.uniforms.hazeBase = { value: 0.9 }; // horizon haze brightness (x fog colour) // > 1: deeper blue (the tone curve washes a bright sky toward grey-white)
  material.fragmentShader = material.fragmentShader
    .replace('uniform vec3 up;', 'uniform vec3 up;\nuniform vec3 hazeColor;\nuniform float hazeAmount;\nuniform float skyGain;\nuniform float overcast;\nuniform float overcastGain;\nuniform float skySat;\nuniform vec3 skyTint;\nuniform float hazeBase;')
    .replace('gl_FragColor = vec4( retColor, 1.0 );', `float hz = 1.0 - smoothstep( -0.03, 0.28, direction.y );
			retColor *= skyGain * skyTint;
			retColor = max( mix( vec3( dot( retColor, vec3( 0.2126, 0.7152, 0.0722 ) ) ), retColor, skySat ), 0.0 );
			retColor = mix( retColor, hazeColor * ( hazeBase + 0.15 * hz ), hz * hz * hazeAmount );
			retColor = mix( retColor, hazeColor * overcastGain * ( 0.8 + 0.3 * clamp( direction.y, 0.0, 1.0 ) ), overcast );
			gl_FragColor = vec4( retColor, 1.0 );`);
  material.needsUpdate = true;
  return material.uniforms.overcast;
}

const FinalShader = {
  uniforms: {
    tDiffuse: { value: null }, tAO: { value: null }, tDepth: { value: null },
    cameraNear: { value: 0.1 }, cameraFar: { value: 1000 },
    aoIntensity: { value: 0.0 }, aoFade: { value: new THREE.Vector2(60, 260) },
    vignette: { value: 0.0 }, toneMappingExposure: { value: 1 }, resolution: { value: new THREE.Vector2(1, 1) },
  },
  vertexShader: /* glsl */`
    precision highp float;
    uniform mat4 modelViewMatrix; uniform mat4 projectionMatrix;
    attribute vec3 position; attribute vec2 uv; varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`,
  fragmentShader: /* glsl */`
    precision highp float;
    uniform sampler2D tDiffuse; uniform sampler2D tAO; uniform sampler2D tDepth;
    uniform float cameraNear; uniform float cameraFar; uniform float aoIntensity; uniform vec2 aoFade;
    uniform float vignette; uniform vec2 resolution;
    varying vec2 vUv;
    #include <tonemapping_pars_fragment>
    #include <colorspace_pars_fragment>
    void main() {
      vec4 c = texture2D( tDiffuse, vUv );
      #ifdef USE_AO
        float d = texture2D( tDepth, vUv ).x;
        if ( d < 1.0 ) {
          float vz = ( cameraNear * cameraFar ) / ( cameraFar - d * ( cameraFar - cameraNear ) ); // view distance
          float ao = texture2D( tAO, vUv ).r;
          // fade with distance (depth precision, fog) and keep AO off the brightest sunlit pixels (AO is ambient only)
          float lum = dot( c.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
          float k = aoIntensity * ( 1.0 - smoothstep( aoFade.x, aoFade.y, vz ) ) * mix( 1.0, 0.75, smoothstep( 0.6, 3.0, lum ) );
          c.rgb *= mix( 1.0, ao, k );
          #ifdef DEBUG_AO
            c.rgb = vec3( mix( 1.0, ao, k ) );
          #endif
        }
      #endif
      vec2 q = vUv - 0.5;
      c.rgb *= 1.0 - vignette * smoothstep( 0.25, 0.85, dot( q, q ) * 2.0 );
      c.rgb = CustomToneMapping( c.rgb );
      gl_FragColor = sRGBTransferOETF( vec4( c.rgb, 1.0 ) );
    }`,
};

/**
 * The post chain. Returns { enabled, render(dt), setSize(w,h), update(time) }.
 * For quality 'low' / 'med' render() is just renderer.render(scene, camera).
 */
export function createPost(ctx, quality, { coreBox = null } = {}) {
  const { renderer, scene, camera } = ctx;
  const direct = () => renderer.render(scene, camera);
  if (quality !== 'high' || !renderer.capabilities.isWebGL2) {
    return { enabled: false, quality, render: direct, setSize() {}, update() {} };
  }
  const size = new THREE.Vector2();
  const pr = () => renderer.getPixelRatio();
  renderer.getSize(size);
  let W = Math.max(1, Math.floor(size.x * pr())), H = Math.max(1, Math.floor(size.y * pr()));

  const depthTexture = new THREE.DepthTexture(W, H);
  // depth + stencil (the stencil holds ctx.pits ground openings, see engine.js; without it they silently fail here)
  depthTexture.format = THREE.DepthStencilFormat;
  depthTexture.type = THREE.UnsignedInt248Type;
  const rtScene = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthTexture, depthBuffer: true, stencilBuffer: true });
  rtScene.texture.name = 'post.scene';

  // GTAO at half resolution, normals reconstructed from the depth buffer (no MeshNormalMaterial re-render of the scene).
  // GTAOPass.setGBuffer(depth) in the constructor dereferences the normal target it then does not create, so build it
  // with its own (tiny) G-buffer first and switch it to our depth texture afterwards.
  const gtao = new GTAOPass(scene, camera, 2, 2);
  gtao.setGBuffer(depthTexture);
  gtao.normalRenderTarget.setSize(1, 1);
  gtao.output = GTAOPass.OUTPUT.Off;
  gtao.updateGtaoMaterial({ radius: 3.5, distanceExponent: 1.8, thickness: 2.5, distanceFallOff: 1, scale: 1.7, samples: 12 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 8 });
  if (coreBox) gtao.setSceneClipBox(coreBox); // AO only around the NEU core (perf, and where it is tuned)
  const aoFast = coreBox && perfOn('aofast') ? patchAO(gtao) : null; // perf pass, see patchAO
  const aoBox = new THREE.Box3(), _fr = new THREE.Frustum(), _pv = new THREE.Matrix4(), _cc = new THREE.Color();
  let aoWhite = false;
  const aoReaches = () => { // the view frustum meets the core box grown by the AO radius (+ 1 m)
    aoBox.copy(coreBox).expandByScalar(gtao.gtaoMaterial.uniforms.radius.value + 1);
    return _fr.setFromProjectionMatrix(_pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsBox(aoBox);
  };
  const whiteAO = () => { // what GTAO + denoise write when every pixel is outside the box: 1 everywhere
    const prev = renderer.getRenderTarget(), ca = renderer.getClearAlpha();
    renderer.getClearColor(_cc);
    renderer.setRenderTarget(gtao.pdRenderTarget); renderer.setClearColor(0xffffff, 1); renderer.clear(true, false, false);
    renderer.setClearColor(_cc, ca); renderer.setRenderTarget(prev);
    aoWhite = true;
  };
  let aoShift = 1; // half resolution
  const sizeAO = () => {
    const w = Math.max(1, W >> aoShift), h = Math.max(1, H >> aoShift);
    gtao.width = w; gtao.height = h;
    gtao.gtaoRenderTarget.setSize(w, h); gtao.pdRenderTarget.setSize(w, h);
    gtao.gtaoMaterial.uniforms.resolution.value.set(w, h); gtao.pdMaterial.uniforms.resolution.value.set(w, h);
    aoWhite = false; // a resized target holds nothing
  };
  sizeAO();

  // bloom: only switched on when it is dark (lit windows, lamps, signs). Realism pass (real.js, ?real=0 = off): always
  // available on High and Ultra, restrained (threshold >= 0.85 and set in display terms by day, strength <= 0.25,
  // radius 0.35), computed at half resolution (the bright pass and blur chain then run at 1/4 and below)
  const RB = REAL.has('bloom') ? REAL.bloom : null, bs = RB ? RB.scale : 1;
  const bloom = new UnrealBloomPass(new THREE.Vector2(Math.max(2, Math.round(W * bs)), Math.max(2, Math.round(H * bs))), 0.0, RB ? RB.radius : 0.55, 0.9);
  if (RB) { // firefly clamp on the bright-pass input: a lone MSAA sample from a degenerate twig triangle resolves to ~3e4
    // (court-19 pose) and the always-on bloom spread it into a screen-wide veil; real glints (scene 1.3..16) still bloom
    const hp = bloom.materialHighPassFilter;
    hp.fragmentShader = hp.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );', 'vec4 texel = texture2D( tDiffuse, vUv ); texel.rgb = min( texel.rgb, vec3( 16.0 ) );');
    hp.needsUpdate = true;
  }
  let bloomOn = false;

  const finalMat = new THREE.RawShaderMaterial({
    uniforms: THREE.UniformsUtils.clone(FinalShader.uniforms),
    vertexShader: FinalShader.vertexShader, fragmentShader: FinalShader.fragmentShader,
    defines: new URLSearchParams(location.search).has('aodebug') ? { USE_AO: '', DEBUG_AO: '' } : { USE_AO: '' }, depthTest: false, depthWrite: false,
  });
  const U = finalMat.uniforms;
  U.tDiffuse.value = rtScene.texture; U.tDepth.value = depthTexture; U.tAO.value = gtao.pdRenderTarget.texture;
  U.aoIntensity.value = 0.85; U.vignette.value = 0.16;
  const quad = new FullScreenQuad(finalMat);

  const post = {
    enabled: true, quality, gtao, bloom, rtScene, aoFast, aoSkips: 0,
    params: { ao: 1.15, aoNight: 0.7, vignette: 0.1 },
    render() {
      const tm = renderer.toneMapping;
      renderer.setRenderTarget(rtScene);
      renderer.render(scene, camera);
      const info = renderer.info, autoReset = info.autoReset; // keep scene calls/tris in renderer.info
      info.autoReset = false;
      if (U.aoIntensity.value > 0.001) {
        camera.updateMatrixWorld();
        if (aoFast && !aoReaches()) { if (!aoWhite) whiteAO(); post.aoSkips++; } // perf pass: nothing to occlude in view
        else { gtao.render(renderer, null, rtScene); aoWhite = false; }
      }
      if (bloomOn) bloom.render(renderer, null, rtScene, 0, false);
      U.cameraNear.value = camera.near; U.cameraFar.value = camera.far;
      U.toneMappingExposure.value = renderer.toneMappingExposure;
      renderer.setRenderTarget(null);
      quad.render(renderer);
      info.autoReset = autoReset;
      renderer.toneMapping = tm;
    },
    setSize(w, h) {
      W = Math.max(1, Math.floor(w * pr())); H = Math.max(1, Math.floor(h * pr()));
      rtScene.setSize(W, H); sizeAO(); bloom.setSize(Math.max(2, Math.round(W * bs)), Math.max(2, Math.round(H * bs)));
      U.resolution.value.set(W, H);
    },
    /** High preset: half-res GTAO with fewer samples and a lighter strength (less mottling, cheaper) */
    setLite(lite) {
      if (post.lite === lite) return;
      post.lite = lite;
      gtao.updateGtaoMaterial({ samples: lite ? 8 : 12 });
      gtao.updatePdMaterial({ samples: lite ? 4 : 8 });
      aoShift = 1; sizeAO(); // quarter resolution was tried: blotchy dark halos at wall bases and steps
      U.aoIntensity.value = post.params.ao = lite ? 0.85 : 1.15; post.params.aoNight = lite ? 0.55 : 0.7;
    },
    /** called from time.set: night bloom and a softer AO at night */
    update(t) {
      const n = t.night;
      if (RB) { // realism pass: day = sun glints only (display-referred threshold), night = lamps, lit windows, signs
        const k = THREE.MathUtils.smoothstep(n, 0.25, 0.9);
        bloom.strength = RB.day + (RB.night - RB.day) * k;
        bloom.radius = RB.radius;
        bloom.threshold = Math.max(RB.floor, acesSceneFor(RB.display, renderer.toneMappingExposure) * (1 - k) + 0.95 * k);
        bloomOn = bloom.strength > 0.005;
      } else {
        bloomOn = n > 0.25 && !post.lite; // High (lite chain): no bloom, as before
        bloom.strength = 0.42 * THREE.MathUtils.smoothstep(n, 0.25, 0.9);
        bloom.threshold = 0.95;
      }
      U.aoIntensity.value = post.params.ao + (post.params.aoNight - post.params.ao) * n;
      U.vignette.value = post.params.vignette;
    },
  };
  U.resolution.value.set(W, H);
  return post;
}

// ---------------------------------------------------------------------------------------------------------------------
// Sky visibility + sun bounce (med/high): occlusion of the fill light in covered spaces.
// Neither three's HemisphereLight nor the PMREM environment is shadowed, so voids under soffits, undercrofts,
// colonnades and arcades were lit (and their glass mirrored the sky) as if they stood in the open.
// 1. Sky visibility, baked once the world is built: the static scene is rendered into one depth atlas from 21 sky
//    directions (zenith, 4 at 52 deg, 8 at 26 deg, 8 at 8 deg) over the core box, and a 1 m x 2 m voxel grid is baked
//    from it into a 3D texture: G = mean of the up-facing (cos-weighted) and the side visibility, B, A = x / z gradient of the
//    vertical-face visibility (a facade facing open space stays open while the back wall
//    of a void, facing into it, goes dark).
// 2. Sun bounce (R channel of the same texture), re-baked on every time.set: one depth map from the sun, sun visibility per voxel, blurred sideways
//    (box radius 8 m, two passes). A covered space next to sunlit ground or with sun patches in it (Snell's west terrace in the afternoon)
//    keeps a warm bounce fill; one that opens onto shade (the NW entrance void) goes dark.
// Every lit material (patched aomap_fragment) does one trilinear fetch, offset 1.2 m along the geometric normal (out
// of the wall / floor voxels), and scales its indirect diffuse (hemi + env) and env reflection.
// Outside the box, above it, or before the bake: factor 1 (no change).
export const SKYVIS = { dx: 1, dy: 2, y0: 0, ny: 17, off: 1.2, diffMin: 0.25, diffMinSun: 0.42, downMin: 0.5, specMin: 0.04, open: 0.72,
  bounce: 1.0, blur: 8 };
let skyVis = null;
const tex3D = (data, nx, nz, ny, format) => {
  const t = new THREE.Data3DTexture(data, nx, nz, ny);
  t.format = format; t.type = THREE.UnsignedByteType;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping;
  t.unpackAlignment = 1; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
};
export function installSkyVis(box, { debug = false } = {}) {
  if (skyVis) return skyVis;
  const S = SKYVIS;
  const nx = Math.round((box.maxX - box.minX) / S.dx), nz = Math.round((box.maxZ - box.minZ) / S.dx), ny = S.ny;
  const data = new Uint8Array(nx * nz * ny * 4);
  for (let i = 0; i < data.length; i += 4) { data[i] = 0; data[i + 1] = 255; data[i + 2] = 128; data[i + 3] = 128; } // open, no bounce
  const tex = tex3D(data, nx, nz, ny, THREE.RGBAFormat);
  const sun = new THREE.Vector4(0, 1, 0, 0); // x, z = horizontal sun direction, y = on (1) / off (0), w = bounce strength (0 at night)
  // uniforms of built-in materials are cloned per material; array values are copied shallowly, so every material keeps
  // references to these texture / vector objects (updated in place by the bakes and time.set)
  for (const k of ['standard', 'physical', 'lambert', 'phong']) {
    THREE.ShaderLib[k].uniforms.skyVisTex = { value: [tex] };
    THREE.ShaderLib[k].uniforms.skyVisSun = { value: [sun] };
  }
  const W = box.maxX - box.minX, D = box.maxZ - box.minZ, H = ny * S.dy;
  const f = (v) => v.toFixed(4);
  const sm = (x) => `smoothstep( 0.04, ${f(S.open)}, ${x} )`;
  const C = THREE.ShaderChunk;
  C.lights_pars_begin += '\n#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )\nuniform highp sampler3D skyVisTex[ 1 ];\nuniform vec4 skyVisSun[ 1 ];\n#endif\n';
  C.aomap_fragment += /* glsl */`
#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
	if ( skyVisSun[ 0 ].y > 0.5 ) {
		mat3 svR = transpose( mat3( viewMatrix ) );
		vec3 svW = svR * ( - vViewPosition - viewMatrix[ 3 ].xyz );
		vec3 svN = normalize( svR * normal );
		vec3 svQ = svW + normalize( svR * nonPerturbedNormal ) * ${f(S.off)};
		vec3 svU = vec3( ( svQ.x - ${f(box.minX)} ) / ${f(W)}, ( svQ.z - ${f(box.minZ)} ) / ${f(D)}, ( svQ.y - ${f(S.y0)} ) / ${f(H)} );
		vec4 svS = texture( skyVisTex[ 0 ], svU );
		float svB = svS.r * skyVisSun[ 0 ].w;
		vec2 svH = svN.xz / max( length( svN.xz ), 1e-3 );
		// open ground near buildings keeps its tuned fill: only clearly covered points lose it (smoothstep)
		float svV = ${sm('svS.g + ( svS.b * 2.0 - 1.0 ) * svH.x + ( svS.a * 2.0 - 1.0 ) * svH.y')};
		// floors: the mean visibility; ceilings / soffits: fill bounced from the floor and the ground outside reaches
		// further under cover than the sky does
		svV = svN.y >= 0.0 ? mix( svV, ${sm('svS.g')}, svN.y )
			: mix( svV, mix( ${f(S.downMin)}, 1.0, ${sm('svS.g')} ), - svN.y );
		svV = 1.0 - ( 1.0 - svV ) * ( 1.0 - svB ); // + sun bounce from lit ground / sun patches nearby
		vec3 svE = min( svU, 1.0 - svU ) * vec3( ${f(W / 8)}, ${f(D / 8)}, ${f(H / 4)} ); // fade out at the box faces (8 m / 4 m)
		svV = mix( 1.0, svV, clamp( min( min( svE.x, svE.y ), svE.z + 1.0 ), 0.0, 1.0 ) );
		// floor of the fill: a covered space on a sunny day still gets general bounce from lit ground and walls around
		reflectedLight.indirectDiffuse *= mix( mix( ${f(S.diffMin)}, ${f(S.diffMinSun)}, skyVisSun[ 0 ].w ), 1.0, svV );
		reflectedLight.indirectSpecular *= mix( ${f(S.specMin)}, 1.0, svV * svV * svV );
${debug ? '\t\treflectedLight.directDiffuse = vec3( 0.0 ); reflectedLight.directSpecular = vec3( 0.0 ); reflectedLight.indirectSpecular = vec3( 0.0 ); reflectedLight.indirectDiffuse = vec3( svV );' : ''}
	}
#endif
`;
  skyVis = {
    tex, sun, nx, nz, ny, box, baked: false,
    bake: (renderer, scene, opts) => bakeSkyVis(skyVis, renderer, scene, opts),
    bakeBounce: (renderer, scene, sunDir, day) => bakeBounce(skyVis, renderer, scene, sunDir, day),
    setEnabled: (on) => { skyVis.sun.y = on ? 1 : 0; }, // live (quality presets / A-B): the shader skips the fetch
  };
  return skyVis;
}

function skyDirs() {
  const dirs = [[0, 1, 0]];
  const add = (elev, n, a0) => { for (let i = 0; i < n; i++) { const a = (a0 + (360 * i) / n) * Math.PI / 180, e = elev * Math.PI / 180; dirs.push([Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)]); } };
  add(52, 4, 45); add(26, 8, 0); add(8, 8, 22.5);
  return dirs.map((d) => new THREE.Vector3(...d).normalize());
}

// occluders: opaque static meshes only (no trees / hedges, foliage cards, glass, sky, people / cars)
const VEG = /bark|twig|leaf|hedge|foliage|shrub|bush|conifer|needle|bareTree/i;
function hideNonOccluders(scene, skip) {
  const hidden = [];
  scene.traverse((o) => {
    if (!o.visible) return;
    let hide = false;
    if (o.isPoints || o.isLine || o.isSprite || o.isSkinnedMesh) hide = true;
    else if (o.isMesh) {
      const ms = [].concat(o.material);
      hide = ms.every((m) => !m || !m.visible || m.alphaTest > 0 || m.transparent && m.opacity < 0.6 || m.alphaMap || m.transmission > 0 || m.side === THREE.BackSide || VEG.test(m.name)) || skip(o);
    } else if (skip(o)) hide = true;
    // ground meshes cut by ctx.pits (stencil openings) and the pit masks: the ground never shades anything above it,
    // and drawn without the stencil it would cover the pits
    if (o.userData.pitCut || o.userData.pit) hide = true;
    if (hide) { o.visible = false; hidden.push(o); }
  });
  return hidden;
}

/** Depth atlas of the scene seen along each direction (orthographic, covering the box). */
function renderDepthAtlas(renderer, scene, box, dirs, res, yTop, skip) {
  const N = dirs.length, G = Math.ceil(Math.sqrt(N));
  const hidden = hideNonOccluders(scene, skip);
  const depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  const prev = { target: renderer.getRenderTarget(), override: scene.overrideMaterial, autoClear: renderer.autoClear,
    shAuto: renderer.shadowMap.autoUpdate, shNeed: renderer.shadowMap.needsUpdate };
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
  scene.overrideMaterial = depthMat;
  const atlas = new THREE.WebGLRenderTarget(G * res, G * res, { depthBuffer: true, depthTexture: new THREE.DepthTexture(G * res, G * res, THREE.UnsignedIntType) });
  renderer.setRenderTarget(atlas); renderer.autoClear = true; renderer.clear(); renderer.autoClear = false;
  const cx = (box.minX + box.maxX) / 2, cz = (box.minZ + box.maxZ) / 2;
  const corners = [];
  for (const x of [box.minX, box.maxX]) for (const y of [-5, yTop]) for (const z of [box.minZ, box.maxZ]) corners.push(new THREE.Vector3(x, y, z));
  const mats = [], bias = [], tiles = [], v = new THREE.Vector3();
  for (const [k, d] of dirs.entries()) {
    const cam = new THREE.OrthographicCamera();
    cam.position.set(cx + d.x * 1000, 20 + d.y * 1000, cz + d.z * 1000);
    cam.up.set(0, d.y > 0.99 ? 0 : 1, d.y > 0.99 ? -1 : 0);
    cam.lookAt(cx, 20, cz); cam.updateMatrixWorld();
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const c of corners) { v.copy(c).applyMatrix4(cam.matrixWorldInverse); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); z0 = Math.min(z0, -v.z); z1 = Math.max(z1, -v.z); }
    Object.assign(cam, { left: x0, right: x1, bottom: y0, top: y1, near: Math.max(1, z0 - 200), far: z1 + 10 });
    cam.updateProjectionMatrix();
    const tx = k % G, ty = Math.floor(k / G);
    atlas.viewport.set(tx * res, ty * res, res, res); atlas.scissor.copy(atlas.viewport); atlas.scissorTest = true;
    renderer.setRenderTarget(atlas); renderer.render(scene, cam);
    tiles.push(new THREE.Vector2(tx / G, ty / G));
    mats.push(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    bias.push(0.6 / (cam.far - cam.near));
  }
  atlas.viewport.set(0, 0, G * res, G * res); atlas.scissorTest = false;
  scene.overrideMaterial = prev.override;
  for (const o of hidden) o.visible = true;
  renderer.setRenderTarget(prev.target); renderer.autoClear = prev.autoClear;
  renderer.shadowMap.autoUpdate = prev.shAuto; renderer.shadowMap.needsUpdate = prev.shNeed;
  depthMat.dispose();
  return { atlas, mats, bias, tiles, G, hidden: hidden.length };
}

/** Run a per-voxel shader over every layer of the grid; out(j, rgbaBytes) receives each layer. */
function voxelPasses(renderer, sv, A, dirs, body, out) {
  const { box, nx, nz, ny } = sv, S = SKYVIS, N = dirs.length;
  const mat = new THREE.ShaderMaterial({
    uniforms: { dmap: { value: A.atlas.depthTexture }, tile: { value: A.tiles }, tscale: { value: 1 / A.G }, M: { value: A.mats }, bias: { value: A.bias }, dir: { value: dirs },
      yl: { value: 0 }, box: { value: new THREE.Vector4(box.minX, box.minZ, box.maxX - box.minX, box.maxZ - box.minZ) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
    fragmentShader: /* glsl */`
      uniform sampler2D dmap; uniform vec2 tile[ ${N} ]; uniform float tscale; uniform mat4 M[ ${N} ]; uniform float bias[ ${N} ]; uniform vec3 dir[ ${N} ];
      uniform float yl; uniform vec4 box; varying vec2 vUv;
      float visAlong( int i, vec3 p ) {
        vec4 c = M[ i ] * vec4( p, 1.0 ); vec3 n = c.xyz / c.w * 0.5 + 0.5;
        if ( any( lessThan( n.xy, vec2( 0.0 ) ) ) || any( greaterThan( n.xy, vec2( 1.0 ) ) ) ) return 1.0;
        return n.z <= texture2D( dmap, tile[ i ] + n.xy * tscale ).r + bias[ i ] ? 1.0 : 0.0;
      }
      void main() {
        vec3 p = vec3( box.x + vUv.x * box.z, yl, box.y + vUv.y * box.w );
        ${body}
      }`,
    depthTest: false, depthWrite: false,
  });
  const tm = renderer.toneMapping, prevT = renderer.getRenderTarget();
  renderer.toneMapping = THREE.NoToneMapping;
  const quad = new FullScreenQuad(mat);
  const layer = new THREE.WebGLRenderTarget(nx, nz, { depthBuffer: false });
  const buf = new Uint8Array(nx * nz * 4);
  for (let j = 0; j < ny; j++) {
    mat.uniforms.yl.value = S.y0 + (j + 0.5) * S.dy;
    renderer.setRenderTarget(layer); quad.render(renderer);
    renderer.readRenderTargetPixels(layer, 0, 0, nx, nz, buf);
    out(j, buf);
  }
  renderer.setRenderTarget(prevT); renderer.toneMapping = tm;
  layer.dispose(); mat.dispose(); quad.dispose();
}

/** Bake the sky-visibility grid from the current scene. opts.skip(obj) -> true leaves an object out of the occluders. */
function bakeSkyVis(sv, renderer, scene, { skip = () => false, res = 768, yTop = 120 } = {}) {
  const t0 = performance.now();
  const dirs = skyDirs(), N = dirs.length;
  sv.skip = skip;
  const A = renderDepthAtlas(renderer, scene, sv.box, dirs, res, yTop, skip);
  const out = sv.tex.image.data, n = sv.nx * sv.nz * 4;
  voxelPasses(renderer, sv, A, dirs, /* glsl */`
        float up = 0.0, wu = 0.0, vis; vec4 hv = vec4( 0.0 ), hw = vec4( 0.0 ), lam;
        #pragma unroll_loop_start
        for ( int i = 0; i < ${N}; i ++ ) {
          vis = visAlong( UNROLLED_LOOP_INDEX, p );
          up += vis * dir[ i ].y; wu += dir[ i ].y;
          lam = max( vec4( dir[ i ].x, - dir[ i ].x, dir[ i ].z, - dir[ i ].z ), 0.0 );
          hv += vis * lam; hw += lam;
        }
        #pragma unroll_loop_end
        vec4 V = hv / hw; // +x, -x, +z, -z
        gl_FragColor = vec4( 0.0, 0.5 * ( up / wu + dot( V, vec4( 0.25 ) ) ), ( V.x - V.y ) * 0.25 + 0.5, ( V.z - V.w ) * 0.25 + 0.5 );`,
    (j, buf) => { for (let i = 0; i < n; i += 4) buf[i] = out[j * n + i]; out.set(buf, j * n); }); // keep the bounce (R)
  A.atlas.depthTexture.dispose(); A.atlas.dispose();
  sv.tex.needsUpdate = true; sv.baked = true;
  console.log(`[skyvis] baked ${sv.nx}x${sv.nz}x${sv.ny} from ${N} dirs, ${A.hidden} objects skipped, ${(performance.now() - t0).toFixed(0)} ms`);
}

/** Sun bounce field for the current sun: sun visibility of each voxel, blurred sideways (box blur x2 ~ gaussian). */
function bakeBounce(sv, renderer, scene, sunDir, day) {
  const S = SKYVIS, { nx, nz, ny } = sv;
  const strength = day * THREE.MathUtils.smoothstep(sunDir.y, 0.02, 0.2) * S.bounce;
  const h = Math.hypot(sunDir.x, sunDir.z) || 1;
  sv.sun.set(sunDir.x / h, sv.sun.y, sunDir.z / h, strength);
  if (!sv.baked || strength <= 0) return;
  const t0 = performance.now();
  const dirs = [new THREE.Vector3(sunDir.x, Math.max(sunDir.y, 0.05), sunDir.z).normalize()];
  const A = renderDepthAtlas(renderer, scene, sv.box, dirs, 1536, 120, sv.skip || (() => false));
  const out = sv.tex.image.data, layer = new Float32Array(nx * nz), tmp = new Float32Array(nx * nz);
  const r = S.blur;
  const blur1 = (src, dst, stride, n, count, step) => { // running box blur of radius r along one axis
    for (let c = 0; c < count; c++) {
      const base = c * step; let acc = 0;
      for (let i = -r; i <= r; i++) acc += src[base + Math.min(n - 1, Math.max(0, i)) * stride];
      for (let i = 0; i < n; i++) {
        dst[base + i * stride] = acc / (2 * r + 1);
        acc += src[base + Math.min(n - 1, i + r + 1) * stride] - src[base + Math.max(0, i - r) * stride];
      }
    }
  };
  voxelPasses(renderer, sv, A, dirs, 'gl_FragColor = vec4( visAlong( 0, p ) );', (j, buf) => {
    for (let i = 0; i < nx * nz; i++) layer[i] = buf[i * 4] / 255;
    for (let pass = 0; pass < 2; pass++) { blur1(layer, tmp, 1, nx, nz, nx); blur1(tmp, layer, nx, nz, nx, 1); }
    const o = j * nx * nz;
    for (let i = 0; i < nx * nz; i++) out[(o + i) * 4] = Math.round(layer[i] * 255);
  });
  A.atlas.depthTexture.dispose(); A.atlas.dispose();
  sv.tex.needsUpdate = true;
  console.log(`[skyvis] sun bounce ${(performance.now() - t0).toFixed(0)} ms`);
}

// ---------------------------------------------------------------------------------------------------------------------
// Lamp pools (night): street and path lamps had glowing heads but lit nothing (no per-lamp lights: far too costly).
// After the world is built, every small emissive lamp head (instanced or not) is found in the scene and splatted into
// one 2D map over the lamps' extent (R = ground irradiance of a point source ~4.5 m up, G = head height). Every lit
// material does one fetch at its world x/z (only while lampOn > 0, i.e. at dusk / night) and adds a warm diffuse
// term, faded out above the lamp head and weaker on walls than on the ground. Not shadowed (light reaches through
// thin walls; pools under trees stay lit), but costs one texture fetch and nothing at all by day.
export const LAMPS = { mpp: 0.75, maxRes: 2048, h: 5, reach: 20, gain: 4.5, color: [1.0, 0.72, 0.45] };
let lampPools = null;
export function installLampPools() {
  if (lampPools) return lampPools;
  const tex = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGFormat);
  tex.format = THREE.RGFormat; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const box = new THREE.Vector4(0, 0, 1, 1), on = new THREE.Vector4(0, 0, 0, 0); // on.x = gain (0 by day)
  for (const k of ['standard', 'physical', 'lambert', 'phong']) {
    THREE.ShaderLib[k].uniforms.lampTex = { value: [tex] };
    THREE.ShaderLib[k].uniforms.lampBox = { value: [box] };
    THREE.ShaderLib[k].uniforms.lampOn = { value: [on] };
  }
  const C = THREE.ShaderChunk, c = LAMPS.color.map((v) => v.toFixed(3)).join(', ');
  C.lights_pars_begin += '\n#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )\nuniform sampler2D lampTex[ 1 ];\nuniform vec4 lampBox[ 1 ];\nuniform vec4 lampOn[ 1 ];\n#endif\n';
  C.aomap_fragment += /* glsl */`
#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
	if ( lampOn[ 0 ].x > 0.0 ) {
		mat3 lpR = transpose( mat3( viewMatrix ) );
		vec3 lpW = lpR * ( - vViewPosition - viewMatrix[ 3 ].xyz );
		vec2 lpU = ( lpW.xz - lampBox[ 0 ].xy ) / lampBox[ 0 ].zw;
		if ( all( greaterThan( lpU, vec2( 0.0 ) ) ) && all( lessThan( lpU, vec2( 1.0 ) ) ) ) {
			vec2 lp = texture2D( lampTex[ 0 ], lpU ).rg;
			float lpH = lp.g * 64.0 - 4.0; // head height (m)
			float lpN = ( lpR * normal ).y;
			float lpK = lp.r * lp.r * lampOn[ 0 ].x * smoothstep( lpH + 2.5, lpH - 2.5, lpW.y ) * ( 0.3 + 0.7 * max( lpN, 0.0 ) );
			reflectedLight.indirectDiffuse += vec3( ${c} ) * lpK * BRDF_Lambert( material.diffuseColor );
		}
	}
#endif
`;
  lampPools = { tex, box, on, count: 0, bake: (scene) => bakeLampPools(lampPools, scene), setNight: (n) => { on.x = lampPools.count ? LAMPS.gain * THREE.MathUtils.smoothstep(n, 0.25, 0.85) : 0; } };
  return lampPools;
}

const _m4 = new THREE.Matrix4(), _s3 = new THREE.Sphere();
/** Lamp heads: small (< 0.9 m) parts 2.3..14 m above y = 0 of meshes whose material or object is named as a lamp /
 *  glow / lantern and has a warm emissive colour (intensity is ignored: the bake may run by day). Instanced and
 *  batched meshes (lamps-furniture 'lf-glow': every lamp has an instance, hidden or not) are read per instance. */
const LAMP_RX = /lamp|glow|lantern|bulb/i, NOT_LAMP_RX = /sign|window|glass|paint|curtain|sash|screen/i;
function findLamps(scene) {
  const out = [];
  scene.updateMatrixWorld();
  const push = (sph, m4) => { _s3.copy(sph).applyMatrix4(m4); if (_s3.radius <= 0.9 && _s3.center.y >= 2.0 && _s3.center.y <= 16) out.push([_s3.center.x, _s3.center.y, _s3.center.z]); };
  scene.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!m || !m.emissive || m.emissive.r + m.emissive.g + m.emissive.b < 0.6) return;
    const nm = (m.name || '') + ' ' + (o.name || '');
    if (!LAMP_RX.test(nm) || NOT_LAMP_RX.test(nm)) return;
    if (o.isBatchedMesh) {
      const n = o._instanceInfo ? o._instanceInfo.length : 0;
      for (let i = 0; i < n; i++) {
        try { const g = o.getGeometryIdAt(i); if (g < 0) continue; const bs = o.getBoundingSphereAt(g, new THREE.Sphere()); o.getMatrixAt(i, _m4); _m4.premultiply(o.matrixWorld); if (bs) push(bs, _m4); } catch { /* deleted instance */ }
      }
      return;
    }
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    if (!o.isInstancedMesh && o.geometry.boundingSphere.radius > 0.9) { clusterHeads(o, out); return; } // merged GLB lamp meshes
    const n = o.isInstancedMesh ? o.count : 1;
    for (let i = 0; i < n; i++) {
      if (o.isInstancedMesh) { o.getMatrixAt(i, _m4); _m4.premultiply(o.matrixWorld); } else _m4.copy(o.matrixWorld);
      push(o.geometry.boundingSphere, _m4);
    }
  });
  // merge heads closer than 1.5 m (twin lanterns, multi-globe poles): one source each, slightly stronger
  const merged = [];
  for (const p of out) { const q = merged.find((r) => Math.abs(r[0] - p[0]) < 1.5 && Math.abs(r[2] - p[2]) < 1.5); if (q) q[3] = Math.min(q[3] + 0.25, 1.6); else merged.push([p[0], p[1], p[2], 1]); }
  return merged;
}

/** A merged mesh of many lamp heads (GLB modules join them per material): vertices binned into 0.6 m cells, cells
 *  joined into connected blobs; every blob smaller than 1.6 m at a lamp height is one head. */
function clusterHeads(o, out) {
  const pos = o.geometry.attributes.position;
  if (!pos || pos.count > 300000) return;
  const S = 0.6, cells = new Map(), v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
    const k = `${Math.floor(v.x / S)},${Math.floor(v.y / S)},${Math.floor(v.z / S)}`;
    let c = cells.get(k); if (!c) cells.set(k, (c = [0, 0, 0, 0]));
    c[0] += v.x; c[1] += v.y; c[2] += v.z; c[3]++;
  }
  const seen = new Set();
  for (const k0 of cells.keys()) {
    if (seen.has(k0)) continue;
    const stack = [k0], blob = []; seen.add(k0);
    while (stack.length) {
      const k = stack.pop(); blob.push(k);
      const [x, y, z] = k.split(',').map(Number);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
        const kk = `${x + dx},${y + dy},${z + dz}`; if (cells.has(kk) && !seen.has(kk)) { seen.add(kk); stack.push(kk); }
      }
      if (blob.length > 40) break; // a big glowing surface, not a lamp head
    }
    if (blob.length > 27) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const k of blob) { const c = cells.get(k); sx += c[0]; sy += c[1]; sz += c[2]; n += c[3]; }
    const y = sy / n;
    if (y >= 2.0 && y <= 16) out.push([sx / n, y, sz / n]);
  }
}

function bakeLampPools(lp, scene) {
  const t0 = performance.now(), L = LAMPS, lamps = findLamps(scene);
  lp.count = lamps.length; lp.lamps = lamps;
  if (!lamps.length) { console.log('[lamps] no lamp heads found'); return; }
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, , z] of lamps) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  x0 -= L.reach; z0 -= L.reach; x1 += L.reach; z1 += L.reach;
  const mpp = Math.max(L.mpp, (x1 - x0) / L.maxRes, (z1 - z0) / L.maxRes);
  const nx = Math.ceil((x1 - x0) / mpp), nz = Math.ceil((z1 - z0) / mpp);
  const E = new Float32Array(nx * nz), Hm = new Float32Array(nx * nz).fill(-1);
  const R = Math.ceil(L.reach / mpp), h2 = L.h * L.h;
  for (const [x, y, z, k] of lamps) {
    const cx = Math.round((x - x0) / mpp), cz = Math.round((z - z0) / mpp);
    for (let j = Math.max(0, cz - R); j <= Math.min(nz - 1, cz + R); j++) for (let i = Math.max(0, cx - R); i <= Math.min(nx - 1, cx + R); i++) {
      const dx = (i - cx) * mpp, dz = (j - cz) * mpp, r2 = dx * dx + dz * dz;
      if (r2 > L.reach * L.reach) continue;
      // point source on the ground: E ~ h / (r^2 + h^2)^1.5 (normalised to 1 under the lamp), soft edge at reach
      const e = k * Math.pow(h2 / (r2 + h2), 1.5) * (1 - r2 / (L.reach * L.reach));
      const q = j * nx + i; E[q] += e; if (y > Hm[q]) Hm[q] = y;
    }
  }
  const data = new Uint8Array(nx * nz * 2);
  // R stores sqrt(1 - exp(-1.2 E)) (overlapping pools saturate softly; sqrt: precision in the dim tails, squared back)
  for (let q = 0; q < nx * nz; q++) { data[q * 2] = Math.round(Math.sqrt(1 - Math.exp(-1.2 * E[q])) * 255); data[q * 2 + 1] = Hm[q] < 0 ? 0 : Math.round(THREE.MathUtils.clamp((Hm[q] + 4) / 64, 0, 1) * 255); }
  const tex = lp.tex;
  tex.dispose(); // new size: re-allocated on the next upload (the same object stays in every material's uniforms)
  tex.image = { data, width: nx, height: nz }; tex.unpackAlignment = 1; tex.needsUpdate = true;
  lp.box.set(x0, z0, nx * mpp, nz * mpp);
  console.log(`[lamps] ${lamps.length} lamp heads -> ${nx}x${nz} pool map (${mpp.toFixed(2)} m/px), ${(performance.now() - t0).toFixed(0)} ms`);
}
