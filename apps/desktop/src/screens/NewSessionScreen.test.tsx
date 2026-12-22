// La fixture `menu-reply.json` est la réponse de l'IA `asReply(balancedMenu(), { note, requested: [premier plat] })`
// de `packages/core/src/rules/fixtures/menus.ts` (menu de 5 plats, novembre, session le dimanche), écrite une fois
// par un script jetable.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  INSEE_TABLE,
  MenuReplySchema,
  REFERENTIAL,
  batchMeal,
  minuteMeal,
  buildIngredientIndex,
  checkBudget,
  createPriceKeeper,
  createSession,
  createSettingsKeeper,
  inseeLookup,
  menuCost,
  sourcesNotice,
  totalText,
} from "core";
import type { Model, SessionDeps, Settings } from "core";
import { StrictMode } from "react";
import { describe, expect, it, vi } from "vitest";
import { createAppModel } from "../platform/ai-model.ts";
import {
  fakeHistoryStore,
  fakeMenuModel,
  fakeNewToken,
  fakePriceStore,
  fakeRenderPdf,
  fakeSettingsStore,
  fixedClock,
  lastWritten,
} from "../test/fakes.ts";
import menuReply from "../test/fixtures/menu-reply.json";
import { renderWithMantine } from "../test/render.tsx";
import { NewSessionScreen } from "./NewSessionScreen.tsx";
import { menuFromReply, minuteOnlyReply } from "../test/menu.ts";

const MENU = JSON.stringify(menuReply);
const FIRST_DISH = "a. Cabillaud, fondue de poireaux et riz complet";
const NOTE = "Menu de saison, sans poisson frais.";

function menuWith(change: (reply: typeof menuReply) => void): string {
  const copy = structuredClone(menuReply);
  change(copy);
  return JSON.stringify(copy);
}

interface Options {
  readError?: string;
  createModel?: (
    settings: Settings,
    schema: Parameters<SessionDeps["createModel"]>[1],
  ) => Promise<Model>;
  stopReasons?: (string | null)[];
  detailReplies?: string[];
  strict?: boolean;
  preparePrices?: (prices: ReturnType<typeof fakePriceStore>) => void;
}

function setup(replies: string[], options: Options = {}) {
  const settings = fakeSettingsStore();
  if (options.readError !== undefined) settings.state.readError = options.readError;
  const keeper = createSettingsKeeper(settings.store);
  const model = fakeMenuModel(replies, options.stopReasons, options.detailReplies);
  const history = fakeHistoryStore();
  const render = fakeRenderPdf();
  const priceStore = fakePriceStore();
  options.preparePrices?.(priceStore);
  const prices = createPriceKeeper(priceStore.store, { clock: fixedClock });
  // Comme `App` au montage : sans lecture de la table de prix, « Valider ce menu » reste désactivé.
  void prices.load();
  const session = createSession({
    settings: keeper,
    clock: fixedClock,
    history: history.store,
    createModel: options.createModel ?? model.createModel,
    renderPdf: render.renderPdf,
    newToken: fakeNewToken(),
    priceLookups: () => prices.snapshot().lookups,
  });
  const onOpenSettings = vi.fn();
  const screenElement = (
    <NewSessionScreen
      session={session}
      settings={keeper}
      history={history.store}
      prices={prices}
      onOpenSettings={onOpenSettings}
      onOpenShopping={() => undefined}
    />
  );
  renderWithMantine(
    options.strict === true ? <StrictMode>{screenElement}</StrictMode> : screenElement,
  );
  return {
    settings,
    keeper,
    priceStore,
    prices,
    model,
    history,
    render,
    session,
    onOpenSettings,
    user: userEvent.setup(),
  };
}

type User = ReturnType<typeof userEvent.setup>;

const SEND = /^(Composer le menu|Envoyer la modification)$/;
const field = () => screen.getByRole("textbox", { name: /^(Demande|Modification)/ });
const sendButton = () => screen.getByRole("button", { name: SEND });
const ready = () => screen.findByRole("button", { name: SEND });

async function type(user: User, text: string) {
  await user.type(field(), text);
}

// Écrit le message et clique sur le bouton d'envoi, puis attend que l'appel soit fini.
async function say(user: User, text: string) {
  await type(user, text);
  await user.click(sendButton());
  await waitFor(() => {
    expect(sendButton().hasAttribute("data-loading")).toBe(false);
  });
}

describe("fixture", () => {
  it("la réponse de menu-reply.json donne un menu en un essai", async () => {
    const { user, model } = setup([MENU]);
    await ready();
    await say(user, "un bœuf bourguignon");
    expect(model.calls).toHaveLength(1);
    expect(screen.getByRole("heading", { name: FIRST_DISH })).toBeTruthy();
  });
});

const mealBox = (name: string) => screen.getByRole<HTMLInputElement>("checkbox", { name });
const checkedMeals = () =>
  screen
    .getAllByRole<HTMLInputElement>("checkbox", { name: /^(Déjeuner|Dîner) de / })
    .filter((box) => box.checked)
    .map((box) => box.getAttribute("aria-label"));

describe("état vide", () => {
  it("titres, phrases d'avertissement, 5 dîners cochés à partir de dimanche, zone d'état vide", async () => {
    setup([MENU]);
    await ready();
    expect(screen.getByRole("heading", { name: "Composer" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Votre demande" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Menu courant" })).toBeTruthy();
    expect(screen.getByText(/perdus quand vous quittez l'app/)).toBeTruthy();
    expect(screen.getByText(/plusieurs minutes/)).toBeTruthy();
    expect(screen.getByRole<HTMLSelectElement>("combobox", { name: "Premier jour" }).value).toBe(
      "sun",
    );
    expect(checkedMeals()).toEqual([
      "Dîner de lundi",
      "Dîner de mardi",
      "Dîner de mercredi",
      "Dîner de jeudi",
      "Dîner de vendredi",
    ]);
    expect(screen.getByText(/Seule cette grille fixe les repas/)).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("champ vide : « Composer le menu » est actif, le clic demande d'écrire, aucun modèle créé", async () => {
    const { user, model } = setup([MENU]);
    await ready();
    expect(sendButton().hasAttribute("disabled")).toBe(false);
    await user.click(sendButton());
    expect(await screen.findByText("Écrivez votre demande.")).toBeTruthy();
    expect(model.created()).toBe(0);
  });

  it("réglages indisponibles : alerte, bouton « Ouvrir les réglages », pas de champ de demande", async () => {
    const { user, onOpenSettings } = setup([MENU], { readError: "base verrouillée" });
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Réglages indisponibles")).toBeTruthy();
    expect(screen.queryByRole("textbox", { name: /^Demande/ })).toBeNull();
    await user.click(within(alert).getByRole("button", { name: "Ouvrir les réglages" }));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });
});

describe("aucun appel sans clic", () => {
  it("rien ne part au rendu, même en StrictMode", async () => {
    const { model } = setup([MENU], { strict: true });
    await ready();
    expect(model.created()).toBe(0);
    expect(model.calls).toHaveLength(0);
  });
});

describe("double clic", () => {
  it("donne `detail === 2` au second clic de `user.dblClick`", async () => {
    const { user } = setup([MENU]);
    await ready();
    const details: number[] = [];
    sendButton().addEventListener("click", (event) => details.push(event.detail));
    await user.dblClick(sendButton());
    expect(details).toEqual([1, 2]);
  });

  it("un seul appel, tant que le premier est en cours", async () => {
    const { user, model } = setup([MENU]);
    await ready();
    model.state.hold = true;
    await type(user, "un bœuf bourguignon");
    await user.dblClick(sendButton());
    expect(model.created()).toBe(1);
    await waitFor(() => {
      expect(model.calls).toHaveLength(1);
    });
    model.release(0);
    expect(await screen.findByRole("heading", { name: FIRST_DISH })).toBeTruthy();
    expect(model.calls).toHaveLength(1);
  });

  it("un seul appel, même quand le premier échoue aussitôt", async () => {
    let created = 0;
    const { user } = setup([MENU], {
      createModel: () => {
        created += 1;
        return Promise.reject(new Error("clé absente"));
      },
    });
    await ready();
    await type(user, "un bœuf bourguignon");
    await user.dblClick(sendButton());
    await screen.findByText("L'appel à Claude a échoué");
    expect(created).toBe(1);
  });
});

describe("pendant l'appel", () => {
  it("le champ est en lecture seule, la zone d'état annonce l'essai, les commandes sont désactivées", async () => {
    const { user, model } = setup([MENU]);
    await ready();
    await say(user, "un bœuf bourguignon");
    model.state.hold = true;
    await type(user, "remplace le plat c");
    await user.click(sendButton());
    await waitFor(() => {
      expect(model.calls).toHaveLength(2);
    });
    const message = field() as HTMLTextAreaElement;
    expect(message.readOnly).toBe(true);
    expect(message.value).toBe("remplace le plat c");
    const status = screen
      .getAllByRole("status")
      .find((zone) => zone.textContent.includes("Essai"))!;
    expect(status.textContent).toContain("Vérification en cours");
    expect(status.textContent).toContain("Essai 1 sur 3");
    expect(screen.getByRole<HTMLSelectElement>("combobox", { name: "Premier jour" }).disabled).toBe(
      true,
    );
    expect(mealBox("Dîner de lundi").disabled).toBe(true);
    for (const box of screen.getAllByRole("checkbox", { name: /^Épinglé/ })) {
      expect(box.hasAttribute("disabled")).toBe(true);
    }
    expect(screen.getByRole("button", { name: "Recommencer" }).hasAttribute("disabled")).toBe(true);
    // Le menu précédent reste affiché.
    expect(screen.getByRole("heading", { name: FIRST_DISH })).toBeTruthy();
    model.release(0);
    await waitFor(() => {
      expect(sendButton().hasAttribute("data-loading")).toBe(false);
    });
  });
});

describe("résultat", () => {
  it("affiche l'échange, le menu, ses constats, l'épingle du plat demandé, et rend le focus au champ vide", async () => {
    const { user } = setup([MENU]);
    await ready();
    await say(user, "un bœuf bourguignon");
    expect(screen.getByText("un bœuf bourguignon")).toBeTruthy();
    expect(screen.getByText(NOTE)).toBeTruthy();
    expect(screen.getByRole("heading", { name: FIRST_DISH })).toBeTruthy();
    // Le choix du premier jour, et le repas du plat a.
    expect(screen.getAllByText(/^(Lundi$|Dîner de lundi ·)/)).toHaveLength(2);
    expect(screen.getAllByText(/Se garde \d j au frigo/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Durée calculée : 2 h 15/)).toBeTruthy();
    expect(screen.getByText("Aucun constat détecté")).toBeTruthy();
    const pinned = screen.getByRole("checkbox", { name: `Épinglé : ${FIRST_DISH}` });
    expect((pinned as HTMLInputElement).checked).toBe(true);
    expect((field() as HTMLTextAreaElement).value).toBe("");
    expect(document.activeElement).toBe(field());
    expect(screen.getByRole("heading", { name: "Modifier le menu" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Envoyer la modification" })).toBeTruthy();
  });

  it("nettoie le texte de l'IA : ni U+202E ni U+200B dans la note ni dans un nom de plat", async () => {
    const dirty = menuWith((reply) => {
      reply.note = "Menu\u202e de\u200b saison.";
      reply.dishes[1]!.name = "Poulet\u202e aux\u200b carottes";
    });
    const { user } = setup([dirty]);
    await ready();
    await say(user, "un menu");
    expect(screen.getByText("Menu de saison.")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "b. Poulet aux carottes" })).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/[\u202e\u200b]/);
  });

  it("le premier jour et la grille choisis avant le premier message partent dans le premier prompt", async () => {
    const { user, model } = setup([MENU]);
    await ready();
    await user.selectOptions(screen.getByRole("combobox", { name: "Premier jour" }), "Samedi");
    await user.click(mealBox("Dîner de mardi"));
    await user.click(mealBox("Déjeuner de dimanche"));
    await say(user, "un menu");
    expect(model.calls[0]?.user).toContain(
      "Repas à couvrir (4), un plat chacun : déjeuner de dimanche (sun, lunch) : 4 portions ; dîner de lundi (mon, dinner) : 4 portions ; dîner de mercredi (wed, dinner) : 4 portions ; dîner de jeudi (thu, dinner) : 4 portions.",
    );
    expect(model.calls[0]?.user).toContain("Session de cuisine : samedi");
  });
});

function modeOf(meal: string): HTMLSelectElement {
  return screen.getByRole("combobox", { name: `Mode du ${meal}` });
}

describe("grille des repas", () => {
  it("va du premier jour au cinquième jour suivant, à deux repas par jour", async () => {
    const { user } = setup([MENU]);
    await ready();
    await user.selectOptions(screen.getByRole("combobox", { name: "Premier jour" }), "Jeudi");
    const names = screen
      .getAllByRole("checkbox", { name: /^(Déjeuner|Dîner) de / })
      .map((box) => box.getAttribute("aria-label"));
    expect(names).toHaveLength(12);
    expect(names[0]).toBe("Déjeuner de jeudi");
    expect(names.at(-1)).toBe("Dîner de mardi");
    // Jeudi est devenu le premier jour : vendredi à mardi restent cochés (dîners de vendredi, lundi et mardi).
    expect(checkedMeals()).toEqual([
      "Dîner de jeudi",
      "Dîner de vendredi",
      "Dîner de lundi",
      "Dîner de mardi",
    ]);
  });

  it("au-delà de 5 repas, en coche en batch cook et dit que des plats seront resservis ; à zéro, l'envoi est refusé", async () => {
    const { user, model } = setup([MENU]);
    await ready();
    await user.click(mealBox("Déjeuner de lundi"));
    expect(modeOf("déjeuner de lundi").value).toBe("batch");
    expect(screen.getByText(/^Plus de 5 repas en batch cook/)).toBeTruthy();
    await user.click(mealBox("Déjeuner de lundi"));
    expect(screen.queryByText(/^Plus de 5 repas en batch cook/)).toBeNull();
    for (const day of ["lundi", "mardi", "mercredi", "jeudi", "vendredi"]) {
      await user.click(mealBox(`Dîner de ${day}`));
    }
    await type(user, "un menu");
    await user.click(sendButton());
    expect(await screen.findAllByText("Cochez au moins un repas.")).not.toHaveLength(0);
    expect(model.calls).toHaveLength(0);
  });

  it("montre les deux repas d'un plat sur le menu, avec les portions de chacun", async () => {
    const reply = {
      ...menuReply,
      dishes: menuReply.dishes.map((dish, index) =>
        index === 0 ? { ...dish, meals: [...dish.meals, { day: "fri", time: "lunch" }] } : dish,
      ),
    };
    const { user } = setup([JSON.stringify(reply)]);
    await ready();
    await user.click(mealBox("Déjeuner de vendredi"));
    await say(user, "un menu");
    expect(screen.getByText(/^Dîner de lundi et déjeuner de vendredi · /)).toBeTruthy();
    expect(screen.getByLabelText("Portions du dîner de lundi, plat a")).toBeTruthy();
    expect(screen.getByLabelText("Portions du déjeuner de vendredi, plat a")).toBeTruthy();
    // Cabillaud et poireaux se gardent 2 j : seule la part du vendredi est à congeler.
    expect(
      screen.getByText(/À congeler : la part du déjeuner de vendredi/, {
        selector: "summary span",
      }),
    ).toBeTruthy();
    expect(screen.getAllByRole("heading", { name: FIRST_DISH })).toHaveLength(1);
  });

  it("sans batch cook, compose et modifie sans un mot sur une session", async () => {
    const { user, model } = setup([minuteOnlyReply(menuReply)]);
    await ready();
    expect(screen.getByText(/C'est le jour de la session de cuisine/)).toBeTruthy();
    for (const day of ["lundi", "mardi", "mercredi", "jeudi", "vendredi"]) {
      await user.click(mealBox(`Dîner de ${day}`));
    }
    await user.click(mealBox("Déjeuner de dimanche"));
    expect(modeOf("déjeuner de dimanche").value).toBe("minute");
    expect(document.body.textContent).not.toMatch(/session/i);

    await say(user, "une poêlée");
    await say(user, "plus de poireaux");

    expect(model.calls).toHaveLength(2);
    expect(screen.getByRole("heading", { name: FIRST_DISH })).toBeTruthy();
    expect(screen.queryByText("Durée de la session")).toBeNull();
    expect(document.body.textContent).not.toMatch(/session|Durée/i);
  });

  it("signale qu'un mode changé compte au prochain message", async () => {
    const { user } = setup([MENU]);
    await ready();
    await say(user, "un menu");
    await screen.findByRole("heading", { name: "Constats" });
    await user.selectOptions(modeOf("dîner de lundi"), "Minute");
    expect(screen.getByText(/Grille changée/)).toBeTruthy();
  });
});

describe("portions (§5.3)", () => {
  const options = (select: HTMLElement) =>
    [...(select as HTMLSelectElement).options].map((option) => option.value);

  it("la grille propose 4, 6, 8, 10 ou 12 portions pour chaque repas coché", async () => {
    const { user, session } = setup([MENU]);
    await ready();
    const select = screen.getByRole("combobox", { name: "Portions du dîner de lundi" });
    expect(options(select)).toEqual(["4", "6", "8", "10", "12"]);
    expect(screen.queryByRole("combobox", { name: "Portions du déjeuner de lundi" })).toBeNull();
    await user.selectOptions(select, "8");
    expect(session.snapshot().meals[0]?.portions).toBe(8);
  });

  it("sur le menu affiché, les quantités changent sans appel et la durée est dite non recalculée", async () => {
    const { user, model } = setup([MENU]);
    await ready();
    await type(user, "un menu");
    await user.click(sendButton());
    const select = await screen.findByRole("combobox", {
      name: "Portions du dîner de lundi, plat a",
    });
    const note = /durée affichée n'a pas été recalculée/;
    expect(screen.queryByText(note)).toBeNull();
    expect(screen.getByRole("button", { name: /600 g de poireau|poireau.*600 g/ })).toBeTruthy();
    await user.selectOptions(select, "6");
    expect(screen.getByRole("button", { name: /900 g de poireau|poireau.*900 g/ })).toBeTruthy();
    expect(screen.getByText(note)).toBeTruthy();
    expect(model.calls).toHaveLength(1);
  });
});

describe("échecs", () => {
  // Tauri rejette avec un texte, pas avec une Error : `invoke` lève ici le texte tel quel.
  const failing = (invokeError: string) => (settings: Settings) =>
    Promise.resolve(
      createAppModel(
        () =>
          Promise.resolve().then(() => {
            throw JSON.parse(JSON.stringify(invokeError));
          }),
        settings,
        MenuReplySchema,
      ),
    );

  it("clé absente, par le vrai createAppModel : la phrase du Rust, « Ouvrir les réglages », message gardé", async () => {
    const sentence = "Aucune clé d'API dans le trousseau : enregistrez-la dans Réglages.";
    const { user, onOpenSettings } = setup([MENU], { createModel: failing(sentence) });
    await ready();
    await say(user, "un bœuf bourguignon");
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("L'appel à Claude a échoué")).toBeTruthy();
    expect(alert.textContent).toContain(sentence);
    expect((field() as HTMLTextAreaElement).value).toBe("un bœuf bourguignon");
    await user.click(within(alert).getByRole("button", { name: "Ouvrir les réglages" }));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it("délai dépassé : la phrase, sans « Ouvrir les réglages »", async () => {
    const sentence = "Délai dépassé : Mammouth n'a pas répondu à temps.";
    const { user } = setup([MENU], { createModel: failing(sentence) });
    await ready();
    await say(user, "un bœuf bourguignon");
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(sentence);
    expect(within(alert).queryByRole("button")).toBeNull();
  });

  it("plat épinglé retiré : l'alerte nomme le plat et le menu affiché est inchangé", async () => {
    const renamed = menuWith((reply) => {
      reply.dishes[0]!.name = "Pizza maison";
    });
    const { user } = setup([MENU, renamed]);
    await ready();
    await say(user, "un bœuf bourguignon");
    await say(user, "remplace le plat a");
    const alert = await screen.findByRole("alert");
    expect(
      within(alert).getByText("Menu inchangé : la réponse retirait un plat épinglé"),
    ).toBeTruthy();
    expect(alert.textContent).toContain("« Cabillaud, fondue de poireaux et riz complet »");
    expect(screen.getByRole("heading", { name: FIRST_DISH })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "a. Pizza maison" })).toBeNull();
  });

  it("menu inutilisable : trois réponses illisibles, « en 3 essais », aucun menu, message gardé", async () => {
    const { user } = setup(["pas du JSON", "{}", "[1]"]);
    await ready();
    await say(user, "un menu");
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Menu inutilisable")).toBeTruthy();
    expect(alert.textContent).toContain("en 3 essais");
    expect(screen.getByText("Le menu proposé s'affichera ici, avec ses constats.")).toBeTruthy();
    expect((field() as HTMLTextAreaElement).value).toBe("un menu");
  });
});

describe("épingles", () => {
  it("décocher « Épinglé » puis envoyer : le prompt suivant n'a plus la ligne « Plats épinglés »", async () => {
    const { user, model } = setup([MENU]);
    await ready();
    await say(user, "un bœuf bourguignon");
    await user.click(screen.getByRole("checkbox", { name: `Épinglé : ${FIRST_DISH}` }));
    expect(
      screen.getByRole<HTMLInputElement>("checkbox", { name: `Épinglé : ${FIRST_DISH}` }).checked,
    ).toBe(false);
    await say(user, "remplace le plat c");
    expect(model.calls[1]?.user).not.toContain("Plats épinglés");
  });
});

describe("éviter un ingrédient", () => {
  it("ajoute le terme et la raison aux réglages, confirme, rend le focus, refuse le doublon", async () => {
    const { user, settings } = setup([MENU]);
    await ready();
    await say(user, "un bœuf bourguignon");
    const ingredient = () => screen.getByRole("button", { name: /^poireau 600 g/ });
    await user.click(ingredient());
    await user.type(screen.getByRole("textbox", { name: "Raison (facultative)" }), "n'aime pas");
    await user.click(screen.getByRole("button", { name: "Éviter" }));
    await waitFor(() => {
      expect(lastWritten(settings.written).exclusions).toEqual([
        { term: "poireau", reason: "n'aime pas" },
      ]);
    });
    expect(
      screen.getByText(/« poireau » ajouté aux aliments à éviter\. Il compte à partir du prochain/),
    ).toBeTruthy();
    await waitFor(() => {
      expect(document.activeElement).toBe(ingredient());
    });

    await user.click(ingredient());
    await user.click(screen.getByRole("button", { name: "Éviter" }));
    expect(await screen.findByText("« poireau » est déjà dans la liste.")).toBeTruthy();
  });
});

describe("Recommencer", () => {
  it("demande confirmation dans la page ; « Annuler » ne vide rien, « Effacer » vide tout sauf le premier jour et la grille", async () => {
    const { user } = setup([MENU]);
    await ready();
    await user.selectOptions(screen.getByRole("combobox", { name: "Premier jour" }), "Samedi");
    await user.click(mealBox("Dîner de lundi"));
    await say(user, "un bœuf bourguignon");

    await user.click(screen.getByRole("button", { name: "Recommencer" }));
    expect(screen.getByText(/Recommencer \?/)).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Annuler" }));
    expect(screen.queryByText(/Recommencer \?/)).toBeNull();
    expect(screen.getByRole("heading", { name: FIRST_DISH })).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Recommencer" }));
    await user.click(screen.getByRole("button", { name: "Effacer" }));
    expect(screen.queryByRole("heading", { name: FIRST_DISH })).toBeNull();
    expect(screen.queryByText("un bœuf bourguignon")).toBeNull();
    expect(screen.getByRole("heading", { name: "Votre demande" })).toBeTruthy();
    expect(screen.getByRole<HTMLSelectElement>("combobox", { name: "Premier jour" }).value).toBe(
      "sat",
    );
    expect(mealBox("Dîner de lundi").checked).toBe(false);
  });
});

// Un ingrédient en plus dans le plat a : hors saison en novembre, donc une erreur de saison par ingrédient.
const OFF_SEASON = ["tomate", "poivron"] as const;

function withErrors(count: 1 | 2, qty: number): string {
  return menuWith((reply) => {
    for (const name of OFF_SEASON.slice(0, count)) {
      reply.dishes[0]!.ingredients.push({
        name,
        qty,
        unit: "g",
        form: "fresh",
        category: null,
        sameDay: false,
      });
    }
  });
}

const withoutPulses = () =>
  menuWith((reply) => {
    reply.dishes[3]!.ingredients = reply.dishes[3]!.ingredients.filter(
      (ingredient) => ingredient.name !== "lentilles corail",
    );
  });

describe("constats", () => {
  it("le badge dit « 1 erreur » au singulier", async () => {
    const errors = setup([withErrors(1, 100)]);
    await ready();
    await say(errors.user, "un menu");
    expect(screen.getByText("1 erreur")).toBeTruthy();
  });

  it("un seul avertissement, aucune erreur : « 1 avertissement »", async () => {
    const { user } = setup([withoutPulses()]);
    await ready();
    await say(user, "un menu");
    expect(screen.getByText("1 avertissement")).toBeTruthy();
    expect(screen.queryByText(/erreur/)).toBeNull();
  });

  it("« Des erreurs restent après 3 essais » : le nombre d'essais du cycle, pas le numéro du meilleur", async () => {
    // L'essai 1 (une erreur) est retenu ; les essais 2 et 3 en ont deux.
    const { user } = setup([withErrors(1, 100), withErrors(2, 100), withErrors(2, 200)]);
    await ready();
    await say(user, "un menu");
    expect(screen.getByText(/Des erreurs restent après 3 essais/)).toBeTruthy();
  });

  it("« Cycle interrompu » : un menu avec une erreur, puis un essai qui échoue", async () => {
    const { user, model } = setup([withErrors(1, 100)]);
    await ready();
    model.state.hold = true;
    await type(user, "un menu");
    await user.click(sendButton());
    await waitFor(() => {
      expect(model.calls).toHaveLength(1);
    });
    model.release(0);
    await waitFor(() => {
      expect(model.calls).toHaveLength(2);
    });
    model.fail(1, new Error("Connexion à Mammouth impossible : vérifiez le réseau."));
    const alert = await screen.findByText("Cycle interrompu");
    const box = alert.closest("[role=alert]")!;
    expect(box.textContent).toContain("Connexion à Mammouth impossible : vérifiez le réseau.");
    expect(
      screen.getByRole("heading", { name: "a. Cabillaud, fondue de poireaux et riz complet" }),
    ).toBeTruthy();
  });
});

describe("échecs sans menu", () => {
  it("un refus : « Claude a refusé la demande »", async () => {
    const { user } = setup([""], { stopReasons: ["refusal"] });
    await ready();
    await say(user, "un menu");
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Claude a refusé la demande")).toBeTruthy();
    expect(alert.textContent).toContain("Reformulez votre message.");
  });

  it("une réponse coupée sans menu : « Réponse coupée »", async () => {
    const { user } = setup(['{"note":'], { stopReasons: ["max_tokens"] });
    await ready();
    await say(user, "un menu");
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Réponse coupée")).toBeTruthy();
    expect(alert.textContent).toContain("trop longue");
  });
});

describe("changements en attente", () => {
  it("« Premier jour changé » apparaît quand il diffère de celui du calcul, et disparaît au retour", async () => {
    const { user } = setup([MENU]);
    await ready();
    await say(user, "un menu");
    expect(screen.queryByText(/Premier jour changé/)).toBeNull();
    await user.selectOptions(screen.getByRole("combobox", { name: "Premier jour" }), "Lundi");
    expect(
      screen.getByText(
        "Premier jour changé : pris en compte au prochain message et à la validation.",
      ),
    ).toBeTruthy();
    await user.selectOptions(screen.getByRole("combobox", { name: "Premier jour" }), "Dimanche");
    expect(screen.queryByText(/Premier jour changé/)).toBeNull();
  });

  it("« Grille changée » compare à la grille demandée, pas aux plats : un menu de 0 plat n'en affiche pas", async () => {
    const empty = menuWith((reply) => {
      reply.dishes = [];
    });
    const { user } = setup([empty]);
    await ready();
    await say(user, "un menu");
    expect(screen.getByText("Aucun plat dans ce menu : demandez une modification.")).toBeTruthy();
    expect(screen.queryByText(/Grille changée/)).toBeNull();
    await user.click(mealBox("Dîner de lundi"));
    expect(
      screen.getByText("Grille changée : prise en compte au prochain message et à la validation."),
    ).toBeTruthy();
    await user.click(mealBox("Dîner de lundi"));
    expect(screen.queryByText(/Grille changée/)).toBeNull();
  });
});

describe("accessibilité et focus", () => {
  it("le premier jour et la grille sont nommés", async () => {
    setup([MENU]);
    await ready();
    expect(screen.getByRole("combobox", { name: "Premier jour" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Repas à couvrir" })).toBeTruthy();
  });

  it("après « Effacer », le focus est dans le champ de demande", async () => {
    const { user } = setup([MENU]);
    await ready();
    await say(user, "un menu");
    await user.click(screen.getByRole("button", { name: "Recommencer" }));
    await user.click(screen.getByRole("button", { name: "Effacer" }));
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Demande" }));
  });

  it("la zone d'état existe aussi pendant le chargement et quand les réglages sont indisponibles", async () => {
    setup([MENU], { readError: "base verrouillée" });
    // Juste après le rendu, sans rien attendre : les réglages se chargent.
    expect(screen.getByRole("status")).toBeTruthy();
    await screen.findByText("Réglages indisponibles");
    expect(screen.getByRole("status")).toBeTruthy();
  });
});

describe("menu remplacé", () => {
  const swapped = menuWith((reply) => {
    reply.dishes[0]!.ingredients[0]!.name = "navet";
  });

  it("une fenêtre « éviter » ouverte pendant un appel est fermée quand le menu change, sans rien enregistrer", async () => {
    const { user, model, settings } = setup([MENU, swapped]);
    await ready();
    await say(user, "un menu");
    model.state.hold = true;
    await type(user, "change le premier ingrédient");
    await user.click(sendButton());
    await waitFor(() => {
      expect(model.calls).toHaveLength(2);
    });
    await user.click(screen.getByRole("button", { name: /^poireau 600 g/ }));
    await user.type(screen.getByRole("textbox", { name: "Raison (facultative)" }), "trop cher");
    expect(screen.getByText(/dans les prochains menus/)).toBeTruthy();
    model.state.hold = false;
    model.release(0);
    await screen.findByRole("button", { name: /^navet 600 g/ });
    expect(screen.queryByText(/dans les prochains menus/)).toBeNull();
    expect(screen.queryByRole("textbox", { name: "Raison (facultative)" })).toBeNull();
    expect(settings.written).toHaveLength(0);
  });

  it("la confirmation « éviter » disparaît quand une modification est acceptée", async () => {
    const { user } = setup([MENU]);
    await ready();
    await say(user, "un menu");
    await user.click(screen.getByRole("button", { name: /^poireau 600 g/ }));
    await user.click(screen.getByRole("button", { name: "Éviter" }));
    expect(await screen.findByText(/ajouté aux aliments à éviter/)).toBeTruthy();
    await say(user, "une modification");
    expect(screen.queryByText(/ajouté aux aliments à éviter/)).toBeNull();
  });
});

describe("refus d'un doublon", () => {
  it("le message cite le terme sans caractère invisible", async () => {
    const dirty = menuWith((reply) => {
      reply.dishes[0]!.ingredients[0]!.name = "poireau\u202e\u200b";
    });
    const { user } = setup([dirty]);
    await ready();
    await say(user, "un menu");
    const ingredient = () => screen.getByRole("button", { name: /^poireau 600 g/ });
    await user.click(ingredient());
    await user.click(screen.getByRole("button", { name: "Éviter" }));
    await screen.findByText(/ajouté aux aliments à éviter/);
    await user.click(ingredient());
    await user.click(screen.getByRole("button", { name: "Éviter" }));
    const message = await screen.findByText(/est déjà dans la liste/);
    expect(message.textContent).toContain("poireau");
    expect(message.textContent).not.toMatch(/[\u202e\u200b]/);
  });
});

const BUDGET_ERROR = "Entrez un montant supérieur à 0 et au plus 10 000 €, ou laissez vide.";
const budgetField = () => screen.getByRole<HTMLInputElement>("textbox", { name: /^Budget max/ });
// Le coût du menu d'exemple, avec la seule table INSEE : la table de l'utilisateur n'est pas lue dans ces tests.
const MENU_COST = menuCost(menuFromReply(menuReply), buildIngredientIndex(REFERENTIAL), [
  inseeLookup(INSEE_TABLE),
]);

describe("menu courant : coût et budget", () => {
  it("affiche la ligne de coût exacte, la mention et les sources, sans budget", async () => {
    const { user } = setup([MENU]);
    await ready();
    await say(user, "un menu");
    expect(screen.getByText(totalText(MENU_COST))).toBeTruthy();
    expect(
      screen.getByText(
        "Placard non compris. Le détail des prix par ligne est dans Courses, après validation.",
      ),
    ).toBeTruthy();
    expect(screen.getByText(sourcesNotice(MENU_COST))).toBeTruthy();
    expect(screen.queryByText(/budget de/)).toBeNull();
    expect(screen.getByText("Aucun constat détecté")).toBeTruthy();
  });

  it("budget de 1 € et menu plus cher : 1 avertissement, le constat exact, « Valider ce menu » reste actif", async () => {
    const { user, session } = setup([MENU]);
    await ready();
    await user.type(budgetField(), "1");
    await say(user, "un menu");
    const finding = checkBudget(MENU_COST, 1);
    expect(finding).not.toBeNull();
    expect(screen.getByText("1 avertissement")).toBeTruthy();
    expect(screen.getByText((content) => content === `budget : ${finding!.message}`)).toBeTruthy();
    expect(finding!.message).toMatch(
      /^Coût estimé (au moins )?[\d,]+ € pour un budget de 1,00 € : /,
    );
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Valider ce menu" }).disabled,
    ).toBe(false);
    expect(session.snapshot().current?.check.findings.some((f) => f.rule === "budget")).toBe(false);
  });

  it("budget de 1 000 € : « respecté sur les prix connus », aucun constat", async () => {
    const { user } = setup([MENU]);
    await ready();
    await user.type(budgetField(), "1000");
    await say(user, "un menu");
    expect(MENU_COST.unknown).toBeGreaterThan(0);
    expect(
      screen.getByText(
        `${totalText(MENU_COST)} · budget de 1000,00 € respecté sur les prix connus`,
      ),
    ).toBeTruthy();
    expect(screen.getByText("Aucun constat détecté")).toBeTruthy();
  });

  it("changer le budget met le constat à jour tout de suite, sans appel au modèle", async () => {
    const { user, model } = setup([MENU]);
    await ready();
    await say(user, "un menu");
    expect(model.calls).toHaveLength(1);
    await user.type(budgetField(), "1");
    expect(screen.getByText("1 avertissement")).toBeTruthy();
    await user.clear(budgetField());
    await user.type(budgetField(), "1000");
    expect(screen.queryByText("1 avertissement")).toBeNull();
    expect(screen.getByText(/budget de 1000,00 € respecté/)).toBeTruthy();
    await user.clear(budgetField());
    expect(screen.queryByText(/budget de/)).toBeNull();
    expect(model.calls).toHaveLength(1);
  });

  it("un budget dépassé s'affiche sans entrer dans `check.findings`, et le prompt de modification ne donne que le plafond", async () => {
    const { user, model, session } = setup([MENU]);
    await ready();
    await user.type(budgetField(), "1");
    await say(user, "un menu");
    expect(screen.getByText("1 avertissement")).toBeTruthy();
    expect(session.snapshot().current?.check.findings.some((f) => f.rule === "budget")).toBe(false);
    await say(user, "sans navet");
    expect(session.snapshot().current?.check.findings.some((f) => f.rule === "budget")).toBe(false);
    expect(model.calls[1]?.user).toContain("Budget maximum : 1,00 €");
    expect(model.calls[1]?.user).not.toContain("de trop");
  });

  it("un brouillon illisible (20000, session à 2000) : ni « respecté » ni constat ; corrigé en 20, le constat revient", async () => {
    const { user, session } = setup([MENU]);
    await ready();
    await say(user, "un menu");
    // 2000 € : « respecté » ; puis le brouillon devient 20000, illisible, et la session garde 2000.
    await user.type(budgetField(), "2000");
    expect(screen.getByText(/budget de 2000,00 € respecté/)).toBeTruthy();
    await user.type(budgetField(), "0");
    expect(session.snapshot()).toMatchObject({ budget: 2000, budgetInvalid: true });
    expect(screen.queryByText(/respecté/)).toBeNull();
    expect(screen.queryByText("1 avertissement")).toBeNull();
    // On corrige en 1 € : le brouillon redevient lisible, le constat revient.
    await user.clear(budgetField());
    await user.type(budgetField(), "1");
    expect(session.snapshot()).toMatchObject({ budget: 1, budgetInvalid: false });
    expect(screen.getByText("1 avertissement")).toBeTruthy();
  });
});

describe("champ « Budget max (€) »", () => {
  it("taper 20000 puis envoyer : aucun appel, l'erreur du champ, le focus sur le champ ; corriger en 200 puis envoyer", async () => {
    const { user, model } = setup([MENU]);
    await ready();
    await user.type(budgetField(), "20000");
    await type(user, "un menu");
    await user.click(sendButton());
    expect(model.calls).toHaveLength(0);
    expect(model.created()).toBe(0);
    expect(screen.getByText(BUDGET_ERROR)).toBeTruthy();
    expect(document.activeElement).toBe(budgetField());
    await user.clear(budgetField());
    await user.type(budgetField(), "200");
    expect(screen.queryByText(BUDGET_ERROR)).toBeNull();
    await user.click(sendButton());
    await waitFor(() => {
      expect(model.calls).toHaveLength(1);
    });
    expect(model.calls[0]?.user).toContain("Budget maximum : 200,00 €");
  });

  it("effacer puis taper 0, puis Entrée sur le bouton d'envoi : aucun appel ; contrôle positif avec 60", async () => {
    const { user, model } = setup([MENU]);
    await ready();
    await type(user, "un menu");
    await user.type(budgetField(), "0");
    sendButton().focus();
    await user.keyboard("{Enter}");
    expect(model.calls).toHaveLength(0);
    expect(screen.getByText(BUDGET_ERROR)).toBeTruthy();
    await user.clear(budgetField());
    await user.type(budgetField(), "60");
    sendButton().focus();
    await user.keyboard("{Enter}");
    await waitFor(() => {
      expect(model.calls).toHaveLength(1);
    });
    expect(model.calls[0]?.user).toContain("Budget maximum : 60,00 €");
  });

  it("vider le champ puis envoyer : aucune ligne de budget", async () => {
    const { user, model } = setup([MENU]);
    await ready();
    await user.type(budgetField(), "60");
    await user.clear(budgetField());
    await say(user, "un menu");
    expect(model.calls[0]?.user).not.toContain("Budget maximum");
  });

  it.each([
    ["0", "0"],
    ["20000", "20000"],
  ])("%s puis Tab : l'erreur exacte, le champ garde la saisie", async (typed, shown) => {
    const { user, session } = setup([MENU]);
    await ready();
    await user.type(budgetField(), typed);
    expect(screen.queryByText(BUDGET_ERROR)).toBeNull();
    await user.tab();
    expect(screen.getByText(BUDGET_ERROR)).toBeTruthy();
    expect(budgetField().value).toBe(shown);
    expect(session.snapshot().budgetInvalid).toBe(true);
    if (typed === "0") expect(session.snapshot().budget).toBeNull();
  });

  it("champ vide : budget null ; 45,5 : budget 45,5", async () => {
    const { user, session } = setup([MENU]);
    await ready();
    await user.type(budgetField(), "60");
    await user.clear(budgetField());
    expect(session.snapshot()).toMatchObject({
      budget: null,
      budgetDraft: "",
      budgetInvalid: false,
    });
    await user.type(budgetField(), "45,5");
    expect(session.snapshot().budget).toBe(45.5);
    expect(budgetField().value).toBe("45,5");
  });

  it("la frappe de 45, publie 45 (le séparateur final est lisible), puis 45,5 publie 45,5", async () => {
    const { user, session } = setup([MENU]);
    await ready();
    await user.type(budgetField(), "45,");
    expect(session.snapshot().budget).toBe(45);
    expect(budgetField().value).toBe("45,");
    await user.type(budgetField(), "5");
    expect(session.snapshot().budget).toBe(45.5);
    expect(budgetField().value).toBe("45,5");
    expect(screen.queryByText(BUDGET_ERROR)).toBeNull();
  });

  it("le champ est désactivé pendant un appel", async () => {
    const { user, model } = setup([MENU]);
    await ready();
    model.state.hold = true;
    await type(user, "un menu");
    await user.click(sendButton());
    await waitFor(() => {
      expect(model.calls).toHaveLength(1);
    });
    expect(budgetField().disabled).toBe(true);
    model.release(0);
    await screen.findByRole("heading", { name: FIRST_DISH });
    expect(budgetField().disabled).toBe(false);
  });

  it("« Recommencer » garde le budget, et le champ aussi", async () => {
    const { user } = setup([MENU]);
    await ready();
    await user.type(budgetField(), "60");
    await say(user, "un menu");
    await user.click(screen.getByRole("button", { name: "Recommencer" }));
    await user.click(screen.getByRole("button", { name: "Effacer" }));
    expect(budgetField().value).toBe("60");
  });
});

describe("table de prix de l'utilisateur dans le menu courant", () => {
  const UNREADABLE =
    "Votre table de prix ne peut pas être lue : les coûts utilisent seulement les autres sources.";

  it("table illisible : l'alerte avec le message dans le menu courant ; « Réessayer » relit ; une lecture réussie la retire", async () => {
    const { user, priceStore, prices } = setup([MENU], {
      preparePrices: (store) => {
        store.state.listError = "Lecture de la table de prix impossible.";
      },
    });
    await ready();
    await say(user, "un menu");
    const alert = await screen.findByText(new RegExp(`^${UNREADABLE}`));
    expect(alert.textContent).toContain("Lecture de la table de prix impossible.");
    // Le coût de l'INSEE reste affiché, et la validation reste permise.
    expect(screen.getByText(totalText(MENU_COST))).toBeTruthy();
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Valider ce menu" }).disabled,
    ).toBe(false);
    expect(priceStore.state.lists).toBe(1);
    priceStore.state.listError = null;
    await user.click(screen.getByRole("button", { name: "Réessayer" }));
    await waitFor(() => {
      expect(screen.queryByText(new RegExp(`^${UNREADABLE}`))).toBeNull();
    });
    expect(priceStore.state.lists).toBe(2);
    expect(prices.snapshot().manual.status).toBe("ready");
  });

  it("table en cours de lecture : « Valider ce menu » est désactivé avec la phrase, puis actif à la fin de la lecture", async () => {
    const { user, priceStore } = setup([MENU], {
      preparePrices: (store) => {
        store.state.holdList = true;
      },
    });
    await ready();
    await say(user, "un menu");
    const validate = () =>
      screen.getByRole<HTMLButtonElement>("button", { name: "Valider ce menu" });
    expect(validate().disabled).toBe(true);
    expect(screen.getByText("Lecture de votre table de prix…")).toBeTruthy();
    await waitFor(() => {
      expect(priceStore.heldLists).toHaveLength(1);
    });
    priceStore.heldLists[0]!();
    await waitFor(() => {
      expect(validate().disabled).toBe(false);
    });
    expect(screen.queryByText("Lecture de votre table de prix…")).toBeNull();
  });
});

describe("consignes de la conversation", () => {
  const instructionsField = () =>
    screen.getByRole("textbox", { name: "Consignes de la conversation" });
  const replace = async (user: User, text: string) => {
    fireEvent.change(instructionsField(), { target: { value: text } });
    await user.click(document.body);
  };

  it("le bloc montre les consignes permanentes, le compteur et le rappel", async () => {
    setup([MENU]);
    await ready();
    expect((instructionsField() as HTMLTextAreaElement).value).toMatch(/^Tu composes des menus/);
    expect(screen.getByText(/\/ 4 000 caractères/)).toBeTruthy();
    expect(
      screen.getByText(/Les règles vérifiées par l'app \(conservation/, { selector: "p" }),
    ).toBeTruthy();
  });

  it("modifier le texte n'appelle pas l'IA ; le message suivant l'envoie", async () => {
    const { user, model } = setup([MENU, MENU]);
    await ready();
    await say(user, "un menu");
    await replace(user, "Cuisine italienne.");
    expect(model.calls).toHaveLength(1);
    await say(user, "plus léger");
    expect(model.calls[1]?.system.startsWith("Cuisine italienne.")).toBe(true);
  });

  it("« Garder pour les prochaines fois » enregistre les consignes permanentes, sans appel", async () => {
    const { user, model, settings } = setup([MENU]);
    await ready();
    await replace(user, "Cuisine italienne.");
    await user.click(screen.getByRole("button", { name: "Garder pour les prochaines fois" }));
    await waitFor(() => {
      expect(lastWritten(settings.written).instructions).toBe("Cuisine italienne.");
    });
    expect(screen.getByText("Consignes permanentes mises à jour.")).toBeTruthy();
    expect(model.calls).toHaveLength(0);
  });

  it("« Garder pour les prochaines fois » est désactivé pendant un appel, actif ensuite", async () => {
    const { user, model } = setup([MENU]);
    await ready();
    model.state.hold = true;
    await type(user, "un menu");
    await user.click(sendButton());
    await waitFor(() => {
      expect(model.calls).toHaveLength(1);
    });
    const keep = () =>
      screen.getByRole<HTMLButtonElement>("button", { name: "Garder pour les prochaines fois" });
    expect(keep().disabled).toBe(true);
    model.release(0);
    await screen.findByRole("heading", { name: FIRST_DISH });
    expect(keep().disabled).toBe(false);
  });

  it("« Rétablir le texte d'origine » remet le texte de l'app dans le bloc", async () => {
    const { user } = setup([MENU]);
    await ready();
    await replace(user, "Cuisine italienne.");
    await user.click(screen.getByRole("button", { name: "Rétablir le texte d'origine" }));
    expect((instructionsField() as HTMLTextAreaElement).value).toMatch(/^Tu composes des menus/);
  });

  it("un texte vide empêche l'envoi, avec un message", async () => {
    const { user, model } = setup([MENU]);
    await ready();
    await replace(user, "");
    await type(user, "un menu");
    await user.click(sendButton());
    expect(await screen.findByText(/consignes de la conversation sont vides/)).toBeTruthy();
    expect(model.calls).toHaveLength(0);
  });
});

describe("repas express", () => {
  const box = (meal: string) =>
    screen.queryByRole<HTMLInputElement>("checkbox", { name: `Express, ${meal}` });
  const LIMITS = "Express : 15 min de préparation au plus, à table en 30 min au plus.";

  it("l'option n'est proposée que sur un repas minute, et disparaît quand il repasse en batch cook", async () => {
    const { user, session } = setup([MENU]);
    await ready();
    expect(box("dîner de lundi")).toBeNull();
    expect(screen.queryByText(LIMITS)).toBeNull();
    await user.selectOptions(modeOf("dîner de lundi"), "minute");
    expect(screen.getByText(LIMITS)).toBeTruthy();
    expect(box("dîner de lundi")?.checked).toBe(false);
    await user.click(box("dîner de lundi")!);
    expect(box("dîner de lundi")?.checked).toBe(true);
    expect(session.snapshot().meals[0]).toEqual({ ...minuteMeal("mon"), express: true });
    await user.selectOptions(modeOf("dîner de lundi"), "batch");
    expect(box("dîner de lundi")).toBeNull();
    expect(session.snapshot().meals[0]).toEqual(batchMeal("mon"));
  });

  it("le menu affiché signale un repas express", async () => {
    const { user, session } = setup([MENU]);
    await ready();
    await user.selectOptions(modeOf("dîner de lundi"), "minute");
    await user.click(box("dîner de lundi")!);
    await say(user, "un menu");
    expect(session.snapshot().current?.menu.dishes[0]?.meals[0]).toMatchObject({ express: true });
    expect(screen.getByText(/Dîner de lundi · Repas minute express/)).toBeTruthy();
  });
});
