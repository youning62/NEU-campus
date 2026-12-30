// Campus Kart: animated chevron arrows painted on the track, generated from the spline's curvature.
//   corners  (|curvature| > 1/45 m): a chain of chevrons from 14 m before the turn to its exit, on the outside half of
//            the road, lit one after another (chase) in the racing direction;
//   straights (|curvature| < 1/140 m for > 45 m): groups of three centre chevrons every ~40 m.
// One InstancedMesh (a flat quad + a canvas chevron texture). The material is a MeshBasicMaterial patched with a
// time uniform: the chevron scrolls forward inside its quad and each instance pulses with its own phase.
import * as THREE from 'three';

export function buildArrows(T, group) {
  const { N, ks, half, L } = T;
  const list = []; // {s, off, phase, scale}
  // ---- corners
  const KC = 1 / 45;
  const runs = [];
  { // contiguous runs over the closed loop
    let start = -1;
    const on = (i) => Math.abs(ks[(i + N) % N]) > KC;
    let i0 = 0; while (on(i0) && i0 < N) i0++; // start scanning from a non-corner sample
    for (let n = 0; n <= N; n++) {
      const i = (i0 + n) % N, o = on(i);
      if (o && start < 0) start = i0 + n;
      if ((!o || n === N) && start >= 0) { runs.push([start, i0 + n]); start = -1; }
    }
  }
  for (const [a, b] of runs) {
    if ((b - a) * T.ds < 5) continue;
    let ksum = 0; for (let n = a; n < b; n++) ksum += ks[n % N];
    const dir = Math.sign(ksum), sA = a * T.ds - 14, sB = b * T.ds;
    let n = 0;
    for (let s = sA; s <= sB; s += 4.5, n++) list.push({ s, off: -dir * half * 0.42, phase: n * 0.55, scale: 1 });
  }
  // ---- straights
  const KS = 1 / 140;
  {
    let start = -1;
    const st = (i) => Math.abs(ks[(i + N) % N]) < KS;
    let i0 = 0; while (st(i0) && i0 < N) i0++;
    for (let n = 0; n <= N; n++) {
      const i = (i0 + n) % N, o = st(i);
      if (o && start < 0) start = i0 + n;
      if ((!o || n === N) && start >= 0) {
        const len = (i0 + n - start) * T.ds;
        if (len > 45) {
          for (let s = start * T.ds + 12; s < (i0 + n) * T.ds - 12; s += 40) for (let m = 0; m < 3; m++) list.push({ s: s + m * 3.2, off: 0, phase: m * 0.9, scale: 1.15 });
        }
        start = -1;
      }
    }
  }
  // drop arrows that would sit on the start line / grid or a boost pad
  const clear = (s) => {
    const sm = ((s % L) + L) % L;
    if (sm < 3 || sm > L - 28) return false;
    for (const b of T.boostPads || []) if (sm > b.s0 - 2 && sm < b.s1 + 2) return false;
    return true;
  };
  const items = list.filter((a) => clear(a.s));

  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g2 = c.getContext('2d');
  g2.clearRect(0, 0, 64, 64);
  g2.lineJoin = 'miter'; g2.lineCap = 'butt';
  g2.strokeStyle = 'rgba(20,20,20,0.55)'; g2.lineWidth = 16; g2.beginPath(); g2.moveTo(8, 48); g2.lineTo(32, 20); g2.lineTo(56, 48); g2.stroke();
  g2.strokeStyle = '#fff2a8'; g2.lineWidth = 10; g2.beginPath(); g2.moveTo(8, 48); g2.lineTo(32, 20); g2.lineTo(56, 48); g2.stroke();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapT = THREE.RepeatWrapping; tex.wrapS = THREE.ClampToEdgeWrapping;

  const geo = new THREE.PlaneGeometry(2.4, 1.8); geo.rotateX(-Math.PI / 2);
  const phase = new Float32Array(items.length);
  const uTime = { value: 0 };
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -10, color: '#ffffff' });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPhase;\nvarying float vPhase;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvPhase = aPhase;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying float vPhase;')
      .replace('#include <map_fragment>', `
        vec4 sampledDiffuseColor = texture2D( map, vMapUv - vec2( 0.0, fract( uTime * 0.9 ) ) );
        diffuseColor *= sampledDiffuseColor;
        float pulse = 0.5 + 0.5 * sin( uTime * 5.0 - vPhase );
        diffuseColor.a *= 0.35 + 0.65 * pulse * pulse;
        diffuseColor.rgb *= 0.8 + 0.5 * pulse;`);
  };
  mat.customProgramCacheKey = () => 'kart-arrows-v1';
  const im = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length));
  im.name = 'kart-arrows'; im.renderOrder = 4; im.count = items.length;
  const o = new THREE.Object3D(), p = {};
  items.forEach((a, n) => {
    T.at(a.s, a.off, p);
    o.position.set(p.x, T.heightAt(p.x, p.z) + 0.074, p.z); o.rotation.set(0, p.yaw, 0); o.scale.setScalar(a.scale); o.updateMatrix();
    im.setMatrixAt(n, o.matrix); phase[n] = a.phase;
  });
  geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
  im.computeBoundingSphere();
  group.add(im);
  return { mesh: im, count: items.length, update(t) { uTime.value = t; }, list: items };
}
