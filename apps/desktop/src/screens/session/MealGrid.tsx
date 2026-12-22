import { Checkbox, NativeSelect, Stack, Text } from "@mantine/core";
import {
  COOKING_MODES,
  MAX_BATCH_MEALS,
  MAX_MEALS,
  MEAL_TIME_LABELS,
  canBecomeBatch,
  mealKey,
  mealLabel,
  periodMeals,
} from "core";
import type { CookingMode, Day, Meal, MealSlot, MealTime } from "core";
import { useId } from "react";
import { PortionsSelect } from "./PortionsSelect.tsx";
import { DayBand } from "../../ui/week.tsx";
import { capitalized, TEXTS } from "./texts.ts";

const MODE_LABELS: Record<CookingMode, string> = { batch: "Batch cook", minute: "Minute" };

// La grille des repas : une ligne par jour de la période, à partir du premier jour, une case par repas et, sur un repas
// coché, son mode. L'écran ne garde rien : les repas cochés sont dans la session.
export function MealGrid({
  firstDay,
  meals,
  disabled,
  onToggle,
  onMode,
  onPortions,
  onExpress,
}: {
  firstDay: Day;
  meals: readonly Meal[];
  disabled: boolean;
  onToggle: (day: Day, time: MealTime) => void;
  onMode: (day: Day, time: MealTime, mode: CookingMode) => void;
  onPortions: (day: Day, time: MealTime, portions: number) => void;
  onExpress: (day: Day, time: MealTime, express: boolean) => void;
}) {
  const labelId = useId();
  const hintId = useId();
  const checked = new Map(meals.map((meal) => [mealKey(meal), meal]));
  const full = meals.length >= MAX_MEALS;
  const batch = meals.filter((meal) => meal.mode === "batch").length;
  const status =
    meals.length === 0
      ? TEXTS.gridEmpty
      : batch === 0
        ? TEXTS.gridNoBatch
        : full
          ? TEXTS.gridFull
          : batch >= MAX_BATCH_MEALS
            ? TEXTS.gridBatchFull
            : "";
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
                    disabled={disabled || (!isChecked && full)}
                    onChange={() => {
                      onToggle(slot.day, slot.time);
                    }}
                  />
                  {meal !== undefined && (
                    <NativeSelect
                      size="xs"
                      aria-label={`Mode du ${mealLabel(slot)}`}
                      data={COOKING_MODES.map((mode) => ({
                        value: mode,
                        label: MODE_LABELS[mode],
                        disabled: mode === "batch" && !canBecomeBatch(firstDay, meals, slot),
                      }))}
                      value={meal.mode}
                      disabled={disabled}
                      onChange={(event) => {
                        const value = event.currentTarget.value;
                        const mode = COOKING_MODES.find((candidate) => candidate === value);
                        if (mode !== undefined) onMode(slot.day, slot.time, mode);
                      }}
                    />
                  )}
                  {meal?.mode === "minute" && (
                    <Checkbox
                      size="xs"
                      color="ink"
                      label="Express"
                      aria-label={`Express, ${mealLabel(slot)}`}
                      checked={meal.express === true}
                      disabled={disabled}
                      onChange={(event) => {
                        onExpress(slot.day, slot.time, event.currentTarget.checked);
                      }}
                    />
                  )}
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
      {meals.some((meal) => meal.mode === "minute") && (
        <Text size="xs" c="dimmed">
          {TEXTS.gridExpress}
        </Text>
      )}
      <Text size="sm" fw={700}>
        {status}
      </Text>
    </Stack>
  );
}
