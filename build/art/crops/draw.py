"""画院子里的像素作物：每种 4 个阶段（seed / seedling / growing / mature）。
用法：python build/art/crops/draw.py   → public/game/crop-<id>-<stage>.png
土堆取自 crop-tomato-seed.png，植株在 1/2 尺寸的格子上画好再放大两倍，和原有六种作物的像素大小、描边、光从左上来都一致。"""
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[3] / "public" / "game"
W, H, SS = 128, 128, 6          # 画布（格）、超采样
CX, GROUND = 64, 104            # 植株的根在哪
hexes = lambda s: [tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) for c in s.split()]
# 每组从描边、最暗到最亮
GREEN = hexes("1f3a14 3d6420 57842a 77a236 9abf48 bdd865")
DEEP = hexes("1b3413 2f5a20 437a2b 5d9638 7db04a a6cf68")
BLUE = hexes("1f3f1c 3b6e30 558c40 72a852 95c269 bddb8c")
WHITE = hexes("6f7a52 b4bd8c d6dcb4 ecefd2 fafbe8 ffffff")
STEM = hexes("24401a 4a7524 669630 86b43f a9cc57 c6e07a")
PEPPER = hexes("14380d 216a18 2f8a20 46a62c 6cc23f a4dc6e")
PLUM = hexes("1c0b26 38184b 522568 713a89 9a62b0 d9b3e4")
CUKE = hexes("14330f 215c1b 2f7a27 479837 6cb84c a8dc7c")
TATER = hexes("4a2c14 8a5c2c ad7a3e c99a58 e0b978 f3d9a2")
GARLIC = hexes("6d5160 b7a0a6 d6c6c6 ebe0dc f8f2ec ffffff")
WOOD = hexes("3f2413 6d4524 8a5b31 a87541 c39358 dcb27c")
YELLOW = hexes("8a5510 d08a14 f0b322 fccb3c ffe06a fff3a8")
LILAC = hexes("4b2a63 7a4a99 9b68b8 b98ad2 d6b2e6 f0dcf8")


class Art:
    def __init__(self, seed=1):
        self.px = np.zeros((H, W, 4), np.uint8)
        self.r = random.Random(seed)

    def paint(self, polygon, palette, shade, outline=True):
        """polygon 是一圈点；shade(x, y) 给 0–1 的明暗"""
        im = Image.new("L", (W * SS, H * SS))
        ImageDraw.Draw(im).polygon([(x * SS, y * SS) for x, y in polygon], fill=255)
        m = np.asarray(im.resize((W, H), Image.BOX)) >= 118
        if not m.any():
            return
        p = np.pad(m, 1)
        inner = m & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
        for y, x in zip(*np.nonzero(m)):
            edge = outline and not inner[y, x]
            v = min(.999, max(0, shade(x + .5, y + .5) + ((x + y) % 2 - .5) * .10))
            c = palette[0] if edge else palette[1 + int(v * 5)]
            self.px[y, x] = (*c, 255)

    def leaf(self, x, y, angle, length, width, palette=GREEN, shape="oval", bend=0.0, vein=True, tone=0.0):
        """从 (x, y) 往 angle（度，90 朝上）长出去的一片叶子"""
        a = math.radians(angle)
        def at(t, s):
            b = a + bend * t
            return x + math.cos((a + b) / 2) * length * t + math.sin(b) * s, y - math.sin((a + b) / 2) * length * t + math.cos(b) * s
        def half(t):
            if shape == "point":
                return width * math.sin(math.pi * min(1, t * .98 + .02)) ** .8 * (1 - .45 * t)
            if shape == "spoon":
                return width * (.24 + .10 * t if t < .38 else .28 + .72 * math.sin(math.pi * (t - .38) / .62 * .92 + .08) ** .7)
            if shape == "lobed":
                return width * math.sin(math.pi * t) ** .6 * (1 - .25 * t) * (1 + .24 * math.sin(t * 19))
            return width * math.sin(math.pi * t) ** .65
        n = 22
        poly = [at(i / n, half(i / n)) for i in range(n + 1)] + [at(i / n, -half(i / n)) for i in range(n, -1, -1)]
        axis = [at(i / 40, 0) for i in range(41)]
        def shade(px, py):
            i = min(range(41), key=lambda k: (axis[k][0] - px) ** 2 + (axis[k][1] - py) ** 2)
            t = i / 40
            b = a + bend * t
            s = (px - axis[i][0]) * math.sin(b) + (py - axis[i][1]) * math.cos(b)
            h = max(.8, half(t))
            if vein and abs(s) < .55 and .1 < t < .88 and width > 3:
                return .80 + tone
            lit = -(s / h) * (1 if math.sin(b + .8) > 0 else -1)
            rib = .10 if vein and width > 4 and int((t * length + abs(s) * .8) / 2.6) % 2 else 0
            return .46 + tone + .20 * lit + .20 * t - rib
        self.paint(poly, palette, shade)

    def stem(self, points, w0, w1=None, palette=STEM, outline=True):
        """一根弯的茎（贝塞尔）"""
        w1 = w0 if w1 is None else w1
        n = 24
        def bez(t):
            p = points
            while len(p) > 1:
                p = [((1 - t) * a[0] + t * b[0], (1 - t) * a[1] + t * b[1]) for a, b in zip(p, p[1:])]
            return p[0]
        c = [bez(i / n) for i in range(n + 1)]
        left, right = [], []
        for i, (x, y) in enumerate(c):
            p, q = c[max(0, i - 1)], c[min(n, i + 1)]
            dx, dy = q[0] - p[0], q[1] - p[1]
            l = math.hypot(dx, dy) or 1
            w = (w0 + (w1 - w0) * i / n) / 2
            left.append((x - dy / l * w, y + dx / l * w))
            right.append((x + dy / l * w, y - dx / l * w))
        def shade(px, py):
            i = min(range(n + 1), key=lambda k: (c[k][0] - px) ** 2 + (c[k][1] - py) ** 2)
            return .55 - (px - c[i][0]) / max(1.5, w0) * .55 + .12 * i / n
        self.paint(left + right[::-1], palette, shade, outline)

    def blob(self, x, y, rx, ry, palette, rot=0.0, taper=0.0, ridge=0, outline=True):
        """果子：光在左上"""
        r = math.radians(rot)
        def tr(u, v):
            u *= 1 + taper * v
            return x + (u * rx) * math.cos(r) - (v * ry) * math.sin(r), y + (u * rx) * math.sin(r) + (v * ry) * math.cos(r)
        poly = [tr(math.cos(i / 32 * math.tau), math.sin(i / 32 * math.tau)) for i in range(32)]
        def shade(px, py):
            u, v = (px - x) / rx, (py - y) / ry
            d = math.hypot(u, v)
            if math.hypot(u + .38, v + .42) < .26:
                return 1
            ribs = .10 * math.sin((u * math.cos(r) + v * math.sin(r)) * ridge * math.pi) if ridge else 0
            return .56 - .26 * u - .24 * v - .12 * d * d + ribs
        self.paint(poly, palette, shade, outline)

    def flower(self, x, y, palette=WHITE, petals=5, size=2.6):
        for i in range(petals):
            a = math.tau * i / petals - math.pi / 2
            self.blob(x + math.cos(a) * size * .8, y + math.sin(a) * size * .8, size * .72, size * .72, palette, outline=False)
        self.blob(x, y, 1.3, 1.3, YELLOW, outline=False)

    def dots(self, spots, color):
        for x, y in spots:
            if 0 <= int(y) < H and self.px[int(y), int(x), 3]:
                self.px[int(y), int(x)] = (*color, 255)


def mound(size):
    """借番茄种子那张图的土堆，把种子盖掉"""
    im = Image.open(OUT / "crop-tomato-seed.png").convert("RGBA").crop((184, 304, 326, 360))
    a = np.array(im)
    a[9:35, 61:85] = a[11:37, 87:111]   # 种子在 (245–269, 313–339)，用右边的土盖上
    im = Image.fromarray(a)
    return im.resize((round(im.width * size), round(im.height * size)), Image.NEAREST)


def save(name, stage, art, size):
    im = Image.new("RGBA", (512, 512))
    soil = mound(size)
    im.alpha_composite(soil, (256 - soil.width // 2, 358 - soil.height + 2))
    plant = Image.fromarray(art.px).resize((W * 2, H * 2), Image.NEAREST)
    im.alpha_composite(plant, (256 - CX * 2, 358 - 24 - GROUND * 2))
    im.save(OUT / f"crop-{name}-{stage}.png", optimize=True)


# ───────── 每种作物 ─────────
def seeds(palette, kind):
    a = Art()
    g = GROUND
    if kind == "dots":
        for x, y in ((-7, -4), (1, -7), (7, -3), (-1, 0)):
            a.blob(CX + x, g + y, 2.5, 2.2, palette)
    elif kind == "clove":
        a.blob(CX, g - 3, 3.6, 5.2, palette, taper=.35)
    elif kind == "tuber":
        a.blob(CX, g - 3, 6.2, 4.6, palette, rot=-12)
        a.leaf(CX + 1, g - 7, 80, 5, 1.6, GREEN, vein=False)
    else:
        for x, y, r in ((-6, -3, 32), (4, -6, -38), (3, 2, 12)):
            a.blob(CX + x, g + y, 2.6, 4.2, palette, rot=r)
    return a


def scallion(stage):
    a = Art(3)
    g = GROUND + 3
    n, h, w = {"seedling": (4, 30, 3.8), "growing": (7, 50, 5), "mature": (11, 64, 6)}[stage]
    base = {"seedling": 4, "growing": 8, "mature": 14}[stage]
    order = sorted(range(n), key=lambda i: -abs(i - (n - 1) / 2))
    for i in order:
        u = (i - (n - 1) / 2) / max(1, (n - 1) / 2)
        x = CX + u * base
        hh = h * (1 - .22 * abs(u)) * a.r.uniform(.88, 1.06)
        tip = x + u * h * .42 + a.r.uniform(-2, 2)
        a.stem([(x, g), (x + u * 2, g - hh * .55), (tip, g - hh)], w, 1.8, BLUE if i % 2 else DEEP)
        if stage != "seedling":
            a.stem([(x, g + 1), (x, g - hh * .10), (x + u * .6, g - hh * .20)], w + .4, w, WHITE)
    return a


def bokchoy(stage):
    a = Art(5)
    g = GROUND + 4
    if stage == "seedling":
        for ang in (150, 30, 115, 65):
            a.leaf(CX, g - 2, ang, 23, 7, DEEP, "spoon", tone=.08)
        return a
    big = stage == "mature"
    L, WD = (42, 11.5) if big else (29, 8)
    spec = [(158, .80), (22, .80), (128, .97), (52, .97), (104, 1.06), (76, 1.06), (90, .92), (143, .66), (37, .66), (112, .74), (68, .74)] if big else [(150, .84), (30, .84), (118, 1), (62, 1), (90, 1.04), (132, .64), (48, .64)]
    for ang, k in spec:
        x = CX + math.cos(math.radians(ang)) * (6 if big else 3)
        a.leaf(x, g - 4, ang, L * k, WD * k, DEEP, "spoon", tone=.02 + .10 * (1 - k))
        end = L * k * .56
        a.stem([(x, g + 1), (x + math.cos(math.radians(ang)) * end * .5, g - 4 - math.sin(math.radians(ang)) * end * .5), (x + math.cos(math.radians(ang)) * end, g - 4 - math.sin(math.radians(ang)) * end)], (7 if big else 4.4) * k, 1.4, WHITE)
    if big:
        a.blob(CX, g - 3, 11, 6.5, WHITE, ridge=5)
    return a


def garlic(stage):
    a = Art(7)
    g = GROUND + 2
    n, h, w = {"seedling": (4, 32, 4.4), "growing": (6, 48, 5.6), "mature": (8, 58, 6.4)}[stage]
    top = g - (13 if stage == "mature" else 2)
    for i in sorted(range(n), key=lambda i: -abs(i - (n - 1) / 2)):
        u = (i - (n - 1) / 2) / max(1, (n - 1) / 2)
        hh = h * (1 - .18 * abs(u)) * a.r.uniform(.92, 1.05)
        drop = .34 * abs(u) * h if stage != "seedling" else 0
        a.stem([(CX + u * 2, top), (CX + u * h * .22, top - hh * .8), (CX + u * h * .52, top - hh * .95), (CX + u * h * .84, top - hh + drop)], w, 1.8, BLUE if i % 2 else GREEN)
    if stage != "seedling":
        a.stem([(CX, g), (CX, top - h * .16)], 6.5 if stage == "mature" else 5, 4.5, WHITE)
    if stage == "mature":
        a.blob(CX - 7, g - 3, 6.5, 7.5, GARLIC, rot=10)
        a.blob(CX + 7, g - 3, 6.5, 7.5, GARLIC, rot=-10)
        a.blob(CX, g - 3, 7.5, 9, GARLIC, ridge=3)
        a.dots([(CX - 4, g - 6), (CX - 4, g - 4), (CX - 3, g - 2), (CX + 4, g - 6), (CX + 4, g - 4), (CX + 5, g - 2), (CX - 10, g - 4), (CX + 10, g - 4)], (178, 128, 160))
    return a


def potato(stage):
    a = Art(9)
    g = GROUND
    if stage == "seedling":
        a.stem([(CX, g + 2), (CX, g - 12)], 3.4, 2.6)
        for ang, y, l in ((160, 6, 15), (20, 6, 15), (125, 14, 16), (55, 14, 16), (90, 15, 13)):
            a.leaf(CX, g - y, ang, l, 5, GREEN, "point")
        return a
    big = stage == "mature"
    tips = [(-24, 24), (24, 24), (-15, 36), (15, 36), (0, 45), (-9, 22), (10, 20)] if big else [(-18, 18), (18, 18), (-10, 29), (11, 29), (0, 36)]
    for tx, ty in tips:
        a.stem([(CX, g + 2), (CX + tx * .35, g - ty * .7), (CX + tx, g - ty)], 3.2, 1.8)
    for tx, ty in tips:
        out = math.degrees(math.atan2(ty, tx or .01))
        x, y = CX + tx * .72, g - ty * .78
        for d, l, wd in ((95, 9, 3.4), (-95, 9, 3.4)):
            a.leaf(x, y, out + d, l, wd, DEEP, "point")
        for d, l, wd in ((62, 11, 4.2), (-62, 11, 4.2), (0, 14, 5)):
            a.leaf(CX + tx, g - ty, out + d, l, wd, GREEN if ty > 30 else DEEP, "point", tone=.05)
    if not big:
        for x, y in ((-5, 43), (6, 45), (14, 38)):
            a.flower(CX + x, g - y, LILAC)
    else:
        a.flower(CX - 6, g - 55, LILAC)
        for x, y, rx, ry, rot in ((-20, 0, 9, 6.6, -14), (20, 1, 9.5, 6.8, 12), (-1, 5, 10.5, 7, 4)):
            a.blob(CX + x, g + y, rx, ry, TATER, rot=rot)
            a.dots([(CX + x + dx, g + y + dy) for dx, dy in ((2, 1), (-4, 2), (5, -1), (0, 3))], (138, 92, 44))
    return a


def bush(stage, seed, leaf, flower, fruit):
    """青椒、茄子：一根主茎，两边分枝，果子挂在枝下面"""
    a = Art(seed)
    g = GROUND
    shape, palette, size = leaf
    if stage == "seedling":
        a.stem([(CX, g + 2), (CX, g - 19)], 3.4, 2.6)
        for ang, y, l in ((165, 9, 17), (15, 9, 17), (128, 17, 15), (52, 17, 15)):
            a.leaf(CX, g - y, ang, l, 5.8, palette, shape, tone=.06)
        return a
    big = stage == "mature"
    top = 62 if big else 44
    arms = [(-1, 22, 21), (1, 26, 22), (-1, 40, 17), (1, 44, 16)] if big else [(-1, 16, 15), (1, 20, 16), (-1, 31, 12)]
    a.stem([(CX, g + 3), (CX + 1, g - top * .5), (CX, g - top)], 5 if big else 4, 2.6)
    for side, y, l in arms:
        a.stem([(CX, g - y), (CX + side * l * .5, g - y - 8), (CX + side * l, g - y - 7)], 3, 2)
        a.leaf(CX + side * l * .55, g - y - 7, 90 - side * 28, size * .85, size * .33, palette, shape)
        a.leaf(CX + side * l, g - y - 7, 90 - side * 72, size, size * .38, palette, shape, bend=-side * .5, tone=.04)
    for ang, k in ((150, .9), (30, .9), (115, 1), (65, 1), (90, .8)):
        a.leaf(CX, g - top + 1, ang, size * k, size * .36 * k, palette, shape, tone=.10)
    if not big:
        for x, y in ((-13, 16), (14, 20), (-8, 34)):
            a.flower(CX + x, g - y, flower)
    else:
        fruit(a, g)
    return a


def pepper(stage):
    def fruit(a, g):
        for x, y, s in ((-20, 14, 1), (21, 17, 1), (-14, 34, .82), (15, 38, .78), (2, 13, .92)):
            a.stem([(CX + x, g - y - 13 * s), (CX + x, g - y - 7 * s)], 2.4, 2.4)
            a.blob(CX + x, g - y, 6.8 * s, 8.6 * s, PEPPER, taper=-.16, ridge=2)
            a.blob(CX + x, g - y - 7.6 * s, 2.6 * s, 1.5, STEM, outline=False)
    return bush(stage, 11, ("point", GREEN, 15), WHITE, fruit)


def eggplant(stage):
    def fruit(a, g):
        for x, y, s in ((-20, 11, 1), (21, 14, 1), (-13, 36, .72), (3, 15, .88)):
            a.stem([(CX + x, g - y - 18 * s), (CX + x, g - y - 11 * s)], 2.6, 2.6)
            a.blob(CX + x, g - y, 6.4 * s, 12.5 * s, PLUM, taper=.30)
            for ang in (215, 270, 325):
                a.leaf(CX + x, g - y - 13 * s, ang, 6.5 * s, 2.2 * s, STEM, "point", vein=False)
    return bush(stage, 13, ("oval", DEEP, 17), LILAC, fruit)


def cucumber(stage):
    a = Art(17)
    g = GROUND
    if stage == "seedling":
        a.stem([(CX, g + 2), (CX + 1, g - 17)], 3.2, 2.6)
        for ang, y, l, w in ((160, 11, 19, 8.5), (20, 11, 19, 8.5), (80, 16, 15, 7)):
            a.leaf(CX, g - y, ang, l, w, GREEN, "lobed", tone=.06)
        return a
    big = stage == "mature"
    top = 72 if big else 48
    for x in (-11, 11):      # 搭的小竹架
        a.stem([(CX + x, g + 4), (CX + x * .55, g - top)], 2.8, 2.6, WOOD)
    for y in ((20, 44, 64) if big else (18, 38)):
        a.stem([(CX - 12, g - y), (CX + 12, g - y)], 2.4, 2.4, WOOD)
    a.stem([(CX, g + 3), (CX - 14, g - top * .33), (CX + 15, g - top * .66), (CX - 2, g - top)], 3.2, 2)
    spots = [(-15, 14, 200, 1), (14, 24, -10, 1.05), (-13, 38, 165, 1.05), (12, 48, 20, 1), (-9, 60, 150, .9), (6, 70, 60, .85)] if big else [(-10, 14, 190, .8), (10, 24, 0, .85), (-7, 36, 150, .8), (3, 46, 70, .75)]
    for x, y, ang, k in spots:
        a.leaf(CX + x * .5, g - y, ang, 19 * k, 9 * k, DEEP if y % 4 else GREEN, "lobed", tone=.03)
    for x, y in ((18, 38), (-16, 27), (9, 60)) if big else ((13, 34), (-13, 25), (6, 44)):
        a.flower(CX + x, g - y, YELLOW, size=2.8)
    if big:
        for x, y, s, r in ((-19, 12, 1, 6), (19, 13, 1.05, -7), (3, 26, .92, 3), (-20, 44, .7, 8)):
            a.stem([(CX + x * .9, g - y - 19 * s), (CX + x, g - y - 11 * s)], 2, 2)
            a.blob(CX + x, g - y, 5.2 * s, 14 * s, CUKE, rot=r, ridge=3)
            a.dots([(CX + x + dx, g - y + dy * s) for dx, dy in ((-1, -5), (1, -1), (-1, 3), (1, 7))], (168, 220, 124))
    return a


SEEDS = {
    "scallion": seeds(hexes("120e0e 241c1c 38302e 4e4542 6a605b 938a83"), "dots"),
    "bokchoy": seeds(hexes("2f1510 5c2c1c 7d4128 a05c3a c07e55 e0ab82"), "dots"),
    "garlic": seeds(GARLIC, "clove"),
    "potato": seeds(TATER, "tuber"),
    "pepper": seeds(hexes("6b4a1c b98f45 d8b468 ecd08c f7e6b4 fffbe0"), "flat"),
    "eggplant": seeds(hexes("4e3214 8f6128 b38140 cfa05c e5c284 f6e0b2"), "flat"),
    "cucumber": seeds(hexes("6a6034 b9ae72 d8cf98 ece6bc f8f5da ffffff"), "flat"),
}
PLANTS = {"scallion": scallion, "bokchoy": bokchoy, "garlic": garlic, "potato": potato, "pepper": pepper, "eggplant": eggplant, "cucumber": cucumber}

if __name__ == "__main__":
    for name, draw in PLANTS.items():
        save(name, "seed", SEEDS[name], 1)
        for stage, size in (("seedling", 1.04), ("growing", 1.08), ("mature", 1.18)):
            save(name, stage, draw(stage), size)
