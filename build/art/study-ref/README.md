# 自习室参考图与切图

- `entrance-noon.webp`：主屋入口参考（右墙“自习室”书架替换原计划板和唱片柜）。
- `ref-both.webp` / `ref-right-only.webp` / `ref-left-only.webp`：自习室参考图（1672×941 像素风；两人 / 只有右边的小熊 / 只有左边的小兔）。两只玩偶各自从自己那张单人图里切，ref-both 只用来对色调。

脚本（需要 Python + Pillow + numpy + scipy）：

- `python3 build/art/study-ref/build_assets.py`：用三张参考图的差异切出两只玩偶、拼出空房间、补好空椅子底下、做窗玻璃遮罩（八块窗格，窗外在游戏里换成小屋的雪林）；输出 `public/study/*.webp` 和 `layout.json`。
- `python3 build/art/study-ref/entrance.py`：把书架入口贴进主屋早 / 午 / 晚三张房间图。
