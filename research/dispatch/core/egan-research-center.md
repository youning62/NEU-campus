# Brief: `egan-research-center` — Egan Research Center (伊根工程与科学研究中心)

**Read `/home/user/neu-campus/research/dispatch/core/_common.md` fully first** (rules, kit API, process, budgets, acceptance).

- **Module (you own):** `src/world/b/core/egan-research-center.js` (+ optional `src/world/b/core/_egan-research-center/`), research folder `research/buildings/egan-research-center/`.
- **OSM ids (`replaces`):** 'w88147649'  — footprint centroid ≈ (49.5, 206.6) game metres; OSM h = 12.0 (estimated).
- **BPDA:** BOS-VGVSI-F9V8E-FM5VY (h 25.44 m) — shared with Raytheon Amphitheater (owned by the raytheon-amphitheater agent — do NOT replace it); split by OSM footprints.
- **Existing refs:** 1 Mapillary images in `research/buildings/egan-research-center/mapillary/` (first pass, default filters).
- **Ownership:** Raytheon Amphitheater is a separate agent (**raytheon-amphitheater**) — replace ONLY Egan's id; match its materials where they meet.
- **Budget:** ≤ 12 draw calls, ≤ 150k (landmark) triangles.
- **meta:** `{ name: 'Egan Research Center', zh: '伊根工程与科学研究中心', region: 'core', sources: [...] }`.

## What we know (verify everything against references — round 1 was guesswork)
Maureen and Richard J. Egan Engineering and Science Research Center (2001). Brick + large glass curtain walls; faces Forsyth St / Centennial Common side and the Snell plaza. OSM name is the long form — label as 'Egan Research Center' (zh 伊根研究中心) and keep the long name in meta. Landmark budget ≤ 150k.

## Deliverables
1. `research/buildings/egan-research-center/spec.md` (measured facade specs, colours, sources) — before modelling.
2. `src/world/b/core/egan-research-center.js` modelling every public facade 1:1 with the core kit, colliders, walkable steps, label (zh + teleport), night lights.
3. `research/buildings/egan-research-center/compare-*.png` side-by-side (≥ 2 facades + aerial), 960×540 game shots.
4. Final report as described in `_common.md`.
