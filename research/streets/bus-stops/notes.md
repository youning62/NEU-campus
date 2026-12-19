# streetscape/bus-stops: notes

## Data
- MBTA v3 API: 81 bus stops. The 10 Ruggles busway stops are skipped (they belong to the ruggles-station module), which leaves 71.
  The data is embedded in `src/world/streetscape/bus-stops/stops.js`.
- Placed: **48 stops**. Every placed stop has a pole sign. **12 have glass shelters.**
  - 18 are skipped with `nostreet`: their street (Washington St, Melnea Cass east, Tremont west of Columbus, Malcolm X, Harrison...) is not in the game's OSM data.
  - 3 are skipped with `farcurb` (7, 1257, 1224): the nearest curb of their own street is more than 10 m along from the stop.
  - None of the skipped stops are in the campus area.
- Shelter decisions came from one or two 2026 Mapillary panoramas per stop, aimed at the stop (contact sheets in `.agent/bus-stops/msheet*.jpg`), plus the BPDA 2023 ortho.
  - Shelters (12 placed): 41391 Huntington @ Opera Pl, 81317 360 Huntington, 51317 Huntington @ Ruggles, 1798 Ruggles @ Parker, 188 Mass Ave Station, 91, 80, 1253, 11228, 1228, 1226, 11.
  - 1593 and the Silver Line stations (60, 4, 3) also have shelters but are not placed, because their streets are missing.
- `pos` overrides are shelter roof centres traced on the ortho: Opera Pl (−15.5, −63.0), Huntington @ Ruggles (−482.4, 233.4), Ruggles @ Parker (−334.7, 325.1), Mass Ave Station (509.8, −203.6).
  - Opera Pl stands about 5 m back from the curb, against the quad fence. The old placement was right at the curb, about 3.5 m too far toward the road.

## Geometry (Blender, BLENDER_SWITCH)
- `assets/blender/props/busshelter-mbta.blend` → `assets/glb/props/busshelter-mbta.glb` (36 KB). Near model ≈ 700 tris; LOD1 is 3 boxes.
  - Size: 4.0 × 1.45 m, 2.55 m high.
  - Light-grey steel posts and a dark roof sloping 2 % to the back, with a fascia.
  - 3 glass panes at the back and 1 at the downstream end, each with aluminium edge channels and a kick plate.
  - Ad box at the upstream end, with posters on both faces.
  - Perforated steel bench (slat Array), route-map panel and a name strip on the fascia.
  - Materials: one vertex-coloured frame material (`busshelterFrame`), `glassShelter`, and the face materials `adFace`, `mapFace`, `nameStrip`.
- `assets/blender/props/busstop-mbta-sign.blend` → `busstop-mbta-sign.glb`, 188 tris.
  - Black tapered 3.05 m pole with a cap.
  - 0.32 × 0.80 m blade facing traffic, with `signFace` on both sides.
- Generator script: `.agent/bus-stops/blender/make_props.py` (headless).
- JS loads both through the shared `streetscape/propGLB.js`:
  - Frame and glass are instanced with `placeProp` (near band to 250 m, LOD1 to 900 m).
  - Faces and poles are cloned per stop into one atlas mesh, a canvas of 1024². It holds:
    - per-stop sign faces: yellow cap with T roundel, route plates, stop name, red band;
    - name strips and ad posters, which glow at night.
  - The procedural JS kit remains only as the `?noglb` fallback.
- Orientation: the open side faces the road. The ad box is at the upstream end, as at Opera Pl and 360 Huntington. The pole stands at the head of the stop (downstream end), 0.5 m from the curb.
- Placement rules:
  - Snaps to the curb of the stop's own street (`sideSamples`). Shelters are slid along the curb to clear crosswalks by 1.2 m (`S.crossClear`).
  - Respects `S.inKeepOut`, buildings, rails and `geo.free`, then calls `geo.occupy`.
  - Box colliders for the back wall, end glass and ad box; a circle collider for the pole.

## Performance (Huntington station pose 30,1.7,−72,128,−4; ground+buildings+greenline+streetscape)
- Paired builds on 2026-12-18 (other modules unchanged in between): +4 draw calls (shelter frame, its shadow pass, glass, atlas) and +7.6k tris (79 → 83 calls, 655.6k → 663.2k).
- Later builds are dominated by other agents' changes: the baseline went 110 → 221 calls between runs, so later pairs are noise.
- Budget is ≤ 4 calls / ≤ 30k tris. All 12 shelters plus 48 poles total about 17k tris if everything were visible at once.

## Kerbside paint
- Not done. "BUS STOP" kerb paint and the red bus lanes belong to roads-markings (ask the lead).

## Open issues / deviations
- Ruggles @ Parker: the real ad box is at the downstream end. The model always puts it upstream.
- Forsyth Way (61391): the real sign is mounted on the lamp post. Ours is on its own pole about 4 m further along.
- 360 Huntington: the roof is hidden by building lean on the ortho, so it uses the curb rule. It sits about 5 m further east than in the pano.
- Ad posters are generic, with no brands. Stop names on signs and strips are small canvas text.
- The Silver Line station canopies (60, 4, 3) are not built because Washington St is not in the data.
