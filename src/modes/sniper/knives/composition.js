// 狙击对局 Sniper Duel — screen composition measurement for the first-person knife (shared; tests, harness, debug).
//
// Renders the viewmodel scene into a small offscreen target at a fixed 16:9 aspect with a flat white override
// material, reads it back and returns bounding boxes as fractions of the screen (x: 0 = left; y: 0 = TOP edge):
//   all    hand + arm + knife (everything visible in the viewmodel scene)
//   knife  the knife meshes only (arm meshes hidden)
//   tip    the blade tip socket projected to the screen (+ whether it is inside the frame)
//   fist   the Hand bone projected to the screen
// Coverage = lit pixels / all pixels; area = bounding-box area / screen area.
import { VIEWMODEL } from './viewmodelConfig.ts';

let rt = null, white = null, buf = null;

function bboxOf(px, w, h) {
  let x0 = w, x1 = -1, y0 = h, y1 = -1, n = 0;
  for (let y = 0; y < h; y++) {
    const row = y * w * 4;
    for (let x = 0; x < w; x++) {
      if (px[row + x * 4] > 16) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
  }
  if (x1 < 0) return null;
  // WebGL rows start at the bottom: flip y so 0 = top edge
  const top = (h - 1 - y1) / h, bottom = (h - y0) / h;
  return { x0: x0 / w, x1: (x1 + 1) / w, y0: top, y1: bottom, area: ((x1 + 1 - x0) / w) * (bottom - top), cover: n / (w * h) };
}

/**
 * opts: { THREE, renderer, scene, camera (viewmodel camera), knifeMeshes: [], armMeshes: [], tip: Object3D,
 *         fist: Object3D, width = 384 }
 */
export function measureComposition({ THREE, renderer, scene, camera, knifeMeshes = [], armMeshes = [], tip = null, fist = null, width = 384 }) {
  const aspect = VIEWMODEL.composition.aspect;
  const w = width, h = Math.round(width / aspect);
  if (!rt || rt.width !== w || rt.height !== h) { rt?.dispose(); rt = new THREE.WebGLRenderTarget(w, h); buf = new Uint8Array(w * h * 4); }
  if (!white) white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const prev = { target: renderer.getRenderTarget(), aspect: camera.aspect, ov: scene.overrideMaterial, bg: scene.background, auto: renderer.autoClear, tm: renderer.toneMapping };
  const cc = new THREE.Color(); renderer.getClearColor(cc); const ca = renderer.getClearAlpha();
  camera.aspect = aspect; camera.updateProjectionMatrix();
  scene.overrideMaterial = white; scene.background = null;
  renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.autoClear = true; renderer.toneMapping = THREE.NoToneMapping;
  const shot = () => { renderer.clear(); renderer.render(scene, camera); renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf); return bboxOf(buf, w, h); };
  let all = null, knife = null;
  try {
    all = shot();
    const vis = armMeshes.map((m) => [m, m.visible]);
    for (const m of armMeshes) m.visible = false;
    knife = knifeMeshes.length ? shot() : null;
    for (const [m, v] of vis) m.visible = v;
  } finally {
    renderer.setRenderTarget(prev.target); renderer.setClearColor(cc, ca); renderer.autoClear = prev.auto; renderer.toneMapping = prev.tm;
    scene.overrideMaterial = prev.ov; scene.background = prev.bg;
    camera.aspect = prev.aspect; camera.updateProjectionMatrix();
  }
  const proj = (o) => {
    if (!o) return null;
    o.updateWorldMatrix(true, false);
    const p = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
    const c = p.clone().applyMatrix4(camera.matrixWorldInverse);
    camera.aspect = aspect; camera.updateProjectionMatrix();
    p.project(camera);
    camera.aspect = prev.aspect; camera.updateProjectionMatrix();
    const x = (p.x + 1) / 2, y = (1 - p.y) / 2;
    return { x, y, inFront: c.z < 0, inside: c.z < 0 && x >= 0 && x <= 1 && y >= 0 && y <= 1 };
  };
  return { all, knife, tip: proj(tip), fist: proj(fist), w, h };
}

/** check a measurement against the composition box (VIEWMODEL.composition). Returns { ok, fails: [] } */
export function checkComposition(m, box = VIEWMODEL.composition) {
  const fails = [];
  const a = m.all;
  if (!a) return { ok: false, fails: ['nothing on screen'] };
  if (a.x0 < box.x[0] - 1e-3) fails.push(`left edge ${a.x0.toFixed(3)} < ${box.x[0]}`);
  if (a.x1 > box.x[1] + 1e-3 && a.x1 < 0.999) fails.push(`right edge ${a.x1.toFixed(3)} > ${box.x[1]}`); // the arm may run off the right edge
  if (a.y0 < box.y[0] - 1e-3) fails.push(`top edge ${a.y0.toFixed(3)} < ${box.y[0]}`);
  if (a.area < box.area[0] - 1e-3 || a.area > box.area[1] + 1e-3) fails.push(`area ${a.area.toFixed(3)} outside ${box.area.join('..')}`);
  if (m.tip && (!m.tip.inside || m.tip.y < box.tipTopMin)) fails.push(`tip ${m.tip.inside ? 'y ' + m.tip.y.toFixed(3) : 'off screen'}`);
  if (m.fist && m.fist.x < 0.5 + box.crosshairClear) fails.push(`fist x ${m.fist.x.toFixed(3)} too close to the crosshair`);
  return { ok: fails.length === 0, fails };
}
