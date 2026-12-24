# Leon St face: widths and heights from a solved pose (round 3)

Photo: Mapillary pano 1814786686234267 (2026-11-23, CC-BY-SA 4.0), re-projected level by its SfM rotation at
vfov 85 / hfov 116.91, pitch 14.14 (`/tmp` render, kept in gitignored `mapillary/leon_1814786686234267.jpg`).

## Pose
- **Landmarks:** J, the junction with WV E (OSM vertex), at grade and at the 9.6 m parapet; the brick block's NE end
  (u 16.3) at grade.
- **Fixed:** pitch and hfov, which are known from the re-projection.
- **Solved camera:** (-170.20, 366.65), eye 1.87, yaw 54.68. Residuals −18 / +7 / +22 / +8 / +3 / −19 px, rms 14.8 px
  (1.2 %), OK.
- **Back-projection:** photo edges are back-projected onto the face plane (origin J, u toward the stair bay).

| element | photo u (m) | photo y (m) | round-2 model | round 3 |
|---|---|---|---|---|
| small vehicle opening | 1.04 – 4.17 | head 2.5 | 1.15 – 4.30, head 2.05 | 1.05 – 4.20, head 2.55 |
| main vehicle opening | 5.15 – 13.20 | head 2.6–2.7 | 5.40 – 12.70, head 2.05 | 5.15 – 13.20, head 2.55 |
| fascia | — | 2.55 – 2.8 | 2.05 – 2.55 | 2.55 – 2.80 |
| screen band | 4.7–4.9 – 14.1 | 2.8 – 7.85 | 5.25 – 12.85, 2.55 – 7.55 | 4.80 – 14.10, 2.80 – 7.85 |
| screen divider | — | 5.44 | 4.95 – 5.12 | 5.35 – 5.50 |
| letters "WEST VILLAGE GARAGE" | 14.57 – 15.98 | 3.05 – 3.84 | 13.15 – 14.40, 2.65 – 3.49 | 14.55 – 15.80, 3.05 – 3.89 |

The ribs stay at the same 0.12 m pitch and the array is refilled (61 → 73 ribs). The opening and screen-band edges
match the photo to within about 0.1–0.2 m.
