# Snell–Curry court: issues for the building modules

These came up while rebuilding the court (`src/world/b/core/site-snell-curry-court.js`). They are facade or building
items, so they belong to the building modules named below. The court module does not model them and will not.
Coordinates are game metres: x east, z south, origin 42.3398N 71.0892W. "Photo" means the 2026-12 site photos, which
are kept in the gitignored `refs/user-2026-12/` folders and are reference only.

## Hayden Hall (`hayden-hall.js`)

1. **Missing exterior fire stair, SE-facing facade toward the court (court-25, court-26).** A black painted steel stair, the kind you'd expect
   on a fire escape. It runs from the court up to a landing at the first-floor double door, with a steel balustrade
   on the landing. The flight rises along the facade, from the south end toward the north. A small railed area at
   ground level sits under the landing.
   - Position: the facade line (82.0, 57.6) → (91.7, 74.7), about (85–90, 62–69). This is approximate, from the bearing in court-25 (camera on the sunken landing near (100, 62.6)): the stair sits right of centre, west of the camera.
   - The court paving reaches the facade there at walk level, y 0.07. The stair foot should land on that.
2. **Missing red "N" banners (court-25/26 background).** Red banners with a white "N" are mounted on the facade
   facing the court. Draw them as plain red banners with a white N; don't copy them from the photos.

## Curry Student Center (`curry-student-center.js`)

3. **Missing "NOT AN ENTRANCE" sign (court-29).** It belongs on the door in the west glass addition, at the SW corner
   of the addition facing the court, about (106–108, 106–109). Signage text exactly as read in the photo:
   "NOT AN ENTRANCE".
4. **Canopy is correct.** The "Curry | Student Center" canopy door at about (104.85, 66.56) matches court-26. No
   change is needed.
5. **Footprint offset.** The game's OSM footprint of Curry is about 1.3 m off from the BPDA footprint. The court is
   aligned to the game's facade line, (102.3, 61.8) → (107.7, 71.9). If the facade moves, the court's ramp and plinth
   along that face need to move with it, so tell the court owner first.

## Blackman Auditorium / Curry corner (`blackman-auditorium.js` or `curry-student-center.js`)

6. **Missing black steel exterior stair (court-26 background).** It stands at the Blackman/Curry corner at the north
   end of the court, about (95–101, 45–52). This is approximate, from the far end of court-26. It is a black steel stair with landings, in the same style as the Hayden
   fire stair.

## Snell Library (`snell-library.js`)

7. **Court edge (resolved with the Snell owner).** The court now stops at the edge in
   `_site/snell-undercroft-plan.json`: the NW stair's bottom-step edge (81.18, 126.25) → (68.07, 133.74), the plinth
   block to (66.94, 134.39) → (68.08, 136.37), and the low-wing ADA ramp (u 18.4–31.2, v −1.95–0). Within 1 m of that
   edge the court paving tapers from 0.07 down to 0.0, the stair-foot height. No change needed unless the edge moves.
8. **Distance check (snell-36), withdrawn.** Re-solving the snell-36 pose from landmarks (the column, the kidney-planter
   lamp and the planter wall) puts the camera at about (80, 95), about 38 m from the column. From there the Snell
   facade and column match the photo in scale, so no change is needed. The "SNELL LIBRARY" letters and the
   #LIKEAHUSKY column belong to that module.

## Other modules

9. **Two stainless posts on the rose's SW edge (snell-36 foreground).** They stand at about (77–80, 106–109), at the
   NE corner of the kidney planter. They stay when the court module is hidden and disappear when `b/site-core-paths`
   is hidden, so they come from that module (they look like leftover bollards or rail stubs). They are not in the
   photos; please remove them there.
10. **Curry west glass addition offset (court-29).** The 1.3 m footprint offset in item 5 makes the walk between the
   SE planter and Curry about 1.3 m narrower than the photo. From the court-29 spot the camera is pressed against the
   Curry corner column. In the photo the column sits at about 3/4 of the frame width.
