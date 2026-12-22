import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { MAX_INSTRUCTIONS_LENGTH } from "../ai/composition-rules.ts";
import { balancedMenu } from "../rules/fixtures/menus.ts";
import { minuteMeal } from "../domain/menu.ts";
import { MAX_CHECKED_BYTES, MAX_PDF_BYTES } from "../ports/history-store.ts";
import type { HistoryRow } from "../ports/history-store.ts";
import {
  HistoryEntrySchema,
  localDateText,
  pastMenus,
  readHistory,
  serializeHistoryEntry,
} from "./history.ts";
import type { HistoryEntry } from "./history.ts";

function entryOf(overrides: Partial<HistoryEntry> = {}): HistoryEntry {
  return {
    version: 3,
    date: "2026-11-16",
    request: "un bœuf bourguignon",
    sessionDay: "sun",
    menu: balancedMenu(),
    sheet: "detail",
    ...overrides,
  };
}

// Une entrée telle qu'écrite avant la version 3 : chaque plat porte un jour, pas de repas.
function oldEntry(version: 1 | 2, extra: Record<string, unknown> = {}): Record<string, unknown> {
  const { dishes } = balancedMenu();
  return {
    ...entryOf(),
    version,
    menu: { dishes: dishes.map(({ meals, ...dish }) => ({ ...dish, day: meals[0].day })) },
    ...extra,
  };
}

const row = (id: number, entry: string): HistoryRow => ({ id, entry, checked: "[]" });

describe("serializeHistoryEntry et readHistory", () => {
  it("aller-retour : l'entrée relue est celle qui a été écrite", () => {
    const entry = entryOf({ sheet: "too-long" });
    const { items, unreadable } = readHistory([row(3, serializeHistoryEntry(entry))]);
    expect(unreadable).toBe(0);
    expect(items).toEqual([{ id: 3, entry, checked: "[]" }]);
  });

  it("une ligne illisible, une version 4, un menu invalide, une date 2026-02-30 : 4 ignorées, les autres dans l'ordre", () => {
    const good = (id: number) => row(id, serializeHistoryEntry(entryOf()));
    const rows = [
      good(6),
      row(5, "{pas du json"),
      row(4, JSON.stringify({ ...entryOf(), version: 4 })),
      good(3),
      row(2, JSON.stringify({ ...entryOf(), menu: { dishes: "oups" } })),
      row(1, JSON.stringify({ ...entryOf(), date: "2026-02-30" })),
      good(0),
    ];
    const { items, unreadable } = readHistory(rows);
    expect(unreadable).toBe(4);
    expect(items.map((item) => item.id)).toEqual([6, 3, 0]);
  });

  it("écrit les repas de chaque plat", () => {
    const written = JSON.parse(serializeHistoryEntry(entryOf())) as HistoryEntry;
    expect(written.version).toBe(3);
    expect(written.menu.dishes[1]?.meals).toEqual([
      { day: "thu", time: "dinner", mode: "batch", portions: 4 },
    ]);
  });

  it("versions 1 et 2 : le jour de chaque plat devient un dîner en batch cook à 4 portions", () => {
    const { items, unreadable } = readHistory([
      row(2, JSON.stringify(oldEntry(2, { instructions: "Cuisine végétarien." }))),
      row(1, JSON.stringify(oldEntry(1))),
    ]);
    expect(unreadable).toBe(0);
    expect(items.map((item) => item.entry)).toEqual([
      entryOf({ instructions: "Cuisine végétarien." }),
      entryOf(),
    ]);
  });

  it("les consignes de la conversation font l'aller-retour", () => {
    const entry = entryOf({ instructions: "Cuisine végétarien." });
    const { items } = readHistory([row(1, serializeHistoryEntry(entry))]);
    expect(items.map((item) => item.entry)).toEqual([entry]);
  });

  it("version 2 sans consignes, ou avec des consignes vides ; version 3 avec des consignes vides, un plat sans repas : illisible", () => {
    const menu = balancedMenu();
    const noMeal = { dishes: menu.dishes.map((dish) => ({ ...dish, meals: [] })) };
    const rows = [
      row(4, JSON.stringify(oldEntry(2))),
      row(3, JSON.stringify(oldEntry(2, { instructions: "" }))),
      row(2, JSON.stringify({ ...entryOf(), instructions: "" })),
      row(1, JSON.stringify({ ...entryOf(), menu: noMeal })),
    ];
    expect(readHistory(rows)).toEqual({ items: [], unreadable: 4 });
  });

  it("ne lève jamais, même pour du texte qui n'est pas un objet", () => {
    for (const text of ["", "null", "3", "[]", '"x"', "{}"]) {
      expect(readHistory([row(1, text)])).toEqual({ items: [], unreadable: 1 });
    }
  });

  it("refuse d'écrire une entrée invalide", () => {
    expect(() => serializeHistoryEntry(entryOf({ date: "2026-13-01" }))).toThrow();
  });

  it("un menu invalide est refusé sans message anglais de Zod", () => {
    const broken = { ...entryOf(), menu: { dishes: "oups" } } as unknown as HistoryEntry;
    let messages: string[] = [];
    try {
      serializeHistoryEntry(broken);
    } catch (error) {
      messages = error instanceof z.ZodError ? error.issues.map((issue) => issue.message) : [];
    }
    expect(messages.length).toBeGreaterThan(0);
    for (const message of messages) {
      expect(message).not.toMatch(/Invalid|expected|Required|received/i);
      expect(message).toBe("Entrée d'historique illisible.");
    }
  });
});

describe("HistoryEntrySchema", () => {
  it("les consignes d'une entrée tiennent en MAX_INSTRUCTIONS_LENGTH caractères", () => {
    for (const entry of [entryOf(), oldEntry(2)]) {
      const withLength = (length: number) =>
        HistoryEntrySchema.safeParse({ ...entry, instructions: "a".repeat(length) }).success;
      expect(withLength(MAX_INSTRUCTIONS_LENGTH)).toBe(true);
      expect(withLength(MAX_INSTRUCTIONS_LENGTH + 1)).toBe(false);
    }
  });

  it("vraies dates seulement, années bissextiles comprises", () => {
    const dateOk = (date: string) => HistoryEntrySchema.safeParse({ ...entryOf(), date }).success;
    expect(dateOk("2024-02-29")).toBe(true);
    expect(dateOk("2026-11-16")).toBe(true);
    for (const bad of ["2025-02-29", "2026-02-30", "2026-13-01", "2026-1-1", "2026-11-00", "x"]) {
      expect(dateOk(bad), bad).toBe(false);
    }
  });

  it("accepte les sept jours de session en version 3, pas avant", () => {
    const ok = (value: unknown) => HistoryEntrySchema.safeParse(value).success;
    expect(ok({ ...entryOf(), sessionDay: "tue" })).toBe(true);
    expect(ok(oldEntry(1, { sessionDay: "tue" }))).toBe(false);
  });

  it("les messages sont en français", () => {
    const broken: Record<string, unknown> = {
      version: { ...entryOf(), version: 4 },
      "consignes absentes": oldEntry(2),
      "consignes vides": oldEntry(2, { instructions: "" }),
      "consignes trop longues": entryOf({
        instructions: "a".repeat(MAX_INSTRUCTIONS_LENGTH + 1),
      }),
      date: { ...entryOf(), date: "2026-02-30" },
      "date absente": { ...entryOf(), date: undefined },
      request: { ...entryOf(), request: 3 },
      sessionDay: { ...entryOf(), sessionDay: "xyz" },
      sheet: { ...entryOf(), sheet: "pdf" },
      "pas un objet": 3,
    };
    for (const [name, value] of Object.entries(broken)) {
      const result = HistoryEntrySchema.safeParse(value);
      expect(result.success, name).toBe(false);
      if (result.success) continue;
      for (const issue of result.error.issues) {
        expect(issue.message, name).not.toMatch(/Invalid|expected|Required|received/i);
        expect(issue.message.trim(), name).not.toBe("");
      }
    }
  });
});

describe("pastMenus", () => {
  it("7 entrées : les 5 premières, avec les noms des plats", () => {
    const items = Array.from({ length: 7 }, (_, index) => ({
      entry: entryOf({ date: `2026-11-${String(20 - index).padStart(2, "0")}` }),
    }));
    const result = pastMenus(items);
    expect(result).toHaveLength(5);
    expect(result[0]).toEqual({
      date: "2026-11-20",
      dishes: balancedMenu().dishes.map((dish) => dish.name),
    });
    expect(result[4]?.date).toBe("2026-11-16");
  });
});

describe("localDateText", () => {
  it("écrit la date locale AAAA-MM-JJ", () => {
    expect(localDateText(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(localDateText(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
  });
});

describe("MAX_PDF_BYTES", () => {
  it("est le même qu'en Rust (history.rs)", () => {
    const source = readFileSync(
      new URL("../../../../apps/desktop/src-tauri/src/history.rs", import.meta.url),
      "utf8",
    );
    const rust = /const MAX_PDF_BYTES: usize = ([\d* ]+);/.exec(source);
    expect(rust).not.toBeNull();
    const value = rust![1]!.split("*").reduce((product, part) => product * Number(part.trim()), 1);
    expect(value).toBe(MAX_PDF_BYTES);
  });
});

describe("MAX_CHECKED_BYTES", () => {
  it("est le même qu'en Rust (history.rs)", () => {
    const source = readFileSync(
      new URL("../../../../apps/desktop/src-tauri/src/history.rs", import.meta.url),
      "utf8",
    );
    const rust = /const MAX_CHECKED_BYTES: usize = ([\d* ]+);/.exec(source);
    expect(rust).not.toBeNull();
    const value = rust![1]!.split("*").reduce((product, part) => product * Number(part.trim()), 1);
    expect(value).toBe(MAX_CHECKED_BYTES);
  });
});

describe("repas express dans l'historique", () => {
  it("l'entrée le garde, et un repas sans l'option n'en gagne pas le champ", () => {
    const menu = balancedMenu();
    menu.dishes[0]!.meals = [{ ...minuteMeal("mon"), express: true }];
    const entry = entryOf({ menu });
    const [item] = readHistory([row(1, serializeHistoryEntry(entry))]).items;
    expect(item!.entry.menu.dishes[0]!.meals).toStrictEqual([
      { ...minuteMeal("mon"), express: true },
    ]);
    expect(item!.entry.menu.dishes[1]!.meals[0]).not.toHaveProperty("express");
  });
});
