# NEU campus — render performance audit

Build: `node tools/build.mjs --out=.agent/perf/full`. Probe: `node .agent/perf/probe.mjs --dir=.agent/perf/full`
(raw data in `.agent/perf/probe.json`). It loads the page once at 1280x720 with SwiftShader, as `tools/shot.mjs` does, and
teleports the player to each pose. It walks `__ctx.scene` per `userData.module` (top-level ancestor) and hooks
`renderer.renderBufferDirect` for one real frame, so the counts are real draws after frustum culling, split into the main
pass and the shadow pass. Nothing was changed in `src/`: `window.__ctx` already exposes `renderer`, `scene`, `camera` and `player`,
so the optional `?perf` hook was not needed.

Poses: station `30,1.7,-72,128,-4`, quad `-60,1.7,140,0,-5`, overview `0,300,400,180,-35`.
Note that the overview pose (yaw 180 means facing +z, from z = 400) looks south, **away** from campus. That is why it shows only 134 calls.

## Headline numbers

| pose | renderer.info calls | renderer.info tris | shadow-pass draws (not in info) | shadow tris |
|---|--:|--:|--:|--:|
| station | 673 | 2.02M | 353 | 957k |
| quad | 572 | 2.04M | 335 | 830k |
| overview | 134 | 1.07M | 183 | 738k |

* `renderer.info` **does not include the shadow pass**. In three r170, `info.reset()` (WebGLRenderer.js:1224) runs *after*
  `shadowMap.render()` (line 1218). The real per-frame cost at the station is about **1026 draws and 2.95M tris**. The shadow map is
  4096² PCFSoft and is re-rendered every frame (`shadowMap.autoUpdate = true`, src/core/engine.js:13-34).
* The station count is 673 here, against about 661 in the brief. The difference is the random life and traffic layout.

## Per-module table (sorted by station main-pass calls)

"meshes in scene" counts every visible mesh with no culling (multi-material groups counted, instanced meshes = 1).
"scene tris" multiplies by the instance count.

| module | station calls | station tris | station shadow calls | quad calls | quad tris | overview calls | overview tris | meshes in scene (draws if all visible) | scene tris | unique mats | frustumCulled=false |
|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| b/* (102 modules) | 518 | 947k | 272 | 374 | 708k | 32 | 77k | 996 | 1910k | 990 | 0 |
| greenline | 29 | 146k | 8 | 31 | 145k | 29 | 146k | 32 | 146k | 30 | 10 |
| campusSouth | 28 | 51k | 18 | 18 | 49k | 4 | 45k | 28 | 51k | 28 | 0 |
| ground | 24 | 307k | 0 | 22 | 307k | 20 | 306k | 25 | 307k | 23 | 0 |
| streetscape | 24 | 147k | 12 | 27 | 168k | 16 | 138k | 32 | 178k | 20 | 2 |
| life | 16 | 214k | 9 | 16 | 214k | 16 | 214k | 16 | 214k | 2 | 16 |
| buildings | 9 | 46k | 2 | 13 | 243k | 4 | 26k | 24 | 364k | 1 | 0 |
| campusCore | 8 | 11k | 6 | 8 | 11k | 0 | 0 | 10 | 17k | 10 | 0 |
| shops | 8 | 36k | 3 | 8 | 36k | 7 | 33k | 8 | 36k | 8 | 0 |
| skyline | 5 | 82k | 0 | 22 | 88k | 5 | 82k | 23 | 88k | 18 | 0 |
| shopblocks/* (9) | 3 | 9k | 23 | 32 | 62k | 0 | 0 | 49 | 116k | 49 | 0 |
| (untagged) | 1 | 12 | 0 | 1 | 12 | 1 | 12 | 1 | 12 | 1 | 0 |
| **total (hooked)** | **673** | **1995k** | **353** | **572** | **2029k** | **134** | **1067k** | 1244 | 3426k | 1180 | 28 |

All b/ and shopblocks modules (sorted by station calls; dist = bbox centre of the module's first root object to the station):

<details><summary>111 rows</summary>


| b/ or shopblocks module | GLB | dist from station (m) | station calls | station tris | quad calls | overview calls | shadow calls (station) | meshes | unique mats | scene tris |
|---|:-:|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| b/gardner-museum | y | 871 | 14 | 13k | 0 | 0 | 0 | 12 | 12 | 13k |
| b/evans-way-tudbury | y | 791 | 13 | 40k | 0 | 0 | 0 | 12 | 12 | 40k |
| b/wit-beatty | y | 776 | 13 | 29k | 0 | 0 | 0 | 12 | 12 | 29k |
| b/marino-center |  | 125 | 12 | 6k | 12 | 0 | 7 | 12 | 12 | 6k |
| b/407-huntington | y | 246 | 12 | 34k | 12 | 0 | 10 | 12 | 12 | 34k |
| b/knowles-center |  | 217 | 12 | 6k | 12 | 0 | 10 | 12 | 12 | 6k |
| b/forsyth-building | y | 213 | 12 | 26k | 12 | 0 | 8 | 12 | 12 | 26k |
| b/mfa |  | 436 | 12 | 71k | 1 | 0 | 0 | 12 | 12 | 71k |
| b/wentworth-quad |  | 679 | 12 | 53k | 0 | 0 | 0 | 12 | 12 | 53k |
| b/wit-555-huntington |  | 788 | 12 | 16k | 0 | 0 | 0 | 12 | 12 | 16k |
| b/behrakis-center |  | 453 | 12 | 10k | 0 | 0 | 0 | 12 | 12 | 10k |
| b/shillman-hall | y | 337 | 11 | 19k | 0 | 0 | 0 | 11 | 10 | 19k |
| b/west-village-a-north |  | 438 | 11 | 13k | 0 | 0 | 0 | 11 | 11 | 13k |
| b/ruggles-station |  | 438 | 11 | 12k | 0 | 0 | 0 | 10 | 10 | 11k |
| b/smfa |  | 673 | 11 | 15k | 0 | 0 | 0 | 11 | 11 | 15k |
| b/wit-ceis | y | 709 | 11 | 5k | 0 | 0 | 0 | 11 | 11 | 5k |
| b/ryder-hall | y | 454 | 11 | 52k | 0 | 0 | 0 | 11 | 11 | 52k |
| b/wit-525-huntington |  | 691 | 11 | 9k | 0 | 0 | 0 | 11 | 11 | 9k |
| b/international-village |  | 595 | 11 | 17k | 0 | 11 | 0 | 11 | 11 | 17k |
| b/edwards-rodgers |  | 742 | 11 | 19k | 0 | 0 | 0 | 11 | 11 | 19k |
| b/wit-tansey | y | 772 | 11 | 3k | 0 | 0 | 0 | 11 | 11 | 3k |
| b/dana-research-center |  | 267 | 11 | 2k | 0 | 0 | 0 | 11 | 11 | 2k |
| b/west-village-b |  | 416 | 11 | 11k | 0 | 0 | 0 | 11 | 11 | 11k |
| b/lake-hall | y | 292 | 11 | 47k | 0 | 0 | 0 | 11 | 11 | 47k |
| b/cabot-center | y | 124 | 10 | 1k | 10 | 0 | 9 | 10 | 10 | 1k |
| b/massart-tree-house |  | 789 | 10 | 3k | 0 | 0 | 0 | 10 | 10 | 3k |
| b/west-village-h |  | 354 | 10 | 20k | 0 | 0 | 0 | 10 | 10 | 20k |
| b/west-village-a-south |  | 496 | 10 | 17k | 0 | 0 | 0 | 10 | 10 | 17k |
| b/wit-annex | y | 699 | 10 | 29k | 0 | 7 | 0 | 10 | 10 | 29k |
| b/huntington-497 |  | 607 | 10 | 46k | 0 | 0 | 0 | 10 | 10 | 46k |
| b/annunciation-cathedral |  | 572 | 10 | 33k | 0 | 0 | 0 | 10 | 10 | 33k |
| b/west-village-c |  | 499 | 10 | 18k | 0 | 0 | 0 | 10 | 10 | 18k |
| b/mfa-garage |  | 638 | 10 | 10k | 0 | 0 | 0 | 10 | 10 | 10k |
| b/west-village-e |  | 496 | 10 | 11k | 0 | 0 | 0 | 10 | 10 | 11k |
| b/engine-37 |  | 698 | 9 | 5k | 0 | 0 | 0 | 9 | 9 | 5k |
| b/wit-ira-allen | y | 630 | 9 | 23k | 0 | 0 | 0 | 9 | 9 | 23k |
| b/stetson-west |  | 158 | 8 | 4k | 8 | 0 | 5 | 8 | 8 | 4k |
| b/west-village-g |  | 344 | 8 | 19k | 0 | 0 | 0 | 8 | 8 | 19k |
| b/site-centennial-common |  | 399 | 8 | 6k | 0 | 0 | 0 | 8 | 8 | 6k |
| b/willis-hall |  | 343 | 8 | 9k | 0 | 0 | 0 | 8 | 8 | 9k |
| b/churchill-hall |  | 187 | 8 | 4k | 0 | 0 | 6 | 9 | 9 | 4k |
| b/snell-engineering-center |  | 240 | 8 | 3k | 0 | 0 | 7 | 10 | 10 | 3k |
| b/west-village-f |  | 392 | 8 | 10k | 0 | 0 | 0 | 8 | 8 | 10k |
| b/nightingale-hall | y | 280 | 8 | 22k | 0 | 0 | 0 | 8 | 8 | 22k |
| b/speare-hall |  | 68 | 7 | 11k | 8 | 0 | 6 | 8 | 8 | 11k |
| b/richards-hall |  | 70 | 7 | 4k | 7 | 0 | 6 | 7 | 7 | 4k |
| b/egan-research-center |  | 303 | 7 | 10k | 0 | 0 | 0 | 9 | 9 | 10k |
| b/raytheon-amphitheater |  | 335 | 7 | 7k | 0 | 0 | 0 | 7 | 7 | 7k |
| b/louis-prang-row |  | 707 | 7 | 36k | 0 | 0 | 0 | 7 | 7 | 36k |
| b/renaissance-garage |  | 470 | 7 | 7k | 0 | 0 | 0 | 9 | 9 | 7k |
| b/speare-stetson-quad |  | 96 | 6 | 36k | 8 | 0 | 6 | 8 | 8 | 37k |
| b/hayden-hall |  | 133 | 3 | 3k | 5 | 0 | 5 | 8 | 8 | 5k |
| shopblocks/marino-huntington-shops |  | 128 | 3 | 9k | 3 | 0 | 1 | 3 | 3 | 9k |
| b/site-krentzman-quad |  | 56 | 2 | 6k | 11 | 0 | 7 | 11 | 11 | 13k |
| b/337-huntington |  | 31 | 2 | 4k | 8 | 0 | 6 | 8 | 8 | 24k |
| b/site-core-paths | y | 208 | 2 | 1k | 4 | 0 | 19 | 19 | 16 | 13k |
| b/symphony-plaza-east | y | 460 | 0 | 0 | 13 | 0 | 0 | 13 | 12 | 22k |
| b/the-lyra |  | 346 | 0 | 0 | 12 | 0 | 0 | 12 | 12 | 8k |
| b/east-village | y | 160 | 0 | 0 | 12 | 0 | 8 | 12 | 12 | 46k |
| b/fenway-center | y | 192 | 0 | 0 | 12 | 0 | 11 | 12 | 12 | 27k |
| b/symphony-hall |  | 372 | 0 | 0 | 12 | 0 | 0 | 12 | 12 | 14k |
| b/hastings-hall | y | 109 | 0 | 0 | 11 | 0 | 11 | 11 | 11 | 19k |
| b/fens-gatehouses |  | 330 | 0 | 0 | 11 | 0 | 0 | 11 | 11 | 15k |
| b/dodge-hall |  | 87 | 0 | 0 | 11 | 0 | 8 | 11 | 11 | 7k |
| b/ell-hall | y | 96 | 0 | 0 | 11 | 0 | 8 | 11 | 11 | 3k |
| b/ymca |  | 149 | 0 | 0 | 10 | 0 | 5 | 10 | 10 | 18k |
| b/horticulture-hall |  | 436 | 0 | 0 | 10 | 0 | 0 | 10 | 10 | 26k |
| b/huntington-270-280 | y | 276 | 0 | 0 | 10 | 0 | 1 | 10 | 10 | 17k |
| b/gainsborough-50-58 | y | 197 | 0 | 0 | 9 | 0 | 8 | 9 | 8 | 9k |
| b/rotc-335-huntington |  | 48 | 0 | 0 | 9 | 0 | 6 | 9 | 9 | 14k |
| b/stetson-east |  | 149 | 0 | 0 | 9 | 0 | 6 | 9 | 9 | 14k |
| b/huntington-avenue-theatre |  | 299 | 0 | 0 | 9 | 0 | 0 | 9 | 9 | 13k |
| shopblocks/huntington-263-289-north | y | 265 | 0 | 0 | 8 | 0 | 7 | 8 | 8 | 8k |
| b/319-huntington |  | 99 | 0 | 0 | 8 | 0 | 5 | 8 | 8 | 21k |
| b/nec-jordan-hall |  | 215 | 0 | 0 | 8 | 0 | 4 | 8 | 8 | 24k |
| shopblocks/sb-huntington-303-315 | y | 148 | 0 | 0 | 8 | 0 | 8 | 8 | 8 | 24k |
| b/symphony-plaza-west |  | 398 | 0 | 0 | 8 | 0 | 0 | 8 | 8 | 20k |
| b/309-311-huntington | y | 139 | 0 | 0 | 7 | 0 | 7 | 7 | 7 | 9k |
| b/303-307-huntington |  | 155 | 0 | 0 | 7 | 0 | 5 | 7 | 7 | 12k |
| b/mugar-life-sciences | y | 151 | 0 | 0 | 7 | 0 | 7 | 9 | 9 | 34k |
| b/327-huntington |  | 79 | 0 | 0 | 7 | 0 | 5 | 7 | 7 | 19k |
| b/331-huntington |  | 62 | 0 | 0 | 7 | 0 | 5 | 7 | 7 | 15k |
| b/313-315-huntington | y | 120 | 0 | 0 | 6 | 0 | 6 | 6 | 6 | 10k |
| b/nec-gainsborough-33 | y | 256 | 0 | 0 | 6 | 0 | 5 | 6 | 6 | 2k |
| b/blackman-auditorium |  | 130 | 0 | 0 | 6 | 0 | 6 | 8 | 8 | 1k |
| b/huntington-gainsborough-corner |  | 186 | 0 | 0 | 5 | 0 | 4 | 5 | 5 | 11k |
| shopblocks/sb-gainsborough-corner | y | 200 | 0 | 0 | 5 | 0 | 5 | 5 | 5 | 5k |
| shopblocks/symphony-plaza-west-shops | y | 396 | 0 | 0 | 4 | 0 | 0 | 4 | 4 | 11k |
| b/husky-statue | y | 93 | 0 | 0 | 3 | 0 | 3 | 3 | 3 | 34k |
| shopblocks/symphony-plaza-east-shops | y | 461 | 0 | 0 | 2 | 0 | 0 | 2 | 2 | 2k |
| shopblocks/sb-huntington-317-331 |  | 69 | 0 | 0 | 2 | 0 | 2 | 2 | 2 | 3k |
| shopblocks/tremont-971-981 | y | 506 | 0 | 0 | 0 | 0 | 0 | 12 | 12 | 26k |
| b/columbus-garage |  | 320 | 0 | 0 | 0 | 0 | 0 | 10 | 10 | 11k |
| b/tremont-985-995 | y | 465 | 0 | 0 | 0 | 0 | 0 | 11 | 11 | 25k |
| b/squashbusters |  | 339 | 0 | 0 | 0 | 0 | 0 | 10 | 10 | 3k |
| b/renaissance-park | y | 542 | 0 | 0 | 0 | 9 | 0 | 9 | 9 | 14k |
| b/isec |  | 343 | 0 | 0 | 0 | 0 | 0 | 12 | 12 | 71k |
| b/roxse-homes | y | 572 | 0 | 0 | 0 | 5 | 0 | 9 | 9 | 32k |
| shopblocks/tremont-west-1013-1055 |  | 497 | 0 | 0 | 0 | 0 | 0 | 5 | 5 | 28k |
| b/columbus-716 | y | 437 | 0 | 0 | 0 | 0 | 0 | 10 | 10 | 35k |
| b/curry-student-center |  | 181 | 0 | 0 | 0 | 0 | 8 | 11 | 11 | 5k |
| b/lightview |  | 416 | 0 | 0 | 0 | 0 | 0 | 11 | 11 | 26k |
| b/davenport-b |  | 450 | 0 | 0 | 0 | 0 | 0 | 10 | 10 | 15k |
| b/snell-library |  | 245 | 0 | 0 | 0 | 0 | 6 | 9 | 9 | 11k |
| b/davenport-a | y | 454 | 0 | 0 | 0 | 0 | 0 | 10 | 10 | 26k |
| b/st-cyprians-church | y | 489 | 0 | 0 | 0 | 0 | 0 | 12 | 12 | 56k |
| b/exp |  | 390 | 0 | 0 | 0 | 0 | 0 | 11 | 11 | 37k |
| b/robinson-hall |  | 218 | 0 | 0 | 0 | 0 | 0 | 8 | 8 | 3k |
| b/columbus-cunard-rowhouses | y | 450 | 0 | 0 | 0 | 0 | 0 | 6 | 6 | 45k |
| b/isec-bridge | y | 309 | 0 | 0 | 0 | 0 | 7 | 8 | 8 | 14k |
| b/columbus-780 |  | 444 | 0 | 0 | 0 | 0 | 0 | 9 | 9 | 9k |

</details>

## Is culling working?

* **Frustum culling: yes.** For every module, the in-frustum bounding-sphere count matches the hooked main-pass draws
  (station: 667 in-frustum against 673 drawn). Only 28 meshes have `frustumCulled=false`:
  * life: all 16 instanced meshes (src/world/life/people.js:110, traffic.js:157/167/191/214).
  * greenline trains: 10 meshes (src/world/greenline/trains.js:161). They are hidden when `near === false`.
  * streetscape: 2. These are the lamp-halo Points (streetscape.js:629) and `lf-furniture`, a BatchedMesh with
    `perObjectFrustumCulled` (lamps-furniture/pool.js:38). Both are correct.
* **Distance hiding: only in streetscape and greenline.** These have it:
  * streetscape `Banded` instancing, which sets `mesh.count` per distance band (streetscape/inst.js, propGLB.js, trees.js near/far LOD).
  * greenline props bands and trains `near`.
  * people animation LOD (people.js:273). This only throttles animation; it does not reduce what is drawn.

  These have **none**:
  * main.js and src/world/lib/ (glb.js only sets `matrixAutoUpdate=false`).
  * all 111 b/ and shopblocks modules.
  * ground, buildings, shops, campusSouth and campusCore.

  The camera far plane is 9000 and the fog is `FogExp2(0.00022)`, which is only 3 % at 800 m, so everything inside the frustum is drawn.
  At the station, **44 b/ modules more than 400 m away are drawn (310 calls, 624k tris)**. The three most expensive b/ modules at the
  station are Gardner Museum (871 m), Evans Way/Tudbury (791 m) and WIT Beatty (776 m).
* **GLB swaps:** main.js removes the module's JS roots before `addGLB`. No legacy and GLB duplicates were found in the scene.
  The duplication is at the legacy-module level instead (see #9).

## Top 15 offenders (station pose unless noted)

| # | offender | calls | tris | concrete cause |
|--:|---|--:|--:|---|
| 1 | b/* far buildings | 310 (>400 m) / 377 (>300 m) | 624k / 725k | **No distance culling or far LOD for per-building modules.** All 111 modules stay visible to 9 km; fog is negligible. |
| 2 | b/* per-material draws | 996 in scene, ~10 per building | — | Each building is merged per material (meshes ≈ unique mats, typically 10–12), but **no materials are shared across modules**. There are 990 unique materials for 102 modules, yet only 433 distinct material signatures. GLTFLoader and each `makeKit` make fresh instances, so 55 buildings in view cost 518 calls. |
| 3 | life | 16 | 214k (all poses) | **Instanced meshes are sized to capacity, and hidden instances are still submitted.** They are written as degenerate matrices (`writeHidden`) and `mesh.count` is never reduced. Capacity is 340 pedestrians, about 369 vehicles and 1476 wheels. Only 161 cars were moving at the station. `car-wheels` alone is 59k tris, and `frustumCulled=false` on all 16. |
| 4 | ground | 24 | 307k (all poses) | **Whole-city meshes, not chunked** (bounding radius 1.4–1.9 km), so they are never culled. `ground-curb` and `ground-curbtop` are 61k each, `mk-white` 59k and `decals` 27k: millimetre detail drawn 1.5 km away. |
| 5 | b/* shadow pass | +272 draws | +538k | All b/ meshes cast shadows. The 4096² map is re-rendered every frame. Shadow draws are not counted in renderer.info. |
| 6 | greenline | 29 | 146k | `greenline:vc` is one 33k-tri mesh with a 1 km radius. `gl-catenary-pole` is 460 tris × 39. `gl-guardrail-bay` is 252 instances, 17k. 10 train meshes have `frustumCulled=false`. The module draws the same 29 calls at every pose. |
| 7 | buildings (legacy OSM extruder) | 9 / 13 (quad) | 46k / **243k (quad)** | 24 chunks share one material (good), but the chunks are huge (a 72k-tri chunk with a 290 m radius). Generic extrusions far away get full detail, and there is no far cut-off, even though skyline already covers the far ring. |
| 8 | streetscape | 24 | 147k | `signals-signs` is a single 45k-tri merged mesh (radius 421 m, never culled). `greenery-far` is 7976 instances (48k), and `busStopSigns` is one 9.7k mesh with a 1.1 km radius. The trees and props bands work fine. |
| 9 | campusSouth (legacy) | 28 (+18 shadow) | 51k | **A legacy module still running alongside its b/ replacements.** Almost all its buildings are now claimed by b/ modules, but it still emits 28 per-material meshes: hedge, limestone, trim and others, mostly a few hundred tris each. It also emits `campusSouth:trees`, 87 instanced trees at 480 tris each (42k). Its ISEC and EXP steps crash (see below). |
| 10 | skyline | 5 / 22 (quad) | 82k | The far ring is intended. At the quad it adds 17 small separate meshes (`cs-church-*`, `skyline-tower-*`) with separate materials — merge them. |
| 11 | shopblocks/* | 3 / 32 (quad) | 9k / 62k | 9 modules with 49 meshes (about 5 materials each). Same cause as #2. At the station they produce 23 shadow draws against only 3 main draws. |
| 12 | heavy single buildings | 12 each | b/isec 71k, b/mfa 71k, b/st-cyprians 56k, b/wentworth-quad 53k, b/ryder 52k, b/lake-hall 47k, b/east-village 46k | Over the tri budget. MFA (436 m), Wentworth (679 m) and Ryder (454 m) are fully drawn from the station. |
| 13 | shops (legacy) | 8 | 36k | `shop-frames` is 29k tris in one mesh with a 1 km radius (city-wide), so it is always drawn. |
| 14 | campusCore (legacy) | 8 | 11k | 10 per-material meshes. Small, but these are the same materials as the b/ kits (stone, brick, glass) and are not shared. |
| 15 | shadow config | +353 draws/frame overall | +957k | PCFSoft at 4096², re-rendered every frame even when the sun and player are still. Small meshes (furniture, signs) also cast shadows. |

## Fix plan (owner → action → expected station saving)

| | owner | action | Δ calls | Δ tris |
|---|---|---|--:|--:|
| A | main.js / pipeline | Register a per-module distance updater in main.js after the build loop. Throttle it to about 0.25 s. Hide b/ and shopblocks roots whose bbox is more than about 350 m from the player, with 30 m hysteresis. Add **one merged far proxy**: all b/ footprints extruded to height with about 6 shared materials (or reuse skyline's materials), shown beyond 350 m. Since fog does not hide pop-in, raise the fog density to about 0.0006 at the same time. | −336 +6 ≈ **−330** | −660k +40k ≈ **−620k** |
| B | life | Compact active instances to the front and set `mesh.count = active` each update. Set wheels only for cars within about 80 m. Above 60 m, drop ped hair, bag and arms (use a 1-mesh impostor ped). Keep `frustumCulled=false`. | 0 | **−110…−150k** (estimate; 161 of about 369 vehicles were active) |
| C | ground | Split `ground-curb`, `curbtop`, `mk-*` and `decals` into tiles of about 250 m, keeping one material each, and distance-hide them beyond about 400 m. Road, sidewalk and grass can stay whole. | +~8 | **−150k** |
| D | b/ module owners (kit + Blender) | Share materials: one kit material set per region (glass, lamp, mech, trim, metal, plus a facade texture atlas). In the GLB pipeline, map Blender materials back to the shared JS materials by name in `addGLB`. Then, in main.js, merge visible near modules per region chunk by material. | **−100** (after A: about 180 → 80) | ~0 |
| E | campusSouth owner | Retire campusSouth: move what is still unique (landscape, hedges) into the b/ site modules, and fold its 87 trees into the streetscape `Banded` trees, which have a far LOD. Apply the error fix below. | **−28** (−18 shadow) | **−45k** |
| F | greenline | Chunk `greenline:vc` and `cvc`, and distance-band the catenary poles and guardrails. Bring the pole down from 460 to about 120 tris. Merge the 29 per-material meshes to about 12. | −15 | −60k |
| G | streetscape | Chunk `signals-signs` and `busStopSigns` into the existing `Banded` distance bands (about 250 m). | +2 | −35k |
| H | engine / main.js | Shadows: set `castShadow=false` for meshes under 2 m in size and for every module root outside the ±160 m shadow frustum. Re-render the shadow map only when the player moves more than 4 m or the sun changes (`autoUpdate=false` with `needsUpdate`). Consider a 2048² map. | −250 shadow draws on most frames | −500k shadow tris |
| I | buildings (legacy) | Cap the generic extruder at about 600 m, since skyline covers beyond that. Simplify roof and detail on far chunks. Use smaller chunks (about 150 m) so culling works. | −2 (quad −5) | quad −150k |
| J | individual b/ owners | Decimate isec, mfa, st-cyprians, wentworth-quad and ryder-hall to 30k or less each. | 0 | −120k (when in view) |

**Projected station main pass:** about 673 − 330 (A) − 100 (D) − 28 (E) − 15 (F) + 10 (C, G) ≈ **210 calls**.
Triangles: 2.02M − 620k − 130k − 150k − 45k − 60k − 35k ≈ **0.98M**. A, B, C and E alone reach about 1.1M and 310 calls.
The shadow pass also drops by about 250 draws per frame (H).
Do A first: it is one updater in main.js and halves the draw calls.

## Page errors: "Cannot read properties of undefined (reading 'p')"

**Root cause:** legacy modules receive `legacyCtx`, whose `data.buildings` has every building claimed by a b/ or shopblocks `replaces`
removed (src/main.js:44-45). The legacy code still does `byId.get('<id>').p` on IDs that are now claimed by
`b/columbus/isec.js` (`w604056696`, `w694280336`), `b/columbus/exp.js` (`w997766227`), and several campusNorth spec buildings.
9 of the 26 labelled SPECS have their `ids[0]` claimed.

| where | line | proposed one-line fix (not applied) |
|---|---|---|
| src/world/campusSouth/isec.js `buildISEC` | 10 `const main = byId.get('w604056696').p, …` | insert before it: `if (!byId.has('w604056696')) return; // claimed by b/columbus/isec` |
| src/world/campusSouth/isec.js `buildEXP` | 288 `const fp = cleanPoly(b.p, 0.6);` (b from line 287) | insert after 287: `if (!b) return; // claimed by b/columbus/exp` |
| src/world/landmarks/campusNorth.js `build` | 50–52 `if (s.label) { const b = byId.get(s.ids[0]); const c = centroid(b.p);` | `if (s.label && byId.has(s.ids[0])) {` |

**Warning about the campusNorth fix:** the throw escapes `build()` during the first labelled claimed spec. Because of that,
`buildLandmarks`, `B.flush` and `ctx.time.onChange` never run, and **campusNorth currently renders nothing (0 draws)**.
Its labels are also lost. With the fix, it will flush whatever is still unclaimed. That is 27 of 46 spec IDs, plus the landmarks:
merged per material in 3 chunks, so up to about 60 extra calls. Before applying the fix, check whether those buildings
are now duplicated by b/ modules, or add them to `replaces` and retire them.
The campusSouth ISEC and EXP steps fail harmlessly: the other steps run inside their own try blocks.

## Files
* `.agent/perf/probe.mjs`: the probe. `node .agent/perf/probe.mjs [--dir=…] [--out=…]` takes about 8 minutes, mostly page load.
* `.agent/perf/probe.json`: raw per-pose, per-module data, plus per-mesh detail for the legacy modules and per-module detail for b/.

## Pipeline fixes

Implemented in `src/main.js`, `src/world/lib/farCull.js` (new) and the `life` module (`src/world/life.js`, new
`src/world/life/compact.js`). No b/, shopblocks, ground, streetscape, greenline, building, engine or kit files were touched.
**`?pipe=0` turns every change below off**, so the before/after numbers come from the **same build**, loaded twice. Other agents
were editing b/ and ground at the same time, so the build drifts between runs, and ground's own LOD bands vary a little from run to run.

Probe: `.agent/perf2/probe.mjs`. This is a copy of the audit probe with extra poses, `--q=` for URL params and `--nodetail`.
It now forces `shadowMap.needsUpdate` for the measured frame, so "shadow" is the cost of a frame **that renders** the shadow map, and it
restores `autoUpdate` correctly. Raw data: `.agent/perf2/off.json` (pipe=0) and `.agent/perf2/final.json` (pipe on).
Summaries come from `node .agent/perf2/sum.mjs <json>`.
Poses: station `30,1.7,-72,128,-4`, quad `-60,1.7,140,0,-5`, snell (core, Snell front) `90,1.7,92,180,2`,
street (Huntington looking NE) `30,1.7,-72,308,0`, overview-N (as briefed) `0,250,-150,0,-30`. That last one looks north, away from campus,
so overview-S `0,250,400,0,-30` was added: it looks north **over** campus and is the real stress case.

| pose | main calls before → after | main tris before → after | shadow-pass calls before → after | shadow tris before → after |
|---|--:|--:|--:|--:|
| station | 769 → **359** | 1.92M → **1.09M** | 366 → 215 | 1.03M → 0.72M |
| snell (core) | 493 → **328** | 1.53M → **1.09M** | 350 → 203 | 1.12M → 0.62M |
| quad | 655 → **431** | 1.94M → **1.55M** | 358 → 189 | 0.91M → 0.56M |
| street | 492 → **374** | 1.72M → **1.50M** | 366 → 192 | 1.03M → 0.73M |
| overview-S (over campus) | 1068 → **471** | 2.79M → **1.46M** | 181 → 127 | 0.73M → 0.51M |
| overview-N (briefed pose) | 221 → 179 | 1.04M → 0.95M | 269 → 113 | 0.95M → 0.61M |

On top of the table, the shadow pass now runs on only a fraction of frames (see 2). With the player standing still at 60 fps it runs about 4 times a second,
so the average shadow cost per frame at the station drops from 366 draws to about 15.
There were no new page errors. The 32 console errors and warnings are identical with pipe=0 and pipe on (campusCore "missing", campusNorth `.p`, wv sign atlas).

### 1. Distance culling and merged far proxies (`src/world/lib/farCull.js`)
* After the build loop, which includes every GLB swap, `createFarCull(ctx).build()` groups the scene roots of each `b/*` and `shopblocks/*` module.
  It then computes one world bounding sphere per module and analyses the module's meshes once (about 0.3–0.4 s at load).
* The updater runs every 0.25 s, or sooner once the camera has moved 5 m. A module is hidden when `|cam − centre| − radius > near`. It
  returns when that drops below `near` again (30 m hysteresis). Only `root.visible` changes; colliders, labels, teleports and POIs are separate data.
  At load: 829 labels and 226 teleports, the same as with pipe=0.
* **Core and periphery** (per the user's direction): `ctx.coreCenter = (60, 0, 60)` and `ctx.coreRadius = 190`, which covers main gate / Krentzman, Ell,
  Curry, Snell and the quad. `ctx.coreFactor(x, z)` is 0 inside the core and ramps to 1 at radius + 300 m, for effects that should fade out.
  Modules whose sphere touches the core use `near = 350` (`?far=`). Periphery modules (MFA, Fenway, west Huntington, the Green Line
  portal, Columbus) use `near = 200` (`?farp=`). They also **cast no shadows while the player is inside the core**, and get them back when the
  player walks out there. 43 of 123 modules are core.
* **Proxy:** each module's OSM footprints (its `replaces` ids or names) extruded from `minh` to `h`, capped at the model's real top.
  When a module claims no footprints, the proxy is a convex hull of its meshes extruded to the 90th-percentile vertex height. That applies to shopblocks
  and isec-bridge; site, quad, statue and paths modules get no stand-in. Wall and roof colours are the area-weighted mean
  of the module's real vertical faces (above 0.8 m) and up-facing faces (above 3 m), using material colour × mean texture colour × vertex colour.
  See-through glass counts at 45 %, and walls are scaled by 0.85 for the window reveals and AO the box lacks.
  All proxies in a 250 m tile are **one mesh, one material, one draw**, with 18 tiles in total. A building's part of its tile is toggled by
  rewriting the tile's index buffer (`drawRange`), so a proxy shows exactly when its full model is hidden. At night the proxies get
  a dim warm emissive, and their albedo is darkened by 50 %.
* Effect at the station: 66 of 123 modules are proxies. b/* drops from 585 calls / 1.08M tris to 164 / 242k, for 11 proxy draws and 4k tris.

### 2. Shadows on demand (`src/main.js` frame loop)
* `shadowMap.autoUpdate = false`. `needsUpdate` is set when the player moves more than 2 m, the view yaw turns more than 8°, the sun direction
  changes, a farCull shadow toggle happens, or **at least every 0.25 s** (`?shadowdt=`, 0 = every frame).
  The timer is needed because cars, people and trains cast shadows. Without it their shadows would freeze while the player stands still.
* Shadow frustum: half-size 160 → **120 m** (`?shadows=`), with its centre pushed 0.45 × 120 m ahead along the view direction. Coverage is about
  174 m ahead, ±120 m to the side and 66 m behind, against ±160 m centred before. Texels are 5.9 cm (were 7.8 cm). This alone takes the shadow pass from
  about 366 to about 215 draws at the station, with the periphery shadow cut included.

### 3. life: packed instances (`src/world/life/compact.js`)
* The simulation still writes its fixed per-slot arrays: the logical `instanceMatrix`, `instanceColor` and `iBrake`. After each update, the visible slots
  (not `writeHidden`) are packed into separate render attributes, `mesh.count` is set to the number visible, and only that range is uploaded.
  The look is identical. `?nopack` or `?pipe=0` turns it off.
* **The saving is small at these poses:** about 214k → 212k tris. In daytime every moving and parked car slot and every pedestrian slot is in
  use. The audit's "161 of 369 active" compared moving cars against moving + parked capacity. Only hidden bags (183 of 340 shown) and a
  few cars drop out. The real wins are at night, when headlight pools and glows draw only active cars, near the city edge, and when parked spots
  are more than 450 m away. Cutting life tris further needs a far LOD (fix B: an impostor ped, wheels only near), which changes the look.

### Screenshots (`tools/shot.mjs`, `.agent/perf2/shots/`)
`overS-before.png` / `overS-after3.png`: the skyline and campus massing are kept. Buildings more than 350 m away (more than 200 m in the periphery) become flat-coloured footprint
blocks, which is clearly visible from 250 m up. `snell-before.png` / `snell-after.png`: identical except one periphery tower on the left edge.
`street-before.png` / `street-after2.png`: near buildings are identical, with no pop. The glass tower about 350 m down Huntington (periphery) is now a grey box.
`overN-*` are identical. `overS-night3.png`: the night proxies.

### Caveats and what is left
* The target of about 200 calls is **not** reached by pipeline fixes alone. Station main is 359 calls / 1.09M tris, so the 1.3M-tri target is met.
  What remains is near detail: b/* has 164 calls for about 20 buildings in range, at about 10 materials each with none shared (fix D).
  ground has 64 calls (it grew from 24 during this session: another agent is tiling it), greenline 30 and campusSouth 26 (fix E).
* Proxies are footprint boxes: no roof shapes, no spires (capped), no windows. Moving the cut-offs in and out shows popping of
  textured and detailed models at 350 m (core) and 200 m (periphery). Fog is too thin to hide it, and the brief did not ask to raise it.
* Car and people shadows update at 4 Hz while the player is still, so they visibly step a little. Use `?shadowdt=0.1` for smoother shadows, or 0 for the old behaviour.
* Hidden modules stop casting shadows. A tall periphery tower more than 200 m away no longer throws a long evening shadow into the core.
