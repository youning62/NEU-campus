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

import { librarySet, libraryReady, LIBRARY, trackAnisotropy } from './pbr.js';
import { SURF } from './surfMap.js';
import { REAL, toPhysical } from '../../core/real.js';
import { getSet as canvasSet } from './proceduralTextures.js';

// ---------------------------------------------------------------------------------------------------------------
// Realism pass, owner scope (2026-12-27): asphalt, brick paving, brick walls and concrete / plaster walls use texture
// sets baked ONCE on an offscreen canvas at startup (proceduralTextures.js): map + bumpMap + roughnessMap (bump R /
// roughness G / brick joint mask B packed in one texture), RepeatWrapping, max anisotropy, on the material itself.
// Their UVs are the binder's world-space box projection (metres / set tile size; floors keep the street-grid rotation:
// the projection rotates, not the texture). Tones: the generated maps are normalised to the photo-matched means
// (paver face #a5644f / joint #9a958c, asphalt walk #747371, brick-wall face / mortar from BRICK_TONE, concrete from the
// material) and each material's own tone is applied as a face / joint ratio. ?real=0 = the KTX2 / analytic look.
// bump: bumpScale in metres of relief for a full 0..1 height swing (three's bump is world-scaled).
const CANVAS = {
  brickPave: { kind: 'brick', o: { hue: [6, 14], sat: [0.26, 0.36], light: [0.39, 0.47], mortar: '#9a958c', target: { face: '#a5644f', joint: '#9a958c' } }, bump: 0.008 },
  brickWall: { kind: 'brickWall', o: { hue: [26, 36], sat: [0.08, 0.12], light: [0.53, 0.58], mortar: '#bdb6aa', target: { face: '#a2988a', joint: '#bdb6aa' } }, bump: 0.006 },
  asphalt: { kind: 'asphalt', o: { target: '#747371', cracks: 4, tracks: false }, bump: 0.006 },
  concrete: { kind: 'concrete', o: { S: 512, target: '#8d8a83' }, bump: 0.004 },
};
const canvasOf = (R) => (REAL.has('canvas') && R && R.canvas ? CANVAS[R.canvas] : null);

// surface classes -> library binding (generated table in surfMap.js: set, mode, ns, ds, ao per class)
const SURF_LIB_RULES = Object.entries(SURF.classes).map(([k, c]) => ({ re: new RegExp(`^surf:${k}$`), set: c.set, mode: c.mode || 'detail', ns: c.ns ?? 1, ds: c.ds ?? 0.5, ao: c.ao ?? 0.3, rot: c.rot || 0, dc: c.dc || 0, pb: c.pb || null, surf: true,
  // asphalt keeps the KTX2 library set (cracks, patches, tonal variation): the canvas asphalt read flatter on roads
  canvas: k === 'brick' ? 'brickPave' : null }));

// ---------------------------------------------------------------------------------------------------------------
// Shared PBR surface library, bound by MATERIAL NAME at runtime (materials realism pass, 2026-12-26). Works on GLB
// and JS-built meshes alike: the library maps are sampled with a world-space box projection in the shader (dominant
// axis of the world normal; walls: u = horizontal, v = height), so no UVs, re-export or geometry change is needed.
// Modes:
//   replace : the material's colour comes from the library detail map; two-tone sets (brick, pavers) mix a face and
//             a joint colour with the mask in ORM.B. Face / joint colours come from the kit material name
//             ("brick:#face:#mortar:…") or the material's own colour map average.
//   detail  : the material's own colour map / colour stays (its joints, panels, pattern); the library adds its
//             detail at strength ds, its normal map at strength ns, its roughness variation and cavity.
// First matching rule wins. set: assets/pbr/library.json set. Only quality presets that run the enhancer (high /
// ultra) bind anything; 'low' stays as it was.
const LIB_RULES = [
  // ground-surface pass (.agent/surf): real surface classes from the surface map (surfaces.js splits mixed palette /
  // vertex-colour materials into these; ground.js / glb.js tag whole materials with userData.libName = 'surf:<class>').
  // The material colour is the class tone (one tint value per class, toned to the owner photos); pavers are two-tone
  // (face / joint from userData.libF / libJ) on the procedural paver sets, world-space so adjacent modules line up.
  ...SURF_LIB_RULES,
  { re: /flemish|common bond|sign|text|label|decal|atlas|lamp|glow|leaf|foliage|hedge|shrub|tree|twig|bark|flower|perennial|hosta|plant|water|mural|flag|banner|paint(?!ed)|seal|interior/i, set: null },
  // building brick: real US-modular running bond with concave joints, face + mortar from the kit name or the map
  { re: /^brick:/i, set: 'brick_kit', mode: 'replace', ns: 1.0, ao: 0.55, canvas: 'brickWall' },
  { re: /brick(?!.*pav)|^wall\|.*\|brick/i, set: 'brick_kit', mode: 'replace', ns: 1.0, ao: 0.55, fromMap: true, wall: true, canvas: 'brickWall' },
  // ground
  { re: /ground:road|ground:parking|asphalt|asph/i, set: 'asphalt', mode: 'detail', ns: 1.0, ds: 0.55, ao: 0.3 }, // KTX2 asphalt kept as the road base (canvas asphalt was flatter)
  { re: /ground:white|ground:yellow/i, set: 'asphalt', mode: 'detail', ns: 1.0, ds: 0.25, ao: 0.2 },
  { re: /ground:grass|lawn|grass|turf/i, set: 'lawn', mode: 'detail', ns: 0.8, ds: 0.5, ao: 0.4 },
  // sculpture court beds (court-18): read near-black; photo shows dark brown mulch (bed / walk ratio ~0.83/0.69/0.53)
  { re: /^court-mulch/i, set: 'mulch', mode: 'detail', ns: 1.0, ds: 0.4, ao: 0.3, avg: '#6e5442' },
  { re: /mulch|ground:yard|site-bed|ground:dirt/i, set: 'mulch', mode: 'detail', ns: 1.0, ds: 0.55, ao: 0.5 },
  { re: /granite|curb|sett|ground:curb|boulder|riser/i, set: 'granite_flamed', mode: 'detail', ns: 1.0, ds: 0.45, ao: 0.4 },
  // owner-photo tones (avg = target sRGB average albedo of the material's own map; pattern kept): the core brick
  // pavers read dusty pinkish red at about 0.9 / 0.72 / 0.70 of the Snell precast (court-25/26, snell-33/34), the
  // Snell undercroft slabs neutral grey (snell-40 / 37)
  { re: /scc-brick-pave/i, set: 'precast_speck', mode: 'detail', ns: 0.9, ds: 0.3, ao: 0.4, avg: '#9c706a' },
  { re: /uc-paving/i, set: 'concrete_broom', mode: 'detail', ns: 0.5, ds: 0.15, ao: 0.15, avg: '#8f8e8a' },
  { re: /pave|paver|ground:sidewalk$|ground:plaza/i, set: 'precast_speck', mode: 'detail', ns: 0.9, ds: 0.35, ao: 0.4 },
  { re: /ground:sidewalkconc|ground:path/i, set: 'concrete_broom', mode: 'detail', ns: 1.0, ds: 0.4, ao: 0.3 },
  // Snell Library: coarse exposed-aggregate precast (snell-33/34/37): strong speckle
  { re: /^stone:#aaa9a8|^stone:#a7a5a1|^stone:#9a958f|precast_grey/i, set: 'precast_speck', mode: 'detail', ns: 1.2, ds: 0.8, ao: 0.5 },
  // stone / precast / concrete walls (own panel maps kept)
  { re: /limestone|brownstone|cast ?stone|caststone|trim|ledge|stone|precast|concrete|conc\b|_conc|pilotis|block|plinth|forsyth_white|roxconcrete/i, set: 'precast_speck', mode: 'detail', ns: 1.0, ds: 0.45, ao: 0.45 },
  { re: /^roof:|gravel|roof/i, set: 'concrete_agg', mode: 'detail', ns: 0.8, ds: 0.35, ao: 0.4 },
  // metals
  { re: /alu|mullion|frame|stainless|steel|bronze|louv|copper|corten|cor-ten|metal|galvan/i, set: 'metal_paint', mode: 'detail', ns: 1.0, ds: 0, ao: 0 },
];
// Core kit bricks were authored near-white (sRGB ~200, albedo ~0.6); real buff / grey-buff brick is ~0.3-0.4.
// Face / mortar retone by the kit face colour (target tones from owner photos court-25 / court-26 as single tint
// values: Curry warm buff, Hayden / Ell / Richards / Blackman / Dodge grey-buff).
const BRICK_TONE = {
  '#cccbc6': ['#958169', '#b1a898'], // Curry Student Center (court-26: lit ~150,130,105)
  '#c8c7c2': ['#a2988a', '#bdb6aa'], // Blackman, Ell, Hayden, Richards
  '#c6c4bf': ['#a2988a', '#bdb6aa'], // Dodge
  '#c4c0b8': ['#a0968a', '#bab3a8'], // Dana
  '#bdb09f': ['#a8957b', '#c3bbad'], // Mugar
};
const GLASS_LIB = { set: 'glass', mode: 'detail', ns: 0.35, ds: 0, ao: 0, glass: true };
// realism pass (d) fallbacks (real.js GRIME_META = procedural set generated in code; concrete = canvas set)
const FALLBACK = {
  concrete: { set: 'grime', canvas: 'concrete', mode: 'replace', fallback: true },
  grime: { set: 'grime', mode: 'detail', ns: 0.6, ds: 0.6, ao: 0.25, fallback: true },
  // ground layers (sidewalk / base concrete): half the stain and cavity contrast, reads as grime, not snow-like patches
  grimeGround: { set: 'grime', mode: 'detail', ns: 0.3, ds: 0.3, ao: 0.12, fallback: true },
  metal: { set: 'grime', mode: 'detail', ns: 0.35, ds: 0.3, ao: 0.0, fallback: true },
};
const hexLin = (THREE, h) => new THREE.Color(h); // THREE.Color(hex) converts sRGB hex to the linear working space
function mapAverage(THREE, tex) { // linear average colour of a texture's image (8 x 8 downsample), or null
  try {
    const im = tex && tex.image; if (!im || !(im.width || im.videoWidth)) return null;
    const c = document.createElement('canvas'); c.width = c.height = 8;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 8, 8);
    const d = g.getImageData(0, 0, 8, 8).data; let r = 0, gg = 0, b = 0;
    const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    for (let i = 0; i < d.length; i += 4) { r += lin(d[i]); gg += lin(d[i + 1]); b += lin(d[i + 2]); }
    const n = d.length / 4, srgbMap = tex.colorSpace === THREE.SRGBColorSpace;
    const out = new THREE.Color(r / n, gg / n, b / n);
    if (!srgbMap) { out.setRGB(Math.sqrt(out.r), Math.sqrt(out.g), Math.sqrt(out.b)); } // data-coded map: rough guess
    return out;
  } catch { return null; }
}

const LIB_FRAG_PARS = /* glsl */`
uniform sampler2D enhLibD;
uniform sampler2D enhLibOrm;
uniform vec3 enhLibF;
uniform vec3 enhLibJ;
uniform vec3 enhLibDScale;
uniform float enhLibTile;
uniform sampler2D enhLibN;
uniform float enhLibNs;
uniform vec2 enhLibRot;
uniform sampler2D enhSurfMask;
uniform vec4 enhSurfBox;
vec2 enhLibUv;
mat3 enhLibTBN( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
	vec3 q0 = dFdx( eye_pos.xyz ), q1 = dFdy( eye_pos.xyz );
	vec2 st0 = dFdx( uv.st ), st1 = dFdy( uv.st );
	vec3 N = surf_norm, q1perp = cross( q1, N ), q0perp = cross( N, q0 );
	vec3 T = q1perp * st0.x + q0perp * st1.x, B = q1perp * st0.y + q0perp * st1.y;
	float det = max( dot( T, T ), dot( B, B ) ), scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
	return mat3( T * scale, B * scale, N );
}
vec4 enhLibOrmT;
`;
const LIB_UV = /* glsl */`
	{
		vec3 enhLN = normalize( vEnhN ), enhLA = abs( enhLN );
		enhLibUv = ( enhLA.y > max( enhLA.x, enhLA.z ) ? mat2( enhLibRot.x, - enhLibRot.y, enhLibRot.y, enhLibRot.x ) * vEnhW.xz : ( enhLA.x > enhLA.z ? vec2( vEnhW.z, - vEnhW.y ) : vec2( vEnhW.x, - vEnhW.y ) ) ) / enhLibTile;
		enhLibOrmT = texture2D( enhLibOrm, enhLibUv );
	}`;

// canvas sets (realism pass): the material's own map / bumpMap / roughnessMap ARE the canvas textures; only their UV
// is redirected to the world-space projection (enhCUv, metres / tile), and the face / joint tone ratio applied
function patchCanvas(THREE, sh, B, U) {
  Object.assign(sh.uniforms, U);
  if (!sh.vertexShader.includes('vEnhW')) patchVertex(sh);
  let f = sh.fragmentShader;
  if (!f.includes('varying vec3 vEnhW')) f = 'varying vec3 vEnhW;\nvarying vec3 vEnhN;\n' + f;
  f = '#define ENH_CANVAS\nuniform vec3 enhLibF;\nuniform vec3 enhLibJ;\nuniform vec2 enhLibRot;\nuniform vec2 enhCTile;\n' + f;
  f = f.replace('#include <bumpmap_pars_fragment>', 'vec2 enhCUv;\n#define vMapUv enhCUv\n#define vBumpMapUv enhCUv\n#define vRoughnessMapUv enhCUv\n#include <bumpmap_pars_fragment>');
  f = f.replace(/void main\(\) \{/, (m) => m + `
	{
		vec3 enhLN = normalize( vEnhN ), enhLA = abs( enhLN );
		enhCUv = ( enhLA.y > max( enhLA.x, enhLA.z ) ? mat2( enhLibRot.x, - enhLibRot.y, enhLibRot.y, enhLibRot.x ) * vEnhW.xz : ( enhLA.x > enhLA.z ? vec2( vEnhW.z, vEnhW.y ) : vec2( vEnhW.x, vEnhW.y ) ) ) / enhCTile;
	}`);
  // face / joint tone from the packed texture's B channel: reuse roughnessmap_fragment's fetch (same texture, same UV)
  f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\tdiffuseColor.rgb *= mix( enhLibF, enhLibJ, texelRoughness.b );');
  sh.fragmentShader = f;
}

function patchLibrary(THREE, sh, B, U) {
  Object.assign(sh.uniforms, U);
  if (!sh.vertexShader.includes('vEnhW')) patchVertex(sh);
  let f = sh.fragmentShader;
  if (!f.includes('varying vec3 vEnhW')) f = 'varying vec3 vEnhW;\nvarying vec3 vEnhN;\n' + f;
  f = LIB_FRAG_PARS + f;
  f = f.replace(/void main\(\) \{/, (m) => m + LIB_UV);
  // library normal map: sample it (and build the tangent frame) on the box-projected uv
  // (own tangent frame on top of whatever normal / bump the material already has, so bump-from-map joints stay)
  if (B.ns > 0) {
    f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	{
		mat3 enhT = enhLibTBN( - vViewPosition, normal, enhLibUv );
		vec3 enhMN = texture2D( enhLibN, enhLibUv ).xyz * 2.0 - 1.0;
		enhMN.xy *= enhLibNs * faceDirection;
		normal = normalize( enhT * enhMN );
	}`);
  }
  // albedo
  const two = !!B.twoTone;
  let alb = '';
  if (B.mode === 'replace' && B.pb) {
    // surface pass: procedural running-bond pavers (real unit size pb = [length, height, joint] in metres, world-space,
    // grid-rotated); analytic joints antialiased with fwidth and faded to the mean at distance, one tint per unit from
    // a hash (contrast dc), the library d map only as fine grain. Crisp 200 x 100 mm units with ~8 mm sand joints.
    const [L, Hh, J] = B.pb.map((v) => Number(v).toFixed(4));
    alb = `{ vec2 bq = enhLibUv * enhLibTile; float crs = floor( bq.y / ${Hh} ); float bx = bq.x / ${L} + 0.5 * mod( crs, 2.0 );
	  vec2 bcell = vec2( floor( bx ), crs ); vec2 bf = vec2( fract( bx ) * ${L}, fract( bq.y / ${Hh} ) * ${Hh} );
	  vec2 bde = min( bf, vec2( ${L}, ${Hh} ) - bf ); float bd = min( bde.x, bde.y );
	  float baa = max( length( fwidth( bq ) ), 1e-5 ); float bfar = clamp( baa / ( ${Hh} * 1.0 ), 0.0, 1.0 );
	  float bjm = smoothstep( ${J} * 0.5 - baa * 0.5, ${J} * 0.5 + baa * 0.5, bd );
	  float bjArea = ${J} * ( 1.0 / ${L} + 1.0 / ${Hh} ); bjm = mix( bjm, 1.0 - bjArea, bfar );
	  float bh = enhHash( vec3( bcell, 7.31 ) ) - 0.5; float bfar2 = clamp( ( baa - ${Hh} * 0.8 ) / ( ${Hh} * 1.2 ), 0.0, 1.0 ); // units < ~1 px: no per-unit tint (no moire)
	  float bv = 1.0 + ${(B.dc ? B.dc * 0.17 : 0.3).toFixed(3)} * bh * mix( 1.0, 0.5, bfar ) * ( 1.0 - bfar2 );
	  float bg = mix( 1.0, dot( texture2D( enhLibD, enhLibUv ).rgb * enhLibDScale, vec3( 0.3333 ) ), 0.2 );
	  diffuseColor.rgb = mix( enhLibJ, enhLibF * bv, bjm ) * bg; }`;
  } else if (B.mode === 'replace') {
    alb = `diffuseColor.rgb = ${two ? 'mix( enhLibJ, enhLibF, enhLibOrmT.b )' : 'enhLibF'} * ${B.dc ? `pow( texture2D( enhLibD, enhLibUv ).rgb * enhLibDScale, vec3( ${B.dc.toFixed(3)} ) )` : 'texture2D( enhLibD, enhLibUv ).rgb * enhLibDScale'};`; // dc: per-unit (brick) variation contrast (surface classes)
  } else if (B.ds > 0) {
    alb = `diffuseColor.rgb *= mix( vec3( 1.0 ), texture2D( enhLibD, enhLibUv ).rgb * enhLibDScale, ${B.ds.toFixed(3)} );`;
  }
  // surface pass: flat world-space surface mask (OSM footway tones over the unioned path layer, surfaces.js pathMask)
  if (B.mask) alb = `{ vec2 enhQ = ( vEnhW.xz - enhSurfBox.xy ) / enhSurfBox.z; if ( enhQ.x > 0.0 && enhQ.y > 0.0 && enhQ.x < 1.0 && enhQ.y < 1.0 ) { vec4 enhSM = texture2D( enhSurfMask, enhQ ); diffuseColor.rgb = mix( diffuseColor.rgb, enhSM.rgb, enhSM.a ); } }\n\t` + alb;
  if (B.ao > 0) alb += `\n\tdiffuseColor.rgb *= mix( 1.0, enhLibOrmT.r, ${B.ao.toFixed(3)} );`;
  f = f.replace('#include <color_fragment>', '#include <color_fragment>\n\t' + alb);
  // roughness variation (ORM.G is relative to a mean of 0.75), first roughness chunk (matEnhance's patch includes it)
  f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor *= enhLibOrmT.g * 1.3333;');
  sh.fragmentShader = f;
}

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
  if (!sh.vertexShader.includes('vEnhW')) patchVertex(sh); // a canvas-set patch (synchronous, chained first) may have added it
  const noise = sh.fragmentShader.includes('varying vec3 vEnhW') ? NOISE_GLSL.replace('varying vec3 vEnhW;\nvarying vec3 vEnhN;\n', '') : NOISE_GLSL;
  sh.fragmentShader = noise + sh.fragmentShader.replace('#include <roughnessmap_fragment>', /* glsl */`
	vec3 enhNw = normalize( vEnhN );
	float enhVert = 1.0 - abs( enhNw.y ), enhFloor = smoothstep( 0.75, 0.97, enhNw.y );
	float enhA = enhNoise( vEnhW * 0.31 ), enhB = enhNoise( vEnhW * 1.7 + 17.0 ), enhC = ${hq ? 'enhNoise( vEnhW * 0.065 + 5.0 )' : '0.5 + ( enhA - 0.5 ) * 0.6'};
	float enhRelief = 0.0;
	#if defined( USE_MAP ) && ${hq ? 1 : 0} && !defined( ENH_CANVAS ) // canvas sets carry their own per-unit variation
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
    if (REAL.has('phys')) toPhysical(m, 1.52); // realism pass: glass is a physical dielectric (IOR 1.52, soda-lime float glass)
    m.roughness = Math.min(m.roughness, 0.08);
    if (m.metalness > 0.2) m.metalness = 0.2; // dielectric: Fresnel (Schlick, F0 0.04) does the work
    const u = m.userData;
    // the flat cool "fake sky" day emissive stood in for missing reflections: keep a little (interior / tint)
    if (u.dayEmissive && u.dayIntensity != null) u.dayIntensity *= 0.4;
    if (u.neuNight && Array.isArray(u.neuNight.day)) u.neuNight.day[1] *= 0.4;
    if (!u.neuNight && !u.night) m.emissiveIntensity *= 0.4;
    // coated (low-e / reflective) curtain walls: raise the normal-incidence reflectance above plain glass (0.04)
    // so sky and buildings read in them; a metalness on a dark albedo cannot do that (F0 follows the albedo)
    const f0 = +u.glassF0 || 0;
    if (f0 > 0.04) {
      chain(m, 'glassF0:' + f0, (sh) => {
        sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>',
          `#include <lights_physical_fragment>\nmaterial.specularColor = max( material.specularColor, vec3( ${f0.toFixed(3)} ) );\nmaterial.diffuseColor *= ${(1 - f0).toFixed(3)};`);
      });
    }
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

  // ---- shared PBR library binding (see LIB_RULES); ?matlib=0 turns it off (A/B)
  const libSeen = new WeakSet(), libBound = [], libStat = { seen: 0, ruled: 0, pending: 0, errors: [] };
  const libOn = typeof location === 'undefined' || new URLSearchParams(location.search).get('matlib') !== '0';
  function libRule(m, glass, o) {
    const name = m.userData.libName || m.name || '';
    if (glass) return m.transparent && m.opacity < 0.5 ? null : GLASS_LIB;
    if (m.transparent || m.alphaTest > 0 || m.opacity < 1 || m.emissiveMap || m.normalMap) return null;
    // vertex-coloured materials: never the named rules (their replace modes would drop the vertex colours); the realism
    // pass gives them the generic detail set only (it multiplies, vertex colours stay)
    if (m.vertexColors) return REAL.has('grime') && o ? fallbackRule(m, o, name, true) : null;
    if (name) for (const r of LIB_RULES) if (r.re.test(name)) return r.set ? r : null;
    return REAL.has('grime') && o ? fallbackRule(m, o, name) : null;
  }
  // realism pass (d): materials no named rule binds (flat colour, or a colour map only). Building walls without a map
  // and retaining walls / planters get the canvas concrete / plaster set (in their own tone); everything else gets the
  // generic procedural set in detail mode (fine grain + pitting normal, soft stains, roughness variation; own map kept).
  // Moving things (people, cars, trains) are skipped: a world-space projection would slide over them.
  const modOf = (o) => { for (let p = o; p; p = p.parent) if (p.userData && p.userData.module) return String(p.userData.module); return ''; };
  const vertFrac = (g) => { // share of vertical faces (sampled normals)
    const n = g && g.attributes.normal; if (!n) return 0;
    const step = Math.max(1, Math.floor(n.count / 600)); let v = 0, k = 0;
    for (let i = 0; i < n.count; i += step) { k++; if (Math.abs(n.getY(i)) < 0.3) v++; }
    return k ? v / k : 0;
  };
  function fallbackRule(m, o, name, vc = false) {
    const mod = modOf(o);
    if (/^(life|greenline|farProxy)/.test(mod) || FOLIAGE.test(name) || SKIP.test(name) || /bark|twig|leaf|person|people|vehicle|train|wheel|tire/i.test(name)) return null;
    if (m.roughness < 0.15 && m.metalness < 0.5) return null; // polished / glass-like: leave to the environment
    const building = (/^b\//.test(mod) && !/^b\/site-/.test(mod)) || /^(buildings|shops|skyline)/.test(mod);
    if (!vc && !m.map && m.metalness < 0.3 && (/retain|planter|seat.?wall|parapet|plinth|plaster|stucco|render/i.test(name) || (building && vertFrac(o.geometry) > 0.6))) return FALLBACK.concrete;
    return m.metalness >= 0.5 ? FALLBACK.metal : /^ground/.test(mod) ? FALLBACK.grimeGround : FALLBACK.grime;
  }
  function bindLibrary(m, glass, o) {
    libSeen.add(m); libStat.seen++;
    const R = libRule(m, glass, o);
    if (canvasOf(R)) { bindCanvas(m, R); return; }
    if (!R || !LIBRARY[R.set]) return;
    libStat.ruled++; libStat.pending++;
    librarySet({ THREE }, R.set).finally(() => { libStat.pending--; }).then((L) => {
      if (!L) return;
      const meta = L.meta, maps = L.maps, two = !!meta.twoTone;
      const det = maps.d || maps.c || null;
      const SM = m.userData.surfMask || null;
      const B = { mode: R.mode, ns: R.ns || 0, ds: det ? (R.ds || 0) : 0, ao: R.ao || 0, twoTone: two && R.mode === 'replace', dc: R.dc || 0, mask: !!SM, pb: R.pb || null };
      const Fc = new THREE.Color(1, 1, 1), Jc = new THREE.Color(1, 1, 1);
      if (R.avg && R.mode !== 'replace' && m.map) {
        const avg = mapAverage(THREE, m.map), t = hexLin(THREE, R.avg);
        if (avg) m.color.setRGB(Math.min(3, t.r / Math.max(avg.r, 1e-3)), Math.min(3, t.g / Math.max(avg.g, 1e-3)), Math.min(3, t.b / Math.max(avg.b, 1e-3)));
      }
      if (R.mode === 'replace') {
        if (!det) return;
        const name = m.userData.libName || m.name || '';
        const kit = /^brick:(#[0-9a-f]{6}):(#[0-9a-f]{6}|null)/i.exec(name), wall = /^wall\|(#[0-9a-f]{6})\|/i.exec(name);
        const tone = kit && BRICK_TONE[kit[1].toLowerCase()];
        if (m.userData.libF) { Fc.copy(hexLin(THREE, m.userData.libF)); Jc.copy(hexLin(THREE, m.userData.libJ || m.userData.libF)); } // surface pass: class tones
        else if (tone) { Fc.copy(hexLin(THREE, tone[0])); Jc.copy(hexLin(THREE, tone[1])); }
        else if (kit) { Fc.copy(hexLin(THREE, kit[1])); Jc.copy(kit[2] !== 'null' ? hexLin(THREE, kit[2]) : Fc.clone().lerp(hexLin(THREE, '#c9c3b6'), 0.55)); }
        else if (wall) { Fc.copy(hexLin(THREE, wall[1])); Jc.copy(Fc.clone().lerp(hexLin(THREE, '#c9c3b6'), 0.55)); }
        else {
          const avg = m.map ? mapAverage(THREE, m.map) : null;
          if (m.map && !avg) return; // cannot read the map: leave the material alone
          Fc.copy(m.color); if (avg) Fc.multiply(avg).multiplyScalar(0.96); // the map average includes ~15 % mortar
          Jc.copy(Fc).lerp(hexLin(THREE, '#bdb7ab'), 0.6);
        }
        m.userData.libOwnMap = m.map; m.map = null;
        if (m.bumpMap) { m.userData.libOwnBump = m.bumpMap; m.bumpMap = null; }
      }
      const U = {
        enhLibD: { value: det || maps.orm }, enhLibOrm: { value: maps.orm }, enhLibN: { value: maps.n },
        enhLibF: { value: Fc }, enhLibJ: { value: Jc }, enhLibNs: { value: B.ns },
        enhLibDScale: { value: maps.d ? new THREE.Vector3(2, 2, 2) : maps.c ? new THREE.Vector3(1 / meta.mean[0], 1 / meta.mean[1], 1 / meta.mean[2]) : new THREE.Vector3(1, 1, 1) },
        enhLibTile: { value: meta.tile || 1 },
        // floors: lay the pattern square to the street grid (surface classes with rot, degrees; 0 = world axes)
        enhSurfMask: { value: SM ? SM.tex : maps.orm }, enhSurfBox: { value: SM ? SM.box : new THREE.Vector4(0, 0, 1, 0) },
        enhLibRot: { value: new THREE.Vector2(Math.cos((R.rot || 0) * Math.PI / 180), Math.sin((R.rot || 0) * Math.PI / 180)) },
      };
      chain(m, `lib:${R.set}:${B.mode}:${B.ns}:${B.ds}:${B.ao}:${B.twoTone ? 1 : 0}${B.dc ? ':dc' + B.dc : ''}${B.mask ? ':mask' : ''}${B.pb ? ':pb' + B.pb.join('x') : ''}`, (sh) => patchLibrary(THREE, sh, B, U));
      m.userData.lib = { set: R.set, mode: B.mode };
      libBound.push(m);
    }).catch((e) => { libStat.errors.push(`${m.name}: ${e && e.message}`); console.warn('[matlib]', m.name, e); });
  }

  // brick / asphalt / concrete canvas sets (see CANVAS): synchronous (the set is baked on first use, then shared)
  const canvasSets = new Map();
  function getCanvas(key) {
    if (!canvasSets.has(key)) {
      const C = CANVAS[key], t0 = performance.now();
      const set = canvasSet(C.kind, ctx.renderer || null, C.o);
      canvasSets.set(key, set);
      trackAnisotropy([set.map, set.bumpMap, set.roughnessMap]);
      const ms = performance.now() - t0, hex = (c) => '#' + new THREE.Color(c[0], c[1], c[2]).getHexString();
      console.log(`[real] canvas ${key}: ${set.map.image.width}px tile ${set.tileW.toFixed(2)}x${set.tileH.toFixed(2)} m, ${ms.toFixed(0)} ms, mean ${hex(set.mean.all)}${set.mean.face ? ' face ' + hex(set.mean.face) + ' joint ' + hex(set.mean.joint) : ''}`);
    }
    return canvasSets.get(key);
  }
  function bindCanvas(m, R) {
    const C = CANVAS[R.canvas];
    let set;
    try { set = getCanvas(R.canvas); } catch (e) { libStat.errors.push(`${m.name}: canvas ${e && e.message}`); return; }
    libStat.ruled++;
    const name = m.userData.libName || m.name || '';
    const Fc = new THREE.Color(1, 1, 1), Jc = new THREE.Color(1, 1, 1);
    if (C.kind === 'brick' || C.kind === 'brickWall') { // face / joint tones exactly as the KTX2 binder derived them
      const kit = /^brick:(#[0-9a-f]{6}):(#[0-9a-f]{6}|null)/i.exec(name), wall = /^wall\|(#[0-9a-f]{6})\|/i.exec(name);
      const tone = kit && BRICK_TONE[kit[1].toLowerCase()];
      if (m.userData.libF) { Fc.copy(hexLin(THREE, m.userData.libF)); Jc.copy(hexLin(THREE, m.userData.libJ || m.userData.libF)); }
      else if (tone) { Fc.copy(hexLin(THREE, tone[0])); Jc.copy(hexLin(THREE, tone[1])); }
      else if (kit) { Fc.copy(hexLin(THREE, kit[1])); Jc.copy(kit[2] !== 'null' ? hexLin(THREE, kit[2]) : Fc.clone().lerp(hexLin(THREE, '#c9c3b6'), 0.55)); }
      else if (wall) { Fc.copy(hexLin(THREE, wall[1])); Jc.copy(Fc.clone().lerp(hexLin(THREE, '#c9c3b6'), 0.55)); }
      else {
        const avg = m.map ? mapAverage(THREE, m.map) : null;
        if (m.map && !avg) return;
        Fc.copy(m.color); if (avg) Fc.multiply(avg).multiplyScalar(0.96);
        Jc.copy(Fc).lerp(hexLin(THREE, '#bdb7ab'), 0.6);
      }
      const mf = set.mean.face, mj = set.mean.joint;
      Fc.setRGB(Fc.r / mf[0], Fc.g / mf[1], Fc.b / mf[2]); Jc.setRGB(Jc.r / mj[0], Jc.g / mj[1], Jc.b / mj[2]);
    } else { // one tone: the material's current mean albedo (own colour x own map average)
      const avg = m.map ? mapAverage(THREE, m.map) : null;
      if (m.map && !avg) return;
      Fc.copy(m.color); if (avg) Fc.multiply(avg);
      const ma = set.mean.all; Fc.setRGB(Fc.r / ma[0], Fc.g / ma[1], Fc.b / ma[2]); Jc.copy(Fc);
    }
    m.userData.libOwnMap = m.map; if (m.bumpMap) m.userData.libOwnBump = m.bumpMap;
    m.map = set.map; m.bumpMap = set.bumpMap; m.roughnessMap = set.roughnessMap;
    m.bumpScale = C.bump; m.roughness = 1; m.color.setRGB(1, 1, 1);
    const U = { enhLibF: { value: Fc }, enhLibJ: { value: Jc }, enhCTile: { value: new THREE.Vector2(set.tileW, set.tileH) },
      enhLibRot: { value: new THREE.Vector2(Math.cos((R.rot || 0) * Math.PI / 180), Math.sin((R.rot || 0) * Math.PI / 180)) } };
    chain(m, `canvas:${R.canvas}`, (sh) => patchCanvas(THREE, sh, {}, U));
    m.userData.lib = { set: 'canvas:' + R.canvas, mode: 'replace' };
    libBound.push(m);
  }

  return {
    /** materials bound to the shared library: [{ name, set, mode }] (dev / report) */
    libraryReport: () => libBound.map((m) => ({ name: m.name, ...m.userData.lib })),
    libraryStats: () => ({ ...libStat, bound: libBound.length, ready: libraryReady(), on: libOn }),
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
          if (m && m.isMeshStandardMaterial && m !== carMat && !libSeen.has(m) && libOn && libraryReady()) bindLibrary(m, isGlass(m), o);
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
