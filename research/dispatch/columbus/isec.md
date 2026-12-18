# Brief: `isec` — Interdisciplinary Science & Engineering Complex (ISEC), 805 Columbus Ave  (region `columbus`, 1:1 rebuild round 2)

You are the dedicated agent for exactly ONE item of the NEU Boston campus 1:1 rebuild (three.js game in
`/home/user/neu-campus`). Region lead: `columbus`. Work only on this item; edit only the files you own.

## Read first
1. `/home/user/neu-campus/ARCHITECTURE.md` — entirely, especially the final **Round 2** section (module contract,
   `replaces`, `claimsPois`, fidelity standard, budgets, coordinate system: x = east, z = south, y = up, metres).
2. `/home/user/neu-campus/.claude/skills/photo-to-model/SKILL.md` — the model lead's 2D→3D workflow (bpda_info →
   fetch_mapillary/fetch_refs/aerial → rectify → measure → facade-spec JSON → `src/world/lib/facadeKit.js` → compare). FOLLOW IT.
3. Geometry kits (both read-only; combine as needed, but every kit `flush()` emits one mesh per material, so the SUM must
   stay within the draw-call budget):
   - `src/world/lib/facadeKit.js` (cross-region, spec-JSON driven: recessed punched/ribbon/curtain windows, bands, cornice,
     parapet, pilasters, entrances, signs). **Preferred for regular facades.**
   - Region kit `src/world/b/columbus/_kit/index.js` (header comment = API): wraps the round-1 kit
     `src/world/campusSouth/kit.js` + `materials.js` (shared textured facade materials, garages, fins, curved walls
     `K.curvedWall`, rooftop clutter, `signs(ctx)`, `label(ctx, …)` (zh + teleport), `edgesOf(poly)`, `bpdaFor(ids)`).
     Use it for non-rectilinear parts (curves, fins, louvers, canopies, garages) and labels/signs.
   Do NOT edit either kit; if you need a kit change, say so in your report.
4. Region inventory: `/home/user/neu-campus/research/regions/columbus.md`.

## You own (create/edit only these)
- `src/world/b/columbus/isec.js` (+ optional private helpers in `src/world/b/columbus/_isec/`)
- (do NOT build the pedestrian bridge — separate agent `isec-bridge`; just leave the bridge landing at ISEC's west side clear)
- `research/buildings/isec/**` (references, spec, compare images)
- you may append lines for your sources to `research/ATTRIBUTION.md` (append only; never rewrite others' lines)

## Item
- OSM: `w604056696` (whole footprint, name "Interdisciplinary Science & Engineering Complex", OSM h 23.1) and
  `w694280336` (lab-block part, OSM h 30.3). `replaces = ['w604056696', 'w694280336']`.
- BPDA: `BOS-AI0MX-XI3VR-YVDWE` (lod 1.5, covers both). BPDA roof levels (m): ~28 & 30 (atrium/lab roofs), 32.5–33, 35–36.5,
  38–40 (lab block top / mechanical penthouse). OSM heights are underestimates — trust BPDA.
- POI inside: `Caffé Strega` (cafe, ≈(180,255), ground floor on the Columbus Ave side) — you may claim it
  (`export const claimsPois = ['Caffé Strega']`) and give it a small glazed café frontage + sign.
- Architect: Payette, 2017. Two parts, as seen in the Mapillary refs already downloaded to
  `research/buildings/isec/mapillary/` (mapillary.json has facade list + game poses):
  * **Curved atrium** (west/south-west, the rounded "drum" facing Snell/Ruggles & the bridge): full-height curved glass
    behind a fine screen of dark charcoal vertical aluminium fins/mesh that follows the curve; the top edge rolls over in a
    rounded shoulder (the screen curves inward to the roof); horizontal floor-slab lines read through the screen. Interior:
    wood ceilings, white stair/slab edges visible through glass.
  * **Lab block** (east/north-east, toward Columbus Garage & Columbus Ave): faceted mid-grey perforated metal panel skin
    (panel joints vertical ~1.5 m, slightly folded planes), thin bright aluminium horizontal bands every floor (~4.5 m),
    **slanted ribbon windows** (blue glass strips that taper/slope across the NE facade — see f7), a large
    **rounded-corner glazed cut-out** on the SE (Columbus Ave) facade (f6: 2-storey glazed panel with a soft rounded
    aluminium frame, white frit panels at ground floor).
  * Ground floor: glazed entrances (main entry from the Columbus Ave plaza on the south and from the bridge/Ruggles side
    on the west), landscaped plaza with granite benches, bike racks.
- Round-1 version for reference only: `src/world/campusSouth/isec.js` (`buildISEC`) — too generic; do better.
- Good comparison poses: Mapillary `f3_0_2456770231798050` (south-west, atrium), `f6_0_4752248721670961` (SE lab block +
  rounded cut-out), `f7_0_912285621852033` (NE lab block with slanted ribbons), `f2_0_…` (atrium from SW).

## Process
1. **References** (never Google Street View / Google imagery):
   - Mapillary (CC-BY-SA; the proxy injects the token — no auth header):
     `python3 -I .claude/skills/photo-to-model/scripts/fetch_mapillary.py --building w604056696 --slug isec --per 2`
     (relax with `--max-dist 120 --max-oblique 75 --no-los` for facades that get nothing; `--facades` lists them).
     (ISEC refs are already downloaded: `research/buildings/isec/mapillary/` — 12 images, 11 facades. Fetch more only if needed.)
   - Wikimedia Commons (descriptive UA is built in; back off on 429):
     `python3 -I .claude/skills/photo-to-model/scripts/fetch_refs.py --slug isec --cat "<category>"` or `--files "File:…"`.
     Try `--cats "Category:Interdisciplinary Science and Engineering Complex"` / `"Category:Northeastern University"`.
   - Aerial (BPDA 2023 ortho, public domain; Esri `--esri` reference only):
     `python3 -I .claude/skills/photo-to-model/scripts/aerial.py --building w604056696 --pad 25 --res 0.2 --osm --bpda --out research/buildings/isec/aerial.jpg`
   - Look at images efficiently: contact sheet `python3 -I research/regions/columbus-tools/sheet.py /tmp/<x>.jpg 3 640 <imgs…>` then Read it.
2. **Measure → spec**: BPDA massing `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w604056696 --obj --png`
   (true roof levels / setbacks / penthouses; also `node research/regions/columbus-tools/bpda_prof.mjs w604056696`).
   Rectify each facade (`rectify.py`), measure (`measure.py --floors N --bays M` — count floors/bays yourself on the photo),
   sample colours from sunlit views, note entrances, signage text/positions, canopies, fins, rooftop equipment. Write the
   facade-spec JSONs (SKILL.md schema) to `research/buildings/isec/facades/<facade>.json` plus a short
   `research/buildings/isec/spec.md` (per facade: length, bays × width, floors × height, materials+hex, openings, signs,
   and anything the spec schema can't express) before modelling.
3. **Model 1:1** in your module: every facade (incl. back/service sides), entrances with doors & canopies, signage with
   the real text, fins/louvers/mullions as geometry where they read from the street, parapets/cornices, rooftop
   mechanical equipment as seen in aerial. Ground floor sits at y = 0 (sidewalks are y = 0.15; plazas you build on top).
   - `export const meta = { name, zh, region: 'columbus', sources: ['mapillary:<id>', 'commons:File:…', 'bpda:BOS-AI0MX-XI3VR-YVDWE'] }`
   - `export const replaces = [...]` = ALL OSM ids listed below (then you must provide colliders for them:
     `ctx.colliders.addPolygon(poly, y0, y1)` etc.; walkable surfaces via `ctx.walkable` for anything > 0.3 m you can stand on).
   - Label: `label(ctx, { name, osmName, zh, poly, teleport: { x, z, yaw } })` with a Chinese name and a good street-level viewpoint.
   - Night: shared facade materials glow automatically; use `nightGlow(ctx, mat, gain)` for private ones; lit signs/lobbies via
     `emissiveWarm` / `emissiveCool` keys or your own emissive material driven by `ctx.time.onChange`.
4. **Verify** (CPU is shared by ~13 agents: 960×540 shots, minimal `--only`, few shots per iteration):
   ```bash
   node tools/build.mjs --out=.agent/isec --only=ground,buildings,isec
   node tools/shot.mjs --dir=.agent/isec /tmp/isec-1.png "x,y,z,yawDeg,pitchDeg" 15.5 960 540
   ```
   Read every screenshot. Check from street level (y = 1.7), an aerial oblique, and at night (hours 21).
   For perf, compare the printed `calls`/`tris` against a baseline build with `--only=ground,buildings` (same viewpoint).
5. **Compare images (required)**: for each main facade, a side-by-side reference vs game from the matching pose
   (Mapillary json `shot` field = game pose for the reprojected crop):
   `python3 -I .claude/skills/photo-to-model/scripts/compare.py --slug isec --img <mapillary jpg> --dir .agent/isec`
   (shoots the stored pose itself; for Commons photos use `--ref photo.jpg --game shot.png --out research/buildings/isec/compare-x.png`;
   `?cam=` / shot poses accept a 6th value = fov if you need to match a non-70° photo).
   At least 4 compare images. Iterate until proportions, bay/floor counts, colours, entrances and signage match.
6. **Attribution**: list every reference used in `meta.sources` and append lines to `research/ATTRIBUTION.md`
   (format as the existing Mapillary lines there).

## Budgets / rules
- ≤ 12 draw calls and ≤ 150k triangles for this item (merge per material: one mesh per material key; shared kit materials;
  textures ≤ 1024², prefer the kit's shared ones). Use InstancedMesh for many identical props.
- No runtime network, no image files: all textures procedural (canvas). No Google imagery, ever.
- Keep files syntactically valid whenever you stop. Don't touch core files, other agents' files, or the kit.
- `--only=ground,buildings,isec` stubs the legacy `campusSouth`/`greenline` modules, so you see only your own work.

## Acceptance criteria
- All OSM ids listed are in `replaces`; legacy version no longer visible; your version has colliders + label (zh + teleport).
- Height/massing within ±0.5 m of BPDA; floors and bays per facade match the photos; entrances/signage at the real positions.
- Compare images `research/buildings/isec/compare-*.png` show a faithful match; spec.md written.
- Within budget; no console errors from your module.

## Final report (your last message)
Files written; per-facade summary of what was modelled; compare image paths; draw calls / tris; open issues
(things you could not verify, e.g. facades without imagery); kit/core requests.
