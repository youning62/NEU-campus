# Geometry gate + multi-shot tools

Copies of the scratch tools used to enforce the owner's rule "不准改任何现有结构" (no structural changes in
appearance-only passes). They default to paths under `.agent/mat/` (local scratch, not in git), so copy them there first:

```
mkdir -p .agent/mat && cp tools/gate/* .agent/mat/
flock <scratch>/game.lock node .agent/mat/geomgate.mjs --check --build=.agent/mat/b   # exit 1 on any difference
```

- `geom-baseline.json`: baseline recorded at commit `ee54bb5`. A `--check` lists every GLB triangle change, runtime
  collider/walkable change and scene-geometry change against it. Owner-approved differences are listed in the
  CURRENT STATE box of `HANDOFF.md`; anything else is a regression.
- `mshot.mjs`: headless multi-camera screenshots of a build (`--dir=<build> --cams=<json> --out=<dir> --t=<hour>
  "--q=season=winter&quality=high"`). Camera files are `{note, cams:[{name, cam:[x,y,z,yawDeg,pitchDeg]}]}`.

## Snell guard (`snellguard.mjs`)

Proves that a build changed nothing inside the Snell Library exclusion zone **X** and nothing outside the west-campus
rebuild region (**OUT**), against a baseline recorded from commit `62e97bb`. Changes inside the region (**IN**) are
allowed and only summarised. Files: `snellguard.mjs` (the tool), `snell-zones.json` (zone polygons copied from the
survey, grids, tolerances, never-touch file list; editing it invalidates the baseline), `snell-baseline.json`
(baseline, about 6 MB, recorded from the 62e97bb build). Unlike `geomgate.mjs` it runs from `tools/gate/` directly.

```
flock <scratch>/game.lock node tools/gate/snellguard.mjs --check --build=<build dir> [--report=<file.json>]
flock <scratch>/game.lock node tools/gate/snellguard.mjs --record --build=<62e97bb build dir>   # only to re-baseline
```

Other options (saved captures, a test script injected into the page) are listed at the top of `snellguard.mjs`.

What one `--check` signs. The build is loaded in headless chromium at noon, summer, `weather=0`, far-culling off,
sky-visibility and lamp-pool bakes off, and `Math.random` replaced by one seeded stream per module. After the game
reports ready, frames keep running until the material enhancer has bound its last library texture set and no
material has changed for 2 s (15-32 s so far; at ready about 300 materials are still pending). Then the frame loop is
frozen, traffic and pedestrians are stopped and hidden, and every updater is ticked by hand with a fixed clock.

1. **Surfaces**: a vertical line through every sample point collects every triangle it passes (static meshes,
   instances and batched instances, hidden meshes marked as hidden): height (mm), material identity (type, name,
   colours, roughness/metalness, flags, shader patch key, texture pixels) and module. X: 0.25 m grid (207k points).
   OUT: 1 m within 60 m of the region, 4 m elsewhere in x -1400..1400, z -1400..1000 (493k points). IN: 2 m (summary
   only). Hits of one material and module within 3 mm count once, heights match within 3 mm, so a tile that is
   re-triangulated (same surface, new triangles) passes. Where a single triangle gives a surface at a point that lies
   within 0.5 mm (in plan) of that triangle's edge, i.e. on the surface's outline, the hit is an *edge hit*: float
   rounding of re-cut vertices decides whether such a point is inside, so an edge hit may appear or vanish. Every
   other hit must find its partner in the other capture (an edge hit can be that partner). Terrain drapes
   (`copyModules`, `pit_*`) are copies of other modules' surfaces laid over a height field: a copy on a surface of the
   same material within 10 mm counts as that surface, and copy heights match within 10 mm (a re-cut source tile
   moves the drape by its chord error).
2. **Walkable**: the game's own `ctx.walkable.heightAt` on the same grids (X: up to 3 stacked levels), 3 mm.
3. **Colliders**: every `ctx.colliders` segment, split at the zone borders and merged into maximal collinear runs
   with the same height range (a wall cut into pieces is the same wall), endpoints within 1 cm.
4. **Instances**: every InstancedMesh / BatchedMesh instance (trees, lamps, furniture, fences, shelters ...), read
   with the player standing within 28 m of it so the nearest LOD is live: shape + material, position (1 cm),
   yaw, scale, colour, hidden.
5. **Modules**: order-free hashes of each module's world-space triangles (1 mm) + materials, per zone. The Snell
   modules in `strictModules` must be identical as a whole; a module that does not reach into the region must keep
   its X part (else exit 1) and its OUT part (else exit 2), and a new or vanished module that does not reach into the
   region fails the zones its triangles are in (a pure rename with the same triangles is a note). `derivedModules`
   (terrain drapes re-made from shared ground data, the ground itself) and modules that reach into the region are
   reported, not gated: their surfaces are what counts.
6. **Render**: three orthographic views of X (top-down 0.25 m/px, 45 degree obliques from NE and SE, 0.3 m/px),
   shadows and fog off, drawn in an order keyed by content (material identity, depth, module + position) rather
   than creation order, so coincident surfaces z-fight the same way in every run. Only pixels whose visible surface
   lies inside X count (X prism stencil against the depth buffer; the baseline keeps the colours of X and a one-pixel
   margin); a pixel differs above 12/255 in a channel; more than 12 differing pixels in a view fails X. A differing
   pixel whose old colour is still found among its 8 neighbours, and whose new colour was found among them before,
   is an edge that moved by one pixel (re-cut triangles rasterise their edges a pixel over): such pixels are counted
   apart and fail X only above 400 in a view.
7. **Files**: sha1 of every never-touch file (survey section 4; folders resolved to their files), read from the
   working tree, against the blobs at 62e97bb: a change or deletion fails X (new files are a note). The accepted
   Ryder and rail-service-road site files are checked the same way for OUT.

Reading the output: one block per zone, `PASS` / `FAIL` with counts per signal, then `details:` with the differing
samples grouped into 8 m blocks (coordinates in game metres, x east, z south), the modules whose hits appeared or
vanished, a before / now hit stack for the largest blocks (height, module, material; `~edge` marks an edge hit),
colliders and instances that are gone or new, and the changed files. `IN` lists what changed inside the region
(samples, instance counts per type, modules). Render diff images (`<report>-<view>-diff.png`; red differs, violet an
edge moved by one pixel, yellow X now hidden by something in front, cyan newly visible, dimmed outside X) and the
full JSON report are written next to `--report` (else `$TMPDIR/snellguard/`).

Exit codes: **0** pass, **1** something inside X differs (or a never-touch file or Snell module changed), **2** X is
identical but something outside the region differs, **3** no verdict: tool error, a baseline of another layout or
zones file (re-record), or the game's frame loop stopped (an uncaught error in a frame leaves a half-updated world;
fix the build first).

Runtime: 2-4 minutes of work per check (page load 50-95 s, settle 15-32 s, sampling 50-90 s, comparison and
report a few seconds) plus the wait for `game.lock`. `--record` makes two captures with different random seeds;
anything that differs between them would be reported as a note instead of gating (at 62e97bb nothing does).

Known limits:
- Surfaces are point samples: a change smaller than the grid (0.25 m in X, 1 m / 4 m in OUT) between sample points is
  only caught by the module hashes (exact, but only for modules that do not reach into the region), by the instance
  list, or (in X) by the render views. Vertical faces are not sampled by the surface grid (walls are covered by
  the module hashes, colliders and render views).
- Edge hits are optional: a change seen only at points within 0.5 mm of a surface's outline is not a difference
  there (the points around it still see it).
- Stacks deeper than 250 hits (none at 62e97bb; the deepest has 129) keep the top and bottom 125 exactly and the rest
  as a 5 cm-quantised hash.
- Tolerances: surfaces and walkable 3 mm (drape copies 10 mm), colliders and instances 1 cm, instance yaw 0.05
  degrees, render 12/255 per channel, 12 pixels and 400 one-pixel edge shifts per view; smaller changes pass. A thin
  object (a post, a sign) that stands between sample points and covers fewer than 12 pixels passes the renders.
- OUT sampling stops at x -1400..1400, z -1400..1000; the skyline and base plane beyond are covered only by module
  hashes.
- Textures bound only inside shader patches (`onBeforeCompile` uniforms, e.g. the markings ramp atlas) are not part
  of the material identity; in X the render views still see them.
- Lighting that depends on neighbours (sky-visibility bake, lamp pools, shadows, fog, post effects) is switched off:
  an IN change that only shades X differently is not a change of X.
- Things that only exist at night, in other seasons, with weather, or in game modes are not captured.
- The files check reads the working tree, not the build.
- There is no list of accepted differences. If a change outside the region is accepted (say a crown that reaches over
  the region edge), the guard passes again only with a new baseline, recorded from a build of the accepted commit
  (`--record --build=<dir> --commit=<rev>`); check that build against the old baseline first, so the report shows
  what is being accepted.
