# Facade campaign (2026-12-23): one agent per NEU building

Owner's request: every Northeastern main-campus building, plus the buildings directly joined to campus, gets
**real facades modelled as geometry** from photos. No photo textures and no "window" bitmaps on flat walls.
Phase 2 starts once every building is done: a materials pass (PBR brick, stone, precast, glass, metal) across
the campus.

## Phase 1: geometry. Rules for every building agent

1. **One agent, one building.** You own only:
   - `assets/blender/<region>/<slug>.blend`
   - `assets/glb/<region>/<slug>.glb`
   - `src/world/b/<region>/<slug>.js` (colliders, labels, doors; keep the existing labels and POIs)
   - `research/buildings/<slug>/**`

   Nothing else. Run `node tools/gen-registry.mjs` after exporting a new GLB; it is deterministic. Don't edit
   any other building, site file, tools/, or src/core/. Never run git: the lead commits.
2. **Workflow:** follow the `photo-to-model` skill (references, rectify, measure facade-spec.json) and the
   `blender-model` skill (headless bpy only, `blender -b ... --python`). Never use the live Blender on :9876.
   Keep every edit in a re-runnable script `research/buildings/<slug>/facades.py`.
3. **What "real facade" means:**
   - **Openings:** every opening is a recess (reveal depth as measured, usually 0.10–0.30 m), with frames,
     mullions/transoms, sills and lintels/heads.
   - **Wall articulation:** spandrels, string courses, cornices, parapets and coping, pilasters, piers, fins,
     columns, canopies, entrance doors and steps are modelled.
   - **Measurements:** floor heights, bay widths and the window grid come from rectified photos and BPDA heights,
     not guesses. Count the bays.
   - **Roofline:** model it, including visible roof equipment, penthouses and setbacks seen from the ground.
   - **Materials for now:** plain PBR colours sampled from the photos, one material per real surface type, with
     honest names such as `brick_red` or `precast_buff` so the phase-2 materials pass can find them. Small tiling
     procedural normal or roughness maps are fine; facade photos as textures are not.
4. **Allowed sources:**
   - The owner's own photos, under `../neu-campus-reference-360/owner-photos-2026-12/<area>/` if present.
     Never commit them to this repo.
   - Mapillary, via `fetch_mapillary.py`. The token is injected by the proxy; never add auth headers.
   - Wikimedia Commons.
   - BPDA massing and the 2023 ortho.
   - Northeastern Global News and Esri imagery may be viewed for reference only; never save them into the repo.

   **Forbidden:** Google Maps, Street View, any Google imagery or API, and any text description of Street View
   screenshots. Credit every image you rely on in `research/ATTRIBUTION.md`, one line for your building.
5. **Budget:**
   - Large building (≥ 5 storeys or ≥ 60 m frontage): ≤ 80k tris. Medium: ≤ 40k. Small: ≤ 20k.
   - Use instanced or linked duplicates for repeated window units where the exporter keeps them.
   - Report draw calls and tris from a shot before and after; the building may not add more than about 15 draw
     calls.
6. **Shared machine (4 CPUs):**
   - One Blender and one shot build at a time per agent.
   - Build to `.agent/<slug>/b*`.
   - Kill only PIDs you started; never `pkill` by pattern.
7. **Deliverable:**
   - `research/buildings/<slug>/refs/compare-*.png` (gitignored if it embeds owner photos), photo vs game at the
     same pose, one per main facade, made with `node tools/shot.mjs ... --exact`.
   - `research/buildings/<slug>/spec.md`, recording measurements and open questions.
   - A short report: files changed, tris/draw calls, and which facades lack references. If a facade has no
     usable reference, say so; don't invent it. The lead will ask the owner for a photo.

## Detail by height (owner, 2026-12-23): spend detail where people walk
Players walk at street level and can't fly, so detail follows what's reachable and visible up close:
- **Zone A, pedestrian level** (grade to about 8 m, normally floors 1–2), plus everything a player can walk up to
  (entrances, steps, ramps, canopies, arcades and colonnades, plinths, storefronts, bridges, terraces):
  - **full detail:** real reveal depths, frames, mullions and transoms, doors, sills, base courses, column bases
    and capitals, canopy edges, railings;
  - **colliders** must match the geometry.
- **Zone B, floor 3** (about 8–12 m):
  - recessed openings with a frame and the main mullions;
  - sills, lintels and bands as simple boxes.
- **Zone C, floor 4 and up** (above about 12 m): it only has to read from the ground, so relief and colour must
  be right:
  - each window is one inset panel at the right depth, with dark glass and at most a simple frame, and no small
    mullions;
  - bands, piers, cornices and parapets are simple extrusions;
  - roof equipment only as rough massing;
  - merge or instance aggressively.

  The bay and window counts, proportions and colours must still match the photo.

Spend the triangle budget mostly in zone A. A zone-C wall that is perfectly detailed but costs triangles is a
mistake, not extra credit.

## Buildings (status is kept up to date by the lead)

Core: snell-library (exterior above the undercroft; the undercroft and basement belong to another agent),
ell-hall, richards-hall, dodge-hall, churchill-hall, hayden-hall, snell-engineering-center, forsyth-building,
mugar-life-sciences, dana-research-center, egan-research-center, hurtig-hall, robinson-hall, cullinane-hall,
blackman-auditorium, latinx-student-cultural-center, curry-student-center (court facades done, a7d92f2/e8011ca).

Columbus: isec, exp, international-village, davenport-a, davenport-b, columbus-716, columbus-780,
columbus-garage, renaissance-garage, squashbusters.

West Village: west-village-a-north/a-south/b/c/e/f/g/h, west-village-garage, behrakis-center, marino-center,
cabot-center, barletta-natatorium, shillman-hall, ryder-hall, kariotis-hall, knowles-center, cargill-hall,
stearns-center, nightingale-hall, meserve-hall, holmes-hall, lake-hall, dockser-hall, burstein-hall,
rubenstein-hall, willis-hall, heating-plant, 407-huntington.

North: speare-hall, stetson-east, stetson-west, levine-hall, rotc-335-huntington, fenway-center, and the
Huntington row 303–337 where NEU-owned or directly attached.

East: east-village, hastings-hall, matthews-arena-site.
