# Données de l'app sur le disque (macOS)

À lire pour inspecter ou modifier la base, les fichiers à côté, ou la clé dans le trousseau. Règle d'or : ne jamais toucher à la base quand l'app tourne.

## Où sont les données

- Base des réglages : `~/Library/Application Support/com.familymealshelper.desktop/family-meals-helper.db`. À côté, `family-meals-helper.lock` est le verrou qui laisse une seule instance accéder aux réglages.
- Clé d'API : dans le trousseau, service `com.familymealshelper.desktop`, compte `anthropic-api-key`. Pour savoir si elle existe sans l'afficher : `security find-generic-password -s com.familymealshelper.desktop -a anthropic-api-key; echo "code $?"`. Jamais `-w` ni `-g`, qui l'afficheraient. L'app lit la clé dans le trousseau ; la ligne de commande garde `ANTHROPIC_API_KEY`.

## La base

Le schéma est dans `apps/desktop/src-tauri/migrations/` ; la base est en `user_version` 3. Une app plus ancienne refuse une base plus récente (« Base créée par une version plus récente de l'app. ») : après une migration, le `.app` signé doit être reconstruit.

- `history` : les 5 derniers menus validés, avec la fiche PDF en BLOB dans la ligne. L'ajout et la purge du plus ancien se font dans une seule transaction. La colonne `checked` garde les cases cochées de l'écran Ingrédients (un tableau JSON de clés `forme|nom canonique`, plus `placard`), écrite par la commande `history_set_checked` ; elle ne change ni `entry` ni `pdf`.
- `price_table` : les prix saisis par l'utilisateur (« Mon prix » dans Ingrédients). Un prix par clé `forme|nom canonique`, en centimes, avec une unité `kg`, `l` ou `piece` et une date.
- `open_prices` : une seule ligne. `attempted_at` est le jour du dernier essai de téléchargement ; `summary` est le résumé Open Prices en JSON (`NULL` tant qu'aucun essai n'a réussi).

La source de vérité est la base. Les deux dossiers à côté ne contiennent que des copies ou des fichiers temporaires :

- `history/` : des copies `<id>.pdf`, réécrites à chaque ouverture dans Aperçu. Celles des entrées purgées sont supprimées à l'ouverture suivante.
- `open-prices/` : les trois fichiers `locations`, `prices` et `products` en `.jsonl.gz` (environ 45 Mo) et leurs `.part` pendant l'écriture. L'app les supprime après avoir enregistré le résumé, et au début de l'essai suivant.

## Téléchargement Open Prices

Au lancement, un essai ne part que si le résumé est absent ou vieux d'au moins 7 jours, **et** si aucun essai n'a eu lieu le jour même (au plus un essai par jour, même s'il échoue). Attendre le lendemain ne suffit donc pas après un téléchargement réussi. Il n'a pas lieu dans la version d'essai.

### Forcer un essai

L'app n'a pas d'option pour lire une autre base : l'essai se fait sur la vraie, d'où la sauvegarde.

1. Fermer l'app.
2. Sauvegarder, puis supprimer la ligne seulement si la copie a réussi :
   ```sh
   DB="$HOME/Library/Application Support/com.familymealshelper.desktop/family-meals-helper.db"; BACKUP="/tmp/fmh-db-$(date +%Y%m%d-%H%M%S).db"; cp -p "$DB" "$BACKUP" && sqlite3 "$DB" "DELETE FROM open_prices;"
   ```
3. Lancer l'app : sans résumé ni essai du jour, elle télécharge.
4. Pour revenir en arrière, app fermée, ne restaurer que la table `open_prices`, dans le même terminal ou après avoir ressaisi `DB` et `BACKUP` :
   ```sh
   test -s "$BACKUP" && sqlite3 -bail "$DB" "ATTACH '$BACKUP' AS old; BEGIN IMMEDIATE; DELETE FROM main.open_prices; INSERT INTO main.open_prices SELECT * FROM old.open_prices; COMMIT;"
   ```
   Restaurer toute la base perdrait les prix, cases, réglages et menus enregistrés depuis la sauvegarde. Le `test -s` refuse une sauvegarde absente ou vide (sans lui, `ATTACH` créerait une base vide) ; `-bail` arrête `sqlite3` à la première erreur, et la transaction annulée laisse la table intacte.
