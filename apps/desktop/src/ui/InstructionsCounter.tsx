import { Text } from "@mantine/core";
import { MAX_INSTRUCTIONS_LENGTH, instructionsProblem } from "core";

// « 4 000 » : espace comme séparateur, sans dépendre de la locale du moteur JavaScript.
function grouped(count: number): string {
  return String(count).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

// La ligne « N / 4 000 caractères » sous un champ de consignes ; rouge quand le texte est vide ou trop long.
export function InstructionsCounter({ text }: { text: string }) {
  return (
    <Text size="xs" c={instructionsProblem(text) === null ? "dimmed" : "red"} ta="right" mt={4}>
      {grouped(text.length)} / {grouped(MAX_INSTRUCTIONS_LENGTH)} caractères
    </Text>
  );
}
