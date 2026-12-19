// Generic post-load material enhancement (render realism, research/render/notes.md). Runs at runtime on whatever is
// in the scene (JS kit meshes AND Blender GLBs), so no module, .blend or .glb has to change. Material NAMES, maps
// and their colour spaces (glb.js restore()) are left untouched; only shader detail and a few scalars are added.
//
// What it does (quality med/high; ?q=low never calls it):
//  - masonry / concrete / generic opaque materials on meshes inside the enhance box (the NEU core):
//      world-space macro tone variation (breaks texture tiling), grime near the ground on vertical faces,
//      faint vertical rain streaks on masonry, roughness variation; masonry with a detail map but no bump map
//      gets that map as its bump map (mortar recess / joint / grain relief, no new texture).
//  - glass everywhere: low roughness, real environment reflections (explicit envMap so it can be boosted over the
//      scene-wide environmentIntensity), less of the flat fake-sky emissive that stood in for reflections.
// The shader patch CHAINS any existing onBeforeCompile (kit patches restored by glb.js) and extends its cache key.

const MASONRY = /brick|flemish|stone|granite|limestone|precast|concrete|stucco|masonry|cast|wall\||trim\||plinth|block|panel|aggregate|brownstone|terra/i;
const SKIP = /glass|water|sky|lamp|light|neon|sign|text|label|decal|leaf|leaves|foliage|grass|tree|hedge|shrub|flower/i;
const GLASS = /glass|window|curtain/i;

const NOISE_GLSL = /* glsl */`
varying vec3 vEnhW;
varying vec3 vEnhN;
float enhHash( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float enhNoise( vec3 x ) {
	vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( mix( enhHash( i ), enhHash( i + vec3( 1, 0, 0 ) ), f.x ), mix( enhHash( i + vec3( 0, 1, 0 ) ), enhHash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
	            mix( mix( enhHash( i + vec3( 0, 0, 1 ) ), enhHash( i + vec3( 1, 0, 1 ) ), f.x ), mix( enhHash( i + vec3( 0, 1, 1 ) ), enhHash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
}
`;

// per class: macro tone variation, ground grime, rain streaks, roughness variation
const CLASS = {
  masonry: { macro: 0.11, grime: 0.24, streak: 0.07, rough: 0.14 },
  generic: { macro: 0.07, grime: 0.12, streak: 0.0, rough: 0.10 },
};

function patchShader(sh, c) {
  const f = (x) => x.toFixed(3);
  if (!sh.vertexShader.includes('#include <project_vertex>') || !sh.fragmentShader.includes('#include <roughnessmap_fragment>')) return;
  sh.vertexShader = 'varying vec3 vEnhW;\nvarying vec3 vEnhN;\n' + sh.vertexShader.replace('#include <project_vertex>', /* glsl */`#include <project_vertex>
	vec4 enhW = vec4( transformed, 1.0 );
	#ifdef USE_INSTANCING
		enhW = instanceMatrix * enhW;
	#endif
	enhW = modelMatrix * enhW;
	vEnhW = enhW.xyz;
	vEnhN = mat3( modelMatrix ) * objectNormal;`);
  sh.fragmentShader = NOISE_GLSL + sh.fragmentShader.replace('#include <roughnessmap_fragment>', /* glsl */`
	float enhA = enhNoise( vEnhW * 0.31 ), enhB = enhNoise( vEnhW * 1.7 + 17.0 );
	float enhVert = 1.0 - abs( normalize( vEnhN ).y );
	float enhGrime = enhVert * ${f(c.grime)} * ( 1.0 - smoothstep( 0.0, 1.8, vEnhW.y ) ) * ( 0.55 + 0.9 * enhB );
	float enhStreak = enhVert * ${f(c.streak)} * smoothstep( 0.6, 0.95, enhNoise( vec3( ( vEnhW.x + vEnhW.z ) * 2.1, vEnhW.y * 0.09, 3.0 ) ) );
	vec3 enhTint = diffuseColor.rgb * ( 1.0 + ( enhA - 0.5 ) * ${f(c.macro)} * 2.0 + ( enhB - 0.5 ) * ${f(c.macro)} );
	float enhL = dot( enhTint, vec3( 0.299, 0.587, 0.114 ) );
	enhTint = mix( enhTint, vec3( enhL ) * vec3( 0.95, 0.92, 0.86 ), clamp( enhGrime * 1.6, 0.0, 0.5 ) ); // grime: brown-grey
	diffuseColor.rgb = enhTint * ( 1.0 - enhGrime ) * ( 1.0 - enhStreak );
	#include <roughnessmap_fragment>
	roughnessFactor = clamp( roughnessFactor + ( enhB - 0.5 ) * ${f(c.rough)} * ( 0.6 + 1.4 * enhVert ) + enhGrime * 0.15, 0.04, 1.0 ); // little on floors (no blotchy wet look)`);
}

/**
 * @param ctx engine ctx
 * @param opts.box   {minX,maxX,minZ,maxZ} meshes intersecting it get the full treatment (glass gets it everywhere)
 */
export function createMaterialEnhancer(ctx, { box = null, glassEnv = 1.2 } = {}) {
  const { THREE, scene } = ctx;
  const done = new WeakSet();
  const glass = new Set();
  let env = null, envI = 1;
  const inBox = (o) => {
    if (!box) return true;
    const g = o.geometry; if (!g) return false;
    if (!g.boundingBox) g.computeBoundingBox();
    const b = new THREE.Box3().copy(g.boundingBox).applyMatrix4(o.matrixWorld);
    return b.max.x >= box.minX && b.min.x <= box.maxX && b.max.z >= box.minZ && b.min.z <= box.maxZ;
  };
  const isGlass = (m) => GLASS.test(m.name || '') || !!m.userData.dayEmissive || (m.userData.neuNight && /glass/i.test(m.name || ''));

  function doGlass(m) {
    m.roughness = Math.min(m.roughness, 0.08);
    if (m.metalness > 0.2) m.metalness = 0.2; // dielectric: Fresnel (Schlick, F0 0.04) does the work
    const u = m.userData;
    // the flat cool "fake sky" day emissive stood in for missing reflections: keep a little (interior / tint)
    if (u.dayEmissive && u.dayIntensity != null) u.dayIntensity *= 0.4;
    if (u.neuNight && Array.isArray(u.neuNight.day)) u.neuNight.day[1] *= 0.4;
    if (!u.neuNight && !u.night) m.emissiveIntensity *= 0.4;
    glass.add(m);
    if (env) { m.envMap = env; m.envMapIntensity = glassEnv * envI; }
    m.needsUpdate = true;
  }

  function doSurface(m, cls, hasUV) {
    const c = CLASS[cls];
    if (cls === 'masonry' && MASONRY.test(m.name || '') && m.map && !m.bumpMap && !m.normalMap && hasUV) {
      m.bumpMap = m.map;               // same texture object -> same uv transform; luminance = relief
      m.bumpScale = /brick|flemish/i.test(m.name) ? -1.4 : 1.0; // brick: light mortar is recessed; stone: dark joints are
    }
    const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
    const P = THREE.Material.prototype;
    m.onBeforeCompile = function (sh, r) { if (prev !== P.onBeforeCompile) prev.call(this, sh, r); patchShader(sh, c); };
    m.customProgramCacheKey = function () { return (prevKey !== P.customProgramCacheKey ? prevKey.call(this) : '') + '|enh:' + cls; };
    m.needsUpdate = true;
  }

  return {
    glass,
    /** process every not-yet-seen material in the scene */
    run() {
      let n = 0;
      scene.updateMatrixWorld();
      scene.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        let core = null;
        for (const m of mats) {
          if (!m || done.has(m) || !m.isMeshStandardMaterial) continue;
          if (isGlass(m)) { done.add(m); doGlass(m); n++; continue; }
          if (m.transparent || m.alphaTest > 0 || m.opacity < 1 || SKIP.test(m.name || '')) { done.add(m); continue; }
          if (core === null) core = inBox(o);
          if (!core) continue; // not done: a later mesh in the core may share it
          done.add(m);
          if (m.metalness > 0.5 || m.roughness < 0.35) continue; // metals / polished: leave to the environment map
          const cls = MASONRY.test(m.name || '') || (m.map && !m.emissiveMap) ? 'masonry' : 'generic';
          doSurface(m, cls, !!o.geometry.attributes.uv);
          n++;
        }
      });
      return n;
    },
    /** new PMREM environment (each time.set): glass gets an explicit, boosted envMap */
    setEnv(texture, intensity) {
      env = texture; envI = intensity;
      for (const m of glass) {
        if (m.envMap !== texture) { const had = !!m.envMap; m.envMap = texture; if (!had) m.needsUpdate = true; }
        m.envMapIntensity = glassEnv * intensity;
      }
    },
  };
}
