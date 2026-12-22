import { z } from "zod";
import { CATEGORIES, FORMS } from "./ingredient.ts";

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Day = (typeof DAYS)[number];
// Les jours que la composition couvre aujourd'hui : un dîner par jour, du lundi au vendredi.
export const DINNER_DAYS = ["mon", "tue", "wed", "thu", "fri"] as const;
export const MEAL_TIMES = ["lunch", "dinner"] as const;
export type MealTime = (typeof MEAL_TIMES)[number];
export const COOKING_MODES = ["batch", "minute"] as const;
export type CookingMode = (typeof COOKING_MODES)[number];
// Portions adultes d'un repas quand l'utilisateur ne l'a pas boosté.
export const DEFAULT_PORTIONS = 4;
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
});
export type Meal = z.infer<typeof MealSchema>;

// Un repas en batch cook à 4 portions : le seul que l'app et la CLI composent aujourd'hui.
export function batchMeal(day: Day, time: MealTime = "dinner"): Meal {
  return { day, time, mode: "batch", portions: DEFAULT_PORTIONS };
}

export const DishSchema = z.object({
  name: z.string(),
  // Au moins un repas : un tuple, pour que `meals[0]` existe aussi pour le typage.
  meals: z.tuple([MealSchema], MealSchema),
  ingredients: z.array(MenuIngredientSchema),
  phases: z.array(PhaseSchema),
});
export type Dish = z.infer<typeof DishSchema>;

export const MenuSchema = z.object({ dishes: z.array(DishSchema) });
export type Menu = z.infer<typeof MenuSchema>;

export const DAY_LABELS: Record<Day, string> = {
  mon: "lundi",
  tue: "mardi",
  wed: "mercredi",
  thu: "jeudi",
  fri: "vendredi",
  sat: "samedi",
  sun: "dimanche",
};

// Jour de la session de cuisine : seulement ces quatre jours, une session du mardi au jeudi
// tomberait après certains dîners.
export const SESSION_DAYS = ["fri", "sat", "sun", "mon"] as const;
export type SessionDay = (typeof SESSION_DAYS)[number];

export const SESSION_DAY_LABELS: Record<SessionDay, string> = {
  fri: "vendredi",
  sat: "samedi",
  sun: "dimanche",
  mon: "lundi",
};

// Décalage en jours entre la session et le lundi : vendredi -3, samedi -2, dimanche -1, lundi 0.
const SESSION_OFFSET: Record<SessionDay, number> = { fri: -3, sat: -2, sun: -1, mon: 0 };

// Jours écoulés entre la session et le dîner : session le dimanche, lundi 1 … vendredi 5. Ne vaut que pour les jours
// de `DINNER_DAYS` : un samedi ou un dimanche serait compté après le vendredi.
export function daysAfterSession(session: SessionDay, day: Day): number {
  return DAYS.indexOf(day) - SESSION_OFFSET[session];
}

// Les plats sont désignés par une lettre : a, b, c…
export function dishLetter(index: number): string {
  return String.fromCharCode(97 + index);
}
