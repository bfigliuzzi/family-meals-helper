# Docs du domaine

Le dépôt a un seul contexte : `GLOSSARY.md` à la racine et les ADR dans `docs/adr/`.

## Avant d'explorer le code

Lire `GLOSSARY.md`, puis les ADR qui touchent la zone de travail.

Le glossaire et les ADR ne remplacent pas la spec (`docs/superpowers/specs/2026-11-12-family-meals-helper-design.md`), qui décide de ce que fait le produit, ni `docs/roadmap.md`, qui garde le journal des lots et des dettes.

## Employer le vocabulaire du glossaire

Quand une sortie nomme un concept du domaine (titre d'issue, proposition de refactor, hypothèse, nom de test), employer le terme du glossaire, et non un mot de sa ligne « _Éviter_ ».

Un concept qui manque au glossaire est un signal : soit on invente un vocabulaire que le projet n'emploie pas (à reconsidérer), soit il manque un terme (à ajouter avec `/domain-modeling`).

## Contredire un ADR

Quand une sortie contredit un ADR, le dire en clair et donner la raison de le rouvrir :

> _Contredit l'ADR-0001 (la clé d'API reste dans le Rust), mais mérite d'être rouvert parce que…_
