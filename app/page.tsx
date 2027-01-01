"use client";

import { useCallback, useEffect, useMemo, useEffectEvent, useRef, useState, type CSSProperties } from "react";
import PomodoroMiniWindow, { type PomodoroMiniSnapshot } from "./pomodoro-mini-window";
import VinylDeck from "./game/VinylDeck";
import NowPlaying from "./game/NowPlaying";
import { getFurnitureTarget, type Point } from "./game/furniture";
import { getFoshanTimePeriod, type TimePeriod } from "./game/time-period";
import { getWeatherKind, type WeatherKind } from "./game/weather";
import { TreeSparkles, type TreeSparklesHandle } from "./game/TreeSparkles";
import { CHRISTMAS_FURNITURE_ASSETS, CHRISTMAS_GARLAND_BULBS, CHRISTMAS_MUSIC, CHRISTMAS_TREE_BOX, CHRISTMAS_TREE_OUTLINE, isInsideTree, YARD_GARLAND_BULBS, CHRISTMAS_ROOM_FALLBACK, christmasFoods, getChristmasSceneAsset, type ChristmasFoodId } from "./game/christmas";
import FarmPlots, { CropIcon, PLOT_POSITIONS, type PlotEffect } from "./game/FarmPlots";
import { FARM_FOODS, FRIDGE_ROOM, fridgeCount, fridgeRoom, groceryItems, INITIAL_GROCERIES, INITIAL_SEASONINGS, pantryStock, putInPantry, readSeasonings, SEASONING_BOTTLES, seasoningBottles, seasoningItems, shopFoods, takeFromPantry, whyNotFood, whyNotSeasoning, type FoodId as PantryId, type GroceryInventory, type SeasoningId, type SeasoningInventory, type ShopFood } from "./game/pantry";
import { cropItems, EMPTY_FARM, formatCookingTime, formatGrowTime, formatRemaining, getCookingProgress, getCropStage, INITIAL_PRODUCE, INITIAL_SEEDS, waterUnwateredPlots, type CropId, type CropPlotState, type ProduceInventory, type SeedInventory } from "./game/farm";
import { clampFurniturePosition, clampToScene, furnitureFootprintAt, getWalkPath, ROOM_FIXED_OBSTACLES, YARD_OBSTACLES, type FurnitureFootprint, type Rect, type SceneId } from "./game/scene";
import {
  CAT_ANIMATION_TICK_MS,
  CAT_PET_FRAMES,
  CAT_PET_SLEEP_FRAMES,
  CAT_STATUS_ANIMATIONS,
  getCatStatLevel,
  getCatStatus,
  getCatStatusTransition,
  type CatAnimationFrame,
  type CatPose,
  type CatStatusId,
} from "./game/cat-actions";
import { canPetMove, decayPetStatsByTime, formatSleepRemaining, getSleepRemainingMs, PET_STAT_DECAY_MS, settlePetSleep, SLEEP_DURATION_MS } from "./game/pet-stats";
import { getJournalReward } from "./game/journal-reward";
import { getJournalStreak, localDate } from "./game/journal";
import { canPlayTrack, fetchPlaylist, isPlayMode, isRemotePlaybackUrl, nextPlayMode, pickNextIndex, type NeteaseAccount, type PlayMode, type Playlist, type PlaylistTrack } from "./game/music";
import NeteaseShelf from "./game/NeteaseShelf";
import SnowGlobe, { useSnowGlobeAvailable } from "./game/SnowGlobe";
import { getWalkDirection, WALK_DIRECTION_ROW, WALK_REST_FRAME, type WalkDirection } from "./game/movement-direction";
import { advanceFeeding, beginFeeding, DEFAULT_BOWL_POSITION, EMPTY_FEEDING, findBowlPlacement, normalizeBowlPosition } from "./game/feeding";
import { EatingSprite, FoodBowl } from "./game/FeedingSprites";
import { getFeedingDockOffset } from "./game/feeding-pose";
import { furnitureCollision, useRoomDepth } from "./game/room-depth";
import { launchRewardFlight } from "./game/reward-flight";
import { planWalk, sampleWalk } from "./game/walk-motion";
import { catFootprint, pickStrollPath, planStroll, STROLL_SETTLE_TICKS } from "./game/cat-stroll";
import { playSound, setSoundEnabled } from "./game/sound";
import { BACKGROUND_MUSIC_VOLUME, parseSavedLevel, POMODORO_CHIME_VOLUME, toPlaybackVolume } from "./game/volume";
import OrangeClock from "./game/OrangeClock";
import PixelIcon, { type PixelIconName } from "./game/PixelIcon";
import StudyRoom, { type MusicLink, type MusicNow, type MusicTiming, type PomodoroLink, type StudyBridge } from "./study/StudyRoom";
import { adoptPomodoroSignal, createMusicSync, needsMusicSeek, type MusicSignal, type PomodoroSignal, type PomodoroSignalType } from "./study/protocol";
import PlannerOverlay from "./game/planner/PlannerOverlay";
import { completeTask, INITIAL_PLANNER, normalizePlanner, PLANNER_STORAGE_KEY, upcomingReminders, type PlannerState } from "./game/planner/planner";
import {
  formatPomodoroTime,
  getPomodoroRemaining,
  INITIAL_POMODORO,
  normalizePomodoro,
  orchardCat,
  pausePomodoro,
  POMODORO_BREAK_MS,
  POMODORO_FOCUS_MS,
  POMODORO_REWARD,
  resetPomodoro,
  rollPomodoroDay,
  settlePomodoro,
  harvestOrange,
  skipPomodoroBreak,
  startPomodoro,
  type PomodoroPhase,
  type PomodoroState,
} from "./game/pomodoro";
import { cupLabel, drinkJuice, JUICE_CUP_ML, JUICE_PER_ORANGE_ML, juiceEffect, maxSqueezable, ORANGES_PER_CUP, squeezeOranges } from "./game/juice";
import JuiceStation, { juiceMotionMs } from "./game/JuiceStation";
import {
  COCKTAIL_METHOD_LABELS,
  INGREDIENT_CATEGORY_LABELS,
  INITIAL_INGREDIENT_INVENTORY,
  cocktailRecipes,
  createInitialCocktailCollection,
  evaluateCocktail,
  formatIngredientAmount,
  getIceDisplacement,
  getIngredient,
  getIngredientStock,
  getLiquidTotal,
  getOccupiedVolume,
  ICE_DISPLACEMENT_ML,
  ingredientItems,
  mixIngredientColors,
  type CocktailCollection,
  type CocktailId,
  type CocktailMethod,
  type CocktailResult,
  type IngredientCategory,
  type IngredientId,
  type IngredientInventory,
  type MixAmounts,
  type StockedIngredientId,
} from "./game/cocktails";

type PetId = "mitao" | "doubao" | "xueqiu";
type OverlayId = "quest" | "history" | "bag" | "pets" | "shop" | "kitchen" | "music" | "bar" | "recipe-book" | "pomodoro" | "data" | null;
type ShopCategory = "food" | "groceries" | "seasonings" | "furniture" | "ingredients";
type IngredientFilter = "all" | IngredientCategory;
type JournalCategory = "运动" | "学习" | "工作" | "饮食" | "睡眠" | "其他";
type JournalPhoto = { fileName?: string; key?: string; width: number; height: number };
type CheckinRecord = { id: number; date: string; content: string; category: JournalCategory; rating: number | null; reward: number | null; createdAt: string; photo?: JournalPhoto | null };
type HistoryBatch = { records: CheckinRecord[]; total: number; totalDays: number; nextCursor: string | null };
type DesktopUpdate = { phase: "available" | "downloading" | "downloaded" | "error"; name?: string; notes?: string; percent?: number; message?: string };
type BackupActionResult = { status: "exported" | "imported" | "cancelled" | "error"; message?: string; importedKeys?: number };
type PhotoActionResult = { status: "selected" | "cancelled" | "error"; message?: string; photo?: JournalPhoto };
type PlannerReminder = { key: string; at: number; title: string; body: string };
type StoreFoodId = ChristmasFoodId | "driedFish" | "chickenCan" | "salmonMousse" | "tunaRice" | "chickenCubes" | "catnipBiscuits";
type CookedFoodId = "strawberryPuree" | "carrotSoup" | "tomatoSoup" | "catnipCookies" | "sunflowerRice" | "pumpkinPuree";
type FoodId = StoreFoodId | CookedFoodId;
type CocktailInventory = Record<CocktailId, number>;
type PetStats = { energy: number; sleepiness: number; statsUpdatedAt: number };
type PetSleep = { endsAt: number | null; rest: number; furnitureId: string | null };
type GameState = {
  gameSchemaVersion: 10;
  statModelVersion: 2;
  berries: number;
  streak: number;
  lastCheckin: string | null;
  lastActivity: string | null;
  pet: PetId;
  adoptedPets: PetId[];
  petNames: Record<PetId, string>;
  petStats: Record<PetId, PetStats>;
  purchased: string[];
  inventory: Record<FoodId, number>;
  ingredientInventory: IngredientInventory;
  cocktailCollection: CocktailCollection;
  cocktailInventory: CocktailInventory;
  energy: number;
  sleepiness: number;
  statsUpdatedAt: number;
  catPosition: Point;
  petPositions: Record<PetId, Point>;
  petSleep: Record<PetId, PetSleep>;
  catFurniture: string | null;
  sleepEndsAt: number | null;
  sleepRest: number;
  furniturePositions: Record<string, Point>;
  bowlPosition: Point;
  scene: SceneId;
  farmPlots: CropPlotState[];
  seeds: SeedInventory;
  produce: ProduceInventory;
  /** 商店里买的鸡蛋、豆腐、肉……和地里收的一起放在冰箱 */
  groceries: GroceryInventory;
  seasonings: SeasoningInventory;
  cooking: { dishId: CookedFoodId; startedAt: number; endsAt: number } | null;
  pomodoro: PomodoroState;
};

const FOCUS_MINIMIZE_KEY = "oh-focus-minimize";
const PLAY_MODE_KEY = "oh-play-mode";
const MUSIC_VOLUME_KEY = "oh-music-volume";
const SOUND_ENABLED_KEY = "oh-sound-enabled";
const RELEASE_VERSION = "11.33";
// A highlight card crops its picture straight out of the room art: x, y, width, height in room percentages.
type ReleaseHighlight = { title: string; detail: string; crop: readonly [x: number, y: number, width: number, height: number]; art?: string; twinkle?: boolean; sparkle?: boolean; furniture?: string; smooth?: boolean };
type ReleaseNote = { version: string; title?: string; highlights?: readonly ReleaseHighlight[]; items: readonly string[]; more?: readonly string[] };
const RELEASE_ART = "/game/christmas/room-evening.webp";
// 自习室的亮点卡片从自习室画面里截（两只玩偶都在、窗外傍晚雪林，见 build/art/study-ref/release_art.py）
const STUDY_RELEASE_ART = "/study/release.webp";
const RELEASE_NOTES: readonly ReleaseNote[] = [
  { version: "11.33", title: "一起下厨吧", highlights: [
    { title: "水晶球里多了一间厨房", detail: "从客厅的门洞走进去，水槽、案板、灶台、冰箱和调料架都能真的用起来。", crop: [0.1, 0.1, 99.8, 99.8], art: "/game/release-house-kitchen.webp", smooth: true },
    { title: "洗菜、削皮、自己下刀", detail: "土豆要先削皮，大蒜要先拍开，牛肉先吸干血水。切几刀、切多碎，都由你决定。", crop: [0.1, 0.1, 99.8, 99.8], art: "/game/release-house-prep.webp", smooth: true },
    { title: "下锅翻炒，看颜色出锅", detail: "倒油、下菜、调火候，再去架子上挑调料。熟没熟自己看，出锅后会给这盘菜写评语。", crop: [0.1, 0.1, 99.8, 99.8], art: "/game/release-house-fry.webp", smooth: true },
    { title: "端上桌，一起吃", detail: "餐桌换大了，中间添了木转盘。把菜端过来，两个人坐下一口一口夹着吃，吃完再洗盘子。", crop: [0.1, 0.1, 99.8, 99.8], art: "/game/release-house-dine.webp", smooth: true },
    { title: "冰箱会告诉你能做什么", detail: "16 种食材摆得整整齐齐。挑好几样，就能看到能做哪些菜；也可以先选菜谱，一次配齐。", crop: [0.1, 0.1, 99.8, 99.8], art: "/game/release-house-fridge.webp", smooth: true },
    { title: "自己种菜，收进冰箱", detail: "院子里能种 10 种蔬菜，收下来直接进冰箱。肉、豆腐、鸡蛋和调料，用草莓去商店买。", crop: [0.1, 0.1, 99.8, 99.8], art: "/game/release-house-farm.webp", smooth: true },
  ], items: ["水晶球里多了一间厨房：洗菜、备菜、炒菜、装盘都要自己动手，做好了端上桌一起吃。"], more: [
    "TA 在做饭时，你这边能看到每一步动作，也能听到声音。",
    "切菜、翻炒、下锅、洗菜都配了真实录音；做饭时壁炉和唱片会自动轻一点。",
    "没吃完的菜可以留着，不要的可以丢进垃圾桶。",
    "院子新增小葱、小白菜、大蒜、黄瓜、土豆、青椒、茄子；商店新增食材和 11 种调料，用完再补。",
  ] },
  { version: "10.333", title: "更新了水晶球", items: ["更新了水晶球。"] },
  { version: "10.33", title: "更新了水晶球", items: ["更新了水晶球。"] },
  { version: "9.333", title: "更新了水晶球", items: ["更新了水晶球。"] },
  { version: "9.33", title: "更新了水晶球", items: ["更新了水晶球。"] },
  { version: "8.33", title: "更新了水晶球", items: ["更新了水晶球。"] },
  { version: "7.33", title: "更新了水晶球", items: ["更新了水晶球。"] },
  { version: "6.33", title: "小屋有了声音", highlights: [
    { title: "推开门，听见小屋的声音", detail: "进出院子有开门声，浇水能听见水珠洒落，买东西时收银机会“叮”地一响。想安静一会儿，点右上角的小喇叭就能关掉。", crop: [54.7, 4, 39.6, 44] },
    { title: "摸摸小猫，它会蹭蹭你", detail: "点一下小猫，它会眯起眼蹭一蹭，头上冒出小爱心。没被选中的小猫，也会自己在屋里散散步。", crop: [0.1, 0.1, 99.8, 99.8], art: "/game/release-cat-pet.png" },
  ], items: ["点一下小猫，它会眯起眼蹭蹭你，头上冒出像素小爱心。", "没被选中的小猫也会自己在屋里散散步。", "音乐和提示音整体调轻，唱片音量会记住你上次的设置。", "调酒书等处的小字放大，竖屏时可以左右滑动看完整间小屋。", "橙子钟的今日次数会在零点归零，种子仓库可以按 Esc 关闭。"] },
  { version: "5.33", title: "小猫偷橙子更灵巧", highlights: [
    { title: "叼到橙子，先回头看你一眼", detail: "小猫的动作改成像素游戏的节奏：蹲一下再扒上筐沿，咬住时停顿一下，转身后叼着橙子看你，再踮着脚溜走。它停下来看你时，正好点它。", crop: [25, 0.1, 63, 99.8], art: "/game/release-cat-look.png" },
  ], items: ["站起、探身、转身都更利落，不再慢吞吞地匀速转动。", "被吓到时会原地跳起、落地扬起尘土，再一溜烟跑开。", "叼走橙子后的离开速度放缓，仍有十几秒可以把它吓跑、捡回橙子。"] },
  { version: "4.33", title: "果园里的小偷", highlights: [
    { title: "小猫叼着橙子溜走啦", detail: "休息的 5 分钟里，你选中的小猫偶尔会来果园。趁它还没跑远，点一下它，再捡回掉在地上的橙子。", crop: [5, 0.1, 63, 99.8], art: "/game/release-orange-cat.png" },
  ], items: ["每次休息最多来一次，只叼一颗还没收集的橙子。", "小猫会趴在筐沿叼果，也会低头捡地上的橙子。", "橙子被叼走后，筐里剩下的果实会滚落到空位。"] },
  { version: "3.33", title: "微风果园", highlights: [
    { title: "风吹过橙子树", detail: "树梢随风轻摆，阳光在树干上晃动。专注时，枝头的橙花会陆续盛开。", crop: [0.1, 0.1, 99.8, 99.8], art: "/game/release-breeze.png" },
  ], items: ["橙树添了层层枝叶、树皮纹理和随风飘落的叶片。", "摘下熟果时，枝条轻轻弹起，带动附近的叶片一起颤动。", "休息结束后，没摘的橙子仍会自动落下。"] },
  { version: "2.33", title: "橙子钟与一起听", highlights: [
    { title: "忘了摘，橙子也会自己落下", detail: "休息时可以直接点熟果。休息结束或跳过时，没摘的橙子会落进藤筐，下一轮从空树开始。", crop: [0.1, 0.1, 99.8, 99.8], art: "/game/release-orchard.png" },
    { title: "和 TA 一起听，保持原速", detail: "换歌时补偿加载时间，播放时过滤网络抖动，连续确认进度偏差后再校准。", crop: [79, 34, 20, 20.9], art: STUDY_RELEASE_ART },
  ], items: ["去掉橙子和藤筐的虚线框及单独的采摘按钮。", "未采摘的橙子自动落下，筐满后可以到草地上捡。", "一起听不再靠加速或减速追赶进度。"] },
  { version: "1.33", title: "橙子钟里的小果树", highlights: [
    { title: "专注 25 分钟，等一颗橙子成熟", detail: "橙花开了又落，青果慢慢转成橙色。专注结束后点一下熟果，它就会落进藤筐。", crop: [0.1, 0.1, 99.8, 99.8], art: "/game/release-orchard.png" },
    { title: "收好橙子，榨杯果汁", detail: "藤筐能装 4 颗，点筐一起收。落到草地上的橙子可以单独捡起，再到「记录与榨汁」做果汁。", crop: [0.5, 5, 99, 88], art: "/game/release-juice.webp" },
  ], items: ["完成一次专注，树上会成熟一颗橙子，草莓照常到账。", "点熟果采摘，点筐收取，筐满后可在草地上捡起橙子。", "专注记录和鲜榨橙汁站移入「记录与榨汁」，保留透明置顶小窗。"] },
  { version: "0.9.34", title: "橙子钟和鲜榨橙汁", highlights: [
    { title: "专注换橙子，橙子榨橙汁", detail: "每专注一次收获 1 个橙子。6 个榨满一杯，3 个是半杯；喝掉后下一次专注多拿草莓。", crop: [0.5, 5, 99, 88], art: "/game/release-juice.webp" },
  ], items: ["橙子钟换成简约风：一颗橙子、时间和一条进度条，不再用环形计时", "每个橙子榨 50ml，杯子装 300ml；每 50ml 下次专注 🍓+1，满杯再 +2，最多攒 12 颗", "榨汁机会一下一下压橙子，果汁流进杯子慢慢升高，满杯插上吸管", "休息阶段改名为“休息时间”", "老存档按以前完成的专注次数补发橙子", "本版提供 Windows x64 更新"] },
  { version: "0.9.33", title: "播放方式和任务动态", highlights: [
    { title: "TA 做完了什么，你马上知道", detail: "在自习室里完成或删掉任务，TA 那边底部会弹出提示，纸条本里也记一笔。", crop: [28, 34, 26, 27.2], art: STUDY_RELEASE_ART },
  ], items: ["唱片机左下角可以切换顺序播放、列表循环、单曲循环、随机播放，下次打开还记得", "随机播放时点上一首，回到刚才真正放过的那首", "一次删很多任务只提示一条，比如“删掉了「交报告」等 5 个任务”", "本版提供 Windows x64 更新"] },
  { version: "0.9.32", title: "新唱片机", highlights: [
    { title: "唱片机换了新样子", detail: "左边是会跟着封面变色的唱片机，唱针稳稳落在唱片上；右边是网易云和歌单，几千首的歌单也切得很快。", crop: [79, 34, 20, 20.9], art: STUDY_RELEASE_ART },
  ], items: ["主界面左上角显示正在播放的歌，可以暂停、切歌，点一下回到唱片机", "切换歌单快了很多，十分钟内切回来直接出现；点“刷新”重新取当前歌单", "鼠标移到歌上就先准备好，点下去响得更快；上一首也提前准备", "本版提供 Windows x64 更新"] },
  { version: "0.9.31", title: "小猪和小猫", highlights: [
    { title: "进门哼哼，拍一拍喵一声", detail: "有人进出自习室时小猪哼哼几声，拍一拍时小猫喵一声，换成了真实的动物录音。", crop: [28, 34, 26, 27.2], art: STUDY_RELEASE_ART },
  ], items: ["我进自习室、TA 进来、TA 离开、我离开时都会听到小猪哼哼", "拍一拍（拍 TA 或被 TA 拍）时听到小猫喵一声", "本版提供 Windows x64 更新"] },
  { version: "0.9.30", title: "一起听更同步", highlights: [
    { title: "两边听到同一秒", detail: "TA 点歌时两边同时开始取歌；之后会自动对时，差一点就悄悄调快或调慢一丁点追上，听不出跳动。", crop: [79, 34, 20, 20.9], art: STUDY_RELEASE_ART },
  ], items: ["所有歌都走网易云账号播放，默认唱片登录后也能放全部歌曲（没登录时只能放游客可听的）", "安装包去掉了自带的歌曲文件，小了 100 多 MB", "一起听时跟着放的一边先放完，会安静等 TA 的下一首，不再先冒出一段背景音乐", "本版提供 Windows x64 更新"] },
  { version: "0.9.29", title: "拍一拍", highlights: [
    { title: "拍一拍", detail: "点一下 TA 的玩偶就能拍拍 TA：玩偶晃两下，两边都会响一声，纸条本里也记着。", crop: [28, 34, 26, 27.2], art: STUDY_RELEASE_ART },
    { title: "新的网易云歌单", detail: "扫码登录后，歌单变成唱片机上方的一排标签，点一下就换一张；点播放也快多了。", crop: [79, 34, 20, 20.9], art: STUDY_RELEASE_ART },
  ], items: ["新的黑胶唱片机：左边转盘、右边唱片架，可以拖进度条", "有人进自习室时会响一声“叮咚”", "聊天气泡的字变大了", "修复打开纸条本后自习室画面消失、纸条本超出窗口的问题", "网易云歌曲提前取好播放地址，点了就放；还在取的时候唱片机上会提示", "本版提供 Windows x64 更新"] },
  { version: "0.9.28", title: "网易云唱片柜", highlights: [
    { title: "扫码连接网易云", detail: "打开自习室里的唱片柜，展开「网易云音乐」，扫码后就能选自己的歌单或搜索歌曲。", crop: [79, 34, 20, 20.9], art: STUDY_RELEASE_ART },
  ], items: ["黑胶唱片柜加入网易云扫码登录、自建与收藏歌单、歌曲搜索，沿用原来的唱片界面与播放控件", "一起听时两台电脑分别加载同一首歌：游客可完整播放的歌可以直接跟听，受限曲目需要各自账号具备对应权限", "本版提供 Windows x64 更新"] },
  { version: "0.9.27", title: "像素风自习室", highlights: [
    { title: "新的像素风自习室", detail: "拼在一起的书桌、小熊的笔记本电脑、小兔的猫猫杯，窗外还是那片随时间变化的雪林。", crop: [22, 35, 56, 62.2], art: STUDY_RELEASE_ART },
    { title: "谁是谁固定不变", detail: "生成自习室码的那台电脑永远是蓝色小熊，加入的那台永远是粉色小兔，谁先进门都一样。", crop: [30, 34, 40, 44.4], art: STUDY_RELEASE_ART },
    { title: "走了马上知道", detail: "TA 离开自习室，你这边玩偶马上离座；你离开时，自己的橙子钟也一起收好。", crop: [43, 24, 14, 15.5], art: STUDY_RELEASE_ART },
  ], items: ["自习室换成像素风新场景：书桌拼在一起，小熊有笔记本电脑、小兔桌上有猫猫马克杯，窗外仍是随时间变化的雪林；宽屏和 16:10 屏幕都能看全计划板和唱片机", "身份固定：生成自习室码的电脑永远是右边的蓝色小熊，加入的电脑永远是左边的粉色小兔，左下角卡片上写着“我是谁”", "TA 离开自习室时，你这边玩偶马上离座（以前要等 20 秒）；直接关掉程序的话最多 10 秒", "离开自习室时，自己的橙子钟清零并关掉橙子钟窗口和小窗；TA 的橙子钟不受影响", "橙子钟、纸条本、离开自习室按钮挪到右下角", "计划表里去掉了单个任务的“专注”按钮"] },
  { version: "0.9.26", title: "一起听歌，安静专注", highlights: [
    { title: "唱片机一起听", detail: "在自习室里放歌、切歌、暂停，TA 那边同时响起同一首，进度也对齐。", crop: [79, 34, 20, 20.9], art: STUDY_RELEASE_ART },
    { title: "专注时窗口自己收起", detail: "橙子钟开始专注，窗口自动最小化、音乐不停；到了休息或按暂停，窗口自己回来。", crop: [40, 32, 20, 20.9], art: STUDY_RELEASE_ART },
    { title: "新书桌和猫猫杯", detail: "两张书桌拼在一起，小熊有了笔记本电脑，小兔桌上多了一只猫猫马克杯。", crop: [21, 40, 56, 58.4], art: STUDY_RELEASE_ART },
  ], items: ["自习室的黑胶唱片机和 TA 一起听：播放、切歌、暂停互相同步，后进门的人自动跟上正在放的歌和进度", "橙子钟开始专注时窗口自动最小化（可在橙子钟里关掉），音乐继续放；休息或暂停时窗口自动恢复", "自习室换了新场景：两张书桌拼在一起，小熊有笔记本电脑，小兔桌上有猫猫马克杯", "去掉唱片机、计划板和橙子钟鼠标移上去时的白色光框", "修复桌面版里音乐不能拖动进度的问题"] },
  { version: "0.9.25", title: "雪夜自习室", highlights: [
    { title: "两个人的自习室", detail: "点小屋右墙的“自习室”书架进门。小兔和小熊各坐一张书桌，TA 进门玩偶就坐下，说话冒气泡。", crop: [20, 36, 60, 62.6], art: STUDY_RELEASE_ART },
    { title: "互相看计划", detail: "墙上的计划板左右滑，看我的和 TA 的这两周；TA 改了计划，你这边马上就变。", crop: [3, 21, 19, 19.8], art: STUDY_RELEASE_ART },
    { title: "一起专注", detail: "点窗台上的橙子钟，两人的橙子钟一起开始、一起暂停；专注时不能递纸条，休息时再聊。", crop: [29, 4, 42, 43.8], art: STUDY_RELEASE_ART },
  ], items: ["新增自习室：小屋右墙的“自习室”书架是入口，计划板和黑胶唱片机搬了进去；沿用放映厅的配对码，谁进门谁的玩偶就坐到自己的书桌前，聊天冒气泡并记进纸条本", "计划板分“我的 / TA 的”两页，左右滑动翻页；两人都在时互相实时分享这两周的计划（只读，不含地点和备注）", "窗外是小屋同一片雪林，天色随时间从清晨、白天、傍晚到深夜慢慢变化", "点窗台上的橙子钟和 TA 一起专注：开始、暂停、重置、跳过休息互相同步，专注时两人都不能递纸条，休息或暂停后才能聊天；草莓奖励各自领取", "网页版自习室只能一个人用，两人同步和聊天需要桌面版"] },
  { version: "0.9.24", title: "小屋亮起来了", highlights: [
    { title: "灯带一闪一闪", detail: "小屋顶上、院子屋檐和栅栏的灯串轮流亮起，灯笼像烛光一样跳动。", crop: [40, 0, 22, 24.4], twinkle: true },
    { title: "会发光的圣诞树", detail: "树上的小灯闪烁、金色光点绕树盘旋。点一下树，会炸出一团金粉。", crop: [26, 28, 24, 26.7], sparkle: true },
    { title: "左边也能摆家具", detail: "树左边和靠墙的空地都能放家具了，小猫也不会再站到树上。", crop: [2, 40, 27, 30], furniture: `${CHRISTMAS_FURNITURE_ASSETS}/catbed.webp` },
  ], items: ["小屋顶上和院子屋檐、栅栏的灯带一闪一闪，院子里的灯笼像烛光一样跳动", "圣诞树加上粒子光效：树上的小灯闪烁、金色光点绕树盘旋，点一下树会炸出一团金粉", "圣诞树左边和靠左墙的空地现在能摆家具；猫不会再走进树里、看起来站在树上"] },
  { version: "0.9.23", items: ["小屋商店的 20 件家具换上圣诞装扮，已购买的家具自动升级", "猫咪食物区新增 6 款圣诞限定食品，购买后可从背包投喂", "读档、购买、拖放和恢复布局时，家具会避开圣诞树和树下的礼物"] },
  { version: "0.9.22", items: ["圣诞小屋和雪地院子换上节日画面，并按佛山时间切换光线。点窗户可以去看雪林", "右上角袜子可以控制圣诞背景音乐，播放黑胶时背景音乐自动暂停", "摆放家具时会避开圣诞树、固定物件和其他家具的底座"] },
  { version: "0.9.21", items: ["新增放映厅笔记本：自动记下两个人一起看过的视频、聊天和牵手，按每一次一起看分页，点视频可在银幕上重新打开", "修复两人都停在 B站首页、还没放视频时一直显示“等 TA 入座”的问题", "放映厅票根上点同步线路可查看连接诊断"] },
  { version: "0.9.20", items: ["放映厅票根上直接显示当前同步线路（国内线路 / 主线路），两台电脑线路一致才能连上"] },
  { version: "0.9.19", items: ["修复放映厅两台电脑网络不同时连到不同同步服务器、互相等不到对方的问题：两边现在固定使用同一台服务器", "放映厅票根上显示当前同步线路，两边线路一致才能连上"] },
  { version: "0.9.18", items: ["修复放映厅两台电脑配对时，加入的一方反复跳转、一直进不了房间的问题", "修复房主打开搜索页等页面时，对方弹出“请在跳转后再次加入”后无法继续同步的问题"] },
  { version: "0.9.17", items: ["放映厅右上角新增“离开放映厅”按钮，点一下即可关掉放映厅回到游戏", "第一次进入放映厅的配对卡片上也可以选择“先不配对，离开放映厅”"] },
  { version: "0.9.16", items: ["放映室重做成温馨的像素小影院：红色幕布、串灯、两张红色扶手椅，B站画面直接放在大银幕上，点击银幕即可放大观看", "两人座位固定：创建放映厅的人坐右边（戴蓝色耳机的白色玩偶），加入的人坐左边（粉色蝴蝶结玩偶），对方上线时玩偶入座；聊天以气泡冒在玩偶头上，还可以一起牵手", "配对改为 6 位放映厅码：一人创建、把码发给对方加入，配对一次以后自动入座，无需再填房间名和密码"] },
  { version: "0.9.15", items: ["新增放映室：窗户和门之间靠墙放了一台复古电视柜，鼠标移上去屏幕会亮起，点击即可进入放映室", "放映室直接打开 B站，内置“一起看”：两人在右下角面板填同一个房间名和密码，一人建房一人加入，播放、暂停、拖动进度自动同步，还能文字聊天", "放映室使用独立的 B站登录，读不到游戏存档；B站以外的链接会用系统浏览器打开"] },
  { version: "0.9.14", items: ["猫咪八方向行走统一体型和落脚点，转向不再忽大忽小；打哈欠、洗脸、睡觉等动作与坐姿对齐，切换时不再横跳", "原地状态改为扑爪、张望、洗脸等动作，不再踩着走路帧原地腾空；精力充沛时会真的在屋里走一小段", "走路整段连续，起步加速、到站减速，迈腿跟随移动距离不再滑步，静止时会轻轻呼吸，动作之间直接切帧", "顶部状态与底部按钮换成像素图标，领取草莓时会从完成的位置飞入计数"] },
  { version: "0.9.13", items: ["首页墙上小日历改为一、二、三、四、五、六、日的星期排列", "同一天、同一时段内的同色安排折叠成组，色标显示组别与数量，点开后仍能逐项编辑和拖动", "截图导入课表改由 OH 提供共用 DeepSeek 识别服务，所有玩家无需填写自己的 API Key", "移除完成文件夹旁的“完成 + 彩带”文字，保留任务完成与彩带动画"] },
  { version: "0.9.12", items: ["墙上照片板升级为周日程本，课程支持教学周、单双周重复和单次调课，下课后自动粉碎", "任务支持拖动调整日期和时段、完成归档、草莓奖励及关联橙子专注，上课和定时任务提前 10 分钟提醒", "可使用自己的 DeepSeek API Key 截图导入课表，逐行核对后再添加；日程随完整备份迁移，Key 单独保存在本机", "食物碗支持自由摆放并记住位置，优化像素信息栏、猫咪行走显示和行走时的存档写入频率", "日程本替代旧照片板，旧照片板内容将清除；日记及日记照片不受影响"] },
  { version: "0.9.11", items: ["新增空碗与完整投喂流程，猫咪走到碗边后才进食，吃完恢复自主活动", "三只猫保持原始体型，以逐帧动作低头、咀嚼和抬头，修复猫头被碗或家具遮挡的问题", "草莓地毯等比例缩小，优化家具碰撞与绕行，并防止重复投喂和动作冲突", "修复桌面重复启动、存档导入、跨日记录、日记分页与草稿保存，以及照片上传、说明编辑和离线睡眠结算"] },
  { version: "0.9.10", items: ["修复桌面版照片板上传后显示破图、无法查看照片的问题", "已经上传并保存在本地的照片会在更新后自动恢复正常显示"] },
  { version: "0.9.9", items: ["新增墙上生活照片板，完整照片板支持原比例浏览、横向滚动与高清大图查看", "照片可填写最多 80 字说明，并随网页存档、桌面存档和 .ohbackup 完整迁移", "主房间缩略照片按横图、竖图和方图自然混排，保持比例且不会溢出木框", "移除今日记录中的照片入口，并优化底部记录、背包等按钮的像素 Hover 动效"] },
  { version: "0.9.8", items: ["主界面升级为更轻盈的半透明信息层，整理顶部状态、猫咪状态与底部功能栏，同时保留原版彩色图标风格", "房间标题更新为 OH；天气按佛山实时数据自动同步，晴朗夜晚会显示月亮而不是太阳", "为唱片机中的 Jordan Critz《Beauté》加入本地音频，网络版本无法播放时也能正常收听", "桌面安装包不再包含已停用的唱片动画帧，显著缩小下载体积并加快后续更新"] },
  { version: "0.9.7", items: ["橙子专注小窗升级为苹果风液态玻璃外观，中央保持高透明，仅保留细进度环", "小窗固定为 160×160，并移除右下角缩放控件与正方形系统边框", "重写拖动边界计算，拖动过程中计时文字不会偏移、放大或缩小"] },
  { version: "0.9.6", items: ["修复 Windows 任务栏仍显示 Electron 初始图标的问题", "安装或自动更新时会重新写入桌面和开始菜单快捷方式身份", "开发调试与正式版改用不同应用身份，避免图标缓存再次互相污染"] },
  { version: "0.9.5", items: ["修复橙子专注小窗长时间不操作后时间停止的问题", "主窗口最小化或转入后台时仍按真实结束时间持续计时", "小窗新增独立时间校准，卡顿或休眠恢复后会立即显示正确剩余时间"] },
  { version: "0.9.4", items: ["刷新 Windows 任务栏应用身份，清除旧 Electron 图标关联", "保留原安装 GUID、安装目录和本地存档位置，更新后不会生成第二个 OH", "主窗口与橙子专注小窗继续统一使用草莓图标"] },
  { version: "0.9.3", items: ["修复橙子专注小窗在 Windows 任务栏显示 Electron 默认图标的问题", "主窗口、小窗、桌面快捷方式和程序本体现在统一使用草莓图标", "保留已验证的 Windows 图标写入方式，避免更新安装过程中出现兼容问题"] },
  { version: "0.9.2", items: ["新增橙子专注钟小窗：桌面版支持透明无边框、始终置顶、拖动与 120–360 像素缩放", "小窗点击圆盘即可开始或暂停，并与主窗口实时同步；修复拖动漂移、鼠标错位和时间数字显示不全", "专注钟视觉与相关文案由番茄更新为橙子，网页版继续支持画中画与弹窗兼容模式", "每日记录奖励调整为前三次依次获得 6、8、10 颗草莓，后续记录不再奖励；已授权通知时不再重复提示"] },
  { version: "0.9.1", items: ["网页版日记现在支持上传照片，照片会保存到内部并等比例显示", "上传后和历史记录中都可以预览照片，点击可查看大图", "加强完整备份校验与失败回滚，避免照片缺失或导入中断造成存档不一致", "修复网络中断时可能误删已保存照片的问题，并更新运行与打包组件的安全补丁"] },
  { version: "0.9.0", items: ["日记新增照片功能，每篇记录可导入一张照片", "照片会复制到应用内部，并按最长边 1600 像素等比例处理，不裁切、不拉伸", "完整备份现在会连同日记照片一起从 Windows 迁移到 Mac"] },
  { version: "0.8.0", items: ["新增 macOS 桌面版，同时支持 Apple 芯片和 Intel Mac", "新增完整数据导出与导入，可将 Windows 的日记、草莓、猫咪、家具、农场、调酒收藏和橙子专注钟进度迁移到 Mac", "导入前会自动保留当前存档，避免误覆盖后无法恢复"] },
  { version: "0.7.0", items: ["新增 25 分钟专注 + 5 分钟休息的橙子专注钟，每完成一次专注奖励 5 颗草莓", "新增专注钟累计次数、今日次数与累计奖励记忆，关闭界面后计时仍会继续", "计时器重绘为深色圆形仪表盘、亮色进度环与中央橙子，并加入完成庆祝动画", "专注和休息结束时播放提示音并显示确认弹窗，后台同时发送系统通知"] },
  { version: "0.6.0", items: ["新增调酒配料商店与吧台小游戏，支持真实水位、冰块排水和三种调制方式", "新增80草莓调酒书、十款鸡尾酒成品图与完整配方，购买后收进背包", "调制成功的鸡尾酒会保存到背包，未解锁酒保持剪影，并修复高水位冰块与容量提示"] },
  { version: "0.5.4", items: ["新增三只猫咪的八方向行走动画，方向切换与移动轨迹保持一致", "状态面板切换现在会切换到对应猫咪的控制权，场景名字与状态名字保持同步", "修复取消睡眠后猫咪被猫窝图层遮挡的问题"] },
  { version: "0.5.3", items: ["修复歌曲地址过期后无法继续播放的问题，自动刷新地址并从原进度恢复", "修复猫咪进入吧台、查看状态时切换控制猫咪，以及家具无法紧贴墙壁的问题", "移除房间唱片碎片动画，并让唱片柜黑胶始终保持完整圆形"] },
  { version: "0.5.2", items: ["开启桌面版本地音频流支持，修复内置备用歌曲加载失败的问题", "确认用户提供的 22 首 MP3 已逐首完整收录并映射到对应唱片"] },
  { version: "0.5.1", items: ["修复 Windows 桌面版唱片柜无法读取歌单的问题", "内置完整歌单清单，网易云接口暂时不可用时仍可打开唱片柜和播放本地备用歌曲"] },
  { version: "0.5.0", items: ["新增唱片机、吧台和指定网易云歌单，受限歌曲支持本地播放", "完成全部天气与时段的室内场景更新，修复右侧模糊和界面遮挡", "多只猫咪现在独立保存位置、状态与睡眠，同一张床不会重复入住", "每日前三条记录依次奖励 10、15、18 个草莓，后续记录不再奖励"] },
  { version: "0.4.1", items: ["修复切换状态时猫咪换位和动画被打断的问题", "伙伴页查看状态与喂食目标现在始终对应左下角选中的猫咪"] },
  { version: "0.4.0", items: ["桌面数据新增独立持久化备份，更新后自动恢复旧数据", "修复程序窗口左上角未显示草莓图标", "支持多只猫咪同时入住，并可在左下角切换独立状态", "记录改为每日自评分与智能草莓奖励，单次最高 23 颗"] },
  { version: "0.3.0", items: ["今日运动任务升级为温暖的每日生活日记，支持分类、时长、心情和同日多篇记录", "每日首次记录奖励调整为 20 颗草莓，并修正连续记录的点亮方向", "新增院子种植、厨房烹饪进度和离线计时，丰富家具与猫咪互动", "更新房间、院子与天气场景，优化移动、浇水和收获体验"] },
  { version: "0.2.2", items: ["桌面版生活记录与心情改为仅保存在本机", "更新完成后首次启动会直接弹出累计版本说明"] },
  { version: "0.2.1", items: ["修复手账翻回前一页时尺寸变大的问题", "桌面与安装图标更换为无面部像素草莓", "新增游戏内版本更新说明"] },
];

const TIME_PERIOD_LABELS: Record<TimePeriod, string> = {
  morning: "上午",
  noon: "下午",
  evening: "傍晚",
  night: "夜晚",
};

const WEATHER_ICONS: Record<WeatherKind, PixelIconName> = {
  clear: "sun",
  cloudy: "cloud",
  rain: "rain",
  thunderstorm: "storm",
};

const getWeatherIcon = (weather: WeatherKind, period: TimePeriod): PixelIconName =>
  weather === "clear" && period === "night" ? "moon" : WEATHER_ICONS[weather];

declare global {
  interface Window {
    gameUpdater?: {
      onStatus: (callback: (status: DesktopUpdate) => void) => () => void;
      download: () => void;
      install: () => void;
      version: () => Promise<string>;
      storage: {
        load: (key: string) => string | null;
        save: (key: string, value: string) => void;
        remove?: (key: string) => void;
        exportBackup: () => Promise<BackupActionResult>;
        importBackup: () => Promise<BackupActionResult>;
        refreshCache: () => Record<string, string>;
      };
      theater?: { open: () => void };
      netease?: NeteaseAccount;
      focusWindow?: { enter: () => void; leave: () => void };
      study?: StudyBridge;
      journalPhotos?: {
        select: () => Promise<PhotoActionResult>;
        remove: (fileName: string) => Promise<boolean>;
      };
      pomodoro?: {
        schedule: (endsAt: number, phase: PomodoroPhase) => void;
        cancel: () => void;
        onFinished: (callback: (phase: PomodoroPhase) => void) => () => void;
      };
      planner?: {
        scheduleReminders: (reminders: PlannerReminder[]) => void;
      };
      aiKey?: {
        has: () => Promise<boolean>;
        get: () => Promise<string | null>;
        set: (key: string) => Promise<void>;
        clear: () => Promise<void>;
      };
      pomodoroMini?: {
        open: () => void;
        close?: () => void;
        sync: (snapshot: PomodoroMiniSnapshot) => void;
        onState: (callback: (snapshot: PomodoroMiniSnapshot) => void) => () => void;
        onAction: (callback: (action: "start" | "pause") => void) => () => void;
        action: (action: "start" | "pause") => void;
      };
    };
  }
}

const DEFAULT_FURNITURE_POSITIONS: Record<string, Point> = {
  rug: { x: 48, y: 78 },
  plant: { x: 86, y: 62 },
  lamp: { x: 73, y: 61 },
  catbed: { x: 25, y: 77 },
  strawberrybed: { x: 38, y: 79 },
  moonbed: { x: 51, y: 78 },
  bookcase: { x: 14, y: 58 },
  table: { x: 61, y: 77 },
  cushion: { x: 78, y: 81 },
  chest: { x: 90, y: 78 },
  strawberrySofa: { x: 44, y: 76 },
  catTree: { x: 16, y: 70 },
  fishFireplace: { x: 88, y: 66 },
  wickerRocker: { x: 63, y: 76 },
  creamVanity: { x: 27, y: 66 },
  grandfatherClock: { x: 92, y: 64 },
  fishScratcher: { x: 74, y: 82 },
  flowerStool: { x: 56, y: 82 },
  teaCart: { x: 37, y: 78 },
  yarnBasket: { x: 84, y: 82 },
};

const storeFoodItems = [
  ...christmasFoods,
  { id: "driedFish" as StoreFoodId, name: "蝴蝶结小鱼干", detail: "香香脆脆", price: 12, energy: 14, asset: "/game/food-dried-fish.png" },
  { id: "chickenCan" as StoreFoodId, name: "鸡肉肉酱罐头", detail: "软乎乎的肉酱", price: 18, energy: 20, asset: "/game/food-chicken-can.png" },
  { id: "salmonMousse" as StoreFoodId, name: "三文鱼慕斯", detail: "细腻的鱼肉慕斯", price: 24, energy: 26, asset: "/game/food-salmon-mousse.png" },
  { id: "tunaRice" as StoreFoodId, name: "金枪鱼拌饭", detail: "满满的鱼肉碎", price: 28, energy: 30, asset: "/game/food-tuna-rice.png" },
  { id: "chickenCubes" as StoreFoodId, name: "冻干鸡肉粒", detail: "一口一个咔嚓脆", price: 22, energy: 24, asset: "/game/food-chicken-cubes.png" },
  { id: "catnipBiscuits" as StoreFoodId, name: "猫薄荷饼干", detail: "快乐的小爪饼干", price: 16, energy: 17, asset: "/game/food-catnip-biscuits.png" },
];

const cookedDishes = [
  { id: "strawberryPuree" as CookedFoodId, cropId: "strawberry" as CropId, name: "草莓鲜果泥", detail: "新鲜草莓细细打成泥", energy: 18, cookMinutes: 5, asset: "/game/dish-strawberry-puree.png" },
  { id: "carrotSoup" as CookedFoodId, cropId: "carrot" as CropId, name: "胡萝卜浓汤", detail: "暖乎乎的橙色浓汤", energy: 20, cookMinutes: 8, asset: "/game/dish-carrot-soup.png" },
  { id: "tomatoSoup" as CookedFoodId, cropId: "tomato" as CropId, name: "番茄鲜汤", detail: "熟透的番茄煮出的鲜甜汤", energy: 22, cookMinutes: 10, asset: "/game/dish-tomato-soup.png" },
  { id: "catnipCookies" as CookedFoodId, cropId: "catnip" as CropId, name: "猫薄荷鱼饼", detail: "烤成小鱼形的香脆饼", energy: 24, cookMinutes: 12, asset: "/game/dish-catnip-biscuits.png" },
  { id: "sunflowerRice" as CookedFoodId, cropId: "sunflower" as CropId, name: "葵花籽拌饭", detail: "颗粒饱满的营养拌饭", energy: 27, cookMinutes: 15, asset: "/game/dish-sunflower-rice.png" },
  { id: "pumpkinPuree" as CookedFoodId, cropId: "pumpkin" as CropId, name: "金黄南瓜泥", detail: "绵软香甜的南瓜泥", energy: 30, cookMinutes: 20, asset: "/game/dish-pumpkin-puree.png" },
];
const foodItems = [...storeFoodItems, ...cookedDishes];

const COCKTAIL_BOOK = {
  id: "cocktailRecipeBook",
  name: "莓果调酒书",
  detail: "收录全部鸡尾酒的配料、比例与调制步骤",
  price: 80,
  asset: "/game/cocktail-recipe-book.png",
};

const INITIAL_COCKTAIL_INVENTORY = Object.fromEntries(cocktailRecipes.map((recipe) => [recipe.id, 0])) as CocktailInventory;

const COCKTAIL_BOOK_STEPS: Record<CocktailMethod, string[]> = {
  build: ["杯中加入适量冰块。", "依次倒入配方中的材料。", "轻轻调和，让风味融合。"],
  shake: ["将配料与冰块放入摇壶。", "充分摇和至壶身冰凉。", "滤入准备好的杯中。"],
  stir: ["将配料与冰块放入调酒杯。", "沿同一方向缓缓搅拌。", "滤入杯中后即可享用。"],
};

const furnitureItems = [
  { id: "rug", name: "草莓地毯", detail: "柔软的大地毯", price: 35, asset: `${CHRISTMAS_FURNITURE_ASSETS}/rug.webp`, standHeight: 0 },
  { id: "plant", name: "薄荷盆栽", detail: "让房间有一点绿意", price: 48, asset: `${CHRISTMAS_FURNITURE_ASSETS}/plant.webp`, standHeight: null },
  { id: "lamp", name: "蘑菇夜灯", detail: "晚上会暖暖发光", price: 60, asset: `${CHRISTMAS_FURNITURE_ASSETS}/lamp.webp`, standHeight: null },
  { id: "catbed", name: "云朵猫窝", detail: "软绵绵的基础小窝", price: 45, asset: `${CHRISTMAS_FURNITURE_ASSETS}/catbed.webp`, standHeight: 4, rest: 30 },
  { id: "strawberrybed", name: "草莓篮子窝", detail: "暖红色的莓果小窝", price: 95, asset: `${CHRISTMAS_FURNITURE_ASSETS}/strawberry-bed.webp`, standHeight: 4, rest: 55 },
  { id: "moonbed", name: "星空甜甜圈窝", detail: "适合睡一场长长的觉", price: 120, asset: `${CHRISTMAS_FURNITURE_ASSETS}/moon-bed.webp`, standHeight: 4, rest: 80 },
  { id: "bookcase", name: "草莓书柜", detail: "摆满绘本和小收藏", price: 82, asset: `${CHRISTMAS_FURNITURE_ASSETS}/bookcase.webp`, standHeight: null },
  { id: "table", name: "莓果小圆桌", detail: "一起坐下吃点心", price: 58, asset: `${CHRISTMAS_FURNITURE_ASSETS}/table.webp`, standHeight: 8 },
  { id: "cushion", name: "爱心软垫", detail: "软绵绵的休息角", price: 42, asset: `${CHRISTMAS_FURNITURE_ASSETS}/cushion.webp`, standHeight: 2 },
  { id: "chest", name: "木制玩具箱", detail: "收好猫咪的小玩具", price: 68, asset: `${CHRISTMAS_FURNITURE_ASSETS}/chest.webp`, standHeight: 5 },
  { id: "strawberrySofa", name: "草莓双人沙发", detail: "和草莓抱枕一起陷进软绵绵里。", price: 105, asset: `${CHRISTMAS_FURNITURE_ASSETS}/strawberry-sofa.webp`, standHeight: 7, lounge: true },
  { id: "catTree", name: "原木猫爬架", detail: "沿着原木台阶，一层层看更远。", price: 130, asset: `${CHRISTMAS_FURNITURE_ASSETS}/cat-tree.webp`, standHeight: 11, platformHeights: [11, 22] },
  { id: "fishFireplace", name: "小鱼壁炉", detail: "小鱼守着火光，雨夜也暖呼呼。", price: 120, asset: `${CHRISTMAS_FURNITURE_ASSETS}/fish-fireplace.webp`, overlay: `${CHRISTMAS_FURNITURE_ASSETS}/fish-fireplace-overlay.webp`, standHeight: null },
  { id: "wickerRocker", name: "藤编摇椅", detail: "轻轻摇一摇，把困意晃成好梦。", price: 85, asset: `${CHRISTMAS_FURNITURE_ASSETS}/wicker-rocker.webp`, standHeight: 8, lounge: true },
  { id: "creamVanity", name: "奶油梳妆台", detail: "圆镜旁，梳好今天软乎乎的毛。", price: 95, asset: `${CHRISTMAS_FURNITURE_ASSETS}/cream-vanity.webp`, standHeight: null },
  { id: "grandfatherClock", name: "复古落地钟", detail: "滴答声慢慢走，屋子也安静下来。", price: 110, asset: `${CHRISTMAS_FURNITURE_ASSETS}/grandfather-clock.webp`, overlay: `${CHRISTMAS_FURNITURE_ASSETS}/grandfather-clock-overlay.webp`, standHeight: null },
  { id: "fishScratcher", name: "鱼形抓板", detail: "小鱼肚皮正适合磨磨小爪。", price: 55, asset: `${CHRISTMAS_FURNITURE_ASSETS}/fish-scratcher.webp`, standHeight: null, action: "scratch" as const },
  { id: "flowerStool", name: "花朵矮凳", detail: "踩上一朵花，歇一会儿再出发。", price: 45, asset: `${CHRISTMAS_FURNITURE_ASSETS}/flower-stool.webp`, standHeight: 5 },
  { id: "teaCart", name: "茶点餐车", detail: "蛋糕与热茶，等一个悠闲下午。", price: 88, asset: `${CHRISTMAS_FURNITURE_ASSETS}/tea-cart.webp`, standHeight: null },
  { id: "yarnBasket", name: "毛线玩具篮", detail: "彩色毛线滚呀滚，快乐藏在篮子里。", price: 60, asset: `${CHRISTMAS_FURNITURE_ASSETS}/yarn-basket.webp`, overlay: `${CHRISTMAS_FURNITURE_ASSETS}/yarn-basket-overlay.webp`, standHeight: null, action: "scratch" as const },
];

const pets = [
  {
    id: "mitao" as PetId, name: "蜜桃", kind: "橘子猫", nature: "热情的小太阳",
    walkFrames: [1, 2, 3, 4].map((frame) => `/game/cat-orange-walk-fixed-${frame}.png`), idle: "/game/cat-orange-idle.png", idleBreathe: "/game/cat-orange-idle-breathe.png", sleep: "/game/cat-orange-sleep.png", wake: "/game/cat-orange-wake.png",
    walkSheet: "/game/cat-orange-walk-8dir-v4.png",
    wakeYawnFrames: [1, 2, 3, 4].map((frame) => `/game/cat-orange-wake-yawn-${frame}.png`),
    groomFrames: [1, 2, 3, 4].map((frame) => `/game/cat-orange-groom-fixed-${frame}.png`),
    scratchFrames: [1, 2, 3, 4].map((frame) => `/game/cat-orange-scratch-${frame}.png`),
  },
  {
    id: "doubao" as PetId, name: "豆包", kind: "奶牛猫", nature: "安静的陪跑员",
    walkFrames: [1, 2, 3, 4].map((frame) => `/game/cat-cow-walk-fixed-${frame}.png`), idle: "/game/cat-cow-idle.png", idleBreathe: "/game/cat-cow-idle-breathe.png", sleep: "/game/cat-cow-sleep.png", wake: "/game/cat-cow-wake.png",
    walkSheet: "/game/cat-cow-walk-8dir-v4.png",
    wakeYawnFrames: [1, 2, 3, 4].map((frame) => `/game/cat-cow-wake-yawn-${frame}.png`),
    groomFrames: [1, 2, 3, 4].map((frame) => `/game/cat-cow-groom-fixed-${frame}.png`),
    scratchFrames: [1, 2, 3, 4].map((frame) => `/game/cat-cow-scratch-${frame}.png`),
  },
  {
    id: "xueqiu" as PetId, name: "雪球", kind: "白绒猫", nature: "爱撒娇的鼓励师",
    walkFrames: [1, 2, 3, 4].map((frame) => `/game/cat-white-walk-fixed-${frame}.png`), idle: "/game/cat-white-idle.png", idleBreathe: "/game/cat-white-idle-breathe.png", sleep: "/game/cat-white-sleep.png", wake: "/game/cat-white-wake.png",
    walkSheet: "/game/cat-white-walk-8dir-v4.png",
    wakeYawnFrames: [1, 2, 3, 4].map((frame) => `/game/cat-white-wake-yawn-${frame}.png`),
    groomFrames: [1, 2, 3, 4].map((frame) => `/game/cat-white-groom-fixed-${frame}.png`),
    scratchFrames: [1, 2, 3, 4].map((frame) => `/game/cat-white-scratch-${frame}.png`),
  },
];

const INITIAL_INVENTORY: Record<FoodId, number> = {
  christmasFishGift: 0,
  christmasCatnipFlakes: 0,
  christmasChickenSnowman: 0,
  christmasChickenBells: 0,
  christmasSalmonRoll: 0,
  christmasTunaTree: 0,
  driedFish: 2,
  chickenCan: 0,
  salmonMousse: 0,
  tunaRice: 0,
  chickenCubes: 0,
  catnipBiscuits: 0,
  strawberryPuree: 0,
  carrotSoup: 0,
  tomatoSoup: 0,
  catnipCookies: 0,
  sunflowerRice: 0,
  pumpkinPuree: 0,
};

const INITIAL_GAME: GameState = {
  gameSchemaVersion: 10,
  statModelVersion: 2,
  berries: 48,
  streak: 0,
  lastCheckin: null,
  lastActivity: null,
  pet: "mitao",
  adoptedPets: ["mitao"],
  petNames: { mitao: "蜜桃", doubao: "豆包", xueqiu: "雪球" },
  petStats: {
    mitao: { energy: 72, sleepiness: 24, statsUpdatedAt: 0 },
    doubao: { energy: 68, sleepiness: 18, statsUpdatedAt: 0 },
    xueqiu: { energy: 76, sleepiness: 30, statsUpdatedAt: 0 },
  },
  purchased: [],
  inventory: INITIAL_INVENTORY,
  ingredientInventory: INITIAL_INGREDIENT_INVENTORY,
  cocktailCollection: createInitialCocktailCollection(),
  cocktailInventory: INITIAL_COCKTAIL_INVENTORY,
  energy: 72,
  sleepiness: 24,
  statsUpdatedAt: 0,
  catPosition: { x: 56, y: 72 },
  petPositions: { mitao: { x: 56, y: 72 }, doubao: { x: 62, y: 73 }, xueqiu: { x: 78, y: 77 } },
  petSleep: {
    mitao: { endsAt: null, rest: 0, furnitureId: null },
    doubao: { endsAt: null, rest: 0, furnitureId: null },
    xueqiu: { endsAt: null, rest: 0, furnitureId: null },
  },
  catFurniture: null,
  sleepEndsAt: null,
  sleepRest: 0,
  furniturePositions: DEFAULT_FURNITURE_POSITIONS,
  bowlPosition: DEFAULT_BOWL_POSITION,
  scene: "room",
  farmPlots: EMPTY_FARM,
  seeds: INITIAL_SEEDS,
  produce: INITIAL_PRODUCE,
  groceries: INITIAL_GROCERIES,
  seasonings: INITIAL_SEASONINGS,
  cooking: null,
  pomodoro: INITIAL_POMODORO,
};

const milestones = [3, 7, 14, 30];

const ROOMMATE_POSITIONS: Record<PetId, Point> = {
  mitao: { x: 38, y: 76 }, doubao: { x: 62, y: 73 }, xueqiu: { x: 78, y: 77 },
};

const journalCategories: { name: JournalCategory; icon: string }[] = [
  { name: "运动", icon: "🏃" }, { name: "学习", icon: "📖" }, { name: "工作", icon: "💼" }, { name: "饮食", icon: "🍙" },
  { name: "睡眠", icon: "🌙" }, { name: "其他", icon: "✨" },
];

function readPersisted(key: string) {
  if (window.gameUpdater?.storage) return window.gameUpdater.storage.load(key);
  return window.localStorage.getItem(key);
}

function writePersisted(key: string, value: string) {
  if (window.gameUpdater?.storage) {
    window.gameUpdater.storage.save(key, value);
    try { window.localStorage.setItem(key, value); } catch { /* Desktop disk storage remains authoritative. */ }
    return;
  }
  window.localStorage.setItem(key, value);
}

const PERSISTED = { load: readPersisted, save: writePersisted };

function removePersisted(key: string) {
  window.gameUpdater?.storage.remove?.(key);
  try { window.localStorage.removeItem(key); } catch { /* Nothing cached to clear. */ }
}

const LEGACY_PHOTO_BOARD_KEY = "berry-photo-board";

const FURNITURE_FOOTPRINTS: Record<string, FurnitureFootprint> = {
  rug: { halfWidth: 10, height: 2 }, plant: { halfWidth: 4, height: 9 }, lamp: { halfWidth: 4, height: 10 },
  catbed: { halfWidth: 7, height: 5 }, strawberrybed: { halfWidth: 7, height: 5 }, moonbed: { halfWidth: 7, height: 5 },
  bookcase: { halfWidth: 5, height: 11 }, table: { halfWidth: 7, height: 6 }, cushion: { halfWidth: 5, height: 4 }, chest: { halfWidth: 5, height: 6 },
  strawberrySofa: { halfWidth: 9, height: 7 }, catTree: { halfWidth: 6, height: 15 }, fishFireplace: { halfWidth: 7, height: 11 },
  wickerRocker: { halfWidth: 6, height: 9 }, creamVanity: { halfWidth: 7, height: 11 }, grandfatherClock: { halfWidth: 4, height: 14 },
  fishScratcher: { halfWidth: 5, height: 4 }, flowerStool: { halfWidth: 5, height: 5 }, teaCart: { halfWidth: 6, height: 8 }, yarnBasket: { halfWidth: 5, height: 5 },
};

type FurnitureSize = readonly [width: number, height: number, anchor: number];

// Room percentage limits bound the same sprite rectangle used by CSS and placement.
const FURNITURE_SIZES: Record<string, FurnitureSize> = {
  rug: [19, 12, 48], plant: [12, 17, 76], lamp: [12, 17, 76],
  catbed: [18, 16, 61], strawberrybed: [18, 16, 61], moonbed: [18, 16, 61],
  bookcase: [14, 22, 79], table: [18, 16, 56], cushion: [14, 13, 51], chest: [15, 18, 68],
  strawberrySofa: [20, 18, 58], catTree: [16, 25, 81], fishFireplace: [17, 23, 76],
  wickerRocker: [16, 21, 68], creamVanity: [17, 23, 76], grandfatherClock: [11, 25, 82],
  fishScratcher: [12, 11, 57], flowerStool: [12, 14, 57], teaCart: [16, 20, 68], yarnBasket: [12, 13, 57],
};

// Visible pixels of each square artwork (left, right, top, bottom as fractions), so
// transparent margins do not count as furniture when checking the tree and walls.
const FURNITURE_ART_BOUNDS: Record<string, readonly [left: number, right: number, top: number, bottom: number]> = {
  rug: [.11, .96, .14, .85], plant: [.18, .81, .14, .92], lamp: [.26, .78, .07, .89],
  catbed: [.03, .89, .22, .9], strawberrybed: [.05, .87, .22, .9], moonbed: [.03, .89, .23, .9],
  bookcase: [.13, .88, .05, .95], table: [.07, .93, .32, .95], cushion: [.07, .93, .27, .95], chest: [.05, .95, .16, .95],
  strawberrySofa: [.04, .96, .31, .97], catTree: [.1, .9, .04, .96], fishFireplace: [.06, .96, .15, .96],
  wickerRocker: [.06, .94, .04, .95], creamVanity: [.15, .85, .11, .97], grandfatherClock: [.29, .71, .04, .96],
  fishScratcher: [.04, .97, .46, .96], flowerStool: [.04, .96, .16, .96], teaCart: [.06, .95, .14, .97], yarnBasket: [.08, .92, .23, .96],
};

// Button widths from globals.css as clamp(min px, % of the room width, max px); keep the two in step.
const FURNITURE_CSS_WIDTHS: Record<string, readonly [min: number, vw: number, max: number]> = {
  rug: [126, 16.8, 273], plant: [82, 9.5, 165], lamp: [82, 9.5, 165],
  catbed: [130, 16, 265], strawberrybed: [130, 16, 265], moonbed: [130, 16, 265],
  bookcase: [105, 12, 205], table: [130, 16, 270], cushion: [100, 12, 210], chest: [110, 13, 225],
  strawberrySofa: [155, 20, 330], catTree: [120, 14, 240], fishFireplace: [125, 15, 250],
  wickerRocker: [115, 14, 235], creamVanity: [125, 15, 250], grandfatherClock: [85, 9, 155],
  fishScratcher: [90, 10, 170], flowerStool: [90, 10, 170], teaCart: [115, 14, 235], yarnBasket: [90, 10, 170],
};

// The room fills the window, except in portrait where it keeps its shape and scrolls sideways.
function roomViewSize() {
  if (typeof window === "undefined" || !window.innerWidth) return { width: 1600, height: 900 };
  const room = document.querySelector<HTMLElement>(".game-room");
  return room?.clientWidth ? { width: room.clientWidth, height: room.clientHeight } : { width: window.innerWidth, height: window.innerHeight };
}

// Mirrors the .placed-furniture CSS: the button width above, capped at the FURNITURE_SIZES width;
// the square artwork is capped at 230px and the FURNITURE_SIZES height. The
// result is in room percentages. The same numbers are used when loading a
// save and while dragging, so a spot that is allowed while dragging stays allowed on reload.
function furnitureVisual(id: string): Rect {
  const [widthLimit, heightLimit, anchor] = FURNITURE_SIZES[id];
  const [minWidth, vw, maxWidth] = FURNITURE_CSS_WIDTHS[id] ?? [86, 10, 180];
  const room = roomViewSize();
  const button = Math.min(Math.max(minWidth, room.width * vw / 100), maxWidth, room.width * widthLimit / 100);
  const side = Math.min(button, 230, room.height * heightLimit / 100);
  const [left, right, top, bottom] = FURNITURE_ART_BOUNDS[id] ?? [0, 1, 0, 1];
  const x = (fraction: number) => (fraction - .5) * side / room.width * 100;
  const y = (fraction: number) => (fraction - anchor / 100) * side / room.height * 100;
  return { left: x(left), right: x(right), top: y(top), bottom: y(bottom) };
}

// Footprints were sized for the largest artwork; never let the feet be wider than the drawn piece.
function furnitureFootprint(id: string): FurnitureFootprint {
  const footprint = FURNITURE_FOOTPRINTS[id];
  const visual = furnitureVisual(id);
  return { ...footprint, halfWidth: Math.min(footprint.halfWidth, (visual.right - visual.left) / 2 * .9) };
}

function findFurniturePlacement(id: string, point: Point, placed: Record<string, Point>, purchased: readonly string[]) {
  const occupied = id === "rug" ? [] : purchased.flatMap((other) => {
    const position = placed[other];
    return other !== id && other !== "rug" && FURNITURE_FOOTPRINTS[other] && position ? [furnitureFootprintAt(position, furnitureFootprint(other))] : [];
  });
  return clampFurniturePosition(point, furnitureFootprint(id), occupied, furnitureVisual(id));
}

function arrangeFurniture(purchased: string[], saved: Record<string, Point> = {}) {
  const placed: Record<string, Point> = {};
  const items = furnitureItems.filter(({ id }) => purchased.includes(id));
  for (const { id } of items) {
    const point = saved[id];
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) continue;
    const valid = findFurniturePlacement(id, point, placed, purchased);
    if (valid?.x === point.x && valid.y === point.y) placed[id] = point;
  }
  for (const { id } of items) {
    if (placed[id]) continue;
    const point = saved[id];
    const preferred = point && Number.isFinite(point.x) && Number.isFinite(point.y) ? point : DEFAULT_FURNITURE_POSITIONS[id];
    const available = findFurniturePlacement(id, preferred, placed, purchased);
    if (!available) return null;
    placed[id] = available;
  }
  return { ...DEFAULT_FURNITURE_POSITIONS, ...placed };
}

// Box and clip for the depth layer that redraws the painted tree above anything standing behind it.
const TREE_LAYER_STYLE: CSSProperties = {
  left: `${CHRISTMAS_TREE_BOX.left}%`, top: `${CHRISTMAS_TREE_BOX.top}%`,
  width: `${CHRISTMAS_TREE_BOX.width}%`, height: `${CHRISTMAS_TREE_BOX.height}%`,
  clipPath: `polygon(${CHRISTMAS_TREE_OUTLINE.map(([x, y]) =>
    `${(x - CHRISTMAS_TREE_BOX.left) / CHRISTMAS_TREE_BOX.width * 100}% ${(y - CHRISTMAS_TREE_BOX.top) / CHRISTMAS_TREE_BOX.height * 100}%`).join(", ")})`,
};
// The inner layer is the whole room art, shifted so its tree lines up with the background.
const TREE_ART_STYLE: CSSProperties = {
  left: `${-CHRISTMAS_TREE_BOX.left / CHRISTMAS_TREE_BOX.width * 100}%`, top: `${-CHRISTMAS_TREE_BOX.top / CHRISTMAS_TREE_BOX.height * 100}%`,
  width: `${100 / CHRISTMAS_TREE_BOX.width * 100}%`, height: `${100 / CHRISTMAS_TREE_BOX.height * 100}%`,
};

// Neighbouring bulbs fall into three offset groups, with a little jitter, so the garland twinkles
// in a ripple instead of blinking all at once.
const garlandBulbStyles = (bulbs: readonly (readonly [number, number])[]) => bulbs.map(([x, y], index) => ({
  left: `${x}%`, top: `${y}%`,
  "--twinkle-duration": `${1.8 + (index * 5 % 4) * .25}s`,
  "--twinkle-delay": `${-((index % 3) * .8 + (index * 7 % 5) * .15)}s`,
}) as CSSProperties);
const GARLAND_BULB_STYLES: Record<SceneId, CSSProperties[]> = {
  room: garlandBulbStyles(CHRISTMAS_GARLAND_BULBS),
  yard: garlandBulbStyles(YARD_GARLAND_BULBS),
};
// Update notice: the release being announced, its card garland, and pictures cropped from the room art.
const currentRelease = RELEASE_NOTES.find((release) => release.version === RELEASE_VERSION) ?? RELEASE_NOTES[0];
const RELEASE_HISTORY = RELEASE_NOTES.filter((release) => release !== currentRelease);
// Bulbs hang from the wire, which sags as the lower half of an ellipse 26px deep (see .release-garland::before).
const RELEASE_GARLAND = Array.from({ length: 13 }, (_, index) => {
  const along = .04 + index * .0767;
  return { left: `${along * 100}%`, top: `${Math.round(26 * Math.sqrt(1 - (2 * along - 1) ** 2)) - 1}px`, "--bulb": ["#ffd36b", "#ff7a6b", "#9fe08a"][index % 3],
  "--twinkle-delay": `${-((index % 3) * .6 + (index * 7 % 5) * .12)}s` } as CSSProperties;
});
function releaseCropStyle([x, y, width, height]: readonly [number, number, number, number], art = RELEASE_ART): CSSProperties {
  return { backgroundImage: `url("${art}")`, backgroundSize: `${10000 / width}% ${10000 / height}%`,
    backgroundPosition: `${x / (100 - width) * 100}% ${y / (100 - height) * 100}%` };
}
function releaseBulbsIn([x, y, width, height]: readonly [number, number, number, number]) {
  return CHRISTMAS_GARLAND_BULBS.filter(([bx, by]) => bx > x && bx < x + width && by > y && by < y + height).map(([bx, by], index) => ({
    left: `${(bx - x) / width * 100}%`, top: `${(by - y) / height * 100}%`, "--twinkle-delay": `${-((index % 3) * .6 + (index * 7 % 5) * .12)}s`,
  }) as CSSProperties);
}
const RELEASE_SPARKLES = ([[22, 30], [64, 22], [44, 58], [78, 64], [30, 78], [56, 40]] as const).map(([x, y], index) => ({
  left: `${x}%`, top: `${y}%`, "--sparkle-delay": `${-index * .37}s`,
}) as CSSProperties);

// Lanterns and the wall lamp in the yard flicker like candles, each on its own beat.
const YARD_LANTERN_STYLES = ([[22.8, 23.6], [14.2, 51.2], [35.8, 33], [69.9, 33], [85.5, 45]] as const).map(([x, y], index) => ({
  left: `${x}%`, top: `${y}%`, "--flicker-delay": `${-index * .73}s`,
}) as CSSProperties);

const WAKE_YAWN_SEQUENCE = [0, 1, 2, 3, 3, 2, 1, 0];
const WAKE_SEQUENCE_LENGTH = WAKE_YAWN_SEQUENCE.length + 3;
const STATUS_IDLE_MS = 8000;
const BAR_CAPACITY_ML = 350;
const ICE_CUBE_LAYOUT = [
  { x: -34, rotation: -13 }, { x: 1, rotation: 8 }, { x: 34, rotation: -5 },
  { x: -18, rotation: 15 }, { x: 20, rotation: -17 }, { x: -39, rotation: 5 },
  { x: 39, rotation: 13 }, { x: -7, rotation: -8 }, { x: 25, rotation: 19 },
  { x: -28, rotation: -20 },
];

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function ingredientIconStyle(iconIndex: number): CSSProperties {
  return { backgroundPosition: `${(iconIndex % 4) * (100 / 3)}% ${Math.floor(iconIndex / 4) * (100 / 3)}%` };
}

function getLoopedStatusFrame(frames: CatAnimationFrame[], now: number) {
  const totalDuration = frames.reduce((total, frame) => total + frame.duration, 0);
  let elapsed = now % totalDuration;
  for (const frame of frames) {
    if (elapsed < frame.duration) return frame;
    elapsed -= frame.duration;
  }
  return frames[0];
}

// Status animations happen in place, so they never show walk frames: legs only
// move while walkCatTo is really carrying the cat across the room.
function getStatusPoseAsset(cat: (typeof pets)[number], frame: CatAnimationFrame, breathe = false) {
  const index = frame.frame ?? 0;
  switch (frame.pose) {
    case "groom": return cat.groomFrames[index];
    case "yawn": return cat.wakeYawnFrames[index];
    case "scratch": return cat.scratchFrames[index];
    case "sleep": return cat.sleep;
    case "wake": return cat.wake;
    default: return breathe ? cat.idleBreathe : cat.idle;
  }
}

// Energetic cats sometimes take a real short stroll instead of pacing on the spot.
const WANDER_CHANCE = { high: .55, medium: .2, low: 0 } as const;
const WANDER_COOLDOWN_MS = 12_000;
const ROOMMATE_STROLL_CHECK_MS = 4000;
const ROOMMATE_STROLL_COOLDOWN_MS = 15_000;
// Roommates share one clock; the offsets keep them from grooming in unison.
const ROOMMATE_CLOCK_OFFSET: Record<PetId, number> = { mitao: 0, doubao: 320, xueqiu: 640 };
// Idle breathing: the chest rests low for BREATH_REST_MS, then rises for BREATH_RISE_MS.
const BREATH_REST_MS = 18 * 90;
const BREATH_RISE_MS = 10 * 90;
// After arriving, the cat holds its paws-together walk frame for two ticks before sitting.
const WALK_SETTLE_MS = 2 * 90;

function isBreathRising(now: number) {
  return now % (BREATH_REST_MS + BREATH_RISE_MS) >= BREATH_REST_MS;
}

function PetHearts() {
  return <span className="cat-hearts" aria-hidden="true">{[18, 12, 15].map((size, index) => <PixelIcon key={index} name="heart" size={size} />)}</span>;
}

export default function Home() {
  const [overlay, setOverlay] = useState<OverlayId>(null);
  const [shopCategory, setShopCategory] = useState<ShopCategory>("food");
  const [ingredientFilter, setIngredientFilter] = useState<IngredientFilter>("all");
  const [shopIngredientId, setShopIngredientId] = useState<IngredientId | null>(null);
  const [purchaseQuantity, setPurchaseQuantity] = useState(1);
  const [ingredientPurchaseBusy, setIngredientPurchaseBusy] = useState(false);
  const [barView, setBarView] = useState<"mix" | "collection">("mix");
  const [mixDraft, setMixDraft] = useState<MixAmounts>({});
  const [mixMethod, setMixMethod] = useState<CocktailMethod | null>(null);
  const [mixIngredientId, setMixIngredientId] = useState<IngredientId | null>(null);
  const [mixIngredientAmount, setMixIngredientAmount] = useState(5);
  const [pouring, setPouring] = useState<"liquid" | "ice" | null>(null);
  const [mixing, setMixing] = useState(false);
  const [mixResult, setMixResult] = useState<(CocktailResult & { firstUnlock: boolean; consumed: MixAmounts }) | null>(null);
  const [recipeBookIndex, setRecipeBookIndex] = useState(0);
  const [selectedFood, setSelectedFood] = useState<FoodId>("driedFish");
  const [noteText, setNoteText] = useState("");
  const [category, setCategory] = useState<JournalCategory>("其他");
  const [rating, setRating] = useState(5);
  const [deviceId, setDeviceId] = useState("");
  const [history, setHistory] = useState<CheckinRecord[]>([]);
  const [historyPage, setHistoryPage] = useState(0);
  const [historyMeta, setHistoryMeta] = useState<Omit<HistoryBatch, "records"> | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyReady, setHistoryReady] = useState(false);
  const [historyError, setHistoryError] = useState(false);
  const [historyRetry, setHistoryRetry] = useState(0);
  const [savingCheckin, setSavingCheckin] = useState(false);
  const [game, setGame] = useState<GameState>(INITIAL_GAME);
  const [inspectedPetId, setInspectedPetId] = useState<PetId>("mitao");
  const [ready, setReady] = useState(false);
  const [today, setToday] = useState("");
  const [dateLabel, setDateLabel] = useState("");
  const [toast, setToast] = useState("");
  const [decorating, setDecorating] = useState(false);
  const treeSparklesRef = useRef<TreeSparklesHandle>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [walking, setWalking] = useState(false);
  const [feeding, setFeeding] = useState(EMPTY_FEEDING);
  const feedingRef = useRef(EMPTY_FEEDING);
  const feedingBusy = feeding.phase !== "IDLE";
  const [bowlDraft, setBowlDraft] = useState<{ position: Point; valid: boolean } | null>(null);
  const bowlDragRef = useRef<{ pointerId: number; offset: Point; position: Point } | null>(null);
  const bowlPosition = bowlDraft?.position ?? game.bowlPosition;
  const [jumping, setJumping] = useState(false);
  const [walkFrame, setWalkFrame] = useState(0);
  const [walkSettling, setWalkSettling] = useState(false);
  const [breathRising, setBreathRising] = useState(false);
  const [timePeriod, setTimePeriod] = useState<TimePeriod>("noon");
  const [weather, setWeather] = useState<{ kind: WeatherKind; label: string }>({ kind: "clear", label: "晴" });
  const [catStatus, setCatStatus] = useState<CatStatusId>(() => getCatStatus(INITIAL_GAME.energy, INITIAL_GAME.sleepiness));
  const [statusFrame, setStatusFrame] = useState(0);
  const [statusIdle, setStatusIdle] = useState(true);
  const [statusTransition, setStatusTransition] = useState<CatAnimationFrame[] | null>(null);
  const [statusTransitionTarget, setStatusTransitionTarget] = useState<CatStatusId | null>(null);
  const [petting, setPetting] = useState<{ id: PetId; asleep: boolean; frame: number; serial: number } | null>(null);
  const [roommateWalks, setRoommateWalks] = useState<Partial<Record<PetId, { direction: WalkDirection; frame: number; walking: boolean }>>>({});
  const strolls = useRef(new Map<PetId, { point: Point; timer: number }>());
  const lastStrollAt = useRef(0);
  const tapDeferred = useRef(false);
  const [resting, setResting] = useState(false);
  const [sleepRemainingMs, setSleepRemainingMs] = useState(0);
  const [sleepNow, setSleepNow] = useState(Date.now());
  const [roommateAnimationNow, setRoommateAnimationNow] = useState(Date.now());
  const [interruptConfirm, setInterruptConfirm] = useState(false);
  const [wakingUp, setWakingUp] = useState(false);
  const [wakeFrame, setWakeFrame] = useState(0);
  const [headShaking, setHeadShaking] = useState(false);
  const [desktopUpdate, setDesktopUpdate] = useState<DesktopUpdate | null>(null);
  const [showReleaseNotes, setShowReleaseNotes] = useState(false);
  const [direction, setDirection] = useState<WalkDirection>("right");
  const [seedStorageOpen, setSeedStorageOpen] = useState(false);
  const [selectedSeed, setSelectedSeed] = useState<CropId | null>(null);
  const [watering, setWatering] = useState(false);
  const [wateringPlot, setWateringPlot] = useState<number | null>(null);
  const [farmNow, setFarmNow] = useState(Date.now());
  const [kitchenNow, setKitchenNow] = useState(Date.now());
  const [sceneTransition, setSceneTransition] = useState(false);
  const [lounging, setLounging] = useState(false);
  const [scratching, setScratching] = useState(false);
  const [scratchFrame, setScratchFrame] = useState(0);
  const [plotEffects, setPlotEffects] = useState<PlotEffect[]>([]);
  const [seedTrayOpen, setSeedTrayOpen] = useState(false);
  /** 按住从一块田扫到另一块：这一趟已经碰过哪几块 */
  const plotSweep = useRef<{ seen: Set<number>; x: number; y: number } | null>(null);
  const [defaultPlaylist, setPlaylist] = useState<Playlist | null>(null);
  const [accountPlaylist, setAccountPlaylist] = useState<Playlist | null>(null);
  const playlist = accountPlaylist ?? defaultPlaylist;
  const [playlistLoading, setPlaylistLoading] = useState(true);
  const [currentTrack, setCurrentTrack] = useState<PlaylistTrack | null>(null);
  const playingTrackId = currentTrack?.id ?? null;
  const [loadingTrackId, setLoadingTrackId] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [backgroundPlaying, setBackgroundPlaying] = useState(false);
  const [forestOpen, setForestOpen] = useState(false);
  const [volume, setVolume] = useState(() => parseSavedLevel(typeof window === "undefined" ? null : window.localStorage.getItem(MUSIC_VOLUME_KEY)));
  const [soundOn, setSoundOn] = useState(true);
  const [playMode, setPlayMode] = useState<PlayMode>(() => {
    if (typeof window === "undefined") return "loop";
    const saved = window.localStorage.getItem(PLAY_MODE_KEY);
    return isPlayMode(saved) ? saved : "loop";
  });
  const shuffleHistory = useRef<number[]>([]);
  const [pomodoroNow, setPomodoroNow] = useState(Date.now());
  const [pomodoroAlert, setPomodoroAlert] = useState<PomodoroPhase | null>(null);
  const [juicePick, setJuicePick] = useState(3);
  const [juiceMotion, setJuiceMotion] = useState<"squeeze" | "sip" | null>(null);
  const [juicePresses, setJuicePresses] = useState(1);
  const juiceMotionTimer = useRef<number | null>(null);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | "unsupported">("unsupported");
  const [dataTransferBusy, setDataTransferBusy] = useState<"export" | "import" | null>(null);
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [studyOpen, setStudyOpen] = useState(false);
  // 电视顶上的水晶球：点它进到球里的小屋
  const globeAvailable = useSnowGlobeAvailable();
  const [globeOpen, setGlobeOpen] = useState(false);
  const [globeOrigin, setGlobeOrigin] = useState<DOMRect | null>(null);
  const globeGain = useRef(1);
  /** 正在响的音量：水晶球里的旋钮还没松手时，会比 volume 先变 */
  const liveVolume = useRef(volume);
  // 自习室里一起专注：我点了橙子钟的按钮 → 记下是哪一下，等状态更新后发给 TA；收到 TA 的就照着改（不再发回去）
  const [studyTogether, setStudyTogether] = useState(false);
  const studyPomodoroLink = useRef<PomodoroLink | null>(null);
  const registerStudyPomodoroLink = useCallback((send: PomodoroLink | null) => { studyPomodoroLink.current = send; }, []);
  // 自习室里一起听：我点了播放 / 暂停 / 换歌就发给 TA；收到 TA 的就照着放（不再发回去）
  const studyMusicLink = useRef<MusicLink | null>(null);
  const registerStudyMusicLink = useCallback((send: MusicLink | null) => { studyMusicLink.current = send; }, []);
  // 专注时自动最小化窗口（桌面版）：开始专注就收起，休息或暂停时恢复；橙子钟窗口里可以关掉
  const [focusMinimize, setFocusMinimize] = useState(() => typeof window === "undefined" || window.localStorage.getItem(FOCUS_MINIMIZE_KEY) !== "0");
  const focusWasRunning = useRef<boolean | null>(null);
  const pendingStudyPomodoro = useRef<PomodoroSignalType | null>(null);
  const [plannerOrigin, setPlannerOrigin] = useState<DOMRect | null>(null);
  const [planner, setPlanner] = useState<PlannerState>(INITIAL_PLANNER);
  const [plannerReady, setPlannerReady] = useState(false);
  const [plannerNow, setPlannerNow] = useState(Date.now());
  const rewardOrigin = useRef<(Point & { at: number }) | null>(null);
  const previousBerries = useRef<number | null>(null);
  const plannerHour = Math.floor(plannerNow / 3_600_000);
  const roomRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const backgroundAudioRef = useRef<HTMLAudioElement>(null);
  const backgroundEnabled = useRef(true);
  const musicSource = useRef<"background" | "vinyl">("background");
  const vinylSelection = useRef(0);
  const vinylOrigin = useRef<"me" | "partner">("me");
  // 网易云歌单：打开时先把前面一批歌的播放地址取好；正在放的那首之后的几首和上一首也提前取好（切歌、自动下一首时不用等）
  useEffect(() => {
    const netease = window.gameUpdater?.netease;
    if (!netease || !playlist) return;
    const ids = playlist.tracks.filter((track) => track.neteaseAccount).map((track) => track.id);
    const at = currentTrack ? ids.indexOf(currentTrack.id) : -1;
    const wanted = at >= 0 ? [...ids.slice(at + 1, at + 4), ...ids.slice(Math.max(0, at - 1), at)] : ids.slice(0, 30);
    if (wanted.length) void netease.prefetch(wanted).catch(() => undefined);
  }, [playlist, currentTrack]);
  const vinylRequest = useRef(0);
  const forestDialogRef = useRef<HTMLDialogElement>(null);
  const pomodoroAudioContextRef = useRef<AudioContext | null>(null);
  const recoveringVinylRequest = useRef<number | null>(null);
  const lastPlaybackRecovery = useRef<{ trackId: number; attemptedAt: number } | null>(null);
  const sceneCanvasRef = useRef<HTMLCanvasElement>(null);
  const walkingTimer = useRef<number | undefined>(undefined);
  const motionFrame = useRef(0);
  const liveWalk = useRef<{ point: Point; speed: number; stride: number } | null>(null);
  const headShakeTimer = useRef<number | undefined>(undefined);
  const lastWanderAt = useRef(0);
  const sleepInterruptReadyAt = useRef(0);
  const animationImages = useRef<HTMLImageElement[]>([]);
  const scratchTimer = useRef<number | undefined>(undefined);
  const mixingTimer = useRef<number | undefined>(undefined);
  const pouringTimer = useRef<number | undefined>(undefined);
  const ingredientPurchaseLock = useRef(false);
  const mixingTransactionLock = useRef(false);
  const historyLoadLock = useRef(false);
  const checkinSaveLock = useRef(false);
  const legacyJournal = useRef<{ lastCheckin: string | null; lastActivity: string | null }>({ lastCheckin: null, lastActivity: null });
  const handledPomodoroDeadline = useRef<number | null>(null);
  const desiredCatStatus = getCatStatus(game.energy, game.sleepiness);
  const sceneAsset = getChristmasSceneAsset(game.scene, timePeriod);
  useRoomDepth(roomRef, walking);

  useEffect(() => {
    const timer = window.setTimeout(() => {
    const now = new Date();
    const current = localDate(now);
    setToday(current);
    setDateLabel(now.toLocaleDateString("zh-CN", { month: "long", day: "numeric", weekday: "short" }));
    const savedCategory = readPersisted("berry-journal-category") as JournalCategory | null;
    if (journalCategories.some((item) => item.name === savedCategory)) setCategory(savedCategory!);

    const saved = readPersisted("berry-workout-game");
    let savedDeviceId = readPersisted("berry-workout-device");
    if (!savedDeviceId) {
      savedDeviceId = crypto.randomUUID();
      writePersisted("berry-workout-device", savedDeviceId);
    }
    setDeviceId(savedDeviceId);
    try { setPlanner(normalizePlanner(JSON.parse(readPersisted(PLANNER_STORAGE_KEY) ?? "null"))); } catch { setPlanner(INITIAL_PLANNER); }
    setPlannerReady(true);
    if (readPersisted(LEGACY_PHOTO_BOARD_KEY) !== null) removePersisted(LEGACY_PHOTO_BOARD_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Partial<GameState> & { food?: number };
        const legacyFood = typeof parsed.food === "number" ? parsed.food : INITIAL_INVENTORY.driedFish;
        const inventory = { ...INITIAL_INVENTORY, ...(parsed.inventory ?? {}) };
        const ingredientInventory = Object.fromEntries((Object.keys(INITIAL_INGREDIENT_INVENTORY) as StockedIngredientId[]).map((id) => [
          id,
          Math.max(0, Number(parsed.ingredientInventory?.[id] ?? 0)),
        ])) as IngredientInventory;
        const initialCocktailCollection = createInitialCocktailCollection();
        const cocktailCollection = Object.fromEntries(cocktailRecipes.map((recipe) => [
          recipe.id,
          { ...initialCocktailCollection[recipe.id], ...(parsed.cocktailCollection?.[recipe.id] ?? {}) },
        ])) as CocktailCollection;
        const cocktailInventory = Object.fromEntries(cocktailRecipes.map((recipe) => [
          recipe.id,
          Math.max(0, Number(parsed.cocktailInventory?.[recipe.id] ?? (cocktailCollection[recipe.id].unlocked ? 1 : 0))),
        ])) as CocktailInventory;
        const scene: SceneId = parsed.scene === "yard" ? "yard" : "room";
        if (!parsed.inventory) inventory.driedFish = legacyFood;
        const activePet = parsed.pet ?? "mitao";
        const sceneObstacles = scene === "yard" ? YARD_OBSTACLES : ROOM_FIXED_OBSTACLES;
        const activePosition = clampToScene(parsed.catPosition ?? INITIAL_GAME.catPosition, scene, sceneObstacles);
        const petPositions = Object.fromEntries((Object.keys(INITIAL_GAME.petPositions) as PetId[]).map((id) => [
          id,
          clampToScene(parsed.petPositions?.[id] ?? INITIAL_GAME.petPositions[id], "room", ROOM_FIXED_OBSTACLES),
        ])) as Record<PetId, Point>;
        const purchased = Array.isArray(parsed.purchased) ? parsed.purchased : [];
        const furniturePositions = arrangeFurniture(purchased, parsed.furniturePositions) ?? arrangeFurniture(purchased) ?? DEFAULT_FURNITURE_POSITIONS;
        const merged: GameState = {
          ...INITIAL_GAME,
          ...parsed,
          inventory,
          ingredientInventory,
          cocktailCollection,
          cocktailInventory,
          gameSchemaVersion: 10,
          pet: activePet,
          purchased,
          adoptedPets: Array.isArray(parsed.adoptedPets) && parsed.adoptedPets.length ? parsed.adoptedPets : [activePet],
          petNames: { ...INITIAL_GAME.petNames, ...(parsed.petNames ?? {}) },
          petStats: { ...INITIAL_GAME.petStats, ...(parsed.petStats ?? {}) },
          catPosition: activePosition,
          petPositions: { ...petPositions, [activePet]: activePosition },
          petSleep: Object.fromEntries((["mitao", "doubao", "xueqiu"] as PetId[]).map((id) => {
            const savedSleep = parsed.petSleep?.[id];
            return [id, {
              endsAt: savedSleep?.endsAt ?? (id === activePet ? parsed.sleepEndsAt ?? null : null),
              rest: savedSleep?.rest ?? (id === activePet ? parsed.sleepRest ?? 0 : 0),
              furnitureId: savedSleep?.furnitureId ?? (id === activePet ? parsed.catFurniture ?? null : null),
            }];
          })) as Record<PetId, PetSleep>,
          furniturePositions,
          bowlPosition: normalizeBowlPosition(parsed.bowlPosition),
          scene,
          farmPlots: Array.from({ length: 12 }, (_, index) => parsed.farmPlots?.[index] ?? null),
          seeds: { ...INITIAL_SEEDS, ...(parsed.seeds ?? {}) },
          produce: { ...INITIAL_PRODUCE, ...(parsed.produce ?? {}) },
          groceries: { ...INITIAL_GROCERIES, ...(parsed.groceries ?? {}) },
          seasonings: readSeasonings(parsed.seasonings),
          pomodoro: normalizePomodoro(parsed.pomodoro, current),
        };
        if (parsed.statModelVersion !== 2) {
          merged.sleepiness = 100 - clamp(merged.sleepiness, 0, 100);
          merged.statModelVersion = 2;
        }
        merged.streak = getJournalStreak(merged.lastCheckin, merged.streak, current);
        const nowMs = now.getTime();
        merged.statsUpdatedAt = typeof parsed.statsUpdatedAt === "number" && parsed.statsUpdatedAt > 0 ? parsed.statsUpdatedAt : nowMs;
        const sleepingPets = (Object.keys(merged.petSleep) as PetId[])
          .filter((id) => merged.petSleep[id].endsAt && getSleepRemainingMs(merged.petSleep[id].endsAt, nowMs) > 0)
          .sort((left, right) => (merged.petSleep[left].endsAt ?? 0) - (merged.petSleep[right].endsAt ?? 0));
        const restFurniture = furnitureItems.filter((item) => item.rest && merged.purchased.includes(item.id));
        const occupiedBeds = new Set<string>();
        for (const id of sleepingPets) {
          const sleep = merged.petSleep[id];
          let furnitureId = sleep.furnitureId;
          if (!furnitureId) {
            const petPosition = id === merged.pet ? merged.catPosition : merged.petPositions[id];
            const nearestBed = restFurniture.map((item) => {
              const target = getFurnitureTarget(merged.furniturePositions[item.id], item.standHeight);
              return { id: item.id, distance: Math.hypot(target.x - petPosition.x, target.y - petPosition.y) };
            }).sort((left, right) => left.distance - right.distance)[0];
            if (nearestBed && (restFurniture.length === 1 || nearestBed.distance < 8)) furnitureId = nearestBed.id;
          }
          if (furnitureId && occupiedBeds.has(furnitureId)) {
            merged.petSleep[id] = { endsAt: null, rest: 0, furnitureId: null };
            merged.petPositions[id] = ROOMMATE_POSITIONS[id];
            if (id === merged.pet) merged.catPosition = ROOMMATE_POSITIONS[id];
            continue;
          }
          merged.petSleep[id] = { ...sleep, furnitureId: furnitureId ?? null };
          if (furnitureId) {
            occupiedBeds.add(furnitureId);
            const bed = restFurniture.find((item) => item.id === furnitureId);
            const savedPosition = parsed.furniturePositions?.[furnitureId];
            const position = merged.furniturePositions[furnitureId];
            if (bed && (position.x !== savedPosition?.x || position.y !== savedPosition?.y)) {
              const target = getFurnitureTarget(position, bed.standHeight);
              if (id !== merged.pet || scene === "room") merged.petPositions[id] = target;
              if (id === merged.pet && scene === "room") merged.catPosition = target;
            }
          }
        }
        for (const id of Object.keys(merged.petSleep) as PetId[]) {
          const sleep = merged.petSleep[id];
          if (id === merged.pet || !sleep.endsAt || getSleepRemainingMs(sleep.endsAt, nowMs) > 0) continue;
          const stats = merged.petStats[id];
          const settled = settlePetSleep(stats.energy, stats.sleepiness, stats.statsUpdatedAt, sleep.endsAt, sleep.rest, nowMs);
          merged.petStats[id] = { energy: settled.energy, sleepiness: settled.sleepiness, statsUpdatedAt: settled.statsUpdatedAt };
          merged.petSleep[id] = { endsAt: null, rest: 0, furnitureId: null };
        }
        const activeSleep = merged.petSleep[merged.pet];
        merged.sleepEndsAt = activeSleep.endsAt;
        merged.sleepRest = activeSleep.rest;
        const sleepRemaining = getSleepRemainingMs(merged.sleepEndsAt, nowMs);
        if (merged.sleepEndsAt && sleepRemaining === 0) {
          const settled = settlePetSleep(merged.energy, merged.sleepiness, merged.statsUpdatedAt, merged.sleepEndsAt, merged.sleepRest, nowMs);
          merged.energy = settled.energy;
          merged.sleepiness = settled.sleepiness;
          merged.statsUpdatedAt = settled.statsUpdatedAt;
          merged.petSleep[merged.pet] = { endsAt: null, rest: 0, furnitureId: null };
          merged.catFurniture = null;
          merged.sleepEndsAt = null;
          merged.sleepRest = 0;
        } else if (sleepRemaining > 0) {
          merged.catFurniture = activeSleep.furnitureId;
          merged.statsUpdatedAt = nowMs;
          setResting(true);
          setSleepRemainingMs(sleepRemaining);
        } else {
          Object.assign(merged, decayPetStatsByTime(merged.energy, merged.sleepiness, merged.statsUpdatedAt, nowMs));
        }
        merged.petStats[merged.pet] = { energy: merged.energy, sleepiness: merged.sleepiness, statsUpdatedAt: merged.statsUpdatedAt };
        legacyJournal.current = { lastCheckin: merged.lastCheckin, lastActivity: merged.lastActivity };
        setGame(merged);
        setInspectedPetId(merged.pet);
      } catch {
        setGame({ ...INITIAL_GAME, pomodoro: normalizePomodoro(undefined, current) });
      }
    } else setGame({ ...INITIAL_GAME, statsUpdatedAt: now.getTime(), pomodoro: normalizePomodoro(undefined, current) });
    setNotificationPermission("Notification" in window ? Notification.permission : "unsupported");
    if (window.sessionStorage.getItem("oh-backup-imported") === "yes") {
      window.sessionStorage.removeItem("oh-backup-imported");
      queueMicrotask(() => setToast("备份已完整导入，Windows 数据已在这台电脑恢复"));
    }
    const savedSoundOn = window.localStorage.getItem(SOUND_ENABLED_KEY) !== "0";
    setSoundOn(savedSoundOn);
    setSoundEnabled(savedSoundOn);
    setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const syncDate = () => {
      const now = new Date();
      const date = localDate(now);
      setToday(date);
      setDateLabel(now.toLocaleDateString("zh-CN", { month: "long", day: "numeric", weekday: "short" }));
      setGame((current) => {
        const streak = getJournalStreak(current.lastCheckin, current.streak, date);
        const pomodoro = rollPomodoroDay(current.pomodoro, date);
        return streak === current.streak && pomodoro === current.pomodoro ? current : { ...current, streak, pomodoro };
      });
    };
    const timer = window.setInterval(syncDate, 30_000);
    const syncVisibleDate = () => { if (document.visibilityState === "visible") syncDate(); };
    window.addEventListener("focus", syncDate);
    document.addEventListener("visibilitychange", syncVisibleDate);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", syncDate);
      document.removeEventListener("visibilitychange", syncVisibleDate);
    };
  }, [ready]);

  useEffect(() => {
    let cancelled = false;
    fetchPlaylist()
      .then((data) => { if (!cancelled) setPlaylist(data); })
      .catch((error) => { if (!cancelled) setToast(error instanceof Error ? error.message : "歌单载入失败"); })
      .finally(() => { if (!cancelled) setPlaylistLoading(false); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    liveVolume.current = volume;
    if (audioRef.current) audioRef.current.volume = toPlaybackVolume(volume) * globeGain.current;
  }, [volume]);

  useEffect(() => {
    const audio = backgroundAudioRef.current;
    if (!audio) return;
    audio.volume = BACKGROUND_MUSIC_VOLUME;
    const playOnFirstInteraction = (event: Event) => {
      if (!event.isTrusted || (event.target instanceof Element && event.target.closest(".christmas-music-toggle"))) return;
      if (backgroundEnabled.current && musicSource.current === "background" && audio.paused) {
        void audio.play().catch(() => undefined);
      }
    };
    void audio.play().catch(() => undefined);
    window.addEventListener("click", playOnFirstInteraction);
    window.addEventListener("keydown", playOnFirstInteraction);
    return () => {
      window.removeEventListener("click", playOnFirstInteraction);
      window.removeEventListener("keydown", playOnFirstInteraction);
    };
  }, []);

  useEffect(() => {
    if (!ready || !deviceId) return;
    let cancelled = false;
    const loadHistory = async () => {
      if (navigator.userAgent.includes("BerryWorkoutDesktop")) {
        const records = (JSON.parse(readPersisted("berry-workout-history") ?? "[]") as (CheckinRecord & { activity?: string })[]).map((record) => ({
          ...record,
          content: record.content ?? record.activity ?? "",
          category: record.category ?? "其他",
          rating: record.rating ?? null,
          reward: record.reward ?? null,
          createdAt: record.createdAt ?? `${record.date}T00:00:00`,
          photo: record.photo ?? null,
        }));
        if (!cancelled) { setHistory(records); setHistoryReady(true); }
        return;
      }
      try {
        const response = await fetch(`/api/checkins?device=${encodeURIComponent(deviceId)}`);
        if (!response.ok) throw new Error();
        const data = await response.json() as HistoryBatch;
        let records = data.records;
        const legacy = legacyJournal.current;
        if (!records.length && legacy.lastCheckin && legacy.lastActivity) {
          const migrated = await fetch("/api/checkins", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ deviceId, date: legacy.lastCheckin, content: legacy.lastActivity, category: "其他", rating: null, reward: null }),
          });
          if (migrated.ok) {
            records = [(await migrated.json() as { record: CheckinRecord }).record];
            data.total = 1;
            data.totalDays = 1;
          }
        }
        if (!cancelled) {
          setHistory(records);
          setHistoryMeta({ total: data.total, totalDays: data.totalDays, nextCursor: data.nextCursor });
          setHistoryReady(true);
        }
      } catch {
        if (!cancelled) { setHistoryError(true); setToast("历史记录暂时无法载入，请重试"); }
      }
    };
    loadHistory();
    return () => { cancelled = true; };
  }, [deviceId, ready, historyRetry]);

  useEffect(() => {
    const syncTimePeriod = () => setTimePeriod(getFoshanTimePeriod());
    syncTimePeriod();
    const timer = window.setInterval(syncTimePeriod, 15_000);
    document.addEventListener("visibilitychange", syncTimePeriod);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", syncTimePeriod);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const labels: Record<WeatherKind, string> = { clear: "晴", cloudy: "多云", rain: "小雨", thunderstorm: "雷暴雨" };
    const syncWeather = async () => {
      try {
        const response = await fetch("https://api.open-meteo.com/v1/forecast?latitude=23.0215&longitude=113.1214&current=weather_code,cloud_cover,precipitation&timezone=Asia%2FShanghai", { cache: "no-store" });
        if (!response.ok) throw new Error();
        const data = await response.json() as { current: { weather_code: number; cloud_cover: number; precipitation: number } };
        const kind = getWeatherKind(data.current.weather_code, data.current.precipitation, data.current.cloud_cover);
        if (!cancelled) {
          setWeather({ kind, label: labels[kind] });
          if (kind === "rain" || kind === "thunderstorm") setGame((current) => ({ ...current, farmPlots: waterUnwateredPlots(current.farmPlots) }));
        }
      } catch {
        try {
          const response = await fetch("https://wttr.in/Foshan?format=j1", { cache: "no-store" });
          if (!response.ok) throw new Error();
          const data = await response.json() as { current_condition: Array<{ cloudcover: string; precipMM: string; weatherDesc: Array<{ value: string }> }> };
          const current = data.current_condition[0];
          const description = current.weatherDesc[0]?.value.toLowerCase() ?? "";
          const code = description.includes("thunder") ? 95 : description.includes("rain") || description.includes("drizzle") || description.includes("shower") ? 61 : description.includes("cloud") || description.includes("overcast") ? 3 : 0;
          const kind = getWeatherKind(code, Number(current.precipMM), Number(current.cloudcover));
          if (!cancelled) {
            setWeather({ kind, label: labels[kind] });
            if (kind === "rain" || kind === "thunderstorm") setGame((current) => ({ ...current, farmPlots: waterUnwateredPlots(current.farmPlots) }));
          }
        } catch {
          // Keep the last successfully synced weather instead of replacing it with an error state.
        }
      }
    };
    syncWeather();
    const syncWhenVisible = () => {
      if (document.visibilityState === "visible") void syncWeather();
    };
    const timer = window.setInterval(syncWeather, 5 * 60 * 1000);
    window.addEventListener("focus", syncWeather);
    window.addEventListener("online", syncWeather);
    document.addEventListener("visibilitychange", syncWhenVisible);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", syncWeather);
      window.removeEventListener("online", syncWeather);
      document.removeEventListener("visibilitychange", syncWhenVisible);
    };
  }, []);

  // Walking moves the cat every animation frame; saving each frame made the desktop app rewrite its save
  // file sixty times a second, so position updates are batched until the walk settles.
  useEffect(() => {
    if (!ready) return;
    if (!walking) { writePersisted("berry-workout-game", JSON.stringify(game)); return; }
    const timer = window.setTimeout(() => writePersisted("berry-workout-game", JSON.stringify(game)), 400);
    return () => window.clearTimeout(timer);
  }, [game, ready, walking]);

  useEffect(() => {
    if (plannerReady) writePersisted(PLANNER_STORAGE_KEY, JSON.stringify(planner));
  }, [planner, plannerReady]);

  // Any rise in strawberries flies from where it was earned (or the screen centre) to the counter.
  useEffect(() => {
    if (!ready) return;
    const previous = previousBerries.current;
    previousBerries.current = game.berries;
    const origin = rewardOrigin.current && Date.now() - rewardOrigin.current.at < 8000 ? rewardOrigin.current : null;
    rewardOrigin.current = null;
    if (previous === null || game.berries <= previous) return;
    const counter = document.querySelector<HTMLElement>('[data-counter="berries"]');
    if (!counter) return;
    launchRewardFlight(origin ? { x: origin.x, y: origin.y } : { x: window.innerWidth / 2, y: window.innerHeight / 2 }, counter, game.berries - previous);
  }, [game.berries, ready]);

  // Development builds only: Alt+Shift+R replays the reward flight without changing any strawberries.
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const replay = (event: KeyboardEvent) => {
      if (!event.altKey || !event.shiftKey || event.code !== "KeyR") return;
      const counter = document.querySelector<HTMLElement>('[data-counter="berries"]');
      if (counter) launchRewardFlight({ x: window.innerWidth / 2, y: window.innerHeight * .6 }, counter, 6);
    };
    window.addEventListener("keydown", replay);
    return () => window.removeEventListener("keydown", replay);
  }, []);

  useEffect(() => {
    if (!plannerOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [plannerOpen]);

  useEffect(() => {
    const tick = () => setPlannerNow(Date.now());
    tick();
    const timer = window.setInterval(tick, plannerOpen ? 15_000 : 60_000);
    window.addEventListener("focus", tick);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", tick); };
  }, [plannerOpen]);

  useEffect(() => {
    if (!plannerReady) return;
    const reminders = upcomingReminders(planner, Date.now()).slice(0, 40);
    const desktopPlanner = window.gameUpdater?.planner;
    if (desktopPlanner) { desktopPlanner.scheduleReminders(reminders); return; }
    const timers = reminders.map((reminder) => window.setTimeout(() => {
      setToast(`${reminder.title}${reminder.body ? ` · ${reminder.body}` : ""}`);
      if ("Notification" in window && Notification.permission === "granted") new Notification(reminder.title, { body: reminder.body });
    }, reminder.at - Date.now()));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [planner, plannerReady, plannerHour]);

  useEffect(() => {
    const desktopPomodoro = window.gameUpdater?.pomodoro;
    if (!ready || game.pomodoro.status !== "running" || game.pomodoro.endsAt === null) {
      desktopPomodoro?.cancel();
      return;
    }
    const updatePomodoroNow = () => setPomodoroNow(Date.now());
    handledPomodoroDeadline.current = handledPomodoroDeadline.current === game.pomodoro.endsAt
      ? handledPomodoroDeadline.current
      : null;
    desktopPomodoro?.schedule(game.pomodoro.endsAt, game.pomodoro.phase);
    updatePomodoroNow();
    const timer = window.setInterval(updatePomodoroNow, 250);
    window.addEventListener("focus", updatePomodoroNow);
    document.addEventListener("visibilitychange", updatePomodoroNow);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", updatePomodoroNow);
      document.removeEventListener("visibilitychange", updatePomodoroNow);
    };
  }, [game.pomodoro.endsAt, game.pomodoro.phase, game.pomodoro.status, ready]);

  useEffect(() => {
    const desktopPomodoro = window.gameUpdater?.pomodoro;
    if (!desktopPomodoro) return;
    return desktopPomodoro.onFinished(() => setPomodoroNow(Date.now()));
  }, []);

  useEffect(() => {
    const deadline = game.pomodoro.endsAt;
    if (!ready || game.pomodoro.status !== "running" || deadline === null || pomodoroNow < deadline || handledPomodoroDeadline.current === deadline) return;
    handledPomodoroDeadline.current = deadline;
    const currentDate = localDate(new Date(pomodoroNow));
    const result = settlePomodoro(game.pomodoro, currentDate, pomodoroNow);
    queueMicrotask(() => {
      if (result.reward) markRewardOrigin(document.querySelector(".pomodoro-primary") ?? document.querySelector(".pomodoro-dock"));
      setGame((current) => current.pomodoro.endsAt === deadline ? {
        ...current,
        berries: current.berries + result.reward,
        pomodoro: settlePomodoro(current.pomodoro, currentDate, pomodoroNow).state,
      } : current);

      if (result.event === "focus") {
        setToast(result.juiceBonus ? `专注完成！获得草莓 ${result.reward}（含橙汁加成 +${result.juiceBonus}），树上的橙子熟了` : `专注完成！获得草莓 ${POMODORO_REWARD}，树上的橙子熟了，休息 5 分钟吧`);
        setPomodoroAlert("focus");
        playPomodoroChime("focus");
        if (!window.gameUpdater?.pomodoro && "Notification" in window && Notification.permission === "granted") {
          new Notification("专注完成 · 草莓到账", { body: `完成 1 个橙子专注循环，获得 ${result.reward} 颗草莓和 1 个橙子。现在休息 5 分钟吧！` });
        }
      } else if (result.event === "break") {
        setToast("休息结束，可以开始下一次专注啦");
        setPomodoroAlert("break");
        playPomodoroChime("break");
        if (!window.gameUpdater?.pomodoro && "Notification" in window && Notification.permission === "granted") {
          new Notification("休息结束", { body: "新的 25 分钟专注已经准备好。" });
        }
      }
    });
  }, [game.pomodoro, pomodoroNow, ready]);

  useEffect(() => {
    const updateFarm = () => setFarmNow(Date.now());
    const timer = window.setInterval(updateFarm, 60_000);
    window.addEventListener("focus", updateFarm);
    document.addEventListener("visibilitychange", updateFarm);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", updateFarm);
      document.removeEventListener("visibilitychange", updateFarm);
    };
  }, []);

  useEffect(() => {
    if (!game.cooking) return;
    const updateCooking = () => setKitchenNow(Date.now());
    updateCooking();
    const timer = window.setInterval(updateCooking, 1000);
    return () => window.clearInterval(timer);
  }, [game.cooking]);

  useEffect(() => {
    if (!ready || !game.cooking || kitchenNow < game.cooking.endsAt) return;
    const dish = cookedDishes.find((item) => item.id === game.cooking?.dishId);
    if (!dish) return;
    const timer = window.setTimeout(() => {
      setGame((current) => current.cooking?.dishId === dish.id ? {
        ...current,
        cooking: null,
        inventory: { ...current.inventory, [dish.id]: current.inventory[dish.id] + 1 },
      } : current);
      setToast(`${dish.name}做好啦，成品已放进背包`);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [game.cooking, kitchenNow, ready]);

  useEffect(() => {
    const updater = window.gameUpdater;
    if (!updater) return;
    const unsubscribe = updater.onStatus(setDesktopUpdate);
    void updater.version().then((version) => {
      if (version === RELEASE_VERSION + ".0" && readPersisted("berry-workout-release-notes-seen") !== RELEASE_VERSION) setShowReleaseNotes(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!ready || resting) return;
    const syncStats = () => setGame((current) => ({
      ...current,
      ...decayPetStatsByTime(current.energy, current.sleepiness, current.statsUpdatedAt),
    }));
    syncStats();
    const timer = window.setInterval(syncStats, PET_STAT_DECAY_MS);
    const syncVisibleStats = () => { if (document.visibilityState === "visible") syncStats(); };
    window.addEventListener("focus", syncStats);
    document.addEventListener("visibilitychange", syncVisibleStats);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", syncStats);
      document.removeEventListener("visibilitychange", syncVisibleStats);
    };
  }, [ready, resting]);

  useEffect(() => {
    if (!ready) return;
    const updateSleep = () => {
      const now = Date.now();
      const activeSleep = game.petSleep[game.pet] ?? INITIAL_GAME.petSleep[game.pet];
      const activeRemaining = getSleepRemainingMs(activeSleep.endsAt, now);
      const completedPets = (Object.keys(game.petSleep) as PetId[]).filter((id) => {
        const sleep = game.petSleep[id];
        return Boolean(sleep.endsAt && getSleepRemainingMs(sleep.endsAt, now) === 0);
      });
      setSleepNow(now);
      setSleepRemainingMs(activeRemaining);
      setResting(activeRemaining > 0);
      if (activeRemaining === 0) setInterruptConfirm(false);
      if (!completedPets.length) return;
      setGame((current) => {
        let energy = current.energy;
        let sleepiness = current.sleepiness;
        let statsUpdatedAt = current.statsUpdatedAt;
        const petStats = { ...current.petStats };
        const petSleep = { ...current.petSleep };
        for (const id of Object.keys(current.petSleep) as PetId[]) {
          const sleep = current.petSleep[id];
          if (!sleep.endsAt || getSleepRemainingMs(sleep.endsAt, now) > 0) continue;
          if (id === current.pet) {
            const settled = settlePetSleep(current.energy, current.sleepiness, current.statsUpdatedAt, sleep.endsAt, sleep.rest, now);
            energy = settled.energy;
            sleepiness = settled.sleepiness;
            statsUpdatedAt = settled.statsUpdatedAt;
            petStats[id] = { energy, sleepiness, statsUpdatedAt };
          } else {
            const stats = current.petStats[id];
            const settled = settlePetSleep(stats.energy, stats.sleepiness, stats.statsUpdatedAt, sleep.endsAt, sleep.rest, now);
            petStats[id] = { energy: settled.energy, sleepiness: settled.sleepiness, statsUpdatedAt: settled.statsUpdatedAt };
          }
          petSleep[id] = { endsAt: null, rest: 0, furnitureId: null };
        }
        const currentActiveSleep = petSleep[current.pet] ?? INITIAL_GAME.petSleep[current.pet];
        return {
          ...current,
          energy,
          sleepiness,
          statsUpdatedAt,
          petStats,
          petSleep,
          catFurniture: completedPets.includes(current.pet) ? null : current.catFurniture,
          sleepEndsAt: currentActiveSleep.endsAt,
          sleepRest: currentActiveSleep.rest,
        };
      });
      if (completedPets.includes(game.pet)) setToast(`${game.petNames[game.pet]}睡醒啦，困倦值降低 ${activeSleep.rest}`);
    };
    updateSleep();
    if (!Object.values(game.petSleep).some((sleep) => sleep.endsAt)) return;
    const timer = window.setInterval(updateSleep, 1000);
    return () => window.clearInterval(timer);
  }, [game.pet, game.petNames, game.petSleep, ready]);

  useEffect(() => {
    if (!ready || game.scene !== "room" || game.adoptedPets.length < 2) return;
    const updateRoommateAnimations = () => setRoommateAnimationNow(Date.now());
    const timer = window.setInterval(updateRoommateAnimations, 120);
    return () => window.clearInterval(timer);
  }, [game.adoptedPets.length, game.scene, ready]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const frames = ["/game/food-bowl-empty.png", ...pets.flatMap((item) => [item.idle, item.idleBreathe, item.sleep, item.wake, item.walkSheet, ...item.wakeYawnFrames, ...item.walkFrames, ...item.groomFrames, ...item.scratchFrames])];
    animationImages.current = frames.map((src) => {
      const image = new Image();
      image.src = src;
      image.decode().catch(() => undefined);
      return image;
    });
    return () => { animationImages.current = []; };
  }, []);

  useEffect(() => {
    const image = new Image();
    image.src = getChristmasSceneAsset(game.scene === "room" ? "yard" : "room", timePeriod);
    image.decode().catch(() => undefined);
  }, [game.scene, timePeriod]);

  useEffect(() => {
    if (game.scene !== "room") return;
    const canvas = sceneCanvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const image = new Image();
    let cancelled = false;
    image.onload = () => {
      if (cancelled) return;
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      context.imageSmoothingEnabled = false;
      context.drawImage(image, 0, 0);
    };
    image.onerror = () => {
      if (!cancelled && !image.src.endsWith(CHRISTMAS_ROOM_FALLBACK)) image.src = CHRISTMAS_ROOM_FALLBACK;
    };
    image.src = sceneAsset;
    return () => { cancelled = true; };
  }, [game.scene, sceneAsset]);

  // While walking, walkCatTo sets the leg frame from distance travelled; at rest it returns to the stance frame.
  useEffect(() => {
    if (walking && !walkSettling) return;
    const timer = window.setTimeout(() => setWalkFrame(0), 0);
    return () => window.clearTimeout(timer);
  }, [walking, walkSettling]);

  useEffect(() => {
    if (!scratching) return;
    let frame = 0;
    scratchTimer.current = window.setInterval(() => {
      frame += 1;
      if (frame >= 8) {
        window.clearInterval(scratchTimer.current);
        setScratchFrame(0);
        setScratching(false);
        return;
      }
      setScratchFrame(frame % 4);
    }, 180);
    return () => window.clearInterval(scratchTimer.current);
  }, [scratching]);

  useEffect(() => {
    if (feedingBusy || game.scene !== "room" || !game.purchased.includes("yarnBasket") || overlay || decorating || walking || resting || lounging || wakingUp || scratching) return;
    const timer = window.setInterval(() => {
      if (Math.random() >= .2) return;
      const item = furnitureItems.find((furniture) => furniture.id === "yarnBasket")!;
      moveCatToFurniture(item, game.furniturePositions.yarnBasket ?? DEFAULT_FURNITURE_POSITIONS.yarnBasket);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [feedingBusy, decorating, game.catFurniture, game.catPosition.x, game.catPosition.y, game.energy, game.furniturePositions.yarnBasket, game.pet, game.purchased, game.scene, lounging, overlay, resting, scratching, wakingUp, walking]);

  useEffect(() => {
    const chance = WANDER_CHANCE[getCatStatLevel(game.energy)];
    // Only stroll from a calm idle on the floor, never in the middle of a status animation.
    if (!chance || !ready || !statusIdle || game.scene !== "room" || game.catFurniture || overlay || decorating || sceneTransition || dragging
      || feedingBusy || petting || walking || resting || lounging || wakingUp || scratching || !canPetMove(game.energy)) return;
    const cooldown = Math.max(0, WANDER_COOLDOWN_MS - (Date.now() - lastWanderAt.current));
    const timer = window.setTimeout(() => {
      if (Math.random() < chance) wanderNearby();
    }, cooldown + 2000 + Math.random() * 3000);
    return () => window.clearTimeout(timer);
  }, [decorating, dragging, feedingBusy, game.catFurniture, game.energy, game.pet, game.scene, lounging, overlay, petting, ready, resting, sceneTransition, scratching, statusIdle, wakingUp, walking]);

  useEffect(() => {
    if (!wakingUp) return;
    let frame = 0;
    const timer = window.setInterval(() => {
      frame += 1;
      if (frame >= WAKE_SEQUENCE_LENGTH) {
        window.clearInterval(timer);
        setWakeFrame(0);
        setWakingUp(false);
        setStatusIdle(true);
        setToast("已经打完哈欠，可以继续活动了");
        return;
      }
      setWakeFrame(frame);
    }, 280);
    return () => window.clearInterval(timer);
  }, [wakingUp]);

  useEffect(() => {
    if (feedingBusy || overlay || walking || decorating || resting || lounging || scratching || wakingUp) return;
    if (statusIdle) {
      const timer = window.setTimeout(() => {
        if (desiredCatStatus !== catStatus) {
          setStatusTransition(getCatStatusTransition(catStatus, desiredCatStatus));
          setStatusTransitionTarget(desiredCatStatus);
        }
        setStatusFrame(0);
        setStatusIdle(false);
      }, STATUS_IDLE_MS);
      return () => window.clearTimeout(timer);
    }
    const frames = statusTransition ?? CAT_STATUS_ANIMATIONS[catStatus].frames;
    const currentFrame = frames[statusFrame] ?? frames[0];
    const timer = window.setTimeout(() => {
      if (statusFrame < frames.length - 1) {
        setStatusFrame((frame) => frame + 1);
        return;
      }
      if (statusTransition) {
        setCatStatus(statusTransitionTarget ?? desiredCatStatus);
        setStatusTransition(null);
        setStatusTransitionTarget(null);
        setStatusFrame(0);
        setStatusIdle(true);
        return;
      }
      setStatusFrame(0);
      setStatusIdle(true);
    }, currentFrame.duration);
    return () => window.clearTimeout(timer);
  }, [feedingBusy, catStatus, decorating, desiredCatStatus, lounging, overlay, resting, scratching, statusFrame, statusIdle, statusTransition, statusTransitionTarget, wakingUp, walking]);

  useEffect(() => {
    if (game.scene !== "room" || overlay || decorating || sceneTransition || globeOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (forestDialogRef.current?.open || (event.target instanceof HTMLElement && event.target.closest("input, textarea, [contenteditable='true']"))) return;
      const moves: Record<string, Point> = {
        ArrowLeft: { x: -3, y: 0 }, a: { x: -3, y: 0 }, A: { x: -3, y: 0 },
        ArrowRight: { x: 3, y: 0 }, d: { x: 3, y: 0 }, D: { x: 3, y: 0 },
        ArrowUp: { x: 0, y: -3 }, w: { x: 0, y: -3 }, W: { x: 0, y: -3 },
        ArrowDown: { x: 0, y: 3 }, s: { x: 0, y: 3 }, S: { x: 0, y: 3 },
      };
      const move = moves[event.key];
      if (!move) return;
      event.preventDefault();
      if (feedingRef.current.phase !== "IDLE") return;
      if (resting) {
        requestSleepInterrupt();
        return;
      }
      if (refuseMovement()) return;
      const position = readCatPosition(game.pet);
      walkCatTo({ x: position.x + move.x, y: position.y + move.y });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [decorating, game.pet, game.purchased, game.furniturePositions, game.catFurniture, game.energy, game.scene, globeOpen, overlay, resting, sceneTransition, sleepRemainingMs, wakingUp]);

  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOverlay(null);
      setSeedStorageOpen(false);
      setSelectedSeed(null);
      setSeedTrayOpen(false);
    };
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, []);

  useEffect(() => {
    if (!dragging) return;
    const cancelDragging = () => { bowlDragRef.current = null; setBowlDraft(null); setDragging(null); };
    if (!decorating) { cancelDragging(); return; }
    const moveFurniture = (event: PointerEvent) => {
      if (feedingRef.current.phase !== "IDLE") { cancelDragging(); return; }
      const rect = roomRef.current?.getBoundingClientRect();
      if (!rect) return;
      if (dragging === "foodBowl") {
        const gesture = bowlDragRef.current;
        if (!gesture || event.pointerId !== gesture.pointerId) return;
        const position = { x: (event.clientX - rect.left) / rect.width * 100 - gesture.offset.x,
          y: (event.clientY - rect.top) / rect.height * 100 - gesture.offset.y };
        gesture.position = position;
        setBowlDraft({ position, valid: !!getBowlPlacement(game.pet, position, true) });
        return;
      }
      const target = {
        x: ((event.clientX - rect.left) / rect.width) * 100,
        y: ((event.clientY - rect.top) / rect.height) * 100,
      };
      setGame((current) => {
        const point = findFurniturePlacement(dragging, target, current.furniturePositions, current.purchased);
        return point ? { ...current, furniturePositions: { ...current.furniturePositions, [dragging]: point } } : current;
      });
    };
    const stopDragging = (event: PointerEvent) => {
      if (dragging === "foodBowl") {
        const gesture = bowlDragRef.current;
        if (!gesture || event.pointerId !== gesture.pointerId) return;
        const placement = feedingRef.current.phase === "IDLE" && getBowlPlacement(game.pet, gesture.position, true);
        if (placement) setGame((current) => ({ ...current, bowlPosition: placement.bowl }));
        else setToast("这里放不下食物碗，请留出猫咪能走到的空地");
      }
      cancelDragging();
    };
    const cancelPointer = (event: PointerEvent) => { if (!bowlDragRef.current || event.pointerId === bowlDragRef.current.pointerId) cancelDragging(); };
    const cancelKey = (event: KeyboardEvent) => { if (event.key === "Escape") cancelDragging(); };
    window.addEventListener("pointermove", moveFurniture);
    window.addEventListener("pointerup", stopDragging);
    window.addEventListener("pointercancel", cancelPointer);
    window.addEventListener("blur", cancelDragging);
    window.addEventListener("resize", cancelDragging);
    window.addEventListener("keydown", cancelKey);
    return () => {
      window.removeEventListener("pointermove", moveFurniture);
      window.removeEventListener("pointerup", stopDragging);
      window.removeEventListener("pointercancel", cancelPointer);
      window.removeEventListener("blur", cancelDragging);
      window.removeEventListener("resize", cancelDragging);
      window.removeEventListener("keydown", cancelKey);
    };
  }, [dragging, decorating]);

  useEffect(() => () => {
    window.clearTimeout(walkingTimer.current);
    window.cancelAnimationFrame(motionFrame.current);
    window.clearTimeout(headShakeTimer.current);
    window.clearTimeout(mixingTimer.current);
    window.clearTimeout(pouringTimer.current);
  }, []);

  const todayRecordCount = history.filter((record) => record.date === today).length;
  const nextJournalReward = getJournalReward(todayRecordCount + 1);
  const basePet = pets.find((item) => item.id === game.pet) ?? pets[0];
  const pet = { ...basePet, name: game.petNames[basePet.id] };
  const inspectedPetBase = pets.find((item) => item.id === inspectedPetId) ?? basePet;
  const inspectedPet = { ...inspectedPetBase, name: game.petNames[inspectedPetBase.id] };
  const inspectedPetStats = inspectedPetId === game.pet ? game : game.petStats[inspectedPetId];
  const nextMilestone = milestones.find((day) => day > game.streak);
  const ownedFurniture = furnitureItems.filter((item) => game.purchased.includes(item.id));
  const ownsCocktailBook = game.purchased.includes(COCKTAIL_BOOK.id);
  const selectedBookRecipe = cocktailRecipes[recipeBookIndex] ?? cocktailRecipes[0];
  const totalFood = foodItems.reduce((total, item) => total + game.inventory[item.id], 0);
  const totalProduce = cropItems.reduce((total, crop) => total + game.produce[crop.id], 0) + groceryItems.reduce((total, item) => total + game.groceries[item.id], 0);
  const fridgeUsed = fridgeCount(game.produce, game.groceries);
  const pantry = useMemo(() => pantryStock(game.produce, game.groceries), [game.produce, game.groceries]);
  const totalCocktails = Object.values(game.cocktailInventory).reduce((total, amount) => total + amount, 0);
  const totalBackpackItems = totalFood + totalProduce + totalCocktails + (ownsCocktailBook ? 1 : 0);
  const filteredIngredients = ingredientItems.filter((item) => ingredientFilter === "all" || item.category === ingredientFilter);
  const selectedShopIngredient = shopIngredientId ? getIngredient(shopIngredientId) : null;
  const ingredientPurchaseTotal = selectedShopIngredient ? selectedShopIngredient.price * purchaseQuantity : 0;
  const ingredientPurchaseStockAfter = selectedShopIngredient && selectedShopIngredient.id !== "ice"
    ? game.ingredientInventory[selectedShopIngredient.id] + selectedShopIngredient.packageAmount * purchaseQuantity
    : Infinity;
  const availableBarIngredients = ingredientItems.filter((item) => item.id === "ice" || getIngredientStock(game.ingredientInventory, item.id) > 0);
  const selectedMixIngredient = mixIngredientId ? getIngredient(mixIngredientId) : null;
  const mixLiquidTotal = getLiquidTotal(mixDraft);
  const mixIceDisplacement = getIceDisplacement(mixDraft);
  const mixOccupiedVolume = getOccupiedVolume(mixDraft);
  const mixIceCount = Math.floor(mixDraft.ice ?? 0);
  const mixLiquidLevel = mixLiquidTotal > 0 ? Math.min(.88, (mixOccupiedVolume / BAR_CAPACITY_ML) * .88) : 0;
  const mixFillHeight = Math.min(181, (mixOccupiedVolume / BAR_CAPACITY_ML) * 181);
  const mixColor = mixIngredientColors(mixDraft);
  const selectedMixStep = selectedMixIngredient?.unit === "ml" ? 5 : 1;
  const selectedMixReserved = selectedMixIngredient ? mixDraft[selectedMixIngredient.id] ?? 0 : 0;
  const selectedMixStock = selectedMixIngredient ? getIngredientStock(game.ingredientInventory, selectedMixIngredient.id) : 0;
  const selectedMixMax = selectedMixIngredient
    ? Math.max(0, Math.floor(Math.min(
      selectedMixStock === Infinity ? Math.max(0, 10 - selectedMixReserved) : selectedMixStock - selectedMixReserved,
      selectedMixIngredient.unit === "ml"
        ? BAR_CAPACITY_ML - mixOccupiedVolume
        : selectedMixIngredient.id === "ice"
          ? Math.floor((BAR_CAPACITY_ML - mixOccupiedVolume) / ICE_DISPLACEMENT_ML)
          : 10,
    ) / selectedMixStep) * selectedMixStep)
    : 0;
  const selectedFoodItem = foodItems.find((item) => item.id === selectedFood) ?? foodItems[0];
  const historyDates = [...new Set(history.map((record) => record.date))];
  const historyPageCount = Math.max(1, Math.ceil((historyMeta?.totalDays ?? historyDates.length) / 2));
  const historyPageDates = historyDates.slice(historyPage * 2, historyPage * 2 + 2);
  const pomodoroRemaining = getPomodoroRemaining(game.pomodoro, pomodoroNow);
  const pomodoroDuration = game.pomodoro.phase === "focus" ? POMODORO_FOCUS_MS : POMODORO_BREAK_MS;
  const pomodoroProgress = Math.min(1, Math.max(0, pomodoroRemaining / pomodoroDuration));
  const pomodoroActive = game.pomodoro.status === "running";
  const desktopPomodoroAvailable = typeof window !== "undefined" && Boolean(window.gameUpdater?.pomodoro);
  const desktopDataAvailable = typeof window !== "undefined" && Boolean(window.gameUpdater?.storage.exportBackup);
  const statusFrames = statusTransition ?? CAT_STATUS_ANIMATIONS[catStatus].frames;
  const pettingFrame = petting && (petting.asleep ? CAT_PET_SLEEP_FRAMES : CAT_PET_FRAMES)[petting.frame];
  const currentStatusFrame: CatAnimationFrame = petting?.id === game.pet && pettingFrame ? pettingFrame : statusIdle
    ? { pose: catStatus === "low-high" ? "sleep" : "idle", duration: STATUS_IDLE_MS }
    : statusFrames[statusFrame] ?? statusFrames[0];
  const showingIdle = !petting && !feedingBusy && !walking && !resting && !lounging && !wakingUp && !scratching && currentStatusFrame.pose === "idle";
  const statusAsset = getStatusPoseAsset(pet, currentStatusFrame, showingIdle && breathRising);
  const walkSheetFrame = (walkFrame + WALK_REST_FRAME[direction]) % 4;
  const wakeSequenceAssets = [pet.sleep, pet.wake, ...WAKE_YAWN_SEQUENCE.map((frame) => pet.wakeYawnFrames[frame]), pet.idle];
  const activePose: CatPose = resting || lounging ? "sleep" : wakingUp ? "wake" : walking ? "walk" : currentStatusFrame.pose;
  const catAsset = scratching ? pet.scratchFrames[scratchFrame] : resting || lounging ? pet.sleep : wakingUp ? wakeSequenceAssets[wakeFrame] : walking ? pet.walkFrames[walkFrame] : statusAsset;
  const facingLeft = direction === "left" || direction === "up-left" || direction === "down-left";
  const motionX = feedingBusy || walking || resting || lounging || wakingUp || scratching ? 0 : (currentStatusFrame.x ?? 0) * (facingLeft ? -1 : 1);
  const motionY = feedingBusy || walking || resting || lounging || wakingUp || scratching ? 0 : currentStatusFrame.y ?? 0;

  useEffect(() => {
    if (!showingIdle) return;
    // Every idle starts with the chest down, so breathing never pops in mid-rise.
    let rising = false;
    let timer = window.setTimeout(function breathe() {
      rising = !rising;
      setBreathRising(rising);
      timer = window.setTimeout(breathe, rising ? BREATH_RISE_MS : BREATH_REST_MS);
    }, BREATH_REST_MS);
    return () => { window.clearTimeout(timer); setBreathRising(false); };
  }, [showingIdle]);

  useEffect(() => {
    if (!ready || game.scene !== "room" || feedingBusy || dragging) return;
    const update = () => {
      const placement = getBowlPlacement();
      if (placement) setGame((current) => current.bowlPosition.x === placement.bowl.x && current.bowlPosition.y === placement.bowl.y
        ? current : { ...current, bowlPosition: placement.bowl });
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [ready, game.scene, game.furniturePositions, game.purchased, game.bowlPosition, feedingBusy, decorating, dragging]);

  useEffect(() => {
    if (!feedingBusy) return;
    let frame = 0;
    let last: number | null = null;
    const tick = (time: number) => {
      const previous = feedingRef.current;
      // Pause safely in background tabs instead of skipping the visible eating sequence.
      const next = advanceFeeding(previous, last === null ? 0 : Math.min(80, time - last));
      last = time;
      feedingRef.current = next;
      setFeeding(next);
      const moving = next.phase === "WALK_TO_BOWL";
      setWalking(moving);
      if (next.position.x !== previous.position.x || next.position.y !== previous.position.y) {
        setDirection(getWalkDirection(previous.position, next.position));
        setGame((current) => ({ ...current, catPosition: next.position, catFurniture: null }));
      }
      if (["ALIGN_AT_BOWL", "LOWER_HEAD", "EATING", "FINISH_EATING"].includes(next.phase)) setDirection("right");
      if (previous.bowl === "filled" && next.bowl === "empty") {
        setGame((current) => ({ ...current, energy: Math.min(100, current.energy + next.energy) }));
      }
      if (next.phase === "IDLE") {
        setWalking(false);
        setStatusFrame(0);
        setStatusIdle(true);
        setToast("吃饱啦，继续在小屋里玩耍吧");
        return;
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [feedingBusy]);

  // 开始专注 → 收起窗口；转到休息、暂停或重置 → 恢复（刚打开游戏时读到的状态不算，不会一启动就收起）
  const focusRunning = game.pomodoro.phase === "focus" && game.pomodoro.status === "running";
  useEffect(() => {
    if (!ready) return;
    const was = focusWasRunning.current;
    focusWasRunning.current = focusRunning;
    const focusWindow = window.gameUpdater?.focusWindow;
    if (!focusWindow || was === null) return;
    if (focusRunning && !was && focusMinimize) focusWindow.enter();
    else if (!focusRunning && was) focusWindow.leave();
  }, [focusRunning, focusMinimize, ready]);

  useEffect(() => {
    const type = pendingStudyPomodoro.current;
    if (!type) return;
    pendingStudyPomodoro.current = null;
    studyPomodoroLink.current?.(type, game.pomodoro);
  }, [game.pomodoro]);

  useEffect(() => {
    if (!ready) return;
    window.gameUpdater?.pomodoroMini?.sync({ state: game.pomodoro, remaining: pomodoroRemaining, progress: pomodoroProgress });
  }, [game.pomodoro, pomodoroProgress, pomodoroRemaining, ready]);

  useEffect(() => {
    const mini = window.gameUpdater?.pomodoroMini;
    if (!mini) return;
    return mini.onAction((action) => {
      if (action === "pause") pausePomodoroTimer();
      else startPomodoroTimer();
    });
  }, [pomodoroActive]);

  async function enablePomodoroNotifications() {
    if (window.gameUpdater?.pomodoro || !("Notification" in window) || Notification.permission !== "default") return;
    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
  }

  function preparePomodoroAudio() {
    if (!pomodoroAudioContextRef.current) pomodoroAudioContextRef.current = new AudioContext();
    if (pomodoroAudioContextRef.current.state === "suspended") void pomodoroAudioContextRef.current.resume();
  }

  function playPomodoroChime(phase: PomodoroPhase) {
    const audioContext = pomodoroAudioContextRef.current;
    if (!audioContext) return;
    void audioContext.resume().then(() => {
      const notes = phase === "focus" ? [659.25, 783.99, 987.77] : [783.99, 659.25];
      notes.forEach((frequency, index) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        const startsAt = audioContext.currentTime + index * .18;
        oscillator.type = "triangle";
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(.0001, startsAt);
        gain.gain.exponentialRampToValueAtTime(POMODORO_CHIME_VOLUME, startsAt + .02);
        gain.gain.exponentialRampToValueAtTime(.0001, startsAt + .32);
        oscillator.connect(gain);
        gain.connect(audioContext.destination);
        oscillator.start(startsAt);
        oscillator.stop(startsAt + .33);
      });
    });
  }

  function startPomodoroTimer() {
    pendingStudyPomodoro.current = "start";
    const now = Date.now();
    const currentDate = localDate(new Date(now));
    setPomodoroNow(now);
    setGame((current) => {
      const pomodoro = normalizePomodoro(current.pomodoro, currentDate);
      return { ...current, pomodoro: startPomodoro(pomodoro, now) };
    });
    preparePomodoroAudio();
    void enablePomodoroNotifications();
  }

  function pausePomodoroTimer() {
    if (game.pomodoro.status === "running") pendingStudyPomodoro.current = "pause";
    const now = Date.now();
    setPomodoroNow(now);
    setGame((current) => ({ ...current, pomodoro: pausePomodoro(current.pomodoro, now) }));
  }

  function resetPomodoroTimer() {
    pendingStudyPomodoro.current = "reset";
    setPomodoroNow(Date.now());
    setGame((current) => ({ ...current, pomodoro: resetPomodoro(current.pomodoro) }));
    setPomodoroAlert(null);
  }

  function playJuiceMotion(motion: "squeeze" | "sip", presses = 1) {
    if (juiceMotionTimer.current) window.clearTimeout(juiceMotionTimer.current);
    setJuicePresses(presses);
    setJuiceMotion(motion);
    juiceMotionTimer.current = window.setTimeout(() => setJuiceMotion(null), juiceMotionMs(motion, presses));
  }

  function squeezeJuice() {
    const oranges = Math.min(juicePick, maxSqueezable(game.pomodoro));
    if (!oranges || juiceMotion) return;
    playJuiceMotion("squeeze", oranges);
    setGame((current) => ({ ...current, pomodoro: squeezeOranges(current.pomodoro, oranges) }));
    const ml = Math.min(JUICE_CUP_ML, game.pomodoro.juiceMl + oranges * JUICE_PER_ORANGE_ML);
    setToast(`榨了 ${oranges} 个橙子，杯子里有 ${ml}ml（${cupLabel(ml)}）`);
  }

  function drinkJuiceCup() {
    const ml = game.pomodoro.juiceMl;
    const effect = juiceEffect(ml);
    if (!effect.bonus || juiceMotion) return;
    playJuiceMotion("sip");
    setGame((current) => ({ ...current, pomodoro: drinkJuice(current.pomodoro).state }));
    setToast(`🥤 喝掉了${cupLabel(ml)}橙汁（${ml}ml）· ${effect.text}`);
  }

  function skipCurrentBreak() {
    if (game.pomodoro.phase === "break") pendingStudyPomodoro.current = "skip";
    setPomodoroNow(Date.now());
    setGame((current) => ({ ...current, pomodoro: skipPomodoroBreak(current.pomodoro) }));
    setPomodoroAlert(null);
    setToast("休息已结束，准备好后开始下一次专注吧");
  }

  function applyStudyPomodoro(signal: PomodoroSignal) {
    const now = Date.now();
    pendingStudyPomodoro.current = null;
    setPomodoroNow(now);
    setGame((current) => ({ ...current, pomodoro: adoptPomodoroSignal(current.pomodoro, signal, now) }));
    setPomodoroAlert(null);
    if (signal.status === "running") preparePomodoroAudio();
  }

  // 离开自习室：橙子钟跟着收掉（计时清零、橙子钟窗口和小窗都关上，专注时收起的窗口恢复）。
  // 只收自己的，不发给 TA：TA 还在自习室，TA 的橙子钟照常走。
  function leaveStudyRoom() {
    vinylSelection.current += 1;
    setStudyOpen(false);
    setPlannerOpen(false);
    pendingStudyPomodoro.current = null;
    if (game.pomodoro.status !== "idle" || game.pomodoro.phase !== "focus") {
      setPomodoroNow(Date.now());
      setGame((current) => ({ ...current, pomodoro: resetPomodoro(current.pomodoro) }));
    }
    setPomodoroAlert(null);
    if (overlay === "pomodoro") setOverlay(null);
    window.gameUpdater?.pomodoroMini?.close?.();
  }

  function getStudyMusicNow(): MusicNow {
    const audio = audioRef.current;
    const playing = musicSource.current === "vinyl" && Boolean(audio && !audio.paused);
    return { playing, buffering: Boolean(audio && (audio.seeking || audio.readyState < 3)), trackId: playingTrackId, positionMs: audio && Number.isFinite(audio.currentTime) ? audio.currentTime * 1000 : 0, following: playing && vinylOrigin.current === "partner" };
  }

  const musicSync = useRef(createMusicSync());
  function resetMusicSync() {
    musicSync.current.reset(performance.now());
  }
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const events = ["seeked", "waiting", "playing", "emptied"];
    for (const type of events) audio.addEventListener(type, resetMusicSync);
    return () => { for (const type of events) audio.removeEventListener(type, resetMusicSync); };
  }, []);

  function syncStudyMusicClock(sample: { trackId: number; positionMs: number; at: number; rtt: number }) {
    const audio = audioRef.current;
    if (!audio || audio.paused || audio.seeking || musicSource.current !== "vinyl" || vinylOrigin.current !== "partner") return null;
    if (audio.dataset.trackId !== String(sample.trackId) || audio.readyState < 3 || !Number.isFinite(audio.duration)) return null;
    const offset = sample.positionMs + (performance.now() - sample.at) - audio.currentTime * 1000;
    const correction = musicSync.current.sample(sample.trackId, sample.at - sample.rtt / 2, offset);
    if (correction !== null) {
      const target = audio.currentTime + correction / 1000;
      if (target >= 0 && target < audio.duration - .25) audio.currentTime = target;
    }
    return offset;
  }

  async function applyStudyMusic(signal: MusicSignal, timing?: MusicTiming) {
    const audio = audioRef.current;
    // TA 刚点了一首、还在加载：我这边先去取播放地址，等 TA 真放起来时我就不用再等网络
    if (signal.type === "cue") {
      void window.gameUpdater?.netease?.prefetch([signal.trackId]).catch(() => undefined);
      return "";
    }
    // TA 放的歌：先把播放地址取上（和读歌曲信息同时进行），少等一轮网络
    if (signal.playing) void window.gameUpdater?.netease?.prefetch([signal.trackId]).catch(() => undefined);
    if (!signal.playing) {
      if (musicSource.current === "vinyl") restoreBackgroundMusic();
      else vinylSelection.current += 1;
      return "TA 停下了唱片";
    }
    if (!audio) return "";
    const selection = ++vinylSelection.current;
    const local = defaultPlaylist?.tracks.find((item) => item.id === signal.trackId && item.playbackUrl);
    const known = playlist?.tracks.find((item) => item.id === signal.trackId && canPlayTrack(item));
    let track = local ?? known ?? (currentTrack?.id === signal.trackId ? currentTrack : null);
    try {
      if (!track) track = await window.gameUpdater?.netease?.track(signal.trackId) ?? null;
    } catch {
      if (selection === vinylSelection.current) return "暂时无法读取 TA 的唱片，请稍后重试";
      return "";
    }
    if (selection !== vinylSelection.current) return "";
    if (!track) return "这首歌在你这边暂时无法播放";
    const playing = await playTrack(track, "partner", signal.positionMs, timing?.positionAt);
    if (playing === null) return "";
    if (!playing) return `《${track.name}》在你这边暂时无法播放，请检查网易云登录和歌曲权限`;
    return signal.type === "state" ? `和 TA 一起听《${track.name}》` : `TA 放了《${track.name}》`;
  }

  function openTheater() {
    if (window.gameUpdater?.theater) window.gameUpdater.theater.open();
    else setToast("放映室目前只在 Windows 版可用");
  }

  function openForest() {
    setForestOpen(true);
    forestDialogRef.current?.showModal();
  }

  function openOverlay(id: Exclude<OverlayId, null>) {
    setDecorating(false);
    if (id === "pomodoro") preparePomodoroAudio();
    if (id === "bag") {
      const firstOwned = foodItems.find((item) => game.inventory[item.id] > 0);
      if (firstOwned) setSelectedFood(firstOwned.id);
    }
    if (id === "bar") {
      setBarView("mix");
      setMixDraft({});
      setMixMethod(null);
      setMixIngredientId(null);
      setMixResult(null);
    }
    setOverlay(id);
  }

  function closeOverlay() {
    if (overlay === "bar" && mixing) return;
    if (overlay === "bar") {
      setMixDraft({});
      setMixMethod(null);
      setMixIngredientId(null);
      setMixResult(null);
    }
    setShopIngredientId(null);
    setOverlay(null);
  }

  function markRewardOrigin(target: Element | null | undefined) {
    const rect = target?.getBoundingClientRect();
    rewardOrigin.current = rect && rect.width ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, at: Date.now() } : null;
  }

  function completePlannerTask(taskId: string) {
    const result = completeTask(planner, taskId, new Date());
    if (result.state === planner) return 0;
    setPlanner(result.state);
    if (result.reward) {
      markRewardOrigin(document.querySelector(".planner-folder-button"));
      setGame((current) => ({ ...current, berries: current.berries + result.reward }));
    }
    if (!resting && !wakingUp && !feedingBusy && !walking) setStatusIdle(false);
    return result.reward;
  }

  function writePlannerJournal(title: string) {
    setNoteText((draft) => draft.trim() ? `${draft.trimEnd()}\n完成了：${title}` : `完成了：${title}`);
    setPlannerOpen(false);
    openOverlay("quest");
  }

  async function nextHistoryPage() {
    const nextPage = historyPage + 1;
    if (nextPage >= historyPageCount || historyLoadLock.current) return;
    if (historyDates.length >= Math.min((nextPage + 1) * 2, historyMeta?.totalDays ?? historyDates.length) || !historyMeta?.nextCursor) {
      setHistoryPage(nextPage);
      return;
    }
    historyLoadLock.current = true;
    setHistoryLoading(true);
    try {
      const response = await fetch(`/api/checkins?device=${encodeURIComponent(deviceId)}&before=${encodeURIComponent(historyMeta.nextCursor)}`);
      if (!response.ok) throw new Error();
      const data = await response.json() as HistoryBatch;
      setHistory((current) => {
        const ids = new Set(current.map((record) => record.id));
        return [...current, ...data.records.filter((record) => !ids.has(record.id))];
      });
      setHistoryMeta((current) => ({ total: Math.max(current?.total ?? 0, data.total), totalDays: Math.max(current?.totalDays ?? 0, data.totalDays), nextCursor: data.nextCursor }));
      if (data.records.length) setHistoryPage((current) => current === nextPage - 1 ? nextPage : current);
    } catch { setToast("旧日记暂时无法载入，请再试一次"); }
    finally { historyLoadLock.current = false; setHistoryLoading(false); }
  }

  async function exportDesktopBackup() {
    const storage = window.gameUpdater?.storage;
    if (!storage || dataTransferBusy) return;
    setDataTransferBusy("export");
    const result = await storage.exportBackup().catch(() => ({ status: "error", message: "备份导出失败" } as BackupActionResult));
    setDataTransferBusy(null);
    if (result.status === "exported") setToast("完整备份已导出，可以复制到 Mac 了");
    else if (result.status === "error") setToast(result.message ?? "备份导出失败");
  }

  async function importDesktopBackup() {
    const storage = window.gameUpdater?.storage;
    if (!storage || dataTransferBusy || !window.confirm("导入后会用备份覆盖当前进度。导入前会自动保留当前存档，是否继续？")) return;
    setDataTransferBusy("import");
    const result = await storage.importBackup().catch(() => ({ status: "error", message: "备份导入失败" } as BackupActionResult));
    if (result.status === "imported") {
      storage.refreshCache();
      window.sessionStorage.setItem("oh-backup-imported", "yes");
      window.location.reload();
      return;
    }
    setDataTransferBusy(null);
    if (result.status === "error") setToast(result.message ?? "备份导入失败");
  }

  function openIngredientPurchase(id: IngredientId) {
    const ingredient = getIngredient(id);
    if (ingredient.id === "ice") return;
    setPurchaseQuantity(1);
    setShopIngredientId(id);
  }

  function confirmIngredientPurchase() {
    if (!selectedShopIngredient || selectedShopIngredient.id === "ice" || ingredientPurchaseLock.current) return;
    const totalPrice = selectedShopIngredient.price * purchaseQuantity;
    if (game.berries < totalPrice) {
      setToast("草莓不足");
      return;
    }
    ingredientPurchaseLock.current = true;
    setIngredientPurchaseBusy(true);
    const ingredient = selectedShopIngredient;
    const stockId = ingredient.id as StockedIngredientId;
    setGame((current) => ({
      ...current,
      berries: current.berries - totalPrice,
      ingredientInventory: {
        ...current.ingredientInventory,
        [stockId]: current.ingredientInventory[stockId] + ingredient.packageAmount * purchaseQuantity,
      },
    }));
    playSound("buy");
    setToast(`获得${ingredient.name}${formatIngredientAmount(ingredient.packageAmount * purchaseQuantity, ingredient.unit)}`);
    window.setTimeout(() => {
      ingredientPurchaseLock.current = false;
      setIngredientPurchaseBusy(false);
      setShopIngredientId(null);
    }, 260);
  }

  function openMixIngredient(id: IngredientId) {
    if (mixing || mixResult) return;
    const ingredient = getIngredient(id);
    const stock = getIngredientStock(game.ingredientInventory, id);
    const reserved = mixDraft[id] ?? 0;
    const step = ingredient.unit === "ml" ? 5 : 1;
    const remainingVolume = Math.max(0, BAR_CAPACITY_ML - mixOccupiedVolume);
    const maximum = Math.max(0, Math.floor(Math.min(
      stock === Infinity ? Math.max(0, 10 - reserved) : stock - reserved,
      ingredient.unit === "ml"
        ? remainingVolume
        : ingredient.id === "ice"
          ? Math.floor(remainingVolume / ICE_DISPLACEMENT_ML)
          : 10,
    ) / step) * step);
    if (!maximum) {
      const lacksCapacity = ingredient.id === "ice"
        ? remainingVolume < ICE_DISPLACEMENT_ML
        : ingredient.unit === "ml" && remainingVolume < step;
      setToast(lacksCapacity ? ingredient.id === "ice" ? "杯内空间不足，不能再放冰块" : "容器已经装满啦" : `${ingredient.name}库存不足`);
      return;
    }
    setMixIngredientAmount(Math.min(step, maximum));
    setMixIngredientId(id);
  }

  function addMixIngredient() {
    if (!selectedMixIngredient || mixIngredientAmount <= 0 || mixIngredientAmount > selectedMixMax) return;
    setMixDraft((current) => ({
      ...current,
      [selectedMixIngredient.id]: (current[selectedMixIngredient.id] ?? 0) + mixIngredientAmount,
    }));
    window.clearTimeout(pouringTimer.current);
    setPouring(selectedMixIngredient.id === "ice" ? "ice" : selectedMixIngredient.unit === "ml" ? "liquid" : null);
    pouringTimer.current = window.setTimeout(() => setPouring(null), selectedMixIngredient.id === "ice" ? 900 : 520);
    setMixIngredientId(null);
  }

  function removeMixIngredient(id: IngredientId) {
    if (mixing || mixResult) return;
    setMixDraft((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  function clearMix() {
    if (mixing) return;
    setMixDraft({});
    setMixMethod(null);
    setMixIngredientId(null);
    setMixResult(null);
  }

  function startMixing() {
    const consumed = { ...mixDraft };
    const used = Object.entries(consumed).filter(([, amount]) => (amount ?? 0) > 0);
    if (!used.length) {
      setToast("先往杯子里加入材料吧");
      return;
    }
    if (!mixMethod) {
      setToast("请选择摇和、搅拌或直接调和");
      return;
    }
    if (mixingTransactionLock.current) return;
    for (const [id, amount] of used) {
      if (id !== "ice" && (amount ?? 0) > game.ingredientInventory[id as StockedIngredientId]) {
        setToast(`${getIngredient(id as IngredientId).name}库存不足`);
        return;
      }
    }
    const selectedMethod = mixMethod;
    const result = evaluateCocktail(consumed, selectedMethod);
    const firstUnlock = result.success && !game.cocktailCollection[result.recipe.id].unlocked;
    mixingTransactionLock.current = true;
    setMixing(true);
    setMixResult(null);
    const duration = selectedMethod === "shake" ? 1250 : selectedMethod === "stir" ? 1100 : 900;
    mixingTimer.current = window.setTimeout(() => {
      setGame((current) => {
        const ingredientInventory = { ...current.ingredientInventory };
        for (const [id, amount] of used) {
          if (id === "ice") continue;
          const stockId = id as StockedIngredientId;
          ingredientInventory[stockId] = Math.max(0, ingredientInventory[stockId] - (amount ?? 0));
        }
        if (!result.success) return { ...current, ingredientInventory };
        const previous = current.cocktailCollection[result.recipe.id];
        const improved = result.score > previous.bestScore;
        return {
          ...current,
          ingredientInventory,
          cocktailCollection: {
            ...current.cocktailCollection,
            [result.recipe.id]: {
              ...previous,
              unlocked: true,
              bestScore: Math.max(previous.bestScore, result.score),
              bestQuality: improved ? result.quality : previous.bestQuality,
            },
          },
          cocktailInventory: {
            ...current.cocktailInventory,
            [result.recipe.id]: current.cocktailInventory[result.recipe.id] + 1,
          },
        };
      });
      setMixResult({ ...result, firstUnlock, consumed });
      setMixing(false);
      mixingTransactionLock.current = false;
    }, duration);
  }

  function goToIngredientShop() {
    if (mixing) return;
    setMixDraft({});
    setMixMethod(null);
    setMixIngredientId(null);
    setMixResult(null);
    setIngredientFilter("all");
    setShopCategory("ingredients");
    setOverlay("shop");
  }

  function resetStatusAnimation() {
    setCatStatus(desiredCatStatus);
    setStatusFrame(0);
    setStatusIdle(true);
    setStatusTransition(null);
    setStatusTransitionTarget(null);
  }

  function requestSleepInterrupt() {
    if (feedingRef.current.phase !== "IDLE") return;
    if (!resting || wakingUp || interruptConfirm || Date.now() < sleepInterruptReadyAt.current) return;
    setInterruptConfirm(true);
  }

  function continueSleeping() {
    setInterruptConfirm(false);
    sleepInterruptReadyAt.current = Date.now() + 1200;
  }

  function interruptSleep() {
    setInterruptConfirm(false);
    setResting(false);
    setSleepRemainingMs(0);
    resetStatusAnimation();
    setWakeFrame(0);
    setWakingUp(true);
    setGame((current) => ({
      ...current,
      statsUpdatedAt: Date.now(),
      petStats: { ...current.petStats, [current.pet]: { energy: current.energy, sleepiness: current.sleepiness, statsUpdatedAt: Date.now() } },
      petSleep: { ...current.petSleep, [current.pet]: { endsAt: null, rest: 0, furnitureId: null } },
      sleepEndsAt: null,
      sleepRest: 0,
    }));
    setToast("睡眠已取消，本次不会降低困倦值");
  }

  function refuseMovement(allowNoEnergy = false) {
    if (feedingRef.current.phase !== "IDLE") return true;
    if (wakingUp) {
      setToast("正在打哈欠起床，请稍等一下");
      return true;
    }
    if (resting) {
      setToast(`${pet.name}正在睡觉，还剩 ${formatSleepRemaining(sleepRemainingMs)}`);
      return true;
    }
    if (allowNoEnergy || canPetMove(game.energy)) return false;
    setWalking(false);
    resetStatusAnimation();
    setHeadShaking(true);
    window.clearTimeout(headShakeTimer.current);
    headShakeTimer.current = window.setTimeout(() => setHeadShaking(false), 650);
    setToast(`${pet.name}没有活力了，先喂点食物吧`);
    return true;
  }

  function getSceneObstacles(excludeFurniture?: string, includeOccupied = false, includeBowl = true): Rect[] {
    if (game.scene === "yard") return YARD_OBSTACLES;
    const room = roomRef.current?.getBoundingClientRect();
    const catWidth = roomRef.current?.querySelector<HTMLElement>(".walking-cat")?.getBoundingClientRect().width ?? 100;
    const bowl = roomRef.current?.querySelector<HTMLElement>(".food-bowl")?.getBoundingClientRect();
    const bowlObstacles = includeBowl && room?.width && bowl?.width ? [furnitureCollision(bowl, room, catWidth)] : [];
    return [...ROOM_FIXED_OBSTACLES, ...bowlObstacles, ...ownedFurniture.flatMap((item) => {
      if (item.id === "rug") return [];
      if (item.id === excludeFurniture || !includeOccupied && item.id === game.catFurniture) return [];
      const bounds = roomRef.current?.querySelector<HTMLElement>(`[data-furniture="${item.id}"]`)?.getBoundingClientRect();
      if (room?.width && bounds?.width) return [furnitureCollision(bounds, room, catWidth)];
      const footprint = FURNITURE_FOOTPRINTS[item.id];
      if (!footprint) return [];
      const position = game.furniturePositions[item.id] ?? DEFAULT_FURNITURE_POSITIONS[item.id];
      return [{ left: position.x - footprint.halfWidth, right: position.x + footprint.halfWidth, top: position.y - footprint.height, bottom: position.y + 2 }];
    })];
  }

  function readCatPosition(id: PetId): Point {
    const room = roomRef.current?.getBoundingClientRect();
    const element = roomRef.current?.querySelector<HTMLElement>(`[data-pet-id="${id}"]`);
    const bounds = (element?.querySelector<HTMLElement>(".cat-base") ?? element)?.getBoundingClientRect();
    if (!room?.width || !bounds?.width) return id === game.pet ? game.catPosition : game.petPositions[id] ?? ROOMMATE_POSITIONS[id];
    return { x: (bounds.left + bounds.width / 2 - room.left) / room.width * 100, y: (bounds.top + bounds.height * .79 - room.top) / room.height * 100 };
  }

  function getBowlPlacement(petId = game.pet, preferred = game.bowlPosition, strict = false) {
    const room = roomRef.current?.getBoundingClientRect();
    const cat = roomRef.current?.querySelector<HTMLElement>(".walking-cat")?.getBoundingClientRect();
    const bowlElement = roomRef.current?.querySelector<HTMLElement>(".food-bowl");
    const bowl = bowlElement?.getBoundingClientRect();
    const mouthOffset = getFeedingDockOffset(petId, cat?.width ?? 100, bowl?.width ?? 64);
    const offset = room?.width ? { x: mouthOffset.x / room.width * 100, y: mouthOffset.y / room.height * 100 } : { x: 4, y: 4 };
    const hudObstacles: Rect[] = room?.width ? Array.from(document.querySelectorAll<HTMLElement>(".pet-status, .game-dock")).map((node) => {
      const bounds = node.getBoundingClientRect();
      return { left: (bounds.left - room.left) / room.width * 100, right: (bounds.right - room.left) / room.width * 100,
        top: (bounds.top - room.top) / room.height * 100, bottom: (bounds.bottom - room.top) / room.height * 100 };
    }) : [];
    const clearance = room?.width && bowl ? { x: bowl.width * .43 / room.width * 100, y: bowl.width * .26 / room.height * 100 } : undefined;
    const collision = room?.width && bowl && bowlElement ? furnitureCollision(bowl, room, cat?.width ?? 100) : null;
    const anchor = { x: Number.parseFloat(bowlElement?.style.left ?? "0"), y: Number.parseFloat(bowlElement?.style.top ?? "0") };
    const footprint = collision ? { left: collision.left - anchor.x, right: collision.right - anchor.x,
      top: collision.top - anchor.y, bottom: collision.bottom - anchor.y } : undefined;
    const occupied = room?.width ? ownedFurniture.filter((item) => item.id !== "rug").flatMap((item) => {
      const bounds = roomRef.current?.querySelector<HTMLElement>(`[data-furniture="${item.id}"]`)?.getBoundingClientRect();
      return bounds ? [{ left: (bounds.left + bounds.width * .09 - room.left) / room.width * 100,
        right: (bounds.right - bounds.width * .09 - room.left) / room.width * 100,
        top: (bounds.top + bounds.height * .12 - room.top) / room.height * 100,
        bottom: (bounds.top + bounds.height * .94 - room.top) / room.height * 100 }] : [];
    }) : [];
    const approaches = pets.map((item) => {
      const mouth = getFeedingDockOffset(item.id, cat?.width ?? 100, bowl?.width ?? 64);
      const host = game.petSleep[item.id].furnitureId ?? (item.id === game.pet ? game.catFurniture : undefined);
      return { offset: room?.width ? { x: mouth.x / room.width * 100, y: mouth.y / room.height * 100 } : offset,
        from: game.adoptedPets.includes(item.id) ? readCatPosition(item.id) : undefined,
        obstacles: getSceneObstacles(host ?? undefined, true, false) };
    });
    return findBowlPlacement([...getSceneObstacles(undefined, true, false), ...hudObstacles], offset, clearance, { preferred, strict, approaches, footprint, occupied });
  }

  function startBowlDrag(event: React.PointerEvent<HTMLButtonElement>) {
    if (!decorating || dragging || feedingRef.current.phase !== "IDLE" || !event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const room = roomRef.current?.getBoundingClientRect();
    if (!room?.width) return;
    const position = { ...game.bowlPosition };
    bowlDragRef.current = { pointerId: event.pointerId, position,
      offset: { x: (event.clientX - room.left) / room.width * 100 - position.x,
        y: (event.clientY - room.top) / room.height * 100 - position.y } };
    event.currentTarget.setPointerCapture(event.pointerId);
    setBowlDraft({ position, valid: true });
    setDragging("foodBowl");
  }

  function restoreBackgroundMusic() {
    vinylRequest.current += 1;
    vinylSelection.current += 1;
    audioRef.current?.pause();
    musicSource.current = "background";
    if (backgroundEnabled.current) void backgroundAudioRef.current?.play().catch(() => undefined);
  }

  function openSnowGlobe(event: React.SyntheticEvent<HTMLElement>) {
    setGlobeOrigin(event.currentTarget.getBoundingClientRect());
    setDecorating(false);
    setGlobeOpen(true);
  }

  // 水晶球里选了新歌、正在换唱片：先让唱片机安静下来，新歌的地址提前去取，落针时马上能响
  function hushForNewRecord(trackId: number | null) {
    vinylSelection.current += 1;
    takeOverForVinyl();
    audioRef.current?.pause();
    if (trackId !== null) void window.gameUpdater?.netease?.prefetch([trackId]).catch(() => undefined);
    else musicSource.current = "background";
  }

  // 水晶球里自带的老唱片、八音盒响的时候，OH 的音乐都让一让
  function yieldToSnowGlobe(on: boolean) {
    if (on) {
      restoreBackgroundMusic();
      backgroundAudioRef.current?.pause();
    } else if (musicSource.current === "background" && backgroundEnabled.current) void backgroundAudioRef.current?.play().catch(() => undefined);
  }

  function changeGlobeGain(gain: number) {
    globeGain.current = gain;
    if (audioRef.current) audioRef.current.volume = toPlaybackVolume(liveVolume.current) * gain;
  }

  // 转旋钮时只动播放器的音量，松手才存下来，免得整个界面跟着一遍遍重画
  function turnGlobeVolume(level: number, done: boolean) {
    liveVolume.current = level;
    if (audioRef.current) audioRef.current.volume = toPlaybackVolume(level) * globeGain.current;
    if (done) changeVolume(level);
  }

  function changeVolume(level: number) {
    setVolume(level);
    try { window.localStorage.setItem(MUSIC_VOLUME_KEY, String(level)); } catch { /* 记不住也没关系，下次还是默认音量 */ }
  }

  function toggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    try { window.localStorage.setItem(SOUND_ENABLED_KEY, next ? "1" : "0"); } catch { /* 记不住也没关系，下次还是开着 */ }
    if (next) playSound("chime");
    setToast(next ? "小屋音效已打开" : "小屋音效已关闭");
  }

  function toggleBackgroundMusic() {
    const audio = backgroundAudioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      backgroundEnabled.current = false;
      audio.pause();
      return;
    }
    backgroundEnabled.current = true;
    restoreBackgroundMusic();
  }

  function takeOverForVinyl() {
    vinylRequest.current += 1;
    musicSource.current = "vinyl";
    backgroundAudioRef.current?.pause();
    return vinylRequest.current;
  }

  // 点了一首还没响之前：唱片机上先换好唱片、显示“正在取唱片”，不让人以为没点上
  async function playTrack(track: PlaylistTrack, origin: "me" | "partner" = "me", positionMs?: number, positionAt?: number) {
    const sameTrack = audioRef.current?.dataset.trackId === String(track.id) && !audioRef.current?.error;
    if (!sameTrack) setLoadingTrackId(track.id);
    // 我换了一首：先给 TA 打个招呼，两边同时去取这首歌
    if (!sameTrack && origin === "me") studyMusicLink.current?.({ type: "cue", playing: false, trackId: track.id, positionMs: 0 });
    try {
      return await loadAndPlayTrack(track, origin, positionMs, positionAt);
    } finally {
      setLoadingTrackId((id) => (id === track.id ? null : id));
    }
  }

  async function loadAndPlayTrack(track: PlaylistTrack, origin: "me" | "partner", positionMs?: number, positionAt?: number) {
    const audio = audioRef.current;
    if (!audio) return false;
    const selection = ++vinylSelection.current;
    const sameTrack = audio.dataset.trackId === String(track.id) && !audio.error;
    let playbackUrl = track.playbackUrl;
    if (!sameTrack && track.neteaseAccount) {
      try {
        playbackUrl = await window.gameUpdater?.netease?.stream(track.id) ?? null;
      } catch {
        if (selection !== vinylSelection.current) return null;
      }
      if (selection !== vinylSelection.current) return null;
    }
    if (!sameTrack && !playbackUrl) {
      if (origin === "me") setToast(`${track.name} 暂不可播，请检查网易云登录和歌曲权限`);
      else if (vinylOrigin.current === "partner" && musicSource.current === "vinyl") restoreBackgroundMusic();
      return false;
    }
    const request = takeOverForVinyl();
    vinylOrigin.current = origin;
    musicSync.current = createMusicSync();
    resetMusicSync();
    setCurrentTrack(track);
    if (!sameTrack && playbackUrl) {
      lastPlaybackRecovery.current = null;
      audio.dataset.trackId = String(track.id);
      audio.src = playbackUrl;
      audio.load();
    }
    // TA 的进度是 positionAt 那一刻的：我这边取地址、加载花了多久，就往后多跳多久
    const wantedMs = () => (positionMs ?? 0) + (positionAt === undefined ? 0 : performance.now() - positionAt);
    if (positionMs !== undefined && (!sameTrack || needsMusicSeek(audio.currentTime * 1000, wantedMs()))) {
      const seek = () => {
        if (request === vinylRequest.current && Number.isFinite(audio.duration)) {
          audio.currentTime = Math.min(wantedMs() / 1000, Math.max(0, audio.duration - .25));
        }
      };
      if (audio.readyState) seek();
      else audio.addEventListener("loadedmetadata", seek, { once: true });
    }
    try {
      await audio.play();
    } catch (error) {
      if (request !== vinylRequest.current || selection !== vinylSelection.current) return null;
      if (!(error instanceof DOMException && error.name === "AbortError") && !audio.error) {
        if (origin === "me") setToast("这首歌暂时无法播放，请稍后再试");
        restoreBackgroundMusic();
      }
      return false;
    }
    if (request !== vinylRequest.current || selection !== vinylSelection.current) return null;
    // 元数据就绪到真正出声之间仍可能缓冲，首播时按实际耗时补齐一次。
    if (origin === "partner" && positionAt !== undefined && !sameTrack && !audio.seeking && Number.isFinite(audio.duration)) {
      const target = wantedMs();
      if (needsMusicSeek(audio.currentTime * 1000, target) && target < (audio.duration - .25) * 1000) audio.currentTime = target / 1000;
    }
    if (origin === "me") studyMusicLink.current?.({ type: "play", playing: true, trackId: track.id, positionMs: audio.currentTime * 1000 });
    return true;
  }

  async function recoverPlayback() {
    const audio = audioRef.current;
    if (musicSource.current !== "vinyl") return;
    const request = vinylRequest.current;
    const track = currentTrack?.id === Number(audio?.dataset.trackId) ? currentTrack : null;
    if (!audio || !track || (!isRemotePlaybackUrl(track.playbackUrl) && !track.neteaseAccount)) {
      setIsPlaying(false);
      setToast("歌曲加载失败，请重试或切换下一首");
      restoreBackgroundMusic();
      return;
    }
    const now = Date.now();
    const previousRecovery = lastPlaybackRecovery.current;
    if (recoveringVinylRequest.current === request) return;
    if (previousRecovery?.trackId === track.id && now - previousRecovery.attemptedAt < 30_000) {
      setIsPlaying(false);
      setToast("歌曲地址刷新后仍无法播放，请切换下一首");
      restoreBackgroundMusic();
      return;
    }

    const resumeAt = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
    recoveringVinylRequest.current = request;
    lastPlaybackRecovery.current = { trackId: track.id, attemptedAt: now };
    setIsPlaying(false);
    setToast("播放地址已过期，正在自动刷新…");
    try {
      let playbackUrl: string | null | undefined;
      if (track.neteaseAccount) {
        playbackUrl = await window.gameUpdater?.netease?.stream(track.id, true);
      } else {
        const refreshedPlaylist = await fetchPlaylist();
        if (request !== vinylRequest.current) return;
        const refreshedTrack = refreshedPlaylist.tracks.find((item) => item.id === track.id);
        playbackUrl = refreshedTrack?.playbackUrl;
        if (playbackUrl && refreshedTrack) {
          setPlaylist(refreshedPlaylist);
          setCurrentTrack(refreshedTrack);
        }
      }
      if (request !== vinylRequest.current) return;
      if (!playbackUrl) throw new Error("没有新的播放地址");
      audio.addEventListener("loadedmetadata", () => {
        if (request === vinylRequest.current && resumeAt > 0 && Number.isFinite(audio.duration)) audio.currentTime = Math.min(resumeAt, Math.max(0, audio.duration - .25));
      }, { once: true });
      audio.src = playbackUrl;
      audio.load();
      await audio.play();
      if (request === vinylRequest.current) setToast(`${track.name} 已恢复播放`);
    } catch {
      if (request !== vinylRequest.current) return;
      setIsPlaying(false);
      setToast("播放地址刷新失败，请检查网络或切换下一首");
      restoreBackgroundMusic();
    } finally {
      if (recoveringVinylRequest.current === request) recoveringVinylRequest.current = null;
    }
  }

  function togglePlayback() {
    const audio = audioRef.current;
    if (!audio) return;
    if (!playingTrackId) {
      const firstTrack = playlist?.tracks.find(canPlayTrack);
      if (firstTrack) void playTrack(firstTrack);
      return;
    }
    resetMusicSync();
    if (musicSource.current === "vinyl") {
      if (currentTrack) studyMusicLink.current?.({ type: "pause", playing: false, trackId: currentTrack.id, positionMs: audio.currentTime * 1000 });
      restoreBackgroundMusic();
    } else if (currentTrack) void playTrack(currentTrack);
  }

  // 拖动进度条：本地跳过去；正在放、TA 也在自习室时，把新位置发给 TA（TA 那边差得多就跟着跳）
  function seekTrack(seconds: number) {
    const audio = audioRef.current;
    if (!audio || musicSource.current !== "vinyl" || !currentTrack || !Number.isFinite(seconds)) return;
    audio.currentTime = Math.max(0, seconds);
    // 我拖了进度条：这首改由我带头，TA 跟着我
    resetMusicSync();
    vinylOrigin.current = "me";
    if (!audio.paused) studyMusicLink.current?.({ type: "play", playing: true, trackId: currentTrack.id, positionMs: audio.currentTime * 1000 });
  }

  // 上一首 / 下一首 / 放完一首接着放：按播放方式挑。随机时“上一首”回到刚才真正放过的那首
  function skipTrack(offset: number, ended = false) {
    const playableTracks = playlist?.tracks.filter(canPlayTrack) ?? [];
    if (!playableTracks.length) return false;
    const currentIndex = playableTracks.findIndex((track) => track.id === playingTrackId);
    if (playMode === "shuffle" && offset < 0 && !ended) {
      const history = shuffleHistory.current;
      while (history.length) {
        const back = playableTracks.find((track) => track.id === history.pop());
        if (back && back.id !== playingTrackId) {
          void playTrack(back);
          return true;
        }
      }
    }
    const nextIndex = pickNextIndex(playMode, playableTracks.length, currentIndex, offset, ended);
    if (nextIndex === null) return false;
    const next = playableTracks[nextIndex];
    if (playMode === "shuffle" && playingTrackId !== null && next.id !== playingTrackId) shuffleHistory.current = [...shuffleHistory.current.slice(-49), playingTrackId];
    if (next.id === playingTrackId && audioRef.current) audioRef.current.currentTime = 0;
    void playTrack(next);
    return true;
  }

  function changePlayMode() {
    const next = nextPlayMode(playMode);
    setPlayMode(next);
    shuffleHistory.current = [];
    try { window.localStorage.setItem(PLAY_MODE_KEY, next); } catch { /* 记不住也没关系，下次还是顺序播放 */ }
  }

  function finishVinylTrack() {
    if (musicSource.current !== "vinyl") return;
    setIsPlaying(false);
    if (vinylOrigin.current === "me") {
      // 顺序播放放完最后一首就停：唱片收回待机，小屋背景音乐接着放
      if (!skipTrack(1, true)) restoreBackgroundMusic();
      return;
    }
    // 跟着 TA 放的这首先放完了：安静等几秒 TA 的下一首（TA 那边换歌会发过来），别先冒出一段小屋背景音乐
    const request = vinylRequest.current;
    window.setTimeout(() => {
      if (request !== vinylRequest.current || musicSource.current !== "vinyl" || !audioRef.current?.ended) return;
      musicSource.current = "background";
      if (backgroundEnabled.current) void backgroundAudioRef.current?.play().catch(() => undefined);
    }, 6000);
  }

  function exitNeteaseShelf() {
    if (currentTrack?.neteaseAccount) stopVinyl();
  }

  // 停掉唱片并收起来：TA 正跟着我听的话，告诉 TA 停了
  function stopVinyl() {
    if (!currentTrack) return;
    if (musicSource.current === "vinyl" && vinylOrigin.current === "me") {
      studyMusicLink.current?.({ type: "pause", playing: false, trackId: currentTrack.id, positionMs: 0 });
    }
    restoreBackgroundMusic();
    const audio = audioRef.current;
    if (audio) {
      delete audio.dataset.trackId;
      audio.removeAttribute("src");
      audio.load();
    }
    setCurrentTrack(null);
  }

  // Scene buttons act on pointer down. A key press, or a tap in the scrolling portrait room, only arrives as a click.
  function isDeferredActivation(event: React.MouseEvent) {
    return event.detail === 0 || tapDeferred.current;
  }

  function onActivate(action: () => void) {
    return (event: React.MouseEvent) => { if (isDeferredActivation(event)) action(); };
  }

  function handleRoomPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    const scroller = event.currentTarget.parentElement;
    // Where the room scrolls sideways, wait for the click so that a swipe does not press what is under the finger.
    tapDeferred.current = event.pointerType === "touch" && !decorating && Boolean(scroller && scroller.scrollWidth > scroller.clientWidth + 1);
    if (tapDeferred.current || strokeCat(event)) event.stopPropagation();
  }

  function handleRoomClick(event: React.MouseEvent<HTMLDivElement>) {
    if (tapDeferred.current && strokeCat(event)) event.stopPropagation();
  }

  // Cats let clicks through to the scene, so find the one drawn on top under the pointer.
  function strokeCat(event: React.MouseEvent) {
    if (game.scene !== "room" || decorating || overlay || sceneTransition || feedingRef.current.phase !== "IDLE") return false;
    const target = event.target as HTMLElement;
    if (target.closest(".food-bowl, .christmas-window")) return false;
    const inFront = Number(target.closest<HTMLElement>("[data-scene-depth]")?.style.zIndex ?? 0);
    const cats = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[data-pet-id]"))
      .sort((a, b) => Number(b.style.zIndex) - Number(a.style.zIndex));
    const touched = cats.find((cat) => {
      const bounds = cat.querySelector(".cat-base")?.getBoundingClientRect();
      if (!bounds || Number(cat.style.zIndex) < inFront) return false;
      const x = (event.clientX - bounds.left) / bounds.width;
      const y = (event.clientY - bounds.top) / bounds.height;
      return x > .15 && x < .9 && y > (cat.querySelector(".cat-pose-sleep") ? .45 : .22) && y < .95;
    });
    const id = touched?.dataset.petId as PetId | undefined;
    if (!id || id === game.pet && (walking || resting || wakingUp || scratching || headShaking)) return false;
    haltStroll(id);
    const asleep = Boolean(touched?.querySelector(".cat-pose-sleep"));
    if (id === game.pet && !asleep) resetStatusAnimation();
    playSound("purr");
    setPetting((current) => ({ id, asleep, frame: 0, serial: (current?.serial ?? 0) + 1 }));
    return true;
  }

  // Put a strolling roommate back at rest where it is on screen.
  function haltStroll(id: PetId) {
    const stroll = strolls.current.get(id);
    if (!stroll) return;
    window.clearInterval(stroll.timer);
    strolls.current.delete(id);
    lastStrollAt.current = Date.now();
    setGame((current) => ({ ...current, petPositions: { ...current.petPositions, [id]: stroll.point } }));
    setRoommateWalks((current) => current[id] ? { ...current, [id]: { ...current[id], walking: false } } : current);
  }

  function startStroll(id: PetId) {
    const room = roomRef.current;
    const element = room?.querySelector<HTMLElement>(`[data-pet-id="${id}"]`);
    if (!room || !element || strolls.current.size) return;
    const from = game.petPositions[id] ?? ROOMMATE_POSITIONS[id];
    const others = game.adoptedPets.filter((other) => other !== id).map((other) => catFootprint(readCatPosition(other)));
    const roomBounds = room.getBoundingClientRect();
    const hudTop = Math.min(...Array.from(document.querySelectorAll(".pet-status, .game-dock")).map((node) => node.getBoundingClientRect().top));
    const maxY = Math.min(88, (hudTop - roomBounds.top) / roomBounds.height * 100 - 3);
    const path = pickStrollPath(from, [...getSceneObstacles(undefined, true), ...others], maxY);
    if (!path) return;
    const steps = planStroll(path, roomBounds, element.getBoundingClientRect().width);
    let tick = 0;
    const stroll = { point: from, timer: 0 };
    stroll.timer = window.setInterval(() => {
      const step = steps[tick];
      tick += 1;
      if (step) {
        stroll.point = step.point;
        element.style.left = `${step.point.x}%`;
        element.style.top = `${step.point.y}%`;
        setRoommateWalks((current) => current[id]?.walking && current[id].frame === step.frame && current[id].direction === step.direction
          ? current : { ...current, [id]: { direction: step.direction, frame: step.frame, walking: true } });
      } else if (tick === steps.length + 1) {
        // Paws together for a moment before sitting down.
        setRoommateWalks((current) => ({ ...current, [id]: { direction: steps[steps.length - 1].direction, frame: 0, walking: true } }));
      } else if (tick > steps.length + STROLL_SETTLE_TICKS) haltStroll(id);
    }, CAT_ANIMATION_TICK_MS);
    strolls.current.set(id, stroll);
  }

  const strollRoommate = useEffectEvent(() => {
    if (document.hidden || strolls.current.size || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const now = Date.now();
    if (now - lastStrollAt.current < ROOMMATE_STROLL_COOLDOWN_MS) return;
    const calm = game.adoptedPets.filter((id) => {
      if (id === game.pet || petting?.id === id || getSleepRemainingMs(game.petSleep[id]?.endsAt, now) > 0) return false;
      const stats = game.petStats[id];
      const frame = getLoopedStatusFrame(CAT_STATUS_ANIMATIONS[getCatStatus(stats.energy, stats.sleepiness)].frames, now + ROOMMATE_CLOCK_OFFSET[id]);
      return frame.pose === "idle" && canPetMove(stats.energy) && Math.random() < WANDER_CHANCE[getCatStatLevel(stats.energy)];
    });
    if (calm.length) startStroll(calm[Math.floor(Math.random() * calm.length)]);
  });
  const haltStrolls = useEffectEvent(() => { for (const id of [...strolls.current.keys()]) haltStroll(id); });

  useEffect(() => {
    if (!ready || game.scene !== "room" || game.adoptedPets.length < 2 || overlay || decorating || sceneTransition || studyOpen || globeOpen) return;
    const timer = window.setInterval(strollRoommate, ROOMMATE_STROLL_CHECK_MS);
    return () => { window.clearInterval(timer); haltStrolls(); };
  }, [decorating, game.adoptedPets.length, game.scene, globeOpen, overlay, ready, sceneTransition, studyOpen]);

  useEffect(() => {
    if (!petting) return;
    const frames = petting.asleep ? CAT_PET_SLEEP_FRAMES : CAT_PET_FRAMES;
    const timer = window.setTimeout(() => {
      setPetting((current) => current?.serial !== petting.serial ? current
        : petting.frame + 1 < frames.length ? { ...petting, frame: petting.frame + 1 } : null);
    }, frames[petting.frame].duration);
    return () => window.clearTimeout(timer);
  }, [petting]);

  // In portrait the room is wider than the screen: bring the cat, or the field, into view.
  const showInRoom = useEffectEvent(() => {
    const scroller = roomRef.current?.parentElement;
    if (!scroller || scroller.scrollWidth <= scroller.clientWidth + 1) return;
    const x = game.scene === "yard" ? 53 : feedingBusy ? bowlPosition.x : game.catPosition.x;
    scroller.scrollTo({ left: x / 100 * scroller.scrollWidth - scroller.clientWidth / 2 });
  });
  useEffect(() => { if (ready) showInRoom(); }, [feedingBusy, game.pet, game.scene, ready]);

  function moveCat(event: React.MouseEvent<HTMLDivElement>) {
    if (game.scene !== "room" || decorating || overlay || sceneTransition || (event.target as HTMLElement).closest("[data-interactive], [data-furniture]")) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const clicked = { x: (event.clientX - bounds.left) / bounds.width * 100, y: (event.clientY - bounds.top) / bounds.height * 100 };
    // Clicking the tree only sets off the sparkle burst; the cat stays where it is (and keeps sleeping).
    if (isInsideTree(clicked)) {
      treeSparklesRef.current?.burst(clicked);
      return;
    }
    if (resting) {
      requestSleepInterrupt();
      return;
    }
    if (refuseMovement()) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const obstacles = getSceneObstacles();
    const target = clampToScene({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    }, game.scene, obstacles);
    walkCatTo(target);
    event.currentTarget.focus();
  }

  function walkCatTo(target: Point, onFinished?: () => void, shouldJump = false, excludeFurniture?: string) {
    if (feedingRef.current.phase !== "IDLE") return;
    const obstacles = getSceneObstacles(excludeFurniture);
    // A walk interrupted mid-stride (e.g. a held arrow key) carries on from its exact
    // point, speed and leg phase instead of restarting from a standstill.
    const carried = liveWalk.current;
    const start = carried?.point ?? readCatPosition(game.pet);
    const path = getWalkPath(start, target, game.scene, obstacles);
    if (!path.length) { setToast("这里暂时走不过去，试试其他位置吧"); return; }
    window.clearTimeout(walkingTimer.current);
    window.cancelAnimationFrame(motionFrame.current);
    setPetting(null);
    resetStatusAnimation();
    setResting(false);
    setLounging(false);
    setScratching(false);
    setJumping(shouldJump);
    setWalkSettling(false);
    setWalking(true);
    setGame((current) => current.catFurniture ? { ...current, catFurniture: null } : current);
    const room = roomRef.current?.getBoundingClientRect();
    const catElement = roomRef.current?.querySelector<HTMLElement>(".walking-cat");
    const plan = planWalk([start, ...path], { width: room?.width || 1000, height: room?.height || 600 },
      catElement?.getBoundingClientRect().width || 120, carried?.speed ?? 0, carried?.stride ?? 0);
    let shownFrame = -1;
    let shownDirection: WalkDirection | null = null;
    // The clock starts now, not at the first frame: a held key restarts the walk every
    // ~30ms, and losing the first frame of each restart made the cat stutter.
    const startedAt = performance.now();
    const animate = (time: number) => {
      const sample = sampleWalk(plan, Math.max(0, time - startedAt));
      const point = sample.point;
      liveWalk.current = { point, speed: sample.speed, stride: plan.strideOffset + sample.distance };
      // Position goes straight to the DOM; React only re-renders when the leg frame or facing changes.
      if (catElement) { catElement.style.left = `${point.x}%`; catElement.style.top = `${point.y}%`; }
      if (sample.frame !== shownFrame) {
        shownFrame = sample.frame;
        setWalkFrame(sample.frame);
        if (sample.frame % 2 === 0) playSound("step");
      }
      if (sample.direction !== shownDirection) { shownDirection = sample.direction; setDirection(sample.direction); }
      if (!sample.done) { motionFrame.current = window.requestAnimationFrame(animate); return; }
      liveWalk.current = null;
      setGame((current) => ({ ...current, catPosition: point, catFurniture: null }));
      setWalkSettling(true);
      walkingTimer.current = window.setTimeout(() => {
        setWalkSettling(false); setWalking(false); setJumping(false); onFinished?.();
      }, WALK_SETTLE_MS);
    };
    motionFrame.current = window.requestAnimationFrame(animate);
  }

  // Stop a walk in place and keep the cat where it actually is on screen.
  function haltWalk() {
    window.clearTimeout(walkingTimer.current);
    window.cancelAnimationFrame(motionFrame.current);
    const live = liveWalk.current;
    liveWalk.current = null;
    if (live) setGame((current) => ({ ...current, catPosition: live.point }));
    setWalkSettling(false);
    setWalking(false);
  }

  function wanderNearby() {
    const obstacles = getSceneObstacles();
    const start = readCatPosition(game.pet);
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const angle = Math.random() * Math.PI * 2;
      const distance = 6 + Math.random() * 8;
      const target = clampToScene({ x: start.x + Math.cos(angle) * distance, y: start.y + Math.sin(angle) * distance * .5 }, game.scene, obstacles);
      if (Math.hypot(target.x - start.x, target.y - start.y) < 4) continue;
      const path = getWalkPath(start, target, game.scene, obstacles);
      if (!path.length || path.length > 2) continue;
      lastWanderAt.current = Date.now();
      walkCatTo(target);
      return;
    }
  }

  function moveCatToFurniture(item: (typeof furnitureItems)[number], position: Point, heightOverride?: number) {
    if (refuseMovement(Boolean(item.rest))) return;
    if (item.rest) {
      const occupyingPet = game.adoptedPets.find((id) => {
        if (id === game.pet) return false;
        const sleep = game.petSleep[id] ?? INITIAL_GAME.petSleep[id];
        return sleep.furnitureId === item.id && getSleepRemainingMs(sleep.endsAt) > 0;
      });
      if (occupyingPet) {
        setToast(`${game.petNames[occupyingPet]}正在${item.name}睡觉，请换一个猫窝`);
        return;
      }
    }
    const target = getFurnitureTarget(position, heightOverride ?? item.standHeight);
    walkCatTo(target, () => {
      setGame((current) => ({ ...current, catFurniture: target.onTop ? item.id : null }));
      if (item.rest) {
        const sleepEndsAt = Date.now() + SLEEP_DURATION_MS;
        setResting(true);
        setSleepRemainingMs(SLEEP_DURATION_MS);
        sleepInterruptReadyAt.current = Date.now() + 900;
        setGame((current) => ({
          ...current,
          statsUpdatedAt: Date.now(),
          petStats: { ...current.petStats, [current.pet]: { energy: current.energy, sleepiness: current.sleepiness, statsUpdatedAt: Date.now() } },
          petSleep: { ...current.petSleep, [current.pet]: { endsAt: sleepEndsAt, rest: item.rest, furnitureId: item.id } },
          sleepEndsAt,
          sleepRest: item.rest,
        }));
        setToast(`${pet.name}开始在${item.name}睡觉，3小时后困倦值降低 ${item.rest}`);
      } else if ("lounge" in item && item.lounge) {
        setLounging(true);
        setToast(`${pet.name}在${item.name}上安静地休息`);
      } else if ("action" in item && item.action === "scratch") {
        setScratching(true);
        setToast(item.id === "yarnBasket" ? `${pet.name}拨动了彩色毛线球` : `${pet.name}认真磨了磨小爪子`);
      }
    }, target.jumping, item.id);
  }

  async function checkIn(event: React.FormEvent) {
    event.preventDefault();
    const content = noteText.trim();
    if (!ready || !content || !deviceId || savingCheckin || checkinSaveLock.current || !historyReady) return;
    const submittedDraft = noteText;
    const submittedAt = new Date();
    const date = localDate(submittedAt);
    setToday(date);
    setDateLabel(submittedAt.toLocaleDateString("zh-CN", { month: "long", day: "numeric", weekday: "short" }));
    const recordCount = history.filter((record) => record.date === date).length;
    let reward: number = getJournalReward(recordCount + 1);
    checkinSaveLock.current = true;
    setSavingCheckin(true);
    try {
      let record: CheckinRecord;
      if (navigator.userAgent.includes("BerryWorkoutDesktop")) {
        record = { id: Date.now(), date, content, category, rating, reward, createdAt: submittedAt.toISOString() };
        const records = [record, ...history];
        writePersisted("berry-workout-history", JSON.stringify(records));
      } else {
        const response = await fetch("/api/checkins", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ deviceId, date, content, category, rating }),
        });
        if (!response.ok) throw new Error();
        record = (await response.json() as { record: CheckinRecord }).record;
        reward = record.reward ?? 0;
      }
      setHistory((records) => [record, ...records.filter((item) => item.id !== record.id)]);
      setHistoryMeta((meta) => meta ? { ...meta, total: meta.total + 1, totalDays: meta.totalDays + (history.some((item) => item.date === date) ? 0 : 1) } : null);
      setGame((current) => ({ ...current, berries: current.berries + reward, streak: getJournalStreak(current.lastCheckin, current.streak, date, true), lastCheckin: date, lastActivity: content }));
      setNoteText((draft) => draft === submittedDraft ? "" : draft);
      writePersisted("berry-journal-category", category);
      setToast(reward ? `今天的记忆已经收好啦，获得 ${reward} 个草莓 🍓` : "今天的三次记录奖励已经领完，记忆仍然收好啦");
    } catch {
      setToast("记录保存失败，请稍后再试");
    } finally {
      checkinSaveLock.current = false;
      setSavingCheckin(false);
    }
  }

  function buyFood(item: (typeof storeFoodItems)[number]) {
    if (game.berries < item.price) {
      setToast("草莓不够，再写几篇日记吧！");
      return;
    }
    setGame((current) => current.berries < item.price ? current : {
      ...current,
      berries: current.berries - item.price,
      inventory: { ...current.inventory, [item.id]: current.inventory[item.id] + 1 },
    });
    playSound("buy");
    setToast(`${item.name} 已放进背包`);
  }

  // 买食材、买调料：放不下、草莓不够都先说清楚，不扣草莓；连点两下时以最新的存档为准
  function buyGrocery(item: ShopFood) {
    const no = whyNotFood(game, item);
    if (no) { setToast(no); return; }
    setGame((current) => whyNotFood(current, item) ? current : {
      ...current,
      berries: current.berries - item.price,
      ...putInPantry(current.produce, current.groceries, { [item.id]: item.pack }),
    });
    playSound("buy");
    const room = fridgeRoom(game.produce, game.groceries) - item.pack;
    setToast(room ? `${item.name}已放进冰箱${room <= 6 ? `，还剩 ${room} 格` : ""}` : `${item.name}已放进冰箱，这下满了`);
  }

  function buySeasoning(item: (typeof seasoningItems)[number]) {
    const no = whyNotSeasoning(game, item);
    if (no) { setToast(no); return; }
    setGame((current) => whyNotSeasoning(current, item) ? current : {
      ...current,
      berries: current.berries - item.price,
      seasonings: { ...current.seasonings, [item.id]: current.seasonings[item.id] + item.uses },
    });
    playSound("buy");
    setToast(`${item.name}已放到厨房的调料架上`);
  }

  /** 水晶球里炒菜，每放一次调料就少一次 */
  function spendSeasoning(id: SeasoningId) {
    setGame((current) => ({ ...current, seasonings: { ...current.seasonings, [id]: Math.max(0, current.seasonings[id] - 1) } }));
  }

  /** 水晶球厨房从冰箱拿走几样，或者把没用上的放回来 */
  function changePantry(items: Partial<Record<PantryId, number>>, back: boolean) {
    setGame((current) => ({ ...current, ...(back ? putInPantry : takeFromPantry)(current.produce, current.groceries, items) }));
  }

  function buyFurniture(item: (typeof furnitureItems)[number]) {
    if (feedingRef.current.phase !== "IDLE") { setToast("等猫咪吃完再摆放新家具吧"); return; }
    if (game.purchased.includes(item.id)) return;
    if (game.berries < item.price) {
      setToast("草莓不够，再写几篇日记吧！");
      return;
    }
    const position = findFurniturePlacement(item.id, DEFAULT_FURNITURE_POSITIONS[item.id], game.furniturePositions, game.purchased);
    if (!position) {
      setToast("屋里暂时没有空位，请先调整家具的位置");
      return;
    }
    setGame((current) => {
      if (current.purchased.includes(item.id) || current.berries < item.price) return current;
      const available = current === game ? position
        : findFurniturePlacement(item.id, DEFAULT_FURNITURE_POSITIONS[item.id], current.furniturePositions, current.purchased);
      if (!available) return current;
      return {
        ...current,
        berries: current.berries - item.price,
        purchased: [...current.purchased, item.id],
        furniturePositions: { ...current.furniturePositions, [item.id]: available },
      };
    });
    playSound("buy");
    setToast(`${item.name} 已送到小屋`);
  }

  function openCocktailBook() {
    if (!ownsCocktailBook) return;
    setRecipeBookIndex(0);
    setOverlay("recipe-book");
  }

  function buyCocktailBook() {
    if (ownsCocktailBook) {
      openCocktailBook();
      return;
    }
    if (game.berries < COCKTAIL_BOOK.price) {
      setToast("草莓不够，再写几篇日记吧！");
      return;
    }
    setGame((current) => {
      if (current.purchased.includes(COCKTAIL_BOOK.id) || current.berries < COCKTAIL_BOOK.price) return current;
      return {
        ...current,
        berries: current.berries - COCKTAIL_BOOK.price,
        purchased: [...current.purchased, COCKTAIL_BOOK.id],
      };
    });
    setRecipeBookIndex(0);
    setOverlay("bag");
    playSound("buy");
    setToast("莓果调酒书已放进背包");
  }

  function feedPet(foodId: FoodId) {
    if (feedingRef.current.phase !== "IDLE") return;
    if (!ready || sceneTransition || decorating || game.scene !== "room") { setToast("回到小屋后再投喂吧"); return; }
    const item = foodItems.find((food) => food.id === foodId)!;
    if (!game.inventory[foodId]) {
      setToast("背包里没有这种食物了");
      return;
    }
    if (inspectedPetStats.energy >= 100) {
      setToast(`${inspectedPet.name} 现在精神满满！`);
      return;
    }
    const sleep = game.petSleep[inspectedPetId];
    const placement = getBowlPlacement(inspectedPetId, game.bowlPosition, true);
    haltStroll(inspectedPetId);
    setPetting(null);
    const from = readCatPosition(inspectedPetId);
    const session = placement && beginFeeding(feedingRef.current, {
      from, target: placement.target, obstacles: getSceneObstacles(sleep?.furnitureId ?? undefined),
      sleeping: getSleepRemainingMs(sleep?.endsAt) > 0 || inspectedPetId === game.pet && (lounging || wakingUp || currentStatusFrame.pose === "sleep"),
      petId: inspectedPetId, foodId, energy: item.energy,
    });
    if (!session) { setToast("碗边暂时走不过去，请先给猫咪留一点空地"); return; }
    // Switch first, then acquire the synchronous session lock before any animation or inventory update.
    if (inspectedPetId !== game.pet) switchControlledPet(inspectedPetId);
    feedingRef.current = session;
    setFeeding(session);
    haltWalk();
    window.clearInterval(scratchTimer.current);
    window.clearTimeout(headShakeTimer.current);
    setWalking(false);
    setJumping(false);
    setResting(false);
    setLounging(false);
    setScratching(false);
    setWakingUp(false);
    setHeadShaking(false);
    setInterruptConfirm(false);
    setSleepRemainingMs(0);
    resetStatusAnimation();
    setGame((current) => ({
      ...current, catPosition: from,
      inventory: { ...current.inventory, [foodId]: current.inventory[foodId] - 1 },
      petSleep: { ...current.petSleep, [inspectedPetId]: { endsAt: null, rest: 0, furnitureId: null } },
      sleepEndsAt: null, sleepRest: 0, statsUpdatedAt: Date.now(),
    }));
    setOverlay(null);
    setToast(session.phase === "WAKING" ? `${inspectedPet.name}闻到香味，起床吃饭啦` : `${inspectedPet.name}正走向食物碗`);
  }

  function cookDish(dish: (typeof cookedDishes)[number]) {
    if (game.cooking) {
      setToast("灶台正在忙，等这道菜做好吧");
      return;
    }
    if (!game.produce[dish.cropId]) {
      setToast(`背包里没有${cropItems.find((crop) => crop.id === dish.cropId)?.name}了`);
      return;
    }
    const startedAt = Date.now();
    setKitchenNow(startedAt);
    setGame((current) => ({
      ...current,
      produce: { ...current.produce, [dish.cropId]: current.produce[dish.cropId] - 1 },
      cooking: { dishId: dish.id, startedAt, endsAt: startedAt + dish.cookMinutes * 60_000 },
    }));
    setToast(`${dish.name}开始烹饪，${dish.cookMinutes} 分钟后完成`);
  }

  function switchControlledPet(id: PetId) {
    if (feedingRef.current.phase !== "IDLE") return;
    if (id === game.pet) return;
    const now = Date.now();
    const targetSleep = game.petSleep[id] ?? INITIAL_GAME.petSleep[id];
    const targetSleepRemaining = getSleepRemainingMs(targetSleep.endsAt, now);
    const savedTargetStats = game.petStats[id] ?? INITIAL_GAME.petStats[id];
    const targetStats = settlePetSleep(savedTargetStats.energy, savedTargetStats.sleepiness, savedTargetStats.statsUpdatedAt > 0 ? savedTargetStats.statsUpdatedAt : now, targetSleep.endsAt, targetSleep.rest, now);
    haltWalk();
    haltStroll(id);
    setPetting(null);
    setWalking(false);
    setJumping(false);
    setLounging(false);
    setScratching(false);
    setWakingUp(false);
    setHeadShaking(false);
    setInterruptConfirm(false);
    setResting(targetSleepRemaining > 0);
    setSleepRemainingMs(targetSleepRemaining);
    sleepInterruptReadyAt.current = now + 300;
    setCatStatus(getCatStatus(targetStats.energy, targetStats.sleepiness));
    setStatusFrame(0);
    setStatusIdle(true);
    setStatusTransition(null);
    setStatusTransitionTarget(null);
    setInspectedPetId(id);
    setOverlay(null);
    setGame((current) => {
      const currentTargetStats = current.petStats[id] ?? INITIAL_GAME.petStats[id];
      const currentTargetSleep = current.petSleep[id] ?? INITIAL_GAME.petSleep[id];
      const settled = settlePetSleep(currentTargetStats.energy, currentTargetStats.sleepiness, currentTargetStats.statsUpdatedAt > 0 ? currentTargetStats.statsUpdatedAt : now, currentTargetSleep.endsAt, currentTargetSleep.rest, now);
      const nextStats = { energy: settled.energy, sleepiness: settled.sleepiness, statsUpdatedAt: settled.statsUpdatedAt };
      return {
        ...current,
        pet: id,
        adoptedPets: current.adoptedPets.includes(id) ? current.adoptedPets : [...current.adoptedPets, id],
        petStats: {
          ...current.petStats,
          [current.pet]: { energy: current.energy, sleepiness: current.sleepiness, statsUpdatedAt: current.statsUpdatedAt },
          [id]: nextStats,
        },
        petSleep: settled.sleepEnded ? { ...current.petSleep, [id]: { endsAt: null, rest: 0, furnitureId: null } } : current.petSleep,
        ...nextStats,
        catPosition: current.petPositions[id] ?? ROOMMATE_POSITIONS[id],
        petPositions: {
          ...current.petPositions,
          [current.pet]: current.catPosition,
          [id]: current.petPositions[id] ?? ROOMMATE_POSITIONS[id],
        },
        catFurniture: getSleepRemainingMs(currentTargetSleep.endsAt, now) > 0 ? currentTargetSleep.furnitureId : null,
        sleepEndsAt: settled.sleepEndsAt,
        sleepRest: settled.sleepRest,
      };
    });
  }

  function cycleControlledPet() {
    if (feedingRef.current.phase !== "IDLE") return;
    const index = game.adoptedPets.indexOf(game.pet);
    const id = game.adoptedPets[(index + 1) % game.adoptedPets.length];
    switchControlledPet(id);
    setToast(`已切换控制 ${game.petNames[id]}`);
  }

  function adoptPet(id: PetId) {
    if (feedingRef.current.phase !== "IDLE") return;
    const chosen = pets.find((item) => item.id === id)!;
    if (game.adoptedPets.includes(id)) {
      switchControlledPet(id);
      setToast(`已切换控制 ${game.petNames[id]}`);
      return;
    }
    switchControlledPet(id);
    setToast(`${chosen.name} 已经住进小屋，现在由你控制啦！`);
  }

  function resetFurniture() {
    if (feedingRef.current.phase !== "IDLE") return;
    bowlDragRef.current = null;
    setBowlDraft(null);
    setDragging(null);
    setGame((current) => ({ ...current, furniturePositions: arrangeFurniture(current.purchased) ?? current.furniturePositions, bowlPosition: { ...DEFAULT_BOWL_POSITION } }));
    setToast("家具已经恢复到推荐位置");
  }

  function changeScene() {
    if (feedingRef.current.phase !== "IDLE") { setToast("等猫咪吃完再出门吧"); return; }
    if (sceneTransition) return;
    if (resting) {
      setToast(`${pet.name}正在睡觉，还剩 ${formatSleepRemaining(sleepRemainingMs)}`);
      return;
    }
    setOverlay(null);
    setDecorating(false);
    setSeedStorageOpen(false);
    putSeedsAway();
    setWatering(false);
    setWateringPlot(null);
    setLounging(false);
    setScratching(false);
    haltWalk();
    setWalking(false);
    setSceneTransition(true);
    playSound("door");
    window.setTimeout(() => {
      setGame((current) => ({
        ...current,
        scene: current.scene === "room" ? "yard" : "room",
        catPosition: current.scene === "yard" ? { x: 70, y: 61 } : current.catPosition,
        catFurniture: null,
      }));
      window.setTimeout(() => setSceneTransition(false), 80);
    }, 320);
  }

  function buySeed(cropId: CropId) {
    const crop = cropItems.find((item) => item.id === cropId)!;
    if (game.berries < crop.seedPrice) {
      setToast("草莓不够，先完成记录吧");
      return false;
    }
    setGame((current) => current.berries < crop.seedPrice ? current : {
      ...current,
      berries: current.berries - crop.seedPrice,
      seeds: { ...current.seeds, [cropId]: current.seeds[cropId] + 1 },
    });
    playSound("buy");
    setToast(`买到一包${crop.name}种子`);
    return true;
  }

  function showPlotEffect(index: number, type: PlotEffect["type"], ms: number) {
    setPlotEffects((current) => [...current.filter((effect) => effect.index !== index), { index, type }]);
    window.setTimeout(() => setPlotEffects((current) => current.filter((effect) => effect.index !== index || effect.type !== type)), ms);
  }

  // 扫过几块田时，一次画面更新里可能点了好几块，所以够不够种子、熟没熟都以最新的存档为准
  function plantCrop(index: number, cropId: CropId) {
    if (!game.seeds[cropId]) {
      setToast("这种种子用完了，换一种或者再买一包");
      return;
    }
    const now = Date.now();
    const wateredAt = weather.kind === "rain" || weather.kind === "thunderstorm" ? now : null;
    setGame((current) => !current.seeds[cropId] || current.farmPlots[index] ? current : {
      ...current,
      seeds: { ...current.seeds, [cropId]: current.seeds[cropId] - 1 },
      farmPlots: current.farmPlots.map((plot, plotIndex) => plotIndex === index ? { cropId, plantedAt: now, wateredAt } : plot),
    });
    if (game.seeds[cropId] <= 1) setSelectedSeed(null);
    setFarmNow(now);
    playSound("plant");
    showPlotEffect(index, "seed", 700);
    setToast(wateredAt ? "种下啦，雨水也帮忙浇好了" : "种下啦，再点一下就能浇水");
  }

  function waterPlot(index: number) {
    const now = Date.now();
    setGame((current) => ({ ...current, farmPlots: current.farmPlots.map((item, plotIndex) => plotIndex === index && item && !item.wateredAt ? { ...item, wateredAt: now } : item) }));
    setFarmNow(now);
    setWateringPlot(index);
    playSound("water");
    showPlotEffect(index, "water", 900);
    window.setTimeout(() => setWateringPlot((current) => current === index ? null : current), 900);
    setToast("浇好水啦，开始慢慢长大");
  }

  function harvestPlot(index: number, cropId: CropId) {
    const crop = cropItems.find((item) => item.id === cropId)!;
    // 冰箱放不下就先留在地里，熟了的菜不会坏；草莓、猫薄荷、向日葵不占冰箱
    const full = (state: typeof game) => FARM_FOODS.some((food) => food.id === cropId) && fridgeRoom(state.produce, state.groceries) < crop.harvest;
    if (full(game)) {
      const room = fridgeRoom(game.produce, game.groceries);
      setToast(room ? `冰箱只剩 ${room} 格，放不下 ${crop.harvest} 份${crop.name}，先留在地里` : `冰箱满了，${crop.name}先留在地里，做几道菜再来收`);
      return;
    }
    setGame((current) => current.farmPlots[index]?.cropId !== cropId || full(current) ? current : {
      ...current,
      produce: { ...current.produce, [cropId]: current.produce[cropId] + crop.harvest },
      farmPlots: current.farmPlots.map((item, plotIndex) => plotIndex === index ? null : item),
    });
    playSound("harvest");
    showPlotEffect(index, "harvest", 700);
    setToast(`收了${crop.name} ×${crop.harvest}，${FARM_FOODS.some((food) => food.id === cropId) ? "放进冰箱了" : "收进背包了"}`);
    if (cropId === "catnip" && !resting && !wakingUp) {
      const position = PLOT_POSITIONS[index];
      walkCatTo({ x: position.x - 4, y: position.y + 4 }, () => {
        setStatusIdle(false);
        setToast(`${pet.name}闻到猫薄荷，开心地玩了起来！`);
      });
    }
  }

  function pickSeed(cropId: CropId) {
    setSelectedSeed(cropId);
    setSeedStorageOpen(false);
    setSeedTrayOpen(true);
    setWatering(false);
    setWateringPlot(null);
  }

  function putSeedsAway() {
    setSelectedSeed(null);
    setSeedTrayOpen(false);
  }

  function toggleWateringCan() {
    setWatering((value) => !value);
    setWateringPlot(null);
    setSeedStorageOpen(false);
    putSeedsAway();
    setToast(watering ? "放下浇水壶" : "拿起浇水壶，按住扫过几块田可以一起浇");
  }

  /** 点一块田：空的就种，干的就浇，熟的就收。sweeping 是按住扫过来的，只做事、不提示 */
  function handlePlot(index: number, sweeping = false) {
    const plot = game.farmPlots[index];
    if (!plot) {
      if (selectedSeed) plantCrop(index, selectedSeed);
      else if (!sweeping && !watering) { setSeedTrayOpen(true); setToast("挑一种种子，再点空田种下"); }
      return;
    }
    if (getCropStage(plot, Date.now()) === "mature") harvestPlot(index, plot.cropId);
    else if (!plot.wateredAt) waterPlot(index);
    else if (!sweeping) setToast(`${cropItems.find((item) => item.id === plot.cropId)!.name}还在长，还要 ${formatRemaining(plot)}`);
  }

  function pressPlot(index: number, event: React.PointerEvent) {
    event.stopPropagation();
    plotSweep.current = { seen: new Set([index]), x: event.clientX, y: event.clientY };
    handlePlot(index);
  }

  /** 按住不放扫过去：经过的每块田都做一遍。鼠标动得快时，中间的几块也补上 */
  function sweepPlots(event: React.PointerEvent) {
    const sweep = plotSweep.current;
    if (!sweep) return;
    if (!(event.buttons & 1)) { plotSweep.current = null; return; }
    const steps = Math.ceil(Math.hypot(event.clientX - sweep.x, event.clientY - sweep.y) / 24) || 1;
    for (let step = 1; step <= steps; step += 1) {
      const under = document.elementFromPoint(sweep.x + (event.clientX - sweep.x) * step / steps, sweep.y + (event.clientY - sweep.y) * step / steps);
      const index = Number(under?.closest<HTMLElement>("[data-plot]")?.dataset.plot ?? -1);
      if (index < 0 || sweep.seen.has(index)) continue;
      sweep.seen.add(index);
      handlePlot(index, true);
    }
    sweep.x = event.clientX;
    sweep.y = event.clientY;
  }

  return (
    <main className="game-page">
      {desktopUpdate && (
        <aside className="update-notice" role="status">
          {desktopUpdate.phase !== "downloading" && <button className="update-close" onClick={() => setDesktopUpdate(null)} aria-label="关闭更新提示">×</button>}
          <small>GAME UPDATE</small>
          <b>{desktopUpdate.name ?? (desktopUpdate.phase === "error" ? "更新失败" : "正在下载新版")}</b>
          <p>{desktopUpdate.phase === "downloading" ? `下载进度 ${Math.round(desktopUpdate.percent ?? 0)}%` : desktopUpdate.message ?? desktopUpdate.notes}</p>
          {desktopUpdate.phase === "available" && <button onClick={() => window.gameUpdater?.download()}>在游戏内下载</button>}
          {desktopUpdate.phase === "downloaded" && <button onClick={() => window.gameUpdater?.install()}>安装并重启游戏</button>}
        </aside>
      )}
      {showReleaseNotes && (
        <div className="release-modal-layer" role="dialog" aria-modal="true" aria-labelledby="release-title">
          <section className="release-modal">
            <div className="release-garland" aria-hidden="true">{RELEASE_GARLAND.map((style, index) => <i key={index} style={style} />)}</div>
            <header className="release-header">
              <span className="release-tag">UPDATE</span>
              <span className="release-version">v{RELEASE_VERSION}</span>
              <h1 id="release-title">{currentRelease.title ?? `已更新至 v${RELEASE_VERSION}`}</h1>
            </header>
            <div className="release-body">
              {currentRelease.highlights ? (
                <ul className="release-highlights">
                  {currentRelease.highlights.map((highlight) => (
                    <li key={highlight.title}>
                      <div className={highlight.smooth ? "release-shot is-smooth" : "release-shot"} style={releaseCropStyle(highlight.crop, highlight.art)} aria-hidden="true">
                        {highlight.twinkle && releaseBulbsIn(highlight.crop).map((style, index) => <i key={index} className="release-bulb" style={style} />)}
                        {highlight.sparkle && RELEASE_SPARKLES.map((style, index) => <i key={index} className="release-sparkle" style={style} />)}
                        {highlight.furniture && <img className="release-furniture" src={highlight.furniture} alt="" />}
                      </div>
                      <h2>{highlight.title}</h2>
                      <p>{highlight.detail}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="release-items">{currentRelease.items.map((item) => <li key={item}>{item}</li>)}</ul>
              )}
              {currentRelease.more && <ul className="release-items is-more">{currentRelease.more.map((item) => <li key={item}>{item}</li>)}</ul>}
              {RELEASE_HISTORY.length > 0 && (
                <details className="release-history">
                  <summary>以往更新 · {RELEASE_HISTORY.length} 个版本</summary>
                  {RELEASE_HISTORY.map((release) => (
                    <section key={release.version}>
                      <b>v{release.version}</b>
                      <ul>{[...release.items, ...release.more ?? []].map((item) => <li key={item}>{item}</li>)}</ul>
                    </section>
                  ))}
                </details>
              )}
            </div>
            <button autoFocus onClick={() => { writePersisted("berry-workout-release-notes-seen", RELEASE_VERSION); setShowReleaseNotes(false); }}>去小屋看看</button>
          </section>
        </div>
      )}
      <section className="game-stage" aria-label="OH 像素生活小屋">
        <audio ref={audioRef} onPlaying={() => setIsPlaying(musicSource.current === "vinyl")} onPause={() => setIsPlaying(false)} onEnded={(event) => { if (event.currentTarget.ended) finishVinylTrack(); }} onError={() => { void recoverPlayback(); }} />
        <audio ref={backgroundAudioRef} src={CHRISTMAS_MUSIC} loop onPlaying={() => setBackgroundPlaying(true)} onPause={() => setBackgroundPlaying(false)} />
        <div className="room-scroller">
        <div
          className={`game-room scene-${game.scene} ${decorating ? "decorating" : ""} ${sceneTransition ? "scene-fading" : ""} ${selectedSeed ? "seed-selected" : ""} ${watering ? "watering-selected" : ""} ${plannerOpen ? "planner-background" : ""}`}
          data-period={timePeriod}
          data-weather={weather.kind}
          ref={roomRef}
          tabIndex={0}
          onPointerDownCapture={handleRoomPointerDown}
          onClickCapture={handleRoomClick}
          onPointerDown={game.scene === "room" ? moveCat : undefined}
          onClick={(event) => { if (tapDeferred.current) moveCat(event); }}
          onPointerMove={(event) => {
            sweepPlots(event);
            const rect = event.currentTarget.getBoundingClientRect();
            if (selectedSeed || seedTrayOpen) {
              event.currentTarget.style.setProperty("--seed-x", `${event.clientX - rect.left}px`);
              event.currentTarget.style.setProperty("--seed-y", `${event.clientY - rect.top}px`);
            }
            if (watering) {
              event.currentTarget.style.setProperty("--watering-x", `${event.clientX - rect.left}px`);
              event.currentTarget.style.setProperty("--watering-y", `${event.clientY - rect.top}px`);
            }
          }}
          aria-label={game.scene === "room" ? "全屏像素小屋。点击地面或使用方向键移动猫咪。" : "全屏像素院子。点击田地进行种植，或使用导航栏。"}
        >
          {game.scene === "room"
            ? <canvas ref={sceneCanvasRef} className="room-background" role="img" aria-label="圣诞猫咪小屋" />
            : <img className="room-background" src={sceneAsset} alt="圣诞雪地小院" draggable={false} />}
          <div className="room-vignette" />
          {(["dim", "glow"] as const).map((layer) => (
            <div key={`${game.scene}-${layer}`} className={`garland-lights garland-${layer}`} aria-hidden="true">
              {GARLAND_BULB_STYLES[game.scene].map((style, index) => <i key={index} style={style} />)}
              {layer === "glow" && game.scene === "yard" && YARD_LANTERN_STYLES.map((style, index) => <b key={index} className="yard-lantern-glow" style={style} />)}
            </div>
          ))}
          {game.scene === "room" && (
            <div className="room-tree-depth" data-scene-depth="tree" aria-hidden="true" style={TREE_LAYER_STYLE}>
              <div style={{ ...TREE_ART_STYLE, backgroundImage: `url("${sceneAsset}")` }} />
            </div>
          )}
          {game.scene === "room" && <TreeSparkles ref={treeSparklesRef} dim={timePeriod === "morning" || timePeriod === "noon"} />}
          <button type="button" data-interactive className={`scene-door scene-door-${game.scene} room-hint`} data-hint={game.scene === "room" ? "去院子" : "回到室内"} onPointerDown={(event) => { event.stopPropagation(); changeScene(); }} onClick={onActivate(changeScene)} aria-label={game.scene === "room" ? "去院子" : "回到室内"} />
          {game.scene === "room" && <button type="button" data-interactive className="kitchen-hotspot room-hint" data-hint="厨房烹饪" onPointerDown={(event) => { event.stopPropagation(); openOverlay("kitchen"); }} onClick={onActivate(() => openOverlay("kitchen"))} aria-label="打开左墙厨房烹饪" />}
          {game.scene === "room" && <button type="button" data-interactive className="study-hotspot room-hint" data-hint="进入自习室" onPointerDown={(event) => { event.stopPropagation(); setDecorating(false); setStudyOpen(true); }} onClick={onActivate(() => { setDecorating(false); setStudyOpen(true); })} aria-label="进入自习室（计划板和黑胶唱片在里面）" />}
          {game.scene === "room" && <button type="button" data-interactive className="bar-hotspot room-hint" data-hint="开始调酒" onPointerDown={(event) => { event.stopPropagation(); openOverlay("bar"); }} onClick={onActivate(() => openOverlay("bar"))} aria-label="打开调酒台" />}
          {game.scene === "room" && (
            <button type="button" data-interactive data-scene-depth="tv" className="theater-tv room-hint" data-hint="进入放映室" onPointerDown={(event) => { event.stopPropagation(); openTheater(); }} onClick={onActivate(openTheater)} aria-label="进入放映室" />
          )}
          {globeAvailable && game.scene === "room" && <button type="button" data-interactive data-scene-depth="tv" className="snowglobe-hotspot room-hint" data-hint="走进水晶球" onPointerDown={(event) => { event.stopPropagation(); openSnowGlobe(event); }} onClick={(event) => { if (isDeferredActivation(event)) openSnowGlobe(event); }} aria-label="走进电视上的水晶球" />}
          {game.scene === "room" && <button type="button" data-interactive className="christmas-window room-hint" data-hint="看窗外的雪林" onClick={openForest} aria-label="看窗外的雪林" />}

          {game.scene === "yard" && <FarmPlots plots={game.farmPlots} now={farmNow} selectedSeed={selectedSeed} effects={plotEffects} onPress={pressPlot} onActivate={(index, event) => { if (isDeferredActivation(event)) handlePlot(index); }} />}

          {game.scene === "yard" && <button type="button" data-interactive className="seed-storage" onPointerDown={(event) => { event.stopPropagation(); putSeedsAway(); setSeedStorageOpen(true); setWatering(false); setWateringPlot(null); }} onClick={onActivate(() => { putSeedsAway(); setSeedStorageOpen(true); setWatering(false); setWateringPlot(null); })} aria-label="打开种子仓库"><span>种子仓库</span></button>}
          {game.scene === "yard" && selectedSeed && <span className="seed-cursor" aria-hidden="true"><CropIcon id={selectedSeed} /></span>}
          {game.scene === "yard" && watering && wateringPlot === null && <img className="watering-cursor" src="/game/watering-can-matched.png" alt="" />}
          {game.scene === "yard" && wateringPlot !== null && <div className="watering-animation" style={{ left: `${PLOT_POSITIONS[wateringPlot].x}%`, top: `${PLOT_POSITIONS[wateringPlot].y}%`, zIndex: Math.round(PLOT_POSITIONS[wateringPlot].y) + 5 }}><img src="/game/watering-can-matched.png" alt="" /><span className="water-spray"><i /><i /><i /><i /><i /></span><span className="water-impact"><i /><i /><i /></span></div>}
          {game.scene === "yard" && <button type="button" data-interactive className={`watering-can ${watering ? "selected" : ""}`} onPointerDown={(event) => { event.stopPropagation(); const rect = roomRef.current?.getBoundingClientRect(); if (rect) { roomRef.current?.style.setProperty("--watering-x", `${event.clientX - rect.left}px`); roomRef.current?.style.setProperty("--watering-y", `${event.clientY - rect.top}px`); } toggleWateringCan(); }} onClick={onActivate(toggleWateringCan)} aria-label={watering ? "放下浇水壶" : "拿起浇水壶"}><span>浇水壶</span></button>}

          {game.scene === "room" && ownedFurniture.map((item) => {
            const position = game.furniturePositions[item.id] ?? DEFAULT_FURNITURE_POSITIONS[item.id];
            const [width, height, anchor] = FURNITURE_SIZES[item.id];
            const sendCatToFurniture = (event: React.MouseEvent<HTMLButtonElement>) => {
              const heights = "platformHeights" in item ? item.platformHeights : undefined;
              const bounds = event.currentTarget.getBoundingClientRect();
              // A key press has no pointer position: send the cat to the lower platform.
              const upper = event.detail !== 0 && (event.clientY - bounds.top) / bounds.height < .5;
              moveCatToFurniture(item, position, heights ? heights[upper ? 1 : 0] : undefined);
            };
            return (
              <button
                key={item.id}
                type="button"
                data-furniture={item.id}
                data-scene-depth={item.id === "rug" ? "rug" : "furniture"}
                className={`placed-furniture furniture-${item.id} ${dragging === item.id ? "dragging" : ""}`}
                style={{ left: `${position.x}%`, top: `${position.y}%`, maxWidth: `${width}%`,
                  "--furniture-height-limit": `${height}cqh`, "--furniture-anchor": `${anchor}%`, zIndex: Math.round(position.y) } as CSSProperties}
                onPointerDown={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  if (feedingRef.current.phase !== "IDLE") return;
                  if (decorating) setDragging(item.id);
                  else sendCatToFurniture(event);
                }}
                onClick={(event) => { if (!decorating && isDeferredActivation(event)) sendCatToFurniture(event); }}
                aria-label={`${item.name}${decorating ? "，拖动可调整位置" : item.rest ? "，睡觉3小时" : item.standHeight === null ? "，走到旁边" : item.standHeight ? "，跳上去" : "，走上去"}`}
              >
                <img src={item.asset} alt="" draggable={false} />
                {"overlay" in item && item.overlay && <img className="furniture-overlay" src={item.overlay} alt="" draggable={false} />}
                {decorating && <span>拖动</span>}
              </button>
            );
          })}

          {game.scene === "room" && <FoodBowl state={feeding.bowl} position={bowlPosition} disabled={feedingBusy}
            decorating={decorating} dragging={dragging === "foodBowl"} invalid={bowlDraft?.valid === false} onPointerDown={startBowlDrag}
            onLostPointerCapture={(event) => { if (bowlDragRef.current?.pointerId === event.pointerId) { bowlDragRef.current = null; setBowlDraft(null); setDragging(null); } }}
            onClick={() => { if (decorating || bowlDragRef.current) return; setInspectedPetId(game.pet); openOverlay("bag"); }} />}

          {game.scene === "room" && game.adoptedPets.map((id) => {
            const controlled = id === game.pet;
            const cat = pets.find((item) => item.id === id)!;
            const position = controlled ? game.catPosition : game.petPositions[id] ?? ROOMMATE_POSITIONS[id];
            if (!controlled) {
              const roommateSleep = game.petSleep[id] ?? INITIAL_GAME.petSleep[id];
              const roommateSleepRemaining = getSleepRemainingMs(roommateSleep.endsAt, sleepNow);
              const roommateStats = game.petStats[id] ?? INITIAL_GAME.petStats[id];
              const roommateStatus = getCatStatus(roommateStats.energy, roommateStats.sleepiness);
              const roommatePetted = petting?.id === id ? pettingFrame : null;
              const roommateFrame = roommatePetted ?? getLoopedStatusFrame(CAT_STATUS_ANIMATIONS[roommateStatus].frames, roommateAnimationNow + ROOMMATE_CLOCK_OFFSET[id]);
              const roommateWalk = roommateWalks[id];
              const roommateFlip = roommateWalk?.direction.includes("left") && roommateSleepRemaining === 0 ? -1 : 1;
              const roommateAsset = roommateSleepRemaining > 0 ? cat.sleep : getStatusPoseAsset(cat, roommateFrame, isBreathRising(roommatePetted ? 0 : roommateAnimationNow + (id === "doubao" ? 700 : 1400)));
              return <div className={`scene-cat roommate-cat ${roommateSleepRemaining > 0 ? "sleeping" : ""}`} data-pet-id={id} data-scene-depth="cat" data-on-furniture={roommateSleepRemaining > 0 ? roommateSleep.furnitureId ?? undefined : undefined} key={id} style={{ left: `${position.x}%`, top: `${position.y}%`, zIndex: Math.round(position.y) + 1 }}>
                {roommateWalk?.walking && roommateSleepRemaining === 0
                  ? <span className="cat-base cat-walk-sprite cat-pose-walk" role="img" aria-label={`${game.petNames[id]}正在散步`} style={{ "--walk-frame": (roommateWalk.frame + WALK_REST_FRAME[roommateWalk.direction]) % 4, "--walk-row": WALK_DIRECTION_ROW[roommateWalk.direction] } as CSSProperties}><img className="cat-walk-sheet" src={cat.walkSheet} alt="" decoding="sync" draggable={false} /></span>
                  : <img className={`cat-base cat-pose-${roommateSleepRemaining > 0 ? "sleep" : roommateFrame.pose}`} src={roommateAsset} alt={roommateSleepRemaining > 0 ? `${game.petNames[id]}正在睡觉` : `${game.petNames[id]}正在${CAT_STATUS_ANIMATIONS[roommateStatus].name}`} style={{ transform: `scaleX(${roommateFlip})`, translate: roommateSleepRemaining > 0 && !roommatePetted ? undefined : `${(roommateFrame.x ?? 0) * roommateFlip}px ${roommateFrame.y ?? 0}px` }} />}
                {roommatePetted && <PetHearts key={petting?.serial} />}
                <b>{roommateSleepRemaining > 0 ? `${game.petNames[id]} · ${formatSleepRemaining(roommateSleepRemaining)}` : game.petNames[id]}</b>
              </div>;
            }
            return <div
              className={`scene-cat walking-cat ${walking ? "walking" : "status-animation"} ${feedingBusy ? "feeding-cat" : ""} ${jumping ? "jumping" : ""} ${resting ? "resting" : ""} ${lounging ? "lounging" : ""} ${scratching ? "scratching" : ""} ${wakingUp ? "waking-up" : ""} ${headShaking ? "head-shaking" : ""} ${facingLeft ? "facing-left" : ""}`}
              data-pet-id={id}
              data-scene-depth="cat"
              data-on-furniture={game.catFurniture ?? undefined}
              data-feeding-state={feeding.phase}
              data-cat-status={desiredCatStatus}
              data-active-status={catStatus}
              key={id}
              style={{ left: `${position.x}%`, top: `${position.y}%`, zIndex: game.catFurniture ? Math.round((game.furniturePositions[game.catFurniture] ?? DEFAULT_FURNITURE_POSITIONS[game.catFurniture]).y) + 2 : Math.round(position.y) + 2 }}
            >
              {["LOWER_HEAD", "EATING", "FINISH_EATING"].includes(feeding.phase)
                ? <EatingSprite feeding={feeding} />
                : walking
                ? <span className="cat-base cat-walk-sprite cat-pose-walk" role="img" aria-label={`${game.petNames[id]}正在行走`} data-walk-direction={direction} data-walk-frame={walkSheetFrame} style={{ "--walk-frame": walkSheetFrame, "--walk-row": WALK_DIRECTION_ROW[direction] } as CSSProperties}><img className="cat-walk-sheet" src={pet.walkSheet} alt="" decoding="sync" draggable={false} /></span>
                : <img className={`cat-base cat-pose-${activePose}`} src={feeding.phase === "WAKING" ? feeding.elapsed < 280 ? pet.sleep : feeding.elapsed < 560 ? pet.wake : pet.wakeYawnFrames[Math.min(3, Math.floor((feeding.elapsed - 560) / 210))] : feedingBusy ? pet.idle : catAsset} alt={`${game.petNames[id]}正在小屋里`} decoding="sync" draggable={false} style={{ transform: `scaleX(${facingLeft ? -1 : 1})`, translate: `${motionX}px ${motionY}px` }} />}
              {petting?.id === id && <PetHearts key={petting.serial} />}
              <b>{feedingBusy ? feeding.phase === "WAKING" ? "起床吃饭…" : feeding.phase === "WALK_TO_BOWL" ? "去吃饭…" : feeding.phase === "FINISH_EATING" ? "吃饱啦" : "吃饭中…" : headShaking ? "太困啦…" : wakingUp ? "起床中…" : resting ? `还剩 ${formatSleepRemaining(sleepRemainingMs)}` : scratching ? "玩耍中…" : lounging ? "休息中…" : game.petNames[id]}</b>
            </div>;
          })}

        </div>
        </div>

        <dialog ref={forestDialogRef} className="christmas-view" aria-label="窗外的雪林" onClose={(event) => { if (!event.currentTarget.open) setForestOpen(false); }}>
          {forestOpen && <img src={getChristmasSceneAsset("forest", timePeriod)} alt="飘雪的松林与远山" />}
          <form method="dialog"><button type="submit" autoFocus>回到小屋</button></form>
        </dialog>

        <PlannerOverlay
          open={plannerOpen && game.scene === "room"}
          origin={plannerOrigin}
          planner={planner}
          today={today}
          now={plannerNow}
          onChange={setPlanner}
          onClose={() => setPlannerOpen(false)}
          onCompleteTask={completePlannerTask}
          onWriteJournal={writePlannerJournal}
        />

        {seedTrayOpen && !seedStorageOpen && !overlay && game.scene === "yard" && (
          <section className="seed-tray" aria-label="挑种子">
            <div>
              {cropItems.map((crop) => {
                const count = game.seeds[crop.id];
                return (
                  <button key={crop.id} type="button" className={selectedSeed === crop.id ? "active" : ""} aria-pressed={selectedSeed === crop.id} onClick={() => { if (!count && !buySeed(crop.id)) return; pickSeed(crop.id); }} title={`${formatGrowTime(crop.growMs)}，收 ${crop.harvest} 份`}>
                    <CropIcon id={crop.id} /><b>{crop.name}</b><i className={count ? "" : "price"}>{count ? `×${count}` : `🍓${crop.seedPrice}`}</i>
                  </button>
                );
              })}
            </div>
            <button type="button" className="seed-tray-close" onClick={putSeedsAway}>收好</button>
          </section>
        )}

        {seedStorageOpen && game.scene === "yard" && (
          <div className="seed-layer" onPointerDown={() => setSeedStorageOpen(false)}>
            <section className="seed-panel" role="dialog" aria-modal="true" aria-label="种子仓库" onPointerDown={(event) => event.stopPropagation()}>
              <button className="window-close" onClick={() => setSeedStorageOpen(false)} aria-label="关闭种子仓库">×</button>
              <small>SEED STORAGE</small><h2>种子仓库</h2><p>一包种子种满一块田，熟了放进冰箱，厨房里就能用。</p>
              <div className="seed-grid">
                {cropItems.map((crop) => (
                  <article key={crop.id}>
                    <CropIcon id={crop.id} />
                    <div><h3>{crop.name}</h3><p>{formatGrowTime(crop.growMs)} · 收 {crop.harvest} 份</p><b>种子 ×{game.seeds[crop.id]}</b></div>
                    <button type="button" onClick={() => buySeed(crop.id)}>购买 🍓 {crop.seedPrice}</button>
                    <button type="button" className="plant-button" disabled={!game.seeds[crop.id]} onClick={() => { pickSeed(crop.id); setToast(`拿好${crop.name}种子了，点空田种下，按住可以连着种`); }}>播种</button>
                  </article>
                ))}
              </div>
            </section>
          </div>
        )}

        {interruptConfirm && (
          <div className="sleep-interrupt-layer">
            <section className="sleep-interrupt-dialog" role="dialog" aria-modal="true" aria-label="取消睡眠确认">
              <span>💤</span>
              <h2>是否要取消睡眠？</h2>
              <p>现在叫醒猫咪，本次睡眠不会降低困倦值。</p>
              <div>
                <button type="button" onClick={continueSleeping}>继续睡觉</button>
                <button type="button" className="interrupt-button" onClick={interruptSleep}>取消睡眠</button>
              </div>
            </section>
          </div>
        )}

        <header className="game-hud">
          <div className="scene-context">
            <span className="scene-context-home" aria-hidden="true"><PixelIcon name="home" size={30} /></span>
            <span><b>{game.scene === "room" ? "OH" : "草莓小院"}</b><small>{weather.label} · {TIME_PERIOD_LABELS[timePeriod]}</small></span>
            <span className="scene-context-weather" aria-hidden="true"><PixelIcon name={getWeatherIcon(weather.kind, timePeriod)} size={26} /></span>
            {desktopDataAvailable && <button type="button" className="data-transfer-button" onClick={() => openOverlay("data")} aria-label="数据备份" title="数据备份"><span aria-hidden="true"><PixelIcon name="floppy" size={18} /></span><b>数据备份</b></button>}
          </div>
          <div className="hud-counters">
            <div data-counter="streak"><span aria-hidden="true"><PixelIcon name="flame" size={28} /></span><small>连续</small><b>{game.streak} 天</b></div>
            <div data-counter="berries"><span aria-hidden="true"><PixelIcon name="strawberry" size={28} /></span><small>草莓</small><b>{game.berries}</b></div>
          </div>
          <button type="button" className="christmas-music-toggle" aria-label="圣诞背景音乐" aria-pressed={backgroundPlaying} title={backgroundPlaying ? "暂停圣诞背景音乐" : "播放圣诞背景音乐"} onClick={toggleBackgroundMusic}>
            <span className="christmas-stocking" aria-hidden="true" />
            <span className="christmas-play-state" aria-hidden="true" />
          </button>
          <button type="button" className="sound-toggle" aria-label="小屋音效" aria-pressed={soundOn} title={soundOn ? "关闭小屋音效" : "打开小屋音效"} onClick={toggleSound}>
            <PixelIcon name={soundOn ? "sound" : "mute"} size={30} />
          </button>
          {currentTrack && !studyOpen && !globeOpen && overlay !== "music" && <NowPlaying
            track={currentTrack}
            isPlaying={isPlaying}
            loading={loadingTrackId === currentTrack.id}
            audioRef={audioRef}
            onToggle={togglePlayback}
            onSkip={skipTrack}
            onOpen={() => openOverlay("music")}
            onStop={stopVinyl}
          />}
        </header>

        <aside className="pet-status">
          <img src={inspectedPet.idle} alt="" />
          <div className="pet-meters">
            <strong className="pet-status-name">{inspectedPet.name}</strong>
            <div><small><span>活力</span><b>{inspectedPetStats.energy}</b></small><div className="energy"><i style={{ width: `${inspectedPetStats.energy}%` }} /></div></div>
            <div><small><span>困倦</span><b>{inspectedPetStats.sleepiness}</b></small><div className="sleepiness"><i style={{ width: `${inspectedPetStats.sleepiness}%` }} /></div></div>
          </div>
          <div className="pet-status-actions">
            {game.adoptedPets.length > 1 && <button onClick={cycleControlledPet} title="切换控制猫咪">切换控制</button>}
            <button onClick={() => openOverlay("bag")}>喂食</button>
          </div>
        </aside>

        {decorating && (
          <div className="decorate-tools">
            <b>布置模式</b>
            <button onClick={resetFurniture}>恢复布局</button>
            <button onClick={() => setDecorating(false)}>完成</button>
          </div>
        )}

        <nav className="game-dock" aria-label="游戏菜单">
          <button className={overlay === "quest" || overlay === "history" ? "active" : ""} onClick={() => openOverlay("quest")}><span className="dock-icon dock-record-icon" aria-hidden="true"><span className="record-book"><span className="closed-book"><span className="closed-book-pages" /><span className="closed-book-cover" /><span className="closed-book-spine" /></span><span className="open-book"><span className="open-book-cover" /><span className="open-book-page open-book-page-left" /><span className="open-book-page open-book-page-right" /><span className="open-book-spine" /><span className="open-book-edge open-book-edge-left" /><span className="open-book-edge open-book-edge-right" /></span></span></span><b>记录</b></button>
          <button className={`pomodoro-dock ${overlay === "pomodoro" ? "active" : ""} ${pomodoroActive ? "is-running" : ""}`} onClick={() => openOverlay("pomodoro")}><span className="pomodoro-dock-icon"><span className="pomodoro-ring pomodoro-ring-left" /><img src="/game/pomodoro-orange.png" alt="" draggable={false} /><span className="pomodoro-ring pomodoro-ring-right" /></span><b>橙子钟</b>{game.pomodoro.status !== "idle" && <em>{formatPomodoroTime(pomodoroRemaining)}</em>}</button>
          <button className={overlay === "bag" ? "active" : ""} onClick={() => openOverlay("bag")}><span className="dock-icon dock-bag-icon" aria-hidden="true"><span className="bag-body"><span className="bag-inner" /><span className="bag-opening" /><span className="bag-top bag-top-left" /><span className="bag-top bag-top-right" /><span className="zipper-track zipper-track-left" /><span className="zipper-track zipper-track-right" /><span className="bag-pocket" /><span className="bag-content"><PixelIcon name="strawberry" size={11} /></span><span className="bag-zipper" /></span></span><b>背包</b><i>{totalBackpackItems}</i></button>
          <button className={overlay === "shop" ? "active" : ""} onClick={() => openOverlay("shop")}><span className="dock-icon dock-shop-icon" aria-hidden="true"><span className="dock-icon-glyph"><PixelIcon name="cart" size={28} /></span><span className="dock-cart-item"><PixelIcon name="strawberry" size={9} /></span></span><b>商店</b></button>
          <button className={overlay === "pets" ? "active" : ""} onClick={() => openOverlay("pets")}><span className="dock-icon dock-pets-icon" aria-hidden="true"><span className="dock-paw dock-paw-one" /><span className="dock-paw dock-paw-two" /></span><b>伙伴</b></button>
          <button className={decorating ? "active" : ""} disabled={game.scene === "yard" || feedingBusy} onClick={() => { setOverlay(null); setDecorating((value) => !value); setJumping(false); resetStatusAnimation(); }}><span className="dock-icon dock-decorate-icon" aria-hidden="true"><span className="dock-icon-glyph"><PixelIcon name="chair" size={28} /></span><span className="dock-move-hint" /></span><b>{game.scene === "yard" ? "回屋布置" : "布置"}</b></button>
        </nav>

        {studyOpen && game.scene === "room" && (
          <StudyRoom
            planner={planner}
            today={today}
            now={plannerNow}
            musicPlaying={isPlaying}
            bridge={typeof window !== "undefined" ? window.gameUpdater?.study : undefined}
            onClose={leaveStudyRoom}
            onOpenPlanner={(rect) => { setPlannerOrigin(rect); setPlannerNow(Date.now()); setPlannerOpen(true); }}
            onOpenMusic={() => openOverlay("music")}
            onOpenPomodoro={() => openOverlay("pomodoro")}
            pomodoro={game.pomodoro}
            registerPomodoroLink={registerStudyPomodoroLink}
            onPomodoroSignal={applyStudyPomodoro}
            registerMusicLink={registerStudyMusicLink}
            getMusicNow={getStudyMusicNow}
            onMusicSignal={applyStudyMusic}
            onMusicClock={syncStudyMusicClock}
            onTogetherChange={setStudyTogether}
          />
        )}

        <SnowGlobe
          open={globeOpen && game.scene === "room"}
          origin={globeOrigin}
          api={typeof window !== "undefined" ? window.gameUpdater?.netease : undefined}
          defaultPlaylist={defaultPlaylist}
          playlist={playlist}
          currentTrack={currentTrack}
          isPlaying={isPlaying}
          loading={loadingTrackId !== null}
          audioRef={audioRef}
          shelfOpen={overlay === "music"}
          onClose={() => setGlobeOpen(false)}
          onLogin={() => openOverlay("music")}
          onToggle={togglePlayback}
          onCue={hushForNewRecord}
          onPlay={(list, track) => { setAccountPlaylist(list); return playTrack(track); }}
          onAbandonCue={restoreBackgroundMusic}
          onOwnSound={yieldToSnowGlobe}
          onGain={changeGlobeGain}
          volume={volume}
          onVolume={turnGlobeVolume}
          registerMusicLink={registerStudyMusicLink}
          getMusicNow={getStudyMusicNow}
          onMusicSignal={applyStudyMusic}
          onMusicClock={syncStudyMusicClock}
          study={typeof window !== "undefined" ? window.gameUpdater?.study : undefined}
          storage={PERSISTED}
          pantry={pantry}
          seasonings={game.seasonings}
          onSeasoning={spendSeasoning}
          onPantry={changePantry}
          soundOn={soundOn}
        />

        {overlay && (
          <div className="window-layer" onPointerDown={closeOverlay}>
            <section className={`game-window ${overlay}-window ${overlay === "bar" && mixing ? "is-mixing" : ""}`} onPointerDown={(event) => event.stopPropagation()}>
              <button className="window-close" onClick={closeOverlay} disabled={overlay === "bar" && mixing} aria-label="关闭窗口">×</button>

              {overlay === "data" && (
                <>
                  <div className="window-heading"><small>DATA TRANSFER</small><h1>存档备份与迁移</h1><p>Windows 和 Mac 使用同一种备份文件</p></div>
                  <div className="data-transfer-layout">
                    <article>
                      <span aria-hidden="true">🖥️</span><small>WINDOWS 第一步</small><h2>导出完整备份</h2>
                      <p>包含日记、草莓、猫咪、家具、农场、调酒收藏和橙子专注钟进度。</p>
                      <button type="button" className="primary-button" onClick={() => void exportDesktopBackup()} disabled={dataTransferBusy !== null}>{dataTransferBusy === "export" ? "正在导出……" : "导出 .ohbackup 文件"}</button>
                    </article>
                    <i aria-hidden="true">→</i>
                    <article>
                      <span aria-hidden="true">🍎</span><small>MAC 第二步</small><h2>导入并恢复</h2>
                      <p>把备份文件复制到 Mac 后导入。导入前会自动保留 Mac 当前存档。</p>
                      <button type="button" className="primary-button import-button" onClick={() => void importDesktopBackup()} disabled={dataTransferBusy !== null}>{dataTransferBusy === "import" ? "正在导入……" : "选择备份并导入"}</button>
                    </article>
                  </div>
                  <p className="data-transfer-note">🔒 备份只保存在你选择的位置，不会上传给屋主或其他用户。</p>
                </>
              )}

              {overlay === "pomodoro" && (
                <OrangeClock
                  petId={game.pet}
                  walkSheet={pet.walkSheet}
                  onCat={(action) => {
                    const now = Date.now();
                    setGame(current => {
                      const pomodoro = orchardCat(current.pomodoro, action, now);
                      return pomodoro === current.pomodoro ? current : { ...current, pomodoro };
                    });
                  }}
                  state={game.pomodoro}
                  remaining={pomodoroRemaining}
                  progress={1 - pomodoroProgress}
                  berries={game.berries}
                  onMini={() => window.gameUpdater?.pomodoroMini ? window.gameUpdater.pomodoroMini.open() : window.dispatchEvent(new Event("oh:pomodoro-mini"))}
                  onHarvest={(action) => setGame(current => ({ ...current, pomodoro: harvestOrange(current.pomodoro, action) }))}
                  memory={
                    <aside className="pomodoro-memory">
                      <header><small>FOCUS MEMORY</small><h2>我的专注记忆</h2></header>
                      <div className="pomodoro-stats">
                        <article><span>今天完成</span><b>{game.pomodoro.todayCycles}</b><small>个循环</small></article>
                        <article><span>累计完成</span><b>{game.pomodoro.totalCycles}</b><small>个循环</small></article>
                        <article><span>累计收获</span><b>{game.pomodoro.earnedBerries}</b><small>颗草莓</small></article>
                      </div>
                      <JuiceStation
                        state={game.pomodoro}
                        pick={juicePick}
                        motion={juiceMotion}
                        presses={juicePresses}
                        onPick={(value) => setJuicePick(Math.min(ORANGES_PER_CUP, Math.max(1, value)))}
                        onSqueeze={squeezeJuice}
                        onDrink={drinkJuiceCup}
                      />
                      {!desktopPomodoroAvailable && (notificationPermission === "default" || notificationPermission === "denied") && <div className="pomodoro-notice-status">
                        <span aria-hidden="true">🔔</span>
                        <div><b>{notificationPermission === "denied" ? "系统弹窗未授权" : "开启系统弹窗提醒"}</b><small>{notificationPermission === "denied" ? "可在浏览器网站设置中重新允许通知" : "专注结束和休息结束都会显示系统弹窗"}</small></div>
                        {notificationPermission === "default" && <button type="button" onClick={() => void enablePomodoroNotifications()}>开启弹窗</button>}
                      </div>}
                    </aside>
                  }
                >
                  <div className="pomodoro-controls">
                    <button type="button" className="pomodoro-primary" onClick={pomodoroActive ? pausePomodoroTimer : startPomodoroTimer}>{pomodoroActive ? "暂停" : game.pomodoro.status === "paused" ? "继续" : game.pomodoro.phase === "focus" ? "开始专注" : "开始休息"}</button>
                    <button type="button" onClick={resetPomodoroTimer}>重置</button>
                    {game.pomodoro.phase === "break" && <button type="button" onClick={skipCurrentBreak}>跳过休息</button>}
                  </div>
                  {studyOpen && studyTogether && <p className="pomodoro-together"><span aria-hidden="true">🧸</span> 和 TA 在自习室一起专注：开始、暂停、重置都会同步；专注时两人都不能递纸条</p>}
                  {desktopPomodoroAvailable && <label className="pomodoro-minimize-toggle"><input type="checkbox" checked={focusMinimize} onChange={(event) => { setFocusMinimize(event.target.checked); window.localStorage.setItem(FOCUS_MINIMIZE_KEY, event.target.checked ? "1" : "0"); }} /> 专注时自动最小化窗口（音乐不停，休息或暂停时恢复）</label>}
                </OrangeClock>
              )}

              {overlay === "quest" && (
                <>
                  <div className="window-heading"><small>TODAY&apos;S NOTE</small><h1>今日记录</h1><p>{dateLabel || "今天"}</p></div>
                  <form className="activity-entry" onSubmit={(event) => { markRewardOrigin(event.currentTarget.querySelector("[type=submit]")); void checkIn(event); }}>
                    <label htmlFor="today-note">今天发生了什么？</label>
                    <div>
                      <textarea id="today-note" value={noteText} onChange={(event) => setNoteText(event.target.value)} placeholder="记录一件今天想留下的事情……" maxLength={300} rows={5} />
                      <small>{noteText.length}/300</small>
                    </div>
                    <fieldset className="journal-options"><legend>记录分类</legend><div className="category-options">{journalCategories.map((item) => <button key={item.name} className={category === item.name ? "selected" : ""} type="button" onClick={() => setCategory(item.name)}><span>{item.icon}</span>{item.name}</button>)}</div></fieldset>
                    <label className="rating-field">今天给自己打几分？<span><input type="range" min="1" max="10" value={rating} onChange={(event) => setRating(Number(event.target.value))} /><b>{rating} 分</b></span></label>
                    <div className="reward-line"><span>{nextJournalReward ? `今日第 ${todayRecordCount + 1} 条记录奖励` : "今日三次记录奖励已全部领取"}</span><b>🍓 +{nextJournalReward}</b></div>
                    {historyError && <button type="button" onClick={() => { setHistoryError(false); setHistoryRetry((attempt) => attempt + 1); }}>重试载入历史记录</button>}
                    <button className="primary-button" type="submit" disabled={!ready || !historyReady || !noteText.trim() || savingCheckin}>{savingCheckin ? "正在保存……" : !historyReady ? "正在载入记录……" : "保存今日记录"}</button>
                  </form>
                  <div className="streak-card">
                    <div><span><small>连续记录</small><b>{game.streak} 天</b></span><em>下一份奖励</em></div>
                    <div className="week-track">{[1, 2, 3, 4, 5, 6, 7].map((day) => <i key={day} className={day <= Math.min(game.streak, 7) ? "done" : ""}>{day <= Math.min(game.streak, 7) ? "✓" : day}</i>)}</div>
                    <p>{nextMilestone ? <>再坚持 <b>{nextMilestone - game.streak} 天</b>，达成连续 {nextMilestone} 天记录</> : "30 天里程碑已达成！"}</p>
                  </div>
                  <button className="history-link" type="button" onClick={() => { setHistoryPage(0); setOverlay("history"); }}>
                    <span>JOURNAL HISTORY</span><b>{historyMeta?.total ?? history.length} 篇　→</b>
                  </button>
                </>
              )}

              {overlay === "history" && (
                <>
                  <div className="notebook-heading">
                    <button type="button" onClick={() => setOverlay("quest")}>← 返回今日记录</button>
                    <small>JOURNAL HISTORY</small><h1>往日日记</h1><p>把平凡日子里的小事好好收起来</p>
                  </div>
                  {history.length ? (
                    <>
                      <section className="notebook-page" aria-label={`往日日记第 ${historyPage + 1} 页`}>
                        {historyPageDates.map((date) => <article className="notebook-day" key={date}>
                          <time dateTime={date}>{date.replaceAll("-", ".")}</time>
                          {history.filter((record) => record.date === date).map((record) => {
                            const categoryInfo = journalCategories.find((item) => item.name === record.category) ?? journalCategories.at(-1)!;
                            return <div className="notebook-entry" key={record.id}>
                              <div className="entry-meta"><span>{categoryInfo.icon} {categoryInfo.name}</span><time dateTime={record.createdAt}>{new Date(record.createdAt || `${record.date}T00:00:00`).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}</time></div>
                              <p>{record.content}</p>
                              {record.rating && <small>⭐ 今日自评分：{record.rating}/10{record.reward ? `　🍓 +${record.reward}` : ""}</small>}
                            </div>;
                          })}
                        </article>)}
                      </section>
                      <nav className="notebook-pagination" aria-label="手账翻页">
                        <button type="button" onClick={() => setHistoryPage((page) => Math.max(0, page - 1))} disabled={historyPage === 0}>← 上一页</button>
                        <span>第 {historyPage + 1} / {historyPageCount} 页</span>
                        <button type="button" onClick={() => void nextHistoryPage()} disabled={historyPage === historyPageCount - 1 || historyLoading}>{historyLoading ? "正在载入……" : "下一页 →"}</button>
                      </nav>
                    </>
                  ) : <div className="notebook-empty">保存第一篇今日记录后，日记会从这里开始。</div>}
                </>
              )}

              {overlay === "kitchen" && (
                <>
                  <div className="window-heading"><small>PAW PAW KITCHEN</small><h1>猫爪小厨房</h1><p>每份收获可烹饪一份菜，做好后会放入背包</p></div>
                  <div className="recipe-grid">
                    {cookedDishes.map((dish) => {
                      const crop = cropItems.find((item) => item.id === dish.cropId)!;
                      const count = game.produce[dish.cropId];
                      const cooking = game.cooking?.dishId === dish.id ? game.cooking : null;
                      return (
                        <article key={dish.id}>
                          <img src={dish.asset} alt={dish.name} />
                          <div><small>{crop.name} ×1 · 活力 +{dish.energy} · ⏱ {dish.cookMinutes} 分钟</small><h2>{dish.name}</h2><p>{dish.detail}</p></div>
                          {cooking && <div className="recipe-progress"><i style={{ width: `${getCookingProgress(cooking.startedAt, cooking.endsAt, kitchenNow) * 100}%` }} /><span>烹饪中 · {formatCookingTime(cooking.endsAt, kitchenNow)}</span></div>}
                          <button type="button" onClick={() => cookDish(dish)} disabled={!count || Boolean(game.cooking)}>{cooking ? "正在烹饪……" : count ? `烹饪（原料 ×${count}）` : `缺少${crop.name}`}</button>
                        </article>
                      );
                    })}
                  </div>
                </>
              )}

              {overlay === "music" && (() => {
                const neteaseShelf = window.gameUpdater?.netease ? <NeteaseShelf api={window.gameUpdater.netease} onSelect={setAccountPlaylist} onLogout={exitNeteaseShelf} /> : null;
                return <>
                  <div className="window-heading music-heading"><small>VINYL CORNER</small><h1>黑胶唱片机</h1><p>放一张唱片陪你自习；在自习室里，TA 也会听到同一首</p></div>
                  {playlist ? <VinylDeck
                    source={neteaseShelf}
                    playlist={playlist}
                    currentTrack={currentTrack}
                    isPlaying={isPlaying}
                    loadingTrackId={loadingTrackId}
                    volume={volume}
                    audioRef={audioRef}
                    together={studyOpen && studyTogether}
                    onPlay={(track) => void playTrack(track)}
                    onToggle={togglePlayback}
                    onSkip={skipTrack}
                    onSeek={seekTrack}
                    onVolume={changeVolume}
                    playMode={playMode}
                    onPlayMode={changePlayMode}
                    onHint={(track) => { if (track.neteaseAccount) void window.gameUpdater?.netease?.prefetch([track.id]).catch(() => undefined); }}
                  /> : <>{neteaseShelf}<div className="playlist-empty"><b>{playlistLoading ? "正在整理全部唱片…" : "唱片柜暂时无法打开"}</b><p>歌曲只从指定的网易云歌单读取。</p></div></>}
                </>;
              })()}

              {overlay === "bar" && (
                <>
                  <div className="window-heading with-wallet bar-heading"><span><small>STRAWBERRY BAR</small><h1>莓果调酒台</h1><p>从自己的库存取材，调出今晚的第一杯</p></span><b>🍓 {game.berries}</b></div>
                  <div className="bar-tabs">
                    <button type="button" className={barView === "mix" ? "active" : ""} onClick={() => setBarView("mix")} disabled={mixing}>开始调酒</button>
                    <button type="button" className={barView === "collection" ? "active" : ""} onClick={() => setBarView("collection")} disabled={mixing}>鸡尾酒图鉴 <i>{Object.values(game.cocktailCollection).filter((entry) => entry.unlocked).length}/{cocktailRecipes.length}</i></button>
                  </div>

                  {barView === "collection" ? (
                    <div className="cocktail-collection">
                      {cocktailRecipes.map((recipe) => {
                        const entry = game.cocktailCollection[recipe.id];
                        return <article key={recipe.id} className={entry.unlocked ? "unlocked" : "locked"}>
                          <div className="collection-drink-art"><img src={recipe.asset} alt={entry.unlocked ? `${recipe.name}像素插图` : "尚未解锁的鸡尾酒剪影"} /></div>
                          {entry.unlocked ? <>
                            <small>最高品质 · {entry.bestQuality} {entry.bestScore}分</small>
                            <h2>{recipe.name}</h2>
                            <p>{recipe.description}</p>
                            <ul>{recipe.ingredients.map((part) => <li key={part.ingredientId}>{getIngredient(part.ingredientId).name}<b>{formatIngredientAmount(part.amount, getIngredient(part.ingredientId).unit)}</b></li>)}</ul>
                            <strong>{COCKTAIL_METHOD_LABELS[recipe.method]}</strong>
                          </> : <>
                            <small>尚未解锁</small>
                            <h2>？？？</h2>
                            <p>{recipe.clue}</p>
                            <strong>{recipe.baseHint}</strong>
                          </>}
                        </article>;
                      })}
                    </div>
                  ) : (
                    <div className="bar-workbench">
                      <section className="bar-center">
                        <div className={`bar-vessel ${pouring === "liquid" ? "pouring-liquid" : ""} ${pouring === "ice" ? "dropping-ice" : ""} ${mixing ? `mixing method-${mixMethod}` : ""}`} style={{ "--liquid-color": mixColor, "--liquid-level": `${mixLiquidLevel * 100}%` } as CSSProperties}>
                          <div className="bar-liquid-clip">
                            <div className="bar-liquid" style={{ clipPath: `inset(${(1 - mixLiquidLevel) * 100}% 0 0)` }}><i /><i /></div>
                            <span className="bar-liquid-surface" style={{ opacity: mixLiquidLevel ? 1 : 0, transform: `translate3d(0, ${-mixLiquidLevel * 192}px, 0)` }} />
                          </div>
                          <div className="ice-field" aria-hidden="true">
                            {Array.from({ length: mixIceCount }, (_, index) => {
                              const layout = ICE_CUBE_LAYOUT[index % ICE_CUBE_LAYOUT.length];
                              const row = Math.floor(index / 3);
                              const restY = mixLiquidTotal > 0 ? Math.min(148, Math.max(10, mixFillHeight - 19 - row * 20)) : 9 + row * 23;
                              return <span key={`ice-${index}`} className="ice-cube-slot" style={{ "--ice-x": `${layout.x}px`, "--ice-y": `${restY}px`, "--ice-rotation": `${layout.rotation}deg`, "--ice-delay": `${Math.min(index, 4) * 70}ms` } as CSSProperties}><i className="ice-cube-drop"><b className="ice-cube-core" /></i></span>;
                            })}
                          </div>
                          {mixDraft.mint ? <span className="glass-garnish">⌁</span> : null}
                          {mixing && <div className="mix-tool">{mixMethod === "shake" ? "SHAKE" : mixMethod === "stir" ? "STIR" : "BUILD"}</div>}
                        </div>
                        <div className="bar-volume"><span>杯内占用</span><b>{Math.min(BAR_CAPACITY_ML, mixOccupiedVolume)} / {BAR_CAPACITY_ML}ml</b><small>液体 {mixLiquidTotal}ml{mixIceDisplacement ? ` + 冰块排水 ${mixIceDisplacement}ml` : ""}</small><progress max={BAR_CAPACITY_ML} value={mixOccupiedVolume} /></div>
                        {mixing && <p className="mixing-message">{mixMethod === "shake" ? "用力摇匀中……" : mixMethod === "stir" ? "让液体慢慢旋转……" : "依次注入杯中……"}</p>}
                      </section>

                      <section className="bar-ingredients">
                        <header><span><small>YOUR INGREDIENTS</small><h2>拥有的配料</h2></span><button type="button" onClick={goToIngredientShop} disabled={mixing}>前往商店</button></header>
                        <div>
                          {availableBarIngredients.map((ingredient) => {
                            const stock = getIngredientStock(game.ingredientInventory, ingredient.id);
                            return <button type="button" key={ingredient.id} onClick={() => openMixIngredient(ingredient.id)} disabled={mixing || Boolean(mixResult) || (stock !== Infinity && stock <= (mixDraft[ingredient.id] ?? 0))}>
                              <span className="ingredient-icon" style={ingredientIconStyle(ingredient.iconIndex)} />
                              <b>{ingredient.name}</b>
                              <small>{stock === Infinity ? "不限量" : formatIngredientAmount(stock, ingredient.unit)}</small>
                              {mixDraft[ingredient.id] ? <i>已加入 {formatIngredientAmount(mixDraft[ingredient.id]!, ingredient.unit)}</i> : <i>点击添加</i>}
                            </button>;
                          })}
                        </div>
                        {availableBarIngredients.length === 1 && <p className="bar-empty-stock">还没有可用配料，先去商店补充吧。</p>}
                      </section>

                      <section className="bar-recipe">
                        <header><span><small>CURRENT MIX</small><h2>当前配方</h2></span><button type="button" onClick={clearMix} disabled={mixing || !Object.keys(mixDraft).length}>清空全部</button></header>
                        <div className="mix-list">
                          {Object.entries(mixDraft).filter(([, amount]) => (amount ?? 0) > 0).map(([id, amount]) => {
                            const ingredient = getIngredient(id as IngredientId);
                            return <article key={id}><span className="ingredient-icon" style={ingredientIconStyle(ingredient.iconIndex)} /><b>{ingredient.name}</b><small>{formatIngredientAmount(amount!, ingredient.unit)}</small><button type="button" onClick={() => removeMixIngredient(ingredient.id)} disabled={mixing || Boolean(mixResult)} aria-label={`移除${ingredient.name}`}>×</button></article>;
                          })}
                          {!Object.keys(mixDraft).length && <p>从左侧选择配料，材料只会暂时放进杯中。</p>}
                        </div>
                        <div className="bar-methods">
                          {(Object.keys(COCKTAIL_METHOD_LABELS) as CocktailMethod[]).map((method) => <button type="button" key={method} className={mixMethod === method ? "selected" : ""} onClick={() => setMixMethod(method)} disabled={mixing || Boolean(mixResult)}><span>{method === "shake" ? "↔" : method === "stir" ? "↻" : "↓"}</span>{COCKTAIL_METHOD_LABELS[method]}</button>)}
                        </div>
                        <button type="button" className="mix-start" onClick={startMixing} disabled={mixing || Boolean(mixResult) || !mixMethod || !Object.keys(mixDraft).length}>{mixing ? "正在调制……" : "开始调制"}</button>
                        <button type="button" className="bar-exit" onClick={closeOverlay} disabled={mixing}>退出吧台</button>
                      </section>
                    </div>
                  )}

                  {selectedMixIngredient && (
                    <div className="bar-dialog-layer" onPointerDown={() => !mixing && setMixIngredientId(null)}>
                      <section className="amount-dialog" role="dialog" aria-modal="true" aria-label={`选择${selectedMixIngredient.name}用量`} onPointerDown={(event) => event.stopPropagation()}>
                        <button type="button" className="window-close" onClick={() => setMixIngredientId(null)} aria-label="关闭用量面板">×</button>
                        <span className="ingredient-icon large" style={ingredientIconStyle(selectedMixIngredient.iconIndex)} />
                        <small>{INGREDIENT_CATEGORY_LABELS[selectedMixIngredient.category]}</small><h2>加入{selectedMixIngredient.name}</h2>
                        <p>库存 {selectedMixStock === Infinity ? "不限量" : formatIngredientAmount(selectedMixStock, selectedMixIngredient.unit)} · 已占用 {formatIngredientAmount(selectedMixReserved, selectedMixIngredient.unit)}</p>
                        <div className="amount-stepper">
                          <button type="button" onClick={() => setMixIngredientAmount((amount) => Math.max(selectedMixStep, amount - selectedMixStep))}>−</button>
                          <b>{formatIngredientAmount(mixIngredientAmount, selectedMixIngredient.unit)}</b>
                          <button type="button" onClick={() => setMixIngredientAmount((amount) => Math.min(selectedMixMax, amount + selectedMixStep))}>＋</button>
                        </div>
                        {selectedMixIngredient.unit === "ml" && <div className="amount-presets">{[15, 30, 45, 60, 90, 120].filter((amount) => amount <= selectedMixMax).map((amount) => <button type="button" key={amount} className={mixIngredientAmount === amount ? "active" : ""} onClick={() => setMixIngredientAmount(amount)}>{amount}ml</button>)}</div>}
                        <input type="range" min={selectedMixStep} max={Math.max(selectedMixStep, selectedMixMax)} step={selectedMixStep} value={Math.min(mixIngredientAmount, Math.max(selectedMixStep, selectedMixMax))} onChange={(event) => setMixIngredientAmount(Number(event.target.value))} />
                        <div className="amount-summary"><span>加入后剩余</span><b>{selectedMixStock === Infinity ? "不限量" : formatIngredientAmount(Math.max(0, selectedMixStock - selectedMixReserved - mixIngredientAmount), selectedMixIngredient.unit)}</b></div>
                        <button type="button" className="primary-button" onClick={addMixIngredient} disabled={!selectedMixMax || mixIngredientAmount > selectedMixMax}>确认加入</button>
                      </section>
                    </div>
                  )}

                  {mixResult && (
                    <div className="bar-dialog-layer result-layer">
                      <section className={`mix-result ${mixResult.success ? "success" : "failure"} ${mixResult.firstUnlock ? "first-unlock" : ""}`} role="dialog" aria-modal="true" aria-label="调酒结果">
                        {mixResult.firstUnlock && <span className="unlock-ribbon">NEW · 图鉴首次解锁</span>}
                        {mixResult.success ? <img className="result-drink-art" src={mixResult.recipe.asset} alt={`${mixResult.recipe.name}像素插图`} /> : <div className="result-glass" style={{ "--cocktail-color": mixColor } as CSSProperties}><i /></div>}
                        <small>{mixResult.success ? `${mixResult.quality} · 匹配度 ${mixResult.score}%` : `神秘混合饮料 · 接近度 ${mixResult.score}%`}</small>
                        <h2>{mixResult.success ? mixResult.recipe.name : "神秘混合饮料"}</h2>
                        <p>{mixResult.feedback}</p>
                        {mixResult.success && <p className="bag-result-note">成品已放进背包</p>}
                        <div className="consumed-list"><b>本次消耗</b>{Object.entries(mixResult.consumed).filter(([, amount]) => (amount ?? 0) > 0 && amount !== Infinity).map(([id, amount]) => { const ingredient = getIngredient(id as IngredientId); return <span key={id}>{ingredient.name} {formatIngredientAmount(amount!, ingredient.unit)}</span>; })}</div>
                        <div className="result-actions">
                          <button type="button" onClick={clearMix}>再调一杯</button>
                          {mixResult.success && <button type="button" onClick={() => { setMixResult(null); setMixDraft({}); setMixMethod(null); setBarView("collection"); }}>查看图鉴</button>}
                          <button type="button" onClick={closeOverlay}>离开吧台</button>
                        </div>
                      </section>
                    </div>
                  )}
                </>
              )}

              {overlay === "bag" && (
                <>
                  <div className="window-heading"><small>MY BACKPACK</small><h1>我的背包</h1><p>地里收的、店里买的食材都在冰箱，水晶球的厨房也从这里拿；菜品可以喂给 {inspectedPet.name}，收藏可以直接打开</p></div>
                  <div className="produce-strip">
                    <b>冰箱<br />{fridgeUsed}/{FRIDGE_ROOM}</b>
                    {cropItems.map((crop) => <span key={crop.id} className={game.produce[crop.id] ? "" : "empty"}><CropIcon id={crop.id} /><em>{crop.name}</em><i>×{game.produce[crop.id]}</i></span>)}
                    {groceryItems.map((item) => <span key={item.id} className={game.groceries[item.id] ? "" : "empty"}><span className="crop-icon"><img src={`/game/raw-${item.id}.png`} alt="" /></span><em>{item.name}</em><i>×{game.groceries[item.id]}</i></span>)}
                    <button type="button" onClick={() => setOverlay("kitchen")}>去厨房烹饪 →</button>
                  </div>
                  <div className="backpack-layout">
                    <div className="inventory-grid">
                      {ownsCocktailBook && (
                        <button type="button" className="backpack-book" onClick={openCocktailBook} aria-label="打开莓果调酒书">
                          <img src={COCKTAIL_BOOK.asset} alt="棕色封面的莓果调酒书" /><b>{COCKTAIL_BOOK.name}</b><span>×1</span>
                        </button>
                      )}
                      {foodItems.map((item) => (
                        <button key={item.id} className={`${selectedFood === item.id ? "selected" : ""} ${game.inventory[item.id] ? "" : "empty"}`} onClick={() => setSelectedFood(item.id)}>
                          <img src={item.asset} alt="" /><b>{item.name}</b><span>×{game.inventory[item.id]}</span>
                        </button>
                      ))}
                    </div>
                    <div className="feed-card">
                      <img src={selectedFoodItem.asset} alt={selectedFoodItem.name} />
                      <small>已选择</small><h2>{selectedFoodItem.name}</h2><p>{selectedFoodItem.detail} · 活力 +{selectedFoodItem.energy}</p>
                      <button className="primary-button" onClick={() => feedPet(selectedFoodItem.id)} disabled={feedingBusy || game.scene !== "room" || !game.inventory[selectedFoodItem.id] || inspectedPetStats.energy >= 100}>
                        {feedingBusy ? "猫咪正在用餐" : game.scene !== "room" ? "回到小屋投喂" : inspectedPetStats.energy >= 100 ? "活力已经满啦" : game.inventory[selectedFoodItem.id] ? `喂给 ${inspectedPet.name}` : "背包里没有了"}
                      </button>
                      {!totalFood && <button className="text-button" onClick={() => { setShopCategory("food"); setOverlay("shop"); }}>去商店买食物 →</button>}
                    </div>
                  </div>
                  <section className="bag-cocktails" aria-label="背包里的鸡尾酒">
                    <header><b>调酒收藏 {Object.values(game.cocktailCollection).filter((entry) => entry.unlocked).length}/{cocktailRecipes.length}</b><small>成功调出的成品会保存在这里</small></header>
                    <div>
                      {cocktailRecipes.map((recipe) => {
                        const unlocked = game.cocktailCollection[recipe.id].unlocked;
                        return <article key={recipe.id} className={unlocked ? "unlocked" : "locked"}>
                          <img src={recipe.asset} alt={unlocked ? `${recipe.name}像素插图` : "尚未解锁的鸡尾酒剪影"} />
                          <b>{unlocked ? recipe.name : "？？？"}</b>
                          <span>{unlocked ? `×${game.cocktailInventory[recipe.id]}` : "未解锁"}</span>
                        </article>;
                      })}
                    </div>
                  </section>
                  <div className="bag-furniture"><b>家具收藏 {ownedFurniture.length}/{furnitureItems.length}</b><div>{ownedFurniture.map((item) => <img key={item.id} src={item.asset} alt={item.name} />)}</div></div>
                </>
              )}

              {overlay === "shop" && (
                <>
                  <div className="window-heading with-wallet"><span><small>BERRY MINI MALL</small><h1>莓果小商店</h1><p>食物放进背包，食材直接进冰箱，调料上架，家具送进小屋，配料带去吧台</p></span><b>🍓 {game.berries}</b></div>
                  <div className="shop-tabs">
                    <button className={shopCategory === "food" ? "active" : ""} onClick={() => setShopCategory("food")}>猫咪食物</button>
                    <button className={shopCategory === "furniture" ? "active" : ""} onClick={() => setShopCategory("furniture")}>小屋家具</button>
                    <button className={shopCategory === "groceries" ? "active" : ""} onClick={() => setShopCategory("groceries")}>新鲜食材</button>
                    <button className={shopCategory === "seasonings" ? "active" : ""} onClick={() => setShopCategory("seasonings")}>厨房调料</button>
                    <button className={shopCategory === "ingredients" ? "active" : ""} onClick={() => setShopCategory("ingredients")}>调酒配料</button>
                  </div>
                  {shopCategory === "ingredients" && <div className="ingredient-filters">
                    <button type="button" className={ingredientFilter === "all" ? "active" : ""} onClick={() => setIngredientFilter("all")}>全部</button>
                    {(Object.keys(INGREDIENT_CATEGORY_LABELS) as IngredientCategory[]).map((category) => <button type="button" key={category} className={ingredientFilter === category ? "active" : ""} onClick={() => setIngredientFilter(category)}>{INGREDIENT_CATEGORY_LABELS[category]}</button>)}
                  </div>}
                  {shopCategory === "groceries" && <div className={`fridge-room ${fridgeUsed >= FRIDGE_ROOM ? "full" : ""}`} role="status">
                    <b>冰箱 {fridgeUsed}/{FRIDGE_ROOM}</b><span className="bar"><i style={{ width: `${Math.min(100, fridgeUsed / FRIDGE_ROOM * 100)}%` }} /></span>
                    <span>{fridgeUsed >= FRIDGE_ROOM ? "满了，先去水晶球里做几道菜，腾出地方再买" : fridgeUsed >= FRIDGE_ROOM - 6 ? "快满了" : "买了就直接放进去"}</span>
                  </div>}
                  <div className={`store-grid ${shopCategory === "ingredients" ? "ingredient-store-grid" : ""}`}>
                    {shopCategory === "food" ? storeFoodItems.map((item) => (
                      <article key={item.id}>
                        <div className="store-art"><img src={item.asset} alt="" /><i>背包 ×{game.inventory[item.id]}</i></div>
                        <div><small>{item.id.startsWith("christmas") && "圣诞限定 · "}补充活力 +{item.energy}</small><h2>{item.name}</h2><p>{item.detail}</p></div>
                        <button onClick={() => buyFood(item)}>🍓 {item.price}</button>
                      </article>
                    )) : shopCategory === "groceries" ? shopFoods.map((item) => {
                      const seed = cropItems.find((crop) => crop.id === item.id);
                      const room = FRIDGE_ROOM - fridgeUsed;
                      return (
                        <article key={item.id} className={room < item.pack ? "no-room" : ""}>
                          <div className="store-art"><img src={`/game/raw-${item.id}.png`} alt="" /><i>冰箱 ×{pantry[item.id]}</i></div>
                          <div><small>{seed ? `自己种更划算：种子 ${seed.seedPrice} 颗，收 ${seed.harvest} 份` : `一份 ×${item.pack}`}</small><h2>{item.name}</h2><p>{item.detail}</p></div>
                          <button onClick={() => buyGrocery(item)}>{room <= 0 ? "冰箱满了" : room < item.pack ? "放不下了" : `🍓 ${item.price}`}</button>
                        </article>
                      );
                    }) : shopCategory === "seasonings" ? seasoningItems.map((item) => {
                      const left = game.seasonings[item.id];
                      const bottles = seasoningBottles(left, item.uses);
                      return (
                        <article key={item.id} className={bottles >= SEASONING_BOTTLES ? "no-room" : ""}>
                          <div className="store-art"><img src={`/game/season-${item.id}.png`} alt="" /><i className={left ? "" : "out"}>{left ? `剩 ${left} 次` : "用完了"}</i></div>
                          <div><small>{bottles > 1 ? `另外备着 ${bottles - 1} ${item.unit}` : `一${item.unit}能用 ${item.uses} 次`}</small><h2>{item.name}</h2><p>{item.detail}</p></div>
                          <button onClick={() => buySeasoning(item)}>{bottles >= SEASONING_BOTTLES ? "备足了" : `🍓 ${item.price}`}</button>
                        </article>
                      );
                    }) : shopCategory === "furniture" ? furnitureItems.map((item) => {
                      const owned = game.purchased.includes(item.id);
                      return (
                        <article key={item.id} className={`${owned ? "owned" : ""} furniture-card-${item.id}`}>
                          <div className="store-art"><img src={item.asset} alt="" /></div>
                          <div><small>圣诞款 · {item.rest ? `睡眠3小时 · 困倦值 -${item.rest}` : "可自由拖动"}</small><h2>{item.name}</h2><p>{item.detail}</p></div>
                          <button onClick={() => buyFurniture(item)} disabled={owned}>{owned ? "✓ 已拥有" : `🍓 ${item.price}`}</button>
                        </article>
                      );
                    }) : <>
                      {ingredientFilter === "all" && !ownsCocktailBook && <article className={`cocktail-book-card ${game.berries < COCKTAIL_BOOK.price ? "unaffordable" : ""}`}>
                        <div className="store-art cocktail-book-art"><img src={COCKTAIL_BOOK.asset} alt="棕色封面的莓果调酒书" /><i>{cocktailRecipes.length} 款酒谱</i></div>
                        <div><small>吧台收藏 · 完整配方</small><h2>{COCKTAIL_BOOK.name}</h2><p>{COCKTAIL_BOOK.detail}</p></div>
                        <button type="button" onClick={buyCocktailBook}>🍓 {COCKTAIL_BOOK.price} · 购买调酒书</button>
                      </article>}
                      {filteredIngredients.map((ingredient) => {
                        const stock = getIngredientStock(game.ingredientInventory, ingredient.id);
                        return <article key={ingredient.id} className={`ingredient-card ${ingredient.id === "ice" ? "unlimited" : ""} ${ingredient.id !== "ice" && game.berries < ingredient.price ? "unaffordable" : ""}`}>
                          <div className="store-art"><span className="ingredient-icon store-ingredient-icon" style={ingredientIconStyle(ingredient.iconIndex)} /><i>库存 {stock === Infinity ? "不限量" : formatIngredientAmount(stock, ingredient.unit)}</i></div>
                          <div><small>{INGREDIENT_CATEGORY_LABELS[ingredient.category]} · {ingredient.id === "ice" ? "吧台常备" : `每件 ${formatIngredientAmount(ingredient.packageAmount, ingredient.unit)}`}</small><h2>{ingredient.name}</h2><p>{ingredient.description}</p></div>
                          <button type="button" onClick={() => openIngredientPurchase(ingredient.id)} disabled={ingredient.id === "ice"}>{ingredient.id === "ice" ? "免费 · 不限量" : `🍓 ${ingredient.price} · 查看购买`}</button>
                        </article>;
                      })}
                    </>}
                  </div>

                  {selectedShopIngredient && (
                    <div className="bar-dialog-layer purchase-layer" onPointerDown={() => !ingredientPurchaseBusy && setShopIngredientId(null)}>
                      <section className="ingredient-purchase" role="dialog" aria-modal="true" aria-label={`购买${selectedShopIngredient.name}`} onPointerDown={(event) => event.stopPropagation()}>
                        <button type="button" className="window-close" onClick={() => setShopIngredientId(null)} disabled={ingredientPurchaseBusy} aria-label="关闭购买面板">×</button>
                        <div className="purchase-hero"><span className="ingredient-icon large" style={ingredientIconStyle(selectedShopIngredient.iconIndex)} /><span><small>{INGREDIENT_CATEGORY_LABELS[selectedShopIngredient.category]}</small><h2>{selectedShopIngredient.name}</h2><p>{selectedShopIngredient.description}</p></span></div>
                        <div className="purchase-facts"><span>单件容量<b>{formatIngredientAmount(selectedShopIngredient.packageAmount, selectedShopIngredient.unit)}</b></span><span>单件价格<b>🍓 × {selectedShopIngredient.price}</b></span><span>当前库存<b>{formatIngredientAmount(game.ingredientInventory[selectedShopIngredient.id as StockedIngredientId], selectedShopIngredient.unit)}</b></span></div>
                        <div className="purchase-quantity"><span>购买数量</span><div><button type="button" onClick={() => setPurchaseQuantity((quantity) => Math.max(1, quantity - 1))} disabled={purchaseQuantity <= 1}>−</button><b>{purchaseQuantity}</b><button type="button" onClick={() => setPurchaseQuantity((quantity) => Math.min(20, quantity + 1))}>＋</button></div></div>
                        <div className="purchase-summary"><span>需要消耗<b>🍓 × {ingredientPurchaseTotal}</b></span><span>当前拥有<b>🍓 × {game.berries}</b></span><span>购买后库存<b>{formatIngredientAmount(ingredientPurchaseStockAfter, selectedShopIngredient.unit)}</b></span></div>
                        <div className="purchase-cocktails"><small>代表性鸡尾酒</small><p>{selectedShopIngredient.relatedCocktails.join(" · ")}</p></div>
                        {game.berries < ingredientPurchaseTotal && <p className="berry-shortage">草莓不足</p>}
                        <button type="button" className="primary-button" onClick={confirmIngredientPurchase} disabled={ingredientPurchaseBusy || game.berries < ingredientPurchaseTotal}>{ingredientPurchaseBusy ? "正在装进库存……" : `确认购买 · 🍓 ${ingredientPurchaseTotal}`}</button>
                      </section>
                    </div>
                  )}
                </>
              )}

              {overlay === "recipe-book" && ownsCocktailBook && (
                <>
                  <div className="recipe-book-heading">
                    <button type="button" onClick={() => setOverlay("bag")}>返回背包</button>
                    <span><small>STRAWBERRY COCKTAIL RECIPES</small><h1>莓果调酒书</h1></span>
                  </div>
                  <section className="recipe-book-spread" aria-label={`调酒书，当前配方${selectedBookRecipe.name}`}>
                    <div className="recipe-book-page recipe-book-directory">
                      <header><small>COCKTAIL INDEX</small><h2>调酒配方</h2></header>
                      <div className="recipe-book-grid">
                        {cocktailRecipes.map((recipe, index) => <button type="button" key={recipe.id} className={recipe.id === selectedBookRecipe.id ? "selected" : ""} onClick={() => setRecipeBookIndex(index)} aria-pressed={recipe.id === selectedBookRecipe.id}>
                          <img src={recipe.asset} alt="" />
                          <span><b>{recipe.name}</b><small>难度 {"★".repeat(recipe.difficulty)}</small></span>
                        </button>)}
                      </div>
                      <footer><i />01<i /></footer>
                    </div>

                    <div className="recipe-book-binding" aria-hidden="true" />

                    <div className="recipe-book-page recipe-book-detail">
                      <header><small>SELECTED RECIPE</small><h2>{selectedBookRecipe.name}</h2><p>{selectedBookRecipe.description}</p></header>
                      <div className="recipe-book-summary">
                        <div className="recipe-book-ingredients">
                          {selectedBookRecipe.ingredients.map((part) => {
                            const ingredient = getIngredient(part.ingredientId);
                            return <div key={part.ingredientId}><span className="ingredient-icon" style={ingredientIconStyle(ingredient.iconIndex)} /><b>{ingredient.name}</b><em>{formatIngredientAmount(part.amount, ingredient.unit)}</em></div>;
                          })}
                        </div>
                        <img className="recipe-book-drink" src={selectedBookRecipe.asset} alt={`${selectedBookRecipe.name}成品`} />
                      </div>
                      <div className="recipe-book-fact"><b>比例</b><span>{selectedBookRecipe.ingredients.map((part) => part.amount).join(" : ")}</span></div>
                      <div className="recipe-book-fact"><b>方法</b><span>{COCKTAIL_METHOD_LABELS[selectedBookRecipe.method]}</span></div>
                      <div className="recipe-book-steps"><b>步骤</b><ol>{COCKTAIL_BOOK_STEPS[selectedBookRecipe.method].map((step) => <li key={step}>{step}</li>)}</ol></div>
                      <nav className="recipe-book-navigation" aria-label="切换酒谱">
                        <button type="button" onClick={() => setRecipeBookIndex((index) => (index - 1 + cocktailRecipes.length) % cocktailRecipes.length)}>上一杯</button>
                        <span>{String(recipeBookIndex + 1).padStart(2, "0")} / {String(cocktailRecipes.length).padStart(2, "0")}</span>
                        <button type="button" onClick={() => setRecipeBookIndex((index) => (index + 1) % cocktailRecipes.length)}>下一杯</button>
                      </nav>
                    </div>
                  </section>
                </>
              )}

              {overlay === "pets" && (
                <>
                  <div className="window-heading"><small>PAW PAW FRIENDS</small><h1>选择猫咪伙伴</h1><p>每位伙伴都有完整的走路、舔毛和打哈欠动画</p></div>
                  <div className="pet-grid">
                    {pets.map((item) => (
                      <article key={item.id} className={game.pet === item.id ? "chosen" : ""}>
                        <div><span>{item.kind}</span><img src={item.idle} alt={`${game.petNames[item.id]}，${item.kind}`} /></div>
                        <small>{item.nature}</small><h2>{game.petNames[item.id]}</h2>
                        <label className="pet-name-field">名字<input value={game.petNames[item.id]} maxLength={12} onChange={(event) => setGame((current) => ({ ...current, petNames: { ...current.petNames, [item.id]: event.target.value } }))} onBlur={() => setGame((current) => ({ ...current, petNames: { ...current.petNames, [item.id]: current.petNames[item.id].trim() || INITIAL_GAME.petNames[item.id] } }))} /></label>
                        <button onClick={() => adoptPet(item.id)} disabled={game.pet === item.id}>{game.pet === item.id ? "✓ 正在控制" : game.adoptedPets.includes(item.id) ? "切换控制" : "带它回家"}</button>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </section>
          </div>
        )}
      </section>
      <PomodoroMiniWindow state={game.pomodoro} remaining={pomodoroRemaining} progress={pomodoroProgress} onToggle={pomodoroActive ? pausePomodoroTimer : startPomodoroTimer} onReset={resetPomodoroTimer} onSkip={skipCurrentBreak} onReturn={() => openOverlay("pomodoro")} />
      {pomodoroAlert && (
        <div className="pomodoro-alert-layer">
          <section className={`pomodoro-celebration phase-${pomodoroAlert}`} role="alertdialog" aria-modal="true" aria-live="assertive" aria-label={pomodoroAlert === "focus" ? "专注完成提醒" : "休息结束提醒"}>
            {pomodoroAlert === "focus" && <div aria-hidden="true">{[0, 1, 2, 3, 4].map((item) => <span key={item}><PixelIcon name="strawberry" /></span>)}</div>}
            <em aria-hidden="true">{pomodoroAlert === "focus" ? <img src="/game/pomodoro-orange.png" alt="" draggable={false} /> : "🔔"}</em>
            <strong>{pomodoroAlert === "focus" ? `专注完成　+${POMODORO_REWARD}` : "休息结束"}</strong>
            <small>{pomodoroAlert === "focus" ? "5 分钟休息已经自动开始，草莓也放进钱包啦" : "新的 25 分钟专注已经准备好"}</small>
            <button type="button" onClick={() => setPomodoroAlert(null)}>知道了</button>
          </section>
        </div>
      )}
      <div className={`toast ${toast ? "show" : ""}`} role="status" aria-live="polite">{toast}</div>
    </main>
  );
}
