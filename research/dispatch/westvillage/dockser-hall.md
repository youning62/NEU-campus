# Brief: Dockser Hall (School of Law) — `dockser-hall` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/dockser-hall.js` (+ optional `src/world/b/westvillage/_dockser-hall/…`), research folder `research/buildings/dockser-hall/`.
- **meta:** `{ name: 'Dockser Hall (School of Law)', zh: '多克瑟楼（法学院）', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w181027879"]`
  - `w181027879`: name='Northeastern University School of Law-Dockser Hall -Nulawlab', OSM h=12.0 (estimated), centroid (-97, 129), area 1234 m²
- **BPDA:** BOS-VQO95-XD3TG-HYTLC (h 22.5) covers Kariotis + Dockser — split. Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w181027879 --obj --png` first.
- **References already fetched:** `research/buildings/dockser-hall/mapillary/` (9 images: f0_0_1488477383257932.jpg, f1_0_1537915191576517.jpg, f1_1_2976212772607683.jpg, f2_0_1707219574322275.jpg, f2_1_518747485968263.jpg, f2_2_988056355265859.jpg, f3_0_1148047130948716.jpg, f3_1_235984851620687.jpg, f3_2_2965164190372950.jpg) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Build/verify:** `node tools/build.mjs --out=.agent/dockser-hall --only=ground,buildings,dockser-hall`; shots 960×540.

## What we know (verify everything against your references — hints, not facts)
65 Forsyth St, School of Law (OSM name "Northeastern University School of Law-Dockser Hall -Nulawlab"), faces Forsyth St opposite Barletta.

## Deliverables
1. `src/world/b/westvillage/dockser-hall.js` — all facades 1:1, roof & equipment, entrances, building signage (via `B.sign`), colliders, label (zh `多克瑟楼（法学院）`, teleport framing the main facade), night lights.
2. `research/buildings/dockser-hall/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/dockser-hall/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
