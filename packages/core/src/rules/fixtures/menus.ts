import type { Form } from "../../domain/ingredient.ts";
import { batchMeal, minuteMeal } from "../../domain/menu.ts";
import type {
  ApplianceId,
  Day,
  MealTime,
  Menu,
  MenuIngredient,
  Phase,
  Unit,
} from "../../domain/menu.ts";

function item(
  name: string,
  qty: number,
  over: { form?: Form; sameDay?: boolean; unit?: Unit } = {},
): MenuIngredient {
  return {
    name,
    qty,
    unit: over.unit ?? "g",
    form: over.form ?? "fresh",
    category: null,
    sameDay: over.sameDay ?? false,
  };
}

export function phase(
  id: string,
  minutes: number,
  appliance: ApplianceId,
  attended: boolean,
  after: string[] = [],
  description = `phase ${id}`,
): Phase {
  return { id, description, minutes, appliance, attended, after };
}

// Menu de référence : novembre, session le dimanche, 5 dîners. Il ne donne aucun constat. Tout s'y garde 2 j au
// frigo : les plats b (jeudi), c (mercredi) et e (vendredi), servis 3 j ou plus après la session, sont à congeler ;
// le dal (d), qui se congèle mal, est le mardi. Ses phases tiennent en 2 h 15 (135 min)
// sans appareil d'appoint. Données seulement, utilisées par les tests.
export function balancedMenu(): Menu {
  return {
    dishes: [
      {
        name: "Cabillaud, fondue de poireaux et riz complet",
        meals: [batchMeal("mon")],
        ingredients: [
          item("poireau", 600),
          item("cabillaud", 600, { form: "frozen", sameDay: true }),
          item("riz complet", 300, { form: "dry", sameDay: true }),
        ],
        phases: [
          phase("a1", 15, "none", true, [], "Laver et émincer les poireaux"),
          phase("a2", 25, "induction", false, ["a1"], "Fondue de poireaux"),
        ],
      },
      {
        name: "Poulet aux carottes",
        meals: [batchMeal("thu")],
        ingredients: [item("cuisse de poulet", 600), item("carotte", 500), item("oignon", 100)],
        phases: [
          phase("b1", 20, "none", true, [], "Éplucher et couper carottes et oignon"),
          phase("b2", 10, "induction", true, ["b1"], "Saisir le poulet"),
          phase("b3", 40, "induction", false, ["b2"], "Mijoter"),
        ],
      },
      {
        name: "Bœuf braisé aux carottes",
        meals: [batchMeal("wed")],
        ingredients: [item("bœuf à braiser", 600), item("carotte", 600)],
        phases: [
          phase("c1", 15, "oven", false, [], "Préchauffer le four"),
          phase("c2", 15, "none", true, [], "Couper le bœuf et les carottes"),
          phase("c3", 120, "oven", false, ["c1", "c2"], "Braiser au four"),
        ],
      },
      {
        name: "Dal de lentilles corail au potiron",
        meals: [batchMeal("tue")],
        ingredients: [item("lentilles corail", 250, { form: "dry" }), item("potiron", 600)],
        phases: [
          phase("d1", 20, "none", true, [], "Éplucher et couper le potiron (dal et soupe)"),
          phase("d2", 25, "thermomix", false, ["d1"], "Cuire le dal"),
        ],
      },
      {
        name: "Soupe de potiron et navet",
        meals: [batchMeal("fri")],
        ingredients: [item("potiron", 600), item("navet", 400)],
        phases: [
          phase("e1", 10, "none", true, [], "Couper le navet"),
          phase("e2", 30, "kenwood", false, ["d1", "e1"], "Cuire la soupe"),
          phase("e3", 5, "none", true, ["e2"], "Mixer la soupe"),
        ],
      },
    ],
  };
}

// Menu d'automne de la fiche d'exemple : les plats de `balancedMenu()`, avec un choix d'appareils logique (dal en
// cocotte sur la plaque, soupe cuite puis mixée au Thermomix) et l'huile d'olive des étapes au placard. Références
// fixes, citées par `autumnDetail()` : d.1 potiron 600 g, d.2 lentilles corail, d.4 cumin ; e.1 potiron 400 g,
// e.2 navet ; huile d'olive en a.4, b.4, c.3 et d.3. Tout ce que les étapes citent est au menu. Il ne donne aucun
// constat. Données seulement.
export function autumnMenu(): Menu {
  const oil = (ml = 30): MenuIngredient => item("huile d'olive", ml, { unit: "ml" });
  return {
    dishes: [
      {
        name: "Cabillaud, fondue de poireaux et riz complet",
        meals: [batchMeal("mon")],
        ingredients: [
          item("poireau", 600),
          item("cabillaud", 600, { form: "frozen", sameDay: true }),
          item("riz complet", 300, { form: "dry", sameDay: true }),
          oil(),
        ],
        phases: [
          phase("a1", 15, "none", true, [], "Laver et émincer les poireaux"),
          phase("a2", 25, "induction", false, ["a1"], "Fondue de poireaux"),
        ],
      },
      {
        name: "Poulet aux carottes",
        meals: [batchMeal("thu")],
        ingredients: [
          item("cuisse de poulet", 600),
          item("carotte", 500),
          item("oignon", 100),
          oil(),
        ],
        phases: [
          phase("b1", 20, "none", true, [], "Éplucher et couper carottes et oignon"),
          phase("b2", 10, "induction", true, ["b1"], "Saisir le poulet"),
          phase("b3", 40, "induction", false, ["b2"], "Mijoter"),
        ],
      },
      {
        name: "Bœuf braisé aux carottes",
        meals: [batchMeal("wed")],
        ingredients: [item("bœuf à braiser", 600), item("carotte", 600), oil(20)],
        phases: [
          phase("c1", 15, "oven", false, [], "Préchauffer le four"),
          phase("c2", 15, "none", true, [], "Couper le bœuf et les carottes"),
          phase("c3", 120, "oven", false, ["c1", "c2"], "Braiser au four"),
        ],
      },
      {
        name: "Dal de lentilles corail au potiron",
        meals: [batchMeal("tue")],
        ingredients: [
          item("potiron", 600),
          item("lentilles corail", 250, { form: "dry" }),
          oil(20),
          item("cumin", 3, { form: "dry" }),
        ],
        phases: [
          phase("d1", 20, "none", true, [], "Éplucher et couper le potiron (dal et soupe)"),
          phase("d2", 25, "induction", false, ["d1"], "Cuire le dal en cocotte"),
        ],
      },
      {
        name: "Soupe de potiron et navet",
        meals: [batchMeal("fri")],
        ingredients: [item("potiron", 400), item("navet", 400)],
        phases: [
          phase("e1", 10, "none", true, [], "Couper le navet"),
          phase("e2", 25, "thermomix", false, ["d1", "e1"], "Cuire la soupe"),
          phase("e3", 2, "thermomix", true, ["e2"], "Mixer la soupe"),
        ],
      },
    ],
  };
}

// Un plat cuisiné juste avant de manger, le midi du premier jour : tous ses ingrédients sont du jour même, et ses
// phases sont les étapes de sa recette. Ajouté au menu d'exemple de la version d'essai. Données seulement.
export function omeletteDish(): Menu["dishes"][number] {
  const today = { sameDay: true } as const;
  return {
    name: "Omelette aux poireaux",
    meals: [minuteMeal("sun", "lunch")],
    ingredients: [
      item("poireau", 400, today),
      item("œuf", 8, { ...today, unit: "piece" }),
      item("huile d'olive", 20, { ...today, unit: "ml" }),
    ],
    phases: [
      phase("f1", 10, "none", true, [], "Émincer les poireaux et battre les œufs"),
      phase("f2", 10, "induction", true, ["f1"], "Faire fondre les poireaux"),
      phase("f3", 8, "induction", true, ["f2"], "Cuire l'omelette"),
    ],
  };
}

// Un menu tel que l'IA le renvoie : `note` et `requested` (vrai pour les plats dont le nom est dans `requested`).
export function asReplyValue(
  menu: Menu,
  options: { note?: string; requested?: readonly string[] } = {},
): {
  note: string;
  dishes: (Omit<Menu["dishes"][number], "meals"> & {
    meals: { day: Day; time: MealTime }[];
    requested: boolean;
  })[];
} {
  const { note = "", requested = [] } = options;
  return {
    note,
    dishes: menu.dishes.map((dish) => ({
      ...dish,
      meals: dish.meals.map(({ day, time }) => ({ day, time })),
      requested: requested.includes(dish.name),
    })),
  };
}

export function asReply(
  menu: Menu,
  options: { note?: string; requested?: readonly string[] } = {},
): string {
  return JSON.stringify(asReplyValue(menu, options));
}
