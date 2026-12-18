// Performance Monitor & Adaptive LOD Budget (Lane B)
// Toggle HUD overlay with [P]. Tracks FPS, draw calls, triangles, and adapts pixelRatio on low FPS.

export function initPerfBudget(ctx) {
  const hudRoot = document.getElementById('hud') || document.body;
  const style = document.createElement('style');
  style.textContent = `
    #laneB-perf {
      position: fixed; right: 18px; top: 52px; background: rgba(14, 16, 20, 0.82);
      color: #cfe3ff; font-family: monospace; font-size: 11px; padding: 6px 10px;
      border-radius: 6px; border: 1px solid rgba(255,255,255,0.14);
      pointer-events: none; z-index: 20; display: none; line-height: 1.5;
    }
    #laneB-perf.open { display: block; }
  `;
  document.head.appendChild(style);

  const el = document.createElement('div');
  el.id = 'laneB-perf';
  hudRoot.appendChild(el);

  let open = false;
  let frames = 0, acc = 0, fps = 60, ecoApplied = false;

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.code === 'KeyP') {
      open = !open;
      el.classList.toggle('open', open);
    }
  });

  ctx.onUpdate((dt) => {
    frames++;
    acc += dt;
    if (acc < 0.6) return;
    fps = Math.round(frames / acc);
    frames = 0;
    acc = 0;

    // Adaptive pixelRatio budget if FPS drops sustainably below 26
    if (fps < 26 && !ecoApplied) {
      ecoApplied = true;
      ctx.renderer.setPixelRatio(1);
    } else if (fps > 48 && ecoApplied) {
      ecoApplied = false;
      ctx.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    }

    if (open) {
      const info = ctx.renderer.info.render;
      el.innerHTML = `FPS: <b>${fps}</b>${ecoApplied ? ' (Eco)' : ''}<br>Calls: ${info.calls} · Tris: ${(info.triangles / 1000).toFixed(0)}k`;
    }
  });
}
