// Shared materials (MeshStandardMaterial everywhere). Leaf cards use a "crown normal" per instance (aCrownN) so a crown is
// lit like a soft volume instead of a pile of flat quads; back faces are NOT flipped (no dark undersides on cards).
import * as THREE from 'three';
import { getTextures } from './textures.js';

const NOFLIP = THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '');

function patchCrown(mat, mix) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uCrownMix = { value: mix };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aCrownN;\nuniform float uCrownMix;')
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n  transformedNormal = normalize(mix(normalize(transformedNormal), normalize(normalMatrix * aCrownN), uCrownMix));');
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', NOFLIP);
  };
  mat.customProgramCacheKey = () => 'crown' + mix;
}
function patchNoFlip(mat) {
  mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', NOFLIP); };
  mat.customProgramCacheKey = () => 'noflip';
}

let M = null;
export function getMaterials() {
  if (M) return M;
  const T = getTextures();
  const card = (map, rough = 0.78, mix = 0.72) => {
    const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: rough, metalness: 0, envMapIntensity: 0.8 });
    patchCrown(m, mix);
    return m;
  };
  const bark = (hex) => new THREE.MeshStandardMaterial({ color: hex, map: T.bark, bumpMap: T.barkBump, bumpScale: 2.5, roughness: 0.95, metalness: 0 });
  const blade = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85, metalness: 0 });
  patchNoFlip(blade);
  const flower = new THREE.MeshStandardMaterial({ map: T.flower, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6, metalness: 0 });
  patchNoFlip(flower);
  M = {
    cards: { oak: card(T.oak), maple: card(T.maple), shrub: card(T.shrub, 0.8, 0.8), needle: card(T.needle, 0.85, 0.65) },
    bark: { oak: bark(0x6a5d52), maple: bark(0x7a7068), pine: bark(0x7a5440), stem: bark(0x5c4c3e) },
    blade, flower,
    mulch: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }),
    core: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }),
    ground: new THREE.MeshStandardMaterial({ map: T.ground, roughness: 1, metalness: 0 }),
  };
  return M;
}
