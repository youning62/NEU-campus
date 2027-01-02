# NEU Boston Campus — 3D explorable game · HANDOFF

> ## ★ HANDOFF 2027-01-02 — read `research/handoff/HANDOFF_2027-01-02.md` first
> All work stopped on 2027-01-02 at the owner's request ("把现在做好的东西全都 push 到 GitHub 的 main…停下手头所有工作，准备交接").
> `main` = `rollback/approved` = the v20 release (perf pass + all 20 weapon skins + west campus S1 trees), pushed as a
> merge commit whose tree is `rollback/approved`'s, with the old main (df477ad) as second parent: no force push, the old
> history stays reachable. Unfinished west-campus work (S2, G2, E, F, S4) is on `handoff/wip-2027-01-02`, not on main.
> That file has the branches, the owner rules, the machine rules, every workstream's state and how to resume; the agent
> rules and reports are next to it in `research/handoff/`.

> ## ★ CURRENT STATE — branches `main` and `rollback/approved` (updated 2027-01-02)
> **Read this box first.** `main` was frozen at `df477ad` until 2027-01-02; the owner then asked to push everything
> finished to main, so `main` and `rollback/approved` now point at the same commit. Keep them together: land work on
> `rollback/approved` and fast-forward `main` to it. The facade campaign was rolled back; its work is archived on
> `archive/main-with-facades-2026-12-24`. The owner writes Chinese; reply in Chinese.
>
> **Owner rules in force**
> - "不准改任何现有结构": appearance-only passes must add 0 geometry differences
>   (`node tools/gate/geomgate.mjs --check --build=<dir>`, see `tools/gate/README.md`:
>   it hashes GLB triangles, runtime colliders/walkables and scene geometry against baseline `ee54bb5`).
>   Geometry changes only where the owner explicitly asks (list below).
> - Machine has little RAM: run every build/screenshot/Playwright job under `flock <scratch>/game.lock`.
> - Headless Blender only. No Google imagery/APIs/Street View, ever (also not Google STUN servers).
> - Owner photos live in a PRIVATE repo (`NEU-campus-reference-360`); never commit them or derive textures from their pixels.
> - Kart/sniper modes are ORIGINAL games: no Nintendo/Valve names, characters, assets or likenesses.
>
> **Shipped test builds (sent to the owner)**: v10 (ground surfaces), v11 (photoreal render pass), v12 (Mother Church),
> v12k (v12 + ISEC bridge north-end fix + Campus Kart mode), v13 (v12k + Sculpture Park redesign + Campus Kart v2 +
> Sniper Duel mode), v14 (v13 + rail-side sky-slab fix + kart item odds v3), v15 (v14 + Sniper Duel airdrop), v16 (v15 +
> Sniper knives v2 + keymap Q/2/3 knife, Tab scoreboard + random seed per mode start), v17 (v16 + airdrop timed drops
> only + airdrop-local RNG), v17 Windows (v17 + the Windows keyboard fix, single-file package), v17b Windows (+ the
> Windows performance patch). Both built from 78480c2 + the same patches as the commits "Windows 能玩" and "Windows 卡顿"
> on this branch. v18 Mac + v18 Windows (v17b + knives v3: the three reworked knives), built from the knives-v3 commit
> ("狙击对局刀具 v3 完成") on this branch. v18b Mac + Windows = v18 + the owner's butterfly model (commit "蝴蝶刀换成用户提供的模型").
> v18c–v18i: see STATUS.md. v19 Mac + Windows = v18i + knife sounds + Ryder Hall / Ruggles
> busway deck + kart item models and coins, built from the kart-items commit ("卡丁车道具换成你的十个模型").
> v19b / v19c: see STATUS.md. v20 Mac + Windows = v19c + the perf pass + all 20 weapon skins + west campus S1 trees,
> built from the v20 release commit ("性能与内存优化 + 武器皮肤全部完成（v20）").
> Package = `node tools/build.mjs --out=<dir>`, then `python3 -I tools/pack/pack.py <dir> <ver> <说明.txt> <out>`
> (`index.html` + `game.js` + `style.css` + a Chinese `说明.txt`) or, for Windows,
> `python3 -I tools/pack/pack_win.py <dir> <ver> <说明.txt> <out>` (ONE pure-ASCII `index.html` with everything inlined, so
> it opens even from inside the zip, + `开始游戏.bat` that opens it in Edge / Chrome, + an ES5 boot check that writes
> old-browser / no-WebGL2 / software-GL / load-error / stalled-load messages on the loading screen in Chinese).
> Both zip with the UTF-8 filename flag (Python `zipfile`, not Info-ZIP) or Windows shows garbled names.
> **No Ctrl key bindings anywhere**: on Windows Ctrl+W / Ctrl+F4 close the tab and a page cannot block them (v17 had
> Ctrl = crouch / kart item / fly down: crouch-walking closed the game). On Windows a beforeunload guard asks before
> leaving (`?noleaveguard` turns it off).
> **Performance** (`src/core/perf.js`): `preserveDrawingBuffer` is on only under automation (`navigator.webdriver`) or `?pdb`
> (for players it cost a full-screen copy per frame, heavy on Windows/Direct3D and integrated graphics). A frame-rate
> watchdog steps quality down when every 1 s sample of a 4 s window is under 30 fps (Ultra->High, resolution x0.8, Low,
> x0.75, x0.6; never up; a preset picked in the G panel restores full resolution and stops it; off under automation,
> `?autoq=0`, or a URL preset; `?autoq=force` for its test). The G panel shows fps, render size, GPU and the auto state.
> The Windows launcher prefers Chrome, its own profile (`%LOCALAPPDATA%\NEU-campus-game`) and `--force_high_performance_gpu`.
>
> **Accepted geometry changes (beyond baseline ee54bb5)**: isec-bridge (guard/panel removal, then the north-end rebuild:
> continuous deck + stair, separate elevator platform outside the deck, one continuous rail), egan arch moved,
> curry door rebuilt, pit-fill (`src/world/lib/pitFill.js` + `pit-fill.json`, `?nopitfill`), site-curry-east kg lawn,
> site-snell-curry-court bed cuts, 14 streetscape lamps dropped, Mother Church rebuilt (`assets/glb/skyline/mother-church*.glb`,
> generator `tools/blender/mother_church*.py`), Sculpture Park redesign r8 (owner shot 145: `site-sculpture-court`
> GLB/blend/js, new `src/world/b/core/_site/court-park-r8.json`, `site-curry-east.js` + `_site-curry-east/props.json`
> kg lawn clipped to z < 84; generators `research/buildings/site-terrain/sculpt_park_r8*.py`, re-run from the
> pre-r8 blend). Sculpture Park costs +6.5 % on high at the owner's aerial pose (budget was 3 %); the owner chose to
> KEEP the red oak (2026-12-30). Rail-side sky slabs fix (owner shots 146/147): `src/world/b/core/_site/ez-drape.js`
> (b) now converts quantized GLB positions (uint16, KHR_mesh_quantization) to float before lowering vertices by the EZ
> field; writing into the integer array had wrapped corridor-floor vertices of `site-rail-service-road` 855 m up.
> geomgate shows site-rail-service-road + site-robinson-lane scene geometry for this (robinson: <= 1.2 cm, the old
> integer truncation). Any future runtime vertex edit on GLB geometry must do the same float conversion.
> Ryder Hall surroundings + Ruggles busway deck (2027-01-01, owner: "Ryder Hall周围区域", then "抬高 Ruggles 平台"):
> raised terrain zones (`src/world/lib/terrainDrape.js`), `site-ryder` (js + `_site-ryder/` + GLB/blend, generators
> `research/buildings/site-ryder/`), and the shared-data hand edits listed in the Ryder note below. geomgate differences from
> these are expected (terrain, site GLB, colliders / walkables in the zone); `ruggles-station.js` itself is unchanged.
>
> **What each pass added (URL switches for A/B)**
> - Ground surfaces (`src/world/lib/surfaces.js`, `surfMap.js`, rules in `matEnhance.js`): `?surf=0` turns off.
> - Photoreal render pass (`src/core/real.js`, `post.js`, `engine.js`, `pbr.js`, `glb.js`,
>   canvas textures `src/world/lib/proceduralTextures.js`): `?real=0` turns off. High/Ultra only.
> - Game modes: `src/modes/registry.js` + `ctx.setMode` in `main.js`; menu M → 模式. Modes are lazily imported:
>   with a mode off nothing of it exists.
>   - `?mode=kart` Campus Kart v2 + odds v3 (`src/modes/kart/`, README.md there). Every gameplay number is in
>     `raceConfig.ts`; item odds in `odds.js`: D0–D6 lag-seconds tiers (lag = distance behind the leader along the track
>     / 25 m/s) + rank caps, per-item grace / cooldown (from use) / map caps, anti-bagging, pair rules (slots: 1);
>     F9 debug panel shows the tier and every filter reason. Interpretations in the README (owner to confirm).
>   - `?mode=sniper` Sniper Duel (`src/modes/sniper/`, README.md there). Arena Krentzman Quad (`arena-test.js`),
>     bots, WebRTC manual codes (STUN `stun.cloudflare.com`, override `?stun=`, no TURN), host-authoritative hits.
>     Airdrop (`src/modes/sniper/airdrop/`, every number in `airdropConfig.ts`, `?airdrop=0` or the lobby toggle, F9
>     panel): crate + parachute + 4 cover boards, 1 s ring pickup, 4 items (Heavy / Pulse / Sky Pack / Shadow Sprint,
>     id `shadow_blade`), score target (bounty 2), timed drops only (45–60 s; the stalemate trigger is off,
>     `spawn.stalemateSec` 0), every airdrop roll from its own RNG (crypto-seeded, or the mode RNG with `?sniperseed`).
>     Hooks in the other sniper files are marked `// [airdrop]`;
>     interpretations for the owner to confirm in `airdrop/NOTES.md`.
>     Knives v3 (done 2026-12-31, shipped in v18): one module per knife behind the IKnifeModule
>     contract (`src/modes/sniper/knives/contract.js`): `m9Bayonet.js`, `butterflyKnife.js`, `karambit.js`, each with its
>     own Blender script (`tools/blender/knives/<id>.py` on the shared arm `vm_common.py`), GLB + `anim.json` under
>     `assets/modes/sniper/knives/<id>/` (shared arm/tune in `arm-base.json`). Shared runtime: `rig-knife.js`
>     (layer-stack animator, lock spring, foley on the audio clock), `knife-manager.js` (placement, selection, gold),
>     `knife-audio-engine.js` (voice pool, detune, pan/compressor/room/lowpass), `viewmodel-motion.js` (sway, bob,
>     jump, camera punch), `composition.js` (screen-box measurement), `viewmodelConfig.ts` (camera, composition box,
>     per-knife config slots), `knife-debug-panel.js` (F8 or `?knifetune=1`: sliders, copy JSON, sound preview).
>     Viewmodel camera near 0.015 / far 10, second pass after the world (clearDepth), world lights copied in.
>     States DEPLOY / IDLE / INSPECT / INSPECT_RETURN / ATTACK_LIGHT / ATTACK_HEAVY (sim `weapons/knife-sim.js`).
>     Keys: 1 rifle, Q previous weapon (`?qmode=next` = old cycling), 2 / 3 knives, F inspect, R on a knife = return.
>     Standalone knife harness `tools/knife-harness/` (README there). All three knives FOV 62, framed lower right
>     (IDLE box x 0.6-1.0, tip on screen). M9: draw 0.9 s, inspect 3.3 s, return 0.55 s. Butterfly: two pins, each
>     handle turns about its own pin through its own side only (rig channels safeClose / biteClose / hold / latch), rare
>     draw 3 % / rare inspect 15 %, optional external model (`assets/models/butterfly_knife.glb` bundled when present, or
>     `?bfglb=1` fetches it over HTTP; `knives/butterfly/external-glb.js`, options butterflyArmMode / timeScale).
>     Karambit: ring pinned to the index finger after every blend, option karambitFacing (forward_left default / right).
>     Known limits: karambit `right` turn (0.35 s) lets the ring cut the index finger up to ~12 mm; the interrupt-floor
>     dry run ignores afterMix hooks (karambit `right` fades can be ~0.06 s off); the F8 clip preview plays the karambit
>     spin at normal pitch (in game F / R pitch it). Per-knife details: the sniper README, 刀具 Knives v3.
>   - Their Playwright tests live in local scratch (`.agent/kart/test.mjs` 80 checks, `.agent/sniper/test.mjs`
>     76 checks incl. the in-game knife suite `knife-suite.mjs`, `.agent/sniper/test-airdrop.mjs` 95 checks,
    `.agent/sniper/http-check.mjs` 10 checks over a local HTTP server; the old `.agent/sniper/kvh/` harness is retired,
    the knife harness is `tools/knife-harness/`); they
>     drive the modes through `window.__kart` / `window.__sniper` (`window.__sniper.airdrop` for the airdrop).
> - Campus vegetation & zone editor: `tools/veg-editor/` (offline single HTML in `dist/`, format in `FORMAT.md`).
>
> **Butterfly (v18c)**: OUR arm stays on screen (owner: arms must not change): `butterflyArmMode` own_arms retargets the
> model's knife hand onto our arm (IK + knuckle-frame hand match + finger directions) and moves the model so its knife sits
> in our hand; inspect = model 8.67-12.31 s (owner's pick); 4x spline resample + speed trails for the flips (owner: show
> the flung inertia). v18d: BF draw + inspect 20 % faster (segment `rate` 1.2). v18e: M9 spin draw
> (flicked off the palm, one full turn, caught) + unique light/heavy for M9 (diagonal / backhand / thrust+twist) and the
> karambit (inward hook / backhand rip / overhead raking hook); agent generators in scratchpad m9agent/gen.py (not in repo).
> v19b knife draw wind-up (2027-01-01, sniper; owner: "开枪以后迅速切刀…切出来就直接攻击了…切刀有一个前摇…一定得等那个切刀的进度跑完"):
> a knife cannot attack until its deploy clip has played through, switch delay included (M9 0.60 s, butterfly 0.67 s,
> karambit 0.86 s at speed 1). `weapons/knife-sim.js`: `wind` = the deploy on its own clock (advanceClip, so timeScale /
> flip windows / animSpeed apply), `attack()` refuses while it runs, `canAttack` / `winding` getters, `R` does nothing during
> the deploy (it used to skip to idle), `F` still starts the inspect after 0.13 s but does not end the wind-up sooner.
> `index.js`: a click / right click / `E` during the draw is dropped (not buffered); hold-to-slash (`S.slashHold`) only
> follows a press that started a slash and is cleared on every weapon switch, so a button held from the rifle shot or
> through a knife switch never slashes by itself (the old `swings > 0` test let it). The original knife brief said
> "严禁锁输入"; this owner request overrides it for attacks during the draw only (switch and inspect stay instant).
> Smoke (scratchpad windup/smoke.mjs, 26 checks, 0 errors): wind-up 36 / 41 / 52 frames = expected, held button from the
> rifle never slashes, click after the draw slashes, R ignored, F keeps the wind-up, heavy / E dropped, hold-to-slash works.
> v19c weapon skins, framework (2027-01-01, sniper; owner: "三把刀每把刀设计二十种皮肤…狙击枪也涉及二十种皮肤…A 级要有击杀特效和音效"):
> `src/modes/sniper/skins/` (`DESIGN.md` = the design, README section 皮肤 Skins = how to add a theme). 4 weapons (rifle,
> M9, BF, KB) x 21 looks (默认 + C01-C10 + B01-B05 + A01-A05), the same 20 themes on every weapon, all names and designs
> original (Boston / campus themes). Weapon only (arms never change); the airdrop gold wins while on and gives the skin
> back. Finishes = canvas-painted tileable textures on one shared MeshStandardMaterial shader (no UVs needed), warmed up at
> mode entry (no program compiles at select / draw / inspect / kill). B: animated glow, draw sweep, coloured trail /
> tracer, equip shimmer. A: + own draw effect and sound, attack / shot layer, special inspect (per-weapon event timeline +
> flourish), kill effect (world, everyone, from the replicated `hit` event) + banner / feed emblem / edge tint /
> streak-escalating kill sound (killer only). Picker: key `B` or the lobby button 选择皮肤; saved in localStorage
> `neu-sniper-skin-<w>`; URL `?skin_rifle=A01&skin_m9=..&skin_bf=..&skin_kb=..`; 20-bit code over the network (hello /
> input / roster / snapshot slot 22); bots pick seeded skins. Done in v19c: C01-C10, B01 霓虹夜 Neon Night, A01 哈士奇之魂
> Husky Spirit on all 4 weapons. B02-B05 / A02-A05 are placeholders (`wip: true`), one file each
> (`themes/b02-glacier.js` .. `themes/a05-hologram.js`, re-exporting `themes/wip.js`) until the content agents land.
> Checks: 0 console errors, gold precedence, two-page network test, wind-up smoke 26/26 with A01; effects <= +4 draw
> calls, 0 at rest.
> v20 skins complete (2027-01-02): B02 冰川 Glacier, B03 熔岩 Magma, B04 电路 Circuit, B05 极光 Aurora, A02 东北风暴
> Nor'easter, A03 星海 Stellar Tide, A04 熔炉 Foundry, A05 全息 Hologram replaced the placeholders (no theme imports
> `wip.js` any more); engine extensions in `skins/ENGINE_NOTES.md`, open requests in `ENGINE_REQUESTS_A2.md` / `_B.md`.
> Smoke on the release build: 4 weapons x 21 looks cycled, 0 errors. Agent reports: `research/handoff/reports/skins*`.
> v20 perf pass (2027-01-02; the owner's perf request is verbatim in `research/handoff/rules/perf-PERF_RULES.md`):
> master switch `?perfpass=0` = exactly 4fb9ab8's behaviour (Snell guard: 0 px). Memory churn fixes (`?leakfix=0`;
> life sim, trains, walkable loops, sniper hitreg), perf panel (`src/core/perfpanel.js`: key I, `?perf=1`, G panel
> switch), shader + first-draw warm-up (`src/core/warmup.js`, `?precompile=0`), shadow policy with a static / moving
> split (`src/core/shadows.js`, `?shpol=0`, `?shsplit=0`; game modes keep the old policy), Medium preset (`?medium=0`),
> pixel-ratio cap 1.5 (`?prcap=0`), watchdog median sampling (`?wdmed=0`), PMREM reuse (`?pmremreuse=0`), walkable grid
> index, GTAO early-outs (`?aofast=0`), shared GLB texture sources (`src/world/lib/texShare.js`, `?perftex=0`), train
> car culling (`?perftrain=0`), LOD band / drape refresh (`?perfband=0`). Details, numbers and what was left:
> `research/handoff/HANDOFF_2027-01-02.md` §6.1 and the P1 / P2 / P3 reports; texture compression advice for the owner
> in `research/handoff/reports/perf-P3_REPORT.md` §1.
> v19 kart items (2027-01-01, kart; owner: "卡丁车道具" with the ten-GLB item pack): the files are in
> `assets/glb/kart/items/` unmodified. `src/modes/kart/itemModels.js` parses them once per visit, alongside the
> vehicles; a file that fails keeps its placeholder look and is never fatal. Templates are baked and merged per
> material; Idle / Jump are sampled with createInterpolant (no mixer); objects / instanced sets share them; HUD icons
> render in the background with a temporary renderer (ACES, sRGB, RoomEnvironment PMREM, 128 px, then disposed) and
> stay cached for the page. Looks: item box = ResMailBox (own Idle phase, Jump on respawn); 冰咖啡 single / triple
> boost (a cup pops on use; three cups orbit the kart, one drops per use); 黄金浓缩咖啡 golden_turbo and 冠军奖杯
> invincible_star float above the kart (the glow stays); 冰球 / 追踪冰球 straight / homing projectiles slide flat and
> spin; 黑冰块 slip_trap sits on a translucent patch; TrafficCones outside the sharpest corners (decoration, no
> colliders). Shield / ink / lightning / cruise rocket / leader drone keep their looks. Coins (`coins.js`, HuskyCoin
> = 1, HuskyCard = 3, `RACE.coins`): max 10, +0.5 % top speed each, a hit or a lightning shrink costs 3 (a spill of
> up to 3 that fades), respawn 10 s, AI collects, 0 on restart; HUD counter left of the item slot. A 2-frame shader
> warm-up keeps first use from compiling. `?kartitems=0` = placeholder looks; hooks `__kart.coins`,
> `__kart.itemModels`. Checks (smoke on the merged build): 10/10 models, 0 page / console errors, GPU memory back to
> the untouched numbers after enter / exit twice, draw calls 160 -> 171 at the same camera. README "Item models" and
> "Coins". The pack's mapping file uses another game's item names: never copy them; "Beanpot" stays only in the
> file name (the UI says 冠军奖杯 Trophy).
> v19 Ryder Hall + Ruggles busway deck (2027-01-01, world; owner: "Ryder Hall周围区域", later "抬高 Ruggles 平台" and
> "保留 18 级"): the ground behind Ryder Hall rises to Ruggles St (+3.1 m, DEM 2021) with the 18-riser stair (3.08 m) kept;
> the Ruggles busway deck (between the busway wall and the Orange Line trench, plus Ruggles St's north sidewalk and the
> apron SW of the trench) is raised +2.85 (busway exit) -> +3.55 m (trench NE end), within 0.07 m of the DEM, so it meets
> the stair top and Ruggles St with no step. The game's station and Ruggles St beyond the deck stay at grade, so the north
> sidewalk and the apron ramp down with Ruggles St, and the deck's NE end is a 3.8 m retaining wall + railing facing the
> at-grade forecourt in front of the wing (the real deck continues; spec.md open point). Code:
> `src/world/lib/terrainDrape.js` (a raised zone is a walkable pit: flat ground layers < 0.3 m are stencil-cut and redrawn
> displaced, tall meshes / instances in the zone move; pits / greenline / life / weather / far proxies and the
> site-ryder / ruggles-station / ryder-hall / west-village-e modules are excluded; `ctx.groundOffset` lifts cars / vans);
> `src/world/b/westvillage/site-ryder.js` + `_site-ryder/`: `field.js` is the two-layer height field (inside the stair
> polygon 0, the Ruggles St tie-in strip the main grid, the deck keep the deck grid, the west keep the main grid, else 0),
> `terrain.json` from `research/buildings/site-ryder/terrain.py`, `plan.json` + `site.js` (stair walkable, 466 segment
> colliders, parked vans) from `plan.py`, GLB from `build_blend.py` (15 materials, one texture generated by the script).
> Retaining walls / deck pit wall / railings come from the terrain creases (`crease_kind` wall / pit / none / stair).
> Shared-data hand edits: `ground/plan.js` (RYD_* lot, lawns, shrub beds), `ground/markings/plan2d.js` + `life/roadLayout.js`
> (Leon St centre line, no-parking Ryder kerb), `core/_site/data.js` (Centennial walk edge), `streetscape/greenery` (LiDAR
> crowns, hidden fill trees, raised ground counts as ground), `streetscape/lamps-furniture` (the walkway bin pair moved
> off the shrub bed, furniture at grade on the groundplan lawns, two black campus hydrants, one moved to the island nose),
> `life/traffic.js` (cars follow raised ground), `life/people.js` WALK_CUT (Ruggles St south sidewalk along the strip
> wall, busway footway at the deck's NE end wall). Pipeline, sources and open points (busway wall height, deck NE end,
> fence length, riser count): `research/buildings/site-ryder/spec.md`.
> v19 knife sounds (2027-01-01, sniper): every knife has 10 selectable sound styles (owner: "三把刀都给我十种切刀的声音";
> karambit = metal + the blade tearing the air, crisp -> dull; butterfly = crisp metal-on-metal clacks, the old ones
> sounded like plastic; M9 = the karambit's ten, played lower and heavier). Code: `src/modes/sniper/knives/foley/`
> (`kit.js` recipes, `blade-sounds.js`, `butterfly-sounds.js`, `index.js` lists / defaults / keys); the engine keeps
> the style per knife (`engine.setStyle(key, i)`, synths read `opts.style`), roll-off 9.5 -> 13 kHz, 10 voices. F7 panel
> has tabs 枪声 / 爪刀 / 蝴蝶刀 / M9 (▶ 切刀 = the draw clip's sounds, 检视 = the inspect's); lobby rows 刀声; saved in
> localStorage `neu-sniper-knifesound-<KB|BF|M9>`, `?kbsound= / ?bfsound= / ?m9sound=1..10`. Levels trimmed per style from
> offline A-weighted measurements (README 刀声 Knife sounds). Hooks: `__sniper.knifeSound.{get,set,preview,panel,stats}`.
> v18i (2027-01-01, kart vehicles): the karts are the owner's four campus vehicles (`assets/glb/kart/`, `src/modes/kart/vehicles.js`):
> 设施部电瓶车 golf / 校警巡逻车 patrol / 绿线小电车 trolley / 红眼接驳车 shuttle, scale 0.8, no separate driver, all drive the same.
> The files have only a `Jump` clip (no turn clips, though the owner's message said they contain turns): turning is done on their
> rig (front pivots ±28°, steering wheel 120°, wheel spin); turn clips named like TurnLeft/TurnRight would be used automatically.
> Jump: synced to the drift hop and scaled to 0.5 m in the race, whole clip in the showroom; the golf/trolley one-frame drop is
> smoothed at load. Each vehicle = skinned meshes per material (7–14 draws), far model beyond 20 m (AI only), pennant + ball in
> the racer colour. 选车 select screen first (`select.js`; ←/→, Space jump, Enter start, Esc back; pause/results 换车;
> `?kartcar=`; saved in `neu.kart.vehicle`). Asset edits: patrol + shuttle grille/rear car-maker oval -> plain badge, body
> textures 2048×1024 -> 1024×512 (originals untouched in scratch; golf + trolley as supplied). Checks: 2 enter/exit cycles
> return to the same GPU counts; start grid 304 draw calls (old karts 213). README "Campus vehicles" has the details.
>
> v18h (2027-01-01, sniper sound): default shot sound = 3 消音器 Suppressed (`DEFAULT_SHOT_STYLE` in `index.js`; the
> localStorage key is now `neu-sniper-shotsound-v2`, so older saved picks don't override it). The bolt cycle after each shot
> is silent: `SNIPER.boltSound: false` (`weapons/sniper.js`) gates `audio.bolt()` and the bolt half of ▶ preview; the reload
> keeps its out / in / bolt sounds. Owner asked for only the report, no 拉栓 after it. Set `boltSound: true` to undo.
>
> v18g (2027-01-01, sniper): heads smaller (DIM.headR 0.27 -> 0.165, head hitbox 0.29 -> 0.185, standing height 2.31 -> 2.05 m;
> bots aim at the animated head joint); 10 synthesised shot-sound styles (`audio.js` STYLES, lobby row + F7 panel
> `sound-panel.js`, saved in localStorage, `?shotsound=1..10`, soft clipper after the compressor); 训练场 Training range
> (`training.js`, lobby button / `?training=1` / `?sniperauto=training`: dummies at 10–70 m, 2 strafers, crouch, peeker,
> respawn 1.5 s, god mode, endless-ammo toggle, Backspace reset, hit panel + damage numbers). Owner judges the sounds by ear.
> Ryder Hall surroundings (terrain raise, site model, ground data) is in progress in the worktree, not in v18g.
>
> v18f: M9 draw starts mid-air (the old t=0.257 pose; everything before it cut) and is 20 % faster: 0.9 s -> 0.536 s,
> resampled by `tools/blender/knives/retime_clip.py --from=0.257 --rate=1.2` (same curve rules as vm_common; checked:
> frame 0 = old 0.257 pose, max deviation 0.12 mm / 0.06 deg); drag sound dropped from the draw; m9.glb re-baked (deterministic).
>
> **Butterfly = owner-supplied model (2026-12-31, v18b)**: `assets/models/butterfly_knife.glb` = "FPS butterfly knife" by
> BURNER (Sketchfab, CC-BY-4.0, credit in `research/ATTRIBUTION.md` + sniper README + package 说明.txt; keep the credit).
> One 33.5 s take, cut by time through `externalGlb.profiles` in the butterfly `anim.json` (loader:
> `knives/butterfly/external-glb.js`, segments / keys / eye / armMesh). BF clip lengths + events retimed to it (inspect 4.2 s,
> rare 7.9 s, rareDeploy 0). The knife-suite checks that compare BF sounds with the OWN rig's motion are now stale for BF
> (the own rig is hidden); not re-run (owner: "不用跑测试了").
>
> **In progress**: (1) weapon skins: 20 per knife + 20 for the rifle (owner 2027-01-01: tiers C 10 / B 5 / A 5, C like the
> classic tactical-shooter finishes, B / A like the hero-shooter premium tiers with effects, A with sound + special inspect
> + kill effect and sound; all names and designs original): framework, C tier, B01 and A01 are in (v19c); B02-B05 and
> A02-A05 (with engine additions: dissolve / heat / scan / glitch uniforms, bounce, bolt / ring, surface emission) are
> being written; (2) the area from Snell / Hayden to Ryder / West Village: greenery, trees, roads, kerbs, ground relief,
> streetscape, building audit (owner: never touch Snell Library or its terrain). Survey, scope map and plan: sub-areas
> A-G, Snell exclusion X (never-touch file list), P0 Snell guard (`tools/gate/snellguard.mjs`), P1 shared systems
> (trees, kerbs / ramps / aprons / surfaces, furniture), P2 Ryder-standard site modules (West Village south first).
> P0 is in: `flock <scratch>/game.lock node tools/gate/snellguard.mjs --check --build=<dir>` (exit 0 pass, 1 = something
> changed inside X, 2 = something changed outside the region; 2-4 min; README in `tools/gate`). It compares surfaces
> (0.25 m height grid in X, 1 / 4 m outside), walkable, colliders, tree / lamp / furniture instances, exact triangle hashes
> of the Snell modules, 3 fixed renders and the sha1 of the never-touch files, so re-cut ground tiles give no false alarm.
> Run it on every west-campus integration; accepting an OUT change means recording a new baseline (with the zones file).
> Pre-existing, left alone because X is never touched: a z-fight of two paving materials inside X around (64, 169).
> S1 trees is in (survey, polygons and scope map: `research/area-west/`): `greenery/index.js` §4c "west pass" plants the
> 2024 LiDAR crowns that had no tree inside the region only (campus trunk rules; crowns fitted to the region edge so
> nothing overhangs OUT), which breaks the old deadlock (greenery skipped West Village because campusSouth used to plant
> it, and campusSouth had stopped). Evergreens only where a photo shows one (4 spruce; 28 Ruggles St pin oaks from
> Mapillary). §4b `ctx.treeClaims`: a site module gives a keep-out polygon + its own tree list (base y for decks /
> mounds; trunk collider y..y+3); greenery still draws them (batched, seasons). `campusSouth/landscape.js`: the invented
> lawn-centre planters (hedge ring + 8 benches) and the 3 fixed West Village benches are gone.
> The `.agent/sniper` tests run on the module API (`knife-suite.mjs`: sound vs motion sync
> per lock event, blade clearance, karambit ring, butterfly hinges, tip on screen, IDLE framing, FOV, deploy -> inspect
> gate, return clip, cancel matrix incl. fast F/R and Q spam, rare odds per knife; `http-check.mjs`: local HTTP server,
> real keys, F8 panel options, gold x3, culling flicker). Interrupt fades have a floor (`tune.blendLimit`, see the
> sniper README). Waiting on the owner: v18f knife feedback; per-item looks for the airdrop (3 of 4 items show a gold rifle,
> which read as "always the gold rifle" in v15; proposal: Pulse red, Sky Pack sky blue), kart odds feedback (D0 gives
> slip_trap 40 % / straight_proj 30 %; anti-bagging hands out exactly those weak items).
>
> **Open items**: Columbus garage footbridge west stair (needs 3 owner photos), court-28 island bed too high,
> some steep slopes, Blackman NE stoop plate, low preset has no new materials, Mother Church close-up costs ~+20 % on high.


Read this file first. **Current lane A state and handoff: `LANE_A_HANDOFF.md`.** Any AI (Claude Code, Antigravity, anything else) that pulls this repo
should be able to continue the work at the same standard, from where it stopped.

## 1. Goal
An explorable 1:1 3D reproduction of Northeastern University's Boston campus, in the browser
(three.js r170). It covers every academic building, the Green Line (E branch, plus the Orange Line
at Ruggles), the shops on the surrounding streets, all street furniture, and the Boston skyline in
the distance. The standard is **1:1**: footprints, heights, facade rhythm, materials and colours
have to match reality, checked against reference photos with side-by-side compares.

## 2. Repo map
| Path | What |
|---|---|
| `ARCHITECTURE.md` | Engine architecture, the module contract, coordinates (origin 42.3398N 71.0892W, x=east, z=south, y=up, metres) |
| `src/world/b/<region>/<slug>.js` | One module per building (auto-registered in `_registry.js`) |
| `src/world/b/<region>/_kit/` | Region-shared materials and atlases (shared by agents of that region: edit with care) |
| `src/world/shopblocks/` | Shop block faces |
| `src/world/streetscape/` | Roads, markings, signals, signs, greenery, lamps, benches, fences, bus stops, GL track |
| `src/world/lib/` | `bpda.js` (BPDA 3D model loader), `facadeKit.js` |
| `research/dispatch/_tracker.md` | **The status of record**: every building/sub-task, owner, status |
| `research/dispatch/<region>/*.md` | Per-building briefs (`_common.md` = the region's shared rules) |
| `research/regions/<region>.md` | Region lead logs and lessons learned |
| `research/buildings/<slug>/` | spec.md, BPDA obj, game shots, compares |
| `research/streets.md`, `research/streets/` | Street facts and MBTA data |
| `research/ATTRIBUTION.md` | Every external source used. **Append to it whenever you use one** |
| `.claude/skills/photo-to-model/` | The 2D→3D skill: fetch_mapillary.py, fetch_refs.py, aerial.py, compare.py, groundplan.py, bpda_info.py |
| `tools/` | build.mjs, shot.mjs (screenshots), check-overlaps.py, export-glb.mjs (game → GLB) |
| `assets/blender/<region>/<slug>.blend` | **Blender source of truth for geometry** (from 2026-12-18) |
| `assets/glb/<region>/<slug>.glb` | Game geometry exported from the .blend; swaps in for the module's JS meshes automatically |
| `tools/blender/` | setup.sh, start-blender-mcp.sh, glb2blend.py, blend2glb.py, bmcp.py |
| `.claude/skills/blender-model/` | **The Blender workflow, required for every modelling change** |
| `.mcp.json` | Registers the Blender MCP server (telemetry off) |

Not in git (re-create locally): `node_modules/` (`npm ci`), `dist/` (build), `.agent/` (scratch),
`research/raw/` (BPDA DXF/zip, re-downloadable from the BPDA 3D data portal),
`research/buildings/*/mapillary|refs/` (re-fetch with the skill scripts), and all Esri/aerial
imagery (reference only, not redistributable).

## 2b. Blender workflow (all 3D modelling, from 2026-12-18)
All modelling and geometry changes are done in **Blender**, not by hand-writing coordinates in JS.
Read `.claude/skills/blender-model/SKILL.md`. In short: `bash tools/blender/setup.sh` once; edit
`assets/blender/<region>/<slug>.blend` (headless bpy scripts for parallel agents, or Blender MCP for
interactive work); export with `tools/blender/blend2glb.py` to `assets/glb/<region>/<slug>.glb`; build;
compare. The JS module keeps colliders, labels, doors and POIs only.

## 3. Build and check
```
npm ci
node tools/build.mjs --out=.agent/main                       # full build
node tools/build.mjs --out=.agent/x --only=<slug>            # minimal build for one module
node tools/shot.mjs out.png "x,y,z,yawDeg,pitchDeg" [hours] 960 540 --dir=.agent/x
python3 tools/check-overlaps.py                              # must report 0 overlapping ids
node tools/build.mjs --single                                # final single-file game
```

## 4. Standards (non-negotiable)
1. **1:1.** Footprint from BPDA groundplan/OSM. Height from BPDA. Facade bay count, materials,
   colours and signage from photos.
2. **Review loop** for each building:
   1. Agent builds.
   2. Agent produces `compare-*.png` (reference | game | blend, 960×540 shots), a top-down compare
      over the aerial rect, and a night shot.
   3. Region lead reviews and returns ACCEPT or a numbered fix list.
   4. Repeat until accepted, then the tracker row becomes `ACCEPTED (rN)`.
3. Agents edit **only their own module and files**, and only append to ATTRIBUTION.md. Shared kits
   change only with the region lead's OK.
4. Never ship a module that throws. Keep builds minimal (`--only`) and screenshots at 960×540.
5. **Sources:**
   - **No Google** imagery or APIs (Street View, Maps, etc.): ToS.
   - Mapillary (CC-BY-SA) is fine for reference. The token lives in the environment's network
     secret and is never written to any file.
   - BPDA is public domain. Wikimedia needs its licence noted.
   - Esri and Northeastern Global News photos are **reference only**: never embedded in game
     assets, never committed.
6. **Never commit secrets** (API keys, tokens) or personal data.
7. Optional reference for roads, greenery, bridges and stairs: the NEU ArcGIS campus map
   https://experience.arcgis.com/experience/b24181de18b74d20a369865de2a44ef3/page/Boston-Campus?views=Layers
   Leads decide whether to use it. The stitched map must match the real campus.

## 5. Division of work
- Regions and their leads: core, north, east, fenway, columbus, westvillage, plus streetscape (7 sub-lanes).
- Every building has a brief in `research/dispatch/<region>/<slug>.md`; shops are grouped by block face.
- Status, queue and POLISH/LATER notes live in `research/dispatch/_tracker.md`.
- **Lanes between AIs (no overlap!):** see `research/dispatch/LANES.md`.

## 6. Handoff protocol (multiple AIs)
- `STATUS.md` holds the heartbeat: whoever is working updates `LAST_PUSH_UTC`, `MAIN_STATE` and
  what is in flight, on every push.
- **Push often:**
  - after every accepted building, at least every ~30 min of work, and always when quota or
    context is nearly used up;
  - `git pull --rebase` before each push;
  - commit only files in your lane.
- To claim a task, change its tracker row to `IN PROGRESS (<who>)` and push *before* starting work.
- Commit messages: `<lane>: <slug> <what>`, e.g. `core: snell-eng r2 fixes`.
