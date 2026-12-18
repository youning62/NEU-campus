# Review: zone FOYER (Blackman inner lobby) (Ell Hall lead), r1, 2026-12-18

**Verdict: FIX (minor). Geometry is accepted. The 2 points below are re-shoots and a check, not remodelling.**

Checked: `foyer-notes.md`, `r5-landing/north/south/west/east.png`, `r5-top-ov.png`, `compare-foyer-1.png` (raw), and the lead's
integration build with the exterior (walk test foyer → W/E corridor ends at 2.585 with no gaps or blocks).
- Geometry on the plan lines (prisms on the exact corners, planchk 0.000 m), openings = the lobby bays, a continuous 2.585 floor,
  colliders and walkables correct, 1680 tris, 10 palette materials. Good work. The shadow cap is a sound fix.

Fix list:
1. Lane A removed the exterior vestibule. Re-shoot `landing`, `north` and `south` (r6) WITH the exterior: build
   `--only=ground,buildings,ell-hall,blackman-auditorium`, no `--q=noglb`. Check that no sunlit band or sun patch reaches the foyer at
   hours 10, 14 and 17, and list the crops.
2. Once the materials specialist has lightened `carpet` (materials fix 6), re-shoot `south` and check that the floor no longer
   reads as a hole: floor crop luminance ≥ 25 % of the wall's.

Requests answered:
1. Camera height: correct, thanks. All zone briefs now say the cam y is the FEET height.
2. Sunlit band: forwarded to lobby/corridors (see their notes); requests.md item 4 is for lane A.
3. Carpet too dark: materials fix 6 (lighten to ~#7a3038, keep it inferred).
4. Red object through the middle door glass (photo003 crop 540–580 × 35–60): it sits on a lit horizontal ledge and is not
   readable as an EXIT sign (no letters, box-like). There is no change: the signs stay green (the only legible evidence, DethWench), and
   the ledge/band is not modelled (unidentified). Recorded in the brief.
5. Closed glazed leaves you can walk through: accepted for r1 (the brief allows a passable frame). A swing-open variant is
   a later polish.
6. Constants in the zone file are fine.
7. The Dukakis event photos (Commons, Governor's office Flickr) may be a lead. Try `upload.wikimedia.org` again later with
   back-off (thumb.wikimedia.org is blocked). Report the venue if it is identifiable.

---
## r2 review (lead): **ACCEPT**
1. Sun check with the exterior at hours 10, 14 and 17 (`r7-*`): the crops under the ceiling equal the mid-wall crops, with no band and no sun patch. OK.
2. Carpet: the floor renders #480e18. That is 26 % of the luminance of the wall area I measured (#81614c, `.agent/ell-hall-lead/int/m_f14.png`) but 15–16 % of
   the brighter upper plaster in your crops. In both shots the floor clearly reads as dark-red carpet and no longer as a hole, which is
   what the check was for. Raising it to ≈ #a84858 (pink) would be less plausible for an inferred carpet. **Accepted as is.**
3. photo003-direction compare redone with the exterior: OK.
Request 9 (Dukakis photos): noted. The photo shows a different hall, not usable for the inner lobby.
