// Knife harness build: node tools/knife-harness/build.mjs [--out=.agent/kh] [--only=m9|butterfly|karambit]
//   -> <out>/index.html + harness.js (the real viewmodel + knife modules, ~5 MB, builds in about a second; file:// works)
// --only=<id>: the OTHER two knives are bundled from git HEAD (module file, anim.json, GLB), so a knife owner's
// build never picks up another owner's half-finished edits (three owners work in one tree at the same time).
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { optionalAssets } from '../optional-assets.mjs';
const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1];
const out = arg('out') || '.agent/kh';
const only = arg('only') || null;
const OWN = { m9: /knives[\\/]m9Bayonet\.js$|knives[\\/]m9[\\/]/, butterfly: /knives[\\/]butterflyKnife\.js$|knives[\\/]butterfly[\\/]/, karambit: /knives[\\/]karambit\.js$|knives[\\/]karambit[\\/]/ };
if (only && !OWN[only]) throw new Error(`--only must be one of ${Object.keys(OWN).join(', ')}`);
const freeze = {
  name: 'freeze-other-knives',
  setup(b) {
    if (!only) return;
    b.onLoad({ filter: /(src[\\/]modes[\\/]sniper[\\/]knives[\\/](m9Bayonet|butterflyKnife|karambit)\.js|assets[\\/]modes[\\/]sniper[\\/]knives[\\/](m9|butterfly|karambit)[\\/][^\\/]+)$/ }, (a) => {
      if (OWN[only].test(a.path)) return null; // this owner's live files
      const rel = path.relative(process.cwd(), a.path).replace(/\\/g, '/');
      let buf;
      try { buf = execFileSync('git', ['show', `HEAD:${rel}`], { maxBuffer: 64 << 20 }); }
      catch { return null; } // not in HEAD yet: use the file on disk
      const ext = path.extname(rel);
      const loader = ext === '.js' ? 'js' : ext === '.json' ? 'json' : 'binary';
      return { contents: loader === 'binary' ? buf : buf.toString('utf8'), loader, resolveDir: path.dirname(a.path) };
    });
  },
};
fs.mkdirSync(out, { recursive: true });
await esbuild.build({
  entryPoints: ['tools/knife-harness/harness.js'], bundle: true, outfile: `${out}/harness.js`, format: 'iife', sourcemap: true,
  loader: { '.json': 'json', '.glb': 'binary', '.wav': 'binary', '.mp3': 'binary' }, logLevel: 'warning', plugins: [freeze, optionalAssets],
});
fs.writeFileSync(`${out}/index.html`, `<!doctype html><html><head><meta charset="utf-8"><title>knife harness</title>
<style>html,body{margin:0;height:100%;overflow:hidden;background:#000}canvas{display:block}</style></head>
<body><script src="harness.js"></script></body></html>`);
console.log('knife harness ->', out, only ? `(live: ${only}; other knives from git HEAD)` : '');
