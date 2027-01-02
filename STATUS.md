# STATUS (heartbeat: update on every push)
LAST_PUSH_UTC: 2027-01-02
MAIN_STATE: main = rollback/approved (v20 release; merge commit, old main df477ad kept as second parent)   # see HANDOFF.md
PUSHED_BY: lane A (rollback/approved + main)

## Progress
- 2027-01-02 (v20 + HANDOFF, all work stopped at the owner's request): perf pass P1 + P2 + P3 merged (memory churn
  fixes, perf panel key I / `?perf=1`, shader warm-up, shadow policy, Medium preset, pixel-ratio cap 1.5, watchdog
  median, PMREM reuse, walkable grid, GTAO early-outs, shared GLB textures, train culling, band / drape refresh; master
  off switch `?perfpass=0`) and all 20 weapon skins (B02-B05, A02-A05 done). Checks on the release build: Snell guard X
  and OUT 0 differences with `?perfpass=0` and with defaults (surfaces, walkables, colliders, instances, Snell modules,
  3 renders 0 px); skins smoke 4 weapons x 21 looks, 0 errors; campus / kart / sniper load with the panel, 0 errors.
  Pushed to `rollback/approved` and, at the owner's request, to `main` (merge commit, tree = rollback/approved).
  Unfinished west-campus work (S2 round 2, G2, E, F, S4) saved on `handoff/wip-2027-01-02`; each perf agent's diff on
  `handoff/perf-p1/p2/p3`. Handoff: `research/handoff/HANDOFF_2027-01-02.md` (+ rules, reports, perf tools, survey).
  v20 Mac + Windows packaged from this commit.
- 2027-01-01 (west campus S1 trees): the 2024 LiDAR crowns missing in the region are planted (West Village 35 -> 193,
  Leon St halls 6 -> 14, Ruggles St north 11 -> 28, Leon St 8 -> 28), region-gated (outside and in Snell X identical,
  guard PASS); site claim API `ctx.treeClaims`; invented West Village planters / benches removed. +25k tris, -1 call.
- 2027-01-01 (west campus P0 Snell guard): `tools/gate/snellguard.mjs` (baseline 62e97bb) proves a build changed
  nothing inside the Snell Library exclusion X and nothing outside the rebuild region (surface heights, walkable,
  colliders, instances, Snell module triangle hashes, 3 renders, never-touch file sha1). Exit 0 pass / 1 X / 2 outside.
- 2027-01-01 (v19c weapon skins framework): 4 weapons x 21 looks, picker (B / lobby button), saved per weapon, synced
  over the network; C01-C10 + B01 霓虹夜 Neon Night + A01 哈士奇之魂 Husky Spirit (special inspect, kill effect + kill
  sound) on the rifle and all three knives; B02-B05 / A02-A05 are placeholders for now. Gold still wins, arms unchanged.
- 2027-01-01 (v19b knife draw wind-up): a knife cannot attack until its draw has played through (M9 0.60 s, butterfly
  0.67 s, karambit 0.86 s); clicks during the draw are dropped, a held button never carries into a new knife, R no longer
  skips the draw. knife-sim.js `wind`, index.js `S.slashHold`. Smoke 26/26, 0 errors.
- 2027-01-01 (v19 kart items): the owner's ten item GLBs: mailbox item boxes, 冰咖啡 / 三杯冰咖啡, 黄金浓缩咖啡 and
  冠军奖杯 above the kart, 冰球 / 追踪冰球, 黑冰块 on an ice patch, model-rendered HUD icons, corner cones; new coins
  (HuskyCoin 1 / HuskyCard 3, max 10, +0.5 % top speed each, -3 on a hit). Smoke on the merged build: 0 errors.
  v19 Mac + Windows packaged from this commit (knife sounds + Ryder / Ruggles deck + kart items).
- 2027-01-01 (v19 Ryder Hall + Ruggles deck): Ryder Hall surroundings rebuilt 1:1 (ground rises +3.1 m to Ruggles St,
  18-riser stair kept, busway wall, lot paint, island, beds, trees, hydrants, Leon St kerb). Ruggles busway deck raised
  +2.85 -> +3.55 m (DEM) so it meets the stair top and Ruggles St level; trench-side wall + railing, NE end wall; north
  sidewalk / apron ramp down with Ruggles St. Details: HANDOFF Ryder note, research/buildings/site-ryder/spec.md.
  Kart item models still in progress (uncommitted).
- 2027-01-01 (v19 knife sounds): 10 selectable sound styles per knife (karambit metal + wind crisp -> dull, butterfly crisp
  metal clacks instead of the plastic-sounding ones, M9 the karambit's ten lower / heavier); F7 panel knife tabs + lobby rows;
  ?kbsound / ?bfsound / ?m9sound. Ryder Hall + Ruggles busway deck and kart item models still in progress (uncommitted).
- 2027-01-01 (v18i): karts replaced by the owner's four campus vehicles (golf cart, NUPD patrol, Green Line trolley, RedEye
  shuttle) with their Jump clip and rig-based steering; 选车 vehicle-select screen on entering kart mode.
- 2027-01-01 (v18h): sniper shot sound defaults to 消音器 Suppressed; no bolt sound after a shot (reload sounds unchanged).
- 2027-01-01 (v18g): sniper heads smaller (radius 0.27 -> 0.165, hitbox 0.185); 10 shot-sound styles with lobby picker, F7 panel
  and preview; 训练场 Training range mode (dummies 10–70 m, strafers, crouch, peeker, hit stats). Ryder Hall in progress.
- 2026-12-31 (v18f): M9 draw starts with the knife already in the air (old t=0.257 pose, lead-in cut) and plays 20 %
  faster (0.536 s); new tool tools/blender/knives/retime_clip.py; m9.glb re-baked. v18f sent. Next: Ryder Hall surroundings.
- 2026-12-31 (v18d / v18e): butterfly draw + inspect 20 % faster; M9 spin draw; M9 and karambit get their own light /
  heavy attacks (hit times unchanged); both GLBs re-baked deterministically. v18d and v18e sent (clean builds from worktree).
  Next: Ryder Hall surroundings 1:1 rebuild (owner spec, not the Ruggles side).
- 2026-12-31 (v18c): butterfly keeps OUR arm (model arms hidden, its knife hand retargeted onto our arm, the model moved so
  its knife sits in our hand); inspect = model 8.67-12.31 s; flips resampled 4x (Catmull-Rom) + short speed trails. v18c sent.
- 2026-12-31 (v18b): butterfly now uses the owner's uploaded model ("FPS butterfly knife" by BURNER, CC-BY-4.0, bundled
  unmodified as assets/models/butterfly_knife.glb, credited). Its single 33.5 s take is cut by time (draw 26.43-27.3, idle
  27.3-30.2 loop, inspect 12.6-17.65, rare 12.6-22.08, light keys 31.93>32.13>32.6, heavy 30.22>30.84>31.5); eye point
  z 0.0474; arm mesh Ch21_Eyelasshes classified as arms. In-game check: profile applied, hit frames land on the sim hit
  events (light 32.13, heavy 30.83), no console errors. No full test run (owner asked to skip). v18b Mac + Windows sent.
- 2026-12-31 (night, knives v3 done): phases 2 + 3 of the knife refactor integrated. Three per-knife passes (own files
  only): M9 (FOV 62, draw 0.9 s, inspect 3.3 s, return 0.55 s; drag / whoosh / lock), butterfly (two-pin hinges: each
  handle turns about its own pin through its own side only; rare draw 3 % / inspect 15 %; clack / whoosh / lock;
  optional external model `assets/models/butterfly_knife.glb` or `?bfglb=1`, options butterflyArmMode / timeScale),
  karambit (ring pinned to the index finger, spins round it; option karambitFacing forward_left / right; unsheathe /
  spin pitched by F / R / catch). All three framed lower right with the tip on screen. Shared fixes by main:
  multi-material knife parts (Knife_M9 4 materials, Knife_KB 3) load as Groups, so the gold swap hit nothing on screen:
  `rig-knife.js` now collects the meshes under each named part; audio engine `stats().active` no longer counts stolen
  voices in their 10 ms fade (new `fading`); F8 panel shows option slider values; arm-base about text names the new
  butterfly channels. Tests: on the final build: sniper `test.mjs` 76/76 (incl. the knife suite: sound vs motion per event, clearance, ring,
  hinges, framing, FOV, gate, return, cancel matrix, rare odds, voices), `http-check.mjs` 10/10 (local HTTP, real keys,
  F8 panel options, gold x3, no culling flicker, 0 errors), `test-airdrop.mjs` 95/95, geomgate identical to v17 (the
  27 accepted differences, 0 new); the three GLBs re-bake byte-identical. v18 Mac + Windows packaged from this commit
  and sent. Next: the owner's v18 feedback; the in-game help line still reads "Q/2/3 切刀" (Q is previous weapon now).
- 2026-12-31 (night, knives phase 2 running): three knife agents (M9 / butterfly / karambit) are reworking their own
  knife files (uncommitted in the main worktree until integration). Committed meanwhile, shared base only:
  interrupt cross-fade floor in `rig-knife.js` (`tune.blendLimit`: a cut whose pose has far to travel fades up to
  0.2 s so the hand moves <= 3 cm / tip <= 6 cm per frame; found by the ported in-game test: cutting the karambit
  mid-spin snapped the hand 9 cm in one frame), first-step sounds of a fresh clip no longer skipped, F8 panel sliders
  for the floor, `window.__sniper.knifeRig()` exposes the clip maths, sniper README rewritten for knives v3 (target
  state: FOV 60-65, framing box, return clip land with phase 2). The local tests (`.agent/sniper/test.mjs` +
  `knife-suite.mjs`, `test-airdrop.mjs`, new `http-check.mjs`) are ported to the module API: on HEAD knives 70 pass /
  6 fail, the 6 being exactly the phase-2 deliverables (return clips, FOV, framing, tip on screen).
- 2026-12-31 (night, later still): owner: "Windows 很卡，Mac 不卡". Windows performance patch committed
  (`src/core/perf.js` watchdog + G-panel numbers, preserveDrawingBuffer only for automation, launcher: Chrome first,
  own profile, high-performance GPU); v17b Windows test build packaged. Next: knives v3 phase 2.
- 2026-12-31 (night, later): owner: "Windows 玩不了". Windows keyboard fix committed (Ctrl unbound everywhere: Ctrl+W
  closed the tab while crouch-walking / using a kart item; Windows leave guard) + `tools/pack/pack_win.py` (single-file
  package, Edge launcher, on-screen boot diagnostics); v17 Windows test build packaged from 78480c2 + that patch.
  Knives v3 phase 2 paused for it, resumes next.
- 2026-12-31 (night): Sniper knives v3 refactor phase 1 committed: per-knife modules + Blender scripts (the split
  reproduces the v17 clips exactly), shared runtime base, F8 debug panel, knife harness. The game runs on it (switch /
  F / R / Q verified, 0 errors). In progress: phase 2 (three per-knife passes), then phase 3 (tests, v18).
- 2026-12-31 (later still): airdrop follow-up committed (timed drops only, airdrop-local RNG; verified on a clean
  build: sniper 67/67, airdrop 95 checks, geomgate unchanged); v17 test build packaged. Nothing in progress.
- 2026-12-31 (later): Sniper knives v2 + keymap (Q/2/3 knife, Tab scoreboard) + random seed per mode start
  committed; v16 test build packaged. In progress: airdrop follow-up (timed drops only, uniform items).
- 2026-12-31: Sniper Duel airdrop merged (crate / cover boards / 4 items / score target; tests 90 + 38 all-pass on
  a clean build); v15 test build packaged. In progress: Sniper knives v2 integration (main worktree).
- 2026-12-30 (later): rail-side sky-slab fix (ez-drape quantized-position wrap) + kart odds v3 committed; v14 test build
  packaged. In progress: Sniper knives v2 (main worktree), Sniper Airdrop (separate worktree, to be ported).
- 2026-12-30 (rollback/approved): Sculpture Park redesign, Campus Kart v2 and Sniper Duel committed; v13 test build packaged
  for the owner. Nothing in progress. Next: owner feedback on v13 (kart cooldown rule, Sculpture Park perf / red oak).
- Lane A handoff: read **LANE_A_HANDOFF.md** first. No agents are running.
- Exterior regions: core, north, east and columbus are final; streetscape 7/7 accepted; fenway 20/22 (simple scope); West Village 27 accepted, 5 left.
- Render realism r2 (core loop) is done: `?q=high`, with images in research/render/*-r2.png.

## Lane B
See LANE_B_HANDOFF.md (branch lane-b/interiors).
