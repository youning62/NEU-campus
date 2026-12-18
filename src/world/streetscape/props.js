// Street furniture models. Convention: base at y=0 (top of the surface the prop stands on), front faces local +z.
// Parts extend ~0.15 m below 0 so props never float if the surface is lower than assumed.
import * as THREE from 'three';
import { Mesher } from './mesher.js';

const IRON = 0x1d2a22;      // Boston dark green cast iron
const BLACK = 0x18191a;
const GALV = 0x8d9296;
const GALV_D = 0x6f7478;

export function acornPole() {
  const m = new Mesher();
  // fluted base
  m.cyl(0.2, 0.24, 0.25, IRON, { y: -0.15 }, 12);
  m.cyl(0.16, 0.2, 0.6, IRON, { y: 0.1 }, 12);
  m.cyl(0.19, 0.19, 0.08, IRON, { y: 0.7 }, 12);
  m.cyl(0.11, 0.16, 0.35, IRON, { y: 0.78 }, 12);
  // shaft
  m.cyl(0.065, 0.085, 2.3, IRON, { y: 1.13 }, 8);
  m.cyl(0.1, 0.1, 0.06, IRON, { y: 2.2 }, 10);
  m.cyl(0.1, 0.08, 0.3, IRON, { y: 3.4 }, 10);
  // fitter / cage below globe
  m.cyl(0.17, 0.1, 0.16, IRON, { y: 3.7 }, 10);
  // crown on top of globe
  m.lathe([[0.0, 4.72], [0.2, 4.72], [0.24, 4.78], [0.16, 4.86], [0.1, 4.95], [0.03, 5.12], [0, 5.18]], IRON, {}, 10);
  // ribs over globe (4 thin straps)
  for (let i = 0; i < 4; i++) m.box(0.02, 0.86, 0.02, IRON, { y: 4.29, x: Math.cos(i * Math.PI / 2) * 0.25, z: Math.sin(i * Math.PI / 2) * 0.25 });
  return m.geometry();
}
export function acornGlobe() {
  const m = new Mesher();
  m.lathe([[0.12, 3.86], [0.2, 3.92], [0.25, 4.1], [0.26, 4.35], [0.235, 4.55], [0.2, 4.72], [0.0, 4.74]], 0xffffff, {}, 12);
  return m.geometry();
}

export function cobraPole() {
  const m = new Mesher();
  m.cyl(0.2, 0.22, 0.6, GALV_D, { y: -0.15 }, 8);
  m.cyl(0.075, 0.13, 8.6, GALV, { y: 0.4 }, 8);
  // arm: slight upward sweep toward +z (road side)
  m.cyl(0.05, 0.06, 2.6, GALV, { y: 8.4, rx: Math.PI / 2 - 0.12, z: 0.0 }, 6);
  // head
  m.add(new THREE.SphereGeometry(0.32, 10, 6), 0x9a9ea2, { y: 8.78, z: 2.75, sx: 0.8, sy: 0.32, sz: 1.5 });
  return m.geometry();
}
export function cobraLens() {
  const m = new Mesher();
  m.add(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 10).scale(0.85, 1, 1.6), 0xffffff, { y: 8.66, z: 2.78 });
  return m.geometry();
}

export function bench() {
  const m = new Mesher();
  const WOOD = 0x8a5a36, WOOD2 = 0x7a4f30;
  for (let i = 0; i < 4; i++) m.box(1.8, 0.035, 0.09, i % 2 ? WOOD : WOOD2, { y: 0.45, z: -0.18 + i * 0.105 });
  for (let i = 0; i < 3; i++) m.box(1.8, 0.09, 0.035, i % 2 ? WOOD : WOOD2, { y: 0.62 + i * 0.12, z: -0.27 - i * 0.02, rx: -0.15 });
  for (const sx of [-0.75, 0.75]) {
    m.box(0.06, 0.6, 0.06, BLACK, { x: sx, y: 0.15, z: 0.17 });
    m.box(0.06, 1.05, 0.06, BLACK, { x: sx, y: 0.37, z: -0.25, rx: -0.12 });
    m.box(0.06, 0.05, 0.5, BLACK, { x: sx, y: 0.42, z: -0.04 });
    m.box(0.06, 0.04, 0.45, BLACK, { x: sx, y: 0.66, z: 0.0 }); // armrest
    m.box(0.05, 0.22, 0.05, BLACK, { x: sx, y: 0.55, z: 0.18 });
  }
  return m.geometry();
}

export function bigBellyPair() {
  const m = new Mesher();
  const unit = (x, body, label) => {
    m.boxB(0.66, 1.3, 0.66, body, { x, y: -0.12 });
    m.box(0.5, 0.36, 0.02, 0x262a2c, { x, y: 0.82, z: 0.335 });        // hopper door
    m.box(0.68, 0.06, 0.68, 0x2a2e30, { x, y: 1.21 });
    m.box(0.6, 0.03, 0.62, 0x1c2a4a, { x, y: 1.29, rx: -0.22 });         // solar panel
    m.box(0.34, 0.1, 0.02, label, { x, y: 1.05, z: 0.335 });
  };
  unit(-0.36, 0x3d5b45, 0xeeeeee);
  unit(0.36, 0x2f5a8a, 0xeeeeee);
  return m.geometry();
}

export function bikeRack(n = 4) {
  const m = new Mesher();
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.9;
    m.torus(0.3, 0.025, Math.PI, GALV, { x, y: 0.62 }, 4, 8);
    m.cyl(0.025, 0.025, 0.77, GALV, { x: x - 0.3, y: -0.15 }, 4, true);
    m.cyl(0.025, 0.025, 0.77, GALV, { x: x + 0.3, y: -0.15 }, 4, true);
  }
  return m.geometry();
}

function bike(m, x, z, ry, frame) {
  const o = (dx, dz) => ({ x: x + Math.cos(ry) * dx + Math.sin(ry) * dz, z: z - Math.sin(ry) * dx + Math.cos(ry) * dz });
  // bike along local z (front toward +z)
  for (const dz of [-0.52, 0.52]) {
    const p = o(0, dz);
    m.torus(0.33, 0.03, Math.PI * 2, 0x1a1a1a, { x: p.x, z: p.z, y: 0.35, ry: ry + Math.PI / 2 }, 4, 14);
  }
  const p1 = o(0, -0.1);
  m.box(0.06, 0.06, 0.9, frame, { x: p1.x, z: p1.z, y: 0.55, ry, rx: 0.25 });
  const p2 = o(0, 0.15);
  m.box(0.05, 0.6, 0.05, frame, { x: p2.x, z: p2.z, y: 0.52, ry, rx: -0.3 });
  const p3 = o(0, -0.3);
  m.box(0.05, 0.5, 0.05, frame, { x: p3.x, z: p3.z, y: 0.6, ry, rx: 0.15 });
  m.box(0.2, 0.05, 0.25, 0x111111, { x: p3.x, z: p3.z, y: 0.88, ry });           // saddle
  const p4 = o(0, 0.45);
  m.box(0.55, 0.03, 0.03, 0x222222, { x: p4.x, z: p4.z, y: 1.0, ry });            // bars
  m.box(0.32, 0.22, 0.26, 0x111111, { x: p4.x, z: p4.z + 0.0, y: 0.8, ry });      // basket
  const p5 = o(0, -0.05);
  m.box(0.04, 0.08, 0.5, 0xdddddd, { x: p5.x, z: p5.z, y: 0.36, ry });            // chain guard
}

/** Bluebikes station: docks along local x, bikes facing +z. */
export function bluebikeStation(n = 10, bikes = 7) {
  const m = new Mesher();
  const BLUE = 0x1f6bd1;
  const len = n * 0.8;
  m.boxB(len + 0.6, 0.06, 0.5, 0x3a3d40, { y: -0.03, z: 0.1 });      // base plate
  // kiosk
  m.boxB(0.45, 2.0, 0.3, 0x2a5fb0, { x: -len / 2 - 0.4, z: 0 });
  m.box(0.36, 0.5, 0.02, 0xdde6f0, { x: -len / 2 - 0.4, y: 1.4, z: 0.16 });
  m.box(0.75, 0.03, 0.6, 0x1c2a4a, { x: -len / 2 - 0.4, y: 2.25, rx: -0.3 });
  m.box(0.04, 0.4, 0.04, 0x666666, { x: -len / 2 - 0.4, y: 2.05 });
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + 0.4 + i * 0.8;
    m.boxB(0.14, 0.75, 0.2, 0x2b2f33, { x, z: -0.1 });
    m.box(0.1, 0.08, 0.02, 0x40c060, { x, y: 0.66, z: 0.0 });
    if (i < bikes && (i * 7) % 10 !== 3) bike(m, x, 0.7, 0, BLUE);
  }
  return m.geometry();
}

export function hydrant() {
  const m = new Mesher();
  const RED = 0xb3261e, CAP = 0xd8d8d0;
  m.cyl(0.17, 0.19, 0.25, RED, { y: -0.15 }, 10);
  m.cyl(0.13, 0.14, 0.55, RED, { y: 0.1 }, 10);
  m.cyl(0.16, 0.16, 0.06, RED, { y: 0.62 }, 10);
  m.add(new THREE.SphereGeometry(0.14, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), CAP, { y: 0.68 });
  m.cyl(0.03, 0.03, 0.06, CAP, { y: 0.8 }, 6);
  m.cyl(0.055, 0.055, 0.12, CAP, { y: 0.45, rz: Math.PI / 2, x: 0.12 }, 8);
  m.cyl(0.055, 0.055, 0.12, CAP, { y: 0.45, rz: -Math.PI / 2, x: -0.12 }, 8);
  m.cyl(0.075, 0.075, 0.12, CAP, { y: 0.4, rx: Math.PI / 2, z: 0.1 }, 8);
  return m.geometry();
}

export function parkingMeter() {
  const m = new Mesher();
  m.cyl(0.04, 0.045, 1.25, GALV_D, { y: -0.15 }, 6);
  m.boxB(0.2, 0.36, 0.16, 0x2a2d30, { y: 1.08 });
  m.box(0.14, 0.1, 0.01, 0x8fb0a0, { y: 1.33, z: 0.081 });
  m.add(new THREE.SphereGeometry(0.1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0x2a2d30, { y: 1.44, sz: 0.8 });
  return m.geometry();
}

export function newsBoxes() {
  const m = new Mesher();
  const cols = [0x1e4fa0, 0xc0392b, 0x2e7d32, 0xe0b020];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.5, c = cols[i % cols.length];
    m.boxB(0.44, 0.72, 0.42, c, { x, y: 0.28 });
    m.box(0.36, 0.3, 0.01, 0xcfd8dc, { x, y: 0.82, z: 0.215 });
    for (const sx of [-0.18, 0.18]) m.boxB(0.04, 0.45, 0.04, 0x333333, { x: x + sx, y: -0.15 });
  }
  return m.geometry();
}

export function bollard() {
  const m = new Mesher();
  m.cyl(0.11, 0.12, 1.05, BLACK, { y: -0.15 }, 10);
  m.add(new THREE.SphereGeometry(0.11, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), BLACK, { y: 0.9 });
  m.cyl(0.125, 0.125, 0.05, 0xb9a26a, { y: 0.72 }, 10);
  return m.geometry();
}

export function utilityBox() {
  const m = new Mesher();
  m.boxB(1.0, 0.15, 0.6, 0x9a9a95, { y: -0.12 });
  m.boxB(0.9, 1.35, 0.5, 0x6f7a6c, { y: 0.03 });
  m.box(0.95, 0.05, 0.55, 0x5f695d, { y: 1.4 });
  m.box(0.02, 1.0, 0.02, 0x3d443b, { y: 0.75, z: 0.255 });
  return m.geometry();
}

export function treeGrate() {
  const g = new THREE.BoxGeometry(1.5, 0.03, 1.5).translate(0, 0.005, 0);
  return g;
}

/** generic pole (galvanized) of given height, base at 0 */
export function signPole(h = 3.2) {
  const m = new Mesher();
  m.cyl(0.035, 0.035, h + 0.15, GALV, { y: -0.15 }, 6);
  return m.geometry();
}

export function acornPoleFar() {
  const m = new Mesher();
  m.cyl(0.07, 0.2, 3.9, IRON, { y: -0.15 }, 5, true);
  m.cyl(0.0, 0.22, 0.45, IRON, { y: 4.72 }, 5, true);
  return m.geometry();
}
export function acornGlobeFar() {
  const m = new Mesher();
  m.lathe([[0.12, 3.86], [0.26, 4.2], [0.2, 4.72], [0.0, 4.74]], 0xffffff, {}, 4);
  return m.geometry();
}
export function cobraPoleFar() {
  const m = new Mesher();
  m.cyl(0.08, 0.15, 9.0, GALV, { y: -0.15 }, 5);
  m.boxB(0.08, 0.08, 2.9, GALV, { y: 8.5, z: 1.4 });
  m.box(0.45, 0.18, 0.9, 0x9a9ea2, { y: 8.75, z: 2.75 });
  return m.geometry();
}
