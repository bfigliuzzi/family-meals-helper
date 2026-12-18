import { Alert, Button, Stack, Text } from "@mantine/core";
import { isSessionBusy } from "core";
import type { PriceKeeper, Session, SessionSnapshot } from "core";
import { useRef, useState } from "react";
import { usePriceSnapshot } from "../../usePriceSnapshot.ts";
import { VALIDATE_TEXTS } from "./texts.ts";

// Le bouton « Valider ce menu ». Le contrôle est local et gratuit ; un blocage s'affiche au pied du menu et se corrige
// souvent sans appel.
export function ValidateAction({
  snapshot,
  session,
  prices,
}: {
  snapshot: SessionSnapshot;
  session: Session;
  prices: PriceKeeper;
}) {
  // Ferme la fenêtre entre un clic et le rendu qui désactive le bouton ; rouverte quand `validate` répond.
  const validating = useRef(false);
  const [notice, setNotice] = useState<string | null>(null);
  const busy = isSessionBusy(snapshot);
  // La fiche garde le coût du clic : la validation attend la première lecture de la table de prix de l'utilisateur et
  // du résumé Open Prices de la base (une lecture locale ; le téléchargement hebdomadaire n'attend personne).
  const pricesLoading = !usePriceSnapshot(prices).ready;

  async function validate() {
    if (validating.current) return;
    validating.current = true;
    setNotice(null);
    try {
      const outcome = await session.validate();
      if (!outcome.ok && outcome.reason === "settings") setNotice(VALIDATE_TEXTS.settingsNotReady);
      if (!outcome.ok && outcome.reason === "prices") setNotice(VALIDATE_TEXTS.pricesNotReady);
    } finally {
      validating.current = false;
    }
  }

  return (
    <Stack gap={6} className="fmh-validate-action">
      {notice !== null && (
        <Alert color="yellow" variant="light">
          {notice}
        </Alert>
      )}
      <Button
        size="md"
        fullWidth
        variant="filled"
        disabled={busy || pricesLoading}
        onClick={(event) => {
          // Le second clic d'un double clic ne relance pas la validation.
          if (event.detail > 1) return;
          void validate();
        }}
      >
        {VALIDATE_TEXTS.button}
      </Button>
      {pricesLoading && (
        <Text size="xs" c="dimmed">
          {VALIDATE_TEXTS.pricesReading}
        </Text>
      )}
    </Stack>
  );
}
