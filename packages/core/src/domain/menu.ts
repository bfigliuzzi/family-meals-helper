import { z } from "zod";
import { CATEGORIES, FORMS } from "./ingredient.ts";

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Day = (typeof DAYS)[number];
export const MEAL_TIMES = ["lunch", "dinner"] as const;
export type MealTime = (typeof MEAL_TIMES)[number];
export const COOKING_MODES = ["batch", "minute"] as const;
export type CookingMode = (typeof COOKING_MODES)[number];
// Portions adultes d'un repas quand l'utilisateur ne l'a pas boosté.
export const DEFAULT_PORTIONS = 4;
// Les portions que l'utilisateur peut donner à un repas : 4, ou davantage pour avoir des restes.
export const PORTION_CHOICES: readonly number[] = [DEFAULT_PORTIONS, 6, 8, 10, 12];
export const UNITS = ["g", "ml", "piece"] as const;
export type Unit = (typeof UNITS)[number];

// Pas de .min()/.max()/.regex() ici : la sortie structurée de l'API ne les accepte pas tous.
// Les bornes métier sont dans la règle menu-shape.
export const MenuIngredientSchema = z.object({
  name: z.string(),
  qty: z.number(),
  unit: z.enum(UNITS),
  form: z.enum(FORMS),
  category: z.enum(CATEGORIES).nullable(),
  sameDay: z.boolean(),
});
export type MenuIngredient = z.infer<typeof MenuIngredientSchema>;

// `none` = travail à la main ou attente (découpe, marinade, repos).
export const APPLIANCES = [
  "none",
  "oven",
  "induction",
  "thermomix",
  "kenwood",
  "cookeo",
  "steamer",
  "airfryer",
] as const;
export type ApplianceId = (typeof APPLIANCES)[number];

// Les durées (entier de 1 à 600) sont validées par le contrôle métier (scheduling/check-session.ts),
// pour renvoyer à l'IA un constat `phases` lisible plutôt qu'une réponse illisible.
export const PhaseSchema = z.object({
  id: z.string(),
  description: z.string(),
  minutes: z.number(),
  appliance: z.enum(APPLIANCES),
  attended: z.boolean(),
  after: z.array(z.string()),
});
export type Phase = z.infer<typeof PhaseSchema>;

// Un repas que le plat couvre. L'IA dit seulement lequel (jour et moment) ; le mode et les portions sont le choix de
// l'utilisateur.
export const MealSchema = z.object({
  day: z.enum(DAYS),
  time: z.enum(MEAL_TIMES),
  mode: z.enum(COOKING_MODES),
  portions: z.number().refine((portions) => Number.isInteger(portions) && portions > 0, {
    error: "Le nombre de portions d'un repas est illisible.",
  }),
  // Repas minute vite fait et vite servi. Absent sinon, et toujours absent d'un repas batch cook.
  express: z.literal(true).optional(),
});
export type Meal = z.infer<typeof MealSchema>;

// Les limites d'un repas express : le travail à la main, et le temps avant de manger, cuisson comprise.
export const EXPRESS_MAX_ATTENDED_MINUTES = 15;
export const EXPRESS_MAX_MINUTES = 30;

export function isExpressMeal(meal: Meal): boolean {
  return meal.mode === "minute" && meal.express === true;
}

// Le repas avec ou sans l'option express. Sans elle, le champ disparaît.
export function withExpress(meal: Meal, express: boolean): Meal {
  const plain: Meal = { ...meal };
  delete plain.express;
  return express && meal.mode === "minute" ? { ...plain, express: true } : plain;
}

// « · express » derrière le nom d'un plat express ; rien sinon.
export function expressNote(dish: Dish): string {
  return isExpressMeal(dish.meals[0]) ? " · express" : "";
}

// Un repas en batch cook à 4 portions : le mode par défaut, et le seul que la CLI compose.
export function batchMeal(day: Day, time: MealTime = "dinner"): Meal {
  return { day, time, mode: "batch", portions: DEFAULT_PORTIONS };
}

// Un repas cuisiné juste avant de manger, à 4 portions.
export function minuteMeal(day: Day, time: MealTime = "dinner"): Meal {
  return { day, time, mode: "minute", portions: DEFAULT_PORTIONS };
}

export const DishSchema = z.object({
  name: z.string(),
  // Au moins un repas : un tuple, pour que `meals[0]` existe aussi pour le typage.
  meals: z.tuple([MealSchema], MealSchema),
  ingredients: z.array(MenuIngredientSchema),
  phases: z.array(PhaseSchema),
});
export type Dish = z.infer<typeof DishSchema>;

// Vrai pour le plat d'un repas minute : il se cuisine juste avant de manger, hors de la session, et n'a que ce repas.
export function isMinuteDish(dish: Dish): boolean {
  return dish.meals[0].mode === "minute";
}

export const MenuSchema = z.object({ dishes: z.array(DishSchema) });
export type Menu = z.infer<typeof MenuSchema>;

// Vrai dès qu'un plat est en batch cook : le menu a alors une session de cuisine, le premier jour. Sinon le premier
// jour fixe seulement la période, et rien ne parle de session.
export function hasSession(menu: Menu): boolean {
  return menu.dishes.some((dish) => !isMinuteDish(dish));
}

export const DAY_LABELS: Record<Day, string> = {
  mon: "lundi",
  tue: "mardi",
  wed: "mercredi",
  thu: "jeudi",
  fri: "vendredi",
  sat: "samedi",
  sun: "dimanche",
};

export const MEAL_TIME_LABELS: Record<MealTime, string> = { lunch: "déjeuner", dinner: "dîner" };

// Dans les places étroites : la colonne « Repas » de la fiche, la bande d'un jour à l'écran.
export const MEAL_TIME_SHORT_LABELS: Record<MealTime, string> = { lunch: "déj.", dinner: "dîner" };

export function mealLabel(meal: { day: Day; time: MealTime }): string {
  return `${MEAL_TIME_LABELS[meal.time]} de ${DAY_LABELS[meal.day]}`;
}

// La période couvre le premier jour et les cinq suivants (J à J+5). Le premier jour est aussi le jour de session dès
// qu'un repas est en batch cook.
export const PERIOD_DAYS = 6;
// Le plus de repas d'un menu.
export const MAX_MEALS = 10;
// Le plus de plats batch cook d'un menu. Au-delà de ce nombre de repas batch cook, des plats en servent deux.
export const MAX_BATCH_MEALS = 5;
// Le plus de repas qu'un plat batch cook peut servir.
export const MAX_MEALS_PER_DISH = 2;

// Un jour et un moment : ce qui désigne un repas.
export interface MealSlot {
  day: Day;
  time: MealTime;
}

export function mealKey(meal: MealSlot): string {
  return `${meal.day}-${meal.time}`;
}

// Jours écoulés depuis la session, de 0 à 6 : session le dimanche, lundi 1 … samedi 6.
export function daysAfterSession(session: Day, day: Day): number {
  return (DAYS.indexOf(day) - DAYS.indexOf(session) + DAYS.length) % DAYS.length;
}

// Le jour qui tombe `count` jours après `day`, sur la semaine.
export function dayAfter(day: Day, count: number): Day {
  return DAYS[(DAYS.indexOf(day) + count) % DAYS.length]!;
}

// Tous les repas de la période, dans l'ordre.
export function periodMeals(firstDay: Day): MealSlot[] {
  const start = DAYS.indexOf(firstDay);
  return Array.from(
    { length: PERIOD_DAYS },
    (_, offset) => DAYS[(start + offset) % DAYS.length]!,
  ).flatMap((day) => MEAL_TIMES.map((time) => ({ day, time })));
}

export function isInPeriod(firstDay: Day, meal: MealSlot): boolean {
  return daysAfterSession(firstDay, meal.day) < PERIOD_DAYS;
}

// Vrai si ce repas peut être demandé en batch cook : dans la période, et pas le déjeuner du premier jour (le plat ne
// serait pas encore cuisiné).
export function canBatchCook(firstDay: Day, meal: MealSlot): boolean {
  return isInPeriod(firstDay, meal) && !(meal.day === firstDay && meal.time === "lunch");
}

// Dans l'ordre chronologique à partir du premier jour.
export function sortMeals<T extends MealSlot>(meals: readonly T[], firstDay: Day): T[] {
  const rank = (meal: MealSlot): number =>
    daysAfterSession(firstDay, meal.day) * MEAL_TIMES.length + MEAL_TIMES.indexOf(meal.time);
  return [...meals].sort((a, b) => rank(a) - rank(b));
}

// Les repas d'un plat dans l'ordre, à partir du premier jour : l'ordre où le plat les porte est celui de l'IA.
export function orderedMeals(dish: Dish, firstDay: Day): [Meal, ...Meal[]] {
  return sortMeals(dish.meals, firstDay) as [Meal, ...Meal[]];
}

// « dîner de lundi et dîner de jeudi » : les repas d'un plat, dans l'ordre.
export function dishMealsLabel(dish: Dish, firstDay: Day): string {
  return orderedMeals(dish, firstDay).map(mealLabel).join(" et ");
}

// Les paires de repas qui se suivent dans le menu, à un jour d'écart au plus : les indices des deux repas dans
// `meals`, le premier en date d'abord.
export function followingMeals(meals: readonly MealSlot[], firstDay: Day): [number, number][] {
  const ordered = sortMeals(
    meals.map(({ day, time }, index) => ({ day, time, index })),
    firstDay,
  );
  return ordered.slice(1).flatMap((second, position): [number, number][] => {
    const first = ordered[position]!;
    const gap = daysAfterSession(firstDay, second.day) - daysAfterSession(firstDay, first.day);
    return gap <= 1 ? [[first.index, second.index]] : [];
  });
}

// Les repas qui restent cochés quand le premier jour change : ceux de la période. Un repas batch cook devenu le
// déjeuner du premier jour passe en minute, avec ses portions.
export function keepMealsInPeriod(meals: readonly Meal[], firstDay: Day): Meal[] {
  return sortMeals(
    meals
      .filter((meal) => isInPeriod(firstDay, meal))
      .map((meal): Meal =>
        meal.mode === "batch" && !canBatchCook(firstDay, meal) ? { ...meal, mode: "minute" } : meal,
      ),
    firstDay,
  );
}

// Les `count` dîners qui suivent la session : la grille de départ de l'app (5, à partir du dimanche) et les repas que
// compose la CLI.
export function dinnersAfter(firstDay: Day, count: number): Meal[] {
  return periodMeals(firstDay)
    .filter((meal) => meal.time === "dinner" && meal.day !== firstDay)
    .slice(0, count)
    .map((meal) => batchMeal(meal.day));
}

// Les plats sont désignés par une lettre : a, b, c…
export function dishLetter(index: number): string {
  return String.fromCharCode(97 + index);
}

// Les portions adultes d'un plat : la somme de ses repas.
export function dishPortions(dish: Dish): number {
  return dish.meals.reduce((sum, meal) => sum + meal.portions, 0);
}

// « · 8 portions » derrière le nom d'un plat boosté ; rien pour un plat à 4 portions par repas.
export function portionsNote(dish: Dish): string {
  const boosted = dish.meals.some((meal) => meal.portions !== DEFAULT_PORTIONS);
  return boosted ? ` · ${dishPortions(dish)} portions` : "";
}

// Les repas que le menu sert, plat après plat.
export function menuMeals(menu: Menu): Meal[] {
  return menu.dishes.flatMap((dish) => dish.meals);
}

// Les quantités multipliées par `factor` ; les pièces sont arrondies au-dessus.
export function scaleIngredients(
  ingredients: readonly MenuIngredient[],
  factor: number,
): MenuIngredient[] {
  return ingredients.map((ingredient) => {
    const qty = ingredient.qty * factor;
    // La tolérance absorbe l'erreur des flottants (6 × 1,5 ne donne pas 10 pièces).
    return { ...ingredient, qty: ingredient.unit === "piece" ? Math.ceil(qty - 1e-6) : qty };
  });
}

// Une copie de `composed` (le menu tel que l'IA l'a donné) où chaque repas prend les portions de `meals`, et les
// quantités suivent en proportion ; les pièces sont arrondies au-dessus. Toujours partir du menu de l'IA, jamais d'un
// résultat déjà recalculé : les arrondis ne s'accumulent pas. Les durées des phases ne changent pas.
export function withPortions(composed: Menu, meals: readonly Meal[]): Menu {
  const portions = new Map(meals.map((meal) => [mealKey(meal), meal.portions]));
  const resized = (meal: Meal): Meal => ({
    ...meal,
    portions: portions.get(mealKey(meal)) ?? meal.portions,
  });
  return {
    dishes: composed.dishes.map((dish) => {
      const [first, ...others] = dish.meals;
      const scaled: Dish = { ...dish, meals: [resized(first), ...others.map(resized)] };
      const factor = dishPortions(scaled) / dishPortions(dish);
      if (factor === 1) return scaled;
      return { ...scaled, ingredients: scaleIngredients(dish.ingredients, factor) };
    }),
  };
}
