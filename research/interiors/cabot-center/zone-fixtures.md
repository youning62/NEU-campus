# Zone `fixtures` (prefix `X_`) — signage, safety fixtures, lighting outside the Cage, palette check

Read `zone-common.md` first. Owned files: `assets/blender/interiors/cabot-center/zone_fixtures.py`,
`research/interiors/cabot-center/fixtures-notes.md`, `research/interiors/cabot-center/fixtures-*.png`.
Budget: **≤ 20k visible tris** (text as extruded mesh: keep fonts simple, merge letters). Materials: palette only.

## Elements and sources
| element | rule | evidence |
|---|---|---|
| AED cabinets | exactly the EAP list: "Cabot Cage main entrance" (at the Cage door, once its position exists), "Main hallway by the weight room and Campus Rec office" (hallway stub), "Solomon Court entrance" + "2nd floor between Solomon and Barletta stands" (follow-up, not now). Size/colour/height from a photo of an NEU AED cabinet if you find one; otherwise a plain `wall_white` box and an ASK note | EAP Cage / Solomon / Barletta p1 text |
| EXIT signs | at every door that leads out (entrance group, NE steel doors, Cage door); colour = what the photos show (look closely at track26 / ngn07 / cabot_ent through the glass); `light` emissive face | photos |
| Interior lettering | only text read on a photo (e.g. signs inside the Cage in track26 / ngn07). No invented room names | photos |
| Light fixtures in the annex | from photos through the entrance glass (cabot_ent, kim22 at dusk: the lobby is lit) | photos |
| Lobby furniture | only if Phase-0 photos of the circulation zone show it; otherwise none | — |
| Palette check | render the 20 materials under game day + night lighting next to track26 / cabot_ent crops; propose corrected hex values in your notes (the lead edits `materials.py`) | track26, ngn07/08, cabot_ent |

Positions on walls owned by other zones: ask the lead for the wall line (plan.json) and stand 0.02 m off the skin.

## Acceptance
- Element → source table, every sign's text with its photo; compares; budget report; palette table (old → proposed hex,
  photo crop, reason).
