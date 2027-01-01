// Campus Kart — 选车 vehicle select screen (DOM overlay over the 3D showroom that index.js drives).
//
//   createSelectUI(vehicles, handlers) -> { show(i), hide(), set(i), visible, dispose() }
//   handlers: pick(i) (a card was clicked / ←→), confirm() (开始 Start / Enter), jump() (试跳 Jump / Space), exit()
// Keys are read by index.js (one key handler for the whole mode): ←/A → prev, →/D next, Enter start, Space jump,
// Esc exit; gamepad d-pad / stick, A start, X jump. The showroom camera orbits the chosen vehicle on the start grid.
const CSS = `
#kart-select{position:fixed;inset:0;z-index:12;pointer-events:none;color:#fff;font-family:Helvetica,Arial,"PingFang SC","Microsoft YaHei",sans-serif;text-shadow:0 2px 6px rgba(0,0,0,.65)}
#kart-select.hidden{display:none}
#kart-select .ks-top{position:absolute;left:0;right:0;top:22px;text-align:center}
#kart-select .ks-top h1{margin:0;font-size:40px;font-weight:900;font-style:italic;letter-spacing:1px}
#kart-select .ks-top div{font-size:15px;opacity:.9;margin-top:4px}
#kart-select .ks-name{position:absolute;left:0;right:0;bottom:214px;text-align:center}
#kart-select .ks-name b{display:block;font-size:34px;font-weight:900}
#kart-select .ks-name span{display:block;font-size:15px;opacity:.92;margin-top:4px;padding:0 20px}
#kart-select .ks-cards{position:absolute;left:50%;bottom:92px;transform:translateX(-50%);display:flex;gap:12px;pointer-events:auto}
#kart-select .ks-card{width:150px;padding:10px 8px 9px;border-radius:12px;background:rgba(16,16,20,.72);border:3px solid rgba(255,255,255,.25);cursor:pointer;text-align:center;text-shadow:none;transition:transform .12s,border-color .12s}
#kart-select .ks-card:hover{border-color:rgba(255,255,255,.6)}
#kart-select .ks-card.on{border-color:#ffd23f;transform:translateY(-6px);background:rgba(200,16,46,.82)}
#kart-select .ks-card i{display:block;height:20px;border-radius:6px;margin:0 6px 7px}
#kart-select .ks-card b{display:block;font-size:16px}
#kart-select .ks-card small{display:block;font-size:12px;opacity:.85;margin-top:2px}
#kart-select .ks-bar{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);display:flex;gap:10px;pointer-events:auto}
#kart-select button{font-size:16px;padding:10px 18px;border-radius:9px;border:none;cursor:pointer;color:#fff;background:#2c2c30;font-weight:700}
#kart-select button:hover{background:#44464d}
#kart-select button.go{background:#c8102e;font-size:18px;padding:10px 28px}
#kart-select button.go:hover{background:#e0223f}
#kart-select .ks-keys{position:absolute;left:50%;top:104px;transform:translateX(-50%);white-space:nowrap;font-size:12px;line-height:1.7;padding:2px 14px;border-radius:12px;background:rgba(0,0,0,.42);text-shadow:none}
#kart-select kbd{background:rgba(255,255,255,.24);border-radius:3px;padding:0 5px;font-family:inherit}
`;
// one colour strip per vehicle for its card (the files' own paint: golf red, patrol black/white, trolley green/white, shuttle red/black)
const SWATCH = {
  golf: 'linear-gradient(90deg,#d8232f 0 70%,#f4f1ea 70%)',
  patrol: 'linear-gradient(90deg,#111 0 35%,#f3f3f3 35% 65%,#111 65%)',
  trolley: 'linear-gradient(90deg,#f1f1f1 0 40%,#0f8a3a 40%)',
  shuttle: 'linear-gradient(90deg,#ff4a2a 0 60%,#151515 60%)',
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createSelectUI(vehicles, handlers) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const root = document.createElement('div'); root.id = 'kart-select'; root.className = 'hidden';
  root.innerHTML = `
    <div class="ks-top"><h1>选择赛车 Choose your vehicle</h1><div>四辆车性能相同，只是外观不同 · all four drive the same, pick the look you like</div></div>
    <div class="ks-name"><b></b><span></span></div>
    <div class="ks-cards">${vehicles.map((v, i) => `<div class="ks-card" data-i="${i}"><i style="background:${SWATCH[v.id] || '#888'}"></i><b>${esc(v.zh)}</b><small>${esc(v.en)}</small></div>`).join('')}</div>
    <div class="ks-bar"><button data-a="prev" title="上一辆 Previous (← / A)">◀</button><button data-a="jump" title="试跳 Jump (Space)">⤒ 试跳 Jump</button><button data-a="go" class="go" title="开始 Start (Enter)">开始比赛 Start ▶</button><button data-a="next" title="下一辆 Next (→ / D)">▶</button><button data-a="exit" title="返回校园 Back to campus (Esc)">返回 Back</button></div>
    <div class="ks-keys"><kbd>←</kbd><kbd>→</kbd> 换车 switch · <kbd>Space</kbd> 试跳 jump · <kbd>Enter</kbd> 开始 start · <kbd>Esc</kbd> 返回校园 back</div>`;
  document.body.appendChild(root);
  const cards = [...root.querySelectorAll('.ks-card')];
  const nameB = root.querySelector('.ks-name b'), nameS = root.querySelector('.ks-name span');
  let cur = 0;
  cards.forEach((c) => {
    c.onclick = () => handlers.pick(+c.dataset.i);
    c.ondblclick = () => { handlers.pick(+c.dataset.i); handlers.confirm(); };
  });
  root.querySelectorAll('.ks-bar button').forEach((b) => (b.onclick = () => {
    const a = b.dataset.a;
    if (a === 'prev') handlers.pick((cur + vehicles.length - 1) % vehicles.length);
    else if (a === 'next') handlers.pick((cur + 1) % vehicles.length);
    else if (a === 'jump') handlers.jump();
    else if (a === 'go') handlers.confirm();
    else if (a === 'exit') handlers.exit();
    b.blur();
  }));
  const ui = {
    get visible() { return !root.classList.contains('hidden'); },
    set(i) {
      cur = i;
      cards.forEach((c, j) => c.classList.toggle('on', j === i));
      nameB.textContent = `${vehicles[i].zh}  ${vehicles[i].en}`;
      nameS.textContent = vehicles[i].desc || '';
    },
    show(i) { root.classList.remove('hidden'); ui.set(i); },
    hide() { root.classList.add('hidden'); },
    dispose() { root.remove(); style.remove(); },
  };
  return ui;
}
