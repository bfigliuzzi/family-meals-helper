# Family Meals Helper

Family Meals Helper est une application de bureau qui compose des menus de batch cooking à partir de vos envies et contraintes. Elle vérifie les menus, prépare la liste de courses et génère une fiche PDF pour cuisiner.

L'interface utilise Claude pour composer et détailler les menus ; les règles vérifiables (saison, conservation, équilibre et planning) sont calculées par `packages/core`.

## Prérequis

- macOS ou Linux
- Node.js `24.22.x` et pnpm `12.18.0`
- Rust, installé avec rustup

Les versions Node et pnpm sont indiquées dans `.node-version` et `package.json`. La compilation et le lancement de Tauri peuvent nécessiter les outils système propres à votre plateforme.

## Lancer en développement

```sh
fnm use
pnpm install
pnpm --filter desktop tauri dev
```

Dans l'application, ajoutez une clé API Mammouth dans **Réglages** pour composer des menus. La clé est conservée dans le trousseau du système.

Pour essayer l'interface sans réseau ni clé API :

```sh
pnpm --filter desktop build:essai
```

## Vérifications

```sh
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
```

## Structure du projet

- `apps/desktop` : application Tauri, React et TypeScript.
- `packages/core` : logique métier TypeScript, indépendante de Tauri et du navigateur.
- `docs/` : conception, conventions et documentation technique.

Pour en savoir plus sur les commandes de `core`, consultez [`docs/cli-core.md`](docs/cli-core.md).
