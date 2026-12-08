"""自习室素材：从三张参考图切出空房间、两只玩偶、窗户玻璃遮罩，并把窗外改成雪夜。

参考图（1620×971，三张逐像素对齐，只差玩偶）：
  ref-both.webp        两只玩偶都在（对色调用的基准）
  ref-right-only.webp  只有右边戴蓝色耳机的小熊（左边是空椅子）
  ref-left-only.webp   只有左边戴粉色蝴蝶结的小兔（右边是空椅子）

用法（仓库根目录）：python3 build/art/study-ref/build_assets.py
输出：public/study/{room,doll-left,doll-right,glass}.webp，坐标写在 app/study/stageLayout.ts。
需要 Pillow 和 numpy。
"""
import json
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
OUT = os.path.join(ROOT, "public", "study")

# 每只玩偶只在这些框里找差异（椅子、桌面一圈；左边还有台灯旁的猫猫马克杯，两张图里杯子位置不一样，跟着玩偶一起切）
DOLL_BOXES = {"left": [(500, 462, 790, 800), (425, 545, 545, 625)], "right": [(900, 462, 1185, 800)]}
# 四块玻璃（窗框以内），以及窗外的山从哪一行开始
PANES = [(513, 75, 802, 236), (818, 75, 1108, 236), (513, 255, 802, 417), (818, 255, 1108, 417)]
MOON = (1000, 150, 46)  # 圆心和半径：月亮不是“冷色”，单独算进玻璃


def load(name, size=None):
    image = Image.open(os.path.join(HERE, name)).convert("RGB")
    if size and image.size != size:  # 生成图偶尔差一个像素宽，拉齐到 ref-both 的尺寸
        image = image.resize(size, Image.LANCZOS)
    return np.asarray(image).astype(np.int32)


def fill_holes(mask):
    """把被包住的空洞填上：从边框往里灌，灌不到的都算在里面。"""
    image = Image.fromarray(np.where(mask, 255, 0).astype(np.uint8)).convert("L")
    padded = Image.new("L", (image.width + 2, image.height + 2), 0)
    padded.paste(image, (1, 1))
    ImageDraw.floodfill(padded, (0, 0), 128)
    outside = np.asarray(padded)[1:-1, 1:-1] == 128
    return ~outside


def largest_blob_bbox(mask):
    ys, xs = np.where(mask)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def match_colors(image, target, keep_out):
    """三张参考图是分开生成的，整体色调略有不同：按通道做一次线性拟合，把 image 的颜色对齐到 target（玩偶附近不参与拟合）。"""
    mask = np.ones(image.shape[:2], bool)
    for x0, y0, x1, y1 in keep_out:
        mask[y0:y1, x0:x1] = False
    out = np.empty_like(image, dtype=np.float32)
    for channel in range(3):
        source = image[..., channel][mask].astype(np.float64)
        wanted = target[..., channel][mask].astype(np.float64)
        slope, offset = np.polyfit(source, wanted, 1)
        out[..., channel] = image[..., channel] * slope + offset
    return np.clip(out, 0, 255).round().astype(np.int32)


def doll_alpha(base, other, boxes):
    """基准图和“没有这只玩偶”的图之间的差异 → 柔边遮罩（整张图大小，0..1），只留在 boxes 里。"""
    region = np.zeros(base.shape[:2], bool)
    for x0, y0, x1, y1 in boxes:
        region[y0:y1, x0:x1] = True
    diff = np.abs(base - other).sum(2)
    raw = region & (diff > 70)
    image = Image.fromarray(np.where(raw, 255, 0).astype(np.uint8))
    # 去噪点（生成图的细微差异）→ 闭合 → 填洞 → 外扩一圈 → 羽化
    image = image.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
    image = image.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.MinFilter(9))
    filled = fill_holes(np.asarray(image) > 0)
    image = Image.fromarray(np.where(filled, 255, 0).astype(np.uint8))
    image = image.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(3))
    alpha = np.asarray(image).astype(np.float32) / 255
    alpha[~region] = 0
    return alpha


def blend(under, over, alpha):
    return under * (1 - alpha[..., None]) + over * alpha[..., None]


def glass_mask(image):
    """玻璃：四块窗格里的冷色像素（夜空、远山、地平线的粉光）和月亮，再按行补满；窗框、窗帘、橙子钟都不算。"""
    h, w, _ = image.shape
    r, g, b = image[..., 0], image[..., 1], image[..., 2]
    cool = (b > r * 0.6) & (b > g * 1.5)
    yy, xx = np.mgrid[0:h, 0:w]
    moon = (xx - MOON[0]) ** 2 + (yy - MOON[1]) ** 2 < MOON[2] ** 2
    inside = np.zeros((h, w), bool)
    for x0, y0, x1, y1 in PANES:
        inside[y0:y1, x0:x1] = True
    mask = inside & (cool | moon)
    # 窗外换成雪林后，月亮、星星这些暖色也得算玻璃：每块窗格里每一行从最左到最右的玻璃都补满
    # （窗帘、橙子钟只挡在窗格边上，不会被补进去；窗台外那条积雪整行都不是玻璃，也保留）
    for x0, y0, x1, y1 in PANES:
        for y in range(y0, y1):
            row = np.flatnonzero(mask[y, x0:x1])
            if row.size:
                mask[y, x0 + row[0]:x0 + row[-1] + 1] = True
    clean = Image.fromarray(np.where(mask, 255, 0).astype(np.uint8))
    clean = clean.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MinFilter(3))
    return np.asarray(clean.filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32) / 255


def snowy_view(image, glass):
    """窗外改成雪夜：远山盖上雪（保留原来一层层的明暗）、窗台外积一层雪。"""
    out = image.astype(np.float32).copy()
    h, w, _ = image.shape
    yy, xx = np.mgrid[0:h, 0:w]
    r = image[..., 0]
    lower = np.zeros((h, w), bool)
    for x0, y0, x1, y1 in PANES[2:]:
        lower[y0:y1, x0:x1] = True
    # 山：下半窗格里、地平线粉光以下的深紫色
    hills = lower & (yy > 318) & (r < 125) & (glass > 0.5)
    lum = image[hills].mean(1)
    lo, hi = np.percentile(lum, 3), np.percentile(lum, 97)
    t = np.clip((lum - lo) / max(1, hi - lo), 0, 1)[:, None]
    # 按原图亮度映射到雪色：暗的山坡是背光的蓝紫雪，亮的是被月光照到的雪
    dark = np.array([92, 86, 150], np.float32)
    light = np.array([196, 192, 232], np.float32)
    snow = dark * (1 - t) + light * t
    out[hills] = out[hills] * 0.3 + snow * 0.7
    # 山脊：每列山顶往下两像素稍亮一点，像积雪的反光
    soft = np.zeros((h, w), np.float32)
    for x0, y0, x1, y1 in PANES[2:]:
        for x in range(x0, x1):
            column = hills[y0:y1, x]
            if not column.any():
                continue
            top = y0 + int(np.argmax(column))
            for k, strength in ((0, 0.35), (1, 0.22), (2, 0.1)):
                if top + k < y1:
                    soft[top + k, x] = max(soft[top + k, x], strength)
    out = out * (1 - soft[..., None]) + np.array([232, 230, 250], np.float32) * soft[..., None]
    # 窗台外的积雪：一层起伏的雪，顶边抗锯齿
    rng = np.random.default_rng(7)
    snow_top = np.array([236, 234, 250], np.float32)
    snow_body = np.array([200, 198, 232], np.float32)
    for index, (x0, y0, x1, y1) in enumerate(PANES):
        base, wave = (10, 2.6) if index >= 2 else (4, 1.2)
        phase = rng.uniform(0, 6)
        for x in range(x0, x1):
            height = base + wave * np.sin(x / 29 + phase) + wave * 0.5 * np.sin(x / 9.7 + phase * 2)
            full = int(height)
            for k in range(full + 1):
                y = y1 - 1 - k
                if y < y0 or glass[y, x] < 0.5:
                    continue
                coverage = 1.0 if k < full else height - full
                tone = snow_body + (snow_top - snow_body) * (k / max(1, height))
                out[y, x] = out[y, x] * (1 - coverage) + tone * coverage
    return blend(image.astype(np.float32), out, glass)


def save_webp(array, alpha, path, quality=92):
    rgb = np.clip(array, 0, 255).astype(np.uint8)
    if alpha is None:
        Image.fromarray(rgb).save(path, "WEBP", quality=quality, method=6)
    else:
        a = np.clip(alpha * 255, 0, 255).astype(np.uint8)
        Image.fromarray(np.dstack([rgb, a])).save(path, "WEBP", quality=quality, method=6, exact=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    # 两只玩偶各自从“只有它”的那张图里切：桌上的本子、笔、台灯的光都跟着它那张图，叠上去不会出现两支笔、半个本子。
    # 空房间 = 只有左边玩偶的图，左边座位换成只有右边玩偶那张图里的空座位。
    # ref-both.webp 只用来对色调（两张单人图都对齐到它），也留着当两人都在时的效果参考。
    both = load("ref-both.webp")
    h, w, _ = both.shape
    keep_out = [box for boxes in DOLL_BOXES.values() for box in boxes]
    right_only = match_colors(load("ref-right-only.webp", (w, h)), both, keep_out)
    left_only = match_colors(load("ref-left-only.webp", (w, h)), both, keep_out)

    left = doll_alpha(left_only, right_only, DOLL_BOXES["left"])
    right = doll_alpha(right_only, left_only, DOLL_BOXES["right"])

    room = blend(left_only.astype(np.float32), right_only.astype(np.float32), left)

    glass = glass_mask(left_only)
    room = snowy_view(room, glass)
    save_webp(room, None, os.path.join(OUT, "room.webp"))
    # 玻璃遮罩：下雪动画只落在玻璃上（窗框、橙子钟挡在前面）
    save_webp(np.full((h, w, 3), 255, np.float32), glass, os.path.join(OUT, "glass.webp"), quality=80)

    layout = {"size": [w, h]}
    for side, alpha, source in (("left", left, left_only), ("right", right, right_only)):
        x0, y0, x1, y1 = largest_blob_bbox(alpha > 0.01)
        crop = source[y0:y1, x0:x1]
        save_webp(crop, alpha[y0:y1, x0:x1], os.path.join(OUT, f"doll-{side}.webp"))
        layout[f"doll-{side}"] = [int(x0), int(y0), int(x1 - x0), int(y1 - y0)]
    with open(os.path.join(HERE, "layout.json"), "w", encoding="utf8") as file:
        json.dump(layout, file, indent=2)
    print(json.dumps(layout))


if __name__ == "__main__":
    main()
