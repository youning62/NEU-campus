# Brief: Meserve Hall — `meserve-hall` (region westvillage)

> **2026-12-18: all geometry is now built in Blender** (`assets/blender/westvillage/<slug>.blend` → `assets/glb/westvillage/<slug>.glb`); see the BLENDER SWITCH section at the top of `_common.md`. Any JS geometry instructions below now describe *what* to model, not how.

**Read `research/dispatch/westvillage/_common.md` first** (rules, pipeline, kit, budgets, acceptance) — this brief only adds the building specifics.

- **Module file (you own):** `src/world/b/westvillage/meserve-hall.js` (+ optional `src/world/b/westvillage/_meserve-hall/…`), research folder `research/buildings/meserve-hall/`.
- **meta:** `{ name: 'Meserve Hall', zh: '梅瑟夫楼', region: 'westvillage', sources: [...] }`
- **replaces (ALL of these):** `["w29650860"]`
  - `w29650860`: name='Meserve Hall', OSM h=12.0 (estimated), centroid (-137, 241), area 580 m²
- **BPDA:** BOS-ZXZ8N-35VYJ-S0ZB8 (h 24.2) spans Lake/Nightingale/Meserve/Holmes — split. Run `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w29650860 --obj --png` first.
- **References already fetched:** `research/buildings/meserve-hall/mapillary/` (5 images: f1_0_851037878104062.jpg, f1_1_486714929416958.jpg, f1_2_1407864606213979.jpg, f2_0_1629599392298434.jpg, f2_1_471976194085085.jpg) with poses in `mapillary.json`. Relax/refetch for facades without images; add Commons + aerial.
- **Budget:** ≤ 60k tris, ≤ 12 draw calls.
- **Blender source (new, you create it):** `assets/blender/westvillage/meserve-hall.blend` → export `assets/glb/westvillage/meserve-hall.glb` (blend2glb.py). Model from scratch at real-world coords (X east, Y north = −game z, Z up) or import a quick JS massing via export-glb.mjs + glb2blend.py. Scripts in `.agent/meserve-hall/`; headless only.
- **Build/verify:** `node tools/build.mjs --out=.agent/meserve-hall --only=ground,buildings,meserve-hall,nightingale-hall,lake-hall`; shots 960×540, day + night.

## What we know (verify everything against your references — hints, not facts)
- 35-37 Leon St. Part of the Nightingale / Lake / Meserve / Holmes block (one BPDA mesh, split it). Its neighbours are already modelled in Blender. **Read them before you start**:
  - **nightingale-hall** (ACCEPTED): `assets/blender/westvillage/nightingale-hall.blend`. It has a raised basement with low arched windows + 5 storeys, roof 19.2 m, parapet 20.15 m, coping 20.3 m, segmental-arch heads, a sill course under the top storey and a belt course over it, and stone quoins on the pavilion.
  - **lake-hall** (in progress): `assets/blender/westvillage/lake-hall.blend`.
  If Meserve is the same early-1900s industrial-loft brick family, reuse their storey heights, course lines and material names/colours so the joins line up. Verify this against your photos; do not assume it.
- **Party walls:** wherever Meserve touches Lake/Holmes/Nightingale, leave the shared wall plain (no windows) and check from the street that there is no gap or z-fighting at the joins. In compare-f4-awning (nightingale) the building next door showed jagged brick patches, so check your own faces for that.
- **Brick:** check it after main's GLB colour-space fix. The neighbours' refs read warm red-brown.

## Deliverables
1. Geometry: `assets/blender/westvillage/meserve-hall.blend` + exported `assets/glb/westvillage/meserve-hall.glb` with all facades 1:1, roof and equipment, entrances and signage. Name glass materials `glass…`/`glassLit…` and lamps `lamp…`. **JS module** `src/world/b/westvillage/meserve-hall.js` holds meta, replaces, colliders matching the Blender walls, and the label (zh `梅瑟夫楼`, teleport framing the main facade, not inside a neighbour). No hand-written JS geometry beyond a minimal `?noglb` massing.
2. `research/buildings/meserve-hall/spec.md` + `facade-*.json` specs; `aerial.jpg`; `bpda.png`.
3. `research/buildings/meserve-hall/compare-*.png` (≥ 1 per main public facade, ≥ 2 total) + `compare-aerial.png`.
4. Attribution lines in `research/ATTRIBUTION.md` (append only); `meta.sources` filled.
5. Final report as described in `_common.md`.
