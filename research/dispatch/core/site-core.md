# Brief: `site-core` — core landscape: Krentzman Quad, Husky statue, Husky circle/plaza, Centennial Common, campus paths

**Read `/home/user/neu-campus/research/dispatch/core/_common.md` fully first** (rules, kit API, process, budgets).
You are the site/landscape agent of region `core` (no building).

- **Modules (you own):** `src/world/b/core/site-krentzman-quad.js`, `src/world/b/core/site-centennial-common.js`,
  `src/world/b/core/husky-statue.js`, `src/world/b/core/site-core-paths.js` (merge or split as you see fit, keep each
  ≤ 12 draw calls / ≤ 60k tris except husky-statue ≤ 40k tris), helpers in `src/world/b/core/_site/`,
  research in `research/buildings/site-core/`. `replaces = []` for all of them.
- **Areas (OSM `ctx.data.areas`):** `leisure=park` "Krentzman Quadrangle" ≈ (68,−45); `leisure=common` + several
  `landuse=grass` "Centennial Common" ≈ (−95,300) (−130..−58, 249..318); `landuse=grass` "Science Quad" ≈ (189,33);
  "Sculpture Park" ≈ (160,96). Footways: `ctx.data.roads` with `t` = footway/path/pedestrian in the region
  (between Forsyth St, Huntington Ave, the Orange Line/Columbus side and Gainsborough St).

## Scope
1. **Husky statue** — the current one is a crude blob; this is the most-photographed object on campus. Find its
   true location (round 1 assumed the Krentzman Quad lawn circle (74.5,−33.8) — VERIFY with photos/aerial; NEU's
   bronze husky on a granite boulder base) and model it properly: a recognisable bronze Siberian husky (proportions,
   pose, head/ears/tail, plinth/rock, plaque text) — build it from a sculpted low-poly mesh (lathe/extrude/skinned
   primitives merged; ≤ 40k tris), bronze material with patina. Compare-image from at least two angles.
2. **Krentzman Quad** — exact layout: lawns, brick paths, the Ell Hall circle lawn with curved granite seat-wall
   (see research/buildings/ell-hall/refs/00_*.jpg and 01_* aerial), planting beds, trees (positions from aerial),
   benches (real types: wooden-slat benches with metal frames), lamps, the NEU gateway sign wall on Huntington Ave
   ("NORTHEASTERN UNIVERSITY"), bike racks, trash/recycling stations.
3. **Husky plaza / circle by Snell Library & Curry**, **Centennial Common** (big lawn, paths, the "Centennial Common"
   marker), Science Quad, Sculpture Park, and the main campus walkways between buildings (brick/concrete paving
   patterns, granite curbs, steps/ramps between levels).
4. Use BPDA orthophoto aerial crops (`aerial.py --rect … --osm --res 0.2`) to place paths/lawns/trees 1:1.
5. **(added 2026-12-18, site-core-paths)** Egan N-corner **weathering-steel (corten) stair + sunken garden** between
   the Snell plaza and Egan's curved glass N corner (≈(74,180) area): a wide granite/concrete stair (~20 risers) flanked
   by a curved corten parapet with laser-cut rectangular-pattern screen panels, stainless tube handrails (centre +
   sides), a lower paved landing with curved precast seat benches, and planted beds with young trees. Reference:
   research/buildings/egan-research-center/refs (Commons N-corner photo; see compare-f1-ncorner-commons.png). Must be
   walkable (ctx.walkable step heights) and must not intersect Egan / Snell Engineering. Cross-check levels and edges
   against the NEU ArcGIS campus map (optional reference, HANDOFF §4.7).

## Coordination / constraints
- Legacy round-1 site items (`src/world/campusCore/site.js`: husky, seat walls, benches, lamp posts with NEU banners,
  markers) are built by the legacy `campusCore` module and will remain until the main lead removes them — design your
  modules as the replacement, and list in your report exactly which legacy items must be removed (the core lead will
  forward this). Use `--only=ground,buildings,streetscape,<your modules>` while working (campusCore excluded) and also
  check once with campusCore included to list the duplicates.
- Don't re-model buildings; don't duplicate the round-1 streetscape trees/lamps along public streets
  (`src/world/streetscape.js` places OSM `trees[]`/`lamps[]`) — check what streetscape already puts inside the
  campus (screenshot with `--only=ground,streetscape`) and only add what's missing, or report duplicates.
- Ground layer heights: grass 0–0.01, plazas/sidewalks top 0.15 (see ARCHITECTURE.md). Use polygonOffset for decals.
- Instanced meshes for repeated props (benches, bollards, lamps) are fine and count as one draw call each.

## Deliverables
`research/buildings/site-core/spec.md`, the modules, compare images (`compare-husky-*.png`, `compare-krentzman.png`,
`compare-centennial.png`, `compare-aerial-*.png`), report with draw calls/tris, the legacy-duplicate removal list.
