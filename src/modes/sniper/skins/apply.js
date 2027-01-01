// 狙击对局 Sniper Duel — 皮肤 Skins: putting skin materials on meshes without fighting temporary overrides.
//
// applySkin(meshes, resolve, held): every mesh remembers its own material once (userData.skinOrig) and gets
// resolve(mesh, original) (a material, an array for multi-group meshes, or null = the original). A mesh that wears a
// temporary override right now gets the new material in the override's "remembered" slot instead, so the override
// keeps winning while it is on and hands the SKIN back when it ends:
//   - airdrop gold on the rifle / third-person weapons: airdrop/gold.js keeps originals in userData.adOrigMaterial
//   - knife modules' own gold maps (rig-knife.js / butterflyKnife.js / butterfly/external-glb.js goldOrig): `held`
import { BufferAttribute } from 'three';
import { KEY as AD_KEY } from '../airdrop/gold.js';

const ORIG = 'skinOrig';

export function applySkin(meshes, resolve, held = null) {
  let n = 0;
  for (const m of meshes) {
    if (!m?.isMesh) continue;
    const ud = m.userData;
    if (!(ORIG in ud)) ud[ORIG] = held?.has(m) ? held.get(m) : AD_KEY in ud ? ud[AD_KEY] : m.material;
    const orig = ud[ORIG];
    const mat = (resolve && resolve(m, orig)) || orig;
    if (held?.has(m)) held.set(m, mat);
    else if (AD_KEY in ud) ud[AD_KEY] = mat;
    else m.material = mat;
    n++;
  }
  return n;
}

/** the material a mesh shows when no override is on (the skin, or its original) */
export const baseMaterial = (m) => m.userData?.[AD_KEY] ?? m.material;

/**
 * split a skinned mesh into material groups by its dominant bone (the owner's butterfly GLB is ONE skinned mesh with
 * one textured material): rules [[RegExp on the bone name, role], ...]. The index buffer is reordered once so each
 * role is one contiguous group (same triangles, same look with a single material). Returns the role per group index.
 */
export function boneGroups(mesh, rules) {
  if (mesh.userData.skinGroups) return mesh.userData.skinGroups;
  const g = mesh.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bones = mesh.skeleton?.bones || [];
  const roles = [...new Set(rules.map((r) => r[1]))];
  if (!si || !sw || !bones.length) return (mesh.userData.skinGroups = [roles[0]]);
  const roleOfBone = bones.map((b) => { const r = rules.find(([re]) => re.test(b.name)); return r ? roles.indexOf(r[1]) : 0; });
  const vr = new Uint8Array(si.count);
  for (let i = 0; i < si.count; i++) {
    let best = 0, bw = -1;
    for (let c = 0; c < 4; c++) { const w = sw.getComponent(i, c); if (w > bw) { bw = w; best = si.getComponent(i, c); } }
    vr[i] = roleOfBone[best] ?? 0;
  }
  const src = g.index ? g.index.array : Uint32Array.from({ length: g.attributes.position.count }, (_, i) => i);
  const tris = src.length / 3, buckets = roles.map(() => []);
  for (let t = 0; t < tris; t++) {
    const a = vr[src[t * 3]], b = vr[src[t * 3 + 1]], c = vr[src[t * 3 + 2]];
    buckets[a === b || a === c ? a : b === c ? b : a].push(t); // the majority of the three corners
  }
  const out = new src.constructor(src.length);
  let o = 0;
  g.clearGroups();
  buckets.forEach((list, r) => {
    const start = o;
    for (const t of list) { out[o++] = src[t * 3]; out[o++] = src[t * 3 + 1]; out[o++] = src[t * 3 + 2]; }
    if (o > start) g.addGroup(start, o - start, r);
  });
  g.setIndex(new BufferAttribute(out, 1));
  mesh.userData.skinGroups = roles;
  return roles;
}
