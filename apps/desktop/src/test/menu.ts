import { MenuSchema, batchMeal } from "core";
import type { Day, MealTime, Menu } from "core";
import type menuReply from "./fixtures/menu-reply.json";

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

// Une réponse de l'IA pour un menu d'un seul repas minute, le déjeuner du dimanche : le premier plat de la réponse
// d'exemple, cuisiné juste avant de manger.
export function minuteOnlyReply(reply: typeof menuReply): string {
  const dish = reply.dishes[0]!;
  return JSON.stringify({
    ...reply,
    dishes: [
      {
        ...dish,
        meals: [{ day: "sun", time: "lunch" }],
        ingredients: dish.ingredients.map((ingredient) => ({ ...ingredient, sameDay: true })),
      },
    ],
  });
}

// Sa recette, telle que l'IA rédige le détail.
export const MINUTE_ONLY_DETAIL = JSON.stringify({
  steps: [
    {
      id: "s1",
      phase: "Recette",
      dishes: ["a"],
      text: "Cuire le tout à la poêle",
      minutes: 15,
      appliance: "induction",
      attended: true,
      after: [],
    },
  ],
  evenings: [],
});
