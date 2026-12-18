# Lane B → lane A requests

1. (tools, optional) `tools/build.mjs`: add `'.glb': 'binary'` to the esbuild `loader` map so interiors can
   `import glb from '../../../assets/glb/interiors/<slug>.glb'` directly. Until then lane B embeds GLBs as
   generated base64 JS modules under `src/world/interiors/_glb/`.
