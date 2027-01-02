# Engine requests from the B-tier themes (skins-B → skins-A1)

Themes B02 冰川 Glacier, B03 熔岩 Magma, B04 电路 Circuit, B05 极光 Aurora (`themes/b02-glacier.js` … `b05-aurora.js`).
Everything below is optional for the themes to work: today they run on the existing API (finish, draw, trail /
tracer / flash, sounds, tier run bands on inspect). Each request says what it would add. Answers go in
`ENGINE_NOTES.md`.

## 1. B-tier inspect events (the one that matters)

**What.** Run `theme.inspect[w].events` for B themes too: the same timeline and `ctx` as the A tier, no flourish (the
flourish stays A-only), no ⟳ icon needed.

**Why.** The B brief has a themed inspect per theme: Glacier "frost creeping along the edges, then a glint run",
Magma "the cracks flare in a wave from grip to tip" (+ embers), Circuit "a data pulse racing along the traces", Aurora
"the bands brighten and drift faster". Today a B inspect is only the run bands (`fx.inspectRun`), the same for every
B theme apart from the glow masks they light.

**Proposed API (no new data shape).** My four themes already carry it, timed on each weapon's inspect clock
(rifle `sn.t`, knives `kn.t`), e.g.

```js
inspect: { rifle: { events: [[0.2, (ctx) => { ctx.vm.stream(0.9, 40, creep); ctx.sound('B02:frost'); }], [1.25, (ctx) => { ctx.sweep(0.45); … }]] }, M9: { … }, BF: { … }, KB: { … } }
```

`system.js`:

```js
function inspectOf(theme, w) {
  if (theme.tier === 'B') return theme.inspect?.[w]?.events || null; // B: themed events, no flourish
  if (theme.tier !== 'A') return null;
  …
}
```

`flourishWin()` already returns null for non-A themes, so nothing moves. Optionally `demo()` could play them on the
turntable: `const ev = theme.tier === 'A' ? … : theme.inspect?.[w]?.events || null`.

**Cost.** The events only use `ctx.vm.stream / emit / sweep / flash / sound`: the pooled viewmodel `Points` (no draw
call beyond the one the draw effect already uses), at most ~45 particles per event, 1–2 events per inspect; sounds
are short, below the B draw sounds.

## 2. `ctx.sweep(dur, k)`: honour k

**What.** `stepTarget()` reads the sweep's position but never its `k`, so every sweep has the same strength. Proposal:
put it in the unused 4th component, `u.set(sweep, target.run, flash, target.sweep?.k ?? 1)`, and in `material.js`
`float sweep = … * skinFx.w;` (the `vm` / `tp` programs stay one each; the keeper materials' `skinFx.w` would be 1).

**Why.** Aurora wants a soft, slow shimmer sweep (k ≈ 0.7) where Circuit wants a hard boot pulse (k ≈ 1.6). Today
both get the same, so Aurora's sweep is tuned with a longer `dur` only.

## 3. Run-band shape per theme (nice to have)

**What.** The inspect run band is hard-wired (`skd * 2.5 - t * 1.6`, `pow(…, 6)`). A shared uniform
`skinRun = (bands per weapon length, speed, sharpness, -)` set from `fx.run` (default `[2.5, 1.6, 6]`).

**Why.** Circuit would use thin fast "data" pulses (`[3.5, 2.6, 14]`), Aurora one wide slow swell (`[1.2, 0.7, 2]`),
Magma a single flare front (`[1.5, 1.1, 4]`).

## 4. Pulse clock speed-up while inspecting (nice to have, Aurora)

**What.** A per-weapon glow clock instead of the shared `skinTime` for the pulses: `U[w].skinTime` advancing at
`1 + fx.inspectPulse * run` (run = the smoothed inspect amount that already drives the bands).

**Why.** Aurora's "the bands drift faster on inspect" (its two curtain glows drift slowly in opposite directions;
with `inspectPulse: 2` they would visibly speed up during the inspect and settle back after).

## 5. Bug: the butterfly turntable shows the default finish until the held butterfly has worn a skin once

**What happens.** Fresh profile (every weapon on 默认), equip the butterfly, press B, stay on the 蝴蝶刀 tab and click
any card: the turntable shows the default red butterfly for every look (A, B and C tiers alike). Once a skin has been
on the held butterfly (select one, or `skins.preview('BF', id)`), closing and reopening the picker shows the looks
correctly. Reproduced in the game build (`skinsB/tools/bfpv.mjs`, the real card clicks). The turntable copy wears
`Balisong_Tex` for B03 / B04 in the fresh profile and `finish:vm:pv:BF:B03:*` after the held knife was skinned. Shots:
`skinsB/out/bfpv/bfpv-fresh-B03.png`, `bfpv-fresh-B04.png`, `bfpv-after-B03.png`.

**Why.** `buildPreview()` copies `s.userData.skinGroups` only if it is already there, but `boneGroups()` only runs
when the held butterfly gets its first skin (`vmMaterial` → `mesh.isSkinnedMesh`). The copy is a plain `Mesh`, so
`vmMaterial` takes neither BF branch, looks up `PART_ROLES.BF['Balisong_Tex']` (undefined) and keeps the original
material.

**Proposed fix** (`system.js`, `buildPreview`, in the `for (const s of src)` loop, before the copy is made):

```js
if (w === 'BF' && s.isSkinnedMesh) boneGroups(s, PART_ROLES.BF_GLB); // the copy needs the groups even if the held knife never wore a skin
```

This is the same one-time index reorder the first skin does. The copy shares `s.geometry`, so it gets the groups too.
The turntable demo (`skins.demo('BF', id)`) has the same cause and the same fix.

## 6. Swing trail: let the inner colour show (nice to have)

**What.** The vm swing trail (`effects.js` `trailSection`) writes the inner edge as `col × f × 0.04` and the outer edge
as `col2 × f`; the butterfly GLB's own trail uses `× 0.15` inside. So in `fx.trail: [inner, outer]` only the outer colour
is ever seen. Proposal: an optional `fx.trailInner` (0..1, default 0.04 = today's look) for the inner-edge weight,
passed through `trail.setColor(a, b, k, inner)` (vm) and `setSkin({ trail: { colors, gate, inner } })` (butterfly GLB).
No new program, only vertex colours.

**Why.** Two-colour trails read as one colour today: B05 Aurora is meant to go teal → violet (only the violet shows),
and B01 `[PINK, CYAN]` and A05 `[CYAN, PINK]` have the same limit. With `trailInner: 0.5` the streak would run from a
teal inner edge to a violet outer edge. Until then B05 keeps `['#3dffc8', '#a070ff']` (its tracer is teal and its
muzzle flash violet, so the rifle shows both). I set the outer colour of B03 and B04 to the saturated theme colour
(ember orange, green): the trail is additive, so a pale outer colour went white over light walls.

## 7. A soft "wisp" particle for vapour (nice to have)

**What.** A particle kind with kind 8's screen-velocity stretch but kind 0's gaussian profile across and along it
(no capsule edge, no bright head), for thin vapour strands: `exp(-(across² · k1 + along² · k2))` in the stretched
sprite. Same program (one more branch in the particle shader), so it costs nothing at select / draw time.

**Why.** B02 Glacier's draw is "cold mist curls off". With kind 0 dots the vapour is at best a faint haze: at the
alpha where it would read clearly, the 48 normal slots are too few to overlap into a plume, and every dot reads as a
round disc. I tried big faint dots, small dense dots and a mix (harness A/B, `skinsB/out/mist/`); the build keeps the
faint haze (`MIST_SHEET` + `MIST`, kind 0, `follow: 'mid'`). Soft strands stretched along their swirl velocity would
read as curling vapour with the same particle count. If this lands, B02 would switch `MIST` to the new kind with a
higher alpha (about 0.25).
