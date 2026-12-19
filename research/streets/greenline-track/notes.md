# streetscape / greenline-track: notes (2026-12-18)

Owned: `src/world/greenline.js`, `src/world/greenline/**`; props `assets/blender/props/gl-*.blend` → `assets/glb/props/gl-*.glb`
(generator: `.agent/greenline-track/blender/make_props.py`, headless bpy).

## Facts (Mapillary 2026-11 panoramas + BPDA 2023 ortho; ids in research/ATTRIBUTION.md)
- Reservation road-side edge, by zone (edges.js `zoneAt`):
  - x > −115 (portal ramp … Opera Pl, incl. Northeastern): grey concrete curb wall 0.62 m high, 0.35 m thick, black
    steel guard rail on round posts (2.4 m bays, top rail ~1.0 m above road + mid rail). **No grass.**
  - −250 < x ≤ −115 (storage-track section): low concrete curb only, ballast to the curb (960681646921516).
  - x ≤ −250 (Parker St … Longwood): low curb, wide weedy grass/dirt verge, black picket fence by the track (1619607619391454).
    Ortho/Esri colour profile across the reservation at x ≈ −390: ~10 m curb to curb, ~1.9 m from the curb to the sleeper ends.
    Game (round 2): reservation widened to 3.15 m from the track centre in this zone, ragged/mounded verge from the curb to
    1.45–1.8 m, weedy texture (dry grass, dirt, leaf litter), fence at 1.6 m.
- Northeastern: two side platforms, OSM polygons agree with the ortho (inbound S side x −96…23, outbound N side
  x −104…13, ~120 m each), 0.61 m yellow tactile strip on the track edge, platform top = wall top (0.62 m).
  Back edge = curb wall + guard rail (lead review: no pickets there). Centre picket fence between the tracks.
- MFA: ~1.05 m concrete parapet on the road side with a rail (1123071553670904), one shelter per platform.
- Longwood: same ~1 m parapet with the platform and shelter behind it (1810521006736308, 1681086527379167) -> MFA treatment.
- Run ends: every guard-rail and picket run ends in a `gl-post-end` post (one prop, Y-scaled 0.42 / 1.25 m).
- Crossings (confirmed split): greenline draws the concrete panels between and beside the rails at y 0.05; roads-markings all paint.

## Shared geometry: `ctx.greenline` (set by the greenline module, which runs before streetscape)
- `verge`: `[{pts (verge centreline), inner (fence line), outer (curb line), width, side}]` west of Parker St, for
  lamps-furniture (verge lamps) and greenery (reservation trees). Greenline places neither.
- `platforms`: `[{label, poly, width}]` platform outlines; `poles`: `[[x,z]]` catenary pole positions.
- Track: rails swept along the OSM centrelines; sleepers painted into a ballast/sleeper texture (were 120k tris of boxes).
- Catenary: centre tubular poles with twin cantilevers every ~34 m, contact wire 5.6 m above rail, messenger 6.5 m.

## Blender props (each via the lead's `streetscape/propGLB.js`)
| prop | near tris | mats | placement |
|---|---|---|---|
| gl-catenary-pole | ~460 (+LOD1 in .blend) | 1 | every ~34 m on the midline, Z-scaled to the real track half spacing |
| gl-shelter | ~550 | 3 | platform stop positions (depth squeezed on narrow platforms) |
| gl-guardrail-bay | ~70 | 1 | 2.4 m bays along wall-zone edges + platform backs |
| gl-picket-bay | 2 (alpha panel) | 1 | verge zone + centre fences |
| gl-post-end | ~50 | 1 | both ends of every guard-rail / picket run |
| gl-lrv-type8 | ~2k | (baked to vertex colours) | animated Fleet (trains.js), 2-car consists |
`?noglb` falls back to the legacy JS geometry.

## Legacy code changed
- track.js: grass slab top → ballast; tie boxes → textured trackbed strip; rails resampled at 4 m; edges moved to edges.js.
- stations.js: platform top 0.75 → 0.62; tubular railing → guard rail (NE) / parapet (MFA); shelters via GLB.
- corridor.js: **trench-width bug fixed**: the cut extent used each OSM way's signed distance, whose sign flips with way
  direction, so NEC ways drawn opposite to the reference track widened the north (Snell) wall by ~18–20 m near the ISEC
  bridge. Now measured relative to the reference track (also for the NEC portal spans). Ties → trackbed. Commuter
  platform canopy only near Ruggles. Ruggles hall/busway still skipped when ruggles-station overrides w29803203.
- common.js: Batch remap of plain-colour keys into 2 shared vertex-colour materials (draw calls 43 → 29).
- trains.js: Type 8 car from the GLB; fleets with no car within 420 m are hidden.

## Performance (Huntington station pose 30,1.7,−72,128,−4; same build set with and without greenline)
- before: greenline = 43 draw calls, ~254k tris (110 / 1.157M total in the lead's set at the time)
- after: greenline = 29 draw calls, ~148k tris (202 / 855k with vs 173 / 707k without; other modules grew meanwhile)

## Open issues / for the lead
- isec-bridge.js constant `CUT_N = 289` (x+z of the old north cut wall) is stale: the north wall is now at x+z ≈ 316–320
  near the bridge. Its north piers are still on solid ground; the owner may want to update the constant.
- Ground draws red paving over the Snell service drive north of the cut (ortho: grey asphalt): ground/roads-markings.
- Verge lamps and reservation trees: lamps-furniture / greenery via `ctx.greenline.verge` (refs: Boston post lamps; trees at MFA).
- The widened verge (3.15 m) overlaps the road surface by 0.5 m per side west of Parker St; the curb line is in `verge[].outer`.
- `[greenline-dbg]`, `[greenline-edges]`, `[greenline-props]` log lines give per-material and per-prop counts.

### Round 2 — Longwood check (2026-12-19)
- Aerial (aerial-longwood.png): the side platforms are staggered, inbound east/south and outbound west/north, with tactile edges and the 1.05 m parapet plus a low rail. The ground and buildings modules stop short of here (grass only, no Huntington roadway), so the street-level compare-longwood.png can't match the reference beyond the reservation itself.

### Round 2 follow-ups (2026-12-19)
- The verge is trimmed to the curb: EDGE_V = EDGE = 2.65, so there is no overlap onto the asphalt. The ragged inner edge stays at 1.45–1.8 m and the extra kerb face is dropped.
- New 'parapet' zone for x <= -760 (Longwood approach): a 1.05 m concrete parapet with a 0.3 m black rail on top, plus a collider. It replaces the verge and pickets there (678 m). Refs 1810521006736308, 1681086527379167. The user decided Longwood will not be extended, so only the reservation matters there.
- Perf: trains pack their live cars into the first instances, with count = live cars and cars beyond 450 m dropped. Rails, trackbed and ballast vertices are simplified (collinear points dropped, 1.2 cm tolerance in xz and y, max 24 m segment).
  - probe.mjs at the station pose: greenline 30 main calls, 134.5k tris (before these changes: 30 / 173k).
