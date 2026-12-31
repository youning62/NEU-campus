# Windows test package:  python3 -I tools/pack/pack_win.py <build_dir> <version> <readme.txt> <out_dir>
#   -> <out_dir>/NEU-campus-回溯版-v<version>-Windows测试.zip containing one folder with
#        index.html     the whole game in ONE file (game.js + style.css inlined, pure ASCII): double-clicking it works
#                       even straight from inside the zip (Explorer extracts just that file), no missing game.js
#        开始游戏.bat    opens index.html in Google Chrome (else Microsoft Edge, else the default browser) with a profile of
#                       its own and --force_high_performance_gpu (the fast graphics chip, no Edge enhanced-security JIT-off),
#                       so a default browser in IE / compatibility mode (360, QQ, Sogou ...) cannot break it either
#        说明.txt        the owner's readme (UTF-8 with BOM, CRLF, for Notepad)
#   index.html also carries a small boot check before the game script (plain ES5, runs in any browser): old browser /
#   compatibility mode, no WebGL2, software rendering (switches the default preset to Low), script errors while loading,
#   a stalled load and a lost WebGL context are written on screen in Chinese, so a screenshot says what went wrong.
# Zip entries use the UTF-8 name flag (Windows shows Chinese names correctly) and MS-DOS attributes.
import sys, os, re, zipfile, base64

b, ver, readme, outd = sys.argv[1:5]
top = f'NEU-campus-回溯版-v{ver}-Windows测试/'


def js_ascii(s):
    """escape every non-ASCII character as \\uXXXX (valid in JS strings, templates, regexes, comments, identifiers)"""
    out = []
    for ch in s:
        o = ord(ch)
        if o < 128: out.append(ch)
        elif o < 0x10000: out.append('\\u%04x' % o)
        else:
            o -= 0x10000
            out.append('\\u%04x\\u%04x' % (0xD800 + (o >> 10), 0xDC00 + (o & 0x3FF)))
    return ''.join(out)


def html_ascii(s):
    return ''.join(ch if ord(ch) < 128 else '&#x%x;' % ord(ch) for ch in s)


BOOT = r'''(function () {
  var st = document.getElementById('loading-status'), fatal = false, shown = {};
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function say(html, isFatal) {
    if (!st) return;
    var el = st;
    if (isFatal) {
      // a fatal message gets its own element (the original status line loses its id and hides), so the game's own
      // progress / error writes cannot cover it
      fatal = true; window.__bootFatal = true;
      el = document.getElementById('boot-msg');
      if (!el) { el = document.createElement('div'); el.id = 'boot-msg'; st.parentNode.insertBefore(el, st.nextSibling); }
      st.removeAttribute('id'); st.style.display = 'none'; el.style.color = '#ffc2b8';
    }
    el.innerHTML = html;
    el.style.whiteSpace = 'normal'; el.style.maxWidth = '780px'; el.style.margin = '16px auto 0';
    el.style.lineHeight = '1.65'; el.style.textAlign = 'left'; el.style.fontSize = '15px';
  }
  function banner(html, ms) {
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:99999;max-width:760px;' +
      'background:rgba(120,20,10,.92);color:#fff;font:14px/1.6 sans-serif;padding:10px 16px;border-radius:8px;' +
      'box-shadow:0 4px 18px rgba(0,0,0,.4);cursor:pointer';
    d.innerHTML = html + '<div style="opacity:.7;font-size:12px;margin-top:4px">点一下关闭</div>';
    d.onclick = function () { if (d.parentNode) d.parentNode.removeChild(d); };
    (document.body || document.documentElement).appendChild(d);
    if (ms) setTimeout(d.onclick, ms);
  }
  var ua = navigator.userAgent || '';
  var m = /(?:Edg|Chrome|Chromium)\/(\d+)/.exec(ua), cv = m ? parseInt(m[1], 10) : 0;
  var OLDB = '这个浏览器太旧，或者开着“兼容模式 / IE 模式”，玩不了。<br>' +
    '请双击文件夹里的「开始游戏.bat」，它会用 Edge 打开；或者把 index.html 拖进 Edge / Chrome 窗口里。' +
    '<br>（360 / QQ / 搜狗浏览器请切换到“极速模式”。）';
  var ie = !!document.documentMode || /Trident\/|MSIE /.test(ua), modern = false;
  try {
    modern = typeof Promise !== 'undefined' && typeof Symbol !== 'undefined' && typeof Proxy !== 'undefined' &&
      typeof WeakMap !== 'undefined' && typeof Reflect !== 'undefined';
  } catch (e) { modern = false; }
  if (ie || !modern) { say(OLDB, true); return; }
  var gl = null, gpu = '';
  try { gl = document.createElement('canvas').getContext('webgl2'); } catch (e) { gl = null; }
  if (!gl) {
    say('浏览器现在用不了 WebGL2（3D 显卡加速），游戏画不出来。<br>' +
      '· Edge：设置 → 系统和性能 → 打开“在可用时使用图形加速”，然后完全关掉 Edge 再打开。<br>' +
      '· Chrome：设置 → 系统 → 打开“使用图形加速功能（如果可用）”，然后重启 Chrome。<br>' +
      '· 显卡驱动太旧也会这样：更新显卡驱动。远程桌面、虚拟机里通常不支持。', true);
    return;
  }
  try {
    var dbg = gl.getExtension('WEBGL_debug_renderer_info');
    gpu = String(gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
    var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
  } catch (e) { /* ignore */ }
  var soft = /SwiftShader|Basic Render|llvmpipe|softpipe|Software/i.test(gpu), q = location.search || '';
  window.__bootDiag = { gpu: gpu, soft: soft, chrome: cv };
  if (soft && !/[?&](quality|q)=/.test(q)) {
    try { if (!localStorage.getItem('neu.quality')) { localStorage.setItem('neu.quality', 'low'); window.__bootDiag.autoLow = true; } } catch (e) { /* ignore */ }
  }
  var OLDC = cv && cv < 110 ? '<br>你的浏览器内核是 Chrome ' + cv + '，太旧了：请用最新的 Edge 或 Chrome（双击「开始游戏.bat」）。' : '';
  var TELL = '<br>请把这个画面截图发给我。';
  function loadingUp() { var L = document.getElementById('loading'); return !!(L && L.parentNode); }
  function onErr(msg) {
    msg = String(msg || '未知错误');
    if (/ResizeObserver loop/.test(msg) || shown[msg]) return;
    shown[msg] = 1;
    if (loadingUp()) { if (!fatal) say('加载时出错：' + esc(msg) + OLDC + TELL, true); }
    else banner('游戏出错：' + esc(msg) + OLDC + TELL, 20000);
  }
  window.addEventListener('error', function (e) { if (e && e.message) onErr(e.message); });
  window.addEventListener('unhandledrejection', function (e) { var r = e && e.reason; onErr(r && r.message ? r.message : r); });
  // the game's own start() writes "Error: ..." into the status line: add the hint
  if (st && window.MutationObserver) new MutationObserver(function () {
    var t = st.textContent || '';
    if (!fatal && /^Error:/.test(t)) say('加载时出错：' + esc(t) + OLDC + TELL, true);
  }).observe(st, { childList: true, characterData: true, subtree: true });
  var c = document.getElementById('c');
  if (c) c.addEventListener('webglcontextlost', function () {
    banner('显卡出错了（WebGL 上下文丢失），通常是显存或内存不够。<br>按 G 把画质改成“低画质 Low”，再按 F5 刷新；还不行请截图发我。', 0);
  }, false);
  // stalled load: the status line has not changed for 75 s
  var last = st ? st.textContent : '', since = Date.now();
  var timer = setInterval(function () {
    if (!loadingUp() || fatal) {
      clearInterval(timer);
      if (!fatal && soft) banner('现在没有用到显卡（软件渲染），会很卡' + (window.__bootDiag.autoLow ? '，已自动用低画质' : '') +
        '。<br>请在浏览器设置里打开“使用图形加速”，并更新显卡驱动。', 15000);
      return;
    }
    var t = st ? st.textContent : '';
    if (t !== last) { last = t; since = Date.now(); return; }
    if (Date.now() - since > 75000 && !/加载太久/.test(t)) {
      say(esc(t) + '<br><br>加载太久了：可能电脑内存不够。关掉其他网页和程序后按 F5 重试；还不行请截图发我' +
        '（按 F12，点“控制台 / Console”，一起截图更好）。' + OLDC);
      last = st.textContent; since = Date.now() + 1e9;
    }
  }, 5000);
})();'''

BAT = r'''@echo off
rem NEU campus test build launcher. Opens index.html in Google Chrome (else Microsoft Edge, else the default browser)
rem in a browser profile of its own (%LOCALAPPDATA%\NEU-campus-game, safe to delete), so that
rem   --force_high_performance_gpu   always applies: laptops with two graphics chips use the fast one
rem   a running browser (Edge keeps one in the background) or its "enhanced security" mode (no JavaScript JIT on
rem   unfamiliar sites, a local file counts as one) cannot slow the game down
rem and an old default browser in IE / compatibility mode cannot break it.
setlocal
set "HERE=%~dp0"
if not exist "%HERE%index.html" goto notextracted
set "B="
set "K="
set "PF86=%ProgramFiles(x86)%"
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "B=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined B if exist "%PF86%\Google\Chrome\Application\chrome.exe" set "B=%PF86%\Google\Chrome\Application\chrome.exe"
if not defined B if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "B=%LocalAppData%\Google\Chrome\Application\chrome.exe"
if defined B set "K=chrome"
if not defined B if exist "%PF86%\Microsoft\Edge\Application\msedge.exe" set "B=%PF86%\Microsoft\Edge\Application\msedge.exe"
if not defined B if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "B=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not defined B if exist "%LocalAppData%\Microsoft\Edge\Application\msedge.exe" set "B=%LocalAppData%\Microsoft\Edge\Application\msedge.exe"
if not defined K if defined B set "K=edge"
if defined B goto withbrowser
start "" "%HERE%index.html"
exit /b 0
:withbrowser
set "PROF=%LocalAppData%\NEU-campus-game\%K%"
start "" "%B%" --user-data-dir="%PROF%" --no-first-run --no-default-browser-check --force_high_performance_gpu --new-window "%HERE%index.html"
exit /b 0
:notextracted
powershell -NoProfile -ExecutionPolicy Bypass -EncodedCommand @PS@
exit /b 1
'''
PS = ("Add-Type -AssemblyName System.Windows.Forms; [void][System.Windows.Forms.MessageBox]::Show("
      "'请先解压：右键压缩包，选“全部解压缩”，再打开解压出来的文件夹，双击里面的“开始游戏.bat”。', 'NEU 校园测试版')")
bat = BAT.replace('@PS@', base64.b64encode(PS.encode('utf-16-le')).decode('ascii'))
assert all(ord(ch) < 128 for ch in bat), 'the .bat must stay ASCII (cmd.exe code pages)'
bat = bat.replace('\r\n', '\n').replace('\n', '\r\n')

# ---- single-file index.html
html = open(os.path.join(b, 'dev.html'), encoding='utf-8').read()
css = open(os.path.join(b, 'style.css'), encoding='utf-8').read()
js = open(os.path.join(b, 'game.js'), encoding='utf-8').read()
js = js_ascii(js)
for bad in ('</script', '<!--'):
    assert bad not in js.lower(), f'game.js contains {bad}: cannot inline'
LINK = '<link rel="stylesheet" href="style.css">'
SCRIPT = '<script src="game.js"></script>'
assert html.count(LINK) == 1 and html.count(SCRIPT) == 1, 'unexpected dev.html'
pre, post = html.split(SCRIPT)
pre = pre.replace(LINK, '<style>\n' + css + '\n</style>')
page = html_ascii(pre) + '<script>\n' + js_ascii(BOOT) + '\n</script>\n<script>\n' + js + '\n</script>' + html_ascii(post)
page = page.encode('ascii')

rd = open(readme, encoding='utf-8-sig').read().replace('\r\n', '\n').replace('\n', '\r\n')
rd = ('\ufeff' + rd).encode('utf-8')

zp = os.path.join(outd, f'NEU-campus-回溯版-v{ver}-Windows测试.zip')
os.makedirs(outd, exist_ok=True)
with zipfile.ZipFile(zp, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    def add(name, data, attr=0x20):
        zi = zipfile.ZipInfo(top + name, date_time=(2026, 12, 31, 0, 0, 0))
        zi.flag_bits |= 0x800; zi.create_system = 0; zi.external_attr = attr
        zi.compress_type = zipfile.ZIP_STORED if zi.filename.endswith('/') else zipfile.ZIP_DEFLATED
        z.writestr(zi, data)
    add('', b'', 0x10)
    add('index.html', page)
    add('开始游戏.bat', bat.encode('ascii'))
    add('说明.txt', rd)
print(zp, os.path.getsize(zp))
with zipfile.ZipFile(zp) as z:
    for i in z.infolist(): print(f'{i.flag_bits:#06x} {i.file_size:>11} {i.filename}')
