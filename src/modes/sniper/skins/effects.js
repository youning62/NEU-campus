// 狙击对局 Sniper Duel — 皮肤 Skins: effects layer (pooled additive particles, swing ribbons, spirit shapes).
//
// createParticles: ONE THREE.Points (one draw call, hidden while empty) with a fixed pool; emit() takes the oldest
//   free slot, update() integrates on the CPU into preallocated typed arrays (no per-frame allocation).
//   kinds: 0 soft dot, 1 ice / glass shard (rotated thin diamond), 2 sparkle (4-point star), 3 the pool's sprite
//   texture (the world spirit's glowing head; a normal-blended pool, so it reads on bright walls too). Particles can be
//   bound to a "shape slot" (a point cloud in local space + a world matrix + a morph 0..1 between two poses): they fly
//   to their target point and hold there until released (spirit forms, then bursts). All pools share one program.
// createRibbon: one additive triangle-strip trail between two moving points (blade base and tip), lit by tip speed.
// huskyShape: the point cloud of the spectral husky head (original stylised silhouette drawn here), neutral + howl pose;
// ghostTexture: the same head as a glowing sprite (world kill spirit).
import * as THREE from 'three';

const VERT = /* glsl */`
attribute float size;
attribute float alpha;
attribute float kind;
attribute vec3 pcol;
uniform float uScale;
varying vec3 vC;
varying float vA;
varying float vK;
void main() {
	vec4 mv = modelViewMatrix * vec4( position, 1.0 );
	gl_Position = projectionMatrix * mv;
	gl_PointSize = alpha > 0.002 ? clamp( size * uScale / max( 1e-3, -mv.z ), 1.5, 220.0 ) : 0.0;
	vC = pcol; vA = alpha; vK = kind;
}`;
const FRAG = /* glsl */`
uniform sampler2D uSprite;
varying vec3 vC;
varying float vA;
varying float vK;
void main() {
	vec2 p = gl_PointCoord * 2.0 - 1.0;
	float a;
	vec3 col = vC;
	if ( vK > 2.5 ) { vec4 t = texture2D( uSprite, vec2( gl_PointCoord.x, 1.0 - gl_PointCoord.y ) ); col *= t.rgb; a = t.a; }
	else if ( vK < 1.0 ) a = exp( -dot( p, p ) * 3.2 );
	else if ( vK < 2.0 ) {
		float an = fract( vK ) * 6.2832, c = cos( an ), s = sin( an );
		vec2 q = vec2( c * p.x - s * p.y, s * p.x + c * p.y );
		a = 1.0 - smoothstep( 0.55, 1.0, abs( q.x ) * 3.2 + abs( q.y ) );
		a *= 0.75 + 0.25 * step( q.x, 0.0 );
	} else {
		float r = length( p );
		a = exp( -r * r * 7.0 ) + 0.7 * exp( -abs( p.x ) * 14.0 - r * 2.2 ) + 0.7 * exp( -abs( p.y ) * 14.0 - r * 2.2 );
	}
	gl_FragColor = vec4( col, clamp( a * vA, 0.0, 1.0 ) );
	#include <colorspace_fragment>
}`;

const _c0 = new THREE.Color(), _c1 = new THREE.Color(), _v = new THREE.Vector3(), _w = new THREE.Vector3();

export function createParticles({ max = 320, parent, name = 'skin-particles', renderOrder = 6, blending = THREE.AdditiveBlending, sprite = null } = {}) {
  const P = new Float32Array(max * 3), C = new Float32Array(max * 3), Z = new Float32Array(max), A = new Float32Array(max), K = new Float32Array(max);
  const vel = new Float32Array(max * 3), c0 = new Float32Array(max * 3), c1 = new Float32Array(max * 3);
  const age = new Float32Array(max), life = new Float32Array(max), s0 = new Float32Array(max), s1 = new Float32Array(max), a0 = new Float32Array(max);
  const drag = new Float32Array(max), grav = new Float32Array(max), swirl = new Float32Array(max), fadeIn = new Float32Array(max), hold = new Float32Array(max);
  const slot = new Int8Array(max).fill(-1), tIdx = new Int32Array(max), pull = new Float32Array(max);
  const sx = new Float32Array(max * 3); // swirl centre (world) per particle: spin about the world up axis through it
  const geo = new THREE.BufferGeometry();
  const at = (arr, n) => new THREE.BufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', at(P, 3)); geo.setAttribute('pcol', at(C, 3)); geo.setAttribute('size', at(Z, 1)); geo.setAttribute('alpha', at(A, 1)); geo.setAttribute('kind', at(K, 1));
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uScale: { value: 500 }, uSprite: { value: sprite } }, transparent: true, depthWrite: false, blending });
  mat.name = 'fx-particles';
  const pts = new THREE.Points(geo, mat); pts.name = name; pts.frustumCulled = false; pts.renderOrder = renderOrder; pts.visible = false;
  parent.add(pts);
  // shape slots: { pts: Float32Array (local xyz), pts2 (second pose) | null, matrix: Matrix4, morph: 0..1, live }
  const slots = [0, 1].map(() => ({ pts: null, pts2: null, matrix: new THREE.Matrix4(), morph: 0, live: false }));
  let head = 0, alive = 0;
  const st = { emitted: 0, peak: 0 };

  /** o: { pos: Vector3, vel: Vector3, spread, life, size, size1, color, color2, alpha, kind, drag, grav, swirl, fadeIn,
   *       hold (alpha stays full until this fraction of the life, then fades), slot, index, pull }  (vectors are read, never kept) */
  function emit(o, n = 1, at = null, around = null) {
    const pos = at || o.pos, center = around || o.center;
    _c0.set(o.color ?? '#ffffff'); _c1.set(o.color2 ?? o.color ?? '#ffffff');
    for (let k = 0; k < n; k++) {
      let i = -1;
      for (let j = 0; j < max; j++) { const q = (head + j) % max; if (A[q] <= 0 && age[q] >= life[q]) { i = q; break; } }
      if (i < 0) i = head; // pool full: recycle the oldest slot
      head = (i + 1) % max;
      const sp = o.spread ?? 0, r = () => (Math.random() * 2 - 1) * sp;
      const jt = o.jitter || 0;
      P[i * 3] = pos.x + (jt ? (Math.random() * 2 - 1) * jt : 0); P[i * 3 + 1] = pos.y + (jt ? (Math.random() * 2 - 1) * jt : 0); P[i * 3 + 2] = pos.z + (jt ? (Math.random() * 2 - 1) * jt : 0);
      vel[i * 3] = (o.vel?.x ?? 0) + r(); vel[i * 3 + 1] = (o.vel?.y ?? 0) + r(); vel[i * 3 + 2] = (o.vel?.z ?? 0) + r();
      c0[i * 3] = _c0.r; c0[i * 3 + 1] = _c0.g; c0[i * 3 + 2] = _c0.b; c1[i * 3] = _c1.r; c1[i * 3 + 1] = _c1.g; c1[i * 3 + 2] = _c1.b;
      age[i] = 0; life[i] = (o.life ?? 1) * (1 + (Math.random() * 2 - 1) * (o.lifeJ ?? 0.25));
      s0[i] = (o.size ?? 0.02) * (0.7 + Math.random() * 0.6); s1[i] = o.size1 ?? s0[i] * 0.3;
      a0[i] = o.alpha ?? 1; drag[i] = o.drag ?? 0; grav[i] = o.grav ?? 0; fadeIn[i] = o.fadeIn ?? 0.06; hold[i] = o.hold ?? 0;
      swirl[i] = o.swirl ?? 0;
      sx[i * 3] = center?.x ?? P[i * 3]; sx[i * 3 + 1] = center?.y ?? P[i * 3 + 1]; sx[i * 3 + 2] = center?.z ?? P[i * 3 + 2];
      K[i] = (o.kind ?? 0) + (o.kind === 1 ? Math.random() * 0.99 : 0);
      slot[i] = o.slot ?? -1; tIdx[i] = (o.index ?? 0) + k; pull[i] = o.pull ?? 6;
      A[i] = 0.0001; Z[i] = s0[i];
    }
    st.emitted += n;
    pts.visible = true;
  }
  function update(dt) {
    const h = Math.min(0.05, dt);
    if (!pts.visible || !(h > 0)) return; // no time passed (paused frame): nothing moves (the shape pull divides by h)
    alive = 0;
    for (let i = 0; i < max; i++) {
      if (age[i] >= life[i]) { if (A[i] !== 0) { A[i] = 0; } continue; }
      age[i] += h;
      const u = Math.min(1, age[i] / life[i]);
      if (u >= 1) { A[i] = 0; continue; }
      alive++;
      const i3 = i * 3;
      const sl = slot[i] >= 0 ? slots[slot[i]] : null;
      if (sl && sl.live && sl.pts) { // fly to the shape point, then hold on it
        const j = (tIdx[i] % (sl.pts.length / 3)) * 3, m = sl.morph, b = sl.pts2 || sl.pts;
        _v.set(sl.pts[j] + (b[j] - sl.pts[j]) * m, sl.pts[j + 1] + (b[j + 1] - sl.pts[j + 1]) * m, sl.pts[j + 2] + (b[j + 2] - sl.pts[j + 2]) * m).applyMatrix4(sl.matrix);
        const k = 1 - Math.exp(-pull[i] * h);
        vel[i3] = (_v.x - P[i3]) * k / h; vel[i3 + 1] = (_v.y - P[i3 + 1]) * k / h; vel[i3 + 2] = (_v.z - P[i3 + 2]) * k / h;
      } else {
        if (sl && !sl.live) slot[i] = -1; // released: keeps its last velocity
        vel[i3 + 1] -= grav[i] * h;
        if (drag[i]) { const d = Math.exp(-drag[i] * h); vel[i3] *= d; vel[i3 + 1] *= d; vel[i3 + 2] *= d; }
        if (swirl[i]) { // spin about the vertical axis through the particle's swirl centre
          const dx = P[i3] - sx[i3], dz = P[i3 + 2] - sx[i3 + 2], a = swirl[i] * h, c = Math.cos(a), s = Math.sin(a);
          P[i3] = sx[i3] + dx * c - dz * s; P[i3 + 2] = sx[i3 + 2] + dx * s + dz * c;
          sx[i3 + 1] += vel[i3 + 1] * h;
        }
      }
      P[i3] += vel[i3] * h; P[i3 + 1] += vel[i3 + 1] * h; P[i3 + 2] += vel[i3 + 2] * h;
      const fi = fadeIn[i] > 0 ? Math.min(1, age[i] / fadeIn[i]) : 1;
      A[i] = a0[i] * fi * (hold[i] ? (u < hold[i] ? 1 : (1 - u) / (1 - hold[i])) : 1 - u * u);
      Z[i] = s0[i] + (s1[i] - s0[i]) * u;
      C[i3] = c0[i3] + (c1[i3] - c0[i3]) * u; C[i3 + 1] = c0[i3 + 1] + (c1[i3 + 1] - c0[i3 + 1]) * u; C[i3 + 2] = c0[i3 + 2] + (c1[i3 + 2] - c0[i3 + 2]) * u;
    }
    for (const k of ['position', 'pcol', 'size', 'alpha', 'kind']) geo.attributes[k].needsUpdate = true;
    st.peak = Math.max(st.peak, alive);
    if (!alive) pts.visible = false;
  }
  /** let go of the particles bound to shape slot si: they fly out from c at ~speed and fade within ~fade s */
  function release(si, c, speed, fade = 0.7) {
    for (let i = 0; i < max; i++) {
      if (slot[i] !== si || age[i] >= life[i]) continue;
      slot[i] = -1;
      const i3 = i * 3, dx = P[i3] - c.x, dy = P[i3 + 1] - c.y, dz = P[i3 + 2] - c.z, L = Math.hypot(dx, dy, dz) || 1, k = (speed * (0.4 + Math.random() * 0.9)) / L;
      vel[i3] = dx * k; vel[i3 + 1] = dy * k + speed * 0.25; vel[i3 + 2] = dz * k;
      life[i] = age[i] + fade * (0.6 + Math.random() * 0.6); drag[i] = 1.6; grav[i] = speed * 0.8;
    }
    slots[si].live = false;
  }
  function clear() { age.fill(0); life.fill(0); A.fill(0); slot.fill(-1); for (const s of slots) s.live = false; pts.visible = false; alive = 0; geo.attributes.alpha.needsUpdate = true; }
  return {
    points: pts, emit, release, update, clear, slots,
    /** pixels per metre at distance 1 (viewport height / (2 tan(fov / 2))) */
    setScale(px) { mat.uniforms.uScale.value = px; },
    /** the texture drawn by kind 3 particles */
    setSprite(t) { mat.uniforms.uSprite.value = t; },
    get alive() { return alive; },
    stats: () => ({ max, alive, emitted: st.emitted, peak: st.peak, drawCalls: pts.visible ? 1 : 0 }),
    dispose() { pts.removeFromParent(); geo.dispose(); mat.dispose(); },
  };
}

/** additive ribbon between base and tip (world points read every frame), lit by tip speed (v0 .. v1 m/s) */
export function createRibbon({ parent, segs = 12, life = 0.14, v0 = 1.0, v1 = 4.0, name = 'skin-trail' } = {}) {
  const N = segs, B = Array.from({ length: N }, () => new THREE.Vector3()), T = Array.from({ length: N }, () => new THREE.Vector3());
  const ages = new Float32Array(N), lit = new Float32Array(N);
  const P = new Float32Array(N * 2 * 3), C = new Float32Array(N * 2 * 3), idx = [];
  for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  mat.name = 'fx-trail';
  const mesh = new THREE.Mesh(geo, mat); mesh.name = name; mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.visible = false;
  parent.add(mesh);
  const col = new THREE.Color('#ffffff'), col2 = new THREE.Color('#ffffff');
  let n = 0, gain = 0.8;
  const inv = new THREE.Matrix4();
  return {
    mesh,
    setColor(a, b = a, k = 0.8) { col.set(a); col2.set(b); gain = k; },
    reset() { n = 0; mesh.visible = false; },
    /** base / tip: world positions this frame (parent space = world of the viewmodel scene) */
    update(dt, base, tip, on = true) {
      if (dt <= 0) return;
      for (let i = 0; i < n; i++) ages[i] += dt;
      while (n > 0 && ages[n - 1] > life) n--;
      if (on) {
        parent.updateWorldMatrix(true, false); inv.copy(parent.matrixWorld).invert();
        _v.copy(base).applyMatrix4(inv); _w.copy(tip).applyMatrix4(inv);
        const sp = n ? _w.distanceTo(T[0]) / dt : 0;
        const keepB = B[N - 1], keepT = T[N - 1]; // rotate the ring (no allocation)
        for (let i = N - 1; i > 0; i--) { B[i] = B[i - 1]; T[i] = T[i - 1]; ages[i] = ages[i - 1]; lit[i] = lit[i - 1]; }
        B[0] = keepB.copy(_v); T[0] = keepT.copy(_w); ages[0] = 0; lit[0] = Math.min(1, Math.max(0, (sp - v0) / (v1 - v0)));
        n = Math.min(N, n + 1);
      }
      let any = false;
      for (let i = 0; i < N; i++) {
        const j = Math.min(i, Math.max(0, n - 1)), fade = Math.max(0, 1 - ages[j] / life), f = i < n ? gain * lit[j] * fade * fade : 0; // quick tail fade: a streak, not a sheet
        if (f > 0.01) any = true;
        const bb = B[j], tt = T[j], i6 = i * 6, k = i / Math.max(1, N - 1);
        P[i6] = bb.x; P[i6 + 1] = bb.y; P[i6 + 2] = bb.z; P[i6 + 3] = tt.x; P[i6 + 4] = tt.y; P[i6 + 5] = tt.z;
        const r = col.r + (col2.r - col.r) * k, g = col.g + (col2.g - col.g) * k, b = col.b + (col2.b - col.b) * k;
        C[i6] = r * f * 0.15; C[i6 + 1] = g * f * 0.15; C[i6 + 2] = b * f * 0.15; C[i6 + 3] = r * f; C[i6 + 4] = g * f; C[i6 + 5] = b * f;
      }
      mesh.visible = any;
      if (any) { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; }
    },
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); },
  };
}

// ---- the spectral husky head: an original stylised silhouette (pointed ears, wide cheek ruff, facial mask, snout)
export function drawHusky(g, S, cols = { coat: '#f00', mask: '#0f0', eye: '#00f' }) {
  const s = S / 100;
  g.save(); g.scale(s, s); g.translate(50, 54);
  const P = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  g.fillStyle = cols.coat; // head cap (dark coat): skull + ears
  P([[-30, -8], [-34, -40], [-15, -22], [0, -26], [15, -22], [34, -40], [30, -8], [36, 10], [24, 26], [0, 34], [-24, 26], [-36, 10]]);
  g.fillStyle = cols.mask; // white facial mask: brows, cheeks, muzzle
  P([[-8, -16], [0, -4], [8, -16], [14, -10], [26, 4], [30, 14], [16, 24], [8, 38], [0, 42], [-8, 38], [-16, 24], [-30, 14], [-26, 4], [-14, -10]]);
  g.fillStyle = cols.coat; // mask division down the forehead
  P([[-3, -26], [3, -26], [1, -6], [-1, -6]]);
  g.fillStyle = cols.eye; // eyes + nose
  for (const x of [-12, 12]) { g.beginPath(); g.ellipse(x, -2, 4.2, 2.6, x < 0 ? 0.35 : -0.35, 0, Math.PI * 2); g.fill(); }
  g.beginPath(); g.ellipse(0, 30, 4.5, 3.2, 0, 0, Math.PI * 2); g.fill();
  g.restore();
}
/**
 * n points of the husky head in local space (unit height ~1, facing +z, centred), two poses (neutral, howl: head up,
 * jaw open) with the same point order, and a tone per point: 0 white mask, 1 coat, 2 eyes / nose (bright).
 */
export function huskyShape(n = 180, seed = 7) {
  const S = 100, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true }); drawHusky(g, S);
  const d = g.getImageData(0, 0, S, S).data;
  const solid = (x, y) => x >= 0 && y >= 0 && x < S && y < S && d[(y * S + x) * 4 + 3] > 128;
  const edge = (x, y) => solid(x, y) && (!solid(x - 2, y) || !solid(x + 2, y) || !solid(x, y - 2) || !solid(x, y + 2));
  let a = seed >>> 0; const R = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  const pick = (ch, onEdge) => { // a random pixel of channel ch (0 r coat, 1 g mask, 2 b eyes / nose)
    for (let tries = 0; tries < 6000; tries++) {
      const x = Math.floor(R() * S), y = Math.floor(R() * S), i = (y * S + x) * 4;
      if (d[i + ch] < 128 || d[i + 3] < 128 || (onEdge && !edge(x, y))) continue;
      return [x / S - 0.5, 0.5 - y / S];
    }
    return [0, 0];
  };
  // howl pose: the head tips back about the neck (0, -0.38) and the lower jaw drops
  const piv = [0, -0.38], ang = 0.42, ca = Math.cos(ang), sa = Math.sin(ang);
  const p0 = new Float32Array(n * 3), p1 = new Float32Array(n * 3), tone = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i < n * 0.08 ? 2 : i < n * 0.55 ? 1 : 0, ch = t === 2 ? 2 : t === 1 ? 0 : 1;
    const [x0, y0] = pick(ch, t !== 2 && R() < 0.5), z = (R() - 0.5) * 0.08;
    let x = x0 - piv[0], y = y0 - piv[1];
    const jaw = y0 < -0.3 && Math.abs(x0) < 0.11 ? 0.07 : 0; // chin points
    y -= jaw;
    p0.set([x0, y0, z], i * 3); p1.set([piv[0] + x * ca - y * sa, piv[1] + x * sa + y * ca + 0.05, z], i * 3); tone[i] = t;
  }
  return { n, neutral: p0, howl: p1, tone };
}

/** the husky head as a glowing sprite (128 px, normal blending): coat / mask / eye colours and a soft halo in the coat
 *  colour, so it reads over bright walls and the sky alike. The caller owns (disposes) the texture. */
export function ghostTexture({ color = '#e6fbff', coat = '#5fd0ff', eye = '#0b1c2e' } = {}) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  g.save(); g.shadowColor = coat; g.shadowBlur = 14; g.globalAlpha = 0.9;
  drawHusky(g, S, { coat, mask: color, eye });
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.name = 'skin-ghost';
  return t;
}
