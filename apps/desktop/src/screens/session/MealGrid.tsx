import { Checkbox, Stack, Text } from "@mantine/core";
import {
  MAX_BATCH_MEALS,
  MEAL_TIME_LABELS,
  canBatchCook,
  mealKey,
  mealLabel,
  periodMeals,
} from "core";
import type { Day, Meal, MealSlot, MealTime } from "core";
import { useId } from "react";
import { PortionsSelect } from "./PortionsSelect.tsx";
import { DayBand } from "../../ui/week.tsx";
import { capitalized, TEXTS } from "./texts.ts";

// La grille des repas : une ligne par jour de la période, à partir du premier jour, et une case par repas. L'écran ne
// garde rien : les repas cochés sont dans la session.
export function MealGrid({
  firstDay,
  meals,
  disabled,
  onToggle,
  onPortions,
}: {
  firstDay: Day;
  meals: readonly Meal[];
  disabled: boolean;
  onToggle: (day: Day, time: MealTime) => void;
  onPortions: (day: Day, time: MealTime, portions: number) => void;
}) {
  const labelId = useId();
  const hintId = useId();
  const checked = new Map(meals.map((meal) => [mealKey(meal), meal]));
  const full = meals.length >= MAX_BATCH_MEALS;
  const days = new Map<Day, MealSlot[]>();
  for (const slot of periodMeals(firstDay)) {
    days.set(slot.day, [...(days.get(slot.day) ?? []), slot]);
  }
  return (
    <Stack gap={4} role="group" aria-labelledby={labelId} aria-describedby={hintId}>
      <Text size="sm" fw={700} id={labelId}>
        {TEXTS.gridLabel}
      </Text>
      <Text size="xs" c="dimmed" id={hintId}>
        {TEXTS.gridHint}
      </Text>
      <ul className="fmh-meal-grid">
        {[...days].map(([day, slots]) => (
          <li key={day} className="fmh-meal-row">
            <DayBand day={day} />
            {slots.map((slot) => {
              const meal = checked.get(mealKey(slot));
              const isChecked = meal !== undefined;
              return (
                <div key={slot.time} className="fmh-meal-cell">
                  <Checkbox
                    color="ink"
                    label={capitalized(MEAL_TIME_LABELS[slot.time])}
                    aria-label={capitalized(mealLabel(slot))}
                    checked={isChecked}
                    disabled={disabled || (!isChecked && (full || !canBatchCook(firstDay, slot)))}
                    onChange={() => {
                      onToggle(slot.day, slot.time);
                    }}
                  />
                  {meal !== undefined && (
                    <PortionsSelect
                      label={`Portions du ${mealLabel(slot)}`}
                      portions={meal.portions}
                      disabled={disabled}
                      onChange={(portions) => {
                        onPortions(slot.day, slot.time, portions);
                      }}
                    />
                  )}
                </div>
              );
            })}
          </li>
        ))}
      </ul>
      <Text size="sm" fw={700}>
        {meals.length === 0 ? TEXTS.gridEmpty : full ? TEXTS.gridFull : ""}
      </Text>
    </Stack>
  );
}
