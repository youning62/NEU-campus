# Brief: Marino Recreation Center — `marino-center` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/marino-center.js` (+ optional `src/world/b/westvillage/_marino-center/…`), research folder `research/buildings/marino-center/`.
- **meta:** `{ name: 'Marino Recreation Center', zh: '马里诺健身中心', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w29871354"]`
  - `w29871354`: name='Roger M. and Michelle S. Marino Recreation Center', OSM h=12.0 (estimated), centroid (-102, -39), area 3369 m²
- **BPDA:** BOS-VNI5T-D8O6L-1GAK0 (341-345 Huntington Av, h 19.0). Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w29871354 --obj --png` first.
- **References already fetched:** `research/buildings/marino-center/mapillary/` (12 images: f0_0_2073486616648182.jpg, f0_1_2345386932881120.jpg, f1_0_2563802884127313.jpg, f1_1_29834998949522934.jpg, f2_0_1702550204545278.jpg, f2_1_1779488790018286.jpg, f3_0_1663060901927913.jpg, f3_1_1166852363760447.jpg, f4_0_4750024205287145.jpg, f4_1_935701157278363.jpg, f5_0_1778945129883495.jpg, f5_1_1504006144922560.jpg) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** landmark — ≤ 150k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/marino-center --only=ground,buildings,marino-center`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
Roger M. and Michelle S. Marino Recreation Center, 369 Huntington Ave (NORTH side of Huntington, corner of Forsyth St / Opera Pl side), 1996. Large glazed corner/fitness floors facing Huntington, brick + precast. Ground floor on Huntington has retail (Tatte, Anna's Taqueria, Wollaston's Market) — those storefront SIGNS/awnings/interiors belong to shop block `marino-huntington-shops` (another agent); YOU model the building incl. ground-floor storefront glazing/frames and leave the sign band areas plain (document their x-ranges in spec.md so the shop-block agent can align). Green Line (E) Northeastern stop is right in front.

## Deliverables
1. `src/world/b/westvillage/marino-center.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `马里诺健身中心`, teleport framing the main facade), night lights.
2. `research/buildings/marino-center/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/marino-center/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
