// "King Husky" — Northeastern's bronze husky statue (1962, sculptors Adio di Biccari & Arcangelo Cascieri, senior
// class gift). TRUE LOCATION (verified): INDOORS, in the Ell Hall lobby, in front of the steps up to the Blackman
// Auditorium doors (news.northeastern.edu 2022-04-01 "The legend of the Husky statue": "has watched over the Ell Hall
// lobby for 60 years"; waymarking WMG1BJ "inside Ell Hall, standing out front of the Blackman Auditorium").
// It is NOT on the Krentzman Quad lawn (round 1 assumed (74.5,-33.8); the aerials/photos show an open oval lawn there).
// Seated Siberian husky, head turned to its right, polished (rubbed-for-luck) nose & muzzle, on a thin bronze base
// plate on a black veined-marble pedestal. Faces the lobby / main north doors of Ell Hall.
// Visible through Ell's glass doors: ell-hall.js builds the lit, walkable entrance vestibule (floor y = 1.75) around it.
import * as THREE from 'three';
import { Kit, PAL } from './_kit/index.js';
import { canvasTexture, rng } from '../../../core/util.js';
import { huskyGeometry } from './_site/huskyMesh.js';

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

function marbleMat() {
  const map = canvasTexture(256, 256, (g) => {
    g.fillStyle = '#121314'; g.fillRect(0, 0, 256, 256);
    const r = rng(1962);
    g.strokeStyle = 'rgba(205,210,205,0.55)';
    for (let k = 0; k < 9; k++) {
      g.lineWidth = 0.6 + r() * 1.4; g.beginPath();
      let x = r() * 256, y = 0; g.moveTo(x, y);
      while (y < 256) { x += (r() - 0.5) * 30; y += 6 + r() * 14; g.lineTo(x, y); }
      g.stroke();
    }
    g.fillStyle = 'rgba(60,90,80,0.25)';
    for (let k = 0; k < 40; k++) g.fillRect(r() * 256, r() * 256, 2 + r() * 6, 1 + r() * 3);
  }, { repeat: [1 / 0.6, 1 / 0.6] });
  return new THREE.MeshStandardMaterial({ name: 'husky-marble', map, roughness: 0.18, metalness: 0.05 });
}

export async function build(ctx) {
  const K = new Kit(ctx, 'husky-statue');
  const bronze = K.reg(new THREE.MeshStandardMaterial({ name: 'husky-bronze', color: '#5b4228', roughness: 0.46, metalness: 0.55 }));
  const shiny = K.reg(new THREE.MeshStandardMaterial({ name: 'husky-bronze-rubbed', color: '#e0b860', roughness: 0.22, metalness: 0.85 }));
  const marble = K.reg(marbleMat());

  const [x, z] = HUSKY_AT;
  const yaw = Math.atan2(-AXIS_IN[0], -AXIS_IN[1]); // face out of the lobby toward the north doors
  const PED = 0.54, PH = 0.72, y0 = LOBBY_FLOOR;
  // pedestal (black marble) + thin rough bronze base plate
  K.geom(marble, new THREE.BoxGeometry(PED, PH, PED).rotateY(yaw).translate(x, y0 + PH / 2, z));
  K.geom(bronze, new THREE.BoxGeometry(PED - 0.04, 0.04, PED - 0.04).rotateY(yaw).translate(x, y0 + PH + 0.02, z));
  // (the lobby floor itself is Ell Hall's vestibule slab at the same height, ell-hall.js vestibule())
  const { bronze: gB, shiny: gS } = huskyGeometry();
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y0 + PH + 0.04, z);
  gB.applyMatrix4(m); gS.applyMatrix4(m);
  K.geom(bronze, gB); K.geom(shiny, gS);

  ctx.colliders.addBox(x, z, PED + 0.1, PED + 0.1, yaw, y0, y0 + 1.6);
  // label: teleport just outside Ell Hall's centre doors (on the entrance terrace, y = TER), looking in at the statue
  const tx = ELL_DOOR[0] - AXIS_IN[0] * 1.8, tz = ELL_DOOR[1] - AXIS_IN[1] * 1.8;
  ctx.labels.add({ name: 'King Husky', zh: '哈士奇雕像', x, z, kind: 'landmark', priority: 2, radius: 4, neu: true,
    teleport: { x: tx, z: tz, y: LOBBY_FLOOR, yaw: Math.atan2(-AXIS_IN[0], -AXIS_IN[1]) } });
  void PAL;
  K.finish();
}
