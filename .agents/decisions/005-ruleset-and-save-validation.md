# 005 — Ruleset and save validation layers

Status: active · Since: 2026-11-27 · Replaces: ADR 0004, ADR 0006

## Decision

- Build: canonical rulesets are validated in two layers that both fail the
  build: their shape by the type check (`satisfies Ruleset` in the generated
  catalogue; `build` runs `check`), their cross-field invariants by the
  generator. The server (V1) reads the same files, so rulesets never need a
  runtime validator.
- Client: no runtime ruleset validation (bundled data is trusted). Local saves
  pass a pure `decodeSave(unknown)` from the engine before replay; a corrupt
  save is discarded.
- Server (V1): `decodeSave` + size, command-count and compute limits, then a
  full replay with its own ruleset copy. It never receives a ruleset or a
  score from the client.

## Why

Cheap guarantees where data is produced; strict checks only where data is
untrusted.

## Rejected alternatives

- Runtime JSON Schema validation in the client: a dependency to validate data
  the project itself generated.
- Re-describing the ruleset shape in the generator: a second copy of the
  `Ruleset` type that would drift from it.
- Trusting client state or score: trivially forged.

## Implications

`decodeSave` belongs to the engine (shared by client and server); limits are
server policy and stay out of the engine.
