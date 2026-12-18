# Brief: West Village A North — `west-village-a-north` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/west-village-a-north.js` (+ optional `src/world/b/westvillage/_west-village-a-north/…`), research folder `research/buildings/west-village-a-north/`.
- **meta:** `{ name: 'West Village A North', zh: '西村A北楼', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["r11777452"]`
  - `r11777452`: name='West Village A North', OSM h=48.3, centroid (-293, 220), area 880 m²
- **BPDA:** BOS-XQKI8-9O37T-90SKZ (450-510 Parker St, h 49.7) covers BOTH A North and A South — split by OSM footprints + photos. Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py r11777452 --obj --png` first.
- **References already fetched:** `research/buildings/west-village-a-north/mapillary/` (9 images: f4_0_1151522854154273.jpg, f4_1_801335284753705.jpg, f4_2_427005403349764.jpg, f5_0_2347289006055911.jpg, f5_1_1640690657834239.jpg, f5_2_803430784598049.jpg, f6_0_1695045541966707.jpg, f6_1_3507112976155620.jpg, f6_2_385967444426206.jpg) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** landmark — ≤ 150k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/west-village-a-north --only=ground,buildings,west-village-a-north`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
Tallest West Village tower (OSM 48.3 m) on Parker St, at the west edge of the West Village Quadrangle. West Village style (buff cast stone, punched windows, glazed bays) — verify everything. Shares a wall/connection with West Village A South (separate agent): agree on the joint by footprint — do not model A South.

## Deliverables
1. `src/world/b/westvillage/west-village-a-north.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `西村A北楼`, teleport framing the main facade), night lights.
2. `research/buildings/west-village-a-north/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/west-village-a-north/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
