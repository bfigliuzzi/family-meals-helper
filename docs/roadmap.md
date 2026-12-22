# Roadmap : journal des lots

Tous les lots sont livrés ; le dernier, le lot 7, l'a été le 2026-11-21 et démontré le 2026-11-23. Ce fichier est un journal : ce que chaque lot a livré, ce qui a été décidé en route et pourquoi, ce qui reste volontairement non fait. Pour l'état actuel, lire la conception (`docs/superpowers/specs/2026-11-12-family-meals-helper-design.md`), source de vérité, et le code.

Comment le lire :

- Les dettes encore ouvertes sont dans « Dettes ouvertes », sous le tableau. Chaque lot garde ses « Reliquats », avec le détail et ce qui a été traité ensuite.
- Une phrase datée décrit l'état du jour où elle a été écrite. Une mention ajoutée plus tard (« Traité au lot 5 », « Réglé au lot 6.1 ») la corrige.
- Chaque lot s'est livré via `/nico-build-plan`, dans l'ordre du tableau, et s'est terminé sur un **livrable vérifiable** : une commande dont le résultat montre que le lot marche. Le lot 5 bis (signature de l'app) a été inséré entre le 5 et le 6 sur décision de l'utilisateur du 2026-11-15.
- **Démonstrations réelles des lots 2 à 4** : aucune n'a été faite par la CLI. La démonstration payée de l'app au lot 6 (2026-11-20, « Démonstration payée (F.10) ») les couvre : Mammouth accepte les schémas, 1 essai pour la composition et le détail. `compose` et `batch` n'ont pas été relancées avec un vrai appel depuis le lot 1.

| Lot   | Titre                                         | Dépend de                  | Statut                                                                                                                                                                         |
| ----- | --------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0     | Socle du monorepo                             | —                          | `livré` (2026-11-13, `baebfc7`)                                                                                                                                                |
| 1     | Tracer : composition IA en ligne de commande  | 0                          | `livré` (2026-11-13, `7dc9b43` et `ebe6cd1`)                                                                                                                                   |
| 2     | Conservation, équilibre et quantités          | 1                          | `livré` (2026-11-13, `908c016` et `52960c8`)                                                                                                                                   |
| 3     | Équipement et planning de session             | 1                          | `livré` (2026-11-13, `5b98d7b`)                                                                                                                                                |
| 4     | Détail, liste de courses et PDF               | 2, 3                       | `livré` (2026-11-14, `ca72cc6`) ; démonstration réelle faite par l'app au lot 6 (2026-11-20), pas par la CLI                                                                   |
| 5     | App desktop : coquille, réglages, persistance | 4                          | `livré` (2026-11-15, `63f2bc7`)                                                                                                                                                |
| 5 bis | Signature stable de l'app                     | 5                          | `livré` (2026-11-16, `8bcf097`)                                                                                                                                                |
| 6     | App desktop : session, ingrédients, historique | 5 bis                     | `livré` (2026-11-17, `2319dc9`) ; démonstration payée le 2026-11-20, correctifs `e1c7e9e` et `6ac1331`                                                                         |
| 7     | Prix                                          | 4 (affichage dans l'app : 6) | `livré` (2026-11-21, `823029b`, `03d37d2`, `f3e68db`, `0e2ee43` et `4a210d4`) ; démonstration faite le 2026-11-23, avec les deux preuves du vrai `.app` (« Démonstration (faite le 2026-11-23) », lot 7) |
| 8     | Grille des repas | 7 | écrit sur `feat/grille-repas` (tickets #5 à #12, 2026-12-22 et 2026-12-23), corrections de revue comprises ; pas encore fusionné dans `main`, pas démontré avec l'IA réelle |

## Dettes ouvertes

Relevé du 2026-11-23, revérifié dans le code le 2026-11-29 : toutes existent encore. Aucune n'est planifiée : ce sont des choix prudents assumés, ou des défauts mineurs à reprendre si un usage réel les montre. Le détail est dans les « Reliquats » du lot indiqué.

**Composition et contrôles**

- Pas de repli automatique sur un autre modèle quand Claude refuse (lot 1).
- Contrôle de saison partiel : `champignon de Paris` et `patate douce` n'ont pas de ligne dans la table (lot 1).
- La phrase de congélation des pâtes énumère « gratin, lasagnes, cannelloni » à la main dans `conservation-table.ts` (`pastaException`) et dans le message `reheat` de `check-conservation.ts`, au lieu de la tirer de `PASTA_DISH_WORDS` (lot 2).
- Une pâte classée `other` ou légume, ou dont le nom n'est pas dans `PASTA_WORDS` (`fusilli`), échappe au constat `reheat` (lot 2).
- La fragilité vient de la catégorie : une omelette préparée d'avance passe à J+2 ; la tomate est toujours fragile, même en sauce (lot 2).
- Invariant N : une négation couvre toute la phrase jusqu'à sa fin (lots 1 et 2).
- « pâtés » donne la clé de `pâtes` ; « mais » donne celle de `maïs` (lot 2).

**Clé et SDK** (lot 1)

- Le SDK Anthropic lit toujours `ANTHROPIC_CUSTOM_HEADERS`, aucune option ne l'empêche.
- `redact` ne masque pas un jeton partiel sous une forme rare (`Bearer: …`, `Bearer%20…`). La clé exacte est toujours masquée.
- `pnpm --filter core compose` rend 1 au lieu de 2 en échec : pnpm remplace le code de sortie.

**Détail et fiche** (lot 4)

- Les exclusions ne détectent pas les homoglyphes.
- Une préparation réservée sans dépendance déclarée par l'IA n'a pas de consigne de conservation propre.
- `--out` qui remplace un fichier garde ses droits POSIX, pas ses ACL.
- « après N appels » (`ai/batch.ts`) compte aussi l'appel en échec.
- Une fiche très chargée peut passer à 3 pages.

**App** (lots 5 et 6)

- Un échec de `app_config_dir()` (sans `HOME`) empêche le démarrage.
- Le paquet JS fait environ 517 kB (avertissement de Vite).
- En dev, `StrictMode` lit deux fois le trousseau : deux demandes d'accès possibles.
- Le détail technique des erreurs reste en anglais, en petit sous la phrase française.
- Quand l'app rejette une réponse de Claude et relance, l'utilisateur ne voit pas pourquoi.
- La durée de la fiche, recalculée d'après les étapes, peut différer de celle du menu, sans explication à l'écran.

**Prix** (lot 7)

- `node/season-import.ts` calcule son chemin avec `URL.pathname` : un chemin avec une espace casse.
- Le nom accessible des cases de l'écran Ingrédients est long.
- Le texte « Prix personnel indisponible… » n'a pas de largeur maximale.
- `open-prices-real.test.ts` n'est pas lancé par la CI ; commande dans `docs/cli-core.md`.

**Grille des repas** (lot 8, relevé du 2026-12-23)

- Les nouveaux prompts (grille, portions, repas minute et express, plat à deux repas) n'ont jamais été essayés avec l'IA réelle.
- La réponse à un menu de 10 repas est peut-être coupée par `DEFAULT_MAX_TOKENS` (non mesuré).
- La version d'essai ne valide que sa grille d'exemple.

**Assumé, jugé en relecture** (lot 0) : contournements délibérés de la garde ESLint (`as`, `Reflect.get`) et lectures implicites résiduelles (`Math.random()`, fuseau par défaut d'`Intl`).

---

## Lot 0 : socle du monorepo

**Statut** : `livré` le 2026-11-13, commit `baebfc7` (branche `lot-0-socle`), CI GitHub verte.

**Objectif** : un dépôt où chaque lot suivant ajoute du code sans toucher à l'outillage.

**Contenu**

- Monorepo pnpm : `packages/core`, `apps/desktop`. Versions figées : Node 24.22.3, pnpm 12.18.0, Rust 1.100.0.
- TypeScript strict, ESLint, Prettier, Vitest dans `core`.
- Une garde ESLint du code pur de `core` (ni Node, ni Tauri, ni React, ni horloge, ni globale hors liste) ; le code Node vit dans `packages/core/src/node/`. Règles dans `docs/conventions-core.md`.
- `apps/desktop` : Tauri 2 + React + Vite, une fenêtre qui affiche une valeur importée de `core`.
- Scripts racine `lint`, `format:check`, `typecheck`, `test`, `build`. `pnpm build` ne lance aucun Rust.
- CI GitHub Actions (Ubuntu, sans Rust). _Job Rust sur macOS ajouté au lot 5._

**Livrable vérifiable** : la chaîne de vérification complète passe ; `pnpm --filter desktop tauri dev` ouvre la fenêtre.

**Bilan de validation du livrable**

- Vérifié : `tauri dev` a ouvert la fenêtre « Family Meals Helper » avec le texte venu de `core` (capture regardée par l'exécutant et un relecteur, non conservée).
- Construit mais non vérifié : un `.app` non signé, jamais ouvert.

**Reliquats du lot 0**

- **CSP désactivée** et **permissions `core:default` trop larges**. Traité au lot 5 (`63f2bc7`) : CSP réelle, la capability ne permet que les commandes de l'app.
- **Pas de vérification Rust en CI**. Traité au lot 5 : job `rust` sur `macos-15` (`fmt`, `clippy`, `test`).
- **Arrêt de `tauri dev`** : pnpm 12 met chaque script dans son propre groupe de processus ; l'arrêter peut laisser Vite ou l'app tourner. Vérifier après l'arrêt que le port 1420 est libre et que l'app ne tourne plus.
- **Types Node visibles dans tout `core`**, à cause du SDK Anthropic (lot 1). La frontière du code pur tient par ESLint seulement. Un second programme TypeScript sans types Node a été essayé puis supprimé (`docs/conventions-core.md`, §7).
- **Contournements délibérés non couverts** (`as`, `Reflect.get`, dépendance qui accède à l'extérieur) et lectures implicites résiduelles (`Math.random()`, fuseau par défaut d'`Intl`, `format(at)` avec `at` à `undefined`) : dette assumée (`docs/conventions-core.md`, §6).

## Lot 1 : tracer, composition IA en ligne de commande

**Statut** : `livré` le 2026-11-13, commits `7dc9b43` (le lot) et `ebe6cd1` (ail, oignon, échalote et citron exemptés du contrôle de saison), branche `lot-1-tracer`, CI verte sur les deux.

**Objectif** : prouver la chaîne demande → IA → vérification → correction sur un vrai appel à Claude, avec les règles bloquantes les plus simples.

**Contenu** (conception §2, §5.1, §5.2, §6.5, §7)

- `domain/` : schémas Zod de Menu, Plat, Ingrédient (avec forme) ; le constat est une interface TypeScript, jamais lu depuis l'extérieur.
- `ports/` : `HttpClient`, `Clock`, `SecretStore`, avec une implémentation Node dans `src/node/`.
- `ingredients/` : référentiel de départ (une centaine d'ingrédients) avec synonymes, catégorie, forme, drapeau `placard`, et un rayon _retiré au lot 4_.
- `season/` : table de saison France par mois, tirée de l'API ADEME.
- `rules/` : contrôles des aliments à éviter et de la saison.
- `ai/` : client Claude par le port HTTP, prompt système des règles cuisine-addict mis en cache, sortie structurée validée par Zod, cycle proposer → vérifier → corriger en 3 essais.
- `pnpm --filter core compose "<demande>" [--exclude courgette] [--month 11]`.

**Contrat de code** : `docs/conventions-core.md` (code Node dans `src/node/`, accès extérieurs par les ports, le SDK reçoit un `fetch` adapté de `HttpClient`, date fournie par `Clock`). Le SDK vit dans `packages/core/src/ai/`.

**Pour le décideur** : la CLI lit la clé dans `ANTHROPIC_API_KEY`. Pour un appel réel avec la clé Mammouth, il faut aussi `ANTHROPIC_BASE_URL=https://api.mammouth.ai` et `ANTHROPIC_MODEL=claude-sonnet-5-5`.

**Bilan de validation du livrable**

- Vérifié sans appel réel : tests des contrôles (exclusions avec groupes et ingrédients inconnus, saison avec négations, forme du menu), du cycle de correction avec un faux client IA (menu fautif puis correct ; réponse coupée, refus, erreur réseau qui garde le premier menu), du client Anthropic avec un faux `HttpClient`. `compose --dry-run` affiche les prompts sans réseau ni clé ; sans clé, `compose` s'arrête avec le code 2 avant tout appel.
- **Invariants N et E2** (cycle 4 de relecture) : la négation ne sert qu'à décider si un ingrédient est « demandé » (exemption de saison). Sa portée va du premier marqueur négatif à la fin de la phrase, parenthèses comprises. Le nom du plat est contrôlé en entier, sans analyse de négation.
- Vérifié avec un appel réel le 2026-11-13, par Mammouth :
  - **Sonde** : `POST /v1/messages` avec `{}` rend HTTP 400 « Invalid model name… » : la route existe, la clé passe, rien n'est dépensé.
  - **Fumée** (`pnpm --filter core smoke`) : code 0, `{"dishes":[]}`. Jetons : entrée hors cache 29, écrits en cache 2499, sortie 11.
  - **Démo** `compose "un bœuf bourguignon, 5 dîners" --exclude courgette` : code 0 au premier essai, 1 appel, 5 plats, aucune courgette, aucun constat. Jetons d'entrée 2703 (hors cache 204, lus en cache 2499), sortie 3350. Sortie, sans la clé :

    ```text
    Modèle : claude-sonnet-5-5 · URL : https://api.mammouth.ai · essais au plus : 3 · désactivé : aucun
    Essai 1 sur 3 : vérification…
    Menu pour novembre (essai 1 sur 3)

    a. Bœuf bourguignon aux carottes (lundi)
       bœuf à braiser 800 g · carotte 500 g · oignon 2 pièces · champignon de Paris 250 g · lardons 150 g · vin rouge 500 ml · concentré de tomate 30 g · farine 30 g · ail 2 pièces · thym 2 g · laurier 2 pièces · pomme de terre 600 g
    b. Gratin de poireaux au jambon (mardi)
       poireau 800 g · jambon blanc 200 g · lait 300 ml · farine 30 g · beurre 30 g · muscade 1 g
       Le soir même : crème liquide 100 ml · emmental râpé 80 g
    c. Soupe de lentilles corail et carottes (mercredi)
       lentilles corail 250 g · carotte 500 g · oignon 1 pièce · bouillon de légumes 1000 ml (frais) · cumin 3 g · huile d'olive 20 ml
       Le soir même : pain 200 g (frais)
    d. Saucisses aux lentilles vertes, carottes et poireaux (jeudi)
       saucisse 600 g · lentilles vertes 250 g · carotte 300 g · poireau 300 g · oignon 1 pièce · bouillon de volaille 600 ml (frais) · moutarde 20 g · thym 2 g
    e. Curry de pois chiches, carottes et poireaux (vendredi)
       pois chiche 480 g · carotte 400 g · poireau 300 g · tomate concassée 400 g · lait de coco 400 ml · curry 10 g · gingembre 15 g · oignon 1 pièce
       Le soir même : riz basmati 300 g

    Constats : aucun
    Contrôle de saison partiel, non vérifiés : champignon de Paris
    À confirmer (absents du référentiel) : vin rouge (autre)
    Appels à l'IA : 1 · jetons d'entrée : 2703 (hors cache 204, lus en cache 2499, écrits en cache 0) · jetons de sortie : 3350
    ```

  - **Coût** : 0,0064 $ pour la fumée et la démo (`GET /key/info` de Mammouth).
  - **Conclusion** : Mammouth accepte l'API Messages, la sortie structurée, `effort` et le cache de prompt. Aucun `FMH_DISABLE` nécessaire.

**Reliquats du lot 1**

- **`ai/` n'est pas réexporté par `src/index.ts`**. Réglé au lot 6.4 : `core` exporte la session et ses aides d'affichage sans le SDK ; `platform/services.ts` charge `platform/ai-model.ts` par `import()` au premier appel, et c'est ce module qui importe `core/ai`, dans un morceau JS à part.
- **`ANTHROPIC_CUSTOM_HEADERS`** : le SDK lit toujours cette variable (`docs/conventions-core.md`, §2). Ouvert.
- **`FMH_DISABLE`** (`format`, `effort`, `cache`) : pour un proxy qui refuserait une de ces fonctions. Mammouth les accepte toutes ; la variable reste.
- **Pas de repli automatique** sur un autre modèle (`fallbacks`). Ouvert.
- **Contrôle de saison partiel** : `champignon de Paris` et `patate douce` n'ont pas de ligne (`docs/research/saison-fruits-legumes.md`). Un ingrédient hors référentiel est contrôlé par les fruits et légumes que cite son nom ; s'il n'en cite aucun, il est listé « non vérifié ». Ouvert.
- **Corrections du cycle 1 de relecture**, appliquées : clé expurgée des erreurs ; `ANTHROPIC_BASE_URL` en `https://` obligatoire ; exclusions par groupe de catégorie, par mot-groupe et sur le nom du plat ; saison contrôlée sur la forme reçue ; nombre de dîners : le plus grand cité ; plafond de 3 essais dans le moteur ; compteur d'appels en échec ; endive corrigée à la main ; alias du céleri branche retiré.
- **Rejeté ou reporté** :
  - Objets Zod stricts (rejeté) : avec le format imposé, le schéma JSON interdit déjà les champs en trop ; sans lui, un champ en trop est ignoré.
  - Faux rattachements de la normalisation (« mais » / maïs, « pâté » / pâtes, « pâte à pizza », « Pâté chinois » avec `--exclude pâtes`). Traité au lot 2 (`52960c8`) : « mais » est retiré de la demande avant la lecture, `pâtes` garde son `s` (`PLURAL_KEPT`). Limites restantes : « Reliquats du lot 2 ».
  - Groupes reconnus dans la demande (reporté) : « une soupe de courge » ne vaut pas demande pour le potiron ; « un plat pas cher avec des courgettes » coupe la demande. Sens prudent.
  - Exclure une variante exclut toute l'entrée (`--exclude "tomate cerise"` exclut toutes les tomates) : voulu.
  - Noms composés frais (accepté) : « sauce tomate » en `fresh` en novembre déclenche le contrôle de saison ; l'IA corrige en `canned`, au prix d'un essai.
  - `redact` masque un mot ordinaire long après « Bearer » (« Bearer [clé masquée] failed ») : un mot perdu, rien ne fuit.
  - `redact` ne masque pas un jeton partiel sous une forme rare (`Bearer \"…\"`, `Bearer: …`, `Bearer%20…`). Ouvert.
  - Nom du plat (faux positif voulu) : « Chili sans viande » avec `--exclude viande` donne un constat ; le prompt demande d'éviter ce genre de nom.
  - Exemption de saison : un ingrédient voulu après une négation dans la même phrase (« sans tomate, avec des courgettes ») n'est pas compté comme demandé. Sens prudent.
  - Plafond de 2 $ par mois : hors du code, suivi par `GET https://api.mammouth.ai/key/info`.
  - Autres valeurs ADEME (orange absente en décembre) : pas corrigées au cas par cas.
- **`pnpm --filter core compose` rend 1 en échec** : pnpm remplace le code 2 de `node`. Les codes 0/1/2 valent pour `node src/node/compose.ts` lancé directement. Ouvert.

## Lot 2 : conservation, équilibre et quantités

**Statut** : `livré` le 2026-11-13, commits `908c016` (citations mangerbouger et calendrier de saison, dans `docs/research`) et `52960c8` (le lot), branche `lot-2-conservation-equilibre`, CI verte sur `52960c8`.

**Objectif** : tous les contrôles de contenu du menu, bloquants et souples.

**Contenu** (conception §6.1, §6.2, §6.3, §6.6, §7)

- Tables de conservation tirées de `docs/research/cuisine-addict-regles.md` (durée la plus courte en cas de conflit), aliments qui ne se congèlent pas, qui ne se réchauffent pas.
- Profil d'un plat déduit des catégories de ses ingrédients.
- Contrôles : conservation et ordre des jours, « à congeler », équilibre mangerbouger, poisson, fourchettes de quantités.
- `error` / `warning` dans le cycle de correction ; priorité de la demande sur les règles souples, par le prompt seul.
- Le prompt système intègre l'équilibre et la conservation.

**Ce qui a changé en cours de lot** (décisions de l'utilisateur, 2026-11-13)

- **Budget reporté au lot 7**. Livré au lot 7 (constat `budget` en 7.1, champ en 7.3).
- **Session de cuisine le dimanche par défaut**, option `--session-day` (vendredi, samedi, dimanche, lundi). Les jours écoulés jusqu'à chaque dîner (dimanche : lundi 1 … vendredi 5) décident de la conservation.
- **Seuils par adulte** = quantité du menu divisée par 4. Les seuils mangerbouger (500 g de viande hors volaille, 150 g de charcuterie) viennent des citations que l'utilisateur a relues.
- **Poisson seulement surgelé ou en conserve** (constat `error` de la règle `fish`), et **pas de constat « menu sans poisson »** : le foyer en mange peu. Thon accepté ; sardine et maquereau passent par `--exclude`. Les poissons du référentiel sont en forme par défaut `frozen`.
- **Pommes de terre préparées d'avance : 2 jours** au frigo.
- **Table de saison = union** des mois ADEME et du calendrier mangerbouger (`season/manual-months.ts`) : une ligne mangerbouger ajoute des mois, n'en retire jamais. Carotte et chou rouge de saison toute l'année, l'endive retrouve mai.
- **Plat demandé protégé par le prompt seul** (§5.1) : tout constat `meat`, `cured-meat` ou `same-protein` est renvoyé une fois à l'IA avec « Si la demande nomme un de ces plats, garde-le et ajuste les autres. ». Rien ne signalait un plat retiré. Réglé au lot 6.2 par l'épinglage.
- Une première version détectait le plat demandé dans le code (règle `requested`, drapeau `fromRequest`). **Supprimée** avant le commit : elle produisait des régressions à chaque relecture.

**Livrable vérifiable** : un test par règle, avec un menu qui la viole et un qui la respecte ; `compose` affiche les `warning` et les plats à congeler.

**Bilan de validation du livrable**

- 336 tests Vitest (23 fichiers), en local et en CI.
  - Un test par règle (`conservation`, `day-order`, `reheat`, `fish`, `vegetables`, `pulses`, `meat`, `cured-meat`, `same-protein`, `whole-starch`, `quantity`).
  - Cycle de correction : un `warning` renvoyé une fois par règle ; `bestOf` compare les `error` puis les `warning` ; un plafond dépassé par un plat de la demande est renvoyé avec la phrase de §5.1.
  - `compose --dry-run` affiche les prompts avec le jour de session.
  - Rendu de `compose` testé sans réseau (`render.test.ts`).
- **Aucune démonstration réelle** dans ce lot, par décision (voir « Comment le lire »).

**Ce que ça ne fera PAS (visible)**

- Pas de constat « menu sans poisson », pas de poisson gras demandé : décision de l'utilisateur.
- Sardine et maquereau ne sont pas exclus par `core`.
- Pas de contrôle de la cuisson du poisson en 15 minutes : le prompt la demande, le code ne la vérifie pas, même depuis les durées de phases du lot 3.
- Pas de mode de cuisson : une omelette ou des pommes de terre à l'eau préparées d'avance sont traitées comme une préparation aux œufs ou une purée.
- Pas de durée par type de plat (soupe 5 j) : la durée vient des catégories.
- Pas de sous vide, ni de consigne de décongélation propre à un plat.
- Ordre des jours partiel : tri par fragilité, pas toujours optimal, n'ajoute jamais d'erreur.
- Pas de fourchette de quantité pour la charcuterie, les œufs, le fromage, les matières grasses ; un légume en pièces n'est pas contrôlé.
- Pas de seuils enfants, ni de plafond de sel ou de matières grasses.
- `sameDay` est cru sur parole : un mijoté marqué `sameDay` échappe à la conservation.
- Une règle souple a un essai de correction par règle, pas par plat.
- Livré depuis : planning et durée (lot 3), consignes de sécurité dans la fiche (lot 4), budget (lot 7), plat demandé épinglé (lot 6).

**Reliquats du lot 2**

- **Phrase de congélation des pâtes écrite en dur** : `pastaException` dans `conservationPromptLines` (`rules/conservation-table.ts`) et le message du constat `reheat` (`check-conservation.ts`) énumèrent « gratin, lasagnes, cannelloni » à la main au lieu de les tirer de `PASTA_DISH_WORDS`. `PASTA_SESSION_EXCEPTION_FR`, elle, est générée. Changer la liste sans ces phrases ferait diverger le prompt du contrôle. À traiter dès qu'on touche ces fichiers.
- **Pâtes non reconnues** : `isIdentifiedPasta` reconnaît les pâtes du référentiel et, hors référentiel, un nom contenant un mot de `PASTA_WORDS` **et** de catégorie féculent ou absente. Lui échappent, sans constat `reheat` : une pâte classée `other` ou légume (`macaroni` en `other`) ; une pâte hors liste (`fusilli`, `farfalle`), même en `refined-starch`.
- **Fragilité décidée par catégorie**, avec quelques exceptions par nom (`KEEPING_BY_NAME`). L'approximation se trompe dans les deux sens. Exemple de préparation **manquée** : des œufs préparés d'avance pour une omelette passent à J+2, car le code ne voit que la catégorie `egg` (2 j, se congèle).
- **Tomate toujours fragile** : `tomate` vaut 2 j et « se congèle mal », même en sauce ; `tomate concassée` vaut 3 j et se congèle.
- **Invariant N** (bilan du lot 1) : une négation couvre toute la phrase (« pas de porc cette semaine, un poulet basquaise » : le poulet n'est pas demandé), et une interdiction écrite après l'ingrédient (« le porc est interdit ») compte comme une demande pour la saison. Pour exclure, utiliser `--exclude`.
- **Limites de la normalisation** : « pâtés » donne la clé de `pâtes` ; « mais » écrit pour « maïs » n'exempte plus le maïs de la saison (sens prudent) ; `--exclude mais` exclut toujours le maïs.
- **Plat demandé non épinglé**. Réglé au lot 6.2.

## Lot 3 : équipement et planning de session

**Statut** : `livré` le 2026-11-13, commit `5b98d7b` (branche `lot-3-equipement-planning`), CI verte.

**Objectif** : calculer la durée réelle d'une session de cuisine et refuser ce qui ne tient pas dans la cuisine ou dans 3 h.

**Contenu** (conception §3.2, §6.4)

- `equipment/` : les appareils (toujours disponibles ou d'appoint, capacité, usages).
- `scheduling/` : planning à partir des grandes phases (dépendances, appareil, présence de l'utilisateur) ; contrôle des places par appareil, une tâche manuelle à la fois, un appareil d'appoint au plus, 3 h au plus.
- L'IA fournit les grandes phases de chaque plat dès la proposition ; `compose` affiche la durée calculée.

**Ce qui a changé en cours de lot** (décisions de l'utilisateur, 2026-11-13)

- **Capacités** au plus : four 2, plaque 4, Thermomix 1, Kenwood 1, chaque appareil d'appoint 1 ; un seul appareil d'appoint par session.
- **Des maximums, pas un idéal** : le prompt le dit, pour que l'IA n'utilise pas tous les appareils par principe.
- **Plus de 3 h = `error`** ; 2 h 30 est un objectif du prompt et de l'affichage, sans constat.
- **Équipement constant**, `HOUSEHOLD_EQUIPMENT` (`equipment/household.ts`), une seule table et non un fichier par appareil. Réglages livrés au lot 5, appliqués à la composition au lot 6.1 ; la CLI garde `HOUSEHOLD_EQUIPMENT`.
- **Plats entièrement `sameDay` hors planning** : ils se font le soir.
- **Plafond de jetons** passé de 4000 à 8000 (`max_tokens`, `anthropic-client.ts`) : la réponse porte les phases.
- **Puis 16 000 jetons, délais Rust 110 s → 240 s et SDK 120 s → 250 s** (démonstration payée du lot 6, 2026-11-20) : sur `claude-sonnet-5-5`, la réflexion adaptative compte dans `max_tokens` sans être renvoyée, et une composition de 3 dîners (≈ 1500 jetons visibles) a été coupée. Constantes `DEFAULT_MAX_TOKENS`, `SDK_TIMEOUT_MS` (`anthropic-client.ts`) et `DEADLINE` (`ai_transport.rs`, toujours plus court que le SDK). L'app écrit `stop_reason` et `output_tokens` dans la console après chaque appel.
- **Planificateur à deux ordres** (après relecture) : glouton par insertion, deux ordres essayés, le plus court gardé.

**Livrable vérifiable** : tests du planificateur (four saturé, deux appareils d'appoint, plus de 3 h, cas qui tient en 2 h 15) ; `compose` affiche une durée de session.

**Bilan de validation du livrable**

- 434 tests Vitest (26 fichiers). Les quatre cas du livrable sont testés (2 h 15 est le `balancedMenu()` des fixtures).
- Quatre constats `error` ajoutés : `phases`, `equipment`, `extra-appliance`, `session-length` (qui nomme le plat qui finit le plus tard).
- `compose` affiche durée, appareil d'appoint et planning ; `--dry-run` vérifié.
- **Aucune démonstration réelle** dans ce lot (voir « Comment le lire »).

**Ce que ça ne fera PAS (visible)**

- Les durées de l'IA sont crues sur parole.
- Un préchauffage ou une dépendance oubliés peuvent sous-estimer la durée, sans constat. Le prompt demande un préchauffage de 15 minutes.
- « Une phase = une place d'un appareil », le préchauffage commun, l'exclusion du refroidissement et de la vaisselle : demandés par le prompt, non vérifiés.
- Le planificateur n'est pas optimal. Mesure en relecture : sur 300 tirages de 5 à 7 phases, 7 sont plus longs que le meilleur ordre, jusqu'à 60 min de plus ; aucun ne fait passer un menu faisable au-dessus de 180 min. Un faux refus reste possible, de fréquence non mesurée.
- Tout plat qui n'est pas entièrement `sameDay` doit avoir au moins une phase, même si sa préparation est partagée ; sinon constat `phases`. Un plat entièrement `sameDay` a `phases` vide.
- Pas de contrôle « une seule cuisson longue » ni « poisson en 15 minutes ».
- Après 3 essais, le menu retenu peut s'afficher sans durée si ses phases restent fausses.
- Livré depuis : étapes détaillées (lot 4, `batch`) ; neutralisation des caractères invisibles et de direction (lot 4, `printable`).

**Reliquats du lot 3**

- **Validation d'un équipement modifiable**. Traitée au lot 5 : capacité entière de 1 à 10 ; les `id` restent uniques, on ne peut ni ajouter ni retirer d'appareil.

## Lot 4 : détail, liste de courses et PDF

**Statut** : `livré` le 2026-11-14, commit `ca72cc6` (branche `lot-4-detail-courses-pdf`), CI verte (run 43534798699). Démonstration réelle faite par l'app au lot 6, pas par la CLI (voir « Comment le lire »).

**Objectif** : fermer le tracer. Un menu validé donne une fiche PDF utilisable en cuisine.

**Contenu** (conception §5.4, §7, §9, avec leurs notes du 2026-11-14)

- Détail rédigé par l'IA après validation : étapes, ce qu'il reste à faire chaque soir ; nouveau planning et correction si plus de 3 h.
- Liste de courses : somme par ingrédient dans l'unité de la recette, répartition entre plats, placard.
- `pdf/` : fiche A4 portrait, 1 à 2 feuilles, moteur pdfmake.
- `pnpm --filter core batch "<demande>" [--out menu.pdf]` : composition, validation automatique, détail, PDF.

Contenu prévu à l'origine : recettes, unités d'achat, rayons, PDF en six parties (voir `60c6d39`).

**Livrable vérifiable** : tests de la liste de courses ; un PDF tiré d'un menu-fixture sans réseau (`pnpm --filter core pdf:fixture --out <fichier.pdf>`), regardé par l'utilisateur ; une démonstration réelle de `batch`.

**Ce qui a changé en cours de lot**

_Décisions de l'utilisateur (2026-11-13 et 2026-11-14)_ :

- Pas d'unité d'achat ni de poids de pièce : une somme par unité de recette (g, ml, pièce), sans conversion.
- **Pas de rayons** (courses en drive), retirés du référentiel. Ligne type : « 1 kg de potiron (d : 600 g, e : 400 g) ».
- Pas de boîtes de conservation : la fiche donne la durée au frigo et la congélation.
- Un seul appel de détail ; le code calcule tout ce qu'il peut.
- Plus de 3 h après 3 essais : PDF avec avertissement en première page, code 1.
- Détail faux ou illisible après 3 essais : fiche de repli avec les grandes phases, avertissement, code 1. Code 2 seulement sans menu utilisable, ou pour une erreur d'usage ou locale.
- `--out` facultatif. Par défaut `~/Downloads/menu-batch-AAAA-MM-JJ.pdf`, puis `-2`, `-3`…, sans écraser. Chemin relatif compris depuis `INIT_CWD`.
- **Fiche au format cuisine-addict** (retour de l'utilisateur sur la première fiche) : pas d'horaires ; étapes rédigées ; quantité au moment de l'usage ; tas partagés ; soupe au Thermomix s'il est libre ; **A4 portrait sur une colonne**, 1 à 2 feuilles.
- Une seule démonstration réelle, par l'utilisateur.

_Choix du décideur, l'utilisateur étant absent_ :

- pdfmake, police Roboto livrée dans le paquet ; rendu dans `src/node/`.
- (V) déduit des catégories et des groupes du référentiel.
- Un ingrédient inconnu est « à confirmer ».
- `batch` s'arrête avant le détail si la composition garde une `error`.
- Les quantités sont **calculées par le code** à partir de repères `{a.1}` placés par l'IA ; un tas partagé s'écrit `{d.1/e.1}`.
- Étapes dans l'ordre du planning ; « Après l'étape N » et « Pendant ce temps » calculés, ce dernier une fois par cuisson.
- Conservation par tas : mention complète sur l'étape qui finit le plat ; « au frais dès que prêt » pour un tas sans suite ; « au frais jusqu'à l'étape N » si la suite attend 60 min ou plus. Une consigne de trop vaut mieux qu'une manquante.
- Pas de flèche (absente de Roboto) : la conservation est séparée par « — ».
- Cas limite à 3 pages accepté, police à 9 pt.
- Caractères invisibles : suppression selon `\p{Default_Ignorable_Code_Point}` avant comparaison et impression.
- Un aliment à éviter trouvé dans le texte du détail ou dans une grande phase est **bloquant** : nouvel essai, puis repli.
- Le nom par défaut n'écrase jamais. Un `--out` existant est remplacé en gardant ses droits POSIX ; un nouveau fichier suit l'`umask`.

**Bilan de validation du livrable**

- 810 tests Vitest (40 fichiers), lint, format, typecheck, build et CI verts.
- Liste de courses testée : somme, unités mélangées, répartition, placard, « à confirmer », formes.
- Détail testé : lecture, correction en 3 essais, plats intouchables, plus de 3 h, repli, exclusions.
- `pdf:fixture` (fiche de 2 pages, fiche de repli de 1 page) regardé par l'utilisateur sur la première version, puis réécrit à son retour. Fiche lourde : rien de perdu à la pagination.
- `batch` testé de bout en bout avec de faux modèles.
- 13 cycles de relecture croisée. La bascule vers un exécutant Opus a été appliquée ; les régressions des cycles 7 à 11 venaient des spécifications du décideur.
- **Démonstration réelle par la CLI : non faite** (voir « Comment le lire »).

**Ce que ça ne fera PAS (visible)**

- Pas de conversation ; un menu qui garde une `error` arrête `batch` sans PDF.
- Pas d'unités d'achat ni de rayons ; matière grasse en ml, pas en cuillères. Pas de boîtes ni d'ustensiles, seulement les appareils.
- Pas de recettes complètes : seules les quantités du menu sont calculées ; le reste du texte n'est contrôlé que pour les exclusions et les repères. Une quantité écrite à la main n'est signalée que sous la forme « nombre + g, kg, ml, cl ou l » devant un nom du menu.
- Le partage d'une quantité entre étapes (« la moitié de… ») est écrit par l'IA.
- Pas d'horaires ; les indications d'enchaînement ne valent que si les durées de l'IA sont justes.
- Une préparation réservée n'a sa consigne de conservation propre que si l'IA a déclaré la dépendance ; sinon la note générale s'applique. Une préparation reprise moins de 60 min plus tard n'en a pas.
- Une étape de matériel (préchauffage) peut recevoir une consigne de conservation inutile.
- Trop de titres de phase peuvent faire déborder la fiche sur une 3e page.
- Fiche de repli : sans quantités par étape ni consigne du soir rédigée.
- (V) peut se tromper pour un ingrédient animal mal classé ou absent du référentiel.
- Exclusions : par mots entiers et groupes du référentiel, avec des refus à tort voulus (« noix de muscade » avec `--exclude noix`) ; **pas de groupes d'allergènes** (abandonné le 2026-11-14 : `--exclude lait` n'exclut ni le beurre ni la crème) ; homoglyphes non détectés.
- Un émoji s'affiche comme un carré vide. La note de sécurité peut être coupée entre deux pages.
- Livré depuis : PDF dans l'app, historique et retour au menu (lot 6) ; prix (lot 7).

**Reliquats du lot 4**

- **Démonstration réelle de `batch`**, à lancer par l'utilisateur. Couverte par l'app au lot 6 (voir « Comment le lire ») ; `batch` lui-même n'a pas été lancé.
- **Groupes d'allergènes**. Abandonné le 2026-11-14 : personne n'est allergique.
- **Homoglyphes** non détectés (il faudrait la table des confusables d'Unicode, UTS #39). Ouvert.
- **Préparation réservée sans dépendance déclarée** : pas de consigne propre. Ouvert.
- **ACL** : remplacer un `--out` existant garde les droits POSIX, pas les ACL ni les attributs étendus. Ouvert.
- **Faux positifs voulus** des exclusions ; **consigne de trop** possible sur un préchauffage.
- **« Après N appels »** : quand le détail part en repli après un appel en échec ou refusé, le texte (`ai/batch.ts`) compte aussi cet appel. Ouvert.
- Cas limite à 3 pages ; note de sécurité coupée entre deux pages (cosmétique). Ouvert.

## Lot 5 : app desktop, coquille, réglages et persistance

**Statut** : `livré` le 2026-11-15, commit `63f2bc7` (branche `lot-5-app-reglages`), CI verte (jobs `check` et `rust`).

**Objectif** : l'app desktop existe, garde ses données et ses secrets.

**Contenu** (conception §3, §9 Réglages, §10)

- Ports dans l'app : SQLite, trousseau macOS, HTTP (prévus par plugins officiels ; voir plus bas ce qui a changé).
- Réglages : aliments à éviter avec raison, équipement, modèle Claude ; validation de l'équipement (reportée du lot 3).
- Écran Réglages et navigation entre les quatre écrans (Nouvelle session, Ingrédients, Historique vides).
- Interface sobre ; système de composants tranché : Mantine.
- Reliquats du lot 0 : CSP et permissions minimales, vérification Rust en CI. Faits.

**Livrable vérifiable** : tests des ports qui le permettent ; l'app enregistre un aliment à éviter et la clé, puis les retrouve après redémarrage.

**Ce qui a changé en cours de lot** (décisions de l'utilisateur au cadrage du 2026-11-14, puis arbitrages du décideur après chaque relecture)

- **Mantine 9.8.0**, sans Storybook, sans procédure Claude Design, sans PostCSS ni fichier CSS. La CSP garde `style-src 'unsafe-inline'`, car Mantine injecte ses styles à l'exécution.
- **Plugin SQL retiré**, remplacé par `settings_read` et `settings_write` (`settings_db.rs`, `rusqlite` 0.42 `bundled`). Raison : le plugin accepte n'importe quel chemin de base, et sa permission ne se limite pas à une table (voir `docs/adr/0001-cle-api-reste-dans-le-rust.md`, l'ADR 0001).
  - Base fixe : `~/Library/Application Support/com.familymealshelper.desktop/family-meals-helper.db`. Réglages en un document JSON de 256 Kio au plus.
  - Migrations par `PRAGMA user_version`, dans une transaction ; version supérieure ou négative refusée sans écriture.
  - SQLite et trousseau passent par `spawn_blocking`.
- **Plugin HTTP retiré** : il installe un proxy fourni par la vue web ; une clé lue par le front pouvait partir n'importe où. Transport vers Claude reporté au lot 6.
- **Verrou de fichier plutôt que le plugin `single-instance`** : `family-meals-helper.lock`, pris par `File::try_lock` au premier accès aux réglages. Sur macOS, le plugin laisse passer deux démarrages simultanés. Le verrou est coopératif.
- **Trousseau par la crate `keyring` 4.2**, derrière trois commandes : il n'existe pas de plugin officiel. C'est l'ancien trousseau macOS, avec ACL liée au binaire qui a créé l'entrée.
- **`secret_status` (booléen) au lieu d'un `secret_get`**, avec `secret_set` et `secret_delete`. La clé ne sort plus du Rust (ADR 0001). Côté `core`, `SecretAdmin` (`has`, `set`, `delete`) n'étend pas `SecretStore`, dont `get` reste réservé à l'appel à l'API. La clé est validée des deux côtés : ASCII visible, 1 à 500 octets.
- **Garde de navigation** (`navigation.rs`) : seules les pages de l'app, `about:blank` et, en dev, `http://localhost:1420`. La CSP ne couvre pas la navigation de la page principale. `window.open` n'ouvre rien ; `index.html` coupe le préchargement DNS.
- **CSP réelle et permissions minimales** : `core:default` retiré, `connect-src` limité à l'IPC. Les `permissions/autogenerated/*.toml` sont committés, pour qu'un changement de droit se voie dans le diff.
- **Réglages en un document JSON versionné** (`version: 1`), validé dans `core`. Un seul propriétaire, `createSettingsKeeper` : il écrit dans l'ordre, ne relit jamais après un échec, affiche l'erreur avec « Réessayer ». Deux écrans qui écriraient chacun de leur côté s'écraseraient.
- **Équipement** : disponibilité et capacité (1 à 10) par appareil ; ni ajout ni retrait (décision de l'utilisateur).
- **CI** : job `rust` sur `macos-15` (`fmt --check`, `clippy -D warnings`, `test --locked`). Les tests de l'app (Vitest, jsdom) tournent dans `pnpm test`.
- **Allergènes abandonnés** (2026-11-14) : un aliment à éviter est un terme et une raison facultative, 200 au plus.

**Bilan de validation du livrable**

- **Tests** : 895 tests `core`, 53 de l'app, 19 Rust (navigation, trousseau, réglages SQLite). Tout passe en local et en CI.
- **Relectures** : 6 cycles croisés (Opus et Codex). Après deux cycles régressifs de l'exécutant Sonnet, un exécutant Opus a fini le travail.
- **Contre-épreuves manuelles de l'utilisateur (2026-11-15), toutes conformes**, sur l'app puis sur un `.app` `tauri build --debug --bundles app` :
  - aliment, airfryer décoché et clé retrouvés après redémarrage, sans nouvelle demande d'accès ;
  - le `.app`, de signature différente, demande l'accès au trousseau : refuser donne une alerte, autoriser fonctionne ;
  - 8 contre-épreuves en console : `secret_get` refusé, `secret_status` rend vrai, commande inconnue refusée, `plugin:app|version` refusé, script en ligne bloqué, `fetch` refusé, `window.open` rend `null`, `location.assign` externe bloqué ;
  - seconde instance : « Réglages indisponibles », clé modifiable (voulu).
- **Défaut trouvé** : « Supprimer la clé » échouait dans le `.app` (« Invalid attempt to change the owner of this item ») sur une clé créée par le binaire de dev. Cause : l'ACL suit la signature. Correction : un message qui dit comment supprimer l'entrée dans Trousseaux d'accès. Reproduit avec une entrée factice (`security add-generic-password`). Réglé au lot 5 bis pour le `.app` signé.
- Aucun appel réel à l'IA.

**Ce que ça ne fera PAS (visible)**

- **200 aliments à éviter au plus ; capacité de 1 à 10.**
- **Brouillons perdus** en quittant Réglages (dit à l'écran) ; si un enregistrement échoue et qu'on quitte l'app, les changements sont perdus.
- **Seconde instance** : elle s'ouvre, ses réglages sont refusés avec un message ; sa section « Clé d'API » reste utilisable. La « première » est celle qui a accédé aux réglages en premier ; l'autre fenêtre n'est pas remise au premier plan.
- **Clé et signature** : chaque version ad hoc redemande l'accès et ne peut pas supprimer la clé d'une autre. Réglé au lot 5 bis pour le `.app` signé ; reste vrai pour `tauri dev`.
- La clé tapée passe une fois par la vue web. WebRTC et la préconnexion ne sont pas bloqués (aucun secret à emporter). Le verrou n'arrête pas `sqlite3`.
- Pas de bouton « Tester la clé », pas d'adresse d'API réglable ; seul Mammouth est appelé (lot 6.3).
- Ni ajout ni retrait d'appareil, pas d'ustensiles. Pas de modification d'un aliment à éviter (le retirer puis l'ajouter). Pas d'annulation, d'import ni d'export.
- Un document de réglages abîmé, une migration ratée ou une version future laissent l'écran en erreur, sans retour aux valeurs par défaut.
- Mode clair ou sombre selon macOS ; la fenêtre ne garde ni taille ni position.
- Livré depuis : écrans et lecture des réglages par la composition (lot 6) ; table de prix, depuis l'écran Ingrédients (lot 7.2) ; signature (lot 5 bis).

**Reliquats du lot 5**

- **Brancher les réglages** (`applyEquipmentSettings`, aliments à éviter, modèle). Réglé aux lots 6.1 et 6.3 ; `HOUSEHOLD_EQUIPMENT` ne sert plus que de valeur de base et à la CLI.
- **Brouillon de capacité jamais remis à jour, retrait d'un aliment par sa position**. Réglé au lot 6.1.
- **Abonné du keeper qui lève une erreur, ignoré sans trace**. Réglé au lot 6.1 (`onListenerError`, écrit dans la console).
- **Demande d'accès au trousseau après une nouvelle version**. Traité au lot 5 bis (`8bcf097`) pour le `.app` signé.
- Non planifiés, ouverts : échec de `app_config_dir()` sans `HOME` ; paquet JS d'environ 517 kB ; double lecture du trousseau par `StrictMode` en dev ; détail technique des erreurs en anglais. Un document de plus de 200 aliments écrit avant la borne serait illisible ; aucune base réelle n'est concernée.

## Lot 5 bis : signature stable de l'app

**Statut** : `livré` (2026-11-16, `8bcf097`). Ajouté le 2026-11-15, sur décision de l'utilisateur.

**Objectif** : la clé d'API se lit sans demande d'accès après une reconstruction de l'app, et on peut la supprimer depuis l'app.

**Pourquoi** : le trousseau macOS lie l'accès à une entrée à la signature du binaire qui l'a créée. Sans signature stable, chaque version redemande l'accès et ne peut pas supprimer la clé d'une autre. Le lot 6 lit la clé à chaque appel à Claude.

**Contenu** : signer l'app avec une identité stable passée par `APPLE_SIGNING_IDENTITY` à `tauri build` ; `tauri dev` reste ad hoc ; marche à suivre écrite (aujourd'hui `docs/signature-macos.md`).

**Livrable vérifiable** : après deux reconstructions avec la même identité, la clé se lit sans demande d'accès et « Supprimer la clé » réussit.

**Ce qui a changé en cours de lot** (2026-11-16)

- **Apple Development direct**, sans essai auto-signé (décision de l'utilisateur). Xcode et un identifiant Apple servent à créer le certificat, pas à construire.
- **L'utilisateur crée l'identité lui-même** ; aucun agent n'écrit dans le trousseau.
- **Compilations signées par `env -u ...`** : `APPLE_CERTIFICATE`, `APPLE_ID` et voisines retirées, pour que la CLI Tauri n'importe pas de certificat ni ne tente de notarisation.
- **Deux textes d'erreur** : à l'enregistrement, le refus d'accès et la clé d'une autre version (« Réessayez et cliquez « Autoriser » ») ; à la suppression, l'autre version seulement. Les codes -25244 et -25299 donnent le même texte.
- **Identité invalide après sa création** : `security find-identity -v -p codesigning` rendait `0 valid identities found`. Cause : le certificat intermédiaire Apple WWDR **G3** manquait. L'utilisateur l'a ajouté depuis https://www.apple.com/certificateauthority/AppleWWDRCAG3.cer.
- Pas d'ancienne entrée dans le trousseau à supprimer.
- **Preuve par les clics de l'utilisateur** : la demande d'accès ne se voit qu'à l'écran.
- **Version B distinguée par `--config`** : un autre titre de fenêtre change le `CDHash` sans toucher au code.

**Bilan de validation du livrable**

- **Tests** : 895 `core`, 53 app, 20 Rust. Tout passe en local et en CI sur `8bcf097`.
- **Contre-épreuve conforme** (2026-11-16, macOS 26.7.3, Personal Team, `TeamIdentifier` 8Y4UG35YZV) :
  - version A : `hardened runtime`, exigence désignée (DR) sans `cdhash`, `CDHash` 57f0cba2… ; clé factice enregistrée sans demande d'accès, inspecteur web ouvert ;
  - version B : `CDHash` 8bc7d920…, même DR, `codesign --verify -R` avec la DR de A rend 0 ; clé lue deux fois sans demande, puis supprimée ;
  - version finale : `CDHash` fac4b3b7…, mêmes contrôles verts.
- **Limite** : un seul Mac, une seule identité, macOS 26.7.3.

**Ce que ça ne fera PAS (visible)**

- Ni notarisation, ni distribution, ni signature en CI. Un autre Mac crée sa propre identité.
- `tauri dev` reste ad hoc : la demande d'accès revient à chaque recompilation du Rust.
- Une version ad hoc peut remplacer la clé du `.app` signé mais pas la supprimer, et inversement. Comportement attendu, non testé entre ad hoc et signé. Consigne : enregistrer la clé depuis le `.app` signé.
- L'identité n'est pas dans `tauri.conf.json` : l'oublier donne un `.app` ad hoc, sans erreur.
- Le certificat a une durée limitée ; son renouvellement peut faire revenir une demande d'accès.
- Pas de bouton pour réparer le trousseau depuis l'app.

## Lot 6 : app desktop, session, ingrédients et historique

**Statut** : `livré` (code et preuves hors ligne le 2026-11-17, `2319dc9` ; démonstration payée F.10 le 2026-11-20, correctifs `e1c7e9e` et `6ac1331`). Preuves dans le `.app` signé sans appel payé : 6.4 par l'utilisateur, 6.5 (F.9) et 6.6 (G.9) par un agent qui pilotait l'interface, à sa demande.

**Objectif** : le parcours complet dans l'app.

**Contenu** (conception §5.2 à §5.4, §9)

- Écran Nouvelle session : conversation, menu courant, « vérification en cours », constats et avertissements.
- Modification du menu courant (§5.3) : demandes ciblées, résumé de conversation, action « éviter cet ingrédient ».
- **Épingler un plat** : un plat épinglé ne peut pas être retiré par l'IA (§5.1). Livré en 6.2 : Claude peut épingler un nouveau plat via `requested` ; un plat déjà présent s'épingle à la main.
- Validation, détail, export de la fiche.
- Écran Ingrédients : liste alphabétique, sans rayon, cases conservées (6.6).
- Historique des 5 derniers menus validés, transmis à l'IA, avec réouverture de la fiche.

**Obligations reportées du lot 5** (2026-11-15)

- **Transport vers Claude par une commande Rust qui ajoute la clé** (`Authorization: Bearer`) vers un hôte fixe ; aucune commande ne rend la clé ; pas de proxy fourni par la vue web ; redirections refusées. Tranché en 6.3 : `ai_send` fait l'appel ; la vue web garde le SDK (`platform/ai-model.ts`, `dangerouslyAllowBrowser`) avec un `fetch` adapté vers cette commande et une `apiKey` factice. Détail : `docs/transport-cle-api.md`, raison : ADR 0001.
- **Masquage de la clé** dans les erreurs et journaux, côté Rust aussi.
- **Nouvelles tables** par des commandes Rust et une migration `user_version` 2, jamais de SQL venu de la vue web.
- **Keeper partagé** par les écrans, et reliquats du lot 5 à reprendre.
- Toute nouvelle commande va dans `AppManifest::commands`, `capabilities/default.json` et `generate_handler!`, avec son `.toml` committé.

**Notes de livraison, sous-lot 6.5b** (2026-11-16 ; preuve hors ligne F.9)

- 6.5a : historique en base (table `history`, fiche en BLOB), écran Historique, rendu PDF dans la vue web.
- 6.5b : « Valider ce menu » recontrôle le menu avec les réglages, le jour et le nombre de dîners du moment, fait rédiger le détail (1 à 3 appels), rend la fiche, l'enregistre et l'ouvre dans Aperçu. Plus de 3 h ou détail inutilisable : l'app demande (« Revenir au menu » ou « Garder la fiche »). Une seule fonction de la session (`operate`) publie la fin d'une opération ; un échec local se reprend sans nouvel appel (mêmes octets, même jeton).
- Version d'essai (`build:essai`, mode Vite `essai`) : réponses d'exemple, sans Claude ; absente du build normal (texte cherché dans `dist`).

**Notes de livraison, sous-lot 6.6** (2026-11-17 ; preuve hors ligne G.9)

- Écran Ingrédients : liste de courses du dernier menu validé (la ligne la plus récente de l'historique, même illisible), alphabétique, une case par ligne et une pour le placard. Cases gardées dans `history.checked` par `history_set_checked` (état complet, sans migration).
- Propriétaire unique des cases (`createCheckKeeper`) : une écriture à la fois par entrée, le dernier état voulu part en dernier.
- Lecture de l'historique partagée par Historique et Ingrédients (`useLatestRead`).

**Démonstration payée (F.10)** (2026-11-20)

- Conditions : `.app` signé construit depuis `6ac1331`, clé Mammouth, `claude-sonnet-5-5`, piloté par un agent à la demande de l'utilisateur. Demande : « un bœuf bourguignon et deux plats de saison », dimanche, 3 dîners.
- 4 appels payés : composition 1 (essai 1, ≈ 50 s, `end_turn`, 7036 jetons de sortie) ; modification 2 (essai 1 `end_turn`, 4001 jetons, rejeté par l'app puis relancé sans raison affichée ; essai 2, 3987 jetons, ≈ 49 s au total) ; validation 1 (≈ 48 s, `end_turn`, 6333 jetons). Aucune réponse coupée.
- « remplace le plat c par un plat végétarien » a remplacé c, en laissant le plat a épinglé et le plat b inchangés : le correctif `e1c7e9e` (la lettre de chaque plat dans le prompt de modification) est confirmé.
- Fiche de 2 pages, accents et « œ » corrects. Historique, réouverture et export vers Téléchargements fonctionnent (aucune demande d'autorisation, l'app étant lancée par `open`). Une case cochée devient verte tout de suite. Les lignes console `IA : stop_reason=… output_tokens=…` s'affichent.
- Deux passages payés plus tôt le même jour avaient trouvé les bugs corrigés par `e1c7e9e` (mauvais plat modifié) et `6ac1331` (« Réponse coupée », plafond porté à 16 000 jetons). Total de la journée : 7 appels.
- Observé, non traité : (1) quand l'app rejette une réponse et relance, l'utilisateur ne voit pas pourquoi ; (2) des titres de section se répètent dans la fiche (« Lancer le bœuf bourguignon » en 1 et 3) : contenu du modèle, à surveiller.

**Livrable vérifiable** : tests de la modification du menu courant avec un faux client IA, dont un retrait de plat épinglé ; dans l'app, composer, modifier un plat, valider, obtenir la fiche, la retrouver dans l'historique.

**Ce que ça ne fera PAS (visible)**

- **Une clé Anthropic directe ne marche pas** : seul `https://api.mammouth.ai/v1/messages` est appelé. Ni réglage de fournisseur, ni « Tester la clé », ni proxy (ceux du système sont ignorés).
- **La conversation est perdue en quittant l'app** (menu non validé, épingles) ; « Recommencer » l'efface. Pas d'annulation d'un appel (4 min au plus par appel, jusqu'à 3 essais), pas d'affichage progressif. Changer d'écran pendant un appel ne l'arrête pas.
- **Nombre de dîners** : seulement par le champ (5 par défaut) ; « 4 dîners » dans la demande ne compte pas dans l'app. Changer le jour de session ou le nombre de dîners ne recalcule rien tout de suite : la valeur sert au message suivant et à la validation.
- **Épinglage** : un plat nommé dans la demande n'est épinglé que si Claude le marque ; sinon l'utilisateur coche « Épinglé ». Un plat épinglé peut changer tant qu'il garde son nom ; seul son retrait est refusé.
- **Un aliment ajouté par « éviter »** ne retire rien du menu affiché ; il compte au message suivant et à la validation. Les raisons ne sont pas données à l'IA.
- **Validation** : un aliment devenu exclu ou un nombre de dîners changé bloque jusqu'à correction. « Revenir au menu » abandonne le détail payé ; une nouvelle validation crée une **nouvelle** entrée d'historique.
- **Historique** : 5 menus, le sixième efface le plus ancien. Pas de suppression à la main, pas de reprise d'un ancien menu. Pour reprendre un plat récent, il faut le nommer.
- **Fiche** : ouverte dans Aperçu depuis une copie réécrite à chaque ouverture (exporter avant d'annoter). « Exporter » copie dans `~/Downloads/menu-batch-AAAA-MM-JJ.pdf`, puis `-2`…, sans « Enregistrer sous » ; macOS demande l'accès au premier export. La fenêtre peut se figer une seconde. Le bandeau « Ranger chaque préparation… » peut être coupé entre deux pages.
- **Durée et appareils de la fiche**, recalculés d'après les étapes, peuvent différer du menu affiché (2 h 15 contre « environ 2 h 30 »), sans explication. Proposition : « Durée recalculée d'après les étapes ».
- **Base** : une app plus ancienne refuse une base de version plus récente (« Base créée par une version plus récente de l'app. »). Depuis le lot 7.2, la base est en version 3 : le `.app` signé doit être construit depuis `f3e68db` ou plus récent.
- **Écran Ingrédients** : dernier menu validé seulement ; une case pour tout le placard ; ni « Tout décocher », ni ajout ou retrait à la main, ni impression de la liste seule. Un nouveau menu remplace la liste, cases décochées. Lignes cochées barrées, à leur place. La fiche s'ouvre depuis Historique.
- **Cases** : une coche non enregistrée est perdue en quittant l'app ; « Réessayer » la renvoie tant que l'app reste ouverte. Une coche dont l'ingrédient a été renommé par le référentiel n'apparaît plus.
- **CLI** : elle ne lit pas les réglages de l'app.

## Lot 7 : prix

**Statut** : `livré` le 2026-11-21, en cinq commits sur `main` : `823029b` (7.0, formats réels), `03d37d2` (7.1, calcul dans `core`, règle `budget`, `--budget`), `f3e68db` (7.2, table manuelle, base en version 3), `0e2ee43` (7.3, coût dans le menu et la fiche, champ budget) et `4a210d4` (7.4, Open Prices). CI verte sur les quatre derniers. Démonstration faite le 2026-11-23, avec les deux preuves du vrai `.app` signé (temps et mémoire d'Open Prices dans WebKit ; « Mon prix » après redémarrage).

**Objectif** : afficher un coût estimé par ligne de courses et par menu.

**Contenu** (conception §8, `docs/research/sources-prix.md`)

- `pricing/` : table manuelle, INSEE, résumé Open Prices, ordre de priorité, source affichée.
- Résumé Open Prices et table de prix par des commandes Rust dédiées, pas de plugin SQL (ADR 0001).
- Coût dans le menu courant, l'écran Ingrédients (avec « Mon prix ») et la fiche ; licence ODbL citée.
- **Budget** (reporté du lot 2) : un dépassement donne un constat `warning`. Livré en 7.1 (constat) et 7.3 (champ).

**Décisions de l'utilisateur** (2026-11-20, avant le lot) : Open Prices sur 6 mois ; plafond par un champ facultatif « Budget max (€) » et par `--budget` ; constat `budget` affiché seulement, jamais renvoyé à l'IA (elle reçoit le plafond) ; coût recalculé à l'affichage, la fiche gardant celui du jour de validation ; un prix ne s'applique que si l'unité correspond (g avec €/kg, ml avec €/L, pièce avec €/pièce ; seule exception, l'œuf à 50 g) ; le Rust télécharge les fichiers compressés, `core` les décompresse ; table INSEE générée par un script ; clé `forme|nom canonique` ; placard hors du total ; démonstration payée à la fin, 2 à 4 appels.

**Notes de livraison, sous-lot 7.0** (`823029b`)

- Lecture des vrais fichiers d'Open Prices et du CSV INSEE, dans `docs/research/sources-prix.md` (« Formats réels des fichiers »), avec des extraits dans `pricing/fixtures/`. Écarts à la première recherche : l'INSEE a 63 séries dont 44 alimentaires ; une ligne de prix n'a ni pays ni poids du paquet, d'où `locations.jsonl.gz` et `products.jsonl.gz`.

**Notes de livraison, sous-lot 7.1** (`03d37d2`)

- `estimateCost` et `menuCost` : coût par ligne et total. Une ligne n'a un prix que si chaque unité de sa somme en a un ; sinon « prix inconnu », et le total devient « au moins X € ». Placard jamais compté. Textes partagés dans `cost-text.ts`.
- Table INSEE générée par `pnpm --filter core insee:import` (`insee-table.ts`, données jusqu'à 2026-10), reliée à 19 ingrédients par `insee-map.ts`. Séries approximatives (veau, filet mignon, jambon blanc, crevette) non reliées : un « prix inconnu » vaut mieux qu'un faux prix officiel.
- `checkBudget` compare en centimes arrondis, les mêmes qu'affichés, à part de `checkMenu`. « Évite les produits chers » est toujours dans le prompt système.
- `--budget` dans `compose` et `batch`, coût et sources à l'affichage et sur la fiche.
- `ShoppingLine` gagne `category`, pour l'exception de l'œuf.

**Notes de livraison, sous-lot 7.2** (`f3e68db`)

- Migration `0003_prices.sql` : `user_version` 3, tables `price_table` et `open_prices` (vide jusqu'à 7.4). Commandes `price_table_list`, `price_table_set`, `price_table_delete` ; 1 000 prix au plus.
- `createPriceKeeper` : une seule file pour lire et écrire la table manuelle.
- Écran Ingrédients : coût et source par ligne, total en tête, « Placard non compris » et sources en pied, bouton « Mon prix ».

**Notes de livraison, sous-lot 7.3** (`0e2ee43`)

- Menu courant : « Coût estimé », sources, avertissement de budget, recalculés sans appel quand les prix ou le budget changent.
- Champ « Budget max (€) » (0,01 à 10 000 €) ; un montant invalide bloque l'envoi ; gardé en changeant d'écran et après « Recommencer ».
- Fiche : « Coût estimé » et « Prix du JJ/MM/AAAA. Sources : … », calculés au clic sur « Valider ce menu » puis gardés. La validation attend la lecture de la table de prix.
- **Interligne de la fiche de 1,08 à 1,05** (`pdf/sheet.ts`) : la ligne de coût prend trois lignes, et la fiche la plus chargée ne tenait plus en 2 pages.

**Notes de livraison, sous-lot 7.4** (`4a210d4`)

- Rust (`open_prices.rs`) : `open_prices_load`, `open_prices_download`, `open_prices_read`, `open_prices_save`. Trois `.jsonl.gz` (environ 45 Mo) depuis `https://prices.openfoodfacts.org/data/`, hôte fixe, taille et délai bornés, dans `open-prices/` à côté de la base (fichiers `.part` pendant l'écriture). Un essai par jour : le jour est écrit en base avant le réseau.
- `core` (`open-prices.ts`) : lecture en flux par `DecompressionStream`, sur le fil principal, par morceaux de 512 Kio, en rendant la main toutes les 2 000 lignes. Filtres : France métropolitaine (hors codes postaux 97 et 98), euros, 6 mois, sans doublon, hors promotion, paquets d'au moins 50 g ou 50 ml. Au moins 3 relevés ; médiane. Résumé de 512 Kio au plus ; une garde de format garde celui de la semaine précédente si la lecture a l'air ratée.
- Carte à la main (`open-prices-map.ts`) : 16 entrées par étiquette de catégorie et 14 par code-barres ; au banc, 14 clés de chaque type ont eu assez de relevés. Vérifiée sur les vrais fichiers par `open-prices-real.test.ts`, hors CI.
- App : téléchargement au lancement s'il est dû (pas de résumé lisible ou résumé de 7 jours ou plus, et pas d'essai aujourd'hui), jamais dans la version d'essai. L'écran Ingrédients dit quel résumé est en service, ou l'état du téléchargement. Sans ces données, table manuelle et INSEE servent seules.
- Banc `pnpm --filter core open-prices:report --dir <dossier>` : 1,5 s sous Node, 144 Mio, résumé de 3 284 octets (détail dans `docs/research/sources-prix.md`, section C). Mesure dans WebKit faite à la démonstration.

**Livrable vérifiable** : tests de l'estimation sur des extraits Open Prices et INSEE ; tests du constat de budget ; l'app reste utilisable sans Open Prices. Dans l'app : coût total et source de chaque prix. Preuve dans le `.app` signé le 2026-11-23.

**Ce que ça ne fera PAS (visible)**

- **Pas de prix d'un magasin précis** : une médiane sur la France métropolitaine, sur 6 mois.
- **Beaucoup de « prix inconnu »** en crèmerie, épicerie et viande : seuls les ingrédients de la carte ont un prix Open Prices, avec 3 relevés au moins. Yaourt, fromages (sauf l'emmental râpé, qui sert aussi au fromage râpé), semoule et conserves restent sans prix. Pas de poulet entier (`en:chickens` ramène nuggets et plats cuisinés). Œufs à la pièce ou au poids, pas à la boîte.
- **Le total est une borne basse** (« au moins X € ») ; le placard n'est jamais compté ; le budget se compare à ce total.
- **Le constat de budget ne part jamais à l'IA** ; le budget n'est gardé ni dans l'historique ni entre deux lancements.
- **Le coût suit les prix** dans Ingrédients et le menu courant ; la fiche garde celui du jour de validation. Le menu courant n'a qu'un total, sans détail par ligne.
- **« Mon prix »** : un prix par produit et par forme, dans une unité ; saisi ligne par ligne depuis Ingrédients ; ni liste de tous les prix, ni produit absent, ni placard. Pas dans Réglages.
- **Pas de bouton « Mettre à jour »** pour Open Prices : une mise à jour par semaine au plus, un essai par jour, environ 45 Mo. Fenêtre cachée, le calcul peut ralentir.
- **La CLI n'emploie que l'INSEE** (environ 19 ingrédients) ; `--budget` ne compte que ceux-là.
- **Base en version 3** : une app du lot 7.1 ou antérieure la refuse.

**Reliquats du lot 7**

- `node/season-import.ts` calcule son chemin avec `URL.pathname` : un chemin avec une espace casse (`insee-import.ts` ne l'a pas). Ouvert.
- Écran Ingrédients : nom accessible des cases long (nom, quantité, répartition, coût et source). Ouvert.
- « Prix personnel indisponible pour ce produit (nom trop long ou illisible). » sans largeur maximale ; non vu à la démonstration. Ouvert.
- `open-prices-real.test.ts` hors CI : à relancer avant tout commit qui touche `open-prices-map.ts` ou `open-prices.ts` (commande dans `docs/cli-core.md`). Ouvert.

**Démonstration (faite le 2026-11-23)**, par l'orchestrateur, `.app` signé piloté par `orca computer`. Captures dans `/tmp/fmh-demo-captures/` (hors dépôt).

- **Avant** : `.app` reconstruit depuis `425556a` (`TeamIdentifier` 8Y4UG35YZV) ; la DR de l'ancien `.app` est remplie (`codesign -R` rend 0), `CDHash` 05f77e3e… → 75d32ab5…. Base sauvegardée dans `/tmp/fmh-db-avant-demo-20261123-111128.db`.

1. **Open Prices réel, sans appel payé** (base sans résumé) : trois fichiers téléchargés, résumé enregistré 34 s après le lancement (3 287 octets). Pic mémoire de 427 Mo pour WebContent à 30 s, 224 Mo à 36 s ; app environ 110 Mo. Interface utilisable pendant le calcul. Seuils tenus (moins de 2 min, moins de 1,5 Go). Fichiers temporaires supprimés. L'écran Ingrédients montre « Prix Open Prices du 23/11/2026 (Open Food Facts, licence ODbL)… » et des lignes « Open Prices, médiane de N relevés ». Non fait : fenêtre réduite, réseau coupé.
2. **« Mon prix » survit à un redémarrage** : 15,90 €/kg sur « Bœuf à braiser » fait passer le total de 9,67 € (9 inconnus) à 22,39 € (8 inconnus) ; après relance, « ≈ 12,72 € · 15,90 €/kg · votre prix du 23/11/2026 » est retrouvé, sans nouveau téléchargement.
3. **Parcours payé** : budget 40, « un bœuf bourguignon et deux plats de saison », dimanche, 3 dîners : 57 s, aucun constat. « Coût estimé : au moins 21,19 € · 6 prix inconnus · budget de 40,00 € respecté sur les prix connus ».
4. **Budget changé, sans appel** : à 15, un avertissement « … 6,19 € de trop (6 prix inconnus, non comptés). » ; à 40, il disparaît.
5. **Validation payée** : 39 s, menu enregistré, fiche de 2 pages avec « Coût estimé : au moins 21,19 € (6 prix inconnus, placard non compris) » et « Prix du 23/11/2026. Sources : … ». Prix inconnus : boulgour, butternut, chou-fleur (€/pièce seulement), haricot rouge et tomate concassée en conserve, vin rouge.
6. **Appels et jetons non relevés** (console non ouverte) : d'après les durées et l'absence de constat, probablement 2 appels.

- **Forcer un nouvel essai de téléchargement** : `docs/donnees-app.md`, « Forcer un essai ».

---

## Lot 8 : grille des repas

**Statut** : écrit sur la branche `feat/grille-repas` (tickets #5 à #12, 2026-12-22 et 2026-12-23), pas encore fusionné dans `main`. Pas de démonstration avec l'IA réelle.

**Objectif** : choisir les repas à couvrir au lieu d'un nombre de dîners.

**Contenu** (conception, `GLOSSARY.md`)

- Grille des repas : déjeuners et dîners de six jours à partir d'un premier jour libre, 10 repas au plus.
- Repas batch cook ou minute, option express, portions boostées (6 à 12) avec la consigne pour les restes.
- Menu sans batch cook, sans session de cuisine ; plat batch cook servi à deux repas.
- Entrée d'historique en version 3 : un plat porte ses repas, et non plus un jour.

**Corrections de la revue** (2026-12-23)

- La fiche imprime l'avertissement `express` d'une recette rédigée à la validation, sans appel de plus.
- Un déjeuner batch cook devenu celui du premier jour reste coché et passe en minute.
- Un surplus congelé avec des ajouts du jour même : la fiche dit aussi jusqu'à quand garder au frigo ce qui reste après le repas.
- La fiche de repli dit que la durée n'a pas été recalculée après un changement de portions.
- Cibles de 44 px pour les listes de la grille et des portions ; une seule ligne de plat pour l'Historique, les Courses et le menu validé ; doublons et noms repris dans `core`.

---

## Questions tranchées (posées avant le lot concerné)

- **Avant le lot 0**, remote et branche : GitHub public https://github.com/bfigliuzzi/family-meals-helper, une branche par lot ; profil Codex `~/.codex/family-meals-helper.config.toml` en gpt-6.1-sol, effort high.
- **Avant le lot 5**, système de composants (nico-build-plan suppose un Storybook et une procédure Claude Design) : Mantine 9.8.0, sans Storybook ni Claude Design (2026-11-14).
- **Avant le lot 5**, groupes d'allergènes dans le référentiel : abandonné le 2026-11-14, personne n'est allergique ; on exclut chaque ingrédient par son nom.
- **Avant le lot 6**, adresse de l'API (la clé Mammouth demande `https://api.mammouth.ai`) : pas de choix de fournisseur ; `ai_send` n'appelle que `MAMMOUTH_MESSAGES_URL` (`ai_transport.rs`). Une clé Anthropic directe ne marche pas.
- **Avant le lot 6**, écran Ingrédients par rayon : non, liste alphabétique sans rayon (lot 6.6).
