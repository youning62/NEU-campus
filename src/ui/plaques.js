// Building Info Plaques (Lane B)
// Displays architectural metadata (name, built year, departments, address) when near/inside a campus building.
// Toggle visibility with [I].

const BUILDING_INFO = {
  'Snell Library': {
    zh: '斯内尔图书馆', year: 1990, addr: '360 Huntington Ave',
    depts: 'Main University Library · Digital Media Commons · 3D Printing Lab · Argo Tea',
  },
  'Curry Student Center': {
    zh: '柯里学生活动中心', year: 1965, addr: '346 Huntington Ave',
    depts: 'Student Union · Food Court · NEU Bookstore · AfterHOURS · Student Activities',
  },
  'Interdisciplinary Science & Engineering Complex (ISEC)': {
    zh: '跨学科科学与工程综合楼', year: 2017, addr: '805 Columbus Ave',
    depts: 'Bioengineering · Robotics · Cybersecurity · Coastal Sustainability · Caffé Strega',
  },
  'Northeastern EXP': {
    zh: '东北大学 EXP 科研大楼', year: 2023, addr: '815 Columbus Ave',
    depts: 'Khoury College · Autonomous Robotics · Makerspace · Wet & Dry Research Labs',
  },
  'Ell Hall': {
    zh: '埃尔楼', year: 1947, addr: '346 Huntington Ave',
    depts: 'Blackman Auditorium · Office of the Registrar · Student Affairs',
  },
  'Ruggles Station': {
    zh: '拉格斯站', year: 1987, addr: '1150 Tremont St',
    depts: 'MBTA Orange Line · Commuter Rail (Providence/Needham/Franklin) · Bus Hub',
  },
  'Cabot Physical Education Center': {
    zh: '卡伯特体育中心', year: 1954, addr: '400 Huntington Ave',
    depts: 'Varsity Athletics · Cabot Cage Track · Solomon Court · Barletta Natatorium',
  },
  'Marino Recreation Center': {
    zh: '马里诺健身中心', year: 1996, addr: '359 Huntington Ave',
    depts: 'Campus Recreation · 3-Court Gymnasium · Suspended Track · Fitness & Weights',
  },
  'Richards Hall': {
    zh: '理查兹楼', year: 1938, addr: '360 Huntington Ave',
    depts: 'First Academic Building on Huntington · Classrooms · Administrative Offices',
  },
  'Hayden Hall': {
    zh: '海登楼', year: 1954, addr: '370 Huntington Ave',
    depts: 'D’Amore-McKim School of Business · Lecture Halls · Dunkin’',
  },
  'Dodge Hall': {
    zh: '道奇楼', year: 1958, addr: '360 Huntington Ave',
    depts: 'D’Amore-McKim School of Business · Finance & Accounting',
  },
  'Churchill Hall': {
    zh: '丘吉尔楼', year: 1956, addr: '380 Huntington Ave',
    depts: 'Large Lecture Halls · Writing Center · General Classrooms',
  },
  'Egan Research Center': {
    zh: '伊根研究中心', year: 2016, addr: '120 Forsyth St',
    depts: 'Physics · Chemical Engineering · Materials Science · Raytheon Amphitheater',
  },
  'Snell Engineering Center': {
    zh: '斯内尔工程中心', year: 1984, addr: '110 Forsyth St',
    depts: 'College of Engineering · Civil, Mechanical & Industrial Engineering',
  },
  'Behrakis Health Sciences Center': {
    zh: '贝赫拉基斯健康科学中心', year: 2002, addr: '30 Leon St',
    depts: 'Bouvé College of Health Sciences · Nursing · Pharmacy · Physical Therapy',
  },
};

export function initPlaques(ctx, player) {
  const hudRoot = document.getElementById('hud') || document.body;
  const style = document.createElement('style');
  style.textContent = `
    #laneB-plaque {
      position: fixed; left: 22px; top: 84px; max-width: 310px;
      background: rgba(16, 18, 22, 0.82); color: #fff;
      border-left: 3px solid #c8102e; border-radius: 6px;
      padding: 8px 12px; font-size: 12px; line-height: 1.45;
      box-shadow: 0 4px 16px rgba(0,0,0,0.35); pointer-events: none;
      backdrop-filter: blur(5px); opacity: 0; transition: opacity 0.25s; z-index: 15;
    }
    #laneB-plaque.show { opacity: 1; }
    #laneB-plaque .p-head { font-weight: 700; font-size: 13px; display: flex; justify-content: space-between; gap: 8px; }
    #laneB-plaque .p-yr { color: #ff6b78; font-weight: 700; }
    #laneB-plaque .p-depts { opacity: 0.85; margin-top: 3px; }
    #laneB-plaque .p-addr { opacity: 0.6; font-size: 11px; margin-top: 2px; }
  `;
  document.head.appendChild(style);

  const el = document.createElement('div');
  el.id = 'laneB-plaque';
  hudRoot.appendChild(el);

  let enabled = true;
  let lastKey = '';
  let acc = 0;

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.code === 'KeyI') {
      enabled = !enabled;
      if (!enabled) el.classList.remove('show');
      ctx.ui?.toast(enabled ? '建筑铭牌 Plaques: ON' : '建筑铭牌 Plaques: OFF');
    }
  });

  ctx.onUpdate((dt) => {
    acc += dt;
    if (acc < 0.25) return;
    acc = 0;
    if (!enabled || ctx.ui?.modalOpen) {
      el.classList.remove('show');
      return;
    }
    const { inside, near } = ctx.labels.at(player.pos.x, player.pos.z);
    const lbl = inside || near;
    const info = lbl ? BUILDING_INFO[lbl.name] : null;
    if (!info) {
      if (lastKey) { el.classList.remove('show'); lastKey = ''; }
      return;
    }
    if (lbl.name !== lastKey) {
      lastKey = lbl.name;
      el.innerHTML = `
        <div class="p-head"><span>${lbl.name} · ${info.zh}</span><span class="p-yr">Est. ${info.year}</span></div>
        <div class="p-depts">${info.depts}</div>
        <div class="p-addr">${info.addr}</div>
      `;
    }
    el.classList.add('show');
  });
}
