import { z } from "zod";
import { COMPOSITION_RULES_FR, MAX_INSTRUCTIONS_LENGTH } from "../ai/composition-rules.ts";
import { DEFAULT_MODEL } from "../ai/model.ts";
import { APPLIANCES } from "../domain/menu.ts";
import { APPLIANCE_LABELS, HOUSEHOLD_EQUIPMENT } from "../equipment/household.ts";
import type { Equipment } from "../equipment/household.ts";
import { normalizeName } from "../ingredients/normalize.ts";
import type { SettingsStore } from "../ports/settings-store.ts";

export const MAX_SLOTS = 10;
export const MAX_TERM_LENGTH = 60;
export const MAX_REASON_LENGTH = 120;
export const MAX_MODEL_LENGTH = 100;
export const MAX_API_KEY_LENGTH = 500;
export const MAX_EXCLUSIONS = 200;
// Même valeur que MAX_DOCUMENT_BYTES dans apps/desktop/src-tauri/src/settings_db.rs : au-delà, la commande
// d'écriture refuse le document. Le pire document valide reste sous cette limite : un terme et une raison
// remplis de caractères de contrôle (6 octets chacun en JSON, `\u0001`) font au plus (60 + 120) × 6 = 1 080
// octets, soit 200 × 1 120 octets environ pour 200 aliments, bien sous 256 Kio (voir settings.test.ts).
export const MAX_DOCUMENT_BYTES = 256 * 1024;

// Version du document. Tout changement de forme (champ ajouté, renommé ou retypé) la monte d'un cran et ajoute
// dans `upgrade` une transformation explicite depuis la version précédente.
// Version 2 : `instructions` (les consignes permanentes, §5.5).
// Version 3 : `instructionsBase` (l'empreinte du texte d'origine sous lequel `instructions` a été écrit).
export const SETTINGS_VERSION = 3;

export const FUTURE_VERSION_ERROR = "Ces réglages viennent d'une version plus récente de l'app.";

const SLOTS_ERROR = `Un nombre entier de 1 à ${MAX_SLOTS}.`;

export const ExclusionSettingSchema = z.object(
  {
    // La comparaison de `checkExclusions` se fait sur `normalizeName` : un terme sans lettre après cette
    // normalisation (« !!! », « 豆腐 », « ß ») serait ignoré en silence.
    term: z
      .string({ error: "Écrivez le nom d'un aliment." })
      .trim()
      .min(1, { error: "Écrivez le nom d'un aliment.", abort: true })
      .max(MAX_TERM_LENGTH, { error: `${MAX_TERM_LENGTH} caractères au plus.`, abort: true })
      .refine((term) => /[a-z]/.test(normalizeName(term)), {
        error: "Écrivez le nom avec des lettres de l'alphabet latin.",
      }),
    reason: z
      .string({ error: "La raison est illisible." })
      .trim()
      .max(MAX_REASON_LENGTH, { error: `${MAX_REASON_LENGTH} caractères au plus.` }),
  },
  { error: "Un aliment à éviter est illisible." },
);

export const ApplianceSettingSchema = z.object(
  {
    id: z
      .enum(APPLIANCES, { error: "Appareil inconnu." })
      .exclude(["none"], { error: "Appareil inconnu." }),
    available: z.boolean({ error: "La disponibilité d'un appareil est illisible." }),
    slots: z
      .number({ error: SLOTS_ERROR })
      .int({ error: SLOTS_ERROR })
      .min(1, { error: SLOTS_ERROR })
      .max(MAX_SLOTS, { error: SLOTS_ERROR }),
  },
  { error: "Un appareil est illisible." },
);

const ExclusionsSchema = z
  .array(ExclusionSettingSchema, { error: "La liste des aliments à éviter est illisible." })
  .max(MAX_EXCLUSIONS, { error: `${MAX_EXCLUSIONS} aliments au plus.` })
  .superRefine((exclusions, ctx) => {
    const seen = new Set<string>();
    for (const [index, exclusion] of exclusions.entries()) {
      if (typeof exclusion.term !== "string") continue;
      const key = normalizeName(exclusion.term);
      if (key === "") continue;
      if (seen.has(key)) {
        ctx.addIssue({
          code: "custom",
          message: `« ${exclusion.term} » est déjà dans la liste.`,
          path: [index, "term"],
        });
      }
      seen.add(key);
    }
  });

const EquipmentSchema = z
  .array(ApplianceSettingSchema, { error: "La liste des appareils est illisible." })
  .superRefine((equipment, ctx) => {
    const seen = new Set<string>();
    for (const [index, appliance] of equipment.entries()) {
      if (seen.has(appliance.id)) {
        ctx.addIssue({
          code: "custom",
          message: `Appareil en double : ${APPLIANCE_LABELS[appliance.id]}.`,
          path: [index, "id"],
        });
      }
      seen.add(appliance.id);
    }
  });

// Les consignes permanentes : `null` tant que l'utilisateur n'a rien changé (c'est alors le texte d'origine de
// l'app, qui peut changer d'une version à l'autre), sinon son texte, gardé tel quel.
const InstructionsSchema = z
  .string({ error: "Les consignes à l'IA sont illisibles." })
  .max(MAX_INSTRUCTIONS_LENGTH, { error: "4 000 caractères au plus.", abort: true })
  .refine((text) => text.trim() !== "", {
    error: "Les consignes ne peuvent pas être vides. Utilisez « Rétablir le texte d'origine ».",
  })
  .nullable();

// L'empreinte du texte d'origine de l'app au moment où l'utilisateur a modifié ses consignes : `null` tant que
// `instructions` est `null`. Quand l'app change son texte d'origine, l'empreinte enregistrée ne correspond plus
// (`originalTextChanged`). Une empreinte plutôt que le texte : le document reste petit.
const InstructionsBaseSchema = z
  .string({ error: "Les consignes à l'IA sont illisibles." })
  .max(40)
  .nullable();

export const SettingsSchema = z
  .object(
    {
      version: z.literal(SETTINGS_VERSION, {
        error: "La version des réglages est absente ou inconnue.",
      }),
      exclusions: ExclusionsSchema,
      equipment: EquipmentSchema,
      instructions: InstructionsSchema,
      instructionsBase: InstructionsBaseSchema,
      model: z
        .string({ error: "Écrivez l'identifiant d'un modèle." })
        .trim()
        .min(1, { error: "Écrivez l'identifiant d'un modèle.", abort: true })
        .max(MAX_MODEL_LENGTH, { error: `${MAX_MODEL_LENGTH} caractères au plus.`, abort: true })
        .regex(/^[A-Za-z0-9][A-Za-z0-9._:-]*$/, {
          error: "Lettres sans accent, chiffres, « . », « - », « _ » ou « : » seulement.",
        }),
    },
    { error: "Le document des réglages est illisible." },
  )
  .refine((data) => data.instructionsBase === null || data.instructions !== null, {
    error: "Les consignes à l'IA sont illisibles.",
    path: ["instructionsBase"],
  });

export type ExclusionSetting = Readonly<z.infer<typeof ExclusionSettingSchema>>;
export type ApplianceSetting = Readonly<z.infer<typeof ApplianceSettingSchema>>;
export interface Settings {
  readonly version: typeof SETTINGS_VERSION;
  readonly exclusions: readonly ExclusionSetting[];
  readonly equipment: readonly ApplianceSetting[];
  // Consignes permanentes (§5.5) ; `null` : le texte d'origine de l'app. Voir `instructionsText`.
  readonly instructions: string | null;
  // Empreinte du texte d'origine sous lequel `instructions` a été écrit ; `null` si `instructions` est `null`.
  readonly instructionsBase: string | null;
  readonly model: string;
}

export interface SettingsIssue {
  readonly path: readonly (string | number)[];
  readonly message: string;
}

// Un objet neuf à chaque appel : l'état de l'écran le modifie par copie.
export function defaultSettings(): Settings {
  return {
    version: SETTINGS_VERSION,
    exclusions: [],
    equipment: HOUSEHOLD_EQUIPMENT.map((spec) => ({
      id: spec.id,
      available: true,
      slots: spec.slots,
    })),
    instructions: null,
    instructionsBase: null,
    model: DEFAULT_MODEL,
  };
}

// Ajoute, dans l'ordre de la table du code, les appareils absents du document (appareil ajouté au code après
// l'enregistrement) : l'écran affiche toujours tous les appareils.
function completeEquipment(equipment: readonly ApplianceSetting[]): ApplianceSetting[] {
  const known = new Set(equipment.map((appliance) => appliance.id));
  const missing = defaultSettings().equipment.filter((appliance) => !known.has(appliance.id));
  return [...equipment, ...missing];
}

function completed(data: z.infer<typeof SettingsSchema>): Settings {
  const { version, exclusions, equipment, instructions, instructionsBase, model } = data;
  return {
    version,
    exclusions,
    equipment: completeEquipment(equipment),
    instructions,
    instructionsBase,
    model,
  };
}

export function validateSettings(
  candidate: unknown,
): { ok: true; settings: Settings } | { ok: false; issues: SettingsIssue[] } {
  const parsed = SettingsSchema.safeParse(candidate);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.map((part) => (typeof part === "symbol" ? String(part) : part)),
        message: issue.message,
      })),
    };
  }
  return { ok: true, settings: completed(parsed.data) };
}

function futureVersion(candidate: unknown): boolean {
  if (typeof candidate !== "object" || candidate === null || !("version" in candidate))
    return false;
  const { version } = candidate;
  return typeof version === "number" && Number.isInteger(version) && version > SETTINGS_VERSION;
}

// Amène un document lu à la forme courante : version 1 → 2 ajoute `instructions` (null : texte d'origine) ;
// version 2 → 3 ajoute `instructionsBase`, l'empreinte du texte d'origine actuel pour un texte déjà modifié (on ne
// sait pas sous quel texte il a été écrit : pas de signalement). Un document d'une autre forme passe tel quel et
// échoue à la validation.
function upgrade(candidate: unknown): unknown {
  if (typeof candidate !== "object" || candidate === null) return candidate;
  if (!("version" in candidate)) return candidate;
  let document: object = candidate;
  if (candidate.version === 1) document = { ...document, version: 2, instructions: null };
  if ("version" in document && document.version === 2) {
    const instructions = "instructions" in document ? document.instructions : null;
    document = {
      ...document,
      version: 3,
      instructionsBase: instructions === null ? null : originalFingerprint(),
    };
  }
  return document;
}

const UNREADABLE = "Les réglages enregistrés sont illisibles.";

// En cas d'échec : `error` est la phrase française, `detail` le détail technique (ou null). Une erreur du store
// n'est pas attrapée : elle remonte, et l'écran la distingue d'un document illisible.
export async function loadSettings(
  store: SettingsStore,
): Promise<{ ok: true; settings: Settings } | { ok: false; error: string; detail: string | null }> {
  const text = await store.read();
  if (text === null) return { ok: true, settings: defaultSettings() };
  let candidate: unknown;
  try {
    candidate = JSON.parse(text);
  } catch (error) {
    const detail = error instanceof Error ? error.message : "texte invalide";
    return { ok: false, error: UNREADABLE, detail };
  }
  if (futureVersion(candidate)) return { ok: false, error: FUTURE_VERSION_ERROR, detail: null };
  const parsed = SettingsSchema.safeParse(upgrade(candidate));
  if (!parsed.success) {
    return { ok: false, error: UNREADABLE, detail: z.prettifyError(parsed.error) };
  }
  return { ok: true, settings: completed(parsed.data) };
}

// Les réglages d'équipement appliqués à la table du code : les appareils indisponibles sont retirés, la capacité
// est remplacée, l'ordre et les autres champs (`extra`, `uses`) viennent de la table. Un appareil absent des
// réglages garde les valeurs du code.
export function applyEquipmentSettings(
  base: Equipment,
  settings: readonly ApplianceSetting[],
): Equipment {
  const byId = new Map(settings.map((setting) => [setting.id, setting]));
  return Object.freeze(
    base.flatMap((spec) => {
      const setting = byId.get(spec.id);
      if (setting === undefined) return [Object.freeze({ ...spec })];
      if (!setting.available) return [];
      return [Object.freeze({ ...spec, slots: setting.slots })];
    }),
  );
}

// Le texte des consignes permanentes : celui de l'utilisateur, sinon le texte d'origine de l'app.
export function instructionsText(settings: Settings): string {
  return settings.instructions ?? COMPOSITION_RULES_FR;
}

// Empreinte FNV-1a 32 bits et longueur du texte d'origine : de quoi voir qu'il a changé, sans le stocker.
function fingerprint(text: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193) >>> 0;
  }
  return `${text.length}-${hash.toString(16)}`;
}

function originalFingerprint(): string {
  return fingerprint(COMPOSITION_RULES_FR);
}

// Enregistre un texte de consignes permanentes. Un texte égal à l'original n'est pas gardé (`null`) : tant que
// l'utilisateur ne l'a pas changé, il suit le texte de l'app. Un texte modifié garde l'empreinte sous laquelle il
// a été écrit pour la première fois : retoucher son texte ne fait pas disparaître le signalement, seul le
// rétablissement du texte d'origine le fait.
export function withInstructions(settings: Settings, text: string): Settings {
  if (text === COMPOSITION_RULES_FR)
    return { ...settings, instructions: null, instructionsBase: null };
  const base =
    settings.instructions !== null && settings.instructionsBase !== null
      ? settings.instructionsBase
      : originalFingerprint();
  return { ...settings, instructions: text, instructionsBase: base };
}

// Vrai quand les consignes sont celles de l'utilisateur et que le texte d'origine de l'app n'est plus celui sous
// lequel il les a écrites (§5.5). Des consignes jamais modifiées suivent l'app : jamais de signalement.
export function originalTextChanged(settings: Settings): boolean {
  return (
    settings.instructions !== null &&
    settings.instructionsBase !== null &&
    settings.instructionsBase !== originalFingerprint()
  );
}

// Ce que la composition lit des réglages : l'équipement réglé, les termes à éviter (dans l'ordre du document) et
// les consignes à l'IA.
export function compositionSettings(settings: Settings): {
  equipment: Equipment;
  exclusions: string[];
  rules: string;
} {
  return {
    equipment: applyEquipmentSettings(HOUSEHOLD_EQUIPMENT, settings.equipment),
    exclusions: settings.exclusions.map((exclusion) => exclusion.term),
    rules: instructionsText(settings),
  };
}

// Retire les aliments dont le terme normalisé égale celui du terme donné. Un terme absent rend un document égal.
export function removeExclusion(settings: Settings, term: string): Settings {
  const key = normalizeName(term);
  return {
    ...settings,
    exclusions: settings.exclusions.filter((exclusion) => normalizeName(exclusion.term) !== key),
  };
}

export function checkApiKey(raw: string): { ok: true; key: string } | { ok: false; error: string } {
  const key = raw.trim();
  if (key === "") return { ok: false, error: "Collez la clé avant d'enregistrer." };
  // Lettres sans accent, chiffres, « - » et « _ » : aucun échappement JSON ou JavaScript ne touche cet alphabet, donc
  // un encodage ajouté plus tard au texte que `ai_send` contrôle ne peut pas former la clé (`ai_transport.rs`). En
  // ASCII, 500 caractères font 500 octets, comme la borne de Rust (`check_secret`, même alphabet).
  if (!/^[A-Za-z0-9_-]+$/.test(key)) {
    return {
      ok: false,
      error:
        "La clé ne contient que des lettres sans accent, des chiffres, « - » et « _ », sans espace.",
    };
  }
  if (key.length > MAX_API_KEY_LENGTH) {
    return { ok: false, error: `Clé trop longue (${MAX_API_KEY_LENGTH} caractères au plus).` };
  }
  return { ok: true, key };
}
