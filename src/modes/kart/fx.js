// Campus Kart: particle sprites (drift sparks, boost flames, tyre smoke, hit stars). Two THREE.Points pools — additive
// (sparks / flames) and alpha-blended (smoke) — with a tiny shader: round soft sprites, per-particle colour, size and
// alpha. Simulated in the fixed step (spawn / move / fade), uploaded to the GPU once per rendered frame.
import * as THREE from 'three';

const VERT = `
attribute float aSize; attribute float aAlpha; attribute vec3 aColor;
varying float vAlpha; varying vec3 vColor;
uniform float uScale; uniform float uMaxPx;
void main() {
  vAlpha = aAlpha; vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = min(aSize * uScale / max(0.5, -mv.z), uMaxPx); // capped: big sprites right at the camera cost fill rate
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = `
varying float vAlpha; varying vec3 vColor;
uniform float uSoft;
void main() {
  vec2 c = gl_PointCoord - 0.5; float d = length(c);
  float a = smoothstep(0.5, uSoft, d) * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor, a);
  #include <colorspace_fragment>
}`;

function pool(n, additive, soft) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), alpha = new Float32Array(n);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const m = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uScale: { value: 600 }, uSoft: { value: soft }, uMaxPx: { value: 64 } },
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = additive ? 10 : 9;
  // simulation state
  const S = { n, next: 0, life: new Float32Array(n), max: new Float32Array(n), vel: new Float32Array(n * 3), grow: new Float32Array(n), drag: new Float32Array(n), grav: new Float32Array(n), a0: new Float32Array(n), s0: new Float32Array(n), cr: new Float32Array(n * 3) };
  return { pts, g, pos, col, size, alpha, S };
}

export function createFX(group) {
  const add = pool(700, true, 0.05), smoke = pool(400, false, 0.15);
  group.add(add.pts, smoke.pts);
  const _c = new THREE.Color();
  function emit(P, x, y, z, vx, vy, vz, color, life, size, { grow = 0, drag = 1, grav = 0, alpha = 1 } = {}) {
    const S = P.S, i = S.next; S.next = (S.next + 1) % S.n;
    P.pos[i * 3] = x; P.pos[i * 3 + 1] = y; P.pos[i * 3 + 2] = z;
    S.vel[i * 3] = vx; S.vel[i * 3 + 1] = vy; S.vel[i * 3 + 2] = vz;
    _c.set(color); P.col[i * 3] = _c.r; P.col[i * 3 + 1] = _c.g; P.col[i * 3 + 2] = _c.b;
    S.life[i] = life; S.max[i] = life; S.grow[i] = grow; S.drag[i] = drag; S.grav[i] = grav; S.a0[i] = alpha; S.s0[i] = size;
    P.size[i] = size; P.alpha[i] = alpha;
  }
  function stepPool(P, dt) {
    const S = P.S;
    for (let i = 0; i < S.n; i++) {
      if (S.life[i] <= 0) continue;
      S.life[i] -= dt;
      if (S.life[i] <= 0) { P.alpha[i] = 0; P.size[i] = 0; continue; }
      const k = Math.exp(-S.drag[i] * dt);
      S.vel[i * 3] *= k; S.vel[i * 3 + 1] = S.vel[i * 3 + 1] * k - S.grav[i] * dt; S.vel[i * 3 + 2] *= k;
      P.pos[i * 3] += S.vel[i * 3] * dt; P.pos[i * 3 + 1] += S.vel[i * 3 + 1] * dt; P.pos[i * 3 + 2] += S.vel[i * 3 + 2] * dt;
      const t = S.life[i] / S.max[i];
      P.alpha[i] = S.a0[i] * t; P.size[i] = S.s0[i] * (1 + S.grow[i] * (1 - t));
    }
  }
  let rnd = Math.random; // visual only (the race simulation has its own seeded RNG)
  return {
    setRandom(f) { rnd = f; },
    /** drift sparks at a wheel, tier colour; size / spread grow with the tier */
    sparks(x, y, z, color, dirx, dirz, n = 2, size = 1) {
      for (let j = 0; j < n; j++) emit(add, x, y + 0.1, z, dirx * (2 + rnd() * 3) * size + (rnd() - 0.5) * 3 * size, 1.5 + rnd() * 3 * size, dirz * (2 + rnd() * 3) * size + (rnd() - 0.5) * 3 * size, color, 0.25 + rnd() * 0.25 * size, (0.22 + rnd() * 0.12) * size, { drag: 2, grav: 9 });
    },
    /** boost flame at the exhaust, along -forward */
    flame(x, y, z, bx, bz, strong = 1) {
      emit(add, x, y, z, bx * (6 + rnd() * 3), 0.4 + rnd() * 0.6, bz * (6 + rnd() * 3), rnd() < 0.4 ? '#fff2b0' : '#ff7a1a', 0.14 + rnd() * 0.1, 0.55 * strong, { grow: -0.5, drag: 3 });
      emit(add, x, y, z, bx * 3, 0.2, bz * 3, '#4aa8ff', 0.08, 0.35 * strong, { drag: 4 });
    },
    /** tyre smoke (drift, hard braking, off-road dust uses a brown tone) */
    smoke(x, y, z, color = '#d9d9d9', vx = 0, vz = 0) {
      emit(smoke, x + (rnd() - 0.5) * 0.3, y + 0.15, z + (rnd() - 0.5) * 0.3, vx * 0.3 + (rnd() - 0.5), 0.6 + rnd() * 0.5, vz * 0.3 + (rnd() - 0.5), color, 0.6 + rnd() * 0.4, 0.55, { grow: 1.6, drag: 1.5, alpha: 0.22 });
    },
    /** burst (hits, pickups) */
    burst(x, y, z, color, n = 16, speed = 6) {
      for (let j = 0; j < n; j++) { const a = rnd() * Math.PI * 2, e = rnd() * 1.2; emit(add, x, y, z, Math.cos(a) * speed * Math.cos(e), Math.sin(e) * speed, Math.sin(a) * speed * Math.cos(e), color, 0.4 + rnd() * 0.3, 0.35, { drag: 2.5, grav: 6 }); }
    },
    step(dt) { stepPool(add, dt); stepPool(smoke, dt); },
    upload(camera, renderer) {
      const h = renderer.domElement.height || 720;
      const sc = h / (2 * Math.tan((camera.fov * Math.PI) / 360));
      for (const P of [add, smoke]) {
        P.pts.material.uniforms.uScale.value = sc; P.pts.material.uniforms.uMaxPx.value = h * 0.09;
        for (const k of ['position', 'aColor', 'aSize', 'aAlpha']) P.g.attributes[k].needsUpdate = true;
      }
    },
    alive() { let n = 0; for (const P of [add, smoke]) for (let i = 0; i < P.S.n; i++) if (P.S.life[i] > 0) n++; return n; },
  };
}
