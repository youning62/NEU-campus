# P1 report: memory climb and per-frame allocations (owner item 1), perf panel (owner item 5)

Worktree `/tmp/claude-0/s/457294319962/scratchpad/wtp1` (base 4fb9ab8, diff uncommitted). Scratch folder
`/tmp/claude-0/s/457294319962/scratchpad/perf/p1` (harness, logs, raw results in `runs/`). Final build:
`/tmp/claude-0/s/457294319962/scratchpad/perf/p1/build`. Baseline build: `/tmp/claude-0/s/457294319962/scratchpad/verify-build`.

<!-- RESULTS-PENDING -->

## 1. What the "memory climbing ~15 MB every 2 s" is

No unbounded leak was found: in every scenario the JS heap after a forced GC and the GL object counts return to the
same values (details in section 4). What the owner sees is **allocation churn**: code that runs every frame creates
short-lived objects, the young generation fills, a scavenge (minor GC, a main-thread pause) empties it, and it fills
again. A young generation of ~16 MB filled at ~7.5 MB/s climbs "15 MB every 2 s" and drops. The climbs are in the
renderer process's committed memory (what the owner's system monitor shows); the heap's *live* size does not grow.

The main source is **the life simulation** (cars and pedestrians: `src/world/life.js` and `src/world/life/*.js`). It
runs every frame whether the player moves or stands still. Measured in the browser with the update loop stepped at the
owner's rate (1/60 s per step, section 2): **166 kB per step = ~10 MB per second of play** from the life updater alone,
**190 kB per step = 11.4 MB/s** for all updaters, standing at the owner's review pose. That matches the owner's number.

## 2. How it was measured

* Headless Chromium (Playwright's headless shell) with SwiftShader; viewport 800x450; `--enable-precise-memory-info`;
  **no URL parameters** (owner defaults: preset auto-picked, default season = winter with snow, weather on). Playwright
  sets `navigator.webdriver`, which turns the game's perf watchdog off (the preset stays where it started).
* SwiftShader renders the campus at ~0.6 fps (sniper ~1.7 fps). The frame loop clamps dt to 0.1 s, so one headless
  frame simulates 6x more time than an owner frame. Per-frame numbers below are headless frames; the owner-rate
  numbers come from the **update bench** (`simbench`): the frame loop's update half (mode/player update plus every
  `ctx.updaters` function; the HUD's location lookup every 0.12 s) called at dt = 1/60 s, 120 steps per task, for 90 s
  of simulated time (5400 steps), with the sampling heap profiler and a GC trace running. Frames keep rendering between
  the 2-second chunks.
* Allocation: CDP sampling heap profiler (16 kB interval, objects collected by minor and major GC included), split
  by the function the frame loop called (the "root": an updater, `renderer.render`, `hud.update`) and by the
  responsible source function (built-ins such as iterator `next` or `Math.hypot` charged to their caller), game.js
  lines mapped to source files through `game.js.map`.
* GC: Chrome trace (`disabled-by-default-v8.gc`, `devtools.timeline`), main-thread `MinorGC` / `MajorGC` events.
* Memory: renderer / GPU / browser process RSS from `/proc` every 5 s; JS heap (CDP `Runtime.getHeapUsage`, used /
  total / ArrayBuffer backing stores); GL objects alive (wrapped `gl.create*` / `gl.delete*`), `renderer.info`; DOM
  nodes and listeners; memory-infra dumps (per allocator: v8, partition_alloc, malloc, gpu, ...) at phase boundaries.
* One page load per run; each run took the campus lane lock for itself only. The other lane's job and the machine's
  free memory at each sample are recorded in the `.jsonl` files.
* Not measurable here: real GPU times and the owner's real frame rate; SwiftShader keeps all GPU resources in system
  RAM, so the GPU process's RSS here is far larger than on the owner's RTX 3060 (there they are in video memory).

## 3. Sources found (base 4fb9ab8) and what was done

### 3.1 Life simulation (about 87 % of the update loop's garbage)

Update bench, base, allocation per 1/60 s step, by responsible function:

| source | kB/step | what allocated |
|---|---:|---|
| `pointInPoly` (core/util.js) | 33.9 | array destructuring `const [xi, zi] = poly[i]` allocates two iterators per polygon edge. Called through `walkable.heightAt` for every surface under a pedestrian whose 0.5 m ground cache cell is new, and by the HUD location lookup |
| traffic `step` | 33.2 | lane buckets: a new Map entry array per lane per step, `Array.sort` with a closure; car fields added after construction (cars change hidden class, number fields stored boxed); `Math.hypot` |
| traffic `render` | 28.7 | `const [ox, oz] = t.wheels[w]` per wheel per car (iterators); terrain height / slope sampling making calls that box their number arguments; `Math.hypot` |
| people `place3` | 18.0 | heap-number ground-cache keys (above 2^31) in the `Map`; boxed mixed-type results |
| engine `walkable.heightAt` | 12.8 | `for (const s of surfaces)` iterators (the function runs unoptimised often enough to allocate per call) |
| people `render` | 12.4 | four calls per person writing the same matrix (number arguments boxed), `arrs()` array per frame |
| people `step` | 10.7 | `[walkNet, bikeNet]` array per step, `Math.hypot` |
| HUD location lookup (`labels.at`, engine) | 7.8 | `Math.hypot`, `pointInPoly` |
| people `groundAt` | 4.9 | cache key heap numbers |
| compactor `end` | 4.6 | `Object.keys(L.geo)` per mesh per frame |
| green line trains | ~7 | `path.at()` result objects, `new Array` per fleet per step |

`Math.hypot` is a V8 builtin that allocates an arguments array on every call that is not inlined.

Fixes (all bit-identical results; see section 5 for the file list and section 7 for the switches):
* `src/core/util.js`: `pointInPoly` tests `[x, z]` arrays with indexed reads (same arithmetic; any non-array point
  falls back to the old loop); `hyp2` = `Math.hypot` for two arguments without the allocation (same algorithm; checked
  bit-identical on 15 million pairs including 0, -0, NaN, Infinity, subnormals); `hypot2` = `hyp2` or `Math.hypot`
  when the fixes are switched off; the switch `LEAKFIX`.
* `src/world/life/traffic.js`: car fields created up front; lane buckets kept between steps (same first-use order,
  stable insertion sort = the order `Array.prototype.sort` gives with the same comparator); terrain height and slope of
  moving cars sampled just before `render()` (same calls, same values) so `render()`'s matrix writers stay inlined;
  wheel offsets read by index; `hypot2`.
* `src/world/life/people.js`: ground-cache key in small-integer range (one-to-one with the old key); fields created up
  front; unary `+` where a number was stored as a boxed mixed value; torso/head/hair/bag matrix written once and copied
  (the values `writeYaw` wrote); per-frame arrays hoisted; `hypot2`.
* `src/world/life/compact.js`: the attribute key list computed once per mesh.
* `src/world/life/graph.js`: re-exports `LEAKFIX`, `hyp2`, `hypot2` from util.js (the life modules import from here).
* `src/world/greenline/common.js` + `trains.js`: `Path.atTo(s, out)` (same arithmetic as `at()`, writes into a scratch
  object; bit-identical on 400,000 comparisons), the fleet's rank array reused, `hypot2`.
* `src/core/engine.js` (P2's file, three small hunks): `walkable.heightAt` loops indexed instead of `for...of`; the pit
  stencil save stack uses its own top index instead of `push` + `splice(-6)` + destructuring (per cut mesh per frame);
  `labels.at` uses `hypot2`.

Verification of exactness: a Node replay of the life simulation (the real modules bundled with esbuild, the real
campus data, 3000 frames walking and standing, with and without the game's ground function) hashes every car and person
matrix, colour and the random sequence each frame: fingerprints identical between base, my build, `?leakfix=0` and
`?perfpass=0`.

### 3.2 Sniper: ragdolls

Base sniper heap profile (training range, skins A01 / B01 / C05, shooting, knife, inspects, kills): **1.98 MB per
headless frame, 1.40 MB of it in `groundAt` (modes/sniper/hitreg.js)**. Each ragdoll particle asks the ground height
6 times per substep; `groundAt` loops over the cover tops with `for...of` and a local `pointInPoly` that destructures
each edge. Fix (`src/modes/sniper/hitreg.js`, two hunks): the local `pointInPoly` calls the util version (same test)
when the fixes are on; the static tops loop is indexed. The `// [airdrop]` and `[skins]` lines are untouched.

### 3.3 HUD

`src/core/hud.js`: the compass strip's `style.transform` was rewritten every frame and the clock's `textContent` every
0.12 s even when unchanged (style recalculation and string garbage); now only on change. `src/modes/kart/hud.js`: the
rank and speed `innerHTML` rewritten only when the shown value changes.

### 3.4 Left to others (not changed by me; routed by the coordinator)

* three's renderer itself (P2): uniform setters box numbers for the WebGL calls (`setValueV3f`, `setValueM4`, ...),
  program lookups (`getParameters` + cache key strings) happen 18 times per frame at the owner pose for materials that
  change `version` every frame (transparent DoubleSide glass drawn in two passes; the `bareTree` material shared by
  InstancedMesh and Mesh; the lamps-furniture BatchedMesh/InstancedMesh materials). ~420 kB per rendered frame at the
  owner pose (646 draw calls).
* P3: terrainDrape `moveMesh` bounding-box/sphere recomputation and `eqBefore`/`eqAfter` splice + destructuring;
  streetscape band rebuild; greenery update; the `bareTree` shared material; single-pass check for planar non-Snell glass.
* lamps-furniture `pool.js` update + `Math.hypot` (owner S4, via P3's patch).
* The `walkable.heightAt` wrappers in site modules (st-botolph-way ~56 kB per sniper frame from boxing the bound call's
  arguments; snell-curry-court is Snell, untouchable).

## 4. Before / after

(pending: filled from the runs below)

## 5. Files changed

## 6. The perf panel (owner item 5)

## 7. Off switches

## 8. Texture sources kept in memory after upload

## 9. Snell guard

## 10. Leftovers
