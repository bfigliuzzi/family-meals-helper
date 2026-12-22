import { CATEGORIES, CATEGORY_LABELS } from "../domain/ingredient.ts";
import type { Category, Form, IngredientRef } from "../domain/ingredient.ts";

// Données de conservation et de congélation (conception §6.1, §6.2). Durées au frigo : sources officielles
// françaises et européennes (`docs/research/conservation-sources-officielles.md`, OFF ci-dessous), qui l'emportent
// sur `docs/research/cuisine-addict-regles.md` (CA ci-dessous, avec la section ou la ligne), un blog. Plafond : 2 j
// pour tout ce qui est préparé d'avance (ANSES, « une durée inférieure à 3 jours est fréquemment recommandée » ;
// ministère de l'Agriculture, « maximum 48 heures »), plus court quand une source ou CA le dit. Congélation : CA.

// yes : se congèle ; poor : « +/- » ou « déconseillé » (CA §3.4) ; no : ne se congèle pas.
export type Freeze = "yes" | "poor" | "no";

// Le plafond ci-dessus, pour les restes d'un plat qu'aucun ingrédient ne limite.
export const MAX_FRIDGE_DAYS = 2;

export const FRIDGE_DAYS_BY_CATEGORY: Readonly<Record<Category, number | null>> = {
  // CA §3.2 plat cuisiné à base de poisson, crustacés cuits 1 à 2 j (sous le plafond OFF)
  fish: 1,
  "oily-fish": 1,
  seafood: 1,
  // Plafond OFF de 2 j (CA disait 2 à 5 j selon la famille). Aucune source officielle ne donne de durée par
  // famille pour un plat cuit maison : la règle générale s'applique (OFF §2).
  egg: 2,
  dairy: 2,
  potato: 2,
  cheese: 2,
  "red-meat": 2,
  pork: 2,
  "cured-meat": 2,
  poultry: 2,
  vegetable: 2,
  fruit: 2,
  pulse: 2,
  "whole-starch": 2,
  "refined-starch": 2,
  // Ne limitent pas la conservation d'un plat.
  fat: null,
  "herb-spice": null,
  condiment: null,
  sugar: null,
  other: null,
};

export const FREEZE_BY_CATEGORY: Readonly<Record<Category, Freeze>> = {
  // CA §3.4 poisson cuit oui ; CA ligne 293 : un produit cru décongelé puis cuit à cœur peut être recongelé
  fish: "yes",
  "oily-fish": "yes",
  seafood: "yes",
  egg: "yes", // CA §3.4 quiches oui
  // CA §3.4 béchamel, soupes avec crème +/-
  dairy: "poor",
  // CA ligne 255 : purée ou gratin déconseillé
  potato: "poor",
  // CA §3.4 gratins « sans le fromage de préférence »
  cheese: "poor",
  // CA §3.4 viande cuite oui
  "red-meat": "yes",
  pork: "yes",
  "cured-meat": "yes",
  poultry: "yes",
  // CA §3.4 légumes rôtis ou poêlés oui ; CA §1.6 « congeler les plats qui attendront plus de 4 jours »
  vegetable: "yes",
  fruit: "yes",
  pulse: "poor", // CA §3.4 déconseillé
  // CA §3.4 riz, pâtes non (CA §3.9 : conflit sur le riz, la valeur la plus prudente)
  "whole-starch": "no",
  "refined-starch": "no",
  fat: "yes",
  "herb-spice": "yes",
  condiment: "yes",
  sugar: "yes",
  other: "yes",
};

export interface Keeping {
  // Absent : valeur de la catégorie. `null` : ne limite pas la conservation.
  fridgeDays?: number | null;
  freeze?: Freeze;
}

// Exceptions par nom du référentiel (clé = `ref.name`), prioritaires sur la catégorie.
export const KEEPING_BY_NAME: Readonly<Record<string, Keeping>> = {
  // CA §3.2 champignons poêlés 1 à 2 j ; §3.7 « sous 24 à 48 h » ; §3.4 champignons cuits oui
  "champignon de Paris": { fridgeDays: 1, freeze: "yes" },
  // CA §3.2 légumes gorgés d'eau 2 j. Approximation retenue : source l.246 (non) contre l.264 sauce tomate
  // (oui) ; le code ne voit pas la cuisson.
  tomate: { fridgeDays: 2, freeze: "poor" },
  concombre: { fridgeDays: 2, freeze: "no" },
  // CA ligne 211 salade verte, crudités 2/3 j ; §3.2 salade lavée 3 à 4 j : la valeur la plus courte (§3.9) ;
  // ligne 245 salades vertes non
  laitue: { fridgeDays: 2, freeze: "no" },
  mâche: { fridgeDays: 2, freeze: "no" },
  // CA ligne 245 « choux à feuilles : non » (lecture prudente : chou vert, frisé, de Milan, chou rouge)
  "chou vert": { freeze: "no" },
  "chou rouge": { freeze: "no" },
  // §3.4 sauce tomate oui (durée : plafond OFF, CA disait 3 à 4 j)
  "tomate concassée": { freeze: "yes" },
  // CA ligne 272 fromages frais (durée : plafond OFF, CA disait 3 j)
  mozzarella: { freeze: "no" },
  ricotta: { freeze: "no" },
  "fromage de chèvre": { freeze: "no" },
  feta: { freeze: "no" },
  // CA §3.4 quinoa, boulgour +/- (durée : plafond OFF, CA disait 5 j)
  quinoa: { freeze: "poor" },
  boulgour: { freeze: "poor" },
  // OFF §2 : NHS, riz cuit « within 24 hours » (Bacillus cereus) ; CA disait 5 j
  "riz basmati": { fridgeDays: 1 },
  "riz complet": { fridgeDays: 1 },
  // Ne limitent pas (CA §3.4 quiches et tartes oui)
  farine: { fridgeDays: null, freeze: "yes" },
  pain: { fridgeDays: null, freeze: "yes" },
  "pâte brisée": { fridgeDays: null, freeze: "yes" },
  "pâte feuilletée": { fridgeDays: null, freeze: "yes" },
};

// Mots d'un ingrédient (cherchés en mots entiers, `sameDay` exclu) qui interdisent la congélation,
// connu ou non du référentiel. CA lignes 259, 262 et 272.
export const NOT_FREEZABLE_WORDS: readonly string[] = [
  "mayonnaise",
  "hollandaise",
  "tartare",
  "melon",
  "pastèque",
  "omelette",
  "œuf dur",
  "yaourt",
  "fromage frais",
  "fromage blanc",
  "faisselle",
];

// Pâtes (CA §1.5) : cuites le jour même, sauf dans un gratin, des lasagnes ou des cannelloni.
// Pâte identifiée : une de ces entrées du référentiel, ou un nom qui contient un mot de `PASTA_WORDS`.
export const PASTA_REF_NAMES: readonly string[] = ["pâtes", "pâtes complètes"];
export const PASTA_WORDS: readonly string[] = [
  "pâtes",
  "lasagne",
  "cannelloni",
  "macaroni",
  "spaghetti",
  "penne",
  "tagliatelle",
  "coquillette",
];
// Exception : le nom du plat ou de l'ingrédient contient un de ces mots.
export const PASTA_DISH_WORDS: readonly string[] = ["gratin", "lasagne", "cannelloni"];

// « a, b ou c ».
function orList(words: readonly string[]): string {
  return words.length <= 1
    ? words.join("")
    : `${words.slice(0, -1).join(", ")} ou ${words[words.length - 1]!}`;
}

// Phrase du prompt système, générée depuis PASTA_DISH_WORDS : le prompt et le contrôle ne divergent pas.
export const PASTA_SESSION_EXCEPTION_FR = `Seule exception : des pâtes se préparent pendant la session quand le nom du plat ou de l'ingrédient contient ${orList(PASTA_DISH_WORDS)}.`;
// Les pâtes d'un tel plat se congèlent mal plutôt que pas du tout : CA ligne 233 « Lasagnes cuites : Oui /
// déconseillée » (sources en désaccord, on garde le prudent « poor »).
export const PASTA_DISH_FREEZE: Freeze = "poor";

// Poisson et fruits de mer : seulement surgelés ou en conserve (décision de l'utilisateur, conception §6.3).
export const ALLOWED_FISH_FORMS: readonly Form[] = ["frozen", "canned"];

export const FRESH_FISH_CATEGORIES: readonly Category[] = ["fish", "oily-fish", "seafood"];

function labels(categories: readonly Category[]): string {
  return categories.map((category) => CATEGORY_LABELS[category]).join(", ");
}

function categoryOfName(refs: readonly IngredientRef[], name: string): Category | undefined {
  return refs.find((ref) => ref.name === name)?.category;
}

function namesWith(predicate: (keeping: Keeping) => boolean): string[] {
  return Object.entries(KEEPING_BY_NAME)
    .filter(([, keeping]) => predicate(keeping))
    .map(([name]) => name);
}

// Lignes du prompt système, générées à partir des tables ci-dessus : le prompt et le contrôle ne peuvent pas
// diverger.
export function conservationPromptLines(refs: readonly IngredientRef[]): string[] {
  const lines: string[] = [];
  const days = [
    ...new Set(
      CATEGORIES.map((category) => FRIDGE_DAYS_BY_CATEGORY[category]).filter(
        (value): value is number => value !== null,
      ),
    ),
  ].sort((a, b) => a - b);
  const byFamily = days.map(
    (count) =>
      `${count} j : ${labels(CATEGORIES.filter((category) => FRIDGE_DAYS_BY_CATEGORY[category] === count))}`,
  );
  const unlimited = CATEGORIES.filter((category) => FRIDGE_DAYS_BY_CATEGORY[category] === null);
  lines.push(
    `Durée au frigo d'un ingrédient préparé d'avance, par famille : ${byFamily.join(" ; ")}. Ne limitent pas la durée : ${labels(unlimited)}.`,
  );
  const exceptionDays = [
    ...new Set(
      namesWith((keeping) => typeof keeping.fridgeDays === "number").map(
        (name) => KEEPING_BY_NAME[name]!.fridgeDays as number,
      ),
    ),
  ].sort((a, b) => a - b);
  const byName = exceptionDays.map(
    (count) => `${count} j : ${namesWith((keeping) => keeping.fridgeDays === count).join(", ")}`,
  );
  lines.push(
    `Exceptions par ingrédient : ${byName.join(" ; ")}. Ne limitent pas la durée : ${namesWith((keeping) => keeping.fridgeDays === null).join(", ")}.`,
  );
  lines.push(
    "Un plat se garde aussi longtemps que son ingrédient préparé d'avance le plus fragile ; les ingrédients `sameDay` ne comptent pas.",
  );

  const freezeList = (level: Freeze): string => {
    const categories = CATEGORIES.filter((category) => FREEZE_BY_CATEGORY[category] === level);
    const names = namesWith((keeping) => keeping.freeze === level).filter((name) => {
      const category = categoryOfName(refs, name);
      return category === undefined || FREEZE_BY_CATEGORY[category] !== level;
    });
    const except = namesWith(
      (keeping) => keeping.freeze !== undefined && keeping.freeze !== level,
    ).filter((name) => {
      const category = categoryOfName(refs, name);
      return category !== undefined && FREEZE_BY_CATEGORY[category] === level;
    });
    const parts = [labels(categories), ...names];
    if (level === "no") parts.push(...NOT_FREEZABLE_WORDS);
    return `${parts.filter((part) => part !== "").join(", ")}${except.length === 0 ? "" : ` (sauf ${except.join(", ")})`}`;
  };
  const pastaException =
    "sauf les pâtes d'un gratin, de lasagnes ou de cannelloni (nom du plat ou de l'ingrédient) : se congèlent mal";
  lines.push(
    `Un plat servi après sa durée au frigo est congelé dès la fin de la session ; c'est interdit s'il contient un aliment qui ne se congèle pas : ${freezeList("no")} (${pastaException}). Évite en fin de semaine ce qui se congèle mal : ${freezeList("poor")}.`,
  );
  lines.push("Range les plats du plus fragile au moins fragile pour congeler le moins possible.");
  return lines;
}

// Consignes de sécurité, une règle par ligne. Texte fixe ; chaque ligne cite sa source, les numéros de ligne de
// `docs/research/cuisine-addict-regles.md`. La fiche les répartit en trois endroits : la mention de fin de plat
// (refroidir dès que c'est prêt, 2 h au plus), l'étape finale de rangement (jamais chaud au frigo, moyens de
// refroidir, congélation) et la note `SAFETY_NOTE_FR`.
export const SAFETY_RULES_FR: readonly string[] = [
  // l. 145 : jamais plus de 2 h à température ambiante, cru ou cuit
  "Refroidir et ranger chaque préparation dès qu'elle est prête, sans attendre la fin de la session : jamais plus de 2 h à température ambiante, cru ou cuit.",
  // l. 147 et 132 : pas de plat chaud au frigo
  "Ne pas mettre un plat chaud au frigo : le refroidir vite avant, sur une grille ou la casserole dans l'eau froide.",
  // l. 278
  "Ne congeler que des préparations complètement refroidies.",
  // l. 293
  "Ne jamais recongeler un plat décongelé.",
  // l. 143 : la cuisson ne prolonge pas la DLC
  "La cuisson ne prolonge pas la DLC : un plat ne se garde jamais au-delà de la date limite de ses produits, même si la durée affichée est plus longue.",
  // l. 144 et 148 : conditions des durées, et plus de prudence pour les personnes fragiles (l. 144)
  "Les durées supposent des produits frais, une chaîne du froid respectée, un frigo à 4 °C au plus et un plat qui n'a pas traîné. En cas d'odeur ou de goût bizarre, ne pas consommer. Plus de prudence pour les jeunes enfants, les personnes âgées ou malades.",
];

// Note de sécurité de la fiche, condensée en deux lignes. Mêmes sources que `SAFETY_RULES_FR` : l. 145 (chaque
// préparation rangée dès qu'elle est froide, 2 h au plus à température ambiante), l. 278 (congeler froid), l. 293 (ne
// jamais recongeler), l. 143 (DLC), l. 144 et 148 (produits frais, chaîne du froid respectée, frigo à 4 °C au plus,
// plat qui n'a pas traîné, odeur ou goût bizarre, personnes fragiles).
export const SAFETY_NOTE_FR =
  "Ranger chaque préparation dès qu'elle est froide, 2 h max à température ambiante · ne congeler que froid · ne jamais recongeler un plat décongelé · la cuisson ne prolonge pas la DLC des produits · durées valables pour des produits frais, une chaîne du froid respectée, un frigo à 4 °C au plus et un plat qui n'a pas traîné ; odeur ou goût bizarre : ne pas consommer ; prudence pour les jeunes enfants, les personnes âgées ou malades.";
