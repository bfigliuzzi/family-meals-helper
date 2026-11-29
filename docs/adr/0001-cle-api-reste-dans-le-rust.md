---
statut: acceptée (lot 5, 2026-11-15 ; transport livré au lot 6.3)
---

# La clé d'API reste dans le Rust, sans plugin HTTP ni SQL

La vue web ne lit jamais la clé d'API : elle sait seulement si une clé est enregistrée (`secret_status`). L'appel à Claude passe par une commande Rust, `ai_send`, qui lit la clé dans le trousseau, l'ajoute à la requête et l'envoie à un seul hôte fixe. La base n'est touchée que par des commandes Rust aux requêtes fixes. Aucun plugin Tauri SQL ou HTTP n'est installé. Raison : ces plugins ont une portée trop large. Le plugin SQL accepte n'importe quel chemin de base. Le plugin HTTP accepte un proxy choisi par la vue web. Tant que la vue web pouvait lire la clé, chaque faille de la vue web (proxy, navigation, WebRTC, préconnexion) pouvait la faire sortir.

## Options écartées

- **Plugins officiels SQL, HTTP et trousseau**, comme le prévoyait la conception du 12/11/2026 (§10). Abandonnés pour la portée trop large. De plus, il n'existe pas de plugin officiel pour le trousseau macOS : on passe par la crate `keyring`.
- **SDK Anthropic dans la vue web, avec la clé lue depuis le trousseau.** C'est le chemin le plus court, mais la clé vivrait dans la vue web.

## Conséquences

- Chaque nouvel accès extérieur demande une commande Rust : téléchargement Open Prices, table de prix, historique. Pour la déclarer, voir « Écrire du Rust dans l'app » dans `CLAUDE.md`.
- Seul `https://api.mammouth.ai/v1/messages` est appelé. Une clé Anthropic directe ne marche pas. Changer de fournisseur demande de modifier le Rust.
- Les garanties détaillées (contrôle du corps et des en-têtes rendus à la vue web, dernier contrôle `outbound`) sont dans `docs/transport-cle-api.md`. Les tests les vérifient.
- Pour un futur serveur web, la clé reste côté serveur, selon le même principe.
