// Texture sharing (perf pass, memory; ?perftex=0 or ?perfpass=0 = off).
// Byte-identical images embedded in different GLBs (the same sign atlas in four east-side buildings, the same
// brick in the north rows, shared tree-kit atlases...) become one three.js Source, so the decoded image
// (ImageBitmap, CPU) and its GPU texture exist once instead of once per GLB. Pixels and sampling are unchanged:
// every Texture object stays and keeps its own wrap, filter, colour space, flip and UV transform (three keeps one GPU
// texture per Source and sampling setup, and uploads a Source once).
//   addGLB -> recordGLBSources(gltf, bytes): right after parsing, remember each embedded image's bytes (a view into
//             the module's GLB bytes: no copy) under its Source.
//   main.js -> shareTextures(ctx): once, after every module is built and before the first frame (nothing is on the
//             GPU yet; a texture that already is is left alone).
// Skipped (keep their own images): Snell modules, pit copies, ground, and every texture used by a mesh within 2 m of
// zone X (perfZones.js); a Source used by any skipped texture is never shared either way.
import { perfOn, touchesX, snellModule } from './perfZones.js';

const REC = new WeakMap(); // Source -> { u8, key }

function sampleHash(u8) { // FNV-1a over the ends and 64 spread blocks; equality is always confirmed byte by byte
  let h = 0x811c9dc5 ^ u8.length;
  const mix = (a, b) => { for (let i = a; i < b; i++) h = Math.imul(h ^ u8[i], 0x01000193); };
  const n = u8.length;
  if (n <= 8192) mix(0, n);
  else { mix(0, 512); mix(n - 512, n); const step = Math.floor((n - 1024) / 64); for (let k = 0; k < 64; k++) { const a = 512 + k * step; mix(a, a + 64); } }
  return (h >>> 0).toString(36);
}
function same(a, b) {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/** addGLB hook: remember the bytes of every embedded image (by Source). Never throws. */
export function recordGLBSources(gltf, bytes) {
  try {
    const parser = gltf && gltf.parser, json = parser && parser.json;
    if (!json || !json.images || !json.images.length || !bytes || !bytes.buffer) return;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (bytes.byteLength < 28 || dv.getUint32(0, true) !== 0x46546c67) return; // 'glTF'
    const binStart = 20 + dv.getUint32(12, true) + 8; // header 12 + JSON chunk (8 + len) + BIN chunk header 8
    for (const [obj, ref] of parser.associations) {
      if (!obj || !obj.isTexture || !ref || ref.textures === undefined) continue;
      const src = obj.source;
      if (!src || REC.has(src)) continue;
      const td = json.textures && json.textures[ref.textures];
      if (!td || td.source === undefined) continue; // KTX2 / WebP extension sources: not handled
      const im = json.images[td.source];
      if (!im || im.bufferView === undefined) continue;
      const bv = json.bufferViews[im.bufferView];
      if (!bv || (bv.buffer || 0) !== 0) continue;
      const off = binStart + (bv.byteOffset || 0), len = bv.byteLength;
      if (off + len > bytes.byteLength) continue;
      const u8 = bytes.subarray(off, off + len);
      REC.set(src, { u8, key: len + ':' + sampleHash(u8) });
    }
  } catch (e) { /* sharing is optional; loading must never fail because of it */ }
}

const isBitmap = (d) => !!d && ((typeof ImageBitmap !== 'undefined' && d instanceof ImageBitmap) || (typeof HTMLImageElement !== 'undefined' && d instanceof HTMLImageElement));

/** Share identical GLB images across the scene. Returns stats (or null when off). */
export function shareTextures(ctx) {
  if (!perfOn('perftex')) return null;
  const { THREE, scene, renderer: R } = ctx;
  const t0 = performance.now();
  scene.updateMatrixWorld();
  const use = new Map(); // Texture -> eligible (every mesh using it is eligible)
  const sph = new THREE.Sphere();
  for (const top of scene.children) {
    const mod = (top.userData && top.userData.module) || '';
    const topSkip = snellModule(mod) || !!(top.userData && top.userData.pit) || /^pit_/i.test(top.name || '');
    top.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      let ok = !topSkip && !o.userData.pit && !/^pit_/i.test(o.name || '');
      if (ok) {
        const g = o.geometry;
        if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); sph.copy(o.boundingSphere); }
        else { if (!g.boundingSphere) g.computeBoundingSphere(); sph.copy(g.boundingSphere); }
        sph.applyMatrix4(o.matrixWorld);
        if (!(sph.radius >= 0) || touchesX(sph.center.x, sph.center.z, sph.radius)) ok = false;
      }
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m) continue;
        for (const k in m) {
          const t = m[k];
          if (!t || t.isTexture !== true || !REC.has(t.source)) continue;
          const prev = use.get(t);
          use.set(t, prev === undefined ? ok : prev && ok);
        }
      }
    });
  }
  const pinned = new Set(); // Sources of skipped textures: never shared in either direction
  for (const [t, ok] of use) if (!ok) pinned.add(t.source);
  const canon = new Map(); // key -> [{ src, u8 }]
  const st = { textures: use.size, shared: 0, sources: 0, px: 0, vramMB: 0, cpuMB: 0, pinned: pinned.size, uploaded: 0, ms: 0 };
  const gone = new Set();
  for (const [t, ok] of use) {
    const src = t.source;
    if (!ok || pinned.has(src) || !isBitmap(src.data)) continue;
    if (R && R.properties && R.properties.has(t) && R.properties.get(t).__webglTexture) { st.uploaded++; continue; } // already on the GPU
    const r = REC.get(src);
    let list = canon.get(r.key);
    if (!list) canon.set(r.key, (list = []));
    let hit = null;
    for (const c of list) if (c.src === src || (c.w === src.data.width && c.h === src.data.height && same(c.u8, r.u8))) { hit = c; break; }
    if (!hit) { list.push({ src, u8: r.u8, w: src.data.width, h: src.data.height }); continue; }
    if (hit.src === src) continue;
    t.source = hit.src; st.shared++;
    if (!gone.has(src)) { gone.add(src); const px = src.data.width * src.data.height; st.px += px; }
  }
  st.sources = gone.size;
  st.vramMB = +((st.px * 4 * 4) / 3 / 1048576).toFixed(1); // RGBA8 + mips
  st.cpuMB = +((st.px * 4) / 1048576).toFixed(1);         // decoded ImageBitmap (freed once the old Source is collected)
  st.ms = Math.round(performance.now() - t0);
  return st;
}
