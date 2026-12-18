# Brief: `mugar-life-sciences` — Mugar Life Sciences Building (穆加尔生命科学楼)

**Read `/home/user/neu-campus/research/dispatch/core/_common.md` fully first** (rules, kit API, process, budgets, acceptance).

- **Module (you own):** `src/world/b/core/mugar-life-sciences.js` (+ optional `src/world/b/core/_mugar-life-sciences/`), research folder `research/buildings/mugar-life-sciences/`.
- **OSM ids (`replaces`):** 'w29618478'  — footprint centroid ≈ (161.1, -9.8) game metres; OSM h = 19.5.
- **BPDA:** BOS-3JEA2-ZMSRP-M6ZAF (h 23.38 m).
- **Existing refs:** 1 Mapillary images in `research/buildings/mugar-life-sciences/mapillary/` (first pass, default filters).
- **Budget:** ≤ 12 draw calls, ≤ 60k triangles.
- **meta:** `{ name: 'Mugar Life Sciences Building', zh: '穆加尔生命科学楼', region: 'core', sources: [...] }`.

## What we know (verify everything against references — round 1 was guesswork)
Life sciences (1960s) between Dodge and the Science Quad, facing the Forsyth St / Huntington side and the Sculpture Park. Verify brick colour and window system (likely continuous strips).

## Deliverables
1. `research/buildings/mugar-life-sciences/spec.md` (measured facade specs, colours, sources) — before modelling.
2. `src/world/b/core/mugar-life-sciences.js` modelling every public facade 1:1 with the core kit, colliders, walkable steps, label (zh + teleport), night lights.
3. `research/buildings/mugar-life-sciences/compare-*.png` side-by-side (≥ 2 facades + aerial), 960×540 game shots.
4. Final report as described in `_common.md`.
