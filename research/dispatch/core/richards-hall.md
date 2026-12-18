# Brief: `richards-hall` — Richards Hall (理查兹楼)

**Read `/home/user/neu-campus/research/dispatch/core/_common.md` fully first** (rules, kit API, process, budgets, acceptance).

- **Module (you own):** `src/world/b/core/richards-hall.js` (+ optional `src/world/b/core/_richards-hall/`), research folder `research/buildings/richards-hall/`.
- **OSM ids (`replaces`):** 'w29942264', 'w694291733'  — footprint centroid ≈ (30.1, -5.5) game metres; OSM h = 19.5.
- **BPDA:** BOS-VOSCJ-FPURC-JC4OG (h 22.78 m) — covers Richards + the link (both yours) and Hayden Hall (owned by the hayden-hall agent — do NOT replace it); split by OSM footprints.
- **Existing refs:** 17 Mapillary images in `research/buildings/richards-hall/mapillary/` (first pass, default filters).
- **Ownership:** you own Richards + the link; Hayden Hall belongs to the **hayden-hall** agent — replace ONLY your two ids.
- **Budget:** ≤ 12 draw calls, ≤ 60k triangles.
- **meta:** `{ name: 'Richards Hall', zh: '理查兹楼', region: 'core', sources: [...] }`.

## What we know (verify everything against references — round 1 was guesswork)
1938, part of the original NEU 'buff/grey brick' group around Krentzman Quad (same family as Ell Hall: light grey-buff brick, vertical window strips / steel sash, limestone trim — compare with research/buildings/ell-hall/refs). E-shaped plan; main facades on Krentzman Quad (NE, edge (60.7,9.9)-(30.7,-43.1)) and toward Huntington Ave/Forsyth St (NW). Also model the low link building w694291733 between Richards and Hayden (h ~5 m, OSM 5.1). 17 Mapillary images already in research/buildings/richards-hall/mapillary/.

## Deliverables
1. `research/buildings/richards-hall/spec.md` (measured facade specs, colours, sources) — before modelling.
2. `src/world/b/core/richards-hall.js` modelling every public facade 1:1 with the core kit, colliders, walkable steps, label (zh + teleport), night lights.
3. `research/buildings/richards-hall/compare-*.png` side-by-side (≥ 2 facades + aerial), 960×540 game shots.
4. Final report as described in `_common.md`.
