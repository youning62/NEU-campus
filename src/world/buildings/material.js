// Facade material: MeshStandardMaterial + atlas tiling shader.
// Per-vertex attributes: uv (tile units, repeated with fract), aTile (atlas tile index), aTint (linear RGB wall
// colour, applied where mask.G), aSeed (per-building random, used for lit-window hashing).
import * as THREE from 'three';

export function createFacadeMaterial(atlas) {
  const uniforms = {
    uTiles: { value: atlas.tiles },
    uMask: { value: atlas.mask },
    uNight: { value: 0 },
  };
  const mat = new THREE.MeshStandardMaterial({ map: atlas.map, roughness: 0.88, metalness: 0.0 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute float aTile; attribute vec3 aTint; attribute float aSeed;
uniform vec4 uTiles[${atlas.tiles.length}];
flat varying vec4 vTile; varying vec3 vTint; flat varying float vSeed;`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>
vTile = uTiles[int(aTile + 0.5)]; vTint = aTint; vSeed = aSeed;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uMask; uniform float uNight;
flat varying vec4 vTile; varying vec3 vTint; flat varying float vSeed;
float bHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`)
      .replace('void main() {', 'void main() {\n float gGlass = 0.0; float gShop = 0.0; float gLit = 0.0; float gH = 0.0;')
      .replace('#include <map_fragment>', `
{
  vec2 tc = vMapUv; vec2 cell = floor(tc); vec2 f = tc - cell;
  vec2 auv = vTile.xy + f * vTile.zw;
  vec2 gx = dFdx(tc) * vTile.zw, gy = dFdy(tc) * vTile.zw;
  vec4 texel = textureGrad(map, auv, gx, gy);
  vec4 msk = textureGrad(uMask, auv, gx, gy);
  float sq = floor(vSeed * 997.0 + 0.5);
  vec2 cs = cell + vec2(sq * 0.37, sq * 0.91);
  gH = bHash(cs);
  float h2 = bHash(cs + 17.17);
  vec3 col = texel.rgb * mix(vec3(1.0), vTint, msk.g);
  col *= mix(1.0, 0.7 + 0.6 * gH, msk.r);            // per-window variation (blinds, curtains)
  col *= mix(1.0, 0.35, msk.r * uNight);              // glass darker at night
  diffuseColor.rgb *= col;
  gGlass = msk.r; gShop = msk.b;
  float p = mix(0.34, 0.6, msk.b) * (0.6 + 0.8 * fract(sq * 0.0713));
  gLit = step(h2, p);
}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.18, gGlass);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  vec3 V = normalize(vViewPosition);
  vec3 Rv = reflect(-V, normal);
  vec3 Rw = (vec4(Rv, 0.0) * viewMatrix).xyz;
  float fres = 0.3 + 0.7 * pow(1.0 - clamp(dot(V, normal), 0.0, 1.0), 3.0);
  vec3 skyC = mix(vec3(0.62, 0.72, 0.85), vec3(0.32, 0.5, 0.78), clamp(Rw.y * 1.6, 0.0, 1.0));
  vec3 refl = mix(vec3(0.30, 0.31, 0.30), skyC, smoothstep(-0.08, 0.1, Rw.y));
  totalEmissiveRadiance += gGlass * refl * fres * (1.0 - uNight) * mix(0.3, 0.12, gShop);
  vec3 warm = mix(vec3(1.0, 0.72, 0.42), vec3(0.85, 0.9, 1.0), step(0.82, gH));
  totalEmissiveRadiance += gGlass * gLit * uNight * warm * (0.7 + 0.9 * gH) * mix(1.25, 0.4, gShop);
}`);
  };
  mat.customProgramCacheKey = () => 'nebFacade1';
  mat.userData.uniforms = uniforms;
  return mat;
}
