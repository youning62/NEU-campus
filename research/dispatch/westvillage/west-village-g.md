# Brief: West Village G — `west-village-g` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/west-village-g.js` (+ optional `src/world/b/westvillage/_west-village-g/…`), research folder `research/buildings/west-village-g/`.
- **meta:** `{ name: 'West Village G', zh: '西村G楼', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w87905237"]`
  - `w87905237`: name='West Villlage G', OSM h=23.1, centroid (-218, 166), area 2108 m²
- **BPDA:** Two BPDA models: BOS-UXBLK-5UXPR-OPEIY (h 22.4) and BOS-VSTO1-6G61Y-ARONN (h 26.3). Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w87905237 --obj --png` first.
- **References already fetched:** `research/buildings/west-village-g/mapillary/` (34 images: f0_0_1466051071550194.jpg, f0_1_1195177446521893.jpg, f0_2_4519268938402967.jpg, f11_0_1832181398092160.jpg, f11_1_156144713121914.jpg, f12_0_1886375322711447.jpg, f12_1_1152087948562894.jpg, f12_2_291972102509203.jpg, f13_0_1880466562952573.jpg, f13_1_368772954575007.jpg, f13_2_291248599329170.jpg, f14_0_29511935925104397.jpg …) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/west-village-g --only=ground,buildings,west-village-g`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
450 Parker St side, between WV H and Willis (OSM name typo "West Villlage G"). Courtyard with a small pitch / landscape to the south (landscape agent). West Village style.

## Deliverables
1. `src/world/b/westvillage/west-village-g.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `西村G楼`, teleport framing the main facade), night lights.
2. `research/buildings/west-village-g/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/west-village-g/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
