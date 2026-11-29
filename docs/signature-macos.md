# Signature du `.app` et trousseau macOS

À lire pour construire le `.app` signé, vérifier sa signature, ou comprendre une demande d'accès au trousseau. Aucun agent n'écrit dans le trousseau : la création de l'identité et la suppression d'entrées sont faites par l'utilisateur.

## Pourquoi signer

`tauri dev`, et un `tauri build` sans `APPLE_SIGNING_IDENTITY`, signent ad hoc (sans identité). Pour le trousseau, chaque recompilation qui change le binaire est alors une autre app, qui redemande l'accès ; une version ad hoc et le `.app` signé sont aussi deux apps différentes. Entre deux versions ad hoc, l'une peut remplacer la clé enregistrée par l'autre, après « Autoriser », mais pas la supprimer.

Le `.app` signé garde la même exigence désignée (DR : la règle qu'une autre version doit remplir pour être reconnue comme la même app) d'un build à l'autre. Constaté le 2026-11-16 (macOS 26.7.3, Personal Team) : deux builds A et B, `CDHash` différents, même DR ; A a enregistré une clé, B l'a lue deux fois sans demande d'accès, puis supprimée.

Donc : enregistrer la clé depuis le `.app` signé. Une entrée créée par une version ad hoc se supprime une fois à la main (Trousseaux d'accès, chercher « com.familymealshelper.desktop », supprimer l'entrée), puis la clé s'enregistre depuis le `.app` signé.

Fermer l'app de dev avant d'ouvrir le `.app`, et inversement : ils partagent la base, et la seconde instance voit ses réglages refusés.

## Créer l'identité de signature (une fois, par l'utilisateur)

1. Installer Xcode (App Store) et l'ouvrir une fois.
2. Xcode → Settings… (⌘,) → Accounts → « + » → Apple Account, se connecter (la « Personal Team » gratuite suffit).
3. Choisir l'équipe → Manage Certificates… → « + » → Apple Development. Le certificat et sa clé privée vont dans le trousseau de session.
4. `security find-identity -v -p codesigning` donne le nom exact de l'identité : le texte entre guillemets, `"Apple Development: … (…)"`. Le code entre parenthèses n'est pas le Team ID. Si deux identités portent le même nom, passer à la place l'empreinte de 40 caractères de la ligne voulue (pas encore essayé avec la CLI Tauri).

Si la commande rend `0 valid identities found` alors que la même commande sans `-v` en liste une, lire la raison qu'elle affiche. Cause déjà rencontrée : le certificat intermédiaire « Apple Worldwide Developer Relations Certification Authority » **G3** manquait (seul l'ancien, expiré, était dans `System.keychain`). Pour l'ajouter : `curl -fsSLo /tmp/AppleWWDRCAG3.cer https://www.apple.com/certificateauthority/AppleWWDRCAG3.cer && open /tmp/AppleWWDRCAG3.cer`, choisir le trousseau de session, puis relancer `security find-identity -v -p codesigning`.

## Construire le `.app` signé (« comme en production »)

Depuis la racine :

```sh
env -u APPLE_CERTIFICATE -u APPLE_CERTIFICATE_PASSWORD -u APPLE_ID -u APPLE_PASSWORD -u APPLE_TEAM_ID -u APPLE_API_KEY -u APPLE_API_ISSUER -u APPLE_API_KEY_PATH APPLE_SIGNING_IDENTITY="Apple Development: … (…)" pnpm --filter desktop tauri build --debug --bundles app
```

Résultat : `apps/desktop/src-tauri/target/debug/bundle/macos/Family Meals Helper.app`, signé, avec la CSP de production et l'inspecteur web. Les `env -u` empêchent la CLI Tauri d'importer un certificat dans un trousseau temporaire ou de tenter une notarisation.

Version d'essai signée (sans Claude) : ajouter `--config '{"build":{"beforeBuildCommand":"pnpm build:essai"}}'`.

Au premier build, macOS peut demander que `codesign` utilise la clé privée : mot de passe de session, puis « Toujours autoriser ». Sans ce clic, chaque build redemande.

## Vérifier la signature

```sh
APP="apps/desktop/src-tauri/target/debug/bundle/macos/Family Meals Helper.app"
codesign --verify --strict --verbose=2 "$APP"
codesign -dv --verbose=4 "$APP"
codesign -d -r- "$APP"
```

- La première ne doit signaler aucune erreur ; elle passe aussi pour un build ad hoc.
- La deuxième dit si le build est signé : `Authority=Apple Development: …` et un `TeamIdentifier` de 10 caractères (`not set` : build ad hoc, la variable manquait). Le `CDHash` est l'empreinte du binaire signé : il change dès que le code change.
- La troisième montre la DR.

Pour vérifier qu'un nouveau build remplit la DR du précédent :

1. Avant de reconstruire : `codesign -d -r- "$APP" 2>&1 | sed -n 's/^designated => //p' > /tmp/fmh-dr.txt`.
2. Après le build : `test -s /tmp/fmh-dr.txt && codesign --verify --strict -R "=$(cat /tmp/fmh-dr.txt)" --verbose=2 "$APP"` doit rendre 0 (3 : exigence non remplie ; 1 : exigence non gardée ou échec de la vérification, voir le message de `codesign`).
3. `codesign -dv --verbose=4 "$APP" 2>&1 | grep CDHash` doit montrer un `CDHash` différent de l'ancien.
