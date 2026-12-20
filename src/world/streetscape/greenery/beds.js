// Raised planting beds traced from the BPDA 2023 ortho (greenery agent). p: outline (game x, z); h: curb height above the
// sidewalk (m); plant: 'grass' (ornamental grasses) | 'shrub'. Beds on ground a site / building module owns
// (S.inKeepOut, footprints) are skipped at build time.
export const BEDS = [
  // Forsyth St, east side: raised bed between the sidewalk and the building (ortho mulch strip with the bed trees)
  { id: 'forsyth-e', p: [[-138.6, -77.2], [-134.4, -78.6], [-122.2, -40.6], [-126.2, -38.6]], h: 0.45, plant: 'grass' },
  // ISEC / EXP plaza beds: not placed here; the plaza (paving, lawns, planting beds) is laid out by the campusSouth site
  // module (src/world/campusSouth/landscape.js). Beds traced on top of it crossed its design (r2 check, compare-top-isec).
];
