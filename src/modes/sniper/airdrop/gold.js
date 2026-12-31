// 狙击对局 Sniper Duel — 空投 Airdrop: generic temporary material swap (the gold / glowing airdrop weapon look).
//
// swapMaterials(root, mat, { filter }) walks ANY Object3D (procedural meshes today, a skinned GLB viewmodel later),
// remembers every mesh's own material(s) in mesh.userData[KEY] and puts `mat` (or mat(original, mesh)) in its place;
// restoreMaterials(root) puts the remembered ones back. Swapping twice keeps the first original, so it is safe to call
// every frame. Multi-material meshes are handled (one replacement per slot). Nothing here creates or disposes GPU
// objects: the caller owns `mat`.
import * as THREE from 'three';

export const KEY = 'adOrigMaterial';

/** replace the materials of every mesh under root (filter(mesh) -> false skips it). Returns the number of meshes. */
export function swapMaterials(root, mat, { filter = null, key = KEY } = {}) {
  if (!root) return 0;
  let n = 0;
  root.traverse((o) => {
    if (!o.isMesh || (filter && !filter(o))) return;
    if (!(key in o.userData)) o.userData[key] = o.material;
    const orig = o.userData[key];
    const pick = (m) => (typeof mat === 'function' ? mat(m, o) : mat);
    o.material = Array.isArray(orig) ? orig.map(pick) : pick(orig);
    n++;
  });
  return n;
}

/** put back the remembered materials under root. Returns the number of meshes restored. */
export function restoreMaterials(root, { key = KEY } = {}) {
  if (!root) return 0;
  let n = 0;
  root.traverse((o) => {
    if (!o.userData || !(key in o.userData)) return;
    o.material = o.userData[key];
    delete o.userData[key];
    n++;
  });
  return n;
}

/** how many meshes under root currently wear a swapped material */
export function swappedCount(root, { key = KEY } = {}) {
  let n = 0;
  root?.traverse((o) => { if (o.userData && key in o.userData) n++; });
  return n;
}

/** default filter for a held-weapon subtree (viewmodel.weaponRoot(): the weapon plus the hand / arm that holds it):
 *  the weapon's own meshes turn gold; hands, gloves, sleeves, the skinned arm and additive / transparent effects
 *  (muzzle flash) keep their look. Material names follow the viewmodel's naming (glove, sleeve, cuff, skin). */
export function weaponOnly(o) {
  if (o.isSkinnedMesh && /arm|hand|glove|sleeve/i.test(o.name || '')) return false;
  if (/^(arm|hand|glove|sleeve)/i.test(o.name || '')) return false;
  const ms = [].concat(o.userData[KEY] ?? o.material);
  for (const m of ms) {
    if (!m) continue;
    if (m.transparent || m.blending === THREE.AdditiveBlending) return false;
    if (/^(glove|sleeve|cuff|skin|arm)/i.test(m.name || '')) return false;
  }
  return true;
}
