import {
  MAX_SESSION_MINUTES,
  checkBudget,
  durationText,
  euroText,
  hasSession,
  menuCost,
} from "core";
import type { CurrentMenu, PriceKeeper, SessionSnapshot } from "core";
import { useMemo } from "react";
import { usePriceSnapshot } from "../../usePriceSnapshot.ts";
import { indexOf } from "./MenuPanel.tsx";
import { plural } from "./texts.ts";

function findingsText(errors: number, warnings: number): string {
  const parts = [
    errors > 0 ? `${String(errors)} ${plural(errors, "erreur", "erreurs")}` : null,
    warnings > 0
      ? `${String(warnings)} ${plural(warnings, "avertissement", "avertissements")}`
      : null,
  ].filter((part) => part !== null);
  return `Constats : ${parts.length === 0 ? "aucun" : parts.join(" · ")}`;
}

// Rappel posé sous « Valider ce menu » dans la colonne de droite, sur ordinateur : on ne valide pas sans avoir vu
// la durée, le coût et les constats. Le détail reste au pied du menu.
export function DockSummary({
  snapshot,
  current,
  prices,
}: {
  snapshot: SessionSnapshot;
  current: CurrentMenu;
  prices: PriceKeeper;
}) {
  const { lookups } = usePriceSnapshot(prices);
  const cost = useMemo(() => menuCost(current.menu, indexOf(), lookups), [current.menu, lookups]);
  const budget = snapshot.budgetInvalid ? null : snapshot.budget;
  const findings = [...current.check.findings];
  const budgetFinding = checkBudget(cost, budget);
  if (budgetFinding !== null) findings.push(budgetFinding);
  const errors = findings.filter((finding) => finding.level === "error").length;
  const warnings = findings.length - errors;
  const minutes = current.check.session?.minutes ?? null;
  const costValue =
    cost.unknown === cost.lines.length
      ? "inconnu"
      : `${cost.unknown > 0 ? "au moins " : ""}${euroText(cost.total)}`;
  return (
    <div className="fmh-dock-summary" aria-hidden="true">
      {hasSession(current.menu) && (
        <span>
          Durée{" "}
          <strong>
            {minutes === null
              ? "non calculée"
              : `${durationText(minutes)} sur ${durationText(MAX_SESSION_MINUTES)}`}
          </strong>
        </span>
      )}
      <span>
        Coût <strong>{costValue}</strong>
        {budget === null ? "" : ` · budget ${euroText(budget)}`}
      </span>
      <span>
        <strong>{findingsText(errors, warnings)}</strong>
      </span>
    </div>
  );
}
