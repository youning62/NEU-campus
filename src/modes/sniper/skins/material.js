// 狙击对局 Sniper Duel — 皮肤 Skins: the skin material (MeshStandardMaterial + onBeforeCompile).
//
// Works on ANY mesh, UVs or not: the finish texture is mapped triplanar in object space (un-skinned `position` /
// `normal`, scaled to world units by the mesh's world scale), so it sticks to the part while it animates.
//   skinMap   albedo (sRGB), x tint
//   skinData  R wear / spec mask -> roughness / metalness ranges, G + B two glow masks (emissive, animated)
// Animated emissive (B / A tiers): glow A / B pulse with a time uniform, optionally as a wave travelling from the grip
// (skinOrigin: world grip point, w = 1 / weapon length); skinFx = (sweep position 0..1 along the weapon or -1,
// run-band amplitude, whole-weapon flash, sweep strength); skinRun = run-band shape (bands per weapon length, speed,
// sharpness, -). A fresnel rim (skinEdge) gives satin / polished edges.
// All skin materials of one variant share ONE compiled program (constant customProgramCacheKey; per-material values
// live in uniforms), so switching skins never compiles: index.js compiles the variants at mode entry.
// Variants: 'vm' (viewmodel, no vertex colours) and 'tp' (third-person weapons: merged vertex-coloured geometry with a
// `skinPart` attribute 0 primary (textured) / 1 secondary / 2 accent / 3 keep the vertex colour).
//
// Engine extensions (content phase, see ENGINE_NOTES.md), all in the same program, each skipped by a uniform test
// while it is off (the default look and the C tier pay a few ALU ops):
//   per weapon (shared uniforms, driven by the skin system from ctx.dissolve / heat / scan / glitch timelines)
//     skinAxis   axis grip -> tip / length (dot(p - origin, xyz) = u: 0 at the grip, 1 at the tip), w = u of the back end
//     skinFxA    dissolve: amount 0..1 (1 = gone), edge width, pattern (0 noise, 1 voxel, 2 stars), cells per metre
//     skinFxB    dissolve sweep (1 grip first, -1 tip first, 0 none), sweep softness, u of the front end, glitch 0..1
//     skinFxC    heat 0..1, heat bias (-1 hotter at the back .. 1 at the front), scan band position 0..1 (< -0.5 off),
//                scan band width (0..1 of the weapon)
//     skinFxD    heat front: position 0..1 along the weapon (hot behind it), softness (0 = no front: even heat),
//                direction (1 from the grip, -1 from the tip), -
//     skinDisC   dissolve edge glow colour, skinScanC scan band colour (linear, x intensity)
//   per layer (theme layer fields, see createSkinMaterial)
//     skinSpace  "space inside the metal": deep-layer parallax depth (tiles), deep mix, deep glow, star cells per tile
//     skinSpace2 star brightness, star size (0..0.5 of a cell), twinkle speed, star layers (1..3)
//     skinSpaceC star colour; skinFlow drift of the deep layer (or of the surface maps) in tiles / s, w: masks drift too
//     skinFlick  random flicker of glow A / B: amount A, rate A (Hz), amount B, rate B
//     skinSheen  iridescent sheen: strength, hue cycles across the fresnel term, hue drift / s, hue change along the
//                weapon; skinSheen2: saturation, fresnel power
import * as THREE from 'three';

const VERT_HEAD = /* glsl */`
varying vec3 vSkP;
varying vec3 vSkN;
varying vec3 vSkW;
varying vec3 vSkV;
uniform float skinTime;
uniform vec4 skinOrigin;
uniform vec4 skinAxis;
uniform vec4 skinFxB;
#ifdef SKIN_TP
attribute float skinPart;
varying float vSkPart;
#endif
`;
const VERT_BODY = /* glsl */`
{
	vec3 skSc = vec3( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ), length( modelMatrix[ 2 ].xyz ) );
	vSkP = position * skSc;
	vSkN = normal;
	vSkW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
	vec3 skVw = cameraPosition - vSkW; // view vector -> the scaled object (bind) space of the pattern (parallax)
	vec3 skVo = vec3( dot( modelMatrix[ 0 ].xyz, skVw ) / skSc.x, dot( modelMatrix[ 1 ].xyz, skVw ) / skSc.y, dot( modelMatrix[ 2 ].xyz, skVw ) / skSc.z );
#ifdef USE_SKINNING
	skVo = transpose( mat3( skinMatrix ) ) * skVo;
#endif
	vSkV = skVo;
	if ( skinFxB.w > 0.0 ) { // glitch: slices across the weapon jump sideways on screen for a frame or two
		float skSl = floor( dot( vSkW - skinOrigin.xyz, skinAxis.xyz ) * 14.0 ) + floor( skinTime * 22.0 ) * 13.0;
		float skH = fract( sin( skSl * 91.345 ) * 47453.5453 ), skH2 = fract( sin( skSl * 12.9898 ) * 43758.5453 );
		gl_Position.x += step( 1.0 - skinFxB.w * 0.6, skH ) * ( skH2 - 0.5 ) * skinFxB.w * 0.09 * gl_Position.w;
	}
#ifdef SKIN_TP
	vSkPart = skinPart;
#endif
}
`;
const FRAG_HEAD = /* glsl */`
uniform sampler2D skinMap;
uniform sampler2D skinData;
uniform float skinScale;
uniform vec3 skinTint;
uniform vec2 skinRough;
uniform vec2 skinMetal;
uniform vec4 skinEdge;
uniform vec3 skinGlowA;
uniform vec3 skinGlowB;
uniform vec4 skinPulse;
uniform vec4 skinGlowK;
uniform vec4 skinFx;
uniform vec4 skinRun;
uniform vec4 skinOrigin;
uniform float skinTime;
uniform vec4 skinAxis;
uniform vec4 skinFxA;
uniform vec4 skinFxB;
uniform vec4 skinFxC;
uniform vec4 skinFxD;
uniform vec3 skinDisC;
uniform vec3 skinScanC;
uniform vec4 skinSpace;
uniform vec4 skinSpace2;
uniform vec3 skinSpaceC;
uniform vec4 skinFlow;
uniform vec4 skinFlick;
uniform vec4 skinSheen;
uniform vec4 skinSheen2;
varying vec3 vSkP;
varying vec3 vSkN;
varying vec3 vSkW;
varying vec3 vSkV;
#ifdef SKIN_TP
uniform vec3 skinTP1;
uniform vec3 skinTP2;
varying float vSkPart;
#endif
vec4 skTri( sampler2D t, vec3 p, vec3 w ) { return texture2D( t, p.yz ) * w.x + texture2D( t, p.zx ) * w.y + texture2D( t, p.xy ) * w.z; }
float skHash( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float skNoise( vec3 p ) {
	vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( mix( skHash( i ), skHash( i + vec3( 1, 0, 0 ) ), f.x ), mix( skHash( i + vec3( 0, 1, 0 ) ), skHash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
		mix( mix( skHash( i + vec3( 0, 0, 1 ) ), skHash( i + vec3( 1, 0, 1 ) ), f.x ), mix( skHash( i + vec3( 0, 1, 1 ) ), skHash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
}
// one procedural star per cell (about half the cells), twinkling; returns (brightness, tint 0..1)
vec2 skStar( vec3 p, float size, float tw ) {
	vec3 c = floor( p ), f = fract( p );
	float h = skHash( c ), h2 = skHash( c + 17.31 ), h3 = skHash( c + 41.7 );
	vec3 sp = 0.25 + 0.5 * vec3( h, h2, h3 );
	float d = length( f - sp ), s = size * ( 0.45 + 1.1 * h * h );
	float tk = 0.5 + 0.5 * sin( skinTime * tw * ( 0.6 + h3 ) + h2 * 40.0 );
	return vec2( step( 0.5, h2 ) * ( 0.35 + 0.65 * tk ) * ( smoothstep( s, 0.0, d ) + 0.18 * smoothstep( s * 3.5, 0.0, d ) ), h3 );
}
// glowing metal: black -> dull red (0.25) -> cherry -> orange -> yellow -> white (1.0), linear colours
vec3 skHeatRamp( float h ) {
	vec3 c0 = vec3( 0.102, 0.0037, 0.0006 ), c1 = vec3( 0.539, 0.019, 0.003 ), c2 = vec3( 1.0, 0.195, 0.010 ), c3 = vec3( 1.0, 0.651, 0.144 ), c4 = vec3( 1.0, 0.905, 0.716 );
	if ( h < 0.25 ) return c0 * ( h / 0.25 );
	if ( h < 0.45 ) return mix( c0, c1, ( h - 0.25 ) / 0.2 );
	if ( h < 0.65 ) return mix( c1, c2, ( h - 0.45 ) / 0.2 );
	if ( h < 0.82 ) return mix( c2, c3, ( h - 0.65 ) / 0.17 );
	return mix( c3, c4, ( h - 0.82 ) / 0.18 );
}
// flicker of a glow mask: random bright strikes, mostly dim, travelling slightly from the grip
float skFlick( float rate, float seed, float skd ) {
	float t = skinTime * rate - skd * 1.3 + seed, i = floor( t ), f = fract( t );
	float h = fract( sin( i * 78.233 + seed * 3.1 ) * 43758.5453 );
	return h > 0.74 ? 1.0 + 1.6 * ( 1.0 - f ) * ( 1.0 - f ) : ( h < 0.3 ? 0.18 : 0.55 );
}
`;
const FRAG_COLOR = /* glsl */`
	vec3 skWt = pow( abs( normalize( vSkN + vec3( 1e-5 ) ) ), vec3( 4.0 ) ); skWt /= dot( skWt, vec3( 1.0 ) );
	vec3 skP = vSkP * skinScale;
	float skU = dot( vSkW - skinOrigin.xyz, skinAxis.xyz );
	float skU01 = clamp( ( skU - skinAxis.w ) / max( 1e-3, skinFxB.z - skinAxis.w ), 0.0, 1.0 );
	if ( skinFxB.w > 0.0 ) { // glitch: the pattern jumps in the same slices as the vertex shift
		float skSl = floor( skU * 14.0 ) + floor( skinTime * 22.0 ) * 13.0, skH = fract( sin( skSl * 91.345 ) * 47453.5453 );
		skP.xy += step( 1.0 - skinFxB.w * 0.7, skH ) * ( skH - 0.5 ) * 2.0;
	}
	float skDisE = 0.0;
	if ( skinFxA.x > 0.0005 ) { // dissolve: pattern value v (low goes first) against the threshold; glowing front
		vec3 skQ = vSkP * skinFxA.w;
		float v, skCore = 0.0;
		if ( skinFxA.z < 0.5 ) v = skNoise( skQ ) * 0.65 + skNoise( skQ * 2.13 + 7.1 ) * 0.35;
		else if ( skinFxA.z < 1.5 ) v = skHash( floor( skQ ) );
		else {
			vec3 c = floor( skQ ), sp = 0.3 + 0.4 * vec3( skHash( c + 3.1 ), skHash( c + 5.7 ), skHash( c + 9.3 ) );
			skCore = clamp( 1.0 - length( fract( skQ ) - sp ) * 1.7, 0.0, 1.0 );
			v = skHash( c ) * 0.5 + skCore * 0.5; // star cores go last
		}
		if ( abs( skinFxB.x ) > 0.5 ) v = mix( skinFxB.x > 0.0 ? skU01 : 1.0 - skU01, v, skinFxB.y );
		float th = mix( -skinFxA.y, 1.0 + skinFxA.y, skinFxA.x );
		if ( v < th ) discard;
		skDisE = 1.0 - smoothstep( 0.0, skinFxA.y, v - th );
		// stars: once the weapon is mostly gone, the star cores still standing glow whole (solid star specks, not rings)
		skDisE = max( skDisE, smoothstep( 0.25, 0.7, skCore ) * smoothstep( 0.25, 0.55, skinFxA.x ) );
	}
	vec3 skFl = skinFlow.xyz * skinTime;
	vec4 skA = skTri( skinMap, skinSpace.x > 0.0 ? skP : skP + skFl, skWt );
	vec4 skD = skTri( skinData, skinFlow.w > 0.5 && skinSpace.x <= 0.0 ? skP + skFl : skP, skWt );
	vec3 skSpE = vec3( 0.0 );
	if ( skinSpace.x > 0.0 || skinSpace.w > 0.0 ) { // space inside the metal: a deep layer and stars seen through the surface
		vec3 skV = normalize( vSkV ), skN = normalize( vSkN );
		float skNV = max( dot( skN, skV ), 0.22 );
		if ( skinSpace.x > 0.0 ) {
			vec4 skDeep = skTri( skinMap, skP - skV * ( skinSpace.x / skNV ) + skFl, skWt );
			skA.rgb = mix( skA.rgb, skDeep.rgb, skinSpace.y );
			skSpE += skDeep.rgb * skinSpace.z;
		}
		if ( skinSpace.w > 0.0 ) {
			float skDp = max( skinSpace.x, 0.05 );
#ifdef SKIN_TP
			float skSd = skinSpace.w * 0.4;
#else
			float skSd = skinSpace.w;
#endif
			for ( int i = 0; i < 3; i++ ) {
				float fi = float( i );
				if ( fi >= skinSpace2.w ) break;
				vec2 st = skStar( ( skP - skV * ( skDp * ( 0.15 + 0.45 * fi ) / skNV ) ) * skSd * ( 1.0 - 0.2 * fi ) + fi * 19.7, skinSpace2.y, skinSpace2.z );
				skSpE += mix( skinSpaceC, vec3( 1.0, 0.93, 0.85 ), step( 0.8, st.y ) * 0.7 ) * st.x * skinSpace2.x * ( 1.0 - 0.28 * fi );
			}
		}
	}
#ifdef SKIN_TP
	diffuseColor.rgb = vSkPart < 0.5 ? skA.rgb * skinTint : ( vSkPart < 1.5 ? skinTP1 : ( vSkPart < 2.5 ? skinTP2 : vColor.rgb ) );
	skD.gb *= step( vSkPart, 0.5 );
	skD.r = vSkPart < 0.5 ? skD.r : 0.5;
	skSpE *= step( vSkPart, 0.5 );
#else
	diffuseColor.rgb = skA.rgb * skinTint;
#endif
	float skHeat = 0.0;
	if ( skinFxC.x > 0.0 ) { // heat: the finish darkens under the glow; an optional front travels along the weapon
		float skHf = 1.0;
		if ( skinFxD.y > 0.0 ) skHf = 1.0 - smoothstep( skinFxD.x - skinFxD.y, skinFxD.x, skinFxD.z < 0.0 ? 1.0 - skU01 : skU01 );
		skHeat = clamp( ( skinFxC.x * ( 1.0 + skinFxC.y * ( skU01 - 0.5 ) * 1.4 ) + ( skNoise( vSkP * 40.0 ) - 0.5 ) * 0.18 * skinFxC.x ) * skHf, 0.0, 1.0 );
		diffuseColor.rgb *= 1.0 - 0.55 * smoothstep( 0.15, 0.7, skHeat );
	}
`;
const FRAG_METAL = /* glsl */`
#include <metalnessmap_fragment>
	roughnessFactor = mix( skinRough.x, skinRough.y, skD.r );
	metalnessFactor = mix( skinMetal.x, skinMetal.y, skD.r );
`;
const FRAG_EMIT = /* glsl */`
#include <emissivemap_fragment>
	{
		float skd = length( vSkW - skinOrigin.xyz ) * skinOrigin.w;
		float pA = mix( skinGlowK.x, skinGlowK.y, 0.5 + 0.5 * sin( skinTime * skinPulse.x - skd * skinPulse.y ) );
		float pB = mix( skinGlowK.z, skinGlowK.w, 0.5 + 0.5 * sin( skinTime * skinPulse.z - skd * skinPulse.w ) );
		if ( skinFlick.x > 0.0 ) pA *= mix( 1.0, skFlick( skinFlick.y, 0.0, skd ), skinFlick.x );
		if ( skinFlick.z > 0.0 ) pB *= mix( 1.0, skFlick( skinFlick.w, 7.3, skd ), skinFlick.z );
		float run = skinFx.y * pow( 0.5 + 0.5 * sin( ( skd * skinRun.x - skinTime * skinRun.y ) * 6.2832 ), skinRun.z );
		float sweep = skinFx.x > -0.5 ? exp( -pow( ( skd - skinFx.x ) * 6.0, 2.0 ) ) * skinFx.w : 0.0;
		vec3 gAB = ( skinGlowA + skinGlowB ) * 0.5;
		totalEmissiveRadiance += skinGlowA * skD.g * ( pA + run ) + skinGlowB * skD.b * ( pB + run );
		totalEmissiveRadiance += gAB * ( sweep * ( 0.35 + 2.0 * ( skD.g + skD.b ) ) + skinFx.z * ( 0.25 + skD.g + skD.b ) );
		float skRim = pow( 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 ), 3.0 );
		totalEmissiveRadiance += skinEdge.rgb * ( skinEdge.a * skRim );
		totalEmissiveRadiance += skSpE + skinDisC * skDisE;
		if ( skinFxC.x > 0.0 ) totalEmissiveRadiance += skHeatRamp( skHeat ) * ( 0.6 + 2.8 * skHeat );
		if ( skinSheen.x > 0.0 ) { // iridescent sheen: hue shifts with the viewing angle (soft rainbow at glancing faces)
			float skFr = 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 );
			vec3 skRb = 0.5 + 0.5 * cos( 6.2832 * ( skFr * skinSheen.y + skd * skinSheen.w + skinTime * skinSheen.z + vec3( 0.0, 0.33, 0.67 ) ) );
			skRb = mix( vec3( dot( skRb, vec3( 0.333 ) ) ), skRb, skinSheen2.x );
#ifdef SKIN_TP
			skRb *= step( vSkPart, 0.5 );
#endif
			totalEmissiveRadiance += skinSheen.x * skRb * pow( skFr, skinSheen2.y );
		}
		if ( skinFxC.z > -0.5 ) {
			float dd = abs( skU01 - skinFxC.z );
			totalEmissiveRadiance += skinScanC * ( ( 1.0 - smoothstep( skinFxC.w * 0.55, skinFxC.w, dd ) ) * 0.5 + exp( -pow( dd / max( 0.004, skinFxC.w * 0.16 ), 2.0 ) ) * 1.6 );
		}
		if ( skinFxB.w > 0.0 ) {
			float skSl = floor( skU * 14.0 ) + floor( skinTime * 22.0 ) * 13.0, skH = fract( sin( skSl * 91.345 ) * 47453.5453 );
			totalEmissiveRadiance += step( 1.0 - skinFxB.w * 0.5, skH ) * mix( vec3( 0.0, 0.9, 1.0 ), vec3( 1.0, 0.1, 0.8 ), step( 0.5, fract( skH * 7.0 ) ) ) * skinFxB.w * 1.5;
		}
	}
`;

function patch(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${VERT_HEAD}`)
    .replace('#include <project_vertex>', `#include <project_vertex>\n${VERT_BODY}`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${FRAG_HEAD}`)
    .replace('#include <color_fragment>', FRAG_COLOR)
    .replace('#include <metalnessmap_fragment>', FRAG_METAL)
    .replace('#include <emissivemap_fragment>', FRAG_EMIT);
}

const _c = new THREE.Color();
const lin = (hex, k = 1) => (_c.set(hex ?? '#000000'), new THREE.Vector3(_c.r * k, _c.g * k, _c.b * k));

/** per-weapon uniforms every layer material of that weapon shares (updated once a frame by the skin system) */
export function createSharedUniforms() {
  return {
    skinTime: { value: 0 }, skinOrigin: { value: new THREE.Vector4(0, 0, 0, 0) }, skinFx: { value: new THREE.Vector4(-1, 0, 0, 1) },
    skinRun: { value: new THREE.Vector4(2.5, 1.6, 6, 0) },
    ...neutralFx(),
  };
}
/** the engine-extension uniforms at rest (dissolve / heat / scan / glitch off) */
export function neutralFx() {
  return {
    skinAxis: { value: new THREE.Vector4(0, 0, 0, -0.5) },
    skinFxA: { value: new THREE.Vector4(0, 0.08, 0, 60) },
    skinFxB: { value: new THREE.Vector4(0, 0.35, 1, 0) },
    skinFxC: { value: new THREE.Vector4(0, 0, -1, 0.1) },
    skinFxD: { value: new THREE.Vector4(1, 0, 1, 0) },
    skinDisC: { value: new THREE.Vector3(0, 0, 0) },
    skinScanC: { value: new THREE.Vector3(0, 0, 0) },
  };
}
/** set the shared extension uniforms of one weapon back to rest */
export function resetFx(U) {
  U.skinFxA.value.set(0, 0.08, 0, 60); U.skinFxB.value.set(0, 0.35, U.skinFxB.value.z, 0); U.skinFxC.value.set(0, 0, -1, 0.1); U.skinFxD.value.set(1, 0, 1, 0);
  U.skinDisC.value.set(0, 0, 0); U.skinScanC.value.set(0, 0, 0);
}

/**
 * layer: { map: Texture, data: Texture, scale (tiles / m), tint, rough [a, b], metal [a, b], edge ['#hex', k],
 *          glow: { a, b, ka (intensity), kb, pulse: [speedA, waveA, speedB, waveB], k: [minA, maxA, minB, maxB],
 *                  flicker: [amountA, rateA, amountB, rateB] },
 *          space: { depth (m), mix, glow, stars (cells / m), starK, starSize, twinkle, layers, star: '#hex' },
 *          flow: [x, y, z] (m / s) | { v: [x, y, z], masks: true },
 *          sheen: { k (strength), scale (hue cycles over the fresnel term), drift (hue / s), pos (hue along the weapon),
 *                   sat (0..1), power (fresnel exponent, default 1.5) } }
 * (space / flow lengths are given at knife scale in metres and converted to texture tiles here, so the rifle (coarser
 * tiles) and the turntable copies keep the same look relative to the pattern)
 * base: the material it replaces (flatShading / side are copied). variant: 'vm' | 'tp'. tp: { p1, p2 } flat colours.
 */
export function createSkinMaterial(layer, shared, { base = null, variant = 'vm', tp = null, name = '' } = {}) {
  const gl = layer.glow || null, sp = layer.space || null, fl = layer.flow || null, sh = layer.sheen || null;
  const scale = layer.scale ?? 8, bs = layer.baseScale ?? scale; // tiles / m on this mesh; the theme's own scale (knife metres -> tiles)
  const flowV = Array.isArray(fl) ? fl : fl?.v || [0, 0, 0];
  const m = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.5, metalness: 0,
    flatShading: base ? !!base.flatShading : variant === 'tp',
    side: base?.side ?? THREE.FrontSide,
    vertexColors: variant === 'tp',
  });
  m.name = `finish:${name}`; // never "skin…": the airdrop gold filter skips materials named skin / glove / sleeve / arm
  m.defines = { REAL_SATK: '1.0', REAL_SATM: '1.01', ...(variant === 'tp' ? { SKIN_TP: '' } : {}) };
  const U = {
    skinMap: { value: layer.map }, skinData: { value: layer.data },
    skinScale: { value: scale },
    skinTint: { value: lin(layer.tint || '#ffffff') },
    skinRough: { value: new THREE.Vector2(...(layer.rough || [0.5, 0.5])) },
    skinMetal: { value: new THREE.Vector2(...(layer.metal || [0, 0])) },
    skinEdge: { value: new THREE.Vector4(...lin(layer.edge?.[0] || '#ffffff').toArray(), layer.edge?.[1] ?? 0) },
    skinGlowA: { value: lin(gl?.a, gl?.ka ?? 1) }, skinGlowB: { value: lin(gl?.b, gl?.kb ?? 1) },
    skinPulse: { value: new THREE.Vector4(...(gl?.pulse || [1.5, 0, 1.5, 0])) },
    skinGlowK: { value: new THREE.Vector4(...(gl?.k || [1, 1, 1, 1])) },
    skinFlick: { value: new THREE.Vector4(...(gl?.flicker || [0, 0, 0, 0])) },
    skinSpace: { value: new THREE.Vector4(sp ? (sp.depth ?? 0) * bs : 0, sp?.mix ?? 0.85, sp?.glow ?? 0.3, sp ? (sp.stars ?? 0) / bs : 0) },
    skinSpace2: { value: new THREE.Vector4(sp?.starK ?? 2.5, sp?.starSize ?? 0.12, sp?.twinkle ?? 2.5, sp?.layers ?? 3) },
    skinSpaceC: { value: lin(sp?.star || '#ffffff') },
    skinFlow: { value: new THREE.Vector4(flowV[0] * bs, flowV[1] * bs, flowV[2] * bs, fl?.masks ? 1 : 0) },
    skinSheen: { value: new THREE.Vector4(sh ? sh.k ?? 0.6 : 0, sh?.scale ?? 2.5, sh?.drift ?? 0.15, sh?.pos ?? 0.8) },
    skinSheen2: { value: new THREE.Vector4(sh?.sat ?? 0.55, sh?.power ?? 1.5, 0, 0) },
    skinTP1: { value: lin(tp?.p1 || '#333333') }, skinTP2: { value: lin(tp?.p2 || '#777777') },
    ...shared,
  };
  m.userData.skinUniforms = U;
  m.onBeforeCompile = (shader) => { Object.assign(shader.uniforms, U); patch(shader); };
  m.customProgramCacheKey = () => `neu-skin-${variant}`;
  return m;
}
