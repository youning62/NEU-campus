# skins-A1 report: skin engine (content phase) + A02 东北风暴 Nor'easter + A03 星海 Stellar Tide

Worktree: `/tmp/claude-0/s/457294319962/scratchpad/wt18c`, skins folder `src/modes/sniper/skins/`. No git writes.
Everything below was checked in the SwiftShader build (`skinsA/a1/build`, 960 × 540 headless Chromium).

## 1. Files

| file | what changed |
|---|---|
| `skins/themes/a02-noreaster.js` | A02 Nor'easter, the full theme (no `wip.js`) |
| `skins/themes/a03-stellar-tide.js` | A03 Stellar Tide, the full theme (no `wip.js`) |
| `skins/effects.js` | particle kinds 4–10, `toward` / `arrive`, anchors, normal-blended slots, bolts, rings, the swing trail (inner weight, cover) |
| `skins/system.js` | ctx API (material timelines, surface emission, bolts / rings / sprites, `after`, `eye`, `body`), the butterfly blade tip, the karambit's knife-fixed axis (skins-A2 #10), the turntable fix, kill routing, the lens hysteresis, stats / test hooks |
| `skins/material.js` | dissolve / heat / scan / glitch uniforms, `space` / `flow` / `sheen` layer fields, run-band shape |
| `skins/inspect.js`, `killfx.js`, `sound.js`, `paint.js`, `textures.js`, `apply.js`, `panel.js` | the engine pieces from the first phase, extended where the notes say |
| `skins/ENGINE_NOTES.md` | every extension with a `READY:` line (signature, parameters, example) + the answers to skins-A2 / skins-B |
| `skins/DESIGN.md`, `src/modes/sniper/README.md` (皮肤 Skins) | the A02 / A03 designs, the engine summary, status, numbers |
| `skins/themes/b02-glacier.js`, `b05-aurora.js` | skins-B's follow-ups, after it finished (the coordinator handed them to me): B02's peeling mist `MIST` uses the new wisp kind; B05 sets `trailInner: 0.5`. Nothing else in those files changed |
| `skins/themes/a04-foundry.js` | skins-A2's follow-up, after it finished (the coordinator handed it to me): the karambit draw-glow workaround (`glowAt: 0.5`) is removed, so the glow starts with the draw as on the other knives. Nothing else in the file changed; `a05-hologram.js` needed no change |

## 2. A02 东北风暴 Nor'easter (`themes/a02-noreaster.js`)

- **Finish.** Storm-slate metal: cloud mottling and faint wind-driven sleet streaks painted on slate (`stormField`),
  white lightning veins (main strokes) with electric-blue forks (`strokes`, midpoint-displaced polylines from fixed
  seeds, so albedo and data draw the same strokes). The veins are etched pale lines in the albedo and glow from the
  data texture (G white veins, B blue forks) with a flicker: mostly dim, random strikes running out from the grip
  (`glow.flicker`). Secondary layer darker and calmer, a steel-blue accent, pale trim; inspect run bands are thin fast
  pulses (`fx.run: [2.2, 2.6, 10]`, current in the veins).
- **Draw.** A crackle, an arc that grows along the weapon from the back end to the tip in 0.2 s (`ctx.vm.bolt({ along,
  grow })`), sparks off the back half (streak kind 8), then sparks off the tip half, a flash and a short re-strike
  along the edge at 0.32 s; a soft sweep in the vein colour. Sound `A02:draw` (crackle, arc buzz, the zap).
- **Attack / shot.** An electric snap on the hit (knives: at the hit frame, light 0.08 s / heavy 0.31 s): a short arc
  along the blade and sparks off the tip, `A02:snap` (heavier for the heavy attack); swing layer `A02:swing` (a dry
  whoosh with a faint crackle). Rifle: an arc along the barrel and sparks at the muzzle with the shot, `A02:shot`.
- **Special inspect** (per weapon, inspect clip seconds; rifle / M9 / BF / KB): a small storm cloud gathers just
  above the receiver / guard at 0.05 / 0.08 / 0.05 / 0.08 s: 17 soft billows (particle kind 9, normal-blended, dark
  below, lighter on top) drift in and 7 dark wisps are pulled in from around it, with lightning glints inside it
  (additive kind 9) and `A02:gather` (a low rumble and a rising hiss). Snow flecks drift and swirl down out of it,
  two every 0.13 s, to the end of the inspect. Three arcs jump out of the cloud along the weapon at
  0.62 / 1.12 / 1.72 s (rifle), 0.78 / 1.42 / 2.15 (M9), 0.58 / 1.18 / 2.0 (BF), 0.6 / 1.25 / 2.08 (KB): the first to the
  middle, the second on to the tip, the third the whole length (it grows in 0.09 s, a second strike from the cloud, a
  re-strike 0.16 s later, a glow sweep on the knives) with `A02:thunder`; every arc sparks off the weapon and lights the
  cloud.
  Flourish: the rifle rolls -0.7 rad (0.45–1.5 s), the M9 turns a full circle (1.95–2.65 s), the butterfly rolls
  -0.8 rad after its clip flips (1.92–2.45 s), the karambit spins a full turn (0.95–1.75 s). The butterfly keeps its
  GLB clip and the approved cut; the hand stays on the weapon.
- **Kill, everyone** (`kill.world`, from the replicated hit): a dark storm cloud forms 6–7 m above the victim (18 kind 9
  billows, normal-blended, lit from inside), 0.07 s later lightning strikes from it onto the victim (a thick main bolt
  plus a thinner one, forks, a flare at the feet, an expanding ground ring and a glowing disc), 6 arcs crawl out over
  the ground, 26 sparks bounce, 12 bright dots, a puff of snow (8 billows) and 24 flakes; snow keeps falling out of the
  cloud for 1.2 s; re-strikes at 0.26 and 0.44 s. Sizes follow the viewer's distance (`ctx.world.eye()`): smaller close
  up (a knife kill at arm's length), up to 1.8x from 18 m on so the strike reads at 30–40 m; on screen the main strike
  is never thinner than 3.2 px (the thin strikes 2 px, the ground arcs 1.5 px).
- **Kill, killer only.** Banner 东北风暴 NOR'EASTER with an original storm emblem (a storm badge: cloud, bolt, snow
  flecks on a slate disc), the edge tint in storm blue, `A02:kill`: a close thunder crack (tearing crackle + broadband
  crack) and a rolling rumble that grows with the streak (1 .. 5+: 0.7 s -> 2.5 s with more rolls, a deeper sub, an
  electric ring two semitones higher per step; a zap from 2, an echo crack from 3, a deep boom and a long sizzle at 5+).
- **Sounds** (all synthesised on the knife engine; `registerAudio`): `A02:draw`, `A02:swing`, `A02:snap`, `A02:shot`,
  `A02:gather`, `A02:zap`, `A02:thunder`, `A02:kill`. Own building blocks: `zap` (click + high-pass snap + falling
  band noise + saw buzz + crackle), `rumble` (looped pink noise through falling low-passes with rolling swells),
  `buzz`, `crackle`.

## 3. A03 星海 Stellar Tide (`themes/a03-stellar-tide.js`)

- **Finish.** Deep space inside the metal: a violet / teal nebula with magenta where the clouds meet and a pale core,
  painted with far stars and 12 bright stars (fixed seeds), under a glossy surface; the `space` layer field adds the
  parallax (a deep copy of the nebula drifting slowly, twinkling stars on three depths), `flow` drifts the nebula,
  faint cyan tide lines glow and roll from the grip to the tip (data G) and the bright stars twinkle warm (data B).
  Secondary: a dimmer nebula; silver accent; pale trim.
- **Draw.** The weapon forms out of stars: a star-pattern dissolve from the grip (`ctx.dissolve({ pattern: 'stars',
  from: 'grip' })`, 0.5 s) while 44 / 64 stars (rifle) fly onto the surface and stick (`ctx.vm.gather`), a sparkle and a
  soft flash when it is whole. Sound `A03:draw` (a rising four-note chime, a breath of stardust, glitter).
- **Attack / shot.** A soft chime (`A03:swing` / `A03:shot`) and a puff of stardust off the edge on the hit / at the
  muzzle (plus a small camera-facing ring at the muzzle).
- **Special inspect** (per weapon): a shimmer sweep with sparkles (`A03:shimmer`); then the weapon breaks up into
  glowing star specks (the same star-pattern dissolve with no sweep, held part way, so small star cores stay all over
  the weapon and it keeps moving as a shape of stars while the hand stays on the grip), bright stars settle on it from
  the tip back and stardust drifts off (`A03:dissolve`, a falling glass arpeggio); a constellation draws itself over
  it (lines between 5–7 surface points, a star on each node riding on the weapon; `A03:hum`, a soft space pad); then
  it re-forms as stardust flies back in (`A03:reform`, a rising arpeggio), ending in a sparkle, a small ring round the
  blade and `A03:chime`. Timings (vanish / constellation / re-form): rifle 0.3–0.78 / 0.84 / 1.55–2.05 s, M9
  0.5–1.0 / 1.06 / 1.9–2.45, BF 0.25–0.72 / 0.78 / 1.45–1.95, KB 0.35–0.82 / 0.88 / 1.7–2.2. Flourish: the rifle rolls
  0.75 rad and the M9 / karambit turn a full circle while they are made of stars; the butterfly rolls once it has
  re-formed (its GLB clip and the approved cut are untouched).
- **Kill, everyone.** The victim's spot collapses into a small star: 70 stars stream in from the body's outline
  (`ctx.world.body` + `toward`), 26 dust motes from all round it, a dark point forms and a ring of light closes on it
  (0.42 s); then the star flares (an original 8-spike flare sprite plus a lingering core that twinkles for 1.6 s), a
  ring bursts outward, a tide ring rolls over the ground, 50 stars and 18 sparkles scatter and 22 warm remnants drift
  up. Sizes follow the viewer's distance (`ctx.world.eye()`): smaller close up (a knife kill at arm's length), radii
  and spreads larger from 14 m on (up to 2.3x), particle sizes and line widths from 10 m on (up to 3.2x, so a star
  stays a few pixels wide at 30–40 m), the flare 0.4 m close up, 4 m at 16 m and 8 m from 31 m (about the same size on
  screen from 10 m on); the closing ring is never thinner than 2.5 px on screen.
- **Kill, killer only.** Banner 星海 STELLAR TIDE with an original constellation-and-tide emblem (our own six-star
  figure over two curling tide bands on a deep-space disc), the edge tint in star blue, `A03:kill`: a rising arpeggio
  with one more chime voice per streak step (2 voices at 1 .. 6 at 5+), starting a step higher each time, the last one
  longer; a soft low fifth grows under it from 2, glitter from 3, a warm low swell (`A03:swell`) at 5+.
- **Sounds** (D major pentatonic, high register; a chime = a sine with a slow-beating twin, a soft octave and a
  twelfth): `A03:draw`, `A03:swing`, `A03:shot`, `A03:shimmer`, `A03:dissolve`, `A03:hum`, `A03:reform`,
  `A03:chime`, `A03:kill`, `A03:swell`.

## 4. Performance

All numbers from the headless SwiftShader build (960 x 540), read from `renderer.info` and `__sniper.skins.stats()`.

- **Shader programs: none added by skins.** `tools/progs.mjs` (checks/progs.log): every one of the 21 looks selected,
  drawn, inspected, attacked / fired on each weapon, the panel opened on every tab, three kills (A02, A03, a bot's A01
  kill): `renderer.info.programs` 275 before the rifle cycle and 275 after the last kill. The 20 programs added after
  the 255 baseline are campus materials streaming in, the airdrop and the butterfly GLB's own material (names in the
  log; none is a skin program). The panel run (`shots.mjs panel`) 275 -> 275. In the capture runs (`theme.mjs`, all
  A02 / A03 draws, inspects, attacks, shots and kills on four weapons) the count stays at 276 from the first frame to
  the last. PERF_PROG
- **Draw calls.** 0 extra at rest and with an idle skinned weapon (effect meshes are hidden while empty); at most 4
  by construction (viewmodel particles, viewmodel lines, world particles, world lines). Seen: 0-2 during draws /
  inspects, 1-2 during kills.
- **Particles** (pool peaks): A02 inspect 62 of 400 (viewmodel), A03 inspect 158 of 400; the busiest of all 21 looks
  192 of 400. World: one A02 kill 109-120 of 520, one A03 kill 132; overlapping kills up to 171.
- **Lines** (vertex peaks): viewmodel 316-390 of 2400 (A02 inspect arcs, A03 constellation); world 1072-1168 of 2400
  (the A02 strike, two re-strikes and six ground arcs).
- **Textures.** Painted once per layer and look, cached, disposed when no look uses them: the 21-look sheet run painted
  541 layer textures (173 applies) and disposed 536 of them; afterwards 5 textures / 0.44 MB were alive. PERF_MEM
- **CPU.** Skin programs compile in 19-37 ms at mode entry (warm-up); a look paints in ~23 ms per layer texture on
  SwiftShader's CPU, once.
- **Sound** (offline render through the game's own audio graph, measured after the compressors settle; method in
  ENGINE_NOTES, "Round 2"; dBFS: peak / RMS of the loudest 50 ms / RMS of the loudest 400 ms; no sample clipped):

  | sound | peak | 50 ms | 400 ms | | sound | peak | 50 ms | 400 ms |
  |---|---|---|---|---|---|---|---|---|
  | rifle shot (reference) | -0.2 | -6.9 | -14.4 | | A01 kill 1 / 5 (reference) | -20.2 / -14.4 | -29.6 / -24.7 | -35.5 / -31.2 |
  | A02:draw | -9.5 | -30.3 | -39.1 | | A03:draw | -26.9 | -37.8 | -39.6 |
  | A02:swing | -32.9 | -45.7 | -54.4 | | A03:swing | -30.8 | -44.6 | -50.8 |
  | A02:snap (light / heavy) | -6.9 / -6.0 | -28.9 / -28.0 | -37.9 / -37.0 | | A03:shot | -33.2 | -41.4 | -46.5 |
  | A02:shot | -11.2 | -31.7 | -40.6 | | A03:shimmer | -33.7 | -45.5 | -49.2 |
  | A02:gather | -24.8 | -32.2 | -37.3 | | A03:dissolve / reform | -28.4 | -39.4 / -40.8 | -41.1 / -42.6 |
  | A02:zap | -8.8 | -30.8 | -39.8 | | A03:hum | -31.3 | -38.4 | -39.2 |
  | A02:thunder | -8.2 | -26.4 | -30.8 | | A03:chime | -27.9 | -36.5 | -42.6 |
  | A02:kill streak 1 / 3 / 5+ | -18.1 / -11.3 / -12.0 | -27.3 / -23.8 / -23.1 | -30.9 / -28.6 / -26.9 | | A03:kill streak 1 / 3 / 5+ | -24.9 / -19.6 / -18.4 | -34.0 / -32.3 / -30.1 | -37.8 / -34.0 / -31.8 |
  | | | | | | A03:swell (5+) | -21.6 | -29.2 | -31.7 |

  Every A02 / A03 sound sits at least 16 dB under the shot over 50 ms and 12.5 dB over 400 ms (the loudest, A02's kill
  at 5+, is the thunder it is meant to be); the A02 snap / zap peaks are short clicks (-6 .. -9 dBFS, 20 dB down 50 ms
  later). The kill sounds play for the killer only and grow with the streak (A02 +4 dB and 0.7 -> 2.5 s long, A03
  +6 dB and 2 -> 6 voices).

## 5. Tests

| check | build | result |
|---|---|---|
| console errors / warnings | every run below | 0 / 0 |
| `progs.mjs` (programs, peaks, the butterfly turntable in a fresh profile) | r2 (engine as final; theme tweaks after it) | PASS: no skin program added (see 4); fresh profile: cards B03 / A03 on the 蝴蝶刀 tab put `finish:vm:pv:BF:<id>:primary / secondary / trim` on the turntable knife at once (skins-B #5) |
| `gold.mjs` (airdrop gold precedence) | r2 | PASS on all four weapons: skin -> gold on (all knife / rifle meshes gold, skin remembered) -> another skin chosen under gold (stays gold, the new one remembered) -> gold off (the new skin back); arms never touched; a bot's third-person weapons go gold and back; reset gives the default |
| `windup-smoke.mjs` (knife draw wind-up), skins on all four weapons (M9 A02, BF A03, KB A02, rifle A03) | r5 (final) | **26 / 26 PASS**, 0 FAIL, 0 errors (20 warnings, all `campusCore: missing w…`: campus world streaming, not skins): M9 36 / BF 41 / KB 52 wind-up frames as expected, no attack during a draw, inspect during the wind-up, held buttons across switches (`checks/smoke.log`) |
| `net.mjs` RIFLE=A02 KNIFE=A03 / RIFLE=A03 KNIFE=A02 | final | NET_RES |
| `shots.mjs` sheet + tp + panel | r2 | PASS, 0 errors; 21-look sheets below; panel 275 -> 275 programs |
| `shots.mjs` perf + mem + prog | final | SHOTSA_RES |
| `theme.mjs` capture, A02 / A03 seq + kills on all four weapons | r3 | 0 errors / 0 warnings; programs 276 from the first frame to the last; peaks vm 171 / 400, world 167 / 520 (a bot kill overlapping), lines vm 332 / 2400, world 1152 / 2400; effect draw calls 0-2 |
| `theme.mjs` capture, A02 / A03 rifle + B02 M9 / KB, B03 M9, B04 M9, B05 M9 / KB (the follow-ups) | r4 | 0 errors / 0 warnings; programs 276 throughout (the new lines blend and the wisp branch compile in the warm-up) |

## 6. Shots

All under `/tmp/claude-0/s/457294319962/scratchpad/skinsA/a1/shots/` (960 x 540 frames, JPG; sheets JPG).

- **21-look sheets per weapon** (idle viewmodel + turntable, all looks done, none WIP): `final/sheet-rifle.jpg`,
  `final/sheet-M9.jpg`, `final/sheet-BF.jpg`, `final/sheet-KB.jpg`; the cells in `final/cells/<w>-<id>-vm.png` /
  `-pv.png`.
- **Contact cells of my themes** (idle + turntable, four weapons): `cells-A02.jpg`, `cells-A03.jpg`.
- **Per theme and weapon**: `r3/<id>-<w>-draw1..3.jpg` (0.1 / 0.22 / 0.38 s into the draw),
  `r3/<id>-<w>-idle.jpg`, `r3/<id>-<w>-inspect1..8.jpg` (the special inspect, two frames per beat), rifle
  `r3/<id>-rifle-shot1..2.jpg`, knives `r3/<id>-<w>-attack1..2.jpg` + `-heavy1.jpg`; one sheet per theme and weapon:
  `_r3_<id>_<w>.jpg` (e.g. `_r3_A03_rifle.jpg`). The rifle again after the wash fixes: A03 in `r4/A03-rifle-*.jpg`
  (`_r4_A03_rifle.jpg`, r3 against r4 in `cmp-rifle-wash-r3-r4.jpg`), A02 on the final build in `r5/A02-rifle-*.jpg`
  and `r5/A02-M9-*.jpg` (`_r5_A02_rifle.jpg`, `_r5_A02_M9.jpg`; the third arc in r4 against r5:
  `cmp-A02-third-arc-r4-r5.jpg`). The other knife frames and the kills in r3 are unaffected by the later changes,
  which are rifle-only constants.
- **skins-B follow-ups** (r4): B02's wisps `B02-wisps.jpg`, `B02-wisps-zoom.jpg` (`r4/B02-<M9|KB>-draw1..3.jpg`); the
  trail cover `cmp-trails-before-after.jpg` (skins-B's own frames on the left, r4 on the right: B03 orange, B04 green,
  B05 violet with teal) and `cmp-trails-more.jpg`.
- **Kills** (final build): `r3/kill-<id>-rifle-1..6.jpg` (my rifle kill at 16 m: 0.05 .. 1.2 s), `r3/kill-<id>-M9-1..4.jpg`
  (my M9 kill at arm's length), `r3/kill-<id>-bot-1..4.jpg` (a bot's kill at 30 m: the world effect only, no banner);
  sheets `_r3_A02_kill.jpg`, `_r3_A03_kill.jpg`.
- **Banners** (killer only, with the edge tint): `banner-A02.png`, `banner-A03.png` (crops of the first kill frames).
- **Third person** (a bot holding the look: base finish + glow only): `final/tp-A02.png`, `final/tp-A03.png`.
- **Panel**: `final/panel-*.png`; the butterfly turntable in a fresh profile: `../checks/bfpv-fresh-A03.png`.
- **Gold**: `../checks/gold-rifle-on.png`, `gold-rifle-after.png`, `gold-BF-on.png`.

## 7. Known issues

- Fixed in r5: at A02's third arc the whole rifle went pale grey for a moment (`r4/A02-rifle-inspect7.jpg`). A sweep
  and a flash both add glow to the whole surface, not only to the veins, and the rifle's long receiver took both. The
  rifle's third arc now has no sweep and a 0.12 flash, like the first two arcs. It keeps its slate colour, and the
  strike reads in the bolts and the lit cloud (`r5/A02-rifle-inspect7.jpg`). The knives keep their sweep (checked on
  the M9).
- The red damage number of the HUD is drawn over the victim for about a second and hides the first 0.3-0.5 s of every
  kill effect at 10-20 m (request to the HUD owner in 8). From 0.5 s on the A02 cloud / strike and the A03 flare read.
- A02 karambit: the inspect storm cloud sits close to the fingers (the karambit's guard is the finger ring, right at
  the hand). It reads, but it is tighter than on the other three weapons.
- A02 clouds (particle kind 9): very close up the billows look a little like soft cotton (three smooth lobes, no inner
  detail); from the first-person inspect distance and at 10-40 m they read as a storm cloud.
- Fixed in r4: the A03 rifle's scope lens (it has no skin material) came back a third of the way into the re-form,
  floating among the star specks. It now hides above dissolve 0.4 and returns only below 0.12 (`system.js rawVis`).
  In `r4/A03-rifle-draw3.jpg` and `-inspect8.jpg` the lens stays away until the metal around it has formed.
- Headless timing: the banner and the kill feed run on real-time timers (1.95 s / 6 s) while a SwiftShader step takes
  about 0.5 s, so the capture freezes copies of them for the kill frames; in the game they play normally.
- By rule, third-person weapons (bots, other players) show the base finish and glow only: draws, inspects and attack
  effects are first person; the kill world effect plays on every client.

## 8. Requests for other agents / the lead

- **skins-A2:** nothing open. All nine requests are answered in `ENGINE_NOTES.md`, and your status table (20:15) marks
  them READY and in use. That includes the butterfly blade tip (#8) and kind 9 `cloud` for the puff feedback (#9).
- **skins-B (finished; the coordinator handed its follow-ups to me):**
  - #5, the butterfly turntable in a fresh profile: fixed as proposed and checked (`tools/progs.mjs` step 0).
  - #6, the trail's inner colour: `fx.trailInner`. B05 now sets 0.5, so its trail runs teal to violet.
  - #7, the wisp particle: kind 10. B02's `MIST` uses it.
  - The known issue of trails washing out over the sky: fixed in the engine with `fx.trailCover`, so B03 and B04 need
    no change.
  - The B02-B05 status rows in the README come from B's file headers.
- **Lead / HUD owner:** the red damage number ("250") is drawn over the victim's head for about a second after a
  rifle kill, exactly where every A-tier kill effect plays; it hides the first 0.3-0.5 s of the effect at 10-20 m.
  A kill could fade it out faster, draw it smaller or lift it further above the head.
- **Lead:** the `game2.lock` queue is the bottleneck of this lane (often 8-14 jobs waiting; a build waited 45 min). A
  second skins lock for builds only (a build does not touch the browser) would help all three skins agents.

## 9. Engine: primitives, cost, users

All of it is additive (no existing API changed) and documented with `READY:` lines in `skins/ENGINE_NOTES.md`.
Shared budgets: one shader program per material variant (viewmodel / third person x the base material's shading and
side) and one per effect mesh, all compiled in the mode's warm-up; effects have 4 draw calls at most (viewmodel
particles, viewmodel lines, world particles, world lines), each mesh hidden while it is empty, so the default look and
an idle skinned weapon cost 0 extra draw calls. No per-frame allocation in the effect loops (typed arrays, pooled
slots, reused vectors; themes reuse their option objects).

| primitive | what it is | cost | used by |
|---|---|---|---|
| material timelines `ctx.dissolve / heat / scan / glitch` | keyed uniforms on the held weapon's shared skin material (dissolve patterns noise / voxel / stars, sweep from grip / tip, glowing front; heat ramp with front and cool-down; scan band; glitch slices) | 0 draw calls, 0 programs (in the one skin program, branch on a uniform); a few ALU per fragment while active; CPU: one small track per effect | dissolve A03 A05, heat A04 B03 C-tier, scan B02, glitch A05 |
| layer fields `space`, `flow`, `sheen`, `glow.flicker / pulse / k`, `edge` | deep-space parallax layer, texture drift, iridescent sheen, glow clocks | per-fragment ALU in the same program; `space` does one extra texture fetch + 3 star layers | space A03 B02, flow A03 B05, sheen A05, flicker A02, all A / B themes glow |
| `ctx.sweep(dur, k)`, `ctx.flash`, `fx.run`, `fx.inspectPulse` | sweep strength, flashes, inspect run-band shape, glow clock speed-up | uniforms only | sweep / flash A01 A02 A03 A05 B02-B05, run A02 A03 B02-B05, inspectPulse B05 |
| particles, kinds 0-10 (dot, shard, sparkle, atlas, star, voxel, glyph, puff, streak, cloud, wisp), `blend: 'normal'`, `bounce`, `follow`, `stick`, `anchor`, `toward` / `arrive`, `aspect` | one `Points` per space: viewmodel 400, world 520 (first 48 of each normal-blended, same draw call) | 1 draw call per space while any is alive; CPU update of live slots only | kind 4 A03 B02, 5 / 6 A05, 7 A04, 8 A02 A04, 9 A02 A04, 10 B02; normal blend A02 A04 A05 B02; stick A03 A05 B02; toward A03 A04 B02 B03; anchor A03 |
| surface emission `ctx.vm.along / gather / stream / surface` | area-weighted points on the animated weapon, band-limited along grip -> tip | CPU sampling per call (triangle-area tables cached per mesh set; a band tries up to 48 samples), no GPU cost beyond the particles | along A01-A05 B02 B03 B05, gather A03, stream A01 A04 A05 B02-B05, surface A02 A03 |
| bolts `ctx.vm.bolt / world.bolt` | jagged flickering arcs, forks, grow, paths along the weapon, ground-hugging (`normal`) | shared lines mesh per space (28 bolts, 2400 vertices); a vm bolt 40-70 vertices; CPU strip rebuild while alive | A02 (draw, snap, shot, inspect arcs, kill strike + ground arcs), A03 (constellation) |
| rings `ctx.vm.ring / world.ring` | camera-facing / weapon-following / flat ground rings, dashes, discs | same lines mesh (12 rings per space, 98-130 vertices each) | A02 (kill ground ring + disc), A03 (shot, re-form, kill rings), A05 |
| swing trail, `fx.trailInner` | M9 / karambit streak inside attack windows (outer 42 % of the blade, karambit 20 %), fading along the tip path and to the inner edge; the inner colour's weight per theme (also on the butterfly GLB's own trails) | same vm lines mesh, <= 14 samples x up to 8 pieces; vertex colours only | every look with `fx.trail`; `trailInner` B05 |
| `fx.trailCover` (default 0.85) | the trail also hides part of what is behind it (premultiplied blend in the lines mesh, as in the particles), scaled by its strength and each edge colour's saturation: saturated trails keep their hue over a bright sky (orange no longer goes pink, green no longer cyan), white / pale ones stay a pure glow; bolts / rings unchanged (additive) | 0 programs (the lines program is compiled at warm-up as before), 0 draw calls; GL blend state; one float per trail vertex | every look with a saturated `fx.trail` (B01, B03-B05, A04, A05, C tier); not the butterfly GLB's own trails (knife module) |
| sprites `ctx.vm.sprite / world.sprite` | a theme-painted 128 px atlas cell as a particle | atlas 512 x 512 (8 theme cells, painted once on first use, LRU) | A02 (strike flare), A03 (star flare + core) |
| spirits | the A01 husky (head sprite per shape + colours) | particles + atlas cells | A01 |
| `ctx.after`, `ctx.weapon`, `ctx.preview` | timed beats inside a phase (dropped when an inspect stops early; kill beats always run) | a list capped at 64 entries, stepped once per frame | A02 A03 A04 B02 |
| `ctx.world.eye / ground / body / emitSolid` | viewer position (distance scaling), walkable height, body-shaped emission, normal-blended world dots | CPU only | eye A02 A03, ground A02-A05, body A03 A05, emitSolid A02 A03 A04 |
| `fx.attackFx / shotFx`, `kill.sound(streak, { play })` | visual layer on the swing / shot, streak-aware kill sounds | none beyond what they emit | attackFx / shotFx A02-A05, kill.sound function A03 |
| B-tier inspect events | `theme.inspect[w].events` for B themes on the inspect clock | as A-tier events | B02-B05 |
| butterfly blade tip | a tip derived from the GLB's blade bone (farthest vertex skinned to it), child of that bone | one scan of the GLB's vertices per loaded GLB | every BF effect placed on the grip -> tip axis |
| loudness method | offline render through the game's audio graph, measured after the compressors settle | tool only (`skinsA/a1/tools/loud/`) | A02 A03 (levels for everyone in the notes) |
