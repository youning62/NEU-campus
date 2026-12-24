// PNG -> KTX2 (Basis Universal via the ktx2-encoder npm package, WASM; no native toktx/basisu needed).
//   node tools/blender/pbr/encode.mjs                       encode the shared library .agent/mat/lib -> assets/pbr/
//   node tools/blender/pbr/encode.mjs --lib=<dir> --out=<dir>
//   node tools/blender/pbr/encode.mjs --in=a.png --out=a.ktx2 --mode=uastc|etc1s [--srgb]   one image
// Modes: colour = ETC1S sRGB, ORM / AO = ETC1S linear, normal = UASTC (+zstd, normal-map preset).
import fs from 'fs';
import path from 'path';
import { encodeToKTX2 } from 'ktx2-encoder';
import { decodePNG } from './png.mjs';
const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const quiet = (f) => async (...a) => { const log = console.log; console.log = () => {}; try { return await f(...a); } finally { console.log = log; } };

export const encodePNG = quiet(async (pngPath, mode, srgb = false) => {
  const img = decodePNG(fs.readFileSync(pngPath));
  const opts = mode === 'uastc'
    ? { isUASTC: true, needSupercompression: true, isNormalMap: true, uastcLDRQualityLevel: 2, enableRDO: true, rdoQualityLevel: 1.0 }
    : { isUASTC: false, qualityLevel: 160, compressionLevel: 2, isSetKTX2SRGBTransferFunc: srgb, isPerceptual: srgb };
  return encodeToKTX2(new Uint8Array(1), { ...opts, generateMipmap: true, imageDecoder: async () => img });
});

if (import.meta.url === `file://${process.argv[1]}`) {
  if (arg('in')) {
    const b = await encodePNG(arg('in'), arg('mode', 'etc1s'), process.argv.includes('--srgb'));
    fs.writeFileSync(arg('out'), b); console.log('wrote', arg('out'), b.length);
  } else {
    const lib = arg('lib', '.agent/mat/lib'), out = arg('out', 'assets/pbr');
    fs.mkdirSync(out, { recursive: true });
    const L = JSON.parse(fs.readFileSync(path.join(lib, 'library.json'), 'utf8'));
    let total = 0;
    for (const [set, meta] of Object.entries(L)) {
      meta.bytes = {};
      for (const k of meta.maps) {
        const b = await encodePNG(path.join(lib, `${set}_${k}.png`), k === 'n' ? 'uastc' : 'etc1s', k === 'c');
        fs.writeFileSync(path.join(out, `${set}_${k}.ktx2`), b); meta.bytes[k] = b.length; total += b.length;
      }
      console.log(set, meta.bytes);
    }
    fs.writeFileSync(path.join(out, 'library.json'), JSON.stringify(L, null, 1) + '\n');
    console.log('total', total, 'bytes ->', out);
  }
}
