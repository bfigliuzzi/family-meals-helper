import { buildSystemPrompt, buildUserPrompt } from "../ai/prompt.ts";
import { mealsToCompose } from "../ai/compose.ts";
import type { ComposeInput } from "../ai/compose.ts";
import { HOUSEHOLD_EQUIPMENT } from "../equipment/household.ts";
import { REFERENTIAL } from "../ingredients/referential.ts";
import { inSeasonNames } from "../season/check-season.ts";
import { SEASON_TABLE } from "../season/season-table.ts";

// Ce que `compose --dry-run` et `batch --dry-run` affichent des prompts de composition : sans réseau ni clé.
export function composeDryRunLines(input: ComposeInput): string[] {
  const system = buildSystemPrompt(REFERENTIAL, HOUSEHOLD_EQUIPMENT);
  const user = buildUserPrompt({
    request: input.request,
    exclusions: input.exclusions,
    month: input.month,
    sessionDay: input.sessionDay,
    meals: mealsToCompose(input),
    inSeason: inSeasonNames(input.month, REFERENTIAL, SEASON_TABLE),
    ...(input.budget === undefined ? {} : { budget: input.budget }),
  });
  return [
    "=== Prompt système ===",
    system,
    "",
    "=== Prompt utilisateur (essai 1) ===",
    user,
    "",
    `Taille : système ${system.length} caractères, utilisateur ${user.length} caractères. Aucun appel effectué.`,
    "",
  ];
}
