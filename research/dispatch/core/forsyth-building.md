# Brief: `forsyth-building` — Forsyth Building (福赛斯楼)

**Read `/home/user/neu-campus/research/dispatch/core/_common.md` fully first** (rules, kit API, process, budgets, acceptance).

- **Module (you own):** `src/world/b/core/forsyth-building.js` (+ optional `src/world/b/core/_forsyth-building/`), research folder `research/buildings/forsyth-building/`.
- **OSM ids (`replaces`):** 'w29803810'  — footprint centroid ≈ (-32.8, 136.9) game metres; OSM h = 8.7.
- **BPDA:** BOS-DD3U8-7LK2A-0AJJO (h 12.76 m).
- **Existing refs:** 5 Mapillary images in `research/buildings/forsyth-building/mapillary/` (first pass, default filters).
- **Budget:** ≤ 12 draw calls, ≤ 60k triangles.
- **meta:** `{ name: 'Forsyth Building', zh: '福赛斯楼', region: 'core', sources: [...] }`.

## What we know (verify everything against references — round 1 was guesswork)
Low NEU building on Forsyth St, west of Churchill (OSM 8.7 m, BPDA 12.76 m). 5 Mapillary images already.

## Deliverables
1. `research/buildings/forsyth-building/spec.md` (measured facade specs, colours, sources) — before modelling.
2. `src/world/b/core/forsyth-building.js` modelling every public facade 1:1 with the core kit, colliders, walkable steps, label (zh + teleport), night lights.
3. `research/buildings/forsyth-building/compare-*.png` side-by-side (≥ 2 facades + aerial), 960×540 game shots.
4. Final report as described in `_common.md`.
