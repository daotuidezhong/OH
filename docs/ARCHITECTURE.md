# 草莓打卡屋项目架构

> 文档基线：2026-08-10
> 用途：记录当前真实架构，并作为后续问题批注与修改入口。  
> 原则：先在“待修改清单”写清问题，再按模块编号定位代码；代码修改完成后同步更新本文档。

## 1. 架构总览

项目共用一套 React 游戏界面，同时输出网页版、Windows 和 macOS 桌面版。

```mermaid
flowchart LR
    UI["GAME-UI：游戏界面"] --> RULES["GAME-RULES：游戏规则"]
    UI --> WEBAPI["WEB-API：打卡接口"]
    WEBAPI --> DB["DATA-DB：Sites D1 / R2"]
    DESKTOP["DESKTOP：Electron 外壳"] --> UI
    UI --> LOCAL["DATA-LOCAL：浏览器本地存储"]
    WEB["WEB：vinext / Cloudflare Worker"] --> UI
```

## 2. 目录结构

```text
project_009_草莓打卡屋/
├─ app/
│  ├─ api/checkins/route.ts   # 网页版打卡 API
│  ├─ api/journal-photos/     # 网页版日记照片 API
│  ├─ game/                   # 无界面的游戏规则
│  │  ├─ calories.ts          # 热量估算
│  │  ├─ cat-actions.ts       # 猫咪状态与动画序列
│  │  ├─ cocktails.ts         # 调酒配料、价格、配方与评分规则
│  │  ├─ furniture.ts         # 家具落点与移动边界
│  │  ├─ farm.ts              # 作物、种子与真实时间生长规则
│  │  ├─ scene.ts             # 室内外边界、障碍与绕行路径
│  │  ├─ pet-stats.ts         # 活力、困倦、睡眠规则
│  │  ├─ time-period.ts       # 早晨 / 白天 / 傍晚 / 夜晚
│  │  └─ weather.ts           # 天气映射与房间背景选择
│  ├─ globals.css             # 全部网页与游戏样式
│  ├─ layout.tsx              # 页面元信息与根布局
│  └─ page.tsx                # 游戏界面、交互和状态协调
├─ db/                        # D1 访问与表结构
├─ desktop/                   # 桌面版 React 构建入口
├─ electron/                  # Windows / macOS 窗口、更新、存档和安全桥接
├─ drizzle/                   # 数据库迁移记录
├─ public/game/               # 房间、猫咪、家具等游戏素材
├─ tests/                     # 构建后回归检查
├─ worker/                    # Cloudflare Worker 入口
├─ docs/                      # 架构与设计文档
├─ .openai/hosting.json       # Sites 资源声明
├─ package.json               # 命令、依赖和桌面打包配置
└─ vite.config.ts             # 网页版构建配置
```

构建产物位于 `dist/`、`desktop-dist/`、`outputs/`，不属于源代码。

## 3. 模块索引

后续批注问题时优先引用下表中的稳定编号。

| 编号 | 模块 | 主要职责 | 关键文件 |
|---|---|---|---|
| `GAME-UI` | 游戏界面 | 页面状态、弹层、打卡、移动、购买、调酒、喂食、睡眠、桌面更新提示 | `app/page.tsx`, `app/globals.css` |
| `GAME-RULES` | 游戏规则 | 纯计算规则和动画资源映射，不直接操作页面 | `app/game/` |
| `WEB-API` | 网页接口 | 校验打卡与照片请求，读写网页版历史记录和照片 | `app/api/checkins/route.ts`, `app/api/journal-photos/route.ts` |
| `DATA-DB` | 云端数据 | D1 保存记录与照片元数据，R2 保存照片文件 | `db/`, `drizzle/` |
| `DATA-LOCAL` | 本地数据 | 保存设备编号、游戏状态、桌面版历史记录和内部日记照片，支持跨平台完整备份 | `app/page.tsx`, `electron/storage.cjs` |
| `WEB` | 网页运行层 | vinext 构建、Worker 运行、Sites 资源绑定 | `vite.config.ts`, `worker/index.ts`, `.openai/hosting.json` |
| `DESKTOP` | Windows / macOS 运行层 | 复用游戏界面、创建窗口、本地协议、存档迁移、应用更新；打开先是密码页（`desktop/lock.html`），没输对之前主进程不给任何小屋页面，`electron/lock.cjs` 只存加盐的校验值，不写密码原文 | `desktop/`, `electron/`, `.github/workflows/macos-build.yml` |
| `THEATER` | 放映室 | 房间小电视入口；像素小影院场景（参考图一比一还原，固定双人座位、气泡聊天、牵手），B站画面嵌在银幕里；注入固定版本 VideoTogether 两人同步；6 位放映厅码配对；`--theater-test` 单机 A/B 测试 | `app/theater/`, `desktop/theater.tsx`, `electron/theater.cjs`, `electron/theater-bridge.js`, `electron/theater-rules.cjs`, `electron/vendor/videotogether/`, `build/art/theater-ref/` |
| `STUDY` | 自习室 | 主屋右墙书架入口；参考图切出的雪夜自习室（窗外飘雪，只落在玻璃上），两张书桌、固定座位（创建者右、加入者左），进门玩偶自动入座；窗外是小屋同一片雪林、天色随北京时间渐变；计划板（我的 / TA 的，左右滑动翻页）和黑胶唱片机搬到这里；窗台橙子钟打开橙子专注钟，两人一起专注（开始、暂停、重置、跳过休息互相同步，专注时不能递纸条）；黑胶唱片一起听（播放、暂停、换歌和进度同步；桌面版本地歌曲经 `electron/media-range.cjs` 按 Range 返回以便拖进度）；开始专注时桌面窗口自动最小化、留橙子小窗，休息或暂停时恢复（可在橙子钟窗口关掉）；气泡聊天与纸条本；复用放映厅的 VideoTogether 桥接，在隐藏、静音的视图里加入独立的 `OH-STUDY-码` 房间，分块发送两周计划；默认沿用放映厅的配对码；网页版只能一个人自习 | `app/study/`, `electron/study.cjs`, `electron/media-range.cjs`, `public/study/`, `build/art/study-ref/` |
| `SNOWGLOBE` | 圣诞水晶球 | 主屋电视顶上的水晶球入口；同源 iframe 打开 3D 页面 `/snowglobe/index.html`（源码在 `snowglobe/`，`cd snowglobe && node build.mjs` 打包）。球里能走进餐桌区、能坐沙发和餐椅；书架右边的拱门通厨房（外壳 `kitout.js`，房间和灯 `kitchen.js`，橱柜电器 `kitfit.js`，厨具 `kitware.js`）：厨房是单独一个场景，只在门洞或厨房窗看得见时才画，铜器和釉砖的反光是开场时在屋子正中现拍的，要拿起来的厨具各自成组放在 `KO`；做菜（食材模型和切面花纹 `foodfit.js`，冰箱、小碗、沥水篮和水 `cookfit.js`，步骤 `cook.js`）分拿菜洗菜、打蛋、切菜三条线，每条线只有一个数（做到第几秒），所有东西的位置都由它算出来，跟着位置一起发给对方的是 `c: [第几轮, 拿洗线, 打蛋线, 切菜线, 正在做哪条, 刀在哪, 选菜校验]`；选了哪些菜、每一刀切在哪只在变了的时候用 `cook` 消息补发，两边按同样的顺序切同样的几何，切出来的块就一样。备好料就能上灶（锅铲调料的模型和火、油、汤、热气 `fryfit.js`，过程 `fry.js`）：做过的每件事记成一张单子接在 `cook` 消息的竖线后面（一个字母说做什么，三个字说灶台时钟的第几个 1/20 秒），`c` 再带上灶台时钟；火候、熟度、出汁、上色都由单子和时钟按固定步长算，两边一样，每块菜怎么滚则各算各的。翻炒只用 E：按一下记一个 `j`，按住记 `h`、松开记 `i`，第几铲决定从哪边翻（正面、左、右、对面、沿锅边刮，`fyNew`），那边没菜就换到有菜的一边；菜停稳就睡着不再算，不会抖。油先积在锅底，铲过的地方才挂上油膜（64×64 的一张图，`fyDab`／`fySmear`）。调料按 Q 转到搁板前直接点瓶子，名字小签是 `#fytg`。炒的时候不提示熟没熟，出锅后 `fyJudge` 按熟度 45、味道 32、均匀 13、火候 10 打分。灶台时钟只在有人站在灶前时走，走开不会糊。食材下锅后每块的位置写进一张小图，由显卡去摆。冰箱有什么由 OH 说了算：`page.tsx` 把地里收的（`produce`）和商店买的（`groceries`）合成一份用 `pantry` 发进来，拿走和放回再用 `take`、`put` 发出去扣加，食材、菜谱和这些规则都在 `app/game/pantry.ts`。冰箱一共放 60 份（`FRIDGE_ROOM`），满了商店不卖、地里的先不收；地里能种的商店也卖，但比种子贵。调料一瓶能用几次、多少草莓也在 `pantry.ts`，余量存在存档的 `seasonings`，跟着 `pantry` 发进来，每放一次球里发一条 `season` 扣一次，瓶子里的液面跟着降，空了就不能放。垃圾桶、丢东西和留菜在 `bin.js`：备菜时丢的记在 `cook` 消息的 `~` 后面，灶上丢的是单子里的 `4`–`9`、`f`；收拾时盘里的菜留在灶边或小餐车（最多三盘），摆在哪用 `dish` 消息发，附着做法，晚来的人照做法重做出同一盘。水晶球关 4 分钟会卸掉，再打开时 `useGlobeDiary.ts` 把做到一半的菜和留着的菜还回去（`back`），退出 OH 就没了。冰箱里每样菜怎么垒在开场时用高度图算好，剩几份画几份，拿的时候从最上面拿。在着色器里才成形的网格（水、蛋液、食材）要标 `userData.keep`，不参加减面；球里只有画面和操作：登录状态、歌单、搜歌、播放都由 `SnowGlobe.tsx` 用 postMessage 转给主页面，和自习室共用同一份网易云登录与同一个黑胶播放器。功放上的旋钮（`vol.js`）就是自习室的唱片音量：转的时候只改播放器，松手才存。壁炉火声（`fire.js`）按距离变响，跟着“小屋音效”开关。书架上的日记本（`diary.js`）只管书和写字；存档、加密、同步在 `useGlobeDiary.ts` 和 `app/study/diary.ts`：每个配对码一本，存在 `berry-globe-diary`，走自习室同一套通道但另开 `OH-BOOK-` 房间（球里写日记时，TA 那边不会以为你在自习室）；每台电脑一支“笔”，只往自己的记录后面添，缺的按编号补；正文用 ECDH 临时换的钥匙加密，中转服务器只看到密文。书的样子参考电影里里德尔的日记。最后一张永远是空白页（`magic.js`），左右两页拼成一张大纸：手写或打字，字留在纸上，等 TA 翻开书、停留够看完的时间（窗口没焦点不计时），记一条 `read`，两边的字才一起化成烟（显卡上每秒 60 步的小气流模拟，只在散的时候算）；没配对时停笔 2.8 秒就散。写过的都在前面的旧页。字照电影那样浮出来：先是断续的淡褐细线，再变粗变黑（每个字各有显现的时刻，由着色器算）。中文用志莽行书（`build.mjs` 从 `@fontsource/zhi-mang-xing` 按片嵌进页面，用到才解），缺的字退回楷体。日记翻开后屋子只画一次、之后每帧只画书（`scene.js` 的 `frz`），书页分几帧搬进显存。衣帽架上的睡衣是实时布料（`cloth.js`），人碰到才算，停稳就不算。两个人都进了球里时能看到彼此（`mate.js`）：位置走日记本那条加密的线（`at` 帧，走动时约每 0.2 秒一条，只认最新的），对方用玩偶站在 TA 的位置上——生成同步码的是蓝耳机小熊，输入同步码的是粉色垂耳兔，自己的视角不变。玩偶比人宽，只走 `palmap.js` 里全身都不碰东西的地方（屋里、院子各一张，挪动家具后用 `snowglobe/tools/palmap.mjs` 重算），隔着窄口过不去就隐去再出现；过门自己开门，近了会抬头看你。木马、跳舞、摸猫、抱抱、雪球在 `play.js`：木马是单独的一组，按摇板的弧线在地板上滚；跳舞有屋里、院门前两块舞池，镜头退到一旁，两个人在同一块就一起跳；四支舞用数字键 1 到 4 选（兔子舞、科目三、小鸡舞、华尔兹，编在 `DANCES`，不放配乐），一起跳时谁换舞对方就跟着换；骑木马时眼睛钉在马背上、跟着一起摇；雪球砸开的雪停 5 秒、再用 3 秒化掉，砸在门上的跟着门板转；摸猫时的喵声就是自习室“拍一拍”那段录音（`build.mjs` 嵌进页面）；雪球砸到的地方照着开场记下的真实表面贴一片碎雪，停 5 秒、再用 3 秒化掉；在做什么、扔到第几个雪球作为 `e`、`n` 跟着位置一起发，旧版本会忽略。清晰度（`clear.js`）默认按帧数自动调，自己选了就固定用那一档，记在本机。两个人同时写字时，`magic.js` 的 `mApart` 按笔画占的地方检查，压到了就把 TA 的那句挪开。一起听也走这条线（`app/study/listen.ts`、`useGlobeListen.ts`）：一个人换唱片，对方的唱片机跟着换；网易云的歌沿用自习室的信号和对表，小屋自带的老唱片只报第几首、放到哪；两个人几乎同时换时后换的算，真撞上听生成同步码的一边。改完源码要重新打包，把 `public/snowglobe/index.html` 一起提交：发布流程直接用这一份。渲染提速都不动画质，集中在 `fast.js`（噪声开场烘成 128³ 表再查、影子取样改写、多重采样每帧只合并一次）和 `scene.js`（月光影子只重画会动的那一小块、桌面倒影只画看得见的部分、屋里先铺一遍深度、泛光并进调色）；着色器里改 `nn()`、影子或玻璃时，新旧写法要冻住同一帧逐像素比过。 | `app/game/SnowGlobe.tsx`, `app/game/useGlobeDiary.ts`, `app/game/useGlobeListen.ts`, `app/study/diary.ts`, `app/study/listen.ts`, `snowglobe/src/` |
| `ASSETS` | 游戏素材 | 房间、猫咪动画、家具、食品、鼠标指针 | `public/game/` |
| `TEST` | 回归检查 | 构建产物、规则、资源与关键页面结构检查 | `tests/rendered-html.test.mjs` |
| `DOCS` | 项目文档 | 架构基线、问题清单、设计验收记录 | `docs/` |

## 4. 关键数据流

### 4.1 打卡

```mermaid
sequenceDiagram
    participant U as 用户
    participant P as GAME-UI
    participant A as WEB-API
    participant D as D1 / 本机存储
    U->>P: 填写运动和时长
    P->>P: GAME-RULES 估算热量
    alt 网页版
        P->>A: POST /api/checkins
        A->>D: 保存到 D1
        D-->>P: 返回打卡记录
    else Windows / macOS 版
        P->>D: 保存到 localStorage
    end
    P-->>U: 更新连续天数、莓果和历史
```

### 4.2 宠物状态

`GAME-UI` 定时读取真实经过时间，调用 `app/game/pet-stats.ts` 计算活力与困倦，再由 `app/game/cat-actions.ts` 选择动画状态。睡眠状态优先于移动和普通待机动画。

### 4.3 商店与调酒

`app/game/cocktails.ts` 集中定义 16 种配料、草莓价格、包装容量、10 张配方、容差和评分规则。`GAME-UI` 复用原有商店、草莓和本地存档：购买时一次性扣除草莓并增加库存；确认出杯后才一次性扣除实际配料，冰块不限量；关闭吧台或制作失败不会发生重复扣除。已解锁配方和最佳品质随 `berry-workout-game` 一起保存。

### 4.4 天气与房间

`GAME-UI` 获取佛山天气；`app/game/weather.ts` 把天气数据映射为晴、多云、雨或雷暴，再结合 `app/game/time-period.ts` 选择房间素材。天气接口失败时保留当前场景并显示同步失败信息。

### 4.5 橙子专注钟

`app/game/pomodoro.ts` 集中定义 25 分钟专注、5 分钟休息、每次 5 颗草莓奖励，以及开始、暂停、恢复和跨后台结算规则。计时使用绝对结束时间，不依赖前台逐秒累减；状态随 `berry-workout-game` 保存。网页版通过系统通知提示，Windows / macOS 版由 Electron 主进程调度本地通知，窗口最小化后仍会继续计时。

### 4.6 日程本

迷你周计划板已从主屋搬进自习室（`app/study/StudyPlannerBoard.tsx`，原 `PlannerWall.tsx` 删除），点开是周日程本（`PlannerOverlay.tsx`）。`app/game/planner/planner.ts` 集中定义数据与规则：每天分上午、下午、晚上三栏；课程按星期、上下课时间、第几周到第几周和单双周重复，教学周统一按周一到周日计算；课程下课后自动从日程中粉碎，单次调课或停课记为课程例外，不改动课程本身。任务只出现一次，拖进碎纸机删除、拖进完成文件夹算完成，每项最多奖励一次 3 颗草莓、每天最多 5 项。任务可以关联橙子专注钟，专注完成的轮数记在任务上。数据单独保存在 `berry-planner`，随桌面存档和 `.ohbackup` 迁移；提醒在开始前 10 分钟发出，桌面版由 Electron 主进程调度。旧版照片板的 `berry-photo-board` 和桌面照片目录会在启动时清除，旧备份导入时也会忽略照片板内容。

首页迷你计划板使用中文星期“一、二、三、四、五、六、日”，不以月内日期作为星期标题。日程本在同一天、同一时段内按原卡片颜色分组，多项同色安排折叠为带色标、数量与摘要的组卡；点开仍是各自的原卡片，单项直接操作不变。每格最多显示 3 组，多余内容通过“查看全部”展开；不改变存档结构或放大日历，沿用木框、奶油纸张与六种原配色。

截图导入课表（`TimetableImport.tsx`）调用 OH 的共用 `/api/timetable-recognition`；桌面版通过现有公开 Sites 地址请求，网页通过同源接口请求。`worker/timetable-recognition.ts` 读取服务端 `DEEPSEEK_API_KEY`，固定使用 `deepseek-flash` 图片输入和 JSON 输出，仅返回校验后的课程，不保存截图。`timetable_usage` 使用 D1 原子 UPSERT 执行每日全局及 IP 配额；默认共用 200 次、单 IP 20 次，IP 按日做 HMAC 后保存。提示词、拆分周次、去重和生成课程集中在 `timetable-import.ts`，识别结果必须经过确认表才会写入。共用 Key 不进入客户端、`berry-*` 存档或备份；旧版玩家自存 Key 的文件保留兼容，不再用于新导入流程。

## 5. 网页版与桌面版差异

| 能力 | 网页版 | Windows / macOS 版 |
|---|---|---|
| 游戏界面 | 共用 `app/page.tsx` | 共用 `app/page.tsx` |
| 游戏状态 | 浏览器 `localStorage` | 本机 `localStorage` |
| 打卡历史 | Sites D1；照片存入 Sites R2 | 本机数据文件；照片存入应用内部目录 |
| 跨电脑迁移 | 暂不支持 | `.ohbackup` 完整导出 / 导入（含日记照片），导入前保留旧存档 |
| 天气 | 浏览器直接请求天气服务 | 同网页版 |
| 更新 | 随网站发布更新 | `electron-updater` 检查 GitHub Releases |
| 运行入口 | `worker/index.ts` | `electron/main.cjs` |

## 6. 修改边界

- 改数值规则、状态映射或动画序列：优先修改 `app/game/`，并补充或调整 `tests/rendered-html.test.mjs`。
- 改页面布局、弹层或操作流程：修改 `app/page.tsx` 和 `app/globals.css`。
- 改网页版记录格式：同时检查 `app/api/checkins/route.ts`、`db/` 与迁移文件。
- 改桌面窗口、安装包或自动更新：修改 `electron/`、`desktop/` 与 `package.json`。
- 改素材：替换 `public/game/` 文件，并确认代码中的文件名和动画帧顺序。
- 不直接编辑 `dist/`、`desktop-dist/`、`outputs/`；这些目录由构建命令生成。

## 7. 当前架构注意点

| 编号 | 现状 | 修改时注意 |
|---|---|---|
| `NOTE-001` | `app/page.tsx` 是主要交互协调器，内容较多 | 只有出现明确、可独立维护的界面边界时再拆组件，避免为拆分而拆分 |
| `NOTE-002` | 网页版和桌面版在同一页面中按运行环境选择存储方式 | 修改打卡或心情保存时必须同时验证两个分支 |
| `NOTE-003` | `globals.css` 为单一全局样式文件 | 修改选择器前先搜索对应 JSX 类名，避免影响多个弹层或动画 |
| `NOTE-004` | 数据库代码同时保留迁移文件与运行时建表保护 | 改表结构时两处必须保持一致 |

## 8. 待修改清单

直接在表中新增一行即可。问题描述尽量写“现在怎样、希望怎样”，无需先给技术方案。

| 问题编号 | 模块编号 | 状态 | 现在的问题 | 希望的结果 | 补充说明 |
|---|---|---|---|---|---|
| `ISSUE-001` | `GAME-UI` | 已完成 | 手账在翻回内容较多的前一页时尺寸会变大 | 每一页保持相同尺寸 | 固定桌面端纸张与心情输入区高度，移动端仍按内容展开 |
| `ISSUE-002` | `DESKTOP` | 已完成 | 安装包使用默认程序图标 | 桌面快捷方式显示无面部的可爱像素草莓 | 新增透明 PNG 与多尺寸 ICO，并配置为 Windows 图标 |
| `ISSUE-003` | `DESKTOP`, `DATA-DB` | 已取消 | 下载者记录仅在各自电脑本地保存 | 去除下载者记录备份与屋主汇总页 | Windows 版不再向 Sites D1 上传记录，已有云端数据不自动删除 |
| `ISSUE-004` | `GAME-UI` | 已完成 | 更新说明隐藏在手账页面 | 更新完成后的首次启动直接弹窗显示累计版本号与分条内容 | 使用本地已读版本号确保每个版本只弹出一次；最新版内置历次更新内容，跨版本升级不会遗漏 |
| `ISSUE-005` | `GAME-UI`, `GAME-RULES`, `DESKTOP`, `DATA-DB` | 已完成 | 2026-10-08 检查确认 10 项存档、日期、历史、照片、睡眠和寻路缺陷 | 按检查报告修复并增加行为回归验证 | 原报告 `code-interaction-review-20261008.md`；修复验证见 `next-update-review-20261014.md` |
| `ISSUE-006` | `GAME-UI`, `GAME-RULES`, `ASSETS` | 已完成 | 猫咪被家具错误遮挡，缺少与原始体型和逐帧节奏一致的完整投喂动作 | 动态层级、等比缩小地毯、默认空碗、独立投喂状态机与三猫逐帧动作 | 见 `next-update-review-20261014.md` |
| `ISSUE-007` | `GAME-UI`, `GAME-RULES`, `DESKTOP` | 已完成 | 日程本开学前仍显示课程、手机空状态横向溢出，发布流程尚未监听日程分支 | 修复学期边界与窄屏显示，统一 v0.9.12 并在公开前校验全部远端附件 | 107 项测试及桌面/手机交互检查通过；见 `next-update-review-20261104.md` |

状态统一使用：`待填写`、`待确认`、`处理中`、`已完成`、`暂不处理`。

### 详细批注模板

需要截图、复现步骤或多条要求时，在表格下追加：

```md
### ISSUE-002：问题标题

- 模块编号：GAME-UI
- 状态：待确认
- 复现步骤：
  1. 
  2. 
- 现在的问题：
- 希望的结果：
- 不要改动：
- 参考图片或文件：
```

## 9. 修改完成记录

| 日期 | 问题编号 | 修改摘要 | 涉及模块 | 验证结果 |
|---|---|---|---|---|
| 2026-08-08 | `ARCH-BASELINE` | 将游戏规则集中到 `app/game/`，文档集中到 `docs/`，建立架构基线与批注入口 | `GAME-RULES`, `DOCS` | 网页构建通过，15 项回归检查通过 |
| 2026-08-09 | `ISSUE-001`, `ISSUE-002` | 固定手账翻页尺寸，并为 Windows 安装包加入无面部像素草莓图标 | `GAME-UI`, `DESKTOP`, `ASSETS` | 网页构建与 15 项回归检查通过；Windows 安装包构建通过并确认图标已嵌入 |
| 2026-08-10 | `YARD-FARM` | 新增双向院门、四天气四时段院子、10 件家具和 12 格真实时间种植循环；旧存档自动迁移到 v3 | `GAME-UI`, `GAME-RULES`, `DATA-LOCAL`, `ASSETS` | 网页、规则、资源与桌面渲染构建验收 |
| 2026-08-18 | `COCKTAIL-BAR` | 新增商店调酒配料、吧台调酒流程、10 张配方图鉴和库存存档迁移 | `GAME-UI`, `GAME-RULES`, `DATA-LOCAL`, `ASSETS`, `TEST` | 网页构建与 40 项回归检查通过；桌面和移动端交互验收通过 |
| 2026-08-25 | `POMODORO` | 新增 25+5 橙子专注钟、每循环 5 草莓奖励、累计记忆、完成动画和网页／Windows 后台提醒 | `GAME-UI`, `GAME-RULES`, `DATA-LOCAL`, `DESKTOP`, `TEST` | 网页构建与自动回归检查通过；桌面通知桥接已覆盖 |
| 2026-08-26 | `JOURNAL-PHOTO` | 日记支持导入一张内部照片，最长边 1600 像素等比例处理，并随完整备份跨平台迁移 | `GAME-UI`, `DATA-LOCAL`, `DESKTOP`, `TEST` | 43 项回归检查通过；Windows、Apple 芯片和 Intel Mac 安装包构建成功 |
| 2026-08-26 | `JOURNAL-PHOTO-WEB` | 网页版新增照片内部存储、上传后与历史记录大图预览，并加强备份完整性与导入失败回滚 | `GAME-UI`, `WEB-API`, `DATA-DB`, `DATA-LOCAL`, `TEST` | 网页构建、43 项回归检查和跨平台备份测试通过 |
| 2026-11-04 | `PLANNER` | 照片板替换为墙上迷你周计划板与周日程本：三栏时段、课程周次与单双周、拖动调整、碎纸机删除、完成文件夹与彩带、专注钟联动和课前提醒 | `GAME-UI`, `GAME-RULES`, `DATA-LOCAL`, `DESKTOP`, `TEST` | 网页构建、类型检查与全部自动测试通过；网页版拖动、粉碎、完成和周次设置实测通过 |

### 院子与种植状态

室内和院子共用页面中的天气、时间与宠物状态。场景、种子库存和 12 格农田保存在 `berry-workout-game`；作物阶段由 `wateredAt` 与当前时间推导，关闭游戏期间也会继续生长。雨或雷雨只为尚未浇水的作物写入一次浇水时间。
