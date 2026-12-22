import { Alert, Box, Button, Group, Loader, Stack, Text, Textarea, Title } from "@mantine/core";
import { isSessionBusy } from "core";
import type { Session, SessionSnapshot, SettingsSnapshot } from "core";
import { useRef, useState } from "react";
import type { ReactNode, RefObject, SyntheticEvent } from "react";
import { SettingsLoading } from "../settings/SettingsLoading.tsx";
import { failureText, failureTitle, opensSettings, pendingText, TEXTS } from "./texts.ts";

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        d="M12 19V5M5 12l7-7 7 7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FailureAlert({
  failure,
  onOpenSettings,
}: {
  failure: NonNullable<SessionSnapshot["failure"]>;
  onOpenSettings: () => void;
}) {
  const technical = failure.stop === "technical-error";
  return (
    <Alert color={technical ? "red" : "yellow"} variant="light" title={failureTitle(failure)}>
      <Text size="sm">{failureText(failure)}</Text>
      {technical && opensSettings(failure.technicalError ?? "") && (
        <Button variant="default" size="xs" mt="xs" onClick={onOpenSettings}>
          {TEXTS.openSettings}
        </Button>
      )}
    </Alert>
  );
}

export function RequestPanel({
  session,
  snapshot,
  settings,
  field,
  onBudgetBlocked,
  onOpenSettings,
  action,
}: {
  session: Session;
  snapshot: SessionSnapshot;
  settings: SettingsSnapshot;
  // Le champ de la demande : l'écran le crée pour y rendre le focus après « Effacer ».
  field: RefObject<HTMLTextAreaElement | null>;
  // La session refuse d'envoyer (`reason: "budget"` : le brouillon du budget est illisible) : l'écran montre l'erreur
  // du champ et lui donne le focus.
  onBudgetBlocked: () => void;
  onOpenSettings: () => void;
  // Une action posée à côté de l'envoi (« Valider ce menu » quand un menu existe).
  action?: ReactNode;
}) {
  const [error, setError] = useState<string | undefined>(undefined);
  const form = useRef<HTMLFormElement>(null);
  const revision = snapshot.current !== null;
  const { pending } = snapshot;

  async function submit(event: SyntheticEvent) {
    event.preventDefault();
    const outcome = await session.send();
    if (!outcome.ok && outcome.reason === "budget") {
      onBudgetBlocked();
      return;
    }
    if (!outcome.ok && outcome.reason === "empty") {
      setError(revision ? TEXTS.reviseEmpty : TEXTS.requestEmpty);
    } else if (!outcome.ok && outcome.reason === "too-long") {
      setError(TEXTS.tooLong);
    } else if (!outcome.ok && outcome.reason === "meals") {
      setError(TEXTS.gridEmpty);
    } else if (!outcome.ok && outcome.reason === "no-batch") {
      setError(TEXTS.gridNoBatch);
    } else if (!outcome.ok && outcome.reason === "instructions") {
      setError(TEXTS.instructionsInvalid);
    }
    // Le focus revient au champ s'il n'est allé nulle part d'autre, et si l'écran est encore là.
    const active = document.activeElement;
    if (
      field.current !== null &&
      (active === document.body || (active !== null && form.current?.contains(active) === true))
    ) {
      field.current.focus();
    }
  }

  let body;
  if (settings.status === "load-error") {
    body = (
      <Alert color="red" variant="light" title={TEXTS.settingsUnavailable}>
        <Text size="sm">{TEXTS.settingsNeeded}</Text>
        <Button variant="default" size="xs" mt="xs" onClick={onOpenSettings}>
          {TEXTS.openSettings}
        </Button>
      </Alert>
    );
  } else if (settings.status !== "ready") {
    body = <SettingsLoading />;
  } else {
    body = (
      <form
        ref={form}
        onSubmit={(event) => {
          submit(event).catch((error: unknown) => {
            console.error("Envoi de la demande en erreur", error);
          });
        }}
      >
        <Stack gap="sm">
          <div className={revision ? "fmh-ask" : undefined}>
            <Textarea
              ref={field}
              label={revision ? TEXTS.reviseLabel : TEXTS.requestLabel}
              labelProps={revision ? { className: "fmh-visually-hidden" } : undefined}
              placeholder={revision ? TEXTS.revisePlaceholder : TEXTS.requestPlaceholder}
              autosize
              minRows={revision ? 1 : 3}
              maxRows={revision ? 4 : 8}
              maxLength={2000}
              readOnly={isSessionBusy(snapshot)}
              value={snapshot.draft}
              error={error}
              onChange={(event) => {
                setError(undefined);
                session.setDraft(event.currentTarget.value);
              }}
            />
            <Group gap="xs" align="flex-start" wrap="nowrap">
              <Button
                type="submit"
                size="md"
                variant={revision ? "default" : "filled"}
                className={revision ? "fmh-send" : undefined}
                aria-label={revision ? TEXTS.send : undefined}
                loading={pending !== null}
                onClick={(event) => {
                  // Le second clic d'un double clic ne renvoie pas le formulaire.
                  if (event.detail > 1) event.preventDefault();
                }}
              >
                {revision ? <SendIcon /> : TEXTS.compose}
              </Button>
            </Group>
          </div>
          {action}
          {!revision && (
            <Text size="sm" c="dimmed">
              {TEXTS.duration}
            </Text>
          )}
        </Stack>
      </form>
    );
  }

  return (
    <section className="fmh-request" data-revision={revision || undefined}>
      <Stack gap="sm">
        <Title order={3} className={revision ? "fmh-visually-hidden" : undefined}>
          {revision ? TEXTS.reviseTitle : TEXTS.requestTitle}
        </Title>
        <Box role="status">
          {pending !== null && (
            <div className="fmh-pending">
              <Group wrap="nowrap" align="flex-start">
                <Loader size="sm" color="ink" mt={4} />
                <Stack gap={2}>
                  <Text fw={600}>{TEXTS.checking}</Text>
                  <Text size="sm">{pendingText(pending.attempt)}</Text>
                  <Text size="sm" c="dimmed">
                    {TEXTS.patience}
                  </Text>
                </Stack>
              </Group>
            </div>
          )}
        </Box>
        {snapshot.failure !== null && (
          <FailureAlert failure={snapshot.failure} onOpenSettings={onOpenSettings} />
        )}
        {body}
      </Stack>
    </section>
  );
}
