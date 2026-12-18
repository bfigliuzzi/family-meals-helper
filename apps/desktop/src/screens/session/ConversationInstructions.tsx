import { Button, Group, Text, Textarea } from "@mantine/core";
import { instructionsProblem, instructionsText, isSessionBusy } from "core";
import type { Session, SessionSnapshot, SettingsSnapshot } from "core";
import { useState } from "react";
import { InstructionsCounter } from "../../ui/InstructionsCounter.tsx";
import { TEXTS } from "./texts.ts";

// Les consignes de la conversation (conception §5.5) : avant le premier message, le bloc montre les consignes
// permanentes ; dès la première modification ou le premier envoi, la session en garde une copie pour cette
// conversation. Rien ici n'appelle l'IA : le message suivant envoie le texte.
export function ConversationInstructions({
  session,
  snapshot,
  settings,
}: {
  session: Session;
  snapshot: SessionSnapshot;
  settings: SettingsSnapshot;
}) {
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  if (settings.status !== "ready") return null;
  const text = snapshot.instructions ?? instructionsText(settings.settings);
  const busy = isSessionBusy(snapshot);

  function keep() {
    const outcome = session.keepInstructions();
    setNotice(
      outcome.ok
        ? { ok: true, text: TEXTS.instructionsKept }
        : { ok: false, text: outcome.message },
    );
  }

  return (
    <details className="fmh-help">
      <summary>{TEXTS.instructionsSummary}</summary>
      <p>{TEXTS.instructionsHelp}</p>
      <Textarea
        mt="xs"
        label={TEXTS.instructionsLabel}
        labelProps={{ className: "fmh-visually-hidden" }}
        value={text}
        readOnly={busy}
        autosize
        minRows={6}
        maxRows={16}
        error={
          instructionsProblem(text) === "empty"
            ? "Les consignes ne peuvent pas être vides."
            : undefined
        }
        onChange={(event) => {
          setNotice(null);
          session.setInstructions(event.currentTarget.value);
        }}
      />
      <InstructionsCounter text={text} />
      <Text size="sm" c="dimmed" mt="xs">
        {TEXTS.instructionsReminder}
      </Text>
      <Group mt="sm" gap="xs">
        <Button
          variant="default"
          size="sm"
          disabled={busy}
          onClick={() => {
            setNotice(null);
            session.restoreInstructions();
          }}
        >
          {TEXTS.instructionsRestore}
        </Button>
        <Button variant="default" size="sm" disabled={busy} onClick={keep}>
          {TEXTS.instructionsKeep}
        </Button>
      </Group>
      {notice !== null && (
        <Text role="status" size="sm" c={notice.ok ? undefined : "red"} mt="xs">
          {notice.text}
        </Text>
      )}
    </details>
  );
}
