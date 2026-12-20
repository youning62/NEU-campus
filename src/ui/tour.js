// Guided Campus Tour Mode (Lane B)
// Toggleable with [G]. Walks/teleports visitors through 8 iconic Northeastern landmarks
// with bilingual narration and Next / Prev / Auto-Play controls.

const TOUR_STOPS = [
  {
    name: 'Krentzman Quad · 克伦茨曼广场',
    desc: 'The historic heart of Northeastern University, framed by Ell Hall, Richards Hall, and the iconic brick walkways.',
    x: 72, z: -38, y: null, yaw: 175 * Math.PI / 180,
  },
  {
    name: 'Ell Hall · 埃尔楼 (1947)',
    desc: 'Classical buff-brick centerpiece housing Blackman Auditorium and Student Services. Walk up the steps and press [E] to enter.',
    x: 87.1, z: -10.0, y: 1.75, yaw: 205 * Math.PI / 180,
  },
  {
    name: 'Curry Student Center · 柯里学生活动中心 (1965)',
    desc: 'Campus hub with the West Glass Pavilion overlooking Centennial Common, Food Court, Bookstore, and AfterHOURS.',
    x: 112, z: 96, y: 0.15, yaw: 240 * Math.PI / 180,
  },
  {
    name: 'Snell Library · 斯内尔图书馆 (1990)',
    desc: '24/7 research & study hub featuring the Digital Media Commons, 3D Printing Lab, and Argo Tea. Press [E] at the doors to explore inside!',
    x: 62, z: 110, y: null, yaw: 213 * Math.PI / 180,
  },
  {
    name: 'Centennial Common · 百年草坪',
    desc: 'Green lawn at the center of campus linking Snell Library, Curry, Egan, and Shillman Hall.',
    x: -15, z: 120, y: null, yaw: 260 * Math.PI / 180,
  },
  {
    name: 'ISEC · 跨学科科学与工程综合楼 (2017)',
    desc: 'Payette-designed 6-story atrium with curved bronze-fin screen, wood-slat balconies, and Caffé Strega.',
    x: 190.5, z: 300, y: null, yaw: 0.05,
  },
  {
    name: 'Northeastern EXP · EXP 科研大楼 (2023)',
    desc: 'Sister research complex to ISEC, featuring horizontal anodized fins, robotics labs, and a timber forum stair.',
    x: 139, z: 362, y: null, yaw: 25 * Math.PI / 180,
  },
  {
    name: 'Ruggles Station · 拉格斯站 (1987)',
    desc: 'Major MBTA Orange Line & Commuter Rail transit hub connecting Northeastern directly to downtown Boston.',
    x: 78, z: 335, y: null, yaw: 225 * Math.PI / 180,
  },
];

export function initTour(ctx, player, hud) {
  const hudRoot = document.getElementById('hud') || document.body;
  const style = document.createElement('style');
  style.textContent = `
    #laneB-tour {
      position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%);
      width: min(460px, 92vw); background: rgba(18, 20, 24, 0.92); color: #fff;
      border: 1px solid rgba(255,255,255,0.16); border-top: 3px solid #c8102e;
      border-radius: 10px; padding: 12px 16px; pointer-events: auto;
      box-shadow: 0 8px 28px rgba(0,0,0,0.5); z-index: 26; display: none;
      backdrop-filter: blur(8px);
    }
    #laneB-tour.open { display: block; }
    #laneB-tour .t-top { display: flex; justify-content: space-between; align-items: center; font-weight: 700; font-size: 14px; }
    #laneB-tour .t-idx { font-size: 12px; color: #ff6b78; }
    #laneB-tour .t-desc { font-size: 12px; opacity: 0.85; margin: 6px 0 10px; line-height: 1.45; }
    #laneB-tour .t-btns { display: flex; gap: 8px; justify-content: flex-end; }
    #laneB-tour button {
      background: #2b2e35; color: #fff; border: none; border-radius: 6px;
      padding: 5px 12px; font-size: 12px; font-weight: 600; cursor: pointer;
    }
    #laneB-tour button:hover { background: #c8102e; }
    #laneB-tour button.primary { background: #c8102e; }
  `;
  document.head.appendChild(style);

  const box = document.createElement('div');
  box.id = 'laneB-tour';
  hudRoot.appendChild(box);

  let active = false;
  let idx = 0;
  let autoTimer = null;

  function go(i) {
    idx = (i + TOUR_STOPS.length) % TOUR_STOPS.length;
    const s = TOUR_STOPS[idx];
    player.fly = false;
    player.teleport(s.x, s.z, s.y, s.yaw);
    if (ctx.laneB) ctx.laneB.currentInterior = null;
    render();
  }

  function render() {
    const s = TOUR_STOPS[idx];
    box.innerHTML = `
      <div class="t-top"><span>${s.name}</span><span class="t-idx">${idx + 1} / ${TOUR_STOPS.length}</span></div>
      <div class="t-desc">${s.desc}</div>
      <div class="t-btns">
        <button id="tour-prev">← Prev</button>
        <button id="tour-auto">${autoTimer ? 'Pause' : 'Auto'}</button>
        <button id="tour-next" class="primary">Next →</button>
        <button id="tour-close">Close [G]</button>
      </div>
    `;
    box.querySelector('#tour-prev').onclick = () => go(idx - 1);
    box.querySelector('#tour-next').onclick = () => go(idx + 1);
    box.querySelector('#tour-auto').onclick = () => {
      if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
      else { autoTimer = setInterval(() => go(idx + 1), 8000); }
      render();
    };
    box.querySelector('#tour-close').onclick = () => toggle(false);
  }

  function toggle(force) {
    active = force !== undefined ? force : !active;
    if (active) {
      document.exitPointerLock?.();
      box.classList.add('open');
      go(idx);
      hud?.ui?.toast('校园导览 Guided Tour: ON');
    } else {
      if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
      box.classList.remove('open');
    }
  }

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.code === 'KeyG') toggle();
  });

  return { toggle };
}
