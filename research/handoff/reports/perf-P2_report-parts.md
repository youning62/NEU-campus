## Shadows

Old policy (main.js): an unconditional re-render every 0.25 s (`shadowDt`), plus a re-fit + re-render after 2 m of
walking, 0.14 rad (8 deg) of turning, or a sun change. One re-render draws every caster in the ~240 m frustum: at the
eye-level poses about 480-600 shadow draw calls and 1.0-1.8 M triangles, as much geometry as the main pass.

New policy (`src/core/shadows.js`, `?shpol=0` = old policy):
- No periodic re-render. The static casters are re-rendered only when the frustum has to move or something changed:
  walked 8 m (`?shmove=`), turned 30 deg (`?shturn=`; during a fast turn (> 1.5 rad/s) only every 75 deg, then once the
  turn slows), the sun moved, the preset changed map or frustum, a farCull swap, a season change, prop-shadow or leaf
  switches (they already set `shadowMap.needsUpdate`), an instanced caster band changed, objects added to the scene;
  while walking at least every 3 s as a catch-all (`?shsafe=`).
- Why 8 m / 30 deg: the light camera's orientation depends only on the sun, and the re-fit snaps the focus to whole
  texels, so static shadows do not move between re-fits; a stale fit only changes where the frustum's far edge lies
  (about 170 m ahead). The look test (crops) shows what a 29 deg turn / 7.9 m walk without re-fit changes.
- Moving casters (instanced meshes whose instances change twice within 1 s: traffic, people, trains; found at run
  time, no list to maintain): with the split (`?shsplit=0` off), the static map is kept in a cache texture and the movers
  are drawn over a restored copy 20 times a second (`?shdyn=`) while one is in view (one more update after the last one
  leaves, to erase it). Restore = one full-screen pass writing the cached packed depth to colour and depth.
  Old: movers updated 4 times a second with a full re-render (their shadows trailed a car by up to 2.5 m at 10 m/s).
- Memory: the cache is one more RGBA8 map: 16 MB at 2048, 64 MB at 4096 (High). Ultra's 8192 map would need 256 MB
  more, so above `?shsplitmax=4096` the split is off: movers get a full re-render 4 times a second while any is in
  view (as before), everything else follows the new policy.
- Game modes (kart, sniper) keep the old policy (their casters move in ways this does not track).

## Presets, pixel ratio, watchdog

What Windows gets: `resolveQuality()` = `?quality=` > saved `localStorage['neu.quality']` > 'high'. So a first start on
the owner's laptop is 中高画质 High: 'med' pipeline + post 'ao' (HDR MSAA target, half-res GTAO, final grade pass),
4096 shadow map over 120 m, prop shadows, pixel ratio min(DPR, 1.5), farCull 350 m, far 9000 m.

Watchdog (perf.js, not under automation / `?autoq=0` / `?quality=`): after 8 s, four one-second samples all under
30 fps -> one step down, 6 s settle, repeat. Old ladder: Ultra -> High -> High at 80 % resolution -> Low -> Low 75 % ->
Low 60 %. Every preset step is saved (`applyQuality` -> `saveQuality`), so it sticks across sessions. The samples were
plain frame counts, so a second with a few 100-300 ms hitches (shader compiles, first texture uploads, shadow
re-renders while turning: exactly what the owner reports) reads as < 30 fps on a fast GPU. Four such seconds in a
row in a new area can walk a 3060 down to a saved Low. The owner may well be on Low now: press G and pick 中高画质 High
once (the choice is saved).

Changes:
- Pixel-ratio cap 1.5 in every preset (only Ultra had 2; on the owner's DPR 1.25-1.5 screen nothing changes).
- Watchdog samples = rate of the median frame of each second (`?wdmed=0` off): hitches no longer count as slowness;
  a machine that is really slow (median frame > 33 ms) steps down as before. The panel still shows the plain rate.
- 中画质 Medium (`?medium=0` off): High's look (material enhancement, sky visibility, leaf layer, full-res maps,
  anisotropy 4, fog, far 9000, env 256) without the post chain (no HDR MSAA target, GTAO, final pass), without prop
  shadows, 2048 shadow map over 100 m, pixel-ratio cap 1.25, farCull 300 m, weather 'med'. In the G panel between
  低画质 and 中高画质 (UI text Chinese), saved like the others, and the watchdog's first step below High.
  No reload needed between Medium and High (enhancement and sky visibility are the same).
- Anisotropy (pbr.js `setMaterialQuality`): Low 1, Medium/High 4, Ultra min(16, max). Sane; a change between 4 and 16
  re-uploads every texture (three has no sampler-only update), which now happens inside the preset warm-up.

## camera.far and fog

What lies out there (from the build's own data, measured from the core centre): near buildings up to ~1.2 km, roads
up to ~2.2 km, the far OSM skyline up to ~3.95 km, the ground base plane to +-8.5 km (ground.js), the sky dome at the
far plane. High/Ultra use far 9000 m, Low 2500 m.
- Height fog (med/high pipeline): ground-level density 0.00035 x fogMul. At 4 km a ground-level facade is ~75 % fog,
  a 100 m skyline top ~55 %: the skyline is visible through the haze, so far must stay beyond 4 km; the ground plane
  at 8.5 km is ~95 % fog, and from the owner's high review pose a far plane at 4-5 km would cut the ground into a
  visible edge against the sky.
- A nearer far plane saves nothing here: what is drawn is decided by farCull (module draw distance) and frustum culling;
  the far plane only clips. Depth precision is not an issue P2 can fix without changing the look (near plane).
- Decision: far unchanged (Low 2500, Medium = High 9000, Ultra 9000); fog unchanged. Agreed with P3 via main: P3's
  pixel-size visibility cull uses the player camera only, far/fog/farCull unchanged by P2, Medium farCull 300 m and
  proposed Medium visCull values (2 px; props 75 / vegetation 150 / structures 250 m).

## Post (GTAO) and env

- GTAO on High ('ao' = lite: half resolution, 8 samples = 3 directions x 3 steps x 2 depth fetches, denoise 4 samples,
  2 rings; clip box = the NEU core box; composite fades AO out between 60 and 260 m).
  Every GTAO pixel rebuilt its normal from 9 depth fetches before the clip-box test, and the denoise pass rebuilds the
  normal of the centre and of each of its 4 samples (~54 fetches per non-sky pixel) even where everything is 1 (no AO:
  outside the core box). Three changes, all giving the same image (`?aofast=0` off):
  1. the clip-box test before the normal rebuild (pure reorder, the test does not use the normal);
  2. denoise: if the centre and all disk samples are exactly 1.0, write 1.0 and skip the weights (the weighted mean of
     equal values is that value; the HalfFloat target stores exactly 1.0 either way);
  3. frames whose view frustum misses the core box grown by the AO radius + 1 m skip GTAO and denoise; the AO target is
     cleared to 1.0 once per streak (what the passes would write: every GTAO pixel would be discarded); reset on resize.
- Env: each `time.set` (load, T key, preset, season) disposed the PMREM target and allocated a new one. It now
  prefilters into the previous target when the cube size is unchanged (`?pmremreuse=0` off); `scene.environment` keeps
  its texture object, so no material needs a program check. (Never per frame, so not a walking hitch.)

## walkable.heightAt grid (coordinator item 3)

`walkable.heightAt` (engine.js) tested every pit and every walkable surface (box test, then point-in-polygon) on each
call: the player calls it 1-2 times a frame, people once per newly entered 0.5 m cell, kart and sniper for their
grids, and several site modules wrap it. Now (`?hgrid=0` / `?perfpass=0`: the old scan for every query):
- a 16 m bucket grid, filled on every add (`addFlat`, `addFn`, `addPit`, whenever they are called: after the world
  build, from an updater on the first frame, later). Each cell lists, in insertion order, the surfaces whose bounding
  box touches it. A point can only be on a surface whose box contains it, and that surface is listed in the point's
  cell (floor(x/16) is monotonic), so a query tests exactly the surfaces the scan would find, in the same order: same
  result, same tie-breaking between overlapping surfaces, and each surface's `fn` is called for the same surfaces in
  the same order. Boxes wider than 4096 cells or not finite go in a list that every query merges in by index; points
  off the grid (|x| or |z| beyond 262 km) or NaN use the scan.
- the engine keeps `walkable.heightAtScan` (the old code, verbatim) and `walkable.heightAtGrid` for tests;
  `walkable.debug({ scan: true })` routes the live chain (including the site wrappers) to the scan for an A/B.

## Off switches

| switch | what it turns off (default on) | file |
|---|---|---|
| `?perfpass=0` | everything below (base code paths) | perfSwitch.js |
| `?precompile=0` | load / preset warm-up (`?warmchunk=800` meshes per step, `?warmlib=20` s library wait cap) | warmup.js, main.js |
| `?shpol=0` | new shadow policy (old: 0.25 s refresh, 2 m / 8 deg re-fit) | shadows.js, main.js |
| `?shsplit=0` | static cache + moving-caster overlay (`?shdyn=20` overlays/s, `?shsplitmax=4096` largest map with a cache) | shadows.js |
| `?shmove=8` `?shturn=30` `?shsafe=3` | policy thresholds (m, deg, s; `shsafe=0` no catch-all) | shadows.js |
| `?medium=0` | 中画质 Medium preset (ladder and G panel as before) | quality.js, perf.js |
| `?prcap=0` | pixel-ratio cap 1.5 (Ultra back to 2) | quality.js, engine.js |
| `?wdmed=0` | watchdog median-frame samples (plain frame counts) | perf.js |
| `?pmremreuse=0` | PMREM target reuse | engine.js |
| `?aofast=0` | GTAO reorder, denoise early-out, per-frame AO skip | post.js |
| `?hgrid=0` | walkable height grid (linear scan) | engine.js |

## Warm-up (pre-compile and first draws at load)

What a first draw costs on the owner's machine (Chrome on Windows = ANGLE on D3D11): a new program is compiled and
linked (GLSL -> HLSL -> DXBC, tens to hundreds of ms, synchronous at the first draw unless compiled ahead); a program
drawn with a vertex layout it has not seen needs another D3D vertex-shader variant, and 3-component 16-bit attributes
(KHR_mesh_quantization: 182 of the 200 GLBs) are converted on the CPU at that first draw; textures and vertex buffers
upload at first use. In base all of this happened while playing: at the start for everything behind the player, then
in every farCull swap-in, every ground tile or instanced band entering range, every LOD switch, and for the ~48
materials the PBR library patches a few seconds after load (their programs change).

`src/core/warmup.js` does it behind the loading screen (and after a preset change, with the last frame held and a note):
1. wait until the material library has bound its KTX2 sets (pending 0, cap 20 s), so the final programs are compiled;
2. `renderer.compileAsync(scene, camera)` with the real target's compile state set (the post chain's HalfFloat MSAA
   target on High, or an sRGB target flagged like the canvas): program keys depend on the target only through tone
   mapping / output colour space, which this reproduces; parallel where `KHR_parallel_shader_compile` exists;
3. draw every drawable once (hidden ones too: object and ancestor visibility, material visibility, frustum culling,
   empty instance counts and LOD auto-switching are forced for that draw and restored in the same task) into a 4x4
   target, on a camera layer of its own (30), 800 meshes per step; the sun's shadow pass draws the same chunk with every
   mesh as a caster (depth programs and their vertex layouts, also for what casts later: farCull's periphery casters,
   prop shadows after a preset change); every texture and buffer uploads on the way;
4. the shadow policy's restore pass is compiled, the real shadow map is re-rendered on the next frame.
