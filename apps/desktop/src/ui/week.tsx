import { DAY_LABELS, dishLetter } from "core";
import type { Day } from "core";
import type { ReactNode } from "react";
import { DAY_COLORS } from "../theme.ts";
import "./week.css";

// La bande colorée qui ouvre la ligne d'un dîner, comme sur le menu affiché à l'école. Le nom du jour en entier reste
// lisible par un lecteur d'écran ; l'abréviation est décorative.
export function DayBand({ day }: { day: Day }) {
  const color = DAY_COLORS[day];
  return (
    <span className="fmh-band" style={{ background: color.background, color: color.text }}>
      <span aria-hidden="true">{color.short}</span>
      <span className="fmh-visually-hidden">{DAY_LABELS[day]}</span>
    </span>
  );
}

// La pastille d'un plat : sa lettre, dans la couleur de son soir. Elle repère le plat d'un écran à l'autre ; la lettre
// lisible par un lecteur d'écran est écrite à côté, dans le nom du plat.
export function DishMark({ index, day }: { index: number; day: Day }) {
  const color = DAY_COLORS[day];
  return (
    <span
      className="fmh-mark"
      aria-hidden="true"
      style={{ background: color.background, color: color.text }}
    >
      {dishLetter(index)}
    </span>
  );
}

// L'épingle d'un plat : une vraie case à cocher (nom, état et désactivation lus par les lecteurs d'écran), dessinée en
// épingle. Le mot « Épinglé » n'apparaît que sur le plat épinglé.
export function PinToggle({
  label,
  pinned,
  disabled,
  onToggle,
}: {
  label: string;
  pinned: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  return (
    <label
      className="fmh-pin"
      data-pinned={pinned || undefined}
      data-disabled={disabled || undefined}
    >
      <input
        type="checkbox"
        className="fmh-pin-input"
        aria-label={label}
        checked={pinned}
        disabled={disabled}
        onChange={onToggle}
      />
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path
          d="M9 3h6l-1 6 4 4H6l4-4-1-6Z M12 13v8"
          fill={pinned ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      {pinned && <span className="fmh-pin-text">Épinglé</span>}
    </label>
  );
}

// Une ligne de la grille de la semaine : la bande du jour, puis le contenu. Les lignes s'empilent dans `WeekGrid`, qui
// porte le cadre d'encre.
export function WeekRow({
  day,
  children,
  aside,
  highlighted = false,
}: {
  day: Day;
  children: ReactNode;
  aside?: ReactNode;
  highlighted?: boolean;
}) {
  return (
    <li className="fmh-row" data-highlighted={highlighted || undefined}>
      <DayBand day={day} />
      <div className="fmh-row-body">{children}</div>
      {aside !== undefined && <div className="fmh-row-aside">{aside}</div>}
    </li>
  );
}

export function WeekGrid({
  label,
  children,
  dense = false,
}: {
  label: string;
  children: ReactNode;
  dense?: boolean;
}) {
  return (
    <ul className="fmh-grid" aria-label={label} data-dense={dense || undefined}>
      {children}
    </ul>
  );
}
