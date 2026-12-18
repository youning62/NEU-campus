# Brief: `raytheon-amphitheater` — Raytheon Amphitheater (雷神阶梯教室)

**Read `/home/user/neu-campus/research/dispatch/core/_common.md` fully first** (rules, kit API, process, budgets, acceptance).

- **Module (you own):** `src/world/b/core/raytheon-amphitheater.js` (+ optional `src/world/b/core/_raytheon-amphitheater/`), research folder `research/buildings/raytheon-amphitheater/`.
- **OSM ids (`replaces`):** 'w29806482'  — footprint centroid ≈ (-8.6, 269.5) game metres; OSM h = 12.0 (estimated).
- **BPDA:** BOS-VGVSI-F9V8E-FM5VY (shared with Egan; split by OSM footprints).
- **Existing refs:** 1 Mapillary images in `research/buildings/raytheon-amphitheater/mapillary/` (first pass, default filters).
- **Ownership:** Egan Research Center is a separate agent (**egan-research-center**) — replace ONLY Raytheon's id.
- **Budget:** ≤ 12 draw calls, ≤ 60k triangles.
- **meta:** `{ name: 'Raytheon Amphitheater', zh: '雷神阶梯教室', region: 'core', sources: [...] }`.

## What we know (verify everything against references — round 1 was guesswork)
Lecture hall wing at the south end of Egan, facing Centennial Common. Verify the exterior form (likely low, partly windowless precast/brick volume with lettering). Coordinate with the Egan module (separate agent) — same materials.

## Deliverables
1. `research/buildings/raytheon-amphitheater/spec.md` (measured facade specs, colours, sources) — before modelling.
2. `src/world/b/core/raytheon-amphitheater.js` modelling every public facade 1:1 with the core kit, colliders, walkable steps, label (zh + teleport), night lights.
3. `research/buildings/raytheon-amphitheater/compare-*.png` side-by-side (≥ 2 facades + aerial), 960×540 game shots.
4. Final report as described in `_common.md`.
