# Brief: Behrakis Health Sciences Center — `behrakis-center` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/behrakis-center.js` (+ optional `src/world/b/westvillage/_behrakis-center/…`), research folder `research/buildings/behrakis-center/`.
- **meta:** `{ name: 'Behrakis Health Sciences Center', zh: '贝拉基斯健康科学中心', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w240326471"]`
  - `w240326471`: name='Behrakis Health Sciences Center', OSM h=30.3, centroid (-174, 321), area 1218 m²
- **BPDA:** BOS-JWFTR-AK7S5-G3WD6 (h 38.5) covers WV E + garage + Behrakis — split (OSM 30.3 m). Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w240326471 --obj --png` first.
- **References already fetched:** `research/buildings/behrakis-center/mapillary/` (13 images: f1_0_1153031427511833.jpg, f1_1_1726845800830944.jpg, f1_2_534313117941887.jpg, f2_0_2268952983662989.jpg, f2_1_174157211262391.jpg, f2_2_342602857215759.jpg, f3_0_1008818028937685.jpg, f3_1_616791123055194.jpg, f3_2_4116052468454830.jpg, f4_0_1982906649347545.jpg, f4_1_782818755765491.jpg, f4_2_508756970482923.jpg …) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/behrakis-center --only=ground,buildings,behrakis-center`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
30 Leon St, 2002. Brick/precast with a curved glass end toward Leon St / Centennial Common (round 1 guess; verify).

## Deliverables
1. `src/world/b/westvillage/behrakis-center.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `贝拉基斯健康科学中心`, teleport framing the main facade), night lights.
2. `research/buildings/behrakis-center/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/behrakis-center/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
