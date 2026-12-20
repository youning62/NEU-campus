// Mobile & Touch Controls Overlay (Lane B)
// Auto-displays on touch-capable viewports (or toggle via ?touch=1) with quick action buttons.

export function initMobileControls(ctx, player) {
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0 || new URLSearchParams(location.search).has('touch');
  if (!isTouch) return;

  const hudRoot = document.getElementById('hud') || document.body;
  const style = document.createElement('style');
  style.textContent = `
    #laneB-touch {
      position: fixed; right: 16px; bottom: 250px; display: flex; flex-direction: column;
      gap: 8px; pointer-events: auto; z-index: 24;
    }
    #laneB-touch button {
      background: rgba(18, 20, 24, 0.78); color: #fff; border: 1px solid rgba(255,255,255,0.22);
      border-radius: 8px; padding: 8px 12px; font-size: 12px; font-weight: 700;
      backdrop-filter: blur(4px); touch-action: manipulation;
    }
    #laneB-touch button:active { background: #c8102e; }
  `;
  document.head.appendChild(style);

  const bar = document.createElement('div');
  bar.id = 'laneB-touch';
  bar.innerHTML = `
    <button data-k="KeyE">Enter [E]</button>
    <button data-k="Space">Jump</button>
    <button data-k="KeyF">Fly [F]</button>
    <button data-k="KeyM">Map [M]</button>
    <button data-k="KeyG">Tour [G]</button>
  `;
  hudRoot.appendChild(bar);

  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: btn.dataset.k }));
  });
}
