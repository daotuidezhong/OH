"""主屋入口：把 entrance-noon.webp（参考图）里右墙的“自习室”小书柜贴进圣诞主屋的各个时段。

参考图和 public/game/christmas/room-*.webp 逐像素对齐，只是光线不同。原来那块位置是墙上的日程本和唱片柜，
现在换成书柜（计划板和黑胶唱片都搬进了自习室）。每个时段先用补丁周围一圈没变的像素拟合一个颜色变换
（3×4 仿射），把参考图的书柜调成该时段的光线，再羽化贴进去。可以重复运行（补丁外的一圈不会被改）。

用法（仓库根目录）：python3 build/art/study-ref/entrance.py
"""
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
ART = os.path.join(ROOT, "public", "game", "christmas")
TARGETS = ["room-morning.webp", "room-noon.webp", "room-evening.webp", "room.webp"]

# 补丁轮廓：避开左边门框的灯串和右边柱子上的蝴蝶结
PATCH = [(1344, 100), (1580, 100), (1580, 262), (1604, 262), (1604, 472), (1344, 472)]
# 拟合颜色用的一圈参考像素（补丁外扩后的环）
RING_BOX = (1290, 70, 1650, 520)


def polygon_mask(size, points, grow=0):
    image = Image.new("L", size, 0)
    ImageDraw.Draw(image).polygon(points, fill=255)
    if grow > 0:
        image = image.filter(ImageFilter.MaxFilter(grow * 2 + 1))
    return image


def fit_affine(source, target):
    ones = np.ones((source.shape[0], 1))
    matrix, *_ = np.linalg.lstsq(np.hstack([source, ones]), target, rcond=None)
    return matrix


def main():
    reference = Image.open(os.path.join(HERE, "entrance-noon.webp")).convert("RGB")
    for name in TARGETS:
        path = os.path.join(ART, name)
        target_image = Image.open(path).convert("RGB")
        size = target_image.size
        ref = np.asarray(reference.resize(size, Image.LANCZOS) if reference.size != size else reference).astype(np.float64)
        tgt = np.asarray(target_image).astype(np.float64)

        inner = np.asarray(polygon_mask(size, PATCH, grow=8)) > 0
        ring = np.zeros(inner.shape, bool)
        x0, y0, x1, y1 = RING_BOX
        ring[y0:y1, x0:x1] = True
        ring &= ~inner
        # 只用两张图结构一致的像素拟合（排除灯串闪烁、窗户等差异大的地方）
        close = np.abs(ref - tgt).sum(2) < 120
        sample = ring & close
        matrix = fit_affine(ref[sample], tgt[sample])
        flat = ref.reshape(-1, 3)
        graded = (np.hstack([flat, np.ones((flat.shape[0], 1))]) @ matrix).reshape(ref.shape)

        alpha = np.asarray(polygon_mask(size, PATCH).filter(ImageFilter.GaussianBlur(5))).astype(np.float64)[..., None] / 255
        out = tgt * (1 - alpha) + graded * alpha
        result = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
        result.save(path, "WEBP", quality=90, method=6)
        error = np.abs((np.hstack([ref[sample], np.ones((sample.sum(), 1))]) @ matrix) - tgt[sample]).mean()
        print(f"{name}: 拟合误差 {error:.1f}/255，样本 {int(sample.sum())} 像素")


if __name__ == "__main__":
    main()
