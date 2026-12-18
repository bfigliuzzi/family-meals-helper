---
version: 1
slug: "src-screens-newsessionscreen-tsx"
primary_target: "src/screens/NewSessionScreen.tsx"
related_targets: []
---

# Composer (Nouvelle session)

Mode : Operate. Écran de travail mobile d'abord, ordinateur ensuite.

Tâche : écrire l'envie, lire le menu courant vérifié (plats, jours, conservation, constats, durée, coût), demander une modification à la fois, épingler, valider. Les appels à Claude durent plusieurs minutes et sont payés : l'état « vérification en cours » et le nombre d'essais restent visibles. Ce qui déplaît dans l'ancienne interface : générique, trop dense, désagréable, parcours composer → valider → courses → fiche peu clair.

Croquis choisi : `.impeccable/mocks/decision/model-pick.html` (390 × 844).

## Direction contract

THESIS : la semaine se lit d'un coup d'œil, comme le menu affiché à la grille de l'école : cinq soirs, cinq couleurs. Refuse l'écran de chat générique avec une carte de menu à côté.

OWN-WORLD : papier blanc, encre presque noire #1A1A1A, une couleur franche par soir (lundi rouge #E8443A, mardi orange #F29A1F, mercredi vert #3FA34D, jeudi bleu #2E6FD8, vendredi violet #7B4FC9), sans arrondie grasse (Nunito 700/800), cadres noirs de 2 px, pastilles de lettre (a)…(e). La couleur est le seul jeu ; la typographie reste adulte.

STORY : l'utilisateur voit sa semaine, comprend ce que le code a vérifié et ce qui coince (constats), demande une modification, voit la ligne qui a changé, puis valide.

FIRST VIEWPORT : en haut, titre et réglages en boutons (jour de session, dîners, budget, saison) ; au centre, la grille de la semaine : une ligne par dîner, bande colorée LUN…VEN à gauche, nom du plat, conservation, épingle ; dessous, durée et coût contre leur limite, puis les constats ; en bas, fixés, le champ de modification et « Valider ce menu » ; barre d'onglets en bas sur téléphone, rail à gauche sur ordinateur.

FORM : choix IMPECCABLE’S PICK, rang 1 de ma liste. seed:d857a1dd5e7e3dff. Signature : la bande de jour colorée qui ouvre chaque ligne, reprise sur tous les écrans (courses, fiche, cuisine).

FINISH : unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
