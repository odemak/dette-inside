# Roadmap

Dette Inside is a short-lived campaign game for the French presidential
election (April–May 2027). Prefer simple, reversible solutions sized for that
lifespan.

| Phase       | Target              | Scope                                                         |
| ----------- | ------------------- | ------------------------------------------------------------- |
| Beta        | early December 2026 | Fully playable locally and offline. No online feature.        |
| V1          | Christmas 2026      | Accounts, server validation of saves, rankings, achievements. |
| Adjustments | Q1 2027             | Balance and fixes.                                            |
| End of life | after May 2027      | —                                                             |

## Beta

Every item is built in its simplest working form first, to lay the code
foundations; polish comes in later iterations.

Done: HUD; ordered, cancellable event presentation in the director (see
[game client](game-client.md#presenting-events)); scene animations (slot
entrance, departing debts, cellar value increase, score particles, dealing,
ceiling and fridge clearing); fridge freezing and fire burning progress;
turn-update presentation; game-over detection in the engine; debt traits and
the express mode in the engine; button sizes, shell and pause-menu
navigation, modal styling and volume controls; local save and resume of the
run in progress; game-over screen; persisted settings (volumes); fridge polish (door button, snowflake,
opening confirmation and its setting); debt traits in the client (card
marker, shield on forbidden slots); keyboard shortcuts and their hint bar.

Remaining, in dependency order (each settings checkbox lands with its
feature):

1. In-game documentation, with "show the tutorial" and "show the help"
   settings:
   - feedback, such as a snackbar, when the engine rejects a command;
   - an "advisor" area in the HUD with a hint for an idle player ("select a
     debt", "end the turn"…) _(skeleton: three rules)_;
   - zone names with a "?" help modal and their key _(skeleton: draft texts)_;
   - a guided start _(skeleton: two dialogs, draft texts)_.
2. A few sound effects (no music for the beta) _(wired; first sounds, to be refined)_.
3. Fireplace polish: a small background fire animation. _(done)_
4. A "rotate your phone" illustration instead of the game below a 1:1 aspect
   ratio _(done)_.
5. Offline use and PWA installation _(done; to be tried on real phones)_.
6. The "about" content covering the minimum legal obligations.

Out of scope, even if folders already exist: `features/auth`, `admin`
(including a hidden ruleset editor, postponed), `daily`, `rankings`, `profile`
server data, `share`, `platform/http`, and `platform/i18n`.

## V1

A second instance of the [game engine](game-engine.md) runs on a server whose
only role is to validate submitted saves (see
[rulesets and saves](rulesets-and-saves.md#validation)). Hosting is not chosen
yet.
