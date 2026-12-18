# streetscape / greenline-track: notes (2026-12-18)

Owned: `src/world/greenline.js`, `src/world/greenline/**`; props `assets/blender/props/gl-*.blend` → `assets/glb/props/gl-*.glb`
(generator: `.agent/greenline-track/blender/make_props.py`, headless bpy).

## Facts (Mapillary 2026-11 panoramas + BPDA 2023 ortho; ids in research/ATTRIBUTION.md)
- Reservation road-side edge, by zone (edges.js `zoneAt`):
  - x > −115 (portal ramp … Opera Pl, incl. Northeastern): grey concrete curb wall 0.62 m high, 0.35 m thick, black
    steel guard rail on round posts (2.4 m bays, top rail ~1.0 m above road + mid rail). **No grass.**
  - −250 < x ≤ −115 (storage-track section): low concrete curb only, ballast to the curb (960681646921516).
  - x ≤ −250 (Parker St … Longwood): low curb, ~0.9 m grass verge, black picket fence 1.8 m from the track centre (1619607619391454).
- Northeastern: two side platforms, OSM polygons agree with the ortho (inbound S side x −96…23, outbound N side
  x −104…13, ~120 m each), 0.61 m yellow tactile strip on the track edge, platform top = wall top (0.62 m).
  Back edge = curb wall + guard rail (lead review: no pickets there). Centre picket fence between the tracks.
- MFA: ~1.05 m concrete parapet on the road side with a rail (1123071553670904), one shelter per platform.
- Track: rails swept along the OSM centrelines; sleepers painted into a ballast/sleeper texture (were 120k tris of boxes).
- Catenary: centre tubular poles with twin cantilevers every ~34 m, contact wire 5.6 m above rail, messenger 6.5 m.

## Blender props (each via the lead's `streetscape/propGLB.js`)
| prop | near tris | mats | placement |
|---|---|---|---|
| gl-catenary-pole | ~460 (+LOD1 in .blend) | 1 | every ~34 m on the midline, Z-scaled to the real track half spacing |
| gl-shelter | ~550 | 3 | platform stop positions (depth squeezed on narrow platforms) |
| gl-guardrail-bay | ~70 | 1 | 2.4 m bays along wall-zone edges + platform backs |
| gl-picket-bay | 2 (alpha panel) | 1 | verge zone + centre fences |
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
- Track crossing surfaces: greenline draws concrete panels inside the crossing (y 0.05); roads-markings paints the rest.
- No lamps/trees in the western verge yet (refs show Boston post lamps and a few trees in the reservation at MFA).
- Longwood platforms keep the Northeastern treatment (no reference checked).
- `[greenline-dbg]`, `[greenline-edges]`, `[greenline-props]` log lines give per-material and per-prop counts.
