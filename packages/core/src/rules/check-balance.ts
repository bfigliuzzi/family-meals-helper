import type { Category } from "../domain/ingredient.ts";
import type { Finding, RuleId } from "../domain/finding.ts";
import { dishLetter, dishPortions, followingMeals, mealLabel } from "../domain/menu.ts";
import type { Menu } from "../domain/menu.ts";
import { containsWords } from "../ingredients/index-lookup.ts";
import {
  AROMATICS,
  CURED_MEAT_DISHES_MAX,
  CURED_MEAT_MAX_G_PER_ADULT,
  FULL_BALANCE_MIN_MEALS,
  MEAT_MAX_G_PER_ADULT,
  PROTEIN_LABELS,
  PULSE_DISHES_MIN,
  RED_MEAT_DISHES_MAX,
  WHOLE_STARCH_DISHES_MIN,
  formatGrams,
} from "./balance-table.ts";
import type { CheckContext } from "./context.ts";
import { categoryOf, profileDish } from "./dish-profile.ts";
import type { DishProfile } from "./dish-profile.ts";

function warning(rule: RuleId, dish: number | null, message: string): Finding {
  return { level: "warning", rule, dish, ingredient: null, message };
}

function gramsIn(profile: DishProfile, categories: readonly Category[]): number {
  return categories.reduce((sum, category) => sum + (profile.grams.get(category) ?? 0), 0);
}

// Les grammes par adulte sur tout le menu : plat par plat, avec ses portions réelles, à chacun de ses repas
// (conception §6.3).
function gramsPerAdult(
  menu: Menu,
  profiles: readonly DishProfile[],
  categories: readonly Category[],
): number {
  return profiles.reduce(
    (sum, profile, i) =>
      sum +
      (gramsIn(profile, categories) / dishPortions(menu.dishes[i]!)) * menu.dishes[i]!.meals.length,
    0,
  );
}

// Les plafonds en nombre de plats se comptent en repas : un plat servi deux fois compte pour 2.
function mealCount(menu: Menu, dishes: readonly number[]): number {
  return dishes.reduce((count, dish) => count + menu.dishes[dish]!.meals.length, 0);
}

function hasAny(profile: DishProfile, categories: readonly Category[]): boolean {
  return categories.some((category) => profile.categories.has(category));
}

// Conception §5.1 : le code ne repère pas le plat demandé. Les constats qui pourraient pousser à retirer un
// plat (plafonds, même protéine) nomment les plats en cause et rappellent la priorité de la demande ; l'IA
// les reçoit une fois, comme toute règle souple.
export const KEEP_REQUESTED_DISH_FR =
  "Si la demande nomme un de ces plats, garde-le et ajuste les autres.";

function dishNames(menu: Menu, dishes: readonly number[]): string {
  return dishes.map((dish) => `${dishLetter(dish)} « ${menu.dishes[dish]!.name} »`).join(", ");
}

function capFinding(
  menu: Menu,
  rule: RuleId,
  message: string,
  contributors: readonly number[],
): Finding {
  return warning(
    rule,
    null,
    `${message} Plats concernés : ${dishNames(menu, contributors)}. ${KEEP_REQUESTED_DISH_FR}`,
  );
}

function checkVegetables(menu: Menu, ctx: CheckContext): Finding[] {
  const findings: Finding[] = [];
  for (const [i, dish] of menu.dishes.entries()) {
    const hasVegetable = dish.ingredients.some((ingredient) => {
      if (categoryOf(ingredient, ctx.index) !== "vegetable") return false;
      const ref = ctx.index.find(ingredient.name);
      const aromatic =
        ref === undefined
          ? AROMATICS.some((name) => containsWords(ingredient.name, name))
          : AROMATICS.includes(ref.name);
      return !aromatic;
    });
    if (!hasVegetable) {
      findings.push(
        warning(
          "vegetables",
          i,
          `aucun légume (${AROMATICS.join(", ")} ne comptent pas) : ajoute un légume dans le plat ou en accompagnement.`,
        ),
      );
    }
  }
  return findings;
}

function checkMeat(menu: Menu, profiles: readonly DishProfile[]): Finding[] {
  const findings: Finding[] = [];
  const categories: Category[] = ["red-meat", "pork"];
  const total = profiles.reduce((sum, profile) => sum + gramsIn(profile, categories), 0);
  const perAdult = gramsPerAdult(menu, profiles, categories);
  if (perAdult > MEAT_MAX_G_PER_ADULT) {
    const contributors = profiles.flatMap((profile, i) =>
      gramsIn(profile, categories) > 0 ? [i] : [],
    );
    findings.push(
      capFinding(
        menu,
        "meat",
        `Viande hors volaille : ${formatGrams(total)} g sur le menu, soit ${formatGrams(perAdult)} g par adulte ; au plus ${MEAT_MAX_G_PER_ADULT} g par adulte.`,
        contributors,
      ),
    );
  }
  const dishes = profiles.flatMap((profile, i) => (hasAny(profile, categories) ? [i] : []));
  const served = mealCount(menu, dishes);
  if (served > RED_MEAT_DISHES_MAX) {
    findings.push(
      capFinding(
        menu,
        "meat",
        `Viande rouge ou porc : ${served} plats ; au plus ${RED_MEAT_DISHES_MAX}.`,
        dishes,
      ),
    );
  }
  return findings;
}

function checkCuredMeat(menu: Menu, profiles: readonly DishProfile[]): Finding[] {
  const findings: Finding[] = [];
  const categories: Category[] = ["cured-meat"];
  const dishes = profiles.flatMap((profile, i) => (hasAny(profile, categories) ? [i] : []));
  const served = mealCount(menu, dishes);
  if (served > CURED_MEAT_DISHES_MAX) {
    findings.push(
      capFinding(
        menu,
        "cured-meat",
        `Charcuterie : ${served} plats ; au plus ${CURED_MEAT_DISHES_MAX}.`,
        dishes,
      ),
    );
  }
  const total = profiles.reduce((sum, profile) => sum + gramsIn(profile, categories), 0);
  const perAdult = gramsPerAdult(menu, profiles, categories);
  if (perAdult > CURED_MEAT_MAX_G_PER_ADULT) {
    const contributors = profiles.flatMap((profile, i) =>
      gramsIn(profile, categories) > 0 ? [i] : [],
    );
    findings.push(
      capFinding(
        menu,
        "cured-meat",
        `Charcuterie : ${formatGrams(total)} g sur le menu, soit ${formatGrams(perAdult)} g par adulte ; au plus ${CURED_MEAT_MAX_G_PER_ADULT} g par adulte.`,
        contributors,
      ),
    );
  }
  return findings;
}

// Jamais la même protéine principale à deux repas du menu qui se suivent, à un jour d'écart au plus. Le constat porte
// sur le second repas.
function checkSameProtein(
  menu: Menu,
  ctx: CheckContext,
  profiles: readonly DishProfile[],
): Finding[] {
  const findings: Finding[] = [];
  const served = menu.dishes.flatMap((dish, i) => dish.meals.map((meal) => ({ meal, dish: i })));
  const meals = served.map((entry) => entry.meal);
  for (const [before, after] of followingMeals(meals, ctx.sessionDay)) {
    const first = served[before]!.dish;
    const second = served[after]!.dish;
    // Un plat qui se suit lui-même : c'est `menu-shape` qui le refuse.
    if (first === second) continue;
    const protein = profiles[second]!.mainProtein;
    if (protein === null || protein !== profiles[first]!.mainProtein) continue;
    const named = (position: number): string =>
      `« ${menu.dishes[served[position]!.dish]!.name} » (${mealLabel(meals[position]!)})`;
    findings.push(
      warning(
        "same-protein",
        second,
        `deux repas qui se suivent avec la même protéine principale (${PROTEIN_LABELS[protein]}) : ${named(before)} et ${named(after)} ; change-en un. ${KEEP_REQUESTED_DISH_FR}`,
      ),
    );
  }
  return findings;
}

export function checkBalance(menu: Menu, ctx: CheckContext): Finding[] {
  const profiles = menu.dishes.map((dish) => profileDish(dish, ctx.index));
  const findings: Finding[] = [...checkVegetables(menu, ctx)];
  const withPulse = profiles.filter((profile) => profile.categories.has("pulse")).length;
  const fullBalance = ctx.meals.length >= FULL_BALANCE_MIN_MEALS;
  if (fullBalance && withPulse < PULSE_DISHES_MIN) {
    findings.push(
      warning(
        "pulses",
        null,
        `Aucun plat de légumes secs : mets-en dans au moins ${PULSE_DISHES_MIN} plat.`,
      ),
    );
  }
  findings.push(
    ...checkMeat(menu, profiles),
    ...checkCuredMeat(menu, profiles),
    ...checkSameProtein(menu, ctx, profiles),
  );
  const withWholeStarch = profiles.filter((profile) =>
    profile.categories.has("whole-starch"),
  ).length;
  if (fullBalance && withWholeStarch < WHOLE_STARCH_DISHES_MIN) {
    findings.push(
      warning(
        "whole-starch",
        null,
        `Aucun féculent complet : mets-en dans au moins ${WHOLE_STARCH_DISHES_MIN} plat.`,
      ),
    );
  }
  return findings;
}
