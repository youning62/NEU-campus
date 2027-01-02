# Engine requests from skins-A2 (A04 熔炉 Foundry, A05 全息 Hologram)

Owner of this file: skins-A2. Answers go in `ENGINE_NOTES.md` (skins-A1). Everything below is on top of the primitives
already announced (dissolve noise / voxel / star + edge glow, heat ramp, scan band, glitch, UV scroll, ground bounce,
star / voxel / glyph sprites, bolt / arc + ring primitives, surface emission, per-theme spirit / emblem textures,
`kill.sound` of the streak). Numbered by priority. While a request was not READY the themes used a fallback built
from the existing API (noted per item); requests 1–9 are READY or answered and those fallbacks are gone; #10 (the
karambit's axis during its draw) is feedback with a proposal, worked around in A04 (see Status).

## 1. Rings that follow the weapon (A05 inspect: holographic rings orbit the weapon)
- **Why:** the rings must stay around the blade / barrel while the inspect moves and rolls the weapon. A ring fixed in
  the viewmodel scene drifts off the weapon within a few frames.
- **Proposed API:** `ctx.vm.ring({ follow: 'weapon', at: 0.5 /* 0 grip .. 1 tip */, radius: 0.045, width: 0.004,
  tilt: 0.35 /* rad off the weapon axis */, spin: 4 /* rad/s about the axis (orbit) */, precess: 1.5, life: 1.6,
  fadeIn: 0.15, color, color2, alpha, segments /* dashed look, 0 = solid */ })`; up to 3 at once. Re-evaluated every
  frame from `target.grip` / `target.tip`.
- **Fallback now:** sparkles emitted on a circle round the weapon (they do not follow it).

## 2. Spark streak particle kind (A04 draw, inspect, kill)
- **Why:** hot sparks read as short bright streaks stretched along their motion; round dots read as embers or snow.
- **Proposed API:** `kind: 5` (or the next free number) = a thin line segment stretched along the particle's
  screen-space velocity, length `∝ speed × stretch`, head brighter than tail. Same program, for example a `pvel`
  attribute projected in the vertex shader (no per-frame CPU projection).
  Options `stretch` (s, default 0.03) and `size` = line width.
- **Fallback now:** kind 2 sparkles plus kind 0 dots with gravity.

## 3. Iridescent / rainbow sheen in the finish (A05 look)
- **Why:** the hologram should shift hue with the viewing angle, like coated glass: soft rainbow at the edges and on
  glancing faces, calm face-on. A painted gradient stays put and reads as pastel paint.
- **Proposed API:** a layer field `sheen: { k: 0.6, scale: 2.5 /* hue cycles across 0..1 of the fresnel term */,
  drift: 0.15 /* hue scroll per s */, pos: 0.8 /* extra hue change along the weapon (skd) */, sat: 0.55 }` adding
  `k × rainbow(fresnel × scale + skd × pos + time × drift) × fresnel^1.5` to the emissive. It could share the `skinEdge`
  uniform slot: edge colour `'rainbow'` + strength.
- **Fallback now:** a cyan fresnel `edge` plus a painted pastel gradient.

## 4. Heat ramp driven by the theme, with a front along the weapon and a cool-down (A04 inspect)
- **Why:** the design is "heats dull red → orange → white along the blade / barrel, then quench: cools back to iron".
  That needs the level over time from the theme timeline, and a front that travels from the grip to the tip (hot near
  the guard first), then cools, tip first.
- **Proposed API:** `ctx.heat({ rise: 1.2, hold: 0.35, cool: 0.6, peak: 1 /* 1 = white hot */, from: 'grip',
  front: 0.35 /* softness along 0..1 */ })`, or the lower-level `ctx.heat(level, dur)` tween (I can chain several
  calls from my events). The ramp: dull red `#5a0c02` (level 0.25) → cherry `#c2260a` → orange `#ff7a1a` → yellow
  `#ffd36a` → white `#fff4dc` (1.0), as emissive on top of the albedo, with the albedo darkening slightly while hot.
  Cancelled or reset when the inspect stops.
- **Fallback now:** `ctx.flash` pulses plus a `sweep` in the glow colour.

## 5. Flat ground ring / disc in the world (A05 kill scan ring, A04 kill molten puddle)
- **Why:** "a scan ring sweeps outwards across the ground" (A05) and a glowing molten pool under the splash (A04) read
  best as a flat shape lying on the ground.
- **Proposed API:** `ctx.world.ring({ pos /* ground point */, r0: 0.2, r1: 6, width: 0.15, life: 0.9, color, color2,
  alpha, fill: 0 /* 1 = a disc: molten puddle */, segments /* dashes / hex look */ })`. The ground height is the
  victim's feet, `pos.y - 0.95` from `world(ctx, pos, dir)`.
- **Fallback now:** 48 voxel dots on a circle with radial velocity and drag (A05), and orange dots with no velocity
  on the ground (A04).

## 6. A few normal-blended soft dots in the world pool (A04 steam, A05 voxels on bright walls)
- **Why:** additive white steam and pale voxels disappear against the bright campus walls and sky at 10–40 m. The
  ghost pool is already normal-blended (same program, one draw call) but has only 4 slots.
- **Proposed API:** raise `skin-world-ghost` to about 48 slots and add `ctx.world.emitSolid(o, n)`, which emits
  into it (kinds 0 / 1 / voxel / glyph). It adds no draw call, because the pool exists already. The A01 head sprite
  keeps its slots first.
- **Fallback now:** additive with higher alpha and darker colours (steam `#c9d2dc`).

## 7. Emission from a body-shaped volume (A05 kill: the victim's outline dissolves into voxels)
- **Why:** "voxel particles shaped roughly to a standing body". I can place them myself with `ctx.world.emit(o, 1)`
  per particle and a reused `o.pos` (no allocation), so this is a nice-to-have.
- **Proposed API:** `ctx.world.body(o, n, { feet, height: 1.9, facing })`: positions sampled on a simple standing
  silhouette (legs, torso, arms, head ball), optionally timed bottom-up / top-down via `o.order: 'up' | 'down'`
  (life offset by height).
- **Fallback now:** my own sampler in `a05-hologram.js`.

## 8. A tip socket for the butterfly GLB (A04 heat front, A05 rings / scan, both: surface bands)
- **Why:** the owner's butterfly GLB has no node named "tip", so `held()` falls back to `grip + (0.05, 0.05, -0.2)`,
  fixed in the viewmodel space. Everything measured along the weapon axis (heat front and bias, scan band, dissolve
  sweep, `along` / `gather` bands, rings with `follow: 'weapon'`) then ignores where the blade points: the measured
  range is clamped (u0 -0.05, u1 0.95) and the knife covers only u 0 .. 0.36 of that axis in the idle pose.
- **Proposed:** derive a tip for the external GLB from its blade bone, the way its speed trails already find the far
  end of each part (`createTrails`: bones matching `Navaja|Mango`, the farthest vertex weighted to the bone): an
  Object3D child of the blade bone at that far point, handed out as `sockets.tip` (and `bladeBase` at 45 %). The
  knives module is not mine or yours to edit alone, so this may need its owner.
- **Fallback now:** A04 heats the butterfly evenly (no front; a bias along the fallback axis makes the far end a bit
  hotter), A05 puts its rings round the hand / open blade area and scans the whole knife.

## 9. The puff kind (7) reads as a soft five-point star at small sizes (feedback, no request)
- At viewmodel sizes (0.02 .. 0.08 m) the `0.1 sin(5θ)` lobe term dominates the outline, so a cloud of puffs looks
  like blurry stars. For steam I use kind 0 with `blend: 'normal'` instead, which reads well. If you want puffs for
  small steam / smoke too, a smaller lobe amplitude when the point size is small (or 3 lobes) would do.
- Update: answered with kind 9 `cloud`; both A04 steams (the kill and the viewmodel quench) use it now.

## 10. The karambit's grip -> tip axis during its draw (feedback with a proposal; A04 has a workaround)
- **What I see:** the karambit's grip is `sockets.hand` = the arm rig's `Hand` bone, not a point on the knife. In the
  draw clip the knife turns round the finger ring relative to the hand, so the hand -> tip distance runs 0.122 m (step
  6 after the draw starts) -> 0.23 -> 0.064 (step 18, 0.3 s: the tip next to the hand) -> 0.108 -> 0.147 -> 0.155 m
  (0.6 s on, as in the idle hold). From about 0.25 to 0.45 s the whole knife projects to u01 = 1 (knife meshes
  p10 / p50 / p90 of u01 = 1 / 1 / 1, 0.61 / 1 / 1, 0.33 / 0.62 / 1), so a heat front from the tip lights the handle and
  the ring too (the A04 draw glow turned the whole karambit red in 0.15–0.45 s), and any `'tip'` / band / `{ u }`
  effect sits in the wrong place meanwhile. Every draw, not only the first. Measured with a probe in my capture tool
  (`skinsA/a2/tools/a2shots.mjs`, phase `kbprobe`, reading `skins.uniforms('KB')` and the knife's vertices each step).
- **Also:** `rangeOf` measures u0 / u1 only in the idle pose (`kn.t > 0.2`), so the first draw of a session runs on the
  defaults (-0.3 / 1.03 instead of the karambit's -0.05 / 1.0): the handle then reads about 0.07 higher in u01
  (p90 0.63 instead of 0.56). Small, but it shifts every front on the first draw of each knife.
- **Proposal:** a knife-fixed grip for the karambit, derived like the butterfly tip: an invisible Object3D child of the
  knife's root bone (`Karambit_Root`) placed where the `Hand` bone is in the idle pose, used by `held()` as the grip.
  In the idle hold it is the same point as today (so every theme's measured bands and fronts stay valid), and in the
  draw / inspect it moves with the knife. The range could then be measured once at the first `held()` (the knife is
  rigid, so u0 / u1 no longer depend on the pose).
- **Workaround now:** the A04 karambit draw glow starts at 0.5 s (`glowAt`), once the knife has settled in the hand;
  the sparks still fly during the turn. A05's karambit draw (a voxel dissolve from the grip) keeps its timing: the
  wrong axis only changes the order in which the voxels appear for 0.2 s.

## Status
| # | request | state |
|---|---|---|
| 1 | weapon-following rings | READY; used by the A05 inspect (three rings per weapon) |
| 2 | spark streak kind | READY (kind 8); used by A04 draw / inspect / attack / shot / kill |
| 3 | iridescent sheen | READY (layer field `sheen`); used by A05 primary / secondary |
| 4 | heat front + cool-down | READY; used by A04 draw / inspect / shot (keys + `frontKeys` form) |
| 5 | flat ground ring / disc | READY; used by both kills (A04 pool + heat ring, A05 scan rings + descending scan line) |
| 6 | normal-blended world dots | READY; used by both kills (A04 steam, A05 deep voxels) |
| 7 | body-shaped emission | READY; used by the A05 kill (my own fallback sampler is removed) |
| 8 | butterfly tip socket | READY (derived blade tip 'skin-blade-tip'); A04 / A05 butterfly settings tuned for it (blade band, heat front from the guard, rings along the blade) and checked in the build |
| 9 | puff shape at small sizes | answered with kind 9 `cloud` (READY): the A04 kill steam and the viewmodel quench steam use it (normal-blended) |
| 10 | karambit axis during its draw | open (feedback + proposal); A04 works around it (karambit draw glow from 0.5 s) |

Also used since they became READY: `ctx.world.eye()` (both kills scale with the viewer's distance), `ctx.after`
(A04 steam breaths, A05 draw lock-in), `ctx.world.ground`. The pre-engine fallbacks are gone from the theme files;
nothing IN TEST or PLANNED is called. Open: #10 only (not blocking: the themes ship with the workaround).
