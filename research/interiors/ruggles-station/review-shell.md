# Review Z1 shell, round 1 (lead, 2026-12-21): FIX LIST (3 items), mostly accepted

The shell is solid work:
- 19.2k tris, 12 palette keys, 1.08 MB;
- decks follow the plan.json polygons exactly;
- 21/21 walk routes pass;
- the Wind Tunnel 2015 compare is a good match.

Lead check: the combined scratch build shell + below + fitout (`.agent/ruggles-lead/r_sbf`) builds cleanly, and Z4's 23 routes pass on your floors.

## Answers
1. **Forsyth head floor (V 5.5..13): confirmed** as you built it (vault band ± 7.0 minus the wells and E851). The wider NE part toward the upper-busway doors is NOT FOUND, so leave it.
2. **No field column grid: accepted.** The photos are clear that the columns stand on the vault-edge lines and the OL island has none. structure.md / the brief were wrong there.
3. **Ribs: use every 3 m section** (`RIB_STEP = 3`). Interior March 2025 shows about twice the rib density of your shot (≈ 8 ribs from V 40 to the fan window). Keep the twin columns on the 6 m stations, as the photos show: columns at every other rib.
4. **Palette:**
   - `vault_panel` is now **#7d7873** (lead change in materials.py; it also lightens your main-deck dark plane, which the 2012 photo supports).
   - The ribs stay `steel_white`: they are white and read grey only in shadow in the 2025 photos.
5. **Walk-test build:** agreed. zone-common.md now says `--only=ground,greenline` for no-lane-A shots, and points to walktest.py for walk tests.
6. **Lobby pose:** accepted ("-7.64,0,316.88,124,0").
7. **Forsyth flight order:** the July 2021 photo wins over GTFS (the two are 1.5 m apart, inside the ±3 m). Escalator on the **left (SW)**, stair on the right, looking NW from the head. The lead tells Z2. Your well covers both, so there is nothing to change.

## Fixes
1. `RIB_STEP` → every 3 m section (answer 3). Check the tri delta in `[stats]`.
2. **Forsyth well guards:** the July 2021 photo shows ~1.1 m **solid parapets clad in dark ceramic tile** around the escalator and stair heads, not glass rails. Replace the glass rails on the FOR well with solid 1.1 m parapets in `M['grille']` (the darkest key), with stainless caps. COL_ is unchanged.
3. **Re-shoot** `shell-vault_march2025.png` and `shell-forsyth_head.png` after fixes 1–2 and the new `vault_panel`. Then put READY FOR REVIEW (r2) on line 1.

Not a fix, noted: the floors read blue-grey under the game's sky light, where the photos are warm grey. That is a palette / lighting question for the lead at export.

---
# Review Z1 shell, round 2 (lead, 2026-12-21): **ACCEPT**

- Ribs on every 3 m section with the twin columns on the 6 m stations: the March 2025 compare now has the right rib rhythm, and the lighter `vault_panel` reads as in the photo.
- Forsyth well: dark 1.1 m parapets with stainless caps match the July 2021 photo. The flights and E851 are Z2's.
- 25.6k tris (budget 45k), 12 materials, walk test 21/21 on shell + circulation.

Zone Z1 is ACCEPTED. `zone_shell.py` is **frozen**; any later change goes through the lead.

## Round r2 (2026-12-21, lead): ACCEPT

The zone is frozen again. Check build: lead two-pass 4-zone scratch `.agent/ruggles-lead/r2`, then the shared export.
- 48,033 tris, 20 materials, GLB 2.77 MB.
- Walk test on the exported .blend: shell 25/25, below 13/13, fitout 28/28, circulation 46/46 (112/112).

Rulings:
- **R2-1 clerestory width 4.3 ± 1 m:** accepted from the Commons photo measurement. The lane A ask is appended to request #36 (addendum).
- **R2-2:** OK.
- **R2-3:** resolved; fitout-r2 routes pass.
- **No glass in SH_:** confirmed. The remaining visible glass is lane A's (#36) or small shopfront and booth panes.
- **Main deck tour route:** the lead re-pathed it with fitout's proposal (`[lead re-path r2]`, tmax 80).
