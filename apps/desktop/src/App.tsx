import { Badge, Loader, VisuallyHidden } from "@mantine/core";
import { isSessionBusy } from "core";
import { useEffect, useState } from "react";
import type { Services } from "./platform/services.ts";
import { SaveFailure, SaveSuccess } from "./SaveStatus.tsx";
import { HistoryScreen } from "./screens/HistoryScreen.tsx";
import { IngredientsScreen } from "./screens/IngredientsScreen.tsx";
import { NewSessionScreen } from "./screens/NewSessionScreen.tsx";
import { SettingsScreen } from "./screens/SettingsScreen.tsx";
import "./shell.css";
import { useSessionSnapshot } from "./useSessionSnapshot.ts";

type ScreenId = "new-session" | "ingredients" | "history" | "settings";

const SCREENS: readonly { id: ScreenId; label: string }[] = [
  { id: "new-session", label: "Composer" },
  { id: "ingredients", label: "Courses" },
  { id: "history", label: "Historique" },
  { id: "settings", label: "Réglages" },
];

export function App({
  services,
}: {
  services: Pick<
    Services,
    "settings" | "secretAdmin" | "session" | "history" | "checks" | "prices"
  >;
}) {
  // Pas de routeur : pas d'URL, pas de lien profond, pas de retour arrière. Seul l'écran actif est monté.
  const [screen, setScreen] = useState<ScreenId>("new-session");
  const session = useSessionSnapshot(services.session);
  // Le menu courant a besoin de la table de prix de l'utilisateur ; l'écran Ingrédients la relit à chaque affichage.
  // Le propriétaire des prix décide seul s'il faut télécharger Open Prices (au plus un essai par jour, un seul par
  // lancement même avec le double effet de `StrictMode`).
  useEffect(() => {
    void services.prices.load();
    void services.prices.refreshOpenPricesIfDue();
  }, [services.prices]);
  // Opérations terminées déjà vues : un clic de navigation qui quitte « Nouvelle session » ou y arrive les compte
  // toutes comme vues.
  const [seen, setSeen] = useState(0);
  const unseen = screen !== "new-session" && session.outcomes > seen;

  function go(id: ScreenId) {
    if (id === "new-session" || screen === "new-session") setSeen(session.outcomes);
    setScreen(id);
  }

  // Appel en cours : un chargement. Résultat arrivé pendant qu'un autre écran était affiché : « Nouveau ».
  function sessionIndicator() {
    if (isSessionBusy(session)) {
      return (
        <span className="fmh-nav-indicator">
          <Loader size={12} color="currentColor" />
          <VisuallyHidden>Appel en cours</VisuallyHidden>
        </span>
      );
    }
    if (unseen) {
      return (
        <Badge className="fmh-nav-indicator" size="xs" color="yellow" variant="filled" c="#1A1A1A">
          Nouveau
        </Badge>
      );
    }
    return undefined;
  }

  return (
    <div className="fmh-shell">
      <nav className="fmh-nav" aria-label="Écrans">
        <p className="fmh-brand">Family Meals Helper</p>
        <div className="fmh-nav-items">
          {SCREENS.map(({ id, label }) => {
            const active = screen === id;
            return (
              <button
                key={id}
                type="button"
                className="fmh-nav-item"
                aria-current={active ? "page" : undefined}
                onClick={() => {
                  go(id);
                }}
              >
                <span>{label}</span>
                {id === "new-session" && sessionIndicator()}
              </button>
            );
          })}
        </div>
      </nav>
      <main className="fmh-main">
        <div className="fmh-page">
          {__FMH_FIXTURE_MODEL__ && (
            <p className="fmh-essai">Version d'essai : réponses d'exemple, sans Claude</p>
          )}
          {screen === "new-session" && (
            <NewSessionScreen
              session={services.session}
              settings={services.settings}
              history={services.history}
              prices={services.prices}
              onOpenSettings={() => {
                go("settings");
              }}
              onOpenShopping={() => {
                go("ingredients");
              }}
            />
          )}
          {screen === "ingredients" && (
            <IngredientsScreen
              history={services.history}
              checks={services.checks}
              prices={services.prices}
              refresh={session.outcomes}
              onNewSession={() => {
                go("new-session");
              }}
            />
          )}
          {screen === "history" && (
            <HistoryScreen
              history={services.history}
              refresh={session.outcomes}
              onNewSession={() => {
                go("new-session");
              }}
            />
          )}
          {screen === "settings" && (
            <SettingsScreen settings={services.settings} secretAdmin={services.secretAdmin} />
          )}
          <SaveFailure keeper={services.settings} />
        </div>
      </main>
      <SaveSuccess keeper={services.settings} visible={screen === "settings"} />
    </div>
  );
}
