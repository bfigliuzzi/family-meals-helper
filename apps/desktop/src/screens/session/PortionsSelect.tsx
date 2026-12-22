import { NativeSelect } from "@mantine/core";
import { PORTION_CHOICES } from "core";

const OPTIONS = PORTION_CHOICES.map((portions) => ({
  value: String(portions),
  label: `${String(portions)} portions`,
}));

// Les portions d'un repas, dans la grille comme sur le menu affiché.
export function PortionsSelect({
  label,
  portions,
  disabled,
  onChange,
}: {
  // Nom accessible : il dit de quel repas il s'agit.
  label: string;
  portions: number;
  disabled: boolean;
  onChange: (portions: number) => void;
}) {
  return (
    <NativeSelect
      className="fmh-portions"
      size="xs"
      aria-label={label}
      data={OPTIONS}
      value={String(portions)}
      disabled={disabled}
      onChange={(event) => {
        onChange(Number(event.currentTarget.value));
      }}
    />
  );
}
