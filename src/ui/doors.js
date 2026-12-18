// Door / Enter-Building Mechanic (Lane B)
// Shows an interactive [E] prompt when near a registered interior entrance or exit,
// and teleports the player smoothly across the exterior wall collider.
import { DOORS, INTERIORS } from '../world/interiors/registry.js';

export function initDoors(ctx, player, hud) {
  const hudRoot = document.getElementById('hud') || document.body;

  // Inject minimal self-contained styles for Lane B UI
  const style = document.createElement('style');
  style.textContent = `
    #laneB-door-prompt {
      position: fixed; left: 50%; bottom: 88px; transform: translateX(-50%);
      background: rgba(18, 20, 24, 0.88); color: #fff;
      border: 1px solid rgba(255,255,255,0.18); border-left: 4px solid #c8102e;
      padding: 10px 18px; border-radius: 8px; font-size: 14px; font-weight: 600;
      box-shadow: 0 6px 24px rgba(0,0,0,0.45); pointer-events: auto; cursor: pointer;
      display: none; align-items: center; gap: 10px; z-index: 25;
      backdrop-filter: blur(6px);
    }
    #laneB-door-prompt kbd {
      background: #c8102e; color: #fff; padding: 2px 8px; border-radius: 4px; font-weight: 700;
    }
    #laneB-fade {
      position: fixed; inset: 0; background: #000; opacity: 0; pointer-events: none;
      transition: opacity 0.22s ease; z-index: 60;
    }
  `;
  document.head.appendChild(style);

  const promptEl = document.createElement('div');
  promptEl.id = 'laneB-door-prompt';
  hudRoot.appendChild(promptEl);

  const fadeEl = document.createElement('div');
  fadeEl.id = 'laneB-fade';
  document.body.appendChild(fadeEl);

  let activeCandidate = null; // { door, mode: 'enter'|'exit' }
  let transitioning = false;

  function findCandidate() {
    const px = player.pos.x, py = player.pos.y, pz = player.pos.z;
    let best = null, bestDist = Infinity;
    for (const d of DOORS) {
      const r = d.radius || 3.8;
      const dOut = Math.hypot(px - d.out.x, pz - d.out.z);
      if (dOut < r && Math.abs(py - d.out.y) < 3.0 && dOut < bestDist) {
        best = { door: d, mode: 'enter' };
        bestDist = dOut;
      }
      const dIn = Math.hypot(px - d.in.x, pz - d.in.z);
      if (dIn < r && Math.abs(py - d.in.y) < 3.0 && dIn < bestDist) {
        best = { door: d, mode: 'exit' };
        bestDist = dIn;
      }
    }
    return best;
  }

  function triggerDoor(cand) {
    if (!cand || transitioning) return;
    transitioning = true;
    const { door, mode } = cand;
    const target = mode === 'enter' ? door.in : door.out;
    fadeEl.style.opacity = '1';
    setTimeout(() => {
      player.fly = false;
      player.teleport(target.x, target.z, target.y, target.yaw);
      if (ctx.laneB) ctx.laneB.currentInterior = mode === 'enter' ? door.interiorId : null;
      const msg = mode === 'enter'
        ? `进入 ${door.buildingZh || door.buildingName} · ${door.buildingName}`
        : `离开 ${door.buildingZh || door.buildingName} · Exited`;
      hud?.ui?.toast(msg);
      setTimeout(() => {
        fadeEl.style.opacity = '0';
        transitioning = false;
      }, 120);
    }, 180);
  }

  promptEl.addEventListener('click', (e) => {
    e.stopPropagation();
    triggerDoor(activeCandidate);
  });

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (ctx.ui?.modalOpen) return;
    if (e.code === 'KeyE' && activeCandidate) {
      e.preventDefault();
      triggerDoor(activeCandidate);
    }
  });

  ctx.onUpdate(() => {
    if (ctx.ui?.modalOpen) {
      promptEl.style.display = 'none';
      return;
    }
    const cand = findCandidate();
    activeCandidate = cand;
    if (!cand) {
      promptEl.style.display = 'none';
      return;
    }
    const { door, mode } = cand;
    promptEl.style.display = 'flex';
    if (mode === 'enter') {
      promptEl.innerHTML = `<kbd>E</kbd><span>进入 ${door.buildingZh || door.buildingName} · Enter ${door.buildingName} <small style="opacity:.7">(${door.zh || door.label})</small></span>`;
    } else {
      promptEl.innerHTML = `<kbd>E</kbd><span>离开建筑 · Exit ${door.buildingName}</span>`;
    }
  });

  return {
    enterInterior(id) {
      const def = INTERIORS.find((i) => i.id === id);
      if (!def || !def.doors?.length) return false;
      const d = def.doors[0];
      player.fly = false;
      player.teleport(d.in.x, d.in.z, d.in.y, d.in.yaw);
      if (ctx.laneB) ctx.laneB.currentInterior = id;
      return true;
    },
  };
}
