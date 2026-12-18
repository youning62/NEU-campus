# Brief: `blackman-auditorium` — Blackman Auditorium (布莱克曼礼堂)

**Read `/home/user/neu-campus/research/dispatch/core/_common.md` fully first** (rules, kit API, process, budgets, acceptance).

- **Module (you own):** `src/world/b/core/blackman-auditorium.js` (+ optional `src/world/b/core/_blackman-auditorium/`), research folder `research/buildings/blackman-auditorium/`.
- **OSM ids (`replaces`):** 'w88153153'  — footprint centroid ≈ (112.3, 37.6) game metres; OSM h = 12.0 (estimated).
- **BPDA:** BOS-O6UAA-N726P-QWOHX (h 22.63 m model shared with Ell + Curry; Blackman itself is lower — measure).
- **Existing refs:** 0 Mapillary images in `research/buildings/blackman-auditorium/mapillary/` (first pass, default filters).
- **Shared BPDA model / attached neighbours:** Ell Hall is owned by the **ell-hall** agent (running), Curry by **curry-student-center** — replace ONLY Blackman's id; meet their walls without overlap.
- **Budget:** ≤ 12 draw calls, ≤ 60k triangles.
- **meta:** `{ name: 'Blackman Auditorium', zh: '布莱克曼礼堂', region: 'core', sources: [...] }`.

## What we know (verify everything against references — round 1 was guesswork)
Auditorium wing attached behind (south of) Ell Hall, between Ell and Curry. Find the real exterior (public entrance on the Curry/Husky side?). Keep materials consistent with Ell (buff brick) unless photos differ.

## Deliverables
1. `research/buildings/blackman-auditorium/spec.md` (measured facade specs, colours, sources) — before modelling.
2. `src/world/b/core/blackman-auditorium.js` modelling every public facade 1:1 with the core kit, colliders, walkable steps, label (zh + teleport), night lights.
3. `research/buildings/blackman-auditorium/compare-*.png` side-by-side (≥ 2 facades + aerial), 960×540 game shots.
4. Final report as described in `_common.md`.
