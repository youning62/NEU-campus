# Brief: `curry-student-center` — Curry Student Center (柯里学生活动中心)

**Read `/home/user/neu-campus/research/dispatch/core/_common.md` fully first** (rules, kit API, process, budgets, acceptance).

- **Module (you own):** `src/world/b/core/curry-student-center.js` (+ optional `src/world/b/core/_curry-student-center/`), research folder `research/buildings/curry-student-center/`.
- **OSM ids (`replaces`):** 'w88150271'  — footprint centroid ≈ (130.6, 77.6) game metres; OSM h = 12.0 (estimated).
- **BPDA:** BOS-O6UAA-N726P-QWOHX (h 22.63 m) — shared with Ell + Blackman; split by OSM footprints.
- **Existing refs:** 0 Mapillary images in `research/buildings/curry-student-center/mapillary/` (first pass, default filters).
- **Shared BPDA model / attached neighbours:** Ell Hall is owned by the **ell-hall** agent (running), Blackman Auditorium by **blackman-auditorium** — replace ONLY Curry's id.
- **Budget:** ≤ 12 draw calls, ≤ 150k (landmark) triangles.
- **meta:** `{ name: 'Curry Student Center', zh: '柯里学生活动中心', region: 'core', sources: [...] }`.

## What we know (verify everything against references — round 1 was guesswork)
Student centre (1965 + renovations). Brick + glazed entrances toward the Husky circle/Snell side and toward the Sculpture Park / Forsyth-Huntington side. Verify all entrances, glazing, signage ('CURRY STUDENT CENTER'), the bridge/connections to Ell. Neighbours: Ell + Blackman (W), Snell Library (S), Mugar (NE). First Mapillary pass found 0 images — relax filters; landmark budget ≤ 150k.

## Deliverables
1. `research/buildings/curry-student-center/spec.md` (measured facade specs, colours, sources) — before modelling.
2. `src/world/b/core/curry-student-center.js` modelling every public facade 1:1 with the core kit, colliders, walkable steps, label (zh + teleport), night lights.
3. `research/buildings/curry-student-center/compare-*.png` side-by-side (≥ 2 facades + aerial), 960×540 game shots.
4. Final report as described in `_common.md`.
