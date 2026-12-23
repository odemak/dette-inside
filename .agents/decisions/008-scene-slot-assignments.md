# 008 — Ephemeral scene slot assignments

Status: active · Since: 2026-11-27 · Origin: ADR 0013

## Decision

The scene keeps an in-memory debt-ID → slot map for the rendered run: it keeps
surviving debts in place, frees departed ones and places new ones in the first
free slot. The clicked target slot is recorded there after an accepted move.

## Why

Engine zones are compact arrays; removing a burned debt would otherwise shift
unrelated cards. The exact slot has no gameplay meaning.

## Rejected alternatives

- Slot indexes in commands, events or saves: complicates replay for no
  gameplay value.

## Implications

A reload may rearrange cards; this is accepted.
