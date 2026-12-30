// Mother Church: embed the baked night floodlight map (tools/blender/mother_church_night.py) into the GLB as the
// emissive texture (TEXCOORD_2 = lightmap atlas) of the stone / roof / bronze materials. emissiveFactor stays black:
// csplaza.js drives the emission at night (warm colour x albedo x map).
//   node tools/blender/mother_church_night.mjs <in.glb> <night.png> [<out.glb>]
import fs from 'fs';
import { encodePNG } from './pbr/encode.mjs';
const [IN, PNG, OUT = IN] = process.argv.slice(2);
const MATS = /^mc-(limestone|granite|slate|bronze|roof)/;
const glb = fs.readFileSync(IN);
const jl = glb.readUInt32LE(12), J = JSON.parse(glb.toString('utf8', 20, 20 + jl));
const bin0 = glb.subarray(20 + jl + 8, 20 + jl + 8 + glb.readUInt32LE(20 + jl));
const bi = J.buffers.findIndex((b) => !b.uri && !(b.extensions && b.extensions.EXT_meshopt_compression));
const chunks = [bin0]; let len = bin0.length;
const addView = (bytes) => {
  const pad = (4 - (len % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); len += pad; }
  J.bufferViews.push({ buffer: bi, byteOffset: len, byteLength: bytes.length });
  chunks.push(Buffer.from(bytes)); len += bytes.length; return J.bufferViews.length - 1;
};
const ktx = await encodePNG(PNG, 'etc1s', true);
J.images.push({ bufferView: addView(ktx), mimeType: 'image/ktx2', name: 'night' });
J.samplers.push({ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 });
J.textures.push({ sampler: J.samplers.length - 1, extensions: { KHR_texture_basisu: { source: J.images.length - 1 } } });
const tex = J.textures.length - 1;
let n = 0;
for (const m of J.materials) if (MATS.test(m.name || '')) { m.emissiveTexture = { index: tex, texCoord: 2 }; n++; }
let bin = Buffer.concat(chunks); const bpad = (4 - (bin.length % 4)) % 4; if (bpad) bin = Buffer.concat([bin, Buffer.alloc(bpad)]);
J.buffers[bi].byteLength = bin.length;
let js = Buffer.from(JSON.stringify(J)); const jpad = (4 - (js.length % 4)) % 4; js = Buffer.concat([js, Buffer.alloc(jpad, 0x20)]);
const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
const jh = Buffer.alloc(8); jh.writeUInt32LE(js.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
const bh = Buffer.alloc(8); bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(OUT, Buffer.concat([head, jh, js, bh, bin]));
console.log(JSON.stringify({ out: OUT, bytes: fs.statSync(OUT).size, night: ktx.length, materials: n }));
