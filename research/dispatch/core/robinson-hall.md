# Brief: `robinson-hall` — Robinson Hall (罗宾逊楼)

**Read `/home/user/neu-campus/research/dispatch/core/_common.md` fully first** (rules, kit API, process, budgets, acceptance).

- **Module (you own):** `src/world/b/core/robinson-hall.js` (+ optional `src/world/b/core/_robinson-hall/`), research folder `research/buildings/robinson-hall/`.
- **OSM ids (`replaces`):** 'w29804783'  — footprint centroid ≈ (204.0, 59.3) game metres; OSM h = 12.0 (estimated).
- **BPDA:** BOS-CQO3G-J73IW-IA5Y7 (h 23.96 m).
- **Existing refs:** 0 Mapillary images in `research/buildings/robinson-hall/mapillary/` (first pass, default filters).
- **Budget:** ≤ 12 draw calls, ≤ 60k triangles.
- **meta:** `{ name: 'Robinson Hall', zh: '罗宾逊楼', region: 'core', sources: [...] }`.

## What we know (verify everything against references — round 1 was guesswork)
Science Quad (east part of core). Verify materials (brick + precast strips?). First Mapillary pass found 0 images — relax filters, try Commons.

## Deliverables
1. `research/buildings/robinson-hall/spec.md` (measured facade specs, colours, sources) — before modelling.
2. `src/world/b/core/robinson-hall.js` modelling every public facade 1:1 with the core kit, colliders, walkable steps, label (zh + teleport), night lights.
3. `research/buildings/robinson-hall/compare-*.png` side-by-side (≥ 2 facades + aerial), 960×540 game shots.
4. Final report as described in `_common.md`.
