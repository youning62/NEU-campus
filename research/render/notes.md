# Render realism: quality presets, lighting, post chain, material enhancement

Scope: tuned by eye on the **NEU core** only (Snell, Curry, Krentzman Quad and the gateway on Huntington, Ell, Dodge,
Richards, Hayden, Churchill, Mugar, Forsyth St edge). The post chain is global. Material enhancement and AO are applied
only inside `CORE_BOX` (src/core/engine.js: x -120..240, z -130..230), plus glass everywhere.

## Presets: `?q=low|med|high`

| preset | what | extra cost |
|---|---|---|
| `low` | the previous look and code path, unchanged: ACES, hemi 0.25-0.7, env 0.12, FogExp2 0.00022, direct `renderer.render`, canvas MSAA | none |
| `med` | rebalanced lighting + filmic grade folded into the tone-map function + height fog + runtime material enhancement. **No extra passes** | same draw calls as low; some heavier fragment shaders (noise) |
| `high` | med + post chain: HDR MSAA x4 target with depth texture, GTAO at half res (normals rebuilt from depth, so no extra geometry pass, clipped to the core box), night-only bloom, one final pass (AO composite with distance fade, vignette 0.1, tone-map/grade, sRGB) | +3 draws by day, +16 at night (bloom mips) |

Default preset: `high` on desktop GPUs. `med` on phones and tablets, and also on **SwiftShader/llvmpipe**, so headless
`tools/shot.mjs` shots from other agents stay fast; they show the new lighting and materials but not the AO/bloom.
Pass `--q=q=high` to see the full chain. `?q=low` is the fallback and looks the same as the old game: on the gate pose,
the mean pixel difference between an old build and the new `?q=low` was 0.5/255, which is the random pedestrians.

## What changed

- **Lighting** (engine.js `LIGHT`):
  - Hemisphere fill drops from 0.25+0.45·day to 0.20+0.02·day. Night keeps its old fill floor.
  - Sky-PMREM environment 0.12 → 0.22, so fill now comes from the sky's directions: blue-ish shadows, real reflections.
  - Sun 2.8 → 3.4, ground bounce colour darker. Exposure 0.57+0.42·day.
  - Net effect: real sun/shadow contrast instead of flat fill.
- **Grade** (post.js `installGrade`): `CustomToneMapping` = ACES, then 10 % desaturation, a small toe lift (ACES crushes
  darks), and a cool-shadow/warm-highlight split. All materials, the Sky and the final pass use it, so tone mapping
  happens exactly once. In `high` the scene is rendered linear into the HDR target and tone-mapped only in the final pass.
- **Atmosphere** (post.js `installHeightFog`, med/high): the FogExp2 chunk is replaced by exponential fog over radial
  distance. Its density falls off with the ray's mean height (scale height 100 m, ground density 0.00035):
  - ground-level haze is about 7 % at 200 m, 11 % at 350 m and 30 % at 1 km, which softens the far-proxy cut-off at 200-350 m;
  - tower tops and aerial views stay clearer.
  - `scene.fog` is still a FogExp2, so its colour logic is unchanged.
- **Material enhancement** (new src/world/lib/matEnhance.js, run automatically from `time.set`; only new materials are processed):
  - Opaque rough materials on meshes in the core box get a chained `onBeforeCompile` patch. It adds world-space macro
    tone variation (breaks tiling), brown-grey grime on vertical faces in the first ~1.8 m, faint rain streaks on masonry,
    and roughness variation (strong on walls, weak on floors). The patch keeps any kit patch restored by glb.js, and extends
    `customProgramCacheKey`.
  - Masonry-named materials (brick/stone/precast/concrete…) that have a detail map but no bump map use that same map as
    their bump map. This gives mortar recesses and joint/grain relief without a new texture. Brick uses a negative scale,
    because light mortar is recessed.
  - Glass, everywhere: roughness ≤ 0.08, metalness ≤ 0.2 (dielectric Fresnel), and an explicit env map at 1.2× the scene
    environment intensity. The old flat "fake sky" day emissive is cut to 40 %.
  - Material names, maps and map colour spaces are not touched, so the glb.js `restore()` rules still hold.
    `neuNight` day intensities are scaled in place, so the day/night listeners keep working.
- **facadeKit.js**: not changed. The core uses `b/core/_kit` (not mine), and the runtime enhancer covers both kits and the GLBs.

## Cost (SwiftShader, 1280x720, full build; `renderer.info` after one frame; ms = mean rAF interval, relative only)

| pose | low calls / tris / ms | med calls / ms | high calls / ms |
|---|---|---|---|
| gate 12h | 420 / 1.51M / 873 | 420 / 884 | 423 / 899 |
| quad 12h | 376 / 1.46M / 813 | 376 / 953 | 379 / 1047 |
| curry 15h | 226 / 1.27M / 885 | 226 / 851 | 229 / 1034 |
| snell 18.6h | 248 / 1.15M / 919 | 248 / 1023 | 251 / 1162 |
| aerial 10h | 508 / 1.61M / 1130 | 508 / 1315 | 512 / 1351 |
| night 21.5h | 425 / 1.51M / 763 | 425 / 840 | 441 / 1001 |
| station 15h | 319 / 1.16M / 699 | 319 / 747 | 323 / 829 |
| overview | 105 / 0.80M / 529 | 105 / 634 | 108 / 671 |

- SwiftShader is CPU-bound, so these are relative: med costs about +5-15 %, high about +15-30 %.
- On a real GPU at 1080p, expect GTAO at half res with 12 samples at roughly 0.5-1 ms, MSAA x4 HalfFloat resolve at
  about 0.3 ms, and the final pass under 0.2 ms. Bloom runs only at night.
- High also adds about 10-20 shader programs: the noise patch variants and the post shaders.
- Triangle counts are unchanged.

## main.js patch (perf agent)

Until this patch is applied, engine.js routes the loop's `renderer.render(scene, camera)` call through the chain. It
hooks `renderer.render` with a re-entry guard. PMREM, shadow and any render-target or other-scene calls pass straight
through. With this patch the hook switches itself off on the first call:

```diff
-    ctx.renderer.render(ctx.scene, ctx.camera);
+    ctx.post.render(dt); // = renderer.render(scene, camera) for q=low/med; HDR + GTAO + bloom + grade for q=high
```

- Resize is already handled by engine.js, which calls `post.setSize`.
- `ctx.quality` holds the active preset.
- The chain never touches the shadow camera.
- AO is gated off-core with GTAO's scene clip box (`CORE_BOX`), not with `ctx.coreFactor`. The box is close to
  `coreCenter`/`coreRadius` (60,60, r 190).
- In `high`, `renderer.info` counts the scene plus the post passes.

## Before/after (left `?q=low` = current game, right `?q=high`)

- research/render/before-after-gate.png: main gate on Huntington, looking into Krentzman Quad toward Ell, 12h
- research/render/before-after-quad.png: inside Krentzman Quad, 12h
- research/render/before-after-curry.png: Curry Student Center west side, 15h
- research/render/before-after-snell.png: Snell Library NW plaza, golden hour 18.6h
- research/render/before-after-aerial.png: core aerial, 10h
- research/render/before-after-night.png: gate at 21.5h (bloom on lamps and lit windows)
- research/render/before-after-station.png and research/render/before-after-overview.png: the perf agent's poses, for the fog and far-proxy check
- research/render/before-after-curry-med.png and research/render/before-after-snell-med.png: `?q=med` (no post passes)

## How it was tested

- Builds: `node tools/build.mjs --out=.agent/realism/full`; the iteration builds used
  `--only=ground,buildings,skyline,streetscape,campusCore,region:core`.
- Shots: `.agent/realism/multishot.mjs`, which uses the same browser slot semaphore as tools/shot.mjs and takes all
  poses (`.agent/realism/poses.json`) in one page load. It sets the time with `ctx.time.set` and the camera with
  `player.teleport`, then reads `renderer.info` and the rAF interval.
- The AO buffer can be inspected with `?q=high&aodebug=1`.
- Console: no new errors. `[module campusNorth] TypeError … reading 'p'` appears in all presets, including `low`, so
  it predates this work (it comes from module campusNorth). The `campusCore: missing w…` warnings come only from
  `--only` stub builds.

## Not done / follow-ups

- No SMAA. The HDR target uses MSAA x4 instead (WebGL2 `samples`).
- No cascaded shadows. Shadows are owned by the main.js on-demand pipeline (±120 m frustum).
- The white streak particles in research/regions/columbus-integration/neu-b-garage-isec.png do not come from
  engine.js, post.js or matEnhance.js. There is no weather or FX code in src. That shot also predates the post chain,
  so bloom is not involved. They are scene geometry from a module, and I did not trace which one.

---

# Round 2 (core only: Snell, main gate, Curry, Krentzman/Centennial loop)

Composites (left = original `?q=low`, right = r2 `?q=high`, full build): research/render/gate-r2.png,
research/render/quad-r2.png, research/render/curry-r2.png, research/render/snell-r2.png,
research/render/aerial-r2.png, research/render/night-r2.png. research/render/quad-med-r2.png shows `?q=med`.
The gate pose moved to `54,1.7,-71,209,2` because a Green Line fence/track now sits at the r1 spot. The night pose is
the quad at 21.5h. The day composites were shot just before two last tweaks (rain streaks 0.09 → 0.06, night-only
bloom 0.55 → 0.42); the night composite includes both.

## What changed (all in engine.js / post.js / matEnhance.js; ?q=low is still untouched)

- **(a) walls** (matEnhance `patchSurface`, high):
  - The detail map's local contrast is boosted against its own low mip (`textureLod(map, uv, 6)`). This gives
    per-brick and per-panel tone variation and darker mortar/joint lines, instead of an evenly tinted tile.
  - Joint/mortar roughness comes from the same ratio, and the map doubles as the bump map (mortar recess).
  - A darker base course (below 0.5 m), a stronger soot band (below 2.2 m), contact darkening where walls meet the
    ground (below 0.8 m), plus rain streaks.
- **(b) paving / sidewalks / lawns** (horizontal faces): desaturated by 32 % and darkened slightly. Large-scale wear
  mottling (14 m and 3 m) and roughness variation from worn lanes and rough patches. The paving bump uses the pavers' joints.
- **(c) cars** (high): the shared `neu-vehicle` material is swapped at runtime for a MeshPhysicalMaterial. It keeps the
  same onBeforeCompile (vertex colours, instance paint, night lights) and adds a clear coat on the paint only
  (`clearcoat *= aMat.paint`), paint roughness 0.32, glass darkened to 45 %, and an explicit env map at 1.6×.
  No geometry is touched.
- **(d) trees / hedges / leaves** (`greenery-tree`, `greenery-impostor`, names leaf/hedge/shrub/tree):
  - 32 % desaturated, darker clumpy interiors from world-space noise at leaf-cluster scale.
  - Sun translucency when back-lit (sun direction and colour come from the engine).
- **(e) sky**:
  - med/high use clearer Sky parameters (turbidity 2.4, Rayleigh 1.9).
  - The visible sky is scaled by 0.42. The raw Sky radiance was several times a sunlit white wall, so ACES burnt it to
    flat grey-white; it now has a blue gradient. The PMREM sky stays at gain 1, so the IBL tuning is unchanged.
  - The horizon blends into the live fog colour (`patchSkyHaze`), and the day fog is warmer (`#d3d4cf`). Distant
    fogged buildings now melt into a matching haze band.
- **(f) shadows / contact**:
  - Sun `shadow.normalBias` goes from 0.6 to 0.18 in med/high. The old value pushed shadows ~0.6 m away from
    their casters (peter-panning).
  - GTAO is stronger (radius 3.5, scale 1.7, AO intensity 1.15, less fade on bright pixels), and there is analytic
    contact darkening at wall bases.

## Cost

| | med vs low | high vs low |
|---|---|---|
| r2 (SwiftShader, full build; low, med and high run at the same time under the same machine load; mean of 8 poses) | +9 % | +36 % |
| r1 | +5–15 % | +15–30 % (≈ +20 %) |

- **High:** r2 is about +13 % over r1, inside the +15 % budget. The extra cost is one more texture tap and two more
  noise lookups per wall pixel, the foliage noise, and clear-coat lighting on the cars (a few instanced draws).
- **Med:** keeps the cheaper r1-level shader (no map-contrast tap, no large-scale wear noise, no foliage noise or
  translucency, cars stay MeshStandard), so it costs about what it did in r1.
- **Draw calls:** unchanged in both. High still adds +3 draws by day (post passes) and +16 at night (bloom).

The main.js patch is the same as in r1 (`ctx.post.render(dt)`).
