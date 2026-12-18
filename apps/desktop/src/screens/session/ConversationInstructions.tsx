import { Button, Group, Text, Textarea } from "@mantine/core";
import { MAX_INSTRUCTIONS_LENGTH, instructionsText, isSessionBusy } from "core";
import type { Session, SessionSnapshot, SettingsSnapshot } from "core";
import { useState } from "react";
import { TEXTS } from "./texts.ts";

// « 4 000 » : espace comme séparateur, sans dépendre de la locale du moteur JavaScript.
function grouped(count: number): string {
  return String(count).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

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
  const invalid = text.trim() === "" || text.length > MAX_INSTRUCTIONS_LENGTH;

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
        error={text.trim() === "" ? "Les consignes ne peuvent pas être vides." : undefined}
        onChange={(event) => {
          setNotice(null);
          session.setInstructions(event.currentTarget.value);
        }}
      />
      <Text size="xs" c={invalid ? "red" : "dimmed"} ta="right" mt={4}>
        {grouped(text.length)} / {grouped(MAX_INSTRUCTIONS_LENGTH)} caractères
      </Text>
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
        <Button variant="default" size="sm" onClick={keep}>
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
