# Family Meals Helper

Composer chaque semaine un menu de batch cook pour un foyer, avec l'aide de l'IA, puis en tirer la liste de courses et la fiche à suivre en cuisine.

## Le foyer et la semaine

**Foyer** :
Les personnes pour qui l'on cuisine, avec leurs aliments à éviter et leur équipement.
_Éviter_ : famille, utilisateurs, compte

**Batch cook** :
La méthode du foyer : cuisiner en une fois, à l'avance, plusieurs repas des jours suivants.
_Éviter_ : meal prep, cuisine du dimanche

**Session de cuisine** :
Le moment, un seul jour, où le foyer fait son batch cook ; elle dure 3 h au plus.
_Éviter_ : session (seul, ambigu avec la conversation), séance

**Jour de session** :
Le jour où a lieu la session de cuisine, n'importe lequel de la semaine (dimanche par défaut), d'où l'on compte la conservation.
_Éviter_ : jour de cuisine

**Repas** :
Un déjeuner ou un dîner d'un jour donné, que l'utilisateur a choisi de faire couvrir par le menu.
_Éviter_ : créneau, soir

**Grille des repas** :
Les cases, une par déjeuner et dîner de la période, où l'utilisateur choisit les repas à couvrir et, pour chacun, le mode et les portions.
_Éviter_ : planning, calendrier

**Premier jour** :
Le jour, choisi par l'utilisateur, où commence la période que le menu peut couvrir ; elle va jusqu'au dîner du cinquième jour suivant. C'est aussi le jour de session dès qu'un repas est en batch cook.
_Éviter_ : jour de départ, date de début

**Repas batch cook** :
Un repas dont le plat est préparé pendant la session de cuisine.
_Éviter_ : repas préparé

**Repas minute** :
Un repas dont le plat est cuisiné juste avant de manger, hors de toute session de cuisine.
_Éviter_ : repas frais, repas du jour, plat du soir

**Repas express** :
Un repas minute vite fait et vite servi : 15 min de préparation au plus, à table en 30 min au plus.
_Éviter_ : repas rapide, sur le pouce

**Déjeuner** :
Le repas du midi, traité comme un dîner.
_Éviter_ : midi, lunch

**Dîner** :
Le repas du soir.
_Éviter_ : soir

**Portion adulte** :
L'unité de quantité des recettes ; un repas est compté pour 4 portions adultes, sauf s'il est boosté.
_Éviter_ : part, couvert

**Repas boosté** :
Un repas pour lequel l'utilisateur demande plus de 4 portions adultes, afin d'avoir des restes.
_Éviter_ : repas doublé, grande quantité

**Restes** :
Le surplus d'un repas boosté, que le menu n'affecte à aucun autre repas.
_Éviter_ : portions en plus

**Aliment à éviter** :
Un ingrédient que le foyer ne veut jamais voir dans un menu, nommé un par un, avec une raison facultative.
_Éviter_ : allergène, interdit, blacklist

## Équipement

**Appareil** :
Un équipement de cuisson ou de préparation du foyer, avec une disponibilité et un nombre de cuissons simultanées.
_Éviter_ : ustensile, robot

**Appareil d'appoint** :
Un appareil qui n'est pas toujours sorti en cuisine ; une session de cuisine en utilise un au plus.
_Éviter_ : appareil secondaire, appareil optionnel

**Capacité** :
Le nombre de cuissons qu'un appareil mène en même temps (feux, plats au four).
_Éviter_ : places, slots

## Le menu

**Demande** :
Ce que l'utilisateur écrit pour lancer ou modifier un menu : un plat, une envie, un ingrédient, des contraintes.
_Éviter_ : prompt, requête, envie (pour la phrase entière)

**Consignes à l'IA** :
Les règles de fond, en texte libre, que l'IA suit pour composer un menu, en plus de la demande ; elles ne touchent ni le format de sa réponse, ni les durées, ni les seuils que le code vérifie.
_Éviter_ : system prompt, master prompt, prompt

**Consignes permanentes** :
Les consignes à l'IA du foyer, qui valent pour toute nouvelle conversation tant qu'on ne les change pas.
_Éviter_ : consignes par défaut, réglages de l'IA

**Consignes de la conversation** :
Les consignes à l'IA d'une seule conversation, parties des consignes permanentes puis modifiées pour elle ; elles valent jusqu'à la validation ou l'abandon.
_Éviter_ : one shot, consignes ponctuelles, consignes temporaires

**Conversation** :
L'échange entre l'utilisateur et l'IA qui part d'une demande et modifie le menu courant, message après message, jusqu'à la validation.
_Éviter_ : session, chat, discussion

**Menu** :
Un ensemble de plats qui couvre les repas choisis par l'utilisateur.
_Éviter_ : planning (qui désigne autre chose), programme

**Menu courant** :
Le menu affiché pendant la conversation, que chaque message de l'utilisateur modifie.
_Éviter_ : brouillon, proposition

**Menu validé** :
Un menu que l'utilisateur a accepté, avec son détail, sa liste de courses et sa fiche.
_Éviter_ : menu final, menu enregistré

**Plat** :
Une recette du menu, prévue pour un ou plusieurs repas, repérée par une lettre (a), (b), (c)…
_Éviter_ : recette (pour l'élément du menu), dish

**Plat épinglé** :
Un plat que l'IA ne peut pas retirer du menu courant ; elle peut le modifier.
_Éviter_ : plat imposé, plat verrouillé

**Plat végétarien** :
Un plat sans viande, volaille, charcuterie, poisson ni fruits de mer, marqué (V) sur la fiche.
_Éviter_ : plat veggie

**Protéine principale** :
La source de protéines qui pèse le plus dans un plat.
_Éviter_ : protéine (seul), base du plat

**Préparé le jour même** :
Se dit d'un ingrédient ajouté ou cuit le jour du repas, et non pendant la session de cuisine.
_Éviter_ : à la minute, frais

**Historique** :
Les 5 derniers menus validés, que l'IA reçoit pour ne pas reprendre les mêmes plats.
_Éviter_ : archives, menus passés

## Ingrédients

**Référentiel** :
Le catalogue d'ingrédients connus de l'outil, avec leurs synonymes, leur catégorie et leur forme par défaut.
_Éviter_ : base d'ingrédients, catalogue, dictionnaire

**Ingrédient à confirmer** :
Un ingrédient absent du référentiel, accepté avec la catégorie que l'IA lui a donnée.
_Éviter_ : ingrédient inconnu

**Catégorie** :
La famille nutritionnelle d'un ingrédient (viande rouge, volaille, légume sec, féculent complet…), qui décide de la conservation et de l'équilibre.
_Éviter_ : type, rayon

**Forme** :
L'état sous lequel on achète un ingrédient : frais, conserve, surgelé ou sec.
_Éviter_ : conditionnement, format

**Placard** :
Les ingrédients qu'on a d'habitude chez soi (sel, huile, farine, épices…), à vérifier plutôt qu'à acheter.
_Éviter_ : épicerie, basiques, fonds de placard

**De saison** :
Se dit d'un fruit ou légume frais disponible en France ce mois-ci.
_Éviter_ : local, du moment

## Règles et vérifications

**Règle** :
Une contrainte que le menu doit respecter ; l'IA la reçoit en texte et le code la vérifie.
_Éviter_ : contrôle (pour la contrainte elle-même), check

**Constat** :
Le résultat d'une vérification : un niveau, une règle, le plat concerné et un message lisible.
_Éviter_ : erreur, alerte, finding

**Règle bloquante** :
Une règle dont le constat (niveau `error`) empêche de remettre le menu tel quel.
_Éviter_ : règle stricte, règle dure

**Règle souple** :
Une règle dont le constat (niveau `warning`) est signalé, sans bloquer le menu.
_Éviter_ : recommandation, conseil

**Avertissement** :
Un constat de règle souple, affiché à l'utilisateur.
_Éviter_ : warning (dans les textes affichés)

**Avertissement de la fiche** :
Une mention en tête de la fiche qui dit qu'elle est imparfaite : planning de plus de 3 h, ou fiche de repli. Ce n'est pas un constat.
_Éviter_ : constat, avertissement (seul, quand il s'agit de la fiche)

**Conservation** :
Le nombre de jours qu'un plat tient au frigo, fixé par son ingrédient le plus fragile.
_Éviter_ : DLC, durée de vie

**À congeler** :
Se dit d'un plat, ou de sa part pour un repas, quand ce repas tombe après la fin de sa conservation au frigo : il part au congélateur dès la fin de la session de cuisine.
_Éviter_ : surgelé (qui est une forme)

**Équilibre** :
Les règles souples tirées des recommandations de mangerbouger.fr, ramenées aux seuls repas du menu.
_Éviter_ : nutrition, diététique

## Planning et fiche

**Grande phase** :
Une étape grossière d'un plat (préparation, cuisson) donnée avant la validation, avec sa durée et son appareil.
_Éviter_ : phase (seul, ambigu avec les titres de la fiche), tâche

**Détail** :
Ce que l'IA rédige après la validation : les étapes de la session de cuisine, ce qu'il reste à faire à chaque repas batch cook, et la recette des repas minute.
_Éviter_ : recette détaillée, instructions

**Étape** :
Une action du détail, avec sa durée, son appareil et les étapes dont elle dépend.
_Éviter_ : instruction, step

**Planning** :
L'ordre et l'horaire des étapes (ou grandes phases) dans la session de cuisine, calculés par le code.
_Éviter_ : menu, timing, programme

**Durée de session** :
La durée du planning calculé, la seule affichée.
_Éviter_ : durée estimée, temps de cuisine

**Fiche** :
Le document PDF d'un menu validé, à imprimer et suivre en cuisine.
_Éviter_ : PDF (pour le concept), récap, fil rouge

**Section** :
Un groupe d'étapes de la fiche sous un même titre (« Lancer les cuissons longues », « Découpes »).
_Éviter_ : phase (réservé aux grandes phases), bloc

**Fiche de repli** :
Une fiche bâtie sur les grandes phases, quand le détail est inutilisable.
_Éviter_ : fiche dégradée

**Dans la semaine** :
Ce qu'il reste à faire à chaque repas batch cook : la préparation à sortir, ce qu'on ajoute, la façon de réchauffer.
_Éviter_ : instructions du soir

## Courses et prix

**Liste de courses** :
La somme, par ingrédient et par forme, des quantités du menu validé, avec la répartition entre plats.
_Éviter_ : panier, liste d'achats

**Courses** (l'écran) :
L'écran qui montre la liste de courses du dernier menu validé, avec une case à cocher et un coût estimé par ligne. Il s'appelait « Ingrédients » jusqu'au 2026-11-29 ; le code garde le nom `IngredientsScreen`.
_Éviter_ : écran Ingrédients, écran Liste de courses

**Composer** (l'écran) :
L'écran de la conversation avec l'IA et du menu courant, jusqu'à la validation. Il s'appelait « Nouvelle session » jusqu'au 2026-11-29 ; le code garde le nom `NewSessionScreen`.
_Éviter_ : écran Nouvelle session

**Coût estimé** :
Le prix d'une liste de courses, placard non compris, compté seulement sur les prix connus : un ordre de grandeur pour comparer deux menus.
_Éviter_ : prix, budget (qui est le plafond)

**Budget** :
Le plafond de coût que l'utilisateur fixe pour un menu.
_Éviter_ : coût, enveloppe

**Prix inconnu** :
Une ligne de la liste de courses qu'aucune source de prix ne couvre dans son unité.
_Éviter_ : prix manquant, prix nul

**Mon prix** :
Un prix que l'utilisateur saisit lui-même pour un ingrédient sous une forme ; il passe avant toute autre source.
_Éviter_ : prix manuel, prix perso

**Source de prix** :
D'où vient un prix : mon prix, Open Prices ou l'INSEE, dans cet ordre.
_Éviter_ : fournisseur de prix
