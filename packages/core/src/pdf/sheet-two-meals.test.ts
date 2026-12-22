import { describe, expect, it } from "vitest";
import { batchMeal } from "../domain/menu.ts";
import type { Meal, Menu, MenuIngredient } from "../domain/menu.ts";
import { HOUSEHOLD_EQUIPMENT } from "../equipment/household.ts";
import { buildIngredientIndex } from "../ingredients/index-lookup.ts";
import { REFERENTIAL } from "../ingredients/referential.ts";
import { checkMenu } from "../rules/check-menu.ts";
import { phase } from "../rules/fixtures/menus.ts";
import { SEASON_TABLE } from "../season/season-table.ts";
import { buildShoppingList } from "../shopping/shopping-list.ts";
import { buildSheetDocument } from "./sheet.ts";

const index = buildIngredientIndex(REFERENTIAL);

const PRINTED_KEYS = ["text", "stack", "columns", "table", "body"];
function allText(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(allText);
  if (value !== null && typeof value === "object") {
    const node = value as Record<string, unknown>;
    return PRINTED_KEYS.flatMap((key) => allText(node[key]));
  }
  return [];
}

const item = (name: string, qty: number, sameDay = false): MenuIngredient => ({
  name,
  qty,
  unit: "g",
  form: "fresh",
  category: null,
  sameDay,
});

// Un poulet servi le lundi et le jeudi (8 portions), avec 600 g de riz à cuire le jour même.
function menu(second: Meal = batchMeal("thu")): Menu {
  return {
    dishes: [
      {
        name: "Poulet",
        meals: [second, batchMeal("mon")],
        ingredients: [item("cuisse de poulet", 1200), item("riz", 600, true)],
        phases: [phase("a1", 20, "oven", false)],
      },
    ],
  };
}

function textOf(of: Menu): string {
  const { session, keeping } = checkMenu(of, {
    request: "",
    exclusions: [],
    month: 11,
    sessionDay: "sun",
    meals: of.dishes.flatMap((dish) => dish.meals),
    index,
    seasonTable: SEASON_TABLE,
    equipment: HOUSEHOLD_EQUIPMENT,
  });
  const doc = buildSheetDocument({
    sessionDay: "sun",
    menu: of,
    keeping,
    steps: { kind: "phases", plan: session!, reason: "essai" },
    index,
    equipment: HOUSEHOLD_EQUIPMENT,
    cost: null,
  });
  return allText(doc.content).join("");
}

describe("buildSheetDocument : un plat servi à deux repas", () => {
  const text = textOf(menu());

  it("écrit le plat une fois au menu, avec ses deux repas dans l'ordre", () => {
    expect(text).toContain("aPoulet" + "lun. dîner\njeu. dîner");
    expect(text).toContain("part de jeu.");
  });

  it("dit de mettre à part et de congeler la seule part du second repas", () => {
    expect(text).toContain(
      "mettre à part la part du dîner de jeudi et la congeler dès qu'elle est froide ; le reste au frigo 2 j",
    );
    expect(text).toContain("Au congélateur : a. Poulet (la part du dîner de jeudi).");
  });

  it("donne une ligne par repas dans la semaine, chacune avec sa part des ingrédients du jour même", () => {
    const week = text.slice(text.indexOf("Dans la semaine"));
    expect(week).toContain("Lundi, dîner. À ajouter : 300 g de riz. ");
    expect(week).toContain(
      "Jeudi, dîner. La veille : passer du congélateur au frigo. À ajouter : 300 g de riz. ",
    );
  });

  it("ne compte pas le plat deux fois dans les courses", () => {
    expect(buildShoppingList(menu(), index).lines.map((line) => [line.name, line.totals])).toEqual([
      ["cuisse de poulet", [{ unit: "g", qty: 1200 }]],
      ["riz", [{ unit: "g", qty: 600 }]],
    ]);
  });
});
