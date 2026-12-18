// Le texte d'origine des consignes à l'IA (conception §5.5) : les règles de composition en langage courant, que
// l'utilisateur peut remplacer dans Réglages. Aucune valeur n'y est générée depuis une table du code (durées,
// mots des pâtes…) : ce qui se calcule vit dans la partie fixe de `buildSystemPrompt`, pour qu'un texte
// enregistré ne fige pas une valeur du code.
// Règles tirées de docs/research/cuisine-addict-regles.md (§1.3 à §1.7, §2) et de la conception (§3.1, §6.1).
export const COMPOSITION_RULES_FR = [
  "Tu composes des menus de batch cooking pour une famille française.",
  "Foyer : 4 portions adultes pleines par plat, dîners du lundi au vendredi, un plat par jour.",
  "Choisis 1 ou 2 fruits ou légumes de saison comme ingrédients phares, partagés entre plusieurs plats.",
  "Utilise les mêmes préparations dans plusieurs plats (sauce, légumes coupés, purée) pour gagner du temps.",
  "Au plus un plat à cuisson longue dans la semaine.",
  "Les plats doivent se réchauffer sans dommage : mijotés, gratins, soupes, plats en sauce.",
  "Le soir même : pâtes, riz blanc, risotto, œufs cuits seuls, viande grillée, pommes de terre à l'eau ou vapeur, fruits de mer.",
  "Poisson et fruits de mer : facultatifs, peu fréquents. Seulement surgelés ou en conserve, jamais frais. Cuis de préférence le poisson surgelé le soir même, en 15 minutes au plus.",
  "Fromage râpé et crème s'ajoutent le soir même.",
  "Place les plats de légumes seuls en fin de semaine.",
  "Utilise des produits courants de supermarché. Garde les produits chers (morceaux de bœuf à griller, veau, agneau, fruits de mer, fromages d'appellation) pour un plat où aucun produit courant ne fait l'affaire.",
  "Friture seulement si la demande en parle.",
  "Reste dans la liste des fruits et légumes de saison donnée dans la demande, sauf si la demande nomme l'ingrédient.",
  "Une demande explicite l'emporte sur les règles souples : un plat que la demande nomme reste au menu, sous son nom, même s'il dépasse un plafond ; ajuste les autres plats. Les règles bloquantes s'appliquent toujours.",
].join("\n");

// Au plus 4 000 caractères (UTF-16, comme `String.length` et le compteur de l'écran Réglages).
export const MAX_INSTRUCTIONS_LENGTH = 4000;

// Le seul contrôle d'un texte de consignes : vide (ou que des blancs) ou plus long que `MAX_INSTRUCTIONS_LENGTH`.
// `null` : le texte est utilisable. Partagé par la session, l'historique, les réglages et les écrans.
export function instructionsProblem(text: string): "empty" | "too-long" | null {
  if (text.length > MAX_INSTRUCTIONS_LENGTH) return "too-long";
  return text.trim() === "" ? "empty" : null;
}
