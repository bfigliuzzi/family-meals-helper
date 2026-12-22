import { isBlankWhenPrinted } from "../ai/printable.ts";
import type { Finding } from "../domain/finding.ts";
import type { Category } from "../domain/ingredient.ts";
import {
  MAX_BATCH_MEALS,
  MAX_MEALS_PER_DISH,
  followingMeals,
  isMinuteDish,
  mealKey,
  mealLabel,
  sortMeals,
} from "../domain/menu.ts";
import type { Day, Dish, Meal, Menu } from "../domain/menu.ts";
import { lightNormalize } from "../ingredients/normalize.ts";
import type { CheckContext } from "./context.ts";
import { MAX_SESSION_PHASES } from "../scheduling/plan-session.ts";
import { categoryOf } from "./dish-profile.ts";

const NUMBER_WORDS: Record<string, number> = { un: 1, deux: 2, trois: 3, quatre: 4, cinq: 5 };

// « 4 dîners », « 5 soirs », « quatre repas » : de 1 à 5, sinon 5 (conception §3.1).
// Plusieurs mentions « dîner(s) » : la plus grande (un sous-total ne dépasse jamais le total) ;
// sinon une seule mention « soir(s) » ou « repas » ; sinon 5.
export function expectedDinners(request: string): number {
  const pattern = /\b(\d+|un|deux|trois|quatre|cinq) (diners?|soirs?|repas)\b/g;
  const matches = [...lightNormalize(request).matchAll(pattern)];
  const valueOf = (match: RegExpMatchArray): number => {
    const word = match[1] ?? "";
    return NUMBER_WORDS[word] ?? Number(word);
  };
  const dinners = matches.filter((match) => (match[2] ?? "").startsWith("diner"));
  let count: number | undefined;
  if (dinners.length > 0) count = Math.max(...dinners.map(valueOf));
  else if (matches.length === 1 && matches[0] !== undefined) count = valueOf(matches[0]);
  return count !== undefined && count >= 1 && count <= 5 ? count : 5;
}

// Catégories dont les plafonds et les quantités se calculent en grammes (conception §6.3, §6.6).
const GRAMS_ONLY_CATEGORIES: readonly Category[] = [
  "red-meat",
  "pork",
  "cured-meat",
  "poultry",
  "fish",
  "oily-fish",
  "seafood",
];

function error(dish: number | null, ingredient: string | null, message: string): Finding {
  return { level: "error", rule: "menu-shape", dish, ingredient, message };
}

const MODE_TEXTS = { batch: "en batch cook", minute: "en repas minute" } as const;

// Les bornes qui portent sur le menu entier. `checkSession` borne déjà les phases de la session ; ici, celles du menu
// quand des repas minute s'y ajoutent.
function sizeFindings(menu: Menu): Finding[] {
  const findings: Finding[] = [];
  const batch = menu.dishes.filter((dish) => !isMinuteDish(dish));
  if (batch.length > MAX_BATCH_MEALS) {
    findings.push(
      error(
        null,
        null,
        `Le menu a ${batch.length} plats en batch cook ; ${MAX_BATCH_MEALS} au plus.`,
      ),
    );
  }
  const count = (dishes: Menu["dishes"]): number =>
    dishes.reduce((total, dish) => total + dish.phases.length, 0);
  const all = count(menu.dishes);
  if (all > MAX_SESSION_PHASES && count(batch) <= MAX_SESSION_PHASES) {
    findings.push(
      error(
        null,
        null,
        `Le menu a ${all} phases ; ${MAX_SESSION_PHASES} au plus. Donne seulement les grandes phases de chaque plat.`,
      ),
    );
  }
  return findings;
}

// Les repas d'un plat : un seul pour un repas minute ; sinon 2 au plus, qui ne se suivent pas dans le menu.
// `following` : les paires de repas de la grille qui se suivent.
function servingFindings(
  dish: Dish,
  index: number,
  following: readonly (readonly Meal[])[],
  firstDay: Day,
): Finding[] {
  if (dish.meals.length === 1) return [];
  if (dish.meals.some((meal) => meal.mode === "minute")) {
    return [error(index, null, "Un repas minute a toujours son propre plat.")];
  }
  if (dish.meals.length > MAX_MEALS_PER_DISH) {
    return [
      error(
        index,
        null,
        `Un plat sert à ${MAX_MEALS_PER_DISH} repas au plus ; celui-ci en a ${dish.meals.length}.`,
      ),
    ];
  }
  const served = new Set(dish.meals.map(mealKey));
  return following
    .filter((pair) => pair.every((meal) => served.has(mealKey(meal))))
    .map((pair) =>
      error(
        index,
        null,
        `Le plat est servi à deux repas qui se suivent (${sortMeals(pair, firstDay).map(mealLabel).join(" et ")}) : sépare-les par un autre plat.`,
      ),
    );
}

export function checkMenuShape(menu: Menu, ctx: CheckContext): Finding[] {
  const findings: Finding[] = [];
  if (menu.dishes.length === 0) {
    findings.push(error(null, null, "Le menu ne contient aucun plat."));
    return findings;
  }
  // Le menu couvre exactement la grille : chaque repas coché a un plat, et aucun autre repas n'en a.
  const wanted = sortMeals(ctx.meals, ctx.sessionDay);
  const grid = new Map(wanted.map((meal) => [mealKey(meal), meal]));
  findings.push(...sizeFindings(menu));
  const covered = new Set<string>();
  const following = followingMeals(wanted, ctx.sessionDay).map((pair) =>
    pair.map((position) => wanted[position]!),
  );
  for (const [index, dish] of menu.dishes.entries()) {
    findings.push(...servingFindings(dish, index, following, ctx.sessionDay));
    const own = new Set<string>();
    for (const meal of dish.meals) {
      const key = mealKey(meal);
      const asked = grid.get(key);
      if (asked === undefined) {
        findings.push(error(index, null, `Le ${mealLabel(meal)} n'est pas un repas à couvrir.`));
      } else if (own.has(key)) {
        findings.push(error(index, null, `Le ${mealLabel(meal)} est donné deux fois.`));
      } else if (covered.has(key)) {
        findings.push(error(index, null, `Le ${mealLabel(meal)} est déjà pris par un autre plat.`));
      } else if (asked.mode !== meal.mode) {
        // La grille a changé depuis la composition : le plat n'a pas été écrit pour ce mode.
        findings.push(
          error(
            index,
            null,
            `Le ${mealLabel(meal)} est à cuisiner ${MODE_TEXTS[asked.mode]}, pas ${MODE_TEXTS[meal.mode]}.`,
          ),
        );
      }
      own.add(key);
      covered.add(key);
    }
    if (isBlankWhenPrinted(dish.name)) findings.push(error(index, null, "Le plat n'a pas de nom."));
    if (dish.ingredients.length === 0) {
      findings.push(error(index, null, "Le plat n'a aucun ingrédient."));
    }
    for (const ingredient of dish.ingredients) {
      if (isBlankWhenPrinted(ingredient.name)) {
        findings.push(error(index, null, "Un ingrédient n'a pas de nom."));
      }
      if (!(ingredient.qty > 0)) {
        findings.push(
          error(
            index,
            ingredient.name,
            `La quantité de « ${ingredient.name} » doit être strictement positive.`,
          ),
        );
      }
      // Sans grammes, les plafonds ne se calculent pas : un poids inconnu ne vaut pas « pas de dépassement ».
      const category = categoryOf(ingredient, ctx.index);
      if (
        !isBlankWhenPrinted(ingredient.name) &&
        ingredient.unit !== "g" &&
        category !== null &&
        GRAMS_ONLY_CATEGORIES.includes(category)
      ) {
        findings.push(
          error(
            index,
            ingredient.name,
            `Donne « ${ingredient.name} » en g : les plafonds de viande et les quantités se calculent en grammes.`,
          ),
        );
      }
    }
  }
  for (const meal of wanted) {
    if (!covered.has(mealKey(meal))) {
      findings.push(error(null, null, `Aucun plat pour le ${mealLabel(meal)}, qui est à couvrir.`));
    }
  }
  return findings;
}
