# skins-B report: B02 冰川 Glacier, B03 熔岩 Magma, B04 电路 Circuit, B05 极光 Aurora

All four B themes are done on all four weapons: 狙击枪 rifle, M9 刺刀 bayonet, 蝴蝶刀 butterfly (the owner's GLB) and
爪刀 karambit. Each is a full theme: it does not use `wip.js` and does not show the WIP mark. Files (all under
`wt18c/src/modes/sniper/skins/`):

| theme | file | textures (vm) | particles | sounds |
|---|---|---|---|---|
| B02 冰川 Glacier | `themes/b02-glacier.js` | primary 256² albedo + data, handle 128² ×2, trim (rime) 128² ×2, butterfly handles (rime) 128² ×2 | vapour 12 + 36/s ×0.7 s (≤ 37 alive), 8 draw sparkles; inspect 7 × (6 ice needles + 2 glints) + 1 tip glint | `B02:draw`, `B02:frost`, `B02:glint` |
| B03 熔岩 Magma | `themes/b03-magma.js` | primary 256² ×2, basalt handle 128² ×2 | 30/s ×0.6 s embers + 6 sparks; inspect 6 + 12 embers | `B03:draw`, `B03:flare` |
| B04 电路 Circuit | `themes/b04-circuit.js` | primary 512² ×2 (the board needs the resolution for the traces), dark board 256² ×2 | 22/s ×0.45 s sparks; inspect 10 tip sparks | `B04:boot`, `B04:data` |
| B05 极光 Aurora | `themes/b05-aurora.js` | primary 256² ×2, midnight handle 128² | 34/s ×0.8 s motes + 6 star glints; inspect 30/s ×0.9 s motes | `B05:draw`, `B05:chime` |

Engine requests went to `ENGINE_REQUESTS_B.md`. skins-A1 built the first four (B inspect events, `ctx.sweep(dur, k)`
honours k, `fx.run`, `fx.inspectPulse`; see `ENGINE_NOTES.md`) and fixed the butterfly turntable bug I reported (5).
Requests 6 (let the swing trail's inner colour show) and 7 (a soft wisp particle for vapour) are open; the themes
work without them.

## B02 冰川 Glacier (`themes/b02-glacier.js`)

- **Finish.** Glacier ice that looks deep rather than painted. The body is a dark-to-pale blue ramp with inner
  cloudiness. Fracture planes sit at two depths: deep soft cracks, each with a "shelf" of light stepping off to one side
  (a tilted plane inside the ice) and a refracted light edge, plus crisp white surface cracks with a shadow. Feathery
  frost ferns grow in the frosty patches with a rime haze and fine speckles; there are a few air bubbles. The layer
  `space` shows the same ice again 3 cm deeper with parallax, so the crack layers shift against each other as the
  weapon turns. That is the "translucent" read without a transparent material. Clear ice is glossy (rough 0.1, the
  studio reflections slide over it) and frost is matte (data R). The fresnel edge is pale ice. Glow A is the deep
  cracks' cold light breathing slowly, with the swell running grip → tip. Glow B is 95 sparkles twinkling fast, 8 % of
  them four-point glints.
- **Parts.** Handle/grip: frosted steel-blue with a few light cracks. Guard and rings: polished ice-silver. Trim (the
  karambit's big ring and frame, the bayonet's spine strip and pommel): white rime grown over polished silver, with its
  own sparkles. It has its own small texture, so the karambit ring reads as frosted rather than as plain steel. On the
  rifle the scope lens stays glass (PART_ROLES).
- **Draw.** Cold vapour pours off the blade: a faint sheet of 12 soft dots hugging the weapon, then a stream (36/s
  for 0.7 s) of wisps that peel off, curl round the weapon and sink (cold air falls). The dots are small, faint
  (alpha 0.12–0.13) and many, so they overlap into a haze instead of separate discs. They are normal-blended, so the
  vapour reads against the bright sky and the dark picker alike, and they ride with the weapon's middle, so the haze
  stays round the blade through the draw instead of being strewn along its path. Also 8 frost sparkles along the
  blade and a cold glow sweep (k 0.6). Sound: the tier shimmer plus `B02:draw`, a high airy whoosh, a frosty crackle
  (10 tiny clicks) and a glassy two-note ping.
- **Trail / tracer / flash:** ice white (`#bff2ff` → white, tracer `#cfefff`, flash `#d8f6ff`).
- **Inspect.** Frost creeps from the grip to the tip: 7 bands, 0.11 s apart, of ice needles (thin rotated shards that
  grow as they fade in) and tiny glints, stuck to the surface and riding the inspect motion, with `B02:frost` (crackle
  plus icy air). Then a glint runs up the weapon (`ctx.scan`, a narrow pale band) and flares at the tip with
  `B02:glint` (a glassy ping). Soft glint run bands (`fx.run [2, 1.2, 10]`) pass over the cracks meanwhile.

## B03 熔岩 Magma (`themes/b03-magma.js`)

- **Finish.** Glossy obsidian plates split by molten cracks. The plates come from a tileable, domain-warped Voronoi
  (F2 − F1). The crack width varies along the fissures, from hairline branches to wide rivers, and hairline cracks sit
  inside some plates. Each plate has its own glassy tone. The crack albedo runs deep red → orange at the core. Glow A,
  the crack halo, breathes slowly (about a 5.5 s period) and its swell travels grip → tip. Glow B, the crack cores, is
  a static gradient that burns hotter toward the tip/muzzle (k 0.3 → 1.15). The silhouette edge glows like heated rock
  (fresnel `#ff6a1f`). The plates are glossy and the crust in the cracks is rough (data R).
- **Parts.** Handle: cooled pitted basalt with a few live embers that pulse (B mask). Guard and trim: dark iron with
  an ember rim light.
- **Draw.** A heat sweep (k 0.7). Embers lift off the surface and drift up with swirl and buoyancy (30/s for 0.6 s),
  plus 6 hot sparks along the weapon. Sound: the tier shimmer plus `B03:draw`, a soft low fire "whoomph" (low-passed
  noise swell and a sub glow) with a few crackles.
- **Trail / tracer / flash:** ember orange (`#ff3a0a` → `#ff6a1a`, tracer `#ff7a2a`, flash `#ffb347`).
- **Inspect.** The cracks flare in one broad wave rolling grip → tip (`fx.run [1.1, 1.2, 3.5]` on the crack masks,
  `inspectRun 1.5`). Embers puff off the grip as it starts, with `B03:flare` (a rising hot hiss with crackle). When the
  wave arrives, 12 embers burst off the tip with a short flash.

## B04 电路 Circuit (`themes/b04-circuit.js`)

- **Finish.** A green circuit board laid out on a 32-cell grid the way a real one is, not noise. It has buses of
  parallel traces with 45° chamfered turns and staggered end vias, SMD pads, a chip footprint with pins and traces
  leaving the pin groups, two-pad parts with silkscreen outlines, stitching vias, test points and small LEDs. The
  silkscreen is white and carries no text; vias and pads are gold. Everything is tileable: occupancy wraps around, so
  nothing overlaps across the tile edge. Glow A: light pulses travel grip → tip along the live traces (about 55 % of
  the buses, with a soft halo). Glow B: the vias, pads and LEDs of those traces blink in a slower counter-wave. Mask and
  copper are satin; pads, vias and pins are metal (data R). The texture is 512² so the traces stay crisp; it is mipped,
  with anisotropy 4 and no shimmer in the turntable.
- **Parts.** Handle: a dark board with copper traces, a few of them live, so the handles pulse green too. This matters
  most on the butterfly, whose handles fill the idle pose. Guard and rings: gold plating. Trim: deeper gold (a gold
  karambit ring).
- **Draw.** A boot pulse from the grip: the glow sweep over the trace mask (k 0.8) plus green sparkles popping off
  (22/s for 0.45 s). Sound: the tier shimmer plus `B04:boot`, a soft rising hum, three quick low-passed square blips
  climbing and two tiny relay clicks.
- **Trail / tracer / flash:** green (`#1fd860` → `#3dff66`, tracer `#4dff9a`, flash `#9affc0`).
- **Inspect.** A data pulse races along the traces: thin, fast, sharp run bands (`fx.run [3, 3.4, 16]`,
  `inspectRun 1.6`) plus a second boot sweep with `B04:data` (a fast chirp run). Then 10 sparks at the tip and a short
  flash.

## B05 极光 Aurora (`themes/b05-aurora.js`)

- **Finish.** A deep navy night sky with faint stars and a few four-point bright ones. Aurora curtains fold diagonally
  through it. Each curtain has a sharp lower hem and rays fading upward: green-teal near the hem (glow A) turns violet
  higher up (glow B). The two front curtains are bright and sharp; the two back ones are dim, taller and lean violet,
  so they layer. Folds use integer frequencies along the diagonal (tileable), with a periodic warp so no two folds
  repeat. The diagonal reads the same on blades whose length maps to either texture axis. The whole sky drifts slowly
  over the metal (layer `flow`). Glow A drifts grip → tip and glow B tip → grip, so the curtains seem to shift against
  each other. Lacquered metal, with a soft blue fresnel.
- **Parts.** Handle: midnight blue with a few stars. Guard and rings: violet-tinted chrome. Trim: violet chrome with a
  teal rim light.
- **Draw.** An aurora shimmer sweep (slow, k 0.4), teal → violet motes drifting up and swirling (34/s for 0.8 s) and 6
  star glints. Sound: the tier shimmer plus `B05:draw`, a soft airy A-major chord (triangle plus a detuned sine per
  note) swelling in with a breath of high air.
- **Trail / tracer / flash:** teal → violet (`#3dffc8` → `#a070ff`, tracer `#5ef0d0`, flash `#b48cff`). The rifle
  shows both colours (a teal tracer, a violet flash). On the knives only the trail's outer colour shows today, so the
  swing reads violet (request 6).
- **Inspect.** The curtains brighten in one wide slow swell (`fx.run [1.2, 0.8, 2.5]`) and drift about 3× faster
  (`fx.inspectPulse 2.5`: the weapon's glow clock, and with it the layer flow, speeds up and then settles back). Motes
  rise with `B05:chime` (three soft rising sine notes), then a second slow shimmer sweep.

## Per-weapon adaptation

- One per-weapon layer override: B02 `weapons.BF.secondary` = the rime layer. The butterfly's handles fill most of
  its idle pose, and the frosted steel-blue handles read as dark navy there, close to Aurora's midnight handles. With
  rime-frosted silver handles the Glacier butterfly reads as frozen at a glance. The override costs one more 128² key
  (albedo + data, about 170 KB, a few ms of paint). No other overrides: each one paints its own texture key, so the
  themes adapt through the registry's part roles and the per-weapon texture scale (rifle 0.45×) instead.
- Patterns are drawn to read on both blade orientations: on the M9, karambit and rifle the length runs along texture
  v, on the butterfly along u. Glacier cracks and Magma plates are isotropic, Circuit uses 45°/90° routing, and
  Aurora runs on the diagonal.
- Inspect timings are per weapon, on each weapon's own inspect clock (`INSPECT_T` in every theme).
- Butterfly (GLB, mapped by bone): navaja blade → primary, mango handles → secondary, seguro latch → trim. Each
  theme gives the handles a designed look: rime silver (B02), pulsing basalt (B03), a dark board with live traces
  (B04), a starry midnight (B05).

## Sound

Every theme registers its sounds in `registerAudio(engine, key)` on the knife audio engine (WebAudio). They are
original and synthesised: filtered noise, a few sine/triangle/square tones and the kit's clicks. The draw plays the
tier's `shimmer` plus the theme's own draw sound; the inspect sounds play on the inspect events.

Loudness: each sound was rendered offline through the game's real master chain (`createAudio({ context:
OfflineAudioContext })`: master 0.7 → compressor → soft clipper), 2.5 s window (`skinsB/tools/s-loud.mjs`, harness
`SK.loud`).

| sound | peak dBFS | max 50 ms RMS dB |
|---|---|---|
| rifle shot (style 0) | −0.4 | −8.9 |
| rifle shot (style 2) | −1.3 | −14.1 |
| karambit unsheathe (foley) | −11.9 | −26.3 |
| M9 whoosh (foley) | −13.3 | −25.3 |
| tier `shimmer` | −28.3 | −38.6 |
| B01 `B01:buzz` (reference) | −26.4 | −37.5 |
| `B02:draw` / `B02:frost` / `B02:glint` | −26.5 / −28.4 / −37.6 | −38.2 / −44.9 / −45.6 |
| `B03:draw` / `B03:flare` | −25.8 / −32.6 | −33.2 / −44.2 |
| `B04:boot` / `B04:data` | −30.7 / −36.2 | −37.9 / −48.1 |
| `B05:draw` / `B05:chime` | −30.7 / −36.7 | −40.7 / −45.1 |

All of them sit 25 dB or more under the shot and 12 dB or more under the knife foley, in the same range as the tier
shimmer and B01. None clips. `B03:draw` has the most body (a low whoomph), but low frequencies sound quieter, so it is
not louder to the ear.

## Performance

Measured in the game build (headless Chromium on SwiftShader, 960×540) with `skinsB/tools/bshots.mjs`. The build
was deleted afterwards to free disk (rebuild: `cd wt18c && node tools/build.mjs --out=<dir>`).

- **Shader programs.** Entering the game: 261 programs, 37 draw calls. With every weapon warmed, trying all 21 looks on
  each of the four weapons (select, draw, inspect) added none: 274 → 274 on the rifle, M9, butterfly and karambit.
  The picker added none either (275 → 275, and 273 → 273 in the last build). The themes use only the layer fields the
  warmed skin program already has (`space`, `flow`, glow pulse / k, `run`, fresnel edge), so nothing compiles at
  select, draw, inspect or panel time.
- **Textures** (viewmodel, all four weapons wearing the look; painted once per key, cached, freed when unused):

  | look | canvases | memory | paint cold / warm (ms) |
  |---|---|---|---|
  | default | 5 | 427 KB | — |
  | B02 Glacier | 8 | 1621 KB | 207 / 124 |
  | B03 Magma | 4 | 1280 KB | 157 / 142 |
  | B04 Circuit | 4 | 3840 KB | 101 / 90 |
  | B05 Aurora | 3 | 1195 KB | 164 / 124 |
  | for reference: A02 / A03 / A04 | 5 / 5 / 7 | 1813 / 1877 / 1536 KB | 129 / 238 / 130 cold |

  B04 is the only 512² look: the board's thin traces, vias and pins need the resolution to stay crisp. With all four
  B looks on at once (one per weapon, in both orders) it is 22 canvases and about 6.6 MB. When the weapons go back to
  default, the cache is back to 5 textures / 427 KB (543 textures disposed over the whole run). Painting happens only
  when a look is selected (picker, lobby or `?skin_*`), never during a draw, inspect or kill.
- **Particles and draw calls.** The most viewmodel particles alive at once during a look's sequence (draw, inspect,
  attack; knives) were B02 56, B03 35, B04 10 and B05 43, of the 400-slot pool. B02's vapour keeps at most 37
  normal-blended particles alive (12 + 0.7 s × 36/s, of the 48 normal slots). Effect draw calls peaked at 1
  (budget 4). The effects are 0 draw calls when nothing is alive. The emitters take constant option objects, and the
  per-band inspect callbacks are built once at module load, so nothing is allocated per frame.
- **Default look**: unchanged (the themes only run when selected).

## Checks

All in the game build unless noted. Every run had 0 console errors; the only warnings were 20 campus-map warnings in
the wind-up smoke (see Known issues).

- **No new programs** at select / draw / inspect / picker: see above (`report-perf+prog+mem.json`).
- **Gold precedence** (`skinsB/tools/gold-b.mjs`, `out/gold.log`): rifle B02 → airdrop gold: 32/32 meshes gold and B02
  remembered; choosing B03 under gold keeps gold and remembers B03; gold ends → B03 on 30 meshes (the two scope-lens
  meshes stay glass). The same on M9 (B04 → B05), butterfly (B03 → B02) and karambit (B05 → B04). A bot
  wearing sniper B04 / knife B02 in third person goes gold and comes back. The arms are never touched (no arm mesh
  ever changes material). Back to default: the original materials on all meshes.
- **Knife wind-up smoke** (`windup-smoke.mjs` with `skin_rifle=B05&skin_m9=B02&skin_bf=B03&skin_kb=B04`):
  26 / 26 PASS, 0 FAILS, 0 errors (`out/windup.log`). The draw wind-up, the held-button rules, the inspect cancel,
  the knife switches and the heavy attack all behave the same with the B looks on.
- **Sound loudness**: see the table above (harness, offline through the real master chain).
- **Butterfly picker (fresh profile)** (`skinsB/tools/bfpv.mjs`, real card clicks): with skins-A1's fix in the build,
  the turntable wears the clicked look straight away (`finish:vm:pv:BF:B03:*`, `…B04:*`; before the fix it kept
  `Balisong_Tex`). Shots: `out/bfpv3/` (fixed) and `out/bfpv/` (the bug).
- `net.mjs` is skins-A1's check (my files do not touch the network code; the selection travels in the engine's
  `skinPack`).

## Shots

All under `/tmp/claude-0/s/457294319962/scratchpad/skinsB/out/`, 960×540 game frames:

- **Contact sheets** (all 21 looks per weapon: the idle viewmodel and the picker turntable; mine are not marked WIP):
  `full/sheet-rifle.png`, `full/sheet-M9.png`, `full/sheet-BF.png`, `full/sheet-KB.png`. Cells:
  `full/cells/<weapon>-<id>-vm.png` / `-pv.png`.
- **Sequences** (per theme and weapon: draw ×3, inspect ×3, attack ×2 / shot ×2): grids `full/seq-B02.jpg` …
  `full/seq-B05.jpg`; frames `full/<id>-<weapon>-draw1..3.jpg`, `-inspect1..3.jpg`, `-attack1..2.jpg` (knives),
  `-shot1..2.jpg` (rifle). The butterfly's attack frames were picked from a burst (`bfatk/`, frames 3 and 18 after
  the click), because its swing carries the blade out of view at the fixed offsets. The camera looks up at the sky so
  the particles read; that is the worst case for the additive trails (see Known issues). `B04-M9-attack1.jpg` shows
  a trail over a wall, where it keeps the theme colour.
- **Third person** (a bot's rifle in each look): `full/tp-default.png`, `full/tp-B02.png` … `full/tp-B05.png`.
- **Picker**: `full/panel-match-M9.png`, `full/panel-demo-1..3.png` (the turntable demo playing the inspect events).
- **Butterfly picker bug and fix**: `bfpv/` (before the fix), `bfpv3/` (after).
- **Harness frames** from the design passes: `demo-<weapon>.jpg`, `mist/` and `mistgrid-<weapon>-<bg>.jpg` (the
  draw-mist A/B: v0 = the build, v1 = big haze + wisps, v2 = big faint dots; at 0.15 / 0.35 / 0.6 / 0.9 s),
  `loud.log` (loudness, one JSON line per sound).

## What changed after looking at the frames

- **B02**: the butterfly's frosted steel-blue handles read as dark navy in its idle pose, close to Aurora. They now
  wear the rime (a per-weapon override). The inspect frost was five-point stars at first, which read as generic
  sparkle; it is now ice needles (thin rotated shards that grow as they fade in) with a few glints. The draw mist was
  big soft puffs, which read as grey smoke tufts (kind 7) and then as separate round "bokeh" discs (kind 0, 3.5–10 cm,
  24/s). It is now a faint haze of many small dots that rides with the blade and sinks. A harness A/B of two more
  variants (bigger, fainter dots; a big haze with small wisps inside; `out/mistgrid-*.jpg`) read no better (the big
  dots turn back into discs), so the build keeps the faint haze.
- **B04**: the handles were a plain dark board and the butterfly (mostly handle when idle) barely read as Circuit.
  The dark board now has a few live traces that pulse green.
- **B03 / B04 trails**: the visible (outer) trail colour was amber / mint and went almost white over light walls. It is
  now the saturated theme colour.
- **B02 / B04 painters**: each wrapped copy of a stroke is drawn only where it can touch the tile (the same pixels,
  fewer canvas calls).

## Known issues

- **Trails over a bright sky.** The swing trail is additive (engine design), so over the bright blue sky every trail
  colour goes pale (green turns cyan, orange turns pink-white). Over walls, trees and the ground it shows the theme
  colour. Only the trail's outer colour shows (`fx.trail[1]`; the inner edge is weighted 0.04), so I set B03's and
  B04's outer colours to the saturated theme colours (`#ff6a1a`, `#3dff66`; before, amber and mint went almost white
  over light walls). B05's teal inner colour does not show, only the violet: request 6.
- **Butterfly turntable in a fresh profile** (engine, request 5): the turntable showed the default butterfly until the
  held butterfly had worn a skin once. skins-A1 fixed it as proposed, and my fresh-profile check passes on the final
  build (`out/bfpv3/`). Listed here only because skins-A1 still marks it IN TEST.
- **B02's draw vapour is subtle.** It reads as a faint cold haze round the blade rather than curling plumes. With
  kind 0 dots and 48 normal slots, a denser or brighter mist turns back into separate discs (see the A/B). Request 7
  asks for a soft wisp particle that would let it curl; the change in B02 would be one line.
- **Paint time.** Selecting a B look paints for 90–140 ms (warm) in this container (SwiftShader on 4 shared CPUs), in
  the same range as the A tier (A02 116, A03 179, A04 89 ms warm). It happens once per look at selection, never during
  a draw, inspect or kill. A player who changes looks mid-match in the picker gets a one-off hitch of that size.
- **Butterfly attack.** The butterfly's GLB draws its own speed trails (in the skin's colours inside attack windows),
  not the engine ribbon, and its owner-approved swing carries the blade out of view for part of the slash.
- **Lobby picker screenshot missing.** The last picker run stopped at the lobby screenshot: my script's
  `scrollIntoViewIfNeeded` timed out waiting for the animated lobby button to be "stable". The picker checks before it
  had passed (no new programs, 0 errors); this is a test-script limit, not a game error.
- **World warnings in the wind-up smoke**: 20 `campusCore: missing w…` warnings from the campus map data (another
  team's area), not from the skins.

## Engine requests (`src/modes/sniper/skins/ENGINE_REQUESTS_B.md`)

| # | request | state (`ENGINE_NOTES.md`) |
|---|---|---|
| 1 | B-tier inspect events (`theme.inspect[w].events`) | READY, used by all four themes |
| 2 | `ctx.sweep(dur, k)` honours k | READY, used (k 0.35–0.8) |
| 3 | run-band shape per theme (`fx.run`) | READY, used |
| 4 | glow clock speed-up while inspecting (`fx.inspectPulse`) | READY, used by B05 |
| 5 | bug: butterfly turntable shows the default finish in a fresh profile | fixed by skins-A1 as proposed; passes my fresh-profile check (`out/bfpv3/`) |
| 6 | swing trail: let the inner colour show (`fx.trailInner`) | open (nice to have; B05's teal) |
| 7 | a soft "wisp" particle for vapour | open (nice to have; B02's draw mist) |
