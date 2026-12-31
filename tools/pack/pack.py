# python3 -I tools/pack/pack.py <build_dir> <version> <readme.txt> <out_dir>  ->  <out_dir>/NEU-campus-回溯版-v<version>测试.zip (Mac / any OS: index.html + game.js + style.css; for Windows use pack_win.py)
import sys, os, zipfile
b, ver, readme, outd = sys.argv[1:5]
top = f'NEU-campus-回溯版-v{ver}测试/'
html = open(os.path.join(b, 'dev.html'), encoding='utf-8').read()
old = '<script src="game.js"></script>'
assert html.count(old) == 1
new = ('<script src="game.js" onerror="var s=document.getElementById(\'loading-status\');if(s)s.textContent='
       '\'加载失败：请先右键压缩包选“全部解压缩”（Mac 双击解压），再打开解压后文件夹里的 index.html\';"></script>')
html = html.replace(old, new)
zp = os.path.join(outd, f'NEU-campus-回溯版-v{ver}测试.zip')
with zipfile.ZipFile(zp, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    def add(name, data=None, path=None):
        zi = zipfile.ZipInfo(top + name, date_time=(2026, 12, 31, 0, 0, 0)); zi.flag_bits |= 0x800
        zi.compress_type = zipfile.ZIP_DEFLATED; zi.external_attr = 0o644 << 16
        z.writestr(zi, data if data is not None else open(path, 'rb').read())
    add('index.html', html.encode('utf-8'))
    add('game.js', path=os.path.join(b, 'game.js'))
    add('style.css', path=os.path.join(b, 'style.css'))
    add('说明.txt', path=readme)
print(zp, os.path.getsize(zp))
with zipfile.ZipFile(zp) as z:
    for i in z.infolist(): print(f'{i.flag_bits:#06x} {i.file_size:>11} {i.filename}')
