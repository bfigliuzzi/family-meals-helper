import { describe, expect, it } from "vitest";
import { minuteMeal } from "../domain/menu.ts";
import type { Dish, Menu, Phase } from "../domain/menu.ts";
import { HOUSEHOLD_EQUIPMENT } from "../equipment/household.ts";
import { balancedMenu, phase } from "../rules/fixtures/menus.ts";
import { checkSession } from "./check-session.ts";

function dishOf(phases: Phase[], express = true): Dish {
  return {
    name: "Gratin",
    meals: [{ ...minuteMeal("mon"), ...(express ? { express: true as const } : {}) }],
    ingredients: [
      { name: "carotte", qty: 500, unit: "g", form: "fresh", category: null, sameDay: true },
    ],
    phases,
  };
}

const findingsOf = (dish: Dish) => {
  const menu: Menu = { dishes: [...balancedMenu().dishes, dish] };
  return checkSession(menu, HOUSEHOLD_EQUIPMENT).findings;
};

// 10 min de préparation, puis 40 min au four.
const gratin = (): Phase[] => [
  phase("g1", 10, "none", true),
  phase("g2", 40, "oven", false, ["g1"]),
];

describe("repas express", () => {
  it("avertit d'un gratin préparé en 10 min puis cuit 40 min", () => {
    expect(findingsOf(dishOf(gratin()))).toEqual([
      {
        level: "warning",
        rule: "express",
        dish: 5,
        ingredient: null,
        message: "Ce repas express est à table en 50 min ; 30 min au plus, cuisson comprise.",
      },
    ]);
  });

  it("ne dit rien d'un plat de 10 min de travail prêt en 20 min", () => {
    const phases = [phase("g1", 10, "none", true), phase("g2", 10, "induction", false, ["g1"])];
    expect(findingsOf(dishOf(phases))).toEqual([]);
  });

  it("tient à 15 min de travail et 30 min en tout, les bornes comprises", () => {
    const phases = [phase("g1", 15, "none", true), phase("g2", 15, "oven", false, ["g1"])];
    expect(findingsOf(dishOf(phases))).toEqual([]);
  });

  it("compte le travail à la main, même pendant qu'une cuisson tourne", () => {
    const phases = [
      phase("g1", 8, "none", true),
      phase("g2", 20, "oven", false),
      phase("g3", 8, "none", true),
    ];
    expect(findingsOf(dishOf(phases)).map((finding) => finding.message)).toEqual([
      "Ce repas express demande 16 min de travail à la main ; 15 min au plus.",
    ]);
  });

  it("ne limite pas un repas minute sans l'option", () => {
    expect(findingsOf(dishOf(gratin(), false))).toEqual([]);
  });
});
