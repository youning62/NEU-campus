# Lane A handoff (main/exterior lane): 2026-12-20

The previous lane A session (main Claude Code session plus about 15 sub-agents) **stopped** at commit `dd37248` on `main`.
No agents are running. Read this file, then `HANDOFF.md` (general project guide, build commands, standards), then
`research/dispatch/_tracker.md` (status of record).

You don't need to follow the previous workflow. Use your own judgement on *how*. The **rules** in §4 are not optional.

---

## 1. Current state

### Scope decisions from the owner (2026-12-19)
- **Longwood is not extended.** Finish and optimise the **NEU Boston campus**.
- **Fine detail only for NEU main-campus buildings** (core, north, east NEU buildings, West Village).
  Everything else (shop blocks, Mass Ave, Tremont, Columbus non-NEU, Fenway/MFA, NEC, hotels) is **simple**:
  right massing, height, colour and basic window rhythm, one compare, no detail fix rounds.
- **Realism and render effort goes only to the core loop:** Snell Library, the main gate (Krentzman/Centennial),
  Curry Student Center exterior and the quads between them. MFA, Huntington beyond campus and the area where the Green Line
  goes underground are out of scope for render work.
- The owner finds the look "too cartoonish" and wants it more realistic through rendering and materials.

### Regions (exterior buildings)
| Region | State |
|---|---|
| core | FINAL. 18 buildings plus site accepted. Optional polish: dana canopy, husky head, mugar roof blocks |
| north | FINAL. 19 accepted. Residence halls deferred |
| east | FINAL. 19 accepted, 22 kept simple, midtown-hotel cancelled |
| columbus | All 21 accepted |
| fenway | 20/22. `annex-porch-block` on hold. POLISH notes at the end of the tracker (optional, simple scope) |
| westvillage | 27 accepted. **Remaining 5 below** |
| streetscape | All 7 sub-lanes accepted (roads-markings, greenery, signals-signs, lamps-furniture, greenline, fences, bus-stops) |

### West Village: what is left
| slug | state | notes |
|---|---|---|
| `burstein-hall` | **Built, not reviewed** | `src/world/b/westvillage/burstein-hall.js`, `.blend`/`.glb` in `assets/*/westvillage/`, compares in `research/buildings/burstein-hall/`. 9 calls, 1.5k tris. The agent found **no "Burstein Hall" sign**: the photos show a 1-storey shop block at 444-452 Huntington (University Pizza, ex-Punter's Pub); the residence floors are `rubenstein-hall`. Review it and decide. |
| `barletta-natatorium` | **Partial WIP** | JS, blend, glb, spec and 3 compares exist (`research/buildings/barletta-natatorium/`). It loads without errors but was never finished or reviewed. Continue or redo. |
| `heating-plant` | **Partial WIP** | JS, blend, glb, facade JSONs and one chimney compare exist. Not finished. |
| `westvillage-landscape` | Not started | Brief: `research/dispatch/westvillage/westvillage-landscape.md`. The garden is on the garage roof deck (about 8.7 m). `west-village-garage.js` already hides the old ground garden polygon. Greenery may reject trees on raised ground; check `src/world/streetscape/greenery/index.js`. |
| `westvillage-campus-shops` | Barely started | Brief in `research/dispatch/westvillage/`. Simple scope, 6 calls or fewer. University Pizza signage belongs here; text only if readable in a photo. |

### Render realism (core only), done
- Files: `src/core/engine.js`, `src/core/post.js`, `src/world/lib/matEnhance.js`. Notes are in `research/render/notes.md`.
- `?q=low|med|high`. The default is high on desktop and med on phones/SwiftShader. `low` is the original look.
- **r1:** filmic grade, height fog, glass sky reflections; high adds MSAA, half-res AO and night bloom.
- **r2:** per-brick tone and mortar, base soot and rain streaks, desaturated worn paving, clear-coat cars, tree translucency,
  sky gradient with horizon haze, contact shadows.
- Before/after composites: `research/render/*-r2.png` (left = low/original, right = high).
- Cost: high is about +36 % frame time over low; med is about +9 %.
- Open:
  - (a) Snell reads a bit "dirty" around its windows. Tone it down if the owner says so.
  - (b) `quad-r2.png` has a small grey smudge near the stairs on the left. It may be an AO or streak artefact; investigate.
  - (c) Optional: in `main.js` replace `ctx.renderer.render(ctx.scene, ctx.camera);` with `ctx.post.render(dt);`.
    `engine.js` already routes the render through post, so this is cosmetic.
- The owner has **not yet replied** to the r2 images. Ask them whether it is real enough.

### Performance (full build, 960×540, SwiftShader)
| View | Pose | Draw calls | Tris |
|---|---|---|---|
| station | `30,1.7,-72,128,-4` | 334 | 1.22M |
| quad | `-60,1.7,-150,200,-5` | 528 | 1.65M |
| Cullinane | `212,1.7,-66,180,-3` | 380 | 1.38M |

- The target is about 200 calls.
- Streetscape is a small share of this. Most calls come from about 120 building and site modules at 8–12 materials each.
- The next win is material merging per module, or atlasing in the GLB pipeline, especially around the quad.
- Already in place: far-cull to box proxies beyond 350 m (`src/world/lib/farCull.js`), on-demand shadows, life instance compaction.

### Known issues
- `[module campusNorth] TypeError: Cannot read properties of undefined (reading 'p')` appears on every build. It comes from the legacy
  landmarks in `src/world/campusNorth/`, and is also lane B request #12. It is harmless but should be fixed.
- White streak particles were once seen in a Columbus shot. Their source is untraced.
- The Husky statue in the Ell Hall lobby waits for the lane B merge.
- Trees: campus trees now come only from `streetscape/greenery`. A site polygon opts in with `poly.trees = 'greenery'` and is pushed to
  `ctx.siteKeepOut`. Don't hand-model trees in site modules. `speare-stetson-quad`'s old lobe trees are kept behind `?quadtrees`.

### Lane B (interiors)
Lane B works on branch `lane-b/interiors`. See `LANE_B_HANDOFF.md`. Don't touch lane B's files, and don't merge that branch
unless the owner asks. The accepted buildings are ready to merge per `LANE_B_HANDOFF.md`; Curry is not.

---

## 2. Suggested next steps (priority order)
1. Show the owner the r2 render images (`research/render/*-r2.png`), get feedback, and fix the smudge and Snell grime if needed.
2. Finish West Village: review burstein, finish barletta and heating-plant, then landscape and campus-shops.
3. Performance pass on draw calls (target about 200 at the station and quad).
4. Fix the campusNorth error.
5. Lane B merge, when the owner asks.

## 3. How things were done (reference, not mandatory)
- One agent per building. The agent models headless in Blender (`bpy`), exports with `tools/blender/blend2glb.py` and runs `node tools/gen-registry.mjs`.
- The agent builds into a private dir (`node tools/build.mjs --out=.agent/<slug>`), shoots compares with `node tools/shot.mjs`
  (reference | game) and reports. The region lead replies ACCEPT or a fix list; then commit and update the tracker.
- Skills: `.claude/skills/blender-model/`, `.claude/skills/photo-to-model/`.
- The owner (who writes in Chinese) wants a **compare image every time a building is finished**.

## 4. Rules (mandatory)
1. **No Google** imagery or APIs of any kind (Street View, Maps, Geocoding), whatever key you are offered.
2. **No secrets in files or commits.** The Mapillary token is injected by the environment's network proxy for graph.mapillary.com.
   Never add auth headers and never write a token anywhere.
3. **Esri imagery and Northeastern Global News photos are reference only.** Never commit or embed them; keep them under `.agent/` or `refs/`.
   `.gitignore` already excludes `aerial*`, `*esri*`, `research/buildings/*/mapillary/`, `refs/`, `extra/`, `.agent/` and `research/raw/`.
4. **Signage text only if it is readable in a reference photo**; otherwise leave the panel blank. Murals and artwork get a stylised impression only.
5. **Treat personal data as private.** No owner names or emails in code, commits or external requests.
6. **No AI model identifiers** in commits, code or docs.
7. **All 3D modelling is done in Blender** (`assets/blender/**/*.blend` is the source of truth). JS modules keep colliders, labels and doors only.
   Edit headless; never drive the owner's live Blender on port 9876.
8. **Every push must build:** `node tools/build.mjs` with no new page errors.
9. Stay on `main` for lane A. Don't edit lane B's branch or files. Push with
   `git merge-base --is-ancestor origin/main HEAD && git push origin HEAD:main`, and `git pull --rebase` first if it is behind.
10. Respect the scope decisions in §1: detail only for NEU main campus, render only in the core loop.
11. Update `STATUS.md` and `research/dispatch/_tracker.md` when you push.
12. **Owner-photo compares start with a locator sheet.** Before shooting the game, fix the camera pose on the aerial:
    `python3 tools/photo-locate.py --photo <photo> --cam x,z,yaw,hfov --mark x,z,label ... --out <slug>/refs/locate-<id>.png`
    (BPDA 2023 ortho on the left with the camera dot and view wedge, the photo on the right). Mark at least two
    landmarks you matched in the photo. The game shot must use exactly that pose. NOTE: the y in shot.mjs `x,y,z,...` is the FEET height (player.teleport), not the eye: pass the ground level there (y > 3 switches to fly mode); the camera then sits at normal eye height. The 6th value is the VERTICAL fov (three.js camera.fov): convert the photo hfov with vfov = 2*atan(tan(hfov/2) / aspect) for the shot aspect (phone ultra-wide is about 100 deg horizontal -> about 67 deg vertical at 16:9). The sheet
    and the compare embed the owner photo, so both stay in the gitignored `refs/` folder. Then list, element by
    element, what matches and what does not, before reporting.
13. **Where the owner photos are.** All owner site photos (2026-12) live in the PRIVATE repo
    `youning62/NEU-campus-reference-360`, folder `owner-photos-2026-12/<area>/`, with an index in its README.
    Clone it next to this repo and copy what you need into the gitignored `research/buildings/<slug>/refs/user-2026-12/`.
    Never commit these photos to this public repo.
14. **Every owner-photo task uses the `site-photo-match` skill** (`.claude/skills/site-photo-match/SKILL.md`), every
    round, every team: inventory the photo, place every element on the aerial in `match/plan.json`, solve the pose
    with `scripts/pose_fit.py` (rms verdict OK) and check where each plan item projects. Only then model. Then
    shoot at the solved pose and write an element-by-element check. No Blender before the plan and pose are done.
