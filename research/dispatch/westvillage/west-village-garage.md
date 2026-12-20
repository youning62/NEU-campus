# Brief: West Village Parking Garage — `west-village-garage` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/west-village-garage.js` (+ optional `src/world/b/westvillage/_west-village-garage/…`), research folder `research/buildings/west-village-garage/`.
- **meta:** `{ name: 'West Village Parking Garage', zh: '西村停车场', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w181031026"]`
  - `w181031026`: name='West Village Parking Garage', OSM h=8.7, centroid (-210, 340), area 2134 m²
- **BPDA:** BOS-JWFTR-AK7S5-G3WD6 (h 38.5) covers WV E + garage + Behrakis — use only the garage part (OSM 8.7 m). Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w181031026 --obj --png` first.
- **References already fetched:** `research/buildings/west-village-garage/mapillary/` (5 images: f3_0_1155135906971345.jpg, f3_1_495026868614998.jpg, f3_2_152217536867140.jpg, f5_0_1133068806280233.jpg, f6_0_1161878336336329.jpg) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Blender source (new, you create it):** `assets/blender/westvillage/west-village-garage.blend` → `assets/glb/westvillage/west-village-garage.glb` (blend2glb.py), headless scripts in `.agent/west-village-garage/`.
- **Build/verify:** `node tools/build.mjs --out=.agent/west-village-garage --only=ground,buildings,west-village-garage,west-village-e`; shots 960×540, day + night.

## What we know (verify everything against your references — hints, not facts)
Low garage under/next to WV E with a roof garden on top (OSM leisure=garden (-205,343) is the landscape agent's job — you provide the deck/roof slab, parapets, entrances, P signage, ventilation openings).
- **Neighbour:** WV E is ACCEPTED (`assets/blender/westvillage/west-village-e.blend`, red-brown brick + grey metal mansard, dark soffit #5a5d5f). Where the garage meets WV E, match its base line and material and leave no gap or overlap. Put the roof deck at the height that the photos and BPDA show, as a clean flat slab, so the landscape agent can sit planting on it. Record that deck height in your report.

## Deliverables
1. Geometry in `assets/blender/westvillage/west-village-garage.blend` + exported GLB: all facades 1:1, deck, entrances/ramps, P signage, vents, lamps named `lamp…`. **JS module** `src/world/b/westvillage/west-village-garage.js` holds meta, replaces, colliders matching the Blender walls and deck (walkable roof), and the label (zh `西村停车场`, teleport framing the main facade). No hand-written JS geometry beyond a minimal `?noglb` massing.
2. `research/buildings/west-village-garage/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/west-village-garage/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
