# Suivi des tickets : GitHub

Les tickets et les specs de ce dépôt sont des issues GitHub. Toutes les opérations passent par la CLI `gh`.

## Conventions

- **Créer une issue** : `gh issue create --title "..." --body "..."`. Un heredoc pour un corps sur plusieurs lignes.
- **Lire une issue** : `gh issue view <numéro> --json number,title,body,labels,comments`.
- **Lister les issues** : `gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'`, avec les filtres `--label` et `--state` voulus.
- **Rattacher une issue à une issue parente** : `gh issue create --parent <parente> ...`, ou après coup `gh issue edit <parente> --add-sub-issue <enfant>` (`gh` 2.94+). Avec un `gh` plus ancien : `gh api --method POST repos/<owner>/<repo>/issues/<parente>/sub_issues -F sub_issue_id=<id-base-enfant>` (identifiant de base, comme dans **Blocage** plus bas). Sans sous-issues, mettre `Part of #<parente>` en tête du corps de l'enfant.
- **Commenter** : `gh issue comment <numéro> --body "..."`
- **Ajouter / retirer un label** : `gh issue edit <numéro> --add-label "..."` / `--remove-label "..."`
- **Fermer** : `gh issue close <numéro> --comment "..."`

`gh` déduit le dépôt de `git remote -v` quand on le lance dans le clone (`bfigliuzzi/family-meals-helper`).

## Pull requests comme demandes

**PRs as a request surface: no.** _(Passer à `yes` si les PR externes doivent être traitées comme des demandes ; `/triage` lit ce réglage.)_

À `yes`, les PR passent par les mêmes labels et états que les issues, avec les commandes `gh pr` équivalentes :

- **Lire une PR** : `gh pr view <numéro> --comments`, et `gh pr diff <numéro>` pour le diff.
- **Lister les PR externes à trier** : `gh api --paginate 'repos/{owner}/{repo}/pulls?state=open' --jq '.[] | select(.author_association | IN("OWNER","MEMBER","COLLABORATOR") | not) | {number, title, author: .user.login, author_association, labels: [.labels[].name]}'`.
- **Commenter / étiqueter / fermer** : `gh pr comment`, `gh pr edit --add-label`/`--remove-label`, `gh pr close`.

GitHub numérote issues et PR dans la même série : un `#42` seul peut être l'un ou l'autre. Essayer `gh pr view 42`, puis `gh issue view 42`.

## Quand un skill dit « publier dans le suivi des tickets »

Créer une issue GitHub.

## Quand un skill dit « récupérer le ticket concerné »

Le lire comme dans **Lire une issue** plus haut.

## Opérations de `/wayfinder`

La **carte** est une issue unique, et les tickets sont ses issues **enfants**.

- **Carte** : une issue avec le label `wayfinder:map`, dont le corps contient Notes / Decisions-so-far / Fog. `gh issue create --label wayfinder:map`.
- **Ticket enfant** : une issue rattachée à la carte comme sous-issue GitHub (voir **Rattacher une issue à une issue parente**). Sans sous-issues, ajouter l'enfant à une liste de tâches dans le corps de la carte et mettre `Part of #<carte>` en tête du corps de l'enfant. Labels : `wayfinder:<type>` (`research`/`prototype`/`grilling`/`task`). Une fois pris, le ticket est assigné au développeur qui le mène.
- **Blocage** : les **dépendances natives** des issues GitHub, visibles dans l'interface. Ajouter un lien avec `gh api --method POST repos/<owner>/<repo>/issues/<enfant>/dependencies/blocked_by -F issue_id=<id-base-bloquant>`, où `<id-base-bloquant>` est l'**identifiant de base** numérique du ticket bloquant (`gh api repos/<owner>/<repo>/issues/<n> --jq .id`, _pas_ le `#numéro` ni le `node_id`). GitHub donne `issue_dependencies_summary.blocked_by` (seulement les bloquants ouverts). Sans dépendances, mettre une ligne `Blocked by: #<n>, #<n>` en tête du corps de l'enfant. Un ticket est débloqué quand tous ses bloquants sont fermés.
- **Prochain ticket** : lister les enfants ouverts de la carte (`gh issue list --state open`, limité aux sous-issues ou à la liste de tâches de la carte), écarter ceux qui ont un bloquant ouvert (`issue_dependencies_summary.blocked_by > 0`, ou une issue ouverte dans la ligne `Blocked by`) ou un assigné ; le premier dans l'ordre de la carte gagne.
- **Prendre un ticket** : `gh issue edit <n> --add-assignee @me`, première écriture de la session.
- **Résoudre** : `gh issue comment <n> --body "<réponse>"`, puis `gh issue close <n>`, puis ajouter un renvoi (résumé + lien) dans Decisions-so-far de la carte.
