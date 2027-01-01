import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { cropItems, INITIAL_PRODUCE } from "../app/game/farm.ts";
import { dishes, FARM_FOODS, FOOD_IDS, FOOD_NAMES, FRIDGE_ROOM, fridgeCount, fridgeRoom, groceryItems, INITIAL_GROCERIES, INITIAL_SEASONINGS, pantryStock, putInPantry, readPicks, readSeasonings, SEASONING_BOTTLES, seasoningItems, shopFoods, takeFromPantry, whyNotFood, whyNotSeasoning } from "../app/game/pantry.ts";

test("every ingredient can be grown or bought", () => {
  const sources = new Set([...cropItems.map((crop) => crop.id), ...groceryItems.map((item) => item.id)]);
  for (const id of FOOD_IDS) assert.ok(sources.has(id), id);
  assert.equal(new Set(FOOD_IDS).size, FOOD_IDS.length);
  assert.deepEqual(Object.keys(INITIAL_GROCERIES).sort(), groceryItems.map((item) => item.id).sort());
  for (const food of FARM_FOODS) assert.equal(cropItems.find((crop) => crop.id === food.id).name, FOOD_NAMES[food.id]);
});

test("every dish fits in one trip to the fridge and differs from the others", () => {
  assert.ok(dishes.length >= 20);
  for (const dish of dishes) {
    assert.ok(readPicks(dish.need), dish.name);
    assert.ok(["小火", "中火", "大火"].includes(dish.fire) && dish.season.length, dish.name);
  }
  const taste = dishes.map((dish) => JSON.stringify([Object.entries(dish.need).sort(), dish.fire, dish.season]));
  assert.equal(new Set(taste).size, dishes.length);
});

test("takes food from the farm and shop stock and puts it back", () => {
  const produce = { ...INITIAL_PRODUCE, tomato: 3 };
  const groceries = { ...INITIAL_GROCERIES, egg: 3 };
  const taken = takeFromPantry(produce, groceries, { tomato: 2, egg: 3 });
  assert.equal(taken.produce.tomato, 1);
  assert.equal(taken.groceries.egg, 0);
  assert.deepEqual(putInPantry(taken.produce, taken.groceries, { tomato: 2, egg: 3 }), { produce, groceries });
  assert.equal(takeFromPantry(produce, groceries, { carrot: 2 }).produce.carrot, 0);
  assert.equal(pantryStock({ tomato: 2.7, carrot: -1 }, { egg: "x" }).tomato, 2);
  for (const bad of [null, [], {}, { stone: 1 }, { egg: 4 }, { tomato: 0 }, { tomato: 3 }]) assert.equal(readPicks(bad), null);
});

test("the shop, the fridge and the crystal ball share one stock", async () => {
  const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  assert.match(source, /groceries: \{ \.\.\.INITIAL_GROCERIES, \.\.\.\(parsed\.groceries \?\? \{\}\) \}/);
  assert.match(source, /whyNotFood\(current, item\)/);
  assert.match(source, /whyNotSeasoning\(current, item\)/);
  assert.match(source, /pantry=\{pantry\}\s*seasonings=\{game\.seasonings\}\s*onSeasoning=\{spendSeasoning\}\s*onPantry=\{changePantry\}/);
});

test("growing food is cheaper than buying it", () => {
  assert.deepEqual(new Set(shopFoods.map((food) => food.id)), new Set(FOOD_IDS));
  for (const food of FARM_FOODS) {
    const crop = cropItems.find((item) => item.id === food.id);
    const shop = shopFoods.find((item) => item.id === food.id);
    assert.ok(crop.seedPrice < shop.price / shop.pack, food.name);
  }
});

test("a full fridge or too few berries is explained before paying", () => {
  const egg = shopFoods.find((item) => item.id === "egg");
  const tofu = shopFoods.find((item) => item.id === "tofu");
  const state = (tomato, berries = 99) => ({ berries, produce: { ...INITIAL_PRODUCE, tomato }, groceries: { ...INITIAL_GROCERIES, egg: 0 }, seasonings: INITIAL_SEASONINGS });
  const base = fridgeCount(state(0).produce, state(0).groceries);
  assert.equal(whyNotFood(state(0), egg), "");
  assert.match(whyNotFood(state(FRIDGE_ROOM - base), tofu), /满了/);
  assert.match(whyNotFood(state(FRIDGE_ROOM - base - 2), egg), /只剩 2 格/);
  assert.equal(whyNotFood(state(FRIDGE_ROOM - base - 3), egg), "");
  assert.equal(whyNotFood(state(0, tofu.price - 1), tofu), "草莓不够，还差 1 颗");
  assert.equal(fridgeRoom({ tomato: FRIDGE_ROOM + 5 }, {}), 0);
});

test("seasonings run out, are bought again and survive old saves", () => {
  const oil = seasoningItems[0];
  const state = (left, berries = 99) => ({ berries, produce: {}, groceries: {}, seasonings: { ...INITIAL_SEASONINGS, oil: left } });
  assert.equal(whyNotSeasoning(state(0), oil), "");
  assert.equal(whyNotSeasoning(state(oil.uses * (SEASONING_BOTTLES - 1)), oil), "");
  assert.match(whyNotSeasoning(state(oil.uses * (SEASONING_BOTTLES - 1) + 1), oil), /已经备了/);
  assert.match(whyNotSeasoning(state(0, 0), oil), /还差/);
  assert.deepEqual(readSeasonings(undefined), INITIAL_SEASONINGS);
  assert.equal(readSeasonings({ oil: 0 }).oil, 0);
  assert.equal(readSeasonings({ oil: "x" }).oil, 0);
  assert.equal(readSeasonings({ oil: 9999 }).oil, oil.uses * SEASONING_BOTTLES);
  assert.equal(new Set(seasoningItems.map((item) => item.code)).size, seasoningItems.length);
  // 做菜要用的调料，店里都买得到
  for (const dish of dishes) for (const name of dish.season) assert.ok(name === "水" || seasoningItems.some((item) => item.name === name), `${dish.name} ${name}`);
});
