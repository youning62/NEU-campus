# Brief: `speare-stetson-quad` — Speare–Stetson quad & Speare Place (site) (斯皮尔-斯泰森庭院)

**Region:** north. **First read `research/dispatch/north/_common.md` completely — it is part of this brief.** This is a
SITE item (landscape/hardscape), not a building: the "don't model site" rule is inverted for you — the site is the job.

**You own:** `src/world/b/north/speare-stetson-quad.js`, optional `src/world/b/north/_speare-stetson-quad/…`,
`research/buildings/speare-stetson-quad/`.
```js
export const meta = { name: 'Speare–Stetson Quad', zh: '斯皮尔-斯泰森庭院', region: 'north', sources: [] };
export const replaces = [];                    // no buildings
export const hidesAreas = [ /* legacy OSM areas you redraw, e.g. { k: 'landuse=grass', near: [-51, -150], r: 20 } */ ];
export const hidesRoads = [ /* legacy footways/pedestrian ways you redraw (Speare Place pedestrian segments etc.) */ ];
```

## Scope
The open ground between **Speare Hall** (w181033637, agent `speare-hall`), **Stetson West** (w29809231, `stetson-west`)
and **Stetson East** (w152566866, `stetson-east`), roughly x −135…−5, z −190…−60, bounded by Forsyth St / Hemenway St
(west), Huntington Ave sidewalk (south), Opera Place / St. Stephen St backs (east) and the line across the Stetson East wing ends (north).
Includes: the **compass-rose plaza** (circular paving with an inlaid compass, visible in the BPDA 2023 ortho SE of
Stetson East), **Speare Place** (pedestrian street — paving, bollards, curbs), curving asphalt/concrete paths with
granite/concrete curbs, lawns, shrub beds, low retaining walls, steps (OSM steps at (−51,−117), (−98,−110), (−121,−95)),
bike racks (OSM bicycle_parking at (−42,−134)), benches, light poles in the quad (NOT street lamps on public
streets), trash/recycling, the iron fences between paths and lawns, and trees *inside* the quad (OSM has none here —
place them from the aerial: count and position each crown; use a cheap instanced tree, check `src/world/streetscape*`
/ `life*` for an existing tree helper you can import read-only).

**NOT yours:** courts enclosed by a single building — Speare's U-court (incl. the hidden "Wiffle Ball Field") belongs
to `speare-hall`; Stetson East's two enclosed courts belong to `stetson-east`: the north court (Hemenway side) AND the south court between its wings (curving drive, island, beds) — your boundary there is the straight line across the two Stetson East wing ends. Public street sidewalks/curbs
(Huntington, Hemenway, Forsyth) are the ground module's. Coordinate edges with those agents' files (read them; don't
overlap surfaces — leave a clean seam at their fence/lot lines).

## Legacy data in the zone (inspect with python on src/data/osm.json)
- areas: `landuse=grass` centred (−51,−150); `amenity=bicycle_parking` (−42,−134); (Wiffle Ball Field — Speare's).
- ways: Speare Place pedestrian segments (−31,−135) and (−74,−114); footways near (−71,−146), (−35,−154), (−25,−75),
  (−11,−134), (−70,−107), (−29,−95), (−44,−86), (−113,−106), (−92,−115), (−108,−100), (−86,−113), (−94,−121); service
  way (−77,−88); steps listed above. Redraw what is real, hide what you redraw.

## References
- Aerial: `python3 -I .claude/skills/photo-to-model/scripts/aerial.py --rect -140,-195,0,-55 --osm --bpda --res 0.15
  --out research/buildings/speare-stetson-quad/aerial.jpg` (+ `--esri` version for detail). Measure every path edge,
  plaza radius, bed and tree crown from it (10 m ticks).
- Street level: reuse the panoramas already fetched in `research/buildings/speare-hall/`, `stetson-west/`,
  `stetson-east/` (2026-11 sequences run through the quad), plus a `fetch_mapillary.py` run on any of those buildings
  with `--no-los --max-dist 120 --per 4` to get quad-facing views.

## Process / acceptance
Paving heights: plaza/paths top y 0.15 (like sidewalks; register nothing — ≤ 0.3 m is walked automatically), lawn
y 0.01–0.02, beds with 0.15 m curbs; walkable for raised terraces/steps > 0.3 m. Materials: use the region kit
(`M.stone`/`M.smooth`/`M.roof` with vertex colours; a small private canvas texture for the compass rose ≤ 512²).
Colliders for walls, fences, benches. Night: quad light poles glow (`M.glow`). Budget ≤ 10 draw calls, ≤ 40k tris
(trees instanced, count them separately ≤ 2 calls). Compare images: `compare-aerial.png` (ortho vs top-down) and ≥ 3
street-level compares (Huntington entry, compass plaza, Speare Place). Report open issues & seams with the building agents.

## Coordination note (stetson-east r2, accepted)
stetson-east hides the legacy OSM footway through its south court via `hidesRoads`. Hiding it also removed
that footway's ~21 m piece INSIDE the quad; stetson-east redrew that piece as the same 5 m curbed asphalt
drive (see research/buildings/stetson-east/compare-f4-eatery-court.png — the drive continues into the quad).
You may replace that piece: if you do, coordinate with main so stetson-east trims its drive at the boundary
line (straight line across the Stetson East wing ends). Do not draw a second drive on top of it; match its
width, curb and asphalt colour where the two meet.

> **BLENDER SWITCH (2026-12-18):** model in Blender. See the "BLENDER SWITCH" section of _common.md. Source: assets/blender/north/speare-stetson-quad.blend (create it if missing).

## Before any Blender edit (main ruling 2026-12-18)
The current assets/blender/north/speare-stetson-quad.blend predates the lead's sign-atlas fix (new Signs(512,256)). A GLB
does NOT keep JS sign canvases; it embeds whatever textures were exported. So before you edit, re-import the quad by following
BLENDER_SWITCH.md steps 1–3 (build → export-glb → glb2blend, with the old .blend moved aside). Then check that the info board's map
cell is not clipped.
