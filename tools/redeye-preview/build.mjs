// Bundles the RedEye van preview into .agent/redeye-preview/ (git-ignored).
// Usage: node tools/redeye-preview/build.mjs   then open .agent/redeye-preview/index.html
import { build } from 'esbuild';
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', '..', '.agent', 'redeye-preview');
mkdirSync(out, { recursive: true });
await build({ entryPoints: [join(here, 'main.js')], bundle: true, format: 'iife', outfile: join(out, 'bundle.js'), logLevel: 'warning' });
copyFileSync(join(here, 'index.html'), join(out, 'index.html'));
console.log('preview: ' + join(out, 'index.html'));
