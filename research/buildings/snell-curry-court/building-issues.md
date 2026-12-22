# Snell–Curry court: issues for the building modules

These came up while rebuilding the court (`src/world/b/core/site-snell-curry-court.js`). They are facade or building
items, so they belong to the building modules named below. The court module does not model them and will not.
Coordinates are game metres: x east, z south, origin 42.3398N 71.0892W. "Photo" means the 2026-12 site photos, which
are kept in the gitignored `refs/user-2026-12/` folders and are reference only.

## Hayden Hall (`hayden-hall.js`)

1. **Missing exterior fire stair, east face (court-25, court-26).** A black painted steel stair, the kind you'd expect
   on a fire escape. It runs from the court up to a landing at the first-floor double door, with a steel balustrade
   on the landing. The flight rises along the facade, from the south end toward the north. A small railed area at
   ground level sits under the landing.
   - Position: the east facade facing the court's sunken landing, about (89–96, 52–60). This is approximate, from court-25, where the stair is seen NW of the landing.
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

7. **Court edge.** The court paving stops 2.3 m in front of the entry front, (83.5, 127.3) → (68.2, 136.3). That is
   the foot of the entry stair. The bottom step should land on that line at the court's paving height. The court will
   be raised to the Snell module's final step-bottom height once it is confirmed.
8. **Distance check (snell-36).** From the centre of the compass rose, at about (82, 99.2), the photo seems to put
   the Snell entry steps about 15–20 m away. In the game they are about 28 m away. Please check the entry stair's
   extent and position against the BPDA ortho. The "SNELL LIBRARY" letters and the #LIKEAHUSKY column belong to
   that module.
