# Ligne de commande de `core`

À lire pour lancer une composition ou une fiche sans l'app, régénérer une table de données, ou mesurer le calcul d'Open Prices. Toutes les commandes se lancent depuis la racine avec `pnpm --filter core <script>` ; la liste des scripts est dans `packages/core/package.json`.

## Appels payés

`compose`, `batch` et `smoke` appellent l'IA pour de vrai, sauf avec `--dry-run` (qui affiche les prompts, sans réseau ni clé). La clé de l'utilisateur est une clé Mammouth à 2 $/mois : ces appels restent rares.

Configuration, par l'environnement : `ANTHROPIC_API_KEY` (la clé), `ANTHROPIC_BASE_URL=https://api.mammouth.ai`, `ANTHROPIC_MODEL=claude-sonnet-5-5`. Mammouth accepte la sortie structurée, `effort` et le cache, donc sans `FMH_DISABLE`. Pour un autre proxy qui refuserait une de ces fonctions : `FMH_DISABLE=format,effort,cache` (une ou plusieurs).

`smoke` fait un seul appel de test.

## `compose` : composer un menu

`pnpm --filter core compose "<demande>" [--exclude x] [--month 11] [--session-day dimanche] [--max-attempts 3] [--budget 60] [--dry-run]`

- `--session-day` (un jour de la semaine, de lundi à dimanche ; dimanche par défaut) fixe le jour de la session de cuisine, qui décide de la conservation. La CLI n'a pas de grille : elle compose de 1 à 5 dîners (nombre lu dans la demande, 5 par défaut), à partir du lendemain de la session.
- `--budget` (en euros, de 0,01 à 10 000) donne le plafond à l'IA et affiche un avertissement si le coût estimé le dépasse. La CLI n'estime les prix qu'avec la table INSEE (environ 19 ingrédients) : elle ne lit ni la table de prix de l'app ni Open Prices.
- La sortie montre aussi les constats `warning`, les plats « À congeler », la durée de session calculée, l'appareil d'appoint et le planning. Pas de détail ni de PDF.
- La CLI ne lit pas les réglages de l'app : elle garde l'équipement du code et `--exclude`.

## `batch` : produire la fiche PDF

`pnpm --filter core batch "<demande>" [--out fiche.pdf] [mêmes options que compose]`

- Enchaîne composition, détail et PDF : de 2 à 6 appels à l'IA. La clé, le dossier et les polices sont vérifiés avant tout appel payé.
- Sans `--out`, le PDF va dans `~/Downloads/menu-batch-AAAA-MM-JJ.pdf`, puis `-2`, `-3`…, sans jamais écraser. `--out` doit finir par `.pdf` ; relatif, il se comprend depuis le dossier où la commande est tapée ; un fichier existant est remplacé.
- Codes de sortie : 0 fiche propre ; 1 fiche écrite avec un avertissement (plus de 3 h, ou repli sur les grandes phases) ; 2 pas de fiche (menu inutilisable, erreur d'usage ou locale). Par `pnpm`, le code 2 devient 1 : le code exact vaut pour `node src/node/batch.ts` lancé depuis `packages/core`.

## Sans réseau ni clé

- `pdf:fixture --out <fichier.pdf> [--fallback]` : une fiche d'exemple (`--fallback` : la fiche de repli).
- `season:import` : régénère la table de saison (voir `docs/research/saison-fruits-legumes.md`).
- `insee:import` : régénère la table des prix INSEE, `src/pricing/insee-table.ts` (voir `docs/research/sources-prix.md`).
- `open-prices:report --dir <dossier des trois .jsonl.gz> [--today AAAA-MM-JJ]` : mesure le calcul du résumé Open Prices (temps, mémoire, clés utilisables, garde de format).

## Test réel d'Open Prices

`packages/core/src/pricing/open-prices-real.test.ts` vérifie la carte (`open-prices-map.ts`) sur les vrais fichiers. La CI ne le lance pas : il est sauté sans `FMH_OPEN_PRICES_DIR`. À relancer avant tout commit qui touche `open-prices-map.ts` ou `open-prices.ts` :

```sh
FMH_OPEN_PRICES_DIR=<dossier> pnpm --filter core exec vitest run src/pricing/open-prices-real.test.ts
```

Les fichiers se téléchargent sur `https://prices.openfoodfacts.org/data/` (voir `docs/research/sources-prix.md`). Le test écrit `/tmp/fmh-open-prices-audit.md`, la liste des produits retenus à relire.
