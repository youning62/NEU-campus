# Brief: `dodge-hall` — Dodge Hall (道奇楼)

**Read `/home/user/neu-campus/research/dispatch/core/_common.md` fully first** (rules, kit API, process, budgets, acceptance).

- **Module (you own):** `src/world/b/core/dodge-hall.js` (+ optional `src/world/b/core/_dodge-hall/`), research folder `research/buildings/dodge-hall/`.
- **OSM ids (`replaces`):** 'w29944923', 'w694291731', 'w694291732'  — footprint centroid ≈ (116.7, -56.2) game metres; OSM h = 19.5.
- **BPDA:** BOS-5QQUX-O80ZQ-QG14I (h 23.15 m) — main part; the 2-storey part w694291732 (OSM 8.7 m) sits in the notch.
- **Existing refs:** 6 Mapillary images in `research/buildings/dodge-hall/mapillary/` (first pass, default filters).
- **Budget:** ≤ 12 draw calls, ≤ 60k triangles.
- **meta:** `{ name: 'Dodge Hall', zh: '道奇楼', region: 'core', sources: [...] }`.

## What we know (verify everything against references — round 1 was guesswork)
324 Huntington Ave, buff/grey brick NEU block (Business school) along Huntington Ave east of Ell Hall, facing the Green Line median; Huntington facade is very public — get it exactly right (entrance, signage 'DODGE HALL', bays). w29944923 is the outline, w694291731 the 5-storey part, w694291732 the low part. 6 Mapillary images already.

## Deliverables
1. `research/buildings/dodge-hall/spec.md` (measured facade specs, colours, sources) — before modelling.
2. `src/world/b/core/dodge-hall.js` modelling every public facade 1:1 with the core kit, colliders, walkable steps, label (zh + teleport), night lights.
3. `research/buildings/dodge-hall/compare-*.png` side-by-side (≥ 2 facades + aerial), 960×540 game shots.
4. Final report as described in `_common.md`.
