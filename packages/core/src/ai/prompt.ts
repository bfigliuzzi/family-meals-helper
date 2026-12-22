import { CATEGORIES } from "../domain/ingredient.ts";
import type { IngredientRef } from "../domain/ingredient.ts";
import type { Finding } from "../domain/finding.ts";
import {
  DINNER_DAYS,
  DAY_LABELS,
  SESSION_DAY_LABELS,
  daysAfterSession,
  dishLetter,
} from "../domain/menu.ts";
import type { Menu, SessionDay } from "../domain/menu.ts";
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
    "`meals` : le repas du plat, un seul par plat. `day` : mon, tue, wed, thu, fri, un jour différent par plat. `time` : dinner.",
    "`unit` : g, ml, piece.",
    "`form` : fresh, canned, frozen, dry.",
    `Emploie exactement un nom de la liste ci-dessous et mets \`category\` à null ; sinon donne \`category\` parmi : ${CATEGORIES.join(", ")}.`,
    `Les accompagnements préparés le soir même sont des ingrédients du plat avec \`sameDay\` à true ; tous les autres ont \`sameDay\` à false. ${PASTA_SESSION_EXCEPTION_FR}`,
    `\`phases\` : les grandes phases du plat pendant la session de cuisine (préparation, cuisson), pas ce qui se fait le soir même. Un plat dont tous les ingrédients sont \`sameDay\` a \`phases\` vide. Pas plus de ${MAX_SESSION_PHASES} phases pour tout le menu.`,
    `\`id\` : lettre du plat et numéro (a1, a2, b1…), unique dans le menu. \`minutes\` : nombre entier de minutes, de 1 à ${MAX_PHASE_MINUTES}.`,
    `\`appliance\` : ${["none (à la main, ou attente comme une marinade)", ...availableApplianceIds(equipment)].join(", ")}.`,
    "`attended` : true si la phase t'occupe tout du long (éplucher, couper, saisir, mixer), false si l'appareil tourne seul (four, mijotage, vapeur).",
    `\`after\` : les \`id\` des phases qui doivent être finies avant, de ce plat ou d'un autre. Une préparation commune à deux plats est une seule phase, dont l'autre plat dépend. Au plus ${MAX_SESSION_PHASES} id.`,
    "Une phase occupe une seule place d'un seul appareil pendant toute sa durée : deux plats au four font deux phases, trois casseroles sur la plaque font trois phases.",
    equipment.some((spec) => spec.id === "oven")
      ? "Si un plat passe au four, ajoute une seule phase « Préchauffer le four » (oven, attended false, 15 minutes) dans le premier plat qui l'utilise, et mets son id dans le after de toutes les cuissons au four, de tous les plats. Ne compte ni le refroidissement, ni la vaisselle."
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

export function buildUserPrompt(input: {
  request: string;
  exclusions: readonly string[];
  month: Month;
  sessionDay: SessionDay;
  dinners: number;
  // Le nombre vient d'un champ de l'utilisateur : un autre nombre écrit dans la demande ne compte pas.
  dinnersFixed?: boolean;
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
          `Plats du menu courant, avec la lettre que voit l'utilisateur : ${revision.current.dishes.map((dish, index) => `${dishLetter(index)}. ${printable(dish.name)} (${DAY_LABELS[dish.meals[0].day]})`).join(" ; ")}.`,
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
  lines.push(`Nombre de dîners : ${input.dinners}`);
  if (input.dinnersFixed === true) {
    lines.push(
      "Ce nombre est fixé par l'utilisateur : un autre nombre de dîners écrit dans la demande ou dans un message ne compte pas.",
    );
  }
  if (revision !== undefined && revision.current.dishes.length !== input.dinners) {
    lines.push(
      `Le menu passe de ${revision.current.dishes.length} à ${input.dinners} dîners : ajoute ou retire des plats en gardant les épinglés.`,
    );
  }
  if (input.budget !== undefined) lines.push(budgetPromptLine(input.budget));
  lines.push(
    `Mois : ${monthName(input.month)}`,
    `Session de cuisine : ${SESSION_DAY_LABELS[input.sessionDay]}. Jours écoulés au dîner : ${DINNER_DAYS.map((day) => `${DAY_LABELS[day]} ${daysAfterSession(input.sessionDay, day)}`).join(", ")}.`,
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
