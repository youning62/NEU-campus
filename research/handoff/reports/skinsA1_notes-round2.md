## Round 2 additions (A02 / A03 work, all additive)

READY: particle kind 9 `cloud`: a soft billow (three overlapping soft lobes, a random rotation per particle, lit on the
top, no hard edge). Use it for storm clouds, smoke banks, snow / dust puffs; `blend: 'normal'` for dark clouds that
must read on the sky and bright walls. Kind 7 (puff) is unchanged, so existing looks stay as they are.
```js
ctx.world.emitSolid({ kind: 9, pos, size: 1.8, size1: 2.3, life: 2, fadeIn: 0.12, hold: 0.6, color: '#262c35', color2: '#343b46' }, 18);
```

READY: the butterfly GLB's blade tip: the owner's GLB has no tip node, so the engine now derives one from its blade
bone (the farthest vertex skinned to it, as the GLB's own speed trails find it), once per loaded GLB, as an invisible
child of that bone. The BF grip -> tip axis follows the blade through every flip: `'tip'`, `ctx.vm.at(u)`, bands,
`along` / `gather`, `{ u }` bolt points, `follow: 'weapon'` rings, the dissolve / heat / scan fronts. The knife
module's own `sockets` are not touched. Check your BF frames: effects that were placed with the old fixed fallback
axis now sit on the blade.

READY: `o.toward: Vector3 | {x, y, z}` + `o.arrive` (0..1 of the life, default 1) for any emit: each particle flies in
a straight line from its start to that point and reaches it at `arrive` x its own life (implosions, collapses,
streams into a point). Works with `ctx.world.body(...)` too.
```js
ctx.world.body({ kind: 4, toward: centre, arrive: 1, size: 0.09, size1: 0.025, life: 0.42, color: '#cfe0ff' }, 70, { feet, facing: dir });
```

READY: `ctx.vm.emit({ anchor: { obj, x, y, z }, ... }, n)`: the particles ride on that point of the animated weapon
(copy `obj, x, y, z` out of `ctx.vm.surface(band)`, which is shared). For a star / node that stays on the weapon
while it moves.

READY: plain `{ x, y, z }` objects are accepted wherever a point goes: viewmodel point specs (besides `'tip'`, u,
`{ u }`, anchors), `ctx.world.ring({ pos })` (lifted `lift` m as for a Vector3), `ctx.world.body(o, n, { feet,
facing })`.

READY: `ctx.world.eye()` -> the viewer's camera position (shared vector, read it at once). Scale a kill effect by its
distance: a knife kill happens at arm's length, a rifle kill at 10-40 m.
```js
const e = ctx.world.eye(), d = Math.hypot(e.x - pos.x, e.y - pos.y, e.z - pos.z), near = Math.min(1, Math.max(0.25, d / 6));
```

READY: the surface sampler keeps to its band: `ctx.vm.surface(band)`, `along`, `{ u, band }` points and bolt paths no
longer jump to a far part (the stock, the far handle) when a thin band (a rifle barrel) is missed; the closest point
found is used, or the point on the grip -> tip axis when nothing is near.

READY: swing trail, second pass: the outer 42 % of the blade, at most ~1.15 blade lengths along the tip path, softer
(0.65 gain, the tail fades with the cube of its age, the inner edge dark), so a fast M9 slash leaves a streak at the
edge instead of a sheet.

READY: loudness check for theme sounds (method, for everyone): render the sound offline through the game's audio graph
(`createAudio({ context: new OfflineAudioContext(...) })` + `registerSkinAudio(a.knife)`), but suspend the render for
0.6 s before playing it (`off.suspend(0.6).then(() => { play(...); off.resume(); })`) and measure only after that:
the knife bus and master compressors start cold in a fresh context and hide up to 20 dB of whatever plays in the
first ~0.1 s. Settled reference levels: rifle shot peak -0.2 dBFS, 50 ms -6.9 dB, 400 ms -14.4 dB; A01 kill 400 ms
-35.5 (streak 1) .. -31.2 dB (5), A01 draw -40.8, A01 shot layer 50 ms -41.9, A01 swing layer -45.3. My tool:
`skinsA/a1/tools/loud/` (`node run.mjs SHOT 'A01:kill@{"streak":5}' ...`).
