# Zone F4 notes (Snell Library 4th floor): F4 specialist

## STATUS: READY FOR REVIEW (r3), answering `review-f4.md` r2 (ring NOT YET)
- **Ring moved**: `plan_f4.json` `ring_lights[0].c` (430,225) -> **(425,210)** plan px = world (109.24,181.09) -> **(110.58,182.36)**: 1.75 m to the
  camera's right and 0.6 m forward (world +1.35 x, +1.27 z). The teal band, baffle cut-out and FU's `ring`-tagged lounge follow it.
- **Compare camera** moved by the same vector: FU r2 cam `104.83,13.40,182.00,298,-12,50` -> **`106.18,13.40,183.27,298,-12,50`**.
  Re-shot `research/raw/interiors/snell-library/compare-f4-floor1-ring.png` and `compare-fu-f4-ring.png`. FU's accepted arrangement holds:
  the full run reports `[fu] F4 ... dropped {} nudged 0`.
- **Why not the full 3 m**: (430,208) (2 m right) and (435,208) made FU nudge 1 item. A 3 m move to the right puts the ring disc (r 4.6) through the
  sawtooth wall, because the ring centre would be 4.0 m from the wall.
- **The "window wall within ~10 m at 20–35° left" criterion cannot be met at heading 298 for ANY ring position.** An exhaustive 2D search
  (ring moved ±30 m on a 1 m grid, camera kept at FU's offset, ring clear of pods and walls) found 0 solutions for headings 280–315.
  Facing ENE, the window wall on the left is the NE/NW side of the floor, 46–53 m away. The nearby windows (sawtooth) are on the RIGHT, as in the
  game shot. The criterion is met with the current ring at heading ~180–190 (window wall 9–10 m away at 20–35° left), but then the camera no longer
  looks along FU's lounge as in the photo. Scripts: `.agent/snell-library-f4/ringcheck.py`, `ringsearch.py`.
- The white volume at the left edge of the game half is ~2–4 m from the camera. F4 pods are ≥ 8.8 m away on every ray from 20° to 42° left, so
  that volume is FU furniture (the grey high-back pods), not an F4 partition.

## r2 (kept for history)
- **Fix 1, ring compare**: re-shot `research/raw/interiors/snell-library/compare-f4-floor1-ring.png` from FU's accepted r2 camera `104.83,13.40,182.00,298,-12,50`.
  Matching: the ring disc + LED ring cut by the top edge of the frame, the slat baffles around it, the teal band curving through the lounge, FU's banquette/tables
  in the same arrangement, the blue-grey carpet, white walls with punched windows behind. Still different: the white solid at the left edge is the side
  of pod 423/422 (its traced map position). In the photo that side shows the teal banquette and windows, so either the photo is taken more to the east or
  the ring position (a guess, plan 430,225) is ~2–3 m off. Also: no columns, and the ring has a flat glowing cap instead of the mirror dome.
- **Fix 2, pod compare**: re-shot `compare-f4-pod.png` (pod 467). `felt_mauve` is now a 2 cm lining on the INSIDE face of the back wall only, behind the TV.
  Side walls, dividers, the glass front and the pod exteriors stay `wall` (in r1 the whole back wall was one material, so the felt also showed
  outside). The TV sits 0.1 m proud of the wall, in front of the felt. One TV per room.
- Wings exclusion is kept as accepted. `baffle` is dropped (`core` stays). Full main-script run is clean (F4 18.3k tris, FULL GLB 2228 KiB), the build is clean, and the shots have no page errors.

## REQUESTS to the lead (r1; answered in review-f4.md)
1. **Wings vs the F4 map (decision needed, see §2).** The F4 map covers the NE, NW and SW wings, but the exterior wings top out at 16.0 / 15.8 / 15.6 m.
   Their roof decks are at 15.1 / 14.9 / 14.7, only 1.3–1.7 m above the F4 floor (13.4). The brief's cap ("≤ 0.5 m below parapet − 0.9") would give
   ceilings of 14.6 / 14.4 / 14.2, which is 0.8–1.2 m of headroom and not a room. So F4 **excludes the wings**. The usable area is `G.envelope('F4')` minus
   (wings ⊕ INSET), with a solid perimeter wall on the MAIN party lines. This loses: the NE-wing strip (plan x 17–80, ≈7 m of open floor), the NW-wing strip
   (plan y ≈680–733, x 152–420, open floor), and the east ≈⅓ of Silent Study 490 (plan x 683–754). Either the exterior wings are too low (lane A) or
   the map is schematic there. If lane A raises the wings to MAIN height, change one line in `zone_f4.py` (`wings = ...`) and everything else follows.
2. ~~`felt_mauve`~~: DONE by the lead (r2 uses it).
3. ~~`baffle`~~: declined, `core` kept.
4. Structural columns: photo 4th-Floor-1 shows square slate columns, but no map shows the grid, so none are modelled. If you get a grid, F4 can add them.

## 1. What is modelled (`assets/blender/interiors/snell-library/zone_f4.py`, trace in `plan_f4.json`, plan px → `G.w('F4')`)
- **Shell**: floor slab (`floor_carpet_blue`, `K.slab_shape`, stair-1 hole cut), WALK tiles (`K.walk_tiles`, env − holes), dark deck ceiling
  (underside 17.6, hole cut), perimeter window walls on the env edges with `G.windows_for_edge` (punched F4 windows 14.8–16.1, sawtooth slot windows,
  clerestory 16.6–17.8 on the MAIN/NW-wing party wall). Also: white deep sills, a dark baseboard, and a white 0.6 m perimeter bulkhead from 16.9 to the deck
  (photos 4th-Floor-3/-5; it is skipped where clerestory glass runs above 16.9).
- **Group-study pods** (17 pods/strips/booths: 451–457, 461–474, 420–425, 434/435, 490A–D): traced angled quads/pentagons. Each has a glass front
  (dark frame, mullions every ~1.2 m, 1.1 m door openings with a transom), solid back/sides, dividers where the map shows two rooms (two icons),
  3.0 m high (booths 2.6 m), a light lid with a light panel, and a wall TV centred on each room's back wall.
- **Silent Study 490**: a solid west wall with a door gap, booths 490A–D, a solid partition plus a glass partition to the open floor on the south, and the
  SW-wing party wall as its east wall.
- **Cores**: left core (stair-4 elevator front at plan x=240 for VC, restroom door, dark shafts), restroom block beside stair 4 (doors at x=227),
  central core (elevator face at plan y=434 for VC, restroom/lactation doors, dark shafts), the dark shaft south of stair 1 (clipped to the VC hole),
  and the free-standing dark block (plan 226–293, 325–383). The restroom/lactation interiors are closed solids with visual doors (no interiors).
- **Emergency stairs 2/3/4**: enclosure walls with COL and a lid. Their faces sit on the VC door lines in `plan_vc.json`. VC hangs the doors.
  Main Stairwell 1 is VC's alone: F4 builds nothing inside `G.holes('F4')` (every wall/solid is clipped to env − holes ⊕ 0.05).
- **Ceiling features**: one large suspended ring light (white disc r 4.6 m, inner cove + glowing cap, LED ring) over a lounge, with a teal carpet
  band (ellipse) under it. Suspended slat baffles at 0.5 m pitch within 14 m of the ring (photo 4th-Floor-1). Elsewhere: the bare black deck with
  linear LED strips on a 3.2 m pitch (photos 4th-Floor-5, Group-Study-Room-1).
- **Colliders**: every wall/glass/solid/stair face. Doors are 1.1 m (with the player radius 0.35, a 0.95 m door leaves only 0.25 m and three pods were not
  reachable in the flood test). Furniture is FU's.
- Visible tris **18.1k** (budget ≤30k / ~25k), 12 materials, all from materials.py. `SNELL_F4_NOCEIL=1` hides the ceiling items for top-down checks.

## 2. Plan fit (acceptance 1)
- Partitions come straight from the traced plan px through the lead's F4 affine. **Trace-vs-map residual** (2810 samples along every traced edge,
  distance to the nearest map ink): mean 0.11 m, rms 0.18 m, p90 0.33 m. 89 % ≤ 0.3 m and 98 % ≤ 0.6 m. The maxima (0.5–0.85 m) are door gaps and
  internal shaft edges with no ink. The affine itself carries the lead's 0.61 m rms (map vs footprint), so absolute world error ≈ that.
- Overlays (map warped over the game top-down, F4-only partial GLB, raw, not committable):
  `research/raw/interiors/snell-library/overlay-F4-103_163.png` (whole floor), `overlay-F4-118_145.png`, `-86_180.png`, `-80_145.png`, `-118_178.png` (quadrants,
  50 m camera). Pods, cores, stairs and the silent-study walls sit on the red map lines. Pod tops shift outward by perspective, so judge the bases.
  Game-only top-down (committable): `research/interiors/snell-library/f4-topdown.png`.
- The perimeter follows the shell (`G.envelope`), not the map. On the W facade the map outline sits ~1.5–2 m inside the shell (schematic map).

## 3. Walkability (acceptance 3)
A raster flood fill (0.2 m grid, WALK minus COL inflated by the 0.35 m player radius, zones F4+VC) from the main elevator lobby reaches 92.5 % of the
free F4 cells: the whole open floor, the silent study, and every pod/booth. The 261 m² not reached are the insides of the closed cores, the restrooms and the stair
enclosures 2/3/4 (VC doors are visual). Script: `.agent/snell-library-f4/walk.py`, image `.agent/snell-library-f4/walk.png`. Not yet walked in the
live game with physics.

## 4. Compares (raw, NEU photos, not committable) and shots
| compare | matches | does not match |
|---|---|---|
| `research/raw/interiors/snell-library/compare-f4-floor1-ring.png` | ring disc + LED ring + cove, slat baffles, white walls with punched windows, teal band under the lounge, blue-grey carpet | photo has slate columns (no grid); the deck reads mid-grey (the runtime emissive lift); ring inner mirror dome is a flat glowing cap; the viewpoint is a guess (the ring position is not on the map) |
| `.../compare-f4-floor3-windows.png` | punched window rhythm on the W facade (groups of 4, F4 row 14.8–16.1), deep sill, dark baseboard, white bulkhead | windows are the exterior's 1.05 × 1.3 m on a 1.5 m pitch. The photo shows ~1.3 × 1.3 m with wider piers, so it's a lane-A exterior spec question. No window frames |
| `.../compare-f4-floor5-facade.png` | black deck with linear LED strips, white bulkhead along the windows, baseboard, glass pod fronts | Y-shaped linear fixtures are straight strips here; no exposed ducts |
| `.../compare-f4-pod.png` | glass front with dark frame, wall TV, closed back | back wall is white (no felt material), no felt panel joints |
Eye-level shots (scratch): `.agent/snell-library-f4/c1-ring.png`, `c3-windows.png`, `c5-facade.png`, `pod467.png`, `silent490.png`.
Shot viewpoints (`?cam=` feet y): ring `104.0,13.35,175.2,236,14,66`; windows `69.9,13.35,149.3,118.4,-4,62`; facade `70.86,13.35,159.12,37.8,-3,62`.

## 5. Known gaps
- Wing exclusion (request 1). Silent Study 490 is about ⅔ of its map size.
- No columns (unknown grid). No void/balustrade (lead decision: F4 void closed).
- Restrooms, lactation room and elevator lobbies are closed solids. Their doors are visual.
- The ring-light position (plan 430,225) is a guess from the photos (lounge by the SSE windows). The map has no ceiling data. Only one ring is modelled
  (the photos `Lower-Level-Staff-Meeting` and `Students-Studying-*` may show a second one).
- The upper-block skylight (BPDA ridge, above 20 m) does not reach F4: MAIN's roof is at 19.5 and F4's deck at 17.6, so there is no light well without evidence.
- LEAD NOTICE 2026-12-18: r3 ACCEPTED (review-f4.md r3). Heading 298 is kept; the white block on the left is an F4 partition at 9–16 m (ray-cast), not FU furniture. Please fix that sentence in your notes; no geometry change.
