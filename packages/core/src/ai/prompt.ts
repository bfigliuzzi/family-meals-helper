import { CATEGORIES } from "../domain/ingredient.ts";
import type { IngredientRef } from "../domain/ingredient.ts";
import type { Finding } from "../domain/finding.ts";
import {
  DAYS,
  DAY_LABELS,
  MAX_BATCH_MEALS,
  MAX_MEALS_PER_DISH,
  EXPRESS_MAX_ATTENDED_MINUTES,
  EXPRESS_MAX_MINUTES,
  MEAL_TIMES,
  MEAL_TIME_LABELS,
  daysAfterSession,
  dishLetter,
  dishMealsLabel,
  isExpressMeal,
  mealKey,
  mealLabel,
  sortMeals,
  menuMeals,
} from "../domain/menu.ts";
import type { Day, Meal, Menu } from "../domain/menu.ts";
import type { Equipment } from "../equipment/household.ts";
import { availableApplianceIds, equipmentPromptLines } from "../equipment/household.ts";
import { MAX_PHASE_MINUTES, MAX_SESSION_PHASES } from "../scheduling/plan-session.ts";
import { balancePromptLines } from "../rules/balance-table.ts";
import {
  PASTA_SESSION_EXCEPTION_FR,
  conservationPromptLines,
} from "../rules/conservation-table.ts";
import { monthName } from "../season/months.ts";
import type { Month } from "../season/months.ts";
import type { PastMenu } from "./compose.ts";
import { budgetPromptLine } from "../pricing/cost-text.ts";
import { COMPOSITION_RULES_FR } from "./composition-rules.ts";
import { printable } from "./printable.ts";

// `instructions` : les consignes à l'IA (le texte d'origine tant que l'utilisateur n'en a pas donné d'autres). Tout le
// reste est fixe : le code le relit ou le vérifie.
export function buildSystemPrompt(
  refs: readonly IngredientRef[],
  equipment: Equipment,
  instructions: string = COMPOSITION_RULES_FR,
): string {
  const names = refs.map((ref) => ref.name).sort();
  const format = [
    'Réponds uniquement par un objet JSON {"note","dishes":[{"name","meals":[{"day","time"}],"requested","ingredients":[{"name","qty","unit","form","category","sameDay"}],"phases":[{"id","description","minutes","appliance","attended","after"}]}]}, sans texte autour.',
    "`requested` : true seulement pour un plat que la demande ou le nouveau message nomme (« un bœuf bourguignon »), false sinon.",
    "`note` : une ou deux phrases pour l'utilisateur, en français : ce que tu proposes ou ce que tu as changé. Si tu as dû changer un autre plat que celui visé, nomme-le et dis pourquoi.",
    `\`meals\` : les repas du plat, pris dans les « Repas à couvrir » de la demande ; chaque repas de cette liste a exactement un plat. Un plat en batch cook sert à ${MAX_MEALS_PER_DISH} repas au plus, jamais deux repas qui se suivent dans cette liste à un jour d'écart au plus ; un repas minute a toujours son propre plat. Donne un plat à chaque repas : un plat n'en sert deux que s'il y a plus de ${MAX_BATCH_MEALS} repas en batch cook, ou si la demande le veut. Un menu a ${MAX_BATCH_MEALS} plats en batch cook au plus. \`day\` : ${DAYS.join(", ")}. \`time\` : ${MEAL_TIMES.map((time) => `${time} (${MEAL_TIME_LABELS[time]})`).join(", ")}. Un déjeuner suit les mêmes règles qu'un dîner.`,
    `Les « Repas à couvrir » de la demande l'emportent sur les consignes ci-dessus : ce sont les seuls jours et repas du menu. Chaque repas y est suivi de son nombre de portions adultes pleines : les quantités d'un plat sont pour toutes ses portions (la somme de ses repas).`,
    "Un repas est en batch cook, sauf s'il est marqué « repas minute ». Un repas minute est cuisiné juste avant de manger, hors de la session de cuisine : son plat n'a que ce repas, tous ses ingrédients ont `sameDay` à true, et les consignes sur la session, la conservation et le réchauffage ne le concernent pas. Ses `phases` sont les étapes de sa cuisson ce jour-là, au moins une, avec leur durée ; leurs `after` restent dans ce plat ; elles ne comptent pas dans les 3 h. Il peut utiliser au plus un appareil d'appoint par repas minute, en plus de celui de la session.",
    "`unit` : g, ml, piece.",
    "`form` : fresh, canned, frozen, dry.",
    `Emploie exactement un nom de la liste ci-dessous et mets \`category\` à null ; sinon donne \`category\` parmi : ${CATEGORIES.join(", ")}.`,
    `Les accompagnements préparés le jour même sont des ingrédients du plat avec \`sameDay\` à true ; tous les autres ont \`sameDay\` à false. ${PASTA_SESSION_EXCEPTION_FR}`,
    `\`phases\` : les grandes phases du plat pendant la session de cuisine (préparation, cuisson), pas ce qui se fait le jour même. Un plat dont tous les ingrédients sont \`sameDay\` a \`phases\` vide. Pas plus de ${MAX_SESSION_PHASES} phases pour tout le menu.`,
    `\`id\` : lettre du plat et numéro (a1, a2, b1…), unique dans le menu. \`minutes\` : nombre entier de minutes, de 1 à ${MAX_PHASE_MINUTES}.`,
    `\`appliance\` : ${["none (à la main, ou attente comme une marinade)", ...availableApplianceIds(equipment)].join(", ")}.`,
    "`attended` : true si la phase t'occupe tout du long (éplucher, couper, saisir, mixer), false si l'appareil tourne seul (four, mijotage, vapeur).",
    `\`after\` : les \`id\` des phases qui doivent être finies avant, de ce plat ou d'un autre. Une préparation commune à deux plats est une seule phase, dont l'autre plat dépend. Au plus ${MAX_SESSION_PHASES} id.`,
    "Une phase occupe une seule place d'un seul appareil pendant toute sa durée : deux plats au four font deux phases, trois casseroles sur la plaque font trois phases.",
    equipment.some((spec) => spec.id === "oven")
      ? "Si un plat passe au four, ajoute une seule phase « Préchauffer le four » (oven, attended false, 15 minutes) dans le premier plat qui l'utilise, et mets son id dans le after de toutes les cuissons au four, de tous les plats en batch cook. Ne compte ni le refroidissement, ni la vaisselle."
      : "Ne compte ni le refroidissement, ni la vaisselle.",
    "Liste aussi la matière grasse, le bouillon et les épices qui servent pendant la session, avec leur quantité (par exemple huile d'olive 30 ml) : les étapes les citeront.",
    "Aucun ingrédient exclu dans le menu, y compris dans les accompagnements. Ni le nom d'un plat ni la description d'une phase ne cite un ingrédient exclu, même précédé de « sans ».",
  ].join("\n");
  return [
    instructions,
    "",
    conservationPromptLines(refs).join("\n"),
    "",
    balancePromptLines().join("\n"),
    "",
    equipmentPromptLines(equipment).join("\n"),
    "",
    format,
    "",
    `Ingrédients connus : ${names.join(", ")}.`,
  ].join("\n");
}

// Un menu redonné à l'IA, sous la forme de sa réponse : de chaque repas, le jour et le moment seulement.
function replyMenuJson(menu: Menu): string {
  return JSON.stringify({
    dishes: menu.dishes.map((dish) => ({
      ...dish,
      meals: dish.meals.map(({ day, time }) => ({ day, time })),
    })),
  });
}

// Un repas du menu courant dont la grille a changé le mode.
function modeChanged(menu: Menu, meals: readonly Meal[]): boolean {
  const modes = new Map(meals.map((meal) => [mealKey(meal), meal.mode]));
  return menuMeals(menu).some((meal) => (modes.get(mealKey(meal)) ?? meal.mode) !== meal.mode);
}

// Le menu couvre les repas de la grille, ni plus ni moins.
function coversMeals(menu: Menu, meals: readonly Meal[]): boolean {
  const keys = (list: readonly Meal[]): string => list.map(mealKey).sort().join(" ");
  return keys(menuMeals(menu)) === keys(meals);
}

export function findingLine(finding: Finding, menu: Menu | null): string {
  const dish = finding.dish === null ? undefined : menu?.dishes[finding.dish];
  if (finding.dish === null || dish === undefined) {
    return `- [${finding.level}] [${finding.rule}] ${finding.message}`;
  }
  return `- [${finding.level}] [${finding.rule}] plat ${dishLetter(finding.dish)} « ${dish.name} » : ${finding.message}`;
}

const MAX_CONVERSATION_MESSAGES = 10;
const MAX_MESSAGE_CHARS = 300;
const MAX_HISTORY_MENUS = 5;

// Résumé de la conversation donné à l'IA : les 10 derniers messages de l'utilisateur, chacun coupé à 300 caractères.
export function conversationLines(messages: readonly string[]): string[] {
  return messages.slice(-MAX_CONVERSATION_MESSAGES).map((message) => {
    const chars = Array.from(printable(message));
    const text =
      chars.length > MAX_MESSAGE_CHARS
        ? `${chars.slice(0, MAX_MESSAGE_CHARS).join("")}…`
        : chars.join("");
    return `- ${text}`;
  });
}

// Ajoutée à la demande dès qu'un repas est express : le code recalcule les deux durées depuis les `phases`.
export const EXPRESS_PROMPT_LINE = `Repas express : ${EXPRESS_MAX_ATTENDED_MINUTES} min de travail à la main au plus, à table en ${EXPRESS_MAX_MINUTES} min au plus, cuisson comprise. Le code les calcule depuis les \`phases\` du plat : le travail à la main est la somme des phases \`attended\`.`;

export function buildUserPrompt(input: {
  request: string;
  exclusions: readonly string[];
  month: Month;
  sessionDay: Day;
  // La grille : les repas à couvrir.
  meals: readonly Meal[];
  inSeason: readonly string[];
  // Plafond en euros pour toute la liste de courses ; absent : pas de plafond.
  budget?: number;
  previous?: { menu: Menu | null; rawText: string; findings: readonly Finding[] };
  pinned?: readonly string[];
  history?: readonly PastMenu[];
  revision?: { initialRequest: string; current: Menu; conversation: readonly string[] };
}): string {
  const { revision } = input;
  const lines =
    revision === undefined
      ? [`Demande : ${input.request}`]
      : [
          `Demande d'origine : ${revision.initialRequest}`,
          `Menu courant : ${replyMenuJson(revision.current)}`,
          `Plats du menu courant, avec la lettre que voit l'utilisateur : ${revision.current.dishes.map((dish, index) => `${dishLetter(index)}. ${printable(dish.name)} (${dishMealsLabel(dish, input.sessionDay)})`).join(" ; ")}.`,
          "Une lettre dans le nouveau message désigne le plat qui porte cette lettre dans cette liste. Une lettre dans un message plus ancien visait le menu affiché à ce moment-là, qui a pu changer depuis.",
          ...(revision.conversation.length === 0
            ? []
            : [
                "Conversation (messages précédents) :",
                ...conversationLines(revision.conversation),
              ]),
          `Nouveau message : ${input.request}`,
          "Modifie le menu courant selon le nouveau message : ne change que ce qu'il vise, sauf si une règle l'exige (dis-le dans `note`). Renvoie le menu complet.",
        ];
  const meals = sortMeals(input.meals, input.sessionDay);
  const batch = meals.filter((meal) => meal.mode === "batch");
  const minSharedDishes = batch.length - MAX_BATCH_MEALS;
  lines.push(
    `Repas à couvrir (${meals.length}), ${minSharedDishes > 0 ? "certains servis par le même plat" : "un plat chacun"} : ${meals.map((meal) => `${mealLabel(meal)} (${meal.day}, ${meal.time}${meal.mode === "minute" ? `, repas minute${isExpressMeal(meal) ? " express" : ""}` : ""}) : ${meal.portions} portions`).join(" ; ")}.`,
    "Cette liste l'emporte sur les consignes, la demande et les messages : un autre nombre de repas ou d'autres jours écrits ne comptent pas.",
  );
  if (minSharedDishes > 0) {
    lines.push(
      `${batch.length} repas en batch cook pour ${MAX_BATCH_MEALS} plats au plus : sers au moins ${minSharedDishes} ${minSharedDishes > 1 ? "plats" : "plat"} à deux repas.`,
    );
  }
  if (meals.some(isExpressMeal)) lines.push(EXPRESS_PROMPT_LINE);
  if (revision !== undefined && !coversMeals(revision.current, meals)) {
    lines.push(
      "Le menu courant ne couvre pas ces repas-là : ajoute, retire ou déplace des plats pour suivre la liste, en gardant les épinglés.",
    );
  }
  if (revision !== undefined && modeChanged(revision.current, meals)) {
    lines.push("Le mode de certains repas a changé : réécris leur plat pour ce mode.");
  }
  if (input.budget !== undefined) lines.push(budgetPromptLine(input.budget));
  lines.push(
    `Mois : ${monthName(input.month)}`,
    batch.length === 0
      ? "Pas de session de cuisine : tous les repas sont des repas minute. N'en parle pas dans `note`."
      : `Session de cuisine : ${DAY_LABELS[input.sessionDay]}. Jours écoulés à chaque repas : ${batch
          .map((meal) => `${mealLabel(meal)} ${daysAfterSession(input.sessionDay, meal.day)}`)
          .join(", ")}.`,
    `De saison ce mois-ci (fruits et légumes frais) : ${input.inSeason.join(", ")}`,
    `Ingrédients exclus : ${input.exclusions.length === 0 ? "aucun" : input.exclusions.join(", ")}`,
  );
  if (input.pinned !== undefined && input.pinned.length > 0) {
    lines.push(`Plats épinglés, à garder sous ce nom : ${input.pinned.map(printable).join(", ")}.`);
  }
  if (input.history !== undefined && input.history.length > 0) {
    lines.push(
      "Plats des semaines passées, à ne pas reprendre sauf si la demande les nomme :",
      ...input.history
        .slice(0, MAX_HISTORY_MENUS)
        .map((menu) => `${printable(menu.date)} : ${menu.dishes.map(printable).join(", ")}`),
    );
  }
  const { previous } = input;
  if (previous !== undefined) {
    lines.push(
      "",
      previous.menu === null
        ? `Ta réponse précédente était illisible : ${previous.rawText.slice(0, 2000)}`
        : `Ton menu précédent : ${replyMenuJson(previous.menu)}`,
      "Constats à corriger :",
      ...previous.findings.map((finding) => findingLine(finding, previous.menu)),
      "Corrige tous les [error]. Pour chaque [warning], corrige si tu le peux sans créer d'[error] et sans retirer un plat que la demande nomme.",
      "Renvoie le menu complet corrigé ; ne change que ce qu'il faut.",
    );
  }
  return lines.join("\n");
}
