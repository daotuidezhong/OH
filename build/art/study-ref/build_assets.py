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

# 每只玩偶只在这些框里找差异：左边小兔连同它的本子和笔（台灯和马克杯两张图里一样，不切），右边小熊连同笔记本电脑
DOLL_BOXES = {"left": [(515, 340, 843, 720)], "right": [(905, 330, 1180, 720)]}
# 八块玻璃（4 列 × 2 行，窗框以内）
PANES = [
    (577, 99, 697, 194), (710, 99, 829, 194), (846, 99, 960, 194), (972, 99, 1086, 194),
    (577, 206, 697, 305), (710, 206, 829, 305), (846, 206, 960, 305), (972, 206, 1086, 305),
]
# 只有小熊的那张图里，左边空椅子底下有一团深色的东西：用只有小兔那张图里右边空椅子的同一块补上（两把椅子相距 SEAT_DX）
SEAT_PATCH = (555, 595, 695, 648)
# 窗台上的橙子钟（连叶子）挡住下排中间两块玻璃的范围
CLOCK = (790, 248, 886, 306)
SEAT_DX = 447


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
    """玻璃：八块窗格整块都算（窗外换成雪林，月亮、星星、树丛都不留），只有窗台上的橙子钟挡住的地方按颜色抠掉。"""
    h, w, _ = image.shape
    r, g, b = image[..., 0], image[..., 1], image[..., 2]
    cool = (b > r * 0.6) & (b > g * 1.5)
    mask = np.zeros((h, w), bool)
    for x0, y0, x1, y1 in PANES:
        mask[y0:y1, x0:x1] = True
    x0, y0, x1, y1 = CLOCK
    mask[y0:y1, x0:x1] &= cool[y0:y1, x0:x1]
    clean = Image.fromarray(np.where(mask, 255, 0).astype(np.uint8))
    clean = clean.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MinFilter(3))
    return np.asarray(clean.filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32) / 255


def patch_seat(room, donor):
    """空出来的左边椅子底下补干净：从 donor（右边椅子空着的图）平移 SEAT_DX 取同一块，边缘羽化。"""
    x0, y0, x1, y1 = SEAT_PATCH
    h, w, _ = room.shape
    mask = np.zeros((h, w), np.uint8)
    mask[y0:y1, x0:x1] = 255
    alpha = np.asarray(Image.fromarray(mask).filter(ImageFilter.GaussianBlur(4))).astype(np.float32)[..., None] / 255
    shifted = np.zeros_like(room)
    shifted[:, : w - SEAT_DX] = donor[:, SEAT_DX:]
    return room * (1 - alpha) + shifted * alpha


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
    # 小兔的玩偶叠上去时会盖住这块，所以只修空房间
    room = patch_seat(room, left_only.astype(np.float32))

    glass = glass_mask(left_only)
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
