# Brief: `churchill-hall` — Churchill Hall (丘吉尔楼)

**Read `/home/user/neu-campus/research/dispatch/core/_common.md` fully first** (rules, kit API, process, budgets, acceptance).

- **Module (you own):** `src/world/b/core/churchill-hall.js` (+ optional `src/world/b/core/_churchill-hall/`), research folder `research/buildings/churchill-hall/`.
- **OSM ids (`replaces`):** 'w29618540'  — footprint centroid ≈ (24.4, 114.7) game metres; OSM h = 19.5.
- **BPDA:** BOS-3A2TU-EC3NT-401HH (h 22.22 m).
- **Existing refs:** 0 Mapillary images in `research/buildings/churchill-hall/mapillary/` (first pass, default filters).
- **Budget:** ≤ 12 draw calls, ≤ 60k triangles.
- **meta:** `{ name: 'Churchill Hall', zh: '丘吉尔楼', region: 'core', sources: [...] }`.

## What we know (verify everything against references — round 1 was guesswork)
Buff/grey brick NEU block south of Hayden, near Snell Library/Forsyth St. Same family as Ell/Richards/Hayden. First Mapillary pass found 0 images — relax filters.

## Deliverables
1. `research/buildings/churchill-hall/spec.md` (measured facade specs, colours, sources) — before modelling.
2. `src/world/b/core/churchill-hall.js` modelling every public facade 1:1 with the core kit, colliders, walkable steps, label (zh + teleport), night lights.
3. `research/buildings/churchill-hall/compare-*.png` side-by-side (≥ 2 facades + aerial), 960×540 game shots.
4. Final report as described in `_common.md`.
