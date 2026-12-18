# Brief: `cullinane-hall` — Cullinane Hall (卡利南楼)

**Read `/home/user/neu-campus/research/dispatch/core/_common.md` fully first** (rules, kit API, process, budgets, acceptance).

- **Module (you own):** `src/world/b/core/cullinane-hall.js` (+ optional `src/world/b/core/_cullinane-hall/`), research folder `research/buildings/cullinane-hall/`.
- **OSM ids (`replaces`):** 'w29741410'  — footprint centroid ≈ (215.2, -29.9) game metres; OSM h = 12.0 (estimated).
- **BPDA:** BOS-QY8FY-OEYG7-6Z5PB (h 11.28 m).
- **Existing refs:** 1 Mapillary images in `research/buildings/cullinane-hall/mapillary/` (first pass, default filters).
- **Budget:** ≤ 12 draw calls, ≤ 60k triangles.
- **meta:** `{ name: 'Cullinane Hall', zh: '卡利南楼', region: 'core', sources: [...] }`.

## What we know (verify everything against references — round 1 was guesswork)
Low building at the NE corner of the core near Gainsborough St / Huntington. 1 Mapillary image already.

## Deliverables
1. `research/buildings/cullinane-hall/spec.md` (measured facade specs, colours, sources) — before modelling.
2. `src/world/b/core/cullinane-hall.js` modelling every public facade 1:1 with the core kit, colliders, walkable steps, label (zh + teleport), night lights.
3. `research/buildings/cullinane-hall/compare-*.png` side-by-side (≥ 2 facades + aerial), 960×540 game shots.
4. Final report as described in `_common.md`.
