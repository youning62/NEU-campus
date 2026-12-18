# Brief: `snell-engineering-center` — Snell Engineering Center (斯内尔工程中心)

**Read `/home/user/neu-campus/research/dispatch/core/_common.md` fully first** (rules, kit API, process, budgets, acceptance).

- **Module (you own):** `src/world/b/core/snell-engineering-center.js` (+ optional `src/world/b/core/_snell-engineering-center/`), research folder `research/buildings/snell-engineering-center/`.
- **OSM ids (`replaces`):** 'w88147650'  — footprint centroid ≈ (25.4, 171.2) game metres; OSM h = 19.5.
- **BPDA:** BOS-SOXGL-OGXZ7-W8RWJ (h 25.56 m) — shared with Dana Research Center (owned by the dana-research-center agent — do NOT replace it); split by OSM footprints.
- **Existing refs:** 0 Mapillary images in `research/buildings/snell-engineering-center/mapillary/` (first pass, default filters).
- **Ownership:** Dana Research Center is a separate agent (**dana-research-center**) — replace ONLY Snell Engineering's id.
- **Budget:** ≤ 12 draw calls, ≤ 60k triangles.
- **meta:** `{ name: 'Snell Engineering Center', zh: '斯内尔工程中心', region: 'core', sources: [...] }`.

## What we know (verify everything against references — round 1 was guesswork)
1986 engineering building, between Churchill and Dana, west of Snell Library. Brick + precast — verify. First Mapillary pass found 0 images — relax filters.

## Deliverables
1. `research/buildings/snell-engineering-center/spec.md` (measured facade specs, colours, sources) — before modelling.
2. `src/world/b/core/snell-engineering-center.js` modelling every public facade 1:1 with the core kit, colliders, walkable steps, label (zh + teleport), night lights.
3. `research/buildings/snell-engineering-center/compare-*.png` side-by-side (≥ 2 facades + aerial), 960×540 game shots.
4. Final report as described in `_common.md`.
