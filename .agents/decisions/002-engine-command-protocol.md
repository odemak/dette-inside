# 002 — Engine command protocol and events

Status: active · Since: 2026-11-20 · Origin: ADR 0003

## Decision

A command has one representation: a compact tuple whose first element is a
code from the frozen `cmd` map. Commands are the persisted replay log. The
engine returns ordered, derived events synchronously with each accepted
command. The fridge command sets an explicit state.

## Why

Small saves, readable code, deterministic replay; events feed presentation
without becoming a second source of truth.

## Rejected alternatives

- Verbose object commands in saves: larger saves for no benefit.
- A toggle fridge command: ambiguous on replay and retries.
- Rulesets defining arbitrary commands: turns data into a programming
  language.
- A global event bus: hides ordering and ownership.

## Implications

Never change or reuse a code. Events are never persisted.
