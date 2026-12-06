// 渲染自习室概念稿：node build/art/study-concept/render.cjs [输出目录]
// 先在 392×236 像素网格上截图，再用最近邻放大 ×4（裁到 1566×943，与放映厅舞台一致），最后叠一版界面示意。
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { scene, W, H } = require("./scene.svg.cjs");

const OUT = path.resolve(process.argv[2] || path.join(__dirname, "out"));
const STAGE_W = 1566, STAGE_H = 943, SCALE = 4;

const STATES = {
  "study-both": { left: true, right: true, focus: true },
  "study-alone": { left: false, right: true, focus: false },
  "study-empty": { left: false, right: false, focus: false },
};

const UI_CSS = `
  * { box-sizing: border-box; margin: 0; }
  body { width: ${STAGE_W}px; height: ${STAGE_H}px; position: relative; overflow: hidden; font-family: "Noto Sans CJK SC", sans-serif; }
  img.room { position: absolute; inset: 0; width: 100%; height: 100%; }
  .ticket { position: absolute; left: 14px; top: 18px; width: 236px; padding: 10px 14px; border-radius: 10px; background: #f6e7cf; box-shadow: 0 4px 0 #5a3517; color: #8a3c2a; }
  .ticket small { display: inline-block; padding: 1px 7px; border-radius: 6px; background: #87a877; color: #fff; font-size: 12px; font-weight: 700; }
  .ticket b { display: block; margin-top: 4px; font-size: 26px; letter-spacing: 2px; }
  .ticket i { position: absolute; right: 14px; top: 42px; font-style: normal; font-size: 14px; color: #5f7f52; }
  .controls { position: absolute; right: 16px; top: 18px; display: grid; gap: 10px; }
  .controls span { display: block; width: 116px; padding: 9px 0; border-radius: 10px; background: #2e2522e6; border: 2px solid #6b4128; color: #f6dfae; text-align: center; font-size: 15px; font-weight: 700; }
  .controls span.hot { background: #87a877; border-color: #5f7f52; color: #fff; }
  .focus { position: absolute; left: 50%; top: 372px; transform: translateX(-50%); padding: 6px 16px; border-radius: 999px; background: #2b1d18d9; border: 2px solid #e0503f; color: #ffe7a8; font-size: 18px; font-weight: 700; letter-spacing: 1px; }
  .note { position: absolute; padding: 8px 12px; border-radius: 4px; background: #f3e08a; box-shadow: 3px 3px 0 #5a351766; color: #5a3517; font-size: 15px; transform: rotate(-3deg); }
  .bar { position: absolute; left: 470px; bottom: 16px; width: 630px; height: 58px; display: flex; gap: 10px; padding: 9px; border-radius: 14px; background: #2b1d18e6; border: 2px solid #6b4128; }
  .bar .input { flex: 1; border-radius: 9px; background: #4a3329; color: #c9b08e; font-size: 16px; padding: 10px 14px; }
  .bar .btn { padding: 10px 16px; border-radius: 9px; background: #6b4128; color: #f6dfae; font-size: 16px; font-weight: 700; }
  .bar .btn.pink { background: #e0503f; color: #fff; }
  .hint { position: absolute; padding: 4px 10px; border: 2px dashed #ffe7a8cc; border-radius: 8px; color: #ffe7a8; font-size: 14px; font-weight: 700; background: #00000055; }
`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  for (const [name, state] of Object.entries(STATES)) {
    await page.setContent(`<style>body{margin:0}</style>${scene(state)}`);
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(OUT, `${name}-small.png`) });
  }
  await page.close();

  // 最近邻放大：在页面里用 canvas 做，避免额外依赖
  const big = await browser.newPage({ viewport: { width: STAGE_W, height: STAGE_H }, deviceScaleFactor: 1 });
  for (const name of Object.keys(STATES)) {
    const data = fs.readFileSync(path.join(OUT, `${name}-small.png`)).toString("base64");
    await big.setContent(`<style>body{margin:0}img{display:block;width:${W * SCALE}px;height:${H * SCALE}px;image-rendering:pixelated}</style><img src="data:image/png;base64,${data}">`);
    await big.waitForTimeout(100);
    await big.screenshot({ path: path.join(OUT, `${name}.png`), clip: { x: 0, y: 0, width: STAGE_W, height: STAGE_H } });
    fs.unlinkSync(path.join(OUT, `${name}-small.png`));
  }

  // 界面示意（两人都在、一起专注）
  const room = fs.readFileSync(path.join(OUT, "study-both.png")).toString("base64");
  await big.setContent(`<style>${UI_CSS}</style>
    <img class="room" src="data:image/png;base64,${room}">
    <div class="ticket"><small>自习室</small><b>K7Q 2MX</b><i>● TA 在线</i></div>
    <div class="controls"><span class="hot">一起专注</span><span>计划板</span><span>唱片柜</span><span>离开自习室</span></div>
    <div class="focus">🍅 一起专注中 18:42 · 今天第 3 个</div>
    <div class="note" style="left:300px;top:600px">加油！做完这章去吃饭～</div>
    <div class="hint" style="left:196px;top:318px">点击：打开计划板</div>
    <div class="hint" style="left:1240px;top:606px">点击：黑胶唱片</div>
    <div class="bar"><div class="input">传张纸条给 TA…</div><div class="btn">传纸条</div><div class="btn pink">🍅 一起专注</div></div>`);
  await big.waitForTimeout(150);
  await big.screenshot({ path: path.join(OUT, "study-ui.png") });
  await browser.close();
  console.log("done →", OUT);
})();
