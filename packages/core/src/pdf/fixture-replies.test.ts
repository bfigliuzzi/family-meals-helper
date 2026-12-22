import { describe, expect, it } from "vitest";
import { parseJsonReply, parseMenuReply } from "../ai/menu-reply.ts";
import { DetailSchema } from "../domain/detail.ts";
import { dinnersAfter, minuteMeal, sortMeals } from "../domain/menu.ts";
import { HOUSEHOLD_EQUIPMENT } from "../equipment/household.ts";
import { buildIngredientIndex } from "../ingredients/index-lookup.ts";
import { REFERENTIAL } from "../ingredients/referential.ts";
import { checkMenu } from "../rules/check-menu.ts";
import { checkDetail } from "../scheduling/check-detail.ts";
import { SEASON_TABLE } from "../season/season-table.ts";
import { fixtureReplies } from "./fixture.ts";

describe("réponses de la version d'essai", () => {
  // La grille de départ du build d'essai (`platform/services.ts`).
  const meals = sortMeals([...dinnersAfter("sun", 5), minuteMeal("sun", "lunch")], "sun");

  it("donnent un menu avec un repas minute et son détail, sans constat", () => {
    const replies = fixtureReplies();
    const parsed = parseMenuReply(replies.menu, meals);
    if (!parsed.ok) throw new Error(parsed.error);
    const index = buildIngredientIndex(REFERENTIAL);
    const check = checkMenu(parsed.menu, {
      request: "",
      exclusions: [],
      month: 11,
      sessionDay: "sun",
      meals,
      index,
      seasonTable: SEASON_TABLE,
      equipment: HOUSEHOLD_EQUIPMENT,
    });
    expect(check.findings).toEqual([]);
    expect(parsed.menu.dishes.filter((dish) => dish.meals[0].mode === "minute")).toHaveLength(1);
    const detail = parseJsonReply(replies.detail, DetailSchema);
    if (!detail.ok) throw new Error(detail.error);
    expect(checkDetail(parsed.menu, detail.value, HOUSEHOLD_EQUIPMENT, index, []).findings).toEqual(
      [],
    );
  });
});
