import { HOUSEHOLD_EQUIPMENT } from "../equipment/household.ts";
import { describe, expect, it } from "vitest";
import type { Day, Menu, MenuIngredient } from "../domain/menu.ts";
import { batchMeal, type Meal, dinnersAfter } from "../domain/menu.ts";
import { buildIngredientIndex } from "../ingredients/index-lookup.ts";
import { REFERENTIAL } from "../ingredients/referential.ts";
import { SEASON_TABLE } from "../season/season-table.ts";
import type { CheckContext } from "./context.ts";
import { checkMenuShape, expectedDinners } from "./menu-shape.ts";

const DINNER_DAYS = ["mon", "tue", "wed", "thu", "fri"] as const;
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

const ingredient: MenuIngredient = {
  name: "carotte",
  qty: 400,
  unit: "g",
  form: "fresh",
  category: null,
  sameDay: false,
};

function dish(day: Day, ingredients: MenuIngredient[] = [ingredient], name = "Plat") {
  const meal = batchMeal(day);
  return { name, meals: [meal] satisfies [Meal], ingredients, phases: [] };
}

const goodMenu: Menu = { dishes: DINNER_DAYS.map((day) => dish(day)) };

describe("expectedDinners", () => {
  it("lit le nombre de dîners dans la demande", () => {
    expect(expectedDinners("un bœuf bourguignon, 5 dîners")).toBe(5);
    expect(expectedDinners("4 soirs")).toBe(4);
    expect(expectedDinners("quatre repas")).toBe(4);
  });
  it("ne prend pas un « deux soirs » ou « un soir » pour le nombre de dîners", () => {
    expect(expectedDinners("du poisson deux soirs, 5 dîners")).toBe(5);
    expect(expectedDinners("des lasagnes un soir, 5 dîners")).toBe(5);
    expect(expectedDinners("un repas végétarien et 4 dîners")).toBe(4);
    expect(expectedDinners("un soir poisson, un soir pâtes")).toBe(5);
  });
  it("prend le plus grand nombre de dîners cité", () => {
    expect(expectedDinners("5 dîners dont 2 dîners végétariens")).toBe(5);
  });
  it("garde 5 par défaut ou hors de 1 à 5", () => {
    expect(expectedDinners("du potimarron")).toBe(5);
    expect(expectedDinners("7 dîners")).toBe(5);
  });
});

describe("checkMenuShape", () => {
  it("ne dit rien d'un menu correct", () => {
    expect(checkMenuShape(goodMenu, ctx)).toEqual([]);
  });
  it("refuse un menu vide", () => {
    const findings = checkMenuShape({ dishes: [] }, ctx);
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ level: "error", rule: "menu-shape" });
  });
  it("refuse cinq plats au même repas, et signale les quatre repas sans plat", () => {
    const menu = { dishes: DINNER_DAYS.map(() => dish("mon")) };
    const messages = checkMenuShape(menu, ctx).map((finding) => finding.message);
    expect(messages).toHaveLength(8);
    expect(messages[0]).toBe("Le dîner de lundi est déjà pris par un autre plat.");
  });
  it("refuse un ingrédient sans nom", () => {
    const menu: Menu = {
      dishes: DINNER_DAYS.map((day, i) =>
        dish(day, i === 0 ? [{ ...ingredient, name: " ", category: "other" }] : [ingredient]),
      ),
    };
    const findings = checkMenuShape(menu, ctx);
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({
      rule: "menu-shape",
      dish: 0,
      message: "Un ingrédient n'a pas de nom.",
    });
  });
  it("signale un repas coché sans plat", () => {
    expect(checkMenuShape({ dishes: goodMenu.dishes.slice(0, 4) }, ctx)).toEqual([
      expect.objectContaining({
        level: "error",
        rule: "menu-shape",
        dish: null,
        message: "Aucun plat pour le dîner de vendredi, qui est à couvrir.",
      }),
    ]);
  });
  it("signale un plat à un repas qui n'est pas coché", () => {
    const extra = { ...dish("sat"), meals: [batchMeal("sat", "lunch")] satisfies [Meal] };
    expect(checkMenuShape({ dishes: [...goodMenu.dishes, extra] }, ctx)).toEqual([
      // Un sixième plat en batch cook dépasse aussi la borne des 5.
      expect.objectContaining({ message: "Le menu a 6 plats en batch cook ; 5 au plus." }),
      expect.objectContaining({
        level: "error",
        rule: "menu-shape",
        dish: 5,
        message: "Le déjeuner de samedi n'est pas un repas à couvrir.",
      }),
    ]);
  });
  it("couvre exactement la grille, déjeuners compris", () => {
    const meals = [batchMeal("sat", "lunch"), batchMeal("sat")];
    const menu: Menu = { dishes: meals.map((meal) => ({ ...dish("sat"), meals: [meal] })) };
    expect(checkMenuShape(menu, { ...ctx, meals })).toEqual([]);
  });
  it("exige les grammes pour la viande, le poisson et la charcuterie", () => {
    const beef = { ...ingredient, name: "bœuf à braiser", form: "fresh" as const };
    const withBeef = (over: Partial<MenuIngredient>): Menu => ({
      dishes: DINNER_DAYS.map((day, i) =>
        dish(day, i === 0 ? [{ ...beef, ...over }] : [ingredient]),
      ),
    });
    const inPieces = checkMenuShape(withBeef({ qty: 2, unit: "piece" }), ctx);
    expect(inPieces).toHaveLength(1);
    expect(inPieces[0]).toMatchObject({
      level: "error",
      rule: "menu-shape",
      dish: 0,
      message:
        "Donne « bœuf à braiser » en g : les plafonds de viande et les quantités se calculent en grammes.",
    });
    expect(checkMenuShape(withBeef({ qty: 10000, unit: "ml" }), ctx)).toHaveLength(1);
    expect(checkMenuShape(withBeef({ qty: 600, unit: "g" }), ctx)).toEqual([]);
    // inconnu : la catégorie donnée par l'IA compte
    const unknownFish = withBeef({ name: "truite", category: "fish", qty: 2, unit: "piece" });
    expect(checkMenuShape(unknownFish, ctx)).toHaveLength(1);
  });
  it("accepte les œufs en pièces", () => {
    const egg = { ...ingredient, name: "œuf", qty: 4, unit: "piece" as const };
    const menu: Menu = {
      dishes: DINNER_DAYS.map((day, i) => dish(day, i === 0 ? [egg] : [ingredient])),
    };
    expect(checkMenuShape(menu, ctx)).toEqual([]);
  });
  it.each([
    ["un échappement et une inversion de direction", "\u001b\u202e"],
    ["une espace sans chasse", "\u200b"],
    ["un sélecteur de variante", "\ufe0f"],
  ])("refuse un nom de plat vide une fois imprimé : %s", (_, name) => {
    const menu: Menu = {
      dishes: DINNER_DAYS.map((day, i) => dish(day, [ingredient], i === 1 ? name : "Plat")),
    };
    expect(checkMenuShape(menu, ctx)).toEqual([
      expect.objectContaining({
        level: "error",
        rule: "menu-shape",
        dish: 1,
        message: "Le plat n'a pas de nom.",
      }),
    ]);
  });
  it("refuse un nom d'ingrédient vide une fois imprimé (trait d'union conditionnel seul)", () => {
    const menu: Menu = {
      dishes: DINNER_DAYS.map((day, i) =>
        dish(day, i === 0 ? [{ ...ingredient, name: "\u00ad", category: "other" }] : [ingredient]),
      ),
    };
    expect(checkMenuShape(menu, ctx)).toEqual([
      expect.objectContaining({
        level: "error",
        rule: "menu-shape",
        dish: 0,
        message: "Un ingrédient n'a pas de nom.",
      }),
    ]);
  });
  it("refuse un plat sans ingrédient, sans nom ou à quantité nulle", () => {
    const menu: Menu = {
      dishes: [
        dish("mon", []),
        dish("tue", [ingredient], "  "),
        dish("wed", [{ ...ingredient, qty: 0 }]),
        dish("thu"),
        dish("fri"),
      ],
    };
    const findings = checkMenuShape(menu, ctx);
    expect(findings.map((finding) => finding.dish)).toEqual([0, 1, 2]);
  });
});
