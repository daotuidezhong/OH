"""更新公告用的自习室画面：空房间 + 窗外傍晚雪林（和游戏里一样按 cover、50% 62% 放进窗户，用玻璃遮罩）+ 两只玩偶。

用法（仓库根目录）：python3 build/art/study-ref/release_art.py
输出：public/study/release.webp
"""
import json
import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
STUDY = os.path.join(ROOT, "public", "study")
WINDOW = (505, 70, 612, 352)  # 和 app/study/stageLayout.ts 的 WINDOW 一致


def main():
    room = Image.open(os.path.join(STUDY, "room.webp")).convert("RGBA")
    glass = Image.open(os.path.join(STUDY, "glass.webp")).getchannel("A")
    forest = Image.open(os.path.join(ROOT, "public", "game", "christmas", "forest-evening.webp")).convert("RGBA")
    x, y, w, h = WINDOW
    scale = max(w / forest.width, h / forest.height)
    fw, fh = round(forest.width * scale), round(forest.height * scale)
    forest = forest.resize((fw, fh), Image.LANCZOS)
    left, top = round((fw - w) * 0.5), round((fh - h) * 0.62)
    view = Image.new("RGBA", room.size, (0, 0, 0, 0))
    view.paste(forest.crop((left, top, left + w, top + h)), (x, y))
    room = Image.composite(view, room, glass)
    layout = json.load(open(os.path.join(HERE, "layout.json"), encoding="utf8"))
    for side in ("left", "right"):
        doll = Image.open(os.path.join(STUDY, f"doll-{side}.webp")).convert("RGBA")
        dx, dy, _, _ = layout[f"doll-{side}"]
        room.alpha_composite(doll, (dx, dy))
    room.convert("RGB").save(os.path.join(STUDY, "release.webp"), quality=88, method=6)


if __name__ == "__main__":
    main()
