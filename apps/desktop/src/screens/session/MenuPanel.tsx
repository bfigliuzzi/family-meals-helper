import { Alert, Badge, Button, Group, List, Stack, Text, Title } from "@mantine/core";
import {
  APPLIANCE_LABELS,
  CATEGORY_LABELS,
  MAX_SESSION_MINUTES,
  RULE_LABELS,
  MENU_COST_HINT,
  REFERENTIAL,
  THAW_INSTRUCTION_FR,
  budgetRespectedText,
  buildIngredientIndex,
  checkBudget,
  dishKey,
  dishLetter,
  dishMealsLabel,
  frozenShare,
  orderedMeals,
  mealKey,
  isExpressMeal,
  mealLabel,
  durationText,
  hasSession,
  isSessionBusy,
  menuCost,
  printable,
  sourcesNotice,
  totalText,
} from "core";
import type {
  CurrentMenu,
  Day,
  Dish,
  DishKeeping,
  Finding,
  IngredientIndex,
  MenuIngredient,
  PriceKeeper,
  Session,
  SessionSnapshot,
  SettingsKeeper,
} from "core";
import { useMemo, useState } from "react";
import type { RefObject } from "react";
import { usePriceSnapshot } from "../../usePriceSnapshot.ts";
import { DishMark, PinToggle, WeekGrid, WeekRow } from "../../ui/week.tsx";
import "./session.css";
import { INGREDIENTS_TEXTS } from "../ingredients/texts.ts";
import { AvoidIngredient } from "./AvoidIngredient.tsx";
import { PortionsSelect } from "./PortionsSelect.tsx";
import { capitalized, plural, TEXTS, VALIDATE_TEXTS } from "./texts.ts";

// Le référentiel ne change pas pendant que l'app tourne : l'index est construit une fois, au premier menu affiché.
let referentialIndex: IngredientIndex | null = null;
export function indexOf(): IngredientIndex {
  referentialIndex ??= buildIngredientIndex(REFERENTIAL);
  return referentialIndex;
}

function countOf(findings: readonly Finding[], level: Finding["level"]): number {
  return findings.filter((finding) => finding.level === level).length;
}

function CountBadge({ findings }: { findings: readonly Finding[] }) {
  const errors = countOf(findings, "error");
  const warnings = countOf(findings, "warning");
  if (errors > 0) {
    return (
      <Badge size="lg" variant="filled" color="red.6">
        {errors} {plural(errors, "erreur", "erreurs")}
      </Badge>
    );
  }
  if (warnings > 0) {
    return (
      <Badge size="lg" variant="filled" color="yellow.3" c="#1A1A1A">
        {warnings} {plural(warnings, "avertissement", "avertissements")}
      </Badge>
    );
  }
  return (
    <Badge size="lg" variant="outline" color="ink">
      Aucun constat détecté
    </Badge>
  );
}

function appliancesOf(dish: Dish): string {
  const ids = new Set(dish.phases.map((phase) => phase.appliance));
  ids.delete("none");
  return ids.size === 0 ? "aucun" : [...ids].map((id) => APPLIANCE_LABELS[id]).join(", ");
}

function DishRow({
  dish,
  index,
  keeping,
  sessionDay,
  pinned,
  locked,
  session,
  settings,
  onAvoided,
}: {
  dish: Dish;
  index: number;
  keeping: DishKeeping | undefined;
  sessionDay: Day;
  pinned: boolean;
  locked: boolean;
  session: Session;
  settings: SettingsKeeper;
  onAvoided: (term: string) => void;
}) {
  const name = `${dishLetter(index)}. ${printable(dish.name)}`;
  const main = dish.ingredients.filter((ingredient) => !ingredient.sameDay);
  const sameDay = dish.ingredients.filter((ingredient) => ingredient.sameDay);
  // Le plat ne change pas (il est gelé) : la position est une clé correcte.
  const renderIngredient = (item: MenuIngredient, position: number) => (
    <AvoidIngredient key={position} ingredient={item} settings={settings} onAvoided={onAvoided} />
  );
  const meals = orderedMeals(dish, sessionDay);
  const [first, ...also] = meals;
  const share = frozenShare(dish, keeping);
  const keepingText = [
    capitalized(dishMealsLabel(dish, sessionDay)),
    dish.meals[0].mode !== "minute"
      ? null
      : isExpressMeal(dish.meals[0])
        ? "Repas minute express"
        : "Repas minute",
    keeping?.fridgeDays == null ? null : `Se garde ${String(keeping.fridgeDays)} j au frigo`,
    keeping === undefined || keeping.frozen.length === 0
      ? null
      : share === null
        ? "À congeler"
        : `À congeler : ${share}`,
  ]
    .filter((part) => part !== null)
    .join(" · ");
  return (
    <WeekRow
      day={first.day}
      time={first.time}
      also={also}
      highlighted={pinned}
      aside={
        <PinToggle
          label={`Épinglé : ${name}`}
          pinned={pinned}
          disabled={locked}
          onToggle={() => {
            session.togglePin(dish.name);
          }}
        />
      }
    >
      <div className="fmh-dish-title">
        <DishMark index={index} day={first.day} />
        <Text component="h4" fw={800} fz={17} lh={1.25} style={{ overflowWrap: "anywhere" }}>
          <span className="fmh-visually-hidden">{dishLetter(index)}.</span> {printable(dish.name)}
        </Text>
      </div>
      {meals.map((meal) => (
        <PortionsSelect
          key={mealKey(meal)}
          label={`Portions du ${mealLabel(meal)}, plat ${dishLetter(index)}`}
          portions={meal.portions}
          disabled={locked}
          onChange={(portions) => {
            session.setPortions(meal.day, meal.time, portions);
          }}
        />
      ))}
      <details className="fmh-dish-more">
        <summary>
          <Text size="sm" fw={700} component="span">
            {keepingText}
          </Text>
          <span className="fmh-visually-hidden"> · {TEXTS.dishMore}</span>
          <svg
            className="fmh-chevron"
            viewBox="0 0 24 24"
            width="16"
            height="16"
            aria-hidden="true"
          >
            <path
              d="M9 6l6 6-6 6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </summary>
        {keeping !== undefined && keeping.frozen.length > 0 && (
          <Text size="xs" c="dimmed">
            {THAW_INSTRUCTION_FR}
          </Text>
        )}
        <Text size="xs" c="dimmed">
          Appareils : {appliancesOf(dish)}
        </Text>
        <div className="fmh-ingredients">{main.map(renderIngredient)}</div>
        {sameDay.length > 0 && (
          <div className="fmh-ingredients">
            <Text size="xs" c="dimmed" fw={700} component="span">
              {TEXTS.sameDay}
            </Text>
            {sameDay.map(renderIngredient)}
          </div>
        )}
      </details>
    </WeekRow>
  );
}

function FindingList({
  current,
  findings,
}: {
  current: CurrentMenu;
  findings: readonly Finding[];
}) {
  const sorted = [
    ...findings.filter((finding) => finding.level === "error"),
    ...findings.filter((finding) => finding.level !== "error"),
  ];
  return (
    <Stack gap="xs">
      <Title order={4}>{TEXTS.findings}</Title>
      {sorted.length === 0 ? (
        <Text size="sm" c="dimmed">
          {TEXTS.noFinding}
        </Text>
      ) : (
        <ul className="fmh-findings">
          {sorted.map((finding, position) => {
            const dish = finding.dish === null ? undefined : current.menu.dishes[finding.dish];
            const where =
              finding.dish === null || dish === undefined
                ? ""
                : ` · plat ${dishLetter(finding.dish)} « ${printable(dish.name)} »`;
            return (
              <li key={position} className="fmh-finding" data-level={finding.level}>
                <span className="fmh-finding-level">
                  {finding.level === "error" ? "erreur" : "avertissement"}
                </span>
                <span style={{ overflowWrap: "anywhere" }}>
                  {RULE_LABELS[finding.rule]}
                  {where} : {printable(finding.message)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Stack>
  );
}

function sessionLine(current: CurrentMenu): string {
  const { session } = current.check;
  if (session === null) return "Durée non calculée : phases à corriger (voir les constats).";
  const extras =
    session.extras.length === 0
      ? "aucun"
      : session.extras.map((id) => APPLIANCE_LABELS[id]).join(", ");
  return `Durée calculée : ${durationText(session.minutes)} (objectif 2 h à 2 h 30, ${durationText(MAX_SESSION_MINUTES)} au plus) · appareil d'appoint : ${extras}`;
}

// Une mesure contre sa limite : la barre est décorative, le texte dit tout.
function Gauge({ label, text, ratio }: { label: string; text: string; ratio: number | null }) {
  const over = ratio !== null && ratio > 1;
  return (
    <div className="fmh-gauge" data-over={over || undefined}>
      <Text size="xs" fw={800} tt="uppercase" c="dimmed" lts="0.04em">
        {label}
      </Text>
      <Text size="sm" fw={700}>
        {text}
      </Text>
      {ratio !== null && (
        <div className="fmh-gauge-track" aria-hidden="true">
          <div
            className="fmh-gauge-fill"
            style={{ width: `${String(Math.min(ratio, 1) * 100)}%` }}
          />
        </div>
      )}
    </div>
  );
}

// Pied du menu : le blocage de la validation, et ce qu'elle fait. Le bouton « Valider ce menu » est dans la barre de
// l'écran (`ValidateAction`), avec le champ de modification.
function ValidateBlock({
  snapshot,
  current,
  field,
  onOpenSettings,
}: {
  snapshot: SessionSnapshot;
  current: CurrentMenu;
  field: RefObject<HTMLTextAreaElement | null>;
  onOpenSettings: () => void;
}) {
  const { blocked } = snapshot;
  return (
    <Stack gap="xs" className="fmh-validate">
      {blocked !== null && (
        <Alert color="red" variant="light" title={VALIDATE_TEXTS.blockedTitle}>
          <Stack gap="xs">
            <Text size="sm">{VALIDATE_TEXTS.blockedIntro}</Text>
            <List size="sm">
              {blocked.map((finding, position) => {
                const dish = finding.dish === null ? undefined : current.menu.dishes[finding.dish];
                const where =
                  finding.dish === null || dish === undefined
                    ? ""
                    : ` · plat ${dishLetter(finding.dish)} « ${printable(dish.name)} »`;
                return (
                  <List.Item key={position}>
                    <span style={{ overflowWrap: "anywhere" }}>
                      {RULE_LABELS[finding.rule]}
                      {where} : {printable(finding.message)}
                    </span>
                  </List.Item>
                );
              })}
            </List>
            <Text size="sm">{VALIDATE_TEXTS.blockedFix}</Text>
            <Group gap="xs">
              <Button
                variant="default"
                size="xs"
                onClick={() => {
                  field.current?.focus();
                }}
              >
                {VALIDATE_TEXTS.writeChange}
              </Button>
              <Button variant="subtle" size="xs" onClick={onOpenSettings}>
                {TEXTS.openSettings}
              </Button>
            </Group>
          </Stack>
        </Alert>
      )}
      <Text size="sm" c="dimmed">
        {VALIDATE_TEXTS.help}
      </Text>
    </Stack>
  );
}

// Monté seulement quand un menu existe : la confirmation « éviter » disparaît avec lui.
function CurrentMenuView({
  snapshot,
  current,
  session,
  settings,
  prices,
  field,
  onOpenSettings,
}: {
  snapshot: SessionSnapshot;
  current: CurrentMenu;
  session: Session;
  settings: SettingsKeeper;
  prices: PriceKeeper;
  field: RefObject<HTMLTextAreaElement | null>;
  onOpenSettings: () => void;
}) {
  const [avoided, setAvoided] = useState<string | null>(null);
  const { check } = current;
  const priceSnapshot = usePriceSnapshot(prices);
  // Le coût suit les prix et le budget tout de suite, sans appel. Le constat `budget` est calculé ici, à part : il
  // s'affiche mais n'entre jamais dans `check.findings`, qui part à l'IA à la modification suivante.
  const cost = useMemo(
    () => menuCost(current.menu, indexOf(), priceSnapshot.lookups),
    [current.menu, priceSnapshot.lookups],
  );
  // Un brouillon illisible (`20000`) n'est pas un plafond : ni « respecté » ni constat tant qu'il n'est pas corrigé.
  const shownBudget = snapshot.budgetInvalid ? null : snapshot.budget;
  const budgetFinding = checkBudget(cost, shownBudget);
  const shownFindings =
    budgetFinding === null ? check.findings : [...check.findings, budgetFinding];
  const sources = sourcesNotice(cost);
  const errors = countOf(check.findings, "error");
  const interrupted =
    current.stop === "technical-error" ||
    current.stop === "truncated" ||
    current.stop === "refusal";
  // Sans repas batch cook, il n'y a pas de session : ni jauge de durée, ni mot sur elle.
  const withSession = hasSession(current.menu);
  const minutes = check.session?.minutes ?? null;
  return (
    <>
      <div className="fmh-section-head">
        <Title order={3}>{TEXTS.menuTitle}</Title>
        <CountBadge findings={shownFindings} />
      </div>
      {current.menu.dishes.length === 0 ? (
        <Text size="sm">{TEXTS.noDish}</Text>
      ) : (
        <WeekGrid label={TEXTS.menuTitle}>
          {/* Le menu affiché ne change pas (il est gelé) : la position est une clé correcte. */}
          {current.menu.dishes.map((dish, index) => (
            <DishRow
              key={index}
              dish={dish}
              index={index}
              keeping={check.keeping[index]}
              sessionDay={current.sessionDay}
              pinned={snapshot.pinned.some((pin) => dishKey(pin) === dishKey(dish.name))}
              locked={isSessionBusy(snapshot)}
              session={session}
              settings={settings}
              onAvoided={setAvoided}
            />
          ))}
        </WeekGrid>
      )}
      <Text size="sm" role="status" fw={700}>
        {avoided !== null &&
          `« ${printable(avoided)} » ajouté aux aliments à éviter. Il compte à partir du prochain message : demandez une modification pour le retirer de ce menu.`}
      </Text>
      <Text size="xs" c="dimmed">
        {TEXTS.pinHelp} {TEXTS.avoidHelp}
      </Text>
      <div className="fmh-gauges">
        {withSession && (
          <Gauge
            label="Durée de la session"
            text={sessionLine(current)}
            ratio={minutes === null ? null : minutes / MAX_SESSION_MINUTES}
          />
        )}
        <Gauge
          label="Coût"
          text={`${totalText(cost)}${budgetRespectedText(cost, shownBudget)}`}
          ratio={shownBudget === null ? null : cost.total / shownBudget}
        />
      </div>
      {current.rescaled && withSession && minutes !== null && (
        <Text size="sm" fw={700}>
          {TEXTS.durationNotRecalculated}
        </Text>
      )}
      <Text size="xs" c="dimmed">
        {MENU_COST_HINT}
      </Text>
      {sources !== "" && (
        <Text size="xs" c="dimmed">
          {sources}
        </Text>
      )}
      {priceSnapshot.manual.status === "error" && (
        <Alert color="yellow" variant="light">
          <Stack gap="xs" align="flex-start">
            <Text size="sm">
              {INGREDIENTS_TEXTS.manualUnreadable}
              {priceSnapshot.manual.error === null
                ? ""
                : ` ${printable(priceSnapshot.manual.error)}`}
            </Text>
            <Button
              variant="default"
              size="xs"
              onClick={() => {
                void prices.load();
              }}
            >
              {INGREDIENTS_TEXTS.retry}
            </Button>
          </Stack>
        </Alert>
      )}
      {errors > 0 && (
        <Alert color="red" variant="light">
          Des erreurs restent après {current.attempts} {plural(current.attempts, "essai", "essais")}{" "}
          : demandez une modification pour les corriger.
        </Alert>
      )}
      {interrupted && (
        <Alert color="yellow" variant="light" title={TEXTS.interrupted}>
          {TEXTS.interruptedText}
          {current.technicalError !== null && ` ${printable(current.technicalError)}`}
        </Alert>
      )}
      <FindingList current={current} findings={shownFindings} />
      {check.seasonUnchecked.length > 0 && (
        <Text size="xs" c="dimmed">
          Saison non vérifiée pour : {check.seasonUnchecked.map(printable).join(", ")}.
        </Text>
      )}
      {check.toConfirm.length > 0 && (
        <Text size="xs" c="dimmed">
          Absents du référentiel, à confirmer :{" "}
          {check.toConfirm
            .map((entry) => `${printable(entry.name)} (${CATEGORY_LABELS[entry.category]})`)
            .join(", ")}
          .
        </Text>
      )}
      <ValidateBlock
        snapshot={snapshot}
        current={current}
        field={field}
        onOpenSettings={onOpenSettings}
      />
    </>
  );
}

// Avant le premier menu : les repas cochés, encore vides, montrent ce qui va arriver.
function EmptyWeek({
  meals,
  onOpenSettings,
}: {
  meals: SessionSnapshot["meals"];
  onOpenSettings: () => void;
}) {
  return (
    <>
      <div className="fmh-section-head">
        <Title order={3}>{TEXTS.menuTitle}</Title>
      </div>
      <WeekGrid label={TEXTS.menuTitle}>
        {meals.map((meal) => (
          <WeekRow key={mealKey(meal)} day={meal.day} time={meal.time}>
            <span className="fmh-empty-line" aria-hidden="true" />
          </WeekRow>
        ))}
      </WeekGrid>
      <Text fw={700}>{TEXTS.menuEmpty}</Text>
      <Text size="sm" c="dimmed">
        {TEXTS.menuSettings}
      </Text>
      <div>
        <Button variant="default" onClick={onOpenSettings}>
          {TEXTS.openSettings}
        </Button>
      </div>
    </>
  );
}

export function MenuPanel({
  snapshot,
  session,
  settings,
  prices,
  field,
  onOpenSettings,
}: {
  snapshot: SessionSnapshot;
  session: Session;
  settings: SettingsKeeper;
  prices: PriceKeeper;
  // Le champ de la demande, pour « Écrire une modification ».
  field: RefObject<HTMLTextAreaElement | null>;
  onOpenSettings: () => void;
}) {
  const { current } = snapshot;
  return (
    <section className="fmh-menu">
      <Stack gap="md">
        {current === null ? (
          <EmptyWeek meals={snapshot.meals} onOpenSettings={onOpenSettings} />
        ) : (
          // Un nouveau résultat remplace le menu : tout l'affichage est remonté (fenêtre « éviter » ouverte, raison
          // tapée, confirmation), pour qu'aucun état ne passe à un autre plat ou ingrédient de même position.
          <CurrentMenuView
            key={snapshot.exchanges.length}
            snapshot={snapshot}
            current={current}
            session={session}
            settings={settings}
            prices={prices}
            field={field}
            onOpenSettings={onOpenSettings}
          />
        )}
      </Stack>
    </section>
  );
}
