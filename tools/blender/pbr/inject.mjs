// Phase-2 materials, GLB side: gltfpack (float UVs so uv1/uv2 keep their metric / atlas values) + embed the baked AO
// and derived own-map normal / ORM as KTX2 (KHR_texture_basisu).
//   node tools/blender/pbr/inject.mjs <work dir> <out.glb> [--aoIntensity=1]
// <work dir> holds <slug>.raw.glb, pbr.json, ao_dn.png, own_*_{n,orm}.png (from apply.py + post.py).
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { encodePNG } from './encode.mjs';
const [W, OUT] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const R = JSON.parse(fs.readFileSync(path.join(W, 'pbr.json'), 'utf8'));
const raw = path.join(W, `${R.slug}.raw.glb`), packed = path.join(W, `${R.slug}.packed.glb`);
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');
execFileSync(path.join(repo, 'node_modules/.bin/gltfpack'), ['-i', raw, '-o', packed, '-cc', '-kn', '-km', '-ke', '-kv', '-vtf'], { stdio: 'inherit' });

// ---- GLB io
const glb = fs.readFileSync(packed);
const jl = glb.readUInt32LE(12), J = JSON.parse(glb.toString('utf8', 20, 20 + jl));
let bin = glb.subarray(20 + jl + 8, 20 + jl + 8 + glb.readUInt32LE(20 + jl));
const bi = J.buffers.findIndex((b) => !b.uri && !(b.extensions && b.extensions.EXT_meshopt_compression));
const chunks = [bin]; let len = bin.length;
const addView = (bytes) => {
  const pad = (4 - (len % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); len += pad; }
  J.bufferViews.push({ buffer: bi, byteOffset: len, byteLength: bytes.length });
  chunks.push(Buffer.from(bytes)); len += bytes.length; return J.bufferViews.length - 1;
};
J.images ||= []; J.textures ||= []; J.samplers ||= [];
const sampler = (wrap) => { J.samplers.push({ magFilter: 9729, minFilter: 9987, wrapS: wrap, wrapT: wrap }); return J.samplers.length - 1; };
const sClamp = sampler(33071), sRepeat = sampler(10497);
const stats = {};
const addTex = async (png, mode, s, key) => {
  const b = await encodePNG(png, mode, false);
  J.images.push({ bufferView: addView(b), mimeType: 'image/ktx2', name: key });
  J.textures.push({ sampler: s, extensions: { KHR_texture_basisu: { source: J.images.length - 1 } } });
  stats[key] = b.length; return J.textures.length - 1;
};

// ---- AO on every material (texCoord 2 = 'lm')
let aoTex = null;
if (fs.existsSync(path.join(W, 'ao_dn.png'))) aoTex = await addTex(path.join(W, 'ao_dn.png'), 'etc1s', sClamp, 'ao');
const aoI = +arg('aoIntensity', 0.8);
for (const m of J.materials || []) {
  // glass is skipped: its look is the env reflection, which AO would black out in deep reveals
  if (aoTex !== null && !/lamp|glass/i.test(m.name || '') && (!R.aoMaterials || R.aoMaterials.includes(m.name))) m.occlusionTexture = { index: aoTex, texCoord: 2, strength: aoI };
  const own = R.own && R.own[m.name];
  if (own && own.n) {
    // same KHR_texture_transform as the colour map, so the derived maps stay aligned with its joints
    const tt = m.pbrMetallicRoughness?.baseColorTexture?.extensions?.KHR_texture_transform;
    const withTT = (o) => (tt ? { ...o, extensions: { KHR_texture_transform: tt } } : o);
    m.normalTexture = withTT({ index: await addTex(path.join(W, own.n), 'uastc', sRepeat, `${m.name}:n`), texCoord: 0 });
    m.pbrMetallicRoughness ||= {};
    m.pbrMetallicRoughness.metallicRoughnessTexture = withTT({ index: await addTex(path.join(W, own.orm), 'etc1s', sRepeat, `${m.name}:orm`), texCoord: 0 });
    m.pbrMetallicRoughness.roughnessFactor = Math.min(1, (own.rough ?? 0.8) / 0.75);
    m.extras ||= {}; m.extras.neuRough0 = own.rough ?? 0.8;
  }
}
J.extensionsUsed = [...new Set([...(J.extensionsUsed || []), 'KHR_texture_basisu'])];
J.extensionsRequired = [...new Set([...(J.extensionsRequired || []), 'KHR_texture_basisu'])];
bin = Buffer.concat(chunks); const bpad = (4 - (bin.length % 4)) % 4; if (bpad) bin = Buffer.concat([bin, Buffer.alloc(bpad)]);
J.buffers[bi].byteLength = bin.length;
let js = Buffer.from(JSON.stringify(J)); const jpad = (4 - (js.length % 4)) % 4; js = Buffer.concat([js, Buffer.alloc(jpad, 0x20)]);
const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
const jh = Buffer.alloc(8); jh.writeUInt32LE(js.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
const bh = Buffer.alloc(8); bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, Buffer.concat([head, jh, js, bh, bin]));
fs.rmSync(packed);
const tex = Object.values(stats).reduce((a, b) => a + b, 0);
console.log(JSON.stringify({ out: OUT, bytes: fs.statSync(OUT).size, ktx2: tex, textures: stats }));
