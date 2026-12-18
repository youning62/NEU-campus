# Brief: `hayden-hall` — Hayden Hall (海登楼)

**Read `/home/user/neu-campus/research/dispatch/core/_common.md` fully first** (rules, kit API, process, budgets, acceptance).

- **Module (you own):** `src/world/b/core/hayden-hall.js` (+ optional `src/world/b/core/_hayden-hall/`), research folder `research/buildings/hayden-hall/`.
- **OSM ids (`replaces`):** 'w29865738'  — footprint centroid ≈ (60.6, 57.2) game metres; OSM h = 19.5.
- **BPDA:** BOS-VOSCJ-FPURC-JC4OG (h 22.78 m) — shared with Richards + link; split by OSM footprints.
- **Existing refs:** 0 Mapillary images in `research/buildings/hayden-hall/mapillary/` (first pass, default filters).
- **Shared BPDA model / attached neighbours:** Richards Hall and the one-storey Richards–Hayden link are owned by the **richards-hall** agent (already running) — replace ONLY Hayden's id; meet their walls without overlap.
- **Budget:** ≤ 12 draw calls, ≤ 60k triangles.
- **meta:** `{ name: 'Hayden Hall', zh: '海登楼', region: 'core', sources: [...] }`.

## What we know (verify everything against references — round 1 was guesswork)
Buff/grey brick NEU block south of Richards (same family as Ell/Richards: check richards-hall work if done, keep materials consistent with PAL.neuBuff unless photos differ). Faces the inner campus/Curry side and Centennial walkway. First Mapillary pass found 0 images — relax filters; Commons may help.

## Deliverables
1. `research/buildings/hayden-hall/spec.md` (measured facade specs, colours, sources) — before modelling.
2. `src/world/b/core/hayden-hall.js` modelling every public facade 1:1 with the core kit, colliders, walkable steps, label (zh + teleport), night lights.
3. `research/buildings/hayden-hall/compare-*.png` side-by-side (≥ 2 facades + aerial), 960×540 game shots.
4. Final report as described in `_common.md`.
