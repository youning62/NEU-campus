---
name: site-photo-match
description: Mandatory workflow whenever the project owner sends site photos (or describes Street View screenshots) of a campus place to be rebuilt 1:1 - courts, paths, stairs, ramps, planters, entrances, bridges, building bases. Fix every element's position on the aerial and solve the photo's camera pose BEFORE modelling, then model, shoot the game at the same pose and check element by element. Use for every owner-photo task, every round, every team.
---

# site-photo-match: aerial first, pose second, model third

The owner rejects work that "looks roughly right" but has things in the wrong place, facing the wrong way, or at the
wrong scale. Almost every rejected round so far came from modelling straight from a photo without first fixing
where everything is on the ground. **Do not open Blender until steps 1-4 are done and written down.**

Scripts: this skill's `scripts/`, plus `.claude/skills/photo-to-model/scripts/aerial.py` and `tools/photo-locate.py`.
Run from the repo root with `python3 -I`. Game coords: metres, x east, z south, origin 42.3398 N 71.0892 W.
Yaw as `tools/shot.mjs`: 0 north, 90 west, 180 south, 270 east.

## 0. Image rules (non-negotiable)
- **Owner's own photos**: keep them only in the gitignored `research/buildings/<slug>/refs/user-2026-12/`. Masters
  are in the PRIVATE repo `youning62/NEU-campus-reference-360` under `owner-photos-2026-12/<area>/`. Anything that
  embeds them (locator sheets, compares) stays in `refs/` and is never committed to the public repo.
- **Google Street View / Google Maps imagery**: never fetch, save, commit, crop or embed. If the owner sends Street
  View screenshots, the lead looks at them and writes a text description for you (elements, left-to-right order,
  rough pixel positions). Work from that text plus aerials. Locator sheets for those use `--no-photo`.
- Aerials: BPDA 2023 ortho (PDDL, the reference for positions) and Esri (sharper, leaning roofs, reference only,
  never committed). Mapillary (CC-BY-SA) may fill gaps.

## 1. Inventory the photo (text, before anything else)
Write `research/buildings/<slug>/match/<photo>.md` listing every element left to right: what it is, material and
colour, rough size, and its horizontal pixel position (u) at the base and top. Include the ground: paving type and
pattern direction, curbs, level changes, which side of the path things are on. Count everything you can count
(risers, rails, posts, bays, planters, trees). Note what each element touches and lines up with.

## 2. Find every element on the aerial
```bash
S=.claude/skills/photo-to-model/scripts
python3 -I $S/aerial.py --rect X0,Z0,X1,Z1 --bpda --osm --res 0.1 --out research/buildings/<slug>/match/aerial-bpda.jpg
python3 -I $S/aerial.py --rect X0,Z0,X1,Z1 --esri --osm --res 0.07 --out /tmp/<slug>-esri.jpg     # reference only
```
Pixel to game: `x = X0 + px*res`, `z = Z0 + py*res` (north-up). For each inventory element, find it on the aerial
(stairs and ramps read as light concrete strips, brick as red-brown, planters and lawns as green or dark blocks, OSM
outline bumps are often stairs or terraces, not building). Write `match/plan.json` with game coordinates of every
element: outline polygons, axis directions (e.g. "stair rises toward +perp of the Mugar wall, i.e. SSE"), heights.
Building walls come from BPDA (`bpda_info.py`), not from OSM where the two disagree.

## 3. Solve the camera pose
Pick at least 4 landmarks that are both on the aerial or BPDA model and visible in the photo, spread left to right
and near to far: building corners at ground and roof, door jambs, lamp posts, stair corners, curb corners. Fill a
landmarks file (format in the script's docstring) and run:
```bash
python3 -I .claude/skills/site-photo-match/scripts/pose_fit.py research/buildings/<slug>/match/<photo>-lm.json --out research/buildings/<slug>/match/<photo>-pose.json
```
It prints the pose, per-landmark residuals, an rms verdict (OK at most 1.5 % of image width, CHECK up to 3 %, BAD
above that) and the `shot.mjs` camera string: feet y (eye 1.68 m is subtracted) and VERTICAL fov for a 16:9 frame.
If BAD, the worst landmark is mis-identified or your plan is wrong: fix the plan, not the pose. Add the plan items
under `"project"` to see where each should appear in the photo: every element must land on its photo position
(within about 3 % of width) **before** modelling. This is how you catch "stair faces the wrong way" on paper.

## 4. Locator sheet (show it to the lead with the plan)
```bash
python3 tools/photo-locate.py --photo refs/user-2026-12/<photo>.jpg --cam X,Z,YAW,HFOV \
  --mark x,z,"label" ... --out research/buildings/<slug>/refs/locate-<photo>.png      # owner photo: refs/ only
python3 tools/photo-locate.py --no-photo --cam X,Z,YAW,HFOV --mark ... --out research/buildings/<slug>/match/locate-<photo>.png
```
Aerial on the left with the camera and view wedge, photo on the right. Every marked landmark must sit inside the
wedge at the right bearing. Also save a top-down plan plot (`match/plan-top.png`) with all elements drawn over the
BPDA ortho and the camera wedges of all photos of the area.

## 5. Model
Follow `.claude/skills/blender-model/SKILL.md` (headless Blender, the .blend is the source of truth, then GLB, then
`node tools/gen-registry.mjs`). Build from `plan.json` coordinates only: no eyeballed placement.

## 6. Shoot at the solved pose and compare
```bash
node tools/build.mjs --out=.agent/<slug>
node tools/shot.mjs .agent/<slug>/<photo>.png "<cam from pose_fit>" 15.5 1280 720 --dir=.agent/<slug> --exact   # --exact keeps the fitted feet height
python3 -I .claude/skills/photo-to-model/scripts/compare.py --ref <photo> --game <shot> --out research/buildings/<slug>/refs/compare-<photo>.png --ref-hfov <hfov>
```
Then write the element-by-element check into `match/<photo>.md`: for every inventory element, give its pixel offset
(game minus photo) and whether it matches in position, orientation, scale, count, material and colour. Pass means
every major element is within about 5 % of frame width, all counts are right, nothing faces the wrong way and
nothing is missing or invented. For Street View-based scenes (no photo allowed), shoot the game at the pose the
lead's description gives and check against the text description instead.

## 7. Deliver
Report to the lead: the plan plot, the locator, the compare (refs/ path), the check table, and what still differs.
Never claim a match you have not checked element by element. The lead sends compares to the owner; agents never
commit owner photos or anything that embeds them.
Whenever a question goes to the owner about a photo ("where did you stand for court-15?"), the lead sends that
photo with the question. The owner does not remember photos by number.

## Common failures this prevents
- Stair modelled along the path when it actually rises perpendicular to it, into the building entrance.
- An island or bed drawn as a short straight sliver when the photo shows a quarter-circle concentric with the path.
- A path that goes straight and then turns, when it is a continuous S.
- Objects placed from a pose that was itself guessed, so they "match" in one view and are metres off on the aerial.
- Ramps sunk into the ground, trucks stuck in the floor: check heights against the plan, not just the view.
- Curvature sign flipped: an island or bed whose arc centre is on the wrong side. Check which side of each curved
  edge is concave in at least two photos (e.g. a near and a far view) before modelling, and state it in plan.json.
- A pose that fits numerically (OK rms) while a wall recedes the wrong way. Add vanishing lines and a second photo
  of the same area as constraints; a pose fitted from one photo with few height landmarks can be a false fit.
