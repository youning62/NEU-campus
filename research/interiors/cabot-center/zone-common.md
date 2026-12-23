# Cabot Center interior: common rules for every zone specialist (round 1 = floor 1)

Lead and reviewer: **Cabot lead**. Read this file first, then your own `zone-<name>.md`, then `brief.md` §1–4 and §7.
Your questions go at the **top** of `research/interiors/cabot-center/<zone>-notes.md` (you own that file); the lead answers
there. Verdicts come in `review-<zone>.md` (lead-owned): **ACCEPT** or a numbered fix list.
When you are done, write `READY FOR REVIEW` at the top of your notes with the shot paths.

## The no-guessing rule (user's instruction, strict)
Every position you model needs a source: plan.json (`src`/`conf`), the exterior module, or a photo listed in brief.md §1.2
(write which photo and how you measured). **Nothing is placed by taste.** If something is unknown it stays out (or plain
and minimal where the brief explicitly allows a placeholder) and goes into your notes under "ASK" so the lead can add it to
brief.md §7 (待问用户). Never hard-code a position that contradicts plan.json; ask the lead to change plan.json.
The EAP maps are **schematic**: use them for order/adjacency only, never scale coordinates off them.

## Zones
| zone | prefix | owns |
|---|---|---|
| shell | `S_` | floors + WALK_ of the Cage (0.15) and the annex (l1 0.79), all inner skins of exterior walls (glazing inner skin + bronze frames, brick base, SE solid wall, annex walls), ceilings of the annex, entrance door group + vestibule, front desk (only if Q1 answered), closed NE steel doors, the SE Cage-door opening (position from the lead) |
| cage | `C_` | everything inside the Cage above its floor slab: track surface + lines, turf infield, lattice columns, roof trusses/purlins/deck, nets, batting cages, L-screens, wall pads, high-bay lights |
| circulation | `V_` | annex stairs (F1 → F2 stub landing + closed door), the lobby → Cage level change (steps/ramp, only once the lead gives the position), hallway stub toward Barletta with closed doors |
| fixtures | `X_` | signage (lettering only from photos/EAP), EXIT signs, AED cabinets (EAP list), banners, lobby furniture (only if photographed), light fixtures outside the Cage; colour check of the palette |

## Where things are
| What | Path | Owner |
|---|---|---|
| Plan (frame, levels, lines, rooms, doors, not_found) | `research/interiors/cabot-center/plan.json` | lead, **generated** by `plan.py` (read only) |
| Georeference + plan access + Blender helpers | `assets/blender/interiors/cabot-center/georef.py` | lead (read only) |
| Shared modelling helpers (slab with holes, glazing, guard, stair_run, walk_rect, col_seg, floor_poly, selftest) | `assets/blender/interiors/cabot-center/kit.py` | lead (read only) |
| Palette (20 materials = the full budget) | `assets/blender/interiors/cabot-center/materials.py` | lead (read only) |
| Main generator / exporter | `assets/blender/interiors/cabot-center.py` | lead (read only) |
| Your zone | `assets/blender/interiors/cabot-center/zone_<name>.py` | **you, only this file** |
| Your notes / questions / shots | `research/interiors/cabot-center/<zone>-notes.md`, `research/interiors/cabot-center/<zone>-*.png` (only shots WITHOUT © reference photos in them) | you |
| Reference photos / EAP PNGs / Street View crops | `research/raw/interiors/cabot-center/**` (git-ignored, ©, NEVER commit or copy into committed paths) | lead |
| Runtime module (1 door so far) | `src/world/interiors/cabot-center.js` | lead |
| Exterior (anchor, never edit) | `src/world/b/westvillage/cabot-center.js`, `research/buildings/cabot-center/spec.md`, baked `assets/glb/westvillage/cabot-center.glb` | lane A |
| Bkit (naming COL_/WALK_/STAIR_) | `research/interiors/tools/bkit.py` | coordinator |
| Scratch | `.agent/cabot-<zone>/` | you |

## Coordinates and levels
- Plan (u, v), metres: origin = hall corner N world (-38.2, -9.1); **+u along Huntington Ave toward Forsyth St**,
  **+v along the quad face into the block (toward Barletta)**. `G.W(u, v)` → world (x, z); `G.UV(x, z)` back.
  The frame is **left-handed in plan view**: use `G.useg(..., side)` / `G.ubox_dir(..., rise)` / `G.rot_of(du, dv)`;
  never compute rotations by hand.
- Lines (`G.L(name)`): `hall_foot`, `hall_ui` (inner skin line of the hall, inset 0.3), `annex_foot`, `annex_notch`,
  `annex_notch_ui`. Rooms: `G.room('cage')`, `G.room('annex_l1')`. Doors: `G.door('quad_main')` etc.
- Levels (`G.Y(name)`): grade 0.15 · **cage 0.15** · **l1 0.79** · annex_roof 7.8 · `l2` is unknown (`G.Y('l2')` raises).
  Exterior: hall eave 11.4, ridge 12.9 (ridge parallel to Huntington at v ≈ 26), brick base: NE face 0–3.3 m, Huntington
  face 0–4.8 m, Forsyth face 0–4.8 m (white-painted), SE face solid to the eave.
- Shot yaw (degrees) of plan directions: **+u 119.7, +v 209.5, −u 299.7, −v 29.5**. Shot y = player FEET
  (eye +1.68); above y 3 the camera is in fly mode.
- Lookup: `python3 -I -c "import sys;sys.path.insert(0,'assets/blender/interiors/cabot-center');import georef as G;print(G.W(10,20))"`

## Engine facts (important)
- The exterior is **single-sided** and baked: from inside, its glass and walls are invisible (back faces culled). Every
  exterior wall needs an inner skin on `hall_ui` / `annex_notch_ui` (shell owns these). Terrain under the footprint is
  ground at y 0: every visible floor needs a slab.
- **Lane-A collider (request filed):** the exterior currently adds a solid polygon collider over the whole hall (0..12.9)
  and the annex (0..7.8). Until lane A replaces them, in-game walk tests inside are impossible; test with
  `--q=noglb` + your own WALK_/COL_ helpers in scratch builds and say so in your notes.
- Player radius 0.35 m, auto step-up ≤ 0.55 m. Helpers: `COL_<PREFIX>_…` (oriented bbox: `K.col_seg` / `G.useg`),
  `WALK_<PREFIX>_…` (rectangles only: `K.walk_rect`), `STAIR_<PREFIX>_…` (ramp along local +X: `K.stair_run` / `G.ubox_dir`).

## Zone contract
```python
# assets/blender/interiors/cabot-center/zone_<name>.py
def build(bk, G, M, K):
    ...  # bk = bkit, G = georef, M = materials dict (M['track'], ...), K = kit
```
- Every object name starts with your prefix. Materials: only `M[...]` (20 keys, see materials.py evidence column).
  Repeated items (seats, lights, net panels, columns) = linked duplicates (`o2 = o.copy(); bpy.context.collection.objects.link(o2)`).
- Flat colours, no textures, no image files.

## Running (memory is small: one heavy process at a time)
- Blender always through the queue: `flock /tmp/neu-blender.lock python3 -I assets/blender/interiors/cabot-center.py <zone> --out=.agent/cabot-<zone>/glb`
  (a partial run without `--out` is refused; only the lead/coordinator runs the full shared export).
- Self test of the shared scripts: `flock /tmp/neu-blender.lock python3 -I assets/blender/interiors/cabot-center.py --selftest`.
- Game shots: build `node tools/build.mjs --out=.agent/cabot-<zone> --only=ground,buildings,cabot-center` and
  `SHOT_SLOTS=1 node tools/shot.mjs <png> "x,y,z,yawDeg,pitchDeg" 14 960 540 --dir=.agent/cabot-<zone> [--q=noglb]`.
  To see your scratch GLB in the game, the coordinator/lead embeds it; until then review with Blender renders/top-down
  sections of your scratch .blend (state which in the notes).

## Acceptance (all zones)
1. Every element traceable: a table in your notes "element → source (plan.json id / photo id + method)".
2. Compare shots against the listed photos (same viewpoint, ±10° yaw) kept under `research/raw/…` if they show © photos.
3. Plan overlay: top-down section of your zone over `hall_foot`/`annex_foot` (no geometry outside the footprint, no
   z-fighting with the exterior: inner skins ≥ 0.25 m inside the facade).
4. Walk test (scratch, helpers only) where your zone has floors/stairs: no trapped spots, step-ups ≤ 0.55 m.
5. Budget: your tris cap (zone brief), only palette materials, no per-object materials.
