# Brief: `dana-research-center` — Dana Research Center (达纳研究中心)

**Read `/home/user/neu-campus/research/dispatch/core/_common.md` fully first** (rules, kit API, process, budgets, acceptance).

- **Module (you own):** `src/world/b/core/dana-research-center.js` (+ optional `src/world/b/core/_dana-research-center/`), research folder `research/buildings/dana-research-center/`.
- **OSM ids (`replaces`):** 'w29948394'  — footprint centroid ≈ (-12.8, 193.5) game metres; OSM h = 19.5.
- **BPDA:** BOS-SOXGL-OGXZ7-W8RWJ (h 25.56 m) — shared with Snell Engineering; split by OSM footprints.
- **Existing refs:** 6 Mapillary images in `research/buildings/dana-research-center/mapillary/` (first pass, default filters).
- **Ownership:** Snell Engineering Center is a separate agent (**snell-engineering-center**) — replace ONLY Dana's id.
- **Budget:** ≤ 12 draw calls, ≤ 60k triangles.
- **meta:** `{ name: 'Dana Research Center', zh: '达纳研究中心', region: 'core', sources: [...] }`.

## What we know (verify everything against references — round 1 was guesswork)
Research building on Forsyth St (south part of core), between Snell Engineering and the Latinx Center. 6 Mapillary images already.

## Deliverables
1. `research/buildings/dana-research-center/spec.md` (measured facade specs, colours, sources) — before modelling.
2. `src/world/b/core/dana-research-center.js` modelling every public facade 1:1 with the core kit, colliders, walkable steps, label (zh + teleport), night lights.
3. `research/buildings/dana-research-center/compare-*.png` side-by-side (≥ 2 facades + aerial), 960×540 game shots.
4. Final report as described in `_common.md`.
