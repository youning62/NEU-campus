# Brief: `columbus-cunard-rowhouses` — NEU rowhouse residences: Columbus Ave 764–778, Cunard St 31–41, 10 Coventry St  (region `columbus`, 1:1 rebuild round 2)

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
- `src/world/b/columbus/columbus-cunard-rowhouses.js` (+ optional private helpers in `src/world/b/columbus/_columbus-cunard-rowhouses/`)
- `research/buildings/columbus-cunard-rowhouses/**` (references, spec, compare images)
- you may append lines for your sources to `research/ATTRIBUTION.md` (append only; never rewrite others' lines)

## Item
- OSM (all `building=dormitory`): `w405512608` (Columbus 764;768), `w405512616` (772), `w29650876` (774), `w405512613` (776;778),
  `w405512615` (Cunard 41), `w405512611` (39), `w405512610` (37), `w405512609` (35), `w405512614` (33), `w405512612` (31),
  `w181011202` (10 Coventry St). replaces = all of them.
- BPDA: `BOS-N2E3F-DUSNG-T12G6` (774 Columbus, 18.2 m), `BOS-ZWTUI-579IF-ZNYLJ` (10 Coventry, 24.9 m), plus models listed
  by `bpda_prof.mjs` for each id (some rowhouses are only in BPDA as part of larger models — check per id).
- 19th-c. South End bow-front brick/brownstone rowhouses (4–5 storeys, mansard or flat roofs, stoops) used as NEU housing.
  Use the kit's `brickRow` / `brownstone` styles or better private textures; model bow fronts, stoops, cornices, mansards,
  per-house colour variation exactly as photographed.
- HEIGHTS: OSM says 12 m (est) — WRONG. BPDA (`BOS-EI3Z3…` slice / per-id `bpda_info.py`) gives ≈17–17.5 m for the Cunard
  rowhouses; use BPDA per house. Neighbour 780 Columbus (r15644103, done) sits at the Columbus/Cunard corner — match its
  party walls; see `research/buildings/columbus-780/compare-f1-cunard-1820791735786569.png` for a view down Cunard St.

## Process
1. **References** (never Google Street View / Google imagery):
   - Mapillary (CC-BY-SA; the proxy injects the token — no auth header):
     `python3 -I .claude/skills/photo-to-model/scripts/fetch_mapillary.py --building w405512608 --slug columbus-cunard-rowhouses --per 2`
     (relax with `--max-dist 120 --max-oblique 75 --no-los` for facades that get nothing; `--facades` lists them).
   - Wikimedia Commons (descriptive UA is built in; back off on 429):
     `python3 -I .claude/skills/photo-to-model/scripts/fetch_refs.py --slug columbus-cunard-rowhouses --cat "<category>"` or `--files "File:…"`.
   - Aerial (BPDA 2023 ortho, public domain; Esri `--esri` reference only):
     `python3 -I .claude/skills/photo-to-model/scripts/aerial.py --building w405512608 --pad 25 --res 0.2 --osm --bpda --out research/buildings/columbus-cunard-rowhouses/aerial.jpg`
   - Look at images efficiently: contact sheet `python3 -I research/regions/columbus-tools/sheet.py /tmp/<x>.jpg 3 640 <imgs…>` then Read it.
2. **Measure → spec**: BPDA massing `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py w405512608 --obj --png`
   (true roof levels / setbacks / penthouses; also `node research/regions/columbus-tools/bpda_prof.mjs w405512608 w405512616 w29650876 w405512613 w181011202 w405512615`).
   Rectify each facade (`rectify.py`), measure (`measure.py --floors N --bays M` — count floors/bays yourself on the photo),
   sample colours from sunlit views, note entrances, signage text/positions, canopies, fins, rooftop equipment. Write the
   facade-spec JSONs (SKILL.md schema) to `research/buildings/columbus-cunard-rowhouses/facades/<facade>.json` plus a short
   `research/buildings/columbus-cunard-rowhouses/spec.md` (per facade: length, bays × width, floors × height, materials+hex, openings, signs,
   and anything the spec schema can't express) before modelling.
3. **Model 1:1** in your module: every facade (incl. back/service sides), entrances with doors & canopies, signage with
   the real text, fins/louvers/mullions as geometry where they read from the street, parapets/cornices, rooftop
   mechanical equipment as seen in aerial. Ground floor sits at y = 0 (sidewalks are y = 0.15; plazas you build on top).
   - `export const meta = { name, zh, region: 'columbus', sources: ['mapillary:<id>', 'commons:File:…', 'bpda:see bpda_prof.mjs per id'] }`
   - `export const replaces = [...]` = ALL OSM ids listed below (then you must provide colliders for them:
     `ctx.colliders.addPolygon(poly, y0, y1)` etc.; walkable surfaces via `ctx.walkable` for anything > 0.3 m you can stand on).
   - Label: `label(ctx, { name, osmName, zh, poly, teleport: { x, z, yaw } })` with a Chinese name and a good street-level viewpoint.
   - Night: shared facade materials glow automatically; use `nightGlow(ctx, mat, gain)` for private ones; lit signs/lobbies via
     `emissiveWarm` / `emissiveCool` keys or your own emissive material driven by `ctx.time.onChange`.
4. **Verify** (CPU is shared by ~13 agents: 960×540 shots, minimal `--only`, few shots per iteration):
   ```bash
   node tools/build.mjs --out=.agent/columbus-cunard-rowhouses --only=ground,buildings,columbus-cunard-rowhouses
   node tools/shot.mjs --dir=.agent/columbus-cunard-rowhouses /tmp/columbus-cunard-rowhouses-1.png "x,y,z,yawDeg,pitchDeg" 15.5 960 540
   ```
   Read every screenshot. Check from street level (y = 1.7), an aerial oblique, and at night (hours 21).
   For perf, compare the printed `calls`/`tris` against a baseline build with `--only=ground,buildings` (same viewpoint).
5. **Compare images (required)**: for each main facade, a side-by-side reference vs game from the matching pose
   (Mapillary json `shot` field = game pose for the reprojected crop):
   `python3 -I .claude/skills/photo-to-model/scripts/compare.py --slug columbus-cunard-rowhouses --img <mapillary jpg> --dir .agent/columbus-cunard-rowhouses`
   (shoots the stored pose itself; for Commons photos use `--ref photo.jpg --game shot.png --out research/buildings/columbus-cunard-rowhouses/compare-x.png`;
   `?cam=` / shot poses accept a 6th value = fov if you need to match a non-70° photo).
   At least 3 compare images. Iterate until proportions, bay/floor counts, colours, entrances and signage match.
6. **Attribution**: list every reference used in `meta.sources` and append lines to `research/ATTRIBUTION.md`
   (format as the existing Mapillary lines there).

## Budgets / rules
- ≤ 12 draw calls and ≤ 60k triangles for this item (merge per material: one mesh per material key; shared kit materials;
  textures ≤ 1024², prefer the kit's shared ones). Use InstancedMesh for many identical props.
- No runtime network, no image files: all textures procedural (canvas). No Google imagery, ever.
- Keep files syntactically valid whenever you stop. Don't touch core files, other agents' files, or the kit.
- `--only=ground,buildings,columbus-cunard-rowhouses` stubs the legacy `campusSouth`/`greenline` modules, so you see only your own work.

## Acceptance criteria
- All OSM ids listed are in `replaces`; legacy version no longer visible; your version has colliders + label (zh + teleport).
- Height/massing within ±0.5 m of BPDA; floors and bays per facade match the photos; entrances/signage at the real positions.
- Compare images `research/buildings/columbus-cunard-rowhouses/compare-*.png` show a faithful match; spec.md written.
- Within budget; no console errors from your module.

## Final report (your last message)
Files written; per-facade summary of what was modelled; compare image paths; draw calls / tris; open issues
(things you could not verify, e.g. facades without imagery); kit/core requests.
