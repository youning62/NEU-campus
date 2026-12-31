// Build: bundle src/main.js -> <out>/game.js + <out>/dev.html
//   node tools/build.mjs                      -> dist/
//   node tools/build.mjs --out=.agent/me      -> separate output dir (use one per agent!)
//   node tools/build.mjs --only=ground,greenline   -> other world modules replaced by empty stubs
//   node tools/build.mjs --single             -> also dist/index.html with everything inlined (minified)
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1];
const single = process.argv.includes('--single');
const out = arg('out') || 'dist';
const only = arg('only') ? arg('only').split(',') : null;
fs.mkdirSync(out, { recursive: true });
import { execFileSync } from 'child_process';
import { optionalAssets } from './optional-assets.mjs';
execFileSync(process.execPath, ['tools/gen-registry.mjs'], { stdio: 'inherit' });
// Module ENTRY files that --only may stub out. Helpers (anything else) are never stubbed.
const LEGACY = ['ground', 'buildings', 'skyline', 'greenline', 'shops', 'streetscape', 'life', 'landmarks/campusCore', 'landmarks/campusSouth', 'landmarks/campusNorth'];
const isEntry = (rel) => LEGACY.includes(rel.replace(/\.js$/, '')) || ((/^b\/[^/]+\/[^/_][^/]*\.js$/.test(rel) || /^shopblocks\/[^/_][^/]*\.js$/.test(rel)));
const stubPlugin = {
  name: 'stub-modules',
  setup(b) {
    if (!only) return;
    b.onLoad({ filter: /src[\\/]world[\\/].*\.js$/ }, (a) => {
      const rel = path.relative(path.resolve('src/world'), a.path).replace(/\\/g, '/');
      if (!isEntry(rel)) return null;
      const name = path.basename(rel, '.js');
      const region = rel.startsWith('b/') ? rel.split('/')[1] : null;
      if (only.includes(name) || (region && only.includes('region:' + region)) || (rel.startsWith('shopblocks/') && only.includes('shopblocks')) || (rel.startsWith('b/') && only.includes('allb'))) return null;
      return { contents: 'export const replaces = []; export const __stub = true; export async function build() {}', loader: 'js' };
    });
  },
};
await esbuild.build({ entryPoints: ['src/main.js'], bundle: true, outfile: `${out}/game.js`, format: 'iife', minify: single, sourcemap: !single, loader: { '.json': 'json', '.glb': 'binary', '.wav': 'binary', '.mp3': 'binary' }, logLevel: 'warning', plugins: [stubPlugin, optionalAssets] });
fs.copyFileSync('src/style.css', `${out}/style.css`);
const html = fs.readFileSync('index.html', 'utf8');
fs.writeFileSync(`${out}/dev.html`, html.replace('src/style.css', 'style.css').replace('dist/game.js', 'game.js'));
if (single) {
  const css = fs.readFileSync('src/style.css', 'utf8');
  const js = fs.readFileSync(`${out}/game.js`, 'utf8').replace(/<\/script/gi, '<\\/script');
  const page = html.replace('<link rel="stylesheet" href="src/style.css">', `<style>${css}</style>`).replace('<script src="dist/game.js"></script>', () => `<script>${js}</script>`);
  fs.writeFileSync(`${out}/index.html`, page);
  console.log(`${out}/index.html`, (page.length / 1e6).toFixed(2), 'MB');
}
console.log('built ->', out, only ? `(only: ${only.join(',')})` : '');
