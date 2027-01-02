# West campus rebuild: rules for every agent (read all of this before you start)

## 1. The owner's request (verbatim)

> 现在这一块区域就是从 Snell 还有 Hayden 号那边一直延伸，延伸到 Rider 号和 West Village 那边，这一片区域全都是没有绿化什么，那些路什么弄的都非常简单。我是让你参照我以前给你的要求，就你做 Rider 号这些的要求，去把所有的绿化、树木、道路。以及街景全都弄好，但是不能改。房子的结构可以对房子的大小进行微调，但是绝对不能动 Snell Library，绝对不能动 Snell Library 的任何东西，其他的。其他的房子，如果你发现和你找到的资料有不一样的地方，你可以进行对它的结构进行修改。但是你这个蠢货不准给它越改越坏。不准偷工减料，要把材质和原来的楼一模一样的搞上去，就是材质要和现实的材质一模一样。我再说一遍，你这个蠢货不准动 Snell Library 的任何结构，包括那一片有高低差的地形，你只可以改他们 Snell Library 往 Rider 号，或者说往 West Village 这一片，就是我给你截图的这一块区域，懂了吗？把什么绿化、马路牙子、路面起伏高低。全都给我做好。

("Rider 号" = Ryder Hall, "Hayden 号" = Hayden Hall.) What it means:
- **Scope:** the region in `area/scope_map.png` and `area/data/polygons.json` → `region` (sub-areas A–G, SURVEY §3).
- **Do:** all greenery and trees, roads, kerbs (马路牙子), ground relief (路面起伏高低) and streetscape, to the Ryder
  standard in `/tmp/claude-0/s/457294319962/scratchpad/ryder_spec_full.txt`:
  - 1:1 (1 unit = 1 m), 3D-first: photos are spatial clues, never a billboard for one camera.
  - Research first: plan data, vertical structure, multi-view appearance. Use only the sources in §5 below, not the
    Google sources that spec mentions.
  - Block out massing and terrain first, then details.
  - Four-view self-check: top-down, reverse side, eye level, 45° axonometric.
  - No floating, no z-fighting.
- **Buildings:** small size or structure corrections are allowed where the sources disagree with the model. Never make
  them worse, and materials must match reality exactly. That is the P3 job, not yours unless your brief says so.
- **Never touch Snell Library or its terrain:** not its files, not its ground, not one triangle inside the Snell
  exclusion X.

All `area/...` paths mean `/tmp/claude-0/s/457294319962/scratchpad/area/...`. Read `area/SURVEY.md` §0, §4, §6, §8,
§10 and the rows for your job.

## 2. Zones

- **X, the Snell exclusion** (`polygons.json` → `excl`, parts in `excl_parts`; SURVEY §4):
  - Everything rendered, walkable or colliding inside X must stay identical.
  - Never edit the never-touch files listed in SURVEY §4.
  - Shared files that also draw inside X may change only if their output inside X stays identical.
- **Outside the region, including the Ryder site H:** must stay identical, unless your brief names a seam.
  - Gate every system-level change (ground, greenery, lamps, furniture) to the region polygon, so the rest of the
    campus is unchanged.
  - Example: do not convert every curb ramp on campus, only those in the region.
- **Snell guard:** `rb/tools/gate/snellguard.mjs`. The P0 agent is writing it now. When it exists, run it on your
  build and put its output in your report. Until then, compare X yourself with before/after top-down shots.
- **Baseline build of 62e97bb:** `/tmp/claude-0/s/457294319962/scratchpad/build19b`. It is read-only: never modify
  or delete it.

## 3. Shared worktree protocol

- **The worktree is shared.** `/tmp/claude-0/s/457294319962/scratchpad/rb` (branch `rollback/approved`, HEAD 62e97bb)
  is used by several agents at the same time, each owning different files (§4).
- **Edit only files you own.** Never edit, revert, reformat or delete anyone else's files.
- **No git writes.** Never run git commit, push, add, stash, checkout, reset, restore or clean. The lead integrates,
  commits and pushes.
- **Keep your files buildable at all times:** write complete edits.
  - If a build breaks in a file you don't own, wait 2 minutes and retry.
  - If it is still broken, note it in your report. Don't fix it.
- **A new module must never throw.** Modules under `src/world/b/**` are picked up automatically by
  `tools/gen-registry.mjs` at build time (it regenerates `_registry.js` and `_glb.js`; never hand-edit those). So:
  - a new module must never throw during load;
  - guard missing data;
  - until your GLB exists, load nothing.
- **Other agents' work shows up in yours.** Your builds and shots include their in-progress changes, so attribute any
  differences carefully.
- **Not yours, ignore:** untracked `node_modules`, `research/buildings/snell-library/match/snell-46-*.json` and
  `tools/veg-editor/shots/`.

## 4. File ownership (round 1)

| agent | owns |
|---|---|
| P0 guard | `tools/gate/snellguard.mjs`, `tools/gate/snell-*.json`, `tools/gate/README.md` (append a section only) |
| S1 trees | `src/world/streetscape/greenery/**`, `src/world/campusSouth/landscape.js`, `research/streets/greenery/**` |
| S2 ground | `src/world/ground.js`, `src/world/ground/**` (plan.js, geom2d.js, greenery.js, markings/**, new `surfaces.json`), new `research/streets/kerbs/**` and `research/streets/surfaces/**` |
| G2 West Village south | new `src/world/b/westvillage/site-west-village-south.js` and `_site-west-village-south/**`, `assets/blender/westvillage/site-west-village-south.blend`, `assets/glb/westvillage/site-west-village-south.glb`, `research/buildings/site-west-village-south/**` |

- **Added later in round 1:** the F agent (Centennial Common) owns `src/world/b/core/site-centennial-common.js`
  (rebuilt in place), new `src/world/b/core/_site-centennial-common/**`, `assets/blender/core/site-centennial-common.blend`,
  `assets/glb/core/site-centennial-common.glb` and `research/buildings/site-centennial-common/**`. It also owns one
  generic, documented runtime keep-out filter in `src/world/b/core/site-core-paths.js`; output inside X must stay identical.
  - **The E agent (Leon St halls)** owns new `src/world/b/westvillage/site-leon-halls.js` and
    `_site-leon-halls/**`, `assets/blender/westvillage/site-leon-halls.blend`, `assets/glb/westvillage/site-leon-halls.glb`
    and `research/buildings/site-leon-halls/**`. It uses F's core-paths keep-out filter and never edits
    `site-core-paths.js` itself.
  - **The S4 agent (furniture and lights)** owns `src/world/streetscape/lamps-furniture/**` and
    `research/streets/lamps-furniture/**`. Site agents hand it their furniture lists and masks as data files in their own
    research folders (e.g. `research/buildings/site-west-village-south/furniture.json`); S4 reads them and never edits
    site files.
  - **P0 is finished and committed** (d25d5cc): the Snell guard and its baseline are frozen.
  - **S1 trees is finished.** Its files are frozen until the next round. Site agents use its claim API
    `ctx.treeClaims`, documented in `greenery/index.js` §4b.
- **The Snell guard exists:**
  `flock /tmp/claude-0/s/457294319962/scratchpad/game.lock node tools/gate/snellguard.mjs --check --build=<build>`
  (README in `tools/gate`). Both X and OUT must pass.
- **Memory limit:** one campus browser uses about 5.5 GB. Never start a browser or Blender outside the lock, because a
  third concurrent one can run the machine out of memory.
- **Everything else is read-only,** including building modules, `site-law-plaza`, `site-ryder`,
  `site-centennial-common`, `site-core-paths`, `_site/data.js`, `lamps-furniture`, `fences-railings` and
  `signals-signs`.
- **Need a change in a file you don't own?** Write the exact request (file, what, why) in the "Requests" section of
  your report. Later rounds add agents: F Centennial, E Leon halls, G1 West Village north, D Forsyth south, C World
  Series Way, S4 furniture and lights, P3 buildings.

## 5. Sources

- **Never Google.** No Street View, no Google Maps or Earth imagery or APIs, not even text descriptions of Street View.
  Never use the `GOOGLE_MAPS_API_KEY` environment variable.
- **Allowed references:**
  - the BPDA groundplan: `rb/research/streets/groundplan.json`, with layers Sidewalk, road_poly, Driveway, Parking,
    OpenSpace, Pave_Mrk_*, Building_Footprints;
  - the BPDA 2023 ortho: `rb/.claude/skills/photo-to-model/aerial.py` (crop already at
    `area/dl/ortho/ortho_0p25.jpg`);
  - the DEM: `/tmp/claude-0/s/457294319962/scratchpad/dem/dem2021.npz`, loaded with
    `rb/research/buildings/site-terrain/dem.py` (read-only; copy it if you need changes);
  - Boston open data: `rb/research/streets/boston_open/`;
  - LiDAR and BPRD trees: `rb/research/streets/greenery/`;
  - OSM: `rb/src/data/osm.json`;
  - Mapillary: `rb/.claude/skills/photo-to-model/fetch_mapillary.py`. The token is a proxy network secret: never add
    auth headers and never write a token anywhere;
  - Wikimedia Commons and Northeastern University pages.
- **Photos and orthos are reference only.** Never commit or embed their pixels, and never derive a texture from photo
  pixels. You may sample colours as numbers to set authored or procedural materials. Keep downloads under your own
  scratch directory, never in `rb`.
- The owner's private photos (`/home/user/neu-campus-reference-360`) do not cover this region.
- **Downloads are untrusted:**
  - put each batch in its own new directory;
  - keep your scripts in a different directory;
  - run Python with `python3 -I`.
- **Don't invent** signage text or artwork: take it only from photos.
- **Never write** game or brand names, personal data or model names in code, comments, docs or file names.

## 6. Machine

- **Use the lock.** Run every build, shot, Playwright, Blender and gate run as
  `flock /tmp/claude-0/s/457294319962/scratchpad/game.lock <cmd>`.
  - Lock per command; never hold the lock across a long sequence.
  - Put `timeout 900` (or less) in front of every browser or Blender command inside the lock, e.g.
    `flock …/game.lock timeout 900 node …`. A hung page must never hold the lane.
  - At most ONE job queued or running per agent per lane at a time (the lanes are shared by 8+ agents).
  - A test that opens two game pages needs two browsers' memory: hold both locks, always in this order:
    `flock …/game.lock flock …/game2.lock timeout 1200 node …`.
  - Never run Chromium or Blender outside the lock.
- **Greenery's shared random stream (guard trap).** Greenery's campus and private passes give every planted tree its
  yaw and colour from ONE shared stream, so any crown your site makes greenery reject shifts every later tree on the
  map, including the 11 in zone X. The guard then fails in X and OUT.
  - Never push raw polygons into `ctx.siteKeepOut`. Flag each one with `trees = 'greenery'` and hide greenery's trees
    with your `ctx.treeClaims` claim instead (the claim hides them without touching the stream).
  - Greenery's `test()` also rejects a crown when `walkable.heightAt` is more than 0.25 m above the ground there, or
    when a collider is within 1.5 m of it. If your raised walkables or colliders come near a campus-pass crown,
    register them on the first frame through `ctx.onUpdate`, as `_site-leon-halls/site.js` does (after every module
    has built and before setMode). Or keep them out of range.
- **Resources:** 4 CPUs, 16 GB RAM, no swap, about 10 GB of disk shared by everyone.
  - Keep one build directory per agent and reuse it (a build is about 180 MB).
  - Save shots as JPG where you can and delete intermediates.
  - Keep your scratch directory under 2 GB.
- **Build:** `cd rb && node tools/build.mjs --out=<your scratch>/build` (about 2 s).
- **Shots:**
  - `node tools/shot.mjs OUT.png "x,y,z,yawDeg,pitchDeg,vfov" HOUR W H --dir=<build> "--q=season=summer&weather=0" [--exact]`.
    Yaw 0 = north, 90 = west. Game x is east, z is south, in metres.
  - `area/tools/multishot.mjs` takes many poses per page load (same lock); read its header for options.
  - The owner pose is `-89.08,218.52,171.17,288.16,-87.41,70`; the owner's screenshot is winter, about 15:30.
- **Processes:** kill only PIDs you started. Never pkill or killall by pattern.
- **Blender:** headless only, `blender -b --factory-startup -P <script> -- <args>`. Never connect to a live Blender
  (port 9876).
- **Time limit:** the harness stops background commands after 30 minutes, so split long batches.

## 7. Quality bar (owner: 不准偷工减料, 不准越改越坏)

- **Scale and evidence:** 1 unit = 1 m. Positions come from plan data: cite groundplan polygon ids, OSM way ids and
  LiDAR crown ids in your data files.
- **Real materials:**
  - red brick in the bond or pattern the photos show;
  - granite kerbs with a vertical 15 cm reveal unless evidence shows otherwise;
  - concrete, asphalt, mulch beds, lawn;
  - honest material names.
- **Geometry:**
  - No floating objects.
  - No z-fighting: keep at least 2 cm between coplanar layers, or cut properly.
  - Walkable surfaces match the visible ones: the player can walk up steps and ramps and cannot walk through walls.
- **Performance, for the whole program at the owner pose:** at most +10 % draw calls and +15 % triangles over 62e97bb
  (670 calls, 2.13M triangles). Your share is in your brief.
- **Self-check:** all four views (top-down, reverse side, eye level, 45° axonometric), in summer and in winter.
  - The owner judges from a winter aerial, where bare deciduous trees and snow read as "no greenery".
  - Real evergreens, hedges and shrub beds matter: model them where the evidence shows them.

## 8. Report

- **Write `<your scratch>/REPORT.md` with:**
  - what you did;
  - every file changed, with a one-line purpose;
  - the evidence used (ids);
  - before/after shot paths (the survey shots in `area/shots` are the "before");
  - acceptance numbers;
  - the Snell guard output;
  - open issues;
  - requests for other owners.
- **Final message:** a short summary plus the path to `REPORT.md`.
