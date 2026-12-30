// Merge an encoded library dir (encode.mjs --out=<dir>) into assets/pbr: copies <set>_*.ktx2 and merges library.json
//   node tools/blender/pbr/merge_library.mjs <encoded dir> [assets/pbr]
import fs from 'fs';
import path from 'path';
const [src, dst = 'assets/pbr'] = process.argv.slice(2);
const A = JSON.parse(fs.readFileSync(path.join(dst, 'library.json'), 'utf8'));
const B = JSON.parse(fs.readFileSync(path.join(src, 'library.json'), 'utf8'));
for (const [set, meta] of Object.entries(B)) {
  for (const k of meta.maps) fs.copyFileSync(path.join(src, `${set}_${k}.ktx2`), path.join(dst, `${set}_${k}.ktx2`));
  A[set] = meta; console.log('merged', set, meta.bytes);
}
fs.writeFileSync(path.join(dst, 'library.json'), JSON.stringify(A, null, 1) + '\n');
