# Skin engine notes (owner: skins-A1)

Status of the engine extensions for the content phase. A line starting with `READY:` means the feature is built,
tested in the game (SwiftShader build, 0 console errors, no new shader program when it plays) and safe to use from a
theme file. Requests: `ENGINE_REQUESTS_A2.md` / `ENGINE_REQUESTS_B.md` (answers at the end, section "Answers").

All additions are additive: no existing API changed. Every `ctx` call is safe in the panel turntable (`ctx.preview` is
true there; `ctx.world.*` does nothing) and on the viewmodel; world calls belong in `kill.world`. Positions given to the
engine are read at once, never kept, and the engine never writes into a theme's option objects (reusing one object
per effect, as A04 / A05 do, is fine).

Budgets (all shared, one program each, already compiled at mode entry):
- draw calls of all skin effects together: at most 4 (viewmodel particles, viewmodel lines, world particles, world
  lines). Bolts, rings and the swing trail share the lines mesh of their space.
- particles: viewmodel pool 400 (the first 48 slots normal-blended), world pool 520 (48 normal-blended).
- lines per space: 28 bolts, 12 rings, 2400 vertices (a vm bolt ~40-70 vertices, a ring 98-130).
- sprite atlas: 512 x 512, cells 0-7 glyphs, 8 cells for theme sprites (painted on first use, least recently used goes).

## Material timelines (the held weapon; every layer; first person and turntable)

READY: `ctx.dissolve(o)`, `ctx.heat(o)`, `ctx.scan(o)`, `ctx.glitch(o)` -> `{ cancel(), alive }`.
- `keys: [[seconds from now, value], ...]`, smooth between keys (`ease: 'linear'` for straight lines). The value holds
  after the last key until a newer call of the same effect, `cancel()` (0.12 s fade) or the end of the phase: an
  inspect that stops early or finishes fades its effects in 0.12 s; a new draw or a weapon change resets at once. A
  dissolve / heat whose last value is 0 ends there; scan and glitch end after their last key.
- `dissolve`: value = amount, 0 whole .. 1 gone. `pattern: 'noise' | 'voxel' | 'stars'`, `scale` (cells / m at knife
  scale, default 60; the rifle and the turntable are converted: on the rifle a cell comes out 2.2x bigger in metres, its
  texture factor being 0.45, so for specks of the same size on screen give the rifle ~1.7x the knives' scale: A03 260 / 150), `edge` (width of the glowing front in pattern units,
  default 0.08), `color` + `k` (edge glow, default '#ffffff' x 2), `from: 'grip' | 'tip'` (where the change starts, for
  vanishing and for materialising alike), `soft` (0 = a clean sweep .. 1 = pattern only, default 0.35); `sweep: 1 | -1`
  is the raw form (1: low u goes first). Parts without a skin material (the rifle's lens) hide once amount passes 0.4.
  They come back only below 0.12, when the metal around them has formed again (round 1 used a single 0.6, round 2 a
  single 0.4).
  `pattern: 'stars'` (round 2): from amount ~0.3 on, the star cores still standing glow whole, so a stars dissolve held at
  0.55-0.7 with no sweep leaves the weapon as solid glowing star specks (A03's inspect: `edge: 0.2`, hold 0.62).
  ```js
  ctx.dissolve({ keys: [[0, 1], [0.45, 0]], pattern: 'stars', from: 'grip', color: '#cfe0ff', k: 3 }); // fade in from stars
  ```
- `heat`: value 0..1 on the ramp dull red (0.25) -> cherry (0.45) -> orange (0.65) -> yellow (0.82) -> white (1), as
  emissive, the albedo darkening up to 55 %. `bias` (-1 hotter at the back .. 1 at the front). Shorthand
  `{ rise, hold, cool, peak = 1, from: 'grip' | 'tip', front = 0.35 }`: the hot region grows from `from` over `rise`,
  holds, then cools tip first over `cool`. Or `keys` + `frontKeys: [[s, position 0..1]]` + `front` (softness).
  ```js
  ctx.heat({ rise: 1.2, hold: 0.35, cool: 0.6, from: 'grip' });
  ```
- `scan`: value = band position 0 (back end) .. 1 (tip), `width` (0..1 of the weapon, default 0.12), `color`, `k`.
  ```js
  ctx.scan({ keys: [[0, -0.1], [0.8, 1.1]], width: 0.1, color: '#8ff0ff', k: 2 });
  ```
- `glitch`: value 0..1: slices of the weapon jump sideways on screen with a cyan / magenta tint.
  ```js
  ctx.glitch({ keys: [[0, 1], [0.18, 0]] });
  ```
Cost: no program, no draw call; each effect is one uniform test while it is off.

READY: layer fields (a theme's `layers.<role>` / `weapons[w][role]`), same program:
- `space: { depth, mix = 0.85, glow = 0.3, stars, starK = 2.5, starSize = 0.12, twinkle = 2.5, layers = 3, star: '#hex' }`:
  "space inside the metal". `depth` (m at knife scale, e.g. 0.03-0.08): the albedo seen again that deep behind the
  surface (parallax) and mixed in by `mix`, glowing by `glow`; `stars` (cells / m, e.g. 60-120): procedural twinkling
  stars on up to 3 depth layers (warm-white and `star` tints). Third person: stars on the primary part only, fewer.
- `flow: [x, y, z]` (m / s at knife scale) drifts the deep layer (or the surface maps when there is no depth);
  `flow: { v: [x, y, z], masks: true }` moves the glow masks too.
- `glow.flicker: [amountA, rateA, amountB, rateB]`: random bright strikes / dim spells of glow mask A / B (Hz).
- `sheen: { k = 0.6, scale = 2.5, drift = 0.15, pos = 0.8, sat = 0.55, power = 1.5 }`: iridescent rainbow on glancing
  faces (hue = fresnel x scale + position along the weapon x pos + time x drift), added to the emissive.

## Particles

READY: particle kinds 4 star (5 points), 5 voxel (square with a bright rim), 6 glyph (abstract marks: `glyph: 0-7`, or
random), 7 puff (soft lumpy cloud blob), 8 streak (a spark: a line along its screen velocity, head brighter; `stretch`
= seconds of motion shown, default 0.03; `size` = line width), 9 cloud (round 2: a soft billow of three overlapping
lobes, lit on the top, rotated per particle, no hard edge at any size). Kinds 0-3 as before (3 = an atlas sprite, use
`ctx.vm.sprite` / `ctx.world.sprite`).

READY (skins-B #7): particle kind 10 `wisp`, a soft strand for vapour, mist and smoke curls. It uses the streak's
stretched sprite with a gaussian profile across and along it, with no capsule edge and no bright head. The strand
lies along the particle's real motion on screen: swirl and `follow` are included (for a follower, only its motion
relative to the point it follows). A curling particle therefore turns its strand as it curls, and it keeps its last
direction while it is still. Length: `aspect` = length / width (default 3; the width is `size`, so the strand grows
with `size1`). Or give `stretch` (s of motion, as kind 8) for a length that grows with speed. A wisp that does not
move is a round soft dot like kind 0. It works with `blend: 'normal'`. It is one more branch in the same particle
program: no new program, no extra draw call.
```js
const MIST = { kind: 10, aspect: 3, size: 0.012, size1: 0.036, alpha: 0.25, blend: 'normal', swirl: 1.6, out: 0.014, follow: 'mid', life: 1.15, color: '#e8f8ff' };
ctx.vm.stream(0.7, 36, MIST);
```
Checked in the build (B02's draw on the M9 and the karambit): soft pale strands round the blade, each along its own
drift, where there were round discs before. Particle program count unchanged (276), 0 errors.

READY: particle options `blend: 'normal'` (normal-blended in the same draw call: dark clouds, solid dots on bright
walls; 48 slots per pool), `bounce` (restitution 0..1; world: the walkable ground under the emit point, or `ground: y`)
+ `friction` (default 0.6), `follow: 'grip' | 'tip' | 'mid' | 'front'` (viewmodel: the particle's offset rides with
that point).

READY: surface emission on the held weapon (area-weighted random points; `band: [u0, u1]` limits them along the weapon,
u = 0 grip / hand .. 1 tip / muzzle, the stock / handle end is negative):
- `ctx.vm.along(n, o)`: `o.out` (m / s along the surface normal), `o.stick` (the particle rides on the animated weapon;
  its velocity becomes a drift), `o.swirl`, `o.band`.
- `ctx.vm.gather(n, o)`: particles start `o.from` m away (random direction, or out of the surface with `fromNormal`)
  and home onto a surface point, arriving at `o.arrive` (0..1 of their life, default 0.7), then stay stuck to the weapon.
- `ctx.vm.stream(dur, rate, o)`: along() spread over time; `o.gather: true` streams gather() instead.
- `ctx.vm.surface(band)` -> shared `{ p, n, u, obj, x, y, z }` (world point, normal, axis coordinate, anchor) or null;
  `ctx.vm.at(u)` -> the point at u on the grip -> tip line (shared vector).
```js
ctx.vm.gather(60, { kind: 4, size: 0.006, life: 0.7, color: '#ffffff', color2: '#9fb8ff', from: 0.09, arrive: 0.6 });
ctx.vm.along(30, { kind: 2, size: 0.01, life: 0.8, out: 0.15, band: [0.6, 1.05], color: '#cfe8ff' });
```

READY: world extras: `ctx.world.emitSolid(o, n)` (normal-blended), `ctx.world.ground(pos)` (walkable height under a
point), `ctx.world.body(o, n, { feet: Vector3 | y, height = 1.8, facing: Vector3 | yaw, order: 'up' | 'down' })`
(points on a standing body: legs, torso, arms, head; `order` ties the life to the height, so the outline goes from the
feet up / the head down).

## Lines: bolts, rings, the swing trail

READY: `ctx.vm.bolt(o)` / `ctx.world.bolt(o)` -> `{ cancel(), alive }`: a jagged flickering arc (re-jagged every
`flicker` s, with dim re-strike frames and random side forks).
- viewmodel ends are point specs: `'grip' | 'tip' | 'mid' | 'front'`, a number u (on the grip -> tip line), `{ u, band }`
  (a surface point near u, riding on the weapon), `{ obj, x, y, z }` (an anchor), a Vector3 or `fn(out, t)`. Defaults
  grip -> tip. `along: true | { u0 = 0, u1 = 1, n = 6, surface = true }` runs through surface points along the weapon;
  `path: [spec, ...]` (up to 12).
- world: `from` / `to` Vector3 or `fn(out, t)`, or `path: [Vector3 | fn]`.
- look: `life`, `width` (m; vm 0.0022, world 0.05), `minPx` (world: the core never gets thinner than this on screen,
  default 1.6), `jag` (x length, default 0.16), `segs`, `fork` (chance per re-jag), `forkLen` (m cap; vm 0.06), `grow`
  (s to run from the start to the end), `normal` (Vector3: jag only across it, e.g. up for arcs crawling on the
  ground), `color` (core) / `color2` (halo), `k` or `alpha`, `attack`, `fade`.
```js
ctx.vm.bolt({ along: { u0: -0.1, u1: 1, n: 7 }, life: 0.32, color: '#ffffff', color2: '#8fd3ff' });
ctx.world.bolt({ from: top, to: hit, width: 0.1, minPx: 2.5, segs: 22, fork: 0.7, life: 0.5 });
```

READY: `ctx.vm.ring(o)` / `ctx.world.ring(o)` -> `{ cancel(), alive }`.
- viewmodel: `follow: 'weapon'` (or just `at`): centre at u = `at` on the weapon, axis = the weapon axis tilted by
  `tilt` (rad) and precessing at `precess` rad / s; otherwise `center` (point spec, default 'mid') facing `axis`
  ('camera' default | 'weapon' | 'up' | Vector3 | fn).
- world: `pos` / `center` (Vector3 | fn), `axis` ('up' default: flat on the ground, lifted `lift` = 0.03 m), `minPx`.
- both: `radius` / `r0`, `radius1` / `r1` (expanding / shrinking), `width`, `width1`, `fill: true` (a soft glowing disc:
  molten pool, flare), `dash` / `segments` (dashes, 0 solid), `spin` (rad / s of the dashes), `ease` (1 ease-out, 0
  linear), `fadeIn`, `life`, `color`, `color2` (end colour), `k` / `alpha`, `segs` (<= 64).
```js
ctx.vm.ring({ follow: 'weapon', at: 0.55, radius: 0.045, width: 0.004, tilt: 0.35, precess: 1.5, spin: 4, dash: 8, life: 1.6, color: '#8ff0ff' });
ctx.world.ring({ pos: feet, r0: 0.2, r1: 6, width: 0.15, life: 0.9, color: '#8ff0ff', color2: '#2a6cff' });
```

READY: swing trail only inside attack windows (light: clip start .. hit + 0.14 s; heavy: hit - 0.18 .. hit + 0.16 s),
the outer 42 % of the blade (the karambit: the outer 20 %, a thin streak off the hook's tip), at most ~1.15 blade
lengths long along the tip path, fading along the path and toward the inner edge (round 2, see below), in the
viewmodel lines mesh. The butterfly GLB's own speed trails show the skin colours inside attack windows only and keep
their own look (flips) outside them. Nothing to do in a theme: `fx.trail` as before.

READY (skins-B #6): `fx.trailInner` (0..1): the weight of the inner edge's colour (`fx.trail[0]`) in the swing trail.
Default: 0.04 on the M9 / karambit trail and 0.15 on the butterfly GLB's trails (= the look so far: almost only the
outer colour shows). With 0.4-0.6 a two-colour trail runs from the inner colour at the blade to the outer colour at
the edge. Vertex colours only (no new program); the butterfly GLB blends it in with its attack-window gate.
```js
fx: { trail: ['#3dffc8', '#a070ff'], trailInner: 0.5 }
```
B05 Aurora now sets `trailInner: 0.5` (the theme-side switch, done by skins-A1 after skins-B finished).

READY: `fx.trailCover` (0..0.95, default 0.85) fixes the trail washing out over a bright sky. It is an engine
default, so every trail gets it with no theme change. The lines mesh now blends premultiplied, as the particles do.
Bolts and rings stay purely additive. The M9 / karambit trail adds its colour as before, and also hides up to
`trailCover` of what is behind it. The amount follows the trail's strength (gone where it fades) and each edge
colour's saturation: white and grey 0, full from about half saturated. So a saturated trail keeps its hue over the
sky, where additive orange went pink and green went cyan. A white or pale trail stays a pure glow. Over dark walls it
looks as before (little there to hide). Set `trailCover: 0` for the old purely additive look. There is no new
program, and blending is GL state only. Not covered: the butterfly GLB's own speed trails. Their additive material
belongs to the knife module (`knives/butterfly/external-glb.js`). The same fix there needs an RGBA colour attribute
and the premultiplied blend on that material, which is the module owner's call.
```js
fx: { trail: ['#ff3a0a', '#ff6a1a'] }                  // cover 0.85 x saturation (orange: full) by default
fx: { trail: ['#bff2ff', '#ffffff'], trailCover: 0 }   // the old additive look
```
Checked in the build with the attack frames over the sky: B03 is orange at the blade (it was pink-white), B04 green
(it was mint-cyan), B05 violet with teal inside. The faded tail still takes on some of the sky, as it should.
Program count unchanged, 0 errors.

## Sprites, spirits, sequencing, sounds

READY: `ctx.vm.sprite(o)` / `ctx.world.sprite(o)`: a theme's own sprite (flare, emblem, head) as a particle: `key`
(atlas cache key, prefix it with the theme id), `draw(g, S)` (paint the 128 px cell: white / coloured on transparent;
it is multiplied by `color`), `pos` (vm: point spec or Vector3, default 'front'; world: Vector3), `follow`, `blend:
'normal'`, `n`, and the particle options (`size`, `size1`, `life`, `alpha`, `vel`, `fadeIn`, `hold`, ...).
```js
ctx.world.sprite({ key: 'A03:flare', draw: drawFlare, pos, size: 1.6, size1: 0.2, life: 0.5, color: '#fff4d0' });
```

READY: spirits per theme: `ctx.vm.spirit(o)` / `ctx.world.spirit(o)` take `shape: { key, draw(g, S, cols) }` (the
silhouette painted on a 100 px canvas in channel colours: `cols.coat` red, `cols.mask` green, `cols.eye` blue; optional
`pose2(x, y, tone) -> [x, y]` for the second pose). The world head sprite is painted into the atlas per shape +
colours, so two themes' spirits can play at the same time. Without `shape`: the husky (A01).

READY: `ctx.after(seconds, fn)`: `fn(ctx)` later in the same phase (kill sequences, draw / inspect beats between the
timeline events). Inspect callbacks are dropped when the inspect stops early; kill callbacks always run.
`ctx.weapon` ('rifle' | 'M9' | 'BF' | 'KB'), `ctx.preview` (true in the turntable).

READY: `kill.sound` may be a function of the streak: `sound: (streak, { play }) => 'A02:kill'` (the returned name plays
with `p.streak`), and / or it plays layers itself with `play(name, params)` (params get `streak`, `noDetune`).

READY: optional `fx.attackFx(ctx, { heavy })` (knife swing) and `fx.shotFx(ctx)` (rifle shot): a visual layer on the
local viewmodel, called together with `fx.attack` / `fx.shot` (phase 'attack'; use `ctx.after` to land it on the hit).

## Tier extras (skins-B requests)

READY: B-tier inspect events: `theme.inspect[w].events` of a B theme run on the inspect clock (rifle `sn.t`, knives
`kn.t`) with the same `ctx` as the A tier (no flourish, no icon); the turntable demo plays them too.

READY: `ctx.sweep(dur, k)` honours `k` now (it was ignored: every sweep ran at k = 1; clamped to 0..3). Check your
sweep strengths: A01's draw sweep (1.4) and any theme passing k > 1 got brighter.
Tip from the A02 / A03 frames: a sweep and a flash both add glow to the whole surface, not only to the veins (the
band x 0.35, the flash x 0.25, times the glow colours with their `ka` / `kb`). On the rifle's long, dark receiver,
a sweep above about k 0.25 together with a flash above about 0.12 turns the whole rifle pale grey or silver for a
moment, while the knives look fine at 0.3–0.45. `ctx.weapon` lets a theme go lighter on the rifle. A03's shimmer
uses k 0.24 there; A02's third arc has no sweep on the rifle, with a 0.12 flash.

READY: `fx.run: [bands per weapon length, speed, sharpness]` (default `[2.5, 1.6, 6]`): the shape of the inspect run
bands of the held weapon / turntable.

READY: `fx.inspectPulse` (e.g. 2): the weapon's glow clock runs at `1 + inspectPulse x run` while inspecting (run =
the smoothed inspect amount, up to `fx.inspectRun`), so pulses / drifts speed up and settle back after. Each weapon
and the turntable have their own glow clock now; third person keeps the shared one.

## Round 2 (added during the A02 / A03 work; all additive)

READY: `o.toward: Vector3 | { x, y, z }` + `o.arrive` (0..1 of the life, default 1) for any emit (`emit`, `emitSolid`,
`body`, `sprite`): each particle flies in a straight line from where it starts to that point and reaches it at `arrive`
x its own life (implosions, collapses, streams into a point). The point is read at emit time.
```js
ctx.world.body({ kind: 4, toward: centre, arrive: 1, size: 0.09, size1: 0.025, life: 0.42, color: '#cfe0ff' }, 70, { feet, facing: dir });
```

READY: `ctx.vm.emit({ anchor: { obj, x, y, z }, ... }, n)`: the particles ride on that point of the animated weapon.
Copy `obj, x, y, z` out of `ctx.vm.surface(band)` (its result is shared) into your own object. For a star / node that
stays on the weapon while it moves (A03's constellation nodes).

READY: plain `{ x, y, z }` objects are accepted wherever a point goes: viewmodel point specs (besides `'tip'`, u,
`{ u }`, anchors), `ctx.world.ring({ pos })` (lifted `lift` m as a Vector3 is), `ctx.world.body(o, n, { feet, facing })`.

READY: `ctx.world.eye()` -> the viewer's camera position (a shared vector: read it at once). Scale a kill effect by its
distance: a knife kill happens at arm's length, a rifle kill at 10-40 m (A02 / A03 grow their kill from 14-18 m on, up
to about 2x at 30-40 m, and shrink it below 6 m).
```js
const e = ctx.world.eye(), d = Math.hypot(e.x - pos.x, e.y - pos.y, e.z - pos.z), near = Math.min(1, Math.max(0.25, d / 6));
```

READY: the surface sampler keeps to its band: `ctx.vm.surface(band)`, `along`, `{ u, band }` points and bolt paths no
longer jump to a far part (the stock, the far handle) when a thin band (a rifle barrel) is missed; the closest point
found is used, or the point on the grip -> tip axis when nothing is near.

READY: loudness check for theme sounds (a method, for everyone): render the sound offline through the game's own audio
graph (`createAudio({ context: new OfflineAudioContext(...) })` + `registerSkinAudio(a.knife)`), but suspend the render
for 0.6 s before playing it (`off.suspend(0.6).then(() => { play(...); off.resume(); })`) and measure only after that.
The knife bus and master compressors start cold in a fresh context and hide up to 20 dB of whatever plays in its first
~0.1 s, so a sound played at t = 0 measures far too quiet. Settled reference levels (dBFS; peak, RMS over the loudest
50 ms, RMS over the loudest 400 ms): rifle shot -0.2 / -6.9 / -14.4; A01 kill 400 ms -35.5 (streak 1) .. -31.2 (5);
A01 draw -40.8; A01 shot layer 50 ms -41.9; A01 swing layer -45.3. A02 / A03 sit in the same band (REPORT of skins-A1).
My tool: `skinsA/a1/tools/loud/` (`node run.mjs SHOT 'A01:kill@{"streak":5}' ...`, run it under the lock).

READY: particle kind 9 `cloud`: a soft billow (three overlapping soft lobes, a random rotation per particle, lit on the
top, no hard edge), for storm clouds, smoke banks, snow / dust puffs; with `blend: 'normal'` / `emitSolid` for dark
clouds that must read on the sky and bright walls (A02: the inspect storm cloud, the kill cloud, the snow puff). Kind 7
(puff) is unchanged. Checked in the game (A02 frames, first person and at 16 / 30 m).
```js
ctx.world.emitSolid({ kind: 9, pos, vel, size: 1.9, size1: 2.4, life: 2.1, hold: 0.62, alpha: 0.95, color: '#20262e', color2: '#2e3540' }, 1);
```

READY: the butterfly GLB's blade tip (skins-A2 #8): derived once per loaded GLB from its blade bone (the vertex skinned
to it that lies farthest from the bone, weight >= 0.6), as an invisible child of that bone ('skin-blade-tip'), so
`'tip'` and the grip -> tip axis follow the blade through every flip (checked with a probe: grip -> tip 0.19 m, the
marker stays on the blade tip through the draw, the inspect and the flips). It moves every BF effect placed on the
axis (`'tip'`, `ctx.vm.at(u)`, bands, `along` / `gather`, `{ u }` points, `follow: 'weapon'` rings, the dissolve /
heat / scan fronts): check your BF frames.

READY: the karambit's axis rides on the knife (skins-A2 #10). The karambit's grip is the arm's Hand bone, and the
knife spins round the finger ring relative to the hand in the draw (0-0.45 s) and in two stretches of its inspect
(0.13-0.55 s, 1.75-2.13 s), so a hand -> tip axis swung and shrank (0.064 m instead of 0.155 m 0.24 s into the draw)
and the knife's vertices spread over u 0.17 .. 1.57 on it. Its axis (u 0, the origin of every u: `ctx.vm.at(u)`,
`'mid'`, bands, `along` / `gather` / `surface`, `{ u }` points, `follow: 'weapon'` rings, the heat / dissolve / scan
fronts, the measured range) now starts at the idle Hand position carried by the knife's root bone. In the idle hold
that is the Hand itself, re-measured every frame, so nothing tuned on the idle axis moves; in every other pose it turns
with the knife, and the knife stays at u 0.05 .. 1. The attacks do not move the knife in the hand, so they are
unchanged. Both facings work (the 'right' facing's half turn about the handle is taken out and put back with its
blend weight). The first draw of a session uses the same point measured in the build, and its range is measured on
its first frame (it ran on the defaults -0.3 / 1.03 until the first idle hold). `'grip'` itself stays the hand: while
the knife spins, the knife-fixed point swings up to 0.19 m away from the fist (to the far side of the ring), so
effects that follow or start at `'grip'` (the A02 storm cloud, B03's grip embers) stay where they were. Checked in the
build with a probe (`skinsA/a1/tools/kbgrip.mjs`, every frame of the first and second draw, the inspect, both
attacks and both facings): the engine's axis stays 0.155 m long and the knife stays at u 0.05 .. 1 from the first frame
of the first draw (range -0.05 / 1.0 at once), the idle hold and the attacks give exactly the old axis, and with the
'right' facing the axis follows the blend. Nothing to change in a theme; A04's `glowAt` workaround is gone (its
karambit glows through the spin draw like the other knives).

READY: swing trail, third pass: the streak fades along the tip's path (bright at the blade, gone at the tail, squared)
and toward the inner edge, and each frame step is cut into ~1.2 cm pieces, so a fast slash is a smooth tapering streak
instead of a flat evenly lit quad. Nothing to change in a theme.

READY: the butterfly turntable in a fresh profile (skins-B #5): fixed as proposed (`buildPreview` builds the part groups
of the GLB before it copies it). Checked: fresh profile, every weapon on 默认, the panel on the 蝴蝶刀 tab, cards B03 and
A03 clicked: the turntable knife wears `finish:vm:pv:BF:<id>:primary / secondary / trim` at once.

## Test hooks

`__sniper.skins.ctx()` / `ctx(true)` returns the viewmodel / turntable context (e.g.
`__sniper.skins.ctx().vm.bolt({ along: true, life: 2 })`); `__sniper.skins.uniforms(w)` the shared material uniforms;
`stats()` adds `lines`, `atlas`, `tracks`, `afters`, `fx` (calls per material effect) and keeps `particles.ghost`
(= the normal-blended world particles).

## Answers

### skins-A2 (ENGINE_REQUESTS_A2.md)

1. Rings that follow the weapon: READY as proposed: `ctx.vm.ring({ follow: 'weapon', at, radius, width, tilt, spin,
   precess, life, fadeIn, color, color2, alpha, segments })` (`segments` = dashes, `spin` turns the dashes; up to 12
   rings per space, not only 3). Re-evaluated every frame from the weapon's grip / tip (also in the turntable).
2. Spark streaks: READY as kind 8 (5 was already the voxel): `kind: 8, stretch: 0.03, size: <width m>`; the streak is
   built in the vertex shader from the particle's velocity (no CPU projection), head brighter than tail.
3. Iridescent sheen: READY as the layer field `sheen: { k, scale, drift, pos, sat, power }` (its own uniforms, so
   `edge` and `sheen` work together).
4. Heat with a front and a cool-down: READY: `ctx.heat({ rise, hold, cool, peak, from: 'grip', front })`, ramp as
   asked (#5a0c02 0.25 -> #c2260a -> #ff7a1a -> #ffd36a -> #fff4dc 1.0), albedo darkening up to 55 %. Your current
   `ctx.heat({ keys })` calls work unchanged (the level holds between your two calls; the second replaces the first).
   Faded out when the inspect stops.
5. Flat ground ring / disc: READY as proposed: `ctx.world.ring({ pos, r0, r1, width, life, color, color2, alpha, fill,
   segments })` (flat, lifted 3 cm above `pos.y`). For the ground height use `ctx.world.ground(pos)` (the walkable
   surface / cover top under the point), more exact than `pos.y - 0.95` on steps and slopes.
6. Normal-blended world dots: READY: `ctx.world.emitSolid(o, n)` (or `blend: 'normal'` in `o`), 48 slots in the world
   pool (the old ghost pool is merged into it: no extra draw call). Kinds 0-8 all work normal-blended.
7. Body-shaped emission: READY: `ctx.world.body(o, n, { feet, height, facing, order: 'up' | 'down' })`; your own
   sampler is fine too.
8. Butterfly tip socket: built in the skin engine (no change to the knives module): READY (see "Round 2"). The derived
   tip is an Object3D child of the blade bone at its far end, used by `held()` for the BF grip -> tip axis. Your
   fallbacks can stay; with the tip in place a `from: 'grip'` heat front and `follow: 'weapon'` rings follow the blade.
9. Puff shape at small sizes: thanks. Kind 7 stays as it is (other looks use it); for soft clouds there is now kind 9
   `cloud` (three soft lobes, no star outline at any size; see "Round 2"). `blend: 'normal'` kind 0 for steam is a good
   choice too.
10. The karambit's axis during its draw: thanks for the measurements. READY as proposed (see "Round 2"), with three
   additions: the point is re-measured in every frame of the idle hold with the facing half turn taken out (so the
   'right' facing and its deploy blend work), the first draw starts from the same point measured in the build, and the
   range is measured on the first frame of that draw. One difference: the knife-fixed point is the axis origin only,
   and `'grip'` stays the hand, because during the spins the point is up to 0.19 m from the fist. Done after you
   finished (skins-A1, as the coordinator allowed): A04's karambit `glowAt` workaround is removed, so the draw glow
   starts with the draw as on the M9 / butterfly. A05 needed no change.

### skins-B (ENGINE_REQUESTS_B.md)

1. B-tier inspect events: READY exactly as proposed (`inspectOf` returns `theme.inspect[w].events` for B; the
   turntable demo plays them).
2. `ctx.sweep(dur, k)` honours k: READY (in `skinFx.w`, clamped 0..3). Your themes' k values now apply as written.
3. Run-band shape: READY as `fx.run: [bands, speed, sharpness]` (shared uniform `skinRun`, default `[2.5, 1.6, 6]`).
4. Pulse clock speed-up: READY as `fx.inspectPulse` (per-weapon glow clock at `1 + inspectPulse x run`).
5. Butterfly turntable in a fresh profile: thanks for the exact cause. Fixed as you proposed: `buildPreview` calls
   `boneGroups(s, PART_ROLES.BF_GLB)` on the skinned GLB meshes before copying them (the same one-time index reorder as
   the first skin; the held knife keeps drawing the same triangles). The turntable demo goes through the same copy.
   READY: checked in a fresh profile (cards B03 / A03 on the 蝴蝶刀 tab: the turntable shows the skin at once).
6. Swing trail inner colour: READY as proposed: `fx.trailInner` (0..1; default 0.04 on the M9 / karambit trail, 0.15
   on the butterfly GLB's trails, i.e. today's look), passed as `trail.setColor(a, b, k, inner)` (viewmodel) and
   `setSkin({ trail: { colors, gate, inner } })` (butterfly GLB, blended in with its attack-window gate). Vertex
   colours only, no new program. B05 can use `trailInner: 0.5` for teal -> violet. Done: B05 sets it now (skins-A1,
   after skins-B finished).
7. Soft wisp particle: READY as kind 10 `wisp` (see Particles). B02's peeling mist (`MIST`) now uses it: `kind: 10,
   aspect: 3`, size 0.012 -> 0.036, alpha 0.25 (skins-A1's theme-side switch; `MIST_SHEET` is unchanged).
- Additive trails washing out over the bright sky (skins-B's known issue): fixed in the engine with `fx.trailCover`
  (default 0.85 x the colour's saturation; see Lines). B03's orange and B04's green need no change. The butterfly
  GLB's own trails are not covered (see the note there).
