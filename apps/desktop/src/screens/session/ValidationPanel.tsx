import { Alert, Box, Button, Group, List, Loader, Paper, Stack, Text, Title } from "@mantine/core";
import { WeekGrid, WeekRow } from "../../ui/week.tsx";
import {
  dishLetter,
  orderedMeals,
  durationText,
  monthName,
  portionsNote,
  printable,
  hasSession,
} from "core";
import type { HistoryStore, Session, Validation, ValidatedMenu } from "core";
import { useEffect, useRef } from "react";
import { PdfActions } from "../history/PdfActions.tsx";
import { firstDayText, longDate } from "../history/texts.ts";
import {
  VALIDATE_TEXTS as T,
  detailAttemptText,
  endSentence,
  plural,
  savedOpenErrorText,
} from "./texts.ts";

function titleOf(validation: Validation): string {
  switch (validation.step) {
    case "detail":
      return T.titles.detail;
    case "decide":
      return validation.warning === "too-long" ? T.titles.tooLong : T.titles.fallback;
    case "save":
      return T.titles.save;
    case "save-failed":
      return T.titles.saveFailed;
    case "saved":
      return T.titles.saved;
  }
}

function Recall({ validated }: { validated: ValidatedMenu }) {
  return (
    <Stack gap="xs" style={{ overflowWrap: "anywhere" }}>
      <Text size="sm">
        {firstDayText(validated.sessionDay, validated.menu)} · saison : {monthName(validated.month)}{" "}
        · validé le {longDate(validated.date)}
      </Text>
      <WeekGrid label="Menu validé" dense>
        {validated.menu.dishes.map((dish, index) => {
          const [first, ...also] = orderedMeals(dish, validated.sessionDay);
          return (
            <WeekRow
              key={`${String(index)}-${dish.name}`}
              day={first.day}
              time={first.time}
              also={also}
            >
              <Text size="sm" fw={700}>
                {dishLetter(index)}. {printable(dish.name)}
                {portionsNote(dish)}
              </Text>
            </WeekRow>
          );
        })}
      </WeekGrid>
    </Stack>
  );
}

function Working({
  title,
  lines,
}: {
  title: string;
  lines: readonly { text: string; dim: boolean }[];
}) {
  return (
    <div className="fmh-pending">
      <Group wrap="nowrap" align="flex-start">
        <Loader size="sm" color="ink" mt={4} />
        <Stack gap={2}>
          <Text fw={800}>{title}</Text>
          {lines.map((line) => (
            <Text key={line.text} size="sm" c={line.dim ? "dimmed" : undefined}>
              {line.text}
            </Text>
          ))}
        </Stack>
      </Group>
    </div>
  );
}

function attemptsText(attempts: number): string {
  return `${String(attempts)} ${plural(attempts, "essai", "essais")}`;
}

// Remplace les options et la grille pendant toute la validation. L'écran ne garde rien : l'étape, les essais et le
// résultat sont dans le snapshot de la session. Le titre reçoit le focus à chaque changement d'étape.
export function ValidationPanel({
  session,
  history,
  validation,
  validated,
  onLeave,
  onOpenShopping,
}: {
  session: Session;
  history: HistoryStore;
  validation: Validation;
  validated: ValidatedMenu;
  // Appelé après « Revenir au menu » et « Commencer une nouvelle session » : l'écran redonne le focus au champ,
  // une fois la grille remontée.
  onLeave: () => void;
  // Ouvre l'écran Courses, la suite du parcours une fois le menu enregistré.
  onOpenShopping: () => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  const { step } = validation;
  useEffect(() => {
    title.current?.focus();
  }, [step]);

  function back() {
    session.backToMenu();
    onLeave();
  }

  let status = null;
  let body = null;
  if (validation.step === "detail") {
    status = (
      <Working
        title={T.writing}
        lines={[
          { text: detailAttemptText(validation.attempt, hasSession(validated.menu)), dim: false },
          { text: T.detailPatience, dim: true },
        ]}
      />
    );
  } else if (validation.step === "save") {
    status = <Working title={T.preparing} lines={[{ text: T.preparingHint, dim: true }]} />;
  } else if (validation.step === "decide" && validation.warning === "too-long") {
    body = (
      <>
        <Alert color="yellow" variant="light">
          <Stack gap="xs">
            <Text size="sm" style={{ overflowWrap: "anywhere" }}>
              La session détaillée dure {durationText(validation.minutes)}, au-delà de 3 h, après{" "}
              {attemptsText(validation.attempts)} de Claude. Le plat qui finit le plus tard est «{" "}
              {printable(validation.lastDish)} » (fin à {durationText(validation.lastEnd)}).
            </Text>
            <List size="sm">
              <List.Item>
                {T.keep} : {T.keepFree}
              </List.Item>
              <List.Item>
                {T.back} : {T.backTooLong}
              </List.Item>
            </List>
          </Stack>
        </Alert>
        <Group gap="sm">
          <Button variant="default" onClick={back}>
            {T.back}
          </Button>
          <Button
            variant="default"
            onClick={() => {
              void session.keepSheet();
            }}
          >
            {T.keep}
          </Button>
        </Group>
      </>
    );
  } else if (validation.step === "decide") {
    // Une erreur technique vide après nettoyage n'affiche pas de ligne « Message reçu : » seule.
    const received = endSentence(printable(validation.technicalError ?? ""));
    body = (
      <>
        <Alert color="yellow" variant="light">
          <Stack gap="xs">
            <Text size="sm">Raison : {printable(validation.reason)}.</Text>
            {received !== "" && <Text size="sm">Message reçu : {received}</Text>}
            <Text size="sm">
              {hasSession(validated.menu) ? T.fallbackExplain : T.fallbackExplainRecipes}
            </Text>
            <List size="sm">
              <List.Item>
                {T.keepPhases} : {T.keepPhasesFree}
              </List.Item>
              <List.Item>
                {T.back} : {T.backFallback}
              </List.Item>
            </List>
          </Stack>
        </Alert>
        <Group gap="sm">
          <Button variant="default" onClick={back}>
            {T.back}
          </Button>
          <Button
            variant="default"
            onClick={() => {
              void session.keepSheet();
            }}
          >
            {T.keepPhases}
          </Button>
        </Group>
      </>
    );
  } else if (validation.step === "save-failed") {
    body = (
      <>
        <Alert color="red" variant="light">
          <Stack gap="xs">
            <Text size="sm">{printable(validation.message)}</Text>
            <Text size="sm">{T.saveFailedKept}</Text>
          </Stack>
        </Alert>
        <Group gap="sm">
          <Button
            onClick={() => {
              void session.retrySave();
            }}
          >
            {T.retry}
          </Button>
          <Button variant="default" onClick={back}>
            {T.back}
          </Button>
        </Group>
        <Text size="xs" c="dimmed">
          {T.saveFailedBack}
        </Text>
      </>
    );
  } else {
    const { id, warning, openError } = validation;
    body = (
      <>
        <Alert color="green" variant="light">
          {openError === null ? T.savedOk : savedOpenErrorText(openError)}
        </Alert>
        {warning !== null && (
          <Alert color="yellow" variant="light">
            {warning === "too-long" ? T.warningTooLong : T.warningFallback}
          </Alert>
        )}
        <div>
          <Button size="lg" onClick={onOpenShopping}>
            {T.toShopping}
          </Button>
        </div>
        <PdfActions
          dateText={longDate(validated.date)}
          onOpen={() => session.reopen()}
          onExport={() => history.exportPdf(id)}
        />
        <Group gap="xs" className="fmh-tertiary">
          <Button
            variant="subtle"
            onClick={() => {
              session.reset();
              onLeave();
            }}
          >
            {T.newSession}
          </Button>
          <Button variant="subtle" onClick={back}>
            {T.back}
          </Button>
        </Group>
        <Text size="xs" c="dimmed">
          {T.savedBackHelp}
        </Text>
      </>
    );
  }

  return (
    <Paper component="section" maw={760}>
      <Stack gap="md">
        <Title order={3} tabIndex={-1} ref={title}>
          {titleOf(validation)}
        </Title>
        <Recall validated={validated} />
        <Box role="status">{status}</Box>
        {body}
      </Stack>
    </Paper>
  );
}
