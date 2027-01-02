# P3 report: scene visibility and asset audit

Base: 4fb9ab8 (read-only build `verify-build`). My worktree is `wtp3`. Everything below was measured in headless
Chromium on SwiftShader (software GL), so draw calls, triangles, texture and program counts, memory counters and
main-thread milliseconds are real, but absolute frame rates and GPU times are not. What I could only estimate is
marked as an estimate.


---

## 1. Asset audit (for the owner)

### 1.1 What the game loads and what it costs

The game ships as one 161.5 MB `game.js`. Every GLB and KTX2 file is inlined as base64. Breakdown by content:

| content | size in game.js | decoded | loaded when |
|---|---|---|---|
| GLB models, base64 (199 files) | 128.8 MB | 96.6 MB | 181 world GLBs at start (81.1 MB decoded); 14 kart GLBs and the butterfly knife only when their mode starts |
| PBR library textures, KTX2 base64 (48 files) | 13.9 MB | 10.4 MB | at start |
| game code | 7.3 MB | | at start |
| large data literals (BPDA campus 3.1 MB, ...) | 5.7 MB | | at start |
| JSON (OSM 2.6 MB, 3 HDRI sets of 0.7 MB, ...) | 4.6 MB | | at start |
| basis transcoder and other base64 blobs | 1.3 MB | | at start |

The bundle contains no WAV or MP3: the audio is synthesized at runtime, and the optional butterfly sound files do not
exist. There is nothing to convert there.

RAM cost of the inlining (estimated, per tab):
- The 161.5 MB script text stays resident for the page's lifetime.
- The decoded asset bytes of everything loaded at start (about 92 MB) stay resident: each is a module-level variable that is never released.
- While each GLB is parsed, `addGLB` makes one more full copy (transient).
- Decoded textures: three.js keeps every texture's decoded image after upload (`texture.image`, an ImageBitmap of w x h x 4 bytes). For the 185 world GLBs that is about **620 MB of CPU memory**. On the GPU the same textures need about **820 MB** (RGBA8 with mipmaps, estimated as w x h x 4 x 1.33).

### 1.2 Embedded GLB textures: formats

| | count | file bytes | GPU (est.) |
|---|---|---|---|
| PNG | 419 | 47.9 MB | ~779 MB |
| JPEG | 68 | 7.4 MB | ~159 MB |
| KTX2 (the mother church only) | 4 | | 13 MB |

All GLBs included (world, kart, knife). Size histogram (world GLBs): 13 images at 2048, 83 at 1024, 166 at 512, 80 at
256, the rest smaller.
- 289 PNGs in world GLBs are fully opaque. 255 of them still carry an alpha channel they never use.
- Almost everything is a base-colour map: 401 base colour, 61 emissive, 16 base + emissive, 6 metal-roughness, 4 bump, 2 occlusion, 1 normal.
- 51 images are byte-identical copies in several GLBs (11.0 MB of duplicate file bytes). Each copy is decoded and uploaded separately. The biggest: one 2048x2048 sign atlas is stored in four east-side GLBs.

### 1.3 Ranking (world GLBs by texture GPU memory)

World GLBs only, sorted by estimated texture GPU memory (RGBA8 with mipmaps). The top 22 of 185 hold ~480 of the ~820 MB.

| # | GLB (assets/glb/...) | images | file MB | texture GPU now (MB, est.) | as KTX2 (MB, est.) | suggestion |
|---|---|---|---|---|---|---|
| 1 | core/site-snell-curry-court.glb | 9 | 4.55 | 48.0 | 12.0 | Snell asset: listed only, no change (owner rule) |
| 2 | core/snell-library.glb | 11 | 3.52 | 35.3 | 8.8 | Snell asset: listed only, no change (owner rule) |
| 3 | east/symphony-plaza-east.glb | 13 | 1.53 | 28.8 | 7.2 | KTX2: UASTC for the sign/atlas maps, ETC1S for the rest; shares 26.1 MB of images with other GLBs (runtime sharing covers most); 12 opaque PNG -> JPEG saves 0.46 MB file; 2K: 2048x2048 png alpha - check if 1K is enough |
| 4 | east/east-village.glb | 13 | 1.63 | 26.0 | 6.5 | KTX2: UASTC for the sign/atlas maps, ETC1S for the rest; 12 opaque PNG -> JPEG saves 0.38 MB file; 2K: 2048x2048 png alpha - check if 1K is enough |
| 5 | east/huntington-270-280.glb | 10 | 1.10 | 25.6 | 6.4 | KTX2: UASTC for the sign/atlas maps, ETC1S for the rest; shares 23.4 MB of images with other GLBs (runtime sharing covers most); 9 opaque PNG -> JPEG saves 0.14 MB file; 2K: 2048x2048 png alpha - check if 1K is enough |
| 6 | core/site-robinson-lane.glb | 9 | 1.08 | 25.0 | 6.2 | KTX2: ETC1S; shares 5.3 MB of images with other GLBs (runtime sharing covers most) |
| 7 | shopblocks/huntington-263-289-north.glb | 6 | 0.94 | 24.7 | 6.2 | KTX2: UASTC for the sign/atlas maps, ETC1S for the rest; shares 23.0 MB of images with other GLBs (runtime sharing covers most); 5 opaque PNG -> JPEG saves 0.13 MB file; 2K: 2048x2048 png alpha - check if 1K is enough |
| 8 | columbus/columbus-garage-walk.glb | 2 | 0.35 | 22.7 | 5.7 | KTX2: UASTC for the sign/atlas maps, ETC1S for the rest; 1 opaque PNG -> JPEG saves 0.00 MB file; 2K: 2048x2048 png alpha - check if 1K is enough |
| 9 | core/site-st-botolph-way.glb | 8 | 2.68 | 18.7 | 4.7 | KTX2: ETC1S; shares 6.7 MB of images with other GLBs (runtime sharing covers most); 6 opaque PNG -> JPEG saves 1.10 MB file |
| 10 | columbus/site-isec-exp.glb | 5 | 1.95 | 17.7 | 4.4 | KTX2: ETC1S; 1 opaque PNG -> JPEG saves 0.10 MB file; touches zone X: convert only the parts outside it, or leave |
| 11 | core/site-curry-east.glb | 7 | 1.38 | 17.7 | 4.4 | Snell asset: listed only, no change (owner rule) |
| 12 | westvillage/nightingale-hall.glb | 4 | 0.48 | 17.3 | 4.3 | KTX2: ETC1S; 2 opaque PNG -> JPEG saves 0.04 MB file |
| 13 | core/site-rail-service-road.glb | 6 | 1.04 | 17.0 | 4.3 | KTX2: ETC1S; 4 opaque PNG -> JPEG saves 0.23 MB file; touches zone X: convert only the parts outside it, or leave |
| 14 | core/snell-engineering-center.glb | 8 | 1.31 | 16.8 | 4.2 | KTX2: ETC1S; shares 10.7 MB of images with other GLBs (runtime sharing covers most); 6 opaque PNG -> JPEG saves 0.68 MB file; touches zone X: convert only the parts outside it, or leave |
| 15 | core/egan-research-center.glb | 8 | 1.11 | 16.7 | 4.2 | KTX2: ETC1S; shares 10.7 MB of images with other GLBs (runtime sharing covers most); 6 opaque PNG -> JPEG saves 0.67 MB file; touches zone X: convert only the parts outside it, or leave |
| 16 | core/churchill-hall.glb | 7 | 1.04 | 14.7 | 3.7 | KTX2: ETC1S; shares 10.7 MB of images with other GLBs (runtime sharing covers most); 5 opaque PNG -> JPEG saves 0.67 MB file; touches zone X: convert only the parts outside it, or leave |
| 17 | core/ell-hall.glb | 7 | 0.86 | 14.4 | 3.6 | KTX2: ETC1S; shares 13.7 MB of images with other GLBs (runtime sharing covers most); 4 opaque PNG -> JPEG saves 0.57 MB file; touches zone X: convert only the parts outside it, or leave |
| 18 | north/309-311-huntington.glb | 7 | 1.69 | 14.3 | 3.6 | KTX2: ETC1S; 6 opaque PNG -> JPEG saves 1.09 MB file |
| 19 | core/mugar-life-sciences.glb | 6 | 1.27 | 14.3 | 3.6 | KTX2: ETC1S; shares 10.7 MB of images with other GLBs (runtime sharing covers most); 4 opaque PNG -> JPEG saves 0.58 MB file |
| 20 | core/hayden-hall.glb | 6 | 0.85 | 14.0 | 3.5 | KTX2: ETC1S; shares 13.3 MB of images with other GLBs (runtime sharing covers most); 4 opaque PNG -> JPEG saves 0.57 MB file; touches zone X: convert only the parts outside it, or leave |
| 21 | north/gainsborough-50-58.glb | 6 | 1.68 | 14.0 | 3.5 | KTX2: ETC1S; shares 12.7 MB of images with other GLBs (runtime sharing covers most); 6 opaque PNG -> JPEG saves 1.12 MB file |
| 22 | core/blackman-auditorium.glb | 5 | 1.00 | 13.7 | 3.4 | KTX2: ETC1S; 4 opaque PNG -> JPEG saves 0.57 MB file; touches zone X: convert only the parts outside it, or leave |


### 1.4 Suggestions, with expected savings

Measured on a sample of 50 of the game's own images (39.8 Mpx) with BasisU through the repo's `ktx2-encoder`, mipmaps on:
- PNG: 0.20 B/px.
- ETC1S (quality 128): 0.07 B/px, about 0.37x the PNG files.
- UASTC + zstd (no RDO): 0.34 B/px, about 1.7x the PNG files.

On the owner's GPU, three.js transcodes both to BC7: 1 byte per pixel against 4 for RGBA8, so both use a quarter of the GPU memory.

1. **Convert the GLB textures to KTX2** (gltf-transform `etc1s` / `uastc`). The game already bundles the KTX2 transcoder and the GLTF loader already reads KTX2 (the mother church uses it), so no game code has to change for loading.
   - For the 179 non-Snell world GLBs: GPU about 698 MB -> ~184 MB; CPU copies about 527 MB -> ~184 MB; embedded image bytes 43 MB -> ~11 MB with ETC1S.
   - Use ETC1S for broad surfaces: brick, stucco, concrete, paving, foliage.
   - Use UASTC (with RDO to keep files small) for sign and text atlases, emissive signs and the few normal maps.
   - Caveats:
     - Three code paths read texture pixels and would need a fallback for compressed textures: `farCull.textureMean` (far-proxy colours) and `glb.js texAverage` / `fixUv`.
     - The Snell guard hashes texture pixels. Snell assets must stay as they are anyway.
2. **Share duplicate images.** I implemented this at runtime (texShare.js, section 2). Measured in the game: 58 textures now use 49 shared images, which saves about 125 MB of GPU memory and 94 MB of CPU memory, with no change in pixels. Deduplicating in the assets themselves (one shared texture file, or a shared atlas) would also remove the 11 MB of duplicate bytes from game.js.
3. **Opaque PNG -> JPEG (quality 90) or WebP**, if KTX2 is not done:
   - 289 opaque PNGs in world GLBs; JPEG saves 26.3 MB of file bytes (measured).
   - That removes ~35 MB from game.js and 26 MB of resident decoded bytes.
   - No GPU saving: these still upload as RGBA8.
4. **2048x2048 images:** the east-side sign atlas (x4, see 2), the columbus-garage-walk atlas (mostly flat colour, 148 KB PNG, 22 MB GPU), the latinx mural, the symphony-plaza-east-shops atlas. Drop one size where the on-screen texel density allows: 22 MB -> 5.6 MB each. Check sign text legibility first.
5. **Lazy assets:** the butterfly knife (4.6 MB, a 1024x1024 PNG texture of ~1 MB) and the kart vehicles are decoded only when their mode starts. Their base64 is still part of the script text. Moving them out of game.js would need a loader that works from file://, so I leave it.
6. **Snell assets** (site-snell-curry-court 48 MB GPU, snell-library 35 MB, site-curry-east, site-sculpture-court, site-ell-ring, site-snell-west-plaza: 122 MB together) are listed for completeness only. The owner forbids changes to them.

---

## 2. Changes, file by file

All changes are in `wtp3` (diff against 4fb9ab8). Four new files, seven edited files. No owned file is touched, no asset
or reference is changed, and nothing in Snell or zone X is changed.

### 2.1 Texture sharing (memory), `?perftex=0`

- `src/world/lib/texShare.js` (new, 116 lines).
  - `recordGLBSources(gltf, bytes)`: right after a GLB is parsed, it remembers a view of each embedded image's bytes, keyed by its three.js Source. The view points into the module's GLB bytes (no copy). These bytes stay resident anyway.
  - `shareTextures(ctx)`: runs once, after every module is built and before the first frame.
    - Textures with byte-identical images are pointed at one Source. Matching uses a hash, then the size, then a full byte compare.
    - Each Texture object keeps its own wrap, filter, colour space, flip and UV transform. three keeps one GPU texture per Source and sampling setup, so each shared image is decoded, kept and uploaded once. The pixels do not change.
  - Skipped:
    - Snell modules, ground, pit copies;
    - every texture of a mesh that comes within 2 m of zone X (its Source is pinned: never shared in either direction);
    - textures already on the GPU;
    - canvas-backed textures (for example, the fence coverage mips).
- `src/world/lib/glb.js` (+2 lines): calls `recordGLBSources` after `parseAsync`.
- `src/main.js` (+4 lines): calls `shareTextures(ctx)` after the module loop, before pit fill, inside a try/catch.
- Measured: 58 of 417 GLB textures now use 49 shared images (24.6 Mpx), with 101 Sources pinned. That saves about **125 MB of GPU memory and 94 MB of CPU memory** and costs 92 ms once at load. The probe's whole-scene texture estimate drops from 1452 to 1334 MB (GPU) and from 1103 to 1014 MB (CPU images).

### 2.2 Train cars are frustum culled, `?perftrain=0`

- `src/world/greenline/trains.js` (+5/-3). The car InstancedMeshes were `frustumCulled = false` and had no bounds. They are now culled, and `commit()` recomputes their bounding sphere each time the cars are rewritten. That costs little: a few instances per fleet.
- Measured: 0 to 10 fewer scene draws per pose (up to 20k triangles) and 0 to 1 fewer shadow draws. Table 4.1 has the numbers.

### 2.3 LOD band refresh and drape re-check: same output, less work, `?perfband=0`

This targets the 12 m step spike.
- Every 12 m, the streetscape refresh (`src/world/streetscape.js`) rebuilds every distance band:
  - it re-selects the band's instances from the full item list;
  - it writes them;
  - it recomputes the bounding sphere;
  - it uploads the whole instance buffer.
- The terrain drape watcher (`src/world/lib/terrainDrape.js`, Ryder zone, 772 tracked objects) then re-checks every rewritten instanced mesh. It moves the instances that stand on the raised ground, and then recomputes the bounding box and sphere once more.

Changes:
- `src/world/lib/instBounds.js` (new, 93 lines):
  - `instSphere(o)`: `InstancedMesh.computeBoundingSphere` with three r170's arithmetic in the same order, read straight from the instance array instead of going through a Matrix4 and Vector3/Sphere calls per instance.
  - `instBox(o)`: the same for `computeBoundingBox`. It takes all 8 corners of every instance with three's arithmetic. Math.min and Math.max give the same result in any order.
  - `uploadRange(attr, count)`: uploads only the entries in use. A band's buffer capacity is its whole campus-wide item list, and three uploads all of it when no update range is set. Only the first `count` entries are drawn.
- `src/world/streetscape/inst.js` (`Banded`, +13/-1): item x/z are cached in typed arrays (items never move). Same test, same order, then `uploadRange` and `instSphere`.
- `src/world/streetscape/greenery/index.js` (+44/-4):
  - `FarBanded` (the tree impostors, ~9,500 instances) and `perItemBand` (tree near/mid bands) read positions, per-tree limits, matrices, tints and atlas cells from typed-array caches. Same tests, same order, same float32 values.
  - The caches are rebuilt when `bandGen` changes. It is bumped in `bandsFor` and at the start of the season handler, which is where the limits and tints change.
- `src/world/lib/terrainDrape.js` (+2/-1): `moveInst` uses `instBox` and `instSphere`.
- The old code is kept as the `else` branch (and inside `instBounds.js`) and runs under `?perfband=0`.

Exactness was checked in Node against the base code. The original and the patched band classes were bundled with esbuild from the 4fb9ab8 and patched sources.
- Band updates: 2,420 checked (5 radius configurations, `FarBanded`, `perItemBand` near/LOD1, and a season change with new tints and limits). **0 mismatches** in count, matrices, colours, atlas cells and bounding spheres.
- `instSphere`: 400 random cases, 0 mismatches.
- `instBox`: 700 cases, 0 mismatches. The cases include empty and NaN geometry, negative scale, projective matrices, zero scale and NaN translation. The comparison is `Object.is` on every component.
- Speed in isolation (Node, warm):
  - sphere: 0.59 -> 0.27 ms at 9,500 instances, 0.18 -> 0.035 ms at 1,500;
  - box: 1.85 -> 0.57 ms at 9,500, 0.32 -> 0.15 ms at 1,500.

### 2.4 Shared helpers and tools

- `src/world/lib/perfZones.js` (new):
  - `perfOn(name)`: the switches;
  - `touchesX`, `snellModule`, `moduleOf`: the Snell exclusion used by texShare.
- `src/data/perf-zones.json` (new): zone X and the strict Snell module list, copied from `tools/gate/snell-zones.json`, because the game bundle does not read `tools/`. Keep the two in sync.
- `tools/gate/snellguard.mjs` (+2/-1): an optional `--q=` passthrough, so the guard can run with `?perfpass=0`.

### 2.5 Tried and removed

- `visCull` (hide objects that cover under 1 to 3 px): built, measured and removed with main's approval. It removed 0 to 3 draws per pose (section 4.5). The file is kept outside the tree: `p3/removed/visCull.js`.

## 3. Off switches

| URL | restores |
|---|---|
| `?perfpass=0` | everything below (master switch) |
| `?perftex=0` | one image per GLB texture (no sharing) |
| `?perftrain=0` | train cars unculled, no bounds refresh (base) |
| `?perfband=0` | the old band loops, three's `computeBoundingSphere`/`computeBoundingBox`, whole-buffer uploads |

Under `?perfpass=0` every code path is the base one. The only thing left is `recordGLBSources`, which stores views of the image bytes in a WeakMap: no copies, nothing drawn differently. Section 6 has the guard result with `?perfpass=0`.

## 4. Numbers

Settings, unless stated otherwise: 1280x720, the owner's defaults (preset high, winter, 15:30, weather on), headless Chromium with SwiftShader.

### 4.1 Calls and triangles per pose, scene pass and shadow pass (base vs final)

PENDING_41

### 4.2 Where the draws come from (base, owner pose)

Scene pass: 652 draws, 2.09M triangles. Shadow pass: 497 draws, 1.47M triangles.

| group | scene draws / tris | shadow draws / tris |
|---|---|---|
| `b/*` GLB buildings and sites (64 modules drawn) | 457 / 913k | 443 / 1,035k |
| pits (pit_ryder, pit masks) | 41 / 123k | 2 / 0 |
| ground | 36 / 200k | 0 |
| greenline | 30 / 133k | 9 / 54k |
| streetscape | 28 / 213k | 7 / 62k |
| life (traffic, people) | 16 / 212k | 9 / 102k |
| campusNorth | 11 / 118k | 0 |
| buildings (OSM massing) | 5 / 32k | 8 / 188k |
| skyline | 5 / 82k | 0 |

- At the owner pose, 70% of scene draws and 89% of shadow draws come from GLB modules: one draw per material per module.
- Small objects are not the problem. Objects under 4 m across add up to only about 10 draws per pose, which is why the pixel-size culling was negligible (4.5).
- The draw count would drop if a module's materials were merged into an atlas. That is an asset change (owner or modelling pipeline). The modules with the most draws (max over the 9 poses, scene / shadow):

| module | scene | shadow | tris | poses where drawn |
|---|---|---|---|---|
| b/curry-student-center | 53 | 42 | 22k | 8 |
| b/isec-bridge | 25 | 19 | 10k | 7 |
| b/site-law-plaza | 24 | 20 | 33k | 7 |
| b/snell-engineering-center | 22 | 20 | 23k | 8 |
| b/snell-library (Snell: no change) | 22 | 17 | 51k | 8 |
| b/site-curry-east (Snell: no change) | 18 | 15 | 54k | 8 |
| b/churchill-hall | 17 | 15 | 8k | 7 |
| b/site-isec-exp | 17 | 17 | 149k | 7 |

- Triangles are spread across streetscape (213k), life (212k), ground (200k), site-isec-exp (149k, mostly one 70k-triangle tree-bark mesh), greenline (133k) and pit_ryder (121k).
- Per-object tables for every pose (scene and shadow calls, triangles, radius, distance) are in `p3/base_probe.json` (`poses.<name>.objs`).

### 4.3 The 12 m step and idle frames on the shared route (streetscape refresh + terrain drape)

PENDING_43

### 4.4 Memory

texShare: about 125 MB of GPU memory and 94 MB of CPU memory saved (2.1). Section 9 has the bigger CPU item (decoded images kept after upload).

### 4.5 Measured and dropped (approved by main)

**Pixel-size culling (visCull).**
- The rule hid objects under 3 px (buildings 1.5 px, vegetation 1 px) with per-tier minimum sizes, and never touched Snell or zone X.
- It was built into a full build (together with 2.1 and 2.2) and measured at the 9 poses. Subtracting the train culling, it removed 0 to 3 scene draws per pose, 7 over all 9 poses (husky statue 3, cullinane 2, krentzman quad 1, swc playground 1), and no shadow draws.
- The cost was a per-frame pass and a risk of popping. Removed.

**Vegetation tiles and far LOD** (winter, base).
- The trees are a handful of campus-wide InstancedMeshes (7 to 15 scene draws).
- Splitting them into 128 m tiles would let frustum culling drop the off-screen ones, but it adds 45 to 142 draws to save 31k to 76k triangles:

| pose | now: draws / tris | 128 m tiles: draws / tris | perfect per-instance culling: tris |
|---|---|---|---|
| owner | 10 / 155k | 55 / 104k | 101k |
| curry | 11 / 102k | 128 / 39k | 20k |
| richards | 14 / 116k | 142 / 62k | 39k |
| mugar | 10 / 88k | 135 / 40k | 28k |
| centennial | 14 / 182k | 104 / 111k | 57k |
| wvf | 12 / 160k | 145 / 92k | 65k |
| marino | 15 / 164k | 157 / 88k | 46k |
| isec | 8 / 83k | 146 / 45k | 29k |
| intl-village | 7 / 83k | 133 / 51k | 41k |

- 64 m tiles add up to 474 draws.
- The shadow pass gains nothing: it already draws only 1 to 7 vegetation draws.
- A far LOD does not apply: the far band is already 9,500 impostors of 6 triangles each.
- Not done.

## 5. Same-pose crops

PENDING_5

## 6. Snell guard

Each run: `flock game2.lock timeout 900 node tools/gate/snellguard.mjs --check --build=p3/build2 --report=...`, run from a snapshot of `wtp3`, and the same run with `--q=perfpass=0`. Every geometry and render check passes, in both runs:

| check | build2 (perf pass on) | build2 `?perfpass=0` |
|---|---|---|
| X surfaces (207,134 samples, 0.25 m) | 0 differ | 0 differ |
| X walkable | 0 differ | 0 differ |
| X colliders (2,100 segments) | +0 / -0 | +0 / -0 |
| X instances | 22 -> 22, 0 changed | 22 -> 22, 0 changed |
| X modules | Snell modules (11) identical; X part of other modules identical | identical |
| X render (top, oblique NE, oblique SE) | 0 of 206,943 / 102,050 / 113,838 px differ | 0 / 0 / 0 px differ |
| OUT surfaces (near 85,338, far 408,132) | 0 / 0 differ | 0 / 0 differ |
| OUT walkable / colliders (128,741) | 0 / +0 -0 | 0 / +0 -0 |
| OUT instances | 22,005 -> 22,005, 0 changed | same |
| OUT modules | identical | identical |

- The two runs print identical verdict lines, and there are no render differences at all.
- In these first runs the `files` check reported "0 changed, 151 missing" (X) and "0 changed, 18 missing" (OUT). That is a checkout artefact: my worktree is a sparse checkout without `assets/blender/**` and `research/buildings/**`.
  - All 169 files exist in 4fb9ab8, and `git diff 4fb9ab8` on them is empty.
  - I copied them from the 4fb9ab8 blobs into the build snapshot (all 169 blob-identical) and re-ran the guard: GUARD_RERUN.
- The IN region (the west-campus rebuild region, where changes are allowed) shows the same summary in both runs. It compares against the 62e97bb baseline, not against my change.

Logs: `p3/guard_mine.log`, `p3/guard_off.log`; reports and diff images: `p3/guard/`.

## 7. Audits with no change made

### 7.1 `frustumCulled = false` (28 sites at 4fb9ab8)

| where | verdict |
|---|---|
| greenline/trains.js:161 | fixed (2.2) |
| life/people.js:195, life/traffic.js:159, 169, 193, 216 | instance pools spread over the whole campus: their bounds would cover the campus, so a whole-mesh cull would almost never trigger. Left. |
| skyline/lights.js:25 | aviation-light points along the horizon. Left. |
| streetscape.js:601 | lamp halo points (night only). Left. |
| core/weather.js:217 | snow and leaf points that follow the camera (always in view). Left. |
| lamps-furniture/pool.js:38 | BatchedMesh with per-object culling; the whole-mesh flag is off by design. S4's file, fine as is. |
| modes/kart (7), modes/sniper (11, 4 of them in skins) | mode effects (particles, trails, item meshes, knife rigs whose bones leave the bind-pose bounds, preview-layer skins). Transient and small, not part of the campus walk. Left. Sniper skins are off-limits anyway. |

### 7.2 FrontSide (offline, every triangle of the 196 GLBs)

- The 196 GLBs hold 2.47M triangles (the world ones 2.35M). 1.40M are DoubleSide (1.21M opaque).
- Only about 70k DoubleSide triangles (67k outside Snell) sit in primitives that are provably closed and facing outward: every edge shared by exactly two triangles, consistent winding, positive volume. Those could be FrontSide with no visible change.
- The rest are open surfaces (facades, planes, signs, foliage cards, thin parts), whose back side can be seen from some angle.
- Gain: at most about 3% of a pose's triangles, and their back faces are already rejected by the depth test. Not worth the risk of a visible hole. Not done.
- Per-primitive data: `p3/topo.json`.

### 7.3 Invisible faces

- Downward-facing triangles at or below grade (which the camera can never see): 12.5k in the world GLBs, 0.5% of their triangles. Not done: small, and removing them would mean editing assets.

### 7.4 Transparent DoubleSide and `forceSinglePass`

- The GLB files contain 36 transparent DoubleSide primitives (4.7k triangles).
- In the running scene there are none: the scene dump counts 0 transparent DoubleSide materials. No two-pass transparent draws to remove.

### 7.5 Region and interior visibility

- 4fb9ab8 has no walkable interiors and no rooms or portals (no `src/world/interiors`), so there is nothing to add.
- Distance is already covered by farCull (81 far modules hidden, 19 proxy tiles).

### 7.6 InstancedMesh conversions

- In the full-scene dump after all 9 poses, no plain mesh shares its geometry and material with 3 or more others.
- Repeated props are already instanced (streetscape, greenery, the Banded props) or batched (lamps-furniture, S4). GLB buildings are merged per material.
- Nothing to convert.

### 7.7 Other per-frame updaters (throttling)

- **life** (traffic and pedestrians, 0.8 to 2.7 ms per frame in the probe):
  - agents are already spawned around the player, and only visible instances are packed and drawn (`life/compact.js`);
  - updating far agents less often would change their motion and the car-following interactions.
  - Not done.
- **Terrain drape watcher, idle frames:** one version check per tracked object (772), microseconds. The cost is all in the step frames (2.3).
- **Streetscape updater, idle frames:** a distance check; at night, a 0.4 s lamp sort. No cost in daylight.

## 8. Risks

1. **texShare.**
   - A shared image is shared. Code that later draws into a GLB texture's image, or swaps its pixels, would change every texture using that image.
   - No such code exists at 4fb9ab8:
     - the fence coverage mips are canvases and are skipped;
     - `farCull.textureMean` and `glb.js texAverage` only read;
     - dispose is safe: three counts users per Source.
   - A future runtime image edit must run before `shareTextures` or exclude its textures.
2. **Band caches (`?perfband`).** They assume:
   - item positions, impostor matrices and atlas cells never change after build (true today);
   - per-tree limits and tints change only in `bandsFor` and the season handler, which bump `bandGen`.

   New code that changes `bn2`, `bf2`, `r0` or `col` elsewhere must bump `bandGen` (the comment at its declaration says so). Otherwise the bands keep the old values until the next bump.
3. **`uploadRange`.** It assumes nothing raises a band mesh's `count` without writing those entries. Nothing does today.
4. **Trains.** The raycaster now sees the trains' current bounds. Before, the bounds were computed at the first raycast and then went stale. This only matters to code that raycasts against trains: the airdrop test probe.
5. Under `?perfpass=0`, everything is off (section 3; guard in section 6).

## 9. Needs from owned files and from the other lanes

### 9.1 S4 (`src/world/streetscape/lamps-furniture/pool.js`): `Pool.update` (report only, not edited)

- The BatchedMesh path runs on every 12 m refresh, for every lamp and furniture item (furn and glow pools). It computes `Math.hypot` for each item.
- Cost in the browser profile: 0.9 to 1.5 ms per step (self time, SwiftShader host, 4 poses). `Math.hypot` is most of it: in Node, a 6,000-item loop takes 0.20 ms with `Math.hypot` and 0.006 ms with squared distances.
- The proposed patch keeps exactly the same decisions. It compares squared distances and falls back to `Math.hypot` only within a relative 1e-9 of a band edge, where the two could disagree.
- Node harness (`p3/bench/pool_bench.mjs`): 3,000 random 12 m steps, every 7th step placing the player exactly on a band edge. Identical `setVisibleAt` / `setGeometryIdAt` call sequences. 0.38 -> 0.17 ms per step at 6,000 items, 0.19 -> 0.08 ms at 3,000.

```diff
   update(px, pz) {
     if (this.banded) { for (const b of this.banded) b.update(px, pz); return; }
     const bm = this.batch; if (!bm) return;
     for (const it of this.items) {
-      const d = Math.hypot(it.x - px, it.z - pz);
+      // perf: squared distances; Math.hypot only within 1e-9 of a band edge (same decisions as d < r)
+      const dx = it.x - px, dz = it.z - pz, q = dx * dx + dz * dz;
       let band = -1;
-      for (let i = 0; i < it.bands.length; i++) if (d < it.bands[i][1]) { band = i; break; }
+      for (let i = 0; i < it.bands.length; i++) {
+        const r = it.bands[i][1], r2 = r * r;
+        if (Math.abs(q - r2) > 1e-9 * r2 ? q < r2 : Math.hypot(dx, dz) < r) { band = i; break; }
+      }
       if (band === it.cur) continue;
```

- Why the decisions are the same: dx and dz are the same inputs in both versions. Rounding errors in `q` and in `Math.hypot` are about 1e-16 relative, far inside the 1e-9 margin. Outside the margin both tests agree; inside it, the patch calls `Math.hypot` itself.
- The BatchedMesh per-object culling did not show in the profile's top 90 functions. Nothing to ask there.

### 9.2 P1 (memory, GC)

- **Decoded images kept after upload.** three keeps every texture's ImageBitmap after the GPU upload. For the world GLBs that is about 620 MB of CPU memory (section 1.1; 510 MB of ImageBitmaps and 533 MB of canvases counted in the scene dump).
  - Closing them after upload would free it, but anything that needs the image later would then fail:
    - re-uploads (anisotropy changes, `needsUpdate`);
    - `farCull.textureMean`;
    - the Snell guard's texture hashing.
  - Not done here.
- **GC in still frames.** The CPU profile of 4 still frames at the owner pose has 186 ms of GC. The per-updater still-frame times in my base probe (2 to 5 ms for streetscape and drape) are inflated by GC landing in them; 4.3 has the clean route numbers.

### 9.3 P2 (render pipeline)

- **Shader link in a step frame.** At the owner pose, a 12 m step frame linked a new shader program (`getProgramInfoLog` 569 ms in SwiftShader). A material is first seen when a band swaps in, which makes it a pre-compile candidate.
- **Shadow casters.** `b/curry-student-center` issues 31 to 42 shadow draws at 7 of the 9 poses (4.2).

### 9.4 Not in any lane (for main to route)

- `core/engine.js walkable.heightAt` is a linear scan over every walkable surface (bbox, then point-in-polygon).
- It is called by the player several times per frame and by `life/people.js` per height cell. Profile self time: 0.5 to 1.6 ms per frame at several poses.
- A grid index over the surfaces, visiting them in the same order, would return identical heights.
- Not done: core gameplay code, outside my lane.
