# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

**Cible décidée le 2026-11-29 : une app web, pensée d'abord pour le téléphone, qui marche aussi sur ordinateur.** L'interface actuelle (app desktop macOS en Tauri, React + Mantine, fenêtre de 1024 × 768) est abandonnée : l'utilisateur ne l'aime pas. Elle sert de preuve de ce que l'app fait, pas de modèle visuel.

Le portage sur le web (serveur, place de la clé d'API, stockage) est un chantier d'architecture à part : la spec et l'ADR 0001 décrivent encore l'app desktop.

## Users

- **Aujourd'hui : un seul utilisateur**, l'adulte du foyer (4 personnes : 2 adultes, 2 enfants de 5 et 8 ans) qui prépare chaque semaine un batch cook, une session de cuisine de 2 à 3 h, le dimanche par défaut, pour les dîners du lundi au vendredi. Il connaît bien la méthode cuisine-addict et en a fait le tour.
- **Le web sert d'abord ce foyer**, sans comptes. **D'autres foyers viendront plus tard.** La logique (`packages/core`) est écrite pour passer sur un serveur web. L'interface ne doit donc pas se figer sur ce foyer précis : composition, équipement, aliments à éviter restent des réglages, pas des évidences de l'écran.

Le travail de l'utilisateur : obtenir un menu nouveau qui respecte ses contraintes, puis la liste pour commander au drive, puis cuisiner en suivant les étapes.

## Product Purpose

L'app compose avec Claude des menus de batch cook à partir d'une envie (« un bœuf bourguignon », « du potimarron »), en respectant la saison, le foyer, l'équipement et les règles de méthode de cuisine-addict. Une fois le menu validé, elle produit la liste de courses et une fiche PDF A4 (1 à 2 feuilles) à suivre en cuisine.

Réussite : un menu que l'utilisateur ne jette pas (pas d'ingrédient exotique, coût raisonnable, session de 3 h au plus, sécurité alimentaire respectée, pas de plat répété d'une semaine à l'autre), une liste utilisable telle quelle au drive, une fiche utilisable telle quelle en cuisine.

## Positioning

L'IA compose, modifie et rédige ; le code calcule et vérifie tout ce qui peut l'être (saison, exclusions, conservation, équilibre, planning, quantités, coût). Quand une règle est vérifiable, c'est le code qui tranche, et l'IA corrige jusqu'à 3 fois avant que l'utilisateur voie le menu. L'utilisateur reçoit donc un menu contrôlé avec ses constats explicites, pas une suggestion d'IA brute.

## Operating Context

- **Composer le menu, sur le téléphone ou l'ordinateur**, n'importe où (canapé, transports, bureau), en fin de semaine : écrire l'envie, discuter le menu, valider. La conversation et le menu courant doivent tenir sur un écran de téléphone.
- **Cuisiner à l'écran, sur le téléphone**, pendant la session de cuisine de 2 à 3 h : suivre les étapes une à une. Le téléphone est posé dans la cuisine, consulté de loin, souvent avec les mains sales ou mouillées, au milieu de plusieurs appareils qui tournent. C'est un usage nouveau : il n'existe pas dans l'app actuelle.
- **La fiche PDF reste**, pour qui veut l'imprimer. Qu'elle soit un jour remplacée par le mode cuisine à l'écran n'est pas décidé.
- Commander au drive avec l'écran Ingrédients reste un usage ; l'appareil qui y sert n'a pas été précisé.
- Parcours : demande en langage libre → menu courant affiché à côté de la conversation, mis à jour à chaque message → « Valider ce menu » → détail rédigé par l'IA (1 à 3 appels) → liste de courses et fiche, gardées dans l'historique (5 derniers menus).
- Écrans : Nouvelle session, Ingrédients, Réglages (Connexion à Claude, Aliments à éviter, Équipement), Historique.
- Les appels à Claude sont payés sur une clé à petit budget : chaque appel compte, et l'interface affiche le nombre réel d'appels.

## Capabilities and Constraints

- Comportement détaillé : `docs/superpowers/specs/2026-11-12-family-meals-helper-design.md` (source de vérité). Vocabulaire du domaine : `GLOSSARY.md` (menu courant, constat, règle bloquante, plat épinglé, appareil d'appoint, placard…).
- Constats `error` (bloquants) et `warning` (souples) affichés avec le menu ; un `error` bloque la validation.
- Plats épinglés, budget max, jour de session, nombre de dîners (1 à 5) réglés dans l'écran de session.
- Coût estimé avec ses sources (prix de l'utilisateur, Open Prices, INSEE) ou « prix inconnu » ; jamais de prix exact du magasin.
- Version d'essai sans Claude (`build:essai`), avec le badge « Version d'essai ».
- Mode cuisine à l'écran (suivre les étapes de la session sur le téléphone) : voulu, pas encore conçu. Il s'appuie sur le détail que l'IA rédige déjà pour la fiche (étapes, repères d'ingrédients, « Dans la semaine »).
- Hors périmètre : comptes multiples (pour l'instant), commande au drive, déjeuners, week-ends, desserts, nutriments.

## Brand Commitments

- Nom : « Family Meals Helper ».
- Textes de l'interface, de la fiche et des docs en français ; l'interface vouvoie l'utilisateur.
- La fiche suit le modèle des fiches cuisine-addict (A4 portrait, étapes numérotées avec cases à cocher, quantités au moment de l'usage).

## Evidence on Hand

- Menu et détail d'exemple de la version d'essai : `apps/desktop/src/platform/fixtures/`.
- Aucun témoignage, aucun utilisateur externe, aucune mesure d'usage : ne pas en inventer.

## Product Principles

1. **Le code tranche ce qu'il peut vérifier.** L'interface montre les constats tels quels, sans les adoucir ni les cacher.
2. **Utilisable tel quel.** La liste va au drive et la fiche en cuisine sans retouche ; tout ce qui oblige à recopier ou corriger est un défaut.
3. **Chaque appel à Claude se voit.** L'utilisateur sait quand un appel payé part, combien il y en a eu, et ce qu'il abandonne s'il revient en arrière.
4. **Le téléphone d'abord.** Chaque écran se conçoit pour le téléphone, puis s'élargit pour l'ordinateur ; en cuisine, il se lit de loin et se manipule sans précision.
5. **Le foyer est un réglage, pas un décor.** L'interface reste juste pour un autre foyer que celui d'aujourd'hui.
6. **L'envie de l'utilisateur prime sur les règles souples** ; les règles bloquantes s'appliquent toujours.

## Accessibility & Inclusion

Viser WCAG 2.2 AA : contraste, focus visible, navigation complète au clavier sur ordinateur, cibles tactiles suffisantes sur téléphone.
