import { describe, expect, it } from "vitest";
import { batchMeal, dinnersAfter, minuteMeal } from "../domain/menu.ts";
import type { Meal, Menu } from "../domain/menu.ts";
import { HOUSEHOLD_EQUIPMENT } from "../equipment/household.ts";
import { REFERENTIAL } from "../ingredients/referential.ts";
import { SEASON_TABLE } from "../season/season-table.ts";
import { asReply, autumnMenu, omeletteDish } from "../rules/fixtures/menus.ts";
import { composeMenu } from "./compose.ts";
import type { ComposeInput } from "./compose.ts";
import type { Model, ModelReply } from "./model.ts";
import { buildSystemPrompt, buildUserPrompt } from "./prompt.ts";

const menu: Menu = { dishes: [...autumnMenu().dishes, omeletteDish()] };
const meals = menu.dishes.flatMap((dish) => dish.meals);

function fake(text: string): { model: Model; prompts: { system: string; user: string }[] } {
  const prompts: { system: string; user: string }[] = [];
  const reply: ModelReply = {
    text,
    stopReason: "end_turn",
    usage: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
  };
  return {
    prompts,
    model: {
      complete(prompt) {
        prompts.push(prompt);
        return Promise.resolve(reply);
      },
    },
  };
}

const input: ComposeInput = {
  request: "des plats de saison",
  exclusions: [],
  month: 11,
  sessionDay: "sun",
  maxAttempts: 1,
  pinned: [],
  history: [],
};

const compose = (grid: readonly Meal[], model: Model) =>
  composeMenu(
    { ...input, meals: grid },
    { model, refs: REFERENTIAL, seasonTable: SEASON_TABLE, equipment: HOUSEHOLD_EQUIPMENT },
  );

describe("composition avec des repas minute", () => {
  it("accepte 10 repas, dont 5 en batch cook, avant tout appel", async () => {
    const lunches = (["mon", "tue", "wed", "thu"] as const).map((day) => minuteMeal(day, "lunch"));
    const { model, prompts } = fake(asReply(menu));
    await compose([...meals, ...lunches], model);
    expect(prompts).toHaveLength(1);
  });

  it("accepte une grille sans repas batch cook", async () => {
    const { model, prompts } = fake(asReply({ dishes: [omeletteDish()] }));
    const result = await compose([minuteMeal("sun", "lunch")], model);
    expect(result.stop).toBe("valid");
    expect(prompts).toHaveLength(1);
  });

  it.each([
    [
      "de 11 repas",
      [
        ...meals,
        ...(["mon", "tue", "wed", "thu", "fri"] as const).map((day) => minuteMeal(day, "lunch")),
      ],
    ],
    ["de 6 repas batch cook", [...dinnersAfter("sun", 5), batchMeal("mon", "lunch")]],
    ["vide", []],
    ["avec un repas minute hors de la période", [batchMeal("mon"), minuteMeal("sat")]],
  ])("refuse avant tout appel une grille %s", async (_, grid) => {
    const { model, prompts } = fake(asReply(menu));
    await expect(compose(grid, model)).rejects.toThrow("de 1 à 10 repas");
    expect(prompts).toHaveLength(0);
  });
});

describe("prompts avec des repas minute", () => {
  const base = {
    request: "des plats de saison",
    exclusions: [],
    month: 11 as const,
    sessionDay: "sun" as const,
    meals,
    inSeason: [],
  };

  it("dit le mode de chaque repas minute, et ne compte les jours écoulés que pour le batch cook", () => {
    const user = buildUserPrompt(base);
    expect(user).toContain("déjeuner de dimanche (sun, lunch, repas minute) : 4 portions");
    expect(user).toContain("dîner de lundi (mon, dinner) : 4 portions ;");
    expect(user).toContain("Jours écoulés à chaque repas : dîner de lundi 1,");
  });

  it("sans repas batch cook, dit qu'il n'y a pas de session et ne compte aucun jour écoulé", () => {
    const user = buildUserPrompt({ ...base, meals: [minuteMeal("sun", "lunch")] });
    expect(user).toContain("Pas de session de cuisine");
    expect(user).not.toContain("Session de cuisine :");
    expect(user).not.toContain("Jours écoulés");
  });

  it("signale à la révision qu'un mode a changé", () => {
    const revision = { initialRequest: "x", current: menu, conversation: [] };
    const changed = meals.map((meal) =>
      meal.day === "mon" ? minuteMeal(meal.day, meal.time) : meal,
    );
    const note = "Le mode de certains repas a changé : réécris leur plat pour ce mode.";
    expect(buildUserPrompt({ ...base, revision })).not.toContain(note);
    expect(buildUserPrompt({ ...base, meals: changed, revision })).toContain(note);
  });

  it("explique à l'IA ce qu'est un repas minute", () => {
    const system = buildSystemPrompt(REFERENTIAL, HOUSEHOLD_EQUIPMENT);
    expect(system).toContain("Un repas minute est cuisiné juste avant de manger");
    expect(system).toContain("au plus un appareil d'appoint par repas minute");
  });
});
