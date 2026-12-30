// Build the single-file editor: bundles src/main.js (three.js + baked campus data included) with esbuild and inlines it
// into index.src.html -> dist/campus-veg-editor.html (no network, opens from file://).
//   node tools/veg-editor/build.mjs            (from the repo root, or from anywhere)
//   node tools/veg-editor/build.mjs --extract  (re-bake src/campus_data.json from the game data first)
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';

const here = path.dirname(fileURLToPath(import.meta.url));
if (process.argv.includes('--extract') || !fs.existsSync(path.join(here, 'src/campus_data.json'))) {
  execFileSync(process.execPath, [path.join(here, 'extract-campus.mjs')], { stdio: 'inherit' });
}
const res = await esbuild.build({
  entryPoints: [path.join(here, 'src/main.js')], bundle: true, write: false, format: 'iife', minify: true, target: 'es2020',
  loader: { '.json': 'json' }, logLevel: 'warning', legalComments: 'none', charset: 'utf8',
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = fs.readFileSync(path.join(here, 'index.src.html'), 'utf8');
if (!html.includes('/*__BUNDLE__*/')) throw new Error('index.src.html: bundle marker missing');
const page = html.replace('/*__BUNDLE__*/', () => js);
fs.mkdirSync(path.join(here, 'dist'), { recursive: true });
const out = path.join(here, 'dist/campus-veg-editor.html');
fs.writeFileSync(out, page);
console.log(path.relative(process.cwd(), out), (page.length / 1e6).toFixed(2), 'MB');
