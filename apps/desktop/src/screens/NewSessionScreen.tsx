import { Button, Group, NativeSelect, NumberInput, Stack, Text, Title } from "@mantine/core";
import { DAYS, DAY_LABELS, euroText, isSessionBusy, mealKey, monthName } from "core";
import type { HistoryStore, PriceKeeper, Session, SessionSnapshot, SettingsKeeper } from "core";
import { useEffect, useRef, useState } from "react";
import { useSessionSnapshot } from "../useSessionSnapshot.ts";
import { useSettingsSnapshot } from "../useSettingsSnapshot.ts";
import { ConversationInstructions } from "./session/ConversationInstructions.tsx";
import { ExchangeList } from "./session/ExchangeList.tsx";
import { MealGrid } from "./session/MealGrid.tsx";
import { MenuPanel } from "./session/MenuPanel.tsx";
import { RequestPanel } from "./session/RequestPanel.tsx";
import { DockSummary } from "./session/DockSummary.tsx";
import { ValidateAction } from "./session/ValidateAction.tsx";
import { ValidationPanel } from "./session/ValidationPanel.tsx";
import { capitalized, TEXTS } from "./session/texts.ts";
import "./session/session.css";

const DAY_OPTIONS = DAYS.map((day) => ({ value: day, label: capitalized(DAY_LABELS[day]) }));

// Deux grilles sont les mêmes quand elles ont les mêmes repas, chacun dans le même mode.
function sameMeals(a: SessionSnapshot["meals"], b: SessionSnapshot["meals"]): boolean {
  const keys = (meals: SessionSnapshot["meals"]): string =>
    meals
      .map((meal) => `${mealKey(meal)} ${meal.mode}`)
      .sort()
      .join();
  return keys(a) === keys(b);
}

// L'écran ne garde rien d'important : la conversation, le menu, les épingles et l'appel en cours sont dans le
// propriétaire de la session, qui survit au changement d'écran.
export function NewSessionScreen({
  session,
  settings,
  history,
  prices,
  onOpenSettings,
  onOpenShopping,
}: {
  session: Session;
  settings: SettingsKeeper;
  history: HistoryStore;
  prices: PriceKeeper;
  onOpenSettings: () => void;
  onOpenShopping: () => void;
}) {
  const snapshot = useSessionSnapshot(session);
  const settingsSnapshot = useSettingsSnapshot(settings);
  const [confirming, setConfirming] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);

  // Champ « Budget max (€) » : le brouillon et son refus (`budgetInvalid`) vivent dans la session, qui survit au
  // changement d'écran. L'écran ne garde que « l'erreur est-elle déjà montrée » : après une perte de focus ou un envoi
  // refusé ; un retour sur l'écran avec un brouillon illisible la montre tout de suite.
  const [budgetTouched, setBudgetTouched] = useState(snapshot.budgetInvalid);
  const budgetField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    settings.load();
  }, [settings]);

  // Un nouveau résultat remonte tout l'affichage du menu : une fenêtre « éviter » ouverte disparaît, et le focus
  // qu'elle avait tombe sur la page. Il revient alors au champ de cet écran (monté), pas à celui de l'écran qui a
  // lancé l'appel (peut-être déjà quitté).
  const results = useRef(snapshot.exchanges.length);
  useEffect(() => {
    if (results.current === snapshot.exchanges.length) return;
    results.current = snapshot.exchanges.length;
    if (document.activeElement === document.body) field.current?.focus();
  }, [snapshot.exchanges.length]);

  // « Revenir au menu », « Commencer une nouvelle session » et « Effacer » remplacent la vue de validation par la
  // grille : le champ n'est pas encore monté dans le gestionnaire du clic. Le focus est demandé ici et donné par
  // l'effet, après le rendu qui a remonté le champ.
  const [focusRequest, setFocusRequest] = useState(0);
  useEffect(() => {
    if (focusRequest > 0) field.current?.focus();
  }, [focusRequest]);
  const askFocus = () => {
    setFocusRequest((count) => count + 1);
  };

  const busy = isSessionBusy(snapshot);
  const { current, validation, validated } = snapshot;
  const canRestart =
    !busy &&
    (snapshot.exchanges.length > 0 ||
      snapshot.draft !== "" ||
      snapshot.failure !== null ||
      validation !== null);

  const settingsBox = useRef<HTMLDetailsElement>(null);
  // Un brouillon de budget illisible au retour sur l'écran : les réglages s'ouvrent sur l'erreur.
  useEffect(() => {
    if (session.snapshot().budgetInvalid && settingsBox.current !== null) {
      settingsBox.current.open = true;
    }
  }, [session]);
  const dayChip = capitalized(DAY_LABELS[snapshot.sessionDay]);
  const mealsChip = `${String(snapshot.meals.length)} repas`;
  const budgetChip = snapshot.budgetInvalid
    ? TEXTS.budgetChipInvalid
    : snapshot.budget === null
      ? TEXTS.budgetChipNone
      : `Budget ${euroText(snapshot.budget)}`;
  const hasMenu = current !== null;
  // Sur téléphone, la barre du bas est fixe : la page garde sous le contenu la place qu'elle occupe.
  const dock = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = dock.current;
    if (element === null || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      document.documentElement.style.setProperty(
        "--fmh-dock-height",
        `${String(element.offsetHeight)}px`,
      );
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [hasMenu]);

  const request = (
    <div className="fmh-talk" key="talk">
      <div className="fmh-dock" ref={dock}>
        <RequestPanel
          session={session}
          snapshot={snapshot}
          settings={settingsSnapshot}
          field={field}
          onBudgetBlocked={() => {
            setBudgetTouched(true);
            if (settingsBox.current !== null) settingsBox.current.open = true;
            budgetField.current?.focus();
          }}
          action={
            current === null ? undefined : (
              <ValidateAction snapshot={snapshot} session={session} prices={prices} />
            )
          }
          onOpenSettings={onOpenSettings}
        />
        {current !== null && <DockSummary snapshot={snapshot} current={current} prices={prices} />}
      </div>
      <ExchangeList exchanges={snapshot.exchanges} />
    </div>
  );
  const menu = (
    <MenuPanel
      key="menu"
      snapshot={snapshot}
      session={session}
      settings={settings}
      prices={prices}
      field={field}
      onOpenSettings={onOpenSettings}
    />
  );

  return (
    <Stack gap="lg">
      <div className="fmh-page-head">
        <Stack gap={6} maw={640}>
          <Title order={2}>{TEXTS.title}</Title>
          <details className="fmh-help">
            <summary>{TEXTS.howTo}</summary>
            <p>{TEXTS.intro}</p>
            <p>{TEXTS.lost}</p>
          </details>
        </Stack>
        <Button
          variant="default"
          size="sm"
          disabled={!canRestart}
          onClick={() => {
            setConfirming(true);
          }}
        >
          {TEXTS.restart}
        </Button>
      </div>
      {confirming && canRestart && (
        <Stack gap="xs" align="flex-start" className="fmh-pending">
          <Text size="sm" fw={700}>
            {validation === null ? TEXTS.restartAsk : TEXTS.restartAskValidation}
          </Text>
          <Group gap="xs">
            <Button
              color="red"
              size="sm"
              onClick={() => {
                session.reset();
                setConfirming(false);
                askFocus();
              }}
            >
              {TEXTS.erase}
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={() => {
                setConfirming(false);
              }}
            >
              {TEXTS.cancel}
            </Button>
          </Group>
        </Stack>
      )}
      {validation !== null && validated !== null ? (
        <ValidationPanel
          session={session}
          history={history}
          validation={validation}
          validated={validated}
          onLeave={askFocus}
          onOpenShopping={onOpenShopping}
        />
      ) : (
        <>
          <details className="fmh-settings-box" ref={settingsBox}>
            <summary className="fmh-settings-summary">
              <span className="fmh-visually-hidden">{TEXTS.settingsSummary} : </span>
              <span className="fmh-chip">{dayChip}</span>
              <span className="fmh-chip">{mealsChip}</span>
              <span className="fmh-chip" data-invalid={snapshot.budgetInvalid || undefined}>
                {budgetChip}
              </span>
              <span className="fmh-chip fmh-chip-quiet">
                {capitalized(monthName(snapshot.month))}
              </span>
              <span className="fmh-settings-edit">{TEXTS.settingsEdit}</span>
            </summary>
            <div className="fmh-settings">
              <NativeSelect
                className="fmh-settings-day"
                label={TEXTS.dayLabel}
                description={
                  snapshot.meals.some((meal) => meal.mode === "batch")
                    ? `${TEXTS.dayHint} ${TEXTS.daySessionHint}`
                    : TEXTS.dayHint
                }
                data={DAY_OPTIONS}
                value={snapshot.sessionDay}
                disabled={busy}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  const day = DAYS.find((candidate) => candidate === value);
                  if (day !== undefined) session.setSessionDay(day);
                }}
              />
              <div className="fmh-settings-grid">
                <MealGrid
                  firstDay={snapshot.sessionDay}
                  meals={snapshot.meals}
                  disabled={busy}
                  onToggle={(day, time) => {
                    session.toggleMeal(day, time);
                  }}
                  onMode={(day, time, mode) => {
                    session.setMealMode(day, time, mode);
                  }}
                  onPortions={(day, time, portions) => {
                    session.setPortions(day, time, portions);
                  }}
                  onExpress={(day, time, express) => {
                    session.setExpress(day, time, express);
                  }}
                />
              </div>
              <NumberInput
                ref={budgetField}
                label={TEXTS.budgetLabel}
                description={TEXTS.budgetHint}
                decimalScale={2}
                decimalSeparator=","
                allowNegative={false}
                hideControls
                clampBehavior="none"
                disabled={busy}
                value={snapshot.budgetDraft}
                error={budgetTouched && snapshot.budgetInvalid ? TEXTS.budgetError : undefined}
                onChange={(value) => {
                  session.setBudgetDraft(value);
                  if (!session.snapshot().budgetInvalid) setBudgetTouched(false);
                }}
                onBlur={() => {
                  setBudgetTouched(true);
                }}
              />
              <Text size="sm" fw={700} className="fmh-settings-season">
                Saison : {monthName(snapshot.month)}
              </Text>
            </div>
          </details>
          <ConversationInstructions
            session={session}
            snapshot={snapshot}
            settings={settingsSnapshot}
          />
          {current !== null && current.sessionDay !== snapshot.sessionDay && (
            <Text size="sm" fw={700}>
              {TEXTS.dayChanged}
            </Text>
          )}
          {current !== null && !sameMeals(current.meals, snapshot.meals) && (
            <Text size="sm" fw={700}>
              {TEXTS.gridChanged}
            </Text>
          )}
          <div className="fmh-compose" data-has-menu={current !== null || undefined}>
            {current === null ? [request, menu] : [menu, request]}
          </div>
        </>
      )}
    </Stack>
  );
}
