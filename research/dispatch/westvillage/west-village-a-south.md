# Brief: West Village A South — `west-village-a-south` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/west-village-a-south.js` (+ optional `src/world/b/westvillage/_west-village-a-south/…`), research folder `research/buildings/west-village-a-south/`.
- **meta:** `{ name: 'West Village A South', zh: '西村A南楼', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["r11777451"]`
  - `r11777451`: name='West Village A South', OSM h=23.1, centroid (-323, 268), area 1804 m²
- **BPDA:** BOS-XQKI8-9O37T-90SKZ (h 49.7) covers A North + A South — use only the A South part (OSM 23.1 m; verify with BPDA roof levels inside your footprint). Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py r11777451 --obj --png` first.
- **References already fetched:** `research/buildings/west-village-a-south/mapillary/` (21 images: f1_0_429976056222292.jpg, f1_1_4423344884571334.jpg, f1_2_1461450745338098.jpg, f2_0_1475555867882168.jpg, f2_1_2120866378558490.jpg, f2_2_945787730093912.jpg, f3_0_2730405774104751.jpg, f3_1_2652626788521995.jpg, f3_2_1338155826875727.jpg, f4_0_4074988496129514.jpg, f4_1_1174809355500214.jpg, f4_2_1585775979468187.jpg …) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/west-village-a-south --only=ground,buildings,west-village-a-south`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
Curved/L-shaped mid-rise along Parker St wrapping the West Village Quadrangle (see aerial_south.jpg: the long curved block at the left). Includes a round drum/rotunda element near the quad (visible in aerial) — check. Do not model A North.

## Deliverables
1. `src/world/b/westvillage/west-village-a-south.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `西村A南楼`, teleport framing the main facade), night lights.
2. `research/buildings/west-village-a-south/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/west-village-a-south/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
