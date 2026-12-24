// "King Husky" — Northeastern's bronze husky statue (1962, sculptors Adio di Biccari & Arcangelo Cascieri, senior
// class gift). TRUE LOCATION (verified): INDOORS, in the Ell Hall lobby, in front of the steps up to the Blackman
// Auditorium doors (news.northeastern.edu 2022-04-01 "The legend of the Husky statue": "has watched over the Ell Hall
// lobby for 60 years"; waymarking WMG1BJ "inside Ell Hall, standing out front of the Blackman Auditorium").
// It is NOT on the Krentzman Quad lawn (round 1 assumed (74.5,-33.8); the aerials/photos show an open oval lawn there).
// Seated Siberian husky, head turned to its right, polished (rubbed-for-luck) nose & muzzle, on a thin bronze base
// plate on a black veined-marble pedestal. Faces the lobby / main north doors of Ell Hall.
// The statue is modelled by lane B's Ell Hall interior; this module is label + teleport only.
import { Kit } from './_kit/index.js';

export const meta = {
  name: 'King Husky statue', zh: '哈士奇雕像', region: 'core',
  sources: ['news.northeastern.edu/2022/04/01/husky-statue-legend (location + photos, reference only)',
    'waymarking.com WMG1BJ (location: Ell Hall lobby, out front of Blackman Auditorium)', 'osm:w88150272 (Ell Hall footprint)'],
};
export const replaces = [];

// Ell Hall north-facade centre (main doors) and inward axis (toward Blackman Auditorium)
const ELL_DOOR = [87.85, -8.7], AXIS_IN = [0.474, 0.88];
const T_IN = 7.5; // metres inside the north doors (lobby, before the auditorium steps)
export const HUSKY_AT = [ELL_DOOR[0] + AXIS_IN[0] * T_IN, ELL_DOOR[1] + AXIS_IN[1] * T_IN];
const LOBBY_FLOOR = 1.75; // Ell's main floor = its entrance terrace (ell-hall.js TER = 0.15 + 1.6)

export async function build(ctx) {
  const K = new Kit(ctx, 'husky-statue');
  // The statue itself (pedestal, bronze, collider) and its GLB were removed at lane B's request (research/interiors/
  // requests.md #11/#40/#44(c)): lane B models King Husky inside its Ell Hall lobby interior (Ell frame (23.22, 4.82)).
  // This module keeps only the map label and its teleport.
  const [x, z] = HUSKY_AT;
  // label: teleport just outside Ell Hall's centre doors (on the entrance terrace, y = TER), looking in at the statue
  const tx = ELL_DOOR[0] - AXIS_IN[0] * 1.8, tz = ELL_DOOR[1] - AXIS_IN[1] * 1.8;
  ctx.labels.add({ name: 'King Husky', zh: '哈士奇雕像', x, z, kind: 'landmark', priority: 2, radius: 4, neu: true,
    teleport: { x: tx, z: tz, y: LOBBY_FLOOR, yaw: Math.atan2(-AXIS_IN[0], -AXIS_IN[1]) } });
  K.finish();
}
