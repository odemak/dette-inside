# 001 — Portable engine boundary

Status: active · Since: 2026-11-26 · Origin: ADR 0011

## Decision

All deterministic rules and their contracts live in `features/game/engine/`,
which imports nothing outside itself. Client and future server call the same
entry point (`engine/index.ts`).

## Why

The V1 server must replay saves with exactly the client's rules.

## Rejected alternatives

- Engine contracts spread across the client (`game-*` files): the server
  could not reuse the engine without client code.
- A separate engine package now: overhead not justified for this project's
  lifespan; the folder boundary plus lint is enough.

## Implications

Never add an engine contract outside `engine/`. Lint enforces imports and
forbidden globals.
