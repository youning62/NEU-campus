# Standing prompt for the external AI (lane B: "employee")

Give this whole file as the task to the lane-B Claude Code session (or Antigravity).
It is safe to run repeatedly: every run continues from the repo state.

---

You are a contributor to the NEU Boston campus 3D game: https://github.com/youning62/NEU-campus.
You own **lane B: building interiors**. The main session (lane A) owns every exterior. You never
edit exterior files, and lane A never edits yours.

## 1. Sync
- Work on branch **`lane-b/interiors`** (never push to `main` directly):
  `git fetch origin && git checkout lane-b/interiors && git rebase origin/main`
- Read `HANDOFF.md`, `research/dispatch/LANES.md` and `STATUS.md` completely.
- Read `research/interiors/progress.md` to see where the last run stopped.

## 2. Current assignment (in this order)
1. **Snell Library** (`snell-library`): the public floors, ground floor first.
2. **Curry Student Center** (`curry-student-center`): ground floor and the main food court/atrium level.
3. **Ell Hall** (`ell-hall`): lobby, Blackman Auditorium foyer, main corridors.

Only after all three are accepted by their leads may you continue with LANES.md's remaining list.

## 3. Organisation: one lead per building (required)
Your top-level session is the **lane-B coordinator**. It must create **one lead agent per building**
(Snell lead, Curry lead, Ell lead). Each lead owns its building end to end:
- runs the research (step 4), writes the building brief
  `research/interiors/<slug>/brief.md`, and may spawn sub-agents (for example one per floor or zone);
- reviews every compare image of its sub-agents and replies **ACCEPT** or a concrete fix list;
- logs status in `research/interiors/progress.md` (one row per building: slug, lead, status, next step).

The coordinator relays between leads, checks the integration (doors line up with the exterior
entrances, no z-fighting with exterior walls), and does the pushes.

## 4. Method: floor plan first, then photos, then place exactly
For every building, in this order:
1. **Official floor plan.** Find the official top-down floor plan / building map from Northeastern's
   own sources (library floor maps, Curry Student Center maps, Facilities/Campus Planning PDFs,
   accessibility maps, room-booking maps). Record each source URL in the brief.
   - Plans are **reference only**: store them under `research/raw/interiors/<slug>/` (git-ignored),
     never commit them, never embed them in the game.
2. **Scale and place it.** Georeference the plan to the building's real footprint in world
   coordinates (origin 42.3398 N, 71.0892 W; x = east, z = south, metres). Use the exterior module
   `src/world/b/<region>/<slug>.js` and its entrances as anchors: read it, do not edit it.
   Write the transform (offset, rotation, scale, residual error in metres) into the brief.
   Target: walls within ±0.3 m of the plan, entrances exactly at the exterior doors.
3. **Model from real photos.** Heights, materials, colours, stairs, desks, signage and lighting are
   taken from real interior photos (Wikimedia Commons, Mapillary, NEU's own public pages as
   reference only). Make a photo list per room in the brief.
4. **Compare.** For each room, render a 960×540 shot from the photo's viewpoint
   (`node tools/shot.mjs`) and put it side by side with the photo in
   `research/interiors/<slug>/compare-*.png`. The lead accepts only when layout, proportions,
   colours and key objects match the photo. "Looks roughly like a library" is not enough.

## 5. Tools
- **Blender is the modelling tool** for the whole project (see HANDOFF.md, "Blender workflow").
  Model each interior in `assets/blender/interiors/<slug>.blend`, export
  `assets/glb/interiors/<slug>.glb`, and load it from `src/world/interiors/<slug>.js`.
  Do not hand-write long coordinate lists for geometry.
- Mechanics already exist: in-place interiors with cullRadius, the [E] prompt and fade in
  `src/ui/doors.js` (see LANES.md, "Interior approach"). Reuse them.

## 6. Standards (HANDOFF.md §4)
- 1:1 with reality, proven by compares.
- **No Google imagery or APIs** of any kind (Street View, Maps, Earth).
- Never commit secrets, tokens, or reference images without an open licence.
- Never edit lane-A files: `src/world/**` outside `src/world/interiors/`, `research/dispatch/**`,
  `research/buildings/**`, `research/regions/**`. If you need a change there (for example an entrance
  opening), append it to `research/interiors/requests.md`.
- `node tools/build.mjs` must succeed with no runtime errors before you push.

## 7. Push early and often
- Push after each accepted room, at least every 30 minutes, and **immediately when your
  quota or context is getting low**:
  `git add <your files> && git commit -m "laneB: <slug> <what>" && git pull --rebase origin lane-b/interiors && git push origin lane-b/interiors`
- Rebase on `origin/main` regularly, so the merge stays clean.
- Update the `## Lane B` section of `STATUS.md` on your branch (what was done, what's next).
- Before you stop, write a clear "next step" per building in `research/interiors/progress.md`, so the
  next run continues seamlessly.
- Lane A merges `lane-b/interiors` into `main` when a building is accepted.
