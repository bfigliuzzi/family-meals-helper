---
name: Family Meals Helper
description: Le menu de la semaine affiché comme à la grille de l'école, sept jours, sept couleurs.
colors:
  ink: "#1A1A1A"
  muted: "#595954"
  placeholder: "#74746F"
  paper: "#FFFFFF"
  soft-line: "#D9D9D4"
  wash: "#F4F4F2"
  day-mon: "#D93A30"
  day-tue: "#F29A1F"
  day-wed: "#2B8039"
  day-thu: "#2E6FD8"
  day-fri: "#7B4FC9"
  day-sat: "#0F7480"
  day-sun: "#A8327A"
  error: "#B42318"
  error-deep: "#961C13"
  error-wash: "#FDECEA"
  warning-text: "#7A4300"
  warning-line: "#B87413"
  warning-wash: "#FFF6E5"
  amber-pin: "#FFD88F"
  amber-soft: "#FFEBC7"
typography:
  page-title:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "1.625rem"
    fontWeight: 800
    lineHeight: 1.2
  section-title:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 800
    lineHeight: 1.25
  dish-title:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 800
    lineHeight: 1.3
  body:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.55
    fontFeature: "tnum"
  label:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 800
  day-band:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 900
    letterSpacing: "0.02em"
  speaker:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 900
    letterSpacing: "0.04em"
rounded:
  xs: "4px"
  sm: "6px"
  md: "10px"
  frame: "12px"
  pill: "999px"
spacing:
  "4": "4px"
  "6": "6px"
  "8": "8px"
  "10": "10px"
  "12": "12px"
  "16": "16px"
  "24": "24px"
  "32": "32px"
  "40": "40px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
  button-default:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
  button-send:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    size: "46px"
  button-tertiary:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    padding: "0 8px 0 4px"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  chip-setting:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    height: "32px"
    padding: "0 10px"
  chip-setting-invalid:
    backgroundColor: "{colors.error-wash}"
    textColor: "{colors.error-deep}"
  settings-box:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.frame}"
    padding: "8px 10px"
  dock-summary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.frame}"
    padding: "10px 12px"
  entry:
    backgroundColor: "{colors.paper}"
    rounded: "0"
    padding: "16px 0 0"
  week-grid:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.frame}"
  day-band-mon:
    backgroundColor: "{colors.day-mon}"
    textColor: "{colors.paper}"
    typography: "{typography.day-band}"
    width: "64px"
  day-band-tue:
    backgroundColor: "{colors.day-tue}"
    textColor: "{colors.ink}"
    typography: "{typography.day-band}"
    width: "64px"
  day-band-wed:
    backgroundColor: "{colors.day-wed}"
    textColor: "{colors.paper}"
    typography: "{typography.day-band}"
    width: "64px"
  day-band-thu:
    backgroundColor: "{colors.day-thu}"
    textColor: "{colors.paper}"
    typography: "{typography.day-band}"
    width: "64px"
  day-band-fri:
    backgroundColor: "{colors.day-fri}"
    textColor: "{colors.paper}"
    typography: "{typography.day-band}"
    width: "64px"
  dish-mark:
    rounded: "{rounded.pill}"
    size: "26px"
  pin-toggle:
    textColor: "{colors.placeholder}"
    rounded: "{rounded.pill}"
    height: "44px"
  pin-toggle-pinned:
    backgroundColor: "{colors.amber-pin}"
    textColor: "{colors.ink}"
  week-row-pinned:
    backgroundColor: "{colors.warning-wash}"
    textColor: "{colors.ink}"
  finding-error:
    backgroundColor: "{colors.error-wash}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 10px"
  finding-warning:
    backgroundColor: "{colors.warning-wash}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 10px"
  nav-item:
    textColor: "{colors.muted}"
    height: "48px"
  nav-item-active-rail:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
---

# Design System: Family Meals Helper

## Overview

**Creative North Star: "Le menu de cantine"**

La semaine se lit d'un coup d'œil, comme le menu affiché à la grille de l'école : du papier blanc, une encre presque noire, et une couleur franche par jour. Chaque repas est une ligne ouverte par une bande colorée qui porte l'abréviation du jour (LUN, MAR, MER, JEU, VEN, SAM, DIM) et, pour un repas du menu, « déj. » ou « dîner ». Cette bande est la signature du système : elle revient partout où un plat apparaît (composer, courses, historique, menu validé).

La couleur est le seul jeu. Tout le reste est sobre et adulte : une sans arrondie grasse (Nunito 800 pour les titres et les libellés), des cadres d'encre de 2 px, aucun dégradé, presque aucune ombre. L'écran reste aéré sur téléphone, avec une seule action principale par vue, remplie d'encre.

Le monde est clair uniquement. Les contrastes sont choisis pour le niveau AA, y compris le texte posé sur chaque bande de jour.

**Key Characteristics:**

- Papier blanc, encre #1A1A1A, sept couleurs de jour franches réservées aux jours.
- Cadres d'encre de 2 px pour les grilles, champs, jauges et boutons secondaires.
- Nunito variable, servie depuis l'app, poids 500 à 900.
- Une seule action principale par vue, en bouton rempli d'encre.
- Plat, sans ombre, sauf la barre d'action fixée au-dessus du contenu.
- Un seul cadre par contenu : la grille de la semaine est le cadre, rien ne l'encadre une seconde fois.
- Un seul mouvement dessiné : le chevron du détail d'un plat qui pivote.

## Colors

Une encre et un papier neutres, sept couleurs de jour saturées, et deux couleurs d'état (rouge foncé, ambre) qui ne se confondent jamais avec un jour.

### Primary

- **Encre de cantine** (ink) : texte, cadres de 2 px, bouton principal rempli, onglet actif, remplissage des jauges. C'est aussi la couleur primaire du thème Mantine (tuple `ink`, nuance 8).

### Secondary

- **Rouge lundi** (day-mon) : bande et pastilles du lundi, texte blanc.
- **Orange mardi** (day-tue) : bande et pastilles du mardi, texte encre (le blanc ne passe pas AA sur cet orange). Sert aussi au surlignage de la sélection de texte.
- **Vert mercredi** (day-wed) : bande et pastilles du mercredi, texte blanc.
- **Bleu jeudi** (day-thu) : bande et pastilles du jeudi, texte blanc. Sert aussi à l'anneau de focus clavier (3 px).
- **Violet vendredi** (day-fri) : bande et pastilles du vendredi, texte blanc.

### Tertiary

- **Rouge constat** (error) : erreurs, jauge dépassée, cadre et pastille des constats bloquants. Plus sombre que le rouge lundi, exprès. Fond associé : error-wash ; texte sur fond clair : error-deep.
- **Ambre avertissement** (warning-text sur warning-wash, cadre warning-line) : avertissements, échecs qui ne sont pas techniques (alerte ambre du thème) et attentes (vérification en cours, confirmation de « Recommencer »). Le fond warning-wash teinte aussi la ligne d'un plat épinglé.
- **Ambre épingle** (amber-pin) : pilule de l'épingle quand le plat est épinglé, et pastille « avertissement ». **Ambre doux** (amber-soft) : badge « Version d'essai ».

### Neutral

- **Papier** (paper) : fond unique de l'app, des grilles et des barres fixes.
- **Gris d'encre** (muted) : texte secondaire, onglets inactifs, aides, chevron du détail. C'est aussi le gris `dimmed` de Mantine, repris sous le schéma clair : il n'existe pas de gris plus pâle pour du texte. Passe 4,5:1 sur papier.
- **Gris de saisie** (placeholder) : texte indicatif des champs (aussi repris dans Mantine), épingle au repos.
- **Filet doux** (soft-line) : séparateurs internes (lignes de la liste de courses, échanges, ouverture de l'éditeur de réglages), cadre de champ désactivé, survol de l'épingle.
- **Lavis** (wash) : fond des lignes cochées, survol du rail, pistes de jauge, lignes fantômes du menu vide.

### Named Rules

**La règle des sept jours.** Une couleur de jour désigne un jour, rien d'autre : jamais un bouton, un état ou une décoration. Seules exceptions établies : le bleu jeudi pour l'anneau de focus et l'orange mardi pour la sélection de texte. Une bande porte toujours son nom de jour, pour ne pas reposer sur la couleur seule.

**La règle du rouge plus sombre.** Une erreur s'écrit en rouge constat (#B42318), jamais en rouge lundi, pour qu'un constat ne se lise pas comme « lundi ».

**La règle du gris unique.** Tout texte secondaire est en gris d'encre (#595954), y compris ce que Mantine appelle `dimmed`. Un gris plus clair ne sert qu'à l'indicatif des champs et à l'épingle au repos.

## Typography

**Display Font:** Nunito (variable 200–1000, avec system-ui, sans-serif)
**Body Font:** Nunito (même famille)

**Character:** Une seule sans arrondie, grasse dans les titres et libellés, moyenne dans le texte. Elle donne la chaleur du menu d'école sans devenir enfantine. Les chiffres sont tabulaires partout (durées, coûts, jauges).

### Hierarchy

- **Page title** (800, 1.625rem, 1.2) : titre d'écran (Composer, Courses, Historique, Réglages).
- **Section title** (800, 1.25rem, 1.25) : sections (Menu courant, Échanges, rubriques de réglages).
- **Dish title** (800, 1.0625rem, 1.3) : nom du plat dans une ligne de la semaine.
- **Body** (500, 1rem) : texte courant, chiffres tabulaires ; aides limitées à 68ch.
- **Label** (800, 14px) : libellés de champs, puces de réglages, boutons (Mantine en 800), liens d'action.
- **Day band** (900, 19px, 0.02em ; 17px sous 560 px, 14px en variante serrée) : abréviation du jour dans la bande.
- **Speaker** (900, 12px, 0.04em, majuscules) : nom de qui parle dans la liste des échanges (« Vous », « Claude »). C'est une attribution de message, pas un surtitre.

### Named Rules

**La règle de l'encre grasse.** Les titres et libellés sont en 800, le texte en 500. Pas de titre léger, pas de contraste par la taille seule.

**La règle de la police maison.** Nunito est servie depuis l'app ; aucune police extérieure ni police système en titre (la CSP refuse tout chargement extérieur).

## Layout

Mobile d'abord. Une colonne sur téléphone, avec une barre d'onglets fixée en bas (64 px plus la zone sûre, quatre onglets égaux). À partir de 900 px, la barre devient un rail gauche de 220 px, filet d'encre de 2 px à droite, nom de l'app en tête.

Le contenu tient dans une page de 1180 px au plus, avec 20/16 px de marge sur téléphone et 32/40 px sur ordinateur. À partir de 1100 px, les écrans de travail passent en deux colonnes : le menu à gauche (7 fr) et la conversation ou le récapitulatif à droite (5 fr ou 4 fr), collants à 24 px du haut.

Sur Composer, dès qu'un menu existe, la barre d'action (champ de modification, bouton d'envoi carré, « Valider ce menu » en pleine largeur) est fixée au-dessus de la barre d'onglets sous 1100 px, filet d'encre de 2 px en haut, 60 % de la hauteur au plus. La page réserve sous la grille la hauteur mesurée de la barre. Au-delà de 1100 px, la barre ouvre la colonne de droite collante, suivie d'un récapitulatif encadré (durée, coût, constats), puis des échanges.

Le rythme s'appuie sur des pas de 4 à 40 px (4, 6, 8, 10, 12, 16, 24, 32, 40). Les cibles tactiles font au moins 44 px (épingle, onglets à 48 px).

## Elevation & Depth

Le système est plat. La profondeur vient des cadres d'encre de 2 px, des filets de tête et des fonds ambre ou lavis, pas des ombres.

### Shadow Vocabulary

- **Barre fixée** (`box-shadow: 0 -6px 16px rgb(26 26 26 / 0.08)`) : seulement sur la barre d'action fixée en bas de Composer, qui passe au-dessus de la grille.
- **Message flottant** (ombre `sm` de Mantine) : le message « Réglages enregistrés ».

### Named Rules

**La règle du cadre plutôt que l'ombre.** Une surface se détache par un cadre d'encre de 2 px. Une ombre n'apparaît que sous un élément qui flotte réellement au-dessus du contenu.

**La règle du cadre unique.** Un contenu n'a qu'un cadre. Une entrée d'historique, le rappel du menu sur Courses et le panneau du menu validé n'ont pas de boîte : un filet d'encre de 2 px en haut, le titre dessous, et la grille de la semaine fait office de cadre.

## Shapes

Des coins doucement arrondis, jamais vifs ni très ronds : 10 px pour les champs, boutons et constats, 12 px pour les cadres qui contiennent (grille de la semaine, jauges, boîte de réglages, récapitulatif de la barre d'action, attente). Seule exception, voulue : une entrée ouverte par un filet de tête n'a pas de coin (0), puisqu'elle n'a pas de boîte. Les puces, l'épingle et les badges sont en pilule ; la pastille de plat est un rond. Les traits sont de 2 px en encre pour ce qui structure, 1,5 px en filet doux pour ce qui sépare à l'intérieur.

## Components

### Buttons

- **Shape:** coins de 10 px, libellé en 800.
- **Primary:** fond encre, texte papier. Un seul par vue : « Valider ce menu » en pleine largeur dans la barre d'action, « Voir la liste de courses » en grande taille sur le menu validé, « Enregistrer ».
- **Default:** fond papier, cadre d'encre de 2 px, pour les actions secondaires (« Recommencer », « Ouvrir la fiche », « Exporter dans Téléchargements »). Le bouton d'envoi d'une modification en est un carré de 46 px, avec une flèche en SVG et un nom pour les lecteurs d'écran.
- **Tertiary:** bouton discret de Mantine, sans cadre ni fond, texte souligné (décalage 3 px), marge gauche réduite à 4 px. Pour les actions qui quittent la vue (« Commencer une nouvelle session », « Revenir au menu »).
- **Focus:** anneau bleu jeudi de 3 px, décalé de 2 px.

### Chips

- **Boîte de réglages:** un résumé repliable (cadre d'encre de 2 px, coins de 12 px, 52 px de haut au moins) qui aligne les puces et, à droite, le lien souligné « Modifier ». L'ouvrir déplie l'éditeur sous un filet doux de 1,5 px et masque le lien.
- **Puce de réglage:** pilule de 32 px, cadre d'encre de 2 px, libellé 800 à 14 px (premier jour, repas, budget). La saison est une puce discrète, sans cadre, en gris d'encre.
- **Invalide:** cadre rouge constat, fond error-wash, texte error-deep.
- **Ingrédient:** pilule de 28 px, filet doux de 1,5 px, texte 600 ; au survol le cadre passe à l'encre sur fond lavis.

### Cards / Containers

- **Corner Style:** 12 px.
- **Background:** papier.
- **Shadow Strategy:** aucune (voir Elevation & Depth).
- **Border:** encre de 2 px pour les jauges, la boîte de réglages, le récapitulatif de la barre d'action et l'attente. Une entrée d'historique, le rappel du menu sur Courses et le menu validé n'ont qu'un filet d'encre de 2 px en haut, coins à 0, 16 px d'air dessous (voir la règle du cadre unique).
- **Internal Padding:** 10–14 px.
- **Récapitulatif de la barre d'action (≥ 1100 px):** cadre d'encre de 2 px, coins de 12 px, texte à 14 px, valeurs en 900 : durée sur la limite, coût et budget, nombre de constats.

### Inputs / Fields

- **Style:** cadre d'encre de 2 px, coins de 10 px, texte 600, indicatif en gris de saisie 500. Libellé en 800 au-dessus, à 4 px.
- **Focus:** anneau bleu jeudi de 3 px.
- **Disabled:** cadre en filet doux.
- **Tableau de saisie (équipement):** en-têtes courts à 12 px en 800, alignés en bas ; cellules resserrées à 6 px pour que le compteur tienne sur téléphone.

### Alertes

- **Erreur technique:** alerte rouge constat, fond clair, cadre de 2 px de la couleur du texte.
- **Échec de l'utilisateur ou avertissement:** même forme en ambre du thème (Claude n'a pas pu composer, prix en cours de lecture, menu trop long).

### Navigation

- **Téléphone:** barre du bas, filet d'encre de 2 px en haut, libellés 700 à 14 px en gris d'encre. L'onglet actif passe à l'encre en 900 et porte une barre d'encre de 4 px collée au filet.
- **Ordinateur (≥ 900 px):** rail de 220 px. L'onglet actif est une pastille d'encre pleine (coins de 10 px, texte papier) ; le survol pose un fond lavis.

### Grille de la semaine (signature)

Un cadre d'encre de 2 px aux coins de 12 px ; une ligne par repas, séparée par un filet d'encre de 2 px. Chaque ligne s'ouvre sur la bande du jour (64 px, 56 px sous 560 px, 76 px dès 900 px), séparée du contenu par un filet d'encre. Dans le contenu : la pastille du plat et le nom en titre de plat, puis la ligne de conservation (repas · se garde N j au frigo · à congeler), en 700 à 14 px. Cette ligne est le résumé d'un détail repliable natif : un chevron en SVG, gris d'encre, pivote de 90° à l'ouverture (160 ms, `cubic-bezier(0.16, 1, 0.3, 1)`). Le détail ouvert montre la consigne de décongélation, les appareils et les ingrédients en pilules. À droite, l'épingle. Une ligne épinglée prend le fond warning-wash. La **variante serrée** (bande de 52 px, ligne de 40 px, abréviation à 14 px) sert à l'historique, au menu validé et au rappel sur l'écran Courses.

### Grille des repas

Dans le bloc des réglages de Composer : une ligne par jour de la période, à partir du premier jour, ouverte par la bande du jour, puis deux cases « Déjeuner » et « Dîner ». Sous un repas minute, une petite case « Express », dont les deux limites sont rappelées sous la grille. Même cadre d'encre que la grille de la semaine. Le déjeuner du premier jour se coche comme les autres, mais seulement en minute : « Batch cook » y est désactivé. Les cases vides sont désactivées quand 10 repas sont cochés. Sur les lignes de la semaine (menu, Historique, Courses), un plat servi à deux repas garde une seule ligne, avec les deux bandes de ses repas l'une sous l'autre.

### Pastille de plat

Un rond de 26 px cerclé d'encre, aux couleurs du jour, qui porte la lettre du plat (a…j) en 900. Elle repère le même plat d'un écran à l'autre.

### Épingle

Une vraie case à cocher dessinée en épingle (SVG de 20 px), cible de 44 px. Au repos : icône en trait, gris de saisie, sans cadre ni mot ; au survol, encre et filet doux. Épinglée : pilule ambre épingle, cadre d'encre de 2 px, icône pleine, mot « Épinglé » en 900 à 13 px, et toute la ligne teintée warning-wash. Le mot et la teinte n'apparaissent que sur un plat épinglé.

### Jauges et constats

- **Jauge:** cadre d'encre de 2 px aux coins de 12 px ; piste lavis cerclée d'encre de 1,5 px, remplissage encre, rouge constat si la limite est dépassée. Deux colonnes dès 560 px.
- **Constat:** bloc aux coins de 10 px, cadre de 2 px et fond d'état (erreur : rouge constat sur error-wash ; avertissement : warning-line sur warning-wash), avec une pastille de niveau en 900 à 11 px.

### Liste de courses

Une liste ouverte par un filet d'encre de 2 px ; chaque ligne est une case à cocher en 700, séparée par un filet doux de 1,5 px. Une ligne cochée prend le fond lavis.

## Do's and Don'ts

### Do:

- **Do** ouvrir chaque plat par sa bande de jour (couleur et texte de `DAY_COLORS`, abréviation visible, nom complet pour les lecteurs d'écran), sur tout écran qui liste des plats.
- **Do** cadrer les surfaces avec un trait d'encre de 2 px (#1A1A1A) plutôt qu'avec une ombre.
- **Do** garder une seule action principale par vue, remplie d'encre ; les autres sont en cadre, soulignées ou discrètes.
- **Do** écrire les erreurs en rouge constat (#B42318) et les avertissements en ambre (#7A4300 sur #FFF6E5).
- **Do** vérifier le contraste AA de tout texte posé sur une couleur de jour ; le mardi prend un texte encre.
- **Do** garder des cibles tactiles d'au moins 44 px et l'anneau de focus bleu de 3 px.
- **Do** ouvrir une entrée qui contient une grille par un filet d'encre de 2 px en haut, sans boîte autour.
- **Do** écrire tout texte secondaire en gris d'encre (#595954).
- **Do** réserver le mouvement au chevron du détail (160 ms) et le couper sous `prefers-reduced-motion`.

### Don't:

- **Don't** utiliser une couleur de jour pour un bouton, un état ou une décoration.
- **Don't** utiliser le rouge lundi (#D93A30) pour une erreur.
- **Don't** charger une police extérieure ni écrire un titre en police système.
- **Don't** ajouter de thème sombre, de dégradé ou d'ombre portée décorative.
- **Don't** poser un cadre autour d'une grille de la semaine déjà encadrée.
- **Don't** poser un surtitre en petites capitales au-dessus d'un titre ; les petites capitales sont réservées au nom de qui parle, aux pastilles de niveau et aux badges d'état.
