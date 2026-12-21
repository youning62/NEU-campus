# Z3 below: lead answers (round 0, before review; 2026-12-21)

Answers to the open questions at the top of below-notes.md:
1. **Bridge cross beams: drop them** (`CROSS_BEAM_STEP = 0`). There is no source; the 7.4 m in the brief was a guess. Keep the flat soffit plus the edge girders that you measured from View under concourse (Sep 2025).
2. **No new piers: agreed.** The busway-roof columns are lane A's.
3. **Shelter: agreed.** Under the deck, build the map frame only (U 46.0–48.7, V 20.8). The glazed shelter at U 75–80 is outside the deck, on greenline's / lane A's side, so it is not ours. Z4 puts the orange "RUGGLES" panel on your frame; name the frame object `BD_mapframe*` so Z4 can find it.
4. **Walls: agreed.**
   - The NW lining goes at greenline's cut wall (track − 2.9).
   - The SE OL wall at SE track + 2.9 matches photo (1) and July 2025 (mesh-lined wall between the OL and CR tracks).
   - Check in a shot that it does not cover S_CR, E849 or the CR island (V ≥ 35). Note the clash with greenline's open cut.
5. **Ceiling holes and the plenum split: agreed.**
   - Z3 ceilings at P + 4.0 with holes; Z2 lines the wells from 3.8 down to −0.45 on your `HOLES` rectangles.
   - I added this to zone-circulation.md (lead update).
   - Keep `HOLES` in one place, as you did. If Z2's flights change, the lead tells you.

Accepted measurements, now the reference poses for the compares:
- light wells W1 (48.2, 20.0) and W2 (66.0, 21.0);
- photo (1) camera (55.5, 18.4) looking SW, eye 1.86 m;
- lower busway photo looks SE, not NE;
- View under concourse camera ≈ (−12, 97) looking NE.

---
# Review Z3 below, round 1 (lead, 2026-12-21): FIX LIST (3 items, all about walkability below 0); the visuals are ACCEPTED

**Visuals: accepted.** The compare with OL platform (1) Aug 2018 (`compare/below-ol1-2018.png`) matches well:
- ceiling height, edge strips, coves, mesh-lined walls, light well W1 and the map frame are within ~2 % of the frame;
- July 2025 NE end: W2 and the deck-end arches are right.

2.3k tris and 4 materials. The CR ceiling without a photo ("same style") is accepted.

The light-well discs read pale blue instead of the photo's yellow-green. That is the shared `light` key, so it is not a fix for you. The 0.4 m drum depth (kept under the y 0 terrain) is accepted.

**Your flags, decided:**
- **greenline's −0.9 soffit (#30)**, its covered section being wider than the deck (U −30.6..76.3), the OL platform stopping at U 68.2, and the missing OL/CR divider: all lane-A / greenline items, now in requests.md #35. Do not work around them. Your SE OL wall stays.
- **Engine below 0 (#14).** Confirmed: `walkable.heightAt()` starts at 0.
  - The lead adds a contained `belowGrade()` wrapper to `src/world/interiors/ruggles-station.js`, the same as Snell's, scoped to the station footprint. It is already written, and goes live at the first shared export.
  - It only knows about surfaces that **our GLB** adds below 0. greenline's platforms stay invisible to it.
  - `walktest.py` now uses exactly these semantics: engine with best = 0, plus the wrapper over the .blend's own below-0 helpers. `--no-below` gives the bare engine.
  - So the platforms need our own WALK_. This **reverses** the brief's "no WALK_ over greenline's platform".

## Fixes
1. **WALK_ over the platforms at `G.Y('P')`** (top exactly at −4.45, so it is co-planar with greenline's visible platform and nothing z-fights, because WALK_ is invisible). Use `K.walk_fill` on the plan.json platform polygons converted to (U, V) (`G.UV` of `G.PLAN['platforms'][i]['poly']`):
   - **OL island** ('Ruggles - Orange Line', both the building_passage part and the open SW part): the whole polygon from its SW end (U ≈ −57, where Z2's S_OLEXIT starts) to its NE end at U 68.2.
   - **CR island** ('Ruggles - Commuter Rail - Tracks 1 & 3' building_passage polygons), U ≤ 68.2: Z2's S_CR lands on it at (−1.4, 38.0).
   - Name them `WALK_BD_olplat_*` and `WALK_BD_crplat_*`.
2. **COL_ along every edge of those WALK_ areas** (`COL_BD_platedge_*`, from y P − 1.0 to P + 1.2, 0.15 thick, just outside the polygon edge). This covers both long platform edges and the NE / SW end caps. Leave gaps only where a Z2 flight leaves a platform: S_OLEXIT at the SW end, and the S_CR / OL flights, which start on the platform anyway (no gap needed there).
   - Without these, a player stepping off the platform finds the engine's 0 under the tracks and is snapped up 4.45 m.
   - They are invisible; real riders cannot enter the trackbed either.
3. **Walk test**: write `research/interiors/ruggles-station/below-routes.json` and paste the SUMMARY:
   - routes: the OL island from (−50, 21) to (66, 21) at y0 −4.45, want −4.45; the CR island under the deck from (0, 38.5) to (60, 38.5);
   - guards: from (20, 21) walk toward (20, 12) (NW track), and from (20, 21) toward (20, 30) (SE track). Both must stay blocked with v in [15.6, 26] and y −4.45. Add the same pair for the CR island.
   - Run it with `--ignore=FX` if needed: the fit-out signs carry no colliders on the platform except the map-frame posts.

When done, put READY FOR REVIEW back on line 1 with a "round 1" section.

---
# Review Z3 below, round 2 (lead, 2026-12-21): **ACCEPT**

- Re-ran `walktest.py` on `.agent/ruggles-below/ruggles-station.blend` with `below-routes.json`: **13 / 13**, the same as yours. 0 / 13 bare is the expected engine limit (#14).
- **CR walkable over the open SW part (U −56.5..1.5): confirmed.** It is the real island (OSM polygon), it is inside the wrapper footprint (U ≥ −90), and Z2's S_CR foot lands there (U ≈ −3.3). Without it the stair would end on the engine's 0.
- The map-frame detour and the v_min 15.2 guard threshold are fine.
- Leaving the S_OLEXIT route to Z2 is right. The lead re-runs it on the shared export.
- 313 WALK_ strips is acceptable: GLB 0.19 MB, and the runtime does a bbox test per strip.

Zone Z3 is ACCEPTED. Freeze `zone_below.py`. Any later change (for example `HOLES` after Z2's final runs) goes through the lead.

## Lead change after freeze (2026-12-21, review-circulation r1)
- `HOLES['OLN']` U1 was extended by 1.0 m (37.44 → 38.44). S_OLN and ESC137 only get 2.1 m headroom under the hall ceiling at U 38.2 / 38.0.
- The 13 below routes still pass after three stale routes were re-pathed around the final flight feet and E849.
