// 狙击对局 Sniper Duel — 皮肤 Skins: the skin material (MeshStandardMaterial + onBeforeCompile).
//
// Works on ANY mesh, UVs or not: the finish texture is mapped triplanar in object space (un-skinned `position` /
// `normal`, scaled to world units by the mesh's world scale), so it sticks to the part while it animates.
//   skinMap   albedo (sRGB), x tint
//   skinData  R wear / spec mask -> roughness / metalness ranges, G + B two glow masks (emissive, animated)
// Animated emissive (B / A tiers): glow A / B pulse with a time uniform, optionally as a wave travelling from the grip
// (skinOrigin: world grip point, w = 1 / weapon length); skinFx = (sweep position 0..1 along the weapon or -1,
// run-band amplitude, whole-weapon flash, -). A fresnel rim (skinEdge) gives satin / polished edges.
// All skin materials of one variant share ONE compiled program (constant customProgramCacheKey; per-material values
// live in uniforms), so switching skins never compiles: index.js compiles the variants at mode entry.
// Variants: 'vm' (viewmodel, no vertex colours) and 'tp' (third-person weapons: merged vertex-coloured geometry with a
// `skinPart` attribute 0 primary (textured) / 1 secondary / 2 accent / 3 keep the vertex colour).
import * as THREE from 'three';

const VERT_HEAD = /* glsl */`
varying vec3 vSkP;
varying vec3 vSkN;
varying vec3 vSkW;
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
uniform vec4 skinOrigin;
uniform float skinTime;
varying vec3 vSkP;
varying vec3 vSkN;
varying vec3 vSkW;
#ifdef SKIN_TP
uniform vec3 skinTP1;
uniform vec3 skinTP2;
varying float vSkPart;
#endif
vec4 skTri( sampler2D t, vec3 p, vec3 w ) { return texture2D( t, p.yz ) * w.x + texture2D( t, p.zx ) * w.y + texture2D( t, p.xy ) * w.z; }
`;
const FRAG_COLOR = /* glsl */`
	vec3 skWt = pow( abs( normalize( vSkN + vec3( 1e-5 ) ) ), vec3( 4.0 ) ); skWt /= dot( skWt, vec3( 1.0 ) );
	vec3 skP = vSkP * skinScale;
	vec4 skA = skTri( skinMap, skP, skWt );
	vec4 skD = skTri( skinData, skP, skWt );
#ifdef SKIN_TP
	diffuseColor.rgb = vSkPart < 0.5 ? skA.rgb * skinTint : ( vSkPart < 1.5 ? skinTP1 : ( vSkPart < 2.5 ? skinTP2 : vColor.rgb ) );
	skD.gb *= step( vSkPart, 0.5 );
	skD.r = vSkPart < 0.5 ? skD.r : 0.5;
#else
	diffuseColor.rgb = skA.rgb * skinTint;
#endif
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
		float run = skinFx.y * pow( 0.5 + 0.5 * sin( ( skd * 2.5 - skinTime * 1.6 ) * 6.2832 ), 6.0 );
		float sweep = skinFx.x > -0.5 ? exp( -pow( ( skd - skinFx.x ) * 6.0, 2.0 ) ) : 0.0;
		vec3 gAB = ( skinGlowA + skinGlowB ) * 0.5;
		totalEmissiveRadiance += skinGlowA * skD.g * ( pA + run ) + skinGlowB * skD.b * ( pB + run );
		totalEmissiveRadiance += gAB * ( sweep * ( 0.35 + 2.0 * ( skD.g + skD.b ) ) + skinFx.z * ( 0.25 + skD.g + skD.b ) );
		float skRim = pow( 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 ), 3.0 );
		totalEmissiveRadiance += skinEdge.rgb * ( skinEdge.a * skRim );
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
  return { skinTime: { value: 0 }, skinOrigin: { value: new THREE.Vector4(0, 0, 0, 0) }, skinFx: { value: new THREE.Vector4(-1, 0, 0, 0) } };
}

/**
 * layer: { map: Texture, data: Texture, scale (tiles / m), tint, rough [a, b], metal [a, b], edge ['#hex', k],
 *          glow: { a, b, ka (intensity), kb, pulse: [speedA, waveA, speedB, waveB], k: [minA, maxA, minB, maxB] } }
 * base: the material it replaces (flatShading / side are copied). variant: 'vm' | 'tp'. tp: { p1, p2 } flat colours.
 */
export function createSkinMaterial(layer, shared, { base = null, variant = 'vm', tp = null, name = '' } = {}) {
  const gl = layer.glow || null;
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
    skinScale: { value: layer.scale ?? 8 },
    skinTint: { value: lin(layer.tint || '#ffffff') },
    skinRough: { value: new THREE.Vector2(...(layer.rough || [0.5, 0.5])) },
    skinMetal: { value: new THREE.Vector2(...(layer.metal || [0, 0])) },
    skinEdge: { value: new THREE.Vector4(...lin(layer.edge?.[0] || '#ffffff').toArray(), layer.edge?.[1] ?? 0) },
    skinGlowA: { value: lin(gl?.a, gl?.ka ?? 1) }, skinGlowB: { value: lin(gl?.b, gl?.kb ?? 1) },
    skinPulse: { value: new THREE.Vector4(...(gl?.pulse || [1.5, 0, 1.5, 0])) },
    skinGlowK: { value: new THREE.Vector4(...(gl?.k || [1, 1, 1, 1])) },
    skinTP1: { value: lin(tp?.p1 || '#333333') }, skinTP2: { value: lin(tp?.p2 || '#777777') },
    ...shared,
  };
  m.userData.skinUniforms = U;
  m.onBeforeCompile = (shader) => { Object.assign(shader.uniforms, U); patch(shader); };
  m.customProgramCacheKey = () => `neu-skin-${variant}`;
  return m;
}
