# Brief: Cabot Physical Education Center — `cabot-center` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/cabot-center.js` (+ optional `src/world/b/westvillage/_cabot-center/…`), research folder `research/buildings/cabot-center/`.
- **meta:** `{ name: 'Cabot Physical Education Center', zh: '卡伯特体育中心', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w29572600"]`
  - `w29572600`: name='Cabot Physical Education Center', OSM h=12.0 (estimated), centroid (-40, 25), area 3321 m²
- **BPDA:** BOS-3IVZN-TXRQJ-7G2NV (h 15.4) covers Cabot + Barletta — split. Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w29572600 --obj --png` first.
- **References already fetched:** `research/buildings/cabot-center/mapillary/` (15 images: f0_0_1079031928513079.jpg, f0_1_3244220819121483.jpg, f0_2_1198040229218443.jpg, f2_0_2327273371146741.jpg, f2_1_1164793522565363.jpg, f2_2_1494903219408892.jpg, f3_0_1630801858038049.jpg, f3_1_1172714698426172.jpg, f3_2_1714538256852159.jpg, f4_0_1164793522565363.jpg, f4_1_2327273371146741.jpg, f4_2_1715580529935786.jpg …) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/cabot-center --only=ground,buildings,cabot-center`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
400 Huntington Ave, 1954, corner Huntington Ave × Forsyth St (east side of Forsyth, south of Huntington). Classic NEU style — round 1 assumed red brick + limestone; the core region found the 1930s-60s buildings are buff/grey brick + limestone — check your photos.

## Deliverables
1. `src/world/b/westvillage/cabot-center.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `卡伯特体育中心`, teleport framing the main facade), night lights.
2. `research/buildings/cabot-center/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/cabot-center/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
