import { z } from "zod";
import type { PastMenu } from "../ai/compose.ts";
import { instructionsProblem } from "../ai/composition-rules.ts";
import { MenuSchema, SESSION_DAYS } from "../domain/menu.ts";
import type { HistoryRow } from "../ports/history-store.ts";

const DATE_ERROR = "La date de l'entrée est illisible.";

// Une vraie date `AAAA-MM-JJ` : le 30 février et le 13e mois sont refusés (le Rust fait le même contrôle).
export function isRealDate(text: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (match === null) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  // `setFullYear` : `new Date(a, …)` lirait une année de 0 à 99 comme 1900 à 1999.
  const date = new Date(2000, 0, 1);
  date.setFullYear(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

const ENTRY_ERROR = "L'entrée de l'historique est illisible.";

// Les champs communs à toutes les versions.
const entryFields = {
  date: z.string({ error: DATE_ERROR }).refine(isRealDate, { error: DATE_ERROR }),
  request: z.string({ error: "La demande de l'entrée est illisible." }),
  sessionDay: z.enum(SESSION_DAYS, { error: "Le jour de session de l'entrée est inconnu." }),
  menu: MenuSchema,
  sheet: z.enum(["detail", "too-long", "fallback"], {
    error: "Le type de fiche de l'entrée est inconnu.",
  }),
};

// Document de `history.entry`, validé à la lecture. `version` change à toute modification de forme.
// Version 1 : l'entrée de base. Version 2 : en plus, les consignes de la conversation (§5.5), écrites seulement
// quand elles diffèrent des consignes permanentes ; une entrée de version 1 reste lisible telle quelle.
export const HistoryEntrySchema = z.discriminatedUnion(
  "version",
  [
    z.object({ version: z.literal(1), ...entryFields }, { error: ENTRY_ERROR }),
    z.object(
      {
        version: z.literal(2),
        ...entryFields,
        instructions: z
          .string({ error: "Les consignes de l'entrée sont illisibles." })
          .refine((text) => instructionsProblem(text) !== "too-long", {
            error: "Les consignes de l'entrée sont trop longues.",
            abort: true,
          })
          .refine((text) => instructionsProblem(text) !== "empty", {
            error: "Les consignes de l'entrée sont vides.",
          }),
      },
      { error: ENTRY_ERROR },
    ),
  ],
  {
    error: (issue) =>
      issue.code === "invalid_union" ? "La version de l'entrée est inconnue." : ENTRY_ERROR,
  },
);
export type HistoryEntry = z.infer<typeof HistoryEntrySchema>;

// Le message de tout refus à l'écriture, y compris ceux de `MenuSchema` (qu'on ne touche pas : ses messages repartent
// vers l'IA). `readHistory` n'a pas cette option : il jette le diagnostic et ne garde que le compte des refus.
const PARSE_OPTIONS = { error: () => "Entrée d'historique illisible." };

export interface HistoryItem {
  id: number;
  entry: HistoryEntry;
  checked: string;
}

// `AAAA-MM-JJ` en heure locale ; la date arrive en argument (port `Clock`).
export function localDateText(at: Date): string {
  const pad = (value: number, size: number): string => String(value).padStart(size, "0");
  return `${pad(at.getFullYear(), 4)}-${pad(at.getMonth() + 1, 2)}-${pad(at.getDate(), 2)}`;
}

export function serializeHistoryEntry(entry: HistoryEntry): string {
  return JSON.stringify(HistoryEntrySchema.parse(entry, PARSE_OPTIONS));
}

// Ne lève jamais : une ligne illisible (JSON cassé, version inconnue, menu ou date invalides) est comptée et
// ignorée, les autres gardent leur ordre.
export function readHistory(rows: readonly HistoryRow[]): {
  items: HistoryItem[];
  unreadable: number;
} {
  const items: HistoryItem[] = [];
  let unreadable = 0;
  for (const row of rows) {
    try {
      const parsed = HistoryEntrySchema.safeParse(JSON.parse(row.entry));
      if (parsed.success) items.push({ id: row.id, entry: parsed.data, checked: row.checked });
      else unreadable += 1;
    } catch {
      unreadable += 1;
    }
  }
  return { items, unreadable };
}

// Les plats des 5 derniers menus, donnés à l'IA (« ne les reprends pas »). `items` va du plus récent au plus ancien.
export function pastMenus(items: readonly { entry: HistoryEntry }[]): PastMenu[] {
  return items.slice(0, 5).map(({ entry }) => ({
    date: entry.date,
    dishes: entry.menu.dishes.map((dish) => dish.name),
  }));
}
