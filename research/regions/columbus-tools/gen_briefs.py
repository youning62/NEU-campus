#!/usr/bin/env python3
# Generates research/dispatch/columbus/<slug>.md briefs (columbus region lead).
import os, sys
ROOT = '/home/user/neu-campus'
OUT = os.path.join(ROOT, 'research/dispatch/columbus')

COMMON_HEAD = """# Brief: `{slug}` — {title}  (region `columbus`, 1:1 rebuild round 2)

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
5. **BLENDER (mandatory since 2026-12-18):** `research/dispatch/BLENDER_SWITCH.md` and `.claude/skills/blender-model/SKILL.md`.
   ALL geometry is modelled headless in Blender: `assets/blender/{adir}/{slug}.blend` (create it if missing, real-world
   coords X = east, Y = north = −game z, Z = up) → export `assets/glb/{adir}/{slug}.glb` with `tools/blender/blend2glb.py`.
   The JS module (`src/world/…/{slug}.js`) keeps only meta, `replaces`/`claimsPois`/`hidesRoads`, colliders, walkables,
   labels, doors/night hooks. Where this brief says "model in your module", read "model in the .blend". Never use the live
   Blender on port 9876. Keep bpy scripts in `.agent/{slug}/`. GLB ≲ 3 MB; ≤ {dc} materials (= draw calls).

## You own (create/edit only these)
{owns}
- `assets/blender/{adir}/{slug}.blend`, `assets/glb/{adir}/{slug}.glb`
- `research/buildings/{slug}/**` (references, spec, compare images)
- you may append lines for your sources to `research/ATTRIBUTION.md` (append only; never rewrite others' lines)

## Item
{item}

## Process
1. **References** (never Google Street View / Google imagery):
   - Mapillary (CC-BY-SA; the proxy injects the token — no auth header):
     `python3 -I .claude/skills/photo-to-model/scripts/fetch_mapillary.py --building {mly} --slug {slug} --per 2`
     (relax with `--max-dist 120 --max-oblique 75 --no-los` for facades that get nothing; `--facades` lists them).{mly_note}
   - Wikimedia Commons (descriptive UA is built in; back off on 429):
     `python3 -I .claude/skills/photo-to-model/scripts/fetch_refs.py --slug {slug} --cat "<category>"` or `--files "File:…"`.{commons}
   - Aerial (BPDA 2023 ortho, public domain; Esri `--esri` reference only):
     `python3 -I .claude/skills/photo-to-model/scripts/aerial.py --building {mly} --pad 25 --res 0.2 --osm --bpda --out research/buildings/{slug}/aerial.jpg`
   - Look at images efficiently: contact sheet `python3 -I research/regions/columbus-tools/sheet.py /tmp/<x>.jpg 3 640 <imgs…>` then Read it.
2. **Measure → spec**: BPDA massing `python3 -I .claude/skills/photo-to-model/scripts/bpda_info.py {mly} --obj --png`
   (true roof levels / setbacks / penthouses; also `node research/regions/columbus-tools/bpda_prof.mjs {bpda_q}`).
   Rectify each facade (`rectify.py`), measure (`measure.py --floors N --bays M` — count floors/bays yourself on the photo),
   sample colours from sunlit views, note entrances, signage text/positions, canopies, fins, rooftop equipment. Write the
   facade-spec JSONs (SKILL.md schema) to `research/buildings/{slug}/facades/<facade>.json` plus a short
   `research/buildings/{slug}/spec.md` (per facade: length, bays × width, floors × height, materials+hex, openings, signs,
   and anything the spec schema can't express) before modelling.
3. **Model 1:1** in your module: every facade (incl. back/service sides), entrances with doors & canopies, signage with
   the real text, fins/louvers/mullions as geometry where they read from the street, parapets/cornices, rooftop
   mechanical equipment as seen in aerial. Ground floor sits at y = 0 (sidewalks are y = 0.15; plazas you build on top).
   - `export const meta = {{ name, zh, region: 'columbus', sources: ['mapillary:<id>', 'commons:File:…', 'bpda:{bpda_id}'] }}`
   - `export const replaces = [...]` = ALL OSM ids listed below (then you must provide colliders for them:
     `ctx.colliders.addPolygon(poly, y0, y1)` etc.; walkable surfaces via `ctx.walkable` for anything > 0.3 m you can stand on).
   - Label: `label(ctx, {{ name, osmName, zh, poly, teleport: {{ x, z, yaw }} }})` with a Chinese name and a good street-level viewpoint.
   - Night: shared facade materials glow automatically; use `nightGlow(ctx, mat, gain)` for private ones; lit signs/lobbies via
     `emissiveWarm` / `emissiveCool` keys or your own emissive material driven by `ctx.time.onChange`.
4. **Verify** (CPU is shared by ~13 agents: 960×540 shots, minimal `--only`, few shots per iteration):
   ```bash
   node tools/build.mjs --out=.agent/{slug} --only=ground,buildings,{only}
   node tools/shot.mjs --dir=.agent/{slug} /tmp/{slug}-1.png "x,y,z,yawDeg,pitchDeg" 15.5 960 540
   ```
   Read every screenshot. Check from street level (y = 1.7), an aerial oblique, and at night (hours 21).
   For perf, compare the printed `calls`/`tris` against a baseline build with `--only=ground,buildings` (same viewpoint).
5. **Compare images (required)**: for each main facade, a side-by-side reference vs game from the matching pose
   (Mapillary json `shot` field = game pose for the reprojected crop):
   `python3 -I .claude/skills/photo-to-model/scripts/compare.py --slug {slug} --img <mapillary jpg> --dir .agent/{slug}`
   (shoots the stored pose itself; for Commons photos use `--ref photo.jpg --game shot.png --out research/buildings/{slug}/compare-x.png`;
   `?cam=` / shot poses accept a 6th value = fov if you need to match a non-70° photo).
   At least {ncmp} compare images. Iterate until proportions, bay/floor counts, colours, entrances and signage match.
6. **Attribution**: list every reference used in `meta.sources` and append lines to `research/ATTRIBUTION.md`
   (format as the existing Mapillary lines there).

## Budgets / rules
- ≤ {dc} draw calls and ≤ {tris} triangles for this item (merge per material: one mesh per material key; shared kit materials;
  textures ≤ 1024², prefer the kit's shared ones). Use InstancedMesh for many identical props.
- No runtime network, no image files: all textures procedural (canvas). No Google imagery, ever.
- Keep files syntactically valid whenever you stop. Don't touch core files, other agents' files, or the kit.
- `--only=ground,buildings,{only}` stubs the legacy `campusSouth`/`greenline` modules, so you see only your own work.

## Acceptance criteria
- All OSM ids listed are in `replaces`; legacy version no longer visible; your version has colliders + label (zh + teleport).
- Height/massing within ±0.5 m of BPDA; floors and bays per facade match the photos; entrances/signage at the real positions.
- Compare images `research/buildings/{slug}/compare-*.png` show a faithful match; spec.md written.
- Within budget; no console errors from your module.

## Final report (your last message)
Files written; per-facade summary of what was modelled; compare image paths; draw calls / tris; open issues
(things you could not verify, e.g. facades without imagery); kit/core requests.
"""

ITEMS = []
def item(slug, title, owns, body, mly, bpda_q, bpda_id, only=None, dc=12, tris='60k', ncmp=3, commons='', mly_note=''):
    ITEMS.append(dict(slug=slug, title=title, owns=owns, item=body, mly=mly, bpda_q=bpda_q, bpda_id=bpda_id, only=only or slug,
                      dc=dc, tris=tris, ncmp=ncmp, commons=commons, mly_note=mly_note,
                      adir='shopblocks' if 'src/world/shopblocks/' in owns else 'columbus'))

B = lambda slug: f'- `src/world/b/columbus/{slug}.js` (+ optional private helpers in `src/world/b/columbus/_{slug}/`)'
S = lambda slug: f'- `src/world/shopblocks/{slug}.js` (+ optional private helpers in `src/world/shopblocks/_{slug}/`)'

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'brief_items.py')).read())

os.makedirs(OUT, exist_ok=True)
want = sys.argv[1:]
for it in ITEMS:
    if want and it['slug'] not in want: continue
    p = os.path.join(OUT, it['slug'] + '.md')
    open(p, 'w').write(COMMON_HEAD.format(**it))
    print('wrote', p)
