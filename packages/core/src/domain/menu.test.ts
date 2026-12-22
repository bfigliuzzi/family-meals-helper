import { describe, expect, it } from "vitest";
import { CATEGORIES, CATEGORY_LABELS, FORMS, FORM_LABELS } from "./ingredient.ts";
import {
  DAYS,
  DAY_LABELS,
  MenuSchema,
  daysAfterSession,
  batchMeal,
  dinnersAfter,
  keepMealsInPeriod,
  mealLabel,
  periodMeals,
  sortMeals,
} from "./menu.ts";

const validMenu = {
  dishes: [
    {
      name: "Bœuf bourguignon",
      meals: [batchMeal("mon")],
      ingredients: [
        {
          name: "bœuf à braiser",
          qty: 800,
          unit: "g",
          form: "fresh",
          category: null,
          sameDay: false,
        },
        {
          name: "romanesco",
          qty: 1,
          unit: "piece",
          form: "fresh",
          category: "vegetable",
          sameDay: true,
        },
      ],
      phases: [
        {
          id: "a1",
          description: "Faire revenir les oignons",
          minutes: 15,
          appliance: "induction",
          attended: true,
          after: [],
        },
        {
          id: "a2",
          description: "Mijoter",
          minutes: 120,
          appliance: "oven",
          attended: false,
          after: ["a1"],
        },
      ],
    },
  ],
};

describe("MenuSchema", () => {
  it("accepte un menu valide, avec une catégorie nulle", () => {
    expect(MenuSchema.safeParse(validMenu).success).toBe(true);
  });

  it("accepte les sept jours, les deux moments et les deux modes", () => {
    for (const day of ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]) {
      const menu = structuredClone(validMenu);
      menu.dishes[0]!.meals = [{ day, time: "lunch", mode: "minute", portions: 6 } as never];
      expect(MenuSchema.safeParse(menu).success, day).toBe(true);
    }
  });

  it.each([
    ["un jour", { day: "xyz" }],
    ["un moment", { time: "brunch" }],
    ["un mode", { mode: "frais" }],
    ["un nombre de portions", { portions: 0 }],
  ])("refuse %s hors liste", (_, over) => {
    const menu = structuredClone(validMenu);
    menu.dishes[0]!.meals = [{ ...batchMeal("mon"), ...over } as never];
    expect(MenuSchema.safeParse(menu).success).toBe(false);
  });

  it("refuse une unité inconnue", () => {
    const menu = structuredClone(validMenu);
    menu.dishes[0]!.ingredients[0]!.unit = "kg";
    expect(MenuSchema.safeParse(menu).success).toBe(false);
  });

  it("accepte un plat avec des phases", () => {
    const parsed = MenuSchema.safeParse(validMenu);
    expect(parsed.success && parsed.data.dishes[0]?.phases).toHaveLength(2);
  });

  it("refuse un appareil hors de la liste", () => {
    const menu = structuredClone(validMenu);
    menu.dishes[0]!.phases[0]!.appliance = "microwave";
    expect(MenuSchema.safeParse(menu).success).toBe(false);
  });

  it("refuse un plat sans phases", () => {
    const dish: Partial<(typeof validMenu.dishes)[number]> = structuredClone(validMenu.dishes[0]!);
    delete dish.phases;
    expect(MenuSchema.safeParse({ dishes: [dish] }).success).toBe(false);
  });

  it("accepte une durée décimale : la borne est dans le contrôle métier", () => {
    const menu = structuredClone(validMenu);
    menu.dishes[0]!.phases[0]!.minutes = 2.5;
    expect(MenuSchema.safeParse(menu).success).toBe(true);
  });

  it("refuse une catégorie hors liste", () => {
    const menu = structuredClone(validMenu);
    menu.dishes[0]!.ingredients[1]!.category = "legume";
    expect(MenuSchema.safeParse(menu).success).toBe(false);
  });
});

describe("libellés", () => {
  it("couvrent toutes les valeurs", () => {
    for (const category of CATEGORIES) expect(CATEGORY_LABELS[category]).toBeTruthy();
    for (const form of FORMS) expect(FORM_LABELS[form]).toBeTruthy();
    for (const day of DAYS) expect(DAY_LABELS[day]).toBeTruthy();
  });
});

describe("daysAfterSession", () => {
  it.each([
    ["sun", "mon", 1],
    ["sun", "fri", 5],
    ["fri", "mon", 3],
    ["sat", "mon", 2],
    ["mon", "mon", 0],
    ["wed", "wed", 0],
    ["wed", "sun", 4],
    ["wed", "mon", 5],
    ["sat", "thu", 5],
  ] as const)("session %s, repas %s : %i jour(s)", (session, day, days) => {
    expect(daysAfterSession(session, day)).toBe(days);
  });
});

describe("la période", () => {
  const short = (meals: readonly { day: string; time: string }[]) =>
    meals.map((meal) => `${meal.day} ${meal.time}`);

  it("va du déjeuner du premier jour au dîner du cinquième jour suivant", () => {
    const meals = short(periodMeals("fri"));
    expect(meals).toHaveLength(12);
    expect(meals.slice(0, 4)).toEqual(["fri lunch", "fri dinner", "sat lunch", "sat dinner"]);
    expect(meals.at(-1)).toBe("wed dinner");
  });

  it("donne les dîners à partir du lendemain de la session", () => {
    expect(short(dinnersAfter("sun", 5))).toEqual([
      "mon dinner",
      "tue dinner",
      "wed dinner",
      "thu dinner",
      "fri dinner",
    ]);
    expect(short(dinnersAfter("thu", 2))).toEqual(["fri dinner", "sat dinner"]);
    expect(dinnersAfter("thu", 1)[0]).toEqual(batchMeal("fri"));
  });

  it("range les repas dans l'ordre de la période", () => {
    const meals = [batchMeal("mon"), batchMeal("sat"), batchMeal("sat", "lunch")];
    expect(short(sortMeals(meals, "fri"))).toEqual(["sat lunch", "sat dinner", "mon dinner"]);
  });

  it("garde les repas encore dans la période, sans le déjeuner du premier jour", () => {
    const meals = [batchMeal("mon"), batchMeal("tue", "lunch"), batchMeal("fri")];
    // Premier jour mardi : lundi est le septième jour, et le déjeuner de mardi n'est pas possible en batch cook.
    expect(short(keepMealsInPeriod(meals, "tue"))).toEqual(["fri dinner"]);
    expect(short(keepMealsInPeriod(meals, "mon"))).toEqual([
      "mon dinner",
      "tue lunch",
      "fri dinner",
    ]);
  });

  it("nomme un repas par son moment et son jour", () => {
    expect(mealLabel(batchMeal("mon", "lunch"))).toBe("déjeuner de lundi");
    expect(mealLabel(batchMeal("sun"))).toBe("dîner de dimanche");
  });
});
