import { describe, expect, it } from "vitest";
import { parseMenuReply } from "../ai/menu-reply.ts";
import { buildDetailUserPrompt } from "../ai/detail-prompt.ts";
import { buildSystemPrompt, buildUserPrompt } from "../ai/prompt.ts";
import { composeMenu } from "../ai/compose.ts";
import { batchMeal, dinnersAfter, minuteMeal, withPortions } from "../domain/menu.ts";
import type { Day, Dish, Meal, Menu, MenuIngredient } from "../domain/menu.ts";
import { HOUSEHOLD_EQUIPMENT } from "../equipment/household.ts";
import { buildIngredientIndex } from "../ingredients/index-lookup.ts";
import { REFERENTIAL } from "../ingredients/referential.ts";
import { SEASON_TABLE } from "../season/season-table.ts";
import { checkBalance } from "./check-balance.ts";
import { checkConservation } from "./check-conservation.ts";
import { checkMenuShape } from "./menu-shape.ts";
import type { CheckContext } from "./context.ts";

const context = (meals: Meal[]): CheckContext => ({
  request: "un plat",
  exclusions: [],
  month: 11,
  sessionDay: "sun",
  meals,
  index: buildIngredientIndex(REFERENTIAL),
  seasonTable: SEASON_TABLE,
  equipment: HOUSEHOLD_EQUIPMENT,
});

function item(name: string, over: Partial<MenuIngredient> = {}): MenuIngredient {
  return { name, qty: 300, unit: "g", form: "fresh", category: null, sameDay: false, ...over };
}

function dish(name: string, meals: [Meal, ...Meal[]], ...ingredients: MenuIngredient[]): Dish {
  return {
    name,
    meals,
    ingredients: ingredients.length > 0 ? ingredients : [item("carotte")],
    phases: [],
  };
}

// Six dîners, du lundi au samedi : un plat doit être servi deux fois.
const sixDinners = dinnersAfter("mon", 5).map((meal) => meal.day);
const DAYS_SIX: Day[] = ["mon", ...sixDinners];
const six = DAYS_SIX.map((day) => batchMeal(day));

// a : lundi et jeudi ; b à e : un repas chacun.
function sixMealMenu(): Menu {
  return {
    dishes: [
      dish("A", [batchMeal("mon"), batchMeal("thu")]),
      dish("B", [batchMeal("tue")]),
      dish("C", [batchMeal("wed")]),
      dish("D", [batchMeal("fri")]),
      dish("E", [batchMeal("sat")]),
    ],
  };
}

const messages = (menu: Menu, meals: Meal[]): string[] =>
  checkMenuShape(menu, context(meals)).map((finding) => finding.message);

describe("réponse de l'IA : un plat à deux repas", () => {
  it("lit les deux repas d'un plat, chacun complété par la grille", () => {
    const reply = JSON.stringify({
      note: "ok",
      dishes: [
        {
          name: "A",
          meals: [
            { day: "mon", time: "dinner" },
            { day: "thu", time: "dinner" },
          ],
          requested: false,
          ingredients: [],
          phases: [],
        },
      ],
    });
    const grid = [batchMeal("mon"), { ...batchMeal("thu"), portions: 8 }];
    const parsed = parseMenuReply(reply, grid);
    expect(parsed.ok && parsed.menu.dishes[0]!.meals).toEqual(grid);
  });
});

describe("menu-shape : un plat servi à deux repas", () => {
  it("l'accepte quand les deux repas ne se suivent pas", () => {
    expect(messages(sixMealMenu(), six)).toEqual([]);
  });

  it("refuse deux repas du menu qui se suivent", () => {
    const menu = sixMealMenu();
    menu.dishes[0]!.meals = [batchMeal("mon"), batchMeal("tue")];
    menu.dishes[1]!.meals = [batchMeal("thu")];
    expect(messages(menu, six)).toEqual([
      "Le plat est servi à deux repas qui se suivent (dîner de lundi et dîner de mardi) : sépare-les par un autre plat.",
    ]);
  });

  it("refuse un troisième repas", () => {
    const menu = sixMealMenu();
    menu.dishes[0]!.meals = [batchMeal("mon"), batchMeal("wed"), batchMeal("fri")];
    menu.dishes.splice(2, 2);
    menu.dishes.push(dish("C", [batchMeal("thu")]));
    expect(messages(menu, six)).toEqual(["Un plat sert à 2 repas au plus ; celui-ci en a 3."]);
  });

  it("refuse un repas minute qui partage son plat", () => {
    const grid = [batchMeal("mon"), batchMeal("tue"), minuteMeal("thu")];
    const menu: Menu = {
      dishes: [dish("A", [batchMeal("mon"), minuteMeal("thu")]), dish("B", [batchMeal("tue")])],
    };
    expect(messages(menu, grid)).toEqual(["Un repas minute a toujours son propre plat."]);
  });

  it("dit qu'un repas donné deux fois au même plat l'est deux fois", () => {
    const grid = [batchMeal("mon")];
    const menu: Menu = { dishes: [dish("A", [batchMeal("mon"), batchMeal("mon")])] };
    expect(messages(menu, grid)).toEqual(["Le dîner de lundi est donné deux fois."]);
  });
});

describe("équilibre : un plat servi deux fois compte pour deux repas", () => {
  const balance = (menu: Menu, rule: string): string[] =>
    checkBalance(menu, context(six))
      .filter((finding) => finding.rule === rule)
      .map((finding) => finding.message);
  // Les quantités d'un plat couvrent ses 8 portions.
  const bourguignon = (grams: number): Menu => ({
    dishes: [
      dish(
        "Bourguignon",
        [batchMeal("mon"), batchMeal("thu")],
        item("bœuf à braiser", { qty: grams }),
      ),
    ],
  });

  it("compte 2 plats de viande rouge, et un troisième plat de porc dépasse le plafond", () => {
    const menu = bourguignon(1200);
    expect(balance(menu, "meat")).toEqual([]);
    menu.dishes.push(dish("Rôti", [batchMeal("sat")], item("rôti de porc", { qty: 100 })));
    expect(balance(menu, "meat")[0]).toMatch(/^Viande rouge ou porc : 3 plats ; au plus 2\./);
  });

  it("compte les grammes par adulte à chacun des deux repas", () => {
    // 2 200 g pour 8 portions : 275 g par adulte et par repas, 550 g sur les deux.
    expect(balance(bourguignon(2200), "meat")[0]).toMatch(
      /^Viande hors volaille : 2\s200 g sur le menu, soit 550 g par adulte/,
    );
  });

  it("compte 2 plats de charcuterie pour un seul plat servi deux fois", () => {
    const menu: Menu = {
      dishes: [dish("Gratin", [batchMeal("mon"), batchMeal("thu")], item("lardons", { qty: 100 }))],
    };
    expect(balance(menu, "cured-meat")[0]).toMatch(/^Charcuterie : 2 plats ; au plus 1\./);
  });

  it("signale la même protéine autour du second repas d'un plat", () => {
    const menu: Menu = {
      dishes: [
        dish("A", [batchMeal("mon"), batchMeal("thu")], item("cuisse de poulet")),
        dish("B", [batchMeal("fri")], item("cuisse de poulet")),
      ],
    };
    expect(balance(menu, "same-protein")).toEqual([
      expect.stringContaining("« A » (dîner de jeudi) et « B » (dîner de vendredi)"),
    ]);
  });

  it("ne signale pas la même protéine d'un plat avec lui-même", () => {
    const menu: Menu = {
      dishes: [dish("A", [batchMeal("mon"), batchMeal("tue")], item("cuisse de poulet"))],
    };
    expect(balance(menu, "same-protein")).toEqual([]);
  });
});

describe("conservation : un plat jugé à chacun de ses repas", () => {
  const keep = (menu: Menu) => checkConservation(menu, context(six));
  // Le poulet se garde 2 j : la part du lundi (1 j après la session) reste au frigo, celle du jeudi (4 j) non.
  const chicken = (meals: [Meal, ...Meal[]]): Menu => ({
    dishes: [dish("Poulet", meals, item("cuisse de poulet"))],
  });

  it("ne congèle que la part servie trop tard", () => {
    const [keeping] = keep(chicken([batchMeal("mon"), batchMeal("thu")])).keeping;
    expect(keeping).toMatchObject({
      toFreeze: true,
      daysAfterSession: 4,
      frozen: [batchMeal("thu")],
    });
  });

  it("juge les deux repas quel que soit leur ordre dans le plat", () => {
    const [keeping] = keep(chicken([batchMeal("thu"), batchMeal("mon")])).keeping;
    expect(keeping).toMatchObject({ daysAfterSession: 4, frozen: [batchMeal("thu")] });
  });

  it("refuse le plat non congelable dont le second repas est trop tard", () => {
    const menu: Menu = {
      dishes: [dish("Yaourt", [batchMeal("mon"), batchMeal("thu")], item("yaourt nature"))],
    };
    expect(keep(menu).findings.filter((finding) => finding.level === "error")).toEqual([
      expect.objectContaining({
        dish: 0,
        message: expect.stringContaining("servi 4 j après la session") as string,
      }),
    ]);
  });

  it("calcule les restes du repas boosté, pas de l'autre", () => {
    // Le yaourt ne se congèle pas et se garde 2 j : le surplus du mardi se finit au frigo, au plus tard mardi.
    const menu: Menu = {
      dishes: [
        dish(
          "Yaourt",
          [batchMeal("mon"), { ...batchMeal("tue"), portions: 8 }],
          item("yaourt nature"),
        ),
      ],
    };
    expect(keep(menu).keeping[0]!.leftovers).toEqual([
      { meal: { ...batchMeal("tue"), portions: 8 }, how: "fridge", lastDay: "tue" },
    ]);
  });

  it("déplace les deux repas d'un plat fragile tôt, sans les mettre de suite", () => {
    const later = (name: string): Partial<MenuIngredient> & { name: string } => ({
      name,
      sameDay: true,
    });
    const menu: Menu = {
      dishes: [
        dish("Salade", [batchMeal("mon")], item("tomate", later("tomate"))),
        dish("Crudités", [batchMeal("tue")], item("concombre", later("concombre"))),
        dish("Poulet", [batchMeal("thu"), batchMeal("sat")], item("cuisse de poulet")),
      ],
    };
    const meals = [batchMeal("mon"), batchMeal("tue"), batchMeal("thu"), batchMeal("sat")];
    const order = checkConservation(menu, context(meals)).findings.find(
      (finding) => finding.rule === "day-order",
    );
    expect(order?.message).toBe(
      "Ordre proposé pour moins congeler : dîner de lundi « Poulet », dîner de mardi « Salade », dîner de jeudi « Poulet », dîner de samedi « Crudités ».",
    );
  });
});

describe("portions : un plat à deux repas", () => {
  it("suit la somme des portions de ses repas", () => {
    const composed: Menu = {
      dishes: [dish("A", [batchMeal("mon"), batchMeal("thu")], item("carotte", { qty: 800 }))],
    };
    const menu = withPortions(composed, [{ ...batchMeal("thu"), portions: 8 }]);
    expect(menu.dishes[0]!.ingredients[0]!.qty).toBe(1200);
  });
});

describe("prompts : un plat à deux repas", () => {
  const input = {
    request: "des plats de saison",
    exclusions: [],
    month: 11 as const,
    sessionDay: "sun" as const,
    inSeason: [],
  };

  it("dit à l'IA la règle des deux repas", () => {
    expect(buildSystemPrompt(REFERENTIAL, HOUSEHOLD_EQUIPMENT)).toContain(
      "Un plat en batch cook sert à 2 repas au plus, jamais deux repas qui se suivent dans cette liste",
    );
  });

  it("demande de resservir au-delà de 5 repas en batch cook, et pas avant", () => {
    expect(buildUserPrompt({ ...input, meals: six })).toContain(
      "6 repas en batch cook pour 5 plats au plus : sers au moins 1 plat à deux repas.",
    );
    expect(buildUserPrompt({ ...input, meals: dinnersAfter("sun", 5) })).not.toContain(
      "deux repas",
    );
  });

  it("donne les deux repas d'un plat à la modification et à la rédaction du détail", () => {
    const menu = sixMealMenu();
    const revision = { initialRequest: "x", current: menu, conversation: [] };
    expect(buildUserPrompt({ ...input, meals: six, revision })).toContain(
      "a. A (dîner de lundi et dîner de jeudi)",
    );
    const detail = buildDetailUserPrompt({
      menu,
      sessionDay: "sun",
      composedMinutes: 30,
      exclusions: [],
    });
    expect(detail).toContain("a. A (dîner de lundi et dîner de jeudi)");
  });
});

describe("composition : plus de 5 repas en batch cook", () => {
  it("part, avec une grille de 6 repas en batch cook", async () => {
    let calls = 0;
    const model = {
      complete: () => {
        calls++;
        return Promise.reject(new Error("arrêt"));
      },
    };
    await composeMenu(
      {
        request: "des plats",
        exclusions: [],
        month: 11,
        sessionDay: "sun",
        meals: [...dinnersAfter("sun", 5), batchMeal("mon", "lunch")],
        pinned: [],
        history: [],
        maxAttempts: 1,
      },
      { model, refs: REFERENTIAL, seasonTable: SEASON_TABLE, equipment: HOUSEHOLD_EQUIPMENT },
    );
    expect(calls).toBe(1);
  });
});
