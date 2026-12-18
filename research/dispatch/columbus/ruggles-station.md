# Brief: `ruggles-station` — Ruggles Station (MBTA Orange Line / commuter rail / busway) — headhouse + busway canopy  (region `columbus`, 1:1 rebuild round 2)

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
- `src/world/b/columbus/ruggles-station.js` (+ optional private helpers in `src/world/b/columbus/_ruggles-station/`)
- `research/buildings/ruggles-station/**` (references, spec, compare images)
- you may append lines for your sources to `research/ATTRIBUTION.md` (append only; never rewrite others' lines)

## Item
- OSM: `w29803203` "Ruggles" (train_station building, 8.7) and `r20296998` (train_station). `replaces = ['w29803203', 'r20296998']`.
  Currently built by the round-1 `greenline` module (`src/world/greenline/headhouses.js`, `stations.js`) — read-only reference.
  **Keep the Orange Line / commuter rail trench, tracks, platforms below grade and the trains to the greenline module**:
  build only the headhouse, concourse, busway canopies, stairs/escalator enclosures, entrances on Columbus Ave and Tremont/
  Ruggles St side, signage ("Ruggles" MBTA T logo, Orange Line / Commuter Rail), and the bus platforms A/B (OSM rails `platform`
  "Ruggles - Bus - Platform A/B").
- BPDA: `BOS-FACTE-YMDA6-9VYSX` (bbox x −95..83, z 264..441): roof levels 2 (low canopies), 5.5–9.5 (busway canopy /
  concourse roofs, the big ~8–9 m long-span canopy), 13.5–14.5 (headhouse high roof). Also the small `BOS-WUIWB-2TSEX-AHKF6` (2.5 m).
- POIs to claim (inside the station): `Dunkin'` (−2,366), `Ruggles Pizza & Cafe` (13,340), `Bank of America` ATMs
  (`Bank of America@-5,332`, `Bank of America@-18,342`). Bus shelter `w1486700520` (36,335) can be added to replaces if you model it.
- Real (1987, Stull & Lee): long-span barrel/steel-truss canopies over the busway, brick and green-painted steel, glass,
  clock tower/headhouse element. Verify clearance with the greenline module: build with `--only=ground,buildings,greenline,ruggles-station`.

## Process
1. **References** (never Google Street View / Google imagery):
   - Mapillary (CC-BY-SA; the proxy injects the token — no auth header):
     `python3 -I .claude/skills/photo-to-model/scripts/fetch_mapillary.py --building w29803203 --slug ruggles-station --per 2`
     (relax with `--max-dist 120 --max-oblique 75 --no-los` for facades that get nothing; `--facades` lists them).
   - Wikimedia Commons (descriptive UA is built in; back off on 429):
     `python3 -I .claude/skills/photo-to-model/scripts/fetch_refs.py --slug ruggles-station --cat "<category>"` or `--files "File:…"`.
   - Aerial (BPDA 2023 ortho, public domain; Esri `--esri` reference only):
     `python3 -I .claude/skills/photo-to-model/scripts/aerial.py --building w29803203 --pad 25 --res 0.2 --osm --bpda --out research/buildings/ruggles-station/aerial.jpg`
   - Look at images efficiently: contact sheet `python3 -I research/regions/columbus-tools/sheet.py /tmp/<x>.jpg 3 640 <imgs…>` then Read it.
2. **Measure → spec**: BPDA massing `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w29803203 --obj --png`
   (true roof levels / setbacks / penthouses; also `node research/regions/columbus-tools/bpda_prof.mjs w29803203`).
   Rectify each facade (`rectify.py`), measure (`measure.py --floors N --bays M` — count floors/bays yourself on the photo),
   sample colours from sunlit views, note entrances, signage text/positions, canopies, fins, rooftop equipment. Write the
   facade-spec JSONs (SKILL.md schema) to `research/buildings/ruggles-station/facades/<facade>.json` plus a short
   `research/buildings/ruggles-station/spec.md` (per facade: length, bays × width, floors × height, materials+hex, openings, signs,
   and anything the spec schema can't express) before modelling.
3. **Model 1:1** in your module: every facade (incl. back/service sides), entrances with doors & canopies, signage with
   the real text, fins/louvers/mullions as geometry where they read from the street, parapets/cornices, rooftop
   mechanical equipment as seen in aerial. Ground floor sits at y = 0 (sidewalks are y = 0.15; plazas you build on top).
   - `export const meta = { name, zh, region: 'columbus', sources: ['mapillary:<id>', 'commons:File:…', 'bpda:BOS-FACTE-YMDA6-9VYSX'] }`
   - `export const replaces = [...]` = ALL OSM ids listed below (then you must provide colliders for them:
     `ctx.colliders.addPolygon(poly, y0, y1)` etc.; walkable surfaces via `ctx.walkable` for anything > 0.3 m you can stand on).
   - Label: `label(ctx, { name, osmName, zh, poly, teleport: { x, z, yaw } })` with a Chinese name and a good street-level viewpoint.
   - Night: shared facade materials glow automatically; use `nightGlow(ctx, mat, gain)` for private ones; lit signs/lobbies via
     `emissiveWarm` / `emissiveCool` keys or your own emissive material driven by `ctx.time.onChange`.
4. **Verify** (CPU is shared by ~13 agents: 960×540 shots, minimal `--only`, few shots per iteration):
   ```bash
   node tools/build.mjs --out=.agent/ruggles-station --only=ground,buildings,greenline,ruggles-station
   node tools/shot.mjs --dir=.agent/ruggles-station /tmp/ruggles-station-1.png "x,y,z,yawDeg,pitchDeg" 15.5 960 540
   ```
   Read every screenshot. Check from street level (y = 1.7), an aerial oblique, and at night (hours 21).
   For perf, compare the printed `calls`/`tris` against a baseline build with `--only=ground,buildings` (same viewpoint).
5. **Compare images (required)**: for each main facade, a side-by-side reference vs game from the matching pose
   (Mapillary json `shot` field = game pose for the reprojected crop):
   `python3 -I .claude/skills/photo-to-model/scripts/compare.py --slug ruggles-station --img <mapillary jpg> --dir .agent/ruggles-station`
   (shoots the stored pose itself; for Commons photos use `--ref photo.jpg --game shot.png --out research/buildings/ruggles-station/compare-x.png`;
   `?cam=` / shot poses accept a 6th value = fov if you need to match a non-70° photo).
   At least 3 compare images. Iterate until proportions, bay/floor counts, colours, entrances and signage match.
6. **Attribution**: list every reference used in `meta.sources` and append lines to `research/ATTRIBUTION.md`
   (format as the existing Mapillary lines there).

## Budgets / rules
- ≤ 12 draw calls and ≤ 60k triangles for this item (merge per material: one mesh per material key; shared kit materials;
  textures ≤ 1024², prefer the kit's shared ones). Use InstancedMesh for many identical props.
- No runtime network, no image files: all textures procedural (canvas). No Google imagery, ever.
- Keep files syntactically valid whenever you stop. Don't touch core files, other agents' files, or the kit.
- `--only=ground,buildings,greenline,ruggles-station` stubs the legacy `campusSouth`/`greenline` modules, so you see only your own work.

## Acceptance criteria
- All OSM ids listed are in `replaces`; legacy version no longer visible; your version has colliders + label (zh + teleport).
- Height/massing within ±0.5 m of BPDA; floors and bays per facade match the photos; entrances/signage at the real positions.
- Compare images `research/buildings/ruggles-station/compare-*.png` show a faithful match; spec.md written.
- Within budget; no console errors from your module.

## Final report (your last message)
Files written; per-facade summary of what was modelled; compare image paths; draw calls / tris; open issues
(things you could not verify, e.g. facades without imagery); kit/core requests.
