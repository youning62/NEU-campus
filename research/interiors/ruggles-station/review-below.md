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
