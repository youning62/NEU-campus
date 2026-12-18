# Brief: `snell-library` — Snell Library (斯内尔图书馆)

**Read `/home/user/neu-campus/research/dispatch/core/_common.md` fully first** (rules, kit API, process, budgets, acceptance).

- **Module (you own):** `src/world/b/core/snell-library.js` (+ optional `src/world/b/core/_snell-library/`), research folder `research/buildings/snell-library/`.
- **OSM ids (`replaces`):** 'w29566437'  — footprint centroid ≈ (102.8, 158.5) game metres; OSM h = 19.5.
- **BPDA:** BOS-VISND-88KMX-YAPUJ (h 28.75 m, this building only).
- **Existing refs:** 0 Mapillary images in `research/buildings/snell-library/mapillary/` (first pass, default filters).
- **Budget:** ≤ 12 draw calls, ≤ 150k (landmark) triangles.
- **meta:** `{ name: 'Snell Library', zh: '斯内尔图书馆', region: 'core', sources: [...] }`.

## What we know (verify everything against references — round 1 was guesswork)
Main library (1990). Large red/brown brick block with precast/cast-stone bands, big glazed entrance facing the Husky circle / Curry side (round-1 guess: entrance near (77.6,130.8)) and a long facade on Forsyth Way / Centennial side. Verify everything from photos: brick colour, banding, window strips, the entrance pavilion/atrium, 'SNELL LIBRARY' lettering, rooftop penthouse. Neighbours: Curry Student Center (NE), Snell Engineering (W), Egan (S). Landmark budget ≤ 150k tris.

## Deliverables
1. `research/buildings/snell-library/spec.md` (measured facade specs, colours, sources) — before modelling.
2. `src/world/b/core/snell-library.js` modelling every public facade 1:1 with the core kit, colliders, walkable steps, label (zh + teleport), night lights.
3. `research/buildings/snell-library/compare-*.png` side-by-side (≥ 2 facades + aerial), 960×540 game shots.
4. Final report as described in `_common.md`.
