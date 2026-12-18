// Red aviation obstruction lights on the tallest towers (blinking, night only) — one Points draw call.
import * as THREE from 'three';

function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** lights: [[x, y, z, h], ...] — dedupe to the tallest within 30 m */
export function buildNightLights(ctx, parent, lights) {
  lights.sort((a, b) => b[3] - a[3]);
  const kept = [];
  for (const l of lights) if (!kept.some((k) => Math.hypot(k[0] - l[0], k[2] - l[2]) < 30)) kept.push(l);
  const pos = new Float32Array(kept.length * 3), phase = [];
  kept.forEach((l, i) => { pos.set([l[0], l[1], l[2]], i * 3); });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: 0xff2a1a, size: 7, sizeAttenuation: false, map: dotTexture(), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(g, mat);
  pts.name = 'skyline-aviation-lights';
  pts.frustumCulled = false;
  pts.renderOrder = 2;
  parent.add(pts);
  let night = 0;
  ctx.time.onChange((t) => { night = t.night; pts.visible = night > 0.2; });
  ctx.onUpdate((dt, el) => {
    if (!pts.visible) return;
    // slow synchronous blink (~30 per minute), soft ramp
    const s = 0.5 + 0.5 * Math.sin(el * Math.PI * 1.0);
    mat.opacity = Math.min(1, night * 1.2) * (0.15 + 0.85 * s * s);
  });
  return pts;
}
