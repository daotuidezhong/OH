// 自习室概念稿：在 392×236 的像素网格上画，再 ×4 最近邻放大到 1566×943（与放映厅舞台同尺寸）。
// 用法：node render.cjs → out/*.png。这是构思稿，不是最终素材；最终素材仍按放映厅的做法从参考图切。

const W = 392;
const H = 236;

function r(x, y, w, h, fill, extra = "") {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
}
function px(points, fill) {
  return points.map(([x, y, w = 1, h = 1]) => r(x, y, w, h, fill)).join("");
}
// 像素圆（实心）
function disc(cx, cy, rad, fill) {
  let out = "";
  for (let y = -rad; y <= rad; y++) {
    const half = Math.floor(Math.sqrt(rad * rad - y * y) + 0.35);
    out += r(cx - half, cy + y, half * 2 + 1, 1, fill);
  }
  return out;
}
// 像素椭圆
function ellipse(cx, cy, rx, ry, fill) {
  let out = "";
  for (let y = -ry; y <= ry; y++) {
    const half = Math.floor(rx * Math.sqrt(1 - (y * y) / (ry * ry)) + 0.35);
    out += r(cx - half, cy + y, half * 2 + 1, 1, fill);
  }
  return out;
}

let glowSeq = 0;
// 暖光：径向渐变，中心不透明度 a，边缘完全透明
function glow(cx, cy, rad, a = .35, color = "#ffcf7a") {
  const id = `g${glowSeq++}`;
  return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${a}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs><circle cx="${cx}" cy="${cy}" r="${rad}" fill="url(#${id})"/>`;
}

const C = {
  wallDark: "#2d3634", wall: "#3a4744", wallLine: "#33403d", wallLight: "#45534f",
  beam: "#4a2c1b", beamLight: "#6b4128",
  wain: "#5e3a24", wainLight: "#774a2c", wainDark: "#472a19", trim: "#9a6537",
  floor: "#5a3a27", floorB: "#64422d", floorLine: "#422a1b", floorLight: "#6a4631",
  rug: "#8a4b4a", rugIn: "#a35e58", rugEdge: "#c98a7a",
  wood: "#7a4a2a", woodLight: "#9b6236", woodDark: "#55321c", woodEdge: "#3a2214",
  bulb: "#ffd98c", bulbCore: "#fff3c8", wire: "#2a1d16",
  skyTop: "#1c2149", skyMid: "#2f2c62", skyLow: "#5a3a73", hill: "#2a2350", hill2: "#3b2d5c",
  moon: "#f5e6c2", moonShade: "#e2cfa4", star: "#fff1c9",
  paper: "#ecdcbf", paperLine: "#d9c29d", header: "#b4583f", headerDark: "#8a3c2a", pin: "#c9473d",
  book: ["#b4583f", "#6f9cc0", "#87a877", "#d1ad4f", "#9a84bd", "#d47a7f", "#c8783e"],
  pink: "#f1c9c3", pinkShade: "#d9aaa6", pinkDeep: "#c48c8c", bow: "#e2607a", bowDark: "#b4405a",
  white: "#f4ead8", whiteShade: "#dcccb4", whiteDeep: "#c2b096", phone: "#5c7fc0", phoneDark: "#3f5d98", phoneLight: "#8eaee0", starY: "#f2c24f",
  chair: "#6a3f24", chairLight: "#8a5530", cushionL: "#d88f8f", cushionR: "#7f9fcf",
  plaid1: "#e6a3a3", plaid2: "#f6e6dc", plaidB1: "#8aa6d6", plaidB2: "#eef0f4",
  lampShade: "#e8b85a", lampShadeDark: "#b9852f", lampMetal: "#3d4a46",
  tomato: "#e0503f", tomatoDark: "#a8352b", leaf: "#6c9a4e",
  plant: "#5d8a4a", plantDark: "#3f6a34", pot: "#b5643c",
  cat: "#e8a35f", catLight: "#f6e2c4", catDark: "#b8743d",
};

function background() {
  let s = "";
  // 墙（竖向木板墙面）
  s += r(0, 0, W, 150, C.wall);
  for (let x = 0; x < W; x += 14) s += r(x, 0, 1, 112, C.wallLine);
  for (let x = 7; x < W; x += 14) s += r(x, 0, 1, 112, C.wallLight, 'opacity=".25"');
  // 护墙板
  s += r(0, 112, W, 38, C.wain);
  s += r(0, 112, W, 3, C.trim);
  s += r(0, 115, W, 1, C.wainDark);
  for (let x = 4; x < W; x += 26) { s += r(x, 119, 22, 26, C.wainLight); s += r(x + 1, 120, 20, 24, C.wain); }
  s += r(0, 146, W, 4, C.wainDark);
  // 顶梁
  s += r(0, 0, W, 9, C.beam); s += r(0, 8, W, 2, C.beamLight); s += r(0, 10, W, 1, C.woodEdge);
  // 地板
  s += r(0, 150, W, 86, C.floor);
  let row = 0;
  for (let y = 150; y < H; y += 7, row++) {
    s += r(0, y, W, 1, C.floorLine);
    const off = (row * 37) % 60;
    for (let x = off; x < W; x += 60) s += r(x, y, 1, 7, C.floorLine);
    if (row % 2) s += r(0, y + 1, W, 6, C.floorB, 'opacity=".55"');
  }
  return s;
}

function stringLights() {
  let s = "";
  const lamps = [];
  for (let seg = 0; seg < 4; seg++) {
    const x0 = seg * 98, x1 = x0 + 98;
    for (let x = x0; x <= x1; x++) {
      const t = (x - x0) / 98;
      const y = 11 + Math.round(Math.sin(t * Math.PI) * 9);
      s += r(x, y, 1, 1, C.wire);
      if ((x - x0) % 14 === 7) lamps.push([x, y + 1]);
    }
  }
  for (const [x, y] of lamps) {
    s += glow(x + .5, y + 2.5, 7, .45);
    s += r(x - 1, y + 1, 3, 3, C.bulb); s += r(x, y + 1, 1, 1, C.bulbCore);
  }
  return s;
}

function windowView() {
  let s = "";
  const x = 140, y = 22, w = 112, h = 84;
  // 窗外夜空
  s += `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.skyTop}"/><stop offset=".6" stop-color="${C.skyMid}"/><stop offset="1" stop-color="${C.skyLow}"/></linearGradient></defs>`;
  s += r(x, y, w, h, "url(#sky)");
  const stars = [[150, 30], [170, 40], [188, 27], [214, 36], [236, 29], [243, 48], [160, 55], [200, 50], [226, 58], [176, 62]];
  for (const [sx, sy] of stars) s += r(sx, sy, 1, 1, C.star);
  s += px([[196, 31], [195, 32], [197, 32], [196, 33]], C.star);
  s += disc(224, 46, 8, C.moon); s += disc(221, 44, 2, C.moonShade); s += disc(227, 50, 1, C.moonShade);
  // 远山与小镇灯火
  for (let i = 0; i < w; i++) {
    const hy = Math.round(86 + Math.sin(i / 14) * 4 + Math.sin(i / 5) * 1.2);
    s += r(x + i, y + hy - 22, 1, h - hy + 22, C.hill2);
  }
  for (let i = 0; i < w; i++) {
    const hy = Math.round(92 + Math.sin(i / 9 + 2) * 3);
    s += r(x + i, y + hy - 22, 1, h - hy + 22, C.hill);
  }
  for (const [lx, ly] of [[152, 92], [158, 95], [171, 90], [190, 96], [205, 93], [222, 97], [238, 91]]) s += r(lx, ly, 1, 1, C.bulb);
  // 窗框
  s += r(x - 5, y - 5, w + 10, 5, C.wood); s += r(x - 5, y - 6, w + 10, 1, C.woodLight);
  s += r(x - 5, y + h, w + 10, 5, C.wood);
  s += r(x - 5, y, 5, h, C.wood); s += r(x + w, y, 5, h, C.wood);
  s += r(x + w / 2 - 2, y, 4, h, C.wood); s += r(x, y + h / 2 - 2, w, 4, C.wood);
  s += r(x + w / 2 - 2, y, 1, h, C.woodLight); s += r(x, y + h / 2 - 2, w, 1, C.woodLight);
  // 窗台
  s += r(x - 10, y + h + 5, w + 20, 4, C.woodLight); s += r(x - 10, y + h + 9, w + 20, 2, C.woodDark);
  // 窗帘（鼠尾草绿，拢在两边）
  const curtain = (cx, dir) => {
    let c = "";
    for (let i = 0; i < 14; i++) {
      const col = i % 4 === 0 ? "#5f7f58" : i % 4 === 2 ? "#87a877" : "#759a69";
      const top = y - 8, bottom = y + h + 2 - Math.round(Math.abs(Math.sin(i / 3)) * 2);
      c += r(cx + dir * i - (dir < 0 ? 1 : 0), top, 1, bottom - top, col);
    }
    c += r(cx + (dir > 0 ? 2 : -12), y + 52, 11, 2, C.trim);
    return c;
  };
  s += curtain(x - 16, 1); s += curtain(x + w + 16, -1);
  s += r(x - 20, y - 10, w + 40, 2, C.woodDark); // 窗帘杆
  s += disc(x - 21, y - 9, 2, C.trim); s += disc(x + w + 21, y - 9, 2, C.trim);
  // 窗台上的小东西：仙人掌、沙漏、小星星灯
  s += r(158, 108, 6, 4, C.pot); s += r(159, 101, 4, 7, C.plant); s += r(158, 103, 1, 3, C.plant); s += r(163, 102, 1, 3, C.plant);
  s += r(232, 103, 5, 1, C.woodLight); s += r(233, 104, 3, 3, "#c9e2f0"); s += r(234, 107, 1, 1, "#e0c27a"); s += r(233, 108, 3, 3, "#c9e2f0"); s += r(232, 111, 5, 1, C.woodLight);
  return s;
}

function sign() {
  // 窗上方小木牌：OH 自习室
  let s = "";
  s += r(176, 4, 1, 6, C.wire); s += r(215, 4, 1, 6, C.wire);
  s += r(168, 9, 56, 11, C.woodDark); s += r(169, 10, 54, 9, C.wood); s += r(169, 10, 54, 1, C.woodLight);
  s += `<text x="196" y="17.6" font-family="'Noto Sans CJK SC','Noto Sans SC',sans-serif" font-weight="700" font-size="7.2" fill="#f6dfae" text-anchor="middle" letter-spacing=".4">OH 自习室</text>`;
  return s;
}

function plannerBoard() {
  // 计划板：照搬现有像素日历的配色，挂在左墙
  let s = "";
  const x = 48, y = 26, w = 70, h = 52;
  s += r(x + 2, y + 2, w, h, "#000", 'opacity=".28"');
  s += r(x, y, w, h, "#4a2814"); s += r(x + 1, y + 1, w - 2, h - 2, "#a5622f"); s += r(x + 1, y + 1, w - 2, 1, "#c4834a");
  s += r(x + 3, y + 3, w - 6, h - 6, C.paper);
  s += r(x + 3, y + 3, w - 6, 9, C.header); s += r(x + 3, y + 11, w - 6, 1, C.headerDark);
  s += `<text x="${x + 6}" y="${y + 10}" font-family="monospace" font-weight="700" font-size="6.4" fill="#f4e4c6">DEC</text>`;
  s += `<text x="${x + w - 6}" y="${y + 10}" font-family="'Noto Sans CJK SC',sans-serif" font-weight="700" font-size="5.6" fill="#f4e4c6" text-anchor="end">本周计划</text>`;
  // 7 列日期
  for (let d = 0; d < 7; d++) {
    const cx = x + 4 + d * 9;
    if (d === 3) s += r(cx, y + 13, 8, h - 17, "#f2d595");
    s += r(cx + 8, y + 13, 1, h - 17, C.paperLine);
  }
  for (let rr = 0; rr < 4; rr++) s += r(x + 3, y + 21 + rr * 7, w - 6, 1, C.paperLine);
  // 计划条
  const bars = [[0, 0, 2, "#d47a7f"], [2, 1, 3, "#6f9cc0"], [3, 2, 1, "#87a877"], [4, 0, 2, "#dd9450"], [1, 3, 2, "#9a84bd"], [5, 2, 2, "#d1ad4f"], [0, 2, 1, "#87a877"], [6, 1, 1, "#d47a7f"]];
  for (const [d, row, span, col] of bars) s += r(x + 5 + d * 9, y + 15 + row * 7, span * 9 - 3, 4, col);
  // 图钉 + 便签
  s += disc(x + w / 2, y + 1, 2, C.pin); s += r(x + w / 2 - 1, y, 1, 1, "#ec8a7a");
  s += r(x + w - 18, y + h - 12, 15, 13, "#f3e08a"); s += r(x + w - 18, y + h - 12, 15, 2, "#e4c65f");
  s += r(x + w - 16, y + h - 8, 10, 1, "#b49a4a"); s += r(x + w - 16, y + h - 5, 7, 1, "#b49a4a");
  return s;
}

function bookshelf() {
  let s = "";
  const x = 4, y = 34, w = 36, h = 112;
  s += r(x, y, w, h, C.woodEdge); s += r(x + 1, y + 1, w - 2, h - 2, C.wood); s += r(x + 3, y + 3, w - 6, h - 5, C.woodDark);
  for (let i = 0; i < 4; i++) {
    const sy = y + 3 + i * 27;
    s += r(x + 1, sy + 24, w - 2, 3, C.woodLight);
    let bx = x + 4;
    let k = i * 2;
    while (bx < x + w - 6) {
      const bw = 3 + ((k * 7) % 3); const bh = 16 + ((k * 5) % 7);
      if (i === 3 && bx > x + 18) break;
      s += r(bx, sy + 24 - bh, bw, bh, C.book[k % C.book.length]);
      s += r(bx, sy + 24 - bh + 3, bw, 1, "#00000033");
      bx += bw + (k % 4 === 0 ? 2 : 0); k++;
    }
  }
  s += r(x + 22, y + 102, 9, 7, C.pot); s += r(x + 20, y + 96, 13, 6, C.plant);
  // 书架顶上睡觉的小猫（团成一团）
  s += ellipse(x + 16, y - 6, 11, 6, C.catDark);
  s += ellipse(x + 16, y - 6, 10, 5, C.cat);
  s += ellipse(x + 14, y - 3, 7, 2, C.catLight);
  s += r(x + 9, y - 9, 3, 1, C.catDark); s += r(x + 14, y - 10, 3, 1, C.catDark); s += r(x + 19, y - 10, 3, 1, C.catDark);
  s += disc(x + 27, y - 5, 5, C.cat); s += r(x + 24, y - 4, 7, 3, C.catLight);
  s += px([[x + 23, y - 11, 2, 2], [x + 29, y - 11, 2, 2], [x + 24, y - 12, 1, 1], [x + 30, y - 12, 1, 1]], C.catDark);
  s += r(x + 24, y - 5, 2, 1, "#5a3517"); s += r(x + 28, y - 5, 2, 1, "#5a3517");
  s += r(x + 3, y - 3, 8, 2, C.catDark); s += r(x + 4, y - 3, 6, 1, C.cat);
  s += px([[x + 33, y - 14], [x + 35, y - 16], [x + 37, y - 18]], "#f6dfae");
  // 垂下来的藤蔓
  for (let i = 0; i < 22; i++) s += r(x + w - 3 + Math.round(Math.sin(i / 3) * 1.5), y + 2 + i * 2, 2, 2, i % 3 ? C.plant : C.plantDark);
  return s;
}

function recordCorner() {
  // 黑胶唱片柜：右墙
  let s = "";
  const x = 292, y = 108, w = 74, h = 40;
  // 墙上三张唱片封套
  const covers = [[296, 36, "#d47a7f"], [318, 30, "#6f9cc0"], [340, 38, "#d1ad4f"]];
  for (const [cx, cy, col] of covers) {
    s += r(cx + 1, cy + 1, 18, 18, "#000", 'opacity=".3"');
    s += r(cx - 1, cy - 1, 20, 20, C.woodEdge); s += r(cx, cy, 18, 18, col);
    s += disc(cx + 9, cy + 9, 6, "#1d1714"); s += disc(cx + 9, cy + 9, 1, "#f0c45f");
  }
  // 唱片柜
  s += r(x + 2, y + h, w - 4, 2, "#00000055");
  s += r(x, y, w, h, C.woodEdge); s += r(x + 1, y + 1, w - 2, h - 2, C.wood); s += r(x + 1, y + 1, w - 2, 1, C.woodLight);
  s += r(x + 4, y + 8, 30, 28, C.woodDark);
  // 竖插的唱片
  const sleeves = ["#d47a7f", "#2b2522", "#6f9cc0", "#e8d3a8", "#2b2522", "#87a877", "#9a84bd", "#2b2522", "#d1ad4f"];
  sleeves.forEach((col, i) => { s += r(x + 6 + i * 3, y + 12 + (i % 3), 2, 24 - (i % 3), col); });
  s += r(x + 38, y + 8, 32, 13, C.woodLight); s += r(x + 39, y + 9, 30, 11, C.wood); s += r(x + 52, y + 14, 4, 1, C.trim);
  s += r(x + 38, y + 23, 32, 13, C.woodLight); s += r(x + 39, y + 24, 30, 11, C.wood); s += r(x + 52, y + 29, 4, 1, C.trim);
  s += r(x + 3, y + h, 3, 3, C.woodEdge); s += r(x + w - 6, y + h, 3, 3, C.woodEdge);
  // 唱机（盖子打开）
  s += r(x + 10, y - 26, 40, 15, "#3b2a22"); s += r(x + 11, y - 25, 38, 13, "#5a4034");
  s += r(x + 8, y - 11, 44, 11, "#2a1d18"); s += r(x + 9, y - 10, 42, 9, "#6b4a35"); s += r(x + 9, y - 10, 42, 1, "#8a6243");
  s += ellipse(x + 26, y - 6, 12, 4, "#151110"); s += ellipse(x + 26, y - 6, 8, 2, "#2a2420"); s += r(x + 25, y - 7, 3, 2, "#d85c62");
  s += r(x + 42, y - 12, 1, 6, "#c9c2b5"); s += r(x + 36, y - 7, 7, 1, "#c9c2b5");
  // 音符
  s += px([[x + 58, y - 26, 1, 6], [x + 56, y - 21, 3, 2], [x + 59, y - 26, 3, 1]], "#f6dfae");
  s += px([[x + 64, y - 33, 1, 5], [x + 62, y - 29, 3, 2]], "#f6dfae", );
  // 小盆栽
  s += r(x + 60, y - 8, 7, 8, C.pot); s += disc(x + 63, y - 12, 4, C.plant); s += r(x + 61, y - 14, 2, 2, C.plantDark);
  // 落地大盆栽
  s += r(372, 128, 14, 18, C.pot); s += r(371, 127, 16, 2, "#cf7a4c");
  for (let i = 0; i < 9; i++) s += ellipse(374 + (i % 3) * 5, 94 + i * 4, 4, 3, i % 2 ? C.plant : C.plantDark);
  return s;
}

function wallLamps() {
  let s = "";
  for (const x of [130, 262]) {
    s += glow(x + .5, 49, 22, .3);
    s += r(x - 1, 40, 3, 4, C.woodEdge); s += r(x - 4, 44, 9, 8, C.lampShadeDark); s += r(x - 3, 45, 7, 6, C.bulb); s += r(x - 1, 46, 3, 3, C.bulbCore);
    s += r(x - 3, 52, 7, 1, C.woodEdge);
  }
  return s;
}

function rug() {
  let s = "";
  s += ellipse(196, 198, 128, 28, C.rugEdge);
  s += ellipse(196, 198, 124, 26, C.rug);
  s += ellipse(196, 198, 110, 21, C.rugIn);
  s += ellipse(196, 198, 104, 19, C.rug);
  return s;
}

function desk(x, w, lampSide) {
  // 书桌：桌面朝向窗户，从背后看到桌面和远端桌沿
  let s = "";
  const top = 132;
  // 桌腿（远端）
  s += r(x + 3, top + 6, 3, 30, "#7a4a2a"); s += r(x + w - 6, top + 6, 3, 30, "#7a4a2a");
  // 远端挡板
  s += r(x + 2, top + 6, w - 4, 10, "#8a5530"); s += r(x + 2, top + 15, w - 4, 1, C.woodEdge); s += r(x + w / 2 - 4, top + 10, 8, 1, C.trim);
  // 桌面
  s += r(x, top - 1, w, 8, C.woodEdge); s += r(x + 1, top, w - 2, 5, "#c48a52"); s += r(x + 1, top, w - 2, 1, "#dca66a");
  s += r(x + 1, top + 5, w - 2, 1, "#9b6236");
  // 台灯
  const lx = lampSide === "left" ? x + 8 : x + w - 12;
  s += glow(lx + 2.5, top - 6, 30, .38);
  s += r(lx - 1, top - 1, 7, 2, C.lampMetal);
  s += r(lx + 2, top - 12, 1, 11, C.lampMetal);
  s += r(lx - 3, top - 17, 11, 6, C.lampShade); s += r(lx - 3, top - 17, 11, 1, "#f3d083"); s += r(lx - 3, top - 12, 11, 1, C.lampShadeDark);
  s += r(lx - 1, top - 11, 7, 2, C.bulbCore);
  // 书堆 + 笔筒 + 马克杯
  const bx = lampSide === "left" ? x + w - 18 : x + 6;
  s += r(bx, top - 3, 12, 3, C.book[0]); s += r(bx + 1, top - 6, 11, 3, C.book[1]); s += r(bx, top - 9, 10, 3, C.book[3]);
  const px2 = lampSide === "left" ? x + 22 : x + w - 26;
  s += r(px2, top - 6, 4, 6, "#8aa6d6"); s += r(px2 + 1, top - 10, 1, 4, C.book[0]); s += r(px2 + 2, top - 9, 1, 3, C.book[3]);
  const mx = lampSide === "left" ? x + w - 30 : x + 22;
  s += r(mx, top - 4, 5, 4, C.plaid2); s += r(mx + 5, top - 3, 1, 2, C.plaid2);
  s += r(mx + 1, top - 7, 1, 2, "#ffffff55"); s += r(mx + 3, top - 8, 1, 2, "#ffffff44");
  return s;
}

function chair(cx, cushion) {
  let s = "";
  const x = cx - 24, y = 174;
  // 椅背（朝向我们）
  s += r(x + 2, y + 2, 48, 40, "#00000040");
  s += r(x, y, 48, 38, C.woodEdge); s += r(x + 1, y + 1, 46, 36, C.chair);
  s += r(x + 1, y + 1, 46, 2, C.chairLight);
  for (let i = 0; i < 4; i++) s += r(x + 6 + i * 11, y + 8, 5, 26, C.woodDark);
  s += r(x + 3, y + 6, 42, 3, C.chairLight);
  // 椅腿
  s += r(x + 2, y + 38, 4, 12, C.woodEdge); s += r(x + 42, y + 38, 4, 12, C.woodEdge);
  // 椅垫露出一角
  s += r(x - 2, y + 34, 52, 5, cushion); s += r(x - 2, y + 38, 52, 1, "#00000044");
  return s;
}

function plaid(x, y, a, b) {
  let s = "";
  for (let j = 0; j < 14; j++) for (let i = 0; i < 16; i++) {
    const on = (Math.floor(i / 3) + Math.floor(j / 3)) % 2 === 0;
    s += r(x + i, y + j + Math.round(i / 6), 1, 1, on ? a : b);
  }
  for (let i = 0; i < 16; i += 2) s += r(x + i, y + 14 + Math.round(i / 6), 1, 3, b);
  return s;
}

function pinkDoll(cx) {
  // 粉色蝴蝶结玩偶（背影）：垂耳、蝴蝶结在左耳
  let s = "";
  const hy = 142;
  s += ellipse(cx, hy + 32, 22, 15, C.pinkShade); // 身体
  s += ellipse(cx, hy + 30, 20, 13, C.pink);
  s += ellipse(cx - 22, hy + 9, 7, 17, C.pinkDeep); // 垂耳
  s += ellipse(cx + 22, hy + 9, 7, 17, C.pinkDeep);
  s += ellipse(cx - 21, hy + 8, 6, 15, C.pinkShade);
  s += ellipse(cx + 21, hy + 8, 6, 15, C.pinkShade);
  s += disc(cx, hy, 20, C.pinkShade);
  s += disc(cx, hy - 1, 19, C.pink);
  // 毛绒高光
  s += px([[cx - 8, hy - 12, 5, 1], [cx - 11, hy - 10, 3, 1], [cx + 5, hy - 13, 3, 1]], "#fbe2dc");
  // 蝴蝶结
  s += ellipse(cx - 20, hy - 13, 5, 4, C.bow); s += ellipse(cx - 10, hy - 16, 5, 4, C.bow);
  s += r(cx - 16, hy - 16, 4, 4, C.bowDark); s += r(cx - 22, hy - 14, 3, 1, "#f39aaa"); s += r(cx - 11, hy - 18, 3, 1, "#f39aaa");
  return s;
}

function whiteDoll(cx) {
  // 白色玩偶（背影）：圆耳、蓝色耳机、左耳罩上一颗星
  let s = "";
  const hy = 142;
  s += ellipse(cx, hy + 32, 22, 15, C.whiteShade);
  s += ellipse(cx, hy + 30, 20, 13, C.white);
  s += disc(cx - 15, hy - 16, 6, C.whiteDeep); s += disc(cx + 15, hy - 16, 6, C.whiteDeep);
  s += disc(cx - 15, hy - 16, 4, C.whiteShade); s += disc(cx + 15, hy - 16, 4, C.whiteShade);
  s += disc(cx, hy, 20, C.whiteShade);
  s += disc(cx, hy - 1, 19, C.white);
  s += px([[cx - 7, hy - 12, 4, 1], [cx + 4, hy - 11, 4, 1]], "#fffaf0");
  // 耳机头梁
  for (let i = -18; i <= 18; i++) {
    const y = hy - 1 - Math.round(Math.sqrt(Math.max(0, 18 * 18 - i * i)) * .98);
    s += r(cx + i, y - 1, 1, 3, C.phone);
    s += r(cx + i, y - 1, 1, 1, C.phoneLight);
  }
  // 耳罩
  s += ellipse(cx - 19, hy + 1, 5, 8, C.phoneDark); s += ellipse(cx - 19, hy, 4, 7, C.phone);
  s += ellipse(cx + 19, hy + 1, 5, 8, C.phoneDark); s += ellipse(cx + 19, hy, 4, 7, C.phone);
  s += px([[cx - 20, hy - 3, 1, 5], [cx - 22, hy - 1, 5, 1], [cx - 21, hy - 2, 3, 3]], C.starY);
  return s;
}

function sharedTomato(both) {
  // 两张桌子中间的小凳：共享番茄钟（两人同时专注时亮起）
  let s = "";
  const cx = 196;
  s += r(cx - 9, 156, 18, 3, C.woodLight); s += r(cx - 9, 159, 18, 2, C.woodEdge);
  s += r(cx - 7, 161, 2, 22, C.woodDark); s += r(cx + 5, 161, 2, 22, C.woodDark); s += r(cx - 7, 172, 14, 1, C.woodDark);
  if (both) s += glow(cx, 148, 18, .55, "#ff9a6a");
  s += disc(cx, 149, 6, C.tomatoDark); s += disc(cx, 148, 6, C.tomato);
  s += r(cx - 3, 145, 2, 1, "#f58a78");
  s += px([[cx - 2, 141, 5, 1], [cx, 140, 1, 2], [cx - 3, 142, 2, 1], [cx + 2, 142, 2, 1]], C.leaf);
  s += r(cx - 2, 148, 5, 3, "#f6e6dc"); s += r(cx, 149, 1, 1, C.tomatoDark); s += r(cx + 1, 149, 1, 1, C.tomatoDark);
  if (both) {
    // 一起专注：两盏台灯之间的光点
    for (const [x, y] of [[184, 136], [207, 134], [190, 130], [202, 129]]) s += px([[x, y], [x - 1, y + 1], [x + 1, y + 1], [x, y + 2]], "#ffe7a8");
  }
  return s;
}

function floorLamps() {
  let s = "";
  for (const x of [24, 368]) {
    for (let i = 0; i < 4; i++) s += r(x - 2, 162 + i * 18, 5, 3, C.bulb), s += r(x - 3, 161 + i * 18, 7, 5, C.bulb, 'opacity=".2"');
  }
  return s;
}

function emptySeatHint(cx) {
  let s = "";
  s += `<text x="${cx}" y="152" font-family="'Noto Sans CJK SC',sans-serif" font-weight="700" font-size="6" fill="#f6dfae" text-anchor="middle" opacity=".85">TA 的座位</text>`;
  s += `<text x="${cx}" y="160" font-family="'Noto Sans CJK SC',sans-serif" font-size="4.6" fill="#f6dfae" text-anchor="middle" opacity=".65">进门后自动出现</text>`;
  return s;
}

function vignette() {
  return `<defs><radialGradient id="vig" cx=".5" cy=".55" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#0b0606" stop-opacity=".55"/></radialGradient></defs>${r(0, 0, W, H, "url(#vig)")}`;
}

/**
 * @param {{ left: boolean, right: boolean, focus: boolean }} state
 */
function scene(state) {
  const both = state.left && state.right;
  const LEFT_X = 152, RIGHT_X = 240;
  let s = "";
  s += background();
  s += stringLights();
  s += windowView();
  s += sign();
  s += wallLamps();
  s += plannerBoard();
  s += bookshelf();
  s += recordCorner();
  s += floorLamps();
  s += rug();
  s += desk(110, 82, "left");
  s += desk(200, 82, "right");
  s += sharedTomato(both && state.focus);
  // 玩偶坐在椅子上：先画玩偶，再画椅背把下半身挡住
  if (state.left) s += pinkDoll(LEFT_X); else s += emptySeatHint(LEFT_X);
  if (state.right) s += whiteDoll(RIGHT_X); else s += emptySeatHint(RIGHT_X);
  s += chair(LEFT_X, C.cushionL);
  s += chair(RIGHT_X, C.cushionR);
  s += plaid(LEFT_X - 26, 172, C.plaid1, C.plaid2);
  s += plaid(RIGHT_X + 10, 172, C.plaidB1, C.plaidB2);
  s += vignette();
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">${s}</svg>`;
}

module.exports = { scene, W, H };
