/** 冰箱里的食材和能做的菜。院子、商店、水晶球里的厨房共用这一份（snowglobe/build.mjs 会把它打进页面） */
export type GroceryId = "egg" | "tofu" | "pork" | "beef" | "shrimp" | "shiitake";
export type FarmFoodId = "tomato" | "scallion" | "carrot" | "potato" | "pepper" | "eggplant" | "cucumber" | "bokchoy" | "garlic" | "pumpkin";
export type FoodId = FarmFoodId | GroceryId;
export type GroceryInventory = Record<GroceryId, number>;
export type PantryStock = Record<FoodId, number>;
export type Fire = "大火" | "中火" | "小火";

export const FARM_FOODS: { id: FarmFoodId; name: string }[] = [
  { id: "tomato", name: "番茄" }, { id: "scallion", name: "小葱" }, { id: "carrot", name: "胡萝卜" }, { id: "potato", name: "土豆" }, { id: "pepper", name: "青椒" },
  { id: "eggplant", name: "茄子" }, { id: "cucumber", name: "黄瓜" }, { id: "bokchoy", name: "小白菜" }, { id: "garlic", name: "大蒜" }, { id: "pumpkin", name: "南瓜" },
];

/** 地里种不出来的，去商店买 */
export const groceryItems: { id: GroceryId; name: string; detail: string; price: number; pack: number }[] = [
  { id: "egg", name: "鸡蛋", detail: "一盒三只，壳上带着小斑点", price: 4, pack: 3 },
  { id: "tofu", name: "豆腐", detail: "嫩生生的一方，轻拿轻放", price: 3, pack: 1 },
  { id: "shiitake", name: "香菇", detail: "伞盖厚实，闻着就很香", price: 4, pack: 1 },
  { id: "pork", name: "猪里脊", detail: "切丝切片都嫩", price: 6, pack: 1 },
  { id: "shrimp", name: "虾仁", detail: "剥好的，洗一洗就能下锅", price: 8, pack: 1 },
  { id: "beef", name: "牛肉", detail: "带着细细的雪花", price: 9, pack: 1 },
];

/** 商店里能买到的食材：地里能种的也卖，省事但贵一点——一份的价钱总比一包种子高，而一包种子能收好几份 */
export type ShopFood = { id: FoodId; name: string; detail: string; price: number; pack: number };
export const shopFoods: ShopFood[] = [
  ...groceryItems,
  { id: "scallion", name: "小葱", detail: "一小把，切碎了满屋子香", price: 3, pack: 1 },
  { id: "bokchoy", name: "小白菜", detail: "叶子水灵，梗也脆", price: 4, pack: 1 },
  { id: "carrot", name: "胡萝卜", detail: "带着泥，洗一洗就很甜", price: 4, pack: 1 },
  { id: "garlic", name: "大蒜", detail: "一整头，炒什么都用得上", price: 4, pack: 1 },
  { id: "tomato", name: "番茄", detail: "熟透了，汤汁很足", price: 5, pack: 1 },
  { id: "cucumber", name: "黄瓜", detail: "顶着小刺，清清爽爽", price: 5, pack: 1 },
  { id: "potato", name: "土豆", detail: "个头圆圆的，切丝切块都好", price: 5, pack: 1 },
  { id: "pepper", name: "青椒", detail: "皮薄肉厚，不辣", price: 6, pack: 1 },
  { id: "eggplant", name: "茄子", detail: "紫得发亮，很吸味道", price: 8, pack: 1 },
  { id: "pumpkin", name: "南瓜", detail: "小小一只，又粉又甜", price: 12, pack: 1 },
];

/** 冰箱一共放得下几份 */
export const FRIDGE_ROOM = 60;

/** 调料：一瓶能用几次；code 是水晶球里炒菜记录用的字母，不能改 */
export type SeasoningId = "oil" | "soy" | "vinegar" | "wine" | "oyster" | "doubanjiang" | "salt" | "sugar" | "pepper" | "huajiao" | "starch";
export type SeasoningInventory = Record<SeasoningId, number>;
export const seasoningItems: { id: SeasoningId; code: string; name: string; unit: string; detail: string; price: number; uses: number }[] = [
  { id: "oil", code: "k", name: "油", unit: "壶", detail: "炒菜先放它，锅底就不粘", price: 6, uses: 20 },
  { id: "salt", code: "q", name: "盐", unit: "罐", detail: "少了它，什么菜都淡", price: 3, uses: 30 },
  { id: "soy", code: "l", name: "生抽", unit: "瓶", detail: "提鲜，也添一点颜色", price: 5, uses: 20 },
  { id: "vinegar", code: "m", name: "醋", unit: "瓶", detail: "沿着锅边淋一圈最香", price: 4, uses: 16 },
  { id: "wine", code: "n", name: "料酒", unit: "瓶", detail: "肉和虾放一点，不腥", price: 4, uses: 16 },
  { id: "oyster", code: "o", name: "蚝油", unit: "瓶", detail: "稠稠的，咸里带甜", price: 6, uses: 16 },
  { id: "doubanjiang", code: "p", name: "豆瓣酱", unit: "坛", detail: "红亮亮的，家常味全靠它", price: 5, uses: 14 },
  { id: "sugar", code: "r", name: "糖", unit: "罐", detail: "放一小勺，味道就圆了", price: 3, uses: 24 },
  { id: "pepper", code: "s", name: "胡椒", unit: "瓶", detail: "现磨的，汤里撒一点", price: 5, uses: 20 },
  { id: "huajiao", code: "t", name: "花椒", unit: "罐", detail: "麻婆豆腐少不了", price: 5, uses: 16 },
  { id: "starch", code: "u", name: "淀粉", unit: "罐", detail: "肉更嫩，汤汁也挂得住", price: 3, uses: 20 },
];
/** 刚开始每样都有满满一瓶 */
export const INITIAL_SEASONINGS = Object.fromEntries(seasoningItems.map((item) => [item.id, item.uses])) as SeasoningInventory;
/** 每样最多备几瓶，正在用的那瓶也算 */
export const SEASONING_BOTTLES = 3;

/** 顺序就是水晶球里互相同步时用的编号，只能往后加 */
export const FOOD_IDS: FoodId[] = [...FARM_FOODS.map((food) => food.id), "egg", "tofu", "pork", "beef", "shrimp", "shiitake"];
export const FOOD_NAMES = Object.fromEntries([...FARM_FOODS, ...groceryItems].map((food) => [food.id, food.name])) as Record<FoodId, string>;
export const INITIAL_GROCERIES: GroceryInventory = { egg: 3, tofu: 0, pork: 0, beef: 0, shrimp: 0, shiitake: 0 };

/** 一次最多拿：鸡蛋三只；别的四种、一共六份，每种两份 */
export const PICK_KINDS = 4;
export const PICK_UNITS = 6;
export const PICK_EACH = 2;
export const PICK_EGGS = 3;

export type Dish = { id: string; name: string; need: Partial<Record<FoodId, number>>; fire: Fire; season: string[] };

export const dishes: Dish[] = [
  { id: "tomatoEgg", name: "番茄炒蛋", need: { tomato: 2, egg: 3, scallion: 1 }, fire: "中火", season: ["盐", "糖"] },
  { id: "pepperPotato", name: "青椒土豆丝", need: { potato: 1, pepper: 1, garlic: 1 }, fire: "大火", season: ["盐", "醋"] },
  { id: "threeFresh", name: "地三鲜", need: { eggplant: 1, potato: 1, pepper: 1, garlic: 1 }, fire: "大火", season: ["生抽", "糖", "淀粉"] },
  { id: "carrotEgg", name: "胡萝卜炒蛋", need: { carrot: 1, egg: 2, scallion: 1 }, fire: "中火", season: ["盐"] },
  { id: "cucumberEgg", name: "黄瓜炒蛋", need: { cucumber: 1, egg: 2 }, fire: "中火", season: ["盐"] },
  { id: "garlicGreens", name: "蒜蓉小白菜", need: { bokchoy: 2, garlic: 1 }, fire: "大火", season: ["盐"] },
  { id: "mushroomGreens", name: "香菇小白菜", need: { bokchoy: 1, shiitake: 1, garlic: 1 }, fire: "大火", season: ["盐", "蚝油"] },
  { id: "garlicEggplant", name: "蒜香茄子", need: { eggplant: 2, garlic: 1 }, fire: "中火", season: ["生抽", "醋"] },
  { id: "garlicPumpkin", name: "蒜香南瓜", need: { pumpkin: 1, garlic: 1 }, fire: "中火", season: ["盐"] },
  { id: "tomatoTofu", name: "番茄豆腐汤", need: { tomato: 1, tofu: 1, scallion: 1 }, fire: "中火", season: ["盐", "胡椒"] },
  { id: "homeTofu", name: "家常豆腐", need: { tofu: 1, pork: 1, pepper: 1, garlic: 1 }, fire: "中火", season: ["豆瓣酱", "生抽"] },
  { id: "mapoTofu", name: "麻婆豆腐", need: { tofu: 1, beef: 1, scallion: 1, garlic: 1 }, fire: "中火", season: ["豆瓣酱", "花椒", "生抽"] },
  { id: "pepperPork", name: "青椒肉丝", need: { pepper: 1, pork: 1, garlic: 1 }, fire: "大火", season: ["生抽", "料酒", "淀粉"] },
  { id: "mushroomPork", name: "香菇肉片", need: { shiitake: 1, pork: 1, carrot: 1 }, fire: "大火", season: ["生抽", "蚝油"] },
  { id: "fishEggplant", name: "鱼香茄子", need: { eggplant: 1, pork: 1, garlic: 1, scallion: 1 }, fire: "中火", season: ["豆瓣酱", "醋", "糖"] },
  { id: "potatoBeef", name: "土豆烧牛肉", need: { potato: 1, beef: 1, carrot: 1 }, fire: "小火", season: ["生抽", "料酒", "糖"] },
  { id: "tomatoBeef", name: "番茄牛肉", need: { tomato: 2, beef: 1, scallion: 1 }, fire: "小火", season: ["盐", "料酒"] },
  { id: "scallionBeef", name: "葱爆牛肉", need: { beef: 1, scallion: 2 }, fire: "大火", season: ["生抽", "料酒"] },
  { id: "shrimpEgg", name: "虾仁滑蛋", need: { shrimp: 1, egg: 3, scallion: 1 }, fire: "小火", season: ["盐", "胡椒"] },
  { id: "cucumberShrimp", name: "黄瓜虾仁", need: { cucumber: 1, shrimp: 1, garlic: 1 }, fire: "大火", season: ["盐", "料酒"] },
  { id: "garlicShrimp", name: "蒜香虾仁", need: { shrimp: 1, garlic: 1, scallion: 1 }, fire: "大火", season: ["盐", "料酒"] },
];

const count = (value: unknown) => (Number.isFinite(value) ? Math.max(0, Math.min(999, Math.floor(Number(value)))) : 0);

/** 地里收的和店里买的放在一起，就是冰箱里有什么 */
export function pantryStock(produce: Partial<Record<string, number>>, groceries: Partial<Record<string, number>>): PantryStock {
  return Object.fromEntries(FOOD_IDS.map((id) => [id, count(id in INITIAL_GROCERIES ? groceries[id] : produce[id])])) as PantryStock;
}

/** 冰箱里一共几份、还放得下几份 */
export const fridgeCount = (produce: Partial<Record<string, number>>, groceries: Partial<Record<string, number>>) =>
  Object.values(pantryStock(produce, groceries)).reduce((total, amount) => total + amount, 0);
export const fridgeRoom = (produce: Partial<Record<string, number>>, groceries: Partial<Record<string, number>>) =>
  Math.max(0, FRIDGE_ROOM - fridgeCount(produce, groceries));

type Kitchen = { berries: number; produce: Partial<Record<string, number>>; groceries: Partial<Record<string, number>>; seasonings: SeasoningInventory };
const shortOf = (berries: number, price: number) => (berries < price ? `草莓不够，还差 ${price - berries} 颗` : "");

/** 现在买不了的原因；能买就是空的 */
export function whyNotFood(state: Kitchen, item: Pick<ShopFood, "name" | "price" | "pack">) {
  const room = fridgeRoom(state.produce, state.groceries);
  if (!room) return "冰箱满了，先做几道菜再来买";
  if (room < item.pack) return `冰箱只剩 ${room} 格，放不下一份${item.name}（要 ${item.pack} 格）`;
  return shortOf(state.berries, item.price);
}

export function whyNotSeasoning(state: Kitchen, item: (typeof seasoningItems)[number]) {
  if (seasoningBottles(state.seasonings[item.id], item.uses) >= SEASONING_BOTTLES) return `${item.name}已经备了 ${SEASONING_BOTTLES} ${item.unit}，用完一${item.unit}再买`;
  return shortOf(state.berries, item.price);
}

/** 还有几瓶（开了封的也算一瓶） */
export const seasoningBottles = (left: number, uses: number) => Math.ceil(Math.max(0, left) / uses);

/** 旧存档没有调料，就送满满一套；坏数据当成用完了 */
export function readSeasonings(value: unknown): SeasoningInventory {
  const saved = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return Object.fromEntries(seasoningItems.map((item) => [item.id, item.id in saved ? Math.min(item.uses * SEASONING_BOTTLES, count(saved[item.id])) : item.uses])) as SeasoningInventory;
}

/** 从冰箱拿走几样；不认识的、超过一次能拿的，都不算 */
export function readPicks(value: unknown): Partial<Record<FoodId, number>> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const entries = Object.entries(value as Record<string, unknown>);
  if (!entries.length) return null;
  let kinds = 0;
  let units = 0;
  for (const [id, amount] of entries) {
    const egg = id === "egg";
    if (!FOOD_IDS.includes(id as FoodId) || !Number.isSafeInteger(amount) || Number(amount) < 1 || Number(amount) > (egg ? PICK_EGGS : PICK_EACH)) return null;
    if (!egg) { kinds += 1; units += Number(amount); }
  }
  return kinds <= PICK_KINDS && units <= PICK_UNITS ? value as Partial<Record<FoodId, number>> : null;
}

/** 没用上的放回冰箱 */
export function putInPantry<P extends Record<string, number>>(produce: P, groceries: GroceryInventory, items: Partial<Record<FoodId, number>>) {
  const more = <T extends Record<string, number>>(stock: T) => Object.fromEntries(Object.entries(stock).map(([id, amount]) => [id, amount + (items[id as FoodId] ?? 0)])) as T;
  return { produce: more(produce), groceries: more(groceries) };
}

/** 从两边的存货里扣掉；不够的扣到零 */
export function takeFromPantry<P extends Record<string, number>>(produce: P, groceries: GroceryInventory, picks: Partial<Record<FoodId, number>>) {
  const less = <T extends Record<string, number>>(stock: T) => Object.fromEntries(Object.entries(stock).map(([id, amount]) => [id, Math.max(0, amount - (picks[id as FoodId] ?? 0))])) as T;
  return { produce: less(produce), groceries: less(groceries) };
}
