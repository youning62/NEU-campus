// Snell lead tool: game build that embeds a PARTIAL Snell GLB (from a SNELL_ZONES run) instead of the shared one.
//   SNELL_ZONES=f3 python3 -I assets/blender/interiors/snell-library.py          -> .agent/snell-library-f3/partial.glb.js
//   node research/interiors/snell-library/tools/build-partial.mjs --glb=.agent/snell-library-f3/partial.glb.js \
//        --out=.agent/snell-library-f3/game [--only=ground,buildings,snell-library]
// Same bundle as tools/build.mjs (same --only stubbing), plus one redirect: src/world/interiors/_glb/snell-library.glb.js -> --glb.
// The shared repo files are never touched, so this is safe while other agents build. Use only for single-floor checks (top-down overlays).
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1];
const out = arg('out'), glb = arg('glb');
if (!out || !glb) { console.error('usage: build-partial.mjs --glb=<partial.glb.js> --out=<dir> [--only=...]'); process.exit(1); }
const only = arg('only') ? arg('only').split(',') : null;
fs.mkdirSync(out, { recursive: true });
execFileSync(process.execPath, ['tools/gen-registry.mjs'], { stdio: 'inherit' });
const LEGACY = ['ground', 'buildings', 'skyline', 'greenline', 'shops', 'streetscape', 'life', 'landmarks/campusCore', 'landmarks/campusSouth', 'landmarks/campusNorth'];
const isEntry = (rel) => LEGACY.includes(rel.replace(/\.js$/, '')) || ((/^b\/[^/]+\/[^/_][^/]*\.js$/.test(rel) || /^shopblocks\/[^/_][^/]*\.js$/.test(rel)));
const target = path.resolve('src/world/interiors/_glb/snell-library.glb.js');
const plugin = {
  name: 'snell-partial',
  setup(b) {
    b.onLoad({ filter: /src[\\/]world[\\/].*\.js$/ }, (a) => {
      if (path.resolve(a.path) === target) return { contents: fs.readFileSync(path.resolve(glb), 'utf8'), loader: 'js' };
      if (!only) return null;
      const rel = path.relative(path.resolve('src/world'), a.path).replace(/\\/g, '/');
      if (!isEntry(rel)) return null;
      const name = path.basename(rel, '.js');
      const region = rel.startsWith('b/') ? rel.split('/')[1] : null;
      if (only.includes(name) || (region && only.includes('region:' + region)) || (rel.startsWith('shopblocks/') && only.includes('shopblocks')) || (rel.startsWith('b/') && only.includes('allb'))) return null;
      return { contents: 'export const replaces = []; export async function build() {}', loader: 'js' };
    });
  },
};
await esbuild.build({ entryPoints: ['src/main.js'], bundle: true, outfile: `${out}/game.js`, format: 'iife', sourcemap: true, loader: { '.json': 'json', '.glb': 'binary' }, logLevel: 'warning', plugins: [plugin] });
fs.copyFileSync('src/style.css', `${out}/style.css`);
fs.writeFileSync(`${out}/dev.html`, fs.readFileSync('index.html', 'utf8').replace('src/style.css', 'style.css').replace('dist/game.js', 'game.js'));
console.log('built ->', out, 'with Snell GLB', glb, only ? `(only: ${only.join(',')})` : '');
