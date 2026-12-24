// GI lightmaps -> GLB: gltfpack (float UVs) + KTX2 (ETC1S sRGB) lightmaps listed in the root extras:
//   extras.neuGI = { scale, mode, keys: { full: [{ h, texture }], indirect: [...] } }
// usage: node tools/blender/pbr/inject_gi.mjs <work> <out.glb>     (work = bake_gi.py + post_gi.py output)
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
import { encodePNG } from './encode.mjs';
const [W, OUT] = process.argv.slice(2);
const G = JSON.parse(fs.readFileSync(path.join(W, 'gi.json'), 'utf8'));
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
const packed = path.join(W, 'gi.packed.glb');
execFileSync(path.join(repo, 'node_modules/.bin/gltfpack'), ['-i', path.join(W, 'gi.raw.glb'), '-o', packed, '-cc', '-kn', '-km', '-ke', '-kv', '-vtf'], { stdio: 'inherit' });
const glb = fs.readFileSync(packed); const jl = glb.readUInt32LE(12); const J = JSON.parse(glb.toString('utf8', 20, 20 + jl));
const bin0 = glb.subarray(20 + jl + 8, 20 + jl + 8 + glb.readUInt32LE(20 + jl));
const bi = J.buffers.findIndex((b) => !b.uri && !(b.extensions && b.extensions.EXT_meshopt_compression));
const chunks = [bin0]; let len = bin0.length;
J.images ||= []; J.textures ||= []; J.samplers ||= [];
J.samplers.push({ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }); const smp = J.samplers.length - 1;
const keys = {}; const sizes = {};
for (const name of G.maps) {
  const [, mode, h] = /^gi_(\w+)_([\d.]+)$/.exec(name);
  const b = await encodePNG(path.join(W, name + '.png'), 'etc1s', true);
  const pad = (4 - (len % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); len += pad; }
  J.bufferViews.push({ buffer: bi, byteOffset: len, byteLength: b.length }); chunks.push(Buffer.from(b)); len += b.length;
  J.images.push({ bufferView: J.bufferViews.length - 1, mimeType: 'image/ktx2', name });
  J.textures.push({ sampler: smp, extensions: { KHR_texture_basisu: { source: J.images.length - 1 } } });
  (keys[mode] ||= []).push({ h: +h, texture: J.textures.length - 1, mean: (G.means || {})[name] }); sizes[name] = b.length;
}
for (const k of Object.values(keys)) k.sort((a, b) => a.h - b.h);
J.extras = { ...(J.extras || {}), neuGI: { scale: G.scale, gain: G.gain || 1, mode: G.mode, keys } };
J.extensionsUsed = [...new Set([...(J.extensionsUsed || []), 'KHR_texture_basisu'])];
let bin = Buffer.concat(chunks); bin = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)]); J.buffers[bi].byteLength = bin.length;
let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
const h12 = Buffer.alloc(12); h12.writeUInt32LE(0x46546c67, 0); h12.writeUInt32LE(2, 4); h12.writeUInt32LE(28 + js.length + bin.length, 8);
const jh = Buffer.alloc(8); jh.writeUInt32LE(js.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
const bh = Buffer.alloc(8); bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4);
fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, Buffer.concat([h12, jh, js, bh, bin])); fs.rmSync(packed);
console.log(JSON.stringify({ out: OUT, bytes: fs.statSync(OUT).size, lightmaps: sizes }));
