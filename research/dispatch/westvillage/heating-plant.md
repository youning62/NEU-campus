# Brief: Northeastern Central Heating Plant (41 Leon St) — `heating-plant` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/heating-plant.js` (+ optional `src/world/b/westvillage/_heating-plant/…`), research folder `research/buildings/heating-plant/`.
- **meta:** `{ name: 'Northeastern Central Heating Plant (41 Leon St)', zh: '东北大学供热站', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w29650865"]`
  - `w29650865`: name=None, OSM h=12.0 (estimated), centroid (-104, 202), area 583 m²
- **BPDA:** BOS-BNXHG-R6785-2FYUZ (h 42.6 — includes the chimney; OSM man_made=chimney node at (-114,200)). Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w29650865 --obj --png` first.
- **References already fetched:** `research/buildings/heating-plant/mapillary/` (1 images: f0_0_1008818028937685.jpg) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/heating-plant --only=ground,buildings,heating-plant`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
Unnamed OSM building, landuse=industrial, 41 Leon St, behind Lake/Holmes. Model the plant building and its tall chimney (true height from BPDA), louvres, roof equipment. Only 1 Mapillary image — use aerial + Commons; facades hidden from public paths may be simpler.

## Deliverables
1. `src/world/b/westvillage/heating-plant.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `东北大学供热站`, teleport framing the main facade), night lights.
2. `research/buildings/heating-plant/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/heating-plant/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
