# Family Meals Helper : conception

Source de vérité du produit : ce document décrit ce que fait l'outil aujourd'hui. Validé par l'utilisateur le 12/11/2026, puis tenu à jour. L'histoire des changements, lot par lot, est dans `docs/roadmap.md` et dans git. Les mots du domaine sont définis dans `GLOSSARY.md`.

## 1. Intention

L'utilisateur fait chaque semaine un **batch cook** : une session de cuisine de 2 à 3 h où il prépare à l'avance plusieurs repas des jours suivants. Il veut aussi des recettes à cuisiner juste avant de manger, seules ou à côté du batch cook. Il reprenait jusqu'ici les menus de cuisine-addict.com et en a fait le tour.

L'outil compose des menus nouveaux à partir d'une envie (« un bœuf bourguignon », « du potimarron »). Il respecte les contraintes du foyer, la saison et les règles de méthode de cuisine-addict. Il produit ensuite la liste de courses, qui sert à commander au drive, et une fiche PDF à suivre en cuisine.

Le partage du travail entre l'IA et le code :

- **L'IA** compose, modifie et rédige, et dialogue avec l'utilisateur.
- **Le code** calcule et vérifie tout ce qui peut l'être : saison, exclusions, conservation, équilibre, planning, quantités, coût. Quand une règle est vérifiable par le code, c'est le code qui tranche.

## 2. Vocabulaire

Les termes du domaine (menu courant, constat, règle bloquante, appareil d'appoint…) sont dans `GLOSSARY.md`. Deux termes techniques s'y ajoutent :

- **`core`** : le package TypeScript pur qui contient toute la logique métier. Il ne dépend ni de Tauri ni du navigateur.
- **port** : une interface de `core` vers l'extérieur (stockage, HTTP, horloge, secrets). L'app desktop, et plus tard un serveur web, fournissent les implémentations.

## 3. Le foyer (décidé par l'utilisateur)

### 3.1 Personnes et repas

- 4 personnes : 2 adultes qui mangent de tout, 2 enfants de 5 et 8 ans sans goût particulier.
- **La grille des repas** : l'utilisateur coche les repas à couvrir, déjeuners et dîners, de 1 à 10. L'IA remplit exactement les repas cochés. Un déjeuner suit les mêmes règles qu'un dîner.
- **La période** commence au **premier jour**, n'importe quel jour de la semaine, et va jusqu'au dîner du cinquième jour suivant (J+5). Le déjeuner du premier jour n'est possible qu'en repas minute.
- **Le mode de chaque repas** est choisi par l'utilisateur, jamais par l'IA :
  - **batch cook** (par défaut) : préparé pendant la session de cuisine ;
  - **minute** : cuisiné juste avant de manger, sans limite de durée ;
  - **minute express** : 15 min de préparation au plus, et 30 min au plus avant de manger, cuisson comprise.
- L'option express se choisit dans la grille. Choisie ou retirée après la composition, elle vaut tout de suite pour le menu affiché, recontrôlé sans appel. Elle disparaît quand le repas repasse en batch cook.
- **Portions** : 4 portions adultes pleines par repas. L'utilisateur peut booster un repas à 6, 8, 10 ou 12 portions, pour avoir des restes. Ces restes sont libres : le menu ne les affecte à aucun repas.
- **Au lancement de l'app** : premier jour le dimanche, les 5 dîners du lundi au vendredi cochés, en batch cook, à 4 portions. La grille n'est pas gardée d'un lancement à l'autre. Quand le premier jour change, les repas cochés encore dans la période le restent, les autres sont retirés. Un repas batch cook qui devient le déjeuner du premier jour reste coché et passe en minute, avec ses portions.
- **CLI** : pas de grille. Elle compose de 1 à 5 dîners (nombre lu dans la demande, 5 par défaut), en batch cook, à 4 portions, à partir du lendemain de la session.
- Une alimentation variée, équilibrée et healthy, selon mangerbouger.fr (§6.3). Les plats hors de ces recommandations (très riches, frits) apparaissent seulement si la demande les mentionne.
- La session de cuisine dure 3 h au maximum. L'objectif est 2 h à 2 h 30.
- La session de cuisine a lieu le premier jour, s'il y a au moins un repas batch cook ; sinon il n'y a pas de session. Ce jour est le **dimanche** par défaut (décision de l'utilisateur, 2026-11-13) : champ « Premier jour » dans l'app, option `--session-day` en CLI. Le nombre de jours entre la session et chaque repas batch cook décide de la conservation (§6.2).

**Aliments à éviter**, toujours appliqués :

- Chaque entrée a un terme (60 caractères au plus) et une raison facultative (« n'aime pas », « introuvable » ; 120 caractères au plus). La liste a 200 entrées au plus.
- **Pas de groupes d'allergènes** (décision de l'utilisateur, 2026-11-14 : personne n'est allergique dans le foyer). On exclut chaque ingrédient par son nom : exclure le lait n'exclut pas le beurre.

### 3.2 Équipement

- **Toujours disponible** : le four, une plaque induction 4 feux, un Thermomix TM5 et un Kenwood Cooking Chef. Le Kenwood chauffe (mijotage, sauces) et sert aussi à trancher et à râper. S'y ajoutent des casseroles, une poêle en inox et un mixeur plongeant.
- **Appareils d'appoint, un au maximum par session de cuisine et un par repas minute** :
  - un Cookeo, pour la cuisson sous pression ;
  - un cuiseur vapeur multi-étages Cuisinart ;
  - un airfryer, petit modèle, pour de petites quantités.
- L'outil choisit un appareil d'appoint seulement quand il fait gagner du temps, et il le nomme. Une session sans appareil d'appoint est normale : la place en cuisine est limitée.
- Les appareils forment une table fixe dans le code (`HOUSEHOLD_EQUIPMENT`, `packages/core/src/equipment/household.ts`). On ne peut ni en ajouter ni en retirer.
- Les capacités sont des maximums, pas un objectif : four 2 plats, plaque 4 feux, Thermomix 1, Kenwood 1, et 1 pour chaque appareil d'appoint.
- Dans les Réglages, l'utilisateur règle la **disponibilité** et la **capacité** (entier de 1 à 10) de chaque appareil. L'app applique ces réglages à la composition, à la validation et à la fiche. La CLI garde l'équipement du code.

## 4. Périmètre

**Objectifs**

- Des menus nouveaux et variés autour de l'envie de l'utilisateur.
- Les règles bloquantes respectées à chaque menu remis à l'utilisateur.
- Une liste de courses utilisable telle quelle au drive, et une fiche utilisable telle quelle en cuisine.
- Un code qui grandit par ajout de modules, et une logique qui passe sur un serveur web sans être réécrite.

**Hors périmètre pour cette version** : plusieurs utilisateurs ou des comptes ; des prix exacts du magasin ou une commande au drive ; les desserts, les goûters ; le calcul des nutriments ; le mobile ; une version web ; la reprise des recettes de cuisine-addict (on n'en reprend que les règles).

**Ce qui fait jeter un menu à l'utilisateur, même s'il est valide** :

- des ingrédients exotiques ou difficiles à trouver ;
- un coût trop élevé ;
- une session de cuisine de plus de 3 h ;
- un manquement à la sécurité alimentaire ;
- des plats qui reviennent d'une semaine à l'autre.

Pour le premier point, c'est l'utilisateur qui juge, car l'outil ne connaît pas son magasin. L'IA reste sur des produits courants de supermarché. Quand l'utilisateur refuse un ingrédient, il l'ajoute en un clic à ses aliments à éviter (§5.3).

## 5. Parcours

### 5.1 La demande

L'utilisateur écrit en langage libre :

- un plat imposé (« un bœuf bourguignon, compose-moi 4 dîners avec ») ;
- des contraintes combinées : plat, style, temps de préparation ;
- ou un seul ingrédient.

Le budget ne se donne pas dans la demande : seul le champ « Budget max (€) » (ou `--budget`) fixe le plafond (§6.6). « 60 € » écrit dans la demande ne compte pas.

**Une demande explicite l'emporte sur une règle souple.** Un bourguignon demandé compte dans le plafond de viande rouge, mais il ne doit pas être retiré à cause de ce plafond : l'IA ajuste les autres plats. Les règles bloquantes s'appliquent toujours.

Cette priorité tient au **prompt**, pas au code (décision de l'utilisateur, 2026-11-13) :

- Le code ne devine pas quel plat la demande nomme. Un détecteur de plat demandé a existé ; il a été supprimé parce qu'il produisait des régressions.
- Tout constat de plafond (`meat`, `cured-meat`) ou de `same-protein` est renvoyé une fois à l'IA, avec la phrase « Si la demande nomme un de ces plats, garde-le et ajuste les autres. ».
- La vraie garantie est le **plat épinglé** : le code refuse un menu qui retire un plat épinglé (règle `pinned`). L'IA peut épingler un nouveau plat par le champ `requested` ; un plat déjà présent s'épingle à la main dans l'app. Un plat épinglé peut être modifié, il garde son nom.

### 5.2 La composition

1. L'IA propose un menu : les plats, le ou les repas prévus pour chacun, les accompagnements préparés le jour même. Un plat batch cook sert à 2 repas au plus, jamais deux repas de suite ; un repas minute a toujours son propre plat. Un menu a 5 plats batch cook au plus. Pour chaque plat, elle donne aussi ses grandes phases (préparation, cuisson) avec durée, appareil et présence de l'utilisateur requise ou non.
2. Le code vérifie le menu (§6) et construit un premier planning (§6.4).
3. S'il y a des constats `error`, ou des constats `warning` pas encore soumis à l'IA, `core` renvoie les constats à l'IA pour correction. Un constat `warning` n'est renvoyé qu'une fois par règle (pas par plat). Ce cycle va jusqu'à 3 essais. Pendant ce temps, l'utilisateur voit « vérification en cours ». Après 3 essais, il voit le meilleur menu obtenu avec ses constats : celui qui a le moins de constats `error`, puis le moins de `warning`.
4. L'utilisateur voit le menu courant : les plats, leurs repas, la conservation, la durée de session calculée (s'il y a une session), le coût estimé et les avertissements.

### 5.3 La conversation

- Chaque message de l'utilisateur produit une **modification** du menu courant, qui repasse par les étapes 2 et 3 de §5.2.
- Une demande ciblée (« remplace le plat 3 ») ne change que ce qu'elle vise. L'IA peut toucher un autre plat si une règle l'exige, par exemple pour garder un ingrédient partagé ; elle nomme alors ce plat et dit pourquoi.
- L'IA reçoit le menu courant en données structurées, un résumé de la conversation et les plats des 5 derniers menus de l'historique.
- Sur un ingrédient du menu, l'action « éviter cet ingrédient » l'ajoute aux aliments à éviter, avec une raison. L'aliment compte à partir du message suivant et à la validation ; rien n'est retiré du menu affiché. Les raisons ne sont pas données à l'IA.
- Un changement du premier jour, des repas cochés ou de leur mode compte à partir du message suivant et à la validation.
- Un changement de portions s'applique tout de suite, sans appel à l'IA : le code recalcule les quantités en proportion, depuis celles que l'IA a données, et arrondit les pièces au-dessus. Il refait les contrôles et le coût. Les durées des étapes ne changent pas : une ligne dit que la durée affichée n'a pas été recalculée. La fiche de repli, qui reprend ces durées, porte la même ligne.

### 5.4 Après la validation

Dans l'app :

1. Au clic « Valider ce menu », le menu est contrôlé de nouveau avec les réglages, le premier jour et la grille des repas affichés. Un constat `error` bloque, sans appel à l'IA.
2. L'IA rédige le détail : les étapes de la session de cuisine, avec des repères d'ingrédients, une ligne par repas batch cook pour « Dans la semaine », et la recette complète de chaque repas minute, avec autant d'étapes qu'il en faut. Cela prend 1 à 3 appels ; le nombre réel est affiché.
3. Le code recalcule le planning à partir des étapes et contrôle le détail : repères, exclusions, appareils, 3 h. S'il échoue, l'IA corrige les étapes sans changer les plats, en 3 essais au plus.
4. Si le planning dépasse encore 3 h, ou si le détail est inutilisable, l'app demande, avec deux boutons égaux :
   - « Revenir au menu » : le détail payé est abandonné ;
   - « Garder la fiche » : la fiche porte un avertissement (plus de 3 h), ou c'est une fiche de repli bâtie sur les grandes phases.
5. Le code produit la liste de courses et la fiche. La fiche est rendue dans la vue web, enregistrée dans l'historique, puis ouverte dans Aperçu. Elle peut être exportée dans Téléchargements, sans jamais écraser un fichier. L'historique garde les 5 derniers menus validés.

En CLI (`batch`), il n'y a pas de retour au menu :

- plus de 3 h après 3 essais : fiche avec avertissement, code de sortie 1 ;
- détail faux ou illisible : fiche de repli, code 1 ;
- pas de fiche seulement quand il n'y a aucun menu utilisable : code 2.

### 5.5 Les consignes à l'IA

Les **consignes à l'IA** sont le texte de règles de composition que l'IA reçoit avant la demande (saison, préparations communes, réchauffage, produits courants…). L'utilisateur les modifie, à deux portées :

- **Consignes permanentes**, dans Réglages : elles valent pour toute nouvelle conversation. Au départ, c'est le texte d'origine de l'app.
- **Consignes de la conversation**, dans un bloc repliable de l'écran Composer : une copie des consignes permanentes prise au début de la conversation, modifiable pour elle seule. Elles valent jusqu'à la validation ou l'abandon. Un changement des consignes permanentes pendant une conversation ne la touche pas.

Règles :

- Seul ce texte est modifiable. La grille des repas (jours, modes, portions) est envoyée à part et l'emporte sur lui ; le texte d'origine ne parle ni de jours ni de portions. Le format de réponse, les tables de conservation, d'équilibre et d'équipement, et la liste des ingrédients connus restent fixes : le code les relit ou les vérifie. Les consignes du détail (§5.4) ne sont pas modifiables.
- Un changement des consignes de la conversation compte à partir du message suivant, comme le premier jour (§5.3) ; il ne relance rien.
- « Garder pour les prochaines fois » copie les consignes de la conversation dans les consignes permanentes, sans rien relancer.
- « Rétablir le texte d'origine » remet le texte de l'app, dans Réglages comme dans Composer.
- Quand une version de l'app change le texte d'origine et que l'utilisateur a modifié ses consignes permanentes, son texte est gardé ; Réglages signale que le texte d'origine a changé, avec un moyen de le voir et de le rétablir.
- 4 000 caractères au plus, compteur affiché. Une ligne sous le champ rappelle que les règles vérifiées par l'app (conservation, aliments à éviter, poisson, 3 h…) s'appliquent toujours ; le texte n'est pas analysé.
- Un menu validé garde ses consignes dans l'historique quand elles diffèrent des consignes permanentes.
- Les consignes permanentes sont enregistrées avec les réglages. La CLI `compose` garde le texte d'origine.

## 6. Règles et vérifications

Chaque règle existe sous deux formes :

- **en texte**, dans le prompt système, pour que l'IA compose juste du premier coup ;
- **en code**, dans `core`, qui produit des constats.

Le prompt système, qui contient les règles longues, est mis en cache (prompt caching).

### 6.1 Méthode cuisine-addict

Source : `docs/research/cuisine-addict-regles.md`. Ce fichier extrait 17 guides et donne la page d'origine de chaque règle. On en tire :

- **un texte de règles pour le prompt**, qui couvre :
  - la composition : 1 ou 2 ingrédients de saison phares partagés entre les plats, des préparations communes, au plus une cuisson longue, des cuissons réparties entre les appareils ;
  - l'organisation de la session de cuisine ;
  - ce qui se prépare le jour même : pâtes, riz, risotto, œufs, grillades, poisson ; le fromage et la crème s'ajoutent ce jour-là ;
  - le réchauffage et les aliments à ne pas réchauffer ;
- **des tables de données pour le code** (`packages/core/src/rules/conservation-table.ts`) : la congélation par catégorie d'aliment, avec des exceptions par nom d'ingrédient, la liste des aliments qui ne se congèlent pas, la liste des aliments qui ne se réchauffent pas.

Le prompt est généré à partir de ces tables, pour que le texte et le contrôle ne divergent pas. Les durées au frigo, elles, viennent des sources officielles (§6.2).

La liste « ne se réchauffe pas » contrôlée par le code est courte :

- les pâtes : `warning`, sauf dans un gratin, des lasagnes ou des cannelloni ;
- les fruits de mer : `error` (§6.3).

Le risotto, le riz et le reste de §6.1 passent seulement par le prompt.

### 6.2 Conservation (règles bloquantes)

- Les durées au frigo viennent des sources sanitaires françaises et européennes (`docs/research/conservation-sources-officielles.md`), pas de cuisine-addict (décision de l'utilisateur, 2026-12-18, après un plat tourné au 3e jour). Plafond : **2 jours** pour tout ce qui est préparé d'avance (ANSES : « une durée inférieure à 3 jours est fréquemment recommandée » ; ministère de l'Agriculture : 48 h). Riz cuit : 1 jour. Poisson, fruits de mer, champignons : 1 jour.
- Un plat se conserve aussi longtemps que son ingrédient le plus fragile. La durée vient de la catégorie de l'ingrédient (ou de son exception), pas du type de plat.
- La durée se compte depuis le jour de session (§3.1) : avec une session le dimanche, le lundi est à 1 jour, le vendredi à 5 jours.
- Un repas minute n'est pas concerné : tout y est préparé le jour même.
- Un plat servi à deux repas est jugé pour chacun : la part du second peut être à congeler quand celle du premier reste au frigo.
- Les ingrédients préparés le jour même (`sameDay`) ne comptent pas pour la conservation. L'IA les marque elle-même ; le code la croit.
- Si un plat est prévu après la fin de sa conservation au frigo, il est **à congeler** dès la fin de la session, avec sa consigne de décongélation. C'est le code qui le calcule, jamais l'IA qui le déclare.
- S'il ne se congèle pas du tout, c'est un constat `error`. S'il se congèle mal (pomme de terre, légumes secs, fromage…), c'est un `warning`.
- **Restes d'un repas boosté** : la fiche dit comment les garder, d'après un calcul du code. En batch cook, le surplus est mis à part et congelé dès la fin de la session ; si le plat ne se congèle pas, la fiche donne le dernier jour pour le finir. Pour un repas minute, les restes vont au frigo pour la durée du plat, 2 jours au plus, comptée depuis ce repas. La durée se calcule alors sur tous les ingrédients, ceux du jour même compris. Un ajout du jour même plus fragile que la préparation raccourcit aussi le dernier jour d'un plat batch cook. Un repas batch cook dont tout se prépare le jour même suit la règle du repas minute. Quand le surplus est congelé et que le plat a des ajouts du jour même, la fiche dit aussi quoi faire de ce qui reste après le repas, ajouts compris : au frigo, jusqu'au dernier jour permis par l'ingrédient le plus fragile, 2 jours au plus après ce repas. La préparation d'une part restée au frigo depuis la session reste comptée depuis la session ; celle d'une part décongelée, depuis le repas. Un reste gardé au frigo n'est jamais congelé ensuite, et la fiche ne propose jamais de recongeler.
- **L'ordre des repas** suit la fragilité (poisson et viande en début de semaine, plats 100 % légumes en fin de semaine), mais ce n'est pas une règle bloquante. Le code propose, en `warning` (règle `day-order`), un ordre du plus fragile au moins fragile quand il fait congeler moins de plats. Il ne déplace que des plats batch cook, entre repas batch cook. Il ne propose jamais un ordre qui ajoute une `error`, mais il ne trouve pas toujours le meilleur.
- La fiche porte une note de sécurité : 2 h maximum à température ambiante, refroidir avant de mettre au frigo, ne pas recongeler.

### 6.3 Équilibre mangerbouger.fr (règles souples)

Source : `docs/research/mangerbouger-recommandations.md`. Les seuils chiffrés sont recopiés du texte brut des pages, avec leur URL, dans la section « Citations vérifiées (2026-11-13) », et l'utilisateur les a relus.

Les recommandations du site portent sur la semaine entière, tous repas confondus. Le menu n'en couvre qu'une partie, de 1 à 10 repas. Les plafonds restent les mêmes quel que soit ce nombre (décision de l'utilisateur, 2026-12-22). Les plafonds en nombre de plats se comptent en repas : un plat servi deux fois compte pour 2. Les quantités par adulte se calculent plat par plat, avec ses portions réelles : booster un repas ne déclenche pas d'avertissement. D'où les contrôles suivants :

- des légumes à chaque repas, dans le plat ou en accompagnement (l'ail, l'oignon et l'échalote ne comptent pas) ;
- à partir de 4 repas, au moins un plat à base de légumes secs (le site en recommande au moins 2 par semaine) ;
- au plus 500 g de viande hors volaille par adulte sur la semaine, et au plus 2 plats de viande rouge ou de porc. ;
- au plus un plat avec de la charcuterie, en petite quantité (le site fixe 150 g par semaine pour un adulte, et la réserve à l'exception pour un enfant). Les saucisses comptent comme de la charcuterie, comme sur le site ;
- jamais la même protéine principale à deux repas du menu qui se suivent, à un jour d'écart au plus ;
- à partir de 4 repas, au moins un féculent complet ou semi-complet.

Deux consignes vont seulement dans le prompt : la viande en quantité moindre que l'accompagnement, et un sel modéré.

**Poisson** (décision de l'utilisateur, 2026-11-13) : le site recommande du poisson 2 fois par semaine, dont un poisson gras. Le foyer en mange peu (« on consomme assez peu de poisson ; surgelé si besoin, le frais est trop compliqué à gérer »). L'outil applique donc :

- le poisson et les fruits de mer sont facultatifs et peu fréquents ;
- ils sont **seulement surgelés ou en conserve, jamais frais** : une autre forme donne un constat `error` (règle `fish`) ;
- **aucun constat pour un menu sans poisson**, et aucun poisson gras demandé ;
- un poisson préparé d'avance suit les règles normales (1 jour au frigo, se congèle). Le prompt conseille de cuire le poisson surgelé le jour même, en 15 minutes au plus ; le code ne contrôle pas cette durée ;
- les fruits de mer ne se réchauffent pas : ils sont ajoutés le jour même (`sameDay`), sinon constat `error` (règle `reheat`) ;
- le thon en conserve est accepté ; la sardine et le maquereau, que le foyer n'aime pas, ne sont pas interdits dans le code : ils passent par les aliments à éviter.

### 6.4 Planning de session (règles bloquantes)

**L'entrée** est une liste d'étapes : les grandes phases avant la validation (§5.2), puis les étapes du détail après (§5.4). Chacune a la forme suivante :

- `id`, `description` ;
- `minutes` : entier de 1 à 600 ;
- `appliance` : liste fermée, `none` (travail à la main ou attente), `oven`, `induction`, `thermomix`, `kenwood`, `cookeo`, `steamer`, `airfryer` ;
- `attended` : vrai si l'utilisateur est mobilisé, faux si l'appareil tourne seul ;
- `after` : les `id` dont elle dépend, 60 au plus.

Un menu a 60 grandes phases au plus.

**Le modèle** : une étape occupe une place d'un appareil. Le prompt demande à l'IA, sans que le code le vérifie :

- le préchauffage du four est une étape commune dont dépendent toutes les cuissons au four ;
- le refroidissement et la vaisselle ne sont pas des étapes ;
- une étape correspond à une seule occupation physique d'un appareil.

**Le calcul** : les plats des repas minute sont hors planning de session. Leurs étapes servent à la recette et au contrôle d'un repas express. Un plat batch cook doit avoir au moins une grande phase. Le planificateur est un glouton par insertion : il essaie deux ordres et garde le planning le plus court. La durée affichée est toujours celle du planning calculé par le code.

**Le planificateur respecte** deux contraintes, sans constat : aucun appareil ne dépasse sa capacité (4 feux, 1 ou 2 plats au four, 1 Thermomix…), et l'utilisateur n'a qu'une tâche manuelle à la fois.

**Le code vérifie**, avec ces constats :

- `phases` : la forme des étapes, et les dépendances circulaires ;
- `equipment` : une étape utilise un appareil absent de l'équipement (ou rendu indisponible dans les Réglages) ;
- `extra-appliance` : plus d'un appareil d'appoint pour la session, ou pour un même repas minute ;
- `express` : un repas express demande plus de 15 min de travail à la main, ou plus de 30 min en tout, d'après ses étapes (le travail à la main est la somme des étapes qui occupent la personne ; le temps en tout est celui de leur planning). C'est un `warning`, renvoyé une fois à l'IA. L'IA ne le reçoit en retour qu'à la composition : un dépassement dans la recette rédigée à la validation n'est pas renvoyé, mais la fiche imprime l'avertissement, sans appel de plus ;
- `session-length` : plus de 3 h (180 minutes) donne un `error`, dont le message nomme le plat qui finit le plus tard.

L'objectif de 2 h à 2 h 30 ne déclenche aucun constat : il est demandé dans le prompt et rappelé dans l'affichage et dans le message `session-length`.

### 6.5 Saison et exclusions (règles bloquantes)

**Saison** : une table des fruits et légumes de saison en France, mois par mois, stockée dans le dépôt. Le détail des sources est dans `docs/research/saison-fruits-legumes.md`.

- La table est **l'union** de l'API « fruits et légumes de saison » de l'ADEME (impactco2.fr) et du calendrier mangerbouger (décision de l'utilisateur, 2026-11-13). Un mois est de saison s'il l'est pour l'une des deux sources : une ligne mangerbouger ajoute des mois, elle n'en retire jamais. La carotte et le chou rouge sont ainsi de saison toute l'année, l'endive l'est aussi en mai. Les lignes mangerbouger sont dans `packages/core/src/season/manual-months.ts`.
- Le contrôle porte sur les fruits et légumes de forme `frais` (§7). Un ingrédient hors saison passe s'il est nommé dans la demande.
- L'ail, l'oignon, l'échalote et le citron sont exemptés du contrôle et proposés toute l'année : ce sont presque des produits du quotidien, qu'on trouve tout le temps en magasin (décision de l'utilisateur, 2026-11-13).

**Exclusions** : le contrôle compare les noms normalisés du référentiel, synonymes et variantes compris. Par exemple, « courgette » exclut aussi « courgette jaune ». Il n'y a pas de groupes d'allergènes (§3.1).

### 6.6 Quantités (règles souples) et budget

**Quantités** :

- Le code donne, par groupe de catégories, une fourchette de quantité plausible par portion adulte, en poids cru. Par exemple, 100 à 200 g de viande (bœuf, porc, volaille). Elle se calcule par plat : le total du groupe divisé par les portions du plat (la somme de ses repas). Une quantité hors fourchette donne un constat `warning`. Les ingrédients du placard (sel, huile, farine…) ne comptent pas.
- Ces fourchettes sont des bornes de vraisemblance pour attraper une erreur de l'IA, pas des recommandations nutritionnelles. Elles sont dans `packages/core/src/rules/quantity-table.ts`, par groupe et non par ingrédient du référentiel.
- La viande, la volaille, la charcuterie, le poisson et les fruits de mer doivent être donnés en grammes : sinon, constat `error` (règle `menu-shape`), car les plafonds ne se calculent pas sans grammes. Les œufs se comptent en pièces (une pièce vaut 50 g).

**Budget** :

- Le plafond se donne par le champ « Budget max (€) » (de 0,01 à 10 000 €) ou par `--budget`. Il n'est gardé ni dans l'historique ni entre deux lancements de l'app. Un montant invalide dans le champ bloque l'envoi jusqu'à correction.
- Un dépassement donne un constat `warning` (règle `budget`, `checkBudget` dans `packages/core/src/pricing/budget.ts`) : « Coût estimé 72,40 € pour un budget de 60,00 € : 12,40 € de trop. », ou « Coût estimé au moins … (3 prix inconnus, non comptés). ».
- Il compare le coût au plafond **en centimes arrondis**, les mêmes que ceux affichés. Il porte sur les prix connus : un prix manquant n'est pas compté, donc le total est une borne basse.
- Il est calculé **à part** de `checkMenu` : il ne part jamais à l'IA et ne compte pas pour choisir le meilleur essai. Il est recalculé sans appel à l'IA quand les prix ou le plafond changent.
- L'IA reçoit le plafond dans le prompt utilisateur, et la consigne d'éviter les produits chers dans le prompt système (toujours, plafond ou non).

## 7. Ingrédients et liste de courses

**Ce que porte chaque ingrédient d'une recette** :

- un nom normalisé du référentiel ;
- une quantité pour toutes les portions du plat (4 par repas, plus si le repas est boosté), en g, en ml ou en pièces ;
- une **forme** : `frais`, `conserve`, `surgelé` ou `sec`. Le référentiel donne la forme par défaut, et l'IA la précise au besoin (« maïs en conserve ») ;
- la marque « préparé le jour même » (`sameDay`).

**Ce que contient le référentiel**, pour chaque ingrédient :

- le nom et ses synonymes ;
- une catégorie détaillée : viande rouge, volaille, porc, charcuterie, poisson, poisson gras, œuf, légume sec, légume, fruit, féculent complet, féculent raffiné, produit laitier… ;
- la forme par défaut ;
- un drapeau `placard`.

Il n'a ni rayon, ni unité d'achat, ni poids de pièce. La fourchette de quantité est donnée par groupe de catégories (§6.6), pas par ingrédient. Le référentiel reste un point de départ : les poissons y sont en forme par défaut surgelé, et la saucisse est classée charcuterie.

**Comment le référentiel est utilisé** :

- L'IA reçoit la liste des noms et les emploie.
- Pour un ingrédient absent du référentiel, l'IA fournit sa catégorie, choisie dans une liste fermée du schéma. Le code l'accepte et le marque « à confirmer ».
- Le **profil d'un plat** (`packages/core/src/rules/dish-profile.ts`) est déduit par le code des catégories de ses ingrédients : catégories présentes, poids par catégorie et protéine principale. La protéine principale est celle qui pèse le plus ; à égalité, la première de la liste poisson, fruits de mer, viande rouge, porc, volaille, œuf, légume sec. La charcuterie compte comme du porc.
- Le marquage (V) d'un plat végétarien est déduit par le code des catégories et des groupes du référentiel.

**La liste de courses** :

- Le code additionne les quantités de chaque ingrédient sur tous les plats, dans l'unité de la recette, sans conversion en unité d'achat.
- Chaque ligne indique la répartition entre plats : « 1 kg de potiron (c : 600 g, e : 400 g) ».
- Deux formes d'un même ingrédient font deux lignes. Les conserves et les surgelés restent dans la liste.
- Pas de classement par rayon (décision de l'utilisateur : les courses se font au drive). L'ordre est alphabétique.
- Les ingrédients du placard (sel, épices, huiles, vinaigres, farine, sucre, bouillon, moutarde…) tiennent en une seule ligne, à vérifier.

## 8. Prix

Il n'existe pas d'API publique de prix pour les enseignes françaises, et les CGU des drives interdisent l'extraction de leurs données. Le coût estimé est donc un **ordre de grandeur**, assez précis pour comparer deux menus. La recherche détaillée est dans `docs/research/sources-prix.md`.

**D'où vient le prix d'un ingrédient** : de la première source qui en a un, dans cet ordre.

1. **Mon prix**, la table de prix manuelle de l'utilisateur : un prix par ingrédient et par forme, en centimes, avec une unité et une date. Il se saisit depuis l'écran Courses (§9).
2. **Open Prices** (Open Food Facts), détaillé plus bas.
3. **L'INSEE**, prix moyens de vente au détail : un fichier CSV de 63 séries, dont 44 produits alimentaires (14 légumes, 8 fruits, 12 viandes, 9 poissons, le pain baguette). 19 ingrédients du référentiel y sont reliés. La table est générée par `pnpm --filter core insee:import` et gardée dans le code (`src/pricing/insee-table.ts`).
4. Sinon, « prix inconnu », signalé dans le total.

La CLI (`compose`, `batch`) n'emploie que l'INSEE ; elle ne lit ni mon prix ni Open Prices.

**Clé de prix** : `forme|nom canonique` (par exemple `fresh|carotte`), la même clé que les cases cochées de l'écran Courses. La forme distingue le maïs en conserve du maïs frais. Les trois sources emploient cette clé.

**Règle d'unité** : un prix ne s'applique que si l'unité correspond (g avec €/kg, ml avec €/L, pièce avec €/pièce). Sinon la ligne est « prix inconnu », avec la mention « prix connu seulement en €/kg » si une autre unité a un prix. Pas de conversion ml en g. **Exception : l'œuf**, dont une pièce vaut 50 g (§6.6).

**Ligne et total** : une ligne n'est connue que si chaque unité de sa somme a un prix. Le total ne compte que les lignes connues (« au moins X € » sinon). Le placard n'est jamais compté.

**Open Prices** :

- Le Rust de l'app télécharge trois fichiers, `locations`, `prices` et `products` (environ 45 Mo). On passe par des fichiers parce que l'API ne filtre pas par pays. Il en faut trois parce qu'une ligne de prix n'a ni pays ni poids du paquet : le pays est dans les lieux, le poids dans les produits.
- Un seul essai par jour, au lancement, si aucun résumé lisible n'existe ou s'il a 7 jours ou plus.
- La vue web lit les fichiers en flux (`DecompressionStream`), sur le fil principal, par morceaux de 512 Kio, et `core` calcule le résumé.
- Sont gardés : lieux de France métropolitaine, relevés en euros, 6 derniers mois, sans doublon, prix hors promotion, paquets d'au moins 50 g ou 50 ml. Il faut au moins 3 relevés pour un prix ; le prix est la médiane.
- La correspondance entre ingrédients et étiquettes Open Prices est écrite à la main (`open-prices-map.ts`) : 16 entrées par catégorie (13 fruits et légumes, l'œuf, le blanc et la cuisse de poulet) et 14 par code-barres. Au banc de mesure, 14 clés de chaque type ont eu assez de relevés. Seuls les ingrédients de cette carte ont un prix Open Prices : beaucoup de lignes restent « prix inconnu ». Le détail de ce qui n'est pas couvert est dans la roadmap (lot 7).
- Le résumé (512 Kio au plus) est gardé dans la base. Une **garde de format** refuse un résumé qui a l'air d'une lecture ratée (lignes illisibles, trop peu de clés, chute par rapport à la semaine précédente) : les prix de la semaine précédente restent, et l'écran Courses le dit.
- L'app fonctionne aussi sans données Open Prices.

**Comment le coût est utilisé** :

- Le coût est calculé après chaque proposition, pour l'affichage. Il n'entre pas dans la composition.
- La source de chaque prix est affichée.
- L'IA reçoit seulement la consigne d'éviter les produits chers, et le plafond de budget s'il est donné (§6.6).
- **Licences** : l'écran et la fiche citent les sources employées (ODbL pour Open Prices, Licence Ouverte 2.0 pour l'INSEE).

## 9. Ce que l'outil produit

**L'interface**, en Mantine, pensée d'abord pour le téléphone puis élargie pour l'ordinateur (décision du 2026-11-29). Son style, « menu de cantine » (une couleur franche par jour de la semaine), est décrit dans `apps/desktop/DESIGN.md`. Une barre d'onglets en bas sur téléphone, un rail à gauche sur ordinateur, mènent à quatre écrans :

- **Composer** : la conversation avec l'IA, et le menu courant affiché à côté (dessous sur téléphone), mis à jour à chaque modification. On y règle le premier jour, la grille des repas (repas cochés, mode, portions) et le budget, et on y épingle des plats. Le menu courant affiche le coût estimé avec ses sources, et l'avertissement `budget` s'il y a dépassement.
- **Courses** : la liste de courses du dernier menu validé seulement, par ordre alphabétique, sans rayon.
  - Chaque ligne donne le nom, puis la quantité et la répartition entre plats, puis `≈ prix · prix unitaire · source` ou « prix inconnu ».
  - Une case à cocher par ligne, et une seule pour tout le placard. Les cases cochées sont gardées avec le menu dans l'historique.
  - Le total est en tête (« Coût estimé : 41,20 € », ou « au moins … · 3 prix inconnus ») ; le pied dit « Placard non compris » et cite les sources.
  - Un bouton « Mon prix » par ligne ouvre une fenêtre pour saisir son propre prix (de 0,01 à 1 000 €, dans l'unité de la ligne, retirable). Il passe avant Open Prices et l'INSEE, pour ce produit sous cette forme. Le placard n'a ni coût ni bouton.
  - Sous la liste, l'écran dit quel résumé Open Prices est en service, ou qu'il est en cours de téléchargement, ou pourquoi le dernier essai a échoué.
- **Réglages**, enregistrés immédiatement, en trois sections : « Connexion à Claude » (clé d'API et modèle), « Aliments à éviter » et « Équipement ». La table de prix n'y est pas : elle se modifie depuis l'écran Courses.
- **Historique** : les 5 derniers menus validés. Chaque entrée montre la date, la demande, les plats et un badge d'avertissement, avec « Ouvrir la fiche » (Aperçu) et « Exporter dans Téléchargements ». Les plats de ces 5 menus sont donnés à l'IA pour qu'elle ne les reprenne pas.

**La fiche**, sur le modèle des fiches cuisine-addict : A4 portrait, 1 à 2 feuilles, plus s'il y a beaucoup de repas minute. Sans repas batch cook, elle n'a ni déroulé de session ni durée de session. Contenu :

- titre et durée de session calculée (une fois, sans horaires) ;
- avertissement de la fiche, s'il y a lieu (plus de 3 h, ou fiche de repli) ;
- « Coût estimé : 41,20 € (placard non compris) » (ou « au moins … », ou « inconnu »), suivi de « Prix du 20/11/2026. Sources : … » avec les licences des sources employées ;
- menu : plats repérés (a), (b), (c)…, plats végétariens marqués (V), jour, appareils, frigo, congélation ;
- ingrédients regroupés, placard, appareils ;
- déroulé par sections : étapes numérotées avec case à cocher, quantités au moment de l'usage, indications d'enchaînement, conservation calculée, étape finale de rangement ;
- note de sécurité (§6.2) ;
- « Dans la semaine » : ce qu'il reste à faire à chaque repas batch cook ;
- « Repas minute » : la recette complète de chaque repas minute, rangée par jour ;
- « Restes » : la conservation des restes des repas boostés (§6.2), une ligne par repas. L'étape de rangement rappelle le surplus à congeler. Une fiche déjà très chargée peut alors prendre une page de plus.

Il n'y a ni liste par rayon ni boîtes de conservation. Le coût est calculé au clic sur « Valider ce menu », avec les prix du moment, et la fiche le garde : elle ne change plus ensuite, alors que l'écran Courses recalcule.

## 10. Architecture

**Choix de l'utilisateur** :

- une application desktop **Tauri**, pour sa légèreté et pour éviter un serveur local à démarrer ;
- un passage en site web possible plus tard.

**Pile technique** :

- **TypeScript** partout, dans un monorepo pnpm : `packages/core` et `apps/desktop`.
- **`core`** reçoit tout accès extérieur par des ports. Pour un serveur web, on fournit d'autres implémentations de ces ports, et `core` ne change pas.
- **Tauri 2** fournit la fenêtre. Aucun plugin SQL ni HTTP n'est installé : leur portée est trop large (voir `docs/adr/0001-cle-api-reste-dans-le-rust.md`). Le Rust de l'app contient donc des commandes :
  - réglages (`settings_read`, `settings_write`) : `rusqlite`, une base et des requêtes fixes, migrations par `PRAGMA user_version`, verrou de fichier pour qu'une seule instance accède aux réglages ;
  - trousseau (`secret_status`, `secret_set`, `secret_delete`), par la crate `keyring` : ancien trousseau macOS avec ACL, qui fait confiance à la signature du binaire. Il n'existe pas de plugin officiel pour ce trousseau ;
  - transport vers Claude (`ai_send`) ;
  - historique ;
  - prix : `price_table_list`, `price_table_set` et `price_table_delete` (`price_table.rs`) pour mon prix ; `open_prices_load`, `open_prices_download`, `open_prices_read` et `open_prices_save` (`open_prices.rs`) pour Open Prices ;
  - une garde de navigation (`navigation.rs`), qui n'accepte que les pages de l'app.
- **Open Prices côté Rust** : le téléchargement vise l'hôte fixe `prices.openfoodfacts.org` (adresses, tailles et délais en constantes, jamais reçus de la vue web). Il écrit les trois `.jsonl.gz` dans un dossier `open-prices/` à côté de la base. `open_prices_read` les rend par morceaux à la vue web, qui décompresse et calcule (`core`). Le Rust transmet les octets compressés sans les décompresser ni analyser le JSON.
- **Signature** : le `.app` est signé par une identité Apple Development, passée par `APPLE_SIGNING_IDENTITY` à `tauri build`. Deux versions signées par la même identité lisent et suppriment la même clé du trousseau sans demande d'accès. `tauri dev` et un `.app` construit sans identité restent signés ad hoc : chaque recompilation redemande l'accès, et une version ad hoc ne peut pas supprimer la clé d'une autre. Marche à suivre : `docs/signature-macos.md`.
- **React + Vite** pour l'interface, **Mantine** pour les composants.
- **L'API Claude**, avec le SDK TypeScript officiel d'Anthropic. Les sorties de l'IA sont structurées et validées par des schémas **Zod**. Le modèle est configurable, `claude-sonnet-5-5` par défaut.
- **SQLite** stocke les réglages, l'historique, mon prix et le résumé Open Prices. La même interface pourra plus tard s'appuyer sur PostgreSQL. La base est en `user_version` 3 ; une app plus ancienne la refuse.
  - réglages : un document JSON versionné (`version: 1`) dans une seule ligne, validé par `core` ; il contient les aliments à éviter, l'équipement, le modèle ;
  - `history` : les menus validés ;
  - `price_table` : un prix par clé `forme|nom canonique`, en centimes, avec une unité et une date ;
  - `open_prices` : une seule ligne, avec le jour du dernier essai de téléchargement et le résumé en JSON versionné, validé par `core`.
- **Vitest** pour les tests, concentrés sur `core` ; l'app a aussi ses tests Vitest (jsdom), et le Rust ses tests `cargo test`.

**Clé d'API et appels à Claude** (détail et garanties : `docs/transport-cle-api.md`) :

- La clé ne quitte jamais le Rust, sauf vers l'API Claude. La vue web ne voit que sa présence (`secret_status` rend un booléen) ; elle peut l'enregistrer ou la supprimer, jamais la lire.
- L'appel à Claude passe par la commande `ai_send`, qui ajoute la clé, vers un hôte fixe. Seul `https://api.mammouth.ai/v1/messages` est appelé, sans réglage de fournisseur ; une clé Anthropic directe ne marche pas.
- `core` ne voit qu'un port `HttpClient`.
- La CSP et la garde de navigation sont une défense en plus. Limites connues : WebRTC et la préconnexion ne sont pas bloqués (sans secret à emporter), et la clé tapée dans Réglages passe une fois par la vue web.
- Pour un site web, la clé passera côté serveur.

**Organisation du code** :

```
packages/core/src/
  domain/        types et schémas Zod : Menu, Dish, Ingredient, Phase, Detail, Finding (constat)
  ai/            client Claude, prompts, cycle proposer → vérifier → corriger, modification du menu courant
  rules/         tables et contrôles : conservation, équilibre, quantités, exclusions, profil d'un plat
  season/        table et contrôle de saison
  equipment/     table des appareils et application des réglages
  scheduling/    construction et vérification du planning
  ingredients/   référentiel, normalisation
  shopping/      liste de courses
  pricing/       sources de prix et coût estimé : coût d'une liste de courses (`cost.ts`), règle `budget`, textes partagés (`cost-text.ts`), table INSEE générée (`insee-table.ts`, `insee-map.ts`), mon prix (`manual.ts`), résumé Open Prices (`open-prices.ts`, `open-prices-map.ts`) et propriétaire des prix (`price-keeper.ts`)
  pdf/           description de la fiche d'un menu validé, sans effet de bord ; le rendu en octets est dans `node/` pour la CLI et dans `apps/desktop/src/platform/pdf-renderer.ts` pour l'app
  session/       conversation, menu courant, épingles et validation
  history/       entrées de l'historique, cases cochées de l'écran Courses
  settings/      document de réglages (schéma, validation, versions) et son propriétaire, `createSettingsKeeper`
  ports/         interfaces : stockage, HTTP, horloge, secrets (`SettingsStore` ; `SecretStore`, lecture réservée à l'appel à l'API ; `SecretAdmin`, présence, écriture et suppression sans lecture ; `PriceStore` et `OpenPricesStore`)
  node/          implémentations Node des ports et commandes de développement (seul dossier, avec les tests, où Node est permis)
apps/desktop/    Tauri + React : écrans et implémentations des ports
  src/platform/  implémentations des ports qui appellent les commandes Rust, et rendu de la fiche
  src-tauri/src/ commandes Rust : réglages, trousseau, garde de navigation, transport vers Claude, historique, prix
docs/research/   sources des règles (cuisine-addict, mangerbouger, saison, prix)
```

Les règles d'écriture de `core` (frontière du code pur, globales permises, heure par le port `Clock`) sont dans `docs/conventions-core.md`. Chaque module de `core` se teste seul. Les identifiants de code sont en anglais ; les textes affichés, la fiche et les docs sont en français.

## 11. Laissé au builder

- Le découpage des prompts et le format exact des sorties structurées.
- Le contenu de départ du référentiel et des tables de conservation, tiré des fichiers de recherche.
- La présentation de l'interface.
- Le moteur de PDF : pdfmake, choisi au lot 4 parce qu'il tourne sans Tauri.
