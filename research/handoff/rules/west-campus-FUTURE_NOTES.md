# Notes to fold into later briefs (from finished agents' reports)

## From S2 (street pass, round 1 report: s2ground/REPORT.md, "Requests for other owners")

- **D (Forsyth St east):** 66 m² of the old ribbon is kept as paving behind the new 3.1 m Forsyth St east sidewalk, so it doesn't become a lone planting band. The ortho shows facade shrub beds there; plant them with the site frontage.
- **C (World Series Way court):** Mapillary 2207500543978511 shows World Series Way as a red brick/paver shared surface at near-sidewalk level, between raised planters. The game has asphalt. S2 only added the concrete apron at Forsyth St.
- **Road layout (later pass):** move the Forsyth St west kerb at Nightingale Hall (z 166–216) 0.9–1.1 m toward the centreline, to the groundplan kerb, and move the parked-car line with it. S2's generator already computes the 40.8 m² sidewalk piece (`fw_cut`).
- **S1 (greenery) follow-ups:**
  - Re-run the trunk check against the current surfaces.json, or use `ctx.ground.region.layerAt`. Region `yard` pieces are soil pits, not paving.
  - The 7 BPRD trees already have grates (`greenery-grates-beds`).
  - Check three trunks from the older tree pass: (-61, 224) on Forsyth St W, about 5 m off its ortho crown; (-331.9, 327.4) on Ruggles St N, with no crown on the ortho; (-116.4, 270.2) on the Common's plaza edge. If one is moved or dropped, tell S2 so the matching pit goes too (`TREE_PITS`).
- **Unchanged since baseline:** the signal mast (-116.2, 33.0) and two 2.8 m sign posts at (-70.76, 154.85) and (-54.09, 169.76) stand in the roadway.
- Not painted, for lack of evidence: the Field St yellow parking stall lines, and the pad colours on the Parker St and Ruggles St ramps.
- **Walkable heights** are correct only inside the region. Elsewhere the eye steps 15 cm where a sidewalk leaves it.
