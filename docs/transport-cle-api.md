# Transport vers Claude et protection de la clé

À lire avant de toucher à `apps/desktop/src-tauri/src/ai_transport.rs`, `secrets.rs`, à l'adaptateur du SDK dans la vue web, ou à tout ce qui manipule la clé d'API. Chaque règle ci-dessous est une garantie que les tests vérifient : un changement qui en affaiblit une doit être une décision de l'utilisateur. La raison de ce choix est dans `docs/adr/0001-cle-api-reste-dans-le-rust.md`.

## Où va la clé

- La vue web ne récupère jamais la clé stockée : `secret_status` ne rend qu'un booléen.
- La clé ne sort du Rust que par `ai_send`. La commande la lit dans le trousseau à chaque appel, l'envoie seulement à `https://api.mammouth.ai/v1/messages` (`MAMMOUTH_MESSAGES_URL`), un appel à la fois, et ne la laisse jamais revenir à la vue web. Une clé Anthropic directe ne marche donc pas.
- La clé ne contient que des lettres sans accent, des chiffres, `-` et `_` (`checkApiKey` côté TypeScript, `check_secret` côté Rust). Aucun échappement JSON ou JavaScript ne la touche : sa forme littérale est sa seule écriture possible dans un texte JSON.

## Ce que le Rust rend à la vue web

- **Le corps** n'est jamais transformé : il est rendu octet pour octet, ou pas du tout (`check_body`). Il est rendu s'il est du JSON que `serde_json` lit et que la clé n'est ni dans le texte reçu (ce qui couvre un nombre), ni dans une chaîne ou un nom de champ décodés (ce qui couvre `sk-…`). Les chaînes et les noms sont contrôlés pendant la lecture (`KeyScan`), sans `serde_json::Value`, qui ne garderait que le dernier de deux champs de même nom.
- **Si le corps est refusé** : une réponse 2xx devient un échec local (« Réponse de Mammouth inutilisable » ; clé trouvée : refus vide, voir plus bas). Un autre statut revient avec un corps vide, que le SDK affiche par son statut (« Clé refusée (401)… »).
- **Statuts** : un 2xx autre que 200, ou un statut au-delà de 599, est aussi un échec local, car le SDK n'aurait rien à lire. L'adaptateur de la vue web refuse de même 204, 205 et 304.
- **En-têtes** : deux seulement. `content-type` est écrit par le Rust (`application/json` pour un corps non vide, rien pour un corps vide, jamais retiré pour une autre raison). `request-id` est recopié s'il fait 1 à 128 caractères `[A-Za-z0-9_-]` et ne contient pas la clé.
- **Dernier contrôle** : tout texte qui sort de `transport` après la lecture de la clé, succès comme erreur, passe par `outbound`. Le contrôle porte sur le texte exact que `seal` produit et que `tauri::ipc::Response` envoie tel quel. S'il contient la clé, il est remplacé par un texte vide, et la vue web écrit la phrase `LEAK_MESSAGE`.

## Hors de la garantie

- Une clé écrite exprès sous une autre forme (base64, coupée, nombre dans une autre notation).
- Une clé absurde (`json`, `a`) rend l'app inutilisable, sans fuite.

## Preuve réelle

Test ignoré `real_call_to_mammouth`, lancé à la main, avec la demande d'accès de macOS (un seul appel payé) :

```sh
cargo test --locked --manifest-path apps/desktop/src-tauri/Cargo.toml -- --ignored --exact --show-output ai_transport::tests::real_call_to_mammouth
```
