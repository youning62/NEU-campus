// esbuild plugin shared by tools/build.mjs and tools/knife-harness/build.mjs.
// `import data from 'optional:<repo-relative path>'` bundles that file when it exists (binary -> Uint8Array,
// .json -> parsed object) and gives `null` when it does not, so an asset the owner may or may not have placed
// (for example assets/models/butterfly_knife.glb, or a knife's sfx/*.wav slices) never breaks the build.
import fs from 'fs';
import path from 'path';

export const optionalAssets = {
  name: 'optional-assets',
  setup(b) {
    b.onResolve({ filter: /^optional:/ }, (a) => {
      const rel = a.path.slice('optional:'.length).replace(/^\/+/, '');
      const abs = path.resolve(process.cwd(), rel);
      if (!abs.startsWith(process.cwd() + path.sep)) return { errors: [{ text: `optional: path leaves the repo: ${rel}` }] };
      return fs.existsSync(abs) && fs.statSync(abs).isFile() ? { path: abs, watchFiles: [abs] } : { path: rel, namespace: 'optional-missing' };
    });
    b.onLoad({ filter: /.*/, namespace: 'optional-missing' }, () => ({ contents: 'export default null;', loader: 'js' }));
  },
};
