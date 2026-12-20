# NEU Boston Campus — 3D explorable game · HANDOFF

Read this file first. **Current lane A state and handoff: `LANE_A_HANDOFF.md`.** Any AI (Claude Code, Antigravity, anything else) that pulls this repo
should be able to continue the work at the same standard, from where it stopped.

## 1. Goal
An explorable 1:1 3D reproduction of Northeastern University's Boston campus, in the browser
(three.js r170). It covers every academic building, the Green Line (E branch, plus the Orange Line
at Ruggles), the shops on the surrounding streets, all street furniture, and the Boston skyline in
the distance. The standard is **1:1**: footprints, heights, facade rhythm, materials and colours
have to match reality, checked against reference photos with side-by-side compares.

## 2. Repo map
| Path | What |
|---|---|
| `ARCHITECTURE.md` | Engine architecture, the module contract, coordinates (origin 42.3398N 71.0892W, x=east, z=south, y=up, metres) |
| `src/world/b/<region>/<slug>.js` | One module per building (auto-registered in `_registry.js`) |
| `src/world/b/<region>/_kit/` | Region-shared materials and atlases (shared by agents of that region: edit with care) |
| `src/world/shopblocks/` | Shop block faces |
| `src/world/streetscape/` | Roads, markings, signals, signs, greenery, lamps, benches, fences, bus stops, GL track |
| `src/world/lib/` | `bpda.js` (BPDA 3D model loader), `facadeKit.js` |
| `research/dispatch/_tracker.md` | **The status of record**: every building/sub-task, owner, status |
| `research/dispatch/<region>/*.md` | Per-building briefs (`_common.md` = the region's shared rules) |
| `research/regions/<region>.md` | Region lead logs and lessons learned |
| `research/buildings/<slug>/` | spec.md, BPDA obj, game shots, compares |
| `research/streets.md`, `research/streets/` | Street facts and MBTA data |
| `research/ATTRIBUTION.md` | Every external source used. **Append to it whenever you use one** |
| `.claude/skills/photo-to-model/` | The 2D→3D skill: fetch_mapillary.py, fetch_refs.py, aerial.py, compare.py, groundplan.py, bpda_info.py |
| `tools/` | build.mjs, shot.mjs (screenshots), check-overlaps.py, export-glb.mjs (game → GLB) |
| `assets/blender/<region>/<slug>.blend` | **Blender source of truth for geometry** (from 2026-12-18) |
| `assets/glb/<region>/<slug>.glb` | Game geometry exported from the .blend; swaps in for the module's JS meshes automatically |
| `tools/blender/` | setup.sh, start-blender-mcp.sh, glb2blend.py, blend2glb.py, bmcp.py |
| `.claude/skills/blender-model/` | **The Blender workflow, required for every modelling change** |
| `.mcp.json` | Registers the Blender MCP server (telemetry off) |

Not in git (re-create locally): `node_modules/` (`npm ci`), `dist/` (build), `.agent/` (scratch),
`research/raw/` (BPDA DXF/zip, re-downloadable from the BPDA 3D data portal),
`research/buildings/*/mapillary|refs/` (re-fetch with the skill scripts), and all Esri/aerial
imagery (reference only, not redistributable).

## 2b. Blender workflow (all 3D modelling, from 2026-12-18)
All modelling and geometry changes are done in **Blender**, not by hand-writing coordinates in JS.
Read `.claude/skills/blender-model/SKILL.md`. In short: `bash tools/blender/setup.sh` once; edit
`assets/blender/<region>/<slug>.blend` (headless bpy scripts for parallel agents, or Blender MCP for
interactive work); export with `tools/blender/blend2glb.py` to `assets/glb/<region>/<slug>.glb`; build;
compare. The JS module keeps colliders, labels, doors and POIs only.

## 3. Build and check
```
npm ci
node tools/build.mjs --out=.agent/main                       # full build
node tools/build.mjs --out=.agent/x --only=<slug>            # minimal build for one module
node tools/shot.mjs out.png "x,y,z,yawDeg,pitchDeg" [hours] 960 540 --dir=.agent/x
python3 tools/check-overlaps.py                              # must report 0 overlapping ids
node tools/build.mjs --single                                # final single-file game
```

## 4. Standards (non-negotiable)
1. **1:1.** Footprint from BPDA groundplan/OSM. Height from BPDA. Facade bay count, materials,
   colours and signage from photos.
2. **Review loop** for each building:
   1. Agent builds.
   2. Agent produces `compare-*.png` (reference | game | blend, 960×540 shots), a top-down compare
      over the aerial rect, and a night shot.
   3. Region lead reviews and returns ACCEPT or a numbered fix list.
   4. Repeat until accepted, then the tracker row becomes `ACCEPTED (rN)`.
3. Agents edit **only their own module and files**, and only append to ATTRIBUTION.md. Shared kits
   change only with the region lead's OK.
4. Never ship a module that throws. Keep builds minimal (`--only`) and screenshots at 960×540.
5. **Sources:**
   - **No Google** imagery or APIs (Street View, Maps, etc.): ToS.
   - Mapillary (CC-BY-SA) is fine for reference. The token lives in the environment's network
     secret and is never written to any file.
   - BPDA is public domain. Wikimedia needs its licence noted.
   - Esri and Northeastern Global News photos are **reference only**: never embedded in game
     assets, never committed.
6. **Never commit secrets** (API keys, tokens) or personal data.
7. Optional reference for roads, greenery, bridges and stairs: the NEU ArcGIS campus map
   https://experience.arcgis.com/experience/b24181de18b74d20a369865de2a44ef3/page/Boston-Campus?views=Layers
   Leads decide whether to use it. The stitched map must match the real campus.

## 5. Division of work
- Regions and their leads: core, north, east, fenway, columbus, westvillage, plus streetscape (7 sub-lanes).
- Every building has a brief in `research/dispatch/<region>/<slug>.md`; shops are grouped by block face.
- Status, queue and POLISH/LATER notes live in `research/dispatch/_tracker.md`.
- **Lanes between AIs (no overlap!):** see `research/dispatch/LANES.md`.

## 6. Handoff protocol (multiple AIs)
- `STATUS.md` holds the heartbeat: whoever is working updates `LAST_PUSH_UTC`, `MAIN_STATE` and
  what is in flight, on every push.
- **Push often:**
  - after every accepted building, at least every ~30 min of work, and always when quota or
    context is nearly used up;
  - `git pull --rebase` before each push;
  - commit only files in your lane.
- To claim a task, change its tracker row to `IN PROGRESS (<who>)` and push *before* starting work.
- Commit messages: `<lane>: <slug> <what>`, e.g. `core: snell-eng r2 fixes`.
