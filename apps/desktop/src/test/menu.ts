import { MenuSchema, batchMeal } from "core";
import type { Day, MealTime, Menu } from "core";

// Le menu qu'une réponse d'exemple de l'IA donne : chaque repas complété, batch cook à 4 portions.
export function menuFromReply(reply: {
  dishes: readonly { meals: readonly { day: string; time: string }[] }[];
}): Menu {
  return MenuSchema.parse({
    dishes: reply.dishes.map((dish) => ({
      ...dish,
      meals: dish.meals.map((meal) => batchMeal(meal.day as Day, meal.time as MealTime)),
    })),
  });
}
