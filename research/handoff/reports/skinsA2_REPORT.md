# skins-A2 report: A04 熔炉 Foundry, A05 全息 Hologram

## Files
- `src/modes/sniper/skins/themes/a04-foundry.js` (A04, replaces the WIP placeholder; no `wip.js` import)
- `src/modes/sniper/skins/themes/a05-hologram.js` (A05, replaces the WIP placeholder; no `wip.js` import)
- `src/modes/sniper/skins/ENGINE_REQUESTS_A2.md` (requests to skins-A1, with a status table)

Nothing else in the worktree was touched (no engine file, other theme, `wip.js` or `registry.js`). No git writes.
Scratch: `/tmp/claude-0/s/457294319962/scratchpad/skinsA/a2/` (tools, shots, audio lab, this report).

Engine features used (all `READY:` in `ENGINE_NOTES.md` at hand-in): `ctx.dissolve / heat / scan / glitch`, the layer
fields `glow.flicker` and `sheen`, particle kinds 5 voxel / 6 glyph / 8 streak / 9 cloud, `blend: 'normal'`, `bounce`,
`vm.along / gather / stream / at`, `vm.ring` (follow the weapon) and world rings (flat, `fill`, dashes, a moving
centre), `world.emitSolid / ground / body / eye`, `ctx.after`, `fx.attackFx / shotFx`, `fx.inspectRun`. Nothing IN
TEST or PLANNED is called. The butterfly blade tip (my request #8, READY) is not a call: it moves the butterfly's
grip → tip axis onto the blade; both looks are tuned for it and were checked with it in the build.

## A04 熔炉 Foundry — design
**Finish** (4 layers, canvas-painted once, ≤ 256², cached by the engine):
- primary "forged iron": a folded pattern-weld field (8 warped diagonal folds per tile, integer periods so it tiles),
  a dark iron ramp `#1f2125 → #80858e`, hammer dents, forge scale, grain. Every fourth fold is a weld seam, broken up
  by noise: glow A ember orange (halo) and glow B a white-yellow core, pulsing in waves that crawl grip → tip
  (`pulse [1.8, 7, 3.2, 14]`). Rough / metal follow the folds (data R).
- secondary "blackened knurl" (grips, the rifle barrel): diagonal knurl with a few ember specks (glow A).
- accent "bronze" fittings (guards, rings); trim "tempered steel" (a faint straw → violet → blue temper tint).

**Draw** (every weapon): four spark showers (kind 8 streaks + small hot dots) thrown off the guard / receiver, timed
per weapon so they happen where the weapon is on screen (the M9 spin draw from 0 s, the butterfly from 0.2 s); the
blade / barrel glows dull red to orange as if fresh from the forge and cools in 0.65 s (engine heat track with a
front from the tip: the blade / barrel only, the grip stays iron); embers lift off the surface. The karambit's glow
starts at 0.5 s, once its turn round the finger ring has settled in the hand (during the turn the engine's axis does
not follow the knife: request #10), so its draw reads sparks while it turns, then the blade flushes orange and cools.
`A04:draw`: a forge whoomp, a bright shing (anvil partials) and a crackle.

**Attack / shot:** `A04:swing` / `A04:shot`: a hot metallic ring (an inharmonic anvil partial set) with a sizzle and a
crackle. Visual layer: 7 sparks off the edge (knives); 8 sparks off the muzzle and a dull-red muzzle glow that cools
in 1.4 s (rifle: heat with a front 0.3 from the tip).

**Special inspect** (a timeline per weapon on the inspect clock, plus one flourish):
- heat: the hot zone grows from the tip back along the blade / barrel to the guard / receiver (heat `frontKeys`,
  soft edge) while the level climbs dull red → orange → yellow, white at the tip by the quench (bias 0.6: white tip,
  yellow → orange → red towards the guard); `A04:heat` furnace roar; embers rise from the hot zone throughout.
- sparks: spark streams (kind 8) pop off the hot metal; the karambit throws a ring of sparks during its spin round
  the finger ring, the M9 spins white-hot before its quench; `A04:sparks` crackle, `A04:glow` hum at the peak.
- quench: the heat track is replaced by a bias −0.9 one, so the tip goes dark at once (dipped first) and the rest
  cools back to iron in 0.5–0.6 s; a burst of hot vapour, then white steam billows (kind 9 cloud, normal-blended so
  they read white on the sky and on bright walls) rising off the blade / barrel for 0.7 s and gone about 1.8 s after
  the quench (viewmodel particles ride with the view, so the steam must not hang into the next shot or slash), water
  spray streaks; `A04:quench`: a hiss, bubbling, the metal ticking as it shrinks.
- timings (clip s): rifle heat 0.10 / quench 1.45 (flourish tilt-roll 0.55–1.6), M9 0.15 / 2.50 (roll round the
  grip 1.75–2.45), butterfly 0.08 / 1.50 (blade-axis roll 1.95–2.45; the GLB clip and the approved cut untouched),
  karambit 0.12 / 1.95 (spin round the ring 0.8–1.6).
- butterfly: the axis runs from the hand to the blade tip that the engine derives from the blade bone (request #8), so the heat front starts at the blade tip and stops at the pivot (reach 0.5 of the axis: the blade only, the handles stay iron), and sparks / embers / steam come off the blade band (u 0.32–1); the draw bursts start at 0.2 s, when the blade comes round. The GLB clip, the approved inspect cut (8.67–12.31 s) and the +20 % speed are untouched: the events sit on the 2.53 s inspect clock.

**Kill** (world, everyone): a flash of forge light, a white-hot core, 26 molten drops that arc out and land as
glowing spatters (bounce 0.18, friction 0.25, they hold their glow half their life), 50 spark streaks bouncing off
the ground (bounce 0.5), a glowing molten pool (flat world fill ring 0.14 → 0.78 m, yellow-orange → dark red over
2.1 s) and a heat ring racing out across the ground (0.25 → 2.7 m in 0.6 s), embers, then steam rising off the pool in
two breaths (0.3 s and 0.85 s: soft cloud billows, kind 9, normal-blended via `emitSolid` so they read on the sky and
bright walls). The whole effect is scaled by the viewer's
distance (`world.eye()`): finer at arm's length (0.35× sizes at a knife kill, no forge light, fewer puffs), as
designed from 6 to 14 m, growing to 2× at 34 m+ so a rifle kill reads at 10–40 m; spreads and ring radii follow in a
narrower range. **Killer:** banner 熔炉 FOUNDRY with an original emblem (a cog-rimmed bronze forge badge, an anvil with
a hot face, sparks flying off it, forge glow), the edge tint (`#ff7a2a`), `A04:kill`: an anvil clang two semitones
higher per streak step with a hiss that grows longer and louder; 2+: a second strike a fifth up, 3+: a low forge
boom, 4+: a spark crackle, 5+: a third strike and a sub thump.

## A05 全息 Hologram — design
**Finish** (after the glass of the campus science building): primary "glass diagrid": dark glass in a triangular
lattice of panes (3 × 4 per tile), each pane tinted from a smooth periodic field of deep jewel tints (teal → blue →
violet → magenta → green) and lit at one edge; thin glowing frames (glow A cyan), fine scan lines and abstract
readout bars (glow B violet, a light flicker) lighting up in bands that travel along the weapon; an iridescent sheen
(engine layer field `sheen`: the hue shifts with the viewing angle) and a cyan fresnel edge for the see-through look.
Secondary "smoky frosted hex glass", accent "holographic foil" (whole rainbow cycles per tile), trim tinted chrome.

**Draw:** the weapon materialises from voxels: a voxel dissolve from the grip (engine `ctx.dissolve`, pattern voxel,
cyan edge glow) while voxels (kind 5) fly in onto the surface and stick to the animated mesh (`gather`), a few shed
off; a blink and a quick ice-white scan up the weapon as it locks in. `A05:draw`: a rising arpeggio over a filtered
sweep and a lock blip.

**Attack / shot:** `A05:swing` (an upward chirp) / `A05:shot` (a downward chirp and echo blips); visual: a glitch
blink and a few voxels off the edge; on the rifle a holographic ring opens at the muzzle.

**Special inspect:** a scan line runs up the weapon (engine `ctx.scan`, a thin band on the long rifle), three
holographic rings orbit it (engine rings following the weapon: a solid one, a dashed one and long arcs, tilted and
precessing at different rates, opening outwards), data bits ride on the surface, abstract data glyphs drift off it
(atlas marks only: bars, brackets, dot grid, hatched square, diamonds, triangle; the arc mark that could read as a
letter is left out), two glitches (engine `ctx.glitch` slices, pink / cyan voxels, a stutter sound), a violet scan
back down, then the rings close with a blink. Run bands (`inspectRun`) light the frames while inspecting. Timings per
weapon on the inspect clock; the same flourish windows as A04. Butterfly: the rings sit along the blade (at 0.4 / 0.64 / 0.88 of the hand → blade-tip axis, radius 4.5 cm) and follow it through the flips, the scan runs up the blade, the surface bits keep to the blade band (u 0.3–1); the GLB clip and the approved cut are untouched.

**Kill** (world, everyone): the victim's spot becomes a standing body of voxels (engine `world.body`: 34
normal-blended deep-teal / violet voxels so it reads on bright walls and the sky, plus 64 additive ice-white ones),
dissolving from the head down (life follows the height) behind a descending scan line (a world ring whose centre runs
down the body); a scan ring sweeps out across the ground (0.35 → 4.4 m) with a dashed violet ring inside it, a short
light pillar, data glyphs floating up. Scaled by the viewer's distance like A04 (finer and more voxels at a knife
kill, up to 2× from 34 m). **Killer:** banner 全息 HOLOGRAM with an original emblem (a hex frame with a rainbow rim, a
honeycomb of seven glass cells, scan lines and a glint), the edge tint (cyan), `A05:kill`: a chirp arpeggio up a major
triad with 2 + streak notes (3 … 7), a shimmer tail; 3+: a low bloop, 5+: a rising sweep and a sub.

## Perf
SwiftShader build of the worktree (`skinsA/a2/build/dev.html`), 960 × 540, numbers from `window.__sniper.skins.stats()`
and `renderer.info` in my capture runs (`tools/a2shots.mjs`; reports `shots/report-*.json`).
- **Shader programs:** no new program when cycling looks. For each weapon: all 21 looks previewed, then A04 and A05
  drawn and inspected through all their effects: rifle 274 → 274, M9 274 → 274, butterfly 274 → 274, karambit
  274 → 274. Mode entry: skin variants compiled in 27.8 ms (268 programs, 37 draw calls at entry). The first kill of
  a session compiles base-game programs only: a default-finish kill adds `MeshBasicMaterial` (the game's hit / tracer
  effects), far kills add scenery that first comes into view (`glassShelter`, `roof`, `marino-glass`); the A05 16 m
  kill added none. My themes create no material.
- **Effect draw calls** (all skin effects together, budget 4; `skins.stats().effectDrawCalls` at the captured
  frames): A04 draw 1, inspect 1, kill 3 (world particles, world lines, viewmodel particles); A05 draw 1, inspect 2
  (viewmodel particles + rings), kill 2. The most seen anywhere in my runs: 3.
- **Particles** (pooled, no per-frame allocation): viewmodel peak 85 (A04) / 91 (A05) of 400 over the full draw /
  inspect / attack / shot sequences on all four weapons; the normal-blended viewmodel steam (at most 30 billows) stays
  under its 48 slots. World: one kill A04 105–109, A05 115 (my 16 m rifle kill) / 141 (a bot's kill at 12 m) of 520;
  four banner kills stacked in one second 284.
- **Textures / memory:** painted once on first select (≤ 256²: primary 256, others 128), cached and freed by the
  engine. Default finish on all four weapons 5 textures / 427 KB / 3 materials; A04 on all four 12 / 1536 KB / 17;
  A05 on all four 11 / 1451 KB / 17. Paint time (cumulative in the session) 97 → 265 → 325 ms, at first select only.
- **Allocation:** option objects are built once per weapon at load; later beats use pooled callbacks (`ctx.after`
  with prebuilt functions: A04 draw bursts, the steam-breath pool, A05 lock-in and the descending scan-line pool); the
  kill's distance scaling rewrites the same option objects; the draw / attack / shot material-effect options are
  prebuilt too. Only an inspect event builds a few small key arrays (once per event, never per frame).
- **Default look:** unchanged cost (the themes only run when selected).

## Tests
- **Console:** 0 errors, 0 warnings in every capture run: the kill run (976 s: cells check, 16 m / 30 m rifle kills,
  knife kills, bot kills, banners), the sequence run (727 s: banners, all 8 sequences, the A05 far kill), the gold run
  (213 s), the karambit probe + A04 run (570 s) and the final A04 sequence run (349 s). The kill, sequence and gold
  runs were on the 20:40 build; since then only the A04 draw-glow timing of the karambit, the A04 viewmodel steam and
  two option objects made constant (same values) changed; the final A04 sequence run, the windup and the net check
  ran on the hand-in build (rebuilt 22:47).
- **Programs / draw calls / particles:** see Perf (no new program when cycling looks; effects ≤ 3 draw calls; peaks
  91 / 400 viewmodel, 141 / 520 world for one kill).
- **Gold precedence** (`tools/gold.mjs`, `checks/report-gold.json`, shots `checks/gold-{rifle,BF}-{on,after}.png`):
  PASS, 0 errors. On every weapon: look on → airdrop gold → all weapon meshes gold (rifle 32 / 32, M9 4, BF 1, KB 3),
  the look remembered; a look chosen while gold is on stays gold; a draw under gold stays gold (no skin effect
  material shows); gold off → the last chosen look is back. Arms untouched (`arms []`). A bot's third-person weapons:
  `sniper:A04` → `GOLD` → `sniper:A04`.
- **windup-smoke** (`tools/windup-smoke.mjs`, 640 × 360, my looks on every weapon:
  `skin_m9=A04&skin_bf=A05&skin_kb=A04&skin_rifle=A05`, on the hand-in build): **26 / 26 PASS**, 0 errors (the 20
  warnings are all the campus's `campusCore: missing w…` scenery notices). The knife draw wind-ups are unchanged
  (M9 36, butterfly 41, karambit 52 frames as expected), nothing attacks until the draw has played through, inspect
  during the wind-up keeps it, holds / switches / heavy behave as before. Log `tmp/windup.log`, `checks/windup/smoke.txt`.
- **net.mjs** (two pages, host + guest, run holding both locks; on the hand-in build): **PASS**, 0 errors on both
  pages (`checks/report-net.json`, `tmp/net.log`). Connected; each side sees the other's skin pack (host 371 = A04
  rifle + B01 M9, guest 656003 = C03 rifle + A05 M9 + A05 karambit) and the matching third-person looks (the guest
  sees the host's `sniper:A04`, the host sees the guest's `knife:A05`); a change mid-match reaches the other side (the
  guest's rifle → B01); the host's A04 rifle kill plays the world effect on the victim's screen (guest world particles
  1 → 97) with no banner there (banners 0), while the killer gets the banner (host banners 1). The earlier net run
  crashed from memory (two renderers while another job ran); with both locks held it passed.
- **Loudness** (A1's method: offline render through the game's audio graph, compressors settled 0.6 s first; dBFS
  peak / RMS 50 ms / RMS 400 ms; no clipping anywhere):

  | sound | peak | 50 ms | 400 ms |
  |---|---|---|---|
  | rifle shot (reference) | -0.2 | -6.9 | -14.5 |
  | A04:draw / A05:draw (A01:draw) | -21.5 / -25.5 (-22.8) | -33.3 / -39.2 (-34.5) | -40.5 / -41.6 (-40.8) |
  | A04:swing / A05:swing (A01:swing) | -31.0 / -32.9 (-32.3) | -43.1 / -45.3 (-45.3) | -51.0 / -54.3 (-53.7) |
  | A04:shot / A05:shot (shot layers) | -27.2 / -32.2 | -38.0 / -42.8 | -45.2 / -51.4 |
  | A04 inspect: heat / sparks / glow / quench | -24.9 / -24.5 / -24.5 / -19.1 | -33.8 / -44.6 / -33.2 / -30.7 | -38.4 / -50.5 / -36.7 / -36.3 |
  | A05 inspect: scan / rings / data / glitch / close | -36.9 / -28.3 / -35.7 / -28.6 / -30.2 | -43.7 / -35.9 / -50.0 / -48.7 / -44.3 | -49.0 / -38.5 / -55.7 / -55.1 / -48.1 |
  | A04:kill streak 1 → 5+ (A01) | -18.2 → -14.0 (-20.2 → -14.4) | -29.2 → -25.4 (-29.6 → -24.7) | -35.3 → -31.2 (-35.5 → -31.2) |
  | A05:kill streak 1 → 5+ | -22.1 → -15.6 | -33.9 → -28.1 | -39.2 → -33.8 |
  | kill x5 + shot + kill confirm (A04 / A05) | -0.2 / -0.2 | -6.8 / -7.1 | -13.9 / -14.5 |
  | shot layer + shot (A04 / A05) | -0.2 / -0.2 | -6.9 / -6.8 | -14.4 / -14.5 |

  Every theme sound stays at least 14 dB under the shot's peak and 17 dB under its 400 ms loudness (the loudest is the
  streak-5 kill, level with A01's), in the band of A01; the shot with a layer on it is the plain shot
  (the layer adds nothing to its peak or loudness); a streak-5 kill stacked on the shot and the kill confirm leaves
  the peak set by the shot. Kill sounds play for the killer only and climb with the streak (1 → 5+).
- **Node checks:** both theme files import in node; a recording mock (`tmp/evmock.mjs`) runs draw, attackFx, shotFx,
  every inspect event and `kill.world` on all four weapons: no NaN, no bad option; `tmp/killmock.mjs` checks the
  kill's distance scaling (e.g. the A04 steam billow 0.18 m at a knife kill, 0.5 m at 10 m, 1.0 m at 34 m).
- **Keys / network:** the themes bind no key and send nothing (a look travels in the engine's existing skin pack).

## Shots
All under `/tmp/claude-0/s/457294319962/scratchpad/skinsA/a2/` (960 × 540 PNG unless noted; campus street scene for
kills, a sky view for the viewmodel sequences so the effects read against a plain background).
- **Contact sheets** (all 21 looks per weapon, idle viewmodel + turntable, tier colours; A04 / A05 not WIP):
  `shots/sheet-rifle.png`, `shots/sheet-M9.png`, `shots/sheet-BF.png`, `shots/sheet-KB.png` (+ `.jpg`); the cells
  they are built from: `shots/cells/<weapon>-<look>-{vm,pv}.png`, `shots/cells/list.json`.
- **Sequences** per look and weapon (draw ×3, inspect ×3, attack ×2 / shot ×2):
  `shots/{A04,A05}-{rifle,M9,BF,KB}-{draw1,draw2,draw3,inspect1,inspect2,inspect3}.png`,
  `shots/{A04,A05}-rifle-shot{1,2}.png`, `shots/{A04,A05}-{M9,BF,KB}-attack{1,2}.png`; one sheet each:
  `shots/seq/seq-{A04,A05}-{rifle,M9,BF,KB}.jpg` (8 frames, labelled).
- **Kills:** my rifle kill at 16 m `shots/kill-{A04,A05}-rifle-{1..6}.png` (0.03 → 1.4 s; banner, edge tint and feed in
  frames 1–2), a far rifle kill (30 m ahead, 9 m to the side) `shots/kill-{A04,A05}-rifle-far-{1..6}.png`, my knife
  kill (M9 backstab) `shots/kill-{A04,A05}-M9-{1..4}.png`, a bot's kill with the look (12 m, world effect only, no
  banner) `shots/kill-{A04,A05}-bot-{1..3}.png`.
- **Banners:** `shots/banner-A04-x1.png`, `shots/banner-A04-x3.png`, `shots/banner-A05-x1.png`, `shots/banner-A05-x3.png`.
- **Checks:** gold `checks/gold-{rifle,BF}-{on,after}.png`; karambit axis probe `shots/probe/kb-{first,second}-*.jpg`;
  windup `checks/windup/smoke.txt`; net `checks/net-guest-sees-kill.png` (the victim's screen after the host's A04 kill), `checks/report-net.json`.

## Known issues
- **Karambit axis during its draw (engine, request #10).** The karambit's grip point is the arm's `Hand` bone, and in
  its draw the knife turns round the finger ring relative to the hand: from about 0.25 to 0.45 s the whole knife sits
  at the tip end of the hand → tip axis (probe: hand → tip 0.064 m at 0.3 s instead of 0.155 m). A04 works around it
  (the karambit's draw glow starts at 0.5 s; before the fix the whole karambit glowed red for 0.3 s). A05's karambit
  materialises during the turn, so for about 0.2 s its voxel front follows the hand → tip axis rather than the knife
  (the order the voxels appear in is off; hard to see at speed). On the first draw of a session every knife's fronts
  use the engine's default u range until the first idle (a small shift).
- **Far kills.** Flat ground rings are seen at a grazing angle, so at 30 m they are thin lines: the A05 far kill reads
  mainly as the standing voxel figure (about 45 px tall at 960 × 540), the A04 far kill as the flash, the sparks and
  the steam. Both read without covering the screen, but they are small.
- **The 16 m kill frames:** in this scene the victim stands behind a planter, which hides the ground part (the A04
  pool and heat ring, the A05 scan rings) in those frames; the knife and bot kills show it.
- **Butterfly draw frame 1** (0.1 s) shows no knife yet: the owner's GLB brings the blade round at about 0.2 s, where
  the A04 bursts and the A05 voxels start.
- **First kill of a session** compiles base-game programs (the game's `MeshBasicMaterial` hit effects; scenery the
  camera first faces), also with the default finish; none come from the skins.
- **Viewmodel particles ride with the view** (engine design): the A04 quench steam turns with the camera, so it is
  kept short (gone about 1.8 s after the quench).
- **A05 kill, streak 1** is 4 dB quieter (400 ms) than A01's by design (the high chirps carry); streak 5 is -33.8 dB.
- **Capture only:** the kill banner removes itself after 1.95 s of wall time, which slow software-rendered frames
  outlast, so my captures shoot a frozen copy of it (no effect in the game).

## Requests
Open: #10 in `ENGINE_REQUESTS_A2.md` (the karambit's grip → tip axis during its draw: a knife-fixed grip derived like
the butterfly tip, and the u range measured once at the first `held()`), feedback with a proposal; not blocking, the
themes ship with the workaround. Requests 1–9 are READY or answered and used.
