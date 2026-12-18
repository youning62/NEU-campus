# Brief: `ell-hall` — Ell Hall (埃尔楼)

**Read `/home/user/neu-campus/research/dispatch/core/_common.md` fully first** (rules, kit API, process, budgets, acceptance).

- **Module (you own):** `src/world/b/core/ell-hall.js` (+ optional `src/world/b/core/_ell-hall/`), research folder `research/buildings/ell-hall/`.
- **OSM ids (`replaces`):** 'w88150272'  — footprint centroid ≈ (93.2, 2.0) game metres; OSM h = 19.5.
- **BPDA:** BOS-O6UAA-N726P-QWOHX (h 22.63 m) — covers Ell (yours) plus Blackman Auditorium and Curry Student Center (owned by the blackman-auditorium / curry-student-center agents — do NOT replace them); split by OSM footprints.
- **Existing refs:** 2 Mapillary images in `research/buildings/ell-hall/mapillary/` (first pass, default filters); Commons refs in refs/.
- **Ownership:** Blackman Auditorium and Curry Student Center belong to their own agents — replace ONLY Ell's id.
- **Budget:** ≤ 12 draw calls, ≤ 150k (landmark) triangles.
- **meta:** `{ name: 'Ell Hall', zh: '埃尔楼', region: 'core', sources: [...] }`.

## What we know (verify everything against references — round 1 was guesswork)
Iconic: faces Krentzman Quad with the 11-bay pier-and-strip front (light grey-buff brick piers, tall steel-sash window strips with dark spandrels, 'NORTHEASTERN UNIVERSITY' incised in the frieze, three bronze entrance doors with wall lanterns, broad granite steps with cheek blocks, recessed attic storey + flagpole). The model lead already fetched refs and rectified facade 2 as a pilot: research/buildings/ell-hall/{refs,mapillary}/ (see *_rect.jpg, *_facade.json) — reuse them. Blackman Auditorium (attached, south) is a separate agent; Curry too. Landmark budget ≤ 150k tris.

## Deliverables
1. `research/buildings/ell-hall/spec.md` (measured facade specs, colours, sources) — before modelling.
2. `src/world/b/core/ell-hall.js` modelling every public facade 1:1 with the core kit, colliders, walkable steps, label (zh + teleport), night lights.
3. `research/buildings/ell-hall/compare-*.png` side-by-side (≥ 2 facades + aerial), 960×540 game shots.
4. Final report as described in `_common.md`.
