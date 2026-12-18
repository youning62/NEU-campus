# Brief: `hurtig-hall` — Hurtig Hall (赫蒂格楼)

**Read `/home/user/neu-campus/research/dispatch/core/_common.md` fully first** (rules, kit API, process, budgets, acceptance).

- **Module (you own):** `src/world/b/core/hurtig-hall.js` (+ optional `src/world/b/core/_hurtig-hall/`), research folder `research/buildings/hurtig-hall/`.
- **OSM ids (`replaces`):** 'w29650835'  — footprint centroid ≈ (249.7, 2.6) game metres; OSM h = 12.0 (estimated).
- **BPDA:** BOS-0CCW5-K3Z8C-LU1JV (h 25.05 m).
- **Existing refs:** 0 Mapillary images in `research/buildings/hurtig-hall/mapillary/` (first pass, default filters).
- **Budget:** ≤ 12 draw calls, ≤ 60k triangles.
- **meta:** `{ name: 'Hurtig Hall', zh: '赫蒂格楼', region: 'core', sources: [...] }`.

## What we know (verify everything against references — round 1 was guesswork)
Science Quad, near Gainsborough St / the Orange Line corridor. OSM height is an estimate (12 m); BPDA says 25 m — trust BPDA. First Mapillary pass found 0 images — relax filters.

## Deliverables
1. `research/buildings/hurtig-hall/spec.md` (measured facade specs, colours, sources) — before modelling.
2. `src/world/b/core/hurtig-hall.js` modelling every public facade 1:1 with the core kit, colliders, walkable steps, label (zh + teleport), night lights.
3. `research/buildings/hurtig-hall/compare-*.png` side-by-side (≥ 2 facades + aerial), 960×540 game shots.
4. Final report as described in `_common.md`.
