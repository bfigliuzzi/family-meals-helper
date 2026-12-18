# Durées de conservation au frigo selon des sources officielles françaises et européennes

> **Rôle** : contrôle des durées de `packages/core/src/rules/conservation-table.ts` (`FRIDGE_DAYS_BY_CATEGORY`, `KEEPING_BY_NAME`), qui reprennent `docs/research/cuisine-addict-regles.md` (un blog). Ce fichier réunit ce que disent les autorités sanitaires françaises et européennes (pas d'USDA, pas de FoodKeeper) sur les restes et les plats cuisinés maison, et la règle de refroidissement.
> **Règle de lecture** : quand une source officielle et cuisine-addict donnent des durées différentes, l'officielle l'emporte. Une durée absente de ce fichier n'existe pas dans les sources officielles lues : on ne la déduit pas, on la signale comme « sans valeur officielle ».

Extraction faite le 2026-12-18. Chaque citation a été lue sur la page ou dans le PDF indiqué. Deux modes de lecture, à connaître pour juger la fiabilité :

- **PDF téléchargés et convertis en texte** (citation exacte, page vérifiée) : GBPH consommateurs du ministère de l'Agriculture, fiche ANSES « Hygiène domestique » (février 2013), arrêté du 21 décembre 2009 (JORF), rapport safefood (2004), FAQ du BfR (juillet 2025) et avis du BfR sur *Bacillus cereus* (2020).
- **Pages web lues par l'outil WebFetch**, qui renvoie les phrases entre guillemets : ministère de l'Agriculture (page « Cuisiner fait-maison »), Santé publique France (sante.fr), NHS, Food Standards Scotland. Les guillemets sont ceux de l'outil.

Pages non lues (donc non utilisées comme source) : les avis et fiches ANSES hébergés sur `anses.fr` (bloqués par un contrôle anti-robot CrowdSec), la page de l'AFSCA « Conserver les aliments au frigo » (captcha, non contourné), `food.gov.uk` (pages déplacées vers `gov.uk`, la page de détail n'a pas pu être lue), `safefood.net` (HTTP 403 sauf le PDF de 2004), `legifrance.gouv.fr` (HTTP 403, remplacé par la copie du JORF sur calvados.gouv.fr), EFSA, DGCCRF et INRAE (aucune page sur la durée des restes trouvée). Les chiffres vus seulement dans un résumé de moteur de recherche (ANSES « potages et purées 48 h », AFSCA « légumes 3 à 4 jours, poisson 2 jours, viande cuite 2 à 3 jours, pâtes et riz 24 h », FSA « riz 24 h ») ne sont **pas** repris comme valeurs.

## 1. Règle générale pour les restes et plats cuisinés maison

| Source | Durée | Citation | URL |
|---|---|---|---|
| Ministère de l'Agriculture, « Cuisiner fait-maison : comment éviter les intoxications alimentaires » | **48 h maximum** | « Conserver au réfrigérateur et consommer le plus rapidement possible (maximum 48 heures) » | https://agriculture.gouv.fr/cuisiner-fait-maison-comment-eviter-les-intoxications-alimentaires |
| Ministère de l'Agriculture, GBPH consommateurs, fiche 10, p. 37, « Les plats chauds » | **2 ou 3 jours** | « Ceux-ci sont à consommer dans les 2 ou 3 jours qui suivent, sous réserve que les conditions d'hygiène aient été respectées lors de la préparation et qu'ils soient protégés et conservés rapidement à une température ne dépassant pas +4°C. » | https://agriculture.gouv.fr/sites/default/files/gbph-conso-26082014_1_0.pdf |
| ANSES, fiche « Hygiène domestique », février 2013, p. 3 | **moins de 3 jours** (repère, pas une règle) | « …ainsi que les plats préparés à domicile, ne doivent pas être conservés trop longtemps. Il convient de demander conseil aux commerçants, une durée inférieure à 3 jours est fréquemment recommandée. » | https://draaf.auvergne-rhone-alpes.agriculture.gouv.fr/IMG/pdf/ANSES_Fiche_hygiene_cle8211de-1.pdf (copie DRAAF du PDF ANSES) |
| ANSES, page « Conseils d'hygiène dans la cuisine : dix gestes simples pour prévenir les risques microbiologiques » (texte collé par l'utilisateur le 2026-12-18, `anses.fr` étant illisible par l'outil) | **moins de 3 jours** | « pour la conservation des produits traiteurs, plats cuisinés, pâtisseries à base de crème, ou aliments « très périssables » non préemballés, sur lesquels ne figure pas de date limite de consommation, une durée inférieure à 3 jours est fréquemment recommandée. » Même page : « ne pas conserver les aliments plus de 2 heures à température ambiante avant réfrigération » ; « maintenir la température à 4°C dans la zone la plus froide du réfrigérateur » ; repas des nourrissons : « ne pas les conserver plus de 48 heures à 4°C ». | anses.fr (URL non relevée) |
| Santé publique France / Manger Bouger (sante.fr, 21/04/2022) | **3 jours** | « le plus rapidement possible (dans les 3 jours) » | https://www.sante.fr/petit-guide-de-la-conservation-des-aliments-et-regles-dhygiene |
| BfR (Allemagne), FAQ « Vorkochen für mehrere Tage », 08/07/2025, p. 3-4 | **2 à 3 jours** | « Zur Haltbarkeit der vorbereiteten Mahlzeiten lassen sich keine pauschalen Angaben machen. […] ist es ratsam, erhitzte Mahlzeiten innerhalb von 2-3 Tagen zu verbrauchen oder einzufrieren. Mahlzeiten mit rohen Komponenten sollten spätestens einen Tag nach der Zubereitung verbraucht werden. » | https://www.bfr.bund.de/assets/01_Ver%C3%B6ffentlichungen/FAQ_deutsch/faq-vorkochen-fuer-mehrere-tage.pdf |
| BfR, avis 048/2020 sur *Bacillus cereus*, p. 4 | **2 à 3 jours** | « Reste gegarter Speisen im Kühlschrank aufbewahren und innerhalb von zwei bis drei Tagen verbrauchen » | https://www.bfr.bund.de/cm/343/bacillus-cereus-bakterien-in-lebensmitteln-koennen-magen-darm-erkrankungen-verursachen.pdf |
| safefood (Irlande), rapport « Issuing Temperature Guidance to Consumers », mai 2004, p. 11 | **3 jours** | « The maximum length of time that home-prepared food should be stored at refrigerated temperatures is 3 days. » et « Refrigerate leftovers and eat within three days. » Base : prédiction d'une hausse de 1 log de *Listeria monocytogenes* à 5 °C, 0,5 % de sel. | https://www.safefood.net/getmedia/38eb7981-237a-4919-9a18-9373013363fe/IssuingTemperatureGuidanceToConsumersOnTheCookingAndStorageOfFood.pdf |
| NHS (Royaume-Uni), « Storing and reheating food » | **2 jours** | « If you're keeping it in the fridge, use it within 2 days. » | https://www.nhs.uk/best-start-in-life/baby/weaning/safe-weaning/storing-and-reheating-food/ |
| Food Standards Scotland, « Chilling » | **2 jours** | « eat leftovers within 2 days » | https://www.foodstandards.gov.scot/consumer-advice/food-safety/food-safety-in-the-kitchen/chilling |

Lecture : les sources se placent entre **2 jours (NHS, FSS, ministère à 48 h) et 3 jours (ANSES « moins de 3 », SpF, safefood, BfR au plus)**. Aucune ne donne 4 jours ou plus pour un plat cuisiné maison. Le NHS parle de bébés, mais la phrase s'applique à des restes en général.

Les sources françaises ne donnent **pas** de durée par plat dans le texte lu (voir section 2). Le BfR le dit en toutes lettres : « keine pauschalen Angaben ».

## 2. Par catégorie

Aucune source officielle lue ne donne de durée au frigo pour de la viande cuite, de la volaille cuite, de la viande hachée cuite, du poisson cuit, des légumes cuits, du chou, des légumineuses, des pâtes, des soupes ou des pommes de terre cuites. Pour ces catégories, c'est la règle générale de la section 1 qui s'applique. Ce qui existe :

| Catégorie | Durée | Source | Citation | URL |
|---|---|---|---|---|
| Viande de porc, bœuf, volaille cuite | **sans valeur officielle** ; règle générale 2 à 3 jours | ministère (GBPH p. 56) | Seule mention : la charcuterie et les viandes **à la coupe achetées** : « les consommer dans les 72h ». Hors sujet pour un plat cuit maison. | GBPH (URL section 1) |
| Viande hachée (cuite) | **sans valeur officielle** | GBPH p. 56 | Viande hachée **crue** : « consommées 24h après l'achat et être cuites à cœur ». Rien sur la viande hachée cuite. | GBPH |
| Poisson cuit | **sans valeur officielle** pour du fait-maison | GBPH p. 38 | Aliments périssables achetés chez un artisan ou préparés par lui : « jeter les produits au-delà de 72h maximum. Pour les poissons, ce délai est ramené à 24h. » Valeur de commerçant, pas de cuisine maison. | GBPH |
| Œufs durs en coquille | **4 jours** | GBPH p. 54 | « Les œufs durs dans leurs coquilles peuvent se conserver 4 jours au réfrigérateur (T°<+4°C). » | GBPH |
| Œufs crus (mayonnaise, mousse au chocolat, tiramisu) | **le jour même, 24 h au plus** | GBPH p. 54 ; sante.fr | « consommées rapidement, au maximum dans la journée » ; sante.fr : « 24h maximum ». Jaunes crus : « 1 jour ». | GBPH ; sante.fr |
| Plats à la crème ou aux produits laitiers | **sans valeur officielle** | — | Aucune phrase sur un plat cuisiné à la crème. Règle générale. | — |
| Légumes cuits, chou | **sans valeur officielle** ; le chou n'est cité nulle part | — | Le ministère dit seulement « le riz ou les légumes après cuisson » à propos de *B. cereus* (consommer tout de suite ou refroidir vite), sans durée. | https://agriculture.gouv.fr/les-bacillus-cereus |
| Légumineuses cuites | **sans valeur officielle** | BfR p. 3 | Les légumineuses cuites sont citées seulement pour les ranger à part des crudités, sans durée. | BfR FAQ (URL section 1) |
| Riz cuit | **24 h** (NHS) ; ministère : « rapidement » ; BfR et ANSES : aucune durée | NHS | « Rice kept in the fridge should be eaten within 24 hours. » et « With rice, make sure it's cooled within 1 hour and then goes straight in the fridge or freezer. » | NHS (URL section 1) |
| Riz, pâtes : conduite à tenir | pas de durée | BfR, fiche sur les toxines bactériennes | « Reste von bereits zubereitetem Reis und Nudeln im Kühlschrank aufbewahren » (légende de photo) | https://www.bfr.bund.de/cm/350/verbrauchertipps-schutz-vor-lebensmittelbedingten-erkrankungen-durch-bakterielle-toxine.pdf |
| Pâtes cuites | **sans valeur officielle** | — | — | — |
| Soupes, potages, purées | **sans valeur officielle lue** | ANSES (fiche 2013, p. 3) | Seulement : « En règle générale tous les aliments réhydratés doivent être placés au réfrigérateur s'ils ne sont pas consommés immédiatement. » | fiche ANSES (URL section 1) |
| Pommes de terre cuites | **sans valeur officielle** | — | — | — |
| Plats chauds en général | **2 ou 3 jours** | GBPH p. 37 | voir section 1 | GBPH |

Le NHS est la seule source officielle lue qui chiffre le riz cuit (24 h). La page du ministère sur *Bacillus cereus* cite le riz et les légumes cuits sans durée : « préférable de consommer immédiatement le riz ou les légumes après cuisson ou de les refroidir rapidement ».

## 3. Refroidissement

| Source | Règle | Citation | URL |
|---|---|---|---|
| ANSES, fiche Hygiène domestique 2013, p. 4 | 2 h maximum avant le frigo ; ne jamais laisser une nuit ; fractionner les grosses quantités | « Il ne faut en aucun cas conserver une nuit entière à température ambiante, un plat que l'on vient de préparer, sous prétexte d'attendre son refroidissement avant réfrigération. Ceci est vrai même lorsque les plats ont subi une longue cuisson ; ils peuvent contenir des spores (Clostridium perfringens, Bacillus cereus) résistantes à la chaleur. Il est recommandé de ne pas dépasser 2 heures d'attente avant réfrigération et, si la quantité d'aliment préparée est grande, il faut la répartir en portions plus petites pour que le refroidissement soit plus rapide. » | fiche ANSES (URL section 1) |
| Ministère, GBPH consommateurs, p. 37-38 | Barquette hermétique, refroidir au frais, 2 h au plus à température ambiante | « Laisser ensuite refroidir le produit dans un endroit frais ou à défaut à température ambiante pas plus de 2 heures avant de le placer au réfrigérateur. » | GBPH |
| Ministère, GBPH, p. 38 | **Pas de conservation dans le plat de service** (donc pas dans la cocotte) | « Rappelons qu'il n'est pas conseillé de conserver les restes dans le plat de service ni dans une boite de conserve. » | GBPH |
| Ministère, GBPH, p. 45 | Portions adaptées, réparties à chaud dans des récipients résistants à la chaleur et hermétiques ; 2 h | « Les restes de préparations alimentaires doivent être refroidis au maximum 2 heures à température ambiante avant d'être introduits dans le réfrigérateur ou le congélateur. » | GBPH |
| Ministère, page « Cuisiner fait-maison » | 2 h ; petites quantités peu épaisses | « Ne pas laisser refroidir plus de 2h à température ambiante les restes de plats chauds. » ; « répartir en petites quantités peu épaisses le plat à refroidir » | URL section 1 |
| Santé publique France (sante.fr) | 2 h ; petites portions peu épaisses ; frigo 4 °C maximum | « 2h à température ambiante » ; « à 4°C maximum » | sante.fr (URL section 1) |
| Ministère, GBPH, p. 38 et 45 | Réchauffer à 63 °C à cœur, une seule fois si possible | « bien réchauffer à 63°C à cœur les produits » ; « Attention : le réchauffage ne permet pas de détruire les éventuelles toxines produites par certains micro-organismes. » | GBPH |
| BfR, avis *B. cereus* 2020, p. 3 | Refroidir vite à 7 °C ou moins, en plusieurs plats peu profonds | « zubereitete, erhitzte Speisen schnell auf ≤ 7 °C abkühlen (größere Speisemengen dafür in mehrere flache Schalen füllen) » ; réchauffer « mindestens 70 °C für zwei Minuten an allen Stellen » | BfR (URL section 1) |
| safefood, 2004, §2.3.2 | 2 h ; plat peu profond ; **pas de plat chaud au frigo** ; riz vite refroidi | « cool it as quickly as possible (within two hours), cover it and put it in the fridge » ; « Dividing food into smaller portions and putting it in a shallow dish can help to make it cool more quickly. » ; « Hot food should not be placed in a refrigerator until it has cooled. » | safefood (URL section 1) |
| NHS | 1 à 2 h ; riz 1 h ; sous l'eau froide en remuant | « cool the food down (ideally within 1 to 2 hours) and then freeze or refrigerate » ; « put it in an airtight container and run cold water over it » | NHS (URL section 1) |
| Food Standards Scotland | pas plus de 1 à 2 h à température ambiante | « Do not let it sit at room temperature for longer than 1-2 hours » | FSS (URL section 1) |

**Température du frigo** : 4 °C au plus dans les sources françaises (ANSES « entre 0 et +4°C », ministère « entre 0 et 4°C au point le plus froid », SpF « 4°C maximum »). 5 °C dans les sources britanniques, irlandaises et allemandes (FSS 0-5 °C, safefood 5 °C ou moins, BfR « maximal 7 °C, besser 5 °C »). Le BfR et safefood fondent leurs 2 à 3 jours sur un frigo à 5 °C : à 4 °C, la marge est un peu plus large, mais aucune source ne l'utilise pour allonger la durée.

**Restauration collective (arrêté du 21 décembre 2009, annexe IV, JORF du 31 décembre 2009, texte 241)**. Source : https://www.calvados.gouv.fr/sites/default/files/contenu/telechargement/6526/82018/file/Arrete_21dec2009.pdf (copie du JORF).

- Point 1 : « Le refroidissement rapide des préparations culinaires est opéré de telle manière que leur température à cœur ne demeure pas à des valeurs comprises entre + 63 °C et + 10 °C pendant plus de deux heures, sauf si une analyse des dangers validée a prouvé qu'un refroidissement moins rapide reste suffisant […]. Après refroidissement, ces produits […] sont conservées dans une enceinte dont la température est comprise entre 0 °C et + 3 °C. »
- Point 4 : « la durée de vie des préparations culinaires élaborées à l'avance réfrigérées ne peut excéder trois jours après celui de la fabrication, en l'absence d'études de durée de vie. »

Ces règles **ne s'appliquent pas à une cuisine familiale** : l'annexe IV vise les « établissements de restauration collective ». Elles servent de repère, avec trois réserves. Le seuil de 2 h porte sur la plage 63 → 10 °C à cœur (plus exigeant que « 2 h avant le frigo » des conseils aux particuliers), il suppose une cellule de refroidissement ou un bain d'eau glacée, et le frigo est à 0-3 °C. Le plafond de 3 jours est une valeur par défaut pour un exploitant sans étude de durée de vie, pas une durée garantie sûre : le conseil du même ministère aux particuliers est plus court (48 h, ou 2 à 3 jours).

## 4. Jour de cuisson : jour 0 ou jour 1 ?

- **Seule source qui tranche : l'arrêté du 21 décembre 2009** (restauration collective). « Trois jours **après celui de la fabrication** » : le jour de fabrication est le jour 0, la limite est J+3. Cuit le dimanche, un plat de restauration collective peut aller jusqu'au mercredi inclus, soit quatre jours calendaires en comptant le dimanche.
- **Pour le particulier, aucune source lue ne le précise.** ANSES (« inférieure à 3 jours »), ministère (« maximum 48 heures »), SpF (« dans les 3 jours »), BfR (« 2-3 Tagen »), safefood (« within three days »), NHS et FSS (« within 2 days ») ne disent pas à partir de quand on compte. Seules les limites en heures (48 h) se comptent de la fin de la cuisson ou de la mise au frigo, ce que les textes ne disent pas non plus.
- **Conséquence pour le code** : le jour de cuisson n'est pas un jour de conservation gratuit. Le choix le plus prudent est de compter la durée depuis la fin de la cuisson, avec le dimanche comme jour 0 (un plat à 2 jours cuit le dimanche à 18 h se mange au plus tard le mardi à 18 h) ; il reste à trancher dans la spec.

## Écarts avec cuisine-addict

Valeurs du code (`FRIDGE_DAYS_BY_CATEGORY`, `KEEPING_BY_NAME`) comparées aux sources officielles. Plafond officiel pour un plat cuit maison : **3 jours** (ANSES « moins de 3 », SpF, safefood, BfR), **2 jours** pour les plus strictes (ministère « maximum 48 heures », NHS, FSS).

| Catégorie ou nom (code) | Jours dans le code | Officiel | Écart |
|---|---|---|---|
| `fish`, `oily-fish`, `seafood` | 1 | pas de valeur maison ; 24 h seulement pour le poisson d'artisan (GBPH) | compatible |
| `egg` | 2 | œufs durs en coquille 4 j (GBPH) ; plat avec œufs cuits : règle générale ; préparations à l'œuf cru : le jour même | compatible pour des plats cuits ; vérifier que les préparations à l'œuf cru (mayonnaise, mousse) ne passent pas par cette durée |
| `dairy` | 2 | pas de valeur ; règle générale | compatible |
| `potato` | 2 | pas de valeur ; règle générale | compatible |
| `cheese` | 3 | pas de valeur ; règle générale | à la limite haute (3 j) |
| `red-meat`, `pork`, `cured-meat`, `poultry` | 3 | pas de valeur par viande ; plats chauds « 2 ou 3 jours » | **à la limite haute** ; 3 j dépasse le « maximum 48 heures » du ministère |
| `vegetable`, `fruit` | **4** | pas de valeur ; plafond général 3 j | **écart : 4 j dépasse tout ce que disent les sources officielles** (pour les légumes cuits ; pour la salade lavée ou le fruit cru la question ne se pose pas dans ces sources) |
| `pulse` | **5** | pas de valeur ; plafond général 3 j | **écart : 5 j** |
| `whole-starch`, `refined-starch` (riz, pâtes) | **5** | riz : 24 h (NHS) ; pâtes : pas de valeur ; plafond général 3 j | **écart majeur** : 5 j contre 1 à 3 j |
| `quinoa`, `boulgour` (`KEEPING_BY_NAME`) | **5** | pas de valeur ; même logique que le riz (spores) | **écart** : 5 j contre un plafond de 3 j |
| `champignon de Paris` | 1 | pas de valeur | prudent, sans source officielle |
| `tomate`, `concombre`, `laitue`, `mâche` | 2 | pas de valeur | compatible |
| `tomate concassée` | 3 | pas de valeur | à la limite haute |
| `mozzarella`, `ricotta`, `fromage de chèvre`, `feta` | 3 | pas de valeur | à la limite haute |
| `chou vert`, `chou rouge` | catégorie `vegetable` : **4** | aucune source ne cite le chou ni ne le traite à part | **écart** : c'est la valeur de `vegetable`, donc 4 j ; ni le chou ni le porc ne justifient 4 j |

Écarts majeurs :

1. **Aucune durée du code ne doit dépasser 3 jours** si l'on suit les autorités françaises et européennes. Quatre familles dépassent : légumes et fruits (4), légumineuses (5), féculents (5), quinoa et boulgour (5). Ces durées viennent de cuisine-addict (CA §3.2, §3.3), qui n'est pas une autorité sanitaire.
2. **Le riz** est la catégorie où la seule source qui chiffre est la plus stricte : 24 h au frigo et refroidissement en 1 h (NHS). Safefood et le BfR insistent sur un refroidissement rapide à cause de *Bacillus cereus*, sans durée. Le code donne 5 jours pour le riz, les pâtes et les céréales.
3. **Le porc à 3 jours** est dans l'intervalle « 2 ou 3 jours » (GBPH, BfR) mais au-dessus des 48 h du ministère et du NHS. Le chou n'ayant pas de valeur propre, un plat porc et chou prend la durée la plus courte de ses ingrédients (porc : 3, chou : 4), soit 3 jours : au plafond des sources, sans marge. Le prompt actuel accepte donc un plat qui n'a aucune marge de sécurité.
4. **Le refroidissement dans la cocotte** contredit le GBPH (p. 38) : « il n'est pas conseillé de conserver les restes dans le plat de service ». Une cocotte pleine garde le centre du plat chaud bien plus de 2 h ; l'ANSES demande de répartir en portions et de ne pas attendre. C'est une piste plausible pour un plat tourné au 2e jour (refroidi dans la cocotte, donc lentement), sans preuve : les sources ne relient pas ce cas à un symptôme précis.
5. **Le code ne distingue pas** « 2 j (ministère, NHS) » de « 3 j (ANSES, SpF, safefood) ». Trancher entre les deux est un choix de produit, pas une donnée : avec des enfants qui mangent ces plats, 48 h pour les plats sensibles (riz, féculents, poisson, œufs, crème) et 3 j pour le reste serait cohérent avec les sources.
6. **Règles de sécurité du code** : `SAFETY_RULES_FR` reprend bien 2 h et 4 °C. Elle ne demande pas de répartir le plat en portions peu épaisses ni de ne pas le garder dans le plat de cuisson (ANSES, GBPH, BfR, safefood le demandent).

## Limites de cette recherche

- Aucune page de durée par catégorie (viande cuite, légumes, légumineuses) n'a été trouvée chez l'ANSES, le ministère, SpF, la DGCCRF, l'INRAE ni l'EFSA. Si elles existent, elles n'étaient pas accessibles ou n'ont pas été indexées par la recherche utilisée.
- L'avis ANSES 2012-SA-0005 (restes « moins de 3 jours ») n'a pas pu être lu ; la phrase ANSES citée vient de la fiche « Hygiène domestique » de 2013.
- Les pages de l'AFSCA (Belgique) et de la FSA (`food.gov.uk`) n'ont pas pu être lues ; le NHS et Food Standards Scotland les remplacent pour le Royaume-Uni.
- Les durées officielles supposent des produits frais, une chaîne du froid respectée, une hygiène correcte à la préparation et un refroidissement dans les 2 h. Plusieurs sources demandent plus de prudence pour les jeunes enfants, les personnes âgées, les femmes enceintes (BfR : le meal-prep est « weniger gut geeignet » pour les personnes à défenses affaiblies).

## Compléments ANSES (textes collés par l'utilisateur le 2026-12-18)

`anses.fr` est illisible par l'outil ; ces pages ont été copiées par l'utilisateur. URL non relevées.

| Page ANSES | Ce qui concerne la conservation |
|---|---|
| « Comment bien conserver ses aliments et ne pas interrompre la chaîne du froid ? » | Frigo à « 4°C dans la zone la plus froide » ; « conserver les aliments sensibles comme les viandes, poissons et plats cuisinés dans la zone la plus froide » ; ne pas surcharger le frigo. Congélation : « la plupart des microorganismes survivent à la congélation. Il est donc préférable de congeler les aliments dès l'achat ou la préparation et non en fin de date limite de consommation (DLC) ». Décongélation « dans le réfrigérateur, dans le four à micro-onde en position décongélation ou rapidement par la cuisson ou par le réchauffage. Consommer les aliments décongelés rapidement (pas plus de trois jours) et ne pas les congeler à nouveau. » « consommer dans les 3 jours les aliments sensibles entamés » (produits du commerce ouverts, pas les plats maison). Préparations maison aux œufs sans cuisson (mayonnaise, mousse au chocolat) : « consommées immédiatement après leur préparation, ou maintenues au froid pour être consommées dans les 24 heures ». |
| « Comment garantir l'hygiène des aliments dans son réfrigérateur ? » | Température idéale « entre zéro et + 4°C au point le plus froid » ; zone la plus froide pour les « préparations maisons à base de produits d'origine animale […] et préparations à base de viande en sauce notamment » ; « éviter de mettre des aliments chauds au réfrigérateur » mais « ne pas dépasser 2 heures d'attente avant réfrigération », car « certaines préparations culinaires sont susceptibles de contenir, après cuisson, des spores susceptibles de germer et de produire des toxines à température ambiante ». |
| « Toxi-infections alimentaires : quels sont les risques et comment les prévenir ? » | Pas de durée. Un tiers des foyers de toxi-infections déclarés surviennent en famille. Toxines les plus en cause dans les TIAC : *Staphylococcus aureus*, *Clostridium perfringens*, *Bacillus cereus*. Liste des aliments à éviter pour les enfants de 0 à 5 ans : viandes crues ou peu cuites (viande hachée cuite à cœur), lait cru et fromages au lait cru sauf pâte pressée cuite, œufs crus ou peu cuits, coquillages et poisson crus, miel avant 1 an. |

Lecture : ces pages ne donnent pas de durée plus longue que « inférieure à 3 jours » pour un plat cuisiné. Le « 3 jours » des aliments entamés et des aliments décongelés vise d'autres cas.

## Valeurs retenues dans le code (2026-12-18)

Décision de l'utilisateur : la table suit les sources officielles. `FRIDGE_DAYS_BY_CATEGORY` plafonne à **2 j** tout ce qui est préparé d'avance (ANSES « inférieure à 3 jours », ministère « maximum 48 heures ») ; poisson et fruits de mer restent à 1 j, champignon de Paris à 1 j ; **riz basmati et riz complet à 1 j** (NHS, 24 h). Les exceptions de `KEEPING_BY_NAME` qui dépassaient 2 j (tomate concassée, fromages frais, quinoa, boulgour) prennent le plafond. La congélation reste celle de cuisine-addict.
