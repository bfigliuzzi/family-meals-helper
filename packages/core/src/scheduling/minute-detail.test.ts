import { describe, expect, it } from "vitest";
import { buildDetailSystemPrompt, buildDetailUserPrompt } from "../ai/detail-prompt.ts";
import type { Detail, DetailStep } from "../domain/detail.ts";
import type { Menu } from "../domain/menu.ts";
import { HOUSEHOLD_EQUIPMENT } from "../equipment/household.ts";
import { buildIngredientIndex } from "../ingredients/index-lookup.ts";
import { REFERENTIAL } from "../ingredients/referential.ts";
import { autumnDetail, omeletteSteps } from "../rules/fixtures/detail.ts";
import { autumnMenu, omeletteDish } from "../rules/fixtures/menus.ts";
import { checkDetail, isAdmissible } from "./check-detail.ts";

const index = buildIngredientIndex(REFERENTIAL);
const menu: Menu = { dishes: [...autumnMenu().dishes, omeletteDish()] };

function detailWith(steps: DetailStep[]): Detail {
  const session = autumnDetail();
  return { steps: [...session.steps, ...steps], evenings: session.evenings };
}

const check = (detail: Detail, exclusions: string[] = []) =>
  checkDetail(menu, detail, HOUSEHOLD_EQUIPMENT, index, exclusions);

const messages = (detail: Detail, exclusions: string[] = []): string[] =>
  check(detail, exclusions).findings.map((finding) => `${finding.level} ${finding.rule}`);

// La recette de l'omelette avec son premier pas modifié.
function firstStep(change: Partial<DetailStep>): DetailStep[] {
  const [first, ...rest] = omeletteSteps();
  return [{ ...first!, ...change }, ...rest];
}

describe("contrôle du détail avec un repas minute", () => {
  it("accepte une recette qui cite des ingrédients du jour même, sans ligne « Dans la semaine »", () => {
    const result = check(detailWith(omeletteSteps()));
    expect(result.findings).toEqual([]);
    expect(isAdmissible(result)).toBe(true);
    expect(result.plan!.minutes).toBe(
      checkDetail(autumnMenu(), autumnDetail(), HOUSEHOLD_EQUIPMENT, index, []).plan!.minutes,
    );
  });

  it("ne borne pas le nombre d'étapes d'une recette, ni leur durée dans les 3 h", () => {
    const many = Array.from({ length: 80 }, (_, i): DetailStep => ({
      ...omeletteSteps()[0]!,
      id: `m${i}`,
      text: "Préparer {f.1}, {f.2} et {f.3}",
      minutes: 10,
      after: i === 0 ? [] : [`m${i - 1}`],
    }));
    expect(messages(detailWith(many))).toEqual([]);
  });

  it("demande des étapes pour chaque repas minute", () => {
    expect(messages(detailWith([]))).toContain("error phases");
  });

  it("applique les contrôles d'ingrédients, d'exclusions et d'appareils à la recette", () => {
    expect(messages(detailWith(firstStep({ text: "Émincer le tout" })))).toEqual([
      "warning detail",
      "warning detail",
    ]);
    expect(
      messages(detailWith(firstStep({ text: "Émincer {f.1}, {f.2}, sans beurre" })), ["beurre"]),
    ).toEqual(["error exclusion"]);
    expect(
      messages(
        detailWith([
          ...firstStep({ appliance: "airfryer" }),
          { ...omeletteSteps()[2]!, id: "o9", appliance: "cookeo", after: [] },
        ]),
      ),
    ).toEqual(["error extra-appliance"]);
  });

  it("refuse une étape commune à la session et à un repas minute", () => {
    expect(messages(detailWith(firstStep({ dishes: ["f", "a"] })))).toContain("error detail");
  });
});

describe("prompts du détail avec un repas minute", () => {
  it("demande sa recette complète et marque le plat", () => {
    expect(buildDetailSystemPrompt(HOUSEHOLD_EQUIPMENT)).toContain("autant d'étapes qu'il en faut");
    const user = buildDetailUserPrompt({
      menu,
      sessionDay: "sun",
      composedMinutes: 150,
      exclusions: [],
    });
    expect(user).toContain("f. Omelette aux poireaux (déjeuner de dimanche, repas minute)");
    expect(user).toContain("recette, étapes prévues : f1 Émincer");
  });
});
