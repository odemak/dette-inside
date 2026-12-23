# Agent notes — engine

Read `docs/game-engine.md` and `docs/rulesets-and-saves.md`, plus decisions
001, 002, 003 and 005, before editing here.

- Any change to command codes, the random generator, draw order or turn
  update order changes existing replays: stop and ask.
- Every rule change needs a deterministic test and must match the vault rules
  (`../obsi-dette-inside/gameplay/rules.md`); report any mismatch.
