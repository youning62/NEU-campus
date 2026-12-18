// Trees traced from the BPDA 2023 ortho (PDDL) where neither the BPRD inventory nor OSM has them (NEU / MBTA land).
// [x, z, archetype, colourClass, dbhInches]; crops: .agent/greenery/v-fors-e.jpg (0.07 m/px), g-rug*.jpg (0.1-0.2 m/px).
// Species are unknown from a leaf-off ortho: young bed trees -> linden-type oval, mature trees -> broad.
export const ORTHO_TREES = [
  // Forsyth St east side (between Huntington and the Hemenway corner): large tree + young trees in the raised bed
  [-136, -79.5, 1, 3, 22], [-131, -67, 3, 4, 7], [-129.5, -58, 3, 4, 7], [-127.5, -50, 3, 4, 7], [-125.5, -42, 3, 4, 7],
  // Ruggles: mature trees by the drive and on the Orange Line strip
  [-10, 421.5, 1, 3, 14], [0, 417.5, 1, 3, 14], [-33, 398, 1, 3, 16], [-23, 395, 1, 3, 16],
];
