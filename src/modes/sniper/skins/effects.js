// 狙击对局 Sniper Duel — 皮肤 Skins: effects layer (pooled particles, lines: bolts / rings / swing trail, sprite atlas,
// spirit shapes).
//
// createParticles: ONE THREE.Points (one draw call, hidden while empty) with a fixed pool; emit() takes the oldest
//   free slot, update() integrates on the CPU into preallocated typed arrays (no per-frame allocation).
//   Blending is premultiplied (ONE, ONE_MINUS_SRC_ALPHA): a particle is additive (alpha out 0, the default) or
//   normal-blended (`blend: 'normal'`, alpha out = its alpha: dark smoke / clouds / a spirit head that reads on bright
//   walls) in the SAME draw call. Normal-blended particles live in the first `normalSlots` slots, so they are drawn
//   before (under) the additive ones.
//   kinds: 0 soft dot, 1 ice / glass shard (rotated thin diamond), 2 sparkle (4-point star), 3 atlas sprite (`cell`),
//   4 star (5 points), 5 voxel (square with a bright rim), 6 glyph (abstract marks, atlas cells 0-7, `glyph`),
//   7 puff (soft lumpy cloud blob), 8 streak (a spark: a short line along its screen-space velocity, head brighter;
//   length = speed x `stretch` s), 9 cloud (a soft billow of three overlapping lobes, lighter on top, no hard edge:
//   storm clouds, smoke banks, snow puffs; random rotation per particle), 10 wisp (a soft gaussian strand along the
//   particle's real motion on screen, swirl and follow included, no edge and no head: vapour, mist; `aspect` = length
//   / width (default 3), or `stretch` s of motion as kind 8).
//   Particles can be bound to a "shape slot" (a point cloud in local space + a world matrix + a morph 0..1 between two
//   poses): they fly to their target point and hold there until released (spirit forms, then bursts). They can also
//   follow a moving point (`follow`: frames[i], set by the owner every frame), stick to / home onto a point of an
//   animated object (anchors: an Object3D + a local position), and bounce on the ground (`bounce`, `ground`).
//   All pools share one program.
// createLines: ONE triangle mesh per space (viewmodel / world) that draws every line effect: jagged flickering bolts
//   (between two points, along a list of anchors), rings (expanding / orbiting, solid or dashed) and the swing trail
//   ribbon. Camera-facing strips are built on the CPU into preallocated buffers. Blending is premultiplied as for the
//   particles: bolts and rings are additive (alpha 0); the trail also covers what is behind it in proportion to its
//   strength and its colour's saturation (`cover`), so a saturated trail keeps its hue over a bright sky instead of
//   washing out (orange went pink, green cyan).
// createAtlas: one 512 x 512 canvas texture, 4 x 4 cells of 128 px: cells 0-7 abstract glyphs (painted once),
//   cells 8-15 theme sprites (spirit heads, flares, emblems) painted on first use and recycled least recently used.
// shapeFromDrawing / huskyShape: the point cloud of a silhouette drawn on a canvas in channel colours (r coat,
//   g mask, b eyes), two poses; drawHusky: the default spectral husky (A01).
import * as THREE from 'three';

const VERT = /* glsl */`
attribute float size;
attribute float alpha;
attribute float kind;
attribute vec3 pcol;
attribute vec3 pvel;
uniform float uScale;
varying vec3 vC;
varying float vA;
varying float vK;
varying vec4 vD;
void main() {
	vec4 mv = modelViewMatrix * vec4( position, 1.0 );
	float kk = kind >= 10.0 ? kind - 10.0 : kind;
	vD = vec4( 1.0, 0.0, 0.0, 0.0 );
	if ( kk >= 8.0 && kk < 9.0 ) { // streak: the sprite covers head (position) .. tail (position - pvel) on screen
		vec4 mt = modelViewMatrix * vec4( position - pvel, 1.0 );
		float zh = max( 1e-3, -mv.z ), zt = max( 1e-3, -mt.z );
		vec2 d = ( mv.xy / zh - mt.xy / zt ) * uScale;
		float L0 = length( d ), w = max( 1.5, size * uScale / zh );
		float ps = clamp( L0 + w, 1.5, 256.0 ), Lc = max( 0.0, ps - w );
		gl_Position = projectionMatrix * vec4( mix( mv.xyz, mt.xyz, L0 > 1e-3 ? 0.5 * Lc / L0 : 0.0 ), 1.0 );
		gl_PointSize = alpha > 0.002 ? ps : 0.0;
		vD = vec4( L0 > 1e-3 ? d / L0 : vec2( 1.0, 0.0 ), Lc / ps, w / ps );
	} else {
		gl_Position = projectionMatrix * mv;
		gl_PointSize = alpha > 0.002 ? clamp( size * uScale / max( 1e-3, -mv.z ), 1.5, 220.0 ) : 0.0;
	}
	vC = pcol; vA = alpha; vK = kind;
}`;
const FRAG = /* glsl */`
uniform sampler2D uSprite;
varying vec3 vC;
varying float vA;
varying float vK;
varying vec4 vD;
vec2 skRot( vec2 p, float an ) { float c = cos( an ), s = sin( an ); return vec2( c * p.x - s * p.y, s * p.x + c * p.y ); }
void main() {
	vec2 p = gl_PointCoord * 2.0 - 1.0;
	float k = vK, nb = 0.0, a;
	if ( k >= 10.0 ) { k -= 10.0; nb = 1.0; } // normal-blended
	vec3 col = vC;
	if ( k < 1.0 ) a = exp( -dot( p, p ) * 3.2 );
	else if ( k < 2.0 ) {
		vec2 q = skRot( p, fract( k ) * 6.2832 );
		a = 1.0 - smoothstep( 0.55, 1.0, abs( q.x ) * 3.2 + abs( q.y ) );
		a *= 0.75 + 0.25 * step( q.x, 0.0 );
	} else if ( k < 3.0 ) {
		float r = length( p );
		a = exp( -r * r * 7.0 ) + 0.7 * exp( -abs( p.x ) * 14.0 - r * 2.2 ) + 0.7 * exp( -abs( p.y ) * 14.0 - r * 2.2 );
	} else if ( k < 4.0 || ( k >= 6.0 && k < 7.0 ) ) { // atlas cell (4 x 4)
		float c = floor( fract( k ) * 16.0 + 0.5 );
		vec2 uv = ( vec2( mod( c, 4.0 ), 3.0 - floor( c / 4.0 ) ) + 0.004 + 0.992 * vec2( gl_PointCoord.x, 1.0 - gl_PointCoord.y ) ) * 0.25; // canvas row 0 = top (flipY)
		vec4 t = texture2D( uSprite, uv ); col *= t.rgb; a = t.a;
	} else if ( k < 5.0 ) { // five-point star
		vec2 q = skRot( p, fract( k ) * 6.2832 );
		float r = length( q ), th = atan( q.y, q.x );
		float rr = 0.34 + 0.6 * pow( 0.5 + 0.5 * cos( 5.0 * th ), 3.0 );
		a = ( 1.0 - smoothstep( rr * 0.78, rr, r ) ) + 0.35 * exp( -r * r * 6.0 );
	} else if ( k < 6.0 ) { // voxel: a square with a bright rim
		vec2 q = skRot( p, fract( k ) * 1.5708 );
		float d = max( abs( q.x ), abs( q.y ) );
		a = ( 1.0 - smoothstep( 0.6, 0.7, d ) ) * ( 0.65 + 0.35 * smoothstep( 0.38, 0.6, d ) );
	} else if ( k < 8.0 ) { // puff: a soft lumpy blob, lighter in the middle
		float r = length( p ), th = atan( p.y, p.x ), sd = fract( k ) * 40.0;
		float e = 0.78 + 0.1 * sin( th * 5.0 + sd ) + 0.07 * sin( th * 9.0 - sd * 1.7 );
		a = smoothstep( e, e * 0.3, r );
		col *= 0.8 + 0.35 * ( 1.0 - r );
	} else if ( k < 9.0 ) { // 8 streak / 8.5 wisp along the screen motion (vD.xy), core half length vD.z, half width vD.w
		vec2 q = vec2( p.x, -p.y );
		float al = dot( q, vD.xy ), ac = dot( q, vec2( -vD.y, vD.x ) );
		if ( k >= 8.25 ) { // wisp: a soft gaussian strand, no edge, no head (round like kind 0 while it does not move)
			float hl = vD.z + vD.w, hw = vD.w;
			a = exp( -( ac * ac ) / ( hw * hw ) * 2.6 - ( al * al ) / ( hl * hl ) * 2.6 );
		} else { // streak: a capsule, head brighter
			float dd = length( vec2( max( abs( al ) - vD.z, 0.0 ), ac ) );
			a = ( 1.0 - smoothstep( vD.w * 0.3, vD.w, dd ) ) * ( 0.3 + 0.7 * clamp( al / max( vD.z, 1e-3 ) * 0.5 + 0.5, 0.0, 1.0 ) );
		}
	} else { // cloud: a soft billow (three overlapping soft lobes, rotated per particle), lit from above
		vec2 q = skRot( p, fract( k ) * 6.2832 );
		vec2 d1 = q - vec2( -0.3, 0.08 ), d2 = q - vec2( 0.28, 0.12 ), d3 = q - vec2( 0.0, -0.16 );
		float m = exp( -dot( d1, d1 ) * 6.0 ) + exp( -dot( d2, d2 ) * 6.5 ) + 1.1 * exp( -dot( d3, d3 ) * 5.0 );
		a = smoothstep( 0.08, 0.75, m ) * ( 1.0 - smoothstep( 0.86, 1.0, max( abs( p.x ), abs( p.y ) ) ) );
		col *= 0.8 + 0.4 * clamp( 0.55 - p.y * 0.75, 0.0, 1.0 ); // gl_PointCoord y runs down: the top is lit
	}
	a = clamp( a * vA, 0.0, 1.0 );
	gl_FragColor = vec4( col, 1.0 );
	#include <colorspace_fragment>
	gl_FragColor = vec4( gl_FragColor.rgb * a, a * nb );
}`;

const _c0 = new THREE.Color(), _c1 = new THREE.Color(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3();
const KIND_SHADER = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 8.5]; // 10 wisp = the streak sprite with a gaussian profile
const ATTRS = ['position', 'pcol', 'size', 'alpha', 'kind', 'pvel'];

export function createParticles({ max = 320, parent, name = 'skin-particles', renderOrder = 6, normalSlots = 0, sprite = null, groundAt = null } = {}) {
  const P = new Float32Array(max * 3), C = new Float32Array(max * 3), Z = new Float32Array(max), A = new Float32Array(max), K = new Float32Array(max);
  const vel = new Float32Array(max * 3), c0 = new Float32Array(max * 3), c1 = new Float32Array(max * 3);
  const age = new Float32Array(max), life = new Float32Array(max), s0 = new Float32Array(max), s1 = new Float32Array(max), a0 = new Float32Array(max);
  const drag = new Float32Array(max), grav = new Float32Array(max), swirl = new Float32Array(max), fadeIn = new Float32Array(max), hold = new Float32Array(max);
  const slot = new Int8Array(max).fill(-1), tIdx = new Int32Array(max), pull = new Float32Array(max);
  const sx = new Float32Array(max * 3); // swirl centre (world) per particle: spin about the world up axis through it
  // extensions: ground bounce, follow a moving point, stick to / home onto an anchor (Object3D + local point)
  const gy = new Float32Array(max), bnc = new Float32Array(max).fill(-1), fri = new Float32Array(max);
  const fol = new Int8Array(max).fill(-1), L3 = new Float32Array(max * 3);
  const am = new Int8Array(max), al = new Float32Array(max * 3), ao = new Float32Array(max * 3), arr = new Float32Array(max), ancObj = new Array(max).fill(null);
  const frames = Array.from({ length: 8 }, () => new THREE.Vector3()); // follow points (set by the owner each frame)
  const PV = new Float32Array(max * 3), str = new Float32Array(max); // streaks: screen-space tail vector (vel x stretch)
  const wsp = new Uint8Array(max), asp = new Float32Array(max); // wisps: tail along the real motion; aspect (length / width) or 0 = stretch
  const geo = new THREE.BufferGeometry();
  const at = (arr, n) => new THREE.BufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', at(P, 3)); geo.setAttribute('pcol', at(C, 3)); geo.setAttribute('size', at(Z, 1)); geo.setAttribute('alpha', at(A, 1)); geo.setAttribute('kind', at(K, 1)); geo.setAttribute('pvel', at(PV, 3));
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, uniforms: { uScale: { value: 500 }, uSprite: { value: sprite } }, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  mat.name = 'fx-particles';
  const pts = new THREE.Points(geo, mat); pts.name = name; pts.frustumCulled = false; pts.renderOrder = renderOrder; pts.visible = false;
  parent.add(pts);
  // shape slots: { pts: Float32Array (local xyz), pts2 (second pose) | null, matrix: Matrix4, morph: 0..1, live }
  const slots = [0, 1].map(() => ({ pts: null, pts2: null, matrix: new THREE.Matrix4(), morph: 0, live: false }));
  const NS = Math.max(0, Math.min(max - 8, normalSlots | 0));
  let head = NS, headN = 0, alive = 0;
  const st = { emitted: 0, peak: 0, normal: 0 };
  const free = (q) => A[q] <= 0 && age[q] >= life[q];
  function take(normal) {
    const lo = normal ? 0 : NS, n = normal ? NS : max - NS;
    if (n <= 0) return take(false);
    const h = normal ? headN : head;
    let i = -1;
    for (let j = 0; j < n; j++) { const q = lo + ((h - lo + j) % n); if (free(q)) { i = q; break; } }
    if (i < 0) i = h; // range full: recycle the oldest slot
    if (normal) headN = lo + ((i - lo + 1) % n); else head = lo + ((i - lo + 1) % n);
    return i;
  }

  /** o: { pos, vel, spread, jitter, life, lifeJ, size, size1, color, color2, alpha, kind, drag, grav, swirl, fadeIn,
   *       hold (alpha stays full until this fraction of the life, then fades), slot, index, pull,
   *       blend: 'normal', bounce (restitution 0..1), friction, ground (y | fn(x, z)), follow (frame index 0-7),
   *       glyph / cell (atlas cell for kinds 6 / 3), stretch (kind 8: s of motion the streak shows, default 0.03),
   *       aspect (kind 10: strand length / width along its motion, default 3 unless `stretch` is given),
   *       toward ({ x, y, z }: fly straight to it, arriving at `arrive` (default 1) x the particle's life; replaces vel) }
   *  (vectors are read, never kept; o is never written)
   *  anchor (optional): { obj: Object3D, x, y, z (local), mode: 1 stick | 2 home, arrive: 0..1 of the life };
   *  vadd (optional Vector3): added to the velocity of these particles;
   *  ov (optional, the caller's overrides of o): { follow (>= 0), normal (bool), kind (>= 0), cell (>= 0), lifeK } */
  function emit(o, n = 1, atp = null, around = null, anchor = null, vadd = null, ov = null) {
    const pos = atp || o.pos, center = around || o.center;
    _c0.set(o.color ?? '#ffffff'); _c1.set(o.color2 ?? o.color ?? '#ffffff');
    const normal = ov?.normal || o.blend === 'normal';
    const lifeK = ov?.lifeK ?? 1, stretch = o.stretch ?? 0.03;
    const bounce = o.bounce ?? -1;
    let g = -1e9;
    if (bounce >= 0) g = typeof o.ground === 'number' ? o.ground : typeof o.ground === 'function' ? o.ground(pos.x, pos.z) : groundAt ? groundAt(pos.x, pos.z, pos.y + 0.5) : -1e9;
    const f = ov && ov.follow >= 0 ? ov.follow : typeof o.follow === 'number' ? o.follow : -1, fr = f >= 0 ? frames[f] || null : null;
    const kind = KIND_SHADER[ov && ov.kind >= 0 ? ov.kind : o.kind ?? 0] ?? 0, cell = ov && ov.cell >= 0 ? ov.cell : o.cell ?? 8;
    const tw = o.toward && typeof o.toward.x === 'number' ? o.toward : null;
    for (let k = 0; k < n; k++) {
      const i = take(normal);
      const sp = o.spread ?? 0, r = () => (Math.random() * 2 - 1) * sp;
      const jt = o.jitter || 0;
      P[i * 3] = pos.x + (jt ? (Math.random() * 2 - 1) * jt : 0); P[i * 3 + 1] = pos.y + (jt ? (Math.random() * 2 - 1) * jt : 0); P[i * 3 + 2] = pos.z + (jt ? (Math.random() * 2 - 1) * jt : 0);
      vel[i * 3] = (o.vel?.x ?? 0) + r() + (vadd ? vadd.x : 0); vel[i * 3 + 1] = (o.vel?.y ?? 0) + r() + (vadd ? vadd.y : 0); vel[i * 3 + 2] = (o.vel?.z ?? 0) + r() + (vadd ? vadd.z : 0);
      c0[i * 3] = _c0.r; c0[i * 3 + 1] = _c0.g; c0[i * 3 + 2] = _c0.b; c1[i * 3] = _c1.r; c1[i * 3 + 1] = _c1.g; c1[i * 3 + 2] = _c1.b;
      age[i] = 0; life[i] = (o.life ?? 1) * lifeK * (1 + (Math.random() * 2 - 1) * (o.lifeJ ?? 0.25));
      if (tw) { // toward: a straight flight that reaches the point at `arrive` x its own life (collapses, implosions)
        const kt = 1 / Math.max(0.02, life[i] * (o.arrive ?? 1));
        vel[i * 3] = (tw.x - P[i * 3]) * kt + (vadd ? vadd.x : 0); vel[i * 3 + 1] = (tw.y - P[i * 3 + 1]) * kt + (vadd ? vadd.y : 0); vel[i * 3 + 2] = (tw.z - P[i * 3 + 2]) * kt + (vadd ? vadd.z : 0);
      }
      const isW = kind === 8.5;
      str[i] = kind === 8 || isW ? stretch : 0;
      wsp[i] = isW ? 1 : 0; asp[i] = isW ? o.aspect ?? (o.stretch != null ? 0 : 3) : 0;
      PV[i * 3] = PV[i * 3 + 1] = PV[i * 3 + 2] = 0;
      s0[i] = (o.size ?? 0.02) * (0.7 + Math.random() * 0.6); s1[i] = o.size1 ?? s0[i] * 0.3;
      a0[i] = o.alpha ?? 1; drag[i] = o.drag ?? 0; grav[i] = o.grav ?? 0; fadeIn[i] = o.fadeIn ?? 0.06; hold[i] = o.hold ?? 0;
      swirl[i] = o.swirl ?? 0;
      bnc[i] = bounce; gy[i] = g; fri[i] = o.friction ?? 0.6;
      fol[i] = fr ? f : -1;
      if (fr) { L3[i * 3] = P[i * 3] - fr.x; L3[i * 3 + 1] = P[i * 3 + 1] - fr.y; L3[i * 3 + 2] = P[i * 3 + 2] - fr.z; }
      sx[i * 3] = center?.x ?? P[i * 3]; sx[i * 3 + 1] = center?.y ?? P[i * 3 + 1]; sx[i * 3 + 2] = center?.z ?? P[i * 3 + 2];
      if (fr) { sx[i * 3] -= fr.x; sx[i * 3 + 1] -= fr.y; sx[i * 3 + 2] -= fr.z; } // follow: the swirl centre is local too
      let kk = kind;
      if (kind === 1 || kind === 4 || kind === 5 || kind === 7 || kind === 9) kk += Math.random() * 0.99;
      else if (kind === 3) kk += (cell & 15) / 16;
      else if (kind === 6) kk += ((o.glyph ?? -1) < 0 ? Math.floor(Math.random() * 8) : o.glyph & 7) / 16;
      K[i] = kk + (normal ? 10 : 0);
      slot[i] = o.slot ?? -1; tIdx[i] = (o.index ?? 0) + k; pull[i] = o.pull ?? 6;
      am[i] = 0; ancObj[i] = null;
      if (anchor?.obj) {
        am[i] = anchor.mode || 1; ancObj[i] = anchor.obj; al[i * 3] = anchor.x; al[i * 3 + 1] = anchor.y; al[i * 3 + 2] = anchor.z;
        arr[i] = anchor.arrive ?? 0.6;
        anchor.obj.updateWorldMatrix(true, false);
        _u.set(anchor.x, anchor.y, anchor.z).applyMatrix4(anchor.obj.matrixWorld);
        ao[i * 3] = P[i * 3] - _u.x; ao[i * 3 + 1] = P[i * 3 + 1] - _u.y; ao[i * 3 + 2] = P[i * 3 + 2] - _u.z; // start offset from the anchor
        L3[i * 3] = L3[i * 3 + 1] = L3[i * 3 + 2] = 0; // drift (integrated velocity)
      }
      A[i] = 0.0001; Z[i] = s0[i];
    }
    st.emitted += n; if (normal) st.normal += n;
    pts.visible = true;
  }
  const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  function update(dt) {
    const h = Math.min(0.05, dt);
    if (!pts.visible || !(h > 0)) return; // no time passed (paused frame): nothing moves (the shape pull divides by h)
    alive = 0;
    for (let i = 0; i < max; i++) {
      if (age[i] >= life[i]) { if (A[i] !== 0) { A[i] = 0; } continue; }
      age[i] += h;
      const u = Math.min(1, age[i] / life[i]);
      if (u >= 1) { A[i] = 0; ancObj[i] = null; continue; }
      alive++;
      const i3 = i * 3;
      const sl = slot[i] >= 0 ? slots[slot[i]] : null;
      const wv = wsp[i] === 1, wl = wv && fol[i] >= 0 && !am[i]; // a wisp's motion: its local offset when it follows a point
      const ox = wv ? (wl ? L3[i3] : P[i3]) : 0, oy = wv ? (wl ? L3[i3 + 1] : P[i3 + 1]) : 0, oz = wv ? (wl ? L3[i3 + 2] : P[i3 + 2]) : 0;
      if (sl && sl.live && sl.pts) { // fly to the shape point, then hold on it
        const j = (tIdx[i] % (sl.pts.length / 3)) * 3, m = sl.morph, b = sl.pts2 || sl.pts;
        _v.set(sl.pts[j] + (b[j] - sl.pts[j]) * m, sl.pts[j + 1] + (b[j + 1] - sl.pts[j + 1]) * m, sl.pts[j + 2] + (b[j + 2] - sl.pts[j + 2]) * m).applyMatrix4(sl.matrix);
        const k = 1 - Math.exp(-pull[i] * h);
        vel[i3] = (_v.x - P[i3]) * k / h; vel[i3 + 1] = (_v.y - P[i3 + 1]) * k / h; vel[i3 + 2] = (_v.z - P[i3 + 2]) * k / h;
        P[i3] += vel[i3] * h; P[i3 + 1] += vel[i3 + 1] * h; P[i3 + 2] += vel[i3 + 2] * h;
      } else if (am[i]) { // anchored: the point on the animated object (+ the start offset shrinking to 0 when homing, + drift)
        const ob = ancObj[i];
        if (!ob) { am[i] = 0; } else {
          if (grav[i]) vel[i3 + 1] -= grav[i] * h;
          if (drag[i]) { const d = Math.exp(-drag[i] * h); vel[i3] *= d; vel[i3 + 1] *= d; vel[i3 + 2] *= d; }
          L3[i3] += vel[i3] * h; L3[i3 + 1] += vel[i3 + 1] * h; L3[i3 + 2] += vel[i3 + 2] * h;
          _v.set(al[i3], al[i3 + 1], al[i3 + 2]).applyMatrix4(ob.matrixWorld);
          const kOff = am[i] === 2 ? 1 - smooth(u / Math.max(0.05, arr[i])) : 1;
          P[i3] = _v.x + ao[i3] * kOff + L3[i3]; P[i3 + 1] = _v.y + ao[i3 + 1] * kOff + L3[i3 + 1]; P[i3 + 2] = _v.z + ao[i3 + 2] * kOff + L3[i3 + 2];
        }
      } else {
        if (sl && !sl.live) slot[i] = -1; // released: keeps its last velocity
        vel[i3 + 1] -= grav[i] * h;
        if (drag[i]) { const d = Math.exp(-drag[i] * h); vel[i3] *= d; vel[i3 + 1] *= d; vel[i3 + 2] *= d; }
        const fr = fol[i] >= 0 ? frames[fol[i]] : null;
        if (fr) { // follow: integrate the local offset, place it on the moving point
          if (swirl[i]) {
            const dx = L3[i3] - sx[i3], dz = L3[i3 + 2] - sx[i3 + 2], a = swirl[i] * h, c = Math.cos(a), s = Math.sin(a);
            L3[i3] = sx[i3] + dx * c - dz * s; L3[i3 + 2] = sx[i3 + 2] + dx * s + dz * c;
            sx[i3 + 1] += vel[i3 + 1] * h;
          }
          L3[i3] += vel[i3] * h; L3[i3 + 1] += vel[i3 + 1] * h; L3[i3 + 2] += vel[i3 + 2] * h;
          P[i3] = fr.x + L3[i3]; P[i3 + 1] = fr.y + L3[i3 + 1]; P[i3 + 2] = fr.z + L3[i3 + 2];
        } else {
          if (swirl[i]) { // spin about the vertical axis through the particle's swirl centre
            const dx = P[i3] - sx[i3], dz = P[i3 + 2] - sx[i3 + 2], a = swirl[i] * h, c = Math.cos(a), s = Math.sin(a);
            P[i3] = sx[i3] + dx * c - dz * s; P[i3 + 2] = sx[i3 + 2] + dx * s + dz * c;
            sx[i3 + 1] += vel[i3 + 1] * h;
          }
          P[i3] += vel[i3] * h; P[i3 + 1] += vel[i3 + 1] * h; P[i3 + 2] += vel[i3 + 2] * h;
          if (bnc[i] >= 0 && P[i3 + 1] < gy[i]) { // ground: bounce (restitution) with friction, then rest
            P[i3 + 1] = gy[i] + 0.002;
            if (vel[i3 + 1] < 0) { vel[i3 + 1] = -vel[i3 + 1] * bnc[i]; vel[i3] *= fri[i]; vel[i3 + 2] *= fri[i]; if (vel[i3 + 1] < 0.25) vel[i3 + 1] = 0; }
          }
        }
      }
      const fi = fadeIn[i] > 0 ? Math.min(1, age[i] / fadeIn[i]) : 1;
      A[i] = a0[i] * fi * (hold[i] ? (u < hold[i] ? 1 : (1 - u) / (1 - hold[i])) : 1 - u * u);
      Z[i] = s0[i] + (s1[i] - s0[i]) * u;
      if (wv) { // wisp: the tail lies along this frame's real motion (swirl and follow included); kept while it is still
        const dx = (wl ? L3[i3] : P[i3]) - ox, dy = (wl ? L3[i3 + 1] : P[i3 + 1]) - oy, dz = (wl ? L3[i3 + 2] : P[i3 + 2]) - oz;
        const dl = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dl > 1e-7) { const k = asp[i] > 0 ? (asp[i] * Z[i]) / dl : str[i] / h; PV[i3] = dx * k; PV[i3 + 1] = dy * k; PV[i3 + 2] = dz * k; }
      } else if (str[i]) { PV[i3] = vel[i3] * str[i]; PV[i3 + 1] = vel[i3 + 1] * str[i]; PV[i3 + 2] = vel[i3 + 2] * str[i]; }
      C[i3] = c0[i3] + (c1[i3] - c0[i3]) * u; C[i3 + 1] = c0[i3 + 1] + (c1[i3 + 1] - c0[i3 + 1]) * u; C[i3 + 2] = c0[i3 + 2] + (c1[i3 + 2] - c0[i3 + 2]) * u;
    }
    for (const k of ATTRS) geo.attributes[k].needsUpdate = true;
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
  /** anchored particles let go of their objects (the weapon changed): they keep drifting where they are */
  function unanchor(test = null) {
    for (let i = 0; i < max; i++) {
      if (!am[i] || (test && !test(ancObj[i]))) continue;
      am[i] = 0; ancObj[i] = null; vel[i * 3] = vel[i * 3 + 1] = vel[i * 3 + 2] = 0; fol[i] = -1; bnc[i] = -1;
    }
  }
  /** particles that follow frame f stay where they are (world) from now on */
  function unfollow(f) {
    for (let i = 0; i < max; i++) if (fol[i] === f) fol[i] = -1;
  }
  function clear() { age.fill(0); life.fill(0); A.fill(0); slot.fill(-1); am.fill(0); ancObj.fill(null); fol.fill(-1); for (const s of slots) s.live = false; pts.visible = false; alive = 0; geo.attributes.alpha.needsUpdate = true; }
  return {
    points: pts, emit, release, update, clear, unanchor, unfollow, slots, frames,
    /** pixels per metre at distance 1 (viewport height / (2 tan(fov / 2))) */
    setScale(px) { mat.uniforms.uScale.value = px; },
    /** the texture drawn by kind 3 / 6 particles (the sprite atlas) */
    setSprite(t) { mat.uniforms.uSprite.value = t; },
    setGround(fn) { groundAt = fn; },
    get alive() { return alive; },
    stats: () => ({ max, alive, emitted: st.emitted, peak: st.peak, normal: st.normal, drawCalls: pts.visible ? 1 : 0 }),
    dispose() { pts.removeFromParent(); geo.dispose(); mat.dispose(); },
  };
}

// ---- lines: bolts, rings, the swing trail (one additive mesh per space) ------------------------------------------
const LVERT = /* glsl */`
attribute vec3 lcol;
attribute float side;
varying vec3 vC;
varying float vS;
void main() { vC = lcol; vS = side; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`;
const LFRAG = /* glsl */`
varying vec3 vC;
varying float vS;
void main() {
	float s = abs( vS );
	float a = vS > 1.5 ? 1.0 : exp( -s * s * 4.0 ) * 0.55 + ( 1.0 - smoothstep( 0.0, 0.45, s ) ) * 0.95; // soft halo + hot core
	float o = vS > 1.5 ? clamp( vS - 2.0, 0.0, 0.95 ) : 0.0; // the trail (side 2 + cover): how much of the background it hides
	gl_FragColor = vec4( vC * a, 1.0 );
	#include <colorspace_fragment>
	gl_FragColor.a = o; // premultiplied: rgb is added, the background keeps (1 - o)
}`;

const MAXB = 28, MAXP = 34, MAXF = 2, FP = 8, MAXR = 12, RSEG = 64, TRN = 14;
export const TRAIL_COVER = 0.85; // the default `fx.trailCover`
const _sc = new THREE.Color();
/** a colour's saturation weight for the trail cover: 0 for white / grey, 1 from about half saturated (sRGB max - min / max) */
function satW(c) { _sc.copy(c).convertLinearToSRGB(); const mx = Math.max(_sc.r, _sc.g, _sc.b), mn = Math.min(_sc.r, _sc.g, _sc.b), s = mx > 1e-4 ? (mx - mn) / mx : 0, t = Math.min(1, Math.max(0, (s - 0.1) / 0.4)); return t * t * (3 - 2 * t); }
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _p1 = new THREE.Vector3(), _p2 = new THREE.Vector3(), _t = new THREE.Vector3(), _s = new THREE.Vector3(), _cam = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Vector3(), _e = new THREE.Vector3();
const UPV = new THREE.Vector3(0, 1, 0);

/**
 * one mesh for every line effect of a space. cam(): the Object3D whose position the strips face (per item: o.cam).
 * pxPerRad(): viewport pixels per radian (minimum pixel width of world bolts).
 */
export function createLines({ parent, maxVerts = 2400, name = 'skin-lines', renderOrder = 7, cam = null, pxPerRad = () => 500 } = {}) {
  const P = new Float32Array(maxVerts * 3), C = new Float32Array(maxVerts * 3), S = new Float32Array(maxVerts);
  const I = new Uint16Array(maxVerts * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('lcol', new THREE.BufferAttribute(C, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('side', new THREE.BufferAttribute(S, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setIndex(new THREE.BufferAttribute(I, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setDrawRange(0, 0);
  const mat = new THREE.ShaderMaterial({
    vertexShader: LVERT, fragmentShader: LFRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  mat.name = 'fx-lines';
  const mesh = new THREE.Mesh(geo, mat); mesh.name = name; mesh.frustumCulled = false; mesh.renderOrder = renderOrder; mesh.visible = false;
  parent.add(mesh);
  const st = { bolts: 0, rings: 0, peakVerts: 0, verts: 0 };
  let nv = 0, ni = 0;

  // ---- bolts
  const rnd = (s) => { s.r = (s.r * 1664525 + 1013904223) >>> 0; return s.r / 4294967296; };
  const bolts = Array.from({ length: MAXB }, () => ({
    on: false, t: 0, life: 0.3, seed: { r: 1 }, nextJag: 0, flicker: 0.05, k: 1, inten: 1,
    from: new THREE.Vector3(), to: new THREE.Vector3(), fromFn: null, toFn: null, path: null, pathN: 0,
    segs: 12, jag: 0.16, width: 0.004, minPx: 0, color: new THREE.Color(), color2: new THREE.Color(), normal: null, nrm: new THREE.Vector3(),
    off: new Float32Array(MAXP * 2), forks: Array.from({ length: MAXF }, () => ({ on: false, at: 0, n: 0, dir: new THREE.Vector3(), len: 0, off: new Float32Array(FP * 2) })),
    fork: 0.35, forkLen: Infinity, grow: 0, cam: null, pts: new Float32Array(MAXP * 3), np: 0, fade: 1.5, attack: 0.02, strikes: 0,
  }));
  /**
   * o: { from, to: Vector3 | (out, t) => out (attached ends, evaluated every frame), path: [fn, fn, ...] (points
   *      through which the bolt runs: e.g. anchors along the weapon), segs (per path segment: 12 total for from/to),
   *      jag (0..0.5 x length), width (m), minPx (world: min pixel width), color (core), color2 (halo / outer), k
   *      (intensity), life (s), flicker (s between re-jags), fork (chance per re-jag of side forks 0..1), grow (s to
   *      run from the start to the end), normal (Vector3: jag only in the plane of the bolt and this normal, e.g. up for
   *      arcs on the ground), forkLen (m, the longest a fork may get), attack, fade (exponent of the fade-out),
   *      cam (Object3D) } -> handle { cancel() }
   */
  function bolt(o) {
    let b = bolts.find((x) => !x.on);
    if (!b) b = bolts.reduce((m, x) => (x.t / x.life > m.t / m.life ? x : m)); // all busy: the oldest goes
    b.on = true; b.t = 0; b.life = o.life ?? 0.3; b.seed.r = (Math.random() * 4294967296) >>> 0; b.nextJag = 0; b.flicker = o.flicker ?? 0.05;
    b.fromFn = typeof o.from === 'function' ? o.from : null; b.toFn = typeof o.to === 'function' ? o.to : null;
    if (!b.fromFn && o.from) b.from.copy(o.from); if (!b.toFn && o.to) b.to.copy(o.to);
    b.path = o.path || null; b.pathN = b.path ? Math.min(b.path.length, 12) : 0;
    b.segs = Math.max(2, Math.min(MAXP - 1, o.segs ?? (b.path ? 4 * (b.pathN - 1) : 12)));
    b.jag = o.jag ?? 0.16; b.width = o.width ?? 0.004; b.minPx = o.minPx ?? 0; b.k = o.k ?? 1; b.fork = o.fork ?? 0.35; b.forkLen = o.forkLen ?? Infinity; b.grow = o.grow ?? 0;
    b.color.set(o.color ?? '#ffffff'); b.color2.set(o.color2 ?? o.color ?? '#9fd0ff');
    b.normal = o.normal ? b.nrm.copy(o.normal).normalize() : null; b.cam = o.cam || null; b.fade = o.fade ?? 1.5; b.attack = o.attack ?? 0.02;
    for (const f of b.forks) f.on = false;
    st.bolts++;
    mesh.visible = true;
    return { cancel() { b.on = false; }, get alive() { return b.on; } };
  }
  function boltEnds(b) {
    if (b.fromFn) b.fromFn(b.from, b.t); if (b.toFn) b.toFn(b.to, b.t);
  }
  function jag(b) { // new random offsets (perpendicular, 2-D per point) and forks
    const s = b.seed, n = b.segs;
    for (let i = 0; i <= n; i++) {
      const u = i / n, env = Math.sin(Math.PI * u) ** 0.8;
      b.off[i * 2] = (rnd(s) * 2 - 1) * env + (rnd(s) * 2 - 1) * 0.25 * env;
      b.off[i * 2 + 1] = (rnd(s) * 2 - 1) * env * (b.normal ? 0.18 : 1);
    }
    b.inten = rnd(s) < 0.18 ? 0.25 + rnd(s) * 0.25 : 0.7 + rnd(s) * 0.3; // a dim frame now and then: re-strike flicker
    for (const f of b.forks) {
      f.on = rnd(s) < b.fork;
      if (!f.on) continue;
      f.at = 0.2 + rnd(s) * 0.55; f.n = FP - 1; f.len = 0.18 + rnd(s) * 0.25;
      f.dir.set(rnd(s) * 2 - 1, rnd(s) * 2 - 1, rnd(s) * 2 - 1);
      for (let i = 0; i <= f.n; i++) { f.off[i * 2] = (rnd(s) * 2 - 1) * (i / f.n); f.off[i * 2 + 1] = (rnd(s) * 2 - 1) * (i / f.n); }
    }
  }
  function perp(dir, normal, p1, p2) { // two unit vectors perpendicular to dir (p1 in the normal's plane when given)
    if (normal) { p1.crossVectors(dir, normal); if (p1.lengthSq() < 1e-8) p1.set(1, 0, 0); p1.normalize(); p2.copy(normal); return; }
    p1.crossVectors(dir, Math.abs(dir.y) < 0.9 ? UPV : _e.set(1, 0, 0)).normalize(); p2.crossVectors(dir, p1).normalize();
  }
  function boltPoints(b) { // b.pts <- the polyline (path / ends + offsets)
    const n = b.segs;
    let np = 0;
    const grow = b.grow > 0 ? Math.min(1, b.t / b.grow) : 1;
    if (b.path) { // through the path points (anchors): n points spread over the path segments
      const K = b.pathN;
      for (let i = 0; i <= n; i++) {
        const u = (i / n) * grow, x = u * (K - 1), j = Math.min(K - 2, Math.floor(x)), f = x - j;
        b.path[j](_a, b.t); b.path[j + 1](_b, b.t);
        _p1.lerpVectors(_a, _b, f);
        _d.subVectors(_b, _a); const L = _d.length() || 1e-4; _d.divideScalar(L);
        perp(_d, b.normal, _s, _t);
        const amp = b.jag * L * Math.sin(Math.PI * f) ** 0.6 * 1.6 + b.jag * L * 0.15;
        _p1.addScaledVector(_s, b.off[i * 2] * amp).addScaledVector(_t, b.off[i * 2 + 1] * amp);
        b.pts[np * 3] = _p1.x; b.pts[np * 3 + 1] = _p1.y; b.pts[np * 3 + 2] = _p1.z; np++;
      }
    } else {
      boltEnds(b);
      _d.subVectors(b.to, b.from); const L = _d.length() || 1e-4; _d.divideScalar(L);
      perp(_d, b.normal, _s, _t);
      const amp = b.jag * L;
      for (let i = 0; i <= n; i++) {
        const u = (i / n) * grow;
        _p1.copy(b.from).addScaledVector(_d, L * u).addScaledVector(_s, b.off[i * 2] * amp).addScaledVector(_t, b.off[i * 2 + 1] * amp);
        b.pts[np * 3] = _p1.x; b.pts[np * 3 + 1] = _p1.y; b.pts[np * 3 + 2] = _p1.z; np++;
      }
    }
    b.np = np;
  }

  // ---- rings
  const rings = Array.from({ length: MAXR }, () => ({
    on: false, t: 0, life: 0.6, centerFn: null, center: new THREE.Vector3(), axisFn: null, axis: new THREE.Vector3(0, 1, 0), axisMode: 0,
    r0: 0.1, r1: 1, w0: 0.02, w1: 0.01, color: new THREE.Color(), color2: new THREE.Color(), k: 1, segs: 48, dash: 0, spin: 0, phase: 0, cam: null, ease: 1, fadeIn: 0.05, minPx: 0, tilt: 0, fill: false,
  }));
  /**
   * o: { center: Vector3 | (out, t) => out, axis: Vector3 | (out, t) => out | 'up' | 'camera' (normal of the ring's
   *      plane), radius, radius1 (end radius; expanding / shrinking), width, width1 (m), color, color2 (end colour),
   *      k, life, segs (<= 64), dash (number of dashes, 0 solid), spin (rad / s of the dashes), ease (1 ease-out,
   *      0 linear), fadeIn, minPx, tilt (rad, wobble of the plane), fill (true: a soft glowing disc out to radius +
   *      width / 2, bright in the middle), phase (rad, start angle of the dashes; random if absent), cam }
   *      -> handle { cancel() }
   */
  function ring(o) {
    let r = rings.find((x) => !x.on);
    if (!r) r = rings.reduce((m, x) => (x.t / x.life > m.t / m.life ? x : m));
    r.on = true; r.t = 0; r.life = o.life ?? 0.6;
    r.centerFn = typeof o.center === 'function' ? o.center : null; if (!r.centerFn && o.center) r.center.copy(o.center);
    r.axisMode = o.axis === 'camera' ? 2 : o.axis === 'up' || !o.axis ? 1 : typeof o.axis === 'function' ? 3 : 0;
    r.axisFn = r.axisMode === 3 ? o.axis : null; if (r.axisMode === 0) r.axis.copy(o.axis).normalize();
    r.r0 = o.radius ?? 0.1; r.r1 = o.radius1 ?? r.r0; r.w0 = o.width ?? 0.02; r.w1 = o.width1 ?? r.w0;
    r.color.set(o.color ?? '#ffffff'); r.color2.set(o.color2 ?? o.color ?? '#ffffff'); r.k = o.k ?? 1;
    r.segs = Math.max(8, Math.min(RSEG, o.segs ?? 48)); r.dash = o.dash ?? 0; r.spin = o.spin ?? 0; r.phase = o.phase ?? Math.random() * 6.283; r.cam = o.cam || null;
    r.ease = o.ease ?? 1; r.fadeIn = o.fadeIn ?? 0.05; r.minPx = o.minPx ?? 0; r.tilt = o.tilt ?? 0; r.fill = !!o.fill;
    st.rings++;
    mesh.visible = true;
    return { cancel() { r.on = false; }, get alive() { return r.on; } };
  }

  // ---- the swing trail: a ribbon between the blade's inner and outer point, lit by tip speed
  const tr = { B: Array.from({ length: TRN }, () => new THREE.Vector3()), T: Array.from({ length: TRN }, () => new THREE.Vector3()), ages: new Float32Array(TRN), lit: new Float32Array(TRN), n: 0, col: new THREE.Color('#ffffff'), col2: new THREE.Color('#ffffff'), gain: 0.8, inner: 0.04, cov: 0, cov2: 0, life: 0.12, v0: 1.0, v1: 4.0, on: false };
  const trail = {
    theme: null,
    /** a: inner-edge colour, b: outer-edge colour, k: gain, inner: the inner edge's weight (0..1; 0.04 = almost only b),
     *  cover: how much of the background a full-strength trail hides (0 = purely additive), x each colour's saturation
     *  (white / pale trails stay additive: adding the sky to white is still white) */
    setColor(a, b = a, k = 0.8, inner = 0.04, cover = TRAIL_COVER) {
      tr.col.set(a); tr.col2.set(b); tr.gain = k; tr.inner = Math.min(1, Math.max(0, inner));
      const cv = Math.min(0.95, Math.max(0, cover ?? TRAIL_COVER)); tr.cov = cv * satW(tr.col); tr.cov2 = cv * satW(tr.col2);
    },
    reset() { tr.n = 0; },
    /** base / tip: world positions this frame; on: inside an attack window; maxLen: the longest the streak may get (m,
     *  along the tip path) so a fast slash stays a blade-wide streak instead of a sheet */
    update(dt, base, tip, on = true, maxLen = Infinity, gate = 1) {
      if (dt <= 0) return;
      for (let i = 0; i < tr.n; i++) tr.ages[i] += dt;
      while (tr.n > 0 && tr.ages[tr.n - 1] > tr.life) tr.n--;
      if (on) {
        const sp = tr.n ? tip.distanceTo(tr.T[0]) / dt : 0;
        const kb = tr.B[TRN - 1], kt = tr.T[TRN - 1];
        for (let i = TRN - 1; i > 0; i--) { tr.B[i] = tr.B[i - 1]; tr.T[i] = tr.T[i - 1]; tr.ages[i] = tr.ages[i - 1]; tr.lit[i] = tr.lit[i - 1]; }
        tr.B[0] = kb.copy(base); tr.T[0] = kt.copy(tip); tr.ages[0] = 0; tr.lit[0] = Math.min(1, Math.max(0, (sp - tr.v0) / (tr.v1 - tr.v0))) * gate;
        tr.n = Math.min(TRN, tr.n + 1);
        // cap the streak length along the tip path
        let acc = 0;
        for (let i = 1; i < tr.n; i++) { acc += tr.T[i].distanceTo(tr.T[i - 1]); if (acc > maxLen) { tr.n = i; break; } }
      } else if (tr.n) { for (let i = 0; i < tr.n; i++) tr.lit[i] *= Math.exp(-dt * 30); } // outside the window: out fast
      tr.on = tr.n > 1;
      if (tr.on) mesh.visible = true;
    },
    get visible() { return tr.on; },
  };

  // ---- build the strips
  function push(x, y, z, r, g, b, s) { const i = nv++; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; C[i * 3] = r; C[i * 3 + 1] = g; C[i * 3 + 2] = b; S[i] = s; return i; }
  function quad(a, b, c, d) { I[ni++] = a; I[ni++] = b; I[ni++] = c; I[ni++] = b; I[ni++] = d; I[ni++] = c; }
  function camPos(o) { (o || cam)?.getWorldPosition?.(_cam); return _cam; }
  /** a camera-facing strip through pts[0..n) (flat xyz), width w(i) and colour col(i) x f(i) */
  function strip(pts, n, w, r0, g0, b0, r1, g1, b1, f0, f1, cp, minPx) {
    if (n < 2 || nv + n * 2 > maxVerts || ni + (n - 1) * 6 > I.length) return;
    const ppr = minPx > 0 ? pxPerRad() : 0;
    let prev = -1;
    for (let i = 0; i < n; i++) {
      const i0 = Math.max(0, i - 1) * 3, i1 = Math.min(n - 1, i + 1) * 3;
      _t.set(pts[i1] - pts[i0], pts[i1 + 1] - pts[i0 + 1], pts[i1 + 2] - pts[i0 + 2]);
      _q.set(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]);
      _n.subVectors(cp, _q);
      let ww = w;
      if (ppr > 0) ww = Math.max(w, (minPx * _n.length()) / ppr);
      _s.crossVectors(_t, _n); const L = _s.length(); if (L < 1e-9) _s.set(0, ww * 0.5, 0); else _s.multiplyScalar((ww * 0.5) / L);
      const u = n > 1 ? i / (n - 1) : 0, f = f0 + (f1 - f0) * u;
      const r = (r0 + (r1 - r0) * u) * f, g = (g0 + (g1 - g0) * u) * f, b = (b0 + (b1 - b0) * u) * f;
      const a = push(_q.x - _s.x, _q.y - _s.y, _q.z - _s.z, r, g, b, -1), c = push(_q.x + _s.x, _q.y + _s.y, _q.z + _s.z, r, g, b, 1);
      if (prev >= 0) quad(prev, prev + 1, a, c);
      prev = a;
    }
  }
  const FPTS = new Float32Array(FP * 3);
  function drawBolt(b, dt) {
    b.t += dt;
    if (b.t >= b.life) { b.on = false; return; }
    b.nextJag -= dt;
    if (b.nextJag <= 0) { jag(b); b.nextJag = b.flicker; }
    boltPoints(b);
    const u = b.t / b.life, env = Math.min(1, b.t / Math.max(0.001, b.attack)) * (1 - u) ** b.fade * b.inten * b.k;
    const cp = camPos(b.cam);
    const c = b.color, c2 = b.color2;
    // halo (wide, colour2) then core (thin, white-ish colour)
    strip(b.pts, b.np, b.width * 3.2, c2.r, c2.g, c2.b, c2.r, c2.g, c2.b, env * 0.5, env * 0.5, cp, b.minPx * 2.5);
    strip(b.pts, b.np, b.width, c.r, c.g, c.b, c.r, c.g, c.b, env, env, cp, b.minPx);
    for (const f of b.forks) {
      if (!f.on) continue;
      const j = Math.min(b.np - 1, Math.round(f.at * (b.np - 1)));
      _a.set(b.pts[j * 3], b.pts[j * 3 + 1], b.pts[j * 3 + 2]);
      _b.set(b.pts[(b.np - 1) * 3] - b.pts[0], b.pts[(b.np - 1) * 3 + 1] - b.pts[1], b.pts[(b.np - 1) * 3 + 2] - b.pts[2]);
      const L = Math.min(_b.length() * f.len, b.forkLen); if (L < 1e-5) continue;
      _d.copy(_b).normalize().multiplyScalar(0.55).add(_e.copy(f.dir).normalize().multiplyScalar(0.75));
      if (b.normal) _d.addScaledVector(b.normal, -_d.dot(b.normal) * 0.85);
      _d.normalize();
      perp(_d, b.normal, _s, _t);
      for (let i = 0; i <= f.n; i++) {
        const v = i / f.n;
        _p2.copy(_a).addScaledVector(_d, L * v).addScaledVector(_s, f.off[i * 2] * L * 0.3).addScaledVector(_t, f.off[i * 2 + 1] * L * 0.3);
        FPTS[i * 3] = _p2.x; FPTS[i * 3 + 1] = _p2.y; FPTS[i * 3 + 2] = _p2.z;
      }
      strip(FPTS, f.n + 1, b.width * 0.6, c.r, c.g, c.b, c2.r, c2.g, c2.b, env * 0.8, env * 0.15, cp, b.minPx * 0.7);
    }
  }
  function drawRing(r, dt) {
    r.t += dt;
    if (r.t >= r.life) { r.on = false; return; }
    const u = r.t / r.life, e = r.ease ? 1 - (1 - u) ** 2.2 : u;
    const rad = r.r0 + (r.r1 - r.r0) * e, w = r.w0 + (r.w1 - r.w0) * e;
    if (r.centerFn) r.centerFn(r.center, r.t);
    const cp = camPos(r.cam);
    if (r.axisMode === 1) r.axis.copy(UPV); else if (r.axisMode === 2) r.axis.subVectors(cp, r.center).normalize(); else if (r.axisMode === 3) { r.axisFn(r.axis, r.t); r.axis.normalize(); }
    if (r.tilt) { perp(r.axis, null, _s, _t); r.axis.addScaledVector(_s, Math.sin(r.t * 2.3 + r.phase) * r.tilt).addScaledVector(_t, Math.cos(r.t * 1.7 + r.phase) * r.tilt).normalize(); }
    perp(r.axis, null, _s, _t);
    const env = Math.min(1, r.t / Math.max(0.001, r.fadeIn)) * (1 - u) ** 1.3 * r.k;
    const cr = r.color.r + (r.color2.r - r.color.r) * u, cg = r.color.g + (r.color2.g - r.color.g) * u, cb = r.color.b + (r.color2.b - r.color.b) * u;
    const n = r.segs, ph = r.phase + r.t * r.spin;
    let ww = w;
    if (r.minPx > 0) ww = Math.max(w, (r.minPx * cp.distanceTo(r.center)) / pxPerRad());
    if (nv + (n + 1) * 2 > maxVerts || ni + n * 6 > I.length) return;
    let prev = -1;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2 + ph, ca = Math.cos(a), sa = Math.sin(a);
      _d.copy(_s).multiplyScalar(ca).addScaledVector(_t, sa); // radial direction
      let f = env;
      if (r.dash > 0) f *= Math.max(0, Math.sin((i / n) * Math.PI * 2 * r.dash) * 1.6 - 0.2);
      const ri = r.fill ? 0 : rad - ww * 0.5, ro = rad + ww * 0.5;
      const ia = push(r.center.x + _d.x * ri, r.center.y + _d.y * ri, r.center.z + _d.z * ri, cr * f, cg * f, cb * f, r.fill ? 0.3 : -1);
      const ib = push(r.center.x + _d.x * ro, r.center.y + _d.y * ro, r.center.z + _d.z * ro, cr * f, cg * f, cb * f, 1);
      if (prev >= 0) quad(prev, prev + 1, ia, ib);
      prev = ia;
    }
  }
  // the streak fades along the tip's path (bright at the blade, gone at the tail) and toward the inner edge; a fast
  // slash moves the tip several cm per frame, so each frame-to-frame step is cut into ~1.2 cm pieces and the fade runs
  // smoothly over them (never one flat, evenly lit quad)
  function trailSection(i0, i1, u, f) {
    const b0 = tr.B[i0], b1 = tr.B[i1], t0 = tr.T[i0], t1 = tr.T[i1];
    const fi = f * tr.inner, w = Math.min(1, f / Math.max(1e-3, tr.gain)); // w: the strength 0..1 (the cover follows it)
    const a = push(b0.x + (b1.x - b0.x) * u, b0.y + (b1.y - b0.y) * u, b0.z + (b1.z - b0.z) * u, tr.col.r * fi, tr.col.g * fi, tr.col.b * fi, 2 + tr.cov * w * tr.inner);
    push(t0.x + (t1.x - t0.x) * u, t0.y + (t1.y - t0.y) * u, t0.z + (t1.z - t0.z) * u, tr.col2.r * f, tr.col2.g * f, tr.col2.b * f, 2 + tr.cov2 * w);
    return a;
  }
  function drawTrail() {
    if (!tr.on) return;
    const n = tr.n;
    let total = 0, need = 1;
    for (let i = 1; i < n; i++) { const L = tr.T[i].distanceTo(tr.T[i - 1]); total += L; need += Math.min(8, Math.max(1, Math.ceil(L / 0.012))); }
    if (total < 1e-5 || nv + need * 2 > maxVerts || ni + (need - 1) * 6 > I.length) return;
    const fOf = (i, d) => { const age = Math.max(0, 1 - tr.ages[i] / tr.life), w = 1 - d / total; return tr.gain * tr.lit[i] * age * w * w; };
    let prev = trailSection(0, 0, 0, fOf(0, 0)), d = 0;
    for (let i = 1; i < n; i++) {
      const L = tr.T[i].distanceTo(tr.T[i - 1]), k = Math.min(8, Math.max(1, Math.ceil(L / 0.012)));
      for (let j = 1; j <= k; j++) {
        const u = j / k, lit = tr.lit[i - 1] + (tr.lit[i] - tr.lit[i - 1]) * u, age = tr.ages[i - 1] + (tr.ages[i] - tr.ages[i - 1]) * u;
        const w = 1 - (d + L * u) / total, f = tr.gain * lit * Math.max(0, 1 - age / tr.life) * w * w;
        const a = trailSection(i - 1, i, u, f);
        quad(prev, prev + 1, a, a + 1);
        prev = a;
      }
      d += L;
    }
  }
  function update(dt) {
    if (!mesh.visible) return;
    nv = 0; ni = 0;
    let any = false;
    const h = Math.max(0, Math.min(0.05, dt));
    for (const b of bolts) if (b.on) { drawBolt(b, h); any ||= b.on; }
    for (const r of rings) if (r.on) { drawRing(r, h); any ||= r.on; }
    if (tr.on) { drawTrail(); any = true; }
    geo.setDrawRange(0, ni);
    if (ni) { geo.attributes.position.needsUpdate = true; geo.attributes.lcol.needsUpdate = true; geo.attributes.side.needsUpdate = true; geo.index.needsUpdate = true; }
    st.verts = nv; st.peakVerts = Math.max(st.peakVerts, nv);
    mesh.visible = any && ni > 0;
  }
  function clear() { for (const b of bolts) b.on = false; for (const r of rings) r.on = false; tr.n = 0; tr.on = false; mesh.visible = false; geo.setDrawRange(0, 0); }
  return {
    mesh, bolt, ring, trail, update, clear,
    /** cancel the items started for one camera (the turntable closing) */
    clearCam(c) { for (const b of bolts) if (b.cam === c) b.on = false; for (const r of rings) if (r.cam === c) r.on = false; },
    get live() { return bolts.filter((b) => b.on).length + rings.filter((r) => r.on).length + (tr.on ? 1 : 0); },
    stats: () => ({ ...st, live: bolts.filter((b) => b.on).length + rings.filter((r) => r.on).length, trail: tr.on, drawCalls: mesh.visible ? 1 : 0 }),
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); },
  };
}

/** @deprecated kept for callers outside the skin system: a lines mesh that only draws the trail */
export function createRibbon({ parent, life = 0.14, name = 'skin-trail' } = {}) {
  const L = createLines({ parent, maxVerts: 64, name });
  return {
    mesh: L.mesh,
    setColor: (a, b, k, inner, cover) => L.trail.setColor(a, b, k, inner, cover),
    reset: () => L.trail.reset(),
    update(dt, base, tip, on = true) { L.trail.update(dt, base, tip, on); L.update(dt); },
    dispose: () => L.dispose(),
    life,
  };
}

// ---- sprite atlas ---------------------------------------------------------------------------------------------
const GLYPHS = [ // abstract marks (no text): drawn in white on a 128 px cell, centred, line width lw
  (g, S, lw) => { g.beginPath(); g.arc(0, 0, S * 0.3, 0.3, Math.PI * 1.7); g.stroke(); g.beginPath(); g.moveTo(S * 0.05, 0); g.lineTo(S * 0.36, 0); g.stroke(); },
  (g, S, lw) => { g.beginPath(); g.moveTo(0, -S * 0.34); g.lineTo(S * 0.3, S * 0.22); g.lineTo(-S * 0.3, S * 0.22); g.closePath(); g.stroke(); g.fillRect(-lw, -lw, lw * 2, lw * 2); },
  (g, S, lw) => { for (const y of [-0.24, 0, 0.24]) { g.fillRect(-S * 0.32, S * y - lw * 0.7, S * (0.3 + 0.34 * ((y + 0.3) * 1.7 % 1)), lw * 1.4); } },
  (g, S, lw) => { g.beginPath(); g.moveTo(-S * 0.18, -S * 0.32); g.lineTo(-S * 0.32, -S * 0.32); g.lineTo(-S * 0.32, S * 0.32); g.lineTo(-S * 0.18, S * 0.32); g.moveTo(S * 0.18, -S * 0.32); g.lineTo(S * 0.32, -S * 0.32); g.lineTo(S * 0.32, S * 0.32); g.lineTo(S * 0.18, S * 0.32); g.stroke(); g.fillRect(-lw * 1.5, -lw * 1.5, lw * 3, lw * 3); },
  (g, S, lw) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if ((i * 3 + j) % 4 !== 1) { g.beginPath(); g.arc((i - 1) * S * 0.24, (j - 1) * S * 0.24, lw * 1.3, 0, Math.PI * 2); g.fill(); } },
  (g, S, lw) => { for (const x of [-0.16, 0.12]) { g.beginPath(); g.moveTo(S * (x - 0.12), -S * 0.28); g.lineTo(S * (x + 0.12), 0); g.lineTo(S * (x - 0.12), S * 0.28); g.stroke(); } },
  (g, S, lw) => { g.strokeRect(-S * 0.3, -S * 0.3, S * 0.6, S * 0.6); g.beginPath(); g.moveTo(-S * 0.3, 0); g.lineTo(0, -S * 0.3); g.moveTo(-S * 0.3, S * 0.3); g.lineTo(S * 0.3, -S * 0.3); g.moveTo(0, S * 0.3); g.lineTo(S * 0.3, 0); g.stroke(); },
  (g, S, lw) => { g.beginPath(); g.moveTo(0, -S * 0.34); g.lineTo(S * 0.22, 0); g.lineTo(0, S * 0.34); g.lineTo(-S * 0.22, 0); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(0, -S * 0.14); g.lineTo(S * 0.09, 0); g.lineTo(0, S * 0.14); g.lineTo(-S * 0.09, 0); g.closePath(); g.fill(); },
];
export function createAtlas({ renderer = null } = {}) {
  const N = 4, CS = 128, S = N * CS;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = S;
  const g = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter; tex.name = 'skin-atlas';
  const cellXY = (c) => [(c % N) * CS, Math.floor(c / N) * CS]; // canvas y down; the shader flips (cell row = floor(c / 4) from the top)
  // glyphs: white marks with a soft glow, cells 0-7
  GLYPHS.forEach((draw, i) => {
    const [x, y] = cellXY(i);
    g.save(); g.beginPath(); g.rect(x, y, CS, CS); g.clip(); g.translate(x + CS / 2, y + CS / 2);
    const lw = CS * 0.055; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff';
    g.shadowColor = 'rgba(255,255,255,0.9)'; g.shadowBlur = CS * 0.08;
    draw(g, CS, lw);
    g.restore();
  });
  const dyn = new Map(); // key -> { cell, used }
  let clock = 0;
  const st = { painted: 0 };
  return {
    texture: tex,
    /** atlas cell of a theme sprite (painted on first use with draw(g, S) on a 128 px cell; S = 128) */
    cell(key, draw) {
      clock++;
      const hit = dyn.get(key); if (hit) { hit.used = clock; return hit.cell; }
      let cell = -1;
      const usedCells = new Set([...dyn.values()].map((e) => e.cell));
      for (let c = 8; c < N * N; c++) if (!usedCells.has(c)) { cell = c; break; }
      if (cell < 0) { let old = null; for (const [k, e] of dyn) if (!old || e.used < old[1].used) old = [k, e]; cell = old[1].cell; dyn.delete(old[0]); }
      const [x, y] = cellXY(cell);
      g.save(); g.clearRect(x, y, CS, CS); g.beginPath(); g.rect(x, y, CS, CS); g.clip(); g.translate(x, y);
      try { draw(g, CS); } catch (e) { console.error('[skins] sprite', key, e); }
      g.restore();
      dyn.set(key, { cell, used: clock }); st.painted++;
      tex.needsUpdate = true;
      return cell;
    },
    stats: () => ({ cells: dyn.size, painted: st.painted }),
    init() { try { renderer?.initTexture?.(tex); } catch { /* uploads on first draw */ } },
    dispose() { tex.dispose(); canvas.width = canvas.height = 0; },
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
 * n points of a silhouette drawn by draw(g, S, { coat: '#f00', mask: '#0f0', eye: '#00f' }) on a 100 px canvas, in
 * local space (unit height ~1, facing +z, centred), with a tone per point: 0 mask (g), 1 coat (r), 2 eyes (b, bright).
 * pose2(x, y, tone) -> [x, y]: the second pose (same point order); default: the same points, slightly larger.
 */
export function shapeFromDrawing(draw, n = 180, seed = 7, pose2 = null) {
  const S = 100, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true }); draw(g, S, { coat: '#f00', mask: '#0f0', eye: '#00f' });
  const d = g.getImageData(0, 0, S, S).data;
  const solid = (x, y) => x >= 0 && y >= 0 && x < S && y < S && d[(y * S + x) * 4 + 3] > 128;
  const edge = (x, y) => solid(x, y) && (!solid(x - 2, y) || !solid(x + 2, y) || !solid(x, y - 2) || !solid(x, y + 2));
  let a = seed >>> 0; const R = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  const has = [0, 1, 2].map((ch) => { for (let i = 0; i < d.length; i += 4) if (d[i + ch] >= 128 && d[i + 3] >= 128) return true; return false; });
  const pick = (ch, onEdge) => { // a random pixel of channel ch (0 r coat, 1 g mask, 2 b eyes / nose)
    if (!has[ch]) ch = has[0] ? 0 : has[1] ? 1 : 2;
    for (let tries = 0; tries < 6000; tries++) {
      const x = Math.floor(R() * S), y = Math.floor(R() * S), i = (y * S + x) * 4;
      if (d[i + ch] < 128 || d[i + 3] < 128 || (onEdge && !edge(x, y))) continue;
      return [x / S - 0.5, 0.5 - y / S];
    }
    return [0, 0];
  };
  const p0 = new Float32Array(n * 3), p1 = new Float32Array(n * 3), tone = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i < n * 0.08 ? 2 : i < n * 0.55 ? 1 : 0, ch = t === 2 ? 2 : t === 1 ? 0 : 1;
    const [x0, y0] = pick(ch, t !== 2 && R() < 0.5), z = (R() - 0.5) * 0.08;
    const [x1, y1] = pose2 ? pose2(x0, y0, t) : [x0 * 1.08, y0 * 1.08];
    p0.set([x0, y0, z], i * 3); p1.set([x1, y1, z], i * 3); tone[i] = t;
  }
  return { n, neutral: p0, howl: p1, tone };
}
/**
 * n points of the husky head in local space (unit height ~1, facing +z, centred), two poses (neutral, howl: head up,
 * jaw open) with the same point order, and a tone per point: 0 white mask, 1 coat, 2 eyes / nose (bright).
 */
export function huskyShape(n = 180, seed = 7) {
  // howl pose: the head tips back about the neck (0, -0.38) and the lower jaw drops
  const piv = [0, -0.38], ang = 0.42, ca = Math.cos(ang), sa = Math.sin(ang);
  return shapeFromDrawing(drawHusky, n, seed, (x0, y0) => {
    const jaw = y0 < -0.3 && Math.abs(x0) < 0.11 ? 0.07 : 0; // chin points
    const x = x0 - piv[0], y = y0 - piv[1] - jaw;
    return [piv[0] + x * ca - y * sa, piv[1] + x * sa + y * ca + 0.05];
  });
}

/** draw a spirit sprite (glowing silhouette with a soft halo in the coat colour, normal blending) on a cell:
 *  draw(g, S, cols) is the silhouette painter (drawHusky or a theme's shape.draw) */
export function drawGhost(g, S, draw, { color = '#e6fbff', coat = '#5fd0ff', eye = '#0b1c2e' } = {}) {
  g.save(); g.shadowColor = coat; g.shadowBlur = S * 0.11; g.globalAlpha = 0.9;
  draw(g, S, { coat, mask: color, eye });
  g.restore();
}
/** the husky head as a glowing sprite texture (128 px, normal blending). The caller owns (disposes) the texture. */
export function ghostTexture({ color = '#e6fbff', coat = '#5fd0ff', eye = '#0b1c2e' } = {}) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  drawGhost(c.getContext('2d'), S, drawHusky, { color, coat, eye });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.name = 'skin-ghost';
  return t;
}
