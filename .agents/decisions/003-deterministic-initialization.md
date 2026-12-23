# 003 — Deterministic game initialization

Status: active · Since: 2026-11-20 · Origin: ADR 0005

## Decision

`createGame(ruleset, seed)` deals the first debts and starts turn one. The game
keeps its seed and the advanced random state. Draws use Mulberry32.

## Why

Same ruleset + seed + commands must give the same state and events
everywhere.

## Rejected alternatives

- `Math.random()` or clock-based values: not replayable.

## Implications

Changing the generator or the draw order requires a new major ruleset version
or an explicit replay migration.
