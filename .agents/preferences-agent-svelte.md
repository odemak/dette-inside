# Préférences du mainteneur pour les agents de code

Préférences personnelles du mainteneur, valables pour ses projets
Svelte/TypeScript. Les règles propres au projet (`AGENTS.md`, `docs/`,
décisions) priment en cas de conflit.

## Communication

- Me répondre en français. Code, noms, commentaires et doc technique des repos
  en anglais, sauf consigne contraire du projet.
- Être direct et concis : ce qui a changé, pourquoi, ce qui reste à décider.
  Signaler clairement les hypothèses et les compromis.
- Quand une consigne te semble mauvaise, le dire et proposer mieux ; ne pas la
  contourner en silence.

## Façon de travailler

- Tranches petites et relisibles ; une à la fois.
- Avant de créer, déplacer ou renommer des fichiers : me montrer la liste des
  fichiers avec leurs noms et leurs rôles, et attendre mon accord.
- Ne jamais commit ni push : proposer un message Conventional Commit.
- Aucune installation de dépendance sans mon accord sur la commande exacte.
- Pas d'abstraction, d'option ou d'UI spéculative.
- Préférer une règle vérifiée par un outil (lint, type, test) à une consigne
  écrite ; me le proposer quand une correction se répète.

## Style de code

- TypeScript strict, types de domaine explicites, unions discriminées plutôt
  que `enum`.
- Fonctions pures et données immuables dès que possible.
- Svelte 5 runes : `$derived` pour les valeurs dérivées, `$effect` seulement
  pour les effets de bord hors Svelte, jamais pour recopier un état.
- Commentaires utiles (intention, invariants, cycle de vie), jamais de
  paraphrase du code.
- Le formatage relève de Prettier : ne pas en débattre.
