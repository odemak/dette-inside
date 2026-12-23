# Rulesets and saves

## Rulesets

A ruleset is an immutable JSON game definition: debt values and their
distribution per turn, debt trait rates and weights per turn, capacities,
durations, allowed moves, turn update order and the settings of each mode
(`modes.express.turns`). One ruleset covers every mode.
It configures known mechanics; it never defines new commands or zones.

- Canonical source: `server/rulesets/<major>-<minor>-<patch>.json`, plus
  `server/rulesets/manifest.json` naming the default version.
- `scripts/generate-rulesets.mjs` validates every ruleset and generates the
  client catalogue (`src/generated/rulesets.ts`) before `dev`, `check`,
  `test` and the CLI; `build` runs `check` first. Never copy a ruleset into
  client code.
- The client reads rulesets through `features/rulesets/rulesets.ts`:
  `defaultRuleset` for new games, `findRuleset(version)` for saved ones.
- The client bundles **all** published versions. An installed PWA receives new
  rulesets with the next app update; there is no separate ruleset download.
- New games use the default version. A save keeps its exact version for its
  whole life, so an older save stays replayable after an update.

### Versions

`major.minor.patch`:

- `major`: the JSON shape or a mechanic changes; the engine needs matching code;
- `minor`: a substantive rule revision within the same shape;
- `patch`: a balance adjustment.

Publishing a version never modifies an existing file. Exception until the beta
is released: nothing is published yet, so `0-0-0.json` is edited in place.

### Validation at build time

Rulesets are trusted project data: the client and, from V1, the server read
these files, never a ruleset sent by a player. Two layers check them, and
both stop `check`, `build` and `verify`:

- **Shape**: every generated ruleset `satisfies Ruleset`, so the type check
  rejects missing or extra keys and wrong types. The `Ruleset` type is the
  single description of the shape.
- **Invariants** the type cannot express, in the generator: listed below.

`turn.updateOrder` lists each step exactly once, `moves` defines exactly
`desk` and `cellar`, `debt.values` and every `distribution[].weights` have the same length, weights
have a positive total, capacities, durations and `modes.express.turns` are
positive integers, `distribution` and `traits` start at turn 1 with increasing
`fromTurn`, each trait `rate` is between 0 and 1, trait weights name known
traits, are not negative and have a positive total when the rate is positive,
and the file name matches `version`.

## Saves

A save stores an ID, format version, mode (`classic` or `express`), exact
ruleset version, seed,
timestamps, status and the command log. Game state and score are always
rebuilt by replaying it; derived state is never persisted. Examples:
`saves/*.example.json`.

The save `format` version changes only when the stored shape changes; it is
independent from the ruleset version.

The single run in progress is saved locally (`features/game/save-storage.ts`)
when it starts and after every accepted command. After a reload the shell
offers to resume it, with its mode locked, instead of starting a new run;
"abandon" deletes it. During the beta a finished save is deleted; from V1 it
stays local until the server confirms receipt.

## Validation

| When                          | What                                                                                                                                                                                          | Phase |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| Build                         | Canonical rulesets: shape (type check) and invariants (generator), see above. A failure stops the build.                                                                                      | Beta  |
| Client, resuming a local save | Pure `decodeSave(unknown)` in the engine (format, field types, command shapes), then the client looks the ruleset version up and replays. A corrupt save is discarded, never crashes the app. | Beta  |
| Server, receiving a save      | Same `decodeSave`, plus server limits (payload size, command count, compute budget), then a full replay with the server's own ruleset copy.                                                   | V1    |

The server never trusts a client score, state or ruleset. Client-side checks
exist for user experience only. An offline client can choose favourable seeds:
competitive modes (daily challenge) will need server-issued seeds.
