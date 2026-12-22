import { batchMeal, dinnersAfter } from "../domain/menu.ts";
import { describe, expect, it } from "vitest";
import type { Finding } from "../domain/finding.ts";
import type { Menu } from "../domain/menu.ts";
import { HOUSEHOLD_EQUIPMENT, equipmentPromptLines } from "../equipment/household.ts";
import { REFERENTIAL } from "../ingredients/referential.ts";
import { KEEPING_BY_NAME } from "../rules/conservation-table.ts";
import { MONTH_NAMES_FR } from "../season/months.ts";
import { balancedMenu } from "../rules/fixtures/menus.ts";
import { COMPOSITION_RULES_FR } from "./composition-rules.ts";
import { buildSystemPrompt, buildUserPrompt, conversationLines } from "./prompt.ts";

const base = {
  request: "un bœuf bourguignon, 5 dîners",
  exclusions: ["courgette", "poulet"],
  month: 11 as const,
  sessionDay: "sun" as const,
  meals: dinnersAfter("sun", 5),
  inSeason: ["potimarron", "poireau"],
};

// Un menu tel que le prompt le redonne à l'IA : de chaque repas, le jour et le moment seulement.
function replyForm(menu: Menu): string {
  return JSON.stringify({
    dishes: menu.dishes.map((dish) => ({
      ...dish,
      meals: dish.meals.map(({ day, time }) => ({ day, time })),
    })),
  });
}

describe("buildSystemPrompt", () => {
  const system = buildSystemPrompt(REFERENTIAL, HOUSEHOLD_EQUIPMENT);
  it("est identique d'un appel à l'autre et sans nom de mois", () => {
    expect(buildSystemPrompt(REFERENTIAL, HOUSEHOLD_EQUIPMENT)).toBe(system);
    for (const month of MONTH_NAMES_FR) {
      expect(system.toLowerCase()).not.toMatch(
        new RegExp(`(^|[^\\p{L}])${month}([^\\p{L}]|$)`, "u"),
      );
    }
  });
  it("contient tous les noms du référentiel", () => {
    for (const ref of REFERENTIAL) expect(system).toContain(ref.name);
  });
  it("interdit de citer un ingrédient exclu dans le nom d'un plat ou la description d'une phase", () => {
    expect(system).toContain(
      "Aucun ingrédient exclu dans le menu, y compris dans les accompagnements. Ni le nom d'un plat ni la description d'une phase ne cite un ingrédient exclu, même précédé de « sans ».",
    );
  });
});

describe("buildSystemPrompt : consignes permanentes", () => {
  const original = buildSystemPrompt(REFERENTIAL, HOUSEHOLD_EQUIPMENT);
  const custom = "Cuisine toujours végétarien.\nPas de plat en sauce.";
  const changed = buildSystemPrompt(REFERENTIAL, HOUSEHOLD_EQUIPMENT, custom);
  it("envoie le texte donné à la place du texte d'origine", () => {
    expect(changed.startsWith(`${custom}\n\n`)).toBe(true);
    expect(changed).not.toContain("Tu composes des menus de batch cooking");
  });
  it("laisse le reste du prompt identique à l'octet près", () => {
    expect(original.startsWith(`${COMPOSITION_RULES_FR}\n\n`)).toBe(true);
    expect(changed.slice(custom.length)).toBe(original.slice(COMPOSITION_RULES_FR.length));
  });
  it("garde dans la partie fixe la phrase des pâtes et la définition de `sameDay`", () => {
    expect(COMPOSITION_RULES_FR).not.toContain("Seule exception");
    expect(COMPOSITION_RULES_FR).not.toContain("sameDay");
    expect(changed).toContain("Seule exception : des pâtes se préparent pendant la session");
    expect(changed).toContain("avec `sameDay` à true");
  });
  it("ne met dans le texte d'origine aucune valeur générée depuis une table", () => {
    expect(COMPOSITION_RULES_FR).not.toMatch(/lasagne|cannelloni/);
    expect(COMPOSITION_RULES_FR).not.toMatch(/\b(60|600)\b/);
  });
});

describe("buildSystemPrompt : équipement et phases", () => {
  const system = buildSystemPrompt(REFERENTIAL, HOUSEHOLD_EQUIPMENT);
  it("contient les lignes d'équipement générées depuis la constante", () => {
    for (const line of equipmentPromptLines(HOUSEHOLD_EQUIPMENT)) expect(system).toContain(line);
    expect(system).toContain("Vise 2 h à 2 h 30");
    expect(system).toContain("au-delà de 3 h");
    expect(system).toContain("Soupe ou velouté : au Thermomix");
    expect(system).toContain(
      "Cookeo comme appareil d'appoint, s'il fait gagner du temps sur une légumineuse ou une viande.",
    );
  });
  it("demande la matière grasse, le bouillon et les épices de la session, avec leur quantité", () => {
    expect(system).toContain(
      "Liste aussi la matière grasse, le bouillon et les épices qui servent pendant la session, avec leur quantité (par exemple huile d'olive 30 ml)",
    );
  });
  it("demande les phases : ligne JSON, appareils, préchauffage commun", () => {
    expect(system).toContain(
      '"phases":[{"id","description","minutes","appliance","attended","after"}]',
    );
    expect(system).toContain(
      "`appliance` : none (à la main, ou attente comme une marinade), oven, induction, thermomix, kenwood, cookeo, steamer, airfryer.",
    );
    expect(system).toContain("Pas plus de 60 phases pour tout le menu.");
    expect(system).toContain("Au plus 60 id.");
    expect(system).toContain("nombre entier de minutes, de 1 à 600");
    expect(system).toContain("« Préchauffer le four »");
    expect(system).toContain("trois casseroles sur la plaque font trois phases");
  });
  it("ne pousse plus à utiliser tous les appareils", () => {
    expect(system).not.toContain("Répartis les modes de cuisson");
    expect(system).toContain("Utilise seulement les appareils dont le menu a besoin.");
  });
});

describe("buildSystemPrompt : conservation, équilibre et poisson", () => {
  const system = buildSystemPrompt(REFERENTIAL, HOUSEHOLD_EQUIPMENT);
  it("donne les durées au frigo générées depuis les tables", () => {
    expect(system).toContain("1 j : poisson, poisson gras, fruits de mer");
    expect(system).toContain(
      "2 j : viande rouge, volaille, porc, charcuterie, œuf, légumineuse, légume, fruit",
    );
    expect(system).toContain("champignon de Paris");
    expect(system).toContain("les ingrédients `sameDay` ne comptent pas");
    expect(system).toContain("Range les plats du plus fragile au moins fragile");
  });
  it("génère la liste des ingrédients qui ne limitent pas la durée depuis KEEPING_BY_NAME", () => {
    const unlimited = Object.entries(KEEPING_BY_NAME)
      .filter(([, keeping]) => keeping.fridgeDays === null)
      .map(([name]) => name);
    expect(unlimited.length).toBeGreaterThan(0);
    expect(system).toContain(`Ne limitent pas la durée : ${unlimited.join(", ")}.`);
    expect(system).toContain("Ne limitent pas la durée : matière grasse, herbe ou épice");
    expect(system).not.toContain("Farine, pain et pâtes brisée et feuilletée");
  });
  it("génère l'exception des pâtes d'un gratin, de lasagnes ou de cannelloni dans la phrase de congélation", () => {
    const sentence = system.split("\n").find((line) => line.startsWith("Un plat servi après"));
    expect(sentence).toContain(
      "sauf les pâtes d'un gratin, de lasagnes ou de cannelloni (nom du plat ou de l'ingrédient) : se congèlent mal",
    );
  });
  it("donne les chiffres d'équilibre et de quantité", () => {
    expect(system).toContain("au plus 500 g par adulte");
    expect(system).toContain("au plus 1 plat et 150 g par adulte");
    expect(system).toContain("le total du plat divisé par ses portions");
    expect(system).toContain("au plus 2 plats de viande rouge ou de porc");
    expect(system).toContain("viande 100 à 200 g");
    expect(system).toContain("légumes 50 à 500 g");
    expect(system).toContain("Donne en g la viande, la volaille, la charcuterie, le poisson");
  });
  it("demande du poisson surgelé ou en conserve, jamais frais, et ne le met plus parmi les plats du jour même", () => {
    expect(system).toContain("Seulement surgelés ou en conserve, jamais frais.");
    expect(system).toContain("en 15 minutes au plus");
    expect(system).not.toContain("poisson frais");
    expect(system).toContain(
      "Le jour même : pâtes, riz blanc, risotto, œufs cuits seuls, viande grillée, pommes de terre à l'eau ou vapeur, fruits de mer.",
    );
  });
  it("génère l'exception des pâtes du jour même depuis la table, cannelloni compris, dans la partie fixe", () => {
    const line = system.split("\n").find((text) => text.startsWith("Les accompagnements préparés"));
    expect(line).toContain(
      "Seule exception : des pâtes se préparent pendant la session quand le nom du plat ou de l'ingrédient contient gratin, lasagne ou cannelloni.",
    );
  });
  it("réserve les produits chers aux plats où aucun produit courant ne fait l'affaire, sur la ligne des produits courants", () => {
    expect(system).toContain(
      "Utilise des produits courants de supermarché. Garde les produits chers (morceaux de bœuf à griller, veau, agneau, fruits de mer, fromages d'appellation) pour un plat où aucun produit courant ne fait l'affaire.\n",
    );
  });
  it("fait passer la demande explicite avant les règles souples", () => {
    expect(system).toContain(
      "Une demande explicite l'emporte sur les règles souples : un plat que la demande nomme reste au menu, sous son nom, même s'il dépasse un plafond ; ajuste les autres plats. Les règles bloquantes s'appliquent toujours.",
    );
  });
  it("ne dépend pas du jour de session", () => {
    expect(system).not.toContain("Session de cuisine");
  });
});

describe("buildUserPrompt", () => {
  it("liste les repas à couvrir, dans l'ordre de la période, et dit qu'ils l'emportent", () => {
    const lines = buildUserPrompt({
      ...base,
      sessionDay: "sat",
      meals: [batchMeal("mon"), batchMeal("sun", "lunch")],
    }).split("\n");
    const at = lines.indexOf(
      "Repas à couvrir (2), un plat chacun : déjeuner de dimanche (sun, lunch) : 4 portions ; dîner de lundi (mon, dinner) : 4 portions.",
    );
    expect(at).toBeGreaterThan(0);
    expect(lines[at + 1]).toBe(
      "Cette liste l'emporte sur les consignes, la demande et les messages : un autre nombre de repas ou d'autres jours écrits ne comptent pas.",
    );
    expect(lines).toContain(
      "Session de cuisine : samedi. Jours écoulés à chaque repas : déjeuner de dimanche 1, dîner de lundi 2.",
    );
  });
  it("donne la demande, le mois, les dîners, la saison et les exclusions", () => {
    const user = buildUserPrompt(base);
    expect(user).toContain("un bœuf bourguignon, 5 dîners");
    expect(user).toContain(
      "Repas à couvrir (5), un plat chacun : dîner de lundi (mon, dinner) : 4 portions ;",
    );
    expect(user).toContain("Mois : novembre");
    expect(user).toContain("potimarron, poireau");
    expect(user).toContain("courgette, poulet");
    expect(user).not.toContain("Constats");
  });
  it("compte les jours écoulés depuis le premier jour, d'une semaine à l'autre", () => {
    const user = buildUserPrompt({ ...base, sessionDay: "thu", meals: dinnersAfter("thu", 5) });
    expect(user).toContain(
      "Session de cuisine : jeudi. Jours écoulés à chaque repas : dîner de vendredi 1, dîner de samedi 2, dîner de dimanche 3, dîner de lundi 4, dîner de mardi 5.",
    );
  });
  it("écrit « aucun » sans exclusion", () => {
    expect(buildUserPrompt({ ...base, exclusions: [] })).toContain("Ingrédients exclus : aucun");
  });
  it("renvoie le menu précédent et chaque constat dans une correction", () => {
    const menu: Menu = {
      dishes: [{ name: "Gratin", meals: [batchMeal("mon")], ingredients: [], phases: [] }],
    };
    const findings: Finding[] = [
      {
        level: "error",
        rule: "season",
        dish: 0,
        ingredient: "tomate",
        message: "tomate n'est pas de saison en novembre (saison : juin à septembre).",
      },
      {
        level: "error",
        rule: "menu-shape",
        dish: null,
        ingredient: null,
        message: "Il manque des plats.",
      },
    ];
    const user = buildUserPrompt({ ...base, previous: { menu, rawText: "", findings } });
    expect(user).toContain(replyForm(menu));
    expect(user).toContain(
      "- [error] [season] plat a « Gratin » : tomate n'est pas de saison en novembre (saison : juin à septembre).",
    );
    expect(user).toContain("- [error] [menu-shape] Il manque des plats.");
    expect(user).toContain(
      "Corrige tous les [error]. Pour chaque [warning], corrige si tu le peux sans créer d'[error] et sans retirer un plat que la demande nomme.",
    );
    expect(user).toContain("Renvoie le menu complet corrigé ; ne change que ce qu'il faut.");
  });
  it("cite le texte brut tronqué quand la réponse précédente était illisible", () => {
    const user = buildUserPrompt({
      ...base,
      previous: {
        menu: null,
        rawText: "x".repeat(3000),
        findings: [
          {
            level: "error",
            rule: "invalid-reply",
            dish: null,
            ingredient: null,
            message: "pas du JSON",
          },
        ],
      },
    });
    expect(user).toContain("illisible");
    expect(user).toContain("x".repeat(2000));
    expect(user).not.toContain("x".repeat(2001));
    expect(user).toContain("pas du JSON");
  });
});

describe("buildSystemPrompt : équipement réglé", () => {
  const without = (id: string) => HOUSEHOLD_EQUIPMENT.filter((spec) => spec.id !== id);
  it("un appareil indisponible disparaît du prompt", () => {
    expect(buildSystemPrompt(REFERENTIAL, without("airfryer")).toLowerCase()).not.toContain(
      "airfryer",
    );
    expect(buildSystemPrompt(REFERENTIAL, HOUSEHOLD_EQUIPMENT).toLowerCase()).toContain("airfryer");
  });
  it("la liste des identifiants `appliance` suit l'équipement", () => {
    const line = (system: string) =>
      system.split("\n").find((text) => text.startsWith("`appliance` :"));
    expect(line(buildSystemPrompt(REFERENTIAL, without("cookeo")))).toBe(
      "`appliance` : none (à la main, ou attente comme une marinade), oven, induction, thermomix, kenwood, steamer, airfryer.",
    );
    expect(line(buildSystemPrompt(REFERENTIAL, HOUSEHOLD_EQUIPMENT))).toContain(
      "oven, induction, thermomix, kenwood, cookeo, steamer, airfryer.",
    );
    expect(line(buildSystemPrompt(REFERENTIAL, []))).toBe(
      "`appliance` : none (à la main, ou attente comme une marinade).",
    );
  });
  it("préchauffage seulement avec un four", () => {
    expect(buildSystemPrompt(REFERENTIAL, without("oven"))).not.toContain("Préchauffer le four");
    expect(buildSystemPrompt(REFERENTIAL, HOUSEHOLD_EQUIPMENT)).toContain("Préchauffer le four");
  });
  it("sans four, la consigne refroidissement/vaisselle reste", () => {
    const system = buildSystemPrompt(REFERENTIAL, without("oven"));
    expect(system).toContain("Ne compte ni le refroidissement, ni la vaisselle.");
    expect(system).not.toContain("Préchauffer");
  });
  it("le prompt système donne la capacité réglée", () => {
    const equipment = HOUSEHOLD_EQUIPMENT.map((spec) =>
      spec.id === "oven" ? { ...spec, slots: 3 } : spec,
    );
    expect(buildSystemPrompt(REFERENTIAL, equipment)).toContain("four 3 (");
  });
});

describe("buildSystemPrompt : requested et note", () => {
  const system = buildSystemPrompt(REFERENTIAL, HOUSEHOLD_EQUIPMENT);
  it("décrit `requested` et `note` dans le format de réponse", () => {
    expect(system).toContain(
      'Réponds uniquement par un objet JSON {"note","dishes":[{"name","meals":[{"day","time"}],"requested","ingredients":',
    );
    expect(system).toContain(
      "`requested` : true seulement pour un plat que la demande ou le nouveau message nomme (« un bœuf bourguignon »), false sinon.",
    );
    expect(system).toContain(
      "`note` : une ou deux phrases pour l'utilisateur, en français : ce que tu proposes ou ce que tu as changé. Si tu as dû changer un autre plat que celui visé, nomme-le et dis pourquoi.",
    );
  });
});

describe("buildUserPrompt : épingles, historique, révision", () => {
  const pastMenus = Array.from({ length: 6 }, (_, i) => ({
    date: `2026-11-0${i + 1}`,
    dishes: [`Plat ${i}a`, `Plat ${i}b`],
  }));

  it("sans épingles, historique ni révision, le prompt est celui d'avant", () => {
    const expected = [
      "Demande : un bœuf bourguignon, 5 dîners",
      "Repas à couvrir (5), un plat chacun : dîner de lundi (mon, dinner) : 4 portions ; dîner de mardi (tue, dinner) : 4 portions ; dîner de mercredi (wed, dinner) : 4 portions ; dîner de jeudi (thu, dinner) : 4 portions ; dîner de vendredi (fri, dinner) : 4 portions.",
      "Cette liste l'emporte sur les consignes, la demande et les messages : un autre nombre de repas ou d'autres jours écrits ne comptent pas.",
      "Mois : novembre",
      "Session de cuisine : dimanche. Jours écoulés à chaque repas : dîner de lundi 1, dîner de mardi 2, dîner de mercredi 3, dîner de jeudi 4, dîner de vendredi 5.",
      "De saison ce mois-ci (fruits et légumes frais) : potimarron, poireau",
      "Ingrédients exclus : courgette, poulet",
    ].join("\n");
    expect(buildUserPrompt(base)).toBe(expected);
    expect(buildUserPrompt({ ...base, pinned: [], history: [] })).toBe(expected);
  });

  it("donne le budget juste après les repas à couvrir, seulement s'il est donné", () => {
    const line =
      "Budget maximum : 60,00 € pour toute la liste de courses (placard non compris). Reste en dessous en choisissant des produits bon marché.";
    const lines = buildUserPrompt({ ...base, budget: 60 }).split("\n");
    const rule = lines.findIndex((entry) => entry.startsWith("Cette liste l'emporte"));
    expect(lines[rule + 1]).toBe(line);
    expect(buildUserPrompt({ ...base, budget: 45.5 })).toContain("Budget maximum : 45,50 €");
    expect(buildUserPrompt(base)).not.toContain("Budget maximum");
  });

  it("donne aussi le budget en révision", () => {
    const user = buildUserPrompt({
      ...base,
      budget: 60,
      revision: { initialRequest: "x", current: balancedMenu(), conversation: [] },
    });
    expect(user).toContain("Budget maximum : 60,00 € pour toute la liste de courses");
  });

  it("donne les plats épinglés et les derniers menus, au plus 5", () => {
    const user = buildUserPrompt({
      ...base,
      pinned: ["Bœuf bourguignon", "Soupe"],
      history: pastMenus,
    });
    expect(user).toContain("Plats épinglés, à garder sous ce nom : Bœuf bourguignon, Soupe.");
    expect(user).toContain(
      "Plats des semaines passées, à ne pas reprendre sauf si la demande les nomme :",
    );
    expect(user).toContain("2026-11-01 : Plat 0a, Plat 0b");
    expect(user).toContain("2026-11-05 : Plat 4a, Plat 4b");
    expect(user).not.toContain("2026-11-06");
  });

  it("en révision, donne la demande d'origine, le menu courant, la conversation et le nouveau message", () => {
    const current = balancedMenu();
    const user = buildUserPrompt({
      ...base,
      request: "remplace le plat c",
      revision: {
        initialRequest: "un bœuf bourguignon, 5 dîners",
        current,
        conversation: ["a", "b"],
      },
    });
    expect(user).toContain("Demande d'origine : un bœuf bourguignon, 5 dîners");
    expect(user).toContain(`Menu courant : ${replyForm(current)}`);
    expect(user).toContain("Conversation (messages précédents) :\n- a\n- b");
    expect(user).toContain("Nouveau message : remplace le plat c");
    expect(user).toContain("Modifie le menu courant selon le nouveau message");
    expect(user).not.toContain("Demande : ");
    expect(user).not.toContain("passe de");
  });

  describe("lettres des plats en révision", () => {
    const named = (names: string[]): Menu => {
      const current = balancedMenu();
      current.dishes = current.dishes.slice(0, 3).map((dish, i) => ({
        ...dish,
        name: names[i] ?? dish.name,
        meals: [batchMeal((["mon", "tue", "wed"] as const)[i] ?? dish.meals[0].day)],
      }));
      return { dishes: current.dishes };
    };
    const names = [
      "Gratin de chou-fleur aux pâtes complètes",
      "Bœuf bourguignon",
      "Lentilles vertes aux carottes et aux épinards",
    ];
    const revise = (current: Menu) =>
      buildUserPrompt({
        ...base,
        request: "remplace le plat c par un plat végétarien",
        revision: { initialRequest: "x", current, conversation: [] },
      });

    it("liste les plats avec leur lettre et dit à quoi elle renvoie", () => {
      const user = revise(named(names));
      expect(user).toContain(
        "Plats du menu courant, avec la lettre que voit l'utilisateur : a. Gratin de chou-fleur aux pâtes complètes (dîner de lundi) ; b. Bœuf bourguignon (dîner de mardi) ; c. Lentilles vertes aux carottes et aux épinards (dîner de mercredi).",
      );
      expect(user).toContain(
        "Une lettre dans le nouveau message désigne le plat qui porte cette lettre dans cette liste. Une lettre dans un message plus ancien visait le menu affiché à ce moment-là, qui a pu changer depuis.",
      );
      expect(user).toContain(`Menu courant : ${replyForm(named(names))}`);
    });

    it("garde l'ordre de la liste, malgré les jours, les identifiants de phases et les épingles", () => {
      const current = named(names);
      const [first, second, third] = current.dishes;
      if (first === undefined || second === undefined || third === undefined)
        throw new Error("menu");
      first.meals = [batchMeal("wed")];
      first.phases = first.phases.map((phase) => ({ ...phase, id: "c1" }));
      second.meals = [batchMeal("mon")];
      const user = buildUserPrompt({
        ...base,
        request: "remplace le plat c par un plat végétarien",
        pinned: ["Bœuf bourguignon"],
        revision: {
          initialRequest: "x",
          current,
          conversation: ["remplace le plat b"],
        },
      });
      expect(user).toContain(
        "a. Gratin de chou-fleur aux pâtes complètes (dîner de mercredi) ; b. Bœuf bourguignon (dîner de lundi) ; c. Lentilles vertes aux carottes et aux épinards (dîner de mercredi).",
      );
    });

    it("nettoie les caractères de contrôle et de direction du nom", () => {
      const user = revise(named(["Gratin\u202E\u0007 x", names[1] ?? "", names[2] ?? ""]));
      expect(user).toContain("a. Gratin  x (dîner de lundi)");
      const line = user.split("\n").find((l) => l.startsWith("Plats du menu courant")) ?? "";
      expect(line).not.toContain("\u202E");
      expect(line).not.toContain("\u0007");
    });

    it("le prompt de composition n'a pas cette ligne", () => {
      const user = buildUserPrompt(base);
      expect(user).not.toContain("Plats du menu courant");
      expect(user).not.toContain("Une lettre dans un message");
    });
  });

  it("en révision, demande de suivre la grille seulement quand le menu couvre d'autres repas", () => {
    const sentence =
      "Le menu courant ne couvre pas ces repas-là : ajoute, retire ou déplace des plats pour suivre la liste, en gardant les épinglés.";
    const revision = { initialRequest: "x", current: balancedMenu(), conversation: [] };
    expect(buildUserPrompt({ ...base, revision })).not.toContain(sentence);
    const moved = buildUserPrompt({ ...base, meals: dinnersAfter("sun", 4), revision });
    expect(moved).toContain(sentence);
    expect(moved).not.toContain("Conversation (messages précédents)");
  });
});

describe("conversationLines", () => {
  it("garde les 10 derniers messages", () => {
    const lines = conversationLines(Array.from({ length: 12 }, (_, i) => `message ${i}`));
    expect(lines).toHaveLength(10);
    expect(lines[0]).toBe("- message 2");
    expect(lines[9]).toBe("- message 11");
  });
  it("coupe un message de 400 caractères à 300, avec « … »", () => {
    const [line] = conversationLines(["x".repeat(400)]);
    expect(line).toBe(`- ${"x".repeat(300)}…`);
    expect(conversationLines(["x".repeat(300)])[0]).toBe(`- ${"x".repeat(300)}`);
  });
  it("retire les caractères de contrôle", () => {
    expect(conversationLines(["a\u0007b\nc\u200bd"])).toEqual(["- a b cd"]);
  });
});
