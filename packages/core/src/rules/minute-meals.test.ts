import { describe, expect, it } from "vitest";
import { parseMenuReply } from "../ai/menu-reply.ts";
import { batchMeal, keepMealsInPeriod, minuteMeal } from "../domain/menu.ts";
import type { Meal, Menu } from "../domain/menu.ts";
import { HOUSEHOLD_EQUIPMENT } from "../equipment/household.ts";
import { buildIngredientIndex } from "../ingredients/index-lookup.ts";
import { REFERENTIAL } from "../ingredients/referential.ts";
import { SEASON_TABLE } from "../season/season-table.ts";
import { checkMenu } from "./check-menu.ts";
import type { CheckContext } from "./context.ts";
import { asReply, autumnMenu, omeletteDish, phase } from "./fixtures/menus.ts";

const index = buildIngredientIndex(REFERENTIAL);

// Le menu d'automne (5 dîners en batch cook) et une omelette minute le midi du premier jour.
function mixedMenu(): Menu {
  return { dishes: [...autumnMenu().dishes, omeletteDish()] };
}

const gridOf = (menu: Menu): Meal[] => menu.dishes.flatMap((dish) => dish.meals);

function context(menu: Menu, over: Partial<CheckContext> = {}): CheckContext {
  return {
    request: "",
    exclusions: [],
    month: 11,
    sessionDay: "sun",
    meals: gridOf(menu),
    index,
    seasonTable: SEASON_TABLE,
    equipment: HOUSEHOLD_EQUIPMENT,
    ...over,
  };
}

// Le menu mixte dont le dernier plat, minute, est remplacé.
function withOmelette(change: Partial<Menu["dishes"][number]>): Menu {
  return { dishes: [...autumnMenu().dishes, { ...omeletteDish(), ...change }] };
}

const rulesOf = (menu: Menu): string[] =>
  checkMenu(menu, context(menu)).findings.map((finding) => `${finding.level} ${finding.rule}`);

describe("lecture d'une réponse avec un repas minute", () => {
  it("prend le mode dans la grille, quoi que dise l'IA, et marque tout le jour même", () => {
    const sent = withOmelette({
      ingredients: omeletteDish().ingredients.map((item) => ({ ...item, sameDay: false })),
    });
    const reply = JSON.parse(asReply(sent)) as { dishes: { meals: object[] }[] };
    reply.dishes[5]!.meals = [{ day: "sun", time: "lunch", mode: "batch" }];
    const parsed = parseMenuReply(JSON.stringify(reply), gridOf(mixedMenu()));
    if (!parsed.ok) throw new Error(parsed.error);
    const omelette = parsed.menu.dishes[5]!;
    expect(omelette.meals[0].mode).toBe("minute");
    expect(omelette.ingredients.map((item) => item.sameDay)).toEqual([true, true, true]);
    // Les plats batch cook gardent ce que l'IA a marqué.
    expect(parsed.menu.dishes[1]!.ingredients[0]!.sameDay).toBe(false);
  });
});

describe("contrôle d'un menu avec un repas minute", () => {
  it("accepte le déjeuner du premier jour en minute, sans constat ni conservation", () => {
    const menu = mixedMenu();
    const check = checkMenu(menu, context(menu));
    expect(check.findings).toEqual([]);
    expect(check.keeping[5]).toMatchObject({ fridgeDays: null, frozen: [], freeze: null });
  });

  it("ne compte que les plats batch cook dans la session", () => {
    const long = withOmelette({ phases: [phase("f1", 600, "induction", false)] });
    const check = checkMenu(long, context(long));
    expect(check.findings).toEqual([]);
    expect(check.session!.phases.map((entry) => entry.dish)).not.toContain(5);
    expect(check.session!.minutes).toBe(
      checkMenu(autumnMenu(), context(autumnMenu())).session!.minutes,
    );
  });

  it("refuse un repas minute sans étapes", () => {
    expect(rulesOf(withOmelette({ phases: [] }))).toEqual(["error phases"]);
  });

  it("refuse une dépendance entre la session et un repas minute, dans les deux sens", () => {
    expect(rulesOf(withOmelette({ phases: [phase("f1", 5, "none", true, ["a1"])] }))).toEqual([
      "error phases",
    ]);
    const menu = mixedMenu();
    menu.dishes[0]!.phases[0]!.after = ["f1"];
    expect(rulesOf(menu)).toEqual(["error phases"]);
  });

  it("permet un appareil d'appoint par repas minute, en plus de celui de la session", () => {
    const menu = withOmelette({ phases: [phase("f1", 10, "airfryer", false)] });
    menu.dishes[1]!.phases[2]!.appliance = "cookeo";
    expect(rulesOf(menu)).toEqual([]);
    const two = withOmelette({
      phases: [phase("f1", 10, "airfryer", false), phase("f2", 10, "steamer", false)],
    });
    expect(checkMenu(two, context(two)).findings).toMatchObject([
      { level: "error", rule: "extra-appliance", dish: 5 },
    ]);
  });

  it("refuse un plat dont le mode n'est plus celui de la grille", () => {
    const menu = mixedMenu();
    const meals = gridOf(menu).map((meal) =>
      meal.day === "mon" ? minuteMeal(meal.day, meal.time) : meal,
    );
    expect(checkMenu(menu, context(menu, { meals })).findings).toMatchObject([
      { level: "error", rule: "menu-shape", dish: 0 },
    ]);
  });

  it("refuse plus de 5 plats batch cook", () => {
    const menu = mixedMenu();
    menu.dishes[5] = { ...menu.dishes[5]!, meals: [batchMeal("mon", "lunch")] };
    expect(checkMenu(menu, context(menu)).findings).toContainEqual(
      expect.objectContaining({
        level: "error",
        rule: "menu-shape",
        message: "Le menu a 6 plats en batch cook ; 5 au plus.",
      }),
    );
  });
});

describe("repas gardés quand le premier jour change", () => {
  it("passe en minute, avec ses portions, un déjeuner batch cook devenu celui du premier jour", () => {
    const lunch = { ...batchMeal("tue", "lunch"), portions: 8 };
    const meals = [minuteMeal("mon", "lunch"), lunch, batchMeal("wed")];
    expect(keepMealsInPeriod(meals, "mon")).toEqual(meals);
    expect(keepMealsInPeriod(meals, "tue")).toEqual([
      { ...minuteMeal("tue", "lunch"), portions: 8 },
      batchMeal("wed"),
    ]);
  });
});
