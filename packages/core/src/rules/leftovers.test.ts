import { describe, expect, it } from "vitest";
import { batchMeal, dinnersAfter, minuteMeal } from "../domain/menu.ts";
import type { Meal, Menu, MenuIngredient } from "../domain/menu.ts";
import { HOUSEHOLD_EQUIPMENT } from "../equipment/household.ts";
import { buildIngredientIndex } from "../ingredients/index-lookup.ts";
import { REFERENTIAL } from "../ingredients/referential.ts";
import { SEASON_TABLE } from "../season/season-table.ts";
import { checkConservation } from "./check-conservation.ts";
import type { Leftovers } from "./check-conservation.ts";
import type { CheckContext } from "./context.ts";

const ctx: CheckContext = {
  request: "un plat",
  exclusions: [],
  month: 11,
  sessionDay: "sun",
  meals: dinnersAfter("sun", 5),
  index: buildIngredientIndex(REFERENTIAL),
  seasonTable: SEASON_TABLE,
  equipment: HOUSEHOLD_EQUIPMENT,
};

function item(name: string, over: Partial<MenuIngredient> = {}): MenuIngredient {
  return { name, qty: 300, unit: "g", form: "fresh", category: null, sameDay: false, ...over };
}

function leftoversOf(meal: Meal, ...ingredients: MenuIngredient[]): Leftovers[] {
  const menu: Menu = { dishes: [{ name: "Plat", meals: [meal], ingredients, phases: [] }] };
  return checkConservation(menu, ctx).keeping[0]!.leftovers;
}

const boosted = (meal: Meal): Meal => ({ ...meal, portions: 8 });

describe("restes d'un repas batch cook boosté", () => {
  it("congèle le surplus quand le plat se congèle, même mal", () => {
    const meal = boosted(batchMeal("mon"));
    expect(leftoversOf(meal, item("cuisse de poulet"))).toEqual([{ meal, how: "freeze" }]);
    expect(leftoversOf(meal, item("lentilles corail"))).toEqual([{ meal, how: "freeze" }]);
  });

  it("donne le dernier jour, compté depuis la session, quand le plat ne se congèle pas", () => {
    const meal = boosted(batchMeal("mon"));
    expect(leftoversOf(meal, item("yaourt nature"))).toEqual([
      { meal, how: "fridge", lastDay: "tue" },
    ]);
  });

  it("garde 2 j un plat qui ne se congèle pas et qu'aucun ingrédient ne limite", () => {
    const meal = boosted(batchMeal("mon"));
    const mayonnaise = item("mayonnaise", { category: "condiment" });
    expect(leftoversOf(meal, mayonnaise)).toEqual([{ meal, how: "fridge", lastDay: "tue" }]);
  });

  it("raccourcit le dernier jour quand un ajout du jour même est plus fragile", () => {
    // Plat préparé le dimanche (yaourt : mardi au plus) ; le poisson ajouté lundi ne tient qu'un jour de plus.
    const meal = boosted(batchMeal("mon"));
    const fish = item("cabillaud", { form: "frozen", sameDay: true });
    const early = boosted(batchMeal("sun"));
    expect(leftoversOf(meal, item("yaourt nature"), fish)).toEqual([
      { meal, how: "fridge", lastDay: "tue" },
    ]);
    expect(leftoversOf(early, item("yaourt nature"), fish)).toEqual([
      { meal: early, how: "fridge", lastDay: "mon" },
    ]);
  });

  it("dit aussi jusqu'à quand garder ce qui reste après le repas quand le plat a des ajouts du jour même", () => {
    // Vendredi : la part du repas a été congelée puis décongelée, on compte depuis le repas.
    const meal = boosted(batchMeal("fri"));
    const leek = item("poireau", { sameDay: true });
    expect(leftoversOf(meal, item("cuisse de poulet"), leek)).toEqual([
      { meal, how: "freeze", restLastDay: "sun" },
    ]);
    // Le poisson ajouté ne tient qu'un jour après le repas.
    const fish = item("cabillaud", { form: "frozen", sameDay: true });
    expect(leftoversOf(meal, item("cuisse de poulet"), fish)).toEqual([
      { meal, how: "freeze", restLastDay: "sat" },
    ]);
  });

  it("compte depuis la session la préparation qui a attendu au frigo jusqu'au repas", () => {
    // Lundi : le poulet préparé dimanche tient jusqu'à mardi au plus, malgré le poireau ajouté lundi.
    const meal = boosted(batchMeal("mon"));
    const leek = item("poireau", { sameDay: true });
    expect(leftoversOf(meal, item("cuisse de poulet"), leek)).toEqual([
      { meal, how: "freeze", restLastDay: "tue" },
    ]);
  });

  it("n'a aucune consigne pour un repas à 4 portions", () => {
    expect(leftoversOf(batchMeal("mon"), item("cuisse de poulet"))).toEqual([]);
    expect(leftoversOf(minuteMeal("mon"), item("cuisse de poulet"))).toEqual([]);
  });
});

describe("restes d'un repas minute boosté", () => {
  const today = { sameDay: true } as const;

  it("les garde au frigo 2 j au plus depuis ce repas, sans jamais congeler", () => {
    const meal = boosted(minuteMeal("fri"));
    const chicken = item("cuisse de poulet", { ...today, form: "frozen" });
    expect(leftoversOf(meal, chicken)).toEqual([{ meal, how: "fridge", lastDay: "sun" }]);
  });

  it("compte la durée du plat sur tous ses ingrédients, ceux du jour même compris", () => {
    const meal = boosted(minuteMeal("sat", "lunch"));
    const fish = item("cabillaud", { ...today, form: "frozen" });
    expect(leftoversOf(meal, fish, item("poireau", today))).toEqual([
      { meal, how: "fridge", lastDay: "sun" },
    ]);
  });
});

describe("restes d'un repas batch cook dont rien n'est préparé pendant la session", () => {
  it("se gardent au frigo depuis le repas, comme ceux d'un repas minute", () => {
    const meal = boosted(batchMeal("thu"));
    expect(leftoversOf(meal, item("cuisse de poulet", { sameDay: true }))).toEqual([
      { meal, how: "fridge", lastDay: "sat" },
    ]);
  });
});
