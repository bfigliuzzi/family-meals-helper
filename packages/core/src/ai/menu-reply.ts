import { z } from "zod";
import { DAYS, DishSchema, MEAL_TIMES, batchMeal, mealKey } from "../domain/menu.ts";
import type { Meal, MealSlot, Menu } from "../domain/menu.ts";

// Lit une réponse JSON de l'IA, avec ou sans bloc de code, et la valide avec le schéma donné.
export function parseJsonReply<T>(
  text: string,
  schema: z.ZodType<T>,
): { ok: true; value: T } | { ok: false; error: string } {
  const trimmed = text.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/.exec(trimmed);
  const body = fenced?.[1] ?? trimmed;
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return { ok: false, error: "La réponse n'est pas du JSON lisible." };
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return {
      ok: false,
      error: `Le JSON ne respecte pas le format attendu :\n${z.prettifyError(parsed.error)}`,
    };
  }
  return { ok: true, value: parsed.data };
}

// Réponse de l'IA : le menu, plus ce qui n'existe que dans la conversation (`requested`, `note`). Le type `Menu`
// n'a ni l'un ni l'autre : `parseMenuReply` les en sépare.
export const DishReplySchema = DishSchema.extend({
  // Ce que l'IA dit d'un repas : son jour et son moment, rien d'autre (un `mode` ou des `portions` sont ignorés).
  // `refine` et non `.length(1)` : la sortie structurée de l'API n'accepte pas les bornes.
  meals: z
    .array(z.object({ day: z.enum(DAYS), time: z.enum(MEAL_TIMES) }))
    .refine((meals) => meals.length > 0, {
      error: "`meals` doit contenir au moins un repas par plat.",
    }),
  requested: z.boolean({
    error: "`requested` est absent ou n'est pas un booléen : mets true ou false pour chaque plat.",
  }),
});
export const MenuReplySchema = z.object({
  note: z.string({
    error:
      "`note` est absente ou n'est pas un texte : écris une ou deux phrases pour l'utilisateur.",
  }),
  dishes: z.array(DishReplySchema),
});

export interface MenuReply {
  menu: Menu;
  // Noms des plats que la demande ou le message nomme, dans l'ordre du menu.
  requested: string[];
  note: string;
}

// `meals` : la grille. Chaque repas dit par l'IA y prend son mode et ses portions ; un repas hors de la grille (que le
// contrôle `menu-shape` refusera) est complété en batch cook à 4 portions.
export function parseMenuReply(
  text: string,
  meals: readonly Meal[] = [],
): ({ ok: true } & MenuReply) | { ok: false; error: string } {
  const parsed = parseJsonReply(text, MenuReplySchema);
  if (!parsed.ok) return parsed;
  const { note, dishes } = parsed.value;
  const grid = new Map(meals.map((meal) => [mealKey(meal), meal]));
  const complete = (slot: MealSlot): Meal => ({
    ...(grid.get(mealKey(slot)) ?? batchMeal(slot.day, slot.time)),
  });
  return {
    ok: true,
    // Champs recopiés un à un : un champ ajouté à `Dish` fait échouer le typage ici, pas en silence.
    menu: {
      dishes: dishes.map((dish) => {
        // `refine` garantit le premier repas ; le typage ne le sait pas. Combien un plat peut en servir, c'est le
        // contrôle `menu-shape` qui le dit.
        const meals: [Meal, ...Meal[]] = [
          complete(dish.meals[0]!),
          ...dish.meals.slice(1).map(complete),
        ];
        return {
          name: dish.name,
          meals,
          // Un plat minute se cuisine juste avant de manger : tout y est du jour même, quoi qu'ait marqué l'IA.
          ingredients:
            meals[0].mode === "minute"
              ? dish.ingredients.map((ingredient) => ({ ...ingredient, sameDay: true }))
              : dish.ingredients,
          phases: dish.phases,
        };
      }),
    },
    requested: dishes.filter((dish) => dish.requested).map((dish) => dish.name),
    note,
  };
}
