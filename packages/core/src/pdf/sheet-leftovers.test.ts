import { describe, expect, it } from "vitest";
import { withPortions } from "../domain/menu.ts";
import type { Meal, Menu } from "../domain/menu.ts";
import { HOUSEHOLD_EQUIPMENT } from "../equipment/household.ts";
import { buildIngredientIndex } from "../ingredients/index-lookup.ts";
import { REFERENTIAL } from "../ingredients/referential.ts";
import { checkMenu } from "../rules/check-menu.ts";
import { autumnMenu, omeletteDish } from "../rules/fixtures/menus.ts";
import { SEASON_TABLE } from "../season/season-table.ts";
import { buildSheetDocument } from "./sheet.ts";

const index = buildIngredientIndex(REFERENTIAL);

// Les textes imprimés de la définition, dans l'ordre du document (ni styles, ni largeurs de colonnes).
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

// La fiche de repli d'un menu, ses textes mis bout à bout.
function textOf(menu: Menu): string {
  const { session, keeping } = checkMenu(menu, {
    request: "",
    exclusions: [],
    month: 11,
    sessionDay: "sun",
    meals: menu.dishes.flatMap((dish) => dish.meals),
    index,
    seasonTable: SEASON_TABLE,
    equipment: HOUSEHOLD_EQUIPMENT,
  });
  const doc = buildSheetDocument({
    sessionDay: "sun",
    menu,
    keeping,
    steps: { kind: "phases", plan: session!, reason: "essai" },
    index,
    equipment: HOUSEHOLD_EQUIPMENT,
    cost: null,
  });
  return allText(doc.content).join("");
}

// Le menu d'automne et l'omelette du dimanche midi. Le cabillaud du lundi reçoit du yaourt : il ne se congèle plus.
function menu(): Menu {
  const { dishes } = autumnMenu();
  const cod = dishes[0]!;
  cod.ingredients.push({
    name: "yaourt nature",
    qty: 200,
    unit: "g",
    form: "fresh",
    category: null,
    sameDay: false,
  });
  return { dishes: [...dishes, omeletteDish()] };
}

function boosted(...names: string[]): Menu {
  const base = menu();
  const meals: Meal[] = base.dishes
    .filter((dish) => names.some((name) => dish.name.startsWith(name)))
    .map((dish) => ({ ...dish.meals[0], portions: 8 }));
  return withPortions(base, meals);
}

describe("buildSheetDocument : restes des repas boostés", () => {
  const text = textOf(boosted("Poulet", "Cabillaud", "Omelette"));
  const section = text.slice(text.lastIndexOf("Restes"));

  it("dit pour chaque repas boosté quoi faire du surplus, dans l'ordre des repas", () => {
    expect(section).toBe(
      "Restes" +
        "Dimanche, déjeuner — (f) Omelette aux poireaux. Au frigo, à finir au plus tard mardi." +
        "Lundi, dîner — (a) Cabillaud, fondue de poireaux et riz complet. Au frigo, à finir au plus tard mardi." +
        "Jeudi, dîner — (b) Poulet aux carottes. Surplus : le mettre à part et le congeler dès la fin de la session, une fois refroidi.",
    );
  });

  it("garde la consigne du frigo à un repas minute express boosté", () => {
    const boosted = menu();
    const omelette = boosted.dishes[5]!;
    omelette.meals = [{ ...omelette.meals[0], express: true }];
    const resized = withPortions(boosted, [{ ...omelette.meals[0], portions: 8 }]);
    expect(textOf(resized)).toContain(
      "Dimanche, déjeuner — (f) Omelette aux poireaux. Au frigo, à finir au plus tard mardi.",
    );
  });

  it("dit quoi faire de ce qui reste après le repas quand le surplus est congelé et qu'il y a des ajouts", () => {
    const base = menu();
    const chicken = base.dishes[1]!;
    chicken.ingredients.push({
      name: "riz complet",
      qty: 300,
      unit: "g",
      form: "dry",
      category: null,
      sameDay: true,
    });
    const resized = withPortions(base, [{ ...chicken.meals[0], portions: 8 }]);
    const printed = textOf(resized);
    expect(printed).toContain(
      "(b) Poulet aux carottes. Surplus : le mettre à part et le congeler dès la fin de la session, une fois refroidi. Ce qui reste après le repas, ajouts compris : au frigo, à finir au plus tard vendredi.",
    );
  });

  it("rappelle au rangement de la session le surplus à congeler", () => {
    expect(text).toContain("Surplus à mettre à part et à congeler : b. Poulet aux carottes.");
  });

  it("n'a ni partie « Restes » ni rappel quand tous les repas sont à 4 portions", () => {
    const plain = textOf(menu());
    expect(plain).not.toContain("Restes");
    expect(plain).not.toContain("Surplus");
  });
});
