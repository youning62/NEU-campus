// Generic post-load material enhancement (render realism, research/render/notes.md). Runs at runtime on whatever is
// in the scene (JS kit meshes AND Blender GLBs), so no module, .blend or .glb has to change. Material NAMES, maps
// and their colour spaces (glb.js restore()) are left untouched; only shader detail and a few scalars are added.
//
// What it does (quality med/high; ?q=low never calls it). Meshes inside the enhance box (the NEU core) get:
//  - walls (vertical faces): local-contrast boost of the detail map against its own low mip (per-brick / per-panel
//      tone variation, darker mortar lines), mortar/joint relief (map reused as bump map), world-space macro tone
//      variation, a darker base course + soot band, contact darkening at the wall-ground junction, rain streaks,
//      roughness variation;
//  - floors (horizontal faces: paving, sidewalks, asphalt, lawns): 20 % desaturation, large-scale wear / mottling,
//      roughness variation;
//  - foliage (trees, hedges, leaves): desaturated, darker clumpy interiors, sun translucency when back-lit;
//  - cars (the shared life/vehicle material): MeshPhysicalMaterial with a clear coat on the paint only, darker
//      tinted glass, boosted environment reflections (materials only, geometry untouched);
//  - glass everywhere: low roughness, explicit boosted envMap, less of the flat fake-sky emissive.
// Every shader patch CHAINS the existing onBeforeCompile (kit patches restored by glb.js) and extends its cache key.

const MASONRY = /brick|flemish|stone|granite|limestone|precast|concrete|stucco|masonry|cast|wall\||trim\||plinth|block|panel|aggregate|brownstone|terra|pave|sett/i;
const FOLIAGE = /leaf|leaves|foliage|hedge|shrub|tree|greenery/i;
const SKIP = /glass|water|sky|lamp|light|glow|neon|sign|text|label|decal|flower|seal|mural|flag|atlas/i;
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
float enhLum( vec3 c ) { return dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); }
`;

const VERT = /* glsl */`#include <project_vertex>
	vec4 enhW = vec4( transformed, 1.0 );
	#ifdef USE_INSTANCING
		enhW = instanceMatrix * enhW;
	#endif
	enhW = modelMatrix * enhW;
	vEnhW = enhW.xyz;
	vEnhN = mat3( modelMatrix ) * objectNormal;`;

// per class: wall macro variation, soot/grime, streaks, roughness variation, map local-contrast exponent
const CLASS = {
  masonry: { macro: 0.12, grime: 0.30, streak: 0.06, rough: 0.16, contrast: 0.9 },
  generic: { macro: 0.07, grime: 0.16, streak: 0.0, rough: 0.10, contrast: 0.5 },
};
const f3 = (x) => x.toFixed(3);

function patchVertex(sh) {
  sh.vertexShader = 'varying vec3 vEnhW;\nvarying vec3 vEnhN;\n' + sh.vertexShader.replace('#include <project_vertex>', VERT);
}

function patchSurface(sh, c, hq) {
  if (!sh.vertexShader.includes('#include <project_vertex>') || !sh.fragmentShader.includes('#include <roughnessmap_fragment>')) return;
  patchVertex(sh);
  sh.fragmentShader = NOISE_GLSL + sh.fragmentShader.replace('#include <roughnessmap_fragment>', /* glsl */`
	vec3 enhNw = normalize( vEnhN );
	float enhVert = 1.0 - abs( enhNw.y ), enhFloor = smoothstep( 0.75, 0.97, enhNw.y );
	float enhA = enhNoise( vEnhW * 0.31 ), enhB = enhNoise( vEnhW * 1.7 + 17.0 ), enhC = ${hq ? 'enhNoise( vEnhW * 0.065 + 5.0 )' : '0.5 + ( enhA - 0.5 ) * 0.6'};
	float enhRelief = 0.0;
	#if defined( USE_MAP ) && ${hq ? 1 : 0}
		// local contrast against the map's own blurred mip: per-brick / per-panel / per-paver tone variation and
		// darker joints, instead of an evenly tinted tile
		vec3 enhTex = texture2D( map, vMapUv ).rgb, enhAvg = textureLod( map, vMapUv, 6.0 ).rgb;
		float enhR = clamp( enhLum( enhTex ) / max( enhLum( enhAvg ), 0.02 ), 0.4, 2.0 );
		enhRelief = enhR - 1.0;
		diffuseColor.rgb *= pow( enhR, ${f3(c.contrast)} * ( 0.55 + 0.45 * enhVert ) );
	#endif
	// walls: macro tone, soot band, darker base course, contact darkening at the ground, rain streaks
	float enhY = vEnhW.y;
	float enhGrime = enhVert * ${f3(c.grime)} * ( 1.0 - smoothstep( 0.0, 2.2, enhY ) ) * ( 0.6 + 0.8 * enhB );
	float enhBase = enhVert * ( 1.0 - smoothstep( 0.35, 0.55, enhY ) ) * 0.14;
	float enhContact = enhVert * ( 1.0 - smoothstep( 0.0, 0.8, enhY ) ) * 0.32;
	float enhStreak = enhVert * ${f3(c.streak)} * smoothstep( 0.55, 0.95, enhNoise( vec3( ( vEnhW.x + vEnhW.z ) * 2.1, enhY * 0.09, 3.0 ) ) ) * ( 0.5 + 0.5 * smoothstep( 1.0, 6.0, enhY ) );
	vec3 enhTint = diffuseColor.rgb * ( 1.0 + ( ( enhA - 0.5 ) * 2.0 + ( enhB - 0.5 ) ) * ${f3(c.macro)} * ( 1.0 - enhFloor ) );
	enhTint = mix( enhTint, vec3( enhLum( enhTint ) ) * vec3( 0.93, 0.9, 0.84 ), clamp( enhGrime * 1.6, 0.0, 0.55 ) ); // soot: brown-grey
	// floors: desaturate, large-scale wear (lighter worn lanes / darker stains), small mottling
	float enhWear = ( enhC - 0.5 ) * 0.34 + ( enhA - 0.5 ) * 0.16 + ( enhB - 0.5 ) * 0.08;
	enhTint = mix( enhTint, mix( vec3( enhLum( enhTint ) ), enhTint, 0.68 ) * ( 0.92 + enhWear ), enhFloor );
	diffuseColor.rgb = enhTint * ( 1.0 - enhGrime ) * ( 1.0 - enhBase ) * ( 1.0 - enhContact ) * ( 1.0 - enhStreak );
	#include <roughnessmap_fragment>
	roughnessFactor = clamp( roughnessFactor + ( enhB - 0.5 ) * ${f3(c.rough)} * ( 0.6 + 1.4 * enhVert ) + enhGrime * 0.15
		+ enhRelief * 0.25 * enhVert                     // joints / mortar (brighter in the map) rougher, faces smoother
		+ ( enhC - 0.5 ) * 0.22 * enhFloor, 0.04, 1.0 );  // floors: polished worn lanes vs rough patches`);
}

function patchFoliage(sh, U, hq) {
  if (!sh.vertexShader.includes('#include <project_vertex>') || !sh.fragmentShader.includes('#include <emissivemap_fragment>')) return;
  Object.assign(sh.uniforms, U);
  patchVertex(sh);
  sh.fragmentShader = NOISE_GLSL + 'uniform vec3 enhSunDir;\nuniform vec3 enhSunCol;\n' + sh.fragmentShader
    .replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
	{
		// darker, less saturated leaves with clumpy interiors (world-space noise at leaf-cluster scale)
		vec3 enhC = mix( vec3( enhLum( diffuseColor.rgb ) ), diffuseColor.rgb, 0.68 ) * vec3( 0.98, 1.0, 0.92 );
		#if ${hq ? 1 : 0}
		float enhK = enhNoise( vEnhW * 0.9 ), enhK2 = enhNoise( vEnhW * 3.1 + 7.0 );
		diffuseColor.rgb = enhC * ( 0.74 + 0.3 * smoothstep( 0.2, 0.8, enhK ) ) * ( 0.88 + 0.24 * enhK2 );
		#else
		diffuseColor.rgb = enhC * 0.86;
		#endif
		// translucency: leaves glow when the sun is behind them
		#if ${hq ? 1 : 0}
		vec3 enhV = normalize( vEnhW - cameraPosition );
		float enhT = pow( max( dot( enhV, enhSunDir ), 0.0 ), 4.0 );
		totalEmissiveRadiance += diffuseColor.rgb * enhSunCol * enhT * 0.45;
		#endif
	}`);
}

/**
 * @param ctx engine ctx ({ THREE, scene })
 * @param opts.box   {minX,maxX,minZ,maxZ} meshes intersecting it get the full treatment (glass gets it everywhere)
 * @param opts.hq     high preset: map local contrast, large-scale floor wear, foliage clumps + translucency, clear-coat cars
 *                    (med keeps the cheaper r1-level shader)
 * @param opts.sun    DirectionalLight (colour/intensity) and opts.sunDir (Vector3, towards the sun) for foliage translucency
 */
export function createMaterialEnhancer(ctx, { box = null, glassEnv = 1.2, carEnv = 1.6, sun = null, sunDir = null, hq = true } = {}) {
  const { THREE, scene } = ctx;
  const done = new WeakSet();
  const reflect = new Map(); // material -> env intensity factor (glass, car paint)
  const U = { enhSunDir: { value: new THREE.Vector3(0, 1, 0) }, enhSunCol: { value: new THREE.Color(0, 0, 0) } };
  let env = null, envI = 1, carMat = null;
  const P = THREE.Material.prototype;
  const inBox = (o) => {
    if (!box || o.isInstancedMesh) return true; // instanced props/trees/cars: geometry bounds are per instance
    const g = o.geometry; if (!g) return false;
    if (!g.boundingBox) g.computeBoundingBox();
    const b = new THREE.Box3().copy(g.boundingBox).applyMatrix4(o.matrixWorld);
    return b.max.x >= box.minX && b.min.x <= box.maxX && b.max.z >= box.minZ && b.min.z <= box.maxZ;
  };
  const isGlass = (m) => GLASS.test(m.name || '') || !!m.userData.dayEmissive || (m.userData.neuNight && /glass/i.test(m.name || ''));
  const keyOf = (m) => { try { return m.customProgramCacheKey !== P.customProgramCacheKey ? String(m.customProgramCacheKey()) : ''; } catch { return ''; } };
  const isFoliage = (m) => FOLIAGE.test(m.name || '') || /greenery-tree|greenery-impos/.test(keyOf(m));

  const chain = (m, tag, patch) => {
    const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
    m.onBeforeCompile = function (sh, r) { if (prev !== P.onBeforeCompile) prev.call(this, sh, r); patch(sh); };
    m.customProgramCacheKey = function () { return (prevKey !== P.customProgramCacheKey ? prevKey.call(this) : '') + '|enh:' + tag; };
    m.needsUpdate = true;
  };
  const setReflect = (m, k) => { reflect.set(m, k); if (env) { m.envMap = env; m.envMapIntensity = k * envI; } m.needsUpdate = true; };

  function doGlass(m) {
    m.roughness = Math.min(m.roughness, 0.08);
    if (m.metalness > 0.2) m.metalness = 0.2; // dielectric: Fresnel (Schlick, F0 0.04) does the work
    const u = m.userData;
    // the flat cool "fake sky" day emissive stood in for missing reflections: keep a little (interior / tint)
    if (u.dayEmissive && u.dayIntensity != null) u.dayIntensity *= 0.4;
    if (u.neuNight && Array.isArray(u.neuNight.day)) u.neuNight.day[1] *= 0.4;
    if (!u.neuNight && !u.night) m.emissiveIntensity *= 0.4;
    setReflect(m, glassEnv);
  }

  function doSurface(m, cls, hasUV) {
    if (cls === 'masonry' && MASONRY.test(m.name || '') && m.map && !m.bumpMap && !m.normalMap && hasUV) {
      m.bumpMap = m.map;               // same texture object -> same uv transform; luminance = relief
      m.bumpScale = /brick|flemish|pave|sett/i.test(m.name) ? -1.6 : 1.1; // brick: light mortar is recessed; stone: dark joints are
    }
    const c = CLASS[cls];
    chain(m, cls + (hq ? 'H' : ''), (sh) => patchSurface(sh, c, hq));
  }

  // cars: the life/vehicle material (vertex colours + aMat = paint, glass, head, tail) -> physical with a clear coat
  // on the paint only and darker tinted glass. Same onBeforeCompile (vertex colours, night lights) underneath.
  function carMaterial(m) {
    if (carMat) return carMat;
    const p = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: m.roughness, metalness: m.metalness, clearcoat: 1, clearcoatRoughness: 0.06 });
    p.name = m.name;
    const prev = m.onBeforeCompile;
    p.onBeforeCompile = function (sh, r) {
      prev.call(this, sh, r);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <metalnessmap_fragment>', 'roughnessFactor = mix( roughnessFactor, 0.32, vMat.x );\n#include <metalnessmap_fragment>')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= vMat.x;')
        .replace('#include <roughnessmap_fragment>', 'diffuseColor.rgb *= mix( 1.0, 0.45, vMat.y ); // tinted glass\n#include <roughnessmap_fragment>');
    };
    p.customProgramCacheKey = () => 'neu-vehicle|enh:phys';
    carMat = p;
    setReflect(p, carEnv);
    return p;
  }

  return {
    /** process every not-yet-seen material in the scene */
    run() {
      let n = 0;
      scene.updateMatrixWorld();
      scene.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        if (hq && !Array.isArray(o.material) && keyOf(o.material) === 'neu-vehicle') { o.material = carMaterial(o.material); n++; return; }
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        let core = null;
        for (const m of mats) {
          if (!m || done.has(m) || !m.isMeshStandardMaterial || m.isMeshPhysicalMaterial && m === carMat) continue;
          if (isGlass(m)) { done.add(m); doGlass(m); n++; continue; }
          if (isFoliage(m) && !m.transparent) { done.add(m); chain(m, hq ? 'leafH' : 'leaf', (sh) => patchFoliage(sh, U, hq)); n++; continue; }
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
    /** new PMREM environment (each time.set): glass and car paint get an explicit, boosted envMap */
    setEnv(texture, intensity) {
      env = texture; envI = intensity;
      for (const [m, k] of reflect) {
        if (m.envMap !== texture) { const had = !!m.envMap; m.envMap = texture; if (!had) m.needsUpdate = true; }
        m.envMapIntensity = k * intensity;
      }
      if (sunDir) U.enhSunDir.value.copy(sunDir);
      if (sun) U.enhSunCol.value.copy(sun.color).multiplyScalar(sun.intensity);
    },
    /** per-frame-free: sun direction for translucency comes from time.set (setEnv) */
    uniforms: U,
  };
}
