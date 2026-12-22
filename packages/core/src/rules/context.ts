import type { Day, Meal } from "../domain/menu.ts";
import type { Equipment } from "../equipment/household.ts";
import type { IngredientIndex } from "../ingredients/index-lookup.ts";
import type { Month, SeasonRow } from "../season/months.ts";

export interface CheckContext {
  request: string;
  exclusions: readonly string[];
  month: Month;
  // Le premier jour de la période, qui est aussi le jour de session.
  sessionDay: Day;
  // La grille : les repas à couvrir, et exactement ceux-là.
  meals: readonly Meal[];
  index: IngredientIndex;
  seasonTable: Readonly<Record<string, SeasonRow>>;
  equipment: Equipment;
}
