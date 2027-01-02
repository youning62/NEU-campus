// lamps-furniture: prop models (vertex-coloured, Mesher). Convention: base at y = 0 on the surface the prop stands on,
// "front" = local +z. For lamps +z points at the road (arm / lantern side). Parts reach 0.15 m below 0 so a prop never floats.
// Every lamp comes as { pole: [near, mid, far], glow: [near, mid, far] }: pole parts use the shared furniture material,
// glow parts (glass / LED lens) use the emissive bulb material that lights up at night.
import * as THREE from 'three';
import { Mesher } from '../mesher.js';

const BLACK = 0x161718, BLACK2 = 0x232526;
const GALV = 0x8d9296, GALV_D = 0x6f7478, STEEL = 0x7c8286;
const WHITE = 0xffffff;

// ------------------------------------------------------------------ Boston cast pole + gooseneck pendant (Huntington, Fenway)
// Mapillary 1529475639240601 / 1821012959350763 / gainsb 461054911849205: black fluted cast base, slim shaft, crook arm
// from the top curving out over the curb, pendant lantern (black hood + glass bowl). Lantern bottom ~6.0 m, arm top ~7.5 m.
export const GOOSE = { arm: 1.3, lightY: 6.25, top: 7.57 };
function gooseArm(m, seg) {
  // crook: rises from pole top, bends over toward +z and drops to the lantern
  const pts = [];
  const R = 0.62, cx = 0, cz = 0.68, cy = 6.95;
  for (let i = 0; i <= seg; i++) {
    const a = Math.PI - (i / seg) * Math.PI; // from back (z = cz - R) over the top to front (z = cz + R)
    pts.push([cz + Math.cos(a) * R, cy + Math.sin(a) * R]);
  }
  for (let i = 1; i < pts.length; i++) {
    const [z0, y0] = pts[i - 1], [z1, y1] = pts[i];
    const L = Math.hypot(z1 - z0, y1 - y0);
    m.add(new THREE.CylinderGeometry(0.035, 0.035, L, 5, 1, true), BLACK, { x: cx, y: (y0 + y1) / 2, z: (z0 + z1) / 2, rx: Math.atan2(z1 - z0, y1 - y0) });
  }
  return pts[pts.length - 1];
}
export function gooseNear(brackets = false) {
  const m = new Mesher();
  // fluted cast base
  m.cyl(0.24, 0.26, 0.3, BLACK, { y: -0.15 }, 12);
  m.cyl(0.17, 0.22, 0.75, BLACK, { y: 0.15 }, 12);
  m.cyl(0.2, 0.2, 0.07, BLACK2, { y: 0.9 }, 12);
  m.cyl(0.1, 0.16, 0.45, BLACK, { y: 0.97 }, 12);
  // shaft + collars
  m.cyl(0.062, 0.088, 5.1, BLACK, { y: 1.4 }, 8);
  m.cyl(0.1, 0.1, 0.08, BLACK2, { y: 3.3 }, 8);
  m.cyl(0.095, 0.095, 0.08, BLACK2, { y: 5.75 }, 8);
  m.cyl(0.055, 0.062, 1.3, BLACK, { y: 6.5 }, 8);
  m.cyl(0.0, 0.07, 0.25, BLACK, { y: 7.8 }, 8); // finial
  // the crook joins the pole at the back: short horizontal stub to the arc start
  m.box(0.05, 0.05, 0.12, BLACK, { y: 6.95, z: 0.03 });
  const [ez, ey] = gooseArm(m, 7);
  // scroll brace under the arm
  m.add(new THREE.TorusGeometry(0.22, 0.018, 4, 10, Math.PI * 1.5), BLACK, { y: 6.55, z: 0.3, ry: Math.PI / 2 });
  // pendant hood (lantern cap) hanging from the arm end
  m.cyl(0.02, 0.02, ey - 6.85, BLACK, { y: 6.85, z: ez }, 4);
  m.lathe([[0.0, 6.88], [0.06, 6.86], [0.2, 6.68], [0.27, 6.58], [0.28, 6.54], [0.0, 6.54]], BLACK, { z: ez }, 10);
  m.cyl(0.2, 0.2, 0.04, BLACK2, { y: 6.5, z: ez }, 10);
  // banner brackets (two arms each side, perpendicular to the street)
  if (brackets) for (const s of [1, -1]) for (const y of [3.75, 5.55]) m.box(0.03, 0.03, 0.95, BLACK, { y, z: s * 0.5 });
  return m.geometry();
}
export function gooseGlowNear() {
  const m = new Mesher();
  m.lathe([[0.19, 6.5], [0.23, 6.4], [0.22, 6.22], [0.16, 6.08], [0.07, 6.0], [0.0, 5.98]], WHITE, { z: GOOSE.arm }, 10);
  return m.geometry();
}
export function gooseMid() {
  const m = new Mesher();
  m.cyl(0.18, 0.24, 1.0, BLACK, { y: -0.15 }, 6);
  m.cyl(0.06, 0.09, 5.9, BLACK, { y: 0.85 }, 5);
  m.box(0.06, 0.06, 1.0, BLACK, { y: 7.25, z: 0.55 });
  m.box(0.06, 0.6, 0.06, BLACK, { y: 6.95, z: 0.03 });
  m.cyl(0.08, 0.28, 0.32, BLACK, { y: 6.52, z: GOOSE.arm }, 6);
  return m.geometry();
}
export function gooseGlowMid() {
  const m = new Mesher();
  m.cyl(0.22, 0.08, 0.5, WHITE, { y: 6.0, z: GOOSE.arm }, 6);
  return m.geometry();
}
export function gooseFar() {
  const m = new Mesher();
  m.cyl(0.07, 0.18, 6.9, BLACK, { y: -0.15 }, 3, true);
  m.boxB(0.08, 0.08, 1.4, BLACK, { y: 6.8, z: 0.7 });
  return m.geometry();
}
export function gooseGlowFar() {
  const m = new Mesher();
  m.boxB(0.36, 0.5, 0.36, WHITE, { y: 6.0, z: GOOSE.arm });
  return m.geometry();
}

// ------------------------------------------------------------------ black post-top acorn (Huntington reservation, campus walks, Leon St)
export const ACORN = { lightY: 4.25 };
export function acornNear() {
  const m = new Mesher();
  m.cyl(0.2, 0.24, 0.25, BLACK, { y: -0.15 }, 12);
  m.cyl(0.15, 0.2, 0.6, BLACK, { y: 0.1 }, 12);
  m.cyl(0.19, 0.19, 0.07, BLACK2, { y: 0.7 }, 12);
  m.cyl(0.1, 0.15, 0.35, BLACK, { y: 0.77 }, 12);
  m.cyl(0.06, 0.08, 2.35, BLACK, { y: 1.12 }, 8);
  m.cyl(0.095, 0.095, 0.06, BLACK2, { y: 2.2 }, 8);
  m.cyl(0.09, 0.07, 0.3, BLACK, { y: 3.45 }, 8);
  m.cyl(0.16, 0.09, 0.14, BLACK, { y: 3.73 }, 10);
  m.lathe([[0.0, 4.72], [0.2, 4.72], [0.24, 4.78], [0.16, 4.86], [0.1, 4.95], [0.03, 5.1], [0, 5.15]], BLACK, {}, 10);
  for (let i = 0; i < 4; i++) m.box(0.02, 0.86, 0.02, BLACK, { y: 4.29, x: Math.cos(i * Math.PI / 2) * 0.25, z: Math.sin(i * Math.PI / 2) * 0.25 });
  return m.geometry();
}
export function acornGlowNear() {
  const m = new Mesher();
  m.lathe([[0.12, 3.86], [0.2, 3.92], [0.25, 4.1], [0.26, 4.35], [0.235, 4.55], [0.2, 4.72], [0.0, 4.74]], WHITE, {}, 10);
  return m.geometry();
}
export function acornMid() {
  const m = new Mesher();
  m.cyl(0.07, 0.2, 3.9, BLACK, { y: -0.15 }, 5);
  m.cyl(0.0, 0.22, 0.42, BLACK, { y: 4.72 }, 5);
  return m.geometry();
}
export function acornGlowMid() {
  const m = new Mesher();
  m.lathe([[0.12, 3.86], [0.26, 4.2], [0.2, 4.72], [0.0, 4.74]], WHITE, {}, 5);
  return m.geometry();
}
export function acornFar() {
  const m = new Mesher();
  m.cyl(0.07, 0.16, 4.9, BLACK, { y: -0.15 }, 3, true);
  return m.geometry();
}
export function acornGlowFar() {
  const m = new Mesher();
  m.boxB(0.44, 0.8, 0.44, WHITE, { y: 3.9 });
  return m.geometry();
}

// ------------------------------------------------------------------ galvanised cobra head (Mass Ave, Tremont, Melnea Cass ...)
export const COBRA = { arm: 2.75, lightY: 8.62 };
export function cobraNear() {
  const m = new Mesher();
  m.cyl(0.2, 0.22, 0.6, GALV_D, { y: -0.15 }, 8);
  m.cyl(0.075, 0.13, 8.6, GALV, { y: 0.4 }, 8);
  m.cyl(0.05, 0.06, 2.6, GALV, { y: 8.4, rx: Math.PI / 2 - 0.12 }, 6);
  m.add(new THREE.SphereGeometry(0.32, 10, 6), 0x9a9ea2, { y: 8.78, z: COBRA.arm, sx: 0.8, sy: 0.32, sz: 1.5 });
  return m.geometry();
}
export function cobraGlowNear() {
  const m = new Mesher();
  m.add(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 10).scale(0.85, 1, 1.6), WHITE, { y: 8.66, z: COBRA.arm + 0.03 });
  return m.geometry();
}
export function cobraMid() {
  const m = new Mesher();
  m.cyl(0.08, 0.15, 9.0, GALV, { y: -0.15 }, 5);
  m.boxB(0.08, 0.08, 2.9, GALV, { y: 8.5, z: 1.4 });
  m.box(0.45, 0.18, 0.9, 0x9a9ea2, { y: 8.75, z: COBRA.arm });
  return m.geometry();
}
export function cobraGlowMid() {
  const m = new Mesher();
  m.box(0.36, 0.04, 0.6, WHITE, { y: 8.65, z: COBRA.arm });
  return m.geometry();
}
export function cobraFar() {
  const m = new Mesher();
  m.cyl(0.08, 0.15, 9.0, GALV, { y: -0.15 }, 3, true);
  m.box(0.4, 0.2, 3.2, 0x9a9ea2, { y: 8.7, z: 1.6 });
  return m.geometry();
}

// ------------------------------------------------------------------ slim modern steel pole + flat LED head (Ruggles St, Columbus, Forsyth S)
// ruggles-st_3041073179563831: tall slim tapered grey pole, short arm, thin rectangular LED luminaire.
export const LED = { arm: 1.55, lightY: 8.45 };
export function ledNear() {
  const m = new Mesher();
  m.cyl(0.17, 0.17, 0.35, 0x9a9c9a, { y: -0.15 }, 8); // concrete footing collar
  m.cyl(0.06, 0.11, 8.5, STEEL, { y: 0.2 }, 8);
  m.cyl(0.035, 0.04, 1.5, STEEL, { y: 8.55, rx: Math.PI / 2 - 0.05 }, 6);
  m.boxB(0.34, 0.09, 0.72, 0x5d6266, { y: 8.5, z: LED.arm });
  return m.geometry();
}
export function ledGlowNear() {
  const m = new Mesher();
  m.box(0.28, 0.02, 0.6, WHITE, { y: 8.49, z: LED.arm });
  return m.geometry();
}
export function ledMid() {
  const m = new Mesher();
  m.cyl(0.06, 0.12, 8.8, STEEL, { y: -0.15 }, 5);
  m.boxB(0.06, 0.06, 1.5, STEEL, { y: 8.55, z: 0.75 });
  m.boxB(0.34, 0.09, 0.72, 0x5d6266, { y: 8.5, z: LED.arm });
  return m.geometry();
}
export function ledGlowMid() {
  const m = new Mesher();
  m.box(0.28, 0.02, 0.6, WHITE, { y: 8.49, z: LED.arm });
  return m.geometry();
}
export function ledFar() {
  const m = new Mesher();
  m.cyl(0.06, 0.13, 8.9, STEEL, { y: -0.15 }, 3, true);
  m.box(0.34, 0.12, 2.0, 0x5d6266, { y: 8.55, z: 1.0 });
  return m.geometry();
}

// ------------------------------------------------------------------ furniture
export function bench() {
  const m = new Mesher();
  const WOOD = 0x8a5a36, WOOD2 = 0x7a4f30;
  for (let i = 0; i < 4; i++) m.box(1.8, 0.035, 0.09, i % 2 ? WOOD : WOOD2, { y: 0.45, z: -0.18 + i * 0.105 });
  for (let i = 0; i < 3; i++) m.box(1.8, 0.09, 0.035, i % 2 ? WOOD : WOOD2, { y: 0.62 + i * 0.12, z: -0.27 - i * 0.02, rx: -0.15 });
  for (const sx of [-0.75, 0.75]) {
    m.box(0.06, 0.6, 0.06, BLACK, { x: sx, y: 0.15, z: 0.17 });
    m.box(0.06, 1.05, 0.06, BLACK, { x: sx, y: 0.37, z: -0.25, rx: -0.12 });
    m.box(0.06, 0.05, 0.5, BLACK, { x: sx, y: 0.42, z: -0.04 });
    m.box(0.06, 0.04, 0.45, BLACK, { x: sx, y: 0.66, z: 0.0 });
  }
  return m.geometry();
}
export function benchFar() {
  const m = new Mesher();
  m.boxB(1.8, 0.1, 0.45, 0x7a4f30, { y: 0.4 });
  m.box(1.8, 0.35, 0.06, 0x7a4f30, { y: 0.75, z: -0.25 });
  m.boxB(1.6, 0.42, 0.06, BLACK, { y: -0.05 });
  return m.geometry();
}

/** BigBelly solar compactor pair: trash (dark green/charcoal) + recycling (blue). Front (hopper) = +z. */
export function bigBellyPair() {
  const m = new Mesher();
  const unit = (x, body, label) => {
    m.boxB(0.64, 1.28, 0.66, body, { x, y: -0.12 });
    m.box(0.48, 0.34, 0.02, 0x262a2c, { x, y: 0.84, z: 0.335 });
    m.box(0.66, 0.06, 0.68, 0x2a2e30, { x, y: 1.19 });
    m.box(0.58, 0.03, 0.62, 0x1c2a4a, { x, y: 1.27, rx: -0.22 });
    m.box(0.32, 0.09, 0.02, label, { x, y: 1.06, z: 0.335 });
  };
  unit(-0.34, 0x34483c, 0xeeeeee);
  unit(0.34, 0x2a5a90, 0xeeeeee);
  return m.geometry();
}
export function bigBellyFar() {
  const m = new Mesher();
  m.boxB(0.64, 1.3, 0.66, 0x34483c, { x: -0.34, y: -0.12 });
  m.boxB(0.64, 1.3, 0.66, 0x2a5a90, { x: 0.34, y: -0.12 });
  return m.geometry();
}

/** inverted-U (hoop) racks, galvanised: n hoops along local x */
export function hoopRack(n = 4) {
  const m = new Mesher();
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.9;
    m.torus(0.3, 0.025, Math.PI, GALV, { x, y: 0.62 }, 4, 8);
    m.cyl(0.025, 0.025, 0.77, GALV, { x: x - 0.3, y: -0.15 }, 4, true);
    m.cyl(0.025, 0.025, 0.77, GALV, { x: x + 0.3, y: -0.15 }, 4, true);
  }
  return m.geometry();
}
export function hoopRackFar(n = 4) {
  const m = new Mesher();
  m.boxB((n - 1) * 0.9 + 0.65, 0.9, 0.05, GALV, { y: -0.15 });
  return m.geometry();
}
/** Boston post-and-ring bike hitch, black (Huntington sidewalks, station-ne refs): ring in the local x-y plane */
export function hitch() {
  const m = new Mesher();
  m.cyl(0.03, 0.03, 1.05, BLACK, { y: -0.15 }, 6);
  m.torus(0.24, 0.018, Math.PI * 2, BLACK, { y: 0.5 }, 4, 14);
  m.cyl(0.04, 0.04, 0.04, BLACK, { y: 0.9 }, 6);
  return m.geometry();
}
export function hitchFar() {
  const m = new Mesher();
  m.boxB(0.06, 1.05, 0.06, BLACK, { y: -0.15 });
  m.box(0.5, 0.5, 0.03, BLACK, { y: 0.5 });
  return m.geometry();
}

function bike(m, x, z, ry, frame, far = false) {
  const o = (dx, dz) => ({ x: x + Math.cos(ry) * dx + Math.sin(ry) * dz, z: z - Math.sin(ry) * dx + Math.cos(ry) * dz });
  for (const dz of [-0.52, 0.52]) {
    const p = o(0, dz);
    if (far) m.box(0.04, 0.66, 0.66, 0x1a1a1a, { x: p.x, z: p.z, y: 0.35, ry });
    else m.torus(0.33, 0.03, Math.PI * 2, 0x1a1a1a, { x: p.x, z: p.z, y: 0.35, ry: ry + Math.PI / 2 }, 3, 12);
  }
  const p1 = o(0, -0.1);
  m.box(0.06, 0.06, 0.9, frame, { x: p1.x, z: p1.z, y: 0.55, ry, rx: 0.25 });
  if (far) return;
  const p2 = o(0, 0.15);
  m.box(0.05, 0.6, 0.05, frame, { x: p2.x, z: p2.z, y: 0.52, ry, rx: -0.3 });
  const p3 = o(0, -0.3);
  m.box(0.05, 0.5, 0.05, frame, { x: p3.x, z: p3.z, y: 0.6, ry, rx: 0.15 });
  m.box(0.2, 0.05, 0.25, 0x111111, { x: p3.x, z: p3.z, y: 0.88, ry });
  const p4 = o(0, 0.45);
  m.box(0.55, 0.03, 0.03, 0x222222, { x: p4.x, z: p4.z, y: 1.0, ry });
  m.box(0.34, 0.2, 0.28, 0x1f6bd1, { x: p4.x, z: p4.z, y: 0.8, ry });          // front basket/plate panel (blue)
  const p5 = o(0, -0.05);
  m.box(0.04, 0.1, 0.55, 0xdde3ea, { x: p5.x, z: p5.z, y: 0.36, ry });          // white chain guard / fender
}
// Bluebikes: one instance per dock (base plate + dock post [+ bike]); docks spaced 0.8 m along local x, bikes toward +z.
export const BB_SPACING = 0.8;
export function bbDock(withBike) {
  const m = new Mesher();
  m.boxB(BB_SPACING, 0.05, 0.6, 0x3a3d40, { y: -0.02, z: -0.05 });
  m.boxB(0.15, 0.72, 0.22, 0x2b2f33, { z: -0.2 });
  m.box(0.1, 0.08, 0.02, 0x40c060, { y: 0.62, z: -0.09 });
  if (withBike) bike(m, 0, 0.55, 0, 0xc9ced6);
  return m.geometry();
}
export function bbDockFar(withBike) {
  const m = new Mesher();
  m.boxB(0.15, 0.72, 0.22, 0x2b2f33, { z: -0.2 });
  if (withBike) bike(m, 0, 0.55, 0, 0xc9ced6, true);
  return m.geometry();
}
export function bbKiosk() {
  const m = new Mesher();
  m.boxB(0.9, 0.05, 0.7, 0x3a3d40, { y: -0.02 });
  m.boxB(0.45, 2.0, 0.3, 0x2a5fb0, { z: -0.05 });
  m.box(0.36, 0.5, 0.02, 0xdde6f0, { y: 1.4, z: 0.11 });
  m.box(0.34, 0.3, 0.02, 0x1f3f80, { y: 0.9, z: 0.11 });
  m.box(0.75, 0.03, 0.6, 0x1c2a4a, { y: 2.25, rx: -0.3 });
  m.box(0.04, 0.4, 0.04, 0x666666, { y: 2.05 });
  return m.geometry();
}
export function bbKioskFar() {
  const m = new Mesher();
  m.boxB(0.45, 2.2, 0.3, 0x2a5fb0, { z: -0.05 });
  return m.geometry();
}

/** Boston (BWSC) hydrant: red body; cap = silver or red. Pumper nozzle = +z (toward the road). */
export function hydrant(cap, body = 0xb3261e) {
  const m = new Mesher();
  const RED = body;
  m.cyl(0.17, 0.19, 0.25, RED, { y: -0.15 }, 10);
  m.cyl(0.13, 0.14, 0.55, RED, { y: 0.1 }, 10);
  m.cyl(0.16, 0.16, 0.06, RED, { y: 0.62 }, 10);
  m.add(new THREE.SphereGeometry(0.14, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), cap, { y: 0.68 });
  m.cyl(0.03, 0.03, 0.06, cap, { y: 0.8 }, 6);
  m.cyl(0.055, 0.055, 0.12, cap, { y: 0.45, rz: Math.PI / 2, x: 0.12 }, 8);
  m.cyl(0.055, 0.055, 0.12, cap, { y: 0.45, rz: -Math.PI / 2, x: -0.12 }, 8);
  m.cyl(0.075, 0.075, 0.12, cap, { y: 0.4, rx: Math.PI / 2, z: 0.1 }, 8);
  return m.geometry();
}
export function hydrantFar(body = 0xb3261e) {
  const m = new Mesher();
  m.cyl(0.13, 0.16, 0.95, body, { y: -0.15 }, 5);
  return m.geometry();
}

/** single-space meter (Boston IPS head: charcoal with solar cap), display toward +z (sidewalk) */
export function meter() {
  const m = new Mesher();
  m.cyl(0.035, 0.04, 1.25, GALV_D, { y: -0.15 }, 6);
  m.boxB(0.2, 0.34, 0.15, 0x2a2d30, { y: 1.08 });
  m.box(0.13, 0.09, 0.01, 0x8fb0a0, { y: 1.3, z: 0.076 });
  m.box(0.12, 0.05, 0.01, 0xd8b020, { y: 1.16, z: 0.076 });
  m.box(0.21, 0.03, 0.17, 0x1c2a4a, { y: 1.44, rx: -0.25 });
  return m.geometry();
}
export function meterFar() {
  const m = new Mesher();
  m.boxB(0.05, 1.2, 0.05, GALV_D, { y: -0.15 });
  m.boxB(0.2, 0.38, 0.15, 0x2a2d30, { y: 1.06 });
  return m.geometry();
}
/** multi-space pay station kiosk (Parkeon/Flowbird): grey cabinet with solar panel */
export function kiosk() {
  const m = new Mesher();
  m.boxB(0.42, 1.55, 0.3, 0x3a3f44, { y: -0.12 });
  m.box(0.3, 0.22, 0.01, 0x9ab0c0, { y: 1.15, z: 0.152 });
  m.box(0.2, 0.12, 0.01, 0xd8b020, { y: 0.85, z: 0.152 });
  m.box(0.5, 0.04, 0.42, 0x1c2a4a, { y: 1.5, rx: -0.3 });
  return m.geometry();
}
export function newsBoxes() {
  const m = new Mesher();
  const cols = [0x1e4fa0, 0xc0392b, 0x2e7d32];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.5;
    m.boxB(0.44, 0.72, 0.42, cols[i], { x, y: 0.28 });
    m.box(0.36, 0.3, 0.01, 0xcfd8dc, { x, y: 0.82, z: 0.215 });
    for (const sx of [-0.18, 0.18]) m.boxB(0.04, 0.45, 0.04, 0x333333, { x: x + sx, y: -0.15 });
  }
  return m.geometry();
}
export function newsFar() {
  const m = new Mesher();
  m.boxB(1.45, 1.15, 0.42, 0x6a4040, { y: -0.15 });
  return m.geometry();
}
/** black steel bollard (Leon St / campus path ends) */
export function bollard() {
  const m = new Mesher();
  m.cyl(0.1, 0.1, 1.05, BLACK, { y: -0.15 }, 8);
  m.add(new THREE.SphereGeometry(0.1, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2), BLACK, { y: 0.9 });
  m.cyl(0.11, 0.11, 0.04, BLACK2, { y: 0.75 }, 8);
  return m.geometry();
}
export function bollardFar() {
  const m = new Mesher();
  m.boxB(0.18, 1.1, 0.18, BLACK, { y: -0.15 });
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
export function utilityBoxFar() {
  const m = new Mesher();
  m.boxB(0.9, 1.5, 0.5, 0x6f7a6c, { y: -0.12 });
  return m.geometry();
}

// ------------------------------------------------------------------ NEU campus-map point props (2026-12-18)
/** 3D wave rack segment (galvanised serpentine, ~9 spaces, 2.4 m along local x) */
export const WAVE_LEN = 2.4;
export function waveRack(far = false) {
  const m = new Mesher();
  if (far) { m.boxB(WAVE_LEN, 0.9, 0.06, GALV, { y: -0.15 }); return m.geometry(); }
  const n = 5;
  for (let i = 0; i < n; i++) {
    const x = -WAVE_LEN / 2 + 0.24 + i * ((WAVE_LEN - 0.48) / (n - 1));
    m.torus(0.24, 0.024, Math.PI, GALV, { x, y: 0.63, rz: i % 2 ? Math.PI : 0, ...(i % 2 ? { y: 0.17 } : {}) }, 4, 8);
    m.cyl(0.024, 0.024, 0.8, GALV, { x: x - 0.24, y: -0.15 }, 4, true);
  }
  m.cyl(0.024, 0.024, 0.8, GALV, { x: WAVE_LEN / 2 - 0.0, y: -0.15 }, 4, true);
  return m.geometry();
}
/** grid / comb rack (low galvanised frame with vertical bars), 2.4 m */
export function gridRack(far = false) {
  const m = new Mesher();
  if (far) { m.boxB(2.4, 0.5, 0.4, GALV, { y: -0.05 }); return m.geometry(); }
  for (const z of [-0.2, 0.2]) m.box(2.4, 0.04, 0.04, GALV, { y: 0.05, z });
  m.box(2.4, 0.04, 0.04, GALV, { y: 0.45 });
  for (let i = 0; i < 11; i++) m.box(0.025, 0.42, 0.025, GALV, { x: -1.2 + 0.12 + i * 0.216, y: 0.25 });
  for (const x of [-1.2, 1.2]) m.box(0.04, 0.45, 0.44, GALV, { x, y: 0.25 });
  return m.geometry();
}
/** single U (hoop) for U-rack rows */
export function uHoop() {
  const m = new Mesher();
  m.torus(0.3, 0.025, Math.PI, GALV, { y: 0.62 }, 4, 8);
  m.cyl(0.025, 0.025, 0.77, GALV, { x: -0.3, y: -0.15 }, 4, true);
  m.cyl(0.025, 0.025, 0.77, GALV, { x: 0.3, y: -0.15 }, 4, true);
  return m.geometry();
}
export function uHoopFar() {
  const m = new Mesher();
  m.boxB(0.65, 0.92, 0.05, GALV, { y: -0.15 });
  return m.geometry();
}
/** blue-light emergency phone tower: slim black column, red-white "EMERGENCY" band, call box, blue beacon on top (~2.9 m) */
export function phoneTower() {
  const m = new Mesher();
  m.boxB(0.42, 0.12, 0.42, 0x9a9c9a, { y: -0.12 });
  m.boxB(0.3, 2.55, 0.3, 0x1d1f21, { y: 0 });
  m.box(0.31, 0.32, 0.31, 0xe8e8e8, { y: 2.2 });          // white "EMERGENCY" band
  m.box(0.312, 0.08, 0.312, 0xc8102e, { y: 2.2 });
  m.box(0.22, 0.36, 0.04, 0x8a9096, { y: 1.35, z: 0.165 }); // call box face plate
  m.box(0.08, 0.08, 0.02, 0xd02020, { y: 1.42, z: 0.19 });  // call button
  m.cyl(0.17, 0.17, 0.05, 0x1d1f21, { y: 2.55 }, 8);
  m.cyl(0.04, 0.12, 0.05, 0x1d1f21, { y: 2.88 }, 8);
  return m.geometry();
}
export function phoneTowerFar() {
  const m = new Mesher();
  m.boxB(0.3, 2.6, 0.3, 0x1d1f21, { y: -0.12 });
  m.box(0.31, 0.3, 0.31, 0xe8e8e8, { y: 2.2 });
  return m.geometry();
}
export const BLUE_LIGHT = 0x2a6dff;
export function phoneTowerGlow() {
  const m = new Mesher();
  m.cyl(0.12, 0.12, 0.28, BLUE_LIGHT, { y: 2.6 }, 8);
  return m.geometry();
}
export function phoneTowerGlowFar() {
  const m = new Mesher();
  m.boxB(0.24, 0.3, 0.24, BLUE_LIGHT, { y: 2.6 });
  return m.geometry();
}
/** wall-mounted emergency phone: call box on the wall with a blue lamp above; back of the box at local z = 0 */
export function phoneWall() {
  const m = new Mesher();
  m.boxB(0.3, 0.5, 0.12, 0xd8d8d0, { y: 1.15, z: 0.06 });
  m.box(0.2, 0.3, 0.02, 0x8a9096, { y: 1.42, z: 0.13 });
  m.box(0.08, 0.08, 0.02, 0xd02020, { y: 1.3, z: 0.14 });
  return m.geometry();
}
export function phoneWallGlow() {
  const m = new Mesher();
  m.cyl(0.08, 0.08, 0.16, BLUE_LIGHT, { y: 1.72, z: 0.08 }, 8);
  return m.geometry();
}
/** bike repair station (Dero Fixit style): stand with hanger arms, tethered tools, pump beside */
export function repairStation() {
  const m = new Mesher();
  m.boxB(0.5, 0.1, 0.35, 0x9a9c9a, { y: -0.12, x: 0.15 });
  m.boxB(0.12, 1.25, 0.16, 0x2f6d3a, { y: -0.05 });
  m.boxB(0.3, 0.6, 0.06, 0x2f6d3a, { y: 0.75, z: 0.1 });
  for (const s of [-1, 1]) m.box(0.03, 0.03, 0.32, 0x8d9296, { x: s * 0.07, y: 1.25, z: 0.16 });
  for (let i = 0; i < 4; i++) m.box(0.015, 0.25, 0.015, 0x888888, { x: -0.1 + i * 0.065, y: 0.55, z: 0.14 });
  m.cyl(0.05, 0.05, 0.85, 0x2f6d3a, { x: 0.38, y: -0.05 }, 6);
  m.box(0.12, 0.12, 0.05, 0xcccccc, { x: 0.38, y: 0.75, z: 0.04 });
  return m.geometry();
}
/** Boston curbside compost bin (Project Oscar style): green bin with white lid, ~1.25 m */
export function compostBin() {
  const m = new Mesher();
  m.boxB(0.9, 1.1, 0.8, 0x2e7d32, { y: -0.12 });
  m.boxB(0.94, 0.12, 0.84, 0xeeeeee, { y: 0.98 });
  m.box(0.5, 0.25, 0.02, 0xffffff, { y: 0.6, z: 0.41 });
  return m.geometry();
}

// ================================================================== west campus region (region.js / sites.js)
// Twin acorn post-top (Ruggles St north side, Tavern Way: panos 1496535709000707 / 1859391875381853, detection crops
// 1525944447964567 / 1376874803769987): the acorn post with a taller shaft, a crossarm with two scrolls and two acorn
// heads 2 x span apart. lightY = globe centre. The glass pair stays inside a 0.9 m bounding sphere (one lamp pool).
export const ACORN2 = { lightY: 4.6, span: 0.55, lift: 0.28 };
export function acorn2Near() {
  const m = new Mesher(), S = ACORN2.span, L = ACORN2.lift;
  m.cyl(0.2, 0.24, 0.25, BLACK, { y: -0.15 }, 12);
  m.cyl(0.15, 0.2, 0.6, BLACK, { y: 0.1 }, 12);
  m.cyl(0.19, 0.19, 0.07, BLACK2, { y: 0.7 }, 12);
  m.cyl(0.1, 0.15, 0.35, BLACK, { y: 0.77 }, 12);
  m.cyl(0.065, 0.085, 2.62, BLACK, { y: 1.12 }, 8);
  m.cyl(0.1, 0.1, 0.06, BLACK2, { y: 2.3 }, 8);
  m.cyl(0.11, 0.07, 0.2, BLACK, { y: 3.72 }, 8);
  m.box(2 * S + 0.08, 0.07, 0.07, BLACK, { y: 3.93 });
  for (const s of [-1, 1]) m.torus(0.15, 0.018, Math.PI, BLACK, { x: s * 0.26, y: 3.9, rz: Math.PI }, 4, 8);
  for (const s of [-1, 1]) {
    const x = s * S;
    m.cyl(0.05, 0.05, 0.12, BLACK, { x, y: 3.93 }, 8);
    m.cyl(0.16, 0.09, 0.14, BLACK, { x, y: 3.73 + L }, 10);
    m.lathe([[0.0, 4.72 + L], [0.2, 4.72 + L], [0.24, 4.78 + L], [0.16, 4.86 + L], [0.1, 4.95 + L], [0.03, 5.1 + L], [0, 5.15 + L]], BLACK, { x }, 10);
    for (let i = 0; i < 4; i++) m.box(0.02, 0.86, 0.02, BLACK, { y: 4.29 + L, x: x + Math.cos(i * Math.PI / 2) * 0.25, z: Math.sin(i * Math.PI / 2) * 0.25 });
  }
  return m.geometry();
}
export function acorn2GlowNear() {
  const m = new Mesher(), L = ACORN2.lift;
  for (const s of [-1, 1]) m.lathe([[0.12, 3.86 + L], [0.2, 3.92 + L], [0.25, 4.1 + L], [0.26, 4.35 + L], [0.235, 4.55 + L], [0.2, 4.72 + L], [0.0, 4.74 + L]], WHITE, { x: s * ACORN2.span }, 10);
  return m.geometry();
}
export function acorn2Far() {
  const m = new Mesher(), S = ACORN2.span;
  m.cyl(0.07, 0.16, 4.1, BLACK, { y: -0.15 }, 3, true);
  m.box(2 * S + 0.08, 0.08, 0.08, BLACK, { y: 3.93 });
  for (const s of [-1, 1]) m.cyl(0.0, 0.2, 0.4, BLACK, { x: s * S, y: 5.0 }, 4);
  return m.geometry();
}
export function acorn2GlowFar() {
  const m = new Mesher();
  for (const s of [-1, 1]) m.boxB(0.36, 0.8, 0.36, WHITE, { x: s * ACORN2.span, y: 4.18 });
  return m.geometry();
}

/** slatted backed bench (West Village white benches; metal = aluminium with arm rests). Front (sitter faces) = +z. */
export function benchSlat(slat, frame, arms = false) {
  const m = new Mesher();
  for (let i = 0; i < 5; i++) m.box(1.8, 0.035, 0.075, slat, { y: 0.45, z: -0.2 + i * 0.09 });
  for (let i = 0; i < 4; i++) m.box(1.8, 0.075, 0.03, slat, { y: 0.58 + i * 0.1, z: -0.27 - i * 0.02, rx: -0.15 });
  for (const sx of [-0.78, 0.78]) {
    m.box(0.055, 0.6, 0.055, frame, { x: sx, y: 0.15, z: 0.15 });
    m.box(0.055, 1.0, 0.055, frame, { x: sx, y: 0.38, z: -0.27, rx: -0.12 });
    m.box(0.055, 0.05, 0.5, frame, { x: sx, y: 0.41, z: -0.04 });
    if (arms) { m.box(0.06, 0.04, 0.5, frame, { x: sx, y: 0.68, z: -0.02 }); m.box(0.04, 0.24, 0.04, frame, { x: sx, y: 0.56, z: 0.18 }); }
  }
  return m.geometry();
}
export function benchSlatFar(slat) {
  const m = new Mesher();
  m.boxB(1.8, 0.08, 0.45, slat, { y: 0.41 });
  m.box(1.8, 0.38, 0.05, slat, { y: 0.74, z: -0.28 });
  m.boxB(1.6, 0.41, 0.05, 0x3a3c3e, { y: -0.05 });
  return m.geometry();
}
/** black square panelled litter can with a flat lid and a dome hood opening on +z (~1.0 m) */
export function litterCan() {
  const m = new Mesher();
  m.boxB(0.6, 0.92, 0.6, 0x1c1d1f, { y: -0.12 });
  for (const [x, z, ry] of [[0, 0.301, 0], [0, -0.301, 0], [0.301, 0, Math.PI / 2], [-0.301, 0, Math.PI / 2]]) m.box(0.46, 0.62, 0.012, 0x2a2c2e, { x, z, y: 0.38, ry });
  m.boxB(0.66, 0.07, 0.66, 0x161718, { y: 0.8 });
  m.box(0.34, 0.1, 0.02, 0x050505, { y: 0.72, z: 0.305 });
  return m.geometry();
}
/** round black slatted metal litter bin (~0.9 m) */
export function litterCanRound() {
  const m = new Mesher();
  m.cyl(0.29, 0.27, 0.95, 0x1c1d1f, { y: -0.12 }, 14);
  for (const y of [0.05, 0.7]) m.cyl(0.3, 0.3, 0.05, 0x111213, { y }, 14);
  m.cyl(0.31, 0.31, 0.05, 0x161718, { y: 0.83 }, 14);
  return m.geometry();
}
export function litterCanFar() {
  const m = new Mesher();
  m.boxB(0.6, 0.98, 0.6, 0x1c1d1f, { y: -0.12 });
  return m.geometry();
}
/** bollard light: black column ~1 m, louvred head, glass band in litterglow (bollardLightGlow) */
export function bollardLight() {
  const m = new Mesher();
  m.cyl(0.1, 0.11, 0.87, BLACK, { y: -0.15 }, 10);
  for (const y of [0.74, 0.8, 0.86]) m.cyl(0.108, 0.108, 0.022, BLACK2, { y }, 10);
  for (let i = 0; i < 4; i++) m.box(0.02, 0.18, 0.02, BLACK, { x: Math.cos(i * Math.PI / 2) * 0.1, z: Math.sin(i * Math.PI / 2) * 0.1, y: 0.81 });
  m.cyl(0.115, 0.115, 0.06, BLACK, { y: 0.9 }, 10);
  m.cyl(0.0, 0.115, 0.04, BLACK, { y: 0.96 }, 10);
  return m.geometry();
}
export function bollardLightFar() {
  const m = new Mesher();
  m.boxB(0.2, 1.1, 0.2, BLACK, { y: -0.15 });
  return m.geometry();
}
export function bollardLightGlow() {
  const m = new Mesher();
  m.cyl(0.09, 0.09, 0.17, WHITE, { y: 0.72 }, 8);
  return m.geometry();
}
/** Adirondack chair (movable, West Village lawns), slatted, reclined back; front = +z */
export function adirondack(col) {
  const m = new Mesher();
  for (let i = 0; i < 5; i++) m.box(0.56, 0.02, 0.09, col, { y: 0.36 - i * 0.02, z: 0.22 - i * 0.11, rx: 0.18 });
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.12; m.box(0.09, 0.8, 0.02, col, { x, y: 0.72, z: -0.36, rx: -0.42, rz: -x * 0.15 }); }
  for (const s of [-1, 1]) {
    m.box(0.04, 0.38, 0.05, col, { x: s * 0.32, y: 0.19, z: 0.3 });
    m.box(0.04, 0.05, 0.8, col, { x: s * 0.3, y: 0.28, z: -0.02, rx: 0.15 });
    m.box(0.14, 0.02, 0.62, col, { x: s * 0.36, y: 0.6, z: 0.02 });
    m.box(0.04, 0.3, 0.04, col, { x: s * 0.36, y: 0.45, z: 0.28 });
  }
  return m.geometry();
}
export function adirondackFar(col) {
  const m = new Mesher();
  m.boxB(0.66, 0.36, 0.7, col, { y: 0 });
  m.box(0.56, 0.7, 0.05, col, { y: 0.7, z: -0.36, rx: -0.42 });
  return m.geometry();
}
/** Bluebikes station map board: blue panel on two posts, map face on +z */
export function bbMapBoard() {
  const m = new Mesher();
  for (const s of [-1, 1]) m.boxB(0.08, 2.25, 0.08, 0x2a5fb0, { x: s * 0.42, y: -0.12 });
  m.boxB(0.96, 1.3, 0.08, 0x2a5fb0, { y: 0.85 });
  m.box(0.8, 1.1, 0.01, 0xdde6f0, { y: 1.5, z: 0.045 });
  m.box(0.8, 0.12, 0.012, 0x1f3f80, { y: 2.0, z: 0.046 });
  return m.geometry();
}
/** square concrete planter with soil and a clipped shrub */
export function planterBox() {
  const m = new Mesher();
  m.boxB(1.2, 0.72, 1.2, 0xa8a49c, { y: -0.12 });
  m.boxB(1.06, 0.05, 1.06, 0x4a3828, { y: 0.56 });
  m.add(new THREE.SphereGeometry(0.5, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0x3f5f34, { y: 0.58, sy: 0.9 });
  return m.geometry();
}
