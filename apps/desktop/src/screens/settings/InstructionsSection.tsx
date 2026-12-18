import { Alert, Button, Group, Paper, Text, Textarea, Title } from "@mantine/core";
import {
  COMPOSITION_RULES_FR,
  MAX_INSTRUCTIONS_LENGTH,
  instructionsText,
  originalTextChanged,
  withInstructions,
} from "core";
import type { Settings, SettingsKeeper, SettingsSnapshot } from "core";
import { useState } from "react";
import { messageAt, refusalMessage } from "./refusal.ts";
import { SettingsLoading } from "./SettingsLoading.tsx";

// « 4 000 » : espace comme séparateur, sans dépendre de la locale du moteur JavaScript.
function grouped(count: number): string {
  return String(count).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

// Les consignes permanentes (conception §5.5) : le texte des règles de composition que l'IA reçoit avant la
// demande. Le brouillon reste dans l'écran jusqu'à « Enregistrer » ; « Rétablir » enregistre aussitôt.
function InstructionsForm({
  settings,
  apply,
}: {
  settings: Settings;
  apply: SettingsKeeper["apply"];
}) {
  const [draft, setDraft] = useState(() => instructionsText(settings));
  const [error, setError] = useState<string | undefined>(undefined);
  const [showOriginal, setShowOriginal] = useState(false);

  function save() {
    const result = apply((current) => withInstructions(current, draft));
    setError(
      result.ok
        ? undefined
        : (messageAt(result.issues, ["instructions"]) ?? refusalMessage(result.issues)),
    );
  }

  function restore() {
    const result = apply((current) => withInstructions(current, COMPOSITION_RULES_FR));
    if (result.ok) {
      setDraft(COMPOSITION_RULES_FR);
      setError(undefined);
      return;
    }
    setError(refusalMessage(result.issues));
  }

  const tooLong = draft.length > MAX_INSTRUCTIONS_LENGTH;
  const changed = originalTextChanged(settings);
  return (
    <>
      {changed && (
        <Alert color="yellow" title="Le texte d'origine a changé" mb="md">
          <Text size="sm">
            Une nouvelle version de l'app a modifié le texte d'origine des consignes. Vos consignes
            sont gardées telles quelles.
          </Text>
          <Button
            variant="default"
            size="xs"
            mt="xs"
            onClick={() => {
              setShowOriginal((shown) => !shown);
            }}
          >
            {showOriginal
              ? "Masquer le nouveau texte d'origine"
              : "Voir le nouveau texte d'origine"}
          </Button>
          {showOriginal && (
            <Textarea
              mt="xs"
              label="Nouveau texte d'origine"
              value={COMPOSITION_RULES_FR}
              readOnly
              autosize
              minRows={6}
              maxRows={14}
            />
          )}
        </Alert>
      )}
      <Textarea
        label="Consignes à l'IA"
        value={draft}
        error={error}
        autosize
        minRows={8}
        maxRows={20}
        onChange={(event) => {
          setDraft(event.currentTarget.value);
        }}
      />
      <Text size="xs" c={tooLong ? "red" : "dimmed"} ta="right" mt={4}>
        {grouped(draft.length)} / {grouped(MAX_INSTRUCTIONS_LENGTH)} caractères
      </Text>
      <Text size="sm" c="dimmed" mt="xs">
        Les règles vérifiées par l'app (conservation, aliments à éviter, poisson, 3 h…) s'appliquent
        toujours, quel que soit ce texte.
      </Text>
      <Group mt="md">
        <Button onClick={save}>Enregistrer les consignes</Button>
        <Button variant="default" onClick={restore}>
          Rétablir le texte d'origine
        </Button>
      </Group>
    </>
  );
}

export function InstructionsSection({
  snapshot,
  apply,
}: {
  snapshot: SettingsSnapshot;
  apply: SettingsKeeper["apply"];
}) {
  return (
    <Paper withBorder p={{ base: "md", sm: "lg" }} radius="lg">
      <Title order={3}>Consignes à l'IA</Title>
      <Text c="dimmed" size="sm" mb="md">
        Le texte de règles que l'IA reçoit au début de chaque nouvelle conversation. Au départ,
        c'est le texte d'origine de l'app.
      </Text>
      {snapshot.status !== "ready" ? (
        <SettingsLoading />
      ) : (
        <InstructionsForm settings={snapshot.settings} apply={apply} />
      )}
    </Paper>
  );
}
