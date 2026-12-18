import type { Settings } from "../settings/settings.ts";
import { COMPOSITION_RULES_FR } from "./composition-rules.ts";

// Empreinte FNV-1a 32 bits et longueur du texte d'origine : de quoi voir qu'il a changé, sans le stocker.
function fingerprint(text: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193) >>> 0;
  }
  return `${text.length}-${hash.toString(16)}`;
}

// L'empreinte du texte d'origine de cette version de l'app.
export function originalFingerprint(): string {
  return fingerprint(COMPOSITION_RULES_FR);
}

// Vrai quand les consignes sont celles de l'utilisateur et que le texte d'origine de l'app n'est plus celui sous
// lequel il les a écrites (§5.5). Des consignes jamais modifiées suivent l'app : jamais de signalement.
export function originalTextChanged(
  settings: Pick<Settings, "instructions" | "instructionsBase">,
): boolean {
  return (
    settings.instructions !== null &&
    settings.instructionsBase !== null &&
    settings.instructionsBase !== originalFingerprint()
  );
}
