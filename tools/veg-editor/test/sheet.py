#!/usr/bin/env python3
"""Contact sheet of tools/veg-editor/shots/*.png -> shots/sheet.jpg   (python3 tools/veg-editor/test/sheet.py)"""
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SHOTS = os.path.join(HERE, '..', 'shots')
FONT = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
ROWS = [
    [('preview-oak.png', '橡树 Oak'), ('preview-maple-summer.png', '枫树 Maple（夏）'), ('preview-maple-autumn.png', '枫树 Maple（秋色）'), ('preview-pine.png', '松/云杉 Pine')],
    [('preview-shrub.png', '灌木 Shrub（自然形）'), ('preview-hedge.png', '绿篱 Hedge'), ('preview-grass.png', '草丛 Grass'), ('preview-flowers.png', '花坛 Flowers')],
    [('map-planted.png', '2D 平面图：已种植 + 幽灵圈'), ('3d-overview.png', '3D 鸟瞰'), ('3d-overview-close.png', '3D 鸟瞰（近）'), ('3d-walk.png', '3D 漫步视角')],
    [('zones-tools.png', '区域画笔：多边形/矩形/圆形/道路'), ('zones-edit.png', '顶点编辑 + 图层顺序'), ('zones-props.png', '区域属性面板'), ('zones-prefilled.png', '从游戏数据导入的区域')],
    [('zones-prefilled-close.png', '导入区域（近景）'), ('zones-planting.png', '按区域种植：沥青上黄色提示圈'), ('zones-3d.png', '3D：区域铺装 + 植被'), ('ui-full.png', '完整界面')],
]
TW, TH, PAD, LAB = 480, 360, 10, 30
font = ImageFont.truetype(FONT, 20) if os.path.exists(FONT) else ImageFont.load_default()
W = PAD + len(ROWS[0]) * (TW + PAD)
H = PAD + len(ROWS) * (TH + LAB + PAD) + 40
sheet = Image.new('RGB', (W, H), (238, 235, 228))
d = ImageDraw.Draw(sheet)
d.text((PAD, 8), '校园 2D 地形、道路与绿化编辑器 · campus-veg-editor — 自动化测试截图 (deviceScaleFactor 2)', fill=(40, 50, 35), font=font)
y = 40
for row in ROWS:
    x = PAD
    for fn, label in row:
        p = os.path.join(SHOTS, fn)
        if os.path.exists(p):
            im = Image.open(p).convert('RGB')
            im.thumbnail((TW, TH), Image.LANCZOS)
            sheet.paste(im, (x + (TW - im.width) // 2, y + (TH - im.height) // 2))
        else:
            d.rectangle([x, y, x + TW, y + TH], outline=(180, 80, 80))
        d.text((x + 4, y + TH + 4), label, fill=(30, 30, 30), font=font)
        x += TW + PAD
    y += TH + LAB + PAD
out = os.path.join(SHOTS, 'sheet.jpg')
sheet.save(out, quality=88)
print(out, sheet.size)
