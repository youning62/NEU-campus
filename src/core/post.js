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

// Filmic grade, folded into three's tone-mapping step (CustomToneMapping): ACES (as before) then a gentle
// desaturation of the over-saturated procedural colours, a touch of contrast and a neutral-shade / warm-highlight split (only the
// darkest, night-level tones keep a slight cool tint).
// Every material, the Sky and the final post pass use this one function, so tone mapping happens exactly once.
let gradeInstalled = false;
export function installGrade() {
  if (gradeInstalled) return;
  gradeInstalled = true;
  const C = THREE.ShaderChunk;
  C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(
    'vec3 CustomToneMapping( vec3 color ) { return color; }',
    /* glsl */`vec3 CustomToneMapping( vec3 color ) {
	vec3 c = ACESFilmicToneMapping( color );
	float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
	c = mix( vec3( l ), c, 0.9 );                                    // desaturate procedural colours
	c += 0.16 * c * ( 1.0 - c ) * ( 1.0 - c );                       // lift ACES' crushed toe a little (open shadows)
	vec3 sh = mix( vec3( 0.975, 0.99, 1.025 ), vec3( 0.995 ), smoothstep( 0.02, 0.15, l ) ); // neutral shade, night stays cool
	c *= mix( sh, vec3( 1.02, 1.0, 0.975 ), smoothstep( 0.05, 0.7, l ) );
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
export function patchSkyHaze(material, fogColor, amount = 0.75, gain = 1.0) {
  material.uniforms.hazeColor = { value: fogColor }; // the live scene.fog.color object
  material.uniforms.hazeAmount = { value: amount };
  // gain < 1 for the VISIBLE sky only: the raw Sky radiance is several times a sunlit white wall, so ACES burnt it to
  // a flat grey-white; real clear sky is ~1/3 of a sunlit white surface. The PMREM sky keeps gain 1 (IBL tuned on it).
  material.uniforms.skyGain = { value: gain };
  material.fragmentShader = material.fragmentShader
    .replace('uniform vec3 up;', 'uniform vec3 up;\nuniform vec3 hazeColor;\nuniform float hazeAmount;\nuniform float skyGain;')
    .replace('gl_FragColor = vec4( retColor, 1.0 );', `float hz = 1.0 - smoothstep( -0.03, 0.28, direction.y );
			retColor = mix( retColor * skyGain, hazeColor * ( 0.9 + 0.25 * hz ), hz * hz * hazeAmount );
			gl_FragColor = vec4( retColor, 1.0 );`);
  material.needsUpdate = true;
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
  const sizeAO = () => {
    const w = Math.max(1, W >> 1), h = Math.max(1, H >> 1);
    gtao.width = w; gtao.height = h;
    gtao.gtaoRenderTarget.setSize(w, h); gtao.pdRenderTarget.setSize(w, h);
    gtao.gtaoMaterial.uniforms.resolution.value.set(w, h); gtao.pdMaterial.uniforms.resolution.value.set(w, h);
  };
  sizeAO();

  // bloom: only switched on when it is dark (lit windows, lamps, signs)
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.0, 0.55, 0.9);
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
    enabled: true, quality, gtao, bloom, rtScene,
    params: { ao: 1.15, aoNight: 0.7, vignette: 0.1 },
    render() {
      const tm = renderer.toneMapping;
      renderer.setRenderTarget(rtScene);
      renderer.render(scene, camera);
      const info = renderer.info, autoReset = info.autoReset; // keep scene calls/tris in renderer.info
      info.autoReset = false;
      if (U.aoIntensity.value > 0.001) {
        camera.updateMatrixWorld();
        gtao.render(renderer, null, rtScene);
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
      rtScene.setSize(W, H); sizeAO(); bloom.setSize(W, H);
      U.resolution.value.set(W, H);
    },
    /** called from time.set: night bloom and a softer AO at night */
    update(t) {
      const n = t.night;
      bloomOn = n > 0.25;
      bloom.strength = 0.42 * THREE.MathUtils.smoothstep(n, 0.25, 0.9);
      bloom.threshold = 0.95;
      U.aoIntensity.value = post.params.ao + (post.params.aoNight - post.params.ao) * n;
      U.vignette.value = post.params.vignette;
    },
  };
  U.resolution.value.set(W, H);
  return post;
}
