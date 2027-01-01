"""把水晶球厨房里食材模型的小照片（snowglobe/src/photos/food/<id>.webp）变成商店、冰箱用的像素图标；
调料瓶的小照片在本目录 season/<id>.webp。
用法：python build/art/food/pixel.py   → public/game/raw-<id>.png、season-<id>.png"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "public" / "game"
GRID, SCALE = 64, 4

FOODS = ROOT / "snowglobe/src/photos/food"
SEASON = Path(__file__).parent / "season"

for path in [*sorted(FOODS.glob("*.webp")), *sorted(SEASON.glob("*.webp"))]:
    im = Image.open(path).convert("RGBA")
    im = im.crop(im.getbbox())
    k = (GRID - 4) / max(im.size)
    small = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.BOX)
    solid = np.asarray(small.getchannel("A")) > (50 if path.parent == SEASON else 120)  # 玻璃瓶身是半透明的
    rgb = ImageEnhance.Contrast(ImageEnhance.Color(small.convert("RGB")).enhance(1.12)).enhance(1.10)
    rgb = np.asarray(rgb.quantize(18, dither=Image.Dither.NONE).convert("RGB"))
    a = np.zeros((GRID, GRID, 4), np.uint8)
    y, x = (GRID - small.height) // 2, (GRID - small.width) // 2
    a[y:y + small.height, x:x + small.width][solid] = np.dstack([rgb, np.full(solid.shape, 255)])[solid]
    m = np.pad(a[..., 3] > 0, 1)
    edge = ~m[1:-1, 1:-1] & (m[:-2, 1:-1] | m[2:, 1:-1] | m[1:-1, :-2] | m[1:-1, 2:])
    tint = rgb[solid].mean(0) * .30
    a[edge] = (*tint.astype(int), 255)
    Image.fromarray(a).resize((GRID * SCALE,) * 2, Image.NEAREST).save(OUT / f"{'season' if path.parent == SEASON else 'raw'}-{path.stem}.png", optimize=True)
