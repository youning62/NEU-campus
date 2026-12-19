// Raised planting beds traced from the BPDA 2023 ortho (greenery agent). p: outline (game x, z); h: curb height above the
// sidewalk (m); plant: 'grass' (ornamental grasses) | 'shrub'. Beds on ground a site / building module owns
// (S.inKeepOut, footprints) are skipped at build time.
export const BEDS = [
  // Forsyth St, east side: raised bed between the sidewalk and the building (ortho mulch strip with the bed trees)
  { id: 'forsyth-e', p: [[-138.6, -77.2], [-134.4, -78.6], [-122.2, -40.6], [-126.2, -38.6]], h: 0.45, plant: 'grass' },
  // ISEC south frontage (Columbus side): curved bed under the cantilever + the teardrop bed in the plaza
  { id: 'isec-curve', p: [[170, 270.5], [185, 276], [200, 278], [214, 277], [225.5, 272], [226.5, 275.5], [214.5, 280.8], [199.5, 282], [184, 280], [168.5, 273.5]], h: 0.45, plant: 'grass' },
  { id: 'isec-drop', p: [[196, 282.5], [203.5, 283.5], [206.8, 290], [204, 296.8], [198.5, 297.8], [194.5, 292], [194.2, 286]], h: 0.45, plant: 'shrub' },
];
