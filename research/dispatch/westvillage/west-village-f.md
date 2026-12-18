# Brief: West Village F — `west-village-f` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/west-village-f.js` (+ optional `src/world/b/westvillage/_west-village-f/…`), research folder `research/buildings/west-village-f/`.
- **meta:** `{ name: 'West Village F', zh: '西村F楼', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w240326472"]`
  - `w240326472`: name='West Village F', OSM h=23.1, centroid (-192, 257), area 1746 m²
- **BPDA:** Two BPDA models: BOS-ZMWU4-UJG6F-BOO55 (h 32.8, main) and BOS-7PRK4-ANC11-PBZSD (h 10.2, low part at the east end). Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w240326472 --obj --png` first.
- **References already fetched:** `research/buildings/west-village-f/mapillary/` (22 images: f0_0_3010315709316000.jpg, f12_0_1008818028937685.jpg, f12_1_3235479186622724.jpg, f12_2_2214380869458644.jpg, f13_0_2652313031882619.jpg, f14_0_2449767532097054.jpg, f1_0_1629599392298434.jpg, f2_0_1629599392298434.jpg, f2_1_471976194085085.jpg, f3_0_4592057387703850.jpg, f3_1_2847530605501819.jpg, f3_2_292921582387638.jpg …) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/west-village-f --only=ground,buildings,west-village-f`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
40A Leon St; the Northeastern University Visitor Center is in its ground floor (POI at (-201,275); its signage is part of shop block `westvillage-campus-shops` — you model the building incl. glazing; the visitor-centre entrance sign letters on the building can be yours if they are building-mounted lettering; coordinate by leaving it to the shop block if unsure). West Village style.

## Deliverables
1. `src/world/b/westvillage/west-village-f.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `西村F楼`, teleport framing the main facade), night lights.
2. `research/buildings/west-village-f/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/west-village-f/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
