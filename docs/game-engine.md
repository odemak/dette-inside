# Game engine

`features/game/engine/` is the deterministic core of the game. The same code
runs in the client, the tests, the CLI and, from V1, on the server to validate
saves.

## Boundary

- Pure and headless: no Svelte, DOM, storage, HTTP, audio, clock or ambient
  randomness. It imports only files inside `engine/`.
- Every engine contract (`Game`, ruleset, save, command, event…) lives inside
  `engine/`.
- Other code imports the engine only through `engine/index.ts`.
- Lint enforces the import, global and `Math.random` restrictions.

## Files

| File                                                   | Contents                                                                                      |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `index.ts`                                             | Public entry point: the only file imported from outside `engine/`.                            |
| `game.ts`                                              | `Game`, zones, debts; `zoneIds` and `zoneDebts(game, zone)`.                                  |
| `ruleset.ts`, `save.ts`                                | Ruleset and save contracts; `zoneCapacity(ruleset, zone)`.                                    |
| `commands.ts`, `events.ts`                             | Command grammar and engine events.                                                            |
| `create-game.ts`                                       | `createGame`: initial deal and turn one.                                                      |
| `apply-command.ts`                                     | `applyGameCommand`: validates and applies one command, detects game over; `canEndTurn` query. |
| `moves.ts`                                             | Debt moves and legal destinations.                                                            |
| `update.ts`                                            | Turn update steps and dealing.                                                                |
| `game-over.ts`                                         | Whether the player still has an action.                                                       |
| `random.ts`                                            | Seeded Mulberry32 generator.                                                                  |
| `replay.ts`                                            | `replayGame`: rebuilds a game from a command log.                                             |
| `engine.test.ts`, `replay.test.ts`, `commands.test.ts` | Engine-wide behaviour, replay and persisted-code tests.                                       |
| `debt-traits.test.ts`, `express-mode.test.ts`          | Debt traits and the express mode.                                                             |

## Inputs and outputs

```text
createGame(ruleset, seed, mode)        → Game
applyGameCommand(game, ruleset, cmd)   → accepted: new Game + ordered events
                                         rejected: unchanged Game + error code
replayGame(ruleset, seed, mode, cmds)  → final Game + per-command events, or the first invalid command
```

Read-only queries such as `legalMoveDestinations` and `canEndTurn` let the UI show affordances
without repeating rule validation.

Functions never mutate their inputs; they return new objects.

## Determinism

- The game is fully defined by an exact ruleset, a mode, a seed and a command
  log.
- Randomness comes from the seeded Mulberry32 generator stored in
  `Game.randomState`. Changing the generator or the order of draws changes
  replays: it requires a new major ruleset version or an explicit replay
  migration.
- Each dealt debt draws its value, then, only while the current trait `rate`
  is positive, whether it has a trait, and only if so which one. A ruleset
  whose trait rate is 0 therefore deals exactly the same debts as before
  traits existed.
- A turn update runs the steps listed in `ruleset.turn.updateOrder`
  (fridge, fire, cellar, deal by default).

## Modes

`Game.mode` selects a rules variant; every mode reads the same ruleset.

| Mode      | Dealing                                                        | End                                                                                        |
| --------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `classic` | Value and trait distributions follow their `fromTurn` entries. | Only when blocked.                                                                         |
| `express` | The last entry of both distributions applies from turn one.    | When blocked, or after the update that follows turn `modes.express.turns` (nothing dealt). |

The final express update still scores the fridge and the fire; the turn
number does not advance.

## Debt traits

A debt may carry one trait, kept for its whole life, that forbids one zone:
`antifreeze` (fridge), `fireproof` (fire), `fragile` (ceiling), `urgent`
(cellar). Such a move is rejected with `debt-trait-forbids-destination`, and
the rule also applies to legal destinations and game-over detection.

## Commands

Commands are compact tuples, stored as-is in saves:

| Name                | Code | Payload                                  |
| ------------------- | ---- | ---------------------------------------- |
| `cmd.moveDebt`      | `m`  | debt ID, destination zone                |
| `cmd.setFridgeDoor` | `f`  | `isOpen` (sets the state; never toggles) |
| `cmd.endTurn`       | `e`  | —                                        |

Code always refers to `cmd.*`, never to the raw codes. Codes are a persisted
format: a test keeps them stable.

## Events

Each accepted command returns ordered `GameEvent` values (`debt-moved`,
`ceiling-series-cleared`, `fridge-frozen`, `score-increased`, `game-ended`…).
They describe what happened for presentation and debugging. They are never
persisted and never drive game state.

## Game over

The game ends when debts remain on the desk and no legal move exists, even
after virtually opening the fridge. The engine checks this after every
accepted command and returns `game-ended` with `reason: 'blocked'`; the end
of an express run returns `reason: 'turn-limit'`. A finished `Game` keeps
that reason in `endReason` (null while active); like all of `Game`, it is
rebuilt on replay, never saved.

## Tests

Engine tests use fixed seeds and explicit rulesets. Add a test with every rule
change; the tests are the executable specification of the game rules
described in the vault (`gameplay/rules.md`).
