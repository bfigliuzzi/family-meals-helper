import { describe, expect, it } from "vitest";
import type { Detail } from "../domain/detail.ts";
import { minuteMeal, withPortions } from "../domain/menu.ts";
import type { Menu } from "../domain/menu.ts";
import { HOUSEHOLD_EQUIPMENT } from "../equipment/household.ts";
import { buildIngredientIndex } from "../ingredients/index-lookup.ts";
import { REFERENTIAL } from "../ingredients/referential.ts";
import { checkMenu } from "../rules/check-menu.ts";
import { autumnDetail, omeletteSteps } from "../rules/fixtures/detail.ts";
import { autumnMenu, omeletteDish, phase } from "../rules/fixtures/menus.ts";
import { checkDetail } from "../scheduling/check-detail.ts";
import { menuCost } from "../pricing/cost.ts";
import { SEASON_TABLE } from "../season/season-table.ts";
import { buildSheetDocument } from "./sheet.ts";
import type { SheetInput, SheetSteps } from "./sheet.ts";

const index = buildIngredientIndex(REFERENTIAL);

// Une soupe minute du mercredi midi, listée avant l'omelette du dimanche : la fiche range les recettes par jour.
function soup(): Menu["dishes"][number] {
  return {
    ...omeletteDish(),
    name: "Soupe express",
    meals: [minuteMeal("wed", "lunch")],
    phases: [phase("g1", 12, "thermomix", false, [], "Cuire et mixer la soupe")],
  };
}

const menu: Menu = { dishes: [...autumnMenu().dishes, soup(), omeletteDish()] };

function input(
  steps: (plan: NonNullable<ReturnType<typeof checkMenu>["session"]>) => SheetSteps,
): SheetInput {
  const check = checkMenu(menu, {
    request: "",
    exclusions: [],
    month: 11,
    sessionDay: "sun",
    meals: menu.dishes.flatMap((dish) => dish.meals),
    index,
    seasonTable: SEASON_TABLE,
    equipment: HOUSEHOLD_EQUIPMENT,
  });
  return {
    sessionDay: "sun",
    menu,
    keeping: check.keeping,
    steps: steps(check.session!),
    index,
    equipment: HOUSEHOLD_EQUIPMENT,
    cost: null,
  };
}

const fallback = input((plan) => ({ kind: "phases", plan, reason: "essai" }));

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
const textOf = (input: SheetInput): string => allText(buildSheetDocument(input).content).join("\n");

describe("fiche avec des repas minute", () => {
  it("donne en repli les recettes d'après les grandes phases, rangées par jour, après « Dans la semaine »", () => {
    const text = textOf(fallback);
    const [before, recipes] = text.split("\nRepas minute\n");
    expect(recipes).toBeDefined();
    expect(recipes!.indexOf("Dimanche, déjeuner — (g) Omelette aux poireaux")).toBeGreaterThan(-1);
    expect(recipes!.indexOf("Dimanche, déjeuner")).toBeLessThan(
      recipes!.indexOf("Mercredi, déjeuner — (f) Soupe express"),
    );
    expect(recipes).toContain("400 g de poireau");
    expect(recipes).toContain("Cuire l'omelette");
    // Rien des recettes minute dans le déroulé ni dans « Dans la semaine ».
    expect(before).not.toContain("Cuire l'omelette");
    expect(before).not.toContain("Dimanche, déjeuner.");
  });

  it("donne la recette rédigée, avec ses quantités, sans la compter dans la session", () => {
    const soupStep = {
      ...omeletteSteps()[0]!,
      id: "g1",
      dishes: ["f"],
      text: "Mixer {f.1}",
    };
    const session = autumnDetail();
    const detail: Detail = {
      steps: [
        ...session.steps,
        soupStep,
        ...omeletteSteps().map((s) => ({
          ...s,
          dishes: ["g"],
          text: s.text.replaceAll("{f.", "{g."),
        })),
      ],
      evenings: session.evenings,
    };
    const check = checkDetail(menu, detail, HOUSEHOLD_EQUIPMENT, index, []);
    const sheet = input(() => ({ kind: "detail", detail, plan: check.plan!, findings: [] }));
    const text = textOf(sheet);
    expect(text).toContain("environ 2 h 30 (durée calculée)");
    const recipes = text.split("\nRepas minute\n")[1]!;
    expect(recipes).toContain("Verser les œufs, cuire à feu doux");
    expect(recipes).toContain("8 œufs");
    expect(recipes).toContain("plaque induction");
    expect(() => buildSheetDocument(sheet)).not.toThrow();
  });
});

describe("repas express dépassé dans la recette rédigée", () => {
  it("imprime l'avertissement sur la fiche, avec la lettre et le nom du plat", () => {
    const omelette = omeletteDish();
    omelette.meals = [{ ...omelette.meals[0], express: true }];
    const only: Menu = { dishes: [omelette] };
    const detail: Detail = {
      steps: omeletteSteps().map((s) => ({
        ...s,
        dishes: ["a"],
        text: s.text.replaceAll("{f.", "{a."),
      })),
      evenings: [],
    };
    const check = checkDetail(only, detail, HOUSEHOLD_EQUIPMENT, index, []);
    const text = textOf({
      sessionDay: "sun",
      menu: only,
      keeping: [],
      steps: { kind: "detail", detail, plan: check.plan!, findings: check.findings },
      index,
      equipment: HOUSEHOLD_EQUIPMENT,
      cost: null,
    });
    expect(text).toContain("À vérifier : (a) Omelette aux poireaux : Ce repas express demande");
  });
});

describe("fiche sans repas batch cook", () => {
  const only: Menu = { dishes: [omeletteDish()] };
  const sheet = (menu: Menu = only): SheetInput => {
    const check = checkMenu(menu, {
      request: "",
      exclusions: [],
      month: 11,
      sessionDay: "sun",
      meals: menu.dishes.flatMap((dish) => dish.meals),
      index,
      seasonTable: SEASON_TABLE,
      equipment: HOUSEHOLD_EQUIPMENT,
    });
    return {
      sessionDay: "sun",
      menu,
      keeping: check.keeping,
      steps: { kind: "phases", plan: check.session!, reason: "essai" },
      index,
      equipment: HOUSEHOLD_EQUIPMENT,
      cost: { cost: menuCost(menu, index, []), pricedOn: "2026-11-16" },
    };
  };

  it("a le menu, les ingrédients, les recettes et le coût, sans rien sur une session", () => {
    const text = textOf(sheet());
    for (const expected of [
      "Fiche cuisine",
      "Menu",
      "Ingrédients",
      "Repas minute",
      "Coût estimé",
    ]) {
      expect(text).toContain(expected);
    }
    expect(text).toContain("Cuire l'omelette");
    expect(text).not.toMatch(/session|batch|durée calculée|Dans la semaine|Quand tout est fini/i);
    expect(text).not.toContain("jour même");
  });

  it("garde sa partie « Restes » pour un repas boosté, toujours sans session", () => {
    const boosted = withPortions(only, [{ ...only.dishes[0]!.meals[0], portions: 8 }]);
    const text = textOf(sheet(boosted));
    expect(text).toContain(
      "Restes\nDimanche, déjeuner — (a) Omelette aux poireaux. \nAu frigo, à finir au plus tard mardi.",
    );
    expect(text).not.toMatch(/session/i);
  });
});

describe("fiche avec un repas express", () => {
  const express: Menu = {
    dishes: [
      ...autumnMenu().dishes,
      soup(),
      { ...omeletteDish(), meals: [{ ...minuteMeal("sun", "lunch"), express: true }] },
    ],
  };

  it("le signale au menu et sur sa recette, et lui seul", () => {
    const text = textOf({ ...fallback, menu: express });
    expect(text).toContain("minute express : ");
    expect(text).toContain("(g) Omelette aux poireaux · express");
    expect(text).not.toContain("(f) Soupe express · express");
    expect(textOf(fallback)).not.toContain("express : ");
    expect(textOf(fallback)).not.toContain("· express");
  });
});
