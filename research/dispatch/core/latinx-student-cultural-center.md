# Brief: `latinx-student-cultural-center` — Latinx Student Cultural Center (拉丁裔学生文化中心)

**Read `/home/user/neu-campus/research/dispatch/core/_common.md` fully first** (rules, kit API, process, budgets, acceptance).

- **Module (you own):** `src/world/b/core/latinx-student-cultural-center.js` (+ optional `src/world/b/core/_latinx-student-cultural-center/`), research folder `research/buildings/latinx-student-cultural-center/`.
- **OSM ids (`replaces`):** 'w29945725'  — footprint centroid ≈ (-46.5, 181.2) game metres; OSM h = 8.7.
- **BPDA:** BOS-HW4UZ-AA8KP-H7000 (h 8.06 m).
- **Existing refs:** 4 Mapillary images in `research/buildings/latinx-student-cultural-center/mapillary/` (first pass, default filters).
- **Budget:** ≤ 12 draw calls, ≤ 60k triangles.
- **meta:** `{ name: 'Latinx Student Cultural Center', zh: '拉丁裔学生文化中心', region: 'core', sources: [...] }`.

## What we know (verify everything against references — round 1 was guesswork)
104 Forsyth St: small historic brick house used as the Latinx Student Cultural Center. Model the house faithfully (stoop, bay/doors, plaque/sign text). 4 Mapillary images already.

## Deliverables
1. `research/buildings/latinx-student-cultural-center/spec.md` (measured facade specs, colours, sources) — before modelling.
2. `src/world/b/core/latinx-student-cultural-center.js` modelling every public facade 1:1 with the core kit, colliders, walkable steps, label (zh + teleport), night lights.
3. `research/buildings/latinx-student-cultural-center/compare-*.png` side-by-side (≥ 2 facades + aerial), 960×540 game shots.
4. Final report as described in `_common.md`.
