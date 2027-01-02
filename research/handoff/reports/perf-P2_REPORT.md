# P2: render pipeline perf pass (hitches, warm-up, shadows, presets, far/fog, post/env)

Worktree `/tmp/claude-0/s/457294319962/scratchpad/wtp2` (base 4fb9ab8), final build `perf/p2/build`.
All numbers are from headless Chromium + SwiftShader (ANGLE): counts (programs, draws, uploads, shadow re-renders)
are real; milliseconds are only good for ratios. Tools: `perf/runner.mjs` (shared), `perf/p2/tools/*`, job scripts in
`perf/p2/jobs/`, raw results in `perf/p2/runs/`, shots and crops in `perf/p2/shots/`.

TBD-RESULTS

## Changes, file by file

All new behaviour sits behind `src/core/perfSwitch.js`: `?perfpass=0` turns every item off (the game then runs the
base 4fb9ab8 code paths), and each item has its own switch (table below).

- `src/core/perfSwitch.js` (new, 6 lines): `PERFPASS`, `perfOn(name)`, `perfNum(name, default)`.
- `src/core/warmup.js` (new): shader pre-compile and warm-up draws. At load (after frame 3, behind the loading screen)
  and after a preset change (the last frame stays up, with a small note 正在预热着色器): wait for the material
  library to bind its KTX2 sets (cap 20 s), `renderer.compileAsync(scene)` into a 4x4 stand-in target that compiles
  exactly like the real one (the post chain's HalfFloat MSAA target, or an sRGB target flagged like the canvas), then
  draw every mesh once (hidden ones too: visibility, material visibility, frustum culling, empty instance counts, LOD
  levels forced for that draw and restored in the same task) in chunks of 800, on its own camera layer (30), with the
  sun's shadow pass drawing the same chunk's casters. Programs, D3D vertex-layout variants, texture and buffer uploads
  all happen there. `ctx.precompileStats` has the numbers.
- `src/core/shadows.js` (new): shadow update policy + static/moving split (details under Shadows).
- `src/main.js`: creates the warm-up and the shadow policy; the loading screen is removed when the warm-up is done
  (`window.__ready` too); `ctx.setQuality` runs a warm-up after a real preset change; the frame loop asks the policy
  (falls back to the old test in game modes, with `?shpol=0`, `?pipe=0` or `?shadowdt=0`) and skips the render while a
  warm-up holds it; the old refit body is moved, unchanged, into `refitShadow(yaw)`.
- `src/core/quality.js`: 中画质 Medium preset (`?medium=0` off) between Low and High; `presetPixelRatio()` caps every
  preset at 1.5 (`?prcap=0` off; only Ultra had 2).
- `src/core/perf.js`: watchdog ladder Ultra -> High -> Medium -> x0.8 -> Low -> x0.75 -> x0.6; each one-second sample
  is the rate of its median frame (`?wdmed=0` off), so hitches cannot pass for a slow machine.
- `src/core/engine.js`: initial pixel-ratio cap 1.5; PMREM prefilters into the previous target when the cube size is
  unchanged (`?pmremreuse=0` off).
- `src/core/post.js`: GTAO clip-box test before the normal rebuild, denoise early-out for all-white neighbourhoods,
  GTAO skipped in frames whose view misses the core box (`?aofast=0` off). Same image.
- `tools/gate/snellguard.mjs`: optional `--q=` (extra page parameters, e.g. `--q=perfpass=0`).

TBD-SECTIONS
